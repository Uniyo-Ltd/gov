import 'dart:convert';
import 'dart:math';
import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:intl/intl.dart';
import 'package:path/path.dart';
import 'package:sqflite/sqflite.dart';
import '../models/mp.dart';
import '../models/transaction.dart' as app_models;
import '../models/corruption_case.dart';

class DataProvider extends ChangeNotifier {
  Database? _db;
  List<MP> _mps = [];
  List<app_models.Transaction> _transactions = [];
  List<CorruptionCase> _corruptionCases = [];
  CorruptionCase? _dailyCorruptionCase;
  bool _isLoading = true;
  String _error = '';
  final bool _useInMemoryData = kIsWeb; // For web, we'll default to in-memory mode if DB fails
  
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
  CorruptionCase? get dailyCorruptionCase => _dailyCorruptionCase;
  
  List<app_models.Transaction> getTransactionsForMP(int mpId) {
    return _transactions.where((t) => t.mpId == mpId).toList();
  }

  List<CorruptionCase> getCorruptionCasesForMP(int mpId) {
    return _corruptionCases.where((c) => c.mpId == mpId).toList();
  }
  
  // Filtered lists
  List<CorruptionCase> getCasesByMP(int mpId) => 
      _corruptionCases.where((c) => c.mpId == mpId).toList();
      
  // Initialization
  Future<void> initialize() async {
    try {
      _setLoading(true);
      
      // Load data from assets first (we'll need this regardless of DB status)
      await _loadAssetsData();
      
      // Try to initialize database, if it fails on web we'll use in-memory mode
      try {
        if (!_useInMemoryData) {
          await _initializeDatabase();
          await _saveDataToDb();
          await _loadFromDb();
        } else {
          await _generateInMemoryData();
        }
      } catch (e) {
        debugPrint('Database error: $e');
        if (kIsWeb) {
          // Fallback to in-memory mode on web
          await _generateInMemoryData();
        } else {
          // On mobile, rethrow the error
          rethrow;
        }
      }
      
      _setDailyCorruptionCase();
      _setLoading(false);
    } catch (e) {
      _error = 'Error initializing data: $e';
      debugPrint(_error);
      _setLoading(false);
      
      // If we're on web, try to continue with empty data
      if (kIsWeb) {
        _mps = [];
        _transactions = [];
        _corruptionCases = [];
        _dailyCorruptionCase = null;
      }
    }
  }
  
  // Load data from assets only
  Future<void> _loadAssetsData() async {
    try {
      // Load MPs from assets
      final mpsString = await rootBundle.loadString('assets/data/mps.json');
      final mpsData = json.decode(mpsString) as List;
      
      // Convert remote URLs to placeholder values to avoid CORS issues
      final convertedMpsData = mpsData.map((data) {
        // Make a copy of the data
        final Map<String, dynamic> updatedData = Map<String, dynamic>.from(data);
        
        // Replace remote URLs with empty strings - we'll use placeholder icons
        if (updatedData.containsKey('profileImageUrl') || updatedData.containsKey('imageUrl')) {
          updatedData['profileImageUrl'] = '';
          if (updatedData.containsKey('imageUrl')) {
            updatedData['imageUrl'] = '';
          }
        }
        
        return updatedData;
      }).toList();
      
      _mps = convertedMpsData.map((data) => MP.fromJson(data)).toList();
      
      // Load transactions from assets
      final transactionsString = await rootBundle.loadString('assets/data/transactions.json');
      final transactionsData = json.decode(transactionsString) as List;
      _transactions = transactionsData.map((data) => app_models.Transaction.fromJson(data)).toList();
      
      // If corruption cases are available, load them too, replacing image URLs
      try {
        final corruptionCasesString = await rootBundle.loadString('assets/data/corruption_cases.json');
        final corruptionCasesData = json.decode(corruptionCasesString) as List;
        
        // Convert remote URLs to placeholders
        final convertedCasesData = corruptionCasesData.map((data) {
          // Make a copy of the data
          final Map<String, dynamic> updatedData = Map<String, dynamic>.from(data);
          
          // Replace imageUrl with empty string - we'll use placeholder icons
          if (updatedData.containsKey('imageUrl')) {
            updatedData['imageUrl'] = '';
          }
          
          return updatedData;
        }).toList();
        
        _corruptionCases = convertedCasesData.map((data) => CorruptionCase.fromMap(data)).toList();
      } catch (e) {
        debugPrint('Error loading corruption cases from assets: $e');
        // Will be generated later
      }
    } catch (e) {
      debugPrint('Error loading assets: $e');
      // Create some dummy data if assets fail to load
      _createDummyData();
    }
  }
  
  // Create dummy data if asset loading fails
  void _createDummyData() {
    // Use empty strings for image URLs - we'll use placeholder icons instead
    final sampleImageUrls = ['', '', '', '', '', ''];
    
    // Sample real party names
    final parties = [
      'Tėvynės Sąjunga',
      'Liberalų Sąjūdis',
      'Laisvės Partija',
      'Tautos ir Teisingumo Sąjunga',
      'Lietuvos socialdemokratų partija',
    ];
    
    // Create a few MPs
    _mps = List.generate(5, (index) => MP(
      id: index + 1,
      name: 'Sample MP ${index + 1}',
      party: parties[index % parties.length],
      imageUrl: sampleImageUrls[index % sampleImageUrls.length],
    ));
    
    // Create some transactions
    final random = Random();
    _transactions = List.generate(20, (index) => app_models.Transaction(
      id: index + 1,
      mpId: _mps[random.nextInt(_mps.length)].id,
      date: DateTime.now().subtract(Duration(days: random.nextInt(365))).toIso8601String(),
      amount: random.nextDouble() * 100000,
      source: 'Source ${random.nextInt(5) + 1}',
      recipient: 'Recipient ${random.nextInt(5) + 1}',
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
    final random = Random();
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
          date: DateTime.now().subtract(Duration(days: random.nextInt(90))).toIso8601String(),
          imageUrl: imageUrl,
          evidence: 'Multiple large transactions with minimal oversight were identified.',
          corruptionScore: corruptionScore,
          comments: comments,
          fundAllocations: allocations,
        ));
      }
    }
    
    // Ensure we have at least one case
    if (cases.isEmpty && _mps.isNotEmpty) {
      final mp = _mps.first;
      final caseId = DateTime.now().millisecondsSinceEpoch;
      final imageUrl = sampleCaseImages[random.nextInt(sampleCaseImages.length)];
      
      cases.add(CorruptionCase(
        id: caseId,
        mpId: mp.id,
        title: 'Sample corruption case for ${mp.name}',
        description: 'This is a sample case generated for demonstration purposes.',
        amount: 75000,
        date: DateTime.now().subtract(const Duration(days: 30)).toIso8601String(),
        imageUrl: imageUrl,
        evidence: 'This is sample evidence for demonstration purposes.',
        corruptionScore: 0.75,
        comments: [],
        fundAllocations: [],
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
    final random = Random();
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
      final caseId = map['id'] as int;
      return CorruptionCase(
        id: caseId,
        mpId: map['mpId'] as int,
        title: map['title'] as String,
        description: map['description'] as String,
        amount: map['amount'] as double,
        date: map['date'] as String,
        imageUrl: map['imageUrl'] as String,
        evidence: map['evidence'] as String,
        corruptionScore: map['corruptionScore'] as double,
        comments: [],
        fundAllocations: [],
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
      );
    }
    
    _corruptionCases = cases;
  }
  
  void _setDailyCorruptionCase() {
    if (_corruptionCases.isNotEmpty) {
      // For demo purposes, use the case with the highest corruption score as the daily case
      _corruptionCases.sort((a, b) => b.corruptionScore.compareTo(a.corruptionScore));
      _dailyCorruptionCase = _corruptionCases.first;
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
} 