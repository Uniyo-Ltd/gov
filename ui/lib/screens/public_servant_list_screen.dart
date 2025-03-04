import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../models/public_servant.dart';
import '../providers/data_provider.dart';
import '../widgets/app_scaffold.dart';
import 'public_servant_detail_screen.dart';

class PublicServantListScreen extends StatefulWidget {
  static const routeName = '/public-servants';
  
  const PublicServantListScreen({Key? key}) : super(key: key);

  @override
  _PublicServantListScreenState createState() => _PublicServantListScreenState();
}

class _PublicServantListScreenState extends State<PublicServantListScreen> {
  String _searchQuery = '';
  String _selectedParty = 'All Parties';
  String _selectedRole = 'All Roles';
  bool _showTutorial = true; // Flag to control tutorial visibility

  @override
  void initState() {
    super.initState();
    
    // Show tutorial with slight delay
    Future.delayed(const Duration(milliseconds: 500), () {
      if (_showTutorial && mounted) {
        _showContributionTutorial(context);
      }
    });
  }

  @override
  Widget build(BuildContext context) {
    return Consumer<DataProvider>(
      builder: (context, dataProvider, child) {
        final publicServants = dataProvider.publicServants;
        final parties = ['All Parties', ...dataProvider.getUniqueParties()];
        
        // Get unique roles
        final roles = ['All Roles'];
        for (final servant in publicServants) {
          if (servant.role != null && !roles.contains(servant.role)) {
            roles.add(servant.role!);
          }
        }
        
        // Filter by search query
        var filteredServants = publicServants.where((servant) {
          final nameMatch = servant.name.toLowerCase().contains(_searchQuery.toLowerCase());
          final partyMatch = _selectedParty == 'All Parties' || servant.party == _selectedParty;
          final roleMatch = _selectedRole == 'All Roles' || 
                          servant.role == _selectedRole;
                          
          return nameMatch && partyMatch && roleMatch;
        }).toList();
        
        // Sort by name
        filteredServants.sort((a, b) => a.name.compareTo(b.name));

        return AppScaffold(
          title: 'Public Servants',
          body: Column(
            children: [
              _buildHeader(context),
              _buildFilterBar(context, parties, roles),
              Expanded(
                child: filteredServants.isEmpty
                    ? _buildEmptyState()
                    : _buildPublicServantList(filteredServants),
              ),
            ],
          ),
        );
      },
    );
  }
  
  Widget _buildHeader(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(16.0),
      color: Theme.of(context).colorScheme.surface,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            'Public Servants Registry',
            style: Theme.of(context).textTheme.headlineMedium?.copyWith(
                  color: Theme.of(context).colorScheme.primary,
                  fontWeight: FontWeight.bold,
                ),
          ),
          const SizedBox(height: 8),
          Text(
            'Explore asset declarations and contributions for Lithuanian public servants',
            style: Theme.of(context).textTheme.bodyLarge,
          ),
          const SizedBox(height: 16),
          TextField(
            decoration: InputDecoration(
              hintText: 'Search by name...',
              prefixIcon: const Icon(Icons.search),
              border: OutlineInputBorder(
                borderRadius: BorderRadius.circular(8),
              ),
              filled: true,
              fillColor: Colors.white,
            ),
            onChanged: (value) {
              setState(() {
                _searchQuery = value;
              });
            },
          ),
        ],
      ),
    );
  }
  
  Widget _buildFilterBar(BuildContext context, List<String> parties, List<String> roles) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
      color: Theme.of(context).colorScheme.surfaceVariant,
      child: Row(
        children: [
          Expanded(
            child: DropdownButtonFormField<String>(
              decoration: InputDecoration(
                labelText: 'Party',
                border: OutlineInputBorder(
                  borderRadius: BorderRadius.circular(8),
                ),
                contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
              ),
              value: _selectedParty,
              items: parties.map((party) {
                return DropdownMenuItem<String>(
                  value: party,
                  child: Text(party),
                );
              }).toList(),
              onChanged: (value) {
                if (value != null) {
                  setState(() {
                    _selectedParty = value;
                  });
                }
              },
            ),
          ),
          const SizedBox(width: 16),
          Expanded(
            child: DropdownButtonFormField<String>(
              decoration: InputDecoration(
                labelText: 'Role',
                border: OutlineInputBorder(
                  borderRadius: BorderRadius.circular(8),
                ),
                contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
              ),
              value: _selectedRole,
              items: roles.map((role) {
                return DropdownMenuItem<String>(
                  value: role,
                  child: Text(role),
                );
              }).toList(),
              onChanged: (value) {
                if (value != null) {
                  setState(() {
                    _selectedRole = value;
                  });
                }
              },
            ),
          ),
        ],
      ),
    );
  }
  
  Widget _buildEmptyState() {
    return Center(
      child: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          Icon(
            Icons.person_search,
            size: 64,
            color: Colors.grey[400],
          ),
          const SizedBox(height: 16),
          Text(
            'No public servants found',
            style: TextStyle(
              fontSize: 18,
              fontWeight: FontWeight.bold,
              color: Colors.grey[700],
            ),
          ),
          const SizedBox(height: 8),
          Text(
            'Try adjusting your search or filters',
            style: TextStyle(
              color: Colors.grey[600],
            ),
          ),
        ],
      ),
    );
  }
  
  Widget _buildPublicServantList(List<PublicServant> servants) {
    return ListView.builder(
      padding: const EdgeInsets.all(16),
      itemCount: servants.length,
      itemBuilder: (context, index) {
        final servant = servants[index];
        return _buildPublicServantCard(context, servant);
      },
    );
  }
  
  Widget _buildPublicServantCard(BuildContext context, PublicServant servant) {
    final hasAssetDeclarations = servant.assetDeclarations != null && 
                               servant.assetDeclarations!.isNotEmpty;
    final hasPendingContributions = servant.pendingContributions != null && 
                                  servant.pendingContributions!.isNotEmpty;
                                  
    // Create image path from name
    final normalizedName = servant.name.toLowerCase()
      .replaceAll(' ', '')
      .replaceAll('.', '')
      .replaceAll('-', '')
      .replaceAll('_', '')
      .replaceAll('ė', 'e')
      .replaceAll('š', 's')
      .replaceAll('č', 'c')
      .replaceAll('ž', 'z')
      .replaceAll('ū', 'u')
      .replaceAll('į', 'i')
      .replaceAll('ų', 'u')
      .replaceAll('ą', 'a');
    final imagePath = 'assets/images/real_mps/$normalizedName.jpg';
                                  
    return Card(
      margin: const EdgeInsets.only(bottom: 16),
      elevation: 2,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(12),
      ),
      child: InkWell(
        onTap: () {
          Navigator.of(context).pushNamed(
            PublicServantDetailScreen.routeName,
            arguments: servant.id,
          );
        },
        borderRadius: BorderRadius.circular(12),
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  CircleAvatar(
                    radius: 32,
                    backgroundImage: AssetImage(imagePath),
                    onBackgroundImageError: (_, __) {
                      // Fallback if the image doesn't load
                      return;
                    },
                    backgroundColor: Colors.grey[200],
                    child: servant.name.isNotEmpty
                        ? null // Use the image
                        : Text(
                            servant.name.isNotEmpty 
                                ? servant.name.substring(0, 1) 
                                : '?',
                            style: const TextStyle(
                              fontSize: 24,
                              fontWeight: FontWeight.bold,
                              color: Colors.white,
                            ),
                          ),
                  ),
                  const SizedBox(width: 16),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          servant.name,
                          style: Theme.of(context).textTheme.titleLarge?.copyWith(
                                fontWeight: FontWeight.bold,
                              ),
                        ),
                        const SizedBox(height: 4),
                        Text(
                          servant.party,
                          style: Theme.of(context).textTheme.bodyLarge?.copyWith(
                                color: Theme.of(context).colorScheme.primary,
                              ),
                        ),
                        if (servant.role != null) ...[
                          const SizedBox(height: 4),
                          Text(
                            servant.role!,
                            style: Theme.of(context).textTheme.bodyMedium,
                          ),
                        ],
                        const SizedBox(height: 8),
                        Row(
                          children: [
                            if (hasAssetDeclarations)
                              Chip(
                                label: Text(
                                  '${servant.assetDeclarations!.length} Asset Declarations',
                                  style: const TextStyle(fontSize: 12),
                                ),
                                backgroundColor: Colors.green[100],
                                padding: EdgeInsets.zero,
                              ),
                            const SizedBox(width: 8),
                            if (hasPendingContributions)
                              Chip(
                                label: Text(
                                  '${servant.pendingContributions!.length} Pending',
                                  style: const TextStyle(fontSize: 12),
                                ),
                                backgroundColor: Colors.orange[100],
                                padding: EdgeInsets.zero,
                              ),
                          ],
                        ),
                      ],
                    ),
                  ),
                  IconButton(
                    icon: const Icon(Icons.arrow_forward_ios),
                    color: Colors.grey[400],
                    iconSize: 16,
                    onPressed: () {
                      Navigator.of(context).pushNamed(
                        PublicServantDetailScreen.routeName,
                        arguments: servant.id,
                      );
                    },
                  ),
                ],
              ),
              const SizedBox(height: 12),
              const Divider(),
              Row(
                mainAxisAlignment: MainAxisAlignment.end,
                children: [
                  OutlinedButton.icon(
                    icon: const Icon(Icons.question_mark),
                    label: const Text('Contribute Information'),
                    onPressed: () {
                      _showContributionDialog(context, servant);
                    },
                    style: OutlinedButton.styleFrom(
                      foregroundColor: Theme.of(context).colorScheme.secondary,
                    ),
                  ),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }
  
  void _showContributionDialog(BuildContext context, PublicServant servant) {
    showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        title: Text('Contribute Information about ${servant.name}'),
        content: SingleChildScrollView(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                'Help improve transparency by adding information about:',
                style: Theme.of(context).textTheme.bodyLarge,
              ),
              const SizedBox(height: 16),
              _buildContributionItem(
                context,
                icon: Icons.business,
                title: 'Companies',
                description: 'Add companies owned or linked to this public servant',
              ),
              _buildContributionItem(
                context,
                icon: Icons.euro,
                title: 'Spending',
                description: 'Report on government spending authorized by this person',
              ),
              _buildContributionItem(
                context,
                icon: Icons.people,
                title: 'Shareholders',
                description: 'Add information about company shareholders',
              ),
              _buildContributionItem(
                context,
                icon: Icons.account_balance_wallet,
                title: 'Assets',
                description: 'Provide details about assets owned by this person',
              ),
              _buildContributionItem(
                context,
                icon: Icons.account_balance,
                title: 'Fund Allocation',
                description: 'Share information about fund allocation decisions',
              ),
            ],
          ),
        ),
        actions: [
          TextButton(
            onPressed: () {
              Navigator.of(ctx).pop();
            },
            child: const Text('Cancel'),
          ),
          ElevatedButton(
            onPressed: () {
              // Would navigate to contribution form in a real app
              Navigator.of(ctx).pop();
              ScaffoldMessenger.of(context).showSnackBar(
                const SnackBar(
                  content: Text('Thank you for contributing to transparency!'),
                  duration: Duration(seconds: 3),
                ),
              );
            },
            child: const Text('Submit Information'),
          ),
        ],
      ),
    );
  }
  
  Widget _buildContributionItem(
    BuildContext context, {
    required IconData icon,
    required String title,
    required String description,
  }) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 16.0),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Container(
            padding: const EdgeInsets.all(8),
            decoration: BoxDecoration(
              color: Theme.of(context).colorScheme.primary.withOpacity(0.1),
              borderRadius: BorderRadius.circular(8),
            ),
            child: Icon(
              icon,
              color: Theme.of(context).colorScheme.primary,
              size: 24,
            ),
          ),
          const SizedBox(width: 12),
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
    );
  }

  // Tutorial dialog explaining how users can contribute information
  void _showContributionTutorial(BuildContext context) {
    showDialog(
      context: context,
      barrierDismissible: false,
      builder: (ctx) => AlertDialog(
        title: Row(
          children: [
            Icon(Icons.info_outline, color: Theme.of(context).colorScheme.primary),
            const SizedBox(width: 10),
            const Text('Join the Transparency Movement'),
          ],
        ),
        content: SingleChildScrollView(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Text(
                '🇱🇹 Help Build a More Transparent Lithuania!',
                style: TextStyle(fontWeight: FontWeight.bold, fontSize: 16),
              ),
              const SizedBox(height: 16),
              const Text(
                'Public servants with incomplete information are marked with question marks. You can help by:',
              ),
              const SizedBox(height: 12),
              _buildTutorialItem(
                context,
                icon: Icons.search,
                title: 'Identify missing information',
                description: 'Browse for public servants with incomplete profiles',
              ),
              _buildTutorialItem(
                context,
                icon: Icons.question_mark_outlined,
                title: 'Click "Contribute Information"',
                description: 'Each public servant card has a button to contribute',
              ),
              _buildTutorialItem(
                context,
                icon: Icons.verified_outlined,
                title: 'Provide verified details',
                description: 'Add company connections, fund allocations, or asset information',
              ),
              _buildTutorialItem(
                context,
                icon: Icons.link,
                title: 'Reference official documentation',
                description: 'All contributions must include links to government documents, official websites, or credible news sources',
              ),
              const SizedBox(height: 16),
              Container(
                padding: const EdgeInsets.all(12),
                decoration: BoxDecoration(
                  color: Colors.amber.withOpacity(0.2),
                  borderRadius: BorderRadius.circular(8),
                  border: Border.all(color: Colors.amber.shade600),
                ),
                child: const Row(
                  children: [
                    Icon(Icons.lightbulb, color: Colors.amber),
                    SizedBox(width: 8),
                    Expanded(
                      child: Text(
                        'Transparency starts with citizen participation!',
                        style: TextStyle(fontWeight: FontWeight.bold),
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
        actions: [
          TextButton(
            onPressed: () {
              setState(() {
                _showTutorial = false;
              });
              Navigator.of(ctx).pop();
            },
            child: const Text("Don't show again"),
          ),
          ElevatedButton(
            onPressed: () {
              Navigator.of(ctx).pop();
            },
            child: const Text('Get Started'),
          ),
        ],
      ),
    );
  }

  Widget _buildTutorialItem(
    BuildContext context, {
    required IconData icon,
    required String title,
    required String description,
  }) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 12.0),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Container(
            padding: const EdgeInsets.all(8),
            decoration: BoxDecoration(
              color: Theme.of(context).colorScheme.primary.withOpacity(0.1),
              borderRadius: BorderRadius.circular(8),
            ),
            child: Icon(
              icon,
              color: Theme.of(context).colorScheme.primary,
              size: 20,
            ),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  title,
                  style: const TextStyle(fontWeight: FontWeight.bold),
                ),
                const SizedBox(height: 4),
                Text(
                  description,
                  style: const TextStyle(fontSize: 12),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
} 