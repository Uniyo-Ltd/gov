import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../providers/settings_provider.dart';
import '../screens/budget_allocation_screen.dart';

class SimplifiedDrawer extends StatelessWidget {
  const SimplifiedDrawer({Key? key}) : super(key: key);

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final settingsProvider = Provider.of<SettingsProvider>(context);
    
    return Drawer(
      child: Column(
        children: [
          DrawerHeader(
            decoration: BoxDecoration(
              color: theme.colorScheme.primary,
            ),
            child: Center(
              child: Column(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  Icon(
                    Icons.account_balance,
                    color: theme.colorScheme.onPrimary,
                    size: 48,
                  ),
                  const SizedBox(height: 16),
                  Text(
                    'Lithuania Tax\nTransparency',
                    textAlign: TextAlign.center,
                    style: TextStyle(
                      color: theme.colorScheme.onPrimary,
                      fontSize: 20,
                      fontWeight: FontWeight.bold,
                    ),
                  ),
                ],
              ),
            ),
          ),
          
          ListTile(
            leading: const Icon(Icons.dashboard),
            title: const Text('Dashboard'),
            onTap: () {
              Navigator.pop(context);
              Navigator.pushReplacementNamed(context, '/');
            },
          ),
          
          ListTile(
            leading: const Icon(Icons.monetization_on),
            title: const Text('Budget Allocations'),
            onTap: () {
              Navigator.pop(context);
              Navigator.pushReplacementNamed(context, BudgetAllocationScreen.routeName);
            },
          ),
          
          const Divider(),
          
          // Theme toggle
          ListTile(
            leading: Icon(
              settingsProvider.isDarkMode ? Icons.light_mode : Icons.dark_mode,
            ),
            title: Text('Toggle ${settingsProvider.isDarkMode ? 'Light' : 'Dark'} Mode'),
            onTap: () {
              settingsProvider.toggleTheme();
            },
          ),
          
          const Spacer(),
          
          // Version info
          Padding(
            padding: const EdgeInsets.all(16.0),
            child: Text(
              'Version 1.0.0',
              style: theme.textTheme.bodySmall,
            ),
          ),
        ],
      ),
    );
  }
} 