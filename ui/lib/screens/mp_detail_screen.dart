import 'package:flutter/material.dart';
import '../models/mp.dart';
import '../models/mp_performance.dart';
import '../providers/data_provider.dart';
import '../widgets/mp_performance_card.dart';
import 'package:provider/provider.dart';

class MPDetailScreen extends StatelessWidget {
  final int mpId;
  
  const MPDetailScreen({
    Key? key,
    required this.mpId,
  }) : super(key: key);

  @override
  Widget build(BuildContext context) {
    final dataProvider = Provider.of<DataProvider>(context);
    final mp = dataProvider.getMPById(mpId);
    
    if (mp == null || mp.id == -1) {
      return Scaffold(
        appBar: AppBar(
          title: const Text('MP Not Found'),
        ),
        body: Center(
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              const Icon(
                Icons.error_outline,
                size: 64,
                color: Colors.red,
              ),
              const SizedBox(height: 16),
              Text(
                'Could not find MP with ID: $mpId',
                style: Theme.of(context).textTheme.titleLarge,
                textAlign: TextAlign.center,
              ),
              const SizedBox(height: 32),
              ElevatedButton(
                onPressed: () => Navigator.pop(context),
                child: const Text('Go Back'),
              ),
            ],
          ),
        ),
      );
    }
    
    return Scaffold(
      appBar: AppBar(
        title: Text(mp.name),
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(16.0),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // MP header with image
            Center(
              child: Hero(
                tag: 'mp-image-${mp.id}',
                child: CircleAvatar(
                  radius: 80,
                  backgroundImage: mp.imageUrl.isNotEmpty && mp.imageUrl.startsWith('assets/')
                      ? AssetImage(mp.imageUrl)
                      : null,
                  child: mp.imageUrl.isEmpty || !mp.imageUrl.startsWith('assets/')
                      ? const Icon(Icons.person, size: 80)
                      : null,
                ),
              ),
            ),
            const SizedBox(height: 24),
            
            // MP info
            Center(
              child: Column(
                children: [
                  Text(
                    mp.name,
                    style: Theme.of(context).textTheme.headlineMedium?.copyWith(
                      fontWeight: FontWeight.bold,
                    ),
                    textAlign: TextAlign.center,
                  ),
                  const SizedBox(height: 8),
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                    decoration: BoxDecoration(
                      color: _getPartyColor(mp.party, Theme.of(context)),
                      borderRadius: BorderRadius.circular(16),
                    ),
                    child: Text(
                      mp.party,
                      style: Theme.of(context).textTheme.titleMedium?.copyWith(
                        color: Colors.white,
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                  ),
                  
                  // Performance Rating - visible if MP has performance data
                  if (mp.performance != null)
                    Padding(
                      padding: const EdgeInsets.only(top: 12.0),
                      child: Container(
                        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
                        decoration: BoxDecoration(
                          color: MPPerformance.getRatingColor(mp.performance!.averageRating),
                          borderRadius: BorderRadius.circular(16),
                          boxShadow: [
                            BoxShadow(
                              color: Colors.black.withOpacity(0.1),
                              blurRadius: 2,
                              offset: const Offset(0, 1),
                            ),
                          ],
                        ),
                        child: Row(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            const Icon(
                              Icons.star,
                              size: 18,
                              color: Colors.white,
                            ),
                            const SizedBox(width: 4),
                            Text(
                              'Performance Rating: ${mp.performance!.averageRating.toStringAsFixed(1)}',
                              style: Theme.of(context).textTheme.titleMedium?.copyWith(
                                color: Colors.white,
                                fontWeight: FontWeight.bold,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                ],
              ),
            ),
            
            const SizedBox(height: 32),
            
            // MP Details
            Card(
              child: Padding(
                padding: const EdgeInsets.all(16.0),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'Overview',
                      style: Theme.of(context).textTheme.titleLarge?.copyWith(
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                    const SizedBox(height: 16),
                    _buildInfoRow(context, 'MP ID:', mp.id.toString()),
                    const Divider(),
                    _buildInfoRow(context, 'Party:', mp.party),
                    const Divider(),
                    _buildInfoRow(context, 'Years in Parliament:', 'Information not available'),
                  ],
                ),
              ),
            ),
            
            // Performance Metrics Card - only displayed if MP has performance data
            if (mp.performance != null) ...[
              const SizedBox(height: 16),
              MPPerformanceCard(performance: mp.performance!),
            ],
            
            const SizedBox(height: 16),
            
            // Placeholder for additional MP details
            Card(
              child: Padding(
                padding: const EdgeInsets.all(16.0),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'Budget Allocations',
                      style: Theme.of(context).textTheme.titleLarge?.copyWith(
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                    const SizedBox(height: 16),
                    const Center(
                      child: Padding(
                        padding: EdgeInsets.all(32.0),
                        child: Text(
                          'Budget allocation data coming soon',
                          style: TextStyle(
                            fontStyle: FontStyle.italic,
                          ),
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
  
  Widget _buildInfoRow(BuildContext context, String label, String value) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 8.0),
      child: Row(
        children: [
          Text(
            label,
            style: TextStyle(
              fontWeight: FontWeight.bold,
              color: Theme.of(context).colorScheme.secondary,
            ),
          ),
          const SizedBox(width: 8),
          Expanded(
            child: Text(
              value,
              textAlign: TextAlign.end,
            ),
          ),
        ],
      ),
    );
  }
  
  Color _getPartyColor(String party, ThemeData theme) {
    switch (party) {
      case 'Tėvynės Sąjunga':
        return Colors.blue.shade800;
      case 'Liberalų Sąjūdis':
        return Colors.yellow.shade700;
      case 'Laisvės Partija':
        return Colors.purple.shade500;
      case 'Tautos ir Teisingumo Sąjunga':
        return Colors.green.shade700;
      case 'LSDP':
        return Colors.red.shade700;
      case 'Valstiečių Sąjunga':
        return Colors.lightGreen.shade700;
      default:
        return theme.colorScheme.primary;
    }
  }
} 