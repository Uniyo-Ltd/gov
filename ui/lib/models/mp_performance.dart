import 'package:flutter/material.dart';

class MPPerformance {
  final double invested;     // Amount of public money invested/allocated
  final double earned;       // Returns or revenue generated from investments
  final double returned;     // Money returned to public coffers
  final double profit;       // Overall profit generated
  final double transparency; // Rating of transparency (0-100)
  final double qualityOfLifeImprovement; // Impact on citizens' quality of life (0-100)
  final double averageRating; // Overall score (0-100)
  
  MPPerformance({
    required this.invested,
    required this.earned,
    required this.returned,
    required this.profit,
    required this.transparency,
    required this.qualityOfLifeImprovement,
    required this.averageRating,
  });
  
  factory MPPerformance.fromJson(Map<String, dynamic> json) {
    return MPPerformance(
      invested: json['invested'] as double? ?? 0.0,
      earned: json['earned'] as double? ?? 0.0,
      returned: json['returned'] as double? ?? 0.0,
      profit: json['profit'] as double? ?? 0.0,
      transparency: json['transparency'] as double? ?? 0.0,
      qualityOfLifeImprovement: json['qualityOfLifeImprovement'] as double? ?? 0.0,
      averageRating: json['averageRating'] as double? ?? 0.0,
    );
  }
  
  Map<String, dynamic> toJson() {
    return {
      'invested': invested,
      'earned': earned,
      'returned': returned,
      'profit': profit,
      'transparency': transparency,
      'qualityOfLifeImprovement': qualityOfLifeImprovement,
      'averageRating': averageRating,
    };
  }
  
  // Helper method to get color based on rating (0-100)
  static Color getRatingColor(double rating) {
    if (rating >= 80) {
      return Colors.green.shade700; // High rating - green
    } else if (rating >= 60) {
      return Colors.green.shade400; // Good rating - light green
    } else if (rating >= 40) {
      return Colors.yellow.shade700; // Medium rating - yellow
    } else if (rating >= 20) {
      return Colors.orange.shade700; // Low rating - orange
    } else {
      return Colors.red.shade700; // Very low rating - red
    }
  }
} 