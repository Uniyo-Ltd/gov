import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'screens/home_screen.dart';
import 'screens/corruption_list_screen.dart';
import 'screens/corruption_detail_screen.dart';
import 'screens/about_screen.dart';
import 'providers/theme_provider.dart';
import 'providers/data_provider.dart';

class LithuaniaTaxTransparencyApp extends StatelessWidget {
  const LithuaniaTaxTransparencyApp({Key? key}) : super(key: key);

  @override
  Widget build(BuildContext context) {
    final ThemeProvider themeProvider = Provider.of<ThemeProvider>(context);
    final DataProvider dataProvider = Provider.of<DataProvider>(context);
    
    return MaterialApp(
      title: 'Lithuania Tax Transparency',
      debugShowCheckedModeBanner: false,
      theme: themeProvider.lightTheme,
      darkTheme: themeProvider.darkTheme,
      themeMode: themeProvider.themeMode,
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
              'assets/images/logo.png',
              width: 150,
              height: 150,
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
            const CircularProgressIndicator(),
            const SizedBox(height: 16),
            const Text('Loading data...'),
            
            // Error display
            Consumer<DataProvider>(
              builder: (context, dataProvider, child) {
                if (dataProvider.error.isNotEmpty) {
                  return Padding(
                    padding: const EdgeInsets.all(16.0),
                    child: Text(
                      'Error: ${dataProvider.error}',
                      style: const TextStyle(
                        color: Colors.red,
                        fontWeight: FontWeight.bold,
                      ),
                      textAlign: TextAlign.center,
                    ),
                  );
                }
                return const SizedBox.shrink();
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