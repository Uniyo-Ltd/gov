import 'package:flutter/material.dart';
import 'mp_performance.dart';
import 'asset_declaration.dart';

class MP {
  final int id;
  final String name;
  final String party;
  final String imageUrl;
  final MPPerformance? performance;
  final List<AssetDeclaration>? assetDeclarations;
  final String? role;
  final String? district;
  final String? electionDate;
  final List<Map<String, String>>? contacts;
  final String? declarationLink;
  final bool isVerified;

  MP({
    required this.id,
    required this.name,
    required this.party,
    required this.imageUrl,
    this.performance,
    this.assetDeclarations,
    this.role,
    this.district,
    this.electionDate,
    this.contacts,
    this.declarationLink,
    this.isVerified = false,
  });

  // Helper method to get image URL from real images directory
  String get realImageUrl {
    // Convert name to lowercase and remove spaces and special characters
    final normalizedName = name.toLowerCase()
      .replaceAll(' ', '')
      .replaceAll('.', '')
      .replaceAll('-', '')
      .replaceAll('_', '')
      .replaceAll('ė', 'e')
      .replaceAll('š', 's')
      .replaceAll('č', 'c')
      .replaceAll('ž', 'z')
      .replaceAll('ū', 'u')
      .replaceAll('į', 'i')
      .replaceAll('ų', 'u')
      .replaceAll('ą', 'a');
    
    // Try to find matching image file
    final fileName = 'assets/images/real_mps/$normalizedName.jpg';
    
    // Always try to use the real MP image first
    return fileName;
  }

  factory MP.fromJson(Map<String, dynamic> json) {
    return MP(
      id: json['id'],
      name: json['name'],
      party: json['party'],
      imageUrl: json['imageUrl'] ?? json['profileImageUrl'] ?? '',
      performance: json['performance'] != null
          ? MPPerformance.fromJson(json['performance'])
          : null,
      assetDeclarations: json['assetDeclarations'] != null
          ? (json['assetDeclarations'] as List)
              .map((e) => AssetDeclaration.fromJson(e))
              .toList()
          : null,
      role: json['role'],
      district: json['district'],
      electionDate: json['electionDate'],
      contacts: json['contacts'] != null
          ? (json['contacts'] as List)
              .map((e) => Map<String, String>.from(e))
              .toList()
          : null,
      declarationLink: json['declarationLink'],
      isVerified: json['isVerified'] ?? false,
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'name': name,
      'party': party,
      'imageUrl': imageUrl,
      if (performance != null) 'performance': performance!.toJson(),
      if (assetDeclarations != null)
        'assetDeclarations':
            assetDeclarations!.map((e) => e.toJson()).toList(),
      if (role != null) 'role': role,
      if (district != null) 'district': district,
      if (electionDate != null) 'electionDate': electionDate,
      if (contacts != null) 'contacts': contacts,
      if (declarationLink != null) 'declarationLink': declarationLink,
      'isVerified': isVerified,
    };
  }
  
  // For backward compatibility, create MP from PublicServant
  factory MP.fromPublicServant(dynamic publicServant) {
    return MP(
      id: publicServant.id,
      name: publicServant.name,
      party: publicServant.party,
      imageUrl: publicServant.imageUrl,
      performance: publicServant.performance,
      assetDeclarations: publicServant.assetDeclarations,
      role: publicServant.role,
      district: publicServant.district,
      electionDate: publicServant.electionDate,
      contacts: publicServant.contacts,
      declarationLink: publicServant.declarationLink,
      isVerified: publicServant.isVerified,
    );
  }
} 