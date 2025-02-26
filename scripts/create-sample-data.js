import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

// Get the current file's directory
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Sample MPs data
const mps = [];
for (let i = 1; i <= 20; i++) {
  mps.push({
    id: i,
    name: `Seimo narys ${i}`,
    committee: ['Finansų', 'Teisės', 'Sveikatos', 'Švietimo', 'Kultūros'][Math.floor(Math.random() * 5)],
    photoUrl: null
  });
}

// Sample transactions data
const transactions = [];
const sectors = ['Švietimas', 'Sveikatos apsauga', 'Socialinė apsauga', 'Krašto apsauga', 'Transportas'];
const companies = ['UAB Statybos', 'AB Energija', 'UAB IT Sprendimai', 'MB Konsultacijos', 'UAB Transporto paslaugos'];
const subcategories = [
  'Infrastruktūra', 'Įranga', 'Konsultacijos', 'Paslaugos', 'Tyrimai', 
  'Mokymai', 'Remontas', 'Priežiūra', 'Statyba', 'Transportas'
];
const goals = [
  'Gerinti švietimo kokybę', 'Didinti sveikatos priežiūros prieinamumą', 
  'Stiprinti krašto apsaugą', 'Mažinti socialinę atskirtį', 'Tobulinti infrastruktūrą'
];
const timelines = [
  '2023-2024', '2024-2025', '2023-2025', '2024-2026', '2023-2026'
];
const descriptions = [
  'Projekto įgyvendinimas', 'Įrangos įsigijimas', 'Konsultacinės paslaugos', 
  'Tyrimų atlikimas', 'Paslaugų teikimas', 'Remonto darbai'
];

for (let i = 1; i <= 100; i++) {
  const mpId = Math.floor(Math.random() * 20) + 1;
  const mpName = `Seimo narys ${mpId}`;
  const sector = sectors[Math.floor(Math.random() * sectors.length)];
  const company = companies[Math.floor(Math.random() * companies.length)];
  const amount = Math.floor(Math.random() * 10000) + 1000;
  const subcategory = subcategories[Math.floor(Math.random() * subcategories.length)];
  const goal = goals[Math.floor(Math.random() * goals.length)];
  const timeline = timelines[Math.floor(Math.random() * timelines.length)];
  const description = descriptions[Math.floor(Math.random() * descriptions.length)];
  
  // Random date in the last 2 years
  const date = new Date();
  date.setMonth(date.getMonth() - Math.floor(Math.random() * 24));
  
  transactions.push({
    id: i,
    mpId,
    mpName,
    sector,
    sectorId: sectors.indexOf(sector) + 1,
    company,
    amount,
    date: date.toISOString().split('T')[0],
    subcategory,
    goal,
    timeline,
    description
  });
}

// Write files
const dataDir = path.join(path.dirname(__dirname), 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir);
}

fs.writeFileSync(path.join(dataDir, 'scraped-mps.json'), JSON.stringify(mps, null, 2));
fs.writeFileSync(path.join(dataDir, 'scraped-transactions.json'), JSON.stringify(transactions, null, 2));

console.log('Created sample data files in data directory'); 