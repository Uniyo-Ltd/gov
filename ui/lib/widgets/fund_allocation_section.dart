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

class _FundAllocationSectionState extends State<FundAllocationSection> with SingleTickerProviderStateMixin {
  final TextEditingController _nameController = TextEditingController();
  final TextEditingController _suggestionController = TextEditingController();
  bool _isExpanded = false;
  late AnimationController _animationController;
  final _formKey = GlobalKey<FormState>();
  
  @override
  void initState() {
    super.initState();
    _animationController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 300),
    );
  }
  
  @override
  void dispose() {
    _nameController.dispose();
    _suggestionController.dispose();
    _animationController.dispose();
    super.dispose();
  }

  void _toggleExpand() {
    setState(() {
      _isExpanded = !_isExpanded;
      if (_isExpanded) {
        _animationController.forward();
      } else {
        _animationController.reverse();
      }
    });
  }

  void _submitSuggestion() async {
    if (_formKey.currentState?.validate() ?? false) {
      // Use Provider to submit the suggestion
      final dataProvider = Provider.of<DataProvider>(context, listen: false);
      
      try {
        // Call the correct method with the right parameter types
        await dataProvider.addFundAllocation(
          widget.corruptionCase.id,  // int caseId
          _nameController.text,      // String author
          _suggestionController.text // String suggestion
        );
        
        // Clear the form
        _nameController.clear();
        _suggestionController.clear();
        
        // Show confirmation
        if (mounted) {
          ScaffoldMessenger.of(context).showSnackBar(
            const SnackBar(
              content: Text('Your suggestion has been submitted. Thank you!'),
              backgroundColor: Colors.green,
            ),
          );
        }
        
        // Collapse the form
        setState(() {
          _isExpanded = false;
          _animationController.reverse();
        });
      } catch (e) {
        // Show error if submission fails
        if (mounted) {
          ScaffoldMessenger.of(context).showSnackBar(
            SnackBar(
              content: Text('Error submitting suggestion: $e'),
              backgroundColor: Colors.red,
            ),
          );
        }
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    
    return Card(
      margin: const EdgeInsets.all(16),
      elevation: 2,
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Icon(
                  Icons.lightbulb_outline,
                  color: theme.colorScheme.primary,
                ),
                const SizedBox(width: 8),
                Text(
                  'Fund Reallocation Suggestions',
                  style: theme.textTheme.titleLarge,
                ),
                const Spacer(),
                TextButton.icon(
                  icon: Icon(_isExpanded ? Icons.expand_less : Icons.expand_more),
                  label: Text(_isExpanded ? 'Hide Form' : 'Suggest'),
                  onPressed: _toggleExpand,
                ),
              ],
            ),
            
            const SizedBox(height: 8),
            Text(
              'How would you reallocate the funds involved in this case?',
              style: theme.textTheme.bodyMedium,
            ),
            
            // Expandable Form
            SizeTransition(
              sizeFactor: _animationController,
              child: Padding(
                padding: const EdgeInsets.symmetric(vertical: 16),
                child: Form(
                  key: _formKey,
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      TextFormField(
                        controller: _nameController,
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
                      ),
                      const SizedBox(height: 16),
                      TextFormField(
                        controller: _suggestionController,
                        decoration: const InputDecoration(
                          labelText: 'Your Suggestion',
                          border: OutlineInputBorder(),
                          hintText: 'How would you allocate these funds better?',
                        ),
                        maxLines: 3,
                        validator: (value) {
                          if (value == null || value.isEmpty) {
                            return 'Please enter your suggestion';
                          }
                          if (value.length < 10) {
                            return 'Please provide a more detailed suggestion';
                          }
                          return null;
                        },
                      ),
                      const SizedBox(height: 16),
                      ElevatedButton(
                        onPressed: _submitSuggestion,
                        child: const Text('Submit Suggestion'),
                      ),
                    ],
                  ),
                ),
              ),
            ),
            
            // Existing Suggestions
            const Divider(),
            Text(
              'Top Suggestions',
              style: theme.textTheme.titleMedium,
            ),
            const SizedBox(height: 8),
            
            // Use a dedicated ListView builder with its own controller
            SizedBox(
              height: 300,
              child: widget.corruptionCase.fundAllocations.isEmpty
                ? Center(
                    child: Text(
                      'No suggestions yet. Be the first to make a suggestion!',
                      style: theme.textTheme.bodyMedium?.copyWith(
                        fontStyle: FontStyle.italic,
                        color: theme.colorScheme.onSurfaceVariant,
                      ),
                    ),
                  )
                : ListView.builder(
                  // Each ListView should have its own controller
                  // Do NOT share controllers across multiple scrollable widgets
                  itemCount: widget.corruptionCase.fundAllocations.length,
                  shrinkWrap: true,
                  physics: const ClampingScrollPhysics(),
                  itemBuilder: (context, index) {
                    final allocation = widget.corruptionCase.fundAllocations[index];
                    return _buildAllocationItem(allocation, theme);
                  },
                ),
            ),
          ],
        ),
      ),
    );
  }
  
  Widget _buildAllocationItem(FundAllocation allocation, ThemeData theme) {
    return Card(
      margin: const EdgeInsets.only(bottom: 8),
      child: Padding(
        padding: const EdgeInsets.all(12),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Icon(
                  Icons.person,
                  size: 16,
                  color: theme.colorScheme.secondary,
                ),
                const SizedBox(width: 8),
                Text(
                  allocation.author,
                  style: theme.textTheme.titleSmall?.copyWith(
                    fontWeight: FontWeight.bold,
                  ),
                ),
                const Spacer(),
                Text(
                  'Net votes: ${allocation.upvotes - allocation.downvotes}',
                  style: theme.textTheme.bodySmall,
                ),
              ],
            ),
            const SizedBox(height: 8),
            Text(allocation.suggestion),
            const SizedBox(height: 8),
            Row(
              mainAxisAlignment: MainAxisAlignment.end,
              children: [
                IconButton(
                  icon: const Icon(Icons.thumb_up_outlined),
                  onPressed: () => _voteOnAllocation(allocation.id, true),
                  tooltip: 'Upvote',
                  visualDensity: VisualDensity.compact,
                ),
                Text('${allocation.upvotes}'),
                const SizedBox(width: 16),
                IconButton(
                  icon: const Icon(Icons.thumb_down_outlined),
                  onPressed: () => _voteOnAllocation(allocation.id, false),
                  tooltip: 'Downvote',
                  visualDensity: VisualDensity.compact,
                ),
                Text('${allocation.downvotes}'),
              ],
            ),
          ],
        ),
      ),
    );
  }
  
  void _voteOnAllocation(int allocationId, bool isUpvote) async {
    try {
      final dataProvider = Provider.of<DataProvider>(context, listen: false);
      await dataProvider.voteFundAllocation(allocationId, isUpvote);
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text('Error recording vote: $e'),
            backgroundColor: Colors.red,
          ),
        );
      }
    }
  }
} 