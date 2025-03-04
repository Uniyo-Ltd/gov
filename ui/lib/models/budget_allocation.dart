import 'transaction.dart';
import 'asset.dart';

class BudgetAllocation {
  final String companyName;
  final String sector;
  final double sectoralAllocation;
  final String companyGoal;
  final String deadline;
  final String officialReference;
  final String? companyRegistrationNumber;
  final String? companyAddress;
  final String? companyWebsite;
  final String? imageUrl;
  final List<Shareholder> shareholders;
  final List<Director> directors;
  final String? officialDocumentUrl;
  final double? allocatedAmount;
  final List<Transaction>? relatedTransactions;
  final double? corruptionRiskScore;

  BudgetAllocation({
    required this.companyName,
    required this.sector,
    required this.sectoralAllocation,
    required this.companyGoal,
    required this.deadline,
    required this.officialReference,
    this.companyRegistrationNumber,
    this.companyAddress,
    this.companyWebsite,
    this.imageUrl,
    this.shareholders = const [],
    this.directors = const [],
    this.officialDocumentUrl,
    this.allocatedAmount,
    this.relatedTransactions,
    this.corruptionRiskScore,
  });

  factory BudgetAllocation.fromJson(Map<String, dynamic> json) {
    return BudgetAllocation(
      companyName: json['companyName'] as String,
      sector: json['sector'] as String,
      sectoralAllocation: json['sectoralAllocation'].toDouble(),
      companyGoal: json['companyGoal'] as String,
      deadline: json['deadline'] as String,
      officialReference: json['officialReference'] as String,
      companyRegistrationNumber: json['companyRegistrationNumber'] as String?,
      companyAddress: json['companyAddress'] as String?,
      companyWebsite: json['companyWebsite'] as String?,
      imageUrl: json['imageUrl'] as String?,
      shareholders: json['shareholders'] != null 
        ? (json['shareholders'] as List).map((s) => Shareholder.fromJson(s)).toList() 
        : [],
      directors: json['directors'] != null 
        ? (json['directors'] as List).map((d) => Director.fromJson(d)).toList() 
        : [],
      officialDocumentUrl: json['officialDocumentUrl'] as String?,
      allocatedAmount: json['allocatedAmount']?.toDouble(),
      relatedTransactions: json['relatedTransactions'] != null 
        ? (json['relatedTransactions'] as List).map((t) => Transaction.fromJson(t)).toList() 
        : null,
      corruptionRiskScore: json['corruptionRiskScore']?.toDouble(),
    );
  }

  Map<String, dynamic> toJson() => {
    'companyName': companyName,
    'sector': sector,
    'sectoralAllocation': sectoralAllocation,
    'companyGoal': companyGoal,
    'deadline': deadline,
    'officialReference': officialReference,
    'companyRegistrationNumber': companyRegistrationNumber,
    'companyAddress': companyAddress,
    'companyWebsite': companyWebsite,
    'imageUrl': imageUrl,
    'shareholders': shareholders.map((s) => s.toJson()).toList(),
    'directors': directors.map((d) => d.toJson()).toList(),
    'officialDocumentUrl': officialDocumentUrl,
    'allocatedAmount': allocatedAmount,
    'relatedTransactions': relatedTransactions?.map((t) => t.toJson()).toList(),
    'corruptionRiskScore': corruptionRiskScore,
  };
}

class Shareholder {
  final String name;
  final double ownership;
  final String? title;
  final String? imageUrl;
  final List<String>? knownAssociations;
  final List<Asset>? declaredAssets;

  Shareholder({
    required this.name,
    required this.ownership,
    this.title,
    this.imageUrl,
    this.knownAssociations,
    this.declaredAssets,
  });

  factory Shareholder.fromJson(Map<String, dynamic> json) {
    return Shareholder(
      name: json['name'] as String,
      ownership: json['ownership'].toDouble(),
      title: json['title'] as String?,
      imageUrl: json['imageUrl'] as String?,
      knownAssociations: json['knownAssociations'] != null 
        ? List<String>.from(json['knownAssociations']) 
        : null,
      declaredAssets: json['declaredAssets'] != null 
        ? (json['declaredAssets'] as List).map((a) => Asset.fromJson(a)).toList() 
        : null,
    );
  }

  Map<String, dynamic> toJson() => {
    'name': name,
    'ownership': ownership,
    'title': title,
    'imageUrl': imageUrl,
    'knownAssociations': knownAssociations,
    'declaredAssets': declaredAssets?.map((a) => a.toJson()).toList(),
  };
}

class Director {
  final String name;
  final String position;
  final String? imageUrl;
  final List<String>? knownAssociations;
  final List<Asset>? declaredAssets;

  Director({
    required this.name,
    required this.position,
    this.imageUrl,
    this.knownAssociations,
    this.declaredAssets,
  });

  factory Director.fromJson(Map<String, dynamic> json) {
    return Director(
      name: json['name'] as String,
      position: json['position'] as String,
      imageUrl: json['imageUrl'] as String?,
      knownAssociations: json['knownAssociations'] != null 
        ? List<String>.from(json['knownAssociations']) 
        : null,
      declaredAssets: json['declaredAssets'] != null 
        ? (json['declaredAssets'] as List).map((a) => Asset.fromJson(a)).toList() 
        : null,
    );
  }

  Map<String, dynamic> toJson() => {
    'name': name,
    'position': position,
    'imageUrl': imageUrl,
    'knownAssociations': knownAssociations,
    'declaredAssets': declaredAssets?.map((a) => a.toJson()).toList(),
  };
}

class Asset {
  final String type;
  final String description;
  final double declaredValue;
  final String? acquisitionDate;
  final String? source;
  final bool? flaggedForReview;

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