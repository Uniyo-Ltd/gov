class AssetDeclaration {
  final int id;
  final int publicServantId;
  final String assetType;
  final double assetValue;
  final String assetDescription;
  final String sourceUrl;
  final String declarationDate;
  final bool isVerified;

  AssetDeclaration({
    required this.id,
    required this.publicServantId,
    required this.assetType,
    required this.assetValue,
    required this.assetDescription,
    required this.sourceUrl,
    required this.declarationDate,
    this.isVerified = false,
  });

  factory AssetDeclaration.fromJson(Map<String, dynamic> json) {
    return AssetDeclaration(
      id: json['id'],
      publicServantId: json['publicServantId'],
      assetType: json['assetType'],
      assetValue: json['assetValue'],
      assetDescription: json['assetDescription'],
      sourceUrl: json['sourceUrl'],
      declarationDate: json['declarationDate'],
      isVerified: json['isVerified'] ?? false,
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'publicServantId': publicServantId,
      'assetType': assetType,
      'assetValue': assetValue,
      'assetDescription': assetDescription,
      'sourceUrl': sourceUrl,
      'declarationDate': declarationDate,
      'isVerified': isVerified,
    };
  }
} 