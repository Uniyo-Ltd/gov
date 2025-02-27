import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../screens/home_screen.dart';
import '../screens/corruption_list_screen.dart';
import '../screens/corruption_detail_screen.dart';
import '../screens/about_screen.dart';
import '../providers/theme_provider.dart';
import '../providers/data_provider.dart';

class LithuaniaTaxTransparencyApp extends StatelessWidget {
  const LithuaniaTaxTransparencyApp({Key? key}) : super(key: key);

  @override
  Widget build(BuildContext context) {
    final ThemeProvider themeProvider = Provider.of<ThemeProvider>(context);
    final DataProvider dataProvider = Provider.of<DataProvider>(context);
    
    return MaterialApp(
      title: 'Lithuania Tax Transparency',
      debugShowCheckedModeBanner: false,
      theme: ThemeData(
        useMaterial3: true,
        colorScheme: ColorScheme.fromSeed(
          seedColor: const Color(0xFFFFB400), // Yellow from Lithuanian flag
          primary: const Color(0xFFFFB400), // Yellow
          secondary: const Color(0xFF006A44), // Green
          tertiary: const Color(0xFFBE0A2F), // Red
          brightness: Brightness.light,
        ),
        appBarTheme: const AppBarTheme(
          centerTitle: true,
          elevation: 4,
          backgroundColor: Color(0xFFFFB400),
          foregroundColor: Colors.black,
        ),
        cardTheme: CardThemeData(
          elevation: 3,
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(12),
          ),
        ),
        buttonTheme: ButtonThemeData(
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(8),
          ),
        ),
      ),
      darkTheme: ThemeData(
        useMaterial3: true,
        colorScheme: ColorScheme.fromSeed(
          seedColor: const Color(0xFFFFB400), // Yellow from Lithuanian flag
          primary: const Color(0xFFFFB400), // Yellow
          secondary: const Color(0xFF006A44), // Green
          tertiary: const Color(0xFFBE0A2F), // Red
          brightness: Brightness.dark,
        ),
        appBarTheme: const AppBarTheme(
          centerTitle: true,
          elevation: 4,
          backgroundColor: Color(0xFF1E1E1E),
          foregroundColor: Color(0xFFFFB400),
        ),
        cardTheme: CardThemeData(
          elevation: 3,
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(12),
          ),
        ),
        buttonTheme: ButtonThemeData(
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(8),
          ),
        ),
      ),
      themeMode: themeProvider.isDarkMode ? ThemeMode.dark : ThemeMode.light,
      home: dataProvider.isLoading 
          ? const LoadingScreen() 
          : const AppNavigator(),
      routes: {
        '/home': (context) => const HomeScreen(),
        '/cases': (context) => const CorruptionListScreen(),
        '/about': (context) => const AboutScreen(),
      },
      onGenerateRoute: (settings) {
        if (settings.name?.startsWith('/case/') ?? false) {
          final caseId = int.tryParse(settings.name!.substring(6));
          if (caseId != null) {
            final corruptionCase = dataProvider.corruptionCases
                .firstWhere((c) => c.id == caseId, 
                    orElse: () => dataProvider.corruptionCases.first);
            
            return MaterialPageRoute(
              builder: (context) => CorruptionDetailScreen(
                corruptionCase: corruptionCase,
              ),
            );
          }
        }
        return null;
      },
    );
  }
}

class LoadingScreen extends StatelessWidget {
  const LoadingScreen({Key? key}) : super(key: key);

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: Center(
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Image.asset(
              'assets/images/lithuania_flag.png',
              width: 150,
              height: 150,
              errorBuilder: (context, error, stackTrace) => 
                const Icon(Icons.public, size: 150, color: Color(0xFFFFB400)),
            ),
            const SizedBox(height: 32),
            const Text(
              'Lithuania Tax Transparency',
              style: TextStyle(
                fontSize: 24,
                fontWeight: FontWeight.bold,
              ),
            ),
            const SizedBox(height: 16),
            Consumer<DataProvider>(
              builder: (context, dataProvider, child) {
                // Show progress with loading text
                if (dataProvider.isLoading) {
                  return Column(
                    children: [
                      const CircularProgressIndicator(),
                      const SizedBox(height: 16),
                      const Text('Loading data...'),
                    ],
                  );
                } 
                
                // Show error if one occurred during loading
                if (dataProvider.error.isNotEmpty) {
                  return Column(
                    children: [
                      const Icon(
                        Icons.error_outline,
                        color: Colors.red,
                        size: 48,
                      ),
                      const SizedBox(height: 16),
                      Padding(
                        padding: const EdgeInsets.all(16.0),
                        child: Column(
                          children: [
                            Text(
                              'Error Loading Data',
                              style: const TextStyle(
                                color: Colors.red,
                                fontWeight: FontWeight.bold,
                                fontSize: 18,
                              ),
                              textAlign: TextAlign.center,
                            ),
                            const SizedBox(height: 8),
                            Text(
                              dataProvider.error,
                              style: const TextStyle(
                                color: Colors.red,
                              ),
                              textAlign: TextAlign.center,
                            ),
                            const SizedBox(height: 16),
                            ElevatedButton(
                              onPressed: () {
                                // Try to refresh data
                                dataProvider.refreshData();
                              },
                              child: const Text('Retry'),
                            ),
                          ],
                        ),
                      ),
                    ],
                  );
                }
                
                // If no error but we're not loading, navigate to the app
                // This typically shouldn't happen, but just in case
                return const CircularProgressIndicator();
              },
            ),
          ],
        ),
      ),
    );
  }
}

class AppNavigator extends StatefulWidget {
  const AppNavigator({Key? key}) : super(key: key);

  @override
  _AppNavigatorState createState() => _AppNavigatorState();
}

class _AppNavigatorState extends State<AppNavigator> {
  int _currentIndex = 0;
  
  final List<Widget> _screens = [
    const HomeScreen(),
    const CorruptionListScreen(),
    const AboutScreen(),
  ];
  
  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: IndexedStack(
        index: _currentIndex,
        children: _screens,
      ),
      bottomNavigationBar: NavigationBar(
        destinations: const [
          NavigationDestination(
            icon: Icon(Icons.home_outlined),
            selectedIcon: Icon(Icons.home),
            label: 'Home',
          ),
          NavigationDestination(
            icon: Icon(Icons.search_outlined),
            selectedIcon: Icon(Icons.search),
            label: 'Cases',
          ),
          NavigationDestination(
            icon: Icon(Icons.info_outline),
            selectedIcon: Icon(Icons.info),
            label: 'About',
          ),
        ],
        selectedIndex: _currentIndex,
        onDestinationSelected: (index) {
          setState(() {
            _currentIndex = index;
          });
        },
      ),
    );
  }
} 