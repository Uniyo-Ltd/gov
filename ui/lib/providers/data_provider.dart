import 'dart:convert';
import 'dart:math' as math;
import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:intl/intl.dart';
import 'package:path/path.dart';
import 'package:sqflite/sqflite.dart';
import '../models/mp.dart';
import '../models/transaction.dart' as app_models;
import '../models/corruption_case.dart';
import '../models/budget_allocation.dart';
import '../models/mp_performance.dart';
import '../services/corruption_analyzer_service.dart';
import '../services/data_scraper_service.dart';
import '../models/public_servant.dart';
import '../models/asset_declaration.dart';
import '../models/user_contribution.dart';

class DataProvider extends ChangeNotifier {
  Database? _db;
  List<MP> _mps = [];
  List<app_models.Transaction> _transactions = [];
  List<CorruptionCase> _corruptionCases = [];
  List<BudgetAllocation> _budgetAllocations = [];
  CorruptionCase? _dailyCorruptionCase;
  bool _isLoading = true;
  String _error = '';
  final bool _useInMemoryData = kIsWeb; // For web, we'll default to in-memory mode if DB fails
  
  final CorruptionAnalyzerService _corruptionAnalyzer = CorruptionAnalyzerService();
  final DataScraperService _scraperService = DataScraperService();
  double _totalBudget = 23100000000.0; // €23.1B for 2025 as per requirements
  double _stateCompaniesAllocation = 20700000000.0; // €20.7B allocated to state companies
  Map<String, double> _sectorTotals = {};
  Map<String, double> _previousYearSectorTotals = {};
  Map<String, double> _sectorMetrics = {}; // GDP contribution, employment, etc.
  
  List<PublicServant> _publicServants = []; // New list for public servants
  List<UserContribution> _pendingContributions = []; // Pending contributions
  final Map<String, String> _officialSources = {
    'publicProcurement': 'https://viesiejipirkimai.lt/epps/quickSearchAction.do?searchType=noticeFTS&latest=true',
    'companyRegistry': 'https://www.registrucentras.lt/en/',
    'parliamentMembers': 'https://www.lrs.lt/sip/portal.show?p_r=35435&p_k=2&p_t=290433&p_kade_id=10',
    'companyManagement': 'https://rekvizitai.vz.lt/en/company/',
    'taxAuthority': 'https://www.vmi.lt/',
    'ethicsCommission': 'https://www.vtek.lt/',
    'trustedList': 'https://eidas.ec.europa.eu/efda/trust-services/browse/eidas/tls/tl/LT',
    'financeMinistry': 'https://finmin.lrv.lt/en/news/the-government-approves-the-draft-state-budget-for-2025/',
    'openData': 'https://data.gov.lt/en',
  };
  
  // Helper method to replace Sqflite.firstIntValue
  int? firstIntValue(List<Map<String, Object?>> result) {
    if (result.isEmpty) return null;
    final firstRow = result.first;
    if (firstRow.isEmpty) return null;
    return firstRow.values.first as int?;
  }
  
  bool get isLoading => _isLoading;
  String get error => _error;
  List<MP> get mps => _mps;
  List<app_models.Transaction> get transactions => _transactions;
  List<CorruptionCase> get corruptionCases => _corruptionCases;
  List<BudgetAllocation> get budgetAllocations => _budgetAllocations;
  CorruptionCase? get dailyCorruptionCase => _dailyCorruptionCase;
  List<PublicServant> get publicServants => _publicServants;
  List<UserContribution> get pendingContributions => _pendingContributions;
  Map<String, String> get officialSources => _officialSources;
  
  List<app_models.Transaction> getTransactionsForMP(int mpId) {
    return _transactions.where((t) => t.mpId == mpId).toList();
  }

  List<CorruptionCase> getCorruptionCasesForMP(int mpId) {
    return _corruptionCases.where((c) => c.mpId == mpId).toList();
  }
  
  // Filtered lists
  List<CorruptionCase> getCasesByMP(int mpId) => 
      _corruptionCases.where((c) => c.mpId == mpId).toList();
      
  // Get MP by ID
  MP? getMPById(int mpId) {
    try {
      return _mps.firstWhere((mp) => mp.id == mpId);
    } catch (e) {
      return null;
    }
  }
  
  // Initialization
  Future<void> initialize() async {
    try {
      _isLoading = true;
      notifyListeners();

      // Fetch MP data from Lithuanian sources
      final fetchedMPs = await _scraperService.fetchMPs();
      if (fetchedMPs.isNotEmpty) {
        _mps = fetchedMPs;
        // Convert MPs to PublicServants
        _publicServants = _mps.map(_convertMPToPublicServant).toList();
      } else {
        // Fallback to mock data if needed
        await _loadMockData();
      }
      
      // Fetch budget allocations from Lithuanian sources
      final fetchedAllocations = await _scraperService.fetchBudgetAllocations();
      if (fetchedAllocations.isNotEmpty) {
        _budgetAllocations = fetchedAllocations;
      }
      
      // Calculate sector totals
      _calculateSectorTotals();
      
      // Generate mock data for previous year and sector metrics
      _generateMockComparisonData();
      
      // Use the corruption analyzer to identify potential cases
      final transactions = await _loadTransactions();
      _transactions = transactions;
      _corruptionCases = await _scraperService.scanForCorruptionCases(_budgetAllocations, _mps, transactions);
      
      // Set a daily corruption case
      _setDailyCorruptionCase();
      
      // Load any pending contributions
      await _loadPendingContributions();
      
      _isLoading = false;
      notifyListeners();
    } catch (e) {
      _error = e.toString();
      _isLoading = false;
      notifyListeners();
    }
  }
  
  // Load mock data when Lithuanian sources are unavailable
  Future<void> _loadMockData() async {
    try {
      await _loadAssetsData();
    } catch (e) {
      debugPrint('Error loading mock data: $e');
      _createDummyData();
    }
  }
  
  // Load transactions from assets or generate mock ones
  Future<List<app_models.Transaction>> _loadTransactions() async {
    try {
      // Try to load from assets first
      final transactionsString = await rootBundle.loadString('assets/data/transactions.json');
      final transactionsData = json.decode(transactionsString) as List;
      return transactionsData.map((data) => app_models.Transaction.fromJson(data)).toList();
    } catch (e) {
      debugPrint('Error loading transactions from assets: $e');
      
      // Generate some mock transactions if asset loading fails
      final random = math.Random();
      final mockTransactions = <app_models.Transaction>[];
      
      // Create transactions for each MP
      for (final mp in _mps) {
        // Generate 1-5 transactions per MP
        final numTransactions = random.nextInt(5) + 1;
        
        for (int i = 0; i < numTransactions; i++) {
          final amount = (random.nextDouble() * 100000) + 5000; // Random amount between 5,000 and 105,000
          final daysAgo = random.nextInt(365); // Random date within the last year
          final companyName = _generateCompanyName();
          
          mockTransactions.add(
            app_models.Transaction(
              id: mockTransactions.length + 1,
              mpId: mp.id,
              amount: amount,
              date: DateTime.now().subtract(Duration(days: daysAgo)),
              source: 'Ministry Budget',
              recipient: companyName,
              sender: mp.name,
            ),
          );
        }
      }
      
      return mockTransactions;
    }
  }
  
  // Helper method to generate random company names for mock data
  String _generateCompanyName() {
    final prefixes = ['UAB', 'AB', 'VŠĮ', 'ŽŪB'];
    final names = [
      'Lietuvos energija', 'Statyba', 'Transporto grupė', 'Technologijos',
      'IT sprendimai', 'Konsultacijos', 'Vilniaus prekyba', 'Investicijos',
      'Žemės ūkio bendrovė', 'Verslo centras', 'Klaipėdos uostas', 'Infrastruktūra'
    ];
    
    final random = math.Random();
    final prefix = prefixes[random.nextInt(prefixes.length)];
    final name = names[random.nextInt(names.length)];
    
    return '$prefix "$name"';
  }
  
  // Helper method to get random transaction category
  String _getRandomCategory() {
    final categories = [
      'Transport', 'Energy', 'Construction', 'Healthcare', 
      'Education', 'Defense', 'Agriculture', 'IT Services'
    ];
    
    final random = math.Random();
    return categories[random.nextInt(categories.length)];
  }
  
  // Load data from assets only
  Future<void> _loadAssetsData() async {
    try {
      // First try to load real MP data from scraped-mps.json
      try {
        final scrapedMpsString = await rootBundle.loadString('assets/data/scraped-mps.json');
        final List<dynamic> scrapedMpsData = json.decode(scrapedMpsString);
        
        // Convert scraped MP data to our MP model format
        // Map the remote image_link URLs to local asset paths
        _mps = List.generate(scrapedMpsData.length, (index) {
          final mpData = scrapedMpsData[index];
          final String fullName = mpData['full_name'];
          final sanitizedName = _sanitizeFileName(fullName);
          final mpId = index + 1;
          
          return MP(
            id: mpId, // Generate sequential IDs
            name: _formatMpName(fullName), // Format the name properly
            party: 'Seimas', // Default party since not in scraped data
            imageUrl: 'assets/images/real_mps/$sanitizedName.jpg', // Use local asset path
            performance: _generatePerformanceMetrics(mpId),
          );
        });
        
        debugPrint('Loaded ${_mps.length} MPs from scraped-mps.json');
      } catch (e) {
        debugPrint('Error loading scraped-mps.json: $e');
        // Fallback to loading from mps.json
        final mpsString = await rootBundle.loadString('assets/data/mps.json');
        final mpsData = json.decode(mpsString) as List;
        
        // Convert remote URLs to local asset paths
        final convertedMpsData = mpsData.map((data) {
          // Make a copy of the data
          final Map<String, dynamic> updatedData = Map<String, dynamic>.from(data);
          
          // Replace remote URLs with local asset paths based on MP ID
          if (updatedData.containsKey('profileImageUrl') || updatedData.containsKey('imageUrl')) {
            final mpId = updatedData['id'] as int;
            // Use mp[id].png if available, otherwise use placeholder
            final mpImagePath = 'assets/images/mps/mp${mpId % 6 + 1}.png';
            updatedData['profileImageUrl'] = mpImagePath;
            if (updatedData.containsKey('imageUrl')) {
              updatedData['imageUrl'] = mpImagePath;
            }
            
            // Add performance metrics
            updatedData['performance'] = _generatePerformanceMetrics(mpId).toJson();
          }
          
          return updatedData;
        }).toList();
        
        _mps = convertedMpsData.map((data) => MP.fromJson(data)).toList();
      }
      
      // Load transactions from assets
      final transactionsString = await rootBundle.loadString('assets/data/transactions.json');
      final transactionsData = json.decode(transactionsString) as List;
      _transactions = transactionsData.map((data) => app_models.Transaction.fromJson(data)).toList();
      
      // If corruption cases are available, load them too, replacing image URLs
      try {
        final corruptionCasesString = await rootBundle.loadString('assets/data/corruption_cases.json');
        final corruptionCasesData = json.decode(corruptionCasesString) as List;
        
        // Convert remote URLs to local asset paths
        final convertedCasesData = corruptionCasesData.map((data) {
          // Make a copy of the data
          final Map<String, dynamic> updatedData = Map<String, dynamic>.from(data);
          
          // Replace imageUrl with local asset path
          if (updatedData.containsKey('imageUrl')) {
            final caseId = updatedData['id'] as int?;
            if (caseId != null) {
              // Use a random corruption case image from the available ones
              updatedData['imageUrl'] = 'assets/images/corruption_cases/case${caseId % 6 + 1}.png';
            } else {
              // Fallback for missing IDs
              updatedData['imageUrl'] = 'assets/images/corruption_cases/case1.png';
            }
          }
          
          // Map comment fields from the JSON structure to the model structure
          if (updatedData.containsKey('comments') && updatedData['comments'] is List) {
            final List<dynamic> commentsData = updatedData['comments'] as List;
            final List<Map<String, dynamic>> mappedComments = commentsData.map((comment) {
              if (comment is Map<String, dynamic>) {
                // Create a new map with the correct field names
                final Map<String, dynamic> mappedComment = Map<String, dynamic>.from(comment);
                
                // Map userName to author if it exists
                if (mappedComment.containsKey('userName') && !mappedComment.containsKey('author')) {
                  mappedComment['author'] = mappedComment['userName'];
                }
                
                // Map text to content if it exists
                if (mappedComment.containsKey('text') && !mappedComment.containsKey('content')) {
                  mappedComment['content'] = mappedComment['text'];
                }
                
                // Ensure caseId is present
                if (!mappedComment.containsKey('caseId')) {
                  mappedComment['caseId'] = updatedData['id'];
                }
                
                return mappedComment;
              }
              return <String, dynamic>{};
            }).toList();
            
            updatedData['comments'] = mappedComments;
          }
          
          // Map fund allocation fields similarly
          if (updatedData.containsKey('fundAllocations') && updatedData['fundAllocations'] is List) {
            final List<dynamic> allocationsData = updatedData['fundAllocations'] as List;
            final List<Map<String, dynamic>> mappedAllocations = allocationsData.map((allocation) {
              if (allocation is Map<String, dynamic>) {
                final Map<String, dynamic> mappedAllocation = Map<String, dynamic>.from(allocation);
                
                // Map userName to author if it exists
                if (mappedAllocation.containsKey('userName') && !mappedAllocation.containsKey('author')) {
                  mappedAllocation['author'] = mappedAllocation['userName'];
                }
                
                // Ensure caseId is present
                if (!mappedAllocation.containsKey('caseId')) {
                  mappedAllocation['caseId'] = updatedData['id'];
                }
                
                return mappedAllocation;
              }
              return <String, dynamic>{};
            }).toList();
            
            updatedData['fundAllocations'] = mappedAllocations;
          }
          
          return updatedData;
        }).toList();
        
        _corruptionCases = convertedCasesData.map((data) => CorruptionCase.fromMap(data)).toList();
        debugPrint('Loaded ${_corruptionCases.length} corruption cases');
      } catch (e) {
        debugPrint('Error loading corruption cases from assets: $e');
        // Will be generated later
      }
      
      // Load budget allocations if available
      try {
        final budgetAllocationsString = await rootBundle.loadString('assets/data/budget_allocations.json');
        final budgetAllocationsData = json.decode(budgetAllocationsString) as List;
        _budgetAllocations = budgetAllocationsData.map((data) => BudgetAllocation.fromJson(data)).toList();
        debugPrint('Loaded ${_budgetAllocations.length} budget allocations');
      } catch (e) {
        debugPrint('Error loading budget allocations from assets: $e');
        // Budget allocations will be empty if the file doesn't exist
        _budgetAllocations = [];
      }
    } catch (e) {
      debugPrint('Error loading assets: $e');
      // Create some dummy data if assets fail to load
      _createDummyData();
    }
  }
  
  // Helper to sanitize filenames for local assets
  String _sanitizeFileName(String name) {
    // Remove any characters that might cause issues in filenames
    return name
        .replaceAll(' ', '_')
        .replaceAll('-', '_')
        .replaceAll('.', '')
        .replaceAll(',', '')
        .replaceAll('ė', 'e')
        .replaceAll('ą', 'a')
        .replaceAll('č', 'c')
        .replaceAll('ę', 'e')
        .replaceAll('ė', 'e')
        .replaceAll('į', 'i')
        .replaceAll('š', 's')
        .replaceAll('ų', 'u')
        .replaceAll('ū', 'u')
        .replaceAll('ž', 'z')
        .toLowerCase();
  }
  
  // Helper to format MP names properly
  String _formatMpName(String fullName) {
    // Convert camelCase to normal space-separated name
    String formattedName = '';
    for (int i = 0; i < fullName.length; i++) {
      if (i > 0 && fullName[i].toUpperCase() == fullName[i] &&
          fullName[i-1].toUpperCase() != fullName[i-1]) {
        formattedName += ' ';
      }
      formattedName += fullName[i];
    }
    
    // Split by spaces and capitalize first letter of each word
    final words = formattedName.split(' ');
    return words.map((word) {
      if (word.isEmpty) return '';
      return word[0].toUpperCase() + word.substring(1);
    }).join(' ');
  }
  
  // Create dummy data if asset loading fails
  void _createDummyData() {
    // Use local asset paths for images
    final sampleImageUrls = [
      'assets/images/mps/mp1.png',
      'assets/images/mps/mp2.png',
      'assets/images/mps/mp3.png',
      'assets/images/mps/mp4.png',
      'assets/images/mps/mp5.png',
      'assets/images/mps/mp6.png',
    ];
    
    // Sample real party names
    final parties = [
      'Tėvynės Sąjunga',
      'Liberalų Sąjūdis',
      'Laisvės Partija',
      'Tautos ir Teisingumo Sąjunga',
      'Lietuvos socialdemokratų partija',
    ];
    
    // Create a few MPs with performance metrics
    _mps = List.generate(5, (index) {
      final mpId = index + 1;
      return MP(
        id: mpId,
        name: 'Sample MP ${index + 1}',
        party: parties[index % parties.length],
        imageUrl: sampleImageUrls[index % sampleImageUrls.length],
        performance: _generatePerformanceMetrics(mpId),
        role: index == 0 ? 'Finance Minister' : 'Parliament Member',
        district: 'District ${(index % 3) + 1}',
        electionDate: '2020-10-25',
        declarationLink: 'https://www.vtek.lt/deklaraciju-paieska/',
      );
    });
    
    // Convert to PublicServants
    _publicServants = _mps.map((mp) {
      // Create some asset declarations for the first MP
      List<AssetDeclaration>? assetDeclarations;
      if (mp.id == 1) {
        assetDeclarations = [
          AssetDeclaration(
            id: 1,
            publicServantId: mp.id,
            assetType: 'Real Estate',
            assetValue: 250000,
            assetDescription: 'Apartment in Vilnius, 105 sq.m.',
            sourceUrl: 'https://www.vtek.lt/deklaraciju-paieska/',
            declarationDate: DateTime.now().subtract(const Duration(days: 120)).toIso8601String(),
            isVerified: true,
          ),
          AssetDeclaration(
            id: 2,
            publicServantId: mp.id,
            assetType: 'Vehicle',
            assetValue: 35000,
            assetDescription: 'Volvo XC60, 2019',
            sourceUrl: 'https://www.vtek.lt/deklaraciju-paieska/',
            declarationDate: DateTime.now().subtract(const Duration(days: 120)).toIso8601String(),
            isVerified: true,
          ),
        ];
      }
      
      return PublicServant(
        id: mp.id,
        name: mp.name,
        party: mp.party,
        imageUrl: mp.imageUrl,
        performance: mp.performance,
        role: mp.role,
        district: mp.district,
        electionDate: mp.electionDate,
        declarationLink: mp.declarationLink,
        assetDeclarations: assetDeclarations,
      );
    }).toList();
    
    // Create some transactions
    final random = math.Random();
    _transactions = List.generate(20, (index) => app_models.Transaction(
      id: index + 1,
      mpId: _mps[random.nextInt(_mps.length)].id,
      date: DateTime.now().subtract(Duration(days: random.nextInt(365))),
      amount: random.nextDouble() * 100000,
      source: 'Source ${random.nextInt(5) + 1}',
      recipient: 'Recipient ${random.nextInt(5) + 1}',
      sender: 'Sender ${random.nextInt(5) + 1}',
    ));
  }
  
  // Generate in-memory corruption cases without using the database
  Future<void> _generateInMemoryData() async {
    // Use empty strings for image URLs - we'll use placeholder icons instead
    final sampleCaseImages = ['', '', '', '', '', ''];
  
    // Group transactions by MP
    final mpTransactions = <int, List<app_models.Transaction>>{};
    for (final transaction in _transactions) {
      if (!mpTransactions.containsKey(transaction.mpId)) {
        mpTransactions[transaction.mpId] = [];
      }
      mpTransactions[transaction.mpId]!.add(transaction);
    }
    
    // Generate corruption cases
    final random = math.Random();
    final cases = <CorruptionCase>[];
    
    for (final entry in mpTransactions.entries) {
      final mpId = entry.key;
      final transactions = entry.value;
      
      // Skip MPs with very few transactions
      if (transactions.length < 2) continue;
      
      // Calculate total transaction amount
      final totalAmount = transactions.fold<double>(
        0, (sum, transaction) => sum + transaction.amount);
      
      // Find the MP
      final mp = _mps.firstWhere((mp) => mp.id == mpId, 
        orElse: () => MP(id: mpId, name: 'Unknown MP', party: 'Unknown', imageUrl: ''));
      
      // Create case if amount is significant
      if (totalAmount > 5000) {
        final corruptionScore = 0.6 + random.nextDouble() * 0.3;
        final caseId = DateTime.now().millisecondsSinceEpoch + random.nextInt(1000);
        final imageUrl = sampleCaseImages[random.nextInt(sampleCaseImages.length)];
        
        final comments = [
          Comment(
            id: 1,
            caseId: caseId,
            author: 'Concerned Citizen',
            content: 'This needs to be investigated further.',
            date: DateTime.now().subtract(const Duration(days: 5)).toIso8601String(),
          ),
          Comment(
            id: 2,
            caseId: caseId,
            author: 'Transparency Advocate',
            content: 'I have filed a FOIA request to get more details.',
            date: DateTime.now().subtract(const Duration(days: 2)).toIso8601String(),
          ),
        ];
        
        final allocations = [
          FundAllocation(
            id: 1,
            caseId: caseId,
            author: 'Education Expert',
            suggestion: 'This money could have funded new computer labs in rural schools.',
            upvotes: random.nextInt(50) + 10,
            downvotes: random.nextInt(5),
          ),
          FundAllocation(
            id: 2,
            caseId: caseId,
            author: 'Healthcare Professional',
            suggestion: 'These funds could have provided medical equipment to hospitals.',
            upvotes: random.nextInt(50) + 10,
            downvotes: random.nextInt(5),
          ),
        ];
        
        cases.add(CorruptionCase(
          id: caseId,
          mpId: mpId,
          title: 'Suspicious funding involving ${mp.name}',
          description: 'Analysis of transactions involving ${mp.name} (${mp.party}) has revealed potentially suspicious patterns.',
          amount: totalAmount,
          date: DateTime.now().subtract(Duration(days: random.nextInt(90))),
          imageUrl: imageUrl,
          evidence: 'Multiple large transactions with minimal oversight were identified.',
          corruptionScore: corruptionScore,
          comments: comments,
          fundAllocations: allocations,
          status: ['Ongoing', 'Resolved', 'Convicted', 'Dismissed'][random.nextInt(4)],
          involvedEntities: [
            'Company ${random.nextInt(10) + 1}',
            'Organization ${random.nextInt(5) + 1}',
            mp.name,
          ],
        ));
      }
    }
    
    // Ensure we have at least one case
    if (cases.isEmpty && _mps.isNotEmpty) {
      final mp = _mps.first;
      final caseId = DateTime.now().millisecondsSinceEpoch;
      final imageUrl = sampleCaseImages[random.nextInt(sampleCaseImages.length)];
      
      cases.add(CorruptionCase(
        id: 0,
        mpId: 1,
        title: 'No corruption cases found',
        description: 'There are no corruption cases in the database yet.',
        amount: 0,
        date: DateTime.now().subtract(const Duration(days: 30)),
        imageUrl: '',
        evidence: '',
        corruptionScore: 0.1,
        comments: [],
        fundAllocations: [],
        status: 'Ongoing',
        involvedEntities: [],
      ));
    }
    
    _corruptionCases = cases;
  }
  
  Future<void> _initializeDatabase() async {
    final dbPath = await getDbPath();
    final path = join(dbPath, 'lithuania_tax_transparency.db');
    
    _db = await openDatabase(
      path,
      version: 1,
      onCreate: (Database db, int version) async {
        // Create MPs table
        await db.execute('''
          CREATE TABLE mps (
            id INTEGER PRIMARY KEY,
            name TEXT NOT NULL,
            party TEXT NOT NULL,
            imageUrl TEXT NOT NULL
          )
        ''');
        
        // Create transactions table
        await db.execute('''
          CREATE TABLE transactions (
            id INTEGER PRIMARY KEY,
            mpId INTEGER NOT NULL,
            date TEXT NOT NULL,
            amount REAL NOT NULL,
            source TEXT NOT NULL,
            recipient TEXT NOT NULL,
            FOREIGN KEY (mpId) REFERENCES mps (id) ON DELETE CASCADE
          )
        ''');
        
        // Create corruption cases table
        await db.execute('''
          CREATE TABLE corruption_cases (
            id INTEGER PRIMARY KEY,
            mpId INTEGER NOT NULL,
            title TEXT NOT NULL,
            description TEXT NOT NULL,
            amount REAL NOT NULL,
            date TEXT NOT NULL,
            imageUrl TEXT NOT NULL,
            evidence TEXT NOT NULL,
            corruptionScore REAL NOT NULL,
            status TEXT NOT NULL,
            involvedEntities TEXT NOT NULL,
            FOREIGN KEY (mpId) REFERENCES mps (id) ON DELETE CASCADE
          )
        ''');
        
        // Create comments table
        await db.execute('''
          CREATE TABLE comments (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            caseId INTEGER NOT NULL,
            author TEXT NOT NULL,
            content TEXT NOT NULL,
            date TEXT NOT NULL,
            FOREIGN KEY (caseId) REFERENCES corruption_cases (id) ON DELETE CASCADE
          )
        ''');
        
        // Create fund allocations table
        await db.execute('''
          CREATE TABLE fund_allocations (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            caseId INTEGER NOT NULL,
            author TEXT NOT NULL,
            suggestion TEXT NOT NULL,
            upvotes INTEGER NOT NULL DEFAULT 0,
            downvotes INTEGER NOT NULL DEFAULT 0,
            FOREIGN KEY (caseId) REFERENCES corruption_cases (id) ON DELETE CASCADE
          )
        ''');
      },
    );
  }
  
  // Save loaded data to database
  Future<void> _saveDataToDb() async {
    if (_db == null) return;
    
    // Insert MPs into database if not already there
    for (final mp in _mps) {
      final count = firstIntValue(
        await _db!.rawQuery('SELECT COUNT(*) FROM mps WHERE id = ?', [mp.id])
      );
      
      if (count == 0 || count == null) {
        await _db!.insert('mps', mp.toJson());
      }
    }
    
    // Insert transactions into database if not already there
    for (final transaction in _transactions) {
      final count = firstIntValue(
        await _db!.rawQuery('SELECT COUNT(*) FROM transactions WHERE id = ?', [transaction.id])
      );
      
      if (count == 0 || count == null) {
        await _db!.insert('transactions', transaction.toJson());
      }
    }
    
    // Generate corruption cases based on transactions if not already in database
    final casesCount = firstIntValue(
      await _db!.rawQuery('SELECT COUNT(*) FROM corruption_cases')
    );
    
    if (casesCount == 0 || casesCount == null) {
      await _generateCorruptionCases();
    }
  }
  
  // Load data from the database
  Future<void> _loadFromDb() async {
    if (_db == null) return;
    await _loadCorruptionCases();
  }
  
  Future<void> _generateCorruptionCases() async {
    // Use empty strings for image URLs - we'll use placeholder icons instead
    final sampleCaseImages = ['', '', '', '', '', ''];
  
    // Group transactions by MP
    final mpTransactions = <int, List<app_models.Transaction>>{};
    for (final transaction in _transactions) {
      if (!mpTransactions.containsKey(transaction.mpId)) {
        mpTransactions[transaction.mpId] = [];
      }
      mpTransactions[transaction.mpId]!.add(transaction);
    }
    
    // Generate corruption cases for MPs with suspicious transaction patterns
    final random = math.Random();
    for (final entry in mpTransactions.entries) {
      final mpId = entry.key;
      final transactions = entry.value;
      
      // Skip MPs with very few transactions
      if (transactions.length < 2) continue;
      
      // Calculate total transaction amount
      final totalAmount = transactions.fold<double>(
        0, (sum, transaction) => sum + transaction.amount);
      
      // Find the MP
      final mp = _mps.firstWhere((mp) => mp.id == mpId);
      
      // Only create cases for MPs with significant transaction amounts
      if (totalAmount > 50000) {
        final corruptionScore = 0.6 + random.nextDouble() * 0.3;
        final caseId = DateTime.now().millisecondsSinceEpoch + random.nextInt(1000);
        final imageUrl = sampleCaseImages[random.nextInt(sampleCaseImages.length)];
        
        final corruptionCase = {
          'id': caseId,
          'mpId': mpId,
          'title': 'Suspicious funding patterns involving ${mp.name}',
          'description': 'Analysis of transactions involving ${mp.name} (${mp.party}) has revealed potentially suspicious patterns in how government funds are being allocated and spent.',
          'amount': totalAmount,
          'date': DateTime.now().subtract(Duration(days: random.nextInt(90))).toIso8601String(),
          'imageUrl': imageUrl,
          'evidence': 'Multiple large transactions with minimal oversight were identified, with several transactions to companies with connections to political allies.',
          'corruptionScore': corruptionScore,
          'status': ['Ongoing', 'Resolved', 'Convicted', 'Dismissed'][random.nextInt(4)],
          'involvedEntities': ['Company ${random.nextInt(10) + 1}', 'Organization ${random.nextInt(5) + 1}', mp.name],
        };
        
        await _db!.insert('corruption_cases', corruptionCase);
        
        // Add some sample comments
        await _db!.insert('comments', {
          'caseId': caseId,
          'author': 'Concerned Citizen',
          'content': 'This needs to be investigated further. The amount of money involved is very concerning.',
          'date': DateTime.now().subtract(const Duration(days: 5)).toIso8601String(),
        });
        
        await _db!.insert('comments', {
          'caseId': caseId,
          'author': 'Transparency Advocate',
          'content': 'I have filed a FOIA request to get more details about these transactions.',
          'date': DateTime.now().subtract(const Duration(days: 2)).toIso8601String(),
        });
        
        // Add some sample fund allocation suggestions
        await _db!.insert('fund_allocations', {
          'caseId': caseId,
          'author': 'Education Expert',
          'suggestion': 'This money could have funded new computer labs in 20 rural schools, helping bridge the digital divide in education.',
          'upvotes': random.nextInt(50) + 10,
          'downvotes': random.nextInt(5),
        });
        
        await _db!.insert('fund_allocations', {
          'caseId': caseId,
          'author': 'Healthcare Professional',
          'suggestion': 'These funds could have provided advanced medical equipment to 5 regional hospitals, improving healthcare access for thousands.',
          'upvotes': random.nextInt(50) + 10,
          'downvotes': random.nextInt(5),
        });
      }
    }
  }
  
  Future<void> _loadCorruptionCases() async {
    // Load corruption cases
    final casesResult = await _db!.query('corruption_cases');
    final cases = casesResult.map((map) {
      return CorruptionCase(
        id: map['id'] as int,
        mpId: map['mpId'] as int,
        title: map['title'] as String,
        description: map['description'] as String,
        amount: map['amount'] as double,
        date: DateTime.parse(map['date'] as String),
        imageUrl: map['imageUrl'] as String,
        evidence: map['evidence'] as String,
        corruptionScore: map['corruptionScore'] as double,
        comments: [],
        fundAllocations: [],
        status: map['status'] as String,
        involvedEntities: map['involvedEntities'] is List 
            ? List<String>.from(map['involvedEntities'] as List)
            : (map['involvedEntities'] as String).split(', '),
      );
    }).toList();
    
    // Load comments and fund allocations for each case
    for (int i = 0; i < cases.length; i++) {
      final caseId = cases[i].id;
      
      // Load comments
      final commentsResult = await _db!.query(
        'comments',
        where: 'caseId = ?',
        whereArgs: [caseId],
      );
      
      final comments = commentsResult.map((map) => Comment(
        id: map['id'] as int,
        caseId: map['caseId'] as int,
        author: map['author'] as String,
        content: map['content'] as String,
        date: map['date'] as String,
      )).toList();
      
      // Load fund allocations
      final allocationsResult = await _db!.query(
        'fund_allocations',
        where: 'caseId = ?',
        whereArgs: [caseId],
      );
      
      final allocations = allocationsResult.map((map) => FundAllocation(
        id: map['id'] as int,
        caseId: map['caseId'] as int,
        author: map['author'] as String,
        suggestion: map['suggestion'] as String,
        upvotes: map['upvotes'] as int,
        downvotes: map['downvotes'] as int,
      )).toList();
      
      // Update the case with comments and fund allocations
      cases[i] = CorruptionCase(
        id: cases[i].id,
        mpId: cases[i].mpId,
        title: cases[i].title,
        description: cases[i].description,
        amount: cases[i].amount,
        date: cases[i].date,
        imageUrl: cases[i].imageUrl,
        evidence: cases[i].evidence,
        corruptionScore: cases[i].corruptionScore,
        comments: comments,
        fundAllocations: allocations,
        status: cases[i].status,
        involvedEntities: cases[i].involvedEntities,
      );
    }
    
    _corruptionCases = cases;
  }
  
  // Set a daily corruption case
  void _setDailyCorruptionCase() {
    try {
      if (_corruptionCases.isEmpty) {
        _dailyCorruptionCase = null;
        return;
      }
      
      // Sort by corruption score in descending order and take the first
      final sortedCases = List<CorruptionCase>.from(_corruptionCases)
        ..sort((a, b) => b.corruptionScore.compareTo(a.corruptionScore));
      
      // Set today's case
      _dailyCorruptionCase = sortedCases.first;
    } catch (e) {
      debugPrint('Error setting daily corruption case: $e');
      _dailyCorruptionCase = null;
    }
  }
  
  void _setLoading(bool loading) {
    _isLoading = loading;
    notifyListeners();
  }
  
  Future<void> refreshData() async {
    try {
      _setLoading(true);
      await _loadCorruptionCases();
      _setDailyCorruptionCase();
      _setLoading(false);
    } catch (e) {
      _error = 'Error refreshing data: $e';
      debugPrint(_error);
      _setLoading(false);
    }
  }
  
  // Get DatabasesPath depending on platform
  Future<String> getDbPath() async {
    if (kIsWeb) {
      return 'lithuania_tax.db';
    } else {
      return await getDatabasesPath();
    }
  }
  
  // Add a comment to a corruption case
  Future<void> addComment(int caseId, String author, String content) async {
    try {
      final id = await _db!.insert('comments', {
        'caseId': caseId,
        'author': author,
        'content': content,
        'date': DateTime.now().toIso8601String(),
      });
      
      final comment = Comment(
        id: id,
        caseId: caseId,
        author: author,
        content: content,
        date: DateTime.now().toIso8601String(),
      );
      
      // Find and update the case in memory
      final caseIndex = _corruptionCases.indexWhere((c) => c.id == caseId);
      if (caseIndex != -1) {
        final case_ = _corruptionCases[caseIndex];
        final updatedComments = List<Comment>.from(case_.comments)..add(comment);
        
        _corruptionCases[caseIndex] = CorruptionCase(
          id: case_.id,
          mpId: case_.mpId,
          title: case_.title,
          description: case_.description,
          amount: case_.amount,
          date: case_.date,
          imageUrl: case_.imageUrl,
          evidence: case_.evidence,
          corruptionScore: case_.corruptionScore,
          comments: updatedComments,
          fundAllocations: case_.fundAllocations,
          status: case_.status,
          involvedEntities: case_.involvedEntities,
        );
        
        // Update daily case if this is the daily case
        if (_dailyCorruptionCase?.id == caseId) {
          _dailyCorruptionCase = _corruptionCases[caseIndex];
        }
        
        notifyListeners();
      }
    } catch (e) {
      _error = 'Error adding comment: $e';
      debugPrint(_error);
      throw Exception(_error);
    }
  }
  
  // Add a fund allocation suggestion
  Future<void> addFundAllocation(int caseId, String author, String suggestion) async {
    try {
      final id = await _db!.insert('fund_allocations', {
        'caseId': caseId,
        'author': author,
        'suggestion': suggestion,
        'upvotes': 0,
        'downvotes': 0,
      });
      
      final allocation = FundAllocation(
        id: id,
        caseId: caseId,
        author: author,
        suggestion: suggestion,
        upvotes: 0,
        downvotes: 0,
      );
      
      // Find and update the case in memory
      final caseIndex = _corruptionCases.indexWhere((c) => c.id == caseId);
      if (caseIndex != -1) {
        final case_ = _corruptionCases[caseIndex];
        final updatedAllocations = List<FundAllocation>.from(case_.fundAllocations)..add(allocation);
        
        _corruptionCases[caseIndex] = CorruptionCase(
          id: case_.id,
          mpId: case_.mpId,
          title: case_.title,
          description: case_.description,
          amount: case_.amount,
          date: case_.date,
          imageUrl: case_.imageUrl,
          evidence: case_.evidence,
          corruptionScore: case_.corruptionScore,
          comments: case_.comments,
          fundAllocations: updatedAllocations,
          status: case_.status,
          involvedEntities: case_.involvedEntities,
        );
        
        // Update daily case if this is the daily case
        if (_dailyCorruptionCase?.id == caseId) {
          _dailyCorruptionCase = _corruptionCases[caseIndex];
        }
        
        notifyListeners();
      }
    } catch (e) {
      _error = 'Error adding fund allocation: $e';
      debugPrint(_error);
      throw Exception(_error);
    }
  }
  
  // Vote on a fund allocation
  Future<void> voteFundAllocation(int allocationId, bool isUpvote) async {
    try {
      // Find the allocation
      for (final case_ in _corruptionCases) {
        final allocationIndex = case_.fundAllocations.indexWhere((a) => a.id == allocationId);
        if (allocationIndex != -1) {
          // Update the vote in the database
          final column = isUpvote ? 'upvotes' : 'downvotes';
          final allocation = case_.fundAllocations[allocationIndex];
          final currentValue = isUpvote ? allocation.upvotes : allocation.downvotes;
          
          await _db!.update(
            'fund_allocations',
            {column: currentValue + 1},
            where: 'id = ?',
            whereArgs: [allocationId],
          );
          
          // Update in memory
          final updatedAllocation = FundAllocation(
            id: allocation.id,
            caseId: allocation.caseId,
            author: allocation.author,
            suggestion: allocation.suggestion,
            upvotes: isUpvote ? allocation.upvotes + 1 : allocation.upvotes,
            downvotes: isUpvote ? allocation.downvotes : allocation.downvotes + 1,
          );
          
          final updatedAllocations = List<FundAllocation>.from(case_.fundAllocations);
          updatedAllocations[allocationIndex] = updatedAllocation;
          
          final caseIndex = _corruptionCases.indexOf(case_);
          _corruptionCases[caseIndex] = CorruptionCase(
            id: case_.id,
            mpId: case_.mpId,
            title: case_.title,
            description: case_.description,
            amount: case_.amount,
            date: case_.date,
            imageUrl: case_.imageUrl,
            evidence: case_.evidence,
            corruptionScore: case_.corruptionScore,
            comments: case_.comments,
            fundAllocations: updatedAllocations,
            status: case_.status,
            involvedEntities: case_.involvedEntities,
          );
          
          // Update daily case if this is the daily case
          if (_dailyCorruptionCase?.id == case_.id) {
            _dailyCorruptionCase = _corruptionCases[caseIndex];
          }
          
          notifyListeners();
          return;
        }
      }
      
      throw Exception('Fund allocation not found');
    } catch (e) {
      _error = 'Error voting on fund allocation: $e';
      debugPrint(_error);
      throw Exception(_error);
    }
  }
  
  // Budget allocation methods
  List<BudgetAllocation> getBudgetAllocationsBySector(String sector) {
    return _budgetAllocations.where((allocation) => allocation.sector == sector).toList();
  }
  
  double getTotalAllocationForSector(String sector) {
    final allocations = getBudgetAllocationsBySector(sector);
    if (allocations.isEmpty) return 0;
    
    // Sum up all allocations for the sector
    return allocations.fold(0, (sum, allocation) => sum + allocation.sectoralAllocation);
  }
  
  List<String> getUniqueSectors() {
    final sectors = _budgetAllocations.map((allocation) => allocation.sector).toSet().toList();
    sectors.sort();
    return sectors;
  }
  
  List<String> getUniqueParties() {
    // Get parties from both MPs and public servants
    final Set<String> partySet = {};
    
    // Add parties from MPs
    for (final mp in _mps) {
      partySet.add(mp.party);
    }
    
    // Add parties from public servants
    for (final servant in _publicServants) {
      partySet.add(servant.party);
    }
    
    final parties = partySet.toList();
    parties.sort();
    return parties;
  }
  
  // Generate performance metrics for an MP based on their ID
  MPPerformance _generatePerformanceMetrics(int mpId) {
    // Use the MP ID to seed a consistent random value
    final random = math.Random(mpId);
    
    // Generate transparency rating (0-100)
    final transparency = 20.0 + random.nextDouble() * 80;
    
    // Generate invested amount (in thousands €)
    final invested = 100.0 + random.nextDouble() * 900;
    
    // Generate earned amount based on invested (allowing for some variability)
    final earnFactor = 0.4 + random.nextDouble() * 1.4; // Factor between 0.4 and 1.8
    final earned = invested * earnFactor;
    
    // Generate returned amount based on earned (allowing for some corruption)
    final returnFactor = 0.3 + random.nextDouble() * 0.7; // Factor between 0.3 and 1.0
    final returned = earned * returnFactor;
    
    // Calculate profit (can be negative)
    final profit = returned - invested;

    // Generate quality of life improvement rating (0-100)
    // For realism, this is somewhat correlated with profit and transparency
    // but with some randomness to represent other factors
    final baseQualityRating = (profit > 0 ? 40.0 : 20.0) + 
                            (transparency / 5.0) + 
                            (random.nextDouble() * 40.0);
    final qualityOfLifeImprovement = math.min(100.0, math.max(10.0, baseQualityRating));
    
    // Calculate average rating across all categories
    // Give different weights to different metrics
    final averageRating = (
      (profit > 0 ? 20 : 0) +    // Bonus for positive profit
      (transparency * 0.3) +      // 30% weight for transparency
      (qualityOfLifeImprovement * 0.4) + // 40% weight for quality of life
      ((returned / invested) * 100 * 0.3)  // 30% weight for return ratio
    );
    
    return MPPerformance(
      transparency: transparency,
      invested: invested,
      earned: earned,
      returned: returned,
      profit: profit,
      qualityOfLifeImprovement: qualityOfLifeImprovement,
      averageRating: math.min(100.0, averageRating),
    );
  }
  
  // Get a list of MPs sorted by performance rating (highest first)
  List<MP> getMPsByPerformance() {
    final rankedMPs = List<MP>.from(_mps);
    rankedMPs.sort((a, b) {
      final aRating = a.performance?.averageRating ?? 0;
      final bRating = b.performance?.averageRating ?? 0;
      return bRating.compareTo(aRating);
    });
    return rankedMPs;
  }
  
  Future<void> loadData() async {
    // ... existing code ...
    
    // Calculate corruption risk scores for budget allocations
    _calculateCorruptionRiskScores();
    
    // ... existing code ...
  }
  
  void _calculateCorruptionRiskScores() {
    for (var i = 0; i < _budgetAllocations.length; i++) {
      final allocation = _budgetAllocations[i];
      
      // Find related transactions for this company if not already set
      if (allocation.relatedTransactions == null) {
        final relatedTransactions = _transactions.where(
          (transaction) => 
            transaction.recipient == allocation.companyName || 
            transaction.sender == allocation.companyName
        ).toList();
        
        // Create a new allocation with the related transactions
        _budgetAllocations[i] = BudgetAllocation(
          companyName: allocation.companyName,
          sector: allocation.sector,
          sectoralAllocation: allocation.sectoralAllocation,
          companyGoal: allocation.companyGoal,
          deadline: allocation.deadline,
          officialReference: allocation.officialReference,
          companyRegistrationNumber: allocation.companyRegistrationNumber,
          companyAddress: allocation.companyAddress,
          companyWebsite: allocation.companyWebsite,
          imageUrl: allocation.imageUrl,
          shareholders: allocation.shareholders,
          directors: allocation.directors,
          officialDocumentUrl: allocation.officialDocumentUrl,
          allocatedAmount: allocation.allocatedAmount,
          relatedTransactions: relatedTransactions,
          corruptionRiskScore: _corruptionAnalyzer.analyzeAllocationRisk(
            allocation,
            _mps,
            _transactions,
            _corruptionCases,
          ),
        );
      }
    }
  }
  
  List<BudgetAllocation> getHighRiskAllocations() {
    return _budgetAllocations
        .where((allocation) => allocation.corruptionRiskScore != null && 
                              allocation.corruptionRiskScore! >= 0.6)
        .toList();
  }
  
  List<app_models.Transaction> getSuspiciousTransactions() {
    return _corruptionAnalyzer.findSuspiciousTransactions(_transactions);
  }
  
  Map<String, List<String>> getMPCompanyConnections() {
    return _corruptionAnalyzer.findMPCompanyConnections(_mps, _budgetAllocations);
  }
  
  // Calculate total allocations for each sector
  void _calculateSectorTotals() {
    _sectorTotals = {};
    final sectors = getUniqueSectors();
    
    for (final sector in sectors) {
      final allocations = getBudgetAllocationsBySector(sector);
      double sectorTotal = 0;
      
      for (final allocation in allocations) {
        sectorTotal += allocation.sectoralAllocation;
      }
      
      _sectorTotals[sector] = sectorTotal;
    }
    
    debugPrint('Calculated sector totals: $_sectorTotals');
  }
  
  // Generate mock data for previous year and sector metrics
  void _generateMockComparisonData() {
    final random = math.Random();
    _previousYearSectorTotals = {};
    _sectorMetrics = {};
    
    for (final sector in _sectorTotals.keys) {
      // Previous year data (generally 80-95% of current year)
      final currentValue = _sectorTotals[sector] ?? 0;
      final reductionFactor = 0.8 + (random.nextDouble() * 0.15);
      _previousYearSectorTotals[sector] = currentValue * reductionFactor;
      
      // Sector metrics (GDP contribution, employment, etc.)
      _sectorMetrics[sector] = 0.01 + (random.nextDouble() * 0.15); // 1-16% contribution to GDP
    }
  }
  
  // Get sectors that might be overallocated based on metrics
  List<String> getOverallocatedSectors() {
    final corruptionAnalyzer = CorruptionAnalyzerService();
    return corruptionAnalyzer.findOverallocatedSectors(
      _sectorTotals,
      _previousYearSectorTotals,
      _sectorMetrics
    );
  }
  
  // Get companies operating in multiple sectors (potential risk indicator)
  List<String> getMultiSectorCompanies() {
    final corruptionAnalyzer = CorruptionAnalyzerService();
    return corruptionAnalyzer.findMultiSectorCompanies(_budgetAllocations);
  }

  // Convert MP to PublicServant
  PublicServant _convertMPToPublicServant(MP mp) {
    return PublicServant.fromMP(mp, 
      pendingContributions: _pendingContributions
          .where((contribution) => contribution.publicServantId == mp.id)
          .toList());
  }

  // Get public servant by ID
  PublicServant? getPublicServantById(int id) {
    try {
      if (_publicServants.isNotEmpty) {
        return _publicServants.firstWhere((ps) => ps.id == id);
      } else {
        // Convert from MP if public servants list is empty
        final mp = _mps.firstWhere((mp) => mp.id == id);
        return _convertMPToPublicServant(mp);
      }
    } catch (e) {
      return null;
    }
  }

  // Get source URL for specific information
  String getSourceUrl(String sourceType) {
    return _officialSources[sourceType] ?? 'https://data.gov.lt/en';
  }

  // Load pending contributions from storage or create empty list
  Future<void> _loadPendingContributions() async {
    try {
      // Try to load from assets
      final contributionsString = await rootBundle.loadString('assets/data/pending_contributions.json');
      final contributionsData = json.decode(contributionsString) as List;
      _pendingContributions = contributionsData
          .map((data) => UserContribution.fromJson(data))
          .toList();
    } catch (e) {
      // Create empty list if no file exists
      debugPrint('No pending contributions file found: $e');
      _pendingContributions = [];
    }
  }

  // Add a new asset declaration for a public servant
  Future<void> addAssetDeclaration(AssetDeclaration assetDeclaration) async {
    try {
      // Find the public servant
      final publicServantIndex = _publicServants.indexWhere(
          (ps) => ps.id == assetDeclaration.publicServantId);
      
      if (publicServantIndex != -1) {
        // Add the asset declaration to the public servant
        _publicServants[publicServantIndex] = 
            _publicServants[publicServantIndex].copyWithNewAssetDeclaration(assetDeclaration);
        
        notifyListeners();
      } else {
        throw Exception('Public servant not found');
      }
    } catch (e) {
      _error = 'Error adding asset declaration: $e';
      debugPrint(_error);
      throw Exception(_error);
    }
  }

  // Submit a user contribution for review
  Future<void> submitUserContribution(UserContribution contribution) async {
    try {
      // Add the contribution to the pending list
      _pendingContributions.add(contribution);
      
      // Update the public servant with the pending contribution
      final publicServantIndex = _publicServants.indexWhere(
          (ps) => ps.id == contribution.publicServantId);
      
      if (publicServantIndex != -1) {
        _publicServants[publicServantIndex] = 
            _publicServants[publicServantIndex].addPendingContribution(contribution);
      }
      
      notifyListeners();
    } catch (e) {
      _error = 'Error submitting contribution: $e';
      debugPrint(_error);
      throw Exception(_error);
    }
  }

  // Approve a user contribution
  Future<void> approveUserContribution(int contributionId) async {
    try {
      // Find the contribution
      final contribution = _pendingContributions.firstWhere(
          (c) => c.id == contributionId);
      
      // Find the public servant
      final publicServantIndex = _publicServants.indexWhere(
          (ps) => ps.id == contribution.publicServantId);
      
      if (publicServantIndex != -1) {
        // Approve the contribution
        _publicServants[publicServantIndex] = 
            _publicServants[publicServantIndex].approveContribution(contributionId);
        
        // Remove from the pending list
        _pendingContributions.removeWhere((c) => c.id == contributionId);
        
        notifyListeners();
      } else {
        throw Exception('Public servant not found');
      }
    } catch (e) {
      _error = 'Error approving contribution: $e';
      debugPrint(_error);
      throw Exception(_error);
    }
  }

  // Reject a user contribution
  Future<void> rejectUserContribution(int contributionId) async {
    try {
      // Find the contribution
      final contribution = _pendingContributions.firstWhere(
          (c) => c.id == contributionId);
      
      // Find the public servant
      final publicServantIndex = _publicServants.indexWhere(
          (ps) => ps.id == contribution.publicServantId);
      
      if (publicServantIndex != -1) {
        // Reject the contribution
        _publicServants[publicServantIndex] = 
            _publicServants[publicServantIndex].rejectContribution(contributionId);
        
        // Remove from the pending list
        _pendingContributions.removeWhere((c) => c.id == contributionId);
        
        notifyListeners();
      } else {
        throw Exception('Public servant not found');
      }
    } catch (e) {
      _error = 'Error rejecting contribution: $e';
      debugPrint(_error);
      throw Exception(_error);
    }
  }

  // Get asset declarations for a public servant
  List<AssetDeclaration> getAssetDeclarationsForPublicServant(int publicServantId) {
    final publicServant = getPublicServantById(publicServantId);
    return publicServant?.assetDeclarations ?? [];
  }

  // Get pending contributions for a public servant
  List<UserContribution> getPendingContributionsForPublicServant(int publicServantId) {
    return _pendingContributions
        .where((contribution) => contribution.publicServantId == publicServantId)
        .toList();
  }
} 