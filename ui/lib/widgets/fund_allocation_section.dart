import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:flutter_animate/flutter_animate.dart';
import '../models/corruption_case.dart';
import '../providers/data_provider.dart';

class FundAllocationSection extends StatefulWidget {
  final CorruptionCase corruptionCase;

  const FundAllocationSection({
    super.key,
    required this.corruptionCase,
  });

  @override
  State<FundAllocationSection> createState() => _FundAllocationSectionState();
}

class _FundAllocationSectionState extends State<FundAllocationSection> {
  final TextEditingController _nameController = TextEditingController();
  final TextEditingController _suggestionController = TextEditingController();
  bool _isExpanded = false;
  
  @override
  void dispose() {
    _nameController.dispose();
    _suggestionController.dispose();
    super.dispose();
  }
  
  Future<void> _submitSuggestion(DataProvider dataProvider) async {
    if (_nameController.text.isEmpty || _suggestionController.text.isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Please enter your name and suggestion')),
      );
      return;
    }
    
    try {
      await dataProvider.addFundAllocation(
        widget.corruptionCase.id,
        _nameController.text,
        _suggestionController.text,
      );
      
      // Clear the input fields
      _nameController.clear();
      _suggestionController.clear();
      
      // Show success message
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Suggestion added successfully')),
        );
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Error adding suggestion: $e')),
        );
      }
    }
  }

  Future<void> _voteOnSuggestion(
    DataProvider dataProvider,
    int allocationId,
    bool isUpvote,
  ) async {
    try {
      await dataProvider.voteFundAllocation(
        allocationId,
        isUpvote,
      );
      
      // Show success message
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text('Vote ${isUpvote ? 'up' : 'down'} recorded'),
            duration: const Duration(seconds: 1),
          ),
        );
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Error recording vote: $e')),
        );
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final dataProvider = Provider.of<DataProvider>(context);
    final allocations = widget.corruptionCase.fundAllocations;
    final topAllocations = widget.corruptionCase.getTopFundAllocations();
    
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // Section Header
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Row(
                  children: [
                    Icon(
                      Icons.lightbulb,
                      color: Theme.of(context).colorScheme.tertiary,
                    ),
                    const SizedBox(width: 8),
                    const Text(
                      'Better Fund Allocation Ideas',
                      style: TextStyle(
                        fontSize: 18,
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                  ],
                ),
                Text(
                  '${allocations.length} suggestions',
                  style: TextStyle(
                    color: Theme.of(context).colorScheme.tertiary,
                  ),
                ),
              ],
            ),
            
            const SizedBox(height: 16),
            
            // Explanation
            Text(
              'Suggest better ways this money could have been used to benefit Lithuania. Vote on suggestions you agree with.',
              style: TextStyle(
                color: Theme.of(context).colorScheme.onSurfaceVariant,
                fontStyle: FontStyle.italic,
              ),
            ),
            
            const SizedBox(height: 16),
            
            // Suggestions list
            if (allocations.isEmpty)
              const Text('No suggestions yet. Be the first to suggest a better allocation!')
            else
              Column(
                children: [
                  ...(_isExpanded ? allocations : topAllocations)
                    .map((allocation) => _buildAllocationItem(allocation, dataProvider))
                    .toList(),
                  
                  if (allocations.length > 3)
                    TextButton(
                      onPressed: () {
                        setState(() {
                          _isExpanded = !_isExpanded;
                        });
                      },
                      child: Text(_isExpanded ? 'Show less' : 'Show all ${allocations.length} suggestions'),
                    ),
                ],
              ),
            
            const SizedBox(height: 16),
            
            // Add suggestion form
            ExpansionTile(
              title: const Text(
                'Suggest a better allocation',
                style: TextStyle(
                  fontWeight: FontWeight.bold,
                ),
              ),
              children: [
                Padding(
                  padding: const EdgeInsets.all(16),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      TextField(
                        controller: _nameController,
                        decoration: const InputDecoration(
                          labelText: 'Your Name',
                          border: OutlineInputBorder(),
                        ),
                      ),
                      const SizedBox(height: 8),
                      TextField(
                        controller: _suggestionController,
                        decoration: const InputDecoration(
                          labelText: 'Your Suggestion',
                          hintText: 'How could this money be better spent?',
                          border: OutlineInputBorder(),
                        ),
                        maxLines: 3,
                      ),
                      const SizedBox(height: 8),
                      Align(
                        alignment: Alignment.centerRight,
                        child: ElevatedButton(
                          onPressed: () => _submitSuggestion(dataProvider),
                          child: const Text('Submit Suggestion'),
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
    );
  }

  Widget _buildAllocationItem(FundAllocation allocation, DataProvider dataProvider) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 12),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text(
                allocation.author,
                style: const TextStyle(
                  fontWeight: FontWeight.bold,
                ),
              ),
              Row(
                children: [
                  IconButton(
                    icon: const Icon(Icons.thumb_up),
                    iconSize: 18,
                    onPressed: () => _voteOnSuggestion(dataProvider, allocation.id, true),
                  ),
                  Text('${allocation.upvotes}'),
                  const SizedBox(width: 8),
                  IconButton(
                    icon: const Icon(Icons.thumb_down),
                    iconSize: 18,
                    onPressed: () => _voteOnSuggestion(dataProvider, allocation.id, false),
                  ),
                  Text('${allocation.downvotes}'),
                ],
              ),
            ],
          ),
          const SizedBox(height: 4),
          Text(allocation.suggestion),
          const SizedBox(height: 4),
          // Net votes and bar visualization
          LinearProgressIndicator(
            value: _calculateProgressValue(allocation),
            backgroundColor: Colors.red.withOpacity(0.2),
            valueColor: AlwaysStoppedAnimation<Color>(Colors.green),
          ),
          const SizedBox(height: 2),
          Text(
            'Net votes: ${allocation.netVotes}',
            style: TextStyle(
              fontSize: 12,
              fontStyle: FontStyle.italic,
              color: Theme.of(context).colorScheme.onSurfaceVariant,
            ),
          ),
          const Divider(),
        ],
      ),
    );
  }
  
  double _calculateProgressValue(FundAllocation allocation) {
    final total = allocation.upvotes + allocation.downvotes;
    if (total == 0) return 0.5; // Neutral if no votes
    
    return allocation.upvotes / total;
  }
} 