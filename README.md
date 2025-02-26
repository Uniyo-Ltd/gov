# Lithuanian Tax Transparency Portal

A visually stunning, interactive web application to explore Lithuanian government spending with full transparency, down to a €0.50 pencil. This project aims to make government spending transparent and accessible to all Lithuanian citizens.

## 🌟 Features

- **Interactive Hierarchical Visualization**: A tree-based visualization showing flow from taxpayers through the President Gitanas Nausėda and 141 MPs to companies.
- **Money Flow Animation**: Animated visualization of how tax money flows through the system.
- **Comprehensive Data Analysis**: Charts and graphs showing spending by sector, timeline analysis, and MP/company rankings.
- **Advanced Corruption Detection**: Algorithmic identification of suspicious spending patterns:
  - High-value transactions
  - Frequent interactions between MPs and specific companies
  - Unusual spending patterns based on statistical analysis
  - Suspicious relationships across committees
- **Detailed Filtering**: Filter data by MP, sector, date range, and amount.
- **Responsive Design**: Works on all devices from mobile to desktop.
- **Educational Context**: Learn about how taxes work and how spending is distributed.

## 🖥️ Tech Stack

- **Next.js with TypeScript**: For a modern, type-safe frontend
- **SQLite via sql.js**: Client-side database for offline capabilities
- **Recharts / Chart.js**: For beautiful data visualizations
- **Framer Motion**: For smooth animations and transitions
- **Tailwind CSS**: For responsive, glass-morphism UI design

## 🚀 Deployment

### Prerequisites

- Node.js (v16 or higher)
- npm or yarn

### Local Development

1. Clone the repository:
   ```bash
   git clone https://github.com/yourusername/gov.git
   cd gov
   ```

2. Install dependencies:
   ```bash
   npm install
   # or
   yarn
   ```

3. Start the development server:
   ```bash
   npm run dev
   # or
   yarn dev
   ```

4. Open your browser and navigate to [http://localhost:3000](http://localhost:3000)

### Building for Production

1. Create a production build:
   ```bash
   npm run build
   # or
   yarn build
   ```

2. The static site will be generated in the `out` directory.

### Deploying to GitHub Pages

1. Add the GitHub Pages configuration to `next.config.js`:
   ```javascript
   /** @type {import('next').NextConfig} */
   const nextConfig = {
     output: 'export',
     basePath: process.env.NODE_ENV === 'production' ? '/gov' : '',
     images: { unoptimized: true },
     // Replace '/gov' with your repository name
   };

   module.exports = nextConfig;
   ```

2. Add deployment scripts to `package.json`:
   ```json
   "scripts": {
     "dev": "next dev",
     "build": "next build",
     "start": "next start",
     "deploy": "npm run build && touch out/.nojekyll && gh-pages -d out"
   }
   ```

3. Install the gh-pages package:
   ```bash
   npm install --save-dev gh-pages
   # or
   yarn add --dev gh-pages
   ```

4. Deploy to GitHub Pages:
   ```bash
   npm run deploy
   # or
   yarn deploy
   ```

## 📊 Data Sources

The application uses data from various Lithuanian government sources:

- [LietuvosFinansai.lt](https://lietuvosfinansai.lt) - Budget data
- [www.lrs.lt](https://www.lrs.lt) - MP details (names, photos, committees)
- [data.gov.lt](https://data.gov.lt) - Open government data
- [finmin.lrv.lt](https://finmin.lrv.lt) - Ministry of Finance data
- [valstybeskontrole.lt](https://valstybeskontrole.lt) - National Audit Office
- [stat.gov.lt](https://stat.gov.lt) - Statistics Lithuania
- [vpt.lrv.lt](https://vpt.lrv.lt) - Public Procurement Office

If real data is unavailable, the application uses mock data to demonstrate functionality.

## 📁 Project Structure

- `src/app/*` - Next.js app routes and layout
- `src/components/*` - React components for visualization and UI
- `src/lib/*` - Utility functions and database logic
- `public/*` - Static assets (including SQLite database file)
- `scripts/*` - Data processing scripts (Python, Node.js)

## 🔍 Corruption Detection Methodology

The application uses several methods to detect potential corruption:

1. **High-Value Transactions**: Identifies transactions in the top 5% by amount
2. **Frequent Company Interactions**: Flags MPs with multiple transactions to the same company
3. **Unusual Spending Patterns**: Uses statistical methods (z-score) to identify outliers
4. **Committee Connections**: Identifies companies receiving funds from multiple MPs in the same committee

## 👩‍💻 Development

### Adding New Features

1. Create a new component in `src/components/`
2. Import and use it in the relevant page
3. Update the database queries if needed

### Data Processing

Raw data is processed using Python scripts:

- `scripts/scrape-mps.py` - Scrapes MP data from www.lrs.lt
- `scripts/scrape-budget.py` - Scrapes budget data from LietuvosFinansai.lt
- `scripts/detect-corruption.py` - Uses scikit-learn to detect corruption patterns
- `scripts/generate-db.ts` - Converts processed data to SQLite format

## 📝 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

---

Made with ❤️ for transparency in Lithuania
