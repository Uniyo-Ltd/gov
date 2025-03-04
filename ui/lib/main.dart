import 'package:flutter/material.dart';
import 'package:flutter_web_plugins/url_strategy.dart';
import 'package:provider/provider.dart';
import 'package:sqflite_common_ffi_web/sqflite_ffi_web.dart';
import 'package:sqflite/sqflite.dart';
import 'package:flutter/foundation.dart';
import 'providers/data_provider.dart';
import 'providers/settings_provider.dart';
import 'screens/home_screen.dart';
import 'screens/mp_list_screen.dart';
import 'screens/corruption_case_list_screen.dart';
import 'screens/budget_allocation_screen.dart';
import 'screens/lt_budget_screen.dart';
import 'screens/public_servant_list_screen.dart';
import 'screens/public_servant_detail_screen.dart';
import 'screens/company_search_screen.dart';

void main() async {
  WidgetsFlutterBinding.ensureInitialized();
  usePathUrlStrategy();

  // Set up error handling
  FlutterError.onError = (FlutterErrorDetails details) {
    FlutterError.presentError(details);
    debugPrint('Flutter error: ${details.exception}');
  };

  // Initialize SQLite for web with error handling
  try {
    if (kIsWeb) {
      databaseFactory = databaseFactoryFfiWeb;
    }
  } catch (e) {
    debugPrint('Failed to initialize web database: $e');
    // We'll continue with the app and our code will handle fallback
  }
  
  // Initialize data provider with fallback mechanisms
  final dataProvider = DataProvider();
  try {
    await dataProvider.initialize();
  } catch (e) {
    debugPrint('Error initializing data provider: $e');
    // The DataProvider will handle internal errors, so we can continue
  }
  
  runApp(
    MultiProvider(
      providers: [
        ChangeNotifierProvider.value(value: dataProvider),
        ChangeNotifierProvider(create: (_) => SettingsProvider()),
      ],
      child: Consumer<SettingsProvider>(
        builder: (context, settingsProvider, child) {
          return MaterialApp(
            title: 'Lithuania Tax Transparency',
            theme: settingsProvider.lightTheme,
            darkTheme: settingsProvider.darkTheme,
            themeMode: settingsProvider.themeMode,
            home: const HomeScreen(),
            routes: {
              HomeScreen.routeName: (ctx) => const HomeScreen(),
              MPListScreen.routeName: (ctx) => const MPListScreen(),
              CorruptionCaseListScreen.routeName: (ctx) => const CorruptionCaseListScreen(),
              BudgetAllocationScreen.routeName: (ctx) => const BudgetAllocationScreen(),
              LithuanianBudgetScreen.routeName: (ctx) => const LithuanianBudgetScreen(),
              PublicServantListScreen.routeName: (ctx) => const PublicServantListScreen(),
              PublicServantDetailScreen.routeName: (ctx) => const PublicServantDetailScreen(),
              CompanySearchScreen.routeName: (ctx) => const CompanySearchScreen(),
            },
          );
        },
      ),
    ),
  );
}
