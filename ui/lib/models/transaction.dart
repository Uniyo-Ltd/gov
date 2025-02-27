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
      id: json['id'] as int,
      mpId: json['mpId'] as int,
      date: json['date'] as String,
      amount: (json['amount'] as num).toDouble(),
      source: json['source'] as String,
      recipient: json['recipient'] as String,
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