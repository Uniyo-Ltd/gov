'use client';

import { motion } from 'framer-motion';
import Link from 'next/link';

// Animation variants
const fadeInUp = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0 }
};

export default function Footer() {
  const currentYear = new Date().getFullYear();
  
  return (
    <footer className="bg-deep-blue relative overflow-hidden pt-24 pb-12">
      {/* Background elements */}
      <div className="absolute inset-0 z-0">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(0,196,180,0.03),transparent_80%)]" />
        <div className="absolute bottom-0 left-0 w-1/4 h-1/3 bg-gradient-to-t from-teal/5 to-transparent" />
        <div className="absolute top-0 right-0 w-1/3 h-1/4 bg-gradient-to-b from-gold/5 to-transparent" />
      </div>
      
      <div className="container mx-auto px-6 relative z-10">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12 mb-16">
          {/* Company Info */}
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            variants={fadeInUp}
          >
            <div className="mb-6">
              <Link href="/" className="text-white text-2xl tracking-widest font-light">
                <span className="text-teal">L</span>
                <span className="text-white">UXE</span>
              </Link>
            </div>
            <p className="text-white/70 font-light leading-relaxed mb-6">
              We craft luxurious digital experiences that redefine standards and elevate brands to new heights of elegance.
            </p>
            <div className="flex space-x-4">
              <motion.a
                href="#"
                className="w-10 h-10 flex items-center justify-center rounded-full border border-white/10 text-white/60 hover:text-teal hover:border-teal"
                whileHover={{ scale: 1.1, y: -3 }}
                whileTap={{ scale: 0.95 }}
                transition={{ duration: 0.2 }}
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"></path>
                </svg>
              </motion.a>
              
              <motion.a
                href="#"
                className="w-10 h-10 flex items-center justify-center rounded-full border border-white/10 text-white/60 hover:text-teal hover:border-teal"
                whileHover={{ scale: 1.1, y: -3 }}
                whileTap={{ scale: 0.95 }}
                transition={{ duration: 0.2 }}
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="2" y="2" width="20" height="20" rx="5" ry="5"></rect>
                  <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"></path>
                  <line x1="17.5" y1="6.5" x2="17.51" y2="6.5"></line>
                </svg>
              </motion.a>
              
              <motion.a
                href="#"
                className="w-10 h-10 flex items-center justify-center rounded-full border border-white/10 text-white/60 hover:text-teal hover:border-teal"
                whileHover={{ scale: 1.1, y: -3 }}
                whileTap={{ scale: 0.95 }}
                transition={{ duration: 0.2 }}
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M23 3a10.9 10.9 0 0 1-3.14 1.53 4.48 4.48 0 0 0-7.86 3v1A10.66 10.66 0 0 1 3 4s-4 9 5 13a11.64 11.64 0 0 1-7 2c9 5 20 0 20-11.5a4.5 4.5 0 0 0-.08-.83A7.72 7.72 0 0 0 23 3z"></path>
                </svg>
              </motion.a>
              
              <motion.a
                href="#"
                className="w-10 h-10 flex items-center justify-center rounded-full border border-white/10 text-white/60 hover:text-teal hover:border-teal"
                whileHover={{ scale: 1.1, y: -3 }}
                whileTap={{ scale: 0.95 }}
                transition={{ duration: 0.2 }}
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z"></path>
                  <rect x="2" y="9" width="4" height="12"></rect>
                  <circle cx="4" cy="4" r="2"></circle>
                </svg>
              </motion.a>
            </div>
          </motion.div>
          
          {/* Quick Links */}
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            transition={{ duration: 0.5, delay: 0.1 }}
            variants={fadeInUp}
          >
            <h3 className="text-white font-light text-lg tracking-wide mb-6">Quick Links</h3>
            <ul className="space-y-3">
              <FooterLink href="#" text="Home" />
              <FooterLink href="#about" text="About Us" />
              <FooterLink href="#services" text="Services" />
              <FooterLink href="#testimonials" text="Testimonials" />
              <FooterLink href="#contact" text="Contact" />
            </ul>
          </motion.div>
          
          {/* Services */}
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            transition={{ duration: 0.5, delay: 0.2 }}
            variants={fadeInUp}
          >
            <h3 className="text-white font-light text-lg tracking-wide mb-6">Our Services</h3>
            <ul className="space-y-3">
              <FooterLink href="#" text="UI/UX Design" />
              <FooterLink href="#" text="Web Development" />
              <FooterLink href="#" text="Branding & Identity" />
              <FooterLink href="#" text="Content Creation" />
              <FooterLink href="#" text="Digital Marketing" />
            </ul>
          </motion.div>
          
          {/* Contact Info */}
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            transition={{ duration: 0.5, delay: 0.3 }}
            variants={fadeInUp}
          >
            <h3 className="text-white font-light text-lg tracking-wide mb-6">Contact Us</h3>
            <ul className="space-y-5">
              <li className="flex items-start space-x-3">
                <div className="text-teal mt-1">
                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
                    <circle cx="12" cy="10" r="3"></circle>
                  </svg>
                </div>
                <span className="text-white/70 font-light">
                  123 Design Street<br />
                  San Francisco, CA 94103
                </span>
              </li>
              <li className="flex items-start space-x-3">
                <div className="text-teal mt-0.5">
                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"></path>
                  </svg>
                </div>
                <span className="text-white/70 font-light">+1 (555) 123-4567</span>
              </li>
              <li className="flex items-start space-x-3">
                <div className="text-teal mt-0.5">
                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path>
                    <polyline points="22,6 12,13 2,6"></polyline>
                  </svg>
                </div>
                <span className="text-white/70 font-light">hello@luxestudio.com</span>
              </li>
            </ul>
          </motion.div>
        </div>
        
        {/* Bottom section */}
        <div className="border-t border-white/10 pt-8">
          <div className="flex flex-col md:flex-row justify-between items-center">
            <motion.p 
              className="text-white/50 font-light text-sm"
              initial={{ opacity: 0 }}
              whileInView={{ opacity: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: 0.3 }}
            >
              © {currentYear} LUXE Studio. All rights reserved.
            </motion.p>
            
            <motion.div 
              className="flex space-x-6 mt-4 md:mt-0"
              initial={{ opacity: 0 }}
              whileInView={{ opacity: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: 0.4 }}
            >
              <Link href="#" className="text-white/50 text-sm hover:text-teal transition-colors">
                Privacy Policy
              </Link>
              <Link href="#" className="text-white/50 text-sm hover:text-teal transition-colors">
                Terms of Service
              </Link>
              <Link href="#" className="text-white/50 text-sm hover:text-teal transition-colors">
                Cookies Policy
              </Link>
            </motion.div>
          </div>
        </div>
      </div>
    </footer>
  );
}

// Footer link component
const FooterLink = ({ href, text }: { href: string; text: string }) => (
  <li>
    <Link 
      href={href}
      className="text-white/70 hover:text-teal transition-colors font-light flex items-center group"
    >
      <span className="inline-block w-0 transition-all duration-300 group-hover:w-2 group-hover:mr-2 h-[1px] bg-teal"></span>
      {text}
    </Link>
  </li>
); 