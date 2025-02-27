import 'package:flutter/material.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:provider/provider.dart';
import '../providers/theme_provider.dart';

class AboutScreen extends StatelessWidget {
  const AboutScreen({Key? key}) : super(key: key);

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    
    return Scaffold(
      appBar: AppBar(
        title: const Text('About This Project'),
        actions: [
          IconButton(
            icon: Icon(
              Provider.of<ThemeProvider>(context).isDarkMode 
                ? Icons.light_mode 
                : Icons.dark_mode,
            ),
            onPressed: () {
              Provider.of<ThemeProvider>(context, listen: false).toggleTheme();
            },
          ),
        ],
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(16.0),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // Project Introduction
            const SectionTitle(title: 'Lithuania Tax Transparency'),
            const SizedBox(height: 16),
            Text(
              'This application aims to increase transparency in Lithuanian government spending by visualizing money flow between government entities, MPs, and companies, highlighting potential corruption based on data analysis.',
              style: theme.textTheme.bodyLarge,
            ),
            const SizedBox(height: 24),
            
            // Project Goals
            const SectionTitle(title: 'Our Mission'),
            const SizedBox(height: 16),
            _buildBulletPoint(
              context,
              'Increase transparency in government spending',
            ),
            _buildBulletPoint(
              context,
              'Visualize financial connections between politicians and companies',
            ),
            _buildBulletPoint(
              context,
              'Highlight potentially suspicious financial activity',
            ),
            _buildBulletPoint(
              context,
              'Engage citizens in discussion about better fund allocation',
            ),
            const SizedBox(height: 24),
            
            // Data Sources
            const SectionTitle(title: 'Data Sources'),
            const SizedBox(height: 16),
            Text(
              'The data in this application is gathered from multiple Lithuanian government sources, including:',
              style: theme.textTheme.bodyLarge,
            ),
            const SizedBox(height: 8),
            _buildBulletPoint(context, 'LietuvosFinansai.lt'),
            _buildBulletPoint(context, 'www.lrs.lt (Lithuanian Parliament)'),
            _buildBulletPoint(context, 'data.gov.lt (Open Data Portal)'),
            _buildBulletPoint(context, 'finmin.lrv.lt (Ministry of Finance)'),
            _buildBulletPoint(context, 'valstybeskontrole.lt (State Control)'),
            _buildBulletPoint(context, 'stat.gov.lt (Statistics Lithuania)'),
            _buildBulletPoint(context, 'vpt.lrv.lt (Public Procurement Office)'),
            const SizedBox(height: 24),
            
            // How The App Works
            const SectionTitle(title: 'How This App Works'),
            const SizedBox(height: 16),
            InfoCard(
              title: 'Data Collection',
              description: 'We collect public data from various government sources and organizations about MPs, their financial transactions, and companies.',
              icon: Icons.download,
              color: theme.colorScheme.primary,
            ),
            InfoCard(
              title: 'Analysis',
              description: 'Our algorithm analyzes transaction patterns, amounts, frequency, and connections to identify potentially suspicious activity.',
              icon: Icons.analytics,
              color: theme.colorScheme.secondary,
            ),
            InfoCard(
              title: 'Visualization',
              description: 'We visualize the data in a user-friendly way, highlighting potential corruption cases and money flow patterns.',
              icon: Icons.bubble_chart,
              color: theme.colorScheme.tertiary,
            ),
            InfoCard(
              title: 'Public Engagement',
              description: 'Users can comment on cases, suggest better fund allocation, and vote on suggestions from other users.',
              icon: Icons.people,
              color: theme.colorScheme.primary,
            ),
            const SizedBox(height: 24),
            
            // Disclaimer
            Container(
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                color: theme.colorScheme.errorContainer,
                borderRadius: BorderRadius.circular(8),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Icon(
                        Icons.info,
                        color: theme.colorScheme.onErrorContainer,
                      ),
                      const SizedBox(width: 8),
                      Text(
                        'Disclaimer',
                        style: theme.textTheme.titleMedium?.copyWith(
                          color: theme.colorScheme.onErrorContainer,
                          fontWeight: FontWeight.bold,
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 8),
                  Text(
                    'The corruption risk scores and cases shown in this application are generated through algorithmic analysis of public data. They represent potential concerns, not proven wrongdoing. All users should exercise critical thinking and not treat high risk scores as definitive proof of corruption.',
                    style: theme.textTheme.bodyMedium?.copyWith(
                      color: theme.colorScheme.onErrorContainer,
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 24),
            
            // Contact Information
            const SectionTitle(title: 'Contact Us'),
            const SizedBox(height: 16),
            _buildContactItem(
              context,
              Icons.email,
              'Email',
              'info@lithuaniatransparency.org',
            ),
            _buildContactItem(
              context,
              Icons.language,
              'Website',
              'www.lithuaniatransparency.org',
            ),
            const SizedBox(height: 32),
            
            // Version Information
            Center(
              child: Text(
                'Version 1.0.0',
                style: theme.textTheme.bodySmall?.copyWith(
                  color: theme.colorScheme.onSurfaceVariant,
                ),
              ),
            ),
            Center(
              child: Text(
                '© 2023 Lithuania Tax Transparency Project',
                style: theme.textTheme.bodySmall?.copyWith(
                  color: theme.colorScheme.onSurfaceVariant,
                ),
              ),
            ),
            const SizedBox(height: 40),
          ],
        ).animate().fadeIn(duration: 500.ms),
      ),
    );
  }
  
  Widget _buildBulletPoint(BuildContext context, String text) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 8),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Icon(
            Icons.circle,
            size: 8,
            color: Theme.of(context).colorScheme.primary,
          ),
          const SizedBox(width: 8),
          Expanded(
            child: Text(text),
          ),
        ],
      ),
    );
  }
  
  Widget _buildContactItem(
    BuildContext context,
    IconData icon,
    String title,
    String detail,
  ) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 16),
      child: Row(
        children: [
          Icon(
            icon,
            color: Theme.of(context).colorScheme.primary,
          ),
          const SizedBox(width: 16),
          Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                title,
                style: TextStyle(
                  fontWeight: FontWeight.bold,
                ),
              ),
              Text(detail),
            ],
          ),
        ],
      ),
    );
  }
}

class SectionTitle extends StatelessWidget {
  final String title;
  
  const SectionTitle({
    Key? key,
    required this.title,
  }) : super(key: key);
  
  @override
  Widget build(BuildContext context) {
    return Text(
      title,
      style: Theme.of(context).textTheme.headlineSmall?.copyWith(
        fontWeight: FontWeight.bold,
        color: Theme.of(context).colorScheme.primary,
      ),
    ).animate().fadeIn().slideX(begin: -0.2, end: 0);
  }
}

class InfoCard extends StatelessWidget {
  final String title;
  final String description;
  final IconData icon;
  final Color color;
  
  const InfoCard({
    Key? key,
    required this.title,
    required this.description,
    required this.icon,
    required this.color,
  }) : super(key: key);
  
  @override
  Widget build(BuildContext context) {
    return Card(
      margin: const EdgeInsets.only(bottom: 16),
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Container(
              padding: const EdgeInsets.all(12),
              decoration: BoxDecoration(
                color: color.withOpacity(0.1),
                shape: BoxShape.circle,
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
                    style: Theme.of(context).textTheme.titleMedium?.copyWith(
                      fontWeight: FontWeight.bold,
                    ),
                  ),
                  const SizedBox(height: 4),
                  Text(
                    description,
                    style: Theme.of(context).textTheme.bodyMedium,
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    ).animate().fadeIn(delay: 200.ms).scale(begin: const Offset(0.95, 0.95));
  }
} 