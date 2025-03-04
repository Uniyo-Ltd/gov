import 'package:flutter/material.dart';
import 'package:intl/intl.dart';
import 'package:flutter_animate/flutter_animate.dart';
import '../models/budget_tracker.dart';

class BudgetTrackerCard extends StatelessWidget {
  final BudgetTracker tracker;
  final bool isCompact;
  
  const BudgetTrackerCard({
    Key? key,
    required this.tracker,
    this.isCompact = false,
  }) : super(key: key);

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final percentComplete = tracker.getSavingsPercentage();
    
    if (isCompact) {
      return _buildCompactTracker(context, theme, percentComplete);
    } else {
      return _buildFullTracker(context, theme, percentComplete);
    }
  }
  
  Widget _buildCompactTracker(BuildContext context, ThemeData theme, double percentComplete) {
    final numberFormat = NumberFormat.compactCurrency(
      locale: 'en_US',
      symbol: '\$',
      decimalDigits: 1,
    );
    
    return Card(
      margin: EdgeInsets.zero,
      clipBehavior: Clip.antiAlias,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Header
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 16.0, vertical: 12.0),
            color: Colors.green.shade700,
            child: Row(
              children: [
                const Icon(Icons.account_balance, color: Colors.white),
                const SizedBox(width: 8.0),
                Text(
                  'Budget Tracker',
                  style: theme.textTheme.titleMedium?.copyWith(
                    fontWeight: FontWeight.bold,
                    color: Colors.white,
                  ),
                ),
              ],
            ),
          ),
          
          // Content
          Padding(
            padding: const EdgeInsets.all(16.0),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                // Budget overview
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text(
                      'Savings Goal:',
                      style: theme.textTheme.bodyMedium,
                    ),
                    Text(
                      numberFormat.format(tracker.savingsGoal),
                      style: theme.textTheme.bodyMedium?.copyWith(
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 8.0),
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text(
                      'Current Savings:',
                      style: theme.textTheme.bodyMedium,
                    ),
                    Text(
                      numberFormat.format(tracker.currentSavings),
                      style: theme.textTheme.bodyMedium?.copyWith(
                        fontWeight: FontWeight.bold,
                        color: Colors.green.shade600,
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 12.0),
                
                // Progress bar
                LinearProgressIndicator(
                  value: percentComplete / 100,
                  backgroundColor: Colors.grey.shade200,
                  color: Colors.green.shade500,
                  minHeight: 8.0,
                  borderRadius: BorderRadius.circular(4.0),
                ),
                const SizedBox(height: 4.0),
                Row(
                  mainAxisAlignment: MainAxisAlignment.end,
                  children: [
                    Text(
                      '${percentComplete.toStringAsFixed(2)}%',
                      style: theme.textTheme.bodySmall?.copyWith(
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 16.0),
                
                // Key stats
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceAround,
                  children: [
                    _buildCompactStatItem(
                      context,
                      icon: Icons.calendar_today,
                      value: tracker.daysRemaining.toString(),
                      label: 'Days',
                      color: Colors.blue.shade600,
                    ),
                    _buildCompactStatItem(
                      context,
                      icon: Icons.people,
                      value: '\$${NumberFormat('#,###').format(tracker.savingsPerTaxpayer)}',
                      label: 'Per Taxpayer',
                      color: Colors.purple.shade600,
                    ),
                    _buildCompactStatItem(
                      context,
                      icon: Icons.folder,
                      value: tracker.initiativesCount.toString(),
                      label: 'Initiatives',
                      color: Colors.amber.shade600,
                    ),
                  ],
                ),
              ],
            ),
          ),
        ],
      ),
    ).animate().fadeIn(duration: 600.ms);
  }
  
  Widget _buildFullTracker(BuildContext context, ThemeData theme, double percentComplete) {
    final numberFormat = NumberFormat.compactCurrency(
      locale: 'en_US',
      symbol: '\$',
      decimalDigits: 1,
    );
    
    return Card(
      margin: EdgeInsets.zero,
      clipBehavior: Clip.antiAlias,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Header
          Container(
            padding: const EdgeInsets.all(16.0),
            color: Colors.green.shade700,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    const Icon(Icons.account_balance, color: Colors.white),
                    const SizedBox(width: 8.0),
                    Text(
                      'Government Budget Tracker',
                      style: theme.textTheme.titleLarge?.copyWith(
                        fontWeight: FontWeight.bold,
                        color: Colors.white,
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 4.0),
                Text(
                  'Following the money and tracking savings',
                  style: theme.textTheme.bodyMedium?.copyWith(
                    color: Colors.white.withOpacity(0.8),
                  ),
                ),
              ],
            ),
          ),
          
          // Stats Grid
          Padding(
            padding: const EdgeInsets.all(16.0),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                // Budget overview card
                Card(
                  margin: EdgeInsets.zero,
                  child: Padding(
                    padding: const EdgeInsets.all(16.0),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          'Budget Overview',
                          style: theme.textTheme.titleMedium?.copyWith(
                            fontWeight: FontWeight.bold,
                          ),
                        ),
                        const SizedBox(height: 16.0),
                        Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            Text(
                              'Total Budget:',
                              style: theme.textTheme.bodyMedium,
                            ),
                            Text(
                              numberFormat.format(tracker.totalBudget),
                              style: theme.textTheme.bodyMedium?.copyWith(
                                fontWeight: FontWeight.bold,
                              ),
                            ),
                          ],
                        ),
                        const SizedBox(height: 8.0),
                        Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            Text(
                              'Savings Goal:',
                              style: theme.textTheme.bodyMedium,
                            ),
                            Text(
                              numberFormat.format(tracker.savingsGoal),
                              style: theme.textTheme.bodyMedium?.copyWith(
                                fontWeight: FontWeight.bold,
                              ),
                            ),
                          ],
                        ),
                        const SizedBox(height: 8.0),
                        Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            Text(
                              'Current Savings:',
                              style: theme.textTheme.bodyMedium,
                            ),
                            Text(
                              numberFormat.format(tracker.currentSavings),
                              style: theme.textTheme.bodyMedium?.copyWith(
                                fontWeight: FontWeight.bold,
                                color: Colors.green.shade600,
                              ),
                            ),
                          ],
                        ),
                        const SizedBox(height: 16.0),
                        
                        // Progress bar
                        Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            Text(
                              'Progress toward goal',
                              style: theme.textTheme.bodySmall,
                            ),
                            Text(
                              '${percentComplete.toStringAsFixed(2)}%',
                              style: theme.textTheme.bodySmall?.copyWith(
                                fontWeight: FontWeight.bold,
                              ),
                            ),
                          ],
                        ),
                        const SizedBox(height: 4.0),
                        LinearProgressIndicator(
                          value: percentComplete / 100,
                          backgroundColor: Colors.grey.shade200,
                          color: Colors.green.shade500,
                          minHeight: 8.0,
                          borderRadius: BorderRadius.circular(4.0),
                        ),
                      ],
                    ),
                  ),
                ),
                
                const SizedBox(height: 16.0),
                
                // Key metrics grid
                Card(
                  margin: EdgeInsets.zero,
                  child: Padding(
                    padding: const EdgeInsets.all(16.0),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          'Key Metrics',
                          style: theme.textTheme.titleMedium?.copyWith(
                            fontWeight: FontWeight.bold,
                          ),
                        ),
                        const SizedBox(height: 16.0),
                        Row(
                          children: [
                            Expanded(
                              child: _buildStatItem(
                                context,
                                icon: Icons.calendar_today,
                                value: tracker.daysRemaining.toString(),
                                label: 'Days Remaining',
                                color: Colors.blue.shade600,
                              ),
                            ),
                            const SizedBox(width: 16.0),
                            Expanded(
                              child: _buildStatItem(
                                context,
                                icon: Icons.people,
                                value: '\$${NumberFormat('#,###').format(tracker.savingsPerTaxpayer)}',
                                label: 'Savings Per Taxpayer',
                                color: Colors.purple.shade600,
                              ),
                            ),
                          ],
                        ),
                        const SizedBox(height: 16.0),
                        Row(
                          children: [
                            Expanded(
                              child: _buildStatItem(
                                context,
                                icon: Icons.folder,
                                value: tracker.initiativesCount.toString(),
                                label: 'Initiatives',
                                color: Colors.amber.shade600,
                              ),
                            ),
                            const SizedBox(width: 16.0),
                            Expanded(
                              child: _buildStatItem(
                                context,
                                icon: Icons.announcement,
                                value: tracker.officialAnnouncements.toString(),
                                label: 'Official Announcements',
                                color: Colors.green.shade600,
                              ),
                            ),
                          ],
                        ),
                      ],
                    ),
                  ),
                ),
                
                const SizedBox(height: 16.0),
                
                // Latest updates card
                Card(
                  margin: EdgeInsets.zero,
                  child: Padding(
                    padding: const EdgeInsets.all(16.0),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          'Latest Updates',
                          style: theme.textTheme.titleMedium?.copyWith(
                            fontWeight: FontWeight.bold,
                          ),
                        ),
                        const SizedBox(height: 8.0),
                        Text(
                          'Last Updated: ${DateFormat.yMMMd().add_Hm().format(tracker.lastUpdated)}',
                          style: theme.textTheme.bodySmall?.copyWith(
                            color: Colors.grey.shade600,
                          ),
                        ),
                        const SizedBox(height: 16.0),
                        _buildUpdateItem(
                          context,
                          text: 'Total of ${tracker.initiatives.length} active initiatives',
                        ),
                        const SizedBox(height: 8.0),
                        _buildUpdateItem(
                          context,
                          text: '${tracker.initiatives.where((i) => i.status == InitiativeStatus.completed).length} completed initiatives',
                        ),
                        const SizedBox(height: 8.0),
                        _buildUpdateItem(
                          context,
                          text: '${percentComplete.toStringAsFixed(2)}% of savings goal reached',
                        ),
                        const SizedBox(height: 16.0),
                        SizedBox(
                          width: double.infinity,
                          child: ElevatedButton(
                            onPressed: () {
                              Navigator.pushNamed(context, '/initiatives');
                            },
                            style: ElevatedButton.styleFrom(
                              backgroundColor: Colors.green.shade600,
                              foregroundColor: Colors.white,
                              padding: const EdgeInsets.symmetric(vertical: 12.0),
                            ),
                            child: const Text('View All Initiatives'),
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
                
                const SizedBox(height: 16.0),
                
                // Initiatives section
                Text(
                  'Current Initiatives',
                  style: theme.textTheme.titleMedium?.copyWith(
                    fontWeight: FontWeight.bold,
                  ),
                ),
                const SizedBox(height: 4.0),
                Text(
                  'Showing ${tracker.initiatives.length} initiatives',
                  style: theme.textTheme.bodySmall?.copyWith(
                    color: Colors.grey.shade600,
                  ),
                ),
                const SizedBox(height: 16.0),
                
                // Initiative cards
                ...tracker.initiatives.map(
                  (initiative) => _buildInitiativeCard(context, initiative),
                ),
                
                const SizedBox(height: 16.0),
                
                // Footer
                Container(
                  width: double.infinity,
                  padding: const EdgeInsets.all(16.0),
                  decoration: BoxDecoration(
                    color: Colors.grey.shade100,
                    borderRadius: BorderRadius.circular(8.0),
                  ),
                  child: Text(
                    'Data transparency is crucial for government accountability.',
                    style: theme.textTheme.bodySmall?.copyWith(
                      color: Colors.grey.shade600,
                    ),
                    textAlign: TextAlign.center,
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    ).animate().fadeIn(duration: 600.ms);
  }
  
  Widget _buildCompactStatItem(
    BuildContext context, {
    required IconData icon,
    required String value,
    required String label,
    required Color color,
  }) {
    final theme = Theme.of(context);
    
    return Column(
      children: [
        Container(
          padding: const EdgeInsets.all(8.0),
          decoration: BoxDecoration(
            color: color.withOpacity(0.1),
            borderRadius: BorderRadius.circular(8.0),
          ),
          child: Icon(
            icon,
            size: 20.0,
            color: color,
          ),
        ),
        const SizedBox(height: 4.0),
        Text(
          value,
          style: theme.textTheme.titleSmall?.copyWith(
            fontWeight: FontWeight.bold,
            color: color,
          ),
        ),
        Text(
          label,
          style: theme.textTheme.bodySmall?.copyWith(
            color: Colors.grey.shade600,
          ),
        ),
      ],
    );
  }
  
  Widget _buildStatItem(
    BuildContext context, {
    required IconData icon,
    required String value,
    required String label,
    required Color color,
  }) {
    final theme = Theme.of(context);
    
    return Container(
      padding: const EdgeInsets.all(16.0),
      decoration: BoxDecoration(
        color: color.withOpacity(0.1),
        borderRadius: BorderRadius.circular(8.0),
      ),
      child: Column(
        children: [
          Text(
            value,
            style: theme.textTheme.titleLarge?.copyWith(
              fontWeight: FontWeight.bold,
              color: color,
            ),
          ),
          const SizedBox(height: 4.0),
          Text(
            label,
            style: theme.textTheme.bodySmall?.copyWith(
              color: Colors.grey.shade700,
            ),
            textAlign: TextAlign.center,
          ),
        ],
      ),
    );
  }
  
  Widget _buildUpdateItem(BuildContext context, {required String text}) {
    final theme = Theme.of(context);
    
    return Row(
      children: [
        Container(
          width: 8.0,
          height: 8.0,
          decoration: BoxDecoration(
            color: Colors.green.shade500,
            shape: BoxShape.circle,
          ),
        ),
        const SizedBox(width: 8.0),
        Expanded(
          child: Text(
            text,
            style: theme.textTheme.bodyMedium?.copyWith(
              color: Colors.grey.shade700,
            ),
          ),
        ),
      ],
    );
  }
  
  Widget _buildInitiativeCard(BuildContext context, Initiative initiative) {
    final theme = Theme.of(context);
    final numberFormat = NumberFormat.compactCurrency(
      locale: 'en_US',
      symbol: '\$',
    );
    
    return Card(
      margin: const EdgeInsets.only(bottom: 12.0),
      child: Padding(
        padding: const EdgeInsets.all(12.0),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Expanded(
                  child: Text(
                    initiative.title,
                    style: theme.textTheme.titleMedium?.copyWith(
                      fontWeight: FontWeight.bold,
                    ),
                  ),
                ),
                Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 8.0,
                    vertical: 4.0,
                  ),
                  decoration: BoxDecoration(
                    color: initiative.getStatusColor().withOpacity(0.1),
                    borderRadius: BorderRadius.circular(4.0),
                  ),
                  child: Text(
                    initiative.getStatusText(),
                    style: theme.textTheme.bodySmall?.copyWith(
                      color: initiative.getStatusColor(),
                      fontWeight: FontWeight.bold,
                    ),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 8.0),
            Text(
              initiative.description,
              style: theme.textTheme.bodyMedium?.copyWith(
                color: Colors.grey.shade700,
              ),
            ),
            const SizedBox(height: 12.0),
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Text(
                  initiative.department,
                  style: theme.textTheme.bodySmall?.copyWith(
                    color: Colors.grey.shade600,
                  ),
                ),
                Text(
                  numberFormat.format(initiative.savingsAmount),
                  style: theme.textTheme.titleSmall?.copyWith(
                    fontWeight: FontWeight.bold,
                    color: Colors.green.shade600,
                  ),
                ),
              ],
            ),
            const SizedBox(height: 4.0),
            Text(
              'Started: ${DateFormat.yMMMd().format(initiative.date)}',
              style: theme.textTheme.bodySmall?.copyWith(
                color: Colors.grey.shade600,
              ),
            ),
          ],
        ),
      ),
    ).animate().fadeIn(duration: 400.ms, delay: 100.ms);
  }
} 