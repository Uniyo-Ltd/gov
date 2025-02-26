'use client';

import Footer from '@/components/Footer';
import Header from '@/components/Header';
import { motion } from 'framer-motion';

export default function DataPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 to-black text-white">
      <Header />
      
      <div className="pt-28 pb-8">
        <div className="container mx-auto px-4 lg:px-8">
          <motion.div
            className="mb-8"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            {/* Title */}
            <h1 className="text-3xl md:text-5xl font-bold mb-6 bg-gradient-to-r from-lt-yellow via-lt-green to-lt-red bg-clip-text text-transparent">
              Duomenys
            </h1>
            
            {/* Introduction */}
            <div className="lt-card p-6 mb-10 bg-black/40 backdrop-blur-md">
              <h2 className="text-2xl font-bold mb-4 text-lt-yellow">Valstybės finansinių duomenų šaltiniai</h2>
              
              <p className="mb-4 text-gray-200">
                Visi mūsų analizėje naudojami duomenys yra gauti iš oficialių Lietuvos valstybės institucijų. 
                Mes siekiame užtikrinti maksimalų skaidrumą ir tikslumą.
              </p>
              
              <p className="mb-4 text-gray-200">
                Duomenys yra reguliariai atnaujinami ir analizuojami, kad būtų atskleistos naujos įžvalgos apie valstybės finansus.
              </p>
            </div>
            
            {/* Data Sources */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-10">
              <div className="lt-card p-6 bg-black/40 backdrop-blur-md">
                <h3 className="text-xl font-bold mb-3 text-lt-green">Oficialūs šaltiniai</h3>
                <ul className="space-y-2 text-gray-300">
                  <li>• Lietuvos Respublikos Finansų ministerija</li>
                  <li>• Valstybės kontrolė</li>
                  <li>• Viešųjų pirkimų tarnyba</li>
                  <li>• Lietuvos Respublikos Seimas</li>
                  <li>• Valstybinė mokesčių inspekcija</li>
                </ul>
              </div>
              
              <div className="lt-card p-6 bg-black/40 backdrop-blur-md">
                <h3 className="text-xl font-bold mb-3 text-lt-blue">Duomenų atnaujinimo ciklas</h3>
                <p className="text-gray-300 mb-3">
                  Duomenys atnaujinami kas ketvirtį, gavus naujausius duomenis iš valstybinių institucijų.
                </p>
                <p className="text-gray-300">
                  Paskutinis atnaujinimas: 2023 m. Gruodžio 15 d.
                </p>
              </div>
            </div>
            
            {/* Download Section */}
            <div className="lt-card p-6 bg-black/40 backdrop-blur-md mb-10">
              <h3 className="text-xl font-bold mb-4 text-lt-yellow">Atsisiųsti duomenis</h3>
              <p className="text-gray-300 mb-4">
                Žemiau pateikiame nuorodas į mūsų analizėje naudojamus duomenų rinkinius.
              </p>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <button className="p-4 border border-lt-blue/30 bg-lt-blue/10 hover:bg-lt-blue/20 transition-colors rounded-lg text-left">
                  <span className="block text-lt-blue font-bold mb-1">Valstybinis biudžetas</span>
                  <span className="text-sm text-gray-400">CSV, 3.2 MB</span>
                </button>
                
                <button className="p-4 border border-lt-green/30 bg-lt-green/10 hover:bg-lt-green/20 transition-colors rounded-lg text-left">
                  <span className="block text-lt-green font-bold mb-1">Parlamentarų duomenys</span>
                  <span className="text-sm text-gray-400">CSV, 1.7 MB</span>
                </button>
                
                <button className="p-4 border border-lt-yellow/30 bg-lt-yellow/10 hover:bg-lt-yellow/20 transition-colors rounded-lg text-left">
                  <span className="block text-lt-yellow font-bold mb-1">Viešieji pirkimai</span>
                  <span className="text-sm text-gray-400">CSV, 8.5 MB</span>
                </button>
              </div>
            </div>
            
            {/* API Section */}
            <div className="lt-card p-6 bg-black/40 backdrop-blur-md">
              <h3 className="text-xl font-bold mb-4 text-lt-red">API prieiga</h3>
              <p className="text-gray-300 mb-4">
                Mes taip pat siūlome programinę prieigą prie duomenų per mūsų API.
              </p>
              
              <div className="bg-black/60 p-4 rounded-lg mb-4 font-mono text-sm text-gray-300">
                <p>// Pavyzdinis API užklausos metodas</p>
                <p>GET https://api.ltgovmoney.com/v1/budget?year=2023</p>
              </div>
              
              <p className="text-gray-400 text-sm">
                Dėl išsamesnės informacijos apie API naudojimą, kreipkitės į mūsų komandą per kontaktų puslapį.
              </p>
            </div>
          </motion.div>
        </div>
      </div>
      
      <Footer />
    </div>
  );
} 