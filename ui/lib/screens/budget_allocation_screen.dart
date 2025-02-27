import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../models/budget_allocation.dart';
import '../providers/data_provider.dart';
import '../widgets/simplified_drawer.dart';

class BudgetAllocationScreen extends StatelessWidget {
  static const routeName = '/budget-allocations';

  const BudgetAllocationScreen({Key? key}) : super(key: key);

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('2025 Budget Allocations'),
      ),
      drawer: const SimplifiedDrawer(),
      body: Consumer<DataProvider>(
        builder: (ctx, dataProvider, _) {
          if (dataProvider.isLoading) {
            return const Center(child: CircularProgressIndicator());
          }

          if (dataProvider.budgetAllocations.isEmpty) {
            return const Center(
              child: Text('No budget allocation data available.'),
            );
          }

          final sectors = dataProvider.getUniqueSectors();
          return Padding(
            padding: const EdgeInsets.all(16.0),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text(
                  'Lithuania\'s 2025 State Budget Allocations',
                  style: TextStyle(
                    fontSize: 24, 
                    fontWeight: FontWeight.bold,
                  ),
                ),
                const SizedBox(height: 8),
                const Text(
                  'Budget allocations for state-controlled companies by sector',
                  style: TextStyle(
                    fontSize: 16,
                    color: Colors.grey,
                  ),
                ),
                const SizedBox(height: 24),
                _buildSectorSummary(dataProvider, sectors),
                const SizedBox(height: 16),
                const Text(
                  'Companies by Sector',
                  style: TextStyle(
                    fontSize: 20,
                    fontWeight: FontWeight.bold,
                  ),
                ),
                const SizedBox(height: 8),
                Expanded(
                  child: _buildCompaniesList(dataProvider, sectors),
                ),
              ],
            ),
          );
        },
      ),
    );
  }

  Widget _buildSectorSummary(DataProvider dataProvider, List<String> sectors) {
    // Create a map of sectors to their total allocations
    final Map<String, double> sectorTotals = {};
    for (final sector in sectors) {
      sectorTotals[sector] = dataProvider.getTotalAllocationForSector(sector);
    }

    // Sort sectors by allocation amount (descending)
    final sortedSectors = [...sectors];
    sortedSectors.sort((a, b) => sectorTotals[b]!.compareTo(sectorTotals[a]!));

    return Card(
      elevation: 4,
      child: Padding(
        padding: const EdgeInsets.all(16.0),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Text(
              'Sectoral Allocation Overview',
              style: TextStyle(
                fontSize: 18,
                fontWeight: FontWeight.bold,
              ),
            ),
            const SizedBox(height: 16),
            for (final sector in sortedSectors)
              Padding(
                padding: const EdgeInsets.only(bottom: 8.0),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      sector,
                      style: const TextStyle(
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                    const SizedBox(height: 4),
                    LinearProgressIndicator(
                      value: sectorTotals[sector]! / 
                             (sectorTotals.values.reduce((a, b) => a > b ? a : b)),
                      minHeight: 10,
                      backgroundColor: Colors.grey[200],
                      color: _getSectorColor(sector),
                    ),
                    const SizedBox(height: 4),
                    Text(
                      '€${sectorTotals[sector]!.toStringAsFixed(1)} million',
                      style: const TextStyle(
                        fontWeight: FontWeight.w500,
                      ),
                    ),
                  ],
                ),
              ),
          ],
        ),
      ),
    );
  }

  Widget _buildCompaniesList(DataProvider dataProvider, List<String> sectors) {
    return ListView.builder(
      itemCount: sectors.length,
      itemBuilder: (ctx, index) {
        final sector = sectors[index];
        final companies = dataProvider.getBudgetAllocationsBySector(sector);
        
        return ExpansionTile(
          title: Text(
            sector,
            style: const TextStyle(fontWeight: FontWeight.bold),
          ),
          subtitle: Text('${companies.length} companies'),
          leading: CircleAvatar(
            backgroundColor: _getSectorColor(sector),
            child: Text(
              sector.substring(0, 1),
              style: const TextStyle(color: Colors.white),
            ),
          ),
          children: companies.map((company) => _buildCompanyItem(company, dataProvider, companies.length)).toList(),
        );
      },
    );
  }

  Widget _buildCompanyItem(BudgetAllocation allocation, DataProvider dataProvider, int companyCount) {
    return ListTile(
      contentPadding: const EdgeInsets.symmetric(horizontal: 24.0),
      title: Text(allocation.companyName),
      subtitle: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text('Goal: ${allocation.companyGoal}'),
          Text('Deadline: ${allocation.deadline}'),
        ],
      ),
      isThreeLine: true,
      trailing: Chip(
        label: Text('€${(allocation.sectoralAllocation / companyCount).toStringAsFixed(1)}M'),
        backgroundColor: Colors.grey[200],
      ),
    );
  }

  Color _getSectorColor(String sector) {
    switch (sector) {
      case 'Defence':
        return Colors.red;
      case 'Public finances':
        return Colors.blue;
      case 'Agriculture':
        return Colors.green;
      case 'Energy':
        return Colors.orange;
      case 'Transport and communications':
        return Colors.purple;
      case 'Public security':
        return Colors.teal;
      case 'Culture and public information':
        return Colors.amber;
      case 'Environment':
        return Colors.lightGreen;
      default:
        return Colors.grey;
    }
  }
} 