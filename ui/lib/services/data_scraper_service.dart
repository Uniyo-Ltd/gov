import 'dart:convert';
import 'package:http/http.dart' as http;
import '../models/budget_allocation.dart';
import '../models/transaction.dart';
import '../models/mp.dart';
import '../models/corruption_case.dart';

class DataScraperService {
  // Singleton pattern
  static final DataScraperService _instance = DataScraperService._internal();
  factory DataScraperService() => _instance;
  DataScraperService._internal();

  // Main data sources for Lithuania
  static const String publicProcurementUrl = 'https://viesiejipirkimai.lt/epps/quickSearchAction.do';
  static const String registryDataUrl = 'https://www.registrucentras.lt/en/';
  static const String parliamentDataUrl = 'https://www.lrs.lt/sip/portal.show';
  static const String companyInfoUrl = 'https://rekvizitai.vz.lt/en/company/';
  static const String taxDataUrl = 'https://www.vmi.lt/';
  static const String ethicsDataUrl = 'https://www.vtek.lt/';
  static const String financialDataUrl = 'https://lietuvosfinansai.lt/';
  static const String budgetDataUrl = 'https://finmin.lrv.lt/en/';
  static const String openDataUrl = 'https://data.gov.lt/en/';

  /// Fetches the latest public procurement contracts
  Future<List<Map<String, dynamic>>> fetchLatestContracts({int limit = 100}) async {
    try {
      // In a real implementation, this would use proper web scraping or API calls
      // For demonstration purposes, we're simulating the data fetch
      await Future.delayed(const Duration(seconds: 1)); // Simulate network request
      
      List<Map<String, dynamic>> contracts = [];
      
      // Sample data based on the examples provided
      contracts.add({
        'id': '1470610',
        'title': 'Konsultacijos',
        'contracting_authority': 'Valstybės vaiko teisių apsaugos ir įvaikinimo tarnyba',
        'publication_date': '2025-03-03',
        'deadline': '2025-03-14',
        'procedure_type': 'Open',
        'value': 40000.0,
      });
      
      contracts.add({
        'id': '1481851',
        'title': 'Daugiabučio namo atnaujinimas',
        'contracting_authority': 'Plungės būstas',
        'publication_date': '2025-03-03',
        'deadline': '2025-03-12',
        'procedure_type': 'Open',
        'value': 0.0,
      });
      
      contracts.add({
        'id': '1414504',
        'title': 'Kelionių organizavimo paslaugos',
        'contracting_authority': 'Kauno miesto savivaldybė',
        'publication_date': '2025-03-03',
        'deadline': '2025-04-02',
        'procedure_type': 'Open',
        'value': 1050000.0,
      });
      
      return contracts;
    } catch (e) {
      print('Error fetching contracts: $e');
      return [];
    }
  }

  /// Fetches company information including shareholders
  Future<Map<String, dynamic>?> fetchCompanyInfo(String companyName) async {
    try {
      // In a real implementation, this would scrape the company data
      // For demonstration purposes, we're simulating the data
      await Future.delayed(const Duration(seconds: 1)); // Simulate network request
      
      // Simulated data for a few companies mentioned in the requirements
      Map<String, Map<String, dynamic>> companiesData = {
        'AB "Ignitis grupė"': {
          'name': 'AB "Ignitis grupė"',
          'registration_number': '301844044',
          'address': 'Laisvės pr. 10, LT-04215 Vilnius',
          'website': 'https://www.ignitisgrupe.lt',
          'sector': 'Energy',
          'shareholders': [
            {
              'name': 'Lithuanian State',
              'ownership': 73.08,
              'title': 'Majority Shareholder',
            },
            {
              'name': 'Institutional and retail investors',
              'ownership': 26.92,
            }
          ],
          'directors': [
            {
              'name': 'Darius Maikštėnas',
              'position': 'CEO',
              'known_associations': ['Lithuanian Business Confederation']
            }
          ]
        },
        'UAB ILTE': {
          'name': 'UAB ILTE',
          'registration_number': '123456789',
          'address': 'Sample Address, Vilnius',
          'shareholders': [
            {
              'name': 'Dainius Vilčinskas',
              'ownership': 100.0,
              'title': 'Owner',
            }
          ]
        },
        'AB KN Energies': {
          'name': 'AB KN Energies',
          'registration_number': '123456789',
          'address': 'Sample Address, Klaipėda',
          'shareholders': [
            {
              'name': 'Lithuanian State',
              'ownership': 72.32,
              'title': 'Majority Shareholder',
            }
          ],
          'directors': [
            {
              'name': 'Darius Šilenskis',
              'position': 'CEO',
            }
          ]
        }
      };
      
      return companiesData[companyName];
    } catch (e) {
      print('Error fetching company info: $e');
      return null;
    }
  }

  /// Fetches the state budget allocations for 2025
  Future<List<BudgetAllocation>> fetchBudgetAllocations() async {
    try {
      // In a real implementation, this would pull from actual data sources
      // For demonstration, we're using the table data provided in requirements
      await Future.delayed(const Duration(seconds: 1)); // Simulate network request
      
      List<Map<String, dynamic>> allocationsData = [
        {
          'companyName': 'AB "Ignitis grupė"',
          'sector': 'Energy',
          'sectoralAllocation': 790.5,
          'companyGoal': 'Energy production, green transition',
          'deadline': '2030',
          'officialReference': '2025 State Budget of Lithuania',
          'companyRegistrationNumber': '301844044',
          'companyAddress': 'Laisvės pr. 10, LT-04215 Vilnius',
          'companyWebsite': 'https://www.ignitisgrupe.lt',
        },
        {
          'companyName': 'VĮ Ignalinos atominė elektrinė',
          'sector': 'Energy',
          'sectoralAllocation': 790.5,
          'companyGoal': 'Nuclear decommissioning',
          'deadline': '2038',
          'officialReference': '2025 State Budget of Lithuania',
        },
        {
          'companyName': 'AB "KN Energies"',
          'sector': 'Energy',
          'sectoralAllocation': 790.5,
          'companyGoal': 'Energy storage, renewable integration',
          'deadline': '2030',
          'officialReference': '2025 State Budget of Lithuania',
        },
        {
          'companyName': 'AB "EPSO-G"',
          'sector': 'Energy',
          'sectoralAllocation': 790.5,
          'companyGoal': 'Energy transmission, grid stability',
          'deadline': '2030',
          'officialReference': '2025 State Budget of Lithuania',
        },
        {
          'companyName': 'AB "Lietuvos geležinkeliai"',
          'sector': 'Transport & Communications',
          'sectoralAllocation': 1168.0,
          'companyGoal': 'Railway transport, infrastructure upgrades',
          'deadline': '2025',
          'officialReference': '2025 State Budget of Lithuania',
        },
        // Add more entries from the table as needed
      ];
      
      // Convert the raw data to BudgetAllocation objects
      List<BudgetAllocation> allocations = [];
      for (var data in allocationsData) {
        // Fetch shareholders and directors for the company
        final companyInfo = await fetchCompanyInfo(data['companyName']);
        List<Shareholder> shareholders = [];
        List<Director> directors = [];
        
        if (companyInfo != null) {
          if (companyInfo['shareholders'] != null) {
            for (var sh in companyInfo['shareholders']) {
              shareholders.add(Shareholder(
                name: sh['name'],
                ownership: sh['ownership'],
                title: sh['title'],
                imageUrl: sh['imageUrl'],
                knownAssociations: sh['known_associations'] != null 
                  ? List<String>.from(sh['known_associations']) 
                  : null,
              ));
            }
          }
          
          if (companyInfo['directors'] != null) {
            for (var dir in companyInfo['directors']) {
              directors.add(Director(
                name: dir['name'],
                position: dir['position'],
                imageUrl: dir['imageUrl'],
                knownAssociations: dir['known_associations'] != null 
                  ? List<String>.from(dir['known_associations']) 
                  : null,
              ));
            }
          }
        }
        
        allocations.add(BudgetAllocation(
          companyName: data['companyName'],
          sector: data['sector'],
          sectoralAllocation: data['sectoralAllocation'],
          companyGoal: data['companyGoal'],
          deadline: data['deadline'],
          officialReference: data['officialReference'],
          companyRegistrationNumber: data['companyRegistrationNumber'],
          companyAddress: data['companyAddress'],
          companyWebsite: data['companyWebsite'],
          shareholders: shareholders,
          directors: directors,
        ));
      }
      
      return allocations;
    } catch (e) {
      print('Error fetching budget allocations: $e');
      return [];
    }
  }

  /// Fetches MPs and government officials data
  Future<List<MP>> fetchMPs() async {
    try {
      // In a real implementation, this would pull from actual data sources
      // For demonstration, we're creating sample data
      await Future.delayed(const Duration(seconds: 1)); // Simulate network request
      
      List<Map<String, dynamic>> mpsData = [
        {
          'id': 1,
          'name': 'Gitanas Nausėda',
          'party': 'Independent',
          'district': 'National',
          'electionDate': '2020-05-12',
          'contacts': [
            {'type': 'Email', 'value': 'kanceliarija@prezidentas.lt'},
            {'type': 'Office', 'value': 'Presidential Palace, Vilnius'},
          ],
          'declarationLink': 'https://www.vtek.lt/',
        },
        {
          'id': 2,
          'name': 'Gintautas Paluckas',
          'party': 'Social Democratic Party',
          'district': 'National',
          'electionDate': '2024-01-15',
          'contacts': [
            {'type': 'Email', 'value': 'info@lrv.lt'},
            {'type': 'Office', 'value': 'Government Building, Vilnius'},
          ],
          'declarationLink': 'https://www.vtek.lt/',
        },
        {
          'id': 3,
          'name': 'Gintarė Skaistė',
          'party': 'Homeland Union',
          'district': 'National',
          'electionDate': '2020-12-11',
          'contacts': [
            {'type': 'Email', 'value': 'info@finmin.lt'},
            {'type': 'Office', 'value': 'Ministry of Finance, Vilnius'},
          ],
          'declarationLink': 'https://www.vtek.lt/',
        },
        {
          'id': 4,
          'name': 'Saulius Skvernelis',
          'party': 'Democrats "For Lithuania"',
          'district': 'National',
          'electionDate': '2024-01-12',
          'contacts': [
            {'type': 'Email', 'value': 'priim@lrs.lt'},
            {'type': 'Office', 'value': 'Seimas Building, Vilnius'},
          ],
          'declarationLink': 'https://www.vtek.lt/',
        },
        // Additional MPs would be added here in a full implementation
      ];
      
      // Convert the raw data to MP objects
      List<MP> mps = [];
      for (var data in mpsData) {
        mps.add(MP(
          id: data['id'],
          name: data['name'], 
          party: data['party'],
          imageUrl: '',
        ));
      }
      
      return mps;
    } catch (e) {
      print('Error fetching MPs: $e');
      return [];
    }
  }

  /// Scans for potential corruption cases based on the data
  Future<List<CorruptionCase>> scanForCorruptionCases(
    List<BudgetAllocation> allocations,
    List<MP> mps,
    List<Transaction> transactions
  ) async {
    // This would use the CorruptionAnalyzerService in a real implementation
    // For demonstration, we're creating sample data
    await Future.delayed(const Duration(seconds: 1)); // Simulate processing time
    
    List<CorruptionCase> cases = [];
    
    // Sample case
    cases.add(CorruptionCase(
      id: 1,
      mpId: 3, // Linked to the Finance Minister for demonstration
      title: 'Suspicious Transport Sector Allocation',
      description: 'Multiple transport companies received funding significantly above market rates for similar services. Several companies share board members with ties to current officials.',
      amount: 1250000.0,
      date: DateTime.now().subtract(const Duration(days: 30)),
      imageUrl: '',
      evidence: 'Multiple contracts found on viesiejipirkimai.lt with values 30-40% above market rate. Board member connections identified through registrucentras.lt database.',
      corruptionScore: 0.78,
      comments: [],
      fundAllocations: [],
      status: 'Ongoing',
      involvedEntities: ['AB "Lietuvos geležinkeliai"', 'UAB "Transport Consulting"'],
    ));
    
    return cases;
  }

  /// Analyzes transactions for suspicious patterns
  Future<List<Transaction>> analyzeSuspiciousTransactions(List<Transaction> transactions) async {
    // This would use the CorruptionAnalyzerService in a real implementation
    // For demonstration, we're filtering based on simple patterns
    await Future.delayed(const Duration(seconds: 1)); // Simulate processing time
    
    List<Transaction> suspicious = [];
    
    // Simple filtering logic - would be much more sophisticated in reality
    for (var transaction in transactions) {
      // Flag large round-number transactions
      if (transaction.amount >= 10000 && transaction.amount % 10000 == 0) {
        suspicious.add(transaction);
      }
      
      // Flag transactions just below thresholds (common avoidance technique)
      if ((transaction.amount > 9800 && transaction.amount < 10000) ||
          (transaction.amount > 99800 && transaction.amount < 100000)) {
        suspicious.add(transaction);
      }
    }
    
    return suspicious;
  }
} 