class BudgetAllocation {
  final String companyName;
  final String sector;
  final double sectoralAllocation;
  final String companyGoal;
  final String deadline;
  final String officialReference;

  BudgetAllocation({
    required this.companyName,
    required this.sector,
    required this.sectoralAllocation,
    required this.companyGoal,
    required this.deadline,
    required this.officialReference,
  });

  factory BudgetAllocation.fromJson(Map<String, dynamic> json) {
    return BudgetAllocation(
      companyName: json['companyName'] as String,
      sector: json['sector'] as String,
      sectoralAllocation: json['sectoralAllocation'].toDouble(),
      companyGoal: json['companyGoal'] as String,
      deadline: json['deadline'] as String,
      officialReference: json['officialReference'] as String,
    );
  }

  Map<String, dynamic> toJson() => {
    'companyName': companyName,
    'sector': sector,
    'sectoralAllocation': sectoralAllocation,
    'companyGoal': companyGoal,
    'deadline': deadline,
    'officialReference': officialReference,
  };
} 