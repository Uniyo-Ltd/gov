import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../providers/settings_provider.dart';
import '../widgets/ad_banner.dart';

class SettingsScreen extends StatelessWidget {
  const SettingsScreen({Key? key}) : super(key: key);

  @override
  Widget build(BuildContext context) {
    final settingsProvider = Provider.of<SettingsProvider>(context);
    final theme = Theme.of(context);
    
    return SingleChildScrollView(
      padding: const EdgeInsets.all(16.0),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            'Settings',
            style: theme.textTheme.headlineMedium?.copyWith(
              fontWeight: FontWeight.bold,
            ),
          ),
          const SizedBox(height: 24),
          
          // Appearance section
          _buildSection(
            context,
            title: 'Appearance',
            children: [
              _buildSettingItem(
                context,
                title: 'Dark Mode',
                subtitle: 'Toggle between light and dark theme',
                trailing: Switch(
                  value: settingsProvider.isDarkMode,
                  onChanged: (value) {
                    settingsProvider.toggleTheme();
                  },
                ),
              ),
            ],
          ),
          
          const SizedBox(height: 16),
          
          // Data section
          _buildSection(
            context,
            title: 'Data',
            children: [
              _buildSettingItem(
                context,
                title: 'Clear Cache',
                subtitle: 'Delete temporary files and cache',
                trailing: IconButton(
                  icon: const Icon(Icons.delete_outline),
                  onPressed: () {
                    _showClearCacheDialog(context);
                  },
                ),
              ),
              _buildSettingItem(
                context,
                title: 'Data Source',
                subtitle: 'Current source: Ministry of Finance',
                trailing: IconButton(
                  icon: const Icon(Icons.info_outline),
                  onPressed: () {
                    _showDataSourceInfo(context);
                  },
                ),
              ),
            ],
          ),
          
          const SizedBox(height: 16),
          
          // About section
          _buildSection(
            context,
            title: 'About',
            children: [
              _buildSettingItem(
                context,
                title: 'Version',
                subtitle: '1.0.0',
              ),
              _buildSettingItem(
                context,
                title: 'Developers',
                subtitle: 'Made with ❤️ by the Tax Transparency Team',
              ),
              _buildSettingItem(
                context,
                title: 'Privacy Policy',
                subtitle: 'Read how we handle your data',
                trailing: IconButton(
                  icon: const Icon(Icons.arrow_forward),
                  onPressed: () {
                    // Open privacy policy
                  },
                ),
              ),
              _buildSettingItem(
                context,
                title: 'Terms of Service',
                subtitle: 'Read our terms and conditions',
                trailing: IconButton(
                  icon: const Icon(Icons.arrow_forward),
                  onPressed: () {
                    // Open terms of service
                  },
                ),
              ),
            ],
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
    );
  }
  
  Widget _buildSection(
    BuildContext context, {
    required String title,
    required List<Widget> children,
  }) {
    final theme = Theme.of(context);
    
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          title,
          style: theme.textTheme.titleLarge?.copyWith(
            fontWeight: FontWeight.bold,
          ),
        ),
        const SizedBox(height: 8),
        Card(
          margin: EdgeInsets.zero,
          child: Column(
            children: children,
          ),
        ),
      ],
    );
  }
  
  Widget _buildSettingItem(
    BuildContext context, {
    required String title,
    required String subtitle,
    Widget? trailing,
  }) {
    return ListTile(
      title: Text(title),
      subtitle: Text(subtitle),
      trailing: trailing,
    );
  }
  
  void _showClearCacheDialog(BuildContext context) {
    showDialog(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('Clear Cache'),
        content: const Text('Are you sure you want to clear the cache? This will remove temporary files but not affect your saved data.'),
        actions: [
          TextButton(
            onPressed: () {
              Navigator.of(context).pop();
            },
            child: const Text('Cancel'),
          ),
          FilledButton(
            onPressed: () {
              // Clear cache logic
              Navigator.of(context).pop();
              ScaffoldMessenger.of(context).showSnackBar(
                const SnackBar(
                  content: Text('Cache cleared successfully'),
                ),
              );
            },
            child: const Text('Clear'),
          ),
        ],
      ),
    );
  }
  
  void _showDataSourceInfo(BuildContext context) {
    showDialog(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('Data Source Information'),
        content: const Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text('Our data comes from the following sources:'),
            SizedBox(height: 8),
            Text('• Ministry of Finance of Lithuania'),
            Text('• Parliament of Lithuania (Seimas)'),
            Text('• State Tax Inspectorate'),
            Text('• Open data portals'),
            SizedBox(height: 16),
            Text('Data is updated monthly and verified for accuracy.'),
          ],
        ),
        actions: [
          FilledButton(
            onPressed: () {
              Navigator.of(context).pop();
            },
            child: const Text('Close'),
          ),
        ],
      ),
    );
  }
} 