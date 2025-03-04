class Asset {
  final String type; // real estate, vehicle, investment, etc.
  final String description;
  final double declaredValue;
  final String? acquisitionDate;
  final String? source; // inheritance, purchase, etc.
  final bool? flaggedForReview; // For ML analysis of suspicious assets

  Asset({
    required this.type,
    required this.description,
    required this.declaredValue,
    this.acquisitionDate,
    this.source,
    this.flaggedForReview,
  });

  factory Asset.fromJson(Map<String, dynamic> json) {
    return Asset(
      type: json['type'] as String,
      description: json['description'] as String,
      declaredValue: json['declaredValue'].toDouble(),
      acquisitionDate: json['acquisitionDate'] as String?,
      source: json['source'] as String?,
      flaggedForReview: json['flaggedForReview'] as bool?,
    );
  }

  Map<String, dynamic> toJson() => {
    'type': type,
    'description': description,
    'declaredValue': declaredValue,
    'acquisitionDate': acquisitionDate,
    'source': source,
    'flaggedForReview': flaggedForReview,
  };
} 