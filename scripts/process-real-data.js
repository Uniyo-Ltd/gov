import { exec } from 'child_process';
import { promises as fs } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { promisify } from 'util';

const execAsync = promisify(exec);
const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function runWithRetry(command, description, maxRetries = 3) {
  let attempts = 0;
  
  while (attempts < maxRetries) {
    try {
      console.log(`\n📋 Running: ${description} (attempt ${attempts + 1}/${maxRetries})`);
      console.log(`$ ${command}`);
      
      const { stdout, stderr } = await execAsync(command);
      
      if (stdout) console.log(stdout);
      if (stderr) console.error(stderr);
      
      console.log(`✅ ${description} completed successfully`);
      return true;
    } catch (error) {
      attempts++;
      console.error(`❌ Error in ${description} (attempt ${attempts}/${maxRetries}):`);
      console.error(error.message);
      
      if (attempts >= maxRetries) {
        console.error(`⚠️ Failed to complete ${description} after ${maxRetries} attempts.`);
        return false;
      }
      
      console.log(`⏳ Retrying in 2 seconds...`);
      await new Promise(resolve => setTimeout(resolve, 2000));
    }
  }
}

async function ensureDirectories() {
  const dataDir = path.join(path.dirname(__dirname), 'data');
  const publicDir = path.join(path.dirname(__dirname), 'public');
  
  await fs.mkdir(dataDir, { recursive: true });
  await fs.mkdir(publicDir, { recursive: true });
  
  console.log('✅ Ensured data and public directories exist');
}

async function processRealData() {
  console.log('\n🚀 Starting enhanced data scraping process for Lithuanian tax data...\n');
  
  try {
    // Ensure directories exist
    await ensureDirectories();
    
    // Step 1: Scrape MP data
    const mpScraperSuccess = await runWithRetry(
      'node scripts/scrape-mps.js',
      'MP data scraping'
    );
    
    if (!mpScraperSuccess) {
      console.log('⚠️ MP scraping had issues, but continuing with available data...');
    }
    
    // Step 2: Scrape budget/transaction data
    const budgetScraperSuccess = await runWithRetry(
      'node scripts/scrape-budget.js',
      'Budget data scraping'
    );
    
    if (!budgetScraperSuccess) {
      console.log('⚠️ Budget scraping had issues, but continuing with available data...');
    }
    
    // Step 3: Generate SQLite database
    const dbGenerationSuccess = await runWithRetry(
      'tsx scripts/generate-db.ts',
      'Database generation'
    );
    
    if (!dbGenerationSuccess) {
      console.error('❌ Failed to generate database. Process cannot continue.');
      process.exit(1);
    }
    
    // Step 4: Run ML corruption detection
    // Use python3 if available, fall back to python if not
    let mlSuccess = await runWithRetry(
      'python3 scripts/detect-corruption.py',
      'ML corruption detection'
    );
    
    // If python3 fails, try with python
    if (!mlSuccess) {
      mlSuccess = await runWithRetry(
        'python scripts/detect-corruption.py',
        'ML corruption detection with python instead of python3'
      );
    }
    
    if (!mlSuccess) {
      console.log('⚠️ ML processing had issues, corruption detection features may be limited.');
    }
    
    // Verify data files exist
    const requiredFiles = [
      'data/scraped-mps.json',
      'data/scraped-transactions.json',
      'public/database.sqlite'
    ];
    
    let allFilesExist = true;
    
    for (const file of requiredFiles) {
      try {
        await fs.access(path.join(path.dirname(__dirname), file));
        console.log(`✅ Verified ${file} exists`);
      } catch (error) {
        console.error(`❌ Required file ${file} is missing!`);
        allFilesExist = false;
      }
    }
    
    if (allFilesExist) {
      console.log('\n🎉 Real data processing completed successfully!');
      console.log('Your app is now ready to visualize Lithuanian tax data.');
      console.log('\nStart the development server with:');
      console.log('$ npm run dev');
    } else {
      console.error('\n⚠️ Process completed with warnings. Some files may be missing.');
      console.log('The app may still work but with limited functionality.');
    }
    
  } catch (error) {
    console.error('❌ Unexpected error during data processing:');
    console.error(error);
    process.exit(1);
  }
}

// Run the process
processRealData(); 