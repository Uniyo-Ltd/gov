import 'package:flutter/material.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:provider/provider.dart';
import 'package:intl/intl.dart';
import 'dart:ui';
import '../models/mp.dart';
import '../providers/data_provider.dart';
import '../widgets/mp_profile_card.dart';
import '../widgets/ad_banner.dart';
import '../screens/mp_detail_screen.dart';

class BudgetVisualizationScreen extends StatelessWidget {
  const BudgetVisualizationScreen({Key? key}) : super(key: key);

  @override
  Widget build(BuildContext context) {
    final dataProvider = Provider.of<DataProvider>(context);
    final mps = dataProvider.mps;
    final theme = Theme.of(context);
    
    return Scaffold(
      appBar: AppBar(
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
            
            // MPs List - Only keep this title (removed duplicate)
            Padding(
              padding: const EdgeInsets.all(16.0),
              child: Text(
                'Members of Parliament',
                style: theme.textTheme.headlineSmall?.copyWith(
                  fontWeight: FontWeight.bold,
                ),
              ),
            ),
            
            // Grid of MP cards - Modified to look like Yu-Gi-Oh cards
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 8.0),
              child: GridView.builder(
                shrinkWrap: true,
                physics: const NeverScrollableScrollPhysics(),
                gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
                  crossAxisCount: 3, // Increase number of columns for smaller cards
                  childAspectRatio: 0.7, // Make them taller than wide like trading cards
                  crossAxisSpacing: 8,
                  mainAxisSpacing: 8,
                ),
                itemCount: mps.length,
                itemBuilder: (context, index) {
                  final mp = mps[index];
                  // Generate random budget allocation for demo purposes
                  final budgetAllocation = (1000000 + index * 500000).toDouble();
                  
                  return Animate(
                    effects: [
                      FadeEffect(
                        duration: const Duration(milliseconds: 300),
                        delay: Duration(milliseconds: 50 * index),
                      ),
                    ],
                    child: GestureDetector(
                      onTap: () {
                        // Navigate to MP detail screen
                        Navigator.push(
                          context,
                          MaterialPageRoute(
                            builder: (context) => MPDetailScreen(mpId: mp.id),
                          ),
                        );
                      },
                      child: Card(
                        clipBehavior: Clip.antiAlias,
                        elevation: 3,
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(10),
                          side: BorderSide(
                            color: Colors.amber.shade800,
                            width: 1.5,
                          ),
                        ),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.stretch,
                          children: [
                            // MP Image with blur effect
                            Expanded(
                              flex: 3,
                              child: Stack(
                                fit: StackFit.expand,
                                children: [
                                  // Blurred image
                                  ImageFiltered(
                                    imageFilter: ImageFilter.blur(sigmaX: 3, sigmaY: 3),
                                    child: Image.asset(
                                      mp.imageUrl,
                                      fit: BoxFit.cover,
                                      errorBuilder: (context, error, stackTrace) {
                                        return Container(
                                          color: Colors.grey.shade200,
                                          child: const Icon(Icons.person, size: 40),
                                        );
                                      },
                                    ),
                                  ),
                                  // Rating badge
                                  if (mp.performance != null)
                                    Positioned(
                                      top: 4,
                                      right: 4,
                                      child: Container(
                                        padding: const EdgeInsets.symmetric(
                                          horizontal: 6,
                                          vertical: 2,
                                        ),
                                        decoration: BoxDecoration(
                                          color: _getRatingColor(mp.performance!.averageRating),
                                          borderRadius: BorderRadius.circular(12),
                                        ),
                                        child: Text(
                                          mp.performance!.averageRating.toStringAsFixed(1),
                                          style: const TextStyle(
                                            color: Colors.white,
                                            fontWeight: FontWeight.bold,
                                            fontSize: 10,
                                          ),
                                        ),
                                      ),
                                    ),
                                ],
                              ),
                            ),
                            // MP details
                            Expanded(
                              flex: 2,
                              child: Container(
                                color: Colors.amber.shade50,
                                padding: const EdgeInsets.all(4),
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.center,
                                  mainAxisAlignment: MainAxisAlignment.center,
                                  children: [
                                    Text(
                                      mp.name,
                                      textAlign: TextAlign.center,
                                      style: const TextStyle(
                                        fontWeight: FontWeight.bold,
                                        fontSize: 10,
                                      ),
                                      maxLines: 1,
                                      overflow: TextOverflow.ellipsis,
                                    ),
                                    const SizedBox(height: 2),
                                    Text(
                                      mp.party,
                                      textAlign: TextAlign.center,
                                      style: TextStyle(
                                        fontSize: 8,
                                        color: Colors.grey.shade700,
                                      ),
                                      maxLines: 1,
                                      overflow: TextOverflow.ellipsis,
                                    ),
                                    const SizedBox(height: 2),
                                    Text(
                                      NumberFormat.currency(
                                        symbol: '€',
                                        decimalDigits: 0,
                                      ).format(budgetAllocation),
                                      textAlign: TextAlign.center,
                                      style: TextStyle(
                                        fontSize: 8,
                                        color: Colors.green.shade800,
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
                    ),
                  );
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
  
  // Helper method to get color based on rating
  Color _getRatingColor(double rating) {
    if (rating >= 80) return Colors.green.shade800;
    if (rating >= 60) return Colors.lightGreen;
    if (rating >= 40) return Colors.amber;
    if (rating >= 20) return Colors.orange;
    return Colors.red;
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
            Row(
              children: [
                Expanded(
                  child: Text(
                    'Lithuania Budget Overview',
                    style: theme.textTheme.titleLarge?.copyWith(
                      fontWeight: FontWeight.bold,
                    ),
                  ),
                ),
                // Add a small info icon with tooltip for the data source
                Tooltip(
                  message: 'Data from Ministry of Finance of the Republic of Lithuania',
                  child: Icon(
                    Icons.info_outline,
                    size: 20,
                    color: theme.colorScheme.primary,
                  ),
                ),
              ],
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
        'icon': Icons.emoji_events,
        'imagePath': 'assets/images/officials/president.jpg',
      },
      {
        'name': 'Gintautas Paluckas',
        'title': 'Prime Minister',
        'icon': Icons.stars,
        'imagePath': '',
      },
      {
        'name': 'Gintarė Skaistė',
        'title': 'Minister of Finance',
        'icon': Icons.account_balance_wallet,
        'imagePath': '',
      },
      {
        'name': 'Saulius Skvernelis',
        'title': 'Speaker of the Seimas',
        'icon': Icons.record_voice_over,
        'imagePath': '',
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
          final imagePath = official['imagePath'] as String;
          
          return Container(
            width: 160,
            margin: const EdgeInsets.symmetric(horizontal: 8.0),
            child: Card(
              clipBehavior: Clip.antiAlias,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  // Official Image or Placeholder with custom icon
                  SizedBox(
                    height: 100,
                    width: double.infinity,
                    child: imagePath.isNotEmpty
                        ? Image.asset(
                            imagePath,
                            fit: BoxFit.cover,
                            errorBuilder: (context, error, stackTrace) {
                              return _buildOfficialPlaceholder(context, official['icon'] as IconData);
                            },
                          )
                        : _buildOfficialPlaceholder(context, official['icon'] as IconData),
                  ),
                  
                  // Official Details
                  Padding(
                    padding: const EdgeInsets.all(8.0),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          official['name'] as String,
                          style: theme.textTheme.titleSmall?.copyWith(
                            fontWeight: FontWeight.bold,
                          ),
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                        ),
                        Text(
                          official['title'] as String,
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
  
  Widget _buildOfficialPlaceholder(BuildContext context, IconData icon) {
    final theme = Theme.of(context);
    return Container(
      color: theme.colorScheme.secondaryContainer,
      child: Center(
        child: Icon(
          icon,
          size: 50,
          color: theme.colorScheme.onSecondaryContainer.withOpacity(0.7),
        ),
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