import 'dart:async';
import 'dart:math';
import 'package:sqflite_common_ffi_web/sqflite_ffi_web.dart';
import 'package:sqflite_common_ffi/sqflite_ffi.dart';
import 'package:sqflite_common/sqlite_api.dart';
import '../models/corruption_case.dart';

class DatabaseService {
  static const _databaseName = "lithuania_tax_transparency.db";
  static const _databaseVersion = 1;
  
  static Database? _database;
  
  // Make this a singleton class
  static final DatabaseService _instance = DatabaseService._privateConstructor();
  DatabaseService._privateConstructor();
  
  factory DatabaseService() {
    return _instance;
  }
  
  Future<Database> get database async {
    if (_database != null) return _database!;
    
    _database = await _initDatabase();
    return _database!;
  }
  
  Future<Database> _initDatabase() async {
    // Initialize FFI for web
    databaseFactory = databaseFactoryFfiWeb;
    
    final db = await databaseFactory.openDatabase(
      _databaseName,
      options: OpenDatabaseOptions(
        version: _databaseVersion,
        onCreate: _onCreate,
      ),
    );
    
    return db;
  }
  
  Future<void> _onCreate(Database db, int version) async {
    // Create corruption cases table
    await db.execute('''
      CREATE TABLE corruption_cases (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        description TEXT NOT NULL,
        amount REAL NOT NULL,
        date TEXT NOT NULL,
        mp_id TEXT NOT NULL,
        mp_name TEXT NOT NULL,
        evidence TEXT NOT NULL,
        image_url TEXT NOT NULL,
        corruption_score REAL NOT NULL
      )
    ''');
    
    // Create comments table
    await db.execute('''
      CREATE TABLE comments (
        id TEXT PRIMARY KEY,
        case_id TEXT NOT NULL,
        user_name TEXT NOT NULL,
        text TEXT NOT NULL,
        timestamp TEXT NOT NULL,
        FOREIGN KEY (case_id) REFERENCES corruption_cases (id) ON DELETE CASCADE
      )
    ''');
    
    // Create fund allocation suggestions table
    await db.execute('''
      CREATE TABLE fund_allocations (
        id TEXT PRIMARY KEY,
        case_id TEXT NOT NULL,
        user_name TEXT NOT NULL,
        suggestion TEXT NOT NULL,
        timestamp TEXT NOT NULL,
        upvotes INTEGER NOT NULL DEFAULT 0,
        downvotes INTEGER NOT NULL DEFAULT 0,
        FOREIGN KEY (case_id) REFERENCES corruption_cases (id) ON DELETE CASCADE
      )
    ''');
    
    // Insert some sample data
    await _insertSampleData(db);
  }
  
  Future<void> _insertSampleData(Database db) async {
    // Insert sample corruption cases
    final caseId1 = 'case-${DateTime.now().millisecondsSinceEpoch}-1';
    await db.insert('corruption_cases', {
      'id': caseId1,
      'title': 'Suspicious Government Contract',
      'description': 'A government contract worth €2.5 million was awarded to a company with ties to an MP without proper bidding process.',
      'amount': 2500000.0,
      'date': DateTime.now().subtract(const Duration(days: 30)).toIso8601String(),
      'mp_id': 'mp-1',
      'mp_name': 'Jonas Petraitis',
      'evidence': 'The company is owned by the MP\'s brother-in-law and was formed just 2 months before the contract was awarded.',
      'image_url': 'https://images.unsplash.com/photo-1589578527966-fdac0f44566c',
      'corruption_score': 0.85,
    });
    
    final caseId2 = 'case-${DateTime.now().millisecondsSinceEpoch}-2';
    await db.insert('corruption_cases', {
      'id': caseId2,
      'title': 'Inflated Road Construction Project',
      'description': 'A road construction project\'s budget was inflated by 40% compared to similar projects in neighboring regions.',
      'amount': 4800000.0,
      'date': DateTime.now().subtract(const Duration(days: 60)).toIso8601String(),
      'mp_id': 'mp-2',
      'mp_name': 'Ona Kazlauskienė',
      'evidence': 'Independent audit revealed that materials costs were marked up by 40-60% compared to market rates.',
      'image_url': 'https://images.unsplash.com/photo-1541888946425-d81bb19240f5',
      'corruption_score': 0.78,
    });
    
    // Insert sample comments
    await db.insert('comments', {
      'id': 'comment-${DateTime.now().millisecondsSinceEpoch}-1',
      'case_id': caseId1,
      'user_name': 'Concerned Citizen',
      'text': 'This is outrageous! How can they get away with this?',
      'timestamp': DateTime.now().subtract(const Duration(days: 25)).toIso8601String(),
    });
    
    await db.insert('comments', {
      'id': 'comment-${DateTime.now().millisecondsSinceEpoch}-2',
      'case_id': caseId1,
      'user_name': 'Tax Expert',
      'text': 'The procurement process clearly violated Section 17 of the Public Procurement Law.',
      'timestamp': DateTime.now().subtract(const Duration(days: 20)).toIso8601String(),
    });
    
    // Insert sample fund allocation suggestions
    await db.insert('fund_allocations', {
      'id': 'allocation-${DateTime.now().millisecondsSinceEpoch}-1',
      'case_id': caseId1,
      'user_name': 'Education Advocate',
      'suggestion': 'This money could have funded 5 new school computer labs across rural Lithuania.',
      'timestamp': DateTime.now().subtract(const Duration(days: 18)).toIso8601String(),
      'upvotes': 24,
      'downvotes': 2,
    });
    
    await db.insert('fund_allocations', {
      'id': 'allocation-${DateTime.now().millisecondsSinceEpoch}-2',
      'case_id': caseId1,
      'user_name': 'Healthcare Worker',
      'suggestion': 'This amount could have purchased 3 new ambulances for rural communities.',
      'timestamp': DateTime.now().subtract(const Duration(days: 15)).toIso8601String(),
      'upvotes': 42,
      'downvotes': 5,
    });
  }
  
  Future<void> initDatabase() async {
    await database;
  }
  
  // Get all corruption cases with their comments and fund allocations
  Future<List<CorruptionCase>> getCorruptionCases() async {
    final db = await database;
    
    // Get all corruption cases
    final casesResult = await db.query('corruption_cases');
    final cases = casesResult.map((row) => _corruptionCaseFromMap(row)).toList();
    
    // For each case, get its comments and fund allocations
    for (var i = 0; i < cases.length; i++) {
      final caseId = cases[i].id;
      
      // Get comments
      final commentsResult = await db.query(
        'comments',
        where: 'case_id = ?',
        whereArgs: [caseId],
      );
      final comments = commentsResult.map((row) => _commentFromMap(row)).toList();
      
      // Get fund allocations
      final allocationsResult = await db.query(
        'fund_allocations',
        where: 'case_id = ?',
        whereArgs: [caseId],
      );
      final allocations = allocationsResult.map((row) => _fundAllocationFromMap(row)).toList();
      
      // Create a new case with the comments and allocations
      cases[i] = CorruptionCase(
        id: cases[i].id,
        title: cases[i].title,
        description: cases[i].description,
        amount: cases[i].amount,
        date: cases[i].date,
        mpId: cases[i].mpId,
        mpName: cases[i].mpName,
        evidence: cases[i].evidence,
        imageUrl: cases[i].imageUrl,
        corruptionScore: cases[i].corruptionScore,
        comments: comments,
        fundAllocations: allocations,
      );
    }
    
    return cases;
  }
  
  // Add a comment to a corruption case
  Future<void> addComment(String caseId, String comment, String userName) async {
    final db = await database;
    
    await db.insert('comments', {
      'id': 'comment-${DateTime.now().millisecondsSinceEpoch}-${Random().nextInt(1000)}',
      'case_id': caseId,
      'user_name': userName,
      'text': comment,
      'timestamp': DateTime.now().toIso8601String(),
    });
  }
  
  // Add a fund allocation suggestion
  Future<void> addFundAllocationSuggestion(String caseId, String suggestion, String userName) async {
    final db = await database;
    
    await db.insert('fund_allocations', {
      'id': 'allocation-${DateTime.now().millisecondsSinceEpoch}-${Random().nextInt(1000)}',
      'case_id': caseId,
      'user_name': userName,
      'suggestion': suggestion,
      'timestamp': DateTime.now().toIso8601String(),
      'upvotes': 0,
      'downvotes': 0,
    });
  }
  
  // Vote on a fund allocation suggestion
  Future<void> voteOnFundAllocation(String suggestionId, bool isUpvote) async {
    final db = await database;
    
    final column = isUpvote ? 'upvotes' : 'downvotes';
    
    // Get current vote count
    final result = await db.query(
      'fund_allocations',
      columns: [column],
      where: 'id = ?',
      whereArgs: [suggestionId],
    );
    
    if (result.isNotEmpty) {
      final currentVotes = result.first[column] as int;
      
      // Update vote count
      await db.update(
        'fund_allocations',
        {column: currentVotes + 1},
        where: 'id = ?',
        whereArgs: [suggestionId],
      );
    }
  }
  
  // Helper methods to convert database rows to model objects
  CorruptionCase _corruptionCaseFromMap(Map<String, dynamic> map) {
    return CorruptionCase(
      id: map['id'] as String,
      title: map['title'] as String,
      description: map['description'] as String,
      amount: map['amount'] as double,
      date: DateTime.parse(map['date'] as String),
      mpId: map['mp_id'] as String,
      mpName: map['mp_name'] as String,
      evidence: map['evidence'] as String,
      imageUrl: map['image_url'] as String,
      corruptionScore: map['corruption_score'] as double,
    );
  }
  
  Comment _commentFromMap(Map<String, dynamic> map) {
    return Comment(
      id: map['id'] as String,
      caseId: map['case_id'] as String,
      userName: map['user_name'] as String,
      text: map['text'] as String,
      timestamp: DateTime.parse(map['timestamp'] as String),
    );
  }
  
  FundAllocationSuggestion _fundAllocationFromMap(Map<String, dynamic> map) {
    return FundAllocationSuggestion(
      id: map['id'] as String,
      caseId: map['case_id'] as String,
      userName: map['user_name'] as String,
      suggestion: map['suggestion'] as String,
      timestamp: DateTime.parse(map['timestamp'] as String),
      upvotes: map['upvotes'] as int,
      downvotes: map['downvotes'] as int,
    );
  }
} 