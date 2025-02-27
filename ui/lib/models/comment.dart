class Comment {
  final String id;
  final String caseId;
  final String author;
  final String content;
  final String timestamp;

  Comment({
    required this.id,
    required this.caseId,
    required this.author,
    required this.content,
    required this.timestamp,
  });

  factory Comment.fromJson(Map<String, dynamic> json) {
    return Comment(
      id: json['id'].toString(),
      caseId: json['caseId'].toString(),
      author: json['author'] as String,
      content: json['content'] as String,
      timestamp: json['timestamp'] as String,
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'caseId': caseId,
      'author': author,
      'content': content,
      'timestamp': timestamp,
    };
  }

  Comment copyWith({
    String? id,
    String? caseId,
    String? author,
    String? content,
    String? timestamp,
  }) {
    return Comment(
      id: id ?? this.id,
      caseId: caseId ?? this.caseId,
      author: author ?? this.author,
      content: content ?? this.content,
      timestamp: timestamp ?? this.timestamp,
    );
  }
} 