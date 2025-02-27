import 'package:flutter/material.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:provider/provider.dart';
import 'package:intl/intl.dart';
import '../models/mp.dart';
import '../providers/data_provider.dart';
import '../widgets/mp_profile_card.dart';
import '../widgets/ad_banner.dart';

class BudgetVisualizationScreen extends StatelessWidget {
  const BudgetVisualizationScreen({Key? key}) : super(key: key);

  @override
  Widget build(BuildContext context) {
    final dataProvider = Provider.of<DataProvider>(context);
    final mps = dataProvider.mps;
    final theme = Theme.of(context);
    
    return Scaffold(
      appBar: AppBar(
        title: const Text('Budget Visualization'),
        centerTitle: true,
      ),
      body: SingleChildScrollView(
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // Budget Overview Card
            _buildBudgetOverviewCard(context),
            
            // Government Officials Section
            Padding(
              padding: const EdgeInsets.all(16.0),
              child: Text(
                'Key Government Officials',
                style: theme.textTheme.headlineSmall?.copyWith(
                  fontWeight: FontWeight.bold,
                ),
              ),
            ),
            
            // Government Officials Cards
            _buildGovernmentOfficialsList(context),
            
            const SizedBox(height: 16),
            
            // Budget Allocation by Sector
            Padding(
              padding: const EdgeInsets.all(16.0),
              child: Text(
                'Budget Allocation by Sector (2025)',
                style: theme.textTheme.headlineSmall?.copyWith(
                  fontWeight: FontWeight.bold,
                ),
              ),
            ),
            
            // Budget Sectors
            _buildBudgetSectorsList(context),
            
            const SizedBox(height: 16),
            
            // MPs List
            Padding(
              padding: const EdgeInsets.all(16.0),
              child: Text(
                'Members of Parliament',
                style: theme.textTheme.headlineSmall?.copyWith(
                  fontWeight: FontWeight.bold,
                ),
              ),
            ),
            
            // Grid of MP cards
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 8.0),
              child: GridView.builder(
                shrinkWrap: true,
                physics: const NeverScrollableScrollPhysics(),
                gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
                  crossAxisCount: 2,
                  childAspectRatio: 0.75,
                  crossAxisSpacing: 8,
                  mainAxisSpacing: 8,
                ),
                itemCount: mps.length,
                itemBuilder: (context, index) {
                  final mp = mps[index];
                  // Generate random budget allocation for demo purposes
                  final budgetAllocation = (1000000 + index * 500000).toDouble();
                  
                  return MPProfileCard(
                    mp: mp,
                    budgetAllocation: budgetAllocation,
                    onTap: () {
                      // Navigate to MP detail screen
                    },
                  ).animate().fadeIn(delay: (50 * index).ms, duration: 300.ms);
                },
              ),
            ),
            
            const SizedBox(height: 24),
            
            // Ad Banner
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
  
  Widget _buildBudgetOverviewCard(BuildContext context) {
    final theme = Theme.of(context);
    
    return Card(
      margin: const EdgeInsets.all(16.0),
      child: Padding(
        padding: const EdgeInsets.all(16.0),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              'Lithuania Budget Overview',
              style: theme.textTheme.titleLarge?.copyWith(
                fontWeight: FontWeight.bold,
              ),
            ),
            const SizedBox(height: 16),
            
            // 2024 Tax Revenue
            _buildBudgetItem(
              context,
              title: '2024 Tax Revenue',
              amount: 16200000000,
              icon: Icons.account_balance,
              color: Colors.green,
            ),
            
            const SizedBox(height: 12),
            
            // 2025 Planned Expenditures
            _buildBudgetItem(
              context,
              title: '2025 Planned Expenditures',
              amount: 23100000000,
              icon: Icons.payments,
              color: Colors.red,
            ),
            
            const SizedBox(height: 12),
            
            // Deficit/Difference
            _buildBudgetItem(
              context,
              title: 'Projected Deficit',
              amount: 6900000000,
              icon: Icons.trending_down,
              color: Colors.orange,
            ),
            
            const SizedBox(height: 16),
            
            Text(
              'Source: Ministry of Finance of the Republic of Lithuania',
              style: theme.textTheme.bodySmall?.copyWith(
                fontStyle: FontStyle.italic,
              ),
            ),
          ],
        ),
      ),
    ).animate().fadeIn(duration: 500.ms);
  }
  
  Widget _buildBudgetItem(
    BuildContext context, {
    required String title,
    required double amount,
    required IconData icon,
    required Color color,
  }) {
    final theme = Theme.of(context);
    
    return Row(
      children: [
        Container(
          padding: const EdgeInsets.all(8),
          decoration: BoxDecoration(
            color: color.withOpacity(0.2),
            borderRadius: BorderRadius.circular(8),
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
                style: theme.textTheme.titleMedium,
              ),
              Text(
                NumberFormat.currency(symbol: '€', decimalDigits: 0).format(amount),
                style: theme.textTheme.titleLarge?.copyWith(
                  fontWeight: FontWeight.bold,
                  color: color,
                ),
              ),
            ],
          ),
        ),
      ],
    );
  }
  
  Widget _buildGovernmentOfficialsList(BuildContext context) {
    final theme = Theme.of(context);
    
    // Define key government officials
    final officials = [
      {
        'name': 'Gitanas Nausėda',
        'title': 'President',
        'imageUrl': '', // Will use placeholder
      },
      {
        'name': 'Gintautas Paluckas',
        'title': 'Prime Minister',
        'imageUrl': '', // Will use placeholder
      },
      {
        'name': 'Gintarė Skaistė',
        'title': 'Minister of Finance',
        'imageUrl': '', // Will use placeholder
      },
      {
        'name': 'Saulius Skvernelis',
        'title': 'Speaker of the Seimas',
        'imageUrl': '', // Will use placeholder
      },
    ];
    
    return SizedBox(
      height: 180,
      child: ListView.builder(
        scrollDirection: Axis.horizontal,
        padding: const EdgeInsets.symmetric(horizontal: 8.0),
        itemCount: officials.length,
        itemBuilder: (context, index) {
          final official = officials[index];
          
          return Container(
            width: 160,
            margin: const EdgeInsets.symmetric(horizontal: 8.0),
            child: Card(
              clipBehavior: Clip.antiAlias,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  // Official Image or Placeholder
                  SizedBox(
                    height: 100,
                    width: double.infinity,
                    child: Container(
                      color: theme.colorScheme.secondaryContainer,
                      child: Center(
                        child: Icon(
                          Icons.person,
                          size: 50,
                          color: theme.colorScheme.onSecondaryContainer.withOpacity(0.7),
                        ),
                      ),
                    ),
                  ),
                  
                  // Official Details
                  Padding(
                    padding: const EdgeInsets.all(8.0),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          official['name']!,
                          style: theme.textTheme.titleSmall?.copyWith(
                            fontWeight: FontWeight.bold,
                          ),
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                        ),
                        Text(
                          official['title']!,
                          style: theme.textTheme.bodySmall,
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
          ).animate().fadeIn(delay: (100 * index).ms, duration: 300.ms);
        },
      ),
    );
  }
  
  Widget _buildBudgetSectorsList(BuildContext context) {
    final theme = Theme.of(context);
    
    // Define budget sectors from the provided data
    final sectors = [
      {
        'name': 'Defence',
        'amount': 2617000000.0,
        'icon': Icons.security,
        'color': Colors.blue,
      },
      {
        'name': 'Public Finances',
        'amount': 1804000000.0,
        'icon': Icons.account_balance_wallet,
        'color': Colors.green,
      },
      {
        'name': 'Agriculture',
        'amount': 1255000000.0,
        'icon': Icons.agriculture,
        'color': Colors.brown,
      },
      {
        'name': 'Transport and Communications',
        'amount': 1168000000.0,
        'icon': Icons.directions_bus,
        'color': Colors.orange,
      },
      {
        'name': 'Energy',
        'amount': 790500000.0,
        'icon': Icons.bolt,
        'color': Colors.yellow.shade800,
      },
      {
        'name': 'Public Security',
        'amount': 838500000.0,
        'icon': Icons.local_police,
        'color': Colors.red,
      },
      {
        'name': 'Culture and Public Information',
        'amount': 471900000.0,
        'icon': Icons.theater_comedy,
        'color': Colors.purple,
      },
    ];
    
    return SizedBox(
      height: 120,
      child: ListView.builder(
        scrollDirection: Axis.horizontal,
        padding: const EdgeInsets.symmetric(horizontal: 8.0),
        itemCount: sectors.length,
        itemBuilder: (context, index) {
          final sector = sectors[index];
          
          return Container(
            width: 180,
            margin: const EdgeInsets.symmetric(horizontal: 8.0),
            child: Card(
              child: Padding(
                padding: const EdgeInsets.all(12.0),
                child: Column(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    Icon(
                      sector['icon'] as IconData,
                      color: sector['color'] as Color,
                      size: 28,
                    ),
                    const SizedBox(height: 8),
                    Text(
                      sector['name'] as String,
                      style: theme.textTheme.titleSmall,
                      textAlign: TextAlign.center,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                    ),
                    Text(
                      NumberFormat.currency(symbol: '€', decimalDigits: 0)
                          .format(sector['amount'] as double),
                      style: theme.textTheme.bodyMedium?.copyWith(
                        fontWeight: FontWeight.bold,
                        color: sector['color'] as Color,
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ).animate().fadeIn(delay: (50 * index).ms, duration: 300.ms);
        },
      ),
    );
  }
} 