import 'package:flutter/material.dart';

class RiskIndicator extends StatelessWidget {
  final double riskScore;
  final double size;
  final bool showText;

  const RiskIndicator({
    Key? key,
    required this.riskScore,
    this.size = 36.0,
    this.showText = false,
  }) : super(key: key);

  @override
  Widget build(BuildContext context) {
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        Container(
          width: size,
          height: size,
          decoration: BoxDecoration(
            shape: BoxShape.circle,
            color: _getRiskColor(),
            boxShadow: [
              BoxShadow(
                color: Colors.black.withOpacity(0.2),
                blurRadius: 2,
                offset: const Offset(0, 1),
              ),
            ],
          ),
          child: Center(
            child: Text(
              (riskScore * 100).toStringAsFixed(0),
              style: TextStyle(
                color: Colors.white,
                fontWeight: FontWeight.bold,
                fontSize: size * 0.4,
              ),
            ),
          ),
        ),
        if (showText) ...[
          const SizedBox(width: 8),
          Text(
            _getRiskLabel(),
            style: TextStyle(
              color: _getRiskColor(),
              fontWeight: FontWeight.bold,
            ),
          ),
        ],
      ],
    );
  }

  Color _getRiskColor() {
    if (riskScore < 0.3) {
      return Colors.green;
    } else if (riskScore < 0.6) {
      return Colors.orange;
    } else {
      return Colors.red;
    }
  }

  String _getRiskLabel() {
    if (riskScore < 0.3) {
      return 'Low Risk';
    } else if (riskScore < 0.6) {
      return 'Medium Risk';
    } else {
      return 'High Risk';
    }
  }
} 