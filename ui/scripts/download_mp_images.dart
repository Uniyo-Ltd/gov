import 'dart:convert';
import 'dart:io';
import 'package:http/http.dart' as http;
import 'package:path/path.dart' as path;

// This script downloads MP images from the scraped-mps.json file
// and saves them to the assets/images/real_mps directory to avoid CORS issues

Future<void> main() async {
  // Read the scraped-mps.json file
  final file = File('assets/data/scraped-mps.json');
  if (!await file.exists()) {
    print('Error: scraped-mps.json file not found');
    return;
  }

  final jsonString = await file.readAsString();
  final List<dynamic> mpsData = json.decode(jsonString);
  
  // Create the directory if it doesn't exist
  final outputDir = Directory('assets/images/real_mps');
  if (!await outputDir.exists()) {
    await outputDir.create(recursive: true);
  }
  
  print('Downloading ${mpsData.length} MP images...');
  
  int success = 0;
  int failure = 0;
  
  for (int i = 0; i < mpsData.length; i++) {
    final mp = mpsData[i];
    final String imageUrl = mp['image_link'];
    final String fullName = mp['full_name'];
    final sanitizedName = _sanitizeFileName(fullName);
    
    // Use the sanitized name for the file name
    final outputPath = path.join(outputDir.path, '${sanitizedName}.jpg');
    
    try {
      print('Downloading image for $fullName (${i+1}/${mpsData.length})');
      final response = await http.get(Uri.parse(imageUrl));
      
      if (response.statusCode == 200) {
        await File(outputPath).writeAsBytes(response.bodyBytes);
        print('  Success: Saved to $outputPath');
        success++;
      } else {
        print('  Failed: HTTP status ${response.statusCode}');
        failure++;
      }
    } catch (e) {
      print('  Error downloading $imageUrl: $e');
      failure++;
    }
    
    // Add a small delay to avoid overwhelming the server
    await Future.delayed(Duration(milliseconds: 300));
  }
  
  print('Download complete:');
  print('  Success: $success');
  print('  Failure: $failure');
  
  // Also download the president image if not already present
  final presidentUrl = 'https://www.lrp.lt/data/public/uploads/2019/07/img_0404-copy.jpg';
  final presidentPath = 'assets/images/officials/president.jpg';
  
  if (!await File(presidentPath).exists()) {
    print('Downloading president image...');
    try {
      final response = await http.get(Uri.parse(presidentUrl));
      
      if (response.statusCode == 200) {
        final presidentDir = Directory('assets/images/officials');
        if (!await presidentDir.exists()) {
          await presidentDir.create(recursive: true);
        }
        
        await File(presidentPath).writeAsBytes(response.bodyBytes);
        print('  Success: Saved president image');
      } else {
        print('  Failed to download president image: HTTP status ${response.statusCode}');
      }
    } catch (e) {
      print('  Error downloading president image: $e');
    }
  }
}

String _sanitizeFileName(String name) {
  // Remove any characters that might cause issues in filenames
  return name
      .replaceAll(' ', '_')
      .replaceAll('-', '_')
      .replaceAll('.', '')
      .replaceAll(',', '')
      .replaceAll('ė', 'e')
      .replaceAll('ą', 'a')
      .replaceAll('č', 'c')
      .replaceAll('ę', 'e')
      .replaceAll('ė', 'e')
      .replaceAll('į', 'i')
      .replaceAll('š', 's')
      .replaceAll('ų', 'u')
      .replaceAll('ū', 'u')
      .replaceAll('ž', 'z')
      .toLowerCase();
} 