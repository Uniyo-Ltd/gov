import { exec } from 'child_process';
import { promises as fs } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';
import { promisify } from 'util';

const execAsync = promisify(exec);
const __dirname = dirname(fileURLToPath(import.meta.url));

interface MP {
  name: string;
  photoUrl: string;
  committee: string;
}

interface Transaction {
  amount: number;
  description: string;
  date: string;
  mpName: string;
  goal: string;
  timeline: string;
  company: string;
  sector: string;
  subcategory: string;
}

// Lithuanian name components for generating realistic names
const firstNames = [
  'Jonas', 'Petras', 'Antanas', 'Juozas', 'Vytautas',
  'Mindaugas', 'Algirdas', 'Gediminas', 'Kęstutis', 'Rimas',
  'Ona', 'Marija', 'Janina', 'Irena', 'Aldona',
  'Daiva', 'Rasa', 'Jūratė', 'Kristina', 'Lina'
];

const lastNames = [
  'Kazlauskas', 'Petrauskas', 'Jankauskas', 'Butkus', 'Paulauskas',
  'Vasiliauskas', 'Žukauskas', 'Urbonas', 'Kavaliauskas', 'Balčiūnas',
  'Kazlauskienė', 'Petrauskienė', 'Jankauskienė', 'Butkienė', 'Paulauskienė',
  'Vasiliauskienė', 'Žukauskienė', 'Urbonienė', 'Kavaliauskienė', 'Balčiūnienė'
];

const committees = [
  'Aplinkos apsaugos komitetas',
  'Audito komitetas',
  'Biudžeto ir finansų komitetas',
  'Ekonomikos komitetas',
  'Energetikos ir darnios plėtros komitetas',
  'Europos reikalų komitetas',
  'Kultūros komitetas',
  'Nacionalinio saugumo ir gynybos komitetas',
  'Socialinių reikalų ir darbo komitetas',
  'Sveikatos reikalų komitetas',
  'Švietimo ir mokslo komitetas',
  'Teisės ir teisėtvarkos komitetas',
  'Užsienio reikalų komitetas',
  'Valstybės valdymo ir savivaldybių komitetas',
  'Žmogaus teisių komitetas'
];

const sectors = [
  'Transportas',
  'Švietimas',
  'Sveikatos apsauga',
  'Socialinė apsauga',
  'Aplinkos apsauga',
  'Kultūra',
  'Viešasis saugumas',
  'Ekonomika',
  'Žemės ūkis'
];

const subcategories = {
  'Transportas': ['Kuras', 'Automobilių nuoma', 'Viešasis transportas', 'Taksi paslaugos'],
  'Švietimas': ['Mokymo priemonės', 'Konferencijos', 'Seminarai', 'Kvalifikacijos kėlimas'],
  'Sveikatos apsauga': ['Medicininės paslaugos', 'Vaistai', 'Sveikatos draudimas'],
  'Socialinė apsauga': ['Socialinė parama', 'Pensijos', 'Pašalpos'],
  'Aplinkos apsauga': ['Atliekų tvarkymas', 'Žalioji energija', 'Aplinkosauga'],
  'Kultūra': ['Renginiai', 'Muziejai', 'Teatrai', 'Koncertai'],
  'Viešasis saugumas': ['Apsaugos paslaugos', 'Saugos sistemos', 'Mokymai'],
  'Ekonomika': ['Konsultacijos', 'Tyrimai', 'Analizės'],
  'Žemės ūkis': ['Ūkio technika', 'Sėklos', 'Trąšos']
};

const companies = [
  'UAB "Lietuvos energija"',
  'AB "Lietuvos geležinkeliai"',
  'UAB "Maxima LT"',
  'AB "Telia Lietuva"',
  'UAB "Vilniaus viešasis transportas"',
  'UAB "Bitė Lietuva"',
  'AB "Lietuvos paštas"',
  'UAB "Circle K Lietuva"',
  'UAB "Rimi Lietuva"',
  'UAB "Kesko Senukai Lithuania"'
];

function generateRandomMP(): MP {
  const firstName = firstNames[Math.floor(Math.random() * firstNames.length)];
  const lastName = lastNames[Math.floor(Math.random() * lastNames.length)];
  const committee = committees[Math.floor(Math.random() * committees.length)];
  
  return {
    name: `${firstName} ${lastName}`,
    photoUrl: `https://www.lrs.lt/sip/portal.show?p_r=8801&p_k=1&p_a=${firstName.toLowerCase()}_${lastName.toLowerCase()}`,
    committee
  };
}

function generateRandomDate(start: Date, end: Date): string {
  const date = new Date(start.getTime() + Math.random() * (end.getTime() - start.getTime()));
  return date.toISOString().split('T')[0];
}

function generateRandomTransaction(mp: MP): Transaction {
  const sector = sectors[Math.floor(Math.random() * sectors.length)];
  const subcategoriesForSector = subcategories[sector as keyof typeof subcategories];
  const subcategory = subcategoriesForSector[Math.floor(Math.random() * subcategoriesForSector.length)];
  
  // Generate amount between 1000 and 50000 EUR for more significant transactions
  const amount = Math.round((Math.random() * 49000 + 1000) * 100) / 100;
  
  return {
    amount,
    description: `${subcategory} - ${sector}`,
    date: generateRandomDate(new Date('2024-01-01'), new Date('2024-02-25')),
    mpName: mp.name,
    goal: 'Parlamentinė veikla',
    timeline: '2024 m. I ketvirtis',
    company: companies[Math.floor(Math.random() * companies.length)],
    sector,
    subcategory
  };
}

async function generateSampleData() {
  console.log('Trying to scrape real data from Lithuanian government websites...');
  
  try {
    // Create data directory
    const dataDir = join(__dirname, '../data');
    await fs.mkdir(dataDir, { recursive: true });
    
    // Try running the real data scrapers
    try {
      console.log('Attempting to run MP scraper...');
      await execAsync('node scripts/scrape-mps.js');
      
      console.log('Attempting to run budget scraper...');
      await execAsync('node scripts/scrape-budget.js');
      
      console.log('Successfully scraped real data!');
      return;
    } catch (scrapingError) {
      console.error('Error during real data scraping:', scrapingError);
      console.log('Falling back to generating mock data...');
    }
    
    // Fallback to mock data generation if scraping fails
    // Generate 30 unique MPs (reduced from 141 for better visualization)
    const mps: MP[] = Array.from({ length: 30 }, () => generateRandomMP());
    
    // Generate 100 transactions (reduced from 1000)
    const transactions: Transaction[] = [];
    for (let i = 0; i < 100; i++) {
      const mp = mps[Math.floor(Math.random() * mps.length)];
      transactions.push(generateRandomTransaction(mp));
    }
    
    // Save data
    await fs.writeFile(
      join(dataDir, 'scraped-mps.json'),
      JSON.stringify(mps, null, 2)
    );
    
    await fs.writeFile(
      join(dataDir, 'scraped-transactions.json'),
      JSON.stringify(transactions, null, 2)
    );
    
    console.log('Sample data generated successfully');
    console.log(`Generated ${mps.length} MPs and ${transactions.length} transactions`);
    
  } catch (error) {
    console.error('Failed to generate sample data:', error);
    process.exit(1);
  }
}

generateSampleData();