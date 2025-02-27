// This script is added to bridge between index.html and the compiled Flutter code
// It helps with initialization and configuration

// Notify that Flutter has been initialized
if (window.flutterEngineInitialized) {
  window.flutterEngineInitialized();
}

// Set _flutter.buildConfig
if (window._flutter) {
  window._flutter.buildConfig = window.flutterConfiguration || {};
} 