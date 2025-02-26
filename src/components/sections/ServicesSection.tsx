'use client';

import { motion } from 'framer-motion';
import { useRef } from 'react';

interface ServiceCardProps {
  number: string;
  title: string;
  description: string;
  index: number;
}

const ServiceCard = ({ number, title, description, index }: ServiceCardProps) => {
  const cardRef = useRef<HTMLDivElement>(null);

  return (
    <motion.div
      ref={cardRef}
      className="relative p-8 rounded-xl overflow-hidden group"
      initial={{ opacity: 0, y: 50 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-100px" }}
      transition={{ duration: 0.7, delay: index * 0.1 }}
      whileHover={{ y: -10 }}
    >
      {/* Background and border effects */}
      <div className="absolute inset-0 bg-deep-blue bg-opacity-80 backdrop-blur-sm rounded-xl z-0" />
      <div className="absolute inset-0 border border-white/10 rounded-xl z-0" />
      <div className="absolute inset-0 bg-gradient-to-t from-teal/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-700 rounded-xl z-0" />
      
      {/* Card content */}
      <div className="relative z-10">
        <span className="block text-5xl font-light text-white/30 mb-4">{number}</span>
        
        <h3 className="text-xl text-white font-light tracking-wide mb-3">{title}</h3>
        
        <p className="text-white/70 font-light leading-relaxed mb-6">
          {description}
        </p>
        
        <motion.button
          className="flex items-center text-teal text-sm font-light"
          whileHover={{ x: 5 }}
          transition={{ duration: 0.2 }}
        >
          LEARN MORE
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="ml-2">
            <path d="M5 12h14"></path>
            <path d="m12 5 7 7-7 7"></path>
          </svg>
        </motion.button>
      </div>
    </motion.div>
  );
};

export default function ServicesSection() {
  const services = [
    {
      number: "01",
      title: "OPERATIONS",
      description: "We optimize your workflow, ensuring every process is streamlined for maximum efficiency and productivity. Our operational strategies are tailored to your unique business needs."
    },
    {
      number: "02",
      title: "OPTIMIZATION",
      description: "Through data-driven insights, we fine-tune your digital presence for optimal performance. From loading speeds to conversion rates, every metric is analyzed and enhanced."
    },
    {
      number: "03",
      title: "ADVERTISING",
      description: "Connect with your target audience through strategic advertising campaigns. We craft compelling messages that resonate with your brand identity and captivate your market."
    },
    {
      number: "04",
      title: "CREATIVE",
      description: "Our creative team brings fresh perspectives to your brand. We blend art and strategy to develop visually stunning designs that communicate your unique value proposition."
    }
  ];

  return (
    <section className="py-24 overflow-hidden bg-deep-blue/95 relative" id="services">
      {/* Background effects */}
      <div className="absolute inset-0 z-0 overflow-hidden">
        <div className="absolute inset-0 z-0 bg-[radial-gradient(circle_at_bottom_left,rgba(0,196,180,0.05),transparent_60%)]" />
        <motion.div
          className="absolute -top-20 -right-20 w-96 h-96 rounded-full bg-gold/5 filter blur-[80px]"
          animate={{ x: [0, -20, 0], y: [0, 20, 0], opacity: [0.2, 0.4, 0.2] }}
          transition={{ duration: 20, repeat: Infinity, ease: "easeInOut" }}
        />
      </div>

      <div className="container mx-auto px-6 relative z-10">
        {/* Section title */}
        <motion.div
          className="mb-20 text-center"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.7 }}
        >
          <h3 className="text-teal text-sm tracking-[0.3em] font-light mb-2">WHAT WE DO</h3>
          <h2 className="text-4xl md:text-5xl font-light tracking-wider mb-6 text-white">
            Our Services
          </h2>
          <p className="text-white/70 max-w-xl mx-auto leading-relaxed font-light">
            We offer a comprehensive range of services designed to elevate your digital presence
          </p>
        </motion.div>

        {/* Services grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {services.map((service, index) => (
            <ServiceCard
              key={service.number}
              number={service.number}
              title={service.title}
              description={service.description}
              index={index}
            />
          ))}
        </div>

        {/* CTA Section */}
        <motion.div
          className="mt-24 text-center"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.7, delay: 0.3 }}
        >
          <h3 className="text-2xl text-white font-light tracking-wider mb-6">Ready to transform your digital experience?</h3>
          
          <motion.button
            className="relative px-10 py-4 text-white tracking-widest font-light group overflow-hidden"
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
          >
            <div className="absolute inset-0 bg-gradient-to-r from-teal via-teal/70 to-teal opacity-10 group-hover:opacity-20 transition-opacity duration-300" />
            <div className="absolute inset-0 border border-teal/30 group-hover:border-teal/50 transition-colors duration-300" />
            
            <span className="relative z-10 flex items-center gap-3">
              SCHEDULE A CONSULTATION
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="group-hover:translate-x-1 transition-transform duration-300">
                <path d="M5 12h14"></path>
                <path d="m12 5 7 7-7 7"></path>
              </svg>
            </span>
            
            <motion.span 
              className="absolute inset-0 bg-white opacity-0"
              initial={{ x: "-100%" }}
              whileHover={{ x: "100%" }}
              transition={{ duration: 0.5 }}
            />
          </motion.button>
        </motion.div>
      </div>
    </section>
  );
} 