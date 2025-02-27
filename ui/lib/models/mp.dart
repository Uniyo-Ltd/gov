import 'mp_performance.dart';

class MP {
  final int id;
  final String name;
  final String party;
  final String imageUrl;
  final MPPerformance? performance;
  
  MP({
    required this.id,
    required this.name,
    required this.party,
    required this.imageUrl,
    this.performance,
  });

  factory MP.fromJson(Map<String, dynamic> json) {
    return MP(
      id: json['id'] as int,
      name: json['name'] as String? ?? 'Unknown',
      party: json['party'] as String? ?? 'Independent',
      imageUrl: json['profileImageUrl'] as String? ?? json['imageUrl'] as String? ?? '',
      performance: json['performance'] != null 
          ? MPPerformance.fromJson(json['performance']) 
          : null,
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'name': name,
      'party': party,
      'imageUrl': imageUrl,
      'performance': performance?.toJson(),
    };
  }
} 