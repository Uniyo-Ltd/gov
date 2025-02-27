class Transaction {
  final int id;
  final int mpId;
  final String date;
  final double amount;
  final String source;
  final String recipient;
  
  Transaction({
    required this.id,
    required this.mpId,
    required this.date,
    required this.amount,
    required this.source,
    required this.recipient,
  });

  factory Transaction.fromJson(Map<String, dynamic> json) {
    return Transaction(
      id: json['id'] as int? ?? 0,
      mpId: json['mpId'] as int? ?? 0,
      date: json['date'] as String? ?? DateTime.now().toIso8601String(),
      amount: (json['amount'] != null) ? (json['amount'] as num).toDouble() : 0.0,
      source: json['source'] as String? ?? 'Unknown',
      recipient: json['recipient'] as String? ?? 'Unknown',
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'mpId': mpId,
      'date': date,
      'amount': amount,
      'source': source,
      'recipient': recipient,
    };
  }
} 