import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:flutter_animate/flutter_animate.dart';

import '../providers/data_provider.dart';
import '../providers/theme_provider.dart';
import '../widgets/daily_corruption_case.dart';
import '../widgets/corruption_visualization.dart';
import '../widgets/corruption_card.dart';
import '../widgets/ad_banner.dart';
import 'corruption_list_screen.dart';
import 'corruption_detail_screen.dart';

class HomeScreen extends StatefulWidget {
  const HomeScreen({super.key});

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  @override
  Widget build(BuildContext context) {
    final dataProvider = Provider.of<DataProvider>(context);
    final size = MediaQuery.of(context).size;
    final theme = Theme.of(context);
    
    return Scaffold(
      appBar: AppBar(
        title: const Text('Lithuania Tax Transparency'),
        actions: [
          IconButton(
            icon: const Icon(Icons.refresh),
            onPressed: () => dataProvider.refreshData(),
            tooltip: 'Refresh data',
          ),
        ],
      ),
      body: RefreshIndicator(
        onRefresh: dataProvider.refreshData,
        child: dataProvider.isLoading
            ? const Center(child: CircularProgressIndicator())
            : SingleChildScrollView(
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
                    ],
                  ),
                ),
              ),
      ),
    );
  }
  
  Widget _buildWelcomeHeader(BuildContext context) {
    final theme = Theme.of(context);
    
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          'Welcome to Lithuania Tax Transparency',
          style: theme.textTheme.headlineMedium?.copyWith(
            fontWeight: FontWeight.bold,
          ),
        ),
        const SizedBox(height: 8.0),
        Text(
          'Shining a light on government spending and promoting accountability.',
          style: theme.textTheme.bodyLarge?.copyWith(
            color: theme.colorScheme.onSurface.withOpacity(0.7),
          ),
        ),
      ],
    ).animate().fadeIn(delay: 200.ms).slideY(begin: 0.1, end: 0);
  }

  Widget _buildDailyCorruptionCase(BuildContext context, DataProvider dataProvider) {
    final theme = Theme.of(context);
    final dailyCase = dataProvider.dailyCorruptionCase;
    
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          'Case of the Day',
          style: theme.textTheme.titleLarge,
        ),
        const SizedBox(height: 16.0),
        if (dailyCase == null)
          Center(
            child: Text(
              'No cases available.',
              style: theme.textTheme.bodyLarge,
            ),
          )
        else
          CorruptionCard(
            corruptionCase: dailyCase,
            onTap: () {
              Navigator.of(context).push(
                MaterialPageRoute(
                  builder: (context) => CorruptionDetailScreen(
                    corruptionCase: dailyCase,
                  ),
                ),
              );
            },
          ),
      ],
    ).animate().fadeIn(delay: 400.ms).slideY(begin: 0.1, end: 0);
  }
  
  Widget _buildInfoSection(BuildContext context) {
    final theme = Theme.of(context);
    
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16.0),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              'About this Project',
              style: theme.textTheme.titleLarge,
            ),
            const SizedBox(height: 8.0),
            Text(
              'The Lithuania Tax Transparency project aims to make government spending more transparent and accessible to the public. We analyze transactions and highlight potential cases of corruption or misuse of public funds.',
              style: theme.textTheme.bodyMedium,
            ),
            const SizedBox(height: 16.0),
            Row(
              children: [
                Expanded(
                  child: _buildInfoCard(
                    context,
                    Icons.search,
                    'Browse Cases',
                    'Explore all identified cases of potential corruption.',
                    () {
                      Navigator.of(context).pushNamed('/cases');
                    },
                  ),
                ),
                const SizedBox(width: 16.0),
                Expanded(
                  child: _buildInfoCard(
                    context,
                    Icons.info_outline,
                    'Learn More',
                    'Understand our methodology and how we identify suspicious patterns.',
                    () {
                      Navigator.of(context).pushNamed('/about');
                    },
                  ),
                ),
              ],
            ),
          ],
        ),
      ),
    ).animate().fadeIn(delay: 600.ms).slideY(begin: 0.1, end: 0);
  }
  
  Widget _buildInfoCard(
    BuildContext context,
    IconData icon,
    String title,
    String description,
    VoidCallback onTap,
  ) {
    final theme = Theme.of(context);
    
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(12.0),
      child: Card(
        elevation: 2.0,
        child: Padding(
          padding: const EdgeInsets.all(16.0),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Icon(
                icon,
                color: theme.colorScheme.primary,
                size: 32.0,
              ),
              const SizedBox(height: 8.0),
              Text(
                title,
                style: theme.textTheme.titleMedium?.copyWith(
                  fontWeight: FontWeight.bold,
                ),
              ),
              const SizedBox(height: 4.0),
              Text(
                description,
                style: theme.textTheme.bodySmall,
              ),
            ],
          ),
        ),
      ),
    );
  }
  
  Widget _buildStatisticsSection(BuildContext context, DataProvider dataProvider) {
    final theme = Theme.of(context);
    final mpsCount = dataProvider.mps.length;
    final casesCount = dataProvider.corruptionCases.length;
    final transactionsCount = dataProvider.transactions.length;
    
    // Calculate total amount of suspicious funds
    final totalAmount = dataProvider.corruptionCases.fold<double>(
      0, (sum, caseItem) => sum + caseItem.amount);
    
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16.0),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              'Project Statistics',
              style: theme.textTheme.titleLarge,
            ),
            const SizedBox(height: 16.0),
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceAround,
              children: [
                _buildStatItem(context, '$mpsCount', 'MPs Tracked'),
                _buildStatItem(context, '$casesCount', 'Suspicious Cases'),
                _buildStatItem(context, '$transactionsCount', 'Transactions Analyzed'),
              ],
            ),
            const SizedBox(height: 16.0),
            Center(
              child: _buildStatItem(
                context, 
                '€${(totalAmount / 1000000).toStringAsFixed(2)}M', 
                'Total Suspicious Funds',
                isLarge: true,
              ),
            ),
          ],
        ),
      ),
    ).animate().fadeIn(delay: 800.ms).slideY(begin: 0.1, end: 0);
  }
  
  Widget _buildStatItem(BuildContext context, String value, String label, {bool isLarge = false}) {
    final theme = Theme.of(context);
    
    return Column(
      children: [
        Text(
          value,
          style: isLarge
              ? theme.textTheme.headlineMedium?.copyWith(
                  fontWeight: FontWeight.bold,
                  color: theme.colorScheme.primary,
                )
              : theme.textTheme.titleLarge?.copyWith(
                  fontWeight: FontWeight.bold,
                ),
        ),
        const SizedBox(height: 4.0),
        Text(
          label,
          style: theme.textTheme.bodyMedium?.copyWith(
            color: theme.colorScheme.onSurface.withOpacity(0.7),
          ),
          textAlign: TextAlign.center,
        ),
      ],
    );
  }
} 