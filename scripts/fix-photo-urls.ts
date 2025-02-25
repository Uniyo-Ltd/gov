import fs from 'fs';
import path from 'path';
import sqlite3 from 'sqlite3';

// Path to the database file
const dbPath = path.join(process.cwd(), 'public', 'database.sqlite');

// Check if the database file exists
if (!fs.existsSync(dbPath)) {
  console.error('Database file not found:', dbPath);
  process.exit(1);
}

// Open the database
const db = new sqlite3.Database(dbPath);

console.log('Updating MP photo URLs...');

// Update the photo_url format for all MPs
db.run(`
  UPDATE mps
  SET photo_url = 'https://www.lrs.lt/sip/portal.show?p_r=8801&p_k=1&p_a=' || 
    LOWER(SUBSTR(name, 1, INSTR(name, ' ') - 1)) || '_' || 
    LOWER(SUBSTR(name, INSTR(name, ' ') + 1))
`, function(err) {
  if (err) {
    console.error('Error updating photo URLs:', err);
    db.close();
    process.exit(1);
  }
  
  console.log(`Updated photo URLs for ${this.changes} MPs`);
  db.close();
  console.log('Database updated successfully!');
}); 