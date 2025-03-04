class UserContribution {
  final int id;
  final int publicServantId;
  final String contributorName;
  final String contributorEmail;
  final String assetType;
  final double assetValue;
  final String assetDescription;
  final String sourceUrl;
  final String submissionDate;
  final String status; // 'pending', 'approved', 'rejected'

  UserContribution({
    required this.id,
    required this.publicServantId,
    required this.contributorName,
    required this.contributorEmail,
    required this.assetType,
    required this.assetValue,
    required this.assetDescription,
    required this.sourceUrl,
    required this.submissionDate,
    this.status = 'pending',
  });

  factory UserContribution.fromJson(Map<String, dynamic> json) {
    return UserContribution(
      id: json['id'],
      publicServantId: json['publicServantId'],
      contributorName: json['contributorName'],
      contributorEmail: json['contributorEmail'],
      assetType: json['assetType'],
      assetValue: json['assetValue'],
      assetDescription: json['assetDescription'],
      sourceUrl: json['sourceUrl'],
      submissionDate: json['submissionDate'],
      status: json['status'] ?? 'pending',
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'publicServantId': publicServantId,
      'contributorName': contributorName,
      'contributorEmail': contributorEmail,
      'assetType': assetType,
      'assetValue': assetValue,
      'assetDescription': assetDescription,
      'sourceUrl': sourceUrl,
      'submissionDate': submissionDate,
      'status': status,
    };
  }
} 