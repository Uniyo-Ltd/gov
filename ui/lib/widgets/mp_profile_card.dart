import 'package:flutter/material.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:intl/intl.dart';
import 'dart:math' as math;
import '../models/mp.dart';
import '../models/mp_performance.dart';

class MPProfileCard extends StatefulWidget {
  final MP mp;
  final double? budgetAllocation;
  final VoidCallback? onTap;
  final bool animate;
  final String? partyColor;
  final bool showRating;
  
  const MPProfileCard({
    Key? key,
    required this.mp,
    this.budgetAllocation,
    this.onTap,
    this.animate = false,
    this.partyColor,
    this.showRating = true,
  }) : super(key: key);

  @override
  State<MPProfileCard> createState() => _MPProfileCardState();
}

class _MPProfileCardState extends State<MPProfileCard> with SingleTickerProviderStateMixin {
  late AnimationController _controller;
  late Animation<double> _rotationAnimation;
  final _hoverNotifier = ValueNotifier<bool>(false);
  bool _imageLoaded = false;
  bool _imageError = false;
  
  @override
  void initState() {
    super.initState();
    _controller = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 300),
    );
    
    _rotationAnimation = Tween<double>(
      begin: 0,
      end: 0.01, // Very subtle rotation for professional look
    ).animate(CurvedAnimation(
      parent: _controller,
      curve: Curves.easeInOut,
    ));
    
    if (widget.animate) {
      _controller.repeat(reverse: true);
    }
  }
  
  @override
  void dispose() {
    _controller.dispose();
    _hoverNotifier.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    
    // Get color for party
    Color partyColor = _getPartyColor(widget.mp.party, theme);
    
    Widget card = MouseRegion(
      onEnter: (_) => _onHover(true),
      onExit: (_) => _onHover(false),
      child: GestureDetector(
        onTap: widget.onTap,
        child: ValueListenableBuilder<bool>(
          valueListenable: _hoverNotifier,
          builder: (context, isHovered, _) {
            return AnimatedBuilder(
              animation: _controller,
              builder: (context, child) {
                return Transform(
                  alignment: Alignment.center,
                  transform: Matrix4.identity()
                    ..setEntry(3, 2, 0.001) // perspective
                    ..rotateX(isHovered || widget.animate ? _rotationAnimation.value : 0)
                    ..rotateY(isHovered || widget.animate ? _rotationAnimation.value : 0)
                    ..scale(isHovered ? 1.01 : 1.0), // Extremely subtle scale effect
                  child: child!,
                );
              },
              child: Card(
                elevation: isHovered ? 3 : 1, // Lower elevation for a cleaner look
                shadowColor: partyColor.withOpacity(0.2),
                margin: EdgeInsets.zero, // No margin to fit photo dimensions
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(6), // Smaller border radius for professional look
                  side: BorderSide(
                    color: partyColor.withOpacity(isHovered ? 0.4 : 0.1),
                    width: 0.5, // Thin border is more professional
                  ),
                ),
                clipBehavior: Clip.antiAlias,
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  mainAxisSize: MainAxisSize.min, // Important for keeping card tight to content
                  children: [
                    // Party-colored top bar - thinner and more subtle
                    Container(
                      height: 2,
                      color: partyColor,
                    ),
                    
                    // MP Image section - constrained to fixed height
                    SizedBox(
                      height: 120, // Fixed height rather than aspect ratio
                      width: double.infinity,
                      child: Stack(
                        children: [
                          // Image with high quality settings
                          SizedBox.expand(
                            child: Hero(
                              tag: 'mp-image-${widget.mp.id}',
                              child: _buildMPImage(context),
                            ),
                          ),
                          
                          // Party badge - more subtle and professional
                          Positioned(
                            top: 4,
                            right: 4,
                            child: Container(
                              padding: const EdgeInsets.symmetric(horizontal: 4, vertical: 2),
                              decoration: BoxDecoration(
                                color: partyColor.withOpacity(0.85),
                                borderRadius: BorderRadius.circular(3),
                                boxShadow: [
                                  BoxShadow(
                                    color: Colors.black.withOpacity(0.1),
                                    blurRadius: 1,
                                    offset: const Offset(0, 1),
                                  ),
                                ],
                              ),
                              child: Text(
                                widget.mp.party,
                                style: const TextStyle(
                                  color: Colors.white,
                                  fontWeight: FontWeight.bold,
                                  fontSize: 7,
                                ),
                              ),
                            ),
                          ),
                          
                          // Performance rating badge
                          if (widget.showRating && widget.mp.performance != null)
                            Positioned(
                              bottom: 4,
                              left: 4,
                              child: Container(
                                padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                                decoration: BoxDecoration(
                                  color: MPPerformance.getRatingColor(widget.mp.performance!.averageRating),
                                  borderRadius: BorderRadius.circular(10),
                                  boxShadow: [
                                    BoxShadow(
                                      color: Colors.black.withOpacity(0.2),
                                      blurRadius: 2,
                                      offset: const Offset(0, 1),
                                    ),
                                  ],
                                ),
                                child: Row(
                                  mainAxisSize: MainAxisSize.min,
                                  children: [
                                    const Icon(
                                      Icons.star,
                                      size: 10,
                                      color: Colors.white,
                                    ),
                                    const SizedBox(width: 2),
                                    Text(
                                      widget.mp.performance!.averageRating.toStringAsFixed(1),
                                      style: const TextStyle(
                                        color: Colors.white,
                                        fontWeight: FontWeight.bold,
                                        fontSize: 9,
                                      ),
                                    ),
                                  ],
                                ),
                              ),
                            ),
                        ],
                      ),
                    ),
                    
                    // MP name and info - single row layout to minimize height
                    Container(
                      color: theme.colorScheme.surface,
                      padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 4),
                      width: double.infinity,
                      child: Row(
                        children: [
                          // MP name with constraints
                          Expanded(
                            child: Text(
                              widget.mp.name,
                              style: theme.textTheme.bodySmall?.copyWith(
                                fontWeight: FontWeight.bold,
                                color: theme.colorScheme.onSurface,
                                fontSize: 10,
                              ),
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                            ),
                          ),
                          
                          // Budget info - only if we have budget data
                          if (widget.budgetAllocation != null)
                            Row(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                Icon(
                                  Icons.euro,
                                  size: 8,
                                  color: theme.colorScheme.primary,
                                ),
                                const SizedBox(width: 1),
                                Text(
                                  NumberFormat.compactCurrency(
                                    locale: 'en_US',
                                    symbol: '',
                                  ).format(widget.budgetAllocation),
                                  style: theme.textTheme.bodySmall?.copyWith(
                                    fontSize: 8,
                                    fontWeight: FontWeight.w500,
                                    color: theme.colorScheme.primary,
                                  ),
                                ),
                              ],
                            ),
                        ],
                      ),
                    ),
                  ],
                ),
              ),
            );
          },
        ),
      ),
    );
    
    // If animation is enabled, wrap with Animate widget
    if (widget.animate) {
      return Animate(
        effects: [
          ScaleEffect(
            begin: const Offset(0.98, 0.98),
            end: const Offset(1.0, 1.0),
            duration: const Duration(milliseconds: 200),
            curve: Curves.easeOutBack,
          ),
        ],
        child: card,
      );
    }
    
    return card;
  }
  
  void _onHover(bool isHovered) {
    _hoverNotifier.value = isHovered;
    if (isHovered) {
      _controller.forward();
    } else {
      _controller.reverse();
    }
  }
  
  Widget _buildMPImage(BuildContext context) {
    final theme = Theme.of(context);
    
    // Quick check for emptiness
    if (widget.mp.imageUrl.isEmpty) {
      return _buildImagePlaceholder(theme);
    }
    
    // Handle asset images
    if (widget.mp.imageUrl.startsWith('assets/')) {
      return Image.asset(
        widget.mp.imageUrl,
        fit: BoxFit.cover, 
        filterQuality: FilterQuality.medium, // Reduced to medium to improve performance
        errorBuilder: (context, error, stackTrace) {
          setState(() => _imageError = true);
          return _buildImagePlaceholder(theme);
        },
      );
    } 
    
    // Handle network images with optimized caching
    return Image.network(
      widget.mp.imageUrl,
      fit: BoxFit.cover,
      filterQuality: FilterQuality.medium, // Reduced to medium to improve performance
      loadingBuilder: (context, child, loadingProgress) {
        if (loadingProgress == null) {
          // Image has loaded successfully
          if (!_imageLoaded) {
            setState(() => _imageLoaded = true);
          }
          return child;
        }
        // Image is still loading, show progressive loading indicator
        return Stack(
          fit: StackFit.expand,
          children: [
            _buildLoadingPlaceholder(theme),
            if (loadingProgress.expectedTotalBytes != null)
              Center(
                child: CircularProgressIndicator(
                  value: loadingProgress.cumulativeBytesLoaded / 
                      (loadingProgress.expectedTotalBytes ?? 1),
                  strokeWidth: 2,
                ),
              ),
          ],
        );
      },
      errorBuilder: (context, error, stackTrace) {
        if (!_imageError) {
          setState(() => _imageError = true);
        }
        return _buildImagePlaceholder(theme);
      },
    );
  }
  
  Widget _buildLoadingPlaceholder(ThemeData theme) {
    return Container(
      color: theme.colorScheme.surfaceVariant.withOpacity(0.1),
      child: const Center(
        child: SizedBox(
          width: 20,
          height: 20,
          child: CircularProgressIndicator(
            strokeWidth: 2,
          ),
        ),
      ),
    );
  }
  
  Widget _buildImagePlaceholder(ThemeData theme) {
    return Container(
      color: theme.colorScheme.surfaceVariant.withOpacity(0.1),
      child: Center(
        child: Icon(
          Icons.person,
          size: 24,
          color: theme.colorScheme.onSurfaceVariant.withOpacity(0.3),
        ),
      ),
    );
  }
  
  Color _getPartyColor(String party, ThemeData theme) {
    // Use provided party color if available
    if (widget.partyColor != null && widget.partyColor!.isNotEmpty) {
      try {
        // Parse hex color provided as string
        final colorHex = widget.partyColor!.startsWith('0x') 
            ? widget.partyColor! 
            : '0xFF${widget.partyColor!.replaceFirst('#', '')}';
        return Color(int.parse(colorHex));
      } catch (e) {
        // Fall through to default colors if parsing fails
      }
    }
    
    // Default to a neutral color
    Color defaultColor = theme.colorScheme.primary;

    // Match party names to colors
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
        // Try to match partial names if full match fails
        if (party.toLowerCase().contains('social')) return Colors.red.shade700;
        if (party.toLowerCase().contains('tėvyn')) return Colors.blue.shade700;
        if (party.toLowerCase().contains('liberal')) return Colors.yellow.shade700;
        if (party.toLowerCase().contains('laisv')) return Colors.purple.shade700;
        if (party.toLowerCase().contains('darb')) return Colors.orange.shade700;
        if (party.toLowerCase().contains('valstie') || party.toLowerCase().contains('žali')) return Colors.green.shade700;
        return defaultColor;
    }
  }
} 