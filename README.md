# Lithuanian Tax Spending Transparency

A web application that visualizes Lithuanian tax spending with full transparency, holding all 141 Seimas members accountable. Built with Next.js, TypeScript, and SQLite (via sql.js).

## Features

- Hierarchical visualization of tax spending (sectors → subcategories → transactions)
- Interactive charts:
  - Bar charts showing spending by sector
  - Scatter plots with MP photos showing spending patterns
- MP accountability tracking with photos and details (all 141 Seimas members)
- Real-time filtering by sector, MP, and date
- Animated transitions using Framer Motion
- Client-side SQLite database using sql.js
- Transactions down to €0.50 (e.g., single pencil)

## Prerequisites

- Node.js 18.x or later
- npm 9.x or later
- Git

## Installation

1. Clone the repository:
   ```bash
   git clone https://github.com/yourusername/gov.git
   cd gov
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Generate sample data:
   ```bash
   # This will:
   # 1. Download sql.js WebAssembly files
   # 2. Generate 141 sample MPs
   # 3. Create the SQLite database
   npm run build
   ```

## Development

Run the development server:
```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Data Sources

The application can use data from:
- LietuvosFinansai.lt for budget data
- www.lrs.lt for MP details

To use real data instead of sample data:
```bash
npm run scrape-data
```

The scraped data will be saved as JSON files in the `data` directory and automatically converted to SQLite format.

## Building for Production

Build the static site:
```bash
npm run build
```

The output will be in the `out` directory.

## Deployment to GitHub Pages

1. Create a new repository on GitHub named `gov`

2. Initialize Git and push to GitHub:
   ```bash
   git init
   git add .
   git commit -m "Initial commit"
   git branch -M main
   git remote add origin https://github.com/yourusername/gov.git
   git push -u origin main
   ```

3. Deploy to GitHub Pages:
   ```bash
   npm run deploy
   ```

The site will be available at `https://yourusername.github.io/gov`

## Project Structure

```
gov/
├── src/
│   ├── app/                    # Next.js app directory
│   │   ├── page.tsx           # Main page
│   │   └── sectors/[sector]/  # Individual sector pages
│   ├── components/            # React components
│   │   ├── Filters.tsx       # Filtering interface
│   │   ├── SectorChart.tsx   # Sector visualization
│   │   └── TransactionList.tsx # Transaction display
│   └── lib/                   # Utilities
│       ├── db.ts             # Database operations
│       └── types.ts          # TypeScript types
├── scripts/
│   ├── download-sql-wasm.ts  # Download sql.js files
│   ├── generate-sample-mps.ts # Generate MP data
│   ├── generate-db.ts        # Create SQLite database
│   └── scrape-data.ts        # Web scraping script
└── public/                   # Static files
    └── transactions.db       # SQLite database
```

## License

MIT
