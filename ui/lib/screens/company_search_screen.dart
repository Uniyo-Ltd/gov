import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../providers/data_provider.dart';
import '../widgets/app_scaffold.dart';

class CompanySearchScreen extends StatefulWidget {
  static const routeName = '/company-search';
  
  const CompanySearchScreen({Key? key}) : super(key: key);

  @override
  _CompanySearchScreenState createState() => _CompanySearchScreenState();
}

class _CompanySearchScreenState extends State<CompanySearchScreen> {
  String _searchQuery = '';
  String _selectedSearchType = 'Company Name';
  List<Map<String, dynamic>> _searchResults = [];
  bool _isSearching = false;

  final List<String> _searchTypes = [
    'Company Name',
    'Shareholder',
    'Director',
    'Industry Sector',
    'Government Contracts',
  ];

  @override
  Widget build(BuildContext context) {
    return AppScaffold(
      title: 'Company Search',
      body: Column(
        children: [
          _buildHeader(context),
          _buildSearchSection(context),
          Expanded(
            child: _isSearching
                ? const Center(child: CircularProgressIndicator())
                : _buildSearchResults(context),
          ),
        ],
      ),
    );
  }

  Widget _buildHeader(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: Theme.of(context).colorScheme.surface,
        borderRadius: const BorderRadius.only(
          bottomLeft: Radius.circular(16),
          bottomRight: Radius.circular(16),
        ),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withOpacity(0.1),
            blurRadius: 4,
            offset: const Offset(0, 2),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            'Lithuania Company Registry',
            style: Theme.of(context).textTheme.headlineMedium?.copyWith(
                  fontWeight: FontWeight.bold,
                  color: Theme.of(context).colorScheme.primary,
                ),
          ),
          const SizedBox(height: 8),
          Text(
            'Find companies, their shareholders, directors, and government contracts',
            style: Theme.of(context).textTheme.bodyLarge,
          ),
        ],
      ),
    );
  }

  Widget _buildSearchSection(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.all(16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          DropdownButtonFormField<String>(
            decoration: InputDecoration(
              labelText: 'Search by',
              border: OutlineInputBorder(
                borderRadius: BorderRadius.circular(8),
              ),
              filled: true,
            ),
            value: _selectedSearchType,
            items: _searchTypes.map((type) {
              return DropdownMenuItem<String>(
                value: type,
                child: Text(type),
              );
            }).toList(),
            onChanged: (value) {
              if (value != null) {
                setState(() {
                  _selectedSearchType = value;
                });
              }
            },
          ),
          const SizedBox(height: 16),
          Row(
            children: [
              Expanded(
                child: TextField(
                  decoration: InputDecoration(
                    hintText: 'Enter search term...',
                    prefixIcon: const Icon(Icons.search),
                    border: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(8),
                    ),
                    filled: true,
                  ),
                  onChanged: (value) {
                    setState(() {
                      _searchQuery = value;
                    });
                  },
                ),
              ),
              const SizedBox(width: 16),
              ElevatedButton(
                onPressed: _searchQuery.isEmpty ? null : _performSearch,
                style: ElevatedButton.styleFrom(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 16,
                    vertical: 16,
                  ),
                  backgroundColor: Theme.of(context).colorScheme.primary,
                  foregroundColor: Theme.of(context).colorScheme.onPrimary,
                ),
                child: const Text('Search'),
              ),
            ],
          ),
        ],
      ),
    );
  }

  Widget _buildSearchResults(BuildContext context) {
    if (_searchResults.isEmpty && _searchQuery.isNotEmpty) {
      return Center(
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Icon(
              Icons.search_off,
              size: 64,
              color: Theme.of(context).colorScheme.primary.withOpacity(0.5),
            ),
            const SizedBox(height: 16),
            Text(
              'No results found for "$_searchQuery"',
              style: Theme.of(context).textTheme.titleMedium,
              textAlign: TextAlign.center,
            ),
            const SizedBox(height: 8),
            Text(
              'Try a different search term or category',
              style: Theme.of(context).textTheme.bodyMedium,
              textAlign: TextAlign.center,
            ),
          ],
        ),
      );
    }

    if (_searchResults.isEmpty) {
      return Center(
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Icon(
              Icons.business,
              size: 64,
              color: Theme.of(context).colorScheme.primary.withOpacity(0.5),
            ),
            const SizedBox(height: 16),
            Text(
              'Search for Lithuanian companies',
              style: Theme.of(context).textTheme.titleMedium,
              textAlign: TextAlign.center,
            ),
            const SizedBox(height: 8),
            Text(
              'Find information about companies, shareholders, and contracts',
              style: Theme.of(context).textTheme.bodyMedium,
              textAlign: TextAlign.center,
            ),
          ],
        ),
      );
    }

    return ListView.builder(
      padding: const EdgeInsets.all(16),
      itemCount: _searchResults.length,
      itemBuilder: (context, index) {
        final company = _searchResults[index];
        return Card(
          margin: const EdgeInsets.only(bottom: 16),
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            company['name'] ?? 'Unknown Company',
                            style: Theme.of(context).textTheme.titleMedium?.copyWith(
                              fontWeight: FontWeight.bold,
                            ),
                          ),
                          const SizedBox(height: 4),
                          Text(
                            company['sector'] ?? 'Unknown Sector',
                            style: Theme.of(context).textTheme.bodyMedium,
                          ),
                        ],
                      ),
                    ),
                    _buildCorruptionRiskBadge(context, company['corruptionRisk'] ?? 0),
                  ],
                ),
                const Divider(height: 24),
                if (company['shareholders'] != null) ...[
                  Text(
                    'Key Shareholders:',
                    style: Theme.of(context).textTheme.titleSmall?.copyWith(
                      fontWeight: FontWeight.bold,
                    ),
                  ),
                  const SizedBox(height: 8),
                  ...List.generate(
                    (company['shareholders'] as List).length,
                    (i) => Padding(
                      padding: const EdgeInsets.only(bottom: 4),
                      child: Row(
                        children: [
                          const Icon(Icons.person, size: 16),
                          const SizedBox(width: 8),
                          Expanded(
                            child: Text(company['shareholders'][i]['name']),
                          ),
                          Text(
                            '${company['shareholders'][i]['percentage']}%',
                            style: const TextStyle(fontWeight: FontWeight.bold),
                          ),
                        ],
                      ),
                    ),
                  ),
                  const SizedBox(height: 8),
                ],
                if (company['governmentContracts'] != null) ...[
                  Text(
                    'Government Contracts:',
                    style: Theme.of(context).textTheme.titleSmall?.copyWith(
                      fontWeight: FontWeight.bold,
                    ),
                  ),
                  const SizedBox(height: 8),
                  ...List.generate(
                    (company['governmentContracts'] as List).length,
                    (i) => Padding(
                      padding: const EdgeInsets.only(bottom: 4),
                      child: Row(
                        children: [
                          const Icon(Icons.description, size: 16),
                          const SizedBox(width: 8),
                          Expanded(
                            child: Text(company['governmentContracts'][i]['description']),
                          ),
                          Text(
                            '€${company['governmentContracts'][i]['value']}',
                            style: const TextStyle(fontWeight: FontWeight.bold),
                          ),
                        ],
                      ),
                    ),
                  ),
                ],
                const SizedBox(height: 16),
                OutlinedButton(
                  onPressed: () {
                    // Navigate to detailed company info
                  },
                  child: const Text('View Details'),
                ),
              ],
            ),
          ),
        );
      },
    );
  }

  Widget _buildCorruptionRiskBadge(BuildContext context, double risk) {
    Color color;
    String label;

    if (risk < 0.3) {
      color = Colors.green;
      label = 'Low Risk';
    } else if (risk < 0.7) {
      color = Colors.orange;
      label = 'Medium Risk';
    } else {
      color = Colors.red;
      label = 'High Risk';
    }

    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
      decoration: BoxDecoration(
        color: color.withOpacity(0.2),
        border: Border.all(color: color),
        borderRadius: BorderRadius.circular(4),
      ),
      child: Text(
        label,
        style: TextStyle(
          color: color,
          fontWeight: FontWeight.bold,
          fontSize: 12,
        ),
      ),
    );
  }

  void _performSearch() async {
    setState(() {
      _isSearching = true;
    });

    // In a real app, this would use the DataProvider to fetch data
    // For now, we'll simulate a search with mock data
    await Future.delayed(const Duration(milliseconds: 800));

    // Mock results based on search type and query
    if (_searchQuery.toLowerCase().contains('energy') || 
        _searchQuery.toLowerCase().contains('power')) {
      _searchResults = _getMockEnergyCompanies();
    } else if (_searchQuery.toLowerCase().contains('transport')) {
      _searchResults = _getMockTransportCompanies();
    } else if (_searchQuery.toLowerCase().contains('smith') || 
              _searchQuery.toLowerCase().contains('john')) {
      _searchResults = _getMockCompaniesByPerson();
    } else {
      // Generate some generic results
      _searchResults = _searchQuery.isEmpty 
          ? [] 
          : _getMockGenericCompanies();
    }

    setState(() {
      _isSearching = false;
    });
  }

  List<Map<String, dynamic>> _getMockEnergyCompanies() {
    return [
      {
        'name': 'Ignitis Group',
        'sector': 'Energy',
        'corruptionRisk': 0.3,
        'shareholders': [
          {'name': 'Republic of Lithuania', 'percentage': 73.08},
          {'name': 'Private investors', 'percentage': 26.92},
        ],
        'governmentContracts': [
          {'description': 'Power grid maintenance', 'value': '45,000,000'},
          {'description': 'Renewable energy development', 'value': '78,000,000'},
        ],
      },
      {
        'name': 'Litgrid AB',
        'sector': 'Energy Transmission',
        'corruptionRisk': 0.4,
        'shareholders': [
          {'name': 'EPSO-G UAB', 'percentage': 97.5},
          {'name': 'Minor shareholders', 'percentage': 2.5},
        ],
        'governmentContracts': [
          {'description': 'Transmission line restoration', 'value': '23,000,000'},
        ],
      },
      {
        'name': 'Achema AB',
        'sector': 'Fertilizers & Energy',
        'corruptionRisk': 0.5,
        'shareholders': [
          {'name': 'Achema Group', 'percentage': 100},
        ],
        'governmentContracts': [
          {'description': 'Gas supply contract', 'value': '15,000,000'},
        ],
      },
    ];
  }

  List<Map<String, dynamic>> _getMockTransportCompanies() {
    return [
      {
        'name': 'Lietuvos Geležinkeliai',
        'sector': 'Railway Transport',
        'corruptionRisk': 0.6,
        'shareholders': [
          {'name': 'Republic of Lithuania', 'percentage': 100},
        ],
        'governmentContracts': [
          {'description': 'Rail infrastructure renovation', 'value': '120,000,000'},
          {'description': 'New train purchase', 'value': '68,000,000'},
        ],
      },
      {
        'name': 'Klaipėdos Nafta',
        'sector': 'Oil & Gas Transport',
        'corruptionRisk': 0.4,
        'shareholders': [
          {'name': 'Republic of Lithuania', 'percentage': 72.32},
          {'name': 'Private investors', 'percentage': 27.68},
        ],
        'governmentContracts': [
          {'description': 'LNG terminal operations', 'value': '35,000,000'},
        ],
      },
    ];
  }

  List<Map<String, dynamic>> _getMockCompaniesByPerson() {
    return [
      {
        'name': 'Smith Investments UAB',
        'sector': 'Real Estate',
        'corruptionRisk': 0.7,
        'shareholders': [
          {'name': 'John Smith', 'percentage': 85},
          {'name': 'Mary Smith', 'percentage': 15},
        ],
        'governmentContracts': [
          {'description': 'Government office renovation', 'value': '12,000,000'},
        ],
      },
      {
        'name': 'SmithTech Solutions',
        'sector': 'Information Technology',
        'corruptionRisk': 0.2,
        'shareholders': [
          {'name': 'John Smith', 'percentage': 51},
          {'name': 'Tech Ventures Ltd', 'percentage': 49},
        ],
        'governmentContracts': [
          {'description': 'Ministry of Finance IT systems', 'value': '8,000,000'},
        ],
      },
    ];
  }

  List<Map<String, dynamic>> _getMockGenericCompanies() {
    return [
      {
        'name': 'Baltic Builders UAB',
        'sector': 'Construction',
        'corruptionRisk': 0.8,
        'shareholders': [
          {'name': 'Petras Kazlauskas', 'percentage': 60},
          {'name': 'Offshore Holdings Ltd.', 'percentage': 40},
        ],
        'governmentContracts': [
          {'description': 'Highway renovation project', 'value': '56,000,000'},
          {'description': 'School construction', 'value': '22,000,000'},
        ],
      },
      {
        'name': 'Vilnius Medical Solutions',
        'sector': 'Healthcare',
        'corruptionRisk': 0.3,
        'shareholders': [
          {'name': 'Medical Ventures AS', 'percentage': 75},
          {'name': 'Jonas Petrauskas', 'percentage': 25},
        ],
        'governmentContracts': [
          {'description': 'Hospital equipment supply', 'value': '18,000,000'},
        ],
      },
      {
        'name': 'LitSoft Technologies',
        'sector': 'Information Technology',
        'corruptionRisk': 0.2,
        'shareholders': [
          {'name': 'Tech Holding UAB', 'percentage': 65},
          {'name': 'Employee Trust', 'percentage': 35},
        ],
        'governmentContracts': [
          {'description': 'E-government portal development', 'value': '4,800,000'},
        ],
      },
    ];
  }
} 