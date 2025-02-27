import 'package:flutter/material.dart';
import 'package:intl/intl.dart';
import '../models/mp.dart';

class MPProfileCard extends StatelessWidget {
  final MP mp;
  final double? budgetAllocation;
  final VoidCallback? onTap;
  
  const MPProfileCard({
    Key? key,
    required this.mp,
    this.budgetAllocation,
    this.onTap,
  }) : super(key: key);

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    
    return Card(
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: onTap,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // MP Image or Placeholder
            SizedBox(
              height: 160,
              width: double.infinity,
              child: Stack(
                fit: StackFit.expand,
                children: [
                  // MP Image or Icon Placeholder
                  _buildMPImage(context),
                  
                  // Party label
                  Positioned(
                    bottom: 8,
                    left: 8,
                    child: Container(
                      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                      decoration: BoxDecoration(
                        color: theme.colorScheme.primary.withOpacity(0.8),
                        borderRadius: BorderRadius.circular(16),
                      ),
                      child: Text(
                        mp.party,
                        style: TextStyle(
                          color: theme.colorScheme.onPrimary,
                          fontWeight: FontWeight.bold,
                          fontSize: 12,
                        ),
                      ),
                    ),
                  ),
                ],
              ),
            ),
            
            // MP Details
            Padding(
              padding: const EdgeInsets.all(16.0),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    mp.name,
                    style: theme.textTheme.titleMedium?.copyWith(
                      fontWeight: FontWeight.bold,
                    ),
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                  ),
                  const SizedBox(height: 8),
                  
                  // Budget allocation
                  if (budgetAllocation != null)
                    Row(
                      children: [
                        Icon(
                          Icons.euro,
                          size: 16,
                          color: theme.colorScheme.primary,
                        ),
                        const SizedBox(width: 4),
                        Text(
                          '${NumberFormat.currency(symbol: '€', decimalDigits: 0).format(budgetAllocation)} allocated',
                          style: theme.textTheme.bodyMedium?.copyWith(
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
  }
  
  Widget _buildMPImage(BuildContext context) {
    if (mp.imageUrl.isNotEmpty) {
      // Try to load the image from network
      return Container(
        color: Theme.of(context).colorScheme.surfaceVariant,
        child: Image.network(
          mp.imageUrl,
          fit: BoxFit.cover,
          errorBuilder: (context, error, stackTrace) {
            // If network image fails, show a placeholder icon
            return _buildPlaceholderIcon(context);
          },
        ),
      );
    } else {
      // If no image URL, show a placeholder icon
      return _buildPlaceholderIcon(context);
    }
  }
  
  Widget _buildPlaceholderIcon(BuildContext context) {
    final theme = Theme.of(context);
    return Container(
      color: theme.colorScheme.primaryContainer,
      child: Center(
        child: Icon(
          Icons.person,
          size: 60,
          color: theme.colorScheme.onPrimaryContainer.withOpacity(0.7),
        ),
      ),
    );
  }
} 