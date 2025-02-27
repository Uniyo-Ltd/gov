import 'package:flutter/material.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:provider/provider.dart';
import '../models/mp.dart';
import '../providers/data_provider.dart';
import '../widgets/mp_profile_card.dart';

class MPListScreen extends StatefulWidget {
  const MPListScreen({Key? key}) : super(key: key);

  @override
  State<MPListScreen> createState() => _MPListScreenState();
}

class _MPListScreenState extends State<MPListScreen> {
  String _searchQuery = '';
  String? _selectedParty;
  
  @override
  Widget build(BuildContext context) {
    final dataProvider = Provider.of<DataProvider>(context);
    final theme = Theme.of(context);
    
    // Get all MPs
    List<MP> mps = dataProvider.mps;
    
    // Get unique parties for filter
    final parties = <String>{};
    for (final mp in mps) {
      parties.add(mp.party);
    }
    
    // Apply filters
    if (_searchQuery.isNotEmpty) {
      mps = mps.where((mp) => 
        mp.name.toLowerCase().contains(_searchQuery.toLowerCase())).toList();
    }
    
    if (_selectedParty != null) {
      mps = mps.where((mp) => mp.party == _selectedParty).toList();
    }
    
    return Scaffold(
      body: Column(
        children: [
          // Search and filter
          Padding(
            padding: const EdgeInsets.all(16.0),
            child: Column(
              children: [
                // Search bar
                TextField(
                  decoration: const InputDecoration(
                    hintText: 'Search Members of Parliament',
                    prefixIcon: Icon(Icons.search),
                    border: OutlineInputBorder(),
                  ),
                  onChanged: (value) {
                    setState(() {
                      _searchQuery = value;
                    });
                  },
                ),
                
                const SizedBox(height: 16),
                
                // Party filter
                Row(
                  children: [
                    Text(
                      'Filter by party:',
                      style: theme.textTheme.titleSmall,
                    ),
                    const SizedBox(width: 16),
                    Expanded(
                      child: DropdownButton<String?>(
                        isExpanded: true,
                        value: _selectedParty,
                        hint: const Text('All Parties'),
                        items: [
                          const DropdownMenuItem<String?>(
                            value: null,
                            child: Text('All Parties'),
                          ),
                          ...parties.map((party) => DropdownMenuItem<String>(
                            value: party,
                            child: Text(party),
                          )).toList(),
                        ],
                        onChanged: (value) {
                          setState(() {
                            _selectedParty = value;
                          });
                        },
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),
          
          // Results count
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16.0),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Text(
                  'Found ${mps.length} MPs',
                  style: theme.textTheme.titleMedium,
                ),
                TextButton.icon(
                  onPressed: () {
                    setState(() {
                      _searchQuery = '';
                      _selectedParty = null;
                    });
                  },
                  icon: const Icon(Icons.clear),
                  label: const Text('Clear Filters'),
                ),
              ],
            ),
          ),
          
          // Grid of MP cards
          Expanded(
            child: GridView.builder(
              padding: const EdgeInsets.all(16.0),
              gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
                crossAxisCount: 2,
                childAspectRatio: 0.75,
                crossAxisSpacing: 16,
                mainAxisSpacing: 16,
              ),
              itemCount: mps.length,
              itemBuilder: (context, index) {
                final mp = mps[index];
                return MPProfileCard(
                  mp: mp,
                  onTap: () {
                    // Navigate to MP details
                  },
                ).animate().fadeIn(delay: (50 * index).ms, duration: 300.ms);
              },
            ),
          ),
        ],
      ),
    );
  }
} 