import 'package:flutter/material.dart';

enum InitiativeStatus {
  planned,
  inProgress,
  completed
}

class Initiative {
  final int id;
  final String title;
  final String description;
  final double savingsAmount;
  final String department;
  final InitiativeStatus status;
  final DateTime date;
  
  Initiative({
    required this.id,
    required this.title,
    required this.description,
    required this.savingsAmount,
    required this.department,
    required this.status,
    required this.date,
  });
  
  factory Initiative.fromJson(Map<String, dynamic> json) {
    InitiativeStatus getStatus(String statusStr) {
      switch (statusStr) {
        case 'planned':
          return InitiativeStatus.planned;
        case 'in-progress':
          return InitiativeStatus.inProgress;
        case 'completed':
          return InitiativeStatus.completed;
        default:
          return InitiativeStatus.planned;
      }
    }
    
    return Initiative(
      id: json['id'] as int,
      title: json['title'] as String,
      description: json['description'] as String,
      savingsAmount: (json['savingsAmount'] as num).toDouble(),
      department: json['department'] as String,
      status: getStatus(json['status'] as String),
      date: DateTime.parse(json['date'] as String),
    );
  }
  
  Map<String, dynamic> toJson() {
    String getStatusString(InitiativeStatus status) {
      switch (status) {
        case InitiativeStatus.planned:
          return 'planned';
        case InitiativeStatus.inProgress:
          return 'in-progress';
        case InitiativeStatus.completed:
          return 'completed';
      }
    }
    
    return {
      'id': id,
      'title': title,
      'description': description,
      'savingsAmount': savingsAmount,
      'department': department,
      'status': getStatusString(status),
      'date': date.toIso8601String().split('T')[0],
    };
  }
  
  Color getStatusColor() {
    switch (status) {
      case InitiativeStatus.planned:
        return Colors.amber;
      case InitiativeStatus.inProgress:
        return Colors.blue;
      case InitiativeStatus.completed:
        return Colors.green;
    }
  }
  
  String getStatusText() {
    switch (status) {
      case InitiativeStatus.planned:
        return 'Planned';
      case InitiativeStatus.inProgress:
        return 'In Progress';
      case InitiativeStatus.completed:
        return 'Completed';
    }
  }
}

class BudgetTracker {
  final double totalBudget;
  final double savingsGoal;
  final double currentSavings;
  final int daysRemaining;
  final double savingsPerTaxpayer;
  final int initiativesCount;
  final int officialAnnouncements;
  final DateTime lastUpdated;
  final List<Initiative> initiatives;
  
  BudgetTracker({
    required this.totalBudget,
    required this.savingsGoal,
    required this.currentSavings,
    required this.daysRemaining,
    required this.savingsPerTaxpayer,
    required this.initiativesCount,
    required this.officialAnnouncements,
    required this.lastUpdated,
    required this.initiatives,
  });
  
  factory BudgetTracker.fromJson(Map<String, dynamic> json) {
    return BudgetTracker(
      totalBudget: (json['totalBudget'] as num).toDouble(),
      savingsGoal: (json['savingsGoal'] as num).toDouble(),
      currentSavings: (json['currentSavings'] as num).toDouble(),
      daysRemaining: json['daysRemaining'] as int,
      savingsPerTaxpayer: (json['savingsPerTaxpayer'] as num).toDouble(),
      initiativesCount: json['initiativesCount'] as int,
      officialAnnouncements: json['officialAnnouncements'] as int,
      lastUpdated: DateTime.parse(json['lastUpdated'] as String),
      initiatives: (json['initiatives'] as List<dynamic>)
          .map((e) => Initiative.fromJson(e as Map<String, dynamic>))
          .toList(),
    );
  }
  
  Map<String, dynamic> toJson() {
    return {
      'totalBudget': totalBudget,
      'savingsGoal': savingsGoal,
      'currentSavings': currentSavings,
      'daysRemaining': daysRemaining,
      'savingsPerTaxpayer': savingsPerTaxpayer,
      'initiativesCount': initiativesCount,
      'officialAnnouncements': officialAnnouncements,
      'lastUpdated': lastUpdated.toIso8601String(),
      'initiatives': initiatives.map((e) => e.toJson()).toList(),
    };
  }
  
  // Helper method to get progress percentage
  double getSavingsPercentage() {
    return (currentSavings / savingsGoal) * 100;
  }
  
  // Mock data generator for testing
  static BudgetTracker getMockData() {
    return BudgetTracker(
      totalBudget: 200000000000,
      savingsGoal: 20000000000,
      currentSavings: 650000000,
      daysRemaining: 325,
      savingsPerTaxpayer: 1500,
      initiativesCount: 42,
      officialAnnouncements: 18,
      lastUpdated: DateTime.now(),
      initiatives: [
        Initiative(
          id: 1,
          title: "Infrastructure Efficiency Program",
          description: "Streamlining government infrastructure maintenance procedures",
          savingsAmount: 120000000,
          department: "Infrastructure",
          status: InitiativeStatus.inProgress,
          date: DateTime.parse("2024-05-10"),
        ),
        Initiative(
          id: 2,
          title: "Digital Transformation Initiative",
          description: "Modernizing government services through digital platforms",
          savingsAmount: 85000000,
          department: "Digital Affairs",
          status: InitiativeStatus.inProgress,
          date: DateTime.parse("2024-04-22"),
        ),
        Initiative(
          id: 3,
          title: "Healthcare Procurement Reform",
          description: "Centralizing healthcare procurement to reduce costs",
          savingsAmount: 210000000,
          department: "Health",
          status: InitiativeStatus.planned,
          date: DateTime.parse("2024-06-01"),
        ),
        Initiative(
          id: 4,
          title: "Administrative Workforce Optimization",
          description: "Reducing administrative redundancies across departments",
          savingsAmount: 95000000,
          department: "Administration",
          status: InitiativeStatus.completed,
          date: DateTime.parse("2024-03-15"),
        ),
      ],
    );
  }
} 