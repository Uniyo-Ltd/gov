import 'dart:math';
import 'package:flutter/material.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:intl/intl.dart';
import '../models/mp.dart';
import '../models/transaction.dart';

class CorruptionVisualization extends StatefulWidget {
  final MP mp;
  final List<Transaction> transactions;

  const CorruptionVisualization({
    super.key,
    required this.mp,
    required this.transactions,
  });

  @override
  State<CorruptionVisualization> createState() => _CorruptionVisualizationState();
}

class _CorruptionVisualizationState extends State<CorruptionVisualization> with SingleTickerProviderStateMixin {
  late AnimationController _controller;
  List<_Entity> _entities = [];
  List<_Connection> _connections = [];
  List<_TransactionAnimation> _transactionAnimations = [];
  
  @override
  void initState() {
    super.initState();
    _controller = AnimationController(
      vsync: this,
      duration: const Duration(seconds: 30),
    )..repeat();
    
    _buildEntitiesAndConnections();
  }
  
  @override
  void didUpdateWidget(CorruptionVisualization oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.mp.id != widget.mp.id || 
        oldWidget.transactions != widget.transactions) {
      _buildEntitiesAndConnections();
    }
  }
  
  void _buildEntitiesAndConnections() {
    // Reset lists
    _entities = [];
    _connections = [];
    _transactionAnimations = [];
    
    // Create MP entity in the center
    final mpEntity = _Entity(
      id: widget.mp.id,
      name: widget.mp.name,
      type: _EntityType.mp,
      position: const Offset(0.5, 0.5), // Center
    );
    _entities.add(mpEntity);
    
    // Extract unique sources and recipients from transactions
    final sources = <String>{};
    final recipients = <String>{};
    
    for (final transaction in widget.transactions) {
      sources.add(transaction.source);
      recipients.add(transaction.recipient);
    }
    
    // Create entities for sources (placed on left side)
    final sourcesList = sources.toList();
    for (int i = 0; i < sourcesList.length; i++) {
      final yPos = (i + 1) / (sourcesList.length + 1);
      _entities.add(_Entity(
        id: 'source-${sourcesList[i]}',
        name: sourcesList[i],
        type: _EntityType.source,
        position: Offset(0.1, yPos),
      ));
    }
    
    // Create entities for recipients (placed on right side)
    final recipientsList = recipients.toList();
    for (int i = 0; i < recipientsList.length; i++) {
      final yPos = (i + 1) / (recipientsList.length + 1);
      _entities.add(_Entity(
        id: 'recipient-${recipientsList[i]}',
        name: recipientsList[i],
        type: _EntityType.recipient,
        position: Offset(0.9, yPos),
      ));
    }
    
    // Create connections between entities based on transactions
    for (final transaction in widget.transactions) {
      // Find source entity
      final sourceEntity = _entities.firstWhere(
        (e) => e.id == 'source-${transaction.source}',
        orElse: () => throw Exception('Source entity not found: ${transaction.source}'),
      );
      
      // Find recipient entity
      final recipientEntity = _entities.firstWhere(
        (e) => e.id == 'recipient-${transaction.recipient}',
        orElse: () => throw Exception('Recipient entity not found: ${transaction.recipient}'),
      );
      
      // Create connections
      final sourceToMpConnection = _Connection(
        source: sourceEntity,
        target: mpEntity,
        amount: transaction.amount,
        transaction: transaction,
      );
      
      final mpToRecipientConnection = _Connection(
        source: mpEntity,
        target: recipientEntity,
        amount: transaction.amount,
        transaction: transaction,
      );
      
      _connections.add(sourceToMpConnection);
      _connections.add(mpToRecipientConnection);
      
      // Create transaction animations
      _transactionAnimations.add(_TransactionAnimation(
        connection: sourceToMpConnection,
        controller: _controller,
        startDelay: Random().nextDouble() * 0.5,
        duration: 0.2 + Random().nextDouble() * 0.3,
      ));
      
      _transactionAnimations.add(_TransactionAnimation(
        connection: mpToRecipientConnection,
        controller: _controller,
        startDelay: Random().nextDouble() * 0.5 + 0.5,
        duration: 0.2 + Random().nextDouble() * 0.3,
      ));
    }
  }
  
  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return LayoutBuilder(
      builder: (context, constraints) {
        return Stack(
          children: [
            // Connections
            ..._connections.map((connection) => _buildConnection(connection, constraints)),
            
            // Animated transactions
            ..._transactionAnimations.map((transactionAnimation) => _buildAnimatedTransaction(transactionAnimation, constraints)),
            
            // Entities
            ..._entities.map((entity) => _buildEntity(entity, constraints)),
          ],
        );
      },
    );
  }
  
  List<_Entity> get entities => _entities;
  List<_Connection> get connections => _connections;
  List<_TransactionAnimation> get transactions => _transactionAnimations;
  
  Widget _buildEntity(_Entity entity, BoxConstraints constraints) {
    final position = Offset(
      entity.position.dx * constraints.maxWidth,
      entity.position.dy * constraints.maxHeight,
    );
    
    Color color;
    IconData icon;
    
    switch (entity.type) {
      case _EntityType.mp:
        color = Colors.orange;
        icon = Icons.person;
      case _EntityType.source:
        color = Colors.blue;
        icon = Icons.account_balance;
      case _EntityType.recipient:
        color = Colors.green;
        icon = Icons.business;
    }
    
    return Positioned(
      left: position.dx - 50,
      top: position.dy - 30,
      child: Container(
        width: 100,
        padding: const EdgeInsets.all(8),
        decoration: BoxDecoration(
          color: color.withOpacity(0.9),
          borderRadius: BorderRadius.circular(8),
          boxShadow: [
            BoxShadow(
              color: Colors.black26,
              blurRadius: 5,
              offset: const Offset(0, 2),
            ),
          ],
        ),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(icon, color: Colors.white),
            const SizedBox(height: 4),
            Text(
              entity.name,
              textAlign: TextAlign.center,
              maxLines: 2,
              overflow: TextOverflow.ellipsis,
              style: const TextStyle(
                color: Colors.white,
                fontWeight: FontWeight.bold,
                fontSize: 12,
              ),
            ),
          ],
        ),
      ),
    );
  }
  
  Widget _buildConnection(_Connection connection, BoxConstraints constraints) {
    final start = Offset(
      connection.source.position.dx * constraints.maxWidth,
      connection.source.position.dy * constraints.maxHeight,
    );
    
    final end = Offset(
      connection.target.position.dx * constraints.maxWidth,
      connection.target.position.dy * constraints.maxHeight,
    );
    
    // Calculate stroke width based on amount (for visualization)
    final strokeWidth = 1.0 + (connection.amount / 10000.0).clamp(1.0, 6.0);
    
    return CustomPaint(
      size: Size(constraints.maxWidth, constraints.maxHeight),
      painter: _ConnectionPainter(
        start: start,
        end: end,
        color: Colors.grey.withOpacity(0.3),
        strokeWidth: strokeWidth,
      ),
    );
  }
  
  Widget _buildAnimatedTransaction(_TransactionAnimation transactionAnimation, BoxConstraints constraints) {
    return AnimatedBuilder(
      animation: _controller,
      builder: (context, child) {
        // Calculate current position
        final progress = transactionAnimation.progress;
        if (progress <= 0 || progress >= 1) {
          return const SizedBox.shrink();
        }
        
        final connection = transactionAnimation.connection;
        final start = Offset(
          connection.source.position.dx * constraints.maxWidth,
          connection.source.position.dy * constraints.maxHeight,
        );
        
        final end = Offset(
          connection.target.position.dx * constraints.maxWidth,
          connection.target.position.dy * constraints.maxHeight,
        );
        
        final currentPosition = Offset(
          start.dx + (end.dx - start.dx) * progress,
          start.dy + (end.dy - start.dy) * progress,
        );
        
        final formatter = NumberFormat('#,###');
        final amount = formatter.format(connection.amount);
        
        return Positioned(
          left: currentPosition.dx - 25,
          top: currentPosition.dy - 12,
          child: Container(
            padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
            decoration: BoxDecoration(
              color: Theme.of(context).colorScheme.primary,
              borderRadius: BorderRadius.circular(12),
            ),
            child: Text(
              '€$amount',
              style: const TextStyle(
                color: Colors.white,
                fontWeight: FontWeight.bold,
                fontSize: 10,
              ),
            ),
          ).animate().fadeIn(duration: 300.ms),
        );
      },
    );
  }
}

class _ConnectionPainter extends CustomPainter {
  final Offset start;
  final Offset end;
  final Color color;
  final double strokeWidth;
  
  _ConnectionPainter({
    required this.start,
    required this.end,
    required this.color,
    required this.strokeWidth,
  });
  
  @override
  void paint(Canvas canvas, Size size) {
    final paint = Paint()
      ..color = color
      ..strokeWidth = strokeWidth
      ..style = PaintingStyle.stroke;
    
    canvas.drawLine(start, end, paint);
  }
  
  @override
  bool shouldRepaint(_ConnectionPainter oldDelegate) {
    return start != oldDelegate.start ||
        end != oldDelegate.end ||
        color != oldDelegate.color ||
        strokeWidth != oldDelegate.strokeWidth;
  }
}

class _Entity {
  final dynamic id;
  final String name;
  final _EntityType type;
  final Offset position;
  
  _Entity({
    required this.id,
    required this.name,
    required this.type,
    required this.position,
  });
}

enum _EntityType {
  mp,
  source,
  recipient,
}

class _Connection {
  final _Entity source;
  final _Entity target;
  final double amount;
  final Transaction transaction;
  
  _Connection({
    required this.source,
    required this.target,
    required this.amount,
    required this.transaction,
  });
}

class _TransactionAnimation {
  final _Connection connection;
  final AnimationController controller;
  final double startDelay;
  final double duration;
  
  _TransactionAnimation({
    required this.connection,
    required this.controller,
    required this.startDelay,
    required this.duration,
  });
  
  double get progress {
    final animValue = controller.value;
    final startPoint = startDelay;
    final endPoint = startDelay + duration;
    
    if (animValue < startPoint) {
      return 0;
    } else if (animValue > endPoint) {
      return 0; // Restart
    } else {
      return (animValue - startPoint) / duration;
    }
  }
} 