import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:intl/intl.dart';
import '../models/mp.dart';
import '../models/public_servant.dart';
import '../models/asset_declaration.dart';
import '../models/user_contribution.dart';
import '../providers/data_provider.dart';
import '../widgets/app_scaffold.dart';

class PublicServantDetailScreen extends StatefulWidget {
  static const routeName = '/public-servant-detail';
  
  final int? publicServantId;

  const PublicServantDetailScreen({
    Key? key,
    this.publicServantId,
  }) : super(key: key);

  @override
  _PublicServantDetailScreenState createState() =>
      _PublicServantDetailScreenState();
}

class _PublicServantDetailScreenState extends State<PublicServantDetailScreen>
    with SingleTickerProviderStateMixin {
  late TabController _tabController;
  final currencyFormat = NumberFormat.currency(locale: 'lt_LT', symbol: '€');
  final _formKey = GlobalKey<FormState>();
  
  // Form values
  String _contributorName = '';
  String _contributorEmail = '';
  String _assetType = 'Real Estate';
  double _assetValue = 0;
  String _assetDescription = '';
  String _sourceUrl = '';
  
  @override
  void initState() {
    super.initState();
    _tabController = TabController(length: 4, vsync: this);
  }

  @override
  void dispose() {
    _tabController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    // Get the public servant ID from route arguments if not provided directly
    final publicServantId = widget.publicServantId ?? 
        ModalRoute.of(context)?.settings.arguments as int?;
        
    if (publicServantId == null) {
      return AppScaffold(
        title: 'Public Servant Details',
        body: const Center(
          child: Text('No public servant ID provided'),
        ),
      );
    }
    
    return Consumer<DataProvider>(
      builder: (context, dataProvider, child) {
        final publicServant = dataProvider.getPublicServantById(publicServantId);
        
        if (publicServant == null) {
          return AppScaffold(
            title: 'Public Servant Details',
            body: const Center(
              child: Text('Public servant not found'),
            ),
          );
        }

        return AppScaffold(
          title: 'Public Servant: ${publicServant.name}',
          body: Column(
            children: [
              _buildPublicServantHeader(publicServant),
              TabBar(
                controller: _tabController,
                tabs: const [
                  Tab(text: 'Profile'),
                  Tab(text: 'Asset Declarations'),
                  Tab(text: 'Submit Information'),
                  Tab(text: 'Pending Submissions'),
                ],
              ),
              Expanded(
                child: TabBarView(
                  controller: _tabController,
                  children: [
                    _buildProfileTab(publicServant, dataProvider),
                    _buildAssetDeclarationsTab(publicServant, dataProvider),
                    _buildSubmitInformationTab(publicServant, dataProvider),
                    _buildPendingSubmissionsTab(publicServant, dataProvider),
                  ],
                ),
              ),
            ],
          ),
        );
      },
    );
  }

  Widget _buildPublicServantHeader(PublicServant publicServant) {
    return Card(
      margin: const EdgeInsets.all(16.0),
      child: Padding(
        padding: const EdgeInsets.all(16.0),
        child: Row(
          children: [
            CircleAvatar(
              radius: 40,
              backgroundImage: AssetImage(
                publicServant.imageUrl.isNotEmpty
                    ? publicServant.imageUrl
                    : 'assets/images/mps/placeholder.png',
              ),
            ),
            const SizedBox(width: 16),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    publicServant.name,
                    style: const TextStyle(
                      fontSize: 24,
                      fontWeight: FontWeight.bold,
                    ),
                  ),
                  Text(
                    publicServant.party,
                    style: const TextStyle(
                      fontSize: 18,
                      fontStyle: FontStyle.italic,
                    ),
                  ),
                  if (publicServant.role != null)
                    Text(
                      'Role: ${publicServant.role}',
                      style: const TextStyle(fontSize: 16),
                    ),
                  if (publicServant.district != null)
                    Text(
                      'District: ${publicServant.district}',
                      style: const TextStyle(fontSize: 16),
                    ),
                ],
              ),
            ),
            if (publicServant.isVerified)
              const Tooltip(
                message: 'Verified Public Servant',
                child: Icon(
                  Icons.verified,
                  color: Colors.green,
                  size: 30,
                ),
              ),
          ],
        ),
      ),
    );
  }

  Widget _buildProfileTab(PublicServant publicServant, DataProvider dataProvider) {
    final performance = publicServant.performance;
    
    return SingleChildScrollView(
      padding: const EdgeInsets.all(16.0),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Text(
            'Official Information',
            style: TextStyle(
              fontSize: 20,
              fontWeight: FontWeight.bold,
            ),
          ),
          const SizedBox(height: 16),
          Card(
            child: Padding(
              padding: const EdgeInsets.all(16.0),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  if (publicServant.electionDate != null) ...[
                    const Text(
                      'Election Date:',
                      style: TextStyle(
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                    Text(publicServant.electionDate!),
                    const SizedBox(height: 8),
                  ],
                  const Text(
                    'Official Documents:',
                    style: TextStyle(
                      fontWeight: FontWeight.bold,
                    ),
                  ),
                  const SizedBox(height: 4),
                  InkWell(
                    onTap: () {
                      // Open the declaration link in a browser
                    },
                    child: Text(
                      'Asset Declaration Document',
                      style: TextStyle(
                        color: Colors.blue,
                        decoration: TextDecoration.underline,
                      ),
                    ),
                  ),
                  const SizedBox(height: 16),
                  const Text(
                    'Source Websites:',
                    style: TextStyle(
                      fontWeight: FontWeight.bold,
                    ),
                  ),
                  const SizedBox(height: 4),
                  InkWell(
                    onTap: () {
                      // Open the parliament members link
                    },
                    child: Text(
                      'Parliament Members',
                      style: TextStyle(
                        color: Colors.blue,
                        decoration: TextDecoration.underline,
                      ),
                    ),
                  ),
                  const SizedBox(height: 4),
                  InkWell(
                    onTap: () {
                      // Open the ethics commission link
                    },
                    child: Text(
                      'Ethics Commission',
                      style: TextStyle(
                        color: Colors.blue,
                        decoration: TextDecoration.underline,
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ),
          const SizedBox(height: 24),
          if (performance != null) ...[
            const Text(
              'Performance Metrics',
              style: TextStyle(
                fontSize: 20,
                fontWeight: FontWeight.bold,
              ),
            ),
            const SizedBox(height: 16),
            Card(
              child: Padding(
                padding: const EdgeInsets.all(16.0),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    _buildPerformanceRow(
                      'Transparency Rating',
                      '${performance.transparency.toStringAsFixed(1)} / 100',
                      performance.transparency / 100,
                      Colors.blue,
                    ),
                    _buildPerformanceRow(
                      'Invested Amount',
                      currencyFormat.format(performance.invested * 1000),
                      null,
                      Colors.green,
                    ),
                    _buildPerformanceRow(
                      'Returned Amount',
                      currencyFormat.format(performance.returned * 1000),
                      null,
                      Colors.amber,
                    ),
                    _buildPerformanceRow(
                      'Profit/Loss',
                      currencyFormat.format(performance.profit * 1000),
                      null,
                      performance.profit >= 0 ? Colors.green : Colors.red,
                    ),
                    _buildPerformanceRow(
                      'Quality of Life Improvement',
                      '${performance.qualityOfLifeImprovement.toStringAsFixed(1)} / 100',
                      performance.qualityOfLifeImprovement / 100,
                      Colors.purple,
                    ),
                    _buildPerformanceRow(
                      'Overall Rating',
                      '${performance.averageRating.toStringAsFixed(1)} / 100',
                      performance.averageRating / 100,
                      Colors.teal,
                    ),
                  ],
                ),
              ),
            ),
          ],
        ],
      ),
    );
  }

  Widget _buildPerformanceRow(
    String label,
    String value,
    double? progress,
    Color color,
  ) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 8.0),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text(
                label,
                style: const TextStyle(
                  fontWeight: FontWeight.bold,
                ),
              ),
              Text(
                value,
                style: TextStyle(
                  color: color,
                  fontWeight: FontWeight.bold,
                ),
              ),
            ],
          ),
          if (progress != null) ...[
            const SizedBox(height: 4),
            LinearProgressIndicator(
              value: progress,
              backgroundColor: Colors.grey[300],
              valueColor: AlwaysStoppedAnimation<Color>(color),
            ),
          ],
        ],
      ),
    );
  }

  Widget _buildAssetDeclarationsTab(
    PublicServant publicServant,
    DataProvider dataProvider,
  ) {
    final assetDeclarations = publicServant.assetDeclarations ?? [];
    
    return assetDeclarations.isEmpty
        ? Center(
            child: Column(
              mainAxisAlignment: MainAxisAlignment.center,
              children: const [
                Icon(
                  Icons.info_outline,
                  size: 48,
                  color: Colors.grey,
                ),
                SizedBox(height: 16),
                Text(
                  'No asset declarations available',
                  style: TextStyle(
                    fontSize: 18,
                    color: Colors.grey,
                  ),
                ),
                SizedBox(height: 8),
                Text(
                  'Contribute by submitting information in the next tab',
                  style: TextStyle(
                    fontSize: 14,
                    color: Colors.grey,
                  ),
                ),
              ],
            ),
          )
        : ListView.builder(
            padding: const EdgeInsets.all(16.0),
            itemCount: assetDeclarations.length,
            itemBuilder: (context, index) {
              final declaration = assetDeclarations[index];
              return _buildAssetDeclarationCard(declaration);
            },
          );
  }

  Widget _buildAssetDeclarationCard(AssetDeclaration declaration) {
    return Card(
      margin: const EdgeInsets.only(bottom: 16.0),
      child: Padding(
        padding: const EdgeInsets.all(16.0),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Text(
                  declaration.assetType,
                  style: const TextStyle(
                    fontSize: 18,
                    fontWeight: FontWeight.bold,
                  ),
                ),
                if (declaration.isVerified)
                  const Tooltip(
                    message: 'Verified Information',
                    child: Icon(
                      Icons.verified,
                      color: Colors.green,
                    ),
                  ),
              ],
            ),
            const SizedBox(height: 8),
            Text(
              'Value: ${currencyFormat.format(declaration.assetValue)}',
              style: const TextStyle(
                fontSize: 16,
                fontWeight: FontWeight.bold,
              ),
            ),
            const SizedBox(height: 8),
            Text(
              'Description: ${declaration.assetDescription}',
              style: const TextStyle(fontSize: 16),
            ),
            const SizedBox(height: 8),
            Text(
              'Declaration Date: ${DateFormat('yyyy-MM-dd').format(DateTime.parse(declaration.declarationDate))}',
              style: const TextStyle(fontSize: 14, color: Colors.grey),
            ),
            const SizedBox(height: 8),
            InkWell(
              onTap: () {
                // Open the source URL
              },
              child: Text(
                'Source: ${declaration.sourceUrl}',
                style: const TextStyle(
                  fontSize: 14,
                  color: Colors.blue,
                  decoration: TextDecoration.underline,
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildSubmitInformationTab(
    PublicServant publicServant,
    DataProvider dataProvider,
  ) {
    // Asset type options
    final assetTypes = [
      'Real Estate',
      'Vehicle',
      'Financial Assets',
      'Business Ownership',
      'Valuable Items',
      'Other',
    ];
    
    return SingleChildScrollView(
      padding: const EdgeInsets.all(16.0),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Text(
            'Submit Asset Information',
            style: TextStyle(
              fontSize: 20,
              fontWeight: FontWeight.bold,
            ),
          ),
          const SizedBox(height: 8),
          const Text(
            'Help track government transparency by contributing verifiable information about public servant assets. All submissions are reviewed before being published.',
            style: TextStyle(fontSize: 16),
          ),
          const SizedBox(height: 16),
          Card(
            child: Padding(
              padding: const EdgeInsets.all(16.0),
              child: Form(
                key: _formKey,
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const Text(
                      'Your Information',
                      style: TextStyle(
                        fontSize: 18,
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                    const SizedBox(height: 16),
                    TextFormField(
                      decoration: const InputDecoration(
                        labelText: 'Your Name',
                        border: OutlineInputBorder(),
                      ),
                      validator: (value) {
                        if (value == null || value.isEmpty) {
                          return 'Please enter your name';
                        }
                        return null;
                      },
                      onSaved: (value) {
                        _contributorName = value ?? '';
                      },
                    ),
                    const SizedBox(height: 16),
                    TextFormField(
                      decoration: const InputDecoration(
                        labelText: 'Your Email',
                        border: OutlineInputBorder(),
                      ),
                      validator: (value) {
                        if (value == null || value.isEmpty) {
                          return 'Please enter your email';
                        }
                        if (!value.contains('@')) {
                          return 'Please enter a valid email';
                        }
                        return null;
                      },
                      onSaved: (value) {
                        _contributorEmail = value ?? '';
                      },
                    ),
                    const SizedBox(height: 24),
                    const Text(
                      'Asset Information',
                      style: TextStyle(
                        fontSize: 18,
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                    const SizedBox(height: 16),
                    DropdownButtonFormField<String>(
                      decoration: const InputDecoration(
                        labelText: 'Asset Type',
                        border: OutlineInputBorder(),
                      ),
                      value: _assetType,
                      items: assetTypes.map((type) {
                        return DropdownMenuItem<String>(
                          value: type,
                          child: Text(type),
                        );
                      }).toList(),
                      onChanged: (value) {
                        setState(() {
                          _assetType = value ?? 'Real Estate';
                        });
                      },
                      validator: (value) {
                        if (value == null || value.isEmpty) {
                          return 'Please select an asset type';
                        }
                        return null;
                      },
                    ),
                    const SizedBox(height: 16),
                    TextFormField(
                      decoration: const InputDecoration(
                        labelText: 'Asset Value (€)',
                        border: OutlineInputBorder(),
                      ),
                      keyboardType: TextInputType.number,
                      validator: (value) {
                        if (value == null || value.isEmpty) {
                          return 'Please enter the asset value';
                        }
                        if (double.tryParse(value) == null) {
                          return 'Please enter a valid number';
                        }
                        return null;
                      },
                      onSaved: (value) {
                        _assetValue = double.tryParse(value ?? '0') ?? 0;
                      },
                    ),
                    const SizedBox(height: 16),
                    TextFormField(
                      decoration: const InputDecoration(
                        labelText: 'Asset Description',
                        border: OutlineInputBorder(),
                      ),
                      maxLines: 3,
                      validator: (value) {
                        if (value == null || value.isEmpty) {
                          return 'Please enter a description';
                        }
                        return null;
                      },
                      onSaved: (value) {
                        _assetDescription = value ?? '';
                      },
                    ),
                    const SizedBox(height: 16),
                    TextFormField(
                      decoration: const InputDecoration(
                        labelText: 'Source URL (verification link)',
                        border: OutlineInputBorder(),
                      ),
                      validator: (value) {
                        if (value == null || value.isEmpty) {
                          return 'Please enter a source URL';
                        }
                        if (!value.startsWith('http')) {
                          return 'Please enter a valid URL';
                        }
                        return null;
                      },
                      onSaved: (value) {
                        _sourceUrl = value ?? '';
                      },
                    ),
                    const SizedBox(height: 24),
                    SizedBox(
                      width: double.infinity,
                      child: ElevatedButton(
                        onPressed: () {
                          if (_formKey.currentState!.validate()) {
                            _formKey.currentState!.save();
                            _submitContribution(publicServant, dataProvider);
                          }
                        },
                        style: ElevatedButton.styleFrom(
                          padding: const EdgeInsets.symmetric(vertical: 16.0),
                        ),
                        child: const Text(
                          'Submit Information',
                          style: TextStyle(fontSize: 16),
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }

  void _submitContribution(PublicServant publicServant, DataProvider dataProvider) {
    final contribution = UserContribution(
      id: DateTime.now().millisecondsSinceEpoch,
      publicServantId: publicServant.id,
      contributorName: _contributorName,
      contributorEmail: _contributorEmail,
      assetType: _assetType,
      assetValue: _assetValue,
      assetDescription: _assetDescription,
      sourceUrl: _sourceUrl,
      submissionDate: DateTime.now().toIso8601String(),
    );
    
    dataProvider.submitUserContribution(contribution).then((_) {
      // Reset form
      _formKey.currentState!.reset();
      
      // Show success message
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Information submitted successfully!'),
          backgroundColor: Colors.green,
        ),
      );
      
      // Switch to the pending submissions tab
      _tabController.animateTo(3);
    }).catchError((error) {
      // Show error message
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text('Error submitting information: $error'),
          backgroundColor: Colors.red,
        ),
      );
    });
  }

  Widget _buildPendingSubmissionsTab(
    PublicServant publicServant,
    DataProvider dataProvider,
  ) {
    final pendingContributions = publicServant.pendingContributions ?? [];
    
    return pendingContributions.isEmpty
        ? Center(
            child: Column(
              mainAxisAlignment: MainAxisAlignment.center,
              children: const [
                Icon(
                  Icons.check_circle_outline,
                  size: 48,
                  color: Colors.grey,
                ),
                SizedBox(height: 16),
                Text(
                  'No pending submissions',
                  style: TextStyle(
                    fontSize: 18,
                    color: Colors.grey,
                  ),
                ),
                SizedBox(height: 8),
                Text(
                  'Any information you submit will appear here while awaiting review',
                  style: TextStyle(
                    fontSize: 14,
                    color: Colors.grey,
                  ),
                ),
              ],
            ),
          )
        : ListView.builder(
            padding: const EdgeInsets.all(16.0),
            itemCount: pendingContributions.length,
            itemBuilder: (context, index) {
              final contribution = pendingContributions[index];
              return _buildPendingContributionCard(contribution);
            },
          );
  }

  Widget _buildPendingContributionCard(UserContribution contribution) {
    return Card(
      margin: const EdgeInsets.only(bottom: 16.0),
      child: Padding(
        padding: const EdgeInsets.all(16.0),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Text(
                  contribution.assetType,
                  style: const TextStyle(
                    fontSize: 18,
                    fontWeight: FontWeight.bold,
                  ),
                ),
                Chip(
                  label: const Text('Pending Review'),
                  backgroundColor: Colors.amber[100],
                  labelStyle: TextStyle(color: Colors.amber[800]),
                ),
              ],
            ),
            const SizedBox(height: 8),
            Text(
              'Value: ${currencyFormat.format(contribution.assetValue)}',
              style: const TextStyle(
                fontSize: 16,
                fontWeight: FontWeight.bold,
              ),
            ),
            const SizedBox(height: 8),
            Text(
              'Description: ${contribution.assetDescription}',
              style: const TextStyle(fontSize: 16),
            ),
            const SizedBox(height: 8),
            Text(
              'Submitted: ${DateFormat('yyyy-MM-dd').format(DateTime.parse(contribution.submissionDate))}',
              style: const TextStyle(fontSize: 14, color: Colors.grey),
            ),
            const SizedBox(height: 8),
            InkWell(
              onTap: () {
                // Open the source URL
              },
              child: Text(
                'Source: ${contribution.sourceUrl}',
                style: const TextStyle(
                  fontSize: 14,
                  color: Colors.blue,
                  decoration: TextDecoration.underline,
                ),
              ),
            ),
            const SizedBox(height: 8),
            Text(
              'Submitted by: ${contribution.contributorName}',
              style: const TextStyle(fontSize: 14, fontStyle: FontStyle.italic),
            ),
          ],
        ),
      ),
    );
  }
} 