'use client';

import { useState, useEffect, useRef, useSyncExternalStore } from 'react';
import {
  motion,
  AnimatePresence,
  useMotionValue,
  useScroll,
  useSpring,
  useTransform,
} from 'framer-motion';
import {
  ArrowUpRight,
  Mail,
  Menu,
  X,
  Terminal,
  Copy,
  Check,
  ExternalLink,
} from 'lucide-react';
import Image from 'next/image';
import FluidBackground from './components/FluidBackground';
import Scroll3DObject from './components/Scroll3DObject';

const CONTACT_EMAIL = 'poorna.s.samarasinghe@gmail.com';

const NAV_ITEMS = [
  { label: 'About', href: '#about' },
  { label: 'Projects', href: '#projects' },
  { label: 'Contact', href: '#contact' },
];

const TECH_STACK = [
  'Next.js',
  'React',
  'TypeScript',
  'Node.js',
  'Python',
  'Firebase',
  'Tailwind CSS',
];

const EASE_OUT = [0.22, 1, 0.36, 1] as const;

const GithubIcon = ({ size = 24 }: { size?: number }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M15 22v-4a4.8 4.8 0 0 0-1-3.2c3-.3 6-1.6 6-6.6a5.5 5.5 0 0 0-1.5-3.8 5.2 5.2 0 0 0-.1-3.8s-1.2-.4-3.9 1.4a13.3 13.3 0 0 0-7 0C6.2 1.5 5 1.9 5 1.9a5.2 5.2 0 0 0-.1 3.8A5.5 5.5 0 0 0 3 9.5c0 5 3 6.3 6 6.6a4.8 4.8 0 0 0-1 3.2v4" />
  </svg>
);

const LinkedinIcon = ({ size = 24 }: { size?: number }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
    <rect x="2" y="9" width="4" height="12" />
    <circle cx="4" cy="4" r="2" />
  </svg>
);

const externalLinkProps = (href: string) =>
  href.startsWith('http')
    ? { target: '_blank', rel: 'noopener noreferrer' }
    : {};

interface ProjectLink {
  label: string;
  href: string;
}

interface Project {
  id: number;
  title: string;
  category: string;
  description: string;
  image: string;
  tags: string[];
  liveUrl?: string;
  repos?: ProjectLink[];
}

const PROJECTS: Project[] = [
  {
    id: 1,
    title: 'MindConnect',
    category: 'Full-Stack Web App',
    description:
      'An AI-powered mental wellness platform providing personalized emotional support and intelligent tools to help users understand, manage, and improve their mental well-being.',
    image: '/mindConnect.jpeg',
    tags: ['React', 'Tailwind CSS', 'Node.js'],
    repos: [
      {
        label: 'Frontend',
        href: 'https://github.com/Thashmika1234/mindconnect_frontend',
      },
      {
        label: 'Backend',
        href: 'https://github.com/poornasamarasinghe/mindConnectBackEnd',
      },
    ],
  },
  {
    id: 2,
    title: 'Jungle Eye Safari',
    category: 'Live Production Site',
    description:
      'A luxury wildlife safari platform showcasing Sri Lanka\u2019s national parks, helping travelers explore wildlife, browse curated packages, and book guided adventures with ease.',
    image: '/jungleeye.png',
    tags: ['Next.js', 'Node.js', 'Firebase'],
    liveUrl: 'https://jungleeyesafari.com/',
    repos: [
      {
        label: 'GitHub',
        href: 'https://github.com/ChalanaPiyumika/JungleEyeSafari',
      },
    ],
  },
  {
    id: 3,
    title: 'SafariNest',
    category: 'AI & Geolocation Platform',
    description:
      'An AI-powered safari booking platform combining seamless reservations with GPS-based wildlife sightings, live hotspots, and predictive insights for smarter exploration.',
    image: '/safarinest.png',
    tags: ['Next.js', 'Node.js', 'Firebase', 'Python'],
    repos: [
      {
        label: 'Frontend',
        href: 'https://github.com/poornasamarasinghe/SafariNest',
      },
      {
        label: 'Backend',
        href: 'https://github.com/poornasamarasinghe/Safarinest-Backend',
      },
    ],
  },
  {
    id: 4,
    title: 'RAVEN',
    category: 'UI/UX & Design System',
    description:
      'A luxury online clothing brand concept featuring a refined visual identity, component library, and modern storefront experience for men and women.',
    image: '/raven.png',
    tags: ['Figma', 'Storybook', 'TypeScript'],
  },
];

const SOCIAL_LINKS = [
  {
    icon: GithubIcon,
    href: 'https://github.com/poornasamarasinghe',
    label: 'GitHub',
  },
  {
    icon: LinkedinIcon,
    href: 'https://www.linkedin.com/in/poorna-samarasinghe-210038363',
    label: 'LinkedIn',
  },
  {
    icon: Mail,
    href: `mailto:${CONTACT_EMAIL}`,
    label: 'Email',
  },
];

const ScrollProgress = () => {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 30,
    restDelta: 0.001,
  });

  return (
    <motion.div
      style={{ scaleX }}
      className="fixed top-0 left-0 right-0 h-[2px] origin-left bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 z-[60]"
    />
  );
};

const useIsMobile = () => {
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)');
    const update = () => setIsMobile(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  return isMobile;
};

const Header = () => {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 20);
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    if (!isMobileMenuOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isMobileMenuOpen]);

  return (
    <>
      <header
        className={`fixed top-0 left-0 right-0 z-[55] transition-all duration-300 ${
          isScrolled || isMobileMenuOpen
            ? 'bg-gray-950/85 backdrop-blur-md border-b border-white/10 py-4'
            : 'bg-transparent py-5 sm:py-6'
        }`}
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex items-center justify-between">
          <motion.a
            href="#about"
            onClick={() => setIsMobileMenuOpen(false)}
            className="text-2xl font-bold font-[family-name:var(--font-outfit)] tracking-tighter"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5, ease: EASE_OUT }}
            whileHover={{ scale: 1.03 }}
          >
            <span className="text-white">Poorna</span>
            <span className="text-indigo-400">.</span>
          </motion.a>

          <nav className="hidden md:flex gap-8 items-center" aria-label="Main navigation">
            {NAV_ITEMS.map((item, i) => (
              <motion.a
                key={item.label}
                href={item.href}
                className="text-sm font-medium text-gray-300 hover:text-white transition-colors relative group"
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: i * 0.08, ease: EASE_OUT }}
              >
                {item.label}
                <span className="absolute -bottom-1 left-0 w-0 h-0.5 bg-indigo-500 transition-all duration-300 group-hover:w-full rounded-full" />
              </motion.a>
            ))}
            <motion.a
              href="#contact"
              className="px-5 py-2 text-sm font-medium rounded-full bg-white text-gray-950 hover:bg-gray-200 transition-colors"
              initial={{ opacity: 0, scale: 0.85 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5, delay: 0.25, ease: EASE_OUT }}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.96 }}
            >
              Hire Me
            </motion.a>
          </nav>

          <button
            type="button"
            className="md:hidden text-gray-300 hover:text-white p-2 -mr-2"
            onClick={() => setIsMobileMenuOpen((prev) => !prev)}
            aria-label={isMobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={isMobileMenuOpen}
          >
            {isMobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </header>

      <AnimatePresence>
        {isMobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
            transition={{ duration: 0.25, ease: EASE_OUT }}
            className="md:hidden fixed inset-0 z-50 bg-gray-950/95 backdrop-blur-xl flex flex-col items-center justify-center gap-8 px-6"
          >
            {NAV_ITEMS.map((item, i) => (
              <motion.a
                key={item.label}
                href={item.href}
                onClick={() => setIsMobileMenuOpen(false)}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.06 }}
                className="text-2xl font-[family-name:var(--font-outfit)] font-medium text-gray-300 hover:text-white transition-colors"
              >
                {item.label}
              </motion.a>
            ))}
            <motion.a
              href="#contact"
              onClick={() => setIsMobileMenuOpen(false)}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="mt-2 px-7 py-3 text-base font-semibold rounded-full bg-white text-gray-950 hover:bg-gray-200 transition-colors"
            >
              Hire Me
            </motion.a>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

const heroContainerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1,
      delayChildren: 0.12,
    },
  },
};

const heroItemVariants = {
  hidden: { opacity: 0, y: 24 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.6, ease: EASE_OUT },
  },
};

const Hero = () => {
  const isMobile = useIsMobile();
  const heroRef = useRef<HTMLElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });
  const smoothScroll = useSpring(scrollYProgress, {
    stiffness: 120,
    damping: 24,
  });

  const portraitRotateX = useTransform(smoothScroll, [0, 1], [0, isMobile ? 10 : 20]);
  const portraitRotateY = useTransform(smoothScroll, [0, 1], [0, isMobile ? 0 : -26]);
  const portraitScale = useTransform(smoothScroll, [0, 1], [1, isMobile ? 0.94 : 0.88]);
  const portraitY = useTransform(smoothScroll, [0, 1], [0, isMobile ? 16 : 72]);
  const textRotateX = useTransform(smoothScroll, [0, 1], [0, isMobile ? 0 : 10]);
  const textScale = useTransform(smoothScroll, [0, 1], [1, isMobile ? 1 : 0.94]);
  const textOpacity = useTransform(
    smoothScroll,
    [0, 0.65, 1],
    [1, isMobile ? 1 : 0.65, isMobile ? 0.65 : 0.25]
  );
  const badgeLeftY = useTransform(smoothScroll, [0, 1], [0, isMobile ? -12 : -45]);
  const badgeRightY = useTransform(smoothScroll, [0, 1], [0, isMobile ? -18 : -68]);

  return (
    <section
      ref={heroRef}
      id="about"
      className="relative min-h-[100dvh] flex items-center pt-24 sm:pt-28 pb-14 sm:pb-20 overflow-hidden scroll-mt-20"
    >
      {/* Ambient background glow */}
      <motion.div
        className="absolute top-1/4 -left-1/4 w-72 sm:w-96 h-72 sm:h-96 bg-indigo-600/20 rounded-full blur-[120px] pointer-events-none"
        animate={{ scale: [1, 1.12, 1], opacity: [0.35, 0.55, 0.35] }}
        transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
      />
      <motion.div
        className="absolute bottom-1/4 -right-1/4 w-72 sm:w-96 h-72 sm:h-96 bg-purple-600/20 rounded-full blur-[120px] pointer-events-none"
        animate={{ scale: [1.1, 1, 1.1], opacity: [0.45, 0.3, 0.45] }}
        transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut' }}
      />

      <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col-reverse md:flex-row items-center gap-10 md:gap-16 relative z-10 w-full">
        <motion.div
          style={{
            transformPerspective: 1200,
            rotateX: textRotateX,
            scale: textScale,
            opacity: textOpacity,
          }}
          className="w-full md:w-3/5 text-center md:text-left"
          variants={heroContainerVariants}
          initial="hidden"
          animate="visible"
        >
          <motion.div
            variants={heroItemVariants}
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/5 border border-white/10 mb-5 sm:mb-6"
          >
            <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
            <span className="text-xs font-medium text-gray-300">
              Available for new opportunities
            </span>
          </motion.div>

          <motion.h1
            variants={heroItemVariants}
            className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-bold tracking-tight leading-[1.1] mb-5 sm:mb-6 font-[family-name:var(--font-outfit)]"
          >
            Hi, I&apos;m{' '}
            <span className="bg-clip-text text-transparent bg-gradient-to-r from-indigo-400 via-purple-400 to-pink-400">
              Poorna.
            </span>
            <br />
            <span className="text-gray-400">I build the web.</span>
          </motion.h1>

          <motion.p
            variants={heroItemVariants}
            className="text-base sm:text-lg md:text-xl text-gray-400 leading-relaxed max-w-2xl mx-auto md:mx-0 mb-8 sm:mb-10 font-[family-name:var(--font-inter)]"
          >
            I&apos;m a Computer Science undergraduate passionate about building
            modern, user-focused web applications. I turn ideas into scalable,
            polished digital products using modern full-stack technologies.
          </motion.p>

          <motion.div
            variants={heroItemVariants}
            className="flex flex-col sm:flex-row gap-3.5 sm:gap-4 justify-center md:justify-start"
          >
            <motion.a
              href="#projects"
              whileHover={{ scale: 1.04, y: -2 }}
              whileTap={{ scale: 0.96 }}
              className="w-full sm:w-auto inline-flex justify-center items-center gap-2 px-7 py-3.5 sm:px-8 sm:py-4 bg-white text-gray-950 rounded-full font-semibold hover:bg-gray-200 transition-colors"
            >
              <Terminal size={18} />
              View Projects
            </motion.a>
            <motion.a
              href="#contact"
              whileHover={{ scale: 1.04, y: -2 }}
              whileTap={{ scale: 0.96 }}
              className="w-full sm:w-auto inline-flex justify-center items-center gap-2 px-7 py-3.5 sm:px-8 sm:py-4 bg-white/5 text-white border border-white/10 rounded-full font-semibold hover:bg-white/10 transition-colors"
            >
              <Mail size={18} />
              Get In Touch
            </motion.a>
          </motion.div>

          <motion.div
            variants={heroItemVariants}
            className="mt-10 sm:mt-12 flex flex-col sm:flex-row items-center justify-center md:justify-start gap-3.5 sm:gap-4 text-gray-400"
          >
            <p className="text-xs font-semibold uppercase tracking-widest text-gray-500 shrink-0">
              Tech Stack
            </p>
            <div className="hidden sm:block h-4 w-px bg-gray-800" />
            <div className="flex flex-wrap justify-center md:justify-start gap-2">
              {TECH_STACK.map((tech, index) => (
                <motion.span
                  key={tech}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.45 + index * 0.05, duration: 0.35 }}
                  whileHover={{ y: -2, borderColor: 'rgba(129, 140, 248, 0.5)' }}
                  className="px-3 py-1 rounded-full bg-white/5 border border-white/10 text-xs font-medium text-gray-300 transition-colors"
                >
                  {tech}
                </motion.span>
              ))}
            </div>
          </motion.div>
        </motion.div>

        <motion.div
          className="w-full md:w-2/5 flex justify-center"
          initial={{ opacity: 0, scale: 0.85, rotate: -4 }}
          animate={{ opacity: 1, scale: 1, rotate: 0 }}
          transition={{ duration: 0.75, delay: 0.3, type: 'spring', stiffness: 100 }}
        >
          <motion.div
            style={{
              transformPerspective: 1200,
              rotateX: portraitRotateX,
              rotateY: portraitRotateY,
              scale: portraitScale,
              y: portraitY,
            }}
            className="relative w-60 h-60 sm:w-80 sm:h-80 lg:w-96 lg:h-96"
          >
            <motion.div
              className="absolute inset-0 bg-gradient-to-tr from-indigo-500 to-purple-500 rounded-3xl blur-2xl opacity-40"
              animate={{ opacity: [0.3, 0.5, 0.3], scale: [0.98, 1.03, 0.98] }}
              transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
            />
            <div className="relative w-full h-full p-1 rounded-3xl bg-gradient-to-tr from-indigo-500 via-purple-500 to-pink-500">
              <div className="w-full h-full bg-gray-950 rounded-[23px] overflow-hidden relative">
                <Image
                  src="/my-profile.jpg"
                  alt="Poorna Samarasinghe"
                  fill
                  priority
                  className="object-cover hover:scale-110 transition-transform duration-700 ease-out grayscale hover:grayscale-0"
                />
              </div>
            </div>

            <motion.div
              style={{ y: badgeLeftY }}
              className="absolute -bottom-4 left-2 sm:-bottom-6 sm:-left-6 bg-gray-900/90 border border-gray-800 px-3.5 py-2.5 sm:p-4 rounded-2xl shadow-xl backdrop-blur-md"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.6 }}
            >
              <p className="text-[11px] sm:text-xs text-gray-400">Focus</p>
              <p className="text-sm sm:text-lg font-bold text-white">Full-Stack</p>
            </motion.div>

            <motion.div
              style={{ y: badgeRightY }}
              className="hidden sm:block absolute -top-5 -right-5 bg-gray-900/90 border border-gray-800 px-4 py-3 rounded-2xl shadow-xl backdrop-blur-md"
              initial={{ opacity: 0, y: -16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.7 }}
            >
              <p className="text-xs text-gray-400">Degree</p>
              <p className="text-sm font-bold text-indigo-300">CS Undergraduate</p>
            </motion.div>
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
};

const ProjectCard = ({
  project,
  index,
  isMobile,
}: {
  project: Project;
  index: number;
  isMobile: boolean;
}) => {
  const cardRef = useRef<HTMLElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: cardRef,
    offset: ['start 95%', 'end 10%'],
  });
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 130,
    damping: 24,
  });

  const rotateX = useTransform(
    smoothProgress,
    [0, 0.42, 1],
    [isMobile ? 16 : 26, 0, isMobile ? -4 : -10]
  );
  const rotateY = useTransform(
    smoothProgress,
    [0, 0.42, 1],
    isMobile
      ? [0, 0, 0]
      : [index % 2 === 0 ? -15 : 15, 0, index % 2 === 0 ? 5 : -5]
  );
  const scale = useTransform(
    smoothProgress,
    [0, 0.42, 1],
    [isMobile ? 0.92 : 0.84, 1, isMobile ? 0.98 : 0.94]
  );
  const opacity = useTransform(
    smoothProgress,
    [0, 0.28, 0.85, 1],
    [0.35, 1, 1, isMobile ? 0.85 : 0.55]
  );
  const y = useTransform(
    smoothProgress,
    [0, 0.42, 1],
    [isMobile ? 40 : 76, 0, isMobile ? -8 : -24]
  );

  const rawTiltX = useMotionValue(0);
  const rawTiltY = useMotionValue(0);
  const tiltX = useSpring(rawTiltX, { stiffness: 220, damping: 22 });
  const tiltY = useSpring(rawTiltY, { stiffness: 220, damping: 22 });

  const handleMouseMove = (e: React.MouseEvent<HTMLElement>) => {
    if (isMobile) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    rawTiltX.set(-py * 8);
    rawTiltY.set(px * 8);
  };

  const handleMouseLeave = () => {
    rawTiltX.set(0);
    rawTiltY.set(0);
  };

  const primaryHref = project.liveUrl ?? project.repos?.[0]?.href;

  return (
    <motion.article
      ref={cardRef}
      style={{
        transformPerspective: 1200,
        rotateX,
        rotateY,
        scale,
        opacity,
        y,
      }}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className={`group flex flex-col ${index % 2 !== 0 ? 'md:mt-16' : ''}`}
    >
      <motion.div
        style={{
          transformPerspective: 1200,
          transformStyle: 'preserve-3d',
          rotateX: tiltX,
          rotateY: tiltY,
        }}
        className="flex flex-col grow"
      >
      <div className="relative overflow-hidden rounded-2xl sm:rounded-3xl bg-gray-900 mb-5 sm:mb-6 aspect-[4/3] border border-white/5 group-hover:border-indigo-500/30 transition-colors shadow-2xl shadow-black/40">
        <div className="absolute inset-0 bg-gray-900/20 group-hover:bg-transparent z-10 transition-colors" />
        <Image
          src={project.image}
          alt={project.title}
          fill
          className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
        />
        <div
          style={{ transform: 'translateZ(24px)' }}
          className="absolute top-3 left-3 sm:top-4 sm:left-4 z-20"
        >
          <span className="px-3 py-1 rounded-full bg-gray-950/75 backdrop-blur-md border border-white/10 text-[11px] font-medium text-gray-200">
            {project.category}
          </span>
        </div>
        {primaryHref && (
          <div className="hidden md:flex absolute inset-0 bg-gradient-to-t from-gray-950/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 z-20 items-end p-8">
            <a
              href={primaryHref}
              {...externalLinkProps(primaryHref)}
              aria-label={`Open ${project.title}`}
              className="w-12 h-12 rounded-full bg-white text-gray-950 flex items-center justify-center hover:scale-110 transition-transform"
            >
              <ArrowUpRight size={22} />
            </a>
          </div>
        )}
      </div>

      <div className="flex flex-col grow">
        <h3 className="text-xl sm:text-2xl font-bold font-[family-name:var(--font-outfit)] text-white mb-2 sm:mb-2.5 group-hover:text-indigo-400 transition-colors">
          {project.title}
        </h3>
        <p className="text-sm sm:text-base text-gray-400 mb-4 sm:mb-5 leading-relaxed">
          {project.description}
        </p>

        <div className="flex flex-wrap gap-2">
          {project.tags.map((tag) => (
            <span
              key={tag}
              className="px-3 py-1 bg-white/5 border border-white/10 text-gray-300 text-xs font-medium rounded-full"
            >
              {tag}
            </span>
          ))}
        </div>

        {(project.liveUrl || project.repos) && (
          <div className="flex flex-wrap gap-2.5 mt-4 pt-4 border-t border-white/5">
            {project.liveUrl && (
              <a
                href={project.liveUrl}
                {...externalLinkProps(project.liveUrl)}
                className="group/btn inline-flex items-center gap-1.5 px-4 py-2 sm:px-3.5 sm:py-1.5 rounded-full bg-white text-gray-950 hover:bg-gray-200 text-xs font-semibold transition-colors"
              >
                <ExternalLink size={13} />
                <span>Live Site</span>
                <ArrowUpRight
                  size={13}
                  className="transition-transform group-hover/btn:translate-x-0.5 group-hover/btn:-translate-y-0.5"
                />
              </a>
            )}
            {project.repos?.map((repo) => (
              <a
                key={repo.label}
                href={repo.href}
                {...externalLinkProps(repo.href)}
                className="group/btn inline-flex items-center gap-1.5 px-4 py-2 sm:px-3.5 sm:py-1.5 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-300 hover:bg-indigo-500/20 hover:text-white text-xs font-medium transition-colors"
              >
                <GithubIcon size={14} />
                <span>{repo.label}</span>
                <ArrowUpRight
                  size={13}
                  className="transition-transform group-hover/btn:translate-x-0.5 group-hover/btn:-translate-y-0.5"
                />
              </a>
            ))}
          </div>
        )}
      </div>
      </motion.div>
    </motion.article>
  );
};

const Projects = () => {
  const isMobile = useIsMobile();

  return (
    <section
      id="projects"
      className="py-20 sm:py-28 md:py-32 px-4 sm:px-6 relative overflow-x-clip scroll-mt-20"
    >
      <div className="max-w-6xl mx-auto">
        <motion.div
          className="mb-12 sm:mb-16 md:mb-20 text-center md:text-left"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.5, ease: EASE_OUT }}
        >
          <p className="text-xs font-semibold uppercase tracking-widest text-indigo-400 mb-3">
            Selected Portfolio
          </p>
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold font-[family-name:var(--font-outfit)] mb-4">
            Featured <span className="text-indigo-400">Work</span>
          </h2>
          <p className="text-gray-400 max-w-xl mx-auto md:mx-0 text-base sm:text-lg">
            A selection of recent projects showcasing my work across full-stack
            web platforms, AI integrations, and interface design.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-10 lg:gap-12">
          {PROJECTS.map((project, index) => (
            <ProjectCard
              key={project.id}
              project={project}
              index={index}
              isMobile={isMobile}
            />
          ))}
        </div>
      </div>
    </section>
  );
};

const Contact = () => {
  const [copied, setCopied] = useState(false);
  const contactRef = useRef<HTMLElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: contactRef,
    offset: ['start 95%', 'center 60%'],
  });
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 140,
    damping: 24,
  });

  const cardRotateX = useTransform(smoothProgress, [0, 1], [24, 0]);
  const cardScale = useTransform(smoothProgress, [0, 1], [0.86, 1]);
  const cardOpacity = useTransform(smoothProgress, [0, 1], [0.3, 1]);
  const cardY = useTransform(smoothProgress, [0, 1], [64, 0]);

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(CONTACT_EMAIL);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      // Clipboard API may be unavailable in restricted contexts.
    }
  };

  return (
    <section
      ref={contactRef}
      id="contact"
      className="py-20 sm:py-28 md:py-32 px-4 sm:px-6 relative overflow-hidden scroll-mt-20"
    >
      <motion.div
        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-3xl h-96 bg-indigo-600/15 rounded-full blur-[110px] pointer-events-none"
        animate={{ scale: [1, 1.08, 1], opacity: [0.5, 0.8, 0.5] }}
        transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut' }}
      />

      <div className="max-w-4xl mx-auto text-center relative z-10">
        <motion.div
          style={{
            transformPerspective: 1200,
            rotateX: cardRotateX,
            scale: cardScale,
            opacity: cardOpacity,
            y: cardY,
          }}
          className="p-6 sm:p-10 md:p-16 rounded-3xl sm:rounded-[3rem] border border-white/10 bg-white/5 backdrop-blur-xl"
        >
          <p className="text-xs font-semibold uppercase tracking-widest text-purple-300 mb-3 sm:mb-4">
            Get In Touch
          </p>
          <h2 className="text-3xl sm:text-5xl lg:text-6xl font-bold font-[family-name:var(--font-outfit)] text-white mb-5 sm:mb-6 tracking-tight">
            Let&apos;s build something{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-400">
              extraordinary.
            </span>
          </h2>
          <p className="text-base sm:text-lg text-gray-400 mb-8 sm:mb-10 max-w-xl mx-auto leading-relaxed">
            I&apos;m currently available for freelance projects and software
            engineering opportunities. If you have an idea you&apos;d like to
            bring to life, I&apos;d love to hear from you.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3.5 sm:gap-4">
            <motion.a
              href={`mailto:${CONTACT_EMAIL}`}
              whileHover={{ scale: 1.04, y: -2 }}
              whileTap={{ scale: 0.96 }}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-3 px-7 py-3.5 sm:px-8 sm:py-4 bg-white text-gray-950 rounded-full font-bold text-base hover:bg-gray-200 transition-colors shadow-[0_0_40px_rgba(255,255,255,0.25)] hover:shadow-[0_0_60px_rgba(255,255,255,0.45)]"
            >
              <Mail size={20} />
              Say Hello
            </motion.a>

            <motion.button
              type="button"
              onClick={handleCopyEmail}
              whileHover={{ scale: 1.03, y: -2 }}
              whileTap={{ scale: 0.97 }}
              className="w-full sm:w-auto max-w-full inline-flex items-center justify-center gap-2.5 px-5 sm:px-6 py-3.5 sm:py-4 rounded-full bg-white/5 border border-white/10 text-gray-200 hover:bg-white/10 hover:text-white text-xs sm:text-sm font-medium transition-colors cursor-pointer"
            >
              <AnimatePresence mode="wait" initial={false}>
                {copied ? (
                  <motion.span
                    key="copied"
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    className="inline-flex items-center gap-2 text-emerald-400"
                  >
                    <Check size={16} />
                    Copied to clipboard
                  </motion.span>
                ) : (
                  <motion.span
                    key="copy"
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    className="inline-flex items-center gap-2 break-all sm:break-normal"
                  >
                    <Copy size={16} className="shrink-0" />
                    {CONTACT_EMAIL}
                  </motion.span>
                )}
              </AnimatePresence>
            </motion.button>
          </div>
        </motion.div>
      </div>
    </section>
  );
};

const emptySubscribe = () => () => {};

const Footer = () => {
  const year = useSyncExternalStore(
    emptySubscribe,
    () => new Date().getFullYear(),
    () => 2026
  );

  return (
    <footer className="relative z-10 border-t border-white/10 py-12 px-6 mt-auto bg-gray-950/40 backdrop-blur-sm">
      <div className="max-w-6xl mx-auto flex flex-col md:flex-row justify-between items-center gap-6">
        <div className="flex flex-col items-center md:items-start">
          <p className="text-xl font-bold font-[family-name:var(--font-outfit)] text-white mb-1">
            Poorna<span className="text-indigo-400">.</span>
          </p>
          <p className="text-gray-500 text-sm">
            &copy; {year} Poorna Samarasinghe. All rights reserved.
          </p>
        </div>

        <div className="flex items-center gap-4">
          {SOCIAL_LINKS.map((social) => (
            <motion.a
              key={social.label}
              href={social.href}
              {...externalLinkProps(social.href)}
              whileHover={{ y: -3, scale: 1.08 }}
              whileTap={{ scale: 0.94 }}
              className="w-10 h-10 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-gray-400 hover:text-white hover:bg-white/10 hover:border-white/20 transition-colors"
              aria-label={social.label}
            >
              <social.icon size={18} />
            </motion.a>
          ))}
        </div>
      </div>
    </footer>
  );
};

export default function PortfolioApp() {
  return (
    <div className="relative min-h-screen bg-[#030712] text-gray-200 font-[family-name:var(--font-inter)] selection:bg-indigo-500/30 selection:text-indigo-200 flex flex-col scroll-smooth overflow-x-clip">
      <FluidBackground />
      <Scroll3DObject />
      <ScrollProgress />
      <Header />
      <main className="relative z-10 grow">
        <Hero />
        <Projects />
        <Contact />
      </main>
      <Footer />
    </div>
  );
}
