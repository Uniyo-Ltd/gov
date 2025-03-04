import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../models/corruption_case.dart';
import '../providers/data_provider.dart';
import '../widgets/app_scaffold.dart';

class CorruptionCaseListScreen extends StatefulWidget {
  static const routeName = '/corruption-cases';
  
  const CorruptionCaseListScreen({Key? key}) : super(key: key);

  @override
  _CorruptionCaseListScreenState createState() => _CorruptionCaseListScreenState();
}

class _CorruptionCaseListScreenState extends State<CorruptionCaseListScreen> {
  String _searchQuery = '';
  String _selectedStatus = 'All Statuses';

  @override
  Widget build(BuildContext context) {
    return Consumer<DataProvider>(
      builder: (context, dataProvider, child) {
        final corruptionCases = dataProvider.corruptionCases;
        
        // Get unique statuses
        final statuses = ['All Statuses'];
        for (final caseItem in corruptionCases) {
          if (!statuses.contains(caseItem.status)) {
            statuses.add(caseItem.status);
          }
        }
        
        // Filter by search query and status
        var filteredCases = corruptionCases.where((caseItem) {
          final titleMatch = caseItem.title.toLowerCase().contains(_searchQuery.toLowerCase());
          final descriptionMatch = caseItem.description.toLowerCase().contains(_searchQuery.toLowerCase());
          final statusMatch = _selectedStatus == 'All Statuses' || caseItem.status == _selectedStatus;
          
          return (titleMatch || descriptionMatch) && statusMatch;
        }).toList();
        
        // Sort by corruption score (highest first)
        filteredCases.sort((a, b) => b.corruptionScore.compareTo(a.corruptionScore));

        return AppScaffold(
          title: 'Corruption Cases',
          body: Column(
            children: [
              _buildHeader(context),
              _buildFilterBar(context, statuses),
              Expanded(
                child: filteredCases.isEmpty
                    ? _buildEmptyState()
                    : _buildCaseList(filteredCases),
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
            'Corruption Cases Registry',
            style: Theme.of(context).textTheme.headlineMedium?.copyWith(
                  color: Theme.of(context).colorScheme.primary,
                  fontWeight: FontWeight.bold,
                ),
          ),
          const SizedBox(height: 8),
          Text(
            'Explore potential corruption cases in Lithuanian government spending',
            style: Theme.of(context).textTheme.bodyLarge,
          ),
          const SizedBox(height: 16),
          TextField(
            decoration: InputDecoration(
              hintText: 'Search by title or description...',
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
  
  Widget _buildFilterBar(BuildContext context, List<String> statuses) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
      color: Theme.of(context).colorScheme.surfaceVariant,
      child: Row(
        children: [
          Expanded(
            child: DropdownButtonFormField<String>(
              decoration: InputDecoration(
                labelText: 'Status',
                border: OutlineInputBorder(
                  borderRadius: BorderRadius.circular(8),
                ),
                contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
              ),
              value: _selectedStatus,
              items: statuses.map((status) {
                return DropdownMenuItem<String>(
                  value: status,
                  child: Text(status),
                );
              }).toList(),
              onChanged: (value) {
                if (value != null) {
                  setState(() {
                    _selectedStatus = value;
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
            'No corruption cases found',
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
  
  Widget _buildCaseList(List<CorruptionCase> cases) {
    return ListView.builder(
      padding: const EdgeInsets.all(16),
      itemCount: cases.length,
      itemBuilder: (context, index) {
        final caseItem = cases[index];
        return _buildCaseCard(context, caseItem);
      },
    );
  }
  
  Widget _buildCaseCard(BuildContext context, CorruptionCase caseItem) {
    final formattedDate = caseItem.date != null 
        ? '${caseItem.date.day}/${caseItem.date.month}/${caseItem.date.year}'
        : 'Unknown date';
        
    final formattedAmount = '€${caseItem.amount.toStringAsFixed(2)}';
    
    // Determine status color
    Color statusColor;
    switch (caseItem.status.toLowerCase()) {
      case 'ongoing':
        statusColor = Colors.orange;
        break;
      case 'resolved':
        statusColor = Colors.blue;
        break;
      case 'convicted':
        statusColor = Colors.red;
        break;
      case 'dismissed':
        statusColor = Colors.green;
        break;
      default:
        statusColor = Colors.grey;
    }
    
    return Card(
      margin: const EdgeInsets.only(bottom: 16),
      elevation: 2,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(12),
      ),
      child: InkWell(
        onTap: () {
          // Navigate to case detail screen
          // Navigator.of(context).pushNamed(
          //   CorruptionCaseDetailScreen.routeName,
          //   arguments: caseItem.id,
          // );
        },
        borderRadius: BorderRadius.circular(12),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // Case header with image
            if (caseItem.imageUrl.isNotEmpty)
              ClipRRect(
                borderRadius: const BorderRadius.only(
                  topLeft: Radius.circular(12),
                  topRight: Radius.circular(12),
                ),
                child: Image.asset(
                  caseItem.imageUrl,
                  height: 150,
                  width: double.infinity,
                  fit: BoxFit.cover,
                ),
              ),
            
            // Case details
            Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Expanded(
                        child: Text(
                          caseItem.title,
                          style: Theme.of(context).textTheme.titleLarge?.copyWith(
                                fontWeight: FontWeight.bold,
                              ),
                        ),
                      ),
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                        decoration: BoxDecoration(
                          color: statusColor.withOpacity(0.2),
                          borderRadius: BorderRadius.circular(4),
                        ),
                        child: Text(
                          caseItem.status,
                          style: TextStyle(
                            color: statusColor,
                            fontWeight: FontWeight.bold,
                          ),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 8),
                  Text(
                    caseItem.description,
                    style: Theme.of(context).textTheme.bodyMedium,
                    maxLines: 3,
                    overflow: TextOverflow.ellipsis,
                  ),
                  const SizedBox(height: 16),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Text(
                        'Amount: $formattedAmount',
                        style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                              fontWeight: FontWeight.bold,
                            ),
                      ),
                      Text(
                        'Date: $formattedDate',
                        style: Theme.of(context).textTheme.bodyMedium,
                      ),
                    ],
                  ),
                  const SizedBox(height: 8),
                  Row(
                    children: [
                      Icon(
                        Icons.warning_amber_rounded,
                        color: Colors.red,
                        size: 16,
                      ),
                      const SizedBox(width: 4),
                      Text(
                        'Corruption Score: ${(caseItem.corruptionScore * 100).toStringAsFixed(0)}%',
                        style: TextStyle(
                          color: Colors.red,
                          fontWeight: FontWeight.bold,
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
} 