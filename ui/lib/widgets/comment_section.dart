import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:intl/intl.dart';
import '../models/corruption_case.dart';
import '../providers/data_provider.dart';

class CommentSection extends StatefulWidget {
  final CorruptionCase corruptionCase;

  const CommentSection({
    Key? key,
    required this.corruptionCase,
  }) : super(key: key);

  @override
  _CommentSectionState createState() => _CommentSectionState();
}

class _CommentSectionState extends State<CommentSection> {
  final _formKey = GlobalKey<FormState>();
  final _authorController = TextEditingController();
  final _commentController = TextEditingController();
  bool _isExpanded = false;

  @override
  void dispose() {
    _authorController.dispose();
    _commentController.dispose();
    super.dispose();
  }

  Future<void> _submitComment() async {
    if (_formKey.currentState!.validate()) {
      try {
        final dataProvider = Provider.of<DataProvider>(context, listen: false);
        await dataProvider.addComment(
          widget.corruptionCase.id,
          _authorController.text.trim(),
          _commentController.text.trim(),
        );
        
        // Clear form fields
        _authorController.clear();
        _commentController.clear();
        
        // Close the expansion tile
        setState(() {
          _isExpanded = false;
        });
        
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Comment added successfully')),
        );
      } catch (error) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text('Failed to add comment: $error'),
            backgroundColor: Colors.red,
          ),
        );
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final comments = widget.corruptionCase.comments;
    
    return Card(
      margin: const EdgeInsets.symmetric(vertical: 16.0),
      elevation: 2.0,
      child: Padding(
        padding: const EdgeInsets.all(16.0),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              'Public Comments',
              style: theme.textTheme.titleLarge,
            ),
            const SizedBox(height: 4.0),
            Text(
              'Join the discussion by adding your perspective',
              style: theme.textTheme.bodyMedium?.copyWith(
                color: theme.colorScheme.onSurface.withOpacity(0.7),
              ),
            ),
            const SizedBox(height: 16.0),
            
            // Display comments
            if (comments.isEmpty)
              Padding(
                padding: const EdgeInsets.symmetric(vertical: 16.0),
                child: Center(
                  child: Text(
                    'No comments yet. Be the first to share your perspective!',
                    style: theme.textTheme.bodyLarge?.copyWith(
                      fontStyle: FontStyle.italic,
                      color: theme.colorScheme.onSurface.withOpacity(0.6),
                    ),
                    textAlign: TextAlign.center,
                  ),
                ),
              )
            else
              ListView.separated(
                shrinkWrap: true,
                physics: const NeverScrollableScrollPhysics(),
                itemCount: comments.length,
                separatorBuilder: (context, index) => const Divider(),
                itemBuilder: (context, index) {
                  final comment = comments[index];
                  final dateFormatted = DateFormat.yMMMd().format(
                    DateTime.parse(comment.date)
                  );
                  
                  return Animate(
                    effects: [
                      FadeEffect(
                        delay: Duration(milliseconds: index * 100),
                        duration: const Duration(milliseconds: 300),
                      ),
                      SlideEffect(
                        delay: Duration(milliseconds: index * 100),
                        duration: const Duration(milliseconds: 300),
                        begin: const Offset(0.0, 0.1),
                        end: const Offset(0.0, 0.0),
                      ),
                    ],
                    child: Padding(
                      padding: const EdgeInsets.symmetric(vertical: 8.0),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Row(
                            mainAxisAlignment: MainAxisAlignment.spaceBetween,
                            children: [
                              Text(
                                comment.author,
                                style: theme.textTheme.titleMedium?.copyWith(
                                  fontWeight: FontWeight.bold,
                                ),
                              ),
                              Text(
                                dateFormatted,
                                style: theme.textTheme.bodySmall?.copyWith(
                                  color: theme.colorScheme.onSurface.withOpacity(0.6),
                                ),
                              ),
                            ],
                          ),
                          const SizedBox(height: 4.0),
                          Text(
                            comment.content,
                            style: theme.textTheme.bodyMedium,
                          ),
                        ],
                      ),
                    ),
                  );
                },
              ),
              
            const SizedBox(height: 16.0),
            const Divider(),
            
            // Add a comment form
            ExpansionTile(
              title: Text(
                'Add Your Comment',
                style: theme.textTheme.titleMedium,
              ),
              trailing: Icon(
                _isExpanded ? Icons.expand_less : Icons.expand_more,
                color: theme.colorScheme.primary,
              ),
              onExpansionChanged: (expanded) {
                setState(() {
                  _isExpanded = expanded;
                });
              },
              initiallyExpanded: _isExpanded,
              children: [
                Form(
                  key: _formKey,
                  child: Column(
                    children: [
                      TextFormField(
                        controller: _authorController,
                        decoration: const InputDecoration(
                          labelText: 'Your Name',
                          hintText: 'Enter your name',
                        ),
                        validator: (value) {
                          if (value == null || value.trim().isEmpty) {
                            return 'Please enter your name';
                          }
                          return null;
                        },
                      ),
                      const SizedBox(height: 16.0),
                      TextFormField(
                        controller: _commentController,
                        decoration: const InputDecoration(
                          labelText: 'Your Comment',
                          hintText: 'Share your thoughts or insights',
                          alignLabelWithHint: true,
                        ),
                        maxLines: 3,
                        validator: (value) {
                          if (value == null || value.trim().isEmpty) {
                            return 'Please enter a comment';
                          }
                          return null;
                        },
                      ),
                      const SizedBox(height: 16.0),
                      ElevatedButton(
                        onPressed: _submitComment,
                        child: const Text('Submit Comment'),
                      ),
                      const SizedBox(height: 8.0),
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
} 