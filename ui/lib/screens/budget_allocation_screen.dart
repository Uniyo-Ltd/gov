import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../models/budget_allocation.dart';
import '../providers/data_provider.dart';
import '../widgets/app_scaffold.dart';

class BudgetAllocationScreen extends StatefulWidget {
  static const routeName = '/budget-allocations';
  
  const BudgetAllocationScreen({Key? key}) : super(key: key);

  @override
  _BudgetAllocationScreenState createState() => _BudgetAllocationScreenState();
}

class _BudgetAllocationScreenState extends State<BudgetAllocationScreen> {
  String _searchQuery = '';
  String _selectedSector = 'All Sectors';

  @override
  Widget build(BuildContext context) {
    return Consumer<DataProvider>(
      builder: (context, dataProvider, child) {
        final budgetAllocations = dataProvider.budgetAllocations;
        
        // Get unique sectors
        final sectors = ['All Sectors'];
        for (final allocation in budgetAllocations) {
          if (!sectors.contains(allocation.sector)) {
            sectors.add(allocation.sector);
          }
        }
        
        // Filter by search query and sector
        var filteredAllocations = budgetAllocations.where((allocation) {
          final companyMatch = allocation.companyName.toLowerCase().contains(_searchQuery.toLowerCase());
          final sectorMatch = _selectedSector == 'All Sectors' || allocation.sector == _selectedSector;
          
          return companyMatch && sectorMatch;
        }).toList();
        
        // Sort by allocated amount (highest first)
        filteredAllocations.sort((a, b) => 
          (b.allocatedAmount ?? 0).compareTo(a.allocatedAmount ?? 0));

        return AppScaffold(
          title: 'Budget Allocations',
          body: Column(
            children: [
              _buildHeader(context),
              _buildFilterBar(context, sectors),
              Expanded(
                child: filteredAllocations.isEmpty
                    ? _buildEmptyState()
                    : _buildAllocationList(filteredAllocations),
              ),
            ],
          ),
        );
      },
    );
  }
  
  Widget _buildHeader(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(16.0),
      color: Theme.of(context).colorScheme.surface,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            'Budget Allocations',
            style: Theme.of(context).textTheme.headlineMedium?.copyWith(
                  color: Theme.of(context).colorScheme.primary,
                  fontWeight: FontWeight.bold,
                ),
          ),
          const SizedBox(height: 8),
          Text(
            'Explore how Lithuanian government funds are allocated to companies',
            style: Theme.of(context).textTheme.bodyLarge,
          ),
          const SizedBox(height: 16),
          TextField(
            decoration: InputDecoration(
              hintText: 'Search by company name...',
              prefixIcon: const Icon(Icons.search),
              border: OutlineInputBorder(
                borderRadius: BorderRadius.circular(8),
              ),
              filled: true,
              fillColor: Colors.white,
            ),
            onChanged: (value) {
              setState(() {
                _searchQuery = value;
              });
            },
          ),
        ],
      ),
    );
  }
  
  Widget _buildFilterBar(BuildContext context, List<String> sectors) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
      color: Theme.of(context).colorScheme.surfaceVariant,
      child: Row(
        children: [
          Expanded(
            child: DropdownButtonFormField<String>(
              decoration: InputDecoration(
                labelText: 'Sector',
                border: OutlineInputBorder(
                  borderRadius: BorderRadius.circular(8),
                ),
                contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
              ),
              value: _selectedSector,
              items: sectors.map((sector) {
                return DropdownMenuItem<String>(
                  value: sector,
                  child: Text(sector),
                );
              }).toList(),
              onChanged: (value) {
                if (value != null) {
                  setState(() {
                    _selectedSector = value;
                  });
                }
              },
            ),
          ),
        ],
      ),
    );
  }
  
  Widget _buildEmptyState() {
    return Center(
      child: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          Icon(
            Icons.search_off,
            size: 64,
            color: Colors.grey[400],
          ),
          const SizedBox(height: 16),
          Text(
            'No budget allocations found',
            style: TextStyle(
              fontSize: 18,
              fontWeight: FontWeight.bold,
              color: Colors.grey[700],
            ),
          ),
          const SizedBox(height: 8),
          Text(
            'Try adjusting your search or filters',
            style: TextStyle(
              color: Colors.grey[600],
            ),
          ),
        ],
      ),
    );
  }
  
  Widget _buildAllocationList(List<BudgetAllocation> allocations) {
    return ListView.builder(
      padding: const EdgeInsets.all(16),
      itemCount: allocations.length,
      itemBuilder: (context, index) {
        final allocation = allocations[index];
        return _buildAllocationCard(context, allocation);
      },
    );
  }
  
  Widget _buildAllocationCard(BuildContext context, BudgetAllocation allocation) {
    final formattedAmount = '€${allocation.allocatedAmount?.toStringAsFixed(2) ?? 'N/A'}';
    
    // Determine risk color based on corruption risk score
    Color riskColor = Colors.green;
    String riskText = 'Low Risk';
    
    if (allocation.corruptionRiskScore != null) {
      if (allocation.corruptionRiskScore! >= 0.7) {
        riskColor = Colors.red;
        riskText = 'High Risk';
      } else if (allocation.corruptionRiskScore! >= 0.4) {
        riskColor = Colors.orange;
        riskText = 'Medium Risk';
      }
    }
    
    return Card(
      margin: const EdgeInsets.only(bottom: 16),
      elevation: 2,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(12),
      ),
      child: InkWell(
        onTap: () {
          // Navigate to allocation detail screen if needed
        },
        borderRadius: BorderRadius.circular(12),
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Expanded(
                    child: Text(
                      allocation.companyName,
                      style: Theme.of(context).textTheme.titleLarge?.copyWith(
                            fontWeight: FontWeight.bold,
                          ),
                    ),
                  ),
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                    decoration: BoxDecoration(
                      color: riskColor.withOpacity(0.2),
                      borderRadius: BorderRadius.circular(4),
                    ),
                    child: Text(
                      riskText,
                      style: TextStyle(
                        color: riskColor,
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 8),
              Text(
                'Sector: ${allocation.sector}',
                style: Theme.of(context).textTheme.bodyMedium,
              ),
              const SizedBox(height: 4),
              Text(
                'Goal: ${allocation.companyGoal}',
                style: Theme.of(context).textTheme.bodyMedium,
                maxLines: 2,
                overflow: TextOverflow.ellipsis,
              ),
              const SizedBox(height: 16),
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Text(
                    'Allocated: $formattedAmount',
                    style: Theme.of(context).textTheme.bodyLarge?.copyWith(
                          fontWeight: FontWeight.bold,
                          color: Theme.of(context).colorScheme.primary,
                        ),
                  ),
                  if (allocation.deadline != null)
                    Text(
                      'Deadline: ${allocation.deadline}',
                      style: Theme.of(context).textTheme.bodyMedium,
                    ),
                ],
              ),
              if (allocation.corruptionRiskScore != null) ...[
                const SizedBox(height: 8),
                LinearProgressIndicator(
                  value: allocation.corruptionRiskScore,
                  backgroundColor: Colors.grey[200],
                  valueColor: AlwaysStoppedAnimation<Color>(riskColor),
                ),
                const SizedBox(height: 4),
                Text(
                  'Corruption Risk: ${(allocation.corruptionRiskScore! * 100).toStringAsFixed(0)}%',
                  style: TextStyle(
                    color: riskColor,
                    fontSize: 12,
                    fontWeight: FontWeight.bold,
                  ),
                ),
              ],
            ],
          ),
        ),
      ),
    );
  }
} 