import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../providers/settings_provider.dart';

class AppDrawer extends StatelessWidget {
  final int currentIndex;
  final Function(int) onItemSelected;

  const AppDrawer({
    Key? key,
    required this.currentIndex,
    required this.onItemSelected,
  }) : super(key: key);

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
          
          _buildNavigationItem(
            context,
            index: 0,
            title: 'Dashboard',
            icon: Icons.dashboard,
          ),
          
          _buildNavigationItem(
            context,
            index: 1,
            title: 'Members of Parliament',
            icon: Icons.people,
          ),
          
          _buildNavigationItem(
            context,
            index: 2,
            title: 'Corruption Cases',
            icon: Icons.gavel,
          ),
          
          _buildNavigationItem(
            context,
            index: 3,
            title: 'Budget Visualization',
            icon: Icons.bar_chart,
          ),
          
          _buildNavigationItem(
            context,
            index: 4,
            title: 'Lithuania Budget 2025',
            icon: Icons.euro,
          ),
          
          const Divider(),
          
          _buildNavigationItem(
            context,
            index: 5,
            title: 'Settings',
            icon: Icons.settings,
          ),
          
          const Spacer(),
          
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
  
  Widget _buildNavigationItem(
    BuildContext context, {
    required int index,
    required String title,
    required IconData icon,
  }) {
    final isSelected = currentIndex == index;
    final theme = Theme.of(context);
    
    return ListTile(
      leading: Icon(
        icon,
        color: isSelected ? theme.colorScheme.primary : null,
      ),
      title: Text(
        title,
        style: TextStyle(
          color: isSelected ? theme.colorScheme.primary : null,
          fontWeight: isSelected ? FontWeight.bold : null,
        ),
      ),
      selected: isSelected,
      onTap: () => onItemSelected(index),
    );
  }
} 