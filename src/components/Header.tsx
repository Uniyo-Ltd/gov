'use client';

import { useScrollController } from '@/components/ScrollController';
import { motion, useSpring, useTransform } from 'framer-motion';
import Link from 'next/link';
import { useEffect, useState } from 'react';

interface HeaderProps {
  variant?: 'default' | 'immersive';
}

export default function Header({ variant = 'default' }: HeaderProps) {
  const { scrollYProgress } = useScrollController();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const headerBg = useTransform(
    scrollYProgress,
    [0, 0.1],
    ['rgba(26, 42, 68, 0)', 'rgba(26, 42, 68, 0.95)']
  );
  
  // Create a spring animation for smoother progress bar
  const scrollYProgressSpring = useSpring(scrollYProgress, {
    stiffness: 300,
    damping: 40,
    restDelta: 0.001,
  });
  
  // Control header visibility on scroll
  const [prevScrollY, setPrevScrollY] = useState(0);
  const [visible, setVisible] = useState(true);
  
  useEffect(() => {
    const handleScroll = () => {
      const currentScrollY = window.scrollY;
      if (currentScrollY > prevScrollY && currentScrollY > 100) {
        setVisible(false);
      } else {
        setVisible(true);
      }
      setPrevScrollY(currentScrollY);
    };
    
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, [prevScrollY]);
  
  // Animation variants
  const headerVariants = {
    visible: { y: 0, opacity: 1 },
    hidden: { y: -100, opacity: 0 }
  };
  
  // Mobile menu
  const toggleMenu = () => {
    setIsMenuOpen(!isMenuOpen);
    if (!isMenuOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'auto';
    }
  };
  
  // Deepsee-inspired letter animation for logo
  const logoLetters = "LUXE".split("");
  
  return (
    <>
      <motion.header
        className={`fixed top-0 left-0 right-0 z-50 backdrop-blur-sm ${variant === 'immersive' ? 'pointer-events-none' : ''}`}
        style={{ background: headerBg }}
        initial="visible"
        animate={visible ? 'visible' : 'hidden'}
        variants={headerVariants}
        transition={{ duration: 0.3 }}
      >
        <div className="mx-auto px-6 py-6 flex items-center justify-between">
          {/* Logo */}
          <Link href="/">
            <motion.div 
              className="pointer-events-auto flex items-center space-x-2"
              whileHover={{ scale: 1.05 }}
              transition={{ duration: 0.3 }}
            >
              <div className="w-12 h-12 rounded-full bg-gradient-to-br from-teal via-gold to-bright-red p-0.5">
                <div className="w-full h-full rounded-full bg-deep-blue flex items-center justify-center">
                  <span className="text-white font-bold text-xl">LX</span>
                </div>
              </div>
              {variant === 'default' && (
                <div className="flex">
                  {logoLetters.map((letter, index) => (
                    <motion.span
                      key={index}
                      className="text-xl font-bold tracking-widest text-white"
                      initial={{ opacity: 0, y: 5 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.1 + 0.5 }}
                    >
                      {letter}
                    </motion.span>
                  ))}
                </div>
              )}
            </motion.div>
          </Link>
          
          {/* Desktop Navigation */}
          <nav className="hidden md:block pointer-events-auto">
            <ul className="flex space-x-8">
              <li>
                <Link 
                  href="/who-we-are" 
                  className="text-off-white hover:text-teal transition-colors tracking-wider font-light text-sm"
                >
                  WHO WE ARE
                </Link>
              </li>
              <li>
                <Link 
                  href="/what-we-do" 
                  className="text-off-white hover:text-teal transition-colors tracking-wider font-light text-sm"
                >
                  WHAT WE DO
                </Link>
              </li>
              <li>
                <Link 
                  href="/services" 
                  className="text-off-white hover:text-teal transition-colors tracking-wider font-light text-sm"
                >
                  SERVICES
                </Link>
              </li>
              <li>
                <Link 
                  href="/daily-tea" 
                  className="text-off-white hover:text-teal transition-colors tracking-wider font-light text-sm"
                >
                  DAILY TEA
                </Link>
              </li>
              <li>
                <Link 
                  href="/contact" 
                  className="px-5 py-2 bg-teal/10 border border-teal/30 text-teal rounded-xl hover:bg-teal/20 transition-all duration-300 tracking-wider text-sm"
                >
                  CONTACT
                </Link>
              </li>
            </ul>
          </nav>
          
          {/* Mobile menu button */}
          <motion.button 
            onClick={toggleMenu}
            className="md:hidden z-50 pointer-events-auto relative w-10 h-10 flex flex-col justify-center items-center"
            aria-label={isMenuOpen ? 'Close menu' : 'Open menu'}
            whileTap={{ scale: 0.95 }}
          >
            <span 
              className={`w-6 h-0.5 bg-white transition-all duration-300 ${isMenuOpen ? 'rotate-45 translate-y-0.5' : '-translate-y-1'}`}
            />
            <span 
              className={`w-6 h-0.5 bg-white transition-all duration-300 mt-1 ${isMenuOpen ? 'opacity-0' : 'opacity-100'}`}
            />
            <span 
              className={`w-6 h-0.5 bg-white transition-all duration-300 mt-1 ${isMenuOpen ? '-rotate-45 -translate-y-1.5' : 'translate-y-0'}`}
            />
          </motion.button>
        </div>
        
        {/* Progress bar */}
        <motion.div 
          className="h-0.5 bg-gradient-to-r from-teal via-gold to-bright-red"
          style={{ 
            scaleX: scrollYProgressSpring,
            transformOrigin: 'left',
          }}
        />
      </motion.header>
      
      {/* Mobile menu */}
      <motion.div 
        className="fixed inset-0 bg-deep-blue/95 backdrop-blur-lg z-40 md:hidden flex flex-col justify-center"
        initial={{ x: '100%' }}
        animate={{ x: isMenuOpen ? 0 : '100%' }}
        transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
      >
        <nav className="container mx-auto px-6">
          <ul className="flex flex-col space-y-8 items-center">
            <li>
              <Link 
                href="/who-we-are" 
                className="text-2xl font-light tracking-widest text-off-white"
                onClick={toggleMenu}
              >
                <motion.span
                  whileHover={{ color: "#00C4B4" }}
                  transition={{ duration: 0.3 }}
                >
                  WHO WE ARE
                </motion.span>
              </Link>
            </li>
            <li>
              <Link 
                href="/what-we-do" 
                className="text-2xl font-light tracking-widest text-off-white"
                onClick={toggleMenu}
              >
                <motion.span
                  whileHover={{ color: "#00C4B4" }}
                  transition={{ duration: 0.3 }}
                >
                  WHAT WE DO
                </motion.span>
              </Link>
            </li>
            <li>
              <Link 
                href="/services" 
                className="text-2xl font-light tracking-widest text-off-white"
                onClick={toggleMenu}
              >
                <motion.span
                  whileHover={{ color: "#00C4B4" }}
                  transition={{ duration: 0.3 }}
                >
                  SERVICES
                </motion.span>
              </Link>
            </li>
            <li>
              <Link 
                href="/daily-tea" 
                className="text-2xl font-light tracking-widest text-off-white"
                onClick={toggleMenu}
              >
                <motion.span
                  whileHover={{ color: "#00C4B4" }}
                  transition={{ duration: 0.3 }}
                >
                  DAILY TEA
                </motion.span>
              </Link>
            </li>
            <li className="pt-4">
              <Link 
                href="/contact" 
                className="px-8 py-3 bg-teal/10 border border-teal/30 text-teal rounded-xl text-xl font-light tracking-widest"
                onClick={toggleMenu}
              >
                CONTACT
              </Link>
            </li>
          </ul>
        </nav>
        
        <div className="absolute bottom-12 left-0 right-0 flex justify-center">
          <div className="text-center">
            <p className="text-gray-500 text-sm tracking-wider mb-2">
              FOLLOW US
            </p>
            <div className="flex space-x-6">
              <motion.a 
                href="https://instagram.com" 
                target="_blank" 
                rel="noopener noreferrer" 
                className="text-gray-400 hover:text-teal"
                whileHover={{ scale: 1.1, y: -3 }}
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="2" y="2" width="20" height="20" rx="5" ry="5"></rect>
                  <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"></path>
                  <line x1="17.5" y1="6.5" x2="17.51" y2="6.5"></line>
                </svg>
              </motion.a>
              <motion.a 
                href="https://twitter.com" 
                target="_blank" 
                rel="noopener noreferrer" 
                className="text-gray-400 hover:text-teal"
                whileHover={{ scale: 1.1, y: -3 }}
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M22 4s-.7 2.1-2 3.4c1.6 10-9.4 17.3-18 11.6 2.2.1 4.4-.6 6-2C3 15.5.5 9.6 3 5c2.2 2.6 5.6 4.1 9 4-.9-4.2 4-6.6 7-3.8 1.1 0 3-1.2 3-1.2z"></path>
                </svg>
              </motion.a>
              <motion.a 
                href="https://linkedin.com" 
                target="_blank" 
                rel="noopener noreferrer" 
                className="text-gray-400 hover:text-teal"
                whileHover={{ scale: 1.1, y: -3 }}
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z"></path>
                  <rect x="2" y="9" width="4" height="12"></rect>
                  <circle cx="4" cy="4" r="2"></circle>
                </svg>
              </motion.a>
            </div>
          </div>
        </div>
      </motion.div>
    </>
  );
} 