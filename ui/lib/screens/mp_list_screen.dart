import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'dart:math' as math;
import '../providers/data_provider.dart';
import '../widgets/mp_profile_card.dart';
import '../models/mp.dart';
import '../screens/mp_detail_screen.dart';
import 'package:intl/intl.dart';

class MPListScreen extends StatefulWidget {
  static const routeName = '/mps';
  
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
  bool _showTutorial = true; // Flag to control tutorial visibility

  @override
  void initState() {
    super.initState();
    _tabController = TabController(length: 7, vsync: this);
    _tabController.addListener(_handleTabSelection);
    
    // Show tutorial with slight delay
    Future.delayed(const Duration(milliseconds: 500), () {
      if (_showTutorial && mounted) {
        _showContributionTutorial(context);
      }
    });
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
        title: Row(
          children: [
            const Icon(Icons.star, color: Colors.amber),
            const SizedBox(width: 8),
            Text(
              'MP COLLECTION',
              style: TextStyle(
                fontWeight: FontWeight.bold,
                color: Colors.amber.shade800,
                letterSpacing: 1.5,
              ),
            ),
          ],
        ),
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
                : Padding(
                    padding: const EdgeInsets.all(8.0),
                    child: GridView.builder(
                      padding: const EdgeInsets.all(8),
                      gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
                        crossAxisCount: 4, // Show 4 cards per row
                        childAspectRatio: 0.7, // Taller than wide, like Yu-Gi-Oh cards
                        crossAxisSpacing: 8,
                        mainAxisSpacing: 12,
                      ),
                      itemCount: filteredMPs.length,
                      itemBuilder: (context, index) {
                        final mp = filteredMPs[index];
                        // Generate a random element for each MP based on their id (for fun)
                        final elements = ['Fire', 'Water', 'Earth', 'Wind', 'Light', 'Dark'];
                        final element = elements[mp.id % elements.length];
                        final stars = ((mp.performance?.averageRating ?? 30) / 10).round().clamp(1, 10);
                        
                        return Animate(
                          effects: [
                            FadeEffect(
                              duration: const Duration(milliseconds: 300),
                              curve: Curves.easeOut,
                              delay: Duration(milliseconds: 30 * (index % 12)),
                            ),
                            ScaleEffect(
                              begin: const Offset(0.95, 0.95),
                              end: const Offset(1.0, 1.0),
                              duration: const Duration(milliseconds: 300),
                              curve: Curves.easeOut,
                              delay: Duration(milliseconds: 30 * (index % 12)),
                            ),
                          ],
                          child: GestureDetector(
                            onTap: () {
                              Navigator.push(
                                context,
                                MaterialPageRoute(
                                  builder: (context) => MPDetailScreen(mpId: mp.id),
                                ),
                              );
                            },
                            child: _buildYuGiOhMPCard(context, mp, element, stars),
                          ),
                        );
                      },
                    ),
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

  Widget _buildYuGiOhMPCard(BuildContext context, MP mp, String element, int stars) {
    final theme = Theme.of(context);
    final elementColor = _getElementColor(element);
    final formatter = NumberFormat.compact();
    
    // Generate a random card number for authenticity
    final cardNumber = "LT-${mp.id.toString().padLeft(3, '0')}";
    
    // Determine corruption level (lower is better)
    // Using transparency as inverse corruption - high transparency = low corruption
    final corruptionLevel = mp.performance != null ? 100 - (mp.performance!.transparency) : 50;
    final isLowCorruption = corruptionLevel < 20; // Low corruption threshold
    
    // Generate rarity based on corruption level instead of random
    final String rarity;
    if (corruptionLevel < 10) {
      rarity = 'Secret Rare';
    } else if (corruptionLevel < 20) {
      rarity = 'Ultra Rare';
    } else if (corruptionLevel < 30) {
      rarity = 'Super Rare';
    } else if (corruptionLevel < 40) {
      rarity = 'Rare';
    } else {
      rarity = 'Common';
    }
    
    // Determine if it's a holographic card (based on performance and corruption)
    final isHolographic = mp.performance != null && 
                         (mp.performance!.averageRating > 65 || corruptionLevel < 25);
    
    // Make cards with least corruption gold-bordered
    final cardBorderColor = isLowCorruption 
        ? Colors.amber.shade400
        : Colors.amber.shade800;
    
    final cardBorderWidth = isLowCorruption ? 3.5 : 2.5;
    
    // Create the base card widget
    Widget cardWidget = Card(
      elevation: 15, // Increased elevation for more professional appearance
      shadowColor: elementColor.withOpacity(0.7),
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(12), // Slightly rounded corners
        side: BorderSide(
          color: cardBorderColor,
          width: cardBorderWidth,
        ),
      ),
      child: ClipRRect(
        borderRadius: BorderRadius.circular(10),
        child: Container(
          decoration: BoxDecoration(
            gradient: LinearGradient(
              begin: Alignment.topLeft,
              end: Alignment.bottomRight,
              colors: [
                elementColor.withOpacity(0.9),
                Colors.black87,
              ],
              stops: const [0.2, 1.0],
            ),
            boxShadow: [
              BoxShadow(
                color: Colors.black.withOpacity(0.5),
                blurRadius: 10,
                spreadRadius: 2,
              ),
            ],
          ),
          child: Stack(
            children: [
              // Professional textured background
              Positioned.fill(
                child: Opacity(
                  opacity: 0.08,
                  child: Image.network(
                    'https://i.imgur.com/JgRDf4F.png', // Generic subtle texture
                    fit: BoxFit.cover,
                    errorBuilder: (context, error, stackTrace) {
                      return Container(); // fallback to no texture
                    },
                  ),
                ),
              ),
              
              // Enhanced lighting effect for all cards - more sophisticated lighting
              Positioned.fill(
                child: ShaderMask(
                  blendMode: BlendMode.softLight,
                  shaderCallback: (Rect bounds) {
                    return RadialGradient(
                      center: Alignment.topLeft,
                      radius: 1.5,
                      colors: [
                        Colors.white.withOpacity(0.6),
                        Colors.transparent,
                      ],
                    ).createShader(bounds);
                  },
                  child: Container(
                    color: Colors.white.withOpacity(0.1),
                  ),
                ),
              ),
              
              // Improved holographic shine effect overlay
              if (isHolographic)
                Positioned.fill(
                  child: ShaderMask(
                    blendMode: BlendMode.overlay,
                    shaderCallback: (Rect bounds) {
                      return LinearGradient(
                        begin: Alignment.topLeft,
                        end: Alignment.bottomRight,
                        colors: [
                          Colors.transparent,
                          Colors.white.withOpacity(0.3),
                          Colors.transparent,
                          Colors.white.withOpacity(0.3),
                          Colors.transparent,
                        ],
                        stops: const [0.0, 0.2, 0.5, 0.8, 1.0],
                        tileMode: TileMode.mirror,
                      ).createShader(bounds);
                    },
                    child: Container(
                      color: Colors.white.withOpacity(0.05),
                    ),
                  ),
                ),
              
              // Special gold overlay for low corruption cards
              if (isLowCorruption)
                Positioned.fill(
                  child: ShaderMask(
                    blendMode: BlendMode.overlay,
                    shaderCallback: (Rect bounds) {
                      return LinearGradient(
                        begin: Alignment.topCenter,
                        end: Alignment.bottomCenter,
                        colors: [
                          Colors.amber.withOpacity(0.2),
                          Colors.amber.withOpacity(0.1),
                          Colors.amber.withOpacity(0.2),
                        ],
                      ).createShader(bounds);
                    },
                    child: Container(
                      color: Colors.white.withOpacity(0.1),
                    ),
                  ),
                ),
              
              Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  // Enhanced decorative top border
                  Container(
                    height: 5,
                    decoration: BoxDecoration(
                      gradient: LinearGradient(
                        colors: isLowCorruption
                            ? [
                                Colors.amber.shade300,
                                Colors.amber.shade100,
                                Colors.amber.shade300,
                              ]
                            : [
                                Colors.amber.shade700,
                                Colors.amber.shade300,
                                Colors.amber.shade700,
                              ],
                      ),
                      boxShadow: [
                        BoxShadow(
                          color: Colors.black.withOpacity(0.4),
                          blurRadius: 3,
                          offset: const Offset(0, 1),
                        ),
                      ],
                    ),
                  ),
                  
                  // Enhanced Card Header with MP name (gold foil style)
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 5),
                    decoration: BoxDecoration(
                      gradient: LinearGradient(
                        begin: Alignment.topLeft,
                        end: Alignment.bottomRight,
                        colors: isLowCorruption
                            ? [
                                Colors.amber.shade500,
                                Colors.amber.shade300,
                                Colors.amber.shade500,
                              ]
                            : [
                                Colors.amber.shade800,
                                Colors.amber.shade600,
                                Colors.amber.shade700,
                              ],
                      ),
                      boxShadow: [
                        BoxShadow(
                          color: Colors.black.withOpacity(0.5),
                          offset: const Offset(0, 2),
                          blurRadius: 3,
                        )
                      ],
                    ),
                    child: Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Expanded(
                          child: Text(
                            mp.name,
                            style: TextStyle(
                              fontWeight: FontWeight.bold,
                              color: isLowCorruption ? Colors.black : Colors.black87,
                              fontSize: 11,
                              letterSpacing: 0.3,
                              shadows: [
                                Shadow(
                                  color: Colors.white.withOpacity(0.7),
                                  offset: const Offset(0, 0.5),
                                  blurRadius: 1,
                                ),
                              ],
                            ),
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                          ),
                        ),
                        // Enhanced Attribute symbol
                        Container(
                          padding: const EdgeInsets.all(3),
                          decoration: BoxDecoration(
                            color: elementColor,
                            shape: BoxShape.circle,
                            border: Border.all(
                              color: Colors.white.withOpacity(0.8),
                              width: 1,
                            ),
                            boxShadow: [
                              BoxShadow(
                                color: Colors.black.withOpacity(0.5),
                                blurRadius: 3,
                                offset: const Offset(0, 1),
                              )
                            ],
                          ),
                          child: Icon(
                            _getElementIcon(element),
                            color: Colors.white,
                            size: 12,
                            shadows: [
                              Shadow(
                                color: Colors.black.withOpacity(0.8),
                                blurRadius: 2,
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                  ),
                  
                  // Enhanced Stars row with better depth and visualization
                  Container(
                    color: Colors.black54,
                    padding: const EdgeInsets.symmetric(vertical: 3),
                    child: Row(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        ...List.generate(
                          stars,
                          (index) => Padding(
                            padding: const EdgeInsets.symmetric(horizontal: 1),
                            child: Icon(
                              Icons.star,
                              color: isLowCorruption ? Colors.amber.shade300 : Colors.amber,
                              size: 10,
                              shadows: [
                                Shadow(
                                  color: isLowCorruption 
                                      ? Colors.amber.withOpacity(0.7)
                                      : Colors.amber.withOpacity(0.5),
                                  blurRadius: 3,
                                  offset: const Offset(0, 0),
                                )
                              ],
                            ),
                          ),
                        ),
                        // Show unavailable stars in dark gray
                        ...List.generate(
                          10 - stars,
                          (index) => Padding(
                            padding: const EdgeInsets.symmetric(horizontal: 1),
                            child: Icon(
                              Icons.star,
                              color: Colors.grey.shade800,
                              size: 10,
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                  
                  // Enhanced MP Image with better display
                  Expanded(
                    flex: 3,
                    child: Container(
                      margin: const EdgeInsets.all(6),
                      padding: const EdgeInsets.all(4), // Added padding to ensure image doesn't touch borders
                      decoration: BoxDecoration(
                        color: Colors.grey.shade900, // Dark background to make lighter photos pop
                        border: Border.all(
                          color: isLowCorruption ? Colors.amber.shade400 : Colors.amber.shade800, 
                          width: isLowCorruption ? 2.0 : 1.5
                        ),
                        borderRadius: BorderRadius.circular(6),
                        boxShadow: [
                          BoxShadow(
                            color: Colors.black.withOpacity(0.6),
                            blurRadius: 4,
                            offset: const Offset(0, 2),
                          )
                        ],
                      ),
                      child: Stack(
                        children: [
                          // Enhanced decorative corners
                          Positioned(
                            top: 0,
                            left: 0,
                            child: _buildCorner(isLowCorruption ? Colors.amber.shade400 : Colors.amber.shade800),
                          ),
                          Positioned(
                            top: 0,
                            right: 0,
                            child: Transform.rotate(
                              angle: math.pi / 2,
                              child: _buildCorner(isLowCorruption ? Colors.amber.shade400 : Colors.amber.shade800),
                            ),
                          ),
                          Positioned(
                            bottom: 0,
                            right: 0,
                            child: Transform.rotate(
                              angle: math.pi,
                              child: _buildCorner(isLowCorruption ? Colors.amber.shade400 : Colors.amber.shade800),
                            ),
                          ),
                          Positioned(
                            bottom: 0,
                            left: 0,
                            child: Transform.rotate(
                              angle: 3 * math.pi / 2,
                              child: _buildCorner(isLowCorruption ? Colors.amber.shade400 : Colors.amber.shade800),
                            ),
                          ),
                          
                          // Content
                          ClipRRect(
                            borderRadius: BorderRadius.circular(3),
                            child: Stack(
                              fit: StackFit.expand,
                              children: [
                                // Professional background for the image
                                Container(
                                  decoration: BoxDecoration(
                                    gradient: LinearGradient(
                                      begin: Alignment.topCenter,
                                      end: Alignment.bottomCenter,
                                      colors: [
                                        Colors.grey.shade800,
                                        Colors.grey.shade900,
                                      ],
                                    ),
                                  ),
                                ),
                                
                                // MP image with complete display
                                Positioned.fill(
                                  child: Padding(
                                    padding: const EdgeInsets.all(2.0),
                                    child: Opacity(
                                      opacity: isHolographic ? 0.9 : 1.0,
                                      child: Image.asset(
                                        mp.realImageUrl,
                                        fit: BoxFit.contain, // Show complete image
                                        errorBuilder: (context, error, stackTrace) {
                                          return Container(
                                            color: Colors.grey.shade200,
                                            child: const Icon(Icons.person, size: 40),
                                          );
                                        },
                                      ),
                                    ),
                                  ),
                                ),
                                
                                // Add a subtle vignette effect for more professional look
                                Positioned.fill(
                                  child: Container(
                                    decoration: BoxDecoration(
                                      gradient: RadialGradient(
                                        center: Alignment.center,
                                        radius: 1.2,
                                        colors: [
                                          Colors.transparent,
                                          Colors.black.withOpacity(0.3),
                                        ],
                                        stops: const [0.7, 1.0],
                                      ),
                                    ),
                                  ),
                                ),
                                
                                // Element-themed overlay with improved gradients
                                Positioned.fill(
                                  child: Container(
                                    decoration: BoxDecoration(
                                      gradient: LinearGradient(
                                        begin: Alignment.topCenter,
                                        end: Alignment.bottomCenter,
                                        colors: [
                                          elementColor.withOpacity(0.0),
                                          elementColor.withOpacity(0.1),
                                          elementColor.withOpacity(0.3),
                                        ],
                                      ),
                                    ),
                                  ),
                                ),
                                
                                // Special low corruption indicator
                                if (isLowCorruption)
                                  Positioned(
                                    bottom: 5,
                                    left: 5,
                                    child: Container(
                                      padding: const EdgeInsets.symmetric(horizontal: 4, vertical: 2),
                                      decoration: BoxDecoration(
                                        color: Colors.green.shade800.withOpacity(0.9),
                                        borderRadius: BorderRadius.circular(3),
                                        boxShadow: [
                                          BoxShadow(
                                            color: Colors.black.withOpacity(0.5),
                                            blurRadius: 2,
                                          ),
                                        ],
                                        border: Border.all(
                                          color: Colors.amber.shade200,
                                          width: 0.5,
                                        ),
                                      ),
                                      child: const Row(
                                        mainAxisSize: MainAxisSize.min,
                                        children: [
                                          Icon(
                                            Icons.verified,
                                            color: Colors.white,
                                            size: 6,
                                          ),
                                          SizedBox(width: 2),
                                          Text(
                                            "LOW CORRUPTION",
                                            style: TextStyle(
                                              color: Colors.white,
                                              fontSize: 5,
                                              fontWeight: FontWeight.bold,
                                              letterSpacing: 0.5,
                                            ),
                                          ),
                                        ],
                                      ),
                                    ),
                                  ),
                                
                                // Enhanced rarity indicator
                                Positioned(
                                  top: 5,
                                  right: 5,
                                  child: Container(
                                    padding: const EdgeInsets.symmetric(horizontal: 4, vertical: 2),
                                    decoration: BoxDecoration(
                                      color: _getRarityColor(rarity),
                                      borderRadius: BorderRadius.circular(3),
                                      boxShadow: [
                                        BoxShadow(
                                          color: Colors.black.withOpacity(0.5),
                                          blurRadius: 2,
                                        ),
                                      ],
                                      border: Border.all(
                                        color: isLowCorruption ? Colors.white.withOpacity(0.8) : Colors.transparent,
                                        width: 0.5,
                                      ),
                                    ),
                                    child: Text(
                                      rarity,
                                      style: TextStyle(
                                        color: Colors.white,
                                        fontSize: 6,
                                        fontWeight: FontWeight.bold,
                                        shadows: [
                                          Shadow(
                                            color: Colors.black,
                                            blurRadius: 1,
                                          ),
                                        ],
                                      ),
                                    ),
                                  ),
                                ),
                                
                                // Better overlay for text contrast
                                Positioned(
                                  bottom: 0,
                                  left: 0,
                                  right: 0,
                                  child: Container(
                                    padding: const EdgeInsets.symmetric(vertical: 2, horizontal: 4),
                                    decoration: BoxDecoration(
                                      gradient: LinearGradient(
                                        begin: Alignment.topCenter,
                                        end: Alignment.bottomCenter,
                                        colors: [
                                          Colors.transparent,
                                          Colors.black.withOpacity(0.8),
                                        ],
                                      ),
                                    ),
                                    child: Text(
                                      _getMPRole(mp),
                                      style: TextStyle(
                                        color: isLowCorruption ? Colors.amber.shade200 : Colors.white,
                                        fontSize: 7,
                                        fontWeight: FontWeight.bold,
                                        letterSpacing: 0.3,
                                      ),
                                      textAlign: TextAlign.center,
                                    ),
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                  
                  // Enhanced party name (card type)
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 3),
                    decoration: BoxDecoration(
                      gradient: LinearGradient(
                        begin: Alignment.topLeft,
                        end: Alignment.bottomRight,
                        colors: [
                          Colors.grey.shade900,
                          Colors.grey.shade800,
                          Colors.grey.shade700,
                        ],
                      ),
                      boxShadow: [
                        BoxShadow(
                          color: Colors.black.withOpacity(0.6),
                          offset: const Offset(0, -1),
                          blurRadius: 3,
                        )
                      ],
                    ),
                    child: Row(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        Container(
                          width: 8,
                          height: 8,
                          decoration: BoxDecoration(
                            color: _getPartyColor(mp.party),
                            shape: BoxShape.circle,
                            border: Border.all(
                              color: Colors.white.withOpacity(0.5),
                              width: 0.5,
                            ),
                            boxShadow: [
                              BoxShadow(
                                color: Colors.black.withOpacity(0.5),
                                blurRadius: 1,
                              ),
                            ],
                          ),
                        ),
                        const SizedBox(width: 4),
                        Expanded(
                          child: Text(
                            '[ ${mp.party} ]',
                            style: TextStyle(
                              fontStyle: FontStyle.italic,
                              color: isLowCorruption ? Colors.amber.shade200 : Colors.white,
                              fontSize: 8,
                              letterSpacing: 0.3,
                              shadows: [
                                Shadow(
                                  color: Colors.black,
                                  offset: const Offset(0, 1),
                                  blurRadius: 1,
                                ),
                              ],
                            ),
                            textAlign: TextAlign.center,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                          ),
                        ),
                      ],
                    ),
                  ),
                  
                  // Enhanced Card description & stats with better layout
                  Expanded(
                    flex: 2,
                    child: Container(
                      padding: const EdgeInsets.all(6),
                      decoration: BoxDecoration(
                        gradient: LinearGradient(
                          begin: Alignment.topCenter,
                          end: Alignment.bottomCenter,
                          colors: [
                            Colors.grey.shade900.withOpacity(0.7),
                            Colors.black87,
                          ],
                        ),
                        border: Border(
                          top: BorderSide(
                            color: isLowCorruption 
                                ? Colors.amber.shade400.withOpacity(0.8) 
                                : elementColor.withOpacity(0.5), 
                            width: 1
                          ),
                        ),
                      ),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        mainAxisAlignment: MainAxisAlignment.spaceEvenly,
                        children: [
                          // MP stats with more detail
                          if (mp.performance != null) ...[
                            _buildCardStat('⚔️ Rating', '${mp.performance!.averageRating.toStringAsFixed(1)}', 
                                _getRatingColor(mp.performance!.averageRating), isLowCorruption),
                            _buildCardStat('💰 Profit', formatter.format(mp.performance!.profit), 
                                mp.performance!.profit >= 0 ? Colors.green : Colors.red, isLowCorruption),
                            _buildCardStat('✨ QoL', '${mp.performance!.qualityOfLifeImprovement.toStringAsFixed(1)}', 
                                _getRatingColor(mp.performance!.qualityOfLifeImprovement), isLowCorruption),
                            _buildCardStat('🔍 Corruption', '${corruptionLevel.toStringAsFixed(1)}', 
                                _getCorruptionColor(corruptionLevel.toDouble()), isLowCorruption),
                          ] else ...[
                            const Center(
                              child: Text(
                                'No performance data',
                                style: TextStyle(
                                  color: Colors.white,
                                  fontSize: 9,
                                ),
                                textAlign: TextAlign.center,
                              ),
                            ),
                          ],
                        ],
                      ),
                    ),
                  ),
                  
                  // Enhanced card number and edition
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                    decoration: BoxDecoration(
                      gradient: LinearGradient(
                        colors: [
                          Colors.black,
                          Colors.grey.shade900,
                          Colors.black,
                        ],
                      ),
                    ),
                    child: Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Text(
                          cardNumber,
                          style: TextStyle(
                            color: isLowCorruption 
                                ? Colors.amber.shade100 
                                : (isHolographic ? Colors.amber.shade200 : Colors.grey.shade400),
                            fontSize: 6,
                            fontWeight: FontWeight.bold,
                            shadows: isLowCorruption ? [
                              Shadow(
                                color: Colors.amber.withOpacity(0.5),
                                blurRadius: 1,
                              ),
                            ] : [],
                          ),
                        ),
                        Text(
                          'LIETUVOS SEIMAS EDITION',
                          style: TextStyle(
                            color: isLowCorruption 
                                ? Colors.amber.shade100
                                : (isHolographic ? Colors.amber.shade200 : Colors.grey.shade400),
                            fontSize: 6,
                            fontStyle: FontStyle.italic,
                            shadows: isLowCorruption ? [
                              Shadow(
                                color: Colors.amber.withOpacity(0.5),
                                blurRadius: 1,
                              ),
                            ] : [],
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ],
          ),
        ),
      ),
    );
    
    // Add subtle animations for rare and high-value cards
    if (isLowCorruption || rarity != 'Common') {
      return Animate(
        onPlay: (controller) => controller.repeat(),
        effects: [
          // Base animation for all rare cards
          ShimmerEffect(
            duration: const Duration(seconds: 3),
            delay: Duration(milliseconds: mp.id * 200 % 1000),
            color: isLowCorruption 
                ? Colors.amber.shade100.withOpacity(0.3)
                : Colors.white.withOpacity(0.2),
          ),
          
          // Additional subtle animations for low corruption cards
          if (isLowCorruption) ...{
            ShakeEffect(
              duration: const Duration(seconds: 10),
              curve: Curves.easeInOut,
              hz: 1,
              offset: const Offset(0.3, 0),
              rotation: 0.01,
            ),
            
            // Very subtle scale pulse - fixed to not use .then() which is not supported
            ScaleEffect(
              delay: const Duration(seconds: 1),
              duration: const Duration(seconds: 4),
              begin: const Offset(1.0, 1.0),
              end: const Offset(1.02, 1.02),
              curve: Curves.easeInOut,
            ),
          },
        ],
        // Add a second Animate for the return scale animation
        child: isLowCorruption ? Animate(
          onPlay: (controller) => controller.repeat(),
          effects: [
            ScaleEffect(
              delay: const Duration(seconds: 5),
              duration: const Duration(seconds: 4),
              begin: const Offset(1.02, 1.02),
              end: const Offset(1.0, 1.0),
              curve: Curves.easeInOut,
            ),
          ],
          child: cardWidget,
        ) : cardWidget,
      );
    }
    
    return cardWidget;
  }
  
  // Helper method to build decorative corner
  Widget _buildCorner(Color color) {
    return SizedBox(
      width: 12,
      height: 12,
      child: CustomPaint(
        painter: CornerPainter(color),
      ),
    );
  }
  
  // Helper method to build card stats with improved styling
  Widget _buildCardStat(String label, String value, Color color, bool isLowCorruption) {
    return Row(
      mainAxisAlignment: MainAxisAlignment.spaceBetween,
      children: [
        Text(
          label,
          style: TextStyle(
            color: isLowCorruption ? Colors.amber.shade100 : Colors.amber.shade100,
            fontSize: 8,
            fontWeight: FontWeight.bold,
            shadows: [
              Shadow(
                color: Colors.black.withOpacity(0.7),
                blurRadius: 1,
                offset: const Offset(0, 1),
              ),
            ],
          ),
        ),
        Container(
          padding: const EdgeInsets.symmetric(horizontal: 5, vertical: 2),
          decoration: BoxDecoration(
            gradient: LinearGradient(
              begin: Alignment.topLeft,
              end: Alignment.bottomRight,
              colors: [
                color.withOpacity(0.8),
                color.withOpacity(0.6),
              ],
            ),
            borderRadius: BorderRadius.circular(3),
            border: Border.all(
              color: isLowCorruption 
                  ? Colors.amber.shade400.withOpacity(0.7) 
                  : color.withOpacity(0.7),
              width: isLowCorruption ? 1.0 : 0.5,
            ),
            boxShadow: [
              BoxShadow(
                color: Colors.black.withOpacity(0.4),
                blurRadius: 2,
                offset: const Offset(0, 1),
              ),
            ],
          ),
          child: Text(
            value,
            style: TextStyle(
              color: Colors.white,
              fontSize: 8,
              fontWeight: FontWeight.bold,
              shadows: [
                Shadow(
                  color: Colors.black.withOpacity(0.8),
                  blurRadius: 1,
                ),
              ],
            ),
          ),
        ),
      ],
    );
  }
  
  // Helper method to get MP role based on data
  String _getMPRole(MP mp) {
    // In a real app, you'd have actual roles. For now using a generic description
    return mp.performance != null && mp.performance!.averageRating > 70
        ? "ELITE POLITICIAN"
        : mp.performance != null && mp.performance!.averageRating > 50
            ? "CAREER POLITICIAN" 
            : "JUNIOR REPRESENTATIVE";
  }
  
  // Helper method to get color based on party
  Color _getPartyColor(String party) {
    // Using the same logic as in MPProfileCard for consistency
    switch (party.toLowerCase()) {
      case 'tėvynės sąjunga':
        return Colors.blue.shade700;
      case 'lietuvos socialdemokratų partija':
        return Colors.red.shade700;
      case 'liberalų sąjūdis':
        return Colors.yellow.shade700;
      case 'laisvės partija':
        return Colors.purple.shade700;
      case 'darbo partija':
        return Colors.orange.shade700;
      case 'tautos ir teisingumo sąjunga':
        return Colors.brown.shade700;
      case 'lietuvos valstiečių ir žaliųjų sąjunga':
        return Colors.green.shade700;
      default:
        if (party.toLowerCase().contains('social')) return Colors.red.shade700;
        if (party.toLowerCase().contains('tėvyn')) return Colors.blue.shade700;
        if (party.toLowerCase().contains('liberal')) return Colors.yellow.shade700;
        if (party.toLowerCase().contains('laisv')) return Colors.purple.shade700;
        if (party.toLowerCase().contains('darb')) return Colors.orange.shade700;
        if (party.toLowerCase().contains('valstie') || party.toLowerCase().contains('žali')) return Colors.green.shade700;
        return Colors.grey.shade700;
    }
  }
  
  // Helper method to get color based on element
  Color _getElementColor(String element) {
    switch (element) {
      case 'Fire': return Colors.red;
      case 'Water': return Colors.blue;
      case 'Earth': return Colors.brown;
      case 'Wind': return Colors.green;
      case 'Light': return Colors.amber;
      case 'Dark': return Colors.purple;
      default: return Colors.grey;
    }
  }
  
  // Helper method to get icon based on element
  IconData _getElementIcon(String element) {
    switch (element) {
      case 'Fire': return Icons.local_fire_department;
      case 'Water': return Icons.water_drop;
      case 'Earth': return Icons.landscape;
      case 'Wind': return Icons.air;
      case 'Light': return Icons.wb_sunny;
      case 'Dark': return Icons.nightlight_round;
      default: return Icons.help_outline;
    }
  }
  
  // Helper method to get color based on rating
  Color _getRatingColor(double rating) {
    if (rating >= 80) return Colors.green.shade800;
    if (rating >= 60) return Colors.lightGreen;
    if (rating >= 40) return Colors.amber;
    if (rating >= 20) return Colors.orange;
    return Colors.red;
  }

  // Helper method for rarity color
  Color _getRarityColor(String rarity) {
    switch (rarity) {
      case 'Common': return Colors.grey;
      case 'Rare': return Colors.blue;
      case 'Super Rare': return Colors.green;
      case 'Ultra Rare': return Colors.purple;
      case 'Secret Rare': return Colors.red;
      default: return Colors.grey;
    }
  }

  // Helper method for corruption color
  Color _getCorruptionColor(double corruption) {
    if (corruption <= 10) return Colors.green.shade800;
    if (corruption <= 20) return Colors.lightGreen;
    if (corruption <= 40) return Colors.amber;
    if (corruption <= 60) return Colors.orange;
    return Colors.red;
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
            const Text('Help Improve Transparency'),
          ],
        ),
        content: SingleChildScrollView(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Text(
                '🇱🇹 Welcome to the Lithuania Tax Transparency Initiative!',
                style: TextStyle(fontWeight: FontWeight.bold, fontSize: 16),
              ),
              const SizedBox(height: 16),
              const Text(
                'You can help improve transparency by contributing missing information about MPs and public servants:',
              ),
              const SizedBox(height: 12),
              _buildTutorialItem(
                icon: Icons.person_search,
                title: 'Find MPs with missing information',
                description: 'Look for MPs with incomplete profiles or question marks',
              ),
              _buildTutorialItem(
                icon: Icons.add_circle_outline,
                title: 'Contribute verified information',
                description: 'Click on any MP card to view details and add information',
              ),
              _buildTutorialItem(
                icon: Icons.file_copy,
                title: 'Reference official sources',
                description: 'All contributions must include links to official documentation',
              ),
              _buildTutorialItem(
                icon: Icons.fact_check,
                title: 'Verification process',
                description: 'All contributions are reviewed for accuracy before being published',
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
                        'Every piece of information helps build a more transparent Lithuania!',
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

  Widget _buildTutorialItem({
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

enum SortOption {
  name,
  party,
  performance,
  transparency,
  invested,
  profit,
  qualityOfLife,
}

// Add this class for the corner decoration
class CornerPainter extends CustomPainter {
  final Color color;
  
  CornerPainter(this.color);
  
  @override
  void paint(Canvas canvas, Size size) {
    final paint = Paint()
      ..color = color
      ..style = PaintingStyle.stroke
      ..strokeWidth = 1.0;
    
    final path = Path()
      ..moveTo(0, size.height)
      ..lineTo(0, size.height / 2)
      ..lineTo(size.width / 2, 0)
      ..lineTo(size.width, 0);
    
    canvas.drawPath(path, paint);
  }
  
  @override
  bool shouldRepaint(covariant CustomPainter oldDelegate) => false;
} 