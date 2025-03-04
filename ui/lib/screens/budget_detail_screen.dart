import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:intl/intl.dart';
import 'package:flutter_animate/flutter_animate.dart';
import '../providers/data_provider.dart';

class BudgetDetailScreen extends StatelessWidget {
  const BudgetDetailScreen({Key? key}) : super(key: key);

  @override
  Widget build(BuildContext context) {
    final dataProvider = Provider.of<DataProvider>(context);
    final tracker = dataProvider.budgetTracker;
    final theme = Theme.of(context);
    final isDark = Theme.of(context).brightness == Brightness.dark;
    
    return Scaffold(
      backgroundColor: isDark ? Colors.black : Colors.white,
      appBar: AppBar(
        title: Text(
          'DOGE',
          style: TextStyle(
            fontSize: 28,
            fontWeight: FontWeight.w900,
            letterSpacing: 1.5,
            color: isDark ? Colors.white : Colors.black,
          ),
        ),
        centerTitle: true,
        elevation: 0,
        backgroundColor: Colors.transparent,
        actions: [
          IconButton(
            icon: Icon(
              Icons.light_mode,
              color: isDark ? Colors.white : Colors.black,
            ),
            onPressed: () {
              // Toggle theme logic would go here
            },
          ),
          IconButton(
            icon: Icon(
              Icons.refresh,
              color: isDark ? Colors.white : Colors.black,
            ),
            onPressed: () {
              dataProvider.refreshData();
              ScaffoldMessenger.of(context).showSnackBar(
                const SnackBar(
                  content: Text('Data refreshed'),
                  duration: Duration(seconds: 2),
                ),
              );
            },
          ),
        ],
      ),
      body: RefreshIndicator(
        onRefresh: dataProvider.refreshData,
        child: SingleChildScrollView(
          physics: const AlwaysScrollableScrollPhysics(),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.center,
            children: [
              const SizedBox(height: 20),
              Center(
                child: Text(
                  'DOGE Live Tracker',
                  style: TextStyle(
                    fontSize: 18,
                    fontWeight: FontWeight.w700,
                    letterSpacing: 0.5,
                    color: isDark ? Colors.white : Colors.black,
                  ),
                ),
              ).animate().fadeIn(duration: 500.ms),
              const SizedBox(height: 12),
              Center(
                child: Text(
                  'Following the money',
                  style: TextStyle(
                    fontSize: 16,
                    color: Colors.grey[600],
                    fontWeight: FontWeight.w400,
                  ),
                ),
              ).animate().fadeIn(duration: 500.ms, delay: 100.ms),
              const SizedBox(height: 60),
              
              // Main statistics section
              Padding(
                padding: const EdgeInsets.symmetric(horizontal: 30),
                child: Column(
                  children: [
                    _buildMainStat(
                      context: context,
                      value: NumberFormat.currency(
                        symbol: '\$',
                        decimalDigits: 1,
                      ).format(tracker.currentSavings / 1000000000),
                      label: 'Billion',
                      isDark: isDark,
                    ).animate().fadeIn(duration: 600.ms, delay: 200.ms),
                    
                    const SizedBox(height: 24),
                    
                    Align(
                      alignment: Alignment.centerLeft,
                      child: Text(
                        'Tax dollars saved',
                        style: TextStyle(
                          fontSize: 16,
                          fontWeight: FontWeight.w500,
                          color: isDark ? Colors.grey[400] : Colors.grey[800],
                        ),
                      ),
                    ).animate().fadeIn(duration: 600.ms, delay: 300.ms),
                    
                    const SizedBox(height: 8),
                    
                    Align(
                      alignment: Alignment.centerLeft,
                      child: Text(
                        '${tracker.getSavingsPercentage().toStringAsFixed(2)}% of ${NumberFormat.compactCurrency(symbol: '\$', decimalDigits: 0).format(tracker.savingsGoal)} goal',
                        style: TextStyle(
                          fontSize: 14,
                          color: Colors.grey[600],
                        ),
                      ),
                    ).animate().fadeIn(duration: 600.ms, delay: 400.ms),
                    
                    const SizedBox(height: 16),
                    
                    // Progress bar
                    ClipRRect(
                      borderRadius: BorderRadius.circular(4),
                      child: LinearProgressIndicator(
                        value: tracker.getSavingsPercentage() / 100,
                        backgroundColor: isDark ? Colors.grey[900] : Colors.grey[200],
                        valueColor: AlwaysStoppedAnimation<Color>(Colors.blue[700]!),
                        minHeight: 8,
                      ),
                    ).animate().fadeIn(duration: 600.ms, delay: 500.ms),
                    
                    const SizedBox(height: 60),
                    
                    _buildSimpleStat(
                      context: context,
                      value: tracker.daysRemaining.toString(),
                      label: 'Days remaining',
                      isDark: isDark,
                    ).animate().fadeIn(duration: 600.ms, delay: 600.ms),
                    
                    const SizedBox(height: 40),
                    
                    _buildSimpleStat(
                      context: context,
                      value: NumberFormat.currency(
                        symbol: '\$',
                        decimalDigits: 0,
                      ).format(tracker.savingsPerTaxpayer),
                      label: 'Per taxpayer',
                      isDark: isDark,
                    ).animate().fadeIn(duration: 600.ms, delay: 700.ms),
                    
                    const SizedBox(height: 40),
                    
                    _buildSimpleStat(
                      context: context,
                      value: tracker.initiativesCount.toString(),
                      label: 'Initiatives',
                      isDark: isDark,
                    ).animate().fadeIn(duration: 600.ms, delay: 800.ms),
                    
                    const SizedBox(height: 60),
                  ],
                ),
              ),
              
              Divider(
                color: isDark ? Colors.grey[800] : Colors.grey[300],
                height: 1,
              ).animate().fadeIn(duration: 600.ms, delay: 900.ms),
              
              // Initiatives section with minimal styling
              Padding(
                padding: const EdgeInsets.all(30),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'Savings Initiatives',
                      style: TextStyle(
                        fontSize: 20,
                        fontWeight: FontWeight.w700,
                        color: isDark ? Colors.white : Colors.black,
                      ),
                    ).animate().fadeIn(duration: 600.ms, delay: 1000.ms),
                    
                    const SizedBox(height: 30),
                    
                    ...tracker.initiatives.map(
                      (initiative) => _buildMinimalistInitiative(
                        context, 
                        initiative, 
                        isDark,
                      ).animate().fadeIn(
                        duration: 600.ms, 
                        delay: Duration(milliseconds: 1100 + tracker.initiatives.indexOf(initiative) * 100)
                      ),
                    ),
                  ],
                ),
              ),
              
              // Footer
              Container(
                width: double.infinity,
                padding: const EdgeInsets.symmetric(vertical: 40),
                child: Column(
                  children: [
                    Text(
                      'Source: DOGE on X',
                      style: TextStyle(
                        color: Colors.grey[600],
                        fontSize: 14,
                      ),
                    ),
                    const SizedBox(height: 16),
                    Row(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        TextButton(
                          onPressed: () {},
                          child: Text(
                            'Source',
                            style: TextStyle(
                              color: Colors.grey[600],
                              fontSize: 12,
                            ),
                          ),
                        ),
                        Text(
                          '•',
                          style: TextStyle(
                            color: Colors.grey[600],
                            fontSize: 12,
                          ),
                        ),
                        TextButton(
                          onPressed: () {},
                          child: Text(
                            'Support us',
                            style: TextStyle(
                              color: Colors.grey[600],
                              fontSize: 12,
                            ),
                          ),
                        ),
                        Text(
                          '•',
                          style: TextStyle(
                            color: Colors.grey[600],
                            fontSize: 12,
                          ),
                        ),
                        TextButton(
                          onPressed: () {},
                          child: Text(
                            'tracking_DOGE',
                            style: TextStyle(
                              color: Colors.grey[600],
                              fontSize: 12,
                            ),
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 16),
                    Text(
                      '© 2025 Zeroth LLC',
                      style: TextStyle(
                        color: Colors.grey[600],
                        fontSize: 12,
                      ),
                    ),
                  ],
                ),
              ).animate().fadeIn(duration: 600.ms, delay: 1500.ms),
            ],
          ),
        ),
      ),
    );
  }
  
  Widget _buildMainStat({
    required BuildContext context,
    required String value,
    required String label,
    required bool isDark,
  }) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          value,
          style: TextStyle(
            fontSize: 60,
            fontWeight: FontWeight.w800,
            height: 1.1,
            letterSpacing: -1.0,
            color: isDark ? Colors.white : Colors.black,
          ),
        ),
        Text(
          label,
          style: TextStyle(
            fontSize: 24,
            fontWeight: FontWeight.w300,
            color: isDark ? Colors.grey[400] : Colors.grey[700],
          ),
        ),
      ],
    );
  }
  
  Widget _buildSimpleStat({
    required BuildContext context,
    required String value,
    required String label,
    required bool isDark,
  }) {
    return Row(
      mainAxisAlignment: MainAxisAlignment.spaceBetween,
      crossAxisAlignment: CrossAxisAlignment.center,
      children: [
        Text(
          label,
          style: TextStyle(
            fontSize: 18,
            fontWeight: FontWeight.w500,
            color: isDark ? Colors.grey[400] : Colors.grey[800],
          ),
        ),
        Text(
          value,
          style: TextStyle(
            fontSize: 28,
            fontWeight: FontWeight.w700,
            color: isDark ? Colors.white : Colors.black,
          ),
        ),
      ],
    );
  }
  
  Widget _buildMinimalistInitiative(BuildContext context, dynamic initiative, bool isDark) {
    final theme = Theme.of(context);
    final formatter = NumberFormat.compactCurrency(
      locale: 'en_US',
      symbol: '\$',
      decimalDigits: 1,
    );
    
    return Container(
      margin: const EdgeInsets.only(bottom: 24),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Expanded(
                child: Text(
                  initiative.title,
                  style: TextStyle(
                    fontSize: 18,
                    fontWeight: FontWeight.w600,
                    color: isDark ? Colors.white : Colors.black,
                  ),
                ),
              ),
              const SizedBox(width: 16),
              Text(
                formatter.format(initiative.savingsAmount),
                style: TextStyle(
                  fontSize: 18,
                  fontWeight: FontWeight.w700,
                  color: Colors.green[700],
                ),
              ),
            ],
          ),
          const SizedBox(height: 8),
          Text(
            initiative.department,
            style: TextStyle(
              fontSize: 14,
              color: Colors.grey[600],
              fontWeight: FontWeight.w500,
            ),
          ),
          const SizedBox(height: 4),
          Text(
            initiative.description,
            style: TextStyle(
              fontSize: 14,
              height: 1.4,
              color: isDark ? Colors.grey[400] : Colors.grey[800],
            ),
          ),
          const SizedBox(height: 12),
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 4),
                decoration: BoxDecoration(
                  color: initiative.getStatusColor().withOpacity(0.1),
                  borderRadius: BorderRadius.circular(12),
                ),
                child: Text(
                  initiative.getStatusText(),
                  style: TextStyle(
                    fontSize: 12,
                    fontWeight: FontWeight.w600,
                    color: initiative.getStatusColor(),
                  ),
                ),
              ),
              Text(
                '${initiative.date.year}-${initiative.date.month.toString().padLeft(2, '0')}-${initiative.date.day.toString().padLeft(2, '0')}',
                style: TextStyle(
                  fontSize: 12,
                  color: Colors.grey[600],
                ),
              ),
            ],
          ),
          const SizedBox(height: 24),
          Divider(
            color: isDark ? Colors.grey[800] : Colors.grey[300],
            height: 1,
          ),
        ],
      ),
    );
  }
} 