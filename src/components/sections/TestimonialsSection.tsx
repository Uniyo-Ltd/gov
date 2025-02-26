'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useState } from 'react';

interface Testimonial {
  id: number;
  quote: string;
  author: string;
  position: string;
  company: string;
  imageUrl: string;
}

export default function TestimonialsSection() {
  const testimonials: Testimonial[] = [
    {
      id: 1,
      quote: "Luxe is one of those rare agencies that truly understands our vision. Their attention to detail and commitment to excellence has transformed our digital presence.",
      author: "Alexandra Peterson",
      position: "CEO",
      company: "Nova Enterprises",
      imageUrl: "/assets/testimonial-1.jpg"
    },
    {
      id: 2,
      quote: "Working with Luxe has been a game-changer for our brand. Their innovative approach to digital design has set us apart from our competitors.",
      author: "Marcus Chen",
      position: "Marketing Director",
      company: "Elysium Group",
      imageUrl: "/assets/testimonial-2.jpg"
    },
    {
      id: 3,
      quote: "The team at Luxe brought our vision to life with precision and creativity. Their understanding of luxury aesthetics is unmatched in the industry.",
      author: "Sophia Roberts",
      position: "Creative Lead",
      company: "Celestial Brands",
      imageUrl: "/assets/testimonial-3.jpg"
    }
  ];

  const [currentIndex, setCurrentIndex] = useState(0);
  const [direction, setDirection] = useState(0);
  const [isAutoplay, setIsAutoplay] = useState(true);

  // Autoplay functionality
  useEffect(() => {
    if (!isAutoplay) return;
    
    const interval = setInterval(() => {
      setDirection(1);
      setCurrentIndex((prevIndex) => (prevIndex + 1) % testimonials.length);
    }, 5000);
    
    return () => clearInterval(interval);
  }, [isAutoplay, testimonials.length]);

  // Navigate to the next testimonial
  const nextTestimonial = () => {
    setDirection(1);
    setCurrentIndex((prevIndex) => (prevIndex + 1) % testimonials.length);
    setIsAutoplay(false);
  };

  // Navigate to the previous testimonial
  const prevTestimonial = () => {
    setDirection(-1);
    setCurrentIndex((prevIndex) => (prevIndex === 0 ? testimonials.length - 1 : prevIndex - 1));
    setIsAutoplay(false);
  };

  // Animation variants
  const slideVariants = {
    enter: (direction: number) => ({
      x: direction > 0 ? 500 : -500,
      opacity: 0
    }),
    center: {
      x: 0,
      opacity: 1
    },
    exit: (direction: number) => ({
      x: direction < 0 ? 500 : -500,
      opacity: 0
    })
  };

  return (
    <section className="py-24 overflow-hidden bg-deep-blue relative" id="testimonials">
      {/* Background elements */}
      <div className="absolute inset-0 z-0">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(0,196,180,0.05),transparent_70%)]" />
        <motion.div
          className="absolute bottom-0 left-0 w-full h-40 bg-gradient-to-t from-deep-blue/90 to-transparent"
          animate={{ opacity: [0.5, 0.8, 0.5] }}
          transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
        />
      </div>
      
      <div className="container mx-auto px-6 relative z-10">
        {/* Section title */}
        <motion.div
          className="mb-16 text-center"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.7 }}
        >
          <h3 className="text-teal text-sm tracking-[0.3em] font-light mb-2">CLIENT TESTIMONIALS</h3>
          <h2 className="text-4xl md:text-5xl font-light tracking-wider mb-6 text-white">
            What Our Clients Say
          </h2>
        </motion.div>
        
        {/* Testimonial carousel */}
        <div className="max-w-4xl mx-auto relative">
          {/* Carousel controls */}
          <div className="absolute top-1/2 left-0 transform -translate-y-1/2 -translate-x-8 z-20 hidden md:block">
            <motion.button
              onClick={prevTestimonial}
              className="w-14 h-14 bg-deep-blue/80 backdrop-blur-sm border border-white/10 rounded-full flex items-center justify-center text-white"
              whileHover={{ scale: 1.1, backgroundColor: "rgba(0, 196, 180, 0.2)" }}
              whileTap={{ scale: 0.95 }}
              transition={{ duration: 0.2 }}
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M19 12H5"></path>
                <path d="M12 19l-7-7 7-7"></path>
              </svg>
            </motion.button>
          </div>
          
          <div className="absolute top-1/2 right-0 transform -translate-y-1/2 translate-x-8 z-20 hidden md:block">
            <motion.button
              onClick={nextTestimonial}
              className="w-14 h-14 bg-deep-blue/80 backdrop-blur-sm border border-white/10 rounded-full flex items-center justify-center text-white"
              whileHover={{ scale: 1.1, backgroundColor: "rgba(0, 196, 180, 0.2)" }}
              whileTap={{ scale: 0.95 }}
              transition={{ duration: 0.2 }}
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M5 12h14"></path>
                <path d="M12 5l7 7-7 7"></path>
              </svg>
            </motion.button>
          </div>
          
          {/* Carousel container */}
          <div className="relative h-96 overflow-hidden">
            <AnimatePresence initial={false} custom={direction} mode="wait">
              <motion.div
                key={currentIndex}
                custom={direction}
                variants={slideVariants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{
                  x: { type: "spring", stiffness: 300, damping: 30 },
                  opacity: { duration: 0.5 }
                }}
                className="absolute inset-0 flex flex-col items-center justify-center text-center p-6"
              >
                {/* Quote marks */}
                <div className="text-teal/30 text-8xl font-serif absolute top-0 left-0">"</div>
                
                {/* Testimonial image */}
                <div className="w-20 h-20 rounded-full overflow-hidden border-2 border-teal/30 mb-6 relative">
                  <div className="w-full h-full bg-gradient-to-br from-teal/20 to-gold/20" />
                </div>
                
                {/* Testimonial quote */}
                <blockquote className="text-xl md:text-2xl text-white font-light leading-relaxed mb-8 max-w-3xl">
                  {testimonials[currentIndex].quote}
                </blockquote>
                
                {/* Author details */}
                <div>
                  <h4 className="text-teal font-light text-lg">{testimonials[currentIndex].author}</h4>
                  <p className="text-white/60 text-sm">
                    {testimonials[currentIndex].position}, {testimonials[currentIndex].company}
                  </p>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
          
          {/* Indicator dots */}
          <div className="flex justify-center mt-8 space-x-3">
            {testimonials.map((_, index) => (
              <motion.button
                key={index}
                onClick={() => {
                  setDirection(index > currentIndex ? 1 : -1);
                  setCurrentIndex(index);
                  setIsAutoplay(false);
                }}
                className={`w-3 h-3 rounded-full ${index === currentIndex ? 'bg-teal' : 'bg-white/20'}`}
                whileHover={{ scale: 1.2 }}
                whileTap={{ scale: 0.9 }}
              />
            ))}
          </div>
        </div>
        
        {/* Client logos */}
        <motion.div
          className="mt-24 max-w-4xl mx-auto"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.7 }}
        >
          <h3 className="text-center text-white/50 text-sm tracking-wider mb-8 font-light">TRUSTED BY LEADING BRANDS</h3>
          
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            {[1, 2, 3, 4].map((index) => (
              <motion.div
                key={index}
                className="flex items-center justify-center"
                whileHover={{ scale: 1.05 }}
              >
                <div className="h-12 w-32 bg-white/10 rounded-md flex items-center justify-center">
                  <span className="text-white/40 text-xs font-light">LOGO {index}</span>
                </div>
              </motion.div>
            ))}
          </div>
        </motion.div>
      </div>
    </section>
  );
} 