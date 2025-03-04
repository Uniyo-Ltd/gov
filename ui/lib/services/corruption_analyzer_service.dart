import 'dart:math';
import '../models/budget_allocation.dart';
import '../models/mp.dart';
import '../models/transaction.dart' as app_models;
import '../models/corruption_case.dart';

class CorruptionAnalyzerService {
  // Singleton pattern
  static final CorruptionAnalyzerService _instance = CorruptionAnalyzerService._internal();
  factory CorruptionAnalyzerService() => _instance;
  CorruptionAnalyzerService._internal();

  /// Analyzes a budget allocation to determine potential corruption risk
  /// Returns a score between 0.0 (no risk) and 1.0 (high risk)
  double analyzeAllocationRisk(
    BudgetAllocation allocation, 
    List<MP> mps, 
    List<app_models.Transaction> transactions,
    List<CorruptionCase> pastCases
  ) {
    double riskScore = 0.0;
    int factorsChecked = 0;
    
    // Check 1: Companies with political connections through shareholders
    if (allocation.shareholders.isNotEmpty) {
      bool hasPoliticalConnections = allocation.shareholders.any(
        (shareholder) => shareholder.knownAssociations != null && 
        shareholder.knownAssociations!.isNotEmpty
      );
      
      if (hasPoliticalConnections) {
        riskScore += 0.3;
      }
      factorsChecked++;
    }
    
    // Check 2: Companies with previous corruption cases
    final companyCases = pastCases.where(
      (c) => c.involvedEntities.contains(allocation.companyName)
    ).toList();
    
    if (companyCases.isNotEmpty) {
      riskScore += 0.4;
      factorsChecked++;
    }
    
    // Check 3: Unusual patterns in transactions
    if (transactions.isNotEmpty && allocation.relatedTransactions != null) {
      final companyTransactions = allocation.relatedTransactions!;
      
      // Look for round number transactions (often a sign of non-itemized expenses)
      bool hasRoundNumberTransactions = companyTransactions.any(
        (t) => t.amount % 1000 == 0 && t.amount >= 10000
      );
      
      // Look for transactions just below threshold limits
      bool hasThresholdTransactions = companyTransactions.any(
        (t) => (t.amount > 9800 && t.amount < 10000) || 
               (t.amount > 49800 && t.amount < 50000)
      );
      
      if (hasRoundNumberTransactions) {
        riskScore += 0.15;
      }
      
      if (hasThresholdTransactions) {
        riskScore += 0.25;
      }
      
      factorsChecked += 2;
    }
    
    // Check 4: Company was established recently before receiving allocation
    // (This would require more data than we currently have)
    
    // Normalize the score based on how many factors we actually checked
    return factorsChecked > 0 ? min(riskScore / factorsChecked * 2, 1.0) : 0.0;
  }

  /// Identifies potential connections between MPs and companies
  Map<String, List<String>> findMPCompanyConnections(
    List<MP> mps,
    List<BudgetAllocation> allocations
  ) {
    Map<String, List<String>> connections = {};
    
    for (final mp in mps) {
      List<String> connectedCompanies = [];
      
      for (final allocation in allocations) {
        // Check if MP is mentioned in shareholders' associations
        bool isConnected = allocation.shareholders.any(
          (shareholder) => shareholder.knownAssociations != null &&
            shareholder.knownAssociations!.any(
              (association) => association.contains(mp.name)
            )
        );
        
        // Check if MP is mentioned in directors' associations
        if (!isConnected) {
          isConnected = allocation.directors.any(
            (director) => director.knownAssociations != null &&
              director.knownAssociations!.any(
                (association) => association.contains(mp.name)
              )
          );
        }
        
        if (isConnected) {
          connectedCompanies.add(allocation.companyName);
        }
      }
      
      if (connectedCompanies.isNotEmpty) {
        connections[mp.name] = connectedCompanies;
      }
    }
    
    return connections;
  }

  /// Analyzes transaction patterns to find suspicious behavior
  List<app_models.Transaction> findSuspiciousTransactions(List<app_models.Transaction> transactions) {
    List<app_models.Transaction> suspicious = [];
    
    // Group transactions by recipient
    Map<String, List<app_models.Transaction>> byRecipient = {};
    for (var transaction in transactions) {
      byRecipient.putIfAbsent(transaction.recipient, () => []).add(transaction);
    }
    
    // Find recipients with multiple transactions just below thresholds
    byRecipient.forEach((recipient, recipientTransactions) {
      // Sort by date
      recipientTransactions.sort((a, b) => a.date.compareTo(b.date));
      
      // Look for multiple transactions just below thresholds in short time periods
      for (int i = 0; i < recipientTransactions.length - 1; i++) {
        final current = recipientTransactions[i];
        final next = recipientTransactions[i + 1];
        
        // Check if transactions are within 3 days of each other
        final difference = next.date.difference(current.date).inDays;
        
        if (difference <= 3) {
          // Check if both transactions are just below common thresholds
          bool currentBelowThreshold = (current.amount > 9700 && current.amount < 10000) || 
                                      (current.amount > 49700 && current.amount < 50000);
          
          bool nextBelowThreshold = (next.amount > 9700 && next.amount < 10000) || 
                                   (next.amount > 49700 && next.amount < 50000);
          
          if (currentBelowThreshold && nextBelowThreshold) {
            suspicious.add(current);
            suspicious.add(next);
          }
        }
      }
      
      // Look for many small identical transactions
      Map<double, List<app_models.Transaction>> byAmount = {};
      for (var transaction in recipientTransactions) {
        byAmount.putIfAbsent(transaction.amount, () => []).add(transaction);
      }
      
      byAmount.forEach((amount, amountTransactions) {
        if (amountTransactions.length >= 3) {
          suspicious.addAll(amountTransactions);
        }
      });
    });
    
    return suspicious.toSet().toList(); // Remove duplicates
  }

  /// Identifies sectors with higher than average budget allocations
  /// compared to historical data or other metrics
  List<String> findOverallocatedSectors(
    Map<String, double> currentAllocations,
    Map<String, double> previousYearAllocations,
    Map<String, double> sectorMetrics // e.g., GDP contribution, employment, etc.
  ) {
    List<String> overallocatedSectors = [];
    
    currentAllocations.forEach((sector, amount) {
      // Check if sector exists in previous allocations
      if (previousYearAllocations.containsKey(sector)) {
        double previousAmount = previousYearAllocations[sector]!;
        double increasePercentage = (amount - previousAmount) / previousAmount * 100;
        
        // Flag sectors with more than 25% increase without corresponding metrics increase
        if (increasePercentage > 25) {
          if (sectorMetrics.containsKey(sector)) {
            double metricValue = sectorMetrics[sector]!;
            // If the sector's metrics (like GDP contribution) didn't increase proportionally
            if (metricValue < previousAmount * 1.1) { // Less than 10% growth in metrics
              overallocatedSectors.add(sector);
            }
          } else {
            // If we don't have metrics, just flag based on the large increase
            overallocatedSectors.add(sector);
          }
        }
      }
    });
    
    return overallocatedSectors;
  }

  /// Finds companies receiving allocations in multiple different sectors
  /// which could indicate inappropriate diversification or sector jumping
  List<String> findMultiSectorCompanies(List<BudgetAllocation> allocations) {
    // Group allocations by company
    Map<String, Set<String>> companySectors = {};
    
    for (var allocation in allocations) {
      companySectors.putIfAbsent(allocation.companyName, () => {}).add(allocation.sector);
    }
    
    // Find companies in 3 or more different sectors
    List<String> multiSectorCompanies = [];
    companySectors.forEach((company, sectors) {
      if (sectors.length >= 3) {
        multiSectorCompanies.add(company);
      }
    });
    
    return multiSectorCompanies;
  }
} 