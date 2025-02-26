'use client';

import AdUnit from '@/components/AdUnit';
import DailyTea from '@/components/DailyTea';
import Footer from '@/components/Footer';
import Header from '@/components/Header';
import { getMPs, getTransactions } from '@/lib/db';
import { MP, Transaction } from '@/lib/types';
import { motion } from 'framer-motion';
import { useEffect, useState } from 'react';

export default function DailyTeaPage() {
  const [loading, setLoading] = useState(true);
  const [mps, setMPs] = useState<MP[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const categories = ['Kelių infrastruktūra', 'Medicinos įranga', 'IT paslaugos', 'Konsultacijos', 'Viešieji pirkimai'];

  // Load data
  useEffect(() => {
    const loadData = async () => {
      try {
        // In a real app, we would load MPs and transactions from our database
        const mpsData = await getMPs();
        const transactionsData = await getTransactions();
        
        setMPs(mpsData);
        setTransactions(transactionsData);
        setLoading(false);
      } catch (error) {
        console.error('Failed to load data:', error);
        setLoading(false);
      }
    };
    
    loadData();
  }, []);

  const container = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
        delayChildren: 0.3
      }
    }
  };

  const item = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0 }
  };

  return (
    <div className="min-h-screen bg-deep-blue">
      <Header />
      
      <main className="container mx-auto px-4 py-16">
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="text-center mb-16"
        >
          <h1 className="text-5xl md:text-6xl font-light text-white mb-6">
            Dienos <span className="text-teal font-medium">Arbatėlė</span>
          </h1>
          <p className="text-white/80 max-w-2xl mx-auto text-lg leading-relaxed">
            Kasdien atnaujiname informaciją apie įtartinus sandorius ir galimą korupciją 
            Lietuvos valstybiniame sektoriuje. Padėkite mums sekti mokesčių mokėtojų pinigus.
          </p>
        </motion.div>
        
        {/* Category filter */}
        <div className="mb-12 flex flex-wrap justify-center gap-3">
          <button
            onClick={() => setSelectedCategory(null)}
            className={`px-6 py-3 rounded-full text-base font-medium transition-colors ${
              selectedCategory === null 
                ? 'bg-teal text-white shadow-glow-teal' 
                : 'bg-white/10 text-white/80 hover:bg-white/20'
            }`}
          >
            Visi atvejai
          </button>
          
          {categories.map(category => (
            <button
              key={category}
              onClick={() => setSelectedCategory(category)}
              className={`px-6 py-3 rounded-full text-base font-medium transition-colors ${
                selectedCategory === category 
                  ? 'bg-teal text-white shadow-glow-teal' 
                  : 'bg-white/10 text-white/80 hover:bg-white/20'
              }`}
            >
              {category}
            </button>
          ))}
        </div>
        
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
          {/* Main content - Daily Tea featured case */}
          <div className="lg:col-span-2">
            <DailyTea transactions={transactions} mps={mps} />
          </div>
          
          {/* Sidebar */}
          <div className="space-y-10">
            {/* Ad placement */}
            <div className="flex justify-center lg:justify-start">
              <AdUnit size="skyscraper" theme="dark" />
            </div>
            
            {/* Recent cases */}
            <motion.div 
              variants={container}
              initial="hidden"
              animate="show"
              className="bg-black/50 rounded-xl overflow-hidden border border-teal/20 shadow-glow-teal"
            >
              <div className="bg-gradient-to-r from-deep-blue/80 to-deep-blue/30 p-5 border-b border-teal/20">
                <h3 className="text-2xl font-light text-white">
                  Naujausi <span className="text-teal font-medium">atvejai</span>
                </h3>
              </div>
              
              <div className="p-5 space-y-4">
                {[1, 2, 3].map((_, index) => (
                  <motion.div 
                    key={index}
                    variants={item}
                    className="bg-white/5 p-4 rounded-lg border border-white/10 hover:border-teal/30 hover:bg-white/10 cursor-pointer transition-all"
                  >
                    <div className="text-white/80 text-sm mb-2">
                      {[
                        '2025-02-24',
                        '2025-02-22',
                        '2025-02-20'
                      ][index]}
                    </div>
                    <h4 className="text-white font-medium mb-2 text-lg">
                      {[
                        'IT paslaugų pirkimas be konkurso',
                        'Įtartinos konsultacijos ministerijoje',
                        'Nepagrįstai dideli statybos darbai'
                      ][index]}
                    </h4>
                    <div className="flex justify-between items-center">
                      <div className="text-teal font-medium">
                        {[
                          'Petras Jonaitis',
                          'Ona Kazlauskaitė',
                          'Vytautas Lukošius'
                        ][index]}
                      </div>
                      <div className="text-bright-red font-medium">
                        {[
                          '€320,000',
                          '€150,000',
                          '€475,000'
                        ][index]}
                      </div>
                    </div>
                  </motion.div>
                ))}
                
                <motion.button
                  variants={item}
                  className="w-full bg-teal/20 hover:bg-teal/30 text-teal py-3 rounded-lg transition-colors font-medium"
                >
                  Rodyti daugiau atvejų
                </motion.button>
              </div>
            </motion.div>
            
            {/* Statistics */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.6 }}
              className="bg-black/50 rounded-xl overflow-hidden border border-teal/20 shadow-glow-teal"
            >
              <div className="bg-gradient-to-r from-deep-blue/80 to-deep-blue/30 p-5 border-b border-teal/20">
                <h3 className="text-2xl font-light text-white">
                  <span className="text-teal font-medium">Statistika</span>
                </h3>
              </div>
              
              <div className="p-5 grid grid-cols-2 gap-5">
                <div className="bg-white/5 p-5 rounded-lg text-center hover:bg-white/10 transition-colors">
                  <div className="text-teal text-4xl font-light mb-2">142</div>
                  <div className="text-white/80 text-base">Įtartinų sandorių</div>
                </div>
                
                <div className="bg-white/5 p-5 rounded-lg text-center hover:bg-white/10 transition-colors">
                  <div className="text-teal text-4xl font-light mb-2">37</div>
                  <div className="text-white/80 text-base">Parlamentarų</div>
                </div>
                
                <div className="bg-white/5 p-5 rounded-lg text-center hover:bg-white/10 transition-colors">
                  <div className="text-bright-red text-4xl font-light mb-2">€23.5M</div>
                  <div className="text-white/80 text-base">Įtartinų lėšų</div>
                </div>
                
                <div className="bg-white/5 p-5 rounded-lg text-center hover:bg-white/10 transition-colors">
                  <div className="text-teal text-4xl font-light mb-2">12</div>
                  <div className="text-white/80 text-base">Pradėtų tyrimų</div>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </main>
      
      <Footer />
    </div>
  );
} 