import 'package:flutter/material.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:provider/provider.dart';
import '../providers/data_provider.dart';
import '../widgets/daily_corruption_case.dart';
import '../widgets/ad_banner.dart';
import 'corruption_detail_screen.dart';

class DashboardScreen extends StatelessWidget {
  const DashboardScreen({Key? key}) : super(key: key);

  @override
  Widget build(BuildContext context) {
    final dataProvider = Provider.of<DataProvider>(context);
    final theme = Theme.of(context);
    
    return RefreshIndicator(
      onRefresh: dataProvider.refreshData,
      child: SingleChildScrollView(
        physics: const AlwaysScrollableScrollPhysics(),
        child: Padding(
          padding: const EdgeInsets.all(16.0),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              _buildWelcomeHeader(context),
              const SizedBox(height: 24.0),
              _buildDailyCorruptionCase(context, dataProvider),
              const SizedBox(height: 24.0),
              _buildInfoSection(context),
              const SizedBox(height: 16.0),
              _buildStatisticsSection(context, dataProvider),
              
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
      ),
    );
  }
  
  Widget _buildWelcomeHeader(BuildContext context) {
    final theme = Theme.of(context);
    
    return Card(
      margin: EdgeInsets.zero,
      child: Padding(
        padding: const EdgeInsets.all(16.0),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              'Welcome to Lithuania Tax Transparency',
              style: theme.textTheme.headlineSmall?.copyWith(
                fontWeight: FontWeight.bold,
              ),
            ).animate().fadeIn(duration: 500.ms),
            const SizedBox(height: 8.0),
            Text(
              'Explore where tax money goes and expose potential corruption.',
              style: theme.textTheme.bodyLarge,
            ).animate().fadeIn(delay: 200.ms, duration: 500.ms),
          ],
        ),
      ),
    );
  }
  
  Widget _buildDailyCorruptionCase(BuildContext context, DataProvider dataProvider) {
    if (dataProvider.dailyCorruptionCase == null) {
      return const SizedBox.shrink();
    }
    
    return DailyCorruptionCase(
      corruptionCase: dataProvider.dailyCorruptionCase!,
    );
  }
  
  Widget _buildInfoSection(BuildContext context) {
    final theme = Theme.of(context);
    
    return Card(
      margin: EdgeInsets.zero,
      child: Padding(
        padding: const EdgeInsets.all(16.0),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              'Why This Matters',
              style: theme.textTheme.titleLarge?.copyWith(
                fontWeight: FontWeight.bold,
              ),
            ),
            const SizedBox(height: 8.0),
            Text(
              'Every year, billions of euros in tax money are misused through corruption and inefficiency. This platform helps track where money goes and how it could be better spent.',
              style: theme.textTheme.bodyMedium,
            ),
            const SizedBox(height: 16.0),
            OutlinedButton(
              onPressed: () {
                // Navigate to about screen
              },
              child: const Text('Learn More'),
            ),
          ],
        ),
      ),
    ).animate().fadeIn(delay: 400.ms, duration: 500.ms);
  }
  
  Widget _buildStatisticsSection(BuildContext context, DataProvider dataProvider) {
    final theme = Theme.of(context);
    
    return Card(
      margin: EdgeInsets.zero,
      child: Padding(
        padding: const EdgeInsets.all(16.0),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              'Quick Stats',
              style: theme.textTheme.titleLarge?.copyWith(
                fontWeight: FontWeight.bold,
              ),
            ),
            const SizedBox(height: 16.0),
            _buildStatItem(
              context,
              icon: Icons.people,
              title: 'MPs Tracked',
              value: dataProvider.mps.length.toString(),
              color: Colors.blue,
            ),
            const SizedBox(height: 12.0),
            _buildStatItem(
              context,
              icon: Icons.attach_money,
              title: 'Transactions Analyzed',
              value: dataProvider.transactions.length.toString(),
              color: Colors.green,
            ),
            const SizedBox(height: 12.0),
            _buildStatItem(
              context,
              icon: Icons.warning,
              title: 'Corruption Cases',
              value: dataProvider.corruptionCases.length.toString(),
              color: Colors.red,
            ),
          ],
        ),
      ),
    ).animate().fadeIn(delay: 600.ms, duration: 500.ms);
  }
  
  Widget _buildStatItem(
    BuildContext context, {
    required IconData icon,
    required String title,
    required String value,
    required Color color,
  }) {
    final theme = Theme.of(context);
    
    return Row(
      children: [
        Container(
          padding: const EdgeInsets.all(8.0),
          decoration: BoxDecoration(
            color: color.withOpacity(0.2),
            borderRadius: BorderRadius.circular(8.0),
          ),
          child: Icon(
            icon,
            color: color,
          ),
        ),
        const SizedBox(width: 16.0),
        Expanded(
          child: Text(
            title,
            style: theme.textTheme.titleMedium,
          ),
        ),
        Text(
          value,
          style: theme.textTheme.titleLarge?.copyWith(
            fontWeight: FontWeight.bold,
            color: color,
          ),
        ),
      ],
    );
  }
} 