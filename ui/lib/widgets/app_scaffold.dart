import 'package:flutter/material.dart';
import '../screens/home_screen.dart';
import '../screens/mp_list_screen.dart';
import '../screens/corruption_case_list_screen.dart';
import '../screens/budget_allocation_screen.dart';
import '../screens/lt_budget_screen.dart';
import '../screens/public_servant_list_screen.dart';
import '../screens/company_search_screen.dart';

class AppScaffold extends StatelessWidget {
  final String title;
  final Widget body;
  final List<Widget>? actions;
  final FloatingActionButton? floatingActionButton;
  final bool showDrawer;

  const AppScaffold({
    Key? key,
    required this.title,
    required this.body,
    this.actions,
    this.floatingActionButton,
    this.showDrawer = true,
  }) : super(key: key);

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: Text(title),
        actions: actions,
      ),
      drawer: showDrawer ? _buildDrawer(context) : null,
      body: body,
      floatingActionButton: floatingActionButton,
    );
  }

  Widget _buildDrawer(BuildContext context) {
    return Drawer(
      child: ListView(
        padding: EdgeInsets.zero,
        children: [
          DrawerHeader(
            decoration: BoxDecoration(
              color: Theme.of(context).primaryColor,
            ),
            child: const Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisAlignment: MainAxisAlignment.end,
              children: [
                Text(
                  'Lithuania Tax Transparency',
                  style: TextStyle(
                    color: Colors.white,
                    fontSize: 24,
                  ),
                ),
                SizedBox(height: 8),
                Text(
                  'Track, analyze, and improve',
                  style: TextStyle(
                    color: Colors.white70,
                    fontSize: 16,
                  ),
                ),
              ],
            ),
          ),
          ListTile(
            leading: const Icon(Icons.home),
            title: const Text('Home'),
            onTap: () {
              Navigator.of(context).pushReplacementNamed('/home');
            },
          ),
          ListTile(
            leading: const Icon(Icons.people),
            title: const Text('MPs'),
            onTap: () {
              Navigator.of(context).pushReplacementNamed('/mps');
            },
          ),
          ListTile(
            leading: const Icon(Icons.people),
            title: const Text('Public Servants Collection'),
            onTap: () {
              Navigator.of(context).pushReplacementNamed(
                '/public-servants',
              );
            },
          ),
          ListTile(
            leading: const Icon(Icons.business),
            title: const Text('Company Search'),
            onTap: () {
              Navigator.of(context).pushReplacementNamed(
                CompanySearchScreen.routeName,
              );
            },
          ),
          ListTile(
            leading: const Icon(Icons.warning),
            title: const Text('Corruption Cases'),
            onTap: () {
              Navigator.of(context).pushReplacementNamed(
                '/corruption-cases',
              );
            },
          ),
          ListTile(
            leading: const Icon(Icons.attach_money),
            title: const Text('Budget Allocations'),
            onTap: () {
              Navigator.of(context).pushReplacementNamed(
                BudgetAllocationScreen.routeName,
              );
            },
          ),
          ListTile(
            leading: const Icon(Icons.euro),
            title: const Text('Lithuanian Budget'),
            onTap: () {
              Navigator.of(context).pushReplacementNamed(
                LithuanianBudgetScreen.routeName,
              );
            },
          ),
          const Divider(),
          const ListTile(
            title: Text('© 2025 Lithuania Tax Transparency'),
            subtitle: Text('Promoting transparency and accountability'),
          ),
        ],
      ),
    );
  }
} 