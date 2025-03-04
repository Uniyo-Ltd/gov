import 'package:flutter/material.dart';
import 'mp.dart';
import 'mp_performance.dart';
import 'asset_declaration.dart';
import 'user_contribution.dart';

class PublicServant extends MP {
  final List<UserContribution>? pendingContributions;

  PublicServant({
    required int id,
    required String name,
    required String party,
    required String imageUrl,
    MPPerformance? performance,
    List<AssetDeclaration>? assetDeclarations,
    String? role,
    String? district,
    String? electionDate,
    List<Map<String, String>>? contacts,
    String? declarationLink,
    bool isVerified = false,
    this.pendingContributions,
  }) : super(
          id: id,
          name: name,
          party: party,
          imageUrl: imageUrl,
          performance: performance,
          assetDeclarations: assetDeclarations,
          role: role,
          district: district,
          electionDate: electionDate,
          contacts: contacts,
          declarationLink: declarationLink,
          isVerified: isVerified,
        );

  factory PublicServant.fromMP(MP mp, {List<UserContribution>? pendingContributions}) {
    return PublicServant(
      id: mp.id,
      name: mp.name,
      party: mp.party,
      imageUrl: mp.imageUrl,
      performance: mp.performance,
      assetDeclarations: mp.assetDeclarations,
      role: mp.role,
      district: mp.district,
      electionDate: mp.electionDate,
      contacts: mp.contacts,
      declarationLink: mp.declarationLink,
      isVerified: mp.isVerified,
      pendingContributions: pendingContributions,
    );
  }

  factory PublicServant.fromJson(Map<String, dynamic> json) {
    return PublicServant(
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
      pendingContributions: json['pendingContributions'] != null
          ? (json['pendingContributions'] as List)
              .map((e) => UserContribution.fromJson(e))
              .toList()
          : null,
    );
  }

  @override
  Map<String, dynamic> toJson() {
    final map = super.toJson();
    if (pendingContributions != null) {
      map['pendingContributions'] =
          pendingContributions!.map((e) => e.toJson()).toList();
    }
    return map;
  }

  // Create a new PublicServant with an added asset declaration
  PublicServant copyWithNewAssetDeclaration(AssetDeclaration assetDeclaration) {
    final newDeclarations = assetDeclarations?.toList() ?? [];
    newDeclarations.add(assetDeclaration);

    return PublicServant(
      id: id,
      name: name,
      party: party,
      imageUrl: imageUrl,
      performance: performance,
      assetDeclarations: newDeclarations,
      role: role,
      district: district,
      electionDate: electionDate,
      contacts: contacts,
      declarationLink: declarationLink,
      isVerified: isVerified,
      pendingContributions: pendingContributions,
    );
  }

  // Add a new pending contribution
  PublicServant addPendingContribution(UserContribution contribution) {
    final newContributions = pendingContributions?.toList() ?? [];
    newContributions.add(contribution);

    return PublicServant(
      id: id,
      name: name,
      party: party,
      imageUrl: imageUrl,
      performance: performance,
      assetDeclarations: assetDeclarations,
      role: role,
      district: district,
      electionDate: electionDate,
      contacts: contacts,
      declarationLink: declarationLink,
      isVerified: isVerified,
      pendingContributions: newContributions,
    );
  }

  // Approve a pending contribution
  PublicServant approveContribution(int contributionId) {
    if (pendingContributions == null) return this;

    final newContributions = pendingContributions!
        .where((contribution) => contribution.id != contributionId)
        .toList();

    final approvedContribution = pendingContributions!
        .firstWhere((contribution) => contribution.id == contributionId);

    // Create new asset declaration from the contribution
    final newAssetDeclaration = AssetDeclaration(
      id: DateTime.now().millisecondsSinceEpoch,
      publicServantId: id,
      assetType: approvedContribution.assetType,
      assetValue: approvedContribution.assetValue,
      assetDescription: approvedContribution.assetDescription,
      sourceUrl: approvedContribution.sourceUrl,
      declarationDate: DateTime.now().toIso8601String(),
      isVerified: true,
    );

    // Add the new asset declaration
    final newDeclarations = assetDeclarations?.toList() ?? [];
    newDeclarations.add(newAssetDeclaration);

    return PublicServant(
      id: id,
      name: name,
      party: party,
      imageUrl: imageUrl,
      performance: performance,
      assetDeclarations: newDeclarations,
      role: role,
      district: district,
      electionDate: electionDate,
      contacts: contacts,
      declarationLink: declarationLink,
      isVerified: isVerified,
      pendingContributions: newContributions,
    );
  }

  // Reject a pending contribution
  PublicServant rejectContribution(int contributionId) {
    if (pendingContributions == null) return this;

    final newContributions = pendingContributions!
        .where((contribution) => contribution.id != contributionId)
        .toList();

    return PublicServant(
      id: id,
      name: name,
      party: party,
      imageUrl: imageUrl,
      performance: performance,
      assetDeclarations: assetDeclarations,
      role: role,
      district: district,
      electionDate: electionDate,
      contacts: contacts,
      declarationLink: declarationLink,
      isVerified: isVerified,
      pendingContributions: newContributions,
    );
  }
} 