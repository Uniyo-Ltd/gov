// This is a basic widget test file.
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:provider/provider.dart';
import 'package:lithuania_tax_transparency/app/app.dart';
import 'package:lithuania_tax_transparency/providers/theme_provider.dart';
import 'package:lithuania_tax_transparency/providers/data_provider.dart';

void main() {
  testWidgets('App should build without errors', (WidgetTester tester) async {
    // Build our app and trigger a frame.
    await tester.pumpWidget(
      MultiProvider(
        providers: [
          ChangeNotifierProvider(create: (_) => ThemeProvider()),
          ChangeNotifierProvider(create: (_) => DataProvider()),
        ],
        child: const LithuaniaTaxTransparencyApp(),
      ),
    );
    
    // Verify that the app builds
    expect(find.byType(MaterialApp), findsOneWidget);
  });
} 