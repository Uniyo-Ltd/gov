import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../providers/data_provider.dart';
import '../models/corruption_case.dart';
import '../widgets/corruption_card.dart';
import '../screens/corruption_detail_screen.dart';

class CorruptionListScreen extends StatefulWidget {
  const CorruptionListScreen({super.key});

  @override
  State<CorruptionListScreen> createState() => _CorruptionListScreenState();
}

class _CorruptionListScreenState extends State<CorruptionListScreen> {
  final _searchController = TextEditingController();
  final _formKey = GlobalKey<FormState>();
  
  String _searchTerm = '';
  double? _minAmount;
  double? _maxAmount;
  String? _selectedParty;
  
  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }
  
  @override
  Widget build(BuildContext context) {
    final dataProvider = Provider.of<DataProvider>(context);
    final corruptionCases = dataProvider.corruptionCases;
    final parties = dataProvider.mps.map((mp) => mp.party).toSet().toList();
    
    return Scaffold(
      appBar: AppBar(
        // title: const Text('Corruption Cases'),
        actions: [
          IconButton(
            icon: const Icon(Icons.filter_alt),
            onPressed: () => _showFilterDialog(context, parties),
          ),
        ],
      ),
      body: RefreshIndicator(
        onRefresh: () async {
          await dataProvider.refreshData();
        },
        child: Column(
          children: [
            // Search bar
            Padding(
              padding: const EdgeInsets.all(16),
              child: TextField(
                controller: _searchController,
                decoration: InputDecoration(
                  hintText: 'Search corruption cases',
                  prefixIcon: const Icon(Icons.search),
                  suffixIcon: _searchTerm.isNotEmpty
                      ? IconButton(
                          icon: const Icon(Icons.clear),
                          onPressed: () {
                            setState(() {
                              _searchController.clear();
                              _searchTerm = '';
                            });
                          },
                        )
                      : null,
                  border: OutlineInputBorder(
                    borderRadius: BorderRadius.circular(12),
                  ),
                ),
                onChanged: (value) {
                  setState(() {
                    _searchTerm = value;
                  });
                },
              ),
            ),
            
            // Filter chips
            if (_minAmount != null || _maxAmount != null || _selectedParty != null)
              SingleChildScrollView(
                scrollDirection: Axis.horizontal,
                padding: const EdgeInsets.symmetric(horizontal: 16),
                child: Row(
                  children: [
                    if (_minAmount != null)
                      _buildFilterChip(
                        'Min: €${_minAmount!.toStringAsFixed(0)}',
                        () {
                          setState(() {
                            _minAmount = null;
                          });
                        },
                      ),
                    if (_maxAmount != null)
                      _buildFilterChip(
                        'Max: €${_maxAmount!.toStringAsFixed(0)}',
                        () {
                          setState(() {
                            _maxAmount = null;
                          });
                        },
                      ),
                    if (_selectedParty != null)
                      _buildFilterChip(
                        'Party: $_selectedParty',
                        () {
                          setState(() {
                            _selectedParty = null;
                          });
                        },
                      ),
                  ],
                ),
              ),
            
            if (dataProvider.isLoading)
              const Expanded(
                child: Center(
                  child: CircularProgressIndicator(),
                ),
              )
            else
              Expanded(
                child: _buildCorruptionList(corruptionCases),
              ),
          ],
        ),
      ),
    );
  }
  
  Widget _buildFilterChip(String label, VoidCallback onRemove) {
    return Padding(
      padding: const EdgeInsets.only(right: 8),
      child: Chip(
        label: Text(label),
        deleteIcon: const Icon(Icons.close, size: 16),
        onDeleted: onRemove,
      ),
    );
  }
  
  Widget _buildCorruptionList(List<CorruptionCase> cases) {
    // Apply filters
    List<CorruptionCase> filtered = cases;
    
    if (_searchTerm.isNotEmpty) {
      filtered = filtered.where((caseItem) =>
          caseItem.title.toLowerCase().contains(_searchTerm.toLowerCase()) ||
          caseItem.description.toLowerCase().contains(_searchTerm.toLowerCase())).toList();
    }
    
    if (_minAmount != null) {
      filtered = filtered.where((caseItem) => caseItem.amount >= _minAmount!).toList();
    }
    
    if (_maxAmount != null) {
      filtered = filtered.where((caseItem) => caseItem.amount <= _maxAmount!).toList();
    }
    
    if (_selectedParty != null) {
      final dataProvider = Provider.of<DataProvider>(context, listen: false);
      final mpIds = dataProvider.mps
          .where((mp) => mp.party == _selectedParty)
          .map((mp) => mp.id)
          .toSet();
      
      filtered = filtered.where((caseItem) => mpIds.contains(caseItem.mpId)).toList();
    }
    
    if (filtered.isEmpty) {
      return const Center(
        child: Text(
          'No corruption cases match your filters.',
          style: TextStyle(fontSize: 16),
        ),
      );
    }
    
    return ListView.builder(
      padding: const EdgeInsets.only(bottom: 16),
      itemCount: filtered.length,
      itemBuilder: (context, index) {
        final caseItem = filtered[index];
        return Padding(
          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
          child: CorruptionCard(
            corruptionCase: caseItem,
            onTap: () {
              Navigator.push(
                context,
                MaterialPageRoute(
                  builder: (context) => CorruptionDetailScreen(
                    corruptionCase: caseItem,
                  ),
                ),
              );
            },
          ),
        );
      },
    );
  }
  
  void _showFilterDialog(BuildContext context, List<String> parties) {
    showDialog(
      context: context,
      builder: (context) {
        double? tempMinAmount = _minAmount;
        double? tempMaxAmount = _maxAmount;
        String? tempSelectedParty = _selectedParty;
        
        return AlertDialog(
          title: const Text('Filter Corruption Cases'),
          content: Form(
            key: _formKey,
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                // Min amount
                TextFormField(
                  initialValue: tempMinAmount?.toString() ?? '',
                  decoration: const InputDecoration(
                    labelText: 'Minimum Amount (€)',
                  ),
                  keyboardType: TextInputType.number,
                  onChanged: (value) {
                    if (value.isEmpty) {
                      tempMinAmount = null;
                    } else {
                      tempMinAmount = double.tryParse(value);
                    }
                  },
                  validator: (value) {
                    if (value != null && value.isNotEmpty) {
                      final amount = double.tryParse(value);
                      if (amount == null) {
                        return 'Please enter a valid amount';
                      }
                      if (tempMaxAmount != null && amount > tempMaxAmount!) {
                        return 'Min amount must be less than max amount';
                      }
                    }
                    return null;
                  },
                ),
                
                const SizedBox(height: 16),
                
                // Max amount
                TextFormField(
                  initialValue: tempMaxAmount?.toString() ?? '',
                  decoration: const InputDecoration(
                    labelText: 'Maximum Amount (€)',
                  ),
                  keyboardType: TextInputType.number,
                  onChanged: (value) {
                    if (value.isEmpty) {
                      tempMaxAmount = null;
                    } else {
                      tempMaxAmount = double.tryParse(value);
                    }
                  },
                  validator: (value) {
                    if (value != null && value.isNotEmpty) {
                      final amount = double.tryParse(value);
                      if (amount == null) {
                        return 'Please enter a valid amount';
                      }
                    }
                    return null;
                  },
                ),
                
                const SizedBox(height: 16),
                
                // Party dropdown
                DropdownButtonFormField<String>(
                  value: tempSelectedParty,
                  decoration: const InputDecoration(
                    labelText: 'Political Party',
                  ),
                  items: [
                    const DropdownMenuItem<String>(
                      value: null,
                      child: Text('Any party'),
                    ),
                    ...parties.map((party) => DropdownMenuItem<String>(
                      value: party,
                      child: Text(party),
                    )),
                  ],
                  onChanged: (value) {
                    tempSelectedParty = value;
                  },
                ),
              ],
            ),
          ),
          actions: [
            TextButton(
              onPressed: () {
                Navigator.pop(context);
              },
              child: const Text('Cancel'),
            ),
            TextButton(
              onPressed: () {
                if (_formKey.currentState?.validate() ?? false) {
                  setState(() {
                    _minAmount = tempMinAmount;
                    _maxAmount = tempMaxAmount;
                    _selectedParty = tempSelectedParty;
                  });
                  Navigator.pop(context);
                }
              },
              child: const Text('Apply'),
            ),
          ],
        );
      },
    );
  }
} 