'use client';

import { motion } from 'framer-motion';
import Image from 'next/image';

// Reusable animation variants
const fadeInUpVariant = {
  hidden: { opacity: 0, y: 30 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: {
      delay: i * 0.1,
      duration: 0.7,
      ease: [0.43, 0.13, 0.23, 0.96]
    }
  })
};

// Team member card component
const TeamMember = ({
  name,
  role,
  index,
  imageUrl = "/assets/placeholder-avatar.jpg"
}: {
  name: string;
  role: string;
  index: number;
  imageUrl?: string;
}) => {
  return (
    <motion.div
      className="relative"
      custom={index}
      variants={fadeInUpVariant}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, margin: "-100px" }}
      whileHover={{ scale: 1.03 }}
      transition={{ duration: 0.3 }}
    >
      <div className="relative w-full aspect-[3/4] overflow-hidden rounded-lg mb-4">
        <div className="absolute inset-0 bg-gradient-to-t from-deep-blue/90 via-deep-blue/30 to-transparent z-10" />
        <Image
          src={imageUrl}
          alt={name}
          layout="fill"
          objectFit="cover"
          className="transition-transform duration-700 group-hover:scale-105"
        />
      </div>
      <h3 className="text-xl font-light tracking-wider text-white">{name}</h3>
      <p className="text-teal text-sm tracking-wide">{role}</p>
    </motion.div>
  );
};

export default function AboutSection() {
  return (
    <section className="py-24 overflow-hidden bg-deep-blue relative" id="about">
      {/* Background effects */}
      <div className="absolute inset-0 z-0">
        <motion.div
          className="absolute top-1/3 -right-40 w-96 h-96 rounded-full bg-teal/5 filter blur-[120px]"
          animate={{ x: [0, -30, 0], opacity: [0.2, 0.4, 0.2] }}
          transition={{ duration: 15, repeat: Infinity, ease: "easeInOut" }}
        />
        <motion.div
          className="absolute bottom-1/4 -left-40 w-80 h-80 rounded-full bg-bright-red/5 filter blur-[100px]"
          animate={{ x: [0, 30, 0], opacity: [0.2, 0.3, 0.2] }}
          transition={{ duration: 18, repeat: Infinity, ease: "easeInOut" }}
        />
      </div>

      <div className="container mx-auto px-6 relative z-10">
        {/* Section Title */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          className="mb-16 text-center"
        >
          <h3 className="text-teal text-sm tracking-[0.3em] font-light mb-2">WHO WE ARE</h3>
          <h2 className="text-4xl md:text-5xl font-light tracking-wider mb-6">
            <span className="text-white">We are </span>
            <span className="text-gold">partners</span>
            <span className="text-white"> in your journey</span>
          </h2>
          <p className="text-white/70 max-w-xl mx-auto leading-relaxed font-light">
            Our team of visionaries brings together decades of experience in luxury design and digital innovation.
          </p>
        </motion.div>

        {/* About Content Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-16 mb-24">
          {/* Left Column: Text */}
          <div className="flex flex-col justify-center">
            <motion.div
              initial={{ opacity: 0, x: -30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, margin: "-100px" }}
              transition={{ duration: 0.7 }}
              className="space-y-6"
            >
              <p className="text-white/80 leading-relaxed font-light">
                Founded in 2023, our studio has quickly become synonymous with immersive digital experiences that captivate and engage. We believe in pushing boundaries and challenging conventions to create memorable digital journeys.
              </p>
              
              <p className="text-white/80 leading-relaxed font-light">
                Our approach combines cutting-edge technology with timeless design principles, resulting in digital products that are both innovative and enduring.
              </p>
              
              <blockquote className="border-l-2 border-teal pl-6 my-8">
                <p className="text-lg text-white italic font-light">
                  "We don't just create websites, we craft digital experiences that tell your story."
                </p>
              </blockquote>
              
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.98 }}
                className="px-8 py-3 bg-teal/10 border border-teal/30 text-teal rounded-xl mt-6 tracking-wide hover:bg-teal/20 transition-all duration-300"
              >
                OUR PHILOSOPHY
              </motion.button>
            </motion.div>
          </div>
          
          {/* Right Column: Feature Image */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true, margin: "-100px" }}
            transition={{ duration: 0.7, delay: 0.2 }}
            className="relative aspect-[4/3] rounded-lg overflow-hidden"
          >
            <div className="absolute inset-0 bg-gradient-to-t from-deep-blue via-transparent to-transparent z-10" />
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="w-40 h-40 rounded-full border-2 border-white/10 flex items-center justify-center">
                <motion.div 
                  className="w-32 h-32 rounded-full border-2 border-white/20 flex items-center justify-center"
                  animate={{ rotate: 360 }}
                  transition={{ duration: 30, repeat: Infinity, ease: "linear" }}
                >
                  <div className="w-20 h-20 rounded-full bg-teal/20 flex items-center justify-center backdrop-blur-sm">
                    <span className="text-white text-3xl">LX</span>
                  </div>
                </motion.div>
              </div>
            </div>
          </motion.div>
        </div>
        
        {/* Team Section */}
        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.7 }}
          className="mt-24"
        >
          <h3 className="text-center text-2xl font-light tracking-wider text-white mb-12">OUR TEAM</h3>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            <TeamMember 
              name="SOPHIA CHEN" 
              role="Creative Director" 
              index={0} 
              imageUrl="/assets/team-1.jpg" 
            />
            <TeamMember 
              name="ALEXANDER BELL" 
              role="Technical Lead" 
              index={1} 
              imageUrl="/assets/team-2.jpg" 
            />
            <TeamMember 
              name="OLIVIA MARTINEZ" 
              role="UX Strategist" 
              index={2} 
              imageUrl="/assets/team-3.jpg" 
            />
            <TeamMember 
              name="ETHAN WRIGHT" 
              role="3D Specialist" 
              index={3} 
              imageUrl="/assets/team-4.jpg" 
            />
          </div>
        </motion.div>
      </div>
    </section>
  );
} 