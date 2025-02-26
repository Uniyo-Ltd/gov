'use client';

import { MP, Transaction } from '@/lib/types';
import { format, parseISO } from 'date-fns';
import { lt } from 'date-fns/locale';
import { motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { v4 as uuidv4 } from 'uuid';
import AdUnit from './AdUnit';
import CommentSection, { Comment } from './CommentSection';

interface DailyTeaProps {
  transactions?: Transaction[];
  mps?: MP[];
}

export interface CorruptionCase {
  id: string;
  mpName: string;
  mpId?: string;
  companyName: string;
  amount: number;
  date: string;
  description: string;
  evidence: string[];
  suspiciousReasons: string[];
  likes: number;
  comments: Comment[];
  shares: number;
  images?: string[];
}

const MOCK_CORRUPTION_CASES: CorruptionCase[] = [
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
  }
];

const DailyTea: React.FC<DailyTeaProps> = ({ transactions, mps }) => {
  const [dailyCase, setDailyCase] = useState<CorruptionCase | null>(null);
  const [loading, setLoading] = useState(true);
  const [caseComments, setCaseComments] = useState<Comment[]>([]);
  const [liked, setLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(0);
  const [shareCount, setShareCount] = useState(0);
  const [activeImage, setActiveImage] = useState(0);

  useEffect(() => {
    // In a real app, this would fetch from an API based on real data
    // For now, we're using mock data
    const fetchCase = async () => {
      try {
        // Get the current date to determine which case to show (for demo purposes)
        const today = new Date();
        const dayOfMonth = today.getDate();
        
        // Pick a case based on the day (alternating)
        const selectedCase = MOCK_CORRUPTION_CASES[dayOfMonth % MOCK_CORRUPTION_CASES.length];
        
        setDailyCase(selectedCase);
        setCaseComments(selectedCase.comments);
        setLikeCount(selectedCase.likes);
        setShareCount(selectedCase.shares);
        setLoading(false);
      } catch (error) {
        console.error('Error fetching daily corruption case:', error);
        setLoading(false);
      }
    };
    
    fetchCase();
  }, []);

  const handleAddComment = (newComment: Omit<Comment, 'id' | 'timestamp' | 'likes' | 'isLiked'>) => {
    const comment: Comment = {
      id: uuidv4(),
      author: newComment.author,
      content: newComment.content,
      timestamp: new Date().toISOString(),
      likes: 0,
      isLiked: false
    };
    
    setCaseComments(prevComments => [comment, ...prevComments]);
  };

  const handleLikeComment = (commentId: string) => {
    setCaseComments(prevComments =>
      prevComments.map(comment => {
        if (comment.id === commentId) {
          const newIsLiked = !comment.isLiked;
          return {
            ...comment,
            likes: newIsLiked ? comment.likes + 1 : comment.likes - 1,
            isLiked: newIsLiked
          };
        }
        return comment;
      })
    );
  };

  const handleLikeCase = () => {
    setLiked(!liked);
    setLikeCount(prev => liked ? prev - 1 : prev + 1);
  };

  const handleShareCase = () => {
    // In a real app, this would open share options
    setShareCount(prev => prev + 1);
    alert('Pasidalinta sėkmingai! Ačiū, kad padedate skleisti informaciją apie korupciją.');
  };

  const formatDate = (dateString: string) => {
    try {
      return format(parseISO(dateString), 'yyyy MMMM d', { locale: lt });
    } catch (error) {
      return dateString;
    }
  };

  if (loading) {
    return (
      <div className="w-full max-w-4xl mx-auto py-12">
        <div className="h-96 animate-pulse bg-deep-blue/50 rounded-xl"></div>
      </div>
    );
  }

  if (!dailyCase) {
    return (
      <div className="w-full max-w-4xl mx-auto py-12 text-center">
        <div className="bg-black/40 rounded-xl p-8 border border-teal/20">
          <h3 className="text-xl font-medium text-white mb-4">Šiandien nerasta korupcijos atvejų.</h3>
          <p className="text-white/70">Puiku! Bet būkite budrūs ir praneškite apie įtartinus atvejus.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-4xl mx-auto">
      <motion.div 
        className="bg-black/50 rounded-xl overflow-hidden border border-teal/20 shadow-glow-teal mb-10"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <div className="bg-gradient-to-r from-deep-blue/80 to-deep-blue/30 p-6 border-b border-teal/20">
          <div className="flex items-center justify-between">
            <h3 className="text-2xl font-light text-white">
              <span className="text-teal font-medium">DIENOS ARBATĖLĖ</span> • {formatDate(dailyCase.date)}
            </h3>
            <div className="text-white/80 text-base">
              Byla #{dailyCase.id}
            </div>
          </div>
        </div>
        
        <div className="p-8">
          <h2 className="text-3xl md:text-4xl font-light text-white mb-8 text-center">{dailyCase.description}</h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-10">
            <div className="space-y-6">
              <div>
                <h4 className="text-teal text-base tracking-wider mb-3 font-medium">PARLAMENTARAS</h4>
                <p className="text-white text-2xl font-light">{dailyCase.mpName}</p>
              </div>
              
              <div>
                <h4 className="text-teal text-base tracking-wider mb-3 font-medium">ĮMONĖ</h4>
                <p className="text-white text-2xl font-light">{dailyCase.companyName}</p>
              </div>
              
              <div>
                <h4 className="text-teal text-base tracking-wider mb-3 font-medium">SUMA</h4>
                <p className="text-bright-red text-3xl font-medium">
                  {new Intl.NumberFormat('lt-LT', { style: 'currency', currency: 'EUR' }).format(dailyCase.amount)}
                </p>
              </div>
            </div>
            
            {dailyCase.images && dailyCase.images.length > 0 && (
              <div className="space-y-4">
                <div className="aspect-video relative rounded-lg overflow-hidden bg-black/60 shadow-glow-teal">
                  {dailyCase.images.map((image, index) => (
                    <motion.div 
                      key={index}
                      className="absolute inset-0"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: activeImage === index ? 1 : 0 }}
                      transition={{ duration: 0.5 }}
                    >
                      <div 
                        className="absolute inset-0 bg-cover bg-center" 
                        style={{ backgroundImage: `url(${image})` }}
                      />
                      <div className="absolute inset-0 bg-gradient-to-b from-transparent to-black/70" />
                    </motion.div>
                  ))}
                  
                  {/* Image navigation dots */}
                  {dailyCase.images.length > 1 && (
                    <div className="absolute bottom-4 left-0 right-0 flex justify-center space-x-3">
                      {dailyCase.images.map((_, index) => (
                        <button
                          key={index}
                          onClick={() => setActiveImage(index)}
                          className={`w-3 h-3 rounded-full ${
                            activeImage === index ? 'bg-teal' : 'bg-white/30'
                          }`}
                          aria-label={`View image ${index + 1}`}
                        />
                      ))}
                    </div>
                  )}
                  
                  {/* Image navigation arrows */}
                  {dailyCase.images.length > 1 && (
                    <>
                      <button
                        onClick={() => setActiveImage(prev => (prev === 0 ? dailyCase.images!.length - 1 : prev - 1))}
                        className="absolute left-3 top-1/2 -translate-y-1/2 bg-black/50 hover:bg-black/70 p-3 rounded-full text-white transition-colors"
                        aria-label="Previous image"
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" viewBox="0 0 20 20" fill="currentColor">
                          <path fillRule="evenodd" d="M12.707 5.293a1 1 0 010 1.414L9.414 10l3.293 3.293a1 1 0 01-1.414 1.414l-4-4a1 1 0 010-1.414l4-4a1 1 0 011.414 0z" clipRule="evenodd" />
                        </svg>
                      </button>
                      <button
                        onClick={() => setActiveImage(prev => (prev === dailyCase.images!.length - 1 ? 0 : prev + 1))}
                        className="absolute right-3 top-1/2 -translate-y-1/2 bg-black/50 hover:bg-black/70 p-3 rounded-full text-white transition-colors"
                        aria-label="Next image"
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" viewBox="0 0 20 20" fill="currentColor">
                          <path fillRule="evenodd" d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" clipRule="evenodd" />
                        </svg>
                      </button>
                    </>
                  )}
                </div>
                
                <p className="text-white/80 text-base italic text-center">
                  Įrodymai: {activeImage + 1} iš {dailyCase.images.length}
                </p>
              </div>
            )}
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-10 mb-10">
            <div className="bg-white/5 p-6 rounded-lg border border-teal/10">
              <h4 className="text-teal text-lg tracking-wider mb-5 font-medium text-center">ĮRODYMAI</h4>
              <ul className="space-y-4">
                {dailyCase.evidence.map((item, index) => (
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
                {dailyCase.suspiciousReasons.map((item, index) => (
                  <li key={index} className="flex items-start">
                    <div className="text-bright-red mr-3 mt-1 text-xl">•</div>
                    <div className="text-white/90 text-base leading-relaxed">{item}</div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
          
          {/* Social actions */}
          <div className="flex flex-col md:flex-row justify-between items-center border-t border-teal/20 pt-6 mb-8 gap-4">
            <div className="flex items-center space-x-6">
              <button
                onClick={handleLikeCase}
                className={`flex items-center space-x-2 ${
                  liked ? 'text-teal' : 'text-white/80 hover:text-teal'
                } transition-colors`}
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-7 w-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M14 10h4.764a2 2 0 011.789 2.894l-3.5 7A2 2 0 0115.263 21h-4.017c-.163 0-.326-.02-.485-.06L7 20m7-10V5a2 2 0 00-2-2h-.095c-.5 0-.905.405-.905.905 0 .714-.211 1.412-.608 2.006L7 11v9m7-10h-2M7 20H5a2 2 0 01-2-2v-6a2 2 0 012-2h2.5" />
                </svg>
                <span className="text-lg">{likeCount}</span>
              </button>
              
              <button
                onClick={() => {}}
                className="flex items-center space-x-2 text-white/80 hover:text-teal transition-colors"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-7 w-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                </svg>
                <span className="text-lg">{caseComments.length}</span>
              </button>
              
              <button
                onClick={handleShareCase}
                className="flex items-center space-x-2 text-white/80 hover:text-teal transition-colors"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-7 w-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
                </svg>
                <span className="text-lg">{shareCount}</span>
              </button>
            </div>
            
            <div className="text-white/70 text-base bg-black/30 px-4 py-2 rounded-full">
              Pranešimų apie korupciją telefonas: <span className="text-teal font-medium">+370 5 266 3333</span>
            </div>
          </div>
        </div>
      </motion.div>
      
      {/* Ad placement */}
      <div className="mb-10 flex justify-center">
        <AdUnit theme="transparent" />
      </div>
      
      {/* Comments section */}
      <CommentSection 
        comments={caseComments}
        onAddComment={handleAddComment}
        onLikeComment={handleLikeComment}
      />
    </div>
  );
};

export default DailyTea; 