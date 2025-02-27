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
import '../providers/settings_provider.dart';
import 'dashboard_screen.dart';
import 'mp_list_screen.dart';
import 'settings_screen.dart';
import 'budget_visualization_screen.dart';
import '../widgets/app_drawer.dart';

class HomeScreen extends StatefulWidget {
  const HomeScreen({super.key});

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  int _selectedIndex = 0;
  final List<Widget> _screens = [
    const DashboardScreen(),
    const MPListScreen(),
    const CorruptionListScreen(),
    const BudgetVisualizationScreen(),
    const SettingsScreen(),
  ];
  
  final List<String> _titles = [
    'Dashboard',
    'Members of Parliament',
    'Corruption Cases',
    'Budget Visualization',
    'Settings',
  ];

  @override
  void initState() {
    super.initState();
    // Initialize data when app starts
    WidgetsBinding.instance.addPostFrameCallback((_) {
      Provider.of<DataProvider>(context, listen: false).initialize();
    });
  }

  @override
  Widget build(BuildContext context) {
    final dataProvider = Provider.of<DataProvider>(context);
    final settingsProvider = Provider.of<SettingsProvider>(context);
    
    if (dataProvider.isLoading) {
      return Scaffold(
        body: Center(
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              CircularProgressIndicator(
                color: Theme.of(context).colorScheme.primary,
              ),
              const SizedBox(height: 16),
              Text(
                'Loading data...',
                style: TextStyle(
                  color: Theme.of(context).colorScheme.onBackground,
                ),
              ),
            ],
          ),
        ),
      );
    }

    if (dataProvider.error.isNotEmpty) {
      return Scaffold(
        body: Center(
          child: Padding(
            padding: const EdgeInsets.all(16.0),
            child: Column(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                Icon(
                  Icons.error_outline,
                  color: Theme.of(context).colorScheme.error,
                  size: 48,
                ),
                const SizedBox(height: 16),
                Text(
                  'Error loading data',
                  style: TextStyle(
                    color: Theme.of(context).colorScheme.onBackground,
                    fontSize: 20,
                    fontWeight: FontWeight.bold,
                  ),
                ),
                const SizedBox(height: 8),
                Text(
                  dataProvider.error,
                  textAlign: TextAlign.center,
                  style: TextStyle(
                    color: Theme.of(context).colorScheme.onBackground,
                  ),
                ),
                const SizedBox(height: 24),
                ElevatedButton(
                  onPressed: () {
                    dataProvider.initialize();
                  },
                  child: const Text('Try Again'),
                ),
              ],
            ),
          ),
        ),
      );
    }
    
    return Scaffold(
      appBar: AppBar(
        title: Text(_titles[_selectedIndex]),
        centerTitle: true,
        actions: [
          IconButton(
            icon: Icon(
              settingsProvider.isDarkMode ? Icons.light_mode : Icons.dark_mode,
            ),
            onPressed: () {
              settingsProvider.toggleTheme();
            },
          ),
        ],
      ),
      drawer: AppDrawer(
        currentIndex: _selectedIndex,
        onItemSelected: (index) {
          setState(() {
            _selectedIndex = index;
          });
          Navigator.pop(context);
        },
      ),
      body: _screens[_selectedIndex],
      bottomNavigationBar: NavigationBar(
        selectedIndex: _selectedIndex,
        onDestinationSelected: (index) {
          setState(() {
            _selectedIndex = index;
          });
        },
        destinations: const [
          NavigationDestination(
            icon: Icon(Icons.dashboard),
            label: 'Dashboard',
          ),
          NavigationDestination(
            icon: Icon(Icons.people),
            label: 'MPs',
          ),
          NavigationDestination(
            icon: Icon(Icons.gavel),
            label: 'Cases',
          ),
          NavigationDestination(
            icon: Icon(Icons.bar_chart),
            label: 'Budget',
          ),
          NavigationDestination(
            icon: Icon(Icons.settings),
            label: 'Settings',
          ),
        ],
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