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
                child: Stack(
                  children: [
                    CircleAvatar(
                      radius: 80,
                      backgroundImage: mp.imageUrl.isNotEmpty && mp.imageUrl.startsWith('assets/')
                          ? AssetImage(mp.imageUrl)
                          : null,
                      child: mp.imageUrl.isEmpty || !mp.imageUrl.startsWith('assets/')
                          ? const Icon(Icons.person, size: 80)
                          : null,
                    ),
                    // Add a contribute button overlay if not verified
                    if (!mp.isVerified)
                      Positioned(
                        bottom: 0,
                        right: 0,
                        child: Container(
                          padding: const EdgeInsets.all(2),
                          decoration: BoxDecoration(
                            color: Colors.white,
                            shape: BoxShape.circle,
                            boxShadow: [
                              BoxShadow(
                                color: Colors.black.withOpacity(0.2),
                                blurRadius: 4,
                                offset: const Offset(0, 2),
                              ),
                            ],
                          ),
                          child: InkWell(
                            onTap: () => _showContributeDialog(context, mp),
                            child: CircleAvatar(
                              radius: 20,
                              backgroundColor: Theme.of(context).colorScheme.secondary,
                              child: const Icon(
                                Icons.add_circle_outline,
                                color: Colors.white,
                              ),
                            ),
                          ),
                        ),
                      ),
                  ],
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
            
            // Add contribution section before performance card
            const SizedBox(height: 40),
            if (!mp.isVerified)
              Container(
                padding: const EdgeInsets.all(16),
                decoration: BoxDecoration(
                  color: Colors.amber.withOpacity(0.1),
                  borderRadius: BorderRadius.circular(8),
                  border: Border.all(
                    color: Colors.amber.shade700,
                    width: 1,
                  ),
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Icon(
                          Icons.info_outline,
                          color: Colors.amber.shade700,
                        ),
                        const SizedBox(width: 8),
                        Text(
                          'Help Complete This Profile',
                          style: Theme.of(context).textTheme.titleMedium?.copyWith(
                            fontWeight: FontWeight.bold,
                            color: Colors.amber.shade900,
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 8),
                    const Text(
                      'This MP profile has missing or unverified information. Do you have access to official documentation that could fill in the gaps?',
                    ),
                    const SizedBox(height: 16),
                    ElevatedButton.icon(
                      onPressed: () => _showContributeDialog(context, mp),
                      icon: const Icon(Icons.add_circle_outline),
                      label: const Text('Contribute Information'),
                      style: ElevatedButton.styleFrom(
                        backgroundColor: Theme.of(context).colorScheme.secondary,
                        foregroundColor: Colors.white,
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

  // Helper method to show the contribute dialog
  void _showContributeDialog(BuildContext context, MP mp) {
    showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Contribute Information'),
        content: SingleChildScrollView(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                'Help improve the transparency profile for ${mp.name}',
                style: const TextStyle(fontWeight: FontWeight.bold),
              ),
              const SizedBox(height: 16),
              const Text(
                'What information can you contribute? (All contributions must include references to official sources)',
              ),
              const SizedBox(height: 12),
              _buildContributionField(
                context,
                icon: Icons.business,
                title: 'Company Connections',
                description: 'Companies owned or connected to this MP',
                placeholder: 'e.g., Board member of Company X since 2018',
              ),
              _buildContributionField(
                context,
                icon: Icons.euro,
                title: 'Financial Information',
                description: 'Salary, investments, or declared assets',
                placeholder: 'e.g., €75,000 annual salary as documented in...',
              ),
              _buildContributionField(
                context,
                icon: Icons.description,
                title: 'Official Documentation Link',
                description: 'Provide URL to official documentation',
                placeholder: 'e.g., https://example.gov.lt/declarations/...',
              ),
              const SizedBox(height: 16),
              Container(
                padding: const EdgeInsets.all(8),
                decoration: BoxDecoration(
                  color: Colors.blue.shade50,
                  borderRadius: BorderRadius.circular(8),
                  border: Border.all(color: Colors.blue.shade200),
                ),
                child: const Row(
                  children: [
                    Icon(Icons.verified_user, color: Colors.blue),
                    SizedBox(width: 8),
                    Expanded(
                      child: Text(
                        'All submissions are reviewed for accuracy before being published.',
                        style: TextStyle(fontSize: 12),
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(ctx).pop(),
            child: const Text('Cancel'),
          ),
          ElevatedButton(
            onPressed: () {
              // In a real app, this would submit the contribution
              ScaffoldMessenger.of(context).showSnackBar(
                const SnackBar(
                  content: Text('Thank you for your contribution!'),
                  backgroundColor: Colors.green,
                ),
              );
              Navigator.of(ctx).pop();
            },
            child: const Text('Submit'),
          ),
        ],
      ),
    );
  }

  Widget _buildContributionField(
    BuildContext context, {
    required IconData icon,
    required String title,
    required String description,
    required String placeholder,
  }) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Icon(icon, size: 18, color: Theme.of(context).colorScheme.primary),
              const SizedBox(width: 8),
              Text(
                title,
                style: const TextStyle(fontWeight: FontWeight.bold),
              ),
            ],
          ),
          const SizedBox(height: 4),
          Text(
            description,
            style: TextStyle(
              fontSize: 12,
              color: Colors.grey.shade700,
            ),
          ),
          const SizedBox(height: 8),
          TextField(
            decoration: InputDecoration(
              hintText: placeholder,
              hintStyle: TextStyle(
                fontSize: 12,
                fontStyle: FontStyle.italic,
                color: Colors.grey.shade500,
              ),
              border: const OutlineInputBorder(),
              contentPadding: const EdgeInsets.symmetric(
                horizontal: 12,
                vertical: 8,
              ),
            ),
            maxLines: title == 'Official Documentation Link' ? 1 : 2,
          ),
        ],
      ),
    );
  }
} 