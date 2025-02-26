'use client';

import { useEffect, useState } from 'react';

export default function LoadingSpinner() {
  const [dots, setDots] = useState('.');
  
  useEffect(() => {
    const interval = setInterval(() => {
      setDots(prev => prev.length >= 3 ? '.' : prev + '.');
    }, 400);
    
    return () => clearInterval(interval);
  }, []);
  
  return (
    <div className="flex flex-col items-center">
      <div className="relative w-20 h-20 mb-4">
        {/* Outer circle with Lithuania yellow */}
        <div className="absolute inset-0 rounded-full border-t-4 border-b-4 border-lt-yellow animate-spin-slow"></div>
        
        {/* Middle circle with Lithuania green */}
        <div className="absolute inset-3 rounded-full border-r-4 border-l-4 border-lt-green animate-spin" style={{ animationDirection: 'reverse' }}></div>
        
        {/* Inner circle with Lithuania red */}
        <div className="absolute inset-6 rounded-full border-2 border-lt-red animate-ping-slow"></div>
        
        {/* Euro symbol in the center */}
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="text-lt-blue font-bold text-xl">€</div>
        </div>
        
        {/* Animated particles */}
        <div className="absolute top-2 right-0 opacity-0 animate-euro-flow delay-300" style={{ animationDelay: '0.3s' }}>€</div>
        <div className="absolute top-6 right-4 opacity-0 animate-euro-flow delay-100" style={{ animationDelay: '0.9s' }}>€</div>
        <div className="absolute bottom-2 right-2 opacity-0 animate-euro-flow" style={{ animationDelay: '0.6s' }}>€</div>
      </div>
      
      <p className="text-lt-gray-dark font-medium">
        Kraunama{dots}
      </p>
    </div>
  );
} 