class CorruptionCase {
  final int id;
  final int mpId;
  final String title;
  final String description;
  final double amount;
  final DateTime date;
  final String imageUrl;
  final String evidence;
  final double corruptionScore;
  final List<Comment> comments;
  final List<FundAllocation> fundAllocations;
  final String status;
  final List<String> involvedEntities;
  
  CorruptionCase({
    required this.id,
    required this.mpId,
    required this.title,
    required this.description,
    required this.amount,
    required this.date,
    required this.imageUrl,
    required this.evidence,
    required this.corruptionScore,
    required this.comments,
    required this.fundAllocations,
    required this.status,
    required this.involvedEntities,
  });

  // Calculate net votes for sorting fund allocations
  static int getNetVotes(FundAllocation allocation) {
    return allocation.upvotes - allocation.downvotes;
  }

  // Get top fund allocations sorted by net votes
  List<FundAllocation> getTopFundAllocations({int limit = 3}) {
    final sorted = List<FundAllocation>.from(fundAllocations)
      ..sort((a, b) => CorruptionCase.getNetVotes(b).compareTo(CorruptionCase.getNetVotes(a)));
    
    if (sorted.length <= limit) {
      return sorted;
    }
    
    return sorted.sublist(0, limit);
  }

  factory CorruptionCase.fromMap(Map<String, dynamic> map) {
    return CorruptionCase(
      id: map['id'] as int? ?? DateTime.now().millisecondsSinceEpoch,
      mpId: map['mpId'] as int? ?? 1,
      title: map['title'] as String? ?? 'Untitled Case',
      description: map['description'] as String? ?? '',
      amount: (map['amount'] != null) ? (map['amount'] as num).toDouble() : 0.0,
      date: map['date'] != null 
          ? DateTime.parse(map['date'] as String) 
          : DateTime.now(),
      imageUrl: map['imageUrl'] as String? ?? '',
      evidence: map['evidence'] as String? ?? '',
      corruptionScore: (map['corruptionScore'] != null) 
          ? (map['corruptionScore'] as num).toDouble() 
          : 0.0,
      comments: (map['comments'] != null)
          ? List<Comment>.from((map['comments'] as List).map((x) => Comment.fromMap(x)))
          : [],
      fundAllocations: (map['fundAllocations'] != null)
          ? List<FundAllocation>.from((map['fundAllocations'] as List).map((x) => FundAllocation.fromMap(x)))
          : [],
      status: map['status'] as String? ?? 'Ongoing',
      involvedEntities: (map['involvedEntities'] != null)
          ? List<String>.from(map['involvedEntities'] as List)
          : [],
    );
  }

  Map<String, dynamic> toMap() {
    return {
      'id': id,
      'mpId': mpId,
      'title': title,
      'description': description,
      'amount': amount,
      'date': date.toIso8601String(),
      'imageUrl': imageUrl,
      'evidence': evidence,
      'corruptionScore': corruptionScore,
      'comments': comments.map((x) => x.toMap()).toList(),
      'fundAllocations': fundAllocations.map((x) => x.toMap()).toList(),
      'status': status,
      'involvedEntities': involvedEntities,
    };
  }
}

class Comment {
  final int id;
  final int caseId;
  final String author;
  final String content;
  final String date;
  
  Comment({
    required this.id,
    required this.caseId,
    required this.author,
    required this.content,
    required this.date,
  });

  factory Comment.fromMap(Map<String, dynamic> map) {
    return Comment(
      id: map['id'] as int? ?? DateTime.now().millisecondsSinceEpoch,
      caseId: map['caseId'] as int? ?? 0,
      author: map['author'] as String? ?? map['userName'] as String? ?? 'Anonymous',
      content: map['content'] as String? ?? map['text'] as String? ?? '',
      date: map['date'] as String? ?? DateTime.now().toIso8601String(),
    );
  }

  Map<String, dynamic> toMap() {
    return {
      'id': id,
      'caseId': caseId,
      'author': author,
      'content': content,
      'date': date,
    };
  }
}

class FundAllocation {
  final int id;
  final int caseId;
  final String author;
  final String suggestion;
  final int upvotes;
  final int downvotes;
  
  FundAllocation({
    required this.id,
    required this.caseId,
    required this.author,
    required this.suggestion,
    required this.upvotes,
    required this.downvotes,
  });

  int get netVotes => upvotes - downvotes;

  factory FundAllocation.fromMap(Map<String, dynamic> map) {
    return FundAllocation(
      id: map['id'] as int? ?? DateTime.now().millisecondsSinceEpoch,
      caseId: map['caseId'] as int? ?? 0,
      author: map['author'] as String? ?? map['userName'] as String? ?? 'Anonymous',
      suggestion: map['suggestion'] as String? ?? '',
      upvotes: map['upvotes'] as int? ?? 0,
      downvotes: map['downvotes'] as int? ?? 0,
    );
  }

  Map<String, dynamic> toMap() {
    return {
      'id': id,
      'caseId': caseId,
      'author': author,
      'suggestion': suggestion,
      'upvotes': upvotes,
      'downvotes': downvotes,
    };
  }
} 