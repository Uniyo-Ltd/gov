class FundAllocation {
  final String id;
  final String caseId;
  final String authorName;
  final String suggestion;
  final int votes;
  final String timestamp;

  FundAllocation({
    required this.id,
    required this.caseId,
    required this.authorName,
    required this.suggestion,
    required this.votes,
    required this.timestamp,
  });

  factory FundAllocation.fromJson(Map<String, dynamic> json) {
    return FundAllocation(
      id: json['id'].toString(),
      caseId: json['caseId'].toString(),
      authorName: json['authorName'] as String,
      suggestion: json['suggestion'] as String,
      votes: json['votes'] as int? ?? 0,
      timestamp: json['timestamp'] as String? ?? DateTime.now().toIso8601String(),
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'caseId': caseId,
      'authorName': authorName,
      'suggestion': suggestion,
      'votes': votes,
      'timestamp': timestamp,
    };
  }

  FundAllocation copyWith({
    String? id,
    String? caseId,
    String? authorName,
    String? suggestion,
    int? votes,
    String? timestamp,
  }) {
    return FundAllocation(
      id: id ?? this.id,
      caseId: caseId ?? this.caseId,
      authorName: authorName ?? this.authorName,
      suggestion: suggestion ?? this.suggestion,
      votes: votes ?? this.votes,
      timestamp: timestamp ?? this.timestamp,
    );
  }
} 