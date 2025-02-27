// This is a basic widget test file.
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:lithuania_tax_transparency/app/app.dart';

void main() {
  testWidgets('App should build without errors', (WidgetTester tester) async {
    // Build our app and trigger a frame.
    await tester.pumpWidget(const LithuaniaTaxTransparencyApp());
    expect(find.byType(MaterialApp), findsOneWidget);
  });
} 