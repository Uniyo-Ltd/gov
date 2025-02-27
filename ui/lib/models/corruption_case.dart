class CorruptionCase {
  final int id;
  final int mpId;
  final String title;
  final String description;
  final double amount;
  final String date;
  final String imageUrl;
  final String evidence;
  final double corruptionScore;
  final List<Comment> comments;
  final List<FundAllocation> fundAllocations;
  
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
      id: map['id'] as int,
      mpId: map['mpId'] as int,
      title: map['title'] as String,
      description: map['description'] as String,
      amount: map['amount'] as double,
      date: map['date'] as String,
      imageUrl: map['imageUrl'] as String? ?? '',
      evidence: map['evidence'] as String,
      corruptionScore: map['corruptionScore'] as double,
      comments: map['comments'] != null
          ? List<Comment>.from(
              (map['comments'] as List).map((x) => Comment.fromMap(x as Map<String, dynamic>)))
          : [],
      fundAllocations: map['fundAllocations'] != null
          ? List<FundAllocation>.from(
              (map['fundAllocations'] as List).map((x) => FundAllocation.fromMap(x as Map<String, dynamic>)))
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
      'date': date,
      'imageUrl': imageUrl,
      'evidence': evidence,
      'corruptionScore': corruptionScore,
      'comments': comments.map((x) => x.toMap()).toList(),
      'fundAllocations': fundAllocations.map((x) => x.toMap()).toList(),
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
      id: map['id'] as int,
      caseId: map['caseId'] as int,
      author: map['author'] as String,
      content: map['content'] as String,
      date: map['date'] as String,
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
      id: map['id'] as int,
      caseId: map['caseId'] as int,
      author: map['author'] as String,
      suggestion: map['suggestion'] as String,
      upvotes: map['upvotes'] as int,
      downvotes: map['downvotes'] as int,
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