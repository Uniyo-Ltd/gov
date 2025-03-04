import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../providers/data_provider.dart';
import '../widgets/app_scaffold.dart';

class LithuanianBudgetScreen extends StatefulWidget {
  static const routeName = '/lithuanian-budget';
  
  const LithuanianBudgetScreen({Key? key}) : super(key: key);

  @override
  _LithuanianBudgetScreenState createState() => _LithuanianBudgetScreenState();
}

class _LithuanianBudgetScreenState extends State<LithuanianBudgetScreen> {
  @override
  Widget build(BuildContext context) {
    return Consumer<DataProvider>(
      builder: (context, dataProvider, child) {
        return AppScaffold(
          title: 'Lithuanian Budget',
          body: SingleChildScrollView(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                _buildHeader(context),
                _buildBudgetOverview(context),
                _buildSectorBreakdown(context),
              ],
            ),
          ),
        );
      },
    );
  }
  
  Widget _buildHeader(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(16.0),
      color: Theme.of(context).colorScheme.surface,
      width: double.infinity,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            'Lithuanian State Budget 2025',
            style: Theme.of(context).textTheme.headlineMedium?.copyWith(
                  color: Theme.of(context).colorScheme.primary,
                  fontWeight: FontWeight.bold,
                ),
          ),
          const SizedBox(height: 8),
          Text(
            'Explore how the Lithuanian government allocates its budget',
            style: Theme.of(context).textTheme.bodyLarge,
          ),
        ],
      ),
    );
  }
  
  Widget _buildBudgetOverview(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.all(16.0),
      child: Card(
        elevation: 2,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(12),
        ),
        child: Padding(
          padding: const EdgeInsets.all(16.0),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                'Budget Overview',
                style: Theme.of(context).textTheme.titleLarge?.copyWith(
                      fontWeight: FontWeight.bold,
                    ),
              ),
              const SizedBox(height: 16),
              _buildBudgetItem(
                context,
                'Total Budget',
                '€23.1 billion',
                Colors.blue,
                Icons.account_balance,
              ),
              const Divider(),
              _buildBudgetItem(
                context,
                'State Companies Allocation',
                '€20.7 billion',
                Colors.green,
                Icons.business,
              ),
              const Divider(),
              _buildBudgetItem(
                context,
                'Government Operations',
                '€2.4 billion',
                Colors.orange,
                Icons.account_balance_wallet,
              ),
              const SizedBox(height: 16),
              Text(
                'The Lithuanian state budget for 2025 focuses on sustainable economic growth, social welfare, and national security.',
                style: Theme.of(context).textTheme.bodyMedium,
              ),
            ],
          ),
        ),
      ),
    );
  }
  
  Widget _buildSectorBreakdown(BuildContext context) {
    // Sample sector data
    final sectors = [
      {'name': 'Defense', 'amount': '€1.2 billion', 'percentage': 5.2},
      {'name': 'Education', 'amount': '€3.5 billion', 'percentage': 15.1},
      {'name': 'Healthcare', 'amount': '€4.2 billion', 'percentage': 18.2},
      {'name': 'Social Security', 'amount': '€5.8 billion', 'percentage': 25.1},
      {'name': 'Transport', 'amount': '€2.1 billion', 'percentage': 9.1},
      {'name': 'Energy', 'amount': '€1.8 billion', 'percentage': 7.8},
      {'name': 'Agriculture', 'amount': '€1.5 billion', 'percentage': 6.5},
      {'name': 'Other', 'amount': '€3.0 billion', 'percentage': 13.0},
    ];
    
    return Padding(
      padding: const EdgeInsets.all(16.0),
      child: Card(
        elevation: 2,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(12),
        ),
        child: Padding(
          padding: const EdgeInsets.all(16.0),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                'Sector Breakdown',
                style: Theme.of(context).textTheme.titleLarge?.copyWith(
                      fontWeight: FontWeight.bold,
                    ),
              ),
              const SizedBox(height: 16),
              ...sectors.map((sector) => _buildSectorItem(
                    context,
                    sector['name'] as String,
                    sector['amount'] as String,
                    sector['percentage'] as double,
                  )),
            ],
          ),
        ),
      ),
    );
  }
  
  Widget _buildBudgetItem(
    BuildContext context,
    String title,
    String amount,
    Color color,
    IconData icon,
  ) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 8.0),
      child: Row(
        children: [
          Container(
            padding: const EdgeInsets.all(8.0),
            decoration: BoxDecoration(
              color: color.withOpacity(0.1),
              borderRadius: BorderRadius.circular(8.0),
            ),
            child: Icon(
              icon,
              color: color,
              size: 24,
            ),
          ),
          const SizedBox(width: 16),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  title,
                  style: Theme.of(context).textTheme.titleMedium,
                ),
              ],
            ),
          ),
          Text(
            amount,
            style: Theme.of(context).textTheme.titleMedium?.copyWith(
                  fontWeight: FontWeight.bold,
                  color: color,
                ),
          ),
        ],
      ),
    );
  }
  
  Widget _buildSectorItem(
    BuildContext context,
    String name,
    String amount,
    double percentage,
  ) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 16.0),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text(
                name,
                style: Theme.of(context).textTheme.titleMedium,
              ),
              Text(
                amount,
                style: Theme.of(context).textTheme.titleMedium?.copyWith(
                      fontWeight: FontWeight.bold,
                    ),
              ),
            ],
          ),
          const SizedBox(height: 4),
          LinearProgressIndicator(
            value: percentage / 100,
            backgroundColor: Colors.grey[200],
            valueColor: AlwaysStoppedAnimation<Color>(
              _getSectorColor(name),
            ),
            minHeight: 8,
            borderRadius: BorderRadius.circular(4),
          ),
          const SizedBox(height: 4),
          Text(
            '${percentage.toStringAsFixed(1)}% of total budget',
            style: Theme.of(context).textTheme.bodySmall,
          ),
        ],
      ),
    );
  }
  
  Color _getSectorColor(String sector) {
    switch (sector) {
      case 'Defense':
        return Colors.red;
      case 'Education':
        return Colors.blue;
      case 'Healthcare':
        return Colors.green;
      case 'Social Security':
        return Colors.purple;
      case 'Transport':
        return Colors.orange;
      case 'Energy':
        return Colors.amber;
      case 'Agriculture':
        return Colors.lightGreen;
      default:
        return Colors.grey;
    }
  }
} 