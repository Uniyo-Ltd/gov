import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'dart:math' as math;
import '../providers/data_provider.dart';
import '../widgets/mp_profile_card.dart';
import '../models/mp.dart';
import '../screens/mp_detail_screen.dart';

class MPListScreen extends StatefulWidget {
  const MPListScreen({Key? key}) : super(key: key);

  @override
  _MPListScreenState createState() => _MPListScreenState();
}

class _MPListScreenState extends State<MPListScreen> with TickerProviderStateMixin {
  String _searchQuery = '';
  String _selectedParty = 'All Parties';
  SortOption _sortOption = SortOption.performance;
  bool _isCompactView = true;
  late TabController _tabController;
  int _currentPartyIndex = 0;

  @override
  void initState() {
    super.initState();
    _tabController = TabController(length: 7, vsync: this);
    _tabController.addListener(_handleTabSelection);
  }

  @override
  void dispose() {
    _tabController.removeListener(_handleTabSelection);
    _tabController.dispose();
    super.dispose();
  }

  void _handleTabSelection() {
    if (_tabController.indexIsChanging) {
      setState(() {
        _currentPartyIndex = _tabController.index;
      });
    }
  }

  List<MP> _filterMPs(List<MP> mps) {
    return mps.where((mp) {
      // Apply search filter
      final nameMatches = mp.name.toLowerCase().contains(_searchQuery.toLowerCase());
      
      // Apply party filter if selected
      final partyMatches = _selectedParty == 'All Parties' || _selectedParty == mp.party;
      
      return nameMatches && partyMatches;
    }).toList();
  }

  Map<String, List<MP>> _groupMPsByParty(List<MP> mps) {
    final Map<String, List<MP>> grouped = {};
    
    for (final mp in mps) {
      if (!grouped.containsKey(mp.party)) {
        grouped[mp.party] = [];
      }
      grouped[mp.party]!.add(mp);
    }
    
    return grouped;
  }

  @override
  Widget build(BuildContext context) {
    final dataProvider = Provider.of<DataProvider>(context);
    final allMPs = dataProvider.mps;
    final filteredMPs = _filterMPs(allMPs);
    final mpsByParty = _groupMPsByParty(filteredMPs);
    final parties = mpsByParty.keys.toList();
    
    // Make sure tab controller has correct length
    if (_tabController.length != parties.length + 1) {
      _tabController.dispose();
      _tabController = TabController(
        length: parties.length + 1, 
        vsync: this,
        initialIndex: _currentPartyIndex < parties.length + 1 ? _currentPartyIndex : 0
      );
      _tabController.addListener(_handleTabSelection);
    }

    // Sort MPs based on selected sort option
    _sortMPs(filteredMPs);

    return Scaffold(
      appBar: AppBar(
        title: const Text('Members of Parliament'),
        actions: [
          IconButton(
            icon: const Icon(Icons.info_outline),
            onPressed: () {
              _showInfoDialog(context);
            },
          ),
        ],
      ),
      body: Column(
        children: [
          Padding(
            padding: const EdgeInsets.all(16.0),
            child: Column(
              children: [
                TextField(
                  decoration: const InputDecoration(
                    labelText: 'Search MPs',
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
                Row(
                  children: [
                    Expanded(
                      child: _buildPartyDropdown(dataProvider),
                    ),
                    const SizedBox(width: 16),
                    Expanded(
                      child: _buildSortOptionDropdown(),
                    ),
                  ],
                ),
              ],
            ),
          ),
          Expanded(
            child: filteredMPs.isEmpty
                ? const Center(
                    child: Text(
                      'No MPs match your search criteria',
                      style: TextStyle(fontSize: 16),
                    ),
                  )
                : ListView.builder(
                    padding: const EdgeInsets.all(16.0),
                    itemCount: filteredMPs.length,
                    itemBuilder: (context, index) {
                      final mp = filteredMPs[index];
                      return Padding(
                        padding: const EdgeInsets.only(bottom: 16.0),
                        child: MPProfileCard(
                          mp: mp,
                          onTap: () {
                            Navigator.push(
                              context,
                              MaterialPageRoute(
                                builder: (context) => MPDetailScreen(mpId: mp.id),
                              ),
                            );
                          },
                        ),
                      );
                    },
                  ),
          ),
        ],
      ),
    );
  }

  Widget _buildPartyDropdown(DataProvider dataProvider) {
    List<String> parties = ['All Parties', ...dataProvider.getUniqueParties()];

    return DropdownButtonFormField<String>(
      decoration: const InputDecoration(
        labelText: 'Party',
        border: OutlineInputBorder(),
      ),
      value: _selectedParty,
      items: parties.map((party) {
        return DropdownMenuItem(
          value: party,
          child: Text(
            party,
            overflow: TextOverflow.ellipsis,
          ),
        );
      }).toList(),
      onChanged: (value) {
        if (value != null) {
          setState(() {
            _selectedParty = value;
          });
        }
      },
    );
  }

  Widget _buildSortOptionDropdown() {
    return DropdownButtonFormField<SortOption>(
      decoration: const InputDecoration(
        labelText: 'Sort By',
        border: OutlineInputBorder(),
      ),
      value: _sortOption,
      items: SortOption.values.map((option) {
        return DropdownMenuItem(
          value: option,
          child: Text(
            _getSortOptionLabel(option),
            overflow: TextOverflow.ellipsis,
          ),
        );
      }).toList(),
      onChanged: (value) {
        if (value != null) {
          setState(() {
            _sortOption = value;
          });
        }
      },
    );
  }

  String _getSortOptionLabel(SortOption option) {
    switch (option) {
      case SortOption.name:
        return 'Name';
      case SortOption.party:
        return 'Party';
      case SortOption.performance:
        return 'Performance Rating';
      case SortOption.transparency:
        return 'Transparency';
      case SortOption.invested:
        return 'Amount Invested';
      case SortOption.profit:
        return 'Profit Generated';
      case SortOption.qualityOfLife:
        return 'Quality of Life Impact';
    }
  }

  void _sortMPs(List<MP> mps) {
    switch (_sortOption) {
      case SortOption.name:
        mps.sort((a, b) => a.name.compareTo(b.name));
        break;
      case SortOption.party:
        mps.sort((a, b) => a.party.compareTo(b.party));
        break;
      case SortOption.performance:
        mps.sort((a, b) {
          final aRating = a.performance?.averageRating ?? 0;
          final bRating = b.performance?.averageRating ?? 0;
          return bRating.compareTo(aRating); // Descending order (highest first)
        });
        break;
      case SortOption.transparency:
        mps.sort((a, b) {
          final aTransparency = a.performance?.transparency ?? 0;
          final bTransparency = b.performance?.transparency ?? 0;
          return bTransparency.compareTo(aTransparency); // Descending order
        });
        break;
      case SortOption.invested:
        mps.sort((a, b) {
          final aInvested = a.performance?.invested ?? 0;
          final bInvested = b.performance?.invested ?? 0;
          return bInvested.compareTo(aInvested); // Descending order
        });
        break;
      case SortOption.profit:
        mps.sort((a, b) {
          final aProfit = a.performance?.profit ?? 0;
          final bProfit = b.performance?.profit ?? 0;
          return bProfit.compareTo(aProfit); // Descending order
        });
        break;
      case SortOption.qualityOfLife:
        mps.sort((a, b) {
          final aQol = a.performance?.qualityOfLifeImprovement ?? 0;
          final bQol = b.performance?.qualityOfLifeImprovement ?? 0;
          return bQol.compareTo(aQol); // Descending order
        });
        break;
    }
  }

  void _showInfoDialog(BuildContext context) {
    showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('MP Accountability Ratings'),
        content: const SingleChildScrollView(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            mainAxisSize: MainAxisSize.min,
            children: [
              Text(
                'About the Ratings',
                style: TextStyle(fontWeight: FontWeight.bold, fontSize: 16),
              ),
              SizedBox(height: 8),
              Text(
                'MPs are evaluated based on the following performance metrics:',
              ),
              SizedBox(height: 8),
              Text('• Invested: Amount of public money allocated'),
              Text('• Earned: Returns or revenue generated from investments'),
              Text('• Returned: Money returned to public coffers'),
              Text('• Profit: Overall profit generated'),
              Text('• Transparency: Rating of transparency in financial dealings'),
              Text('• Quality of Life Impact: How MPs have improved Lithuanian citizens\' lives'),
              Text('• Average Rating: Overall performance score (0-100)'),
              SizedBox(height: 16),
              Text(
                'Color ratings range from red (poor) to green (excellent).',
              ),
            ],
          ),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(ctx).pop(),
            child: const Text('Close'),
          ),
        ],
      ),
    );
  }

  Widget _buildPartySection(BuildContext context, List<MP> mps, String? party, Map<String, List<MP>> mpsByParty) {
    // Create a new ScrollController for each tab view to prevent sharing
    final ScrollController scrollController = ScrollController();
    
    if (mps.isEmpty) {
      return Center(
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            const Icon(Icons.search_off, size: 48, color: Colors.grey),
            const SizedBox(height: 16),
            Text(
              'No MPs found with the current filters.',
              style: Theme.of(context).textTheme.titleMedium,
            ),
            const SizedBox(height: 8),
            ElevatedButton(
              onPressed: () {
                setState(() {
                  _searchQuery = '';
                  _selectedParty = 'All Parties';
                  _tabController.animateTo(0);
                });
              },
              child: const Text('Clear Filters'),
            ),
          ],
        ),
      );
    }
    
    if (_isCompactView) {
      // Grid view with more columns and smaller cards
      return GridView.builder(
        controller: scrollController, // Use the tab-specific controller
        padding: const EdgeInsets.all(10), // Smaller padding
        gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
          crossAxisCount: 6, // More columns to fit more MPs
          childAspectRatio: 0.85, // Adjusted for our fixed height card
          crossAxisSpacing: 6, // Tighter spacing for a more professional grid
          mainAxisSpacing: 6, // Tighter spacing between rows
        ),
        itemCount: mps.length,
        itemBuilder: (context, index) {
          final mp = mps[index];
          return Animate(
            effects: [
              FadeEffect(
                duration: Duration(milliseconds: 120 + (index % 10) * 15), // Faster, more professional animation
                curve: Curves.easeOut,
                delay: Duration(milliseconds: 15 * (index % 10)), // Shorter delay for responsive feel
              ),
              SlideEffect(
                begin: const Offset(0, 0.03), // Even more subtle slide for professional look
                end: Offset.zero,
                duration: Duration(milliseconds: 120 + (index % 10) * 15),
                curve: Curves.easeOut,
                delay: Duration(milliseconds: 15 * (index % 10)),
              ),
            ],
            child: MPProfileCard(
              mp: mp,
              animate: false,
              partyColor: _getPartyColorHex(mp.party),
              onTap: () {
                Navigator.push(
                  context,
                  MaterialPageRoute(
                    builder: (context) => MPDetailScreen(mpId: mp.id),
                  ),
                );
              },
            ),
          );
        },
      );
    } else {
      // Party clusters with professional grouping
      if (party == null) {
        // Show all parties in scrollable list
        return ListView.builder(
          controller: scrollController, // Use the tab-specific controller
          padding: const EdgeInsets.symmetric(vertical: 12),
          itemCount: mpsByParty.length,
          itemBuilder: (context, sectionIndex) {
            final partyName = mpsByParty.keys.elementAt(sectionIndex);
            final partyMPs = mpsByParty[partyName]!;
            
            return _buildPartyCluster(context, partyName, partyMPs, sectionIndex);
          },
        );
      } else {
        // Show single party in a cleaner grid layout
        return Padding(
          padding: const EdgeInsets.all(12.0),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              _buildPartyHeader(context, party, mps.length),
              const SizedBox(height: 12),
              Expanded(
                child: GridView.builder(
                  controller: scrollController, // Use the tab-specific controller
                  gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
                    crossAxisCount: 4,
                    childAspectRatio: 0.85, // Adjusted for our fixed height card
                    crossAxisSpacing: 8,
                    mainAxisSpacing: 8,
                  ),
                  itemCount: mps.length,
                  itemBuilder: (context, index) {
                    final mp = mps[index];
                    return Animate(
                      effects: [
                        FadeEffect(
                          duration: const Duration(milliseconds: 200),
                          delay: Duration(milliseconds: 40 * (index % 6)),
                        ),
                      ],
                      child: MPProfileCard(
                        mp: mp,
                        animate: false,
                        partyColor: _getPartyColorHex(mp.party),
                        onTap: () {
                          Navigator.push(
                            context,
                            MaterialPageRoute(
                              builder: (context) => MPDetailScreen(mpId: mp.id),
                            ),
                          );
                        },
                      ),
                    );
                  },
                ),
              ),
            ],
          ),
        );
      }
    }
  }
  
  Widget _buildPartyHeader(BuildContext context, String partyName, int memberCount) {
    final colorHex = _getPartyColorHex(partyName);
    final partyColor = Color(int.parse(colorHex, radix: 16) | 0xFF000000);
    
    return Row(
      children: [
        Container(
          width: 4,
          height: 24,
          decoration: BoxDecoration(
            color: partyColor,
            borderRadius: BorderRadius.circular(2),
          ),
        ),
        const SizedBox(width: 12),
        Text(
          partyName,
          style: Theme.of(context).textTheme.titleLarge!.copyWith(
            fontWeight: FontWeight.bold,
          ),
        ),
        const SizedBox(width: 12),
        Container(
          padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
          decoration: BoxDecoration(
            color: partyColor.withOpacity(0.1),
            borderRadius: BorderRadius.circular(12),
          ),
          child: Text(
            '$memberCount members',
            style: Theme.of(context).textTheme.bodySmall!.copyWith(
              color: partyColor,
              fontWeight: FontWeight.bold,
            ),
          ),
        ),
      ],
    );
  }
  
  Widget _buildPartyCluster(BuildContext context, String partyName, List<MP> mps, int sectionIndex) {
    final colorHex = _getPartyColorHex(partyName);
    // Create a new ScrollController for the horizontal list to prevent sharing
    final ScrollController horizontalScrollController = ScrollController();
    
    return Padding(
      padding: const EdgeInsets.only(bottom: 20.0),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Party header with divider
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 12.0),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                _buildPartyHeader(context, partyName, mps.length),
                const SizedBox(height: 4),
                const Divider(),
              ],
            ),
          ),
          
          // MP cards in horizontal scroll with staggered appearance
          SizedBox(
            height: 145, // Better height for our new compact card
            child: ListView.builder(
              controller: horizontalScrollController, // Use a dedicated controller for horizontal lists
              scrollDirection: Axis.horizontal,
              itemCount: mps.length,
              padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
              itemBuilder: (context, index) {
                final mp = mps[index];
                
                // Create a staggering effect based on position
                final staggerOffset = (index % 3) * 6.0; // Reduced stagger
                
                return Animate(
                  effects: [
                    FadeEffect(
                      duration: const Duration(milliseconds: 300),
                      delay: Duration(milliseconds: 40 * index),
                    ),
                  ],
                  child: Padding(
                    padding: EdgeInsets.only(
                      right: 8.0, 
                      top: staggerOffset, // Staggered positioning
                      bottom: 12.0 - staggerOffset,
                    ),
                    child: SizedBox(
                      width: 90, // Adjusted for our fixed height card
                      child: MPProfileCard(
                        mp: mp,
                        animate: false,
                        partyColor: colorHex,
                        onTap: () {
                          Navigator.push(
                            context,
                            MaterialPageRoute(
                              builder: (context) => MPDetailScreen(mpId: mp.id),
                            ),
                          );
                        },
                      ),
                    ),
                  ),
                );
              },
            ),
          ),
        ],
      ),
    );
  }
  
  String _getPartyColorHex(String party) {
    switch (party) {
      case 'Tėvynės Sąjunga':
        return 'FF1565C0'; // Blue
      case 'Liberalų Sąjūdis':
        return 'FFF57F17'; // Yellow
      case 'Laisvės Partija':
        return 'FF7B1FA2'; // Purple
      case 'Tautos ir Teisingumo Sąjunga':
        return 'FF5D4037'; // Brown
      case 'Lietuvos socialdemokratų partija':
        return 'FFC62828'; // Red
      case 'Seimas':
        return 'FF00796B'; // Teal
      default:
        return 'FF1976D2'; // Default blue
    }
  }
}

enum SortOption {
  name,
  party,
  performance,
  transparency,
  invested,
  profit,
  qualityOfLife,
} 