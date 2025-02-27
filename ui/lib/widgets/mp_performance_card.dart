import 'package:flutter/material.dart';
import 'package:intl/intl.dart';
import '../models/mp_performance.dart';

class MPPerformanceCard extends StatelessWidget {
  final MPPerformance performance;
  
  const MPPerformanceCard({
    super.key,
    required this.performance,
  });
  
  @override
  Widget build(BuildContext context) {
    final currencyFormatter = NumberFormat.currency(
      symbol: '€',
      decimalDigits: 0,
    );
    
    return Card(
      margin: EdgeInsets.zero,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(12),
      ),
      child: Padding(
        padding: const EdgeInsets.all(16.0),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                const Icon(Icons.analytics, size: 20),
                const SizedBox(width: 8),
                Text(
                  'Performance Metrics',
                  style: Theme.of(context).textTheme.titleLarge?.copyWith(
                    fontWeight: FontWeight.bold,
                  ),
                ),
              ],
            ),
            const SizedBox(height: 16),
            
            // Financial Metrics
            _buildPerformanceRow(
              context,
              label: 'Invested',
              value: currencyFormatter.format(performance.invested * 1000),
              icon: Icons.account_balance,
              tooltip: 'Amount of public money allocated by this MP',
            ),
            const SizedBox(height: 8),
            _buildPerformanceRow(
              context,
              label: 'Earned',
              value: currencyFormatter.format(performance.earned * 1000),
              icon: Icons.trending_up,
              tooltip: 'Returns or revenue generated from investments',
            ),
            const SizedBox(height: 8),
            _buildPerformanceRow(
              context,
              label: 'Returned',
              value: currencyFormatter.format(performance.returned * 1000),
              icon: Icons.account_balance_wallet,
              tooltip: 'Money returned to public coffers',
            ),
            const SizedBox(height: 8),
            _buildPerformanceRow(
              context,
              label: 'Profit',
              value: currencyFormatter.format(performance.profit * 1000),
              icon: Icons.attach_money,
              tooltip: 'Net profit or loss from financial activities',
              valueColor: performance.profit >= 0 ? Colors.green : Colors.red,
            ),
            
            const Divider(height: 24),
            
            // Rating Metrics
            _buildRatingRow(
              context,
              label: 'Transparency',
              rating: performance.transparency,
              icon: Icons.visibility,
              tooltip: 'Rating of transparency in financial dealings',
            ),
            const SizedBox(height: 8),
            _buildRatingRow(
              context,
              label: 'Quality of Life Impact',
              rating: performance.qualityOfLifeImprovement,
              icon: Icons.family_restroom,
              tooltip: 'Measurable impact on citizens\' quality of life',
            ),
            const SizedBox(height: 16),
            
            // Overall Rating
            _buildRatingRow(
              context,
              label: 'Overall Rating',
              rating: performance.averageRating,
              icon: Icons.star,
              tooltip: 'Weighted average of all performance metrics',
              isOverall: true,
            ),
          ],
        ),
      ),
    );
  }
  
  Widget _buildPerformanceRow(
    BuildContext context, {
    required String label,
    required String value,
    required IconData icon,
    required String tooltip,
    Color? valueColor,
  }) {
    return Tooltip(
      message: tooltip,
      child: Row(
        children: [
          Icon(icon, size: 18, color: Colors.grey),
          const SizedBox(width: 8),
          Text(
            label,
            style: Theme.of(context).textTheme.bodyMedium,
          ),
          const Spacer(),
          Text(
            value,
            style: Theme.of(context).textTheme.bodyMedium?.copyWith(
              fontWeight: FontWeight.bold,
              color: valueColor,
            ),
          ),
        ],
      ),
    );
  }
  
  Widget _buildRatingRow(
    BuildContext context, {
    required String label,
    required double rating,
    required IconData icon,
    required String tooltip,
    bool isOverall = false,
  }) {
    final color = MPPerformance.getRatingColor(rating);
    final ratingText = rating.toStringAsFixed(1);
    
    return Tooltip(
      message: tooltip,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Icon(icon, size: 18, color: Colors.grey),
              const SizedBox(width: 8),
              Text(
                label,
                style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                  fontWeight: isOverall ? FontWeight.bold : null,
                ),
              ),
              const Spacer(),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                decoration: BoxDecoration(
                  color: color,
                  borderRadius: BorderRadius.circular(12),
                ),
                child: Text(
                  ratingText,
                  style: Theme.of(context).textTheme.bodySmall?.copyWith(
                    color: Colors.white,
                    fontWeight: FontWeight.bold,
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 4),
          ClipRRect(
            borderRadius: BorderRadius.circular(4),
            child: LinearProgressIndicator(
              value: rating / 100,
              backgroundColor: Colors.grey.withOpacity(0.2),
              color: color,
              minHeight: isOverall ? 8 : 4,
            ),
          ),
        ],
      ),
    );
  }
} 