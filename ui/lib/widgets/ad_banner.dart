import 'package:flutter/material.dart';

enum AdBannerSize {
  small,
  medium,
  large,
}

enum AdPosition {
  top,
  middle,
  bottom,
}

class AdBanner extends StatelessWidget {
  final AdBannerSize adSize;
  final AdPosition adPosition;

  const AdBanner({
    super.key,
    required this.adSize,
    required this.adPosition,
  });

  @override
  Widget build(BuildContext context) {
    // In a real app, this would be replaced with actual ad implementation
    // using the google_mobile_ads package
    
    // For now, we'll just show a placeholder
    return _buildAdPlaceholder(context);
  }
  
  Widget _buildAdPlaceholder(BuildContext context) {
    final theme = Theme.of(context);
    
    // Determine height based on size
    double height;
    switch (adSize) {
      case AdBannerSize.small:
        height = 60;
      case AdBannerSize.medium:
        height = 90;
      case AdBannerSize.large:
        height = 120;
    }
    
    // Determine background color based on position
    Color backgroundColor;
    switch (adPosition) {
      case AdPosition.top:
        backgroundColor = theme.colorScheme.primary.withOpacity(0.1);
      case AdPosition.middle:
        backgroundColor = theme.colorScheme.secondary.withOpacity(0.1);
      case AdPosition.bottom:
        backgroundColor = theme.colorScheme.tertiary.withOpacity(0.1);
    }
    
    return Container(
      height: height,
      margin: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
      decoration: BoxDecoration(
        color: backgroundColor,
        borderRadius: BorderRadius.circular(8),
        border: Border.all(
          color: theme.colorScheme.outline.withOpacity(0.5),
        ),
      ),
      child: Center(
        child: Row(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Icon(
              Icons.ad_units,
              color: theme.colorScheme.primary,
            ),
            const SizedBox(width: 8),
            Text(
              'Advertisement',
              style: TextStyle(
                color: theme.colorScheme.primary,
                fontWeight: FontWeight.bold,
              ),
            ),
          ],
        ),
      ),
    );
  }
} 