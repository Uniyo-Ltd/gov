class Transaction {
  final int id;
  final int mpId;
  final DateTime date;
  final double amount;
  final String source;
  final String recipient;
  final String sender;
  
  Transaction({
    required this.id,
    required this.mpId,
    required this.date,
    required this.amount,
    required this.source,
    required this.recipient,
    required this.sender,
  });

  factory Transaction.fromJson(Map<String, dynamic> json) {
    return Transaction(
      id: json['id'] as int? ?? 0,
      mpId: json['mpId'] as int? ?? 0,
      date: json['date'] != null 
          ? DateTime.parse(json['date'] as String) 
          : DateTime.now(),
      amount: (json['amount'] != null) ? (json['amount'] as num).toDouble() : 0.0,
      source: json['source'] as String? ?? 'Unknown',
      recipient: json['recipient'] as String? ?? 'Unknown',
      sender: json['sender'] as String? ?? json['source'] as String? ?? 'Unknown',
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'mpId': mpId,
      'date': date.toIso8601String(),
      'amount': amount,
      'source': source,
      'recipient': recipient,
      'sender': sender,
    };
  }
} 