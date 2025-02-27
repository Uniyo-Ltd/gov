import 'package:flutter/material.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:provider/provider.dart';
import 'package:intl/intl.dart';
import '../models/corruption_case.dart';
import '../providers/data_provider.dart';
import '../widgets/ad_banner.dart';
import '../widgets/corruption_visualization.dart';
import '../widgets/comment_section.dart';
import '../widgets/fund_allocation_section.dart';

class CorruptionDetailScreen extends StatelessWidget {
  final CorruptionCase corruptionCase;
  
  const CorruptionDetailScreen({
    super.key,
    required this.corruptionCase,
  });

  @override
  Widget build(BuildContext context) {
    final dataProvider = Provider.of<DataProvider>(context);
    final mp = dataProvider.mps.firstWhere((mp) => mp.id == corruptionCase.mpId);
    
    return Scaffold(
      appBar: AppBar(
        title: Text('Corruption Case', style: TextStyle(fontWeight: FontWeight.bold)),
        centerTitle: true,
        actions: [
          // Add a share button
          IconButton(
            icon: const Icon(Icons.share),
            onPressed: () {
              // Share functionality would go here
              ScaffoldMessenger.of(context).showSnackBar(
                const SnackBar(content: Text('Share feature coming soon')),
              );
            },
          ),
        ],
      ),
      body: SingleChildScrollView(
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // Case Hero Image
            _buildCaseImage(context),
            
            // Title with case ID overlay
            Container(
              width: double.infinity,
              padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
              color: Theme.of(context).colorScheme.primaryContainer,
              child: Row(
                children: [
                  Expanded(
                    child: Text(
                      corruptionCase.title, 
                      style: const TextStyle(
                        fontSize: 20,
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                  ),
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                    decoration: BoxDecoration(
                      color: Theme.of(context).colorScheme.primary,
                      borderRadius: BorderRadius.circular(8),
                    ),
                    child: Text(
                      'Case #${corruptionCase.id}',
                      style: TextStyle(
                        color: Theme.of(context).colorScheme.onPrimary,
                        fontSize: 12,
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                  ),
                ],
              ),
            ),
            
            // Case Details
            Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  // Amount and date
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Container(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 12,
                          vertical: 6,
                        ),
                        decoration: BoxDecoration(
                          color: Theme.of(context).colorScheme.error.withOpacity(0.2),
                          borderRadius: BorderRadius.circular(16),
                        ),
                        child: Text(
                          '€${corruptionCase.amount.toStringAsFixed(0)}',
                          style: TextStyle(
                            fontSize: 18,
                            fontWeight: FontWeight.bold,
                            color: Theme.of(context).colorScheme.error,
                          ),
                        ),
                      ),
                      Row(
                        children: [
                          const Icon(Icons.calendar_today, size: 16),
                          const SizedBox(width: 4),
                          Text(
                            DateFormat.yMMMd().format(DateTime.parse(corruptionCase.date)),
                            style: TextStyle(fontWeight: FontWeight.bold),
                          ),
                        ],
                      ),
                    ],
                  ).animate().fadeIn(delay: 100.ms),
                  
                  const SizedBox(height: 16),
                  
                  // MP info card
                  Card(
                    margin: EdgeInsets.zero,
                    child: Padding(
                      padding: const EdgeInsets.all(12),
                      child: Row(
                        children: [
                          // MP image
                          CircleAvatar(
                            radius: 24,
                            backgroundImage: mp.imageUrl.startsWith('assets/')
                                ? AssetImage(mp.imageUrl) as ImageProvider
                                : null,
                            child: mp.imageUrl.startsWith('assets/')
                                ? null
                                : const Icon(Icons.person),
                          ),
                          const SizedBox(width: 12),
                          // MP info
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  mp.name,
                                  style: const TextStyle(
                                    fontWeight: FontWeight.bold,
                                    fontSize: 16,
                                  ),
                                ),
                                Text(
                                  mp.party,
                                  style: TextStyle(
                                    color: Theme.of(context).colorScheme.secondary,
                                  ),
                                ),
                              ],
                            ),
                          ),
                          // View MP profile button
                          OutlinedButton.icon(
                            onPressed: () {
                              // Navigate to MP profile - add this later
                            },
                            icon: const Icon(Icons.person_search, size: 16),
                            label: const Text('Profile'),
                          ),
                        ],
                      ),
                    ),
                  ).animate().fadeIn(delay: 200.ms),
                  
                  const SizedBox(height: 16),
                  
                  // Corruption score
                  Container(
                    width: double.infinity,
                    padding: const EdgeInsets.all(12),
                    decoration: BoxDecoration(
                      color: _getCorruptionScoreColor(corruptionCase.corruptionScore).withOpacity(0.2),
                      borderRadius: BorderRadius.circular(8),
                    ),
                    child: Row(
                      children: [
                        const Icon(Icons.warning_amber_rounded),
                        const SizedBox(width: 8),
                        Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            const Text(
                              'Corruption Risk Score',
                              style: TextStyle(
                                fontWeight: FontWeight.bold,
                              ),
                            ),
                            const SizedBox(height: 4),
                            Text(
                              '${(corruptionCase.corruptionScore * 10).toStringAsFixed(0)}/10 - ${_getCorruptionLevelText(corruptionCase.corruptionScore)}',
                              style: TextStyle(
                                color: _getCorruptionScoreColor(corruptionCase.corruptionScore),
                                fontWeight: FontWeight.bold,
                              ),
                            ),
                          ],
                        ),
                      ],
                    ),
                  ).animate().fadeIn(delay: 300.ms),
                  
                  const SizedBox(height: 16),
                  
                  // Description
                  Text(
                    corruptionCase.description,
                    style: const TextStyle(
                      fontSize: 16,
                    ),
                  ).animate().fadeIn(delay: 400.ms),
                  
                  const SizedBox(height: 16),
                  
                  // Evidence
                  if (corruptionCase.evidence.isNotEmpty)
                    Card(
                      color: Theme.of(context).colorScheme.surface,
                      child: Padding(
                        padding: const EdgeInsets.all(16),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Row(
                              children: [
                                Icon(
                                  Icons.gavel,
                                  color: Theme.of(context).colorScheme.primary,
                                ),
                                const SizedBox(width: 8),
                                const Text(
                                  'Evidence',
                                  style: TextStyle(
                                    fontSize: 18,
                                    fontWeight: FontWeight.bold,
                                  ),
                                ),
                              ],
                            ),
                            const SizedBox(height: 8),
                            Text(corruptionCase.evidence),
                          ],
                        ),
                      ),
                    ).animate().fadeIn(delay: 500.ms),
                ],
              ),
            ),
            
            // Ad Banner
            AdBanner(
              adSize: AdBannerSize.medium,
              adPosition: AdPosition.middle,
            ),
            
            // Corruption Visualization
            const Padding(
              padding: EdgeInsets.symmetric(horizontal: 16, vertical: 8),
              child: Text(
                'Money Flow Visualization',
                style: TextStyle(
                  fontSize: 20,
                  fontWeight: FontWeight.bold,
                ),
              ),
            ),
            SizedBox(
              height: 500,
              child: CorruptionVisualization(
                transactions: dataProvider.getTransactionsForMP(corruptionCase.mpId),
                mp: mp,
              ),
            ).animate().fadeIn(delay: 600.ms),
            
            const SizedBox(height: 16),
            
            // Comment Section
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 16),
              child: CommentSection(
                corruptionCase: corruptionCase,
              ),
            ).animate().fadeIn(delay: 700.ms),
            
            const SizedBox(height: 16),
            
            // Fund Allocation Section
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 16),
              child: FundAllocationSection(
                corruptionCase: corruptionCase,
              ),
            ).animate().fadeIn(delay: 800.ms),
            
            const SizedBox(height: 24),
            
            // Bottom Ad Banner
            AdBanner(
              adSize: AdBannerSize.large,
              adPosition: AdPosition.bottom,
            ),
            
            const SizedBox(height: 24),
          ],
        ),
      ),
    );
  }
  
  Color _getCorruptionScoreColor(double score) {
    if (score <= 3) {
      return Colors.green;
    } else if (score <= 7) {
      return Colors.orange;
    } else {
      return Colors.red;
    }
  }
  
  String _getCorruptionLevelText(double score) {
    if (score <= 3) {
      return 'Low Risk';
    } else if (score <= 7) {
      return 'Medium Risk';
    } else {
      return 'High Risk';
    }
  }

  // Helper method for case image
  Widget _buildCaseImage(BuildContext context) {
    final theme = Theme.of(context);
    
    // Check if we have a valid asset path
    if (corruptionCase.imageUrl.isNotEmpty && corruptionCase.imageUrl.startsWith('assets/')) {
      return SizedBox(
        height: 200,
        width: double.infinity,
        child: Image.asset(
          corruptionCase.imageUrl,
          fit: BoxFit.cover,
          errorBuilder: (context, error, stackTrace) {
            return _buildPlaceholderImage(context);
          },
        ),
      );
    }
    
    // Fallback to placeholder
    return _buildPlaceholderImage(context);
  }

  // Add helper method for placeholder image
  Widget _buildPlaceholderImage(BuildContext context) {
    final theme = Theme.of(context);
    return Container(
      height: 200,
      width: double.infinity,
      color: theme.colorScheme.surfaceVariant,
      child: Center(
        child: Icon(
          Icons.gavel,
          size: 80,
          color: theme.colorScheme.onSurfaceVariant.withOpacity(0.5),
        ),
      ),
    );
  }
} 