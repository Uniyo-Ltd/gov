'use client';

import { CorruptionCase } from '@/components/DailyTea';
import { format, parseISO } from 'date-fns';
import { lt } from 'date-fns/locale';
import { motion } from 'framer-motion';
import { useEffect, useState } from 'react';

// Mock corruption cases data
const CORRUPTION_CASES: CorruptionCase[] = [
  {
    id: '1',
    mpName: 'Jonas Petraitis',
    companyName: 'UAB "Statyba ir Ko"',
    amount: 250000,
    date: '2025-02-15',
    description: 'Parlamentaras Jonas Petraitis susietas su neįprastai didele sutartimi kelių remontui. Darbai atlikti nekokybiškai, o mokesčių mokėtojų pinigai išvaistyti.',
    evidence: [
      'Kelių remonto sutartis pasirašyta be konkurso',
      'Statybos bendrovės savininkas - parlamentaro pusbrolis',
      'Darbai atlikti pažeidžiant techninius reikalavimus',
      'Anksčiau ta pati įmonė negavo teigiamo audito įvertinimo'
    ],
    suspiciousReasons: [
      'Neskelbiamas viešasis pirkimas',
      'Giminystės ryšiai tarp politiko ir rangovo',
      'Neatitikimas tarp sąmatos ir atliktų darbų',
      'Sutarties pasirašymo data sutampa su biudžeto tvirtinimu'
    ],
    likes: 143,
    comments: [
      {
        id: 'c1',
        author: 'Petras Jonaitis',
        content: 'Klasikinis atvejis, kaip išplauti pinigus per viešuosius pirkimus. Kada pagaliau bus imtasi priemonių prieš tokius piktnaudžiavimus?',
        timestamp: '2025-02-16T13:24:00.000Z',
        likes: 28,
        isLiked: false
      },
      {
        id: 'c2',
        author: 'Ona Kazlauskienė',
        content: 'Mano mieste taip pat buvo panašus atvejis. Visi žino, kad tai vyksta, bet niekas nieko nedaro.',
        timestamp: '2025-02-16T15:12:00.000Z',
        likes: 16,
        isLiked: false
      }
    ],
    shares: 67,
    images: [
      '/images/corruption/road-construction.jpg',
      '/images/corruption/document.jpg'
    ]
  },
  {
    id: '2',
    mpName: 'Ona Kazlauskaitė',
    companyName: 'UAB "Medicinos technologijos"',
    amount: 780000,
    date: '2025-02-10',
    description: 'Parlamentarė Ona Kazlauskaitė balsavo už finansavimo skyrimą medicinos įrangos pirkimui. Vėliau paaiškėjo, kad įranga pirkta iš įmonės, kurios akcijų turi parlamentarės sutuoktinis.',
    evidence: [
      'Finansavimas skirtas be detalios analizės',
      'Parlamentarė nedeklaravo interesų konflikto',
      'Įranga pirkta 40% aukštesne nei rinkos kaina',
      'Ligoninių atstovai teigia, kad dalis įrangos nebuvo reikalinga'
    ],
    suspiciousReasons: [
      'Nedeklaruoti ryšiai su bendrove',
      'Pirkimo procedūros pažeidimai',
      'Skirtumas tarp rinkos kainos ir mokėtos sumos',
      'Skubos tvarka priimti sprendimai'
    ],
    likes: 218,
    comments: [
      {
        id: 'c3',
        author: 'Jurga Mažeikienė',
        content: 'Akivaizdi korupcijos schema. Įdomu, ar prokurorai pradės tyrimą, ar vėl viskas nurims?',
        timestamp: '2025-02-11T09:43:00.000Z',
        likes: 42,
        isLiked: false
      }
    ],
    shares: 103,
    images: [
      '/images/corruption/medical-equipment.svg',
      '/images/corruption/parliament-vote.svg'
    ]
  },
  {
    id: '3',
    mpName: 'Vytautas Lukošius',
    companyName: 'UAB "IT Sprendimai"',
    amount: 320000,
    date: '2025-02-24',
    description: 'IT paslaugų pirkimas be konkurso. Parlamentaras Vytautas Lukošius inicijavo skubų IT sistemų atnaujinimą, kuris buvo patikėtas įmonei, susijusiai su jo rinkimų kampanijos rėmėjais.',
    evidence: [
      'Pirkimas įvykdytas skubos tvarka, apeinant įprastas procedūras',
      'Įmonė įregistruota likus mėnesiui iki konkurso',
      'Sistemų atnaujinimas kainavo 3 kartus daugiau nei rinkos kaina',
      'Dalis nupirktų paslaugų taip ir nebuvo įdiegtos'
    ],
    suspiciousReasons: [
      'Skubotas sprendimų priėmimas',
      'Įmonės ryšiai su politiko rėmėjais',
      'Nepagrįstai didelė kaina',
      'Neįvykdyti sutartiniai įsipareigojimai'
    ],
    likes: 176,
    comments: [
      {
        id: 'c4',
        author: 'Tomas Rimkus',
        content: 'Klasikinis pavyzdys, kaip išplauti pinigus per IT projektus. Niekas negali patikrinti, ar programinis kodas vertas tų pinigų.',
        timestamp: '2025-02-25T10:15:00.000Z',
        likes: 34,
        isLiked: false
      }
    ],
    shares: 89,
    images: [
      '/images/corruption/it-services.jpg',
      '/images/corruption/contract.jpg'
    ]
  }
];

// Statistics data
const STATISTICS = {
  totalCases: 142,
  totalMPs: 37,
  totalAmount: 23500000,
  investigations: 12
};

export default function Home() {
  const [loading, setLoading] = useState(true);
  
  useEffect(() => {
    const timer = setTimeout(() => {
      setLoading(false);
    }, 1000);
    
    return () => clearTimeout(timer);
  }, []);

  const formatDate = (dateString: string) => {
    try {
      return format(parseISO(dateString), 'yyyy MMMM d', { locale: lt });
    } catch (error) {
      return dateString;
    }
  };
  
  if (loading) {
    return (
      <div className="min-h-screen bg-deep-blue flex items-center justify-center">
        <div className="w-24 h-24 border-4 border-teal border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-deep-blue text-white">
      <div className="max-w-7xl mx-auto px-4 py-16">
        {/* Header */}
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="text-center mb-16"
        >
          <h1 className="text-6xl md:text-7xl font-light text-white mb-6">
            Dienos <span className="text-teal font-medium">Arbatėlė</span>
          </h1>
          <p className="text-white/80 max-w-3xl mx-auto text-xl leading-relaxed">
            Lietuvos valstybinio sektoriaus korupcijos atvejų apžvalga. Padėkite mums sekti mokesčių mokėtojų pinigus.
          </p>
        </motion.div>

        {/* Statistics */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="grid grid-cols-2 md:grid-cols-4 gap-6 mb-16"
        >
          <div className="bg-black/50 p-8 rounded-xl text-center border border-teal/20 shadow-glow-teal">
            <div className="text-teal text-5xl font-light mb-3">{STATISTICS.totalCases}</div>
            <div className="text-white/80 text-lg">Įtartinų sandorių</div>
          </div>
          
          <div className="bg-black/50 p-8 rounded-xl text-center border border-teal/20 shadow-glow-teal">
            <div className="text-teal text-5xl font-light mb-3">{STATISTICS.totalMPs}</div>
            <div className="text-white/80 text-lg">Parlamentarų</div>
          </div>
          
          <div className="bg-black/50 p-8 rounded-xl text-center border border-teal/20 shadow-glow-teal">
            <div className="text-bright-red text-5xl font-light mb-3">
              {new Intl.NumberFormat('lt-LT', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(STATISTICS.totalAmount)}
            </div>
            <div className="text-white/80 text-lg">Įtartinų lėšų</div>
          </div>
          
          <div className="bg-black/50 p-8 rounded-xl text-center border border-teal/20 shadow-glow-teal">
            <div className="text-teal text-5xl font-light mb-3">{STATISTICS.investigations}</div>
            <div className="text-white/80 text-lg">Pradėtų tyrimų</div>
          </div>
        </motion.div>

        {/* Corruption Cases */}
        <div className="space-y-16">
          {CORRUPTION_CASES.map((corruptionCase, index) => (
            <motion.div
              key={corruptionCase.id}
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 + index * 0.2 }}
              className="bg-black/50 rounded-xl overflow-hidden border border-teal/20 shadow-glow-teal"
            >
              <div className="bg-gradient-to-r from-deep-blue/80 to-deep-blue/30 p-6 border-b border-teal/20">
                <div className="flex items-center justify-between">
                  <h3 className="text-2xl font-light text-white">
                    <span className="text-teal font-medium">KORUPCIJOS ATVEJIS #{corruptionCase.id}</span> • {formatDate(corruptionCase.date)}
                  </h3>
                </div>
              </div>
              
              <div className="p-8">
                <h2 className="text-3xl md:text-4xl font-light text-white mb-8 text-center">{corruptionCase.description}</h2>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-10">
                  <div className="space-y-6">
                    <div>
                      <h4 className="text-teal text-base tracking-wider mb-3 font-medium">PARLAMENTARAS</h4>
                      <p className="text-white text-2xl font-light">{corruptionCase.mpName}</p>
                    </div>
                    
                    <div>
                      <h4 className="text-teal text-base tracking-wider mb-3 font-medium">ĮMONĖ</h4>
                      <p className="text-white text-2xl font-light">{corruptionCase.companyName}</p>
                    </div>
                    
                    <div>
                      <h4 className="text-teal text-base tracking-wider mb-3 font-medium">SUMA</h4>
                      <p className="text-bright-red text-3xl font-medium">
                        {new Intl.NumberFormat('lt-LT', { style: 'currency', currency: 'EUR' }).format(corruptionCase.amount)}
                      </p>
                    </div>
                  </div>
                  
                  {corruptionCase.images && corruptionCase.images.length > 0 && (
                    <div className="space-y-4">
                      <div className="aspect-video relative rounded-lg overflow-hidden bg-black/60 shadow-glow-teal">
                        <div className="absolute inset-0">
                          <div 
                            className="absolute inset-0 bg-cover bg-center" 
                            style={{ backgroundImage: `url(${corruptionCase.images[0]})` }}
                          />
                          <div className="absolute inset-0 bg-gradient-to-b from-transparent to-black/70" />
                        </div>
                      </div>
                      
                      <p className="text-white/80 text-base italic text-center">
                        Įrodymai: vizualizacija
                      </p>
                    </div>
                  )}
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-10 mb-10">
                  <div className="bg-white/5 p-6 rounded-lg border border-teal/10">
                    <h4 className="text-teal text-lg tracking-wider mb-5 font-medium text-center">ĮRODYMAI</h4>
                    <ul className="space-y-4">
                      {corruptionCase.evidence.map((item, index) => (
                        <li key={index} className="flex items-start">
                          <div className="text-teal mr-3 mt-1 text-xl">•</div>
                          <div className="text-white/90 text-base leading-relaxed">{item}</div>
                        </li>
                      ))}
                    </ul>
                  </div>
                  
                  <div className="bg-white/5 p-6 rounded-lg border border-bright-red/10">
                    <h4 className="text-bright-red text-lg tracking-wider mb-5 font-medium text-center">ĮTARTINOS APLINKYBĖS</h4>
                    <ul className="space-y-4">
                      {corruptionCase.suspiciousReasons.map((item, index) => (
                        <li key={index} className="flex items-start">
                          <div className="text-bright-red mr-3 mt-1 text-xl">•</div>
                          <div className="text-white/90 text-base leading-relaxed">{item}</div>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
                
                {/* Comments */}
                <div className="bg-white/5 p-6 rounded-lg border border-teal/10 mb-6">
                  <h4 className="text-teal text-lg tracking-wider mb-5 font-medium text-center">KOMENTARAI</h4>
                  <div className="space-y-6">
                    {corruptionCase.comments.map((comment) => (
                      <div key={comment.id} className="border-b border-teal/10 pb-6 last:border-0 last:pb-0">
                        <div className="flex justify-between items-start mb-3">
                          <div className="font-medium text-teal text-lg">{comment.author}</div>
                          <div className="text-white/60 text-base">{format(parseISO(comment.timestamp), 'yyyy-MM-dd HH:mm')}</div>
                        </div>
                        <div className="text-white text-base leading-relaxed">{comment.content}</div>
                      </div>
                    ))}
                  </div>
                </div>
                
                {/* Social stats */}
                <div className="flex justify-between items-center bg-white/5 p-4 rounded-lg">
                  <div className="flex items-center space-x-6">
                    <div className="flex items-center space-x-2 text-white/80">
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M14 10h4.764a2 2 0 011.789 2.894l-3.5 7A2 2 0 0115.263 21h-4.017c-.163 0-.326-.02-.485-.06L7 20m7-10V5a2 2 0 00-2-2h-.095c-.5 0-.905.405-.905.905 0 .714-.211 1.412-.608 2.006L7 11v9m7-10h-2M7 20H5a2 2 0 01-2-2v-6a2 2 0 012-2h2.5" />
                      </svg>
                      <span>{corruptionCase.likes}</span>
                    </div>
                    
                    <div className="flex items-center space-x-2 text-white/80">
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                      </svg>
                      <span>{corruptionCase.comments.length}</span>
                    </div>
                    
                    <div className="flex items-center space-x-2 text-white/80">
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
                      </svg>
                      <span>{corruptionCase.shares}</span>
                    </div>
                  </div>
                  
                  <div className="text-white/70 text-sm">
                    Pranešimų apie korupciją telefonas: <span className="text-teal font-medium">+370 5 266 3333</span>
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
        
        {/* Footer */}
        <div className="mt-16 text-center text-white/60 text-sm">
          <p>© 2025 Dienos Arbatėlė. Visos teisės saugomos.</p>
          <p className="mt-2">Pranešimų apie korupciją telefonas: <span className="text-teal">+370 5 266 3333</span></p>
        </div>
      </div>
    </main>
  );
}
