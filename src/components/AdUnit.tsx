'use client';

import { motion } from 'framer-motion';
import { useEffect, useState } from 'react';

type AdSize = 'small' | 'medium' | 'large' | 'leaderboard' | 'skyscraper';
type AdTheme = 'light' | 'dark' | 'transparent';

interface AdUnitProps {
  size?: AdSize;
  theme?: AdTheme;
  slot?: string;
  className?: string;
}

// Mock ads - in a real app, these would come from an ad server
const mockAds = [
  {
    id: 'ad1',
    title: 'Skaidrumo iniciatyva',
    description: 'Padėkite mums kovoti už skaidresnį valdymą',
    cta: 'Prisijunkite prie mūsų',
    imageUrl: '/images/ads/transparency.jpg',
    destinationUrl: 'https://example.com/transparency'
  },
  {
    id: 'ad2',
    title: 'Antikorupcijos fondas',
    description: 'Remkite mūsų tiriamąją žurnalistiką',
    cta: 'Paremti',
    imageUrl: '/images/ads/fund.jpg',
    destinationUrl: 'https://example.com/donate'
  },
  {
    id: 'ad3',
    title: 'Skaidrumo mokymai',
    description: 'Sužinokite kaip atpažinti korupciją',
    cta: 'Registruotis',
    imageUrl: '/images/ads/training.jpg',
    destinationUrl: 'https://example.com/training'
  }
];

export default function AdUnit({ size = 'medium', theme = 'dark', slot = 'default', className = '' }: AdUnitProps) {
  const [ad, setAd] = useState<typeof mockAds[0] | null>(null);
  const [isHovered, setIsHovered] = useState(false);
  const [impressionLogged, setImpressionLogged] = useState(false);

  // Determine dimensions based on size
  const getDimensions = () => {
    switch (size) {
      case 'small':
        return 'h-32 w-full';
      case 'medium':
        return 'h-60 w-full';
      case 'large':
        return 'h-80 w-full';
      case 'leaderboard':
        return 'h-24 w-full';
      case 'skyscraper':
        return 'h-full w-60 max-h-[600px]';
      default:
        return 'h-60 w-full';
    }
  };

  // Determine background color based on theme
  const getBackgroundColor = () => {
    switch (theme) {
      case 'light':
        return 'bg-white/90';
      case 'dark':
        return 'bg-deep-blue/90';
      case 'transparent':
        return 'bg-white/10 backdrop-blur-sm';
      default:
        return 'bg-deep-blue/90';
    }
  };

  // Determine border based on theme
  const getBorder = () => {
    switch (theme) {
      case 'light':
        return 'border border-teal/20';
      case 'dark':
        return 'border border-teal/20';
      case 'transparent':
        return 'border border-white/20';
      default:
        return 'border border-teal/20';
    }
  };

  // Simulate fetching an ad from ad server
  useEffect(() => {
    const loadAd = async () => {
      try {
        // Simulate network delay
        await new Promise(resolve => setTimeout(resolve, 500));
        
        // Pick a random ad from our mock ads
        const randomIndex = Math.floor(Math.random() * mockAds.length);
        setAd(mockAds[randomIndex]);
      } catch (error) {
        console.error('Error loading ad:', error);
      }
    };
    
    loadAd();
  }, [slot]);

  // Log an impression when the ad becomes visible
  useEffect(() => {
    if (ad && !impressionLogged) {
      console.log(`Ad impression logged for ${ad.id} in slot ${slot}`);
      setImpressionLogged(true);
    }
  }, [ad, slot, impressionLogged]);

  // Handle ad click
  const handleAdClick = () => {
    if (ad) {
      console.log(`Ad click logged for ${ad.id}`);
      window.open(ad.destinationUrl, '_blank');
    }
  };

  // Animation variants
  const adVariants = {
    initial: { opacity: 0 },
    animate: { opacity: 1 },
    hover: { scale: 1.02, transition: { duration: 0.2 } }
  };

  return (
    <div className={`${getDimensions()} ${getBorder()} ${getBackgroundColor()} ${className} rounded-xl overflow-hidden relative`}>
      {!ad ? (
        // Loading state
        <div className="flex items-center justify-center h-full w-full">
          <div className="animate-pulse bg-teal/20 h-4 w-24 rounded"></div>
        </div>
      ) : (
        // Ad content
        <motion.div
          className="h-full w-full cursor-pointer"
          variants={adVariants}
          initial="initial"
          animate="animate"
          whileHover="hover"
          onClick={handleAdClick}
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
        >
          <div className="relative h-full w-full">
            {/* Ad image or background */}
            <div 
              className="absolute inset-0 bg-cover bg-center transition-all duration-300"
              style={{ 
                backgroundImage: `url(${ad.imageUrl})`,
                filter: isHovered ? 'brightness(1.1)' : 'brightness(1)'
              }}
            />
            
            {/* Gradient overlay */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-black/10" />
            
            {/* Ad content */}
            <div className="absolute bottom-0 left-0 right-0 p-4 text-white">
              <h3 className="font-medium text-lg mb-1">{ad.title}</h3>
              <p className="text-sm text-white/80 mb-3 line-clamp-2">{ad.description}</p>
              
              <motion.div
                className="inline-block bg-teal hover:bg-teal/80 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.98 }}
              >
                {ad.cta}
              </motion.div>
            </div>
            
            {/* Sponsored tag */}
            <div className="absolute top-2 right-2 bg-black/40 text-white/70 text-xs px-2 py-1 rounded-full">
              Reklama
            </div>
          </div>
        </motion.div>
      )}
    </div>
  );
} 