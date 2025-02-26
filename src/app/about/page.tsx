'use client';

import Footer from '@/components/Footer';
import Header from '@/components/Header';
import { motion } from 'framer-motion';
import Link from 'next/link';

export default function AboutPage() {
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
              Apie projektą
            </h1>
            
            {/* Introduction */}
            <div className="lt-card p-6 mb-10 bg-black/40 backdrop-blur-md">
              <h2 className="text-2xl font-bold mb-4 text-lt-yellow">Lietuvos mokesčių skaidrumo iniciatyva</h2>
              
              <p className="mb-4 text-gray-200">
                Šio projekto tikslas - sukurti interaktyvų įrankį, kuris leistų Lietuvos piliečiams
                vizualiai sekti, kaip jų mokesčių pinigai keliauja per valdžios institucijas iki galutinių gavėjų.
                Tikime, kad skaidrumas yra esminė demokratijos vertybė, o informuoti piliečiai gali
                geriau kontroliuoti savo išrinktus atstovus.
              </p>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-8">
                <div className="lt-card border-t-4 border-lt-yellow p-6">
                  <h3 className="text-xl font-bold mb-3 text-lt-yellow">Vizualizacija</h3>
                  <p className="text-gray-300">
                    Naudojame pažangias duomenų vizualizacijos technologijas, kad parodytume
                    pinigų srautus nuo mokesčių mokėtojų, per Prezidentą, Seimo narius,
                    iki įmonių ir organizacijų, kurios gauna valstybės finansavimą.
                  </p>
                </div>
                
                <div className="lt-card border-t-4 border-lt-green p-6">
                  <h3 className="text-xl font-bold mb-3 text-lt-green">Skaidrumas</h3>
                  <p className="text-gray-300">
                    Visi mūsų duomenys yra vieši ir prieinami. Siekiame užtikrinti,
                    kad kiekvienas mokesčių mokėtojas galėtų lengvai suprasti, kur
                    keliauja jo pinigai ir kaip jie naudojami.
                  </p>
                </div>
                
                <div className="lt-card border-t-4 border-lt-red p-6">
                  <h3 className="text-xl font-bold mb-3 text-lt-red">Korupcijos prevencija</h3>
                  <p className="text-gray-300">
                    Mūsų algoritmai padeda identifikuoti neįprastus išlaidų modelius,
                    kurie gali signalizuoti apie galimą korupciją ar neskaidrų lėšų
                    paskirstymą.
                  </p>
                </div>
              </div>
            </div>
            
            {/* Mission */}
            <div className="lt-card p-6 mb-10 bg-black/40 backdrop-blur-md">
              <h2 className="text-2xl font-bold mb-4 text-lt-blue">Mūsų misija</h2>
              
              <div className="flex flex-col md:flex-row gap-8">
                <div className="md:w-2/3">
                  <p className="mb-4 text-gray-200">
                    Mūsų misija yra skatinti demokratijos procesus Lietuvoje per didesnį finansinį skaidrumą.
                    Tikime, kad kiekvienas pilietis turi teisę žinoti, kaip naudojami jo mokami mokesčiai.
                  </p>
                  
                  <p className="mb-4 text-gray-200">
                    Šis projektas gimė iš idėjos, kad technologijos gali būti naudojamos ne tik
                    pramogoms ar verslui, bet ir visuomenės labui, stiprinant demokratines vertybes
                    ir skatinant aktyvesnį piliečių dalyvavimą valstybės valdyme.
                  </p>
                  
                  <p className="text-gray-200">
                    Mes siekiame:
                  </p>
                  
                  <ul className="list-disc list-inside mt-2 mb-4 text-gray-200">
                    <li>Padaryti valstybės išlaidas suprantamas kiekvienam piliečiui</li>
                    <li>Identifikuoti galimos korupcijos atvejus</li>
                    <li>Skatinti atsakingą valdžios institucijų elgesį su mokesčių mokėtojų pinigais</li>
                    <li>Kelti visuomenės sąmoningumą apie valstybės finansus</li>
                  </ul>
                </div>
                
                <div className="md:w-1/3 flex flex-col justify-center">
                  <div className="relative h-60 flex items-center justify-center">
                    <div className="absolute w-40 h-40 border-4 border-lt-yellow rounded-full opacity-20 animate-ping-slow"></div>
                    <div className="absolute w-32 h-32 border-4 border-lt-green rounded-full opacity-30"></div>
                    <div className="absolute w-24 h-24 border-4 border-lt-red rounded-full opacity-40"></div>
                    <div className="absolute w-16 h-16 bg-lt-blue/30 rounded-full flex items-center justify-center backdrop-blur-sm">
                      <span className="text-5xl font-bold text-white">€</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            
            {/* Team */}
            <div className="lt-card p-6 mb-10 bg-black/40 backdrop-blur-md">
              <h2 className="text-2xl font-bold mb-6 text-lt-green">Mūsų komanda</h2>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                <div className="text-center">
                  <div className="w-24 h-24 mx-auto rounded-full bg-gradient-to-br from-lt-blue to-lt-blue-dark mb-4 flex items-center justify-center">
                    <span className="text-3xl">👨‍💻</span>
                  </div>
                  <h3 className="font-bold text-lg">Jonas Petraitis</h3>
                  <p className="text-gray-400">Projekto vadovas</p>
                </div>
                
                <div className="text-center">
                  <div className="w-24 h-24 mx-auto rounded-full bg-gradient-to-br from-lt-yellow to-lt-yellow/70 mb-4 flex items-center justify-center">
                    <span className="text-3xl">👩‍💻</span>
                  </div>
                  <h3 className="font-bold text-lg">Greta Kazlauskaitė</h3>
                  <p className="text-gray-400">Duomenų analitikė</p>
                </div>
                
                <div className="text-center">
                  <div className="w-24 h-24 mx-auto rounded-full bg-gradient-to-br from-lt-green to-lt-green/70 mb-4 flex items-center justify-center">
                    <span className="text-3xl">👨‍🎨</span>
                  </div>
                  <h3 className="font-bold text-lg">Tomas Jankauskas</h3>
                  <p className="text-gray-400">UX/UI dizaineris</p>
                </div>
                
                <div className="text-center">
                  <div className="w-24 h-24 mx-auto rounded-full bg-gradient-to-br from-lt-red to-lt-red/70 mb-4 flex items-center justify-center">
                    <span className="text-3xl">👩‍⚖️</span>
                  </div>
                  <h3 className="font-bold text-lg">Eglė Vaitkevičiūtė</h3>
                  <p className="text-gray-400">Teisės konsultantė</p>
                </div>
              </div>
            </div>
            
            {/* CTA */}
            <div className="text-center py-10">
              <h2 className="text-2xl font-bold mb-4">Prisijunkite prie mūsų misijos</h2>
              <p className="text-gray-300 mb-6 max-w-2xl mx-auto">
                Padėkite mums kurti skaidresnę Lietuvą. Dalinkitės mūsų projektu su draugais,
                teikite pasiūlymus, ir kartu skatinkime atvirą ir atsakingą valdžios darbą.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Link href="/" className="lt-button-primary">
                  Grįžti į pagrindinį puslapį
                </Link>
                <Link href="/contact" className="lt-button-secondary">
                  Susisiekite su mumis
                </Link>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
      
      <Footer />
    </div>
  );
} 