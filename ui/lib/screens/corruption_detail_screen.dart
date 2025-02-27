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
        title: Text(corruptionCase.title),
        centerTitle: true,
      ),
      body: SingleChildScrollView(
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // Case Hero Image
            if (corruptionCase.imageUrl.isNotEmpty)
              Image.network(
                corruptionCase.imageUrl,
                height: 200,
                width: double.infinity,
                fit: BoxFit.cover,
                errorBuilder: (context, error, stackTrace) {
                  return _buildPlaceholderImage(context);
                },
              )
            else
              _buildPlaceholderImage(context),
            
            // Case Details
            Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  // Title and amount
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Expanded(
                        child: Text(
                          corruptionCase.title,
                          style: const TextStyle(
                            fontSize: 24,
                            fontWeight: FontWeight.bold,
                          ),
                        ),
                      ),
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
                    ],
                  ).animate().fadeIn(delay: 100.ms),
                  
                  const SizedBox(height: 8),
                  
                  // MP info and date
                  Row(
                    children: [
                      const Icon(Icons.person, size: 16),
                      const SizedBox(width: 4),
                      Text(
                        mp.name,
                        style: const TextStyle(
                          fontWeight: FontWeight.bold,
                        ),
                      ),
                      const Spacer(),
                      const Icon(Icons.calendar_today, size: 16),
                      const SizedBox(width: 4),
                      Text(corruptionCase.date),
                    ],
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

  // Helper method to build a placeholder image
  Widget _buildPlaceholderImage(BuildContext context) {
    return Container(
      height: 200,
      width: double.infinity,
      color: Theme.of(context).colorScheme.primary.withOpacity(0.3),
      child: Center(
        child: Icon(
          Icons.image_not_supported,
          size: 48,
          color: Theme.of(context).colorScheme.primary,
        ),
      ),
    );
  }
} 