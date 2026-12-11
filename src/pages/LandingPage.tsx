import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  ArrowRight,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  Menu,
  X,
} from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { ResilientImage } from '../components/ui/VisualFallback';
import heroSkillmapImg from '../assets/images/hero_skillmap_intelligence_1797004915422.jpg';
import featureResumeImg from '../assets/images/feature_resume_engine_1797004913983.jpg';
import featurePathwayImg from '../assets/images/feature_career_pathway_1797004914154.jpg';

interface PublicOverview {
  industryRolesCount: number;
  activeOpportunitiesCount: number;
  registeredStudentsCount: number;
  rolesPreview: Array<{ id: string; title: string; requiredSkillsCount: number }>;
}

const FAQS = [
  {
    q: 'How does SKILLMAP extract skills from a PDF resume?',
    a: 'SKILLMAP parses real text layers from uploaded PDF resumes up to 5 MB. It combines normalized skill taxonomy matching with optional Gemini AI structured extraction, recording evidence snippets from your document and reporting clearly if a scanned image PDF lacks extractable text.',
  },
  {
    q: 'How is the Skill Match Percentage calculated?',
    a: 'Every gap report displays both unweighted match (matched required skills divided by total required skills) and weighted match based on role-specific skill importance weights (1 to 5). Proficiency multipliers are shown separately, and match scores reflect technical keyword coverage rather than guaranteed hiring outcomes.',
  },
  {
    q: 'How is student privacy protected on the Recruiter Portal?',
    a: 'Recruiters can only discover students who explicitly enable profile sharing in their privacy settings. Resume summaries remain hidden unless a student separately authorizes resume sharing.',
  },
  {
    q: 'What happens if an external AI key is not configured?',
    a: 'SKILLMAP transparently runs its deterministic NLP and rule-based PDF parser fallback, clearly indicating the analysis method used on every resume report.',
  },
];

const WORKFLOW_STEPS = [
  { num: '01.', title: 'Student Registration & Profile', desc: 'Capture academic department, graduation year, and target career role.' },
  { num: '02.', title: 'PDF Resume Parsing', desc: 'Upload a PDF up to 5 MB for real text extraction and entity identification.' },
  { num: '03.', title: 'Skill Inventory Mapping', desc: 'Organize detected skills across 7 technical domains with explicit proficiency.' },
  { num: '04.', title: 'Industry Gap Comparison', desc: 'Compare capabilities against weighted requirements for 10+ industry roles.' },
  { num: '05.', title: 'Personalized Learning Roadmap', desc: 'Follow prioritized weekly modules with estimated durations and official docs.' },
  { num: '06.', title: 'Opportunity & Recruiter Match', desc: 'Discover matched internships and jobs while tracking application progress.' },
];

export default function LandingPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [overview, setOverview] = useState<PublicOverview | null>(null);
  const [selectedPreviewRole, setSelectedPreviewRole] = useState<'Full Stack Developer' | 'AI Engineer' | 'Data Analyst'>('Full Stack Developer');

  const [contactForm, setContactForm] = useState({
    name: '',
    email: '',
    organization: '',
    subject: '',
    message: '',
  });
  const [contactStatus, setContactStatus] = useState<{ type: 'idle' | 'submitting' | 'success' | 'error'; msg?: string }>({
    type: 'idle',
  });

  useEffect(() => {
    api
      .get('/public/overview')
      .then((res) => setOverview(res.data.data))
      .catch(() => null);
  }, []);

  const getDashboardRoute = () => {
    if (!user) return '/auth';
    if (user.role === 'college_admin') return '/admin';
    if (user.role === 'recruiter') return '/recruiter';
    return '/student';
  };

  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setContactStatus({ type: 'submitting' });
    try {
      const res = await api.post('/contact', contactForm);
      setContactStatus({ type: 'success', msg: res.data.message });
      setContactForm({ name: '', email: '', organization: '', subject: '', message: '' });
    } catch (err) {
      setContactStatus({ type: 'error', msg: (err as Error).message });
    }
  };

  const roleSamples: Record<
    'Full Stack Developer' | 'AI Engineer' | 'Data Analyst',
    { matched: string[]; missing: string[]; unweighted: number; weighted: number }
  > = {
    'Full Stack Developer': {
      matched: ['HTML', 'CSS', 'JavaScript', 'React', 'Git'],
      missing: ['Node.js', 'Express.js', 'MongoDB'],
      unweighted: 63,
      weighted: 59,
    },
    'AI Engineer': {
      matched: ['Python', 'Machine Learning', 'REST APIs', 'Git'],
      missing: ['NLP', 'TypeScript'],
      unweighted: 67,
      weighted: 65,
    },
    'Data Analyst': {
      matched: ['Python', 'Data Analysis', 'MySQL'],
      missing: ['Data Science', 'Git'],
      unweighted: 60,
      weighted: 70,
    },
  };

  const previewData = roleSamples[selectedPreviewRole];

  return (
    <div className="min-h-screen bg-[#080D1A] text-[#F8FAFC]">
      {/* Strict 3-Zone Top Bar */}
      <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-[#080D1A]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-6 py-4">
          {/* Zone 1: Brand Wordmark only */}
          <a href="#home" className="text-xl font-bold tracking-tight text-[#F8FAFC] whitespace-nowrap shrink-0">
            SKILLMAP
          </a>

          {/* Zone 2: 5 concise single-line nav links */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#94A3B8]">
            <a href="#home" className="hover:text-[#F8FAFC] transition-colors whitespace-nowrap shrink-0">
              Home
            </a>
            <a href="#features" className="hover:text-[#F8FAFC] transition-colors whitespace-nowrap shrink-0">
              Features
            </a>
            <a href="#how-it-works" className="hover:text-[#F8FAFC] transition-colors whitespace-nowrap shrink-0">
              How It Works
            </a>
            <a href="#about" className="hover:text-[#F8FAFC] transition-colors whitespace-nowrap shrink-0">
              About
            </a>
            <a href="#contact" className="hover:text-[#F8FAFC] transition-colors whitespace-nowrap shrink-0">
              Contact
            </a>
          </nav>

          {/* Zone 3: Login + Get Started */}
          <div className="hidden md:flex items-center gap-5 shrink-0">
            {user ? (
              <Link
                to={getDashboardRoute()}
                className="inline-flex items-center gap-2 rounded-lg bg-[#3B82F6] px-4 py-2 text-sm font-semibold text-white hover:bg-blue-500 transition-colors whitespace-nowrap shrink-0"
              >
                Open Workspace
                <ArrowRight className="w-4 h-4" />
              </Link>
            ) : (
              <>
                <Link
                  to="/auth?mode=login"
                  className="text-sm font-medium text-[#94A3B8] hover:text-[#F8FAFC] transition-colors whitespace-nowrap shrink-0"
                >
                  Login
                </Link>
                <Link
                  to="/auth?mode=register"
                  className="inline-flex items-center gap-2 rounded-lg bg-[#3B82F6] px-4 py-2 text-sm font-semibold text-white hover:bg-blue-500 transition-colors whitespace-nowrap shrink-0"
                >
                  Get Started
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="Toggle navigation menu"
            className="md:hidden inline-flex items-center justify-center rounded-lg border border-slate-800 p-2 text-slate-300 hover:bg-slate-900"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden border-t border-slate-800 bg-[#080D1A] px-6 py-4 space-y-3">
            <div className="flex flex-col gap-3 text-sm text-[#94A3B8]">
              <a href="#home" onClick={() => setMobileMenuOpen(false)} className="hover:text-white">
                Home
              </a>
              <a href="#features" onClick={() => setMobileMenuOpen(false)} className="hover:text-white">
                Features
              </a>
              <a href="#how-it-works" onClick={() => setMobileMenuOpen(false)} className="hover:text-white">
                How It Works
              </a>
              <a href="#about" onClick={() => setMobileMenuOpen(false)} className="hover:text-white">
                About
              </a>
              <a href="#contact" onClick={() => setMobileMenuOpen(false)} className="hover:text-white">
                Contact
              </a>
            </div>
            <div className="pt-3 border-t border-slate-800 flex items-center gap-3">
              <Link
                to="/auth?mode=login"
                className="flex-1 text-center rounded-lg border border-slate-700 px-4 py-2.5 text-sm font-medium text-slate-200"
              >
                Login
              </Link>
              <Link
                to="/auth?mode=register"
                className="flex-1 text-center rounded-lg bg-[#3B82F6] px-4 py-2.5 text-sm font-semibold text-white"
              >
                Get Started
              </Link>
            </div>
          </div>
        )}
      </header>

      <main>
        {/* 1. Hero Section */}
        <section id="home" className="relative overflow-hidden border-b border-slate-800/80">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(59,130,246,0.14),transparent_55%),radial-gradient(ellipse_at_bottom_left,rgba(6,182,212,0.09),transparent_50%)]" />
          <div className="relative mx-auto max-w-7xl px-6 py-16 lg:py-24">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-stretch">
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4 }}
                className="lg:col-span-6 flex flex-col justify-center"
              >
                <p className="text-xs font-medium tracking-wider text-[#06B6D4] mb-4">
                  Dynamic Skill Intelligence Platform · Students · Colleges · Recruiters
                </p>
                <h1
                  className="font-bold tracking-tight text-[#F8FAFC] text-balance leading-[1.1] mb-6"
                  style={{ fontSize: 'clamp(2.25rem, 4vw, 3.75rem)' }}
                >
                  Discover Your Skills. Bridge Your Future.
                </h1>
                <p className="text-base sm:text-lg text-[#94A3B8] leading-relaxed max-w-xl mb-8">
                  Transform your academic capabilities into industry-ready skills with intelligent resume analysis,
                  personalized learning paths and smart career matching.
                </p>

                <div className="flex flex-wrap items-center gap-4">
                  <button
                    type="button"
                    onClick={() => navigate(user ? getDashboardRoute() : '/auth?mode=register')}
                    className="inline-flex items-center gap-2 rounded-lg bg-[#3B82F6] px-6 py-3 text-sm font-semibold text-white hover:bg-blue-500 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {user ? 'Open Your Dashboard' : 'Get Started'}
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <a
                    href="#how-it-works"
                    className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-[#111827] px-6 py-3 text-sm font-semibold text-[#F8FAFC] hover:border-slate-500 transition-colors whitespace-nowrap shrink-0"
                  >
                    Explore Platform
                  </a>
                </div>

                <div className="mt-10 pt-6 border-t border-slate-800/80 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-[#94A3B8]">
                  <span>PDF Resume Parsing</span>
                  <span aria-hidden="true">·</span>
                  <span>Explainable Weighted Scoring</span>
                  <span aria-hidden="true">·</span>
                  <span>Privacy-First Recruiter Discovery</span>
                </div>
              </motion.div>

              {/* Hero Visual + Interactive Preview */}
              <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, delay: 0.08 }}
                className="lg:col-span-6 flex flex-col justify-between rounded-xl border border-slate-800 bg-[#111827] overflow-hidden"
              >
                <div className="relative h-56 sm:h-64 w-full overflow-hidden border-b border-slate-800">
                  <ResilientImage
                    src={heroSkillmapImg}
                    alt="SKILLMAP interconnected skill pathways visualization"
                    fallbackTitle="SKILLMAP Intelligence Graph"
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#111827] via-[#111827]/35 to-transparent" />
                  <div className="absolute bottom-4 left-5 right-5 flex items-end justify-between gap-4">
                    <div>
                      <p className="text-xs text-[#06B6D4] font-medium">Interactive Role Alignment Preview</p>
                      <h2 className="text-lg font-semibold text-white">Live Capability Gap Calculator</h2>
                    </div>
                    <span className="text-xs font-mono text-slate-300 tabular-nums">Sample Simulation</span>
                  </div>
                </div>

                <div className="p-6 space-y-5">
                  <div className="flex flex-wrap items-center gap-1.5 bg-[#172033] p-1 rounded-lg border border-slate-800">
                    {(['Full Stack Developer', 'AI Engineer', 'Data Analyst'] as const).map((roleName) => (
                      <button
                        key={roleName}
                        type="button"
                        onClick={() => setSelectedPreviewRole(roleName)}
                        className={`flex-1 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                          selectedPreviewRole === roleName
                            ? 'bg-[#3B82F6] text-white'
                            : 'text-[#94A3B8] hover:text-white'
                        }`}
                      >
                        {roleName}
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="rounded-lg bg-[#172033] p-4 border border-slate-800/80">
                      <p className="text-xs text-[#94A3B8] mb-1">Weighted Skill Match</p>
                      <p className="text-2xl font-bold font-mono text-[#3B82F6] tabular-nums">
                        {previewData.weighted}%
                      </p>
                    </div>
                    <div className="rounded-lg bg-[#172033] p-4 border border-slate-800/80">
                      <p className="text-xs text-[#94A3B8] mb-1">Unweighted Match</p>
                      <p className="text-2xl font-bold font-mono text-[#06B6D4] tabular-nums">
                        {previewData.unweighted}%
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                    <div>
                      <p className="font-medium text-[#22C55E] mb-2">Matched Capabilities</p>
                      <div className="flex flex-wrap gap-1.5">
                        {previewData.matched.map((s) => (
                          <span
                            key={s}
                            className="rounded-md bg-[#172033] border border-slate-700/80 px-2.5 py-1 text-slate-200"
                          >
                            {s}
                          </span>
                        ))}
                      </div>
                    </div>
                    <div>
                      <p className="font-medium text-[#F59E0B] mb-2">Detected Gaps for Roadmap</p>
                      <div className="flex flex-wrap gap-1.5">
                        {previewData.missing.map((s) => (
                          <span
                            key={s}
                            className="rounded-md bg-[#172033] border border-amber-500/30 px-2.5 py-1 text-amber-200"
                          >
                            {s}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            </div>
          </div>
        </section>

        {/* 2. Problem Statement & 3. Our Solution */}
        <section id="about" className="border-b border-slate-800/80 bg-[#0B1221]">
          <div className="mx-auto max-w-7xl px-6 py-20">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-start">
              <div className="space-y-4">
                <p className="text-xs font-medium text-[#F59E0B]">The Curriculum-to-Industry Gap</p>
                <h2 className="text-2xl sm:text-3xl font-bold text-[#F8FAFC] text-balance">
                  Academic transcripts rarely map cleanly to production engineering roles.
                </h2>
                <p className="text-[#94A3B8] leading-relaxed">
                  Students graduate with coursework knowledge yet struggle to pinpoint which frameworks, databases,
                  or engineering workflows are missing for target roles. Placement cells lack real-time cohort
                  visibility, and recruiters spend weeks screening unverified resumes.
                </p>
              </div>

              <div className="space-y-4">
                <p className="text-xs font-medium text-[#06B6D4]">The SKILLMAP Architecture</p>
                <h2 className="text-2xl sm:text-3xl font-bold text-[#F8FAFC] text-balance">
                  Explainable skill intelligence unifying students, institutions, and hiring teams.
                </h2>
                <p className="text-[#94A3B8] leading-relaxed">
                  SKILLMAP extracts technical evidence directly from PDF resumes, normalizes capabilities into a
                  centralized taxonomy, computes transparent weighted role gaps, builds progressive learning roadmaps,
                  and powers privacy-respecting candidate discovery.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* 4. Key Features (Asymmetric Bento Grid) */}
        <section id="features" className="border-b border-slate-800/80">
          <div className="mx-auto max-w-7xl px-6 py-20">
            <div className="max-w-2xl mb-12">
              <p className="text-xs font-medium text-[#3B82F6] mb-2">Core Capabilities</p>
              <h2 className="text-2xl sm:text-3xl font-bold text-[#F8FAFC] text-balance">
                Every workflow connects through real structured skill data.
              </h2>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Feature 1: Wide Card with generated image */}
              <div className="lg:col-span-2 rounded-xl border border-slate-800 bg-[#111827] overflow-hidden grid grid-cols-1 md:grid-cols-2">
                <div className="p-7 flex flex-col justify-between">
                  <div>
                    <p className="text-xs font-mono text-[#06B6D4] mb-2">01. Resume Intelligence</p>
                    <h3 className="text-xl font-bold text-white mb-3">
                      Authentic PDF Parsing & Skill Evidence Extraction
                    </h3>
                    <p className="text-sm text-[#94A3B8] leading-relaxed">
                      Validates PDF signatures up to 5 MB, extracts real text layers, detects programming languages,
                      frameworks, databases, and projects, and preserves line-level evidence without assuming unearned
                      proficiency.
                    </p>
                  </div>
                  <div className="pt-6 text-xs text-slate-400">
                    Hybrid Gemini AI + Deterministic NLP Fallback · Zero Fake Scans
                  </div>
                </div>
                <div className="h-60 md:h-full min-h-[240px] border-t md:border-t-0 md:border-l border-slate-800">
                  <ResilientImage
                    src={featureResumeImg}
                    alt="Document parsing into structured technical nodes"
                    fallbackTitle="PDF Resume Analyzer"
                    className="h-full w-full object-cover"
                  />
                </div>
              </div>

              {/* Feature 2 */}
              <div className="rounded-xl border border-slate-800 bg-[#111827] p-7 flex flex-col justify-between">
                <div>
                  <p className="text-xs font-mono text-[#8B5CF6] mb-2">02. Gap Engine</p>
                  <h3 className="text-xl font-bold text-white mb-3">
                    Weighted Industry Role Comparison
                  </h3>
                  <p className="text-sm text-[#94A3B8] leading-relaxed">
                    Evaluate readiness across 10 curated industry roles—from Full Stack and DevOps to AI Engineer—with
                    explicit formulas showing matched weights, missing priority skills, and proficiency adjustments.
                  </p>
                </div>
                <div className="pt-6 text-xs text-slate-400">
                  Formula-Backed Transparency · Role Customizer for Admins
                </div>
              </div>

              {/* Feature 3 */}
              <div className="rounded-xl border border-slate-800 bg-[#111827] p-7 flex flex-col justify-between">
                <div>
                  <p className="text-xs font-mono text-[#22C55E] mb-2">03. Smart Matching</p>
                  <h3 className="text-xl font-bold text-white mb-3">
                    Jobs, Internships & Privacy-First Recruiting
                  </h3>
                  <p className="text-sm text-[#94A3B8] leading-relaxed">
                    Rank internships and full-time roles by true skill overlap, track applications, and let recruiters
                    discover only students who explicitly opt in to profile sharing.
                  </p>
                </div>
                <div className="pt-6 text-xs text-slate-400">
                  Student Opt-In Controls · Application Status Pipeline
                </div>
              </div>

              {/* Feature 4: Wide Card with generated pathway image */}
              <div className="lg:col-span-2 rounded-xl border border-slate-800 bg-[#111827] overflow-hidden grid grid-cols-1 md:grid-cols-2">
                <div className="h-60 md:h-full min-h-[240px] border-b md:border-b-0 md:border-r border-slate-800">
                  <ResilientImage
                    src={featurePathwayImg}
                    alt="Ascending career learning pathway visualization"
                    fallbackTitle="Personalized Learning Roadmap"
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="p-7 flex flex-col justify-between">
                  <div>
                    <p className="text-xs font-mono text-[#3B82F6] mb-2">04. Learning Roadmap</p>
                    <h3 className="text-xl font-bold text-white mb-3">
                      Priority-Ordered Modules & Progress Persistence
                    </h3>
                    <p className="text-sm text-[#94A3B8] leading-relaxed">
                      Converts every missing critical skill into a structured weekly sequence with estimated study
                      hours, curated official documentation, and persistent lesson completion tracking.
                    </p>
                  </div>
                  <div className="pt-6 text-xs text-slate-400">
                    Adaptive Weekly Targets · Capstone Integration
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 5. How It Works */}
        <section id="how-it-works" className="border-b border-slate-800/80 bg-[#0B1221]">
          <div className="mx-auto max-w-7xl px-6 py-20">
            <div className="max-w-2xl mb-12">
              <p className="text-xs font-medium text-[#06B6D4] mb-2">End-to-End Architecture</p>
              <h2 className="text-2xl sm:text-3xl font-bold text-[#F8FAFC] text-balance">
                Six connected stages from resume upload to career progression.
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {WORKFLOW_STEPS.map((step) => (
                <div
                  key={step.num}
                  className="rounded-xl border border-slate-800 bg-[#111827] p-6 hover:border-slate-700 transition-colors"
                >
                  <span className="text-sm font-mono font-semibold text-[#3B82F6]">{step.num}</span>
                  <h3 className="mt-2 text-lg font-semibold text-white">{step.title}</h3>
                  <p className="mt-2 text-sm text-[#94A3B8] leading-relaxed">{step.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 6. Platform Benefits & 7. Demonstration Scope Metrics */}
        <section className="border-b border-slate-800/80">
          <div className="mx-auto max-w-7xl px-6 py-20 space-y-16">
            <div>
              <div className="max-w-2xl mb-10">
                <p className="text-xs font-medium text-[#8B5CF6] mb-2">Multi-Stakeholder Ecosystem</p>
                <h2 className="text-2xl sm:text-3xl font-bold text-[#F8FAFC] text-balance">
                  Purpose-built workspaces for every participant.
                </h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="rounded-xl border border-slate-800 bg-[#111827] p-7">
                  <h3 className="text-lg font-bold text-white mb-3">For Students</h3>
                  <ul className="space-y-2.5 text-sm text-[#94A3B8]">
                    <li>Automated PDF skill extraction with line evidence</li>
                    <li>Clear gap breakdown against target industry roles</li>
                    <li>Persistent weekly learning roadmaps and job matching</li>
                  </ul>
                </div>

                <div className="rounded-xl border border-slate-800 bg-[#111827] p-7">
                  <h3 className="text-lg font-bold text-white mb-3">For Colleges & Placement Cells</h3>
                  <ul className="space-y-2.5 text-sm text-[#94A3B8]">
                    <li>Department-level readiness and common gap analytics</li>
                    <li>Manage and customize evolving industry role benchmarks</li>
                    <li>Export clean CSV cohort reports for curriculum reviews</li>
                  </ul>
                </div>

                <div className="rounded-xl border border-slate-800 bg-[#111827] p-7">
                  <h3 className="text-lg font-bold text-white mb-3">For Recruiters</h3>
                  <ul className="space-y-2.5 text-sm text-[#94A3B8]">
                    <li>Post internships and entry-level roles with skill weights</li>
                    <li>Search opt-in candidates ranked by verified skill overlap</li>
                    <li>Shortlist applicants and update pipeline statuses directly</li>
                  </ul>
                </div>
              </div>
            </div>

            {/* Clearly Labeled Demonstration Catalog & Live DB Counts */}
            <div className="rounded-xl border border-slate-800 bg-[#111827] p-8">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8 pb-6 border-b border-slate-800">
                <div>
                  <p className="text-xs font-medium text-[#06B6D4] mb-1">
                    Demonstration Scope & Live Platform Catalog
                  </p>
                  <h3 className="text-xl font-bold text-white">
                    Seeded Benchmark Coverage (Demo Environment)
                  </h3>
                </div>
                <p className="text-xs text-[#94A3B8] max-w-md">
                  Values below reflect active benchmark records in this SKILLMAP instance and demonstration sample
                  opportunities, never fabricated external deployment claims.
                </p>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
                <div>
                  <p className="text-3xl font-bold font-mono text-white tabular-nums">
                    {overview?.industryRolesCount ?? 10}
                  </p>
                  <p className="mt-1 text-xs text-[#94A3B8]">Industry Role Frameworks</p>
                </div>
                <div>
                  <p className="text-3xl font-bold font-mono text-[#3B82F6] tabular-nums">33</p>
                  <p className="mt-1 text-xs text-[#94A3B8]">Standardized Catalog Skills</p>
                </div>
                <div>
                  <p className="text-3xl font-bold font-mono text-[#06B6D4] tabular-nums">
                    {overview?.activeOpportunitiesCount ?? 6}
                  </p>
                  <p className="mt-1 text-xs text-[#94A3B8]">Active & Sample Opportunities</p>
                </div>
                <div>
                  <p className="text-3xl font-bold font-mono text-[#22C55E] tabular-nums">
                    {overview?.registeredStudentsCount ?? 0}
                  </p>
                  <p className="mt-1 text-xs text-[#94A3B8]">Registered Student Profiles</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 8. FAQ */}
        <section className="border-b border-slate-800/80 bg-[#0B1221]">
          <div className="mx-auto max-w-4xl px-6 py-20">
            <h2 className="text-2xl sm:text-3xl font-bold text-[#F8FAFC] mb-8 text-center">
              Frequently Asked Questions
            </h2>
            <div className="space-y-3">
              {FAQS.map((item, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div key={item.q} className="rounded-xl border border-slate-800 bg-[#111827] overflow-hidden">
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      className="w-full flex items-center justify-between gap-4 px-6 py-4 text-left font-semibold text-sm sm:text-base text-white hover:bg-[#172033]/60 transition-colors cursor-pointer"
                    >
                      <span>{item.q}</span>
                      {isOpen ? (
                        <ChevronUp className="w-4 h-4 text-[#94A3B8] shrink-0" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-[#94A3B8] shrink-0" />
                      )}
                    </button>
                    {isOpen && (
                      <div className="px-6 pb-5 pt-1 text-sm text-[#94A3B8] leading-relaxed border-t border-slate-800/60">
                        {item.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* 9. Contact */}
        <section id="contact" className="border-b border-slate-800/80">
          <div className="mx-auto max-w-4xl px-6 py-20">
            <div className="grid grid-cols-1 md:grid-cols-5 gap-10">
              <div className="md:col-span-2 space-y-3">
                <p className="text-xs font-medium text-[#3B82F6]">Connect With SKILLMAP</p>
                <h2 className="text-2xl font-bold text-white">Institutional & Partner Inquiries</h2>
                <p className="text-sm text-[#94A3B8] leading-relaxed">
                  Interested in piloting SKILLMAP across your college placement cell or connecting recruiting teams?
                  Send an inquiry directly to our platform database.
                </p>
              </div>

              <form
                onSubmit={handleContactSubmit}
                className="md:col-span-3 rounded-xl border border-slate-800 bg-[#111827] p-6 space-y-4"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-[#94A3B8] mb-1.5">Full Name</label>
                    <input
                      type="text"
                      required
                      value={contactForm.name}
                      onChange={(e) => setContactForm({ ...contactForm, name: e.target.value })}
                      placeholder="Your name"
                      className="w-full rounded-lg border border-slate-700 bg-[#080D1A] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-[#3B82F6] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#94A3B8] mb-1.5">Email Address</label>
                    <input
                      type="email"
                      required
                      value={contactForm.email}
                      onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })}
                      placeholder="you@institution.edu"
                      className="w-full rounded-lg border border-slate-700 bg-[#080D1A] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-[#3B82F6] focus:outline-none"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-[#94A3B8] mb-1.5">College / Company</label>
                    <input
                      type="text"
                      value={contactForm.organization}
                      onChange={(e) => setContactForm({ ...contactForm, organization: e.target.value })}
                      placeholder="Optional"
                      className="w-full rounded-lg border border-slate-700 bg-[#080D1A] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-[#3B82F6] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#94A3B8] mb-1.5">Subject</label>
                    <input
                      type="text"
                      value={contactForm.subject}
                      onChange={(e) => setContactForm({ ...contactForm, subject: e.target.value })}
                      placeholder="Campus deployment"
                      className="w-full rounded-lg border border-slate-700 bg-[#080D1A] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-[#3B82F6] focus:outline-none"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#94A3B8] mb-1.5">Message</label>
                  <textarea
                    required
                    rows={3}
                    value={contactForm.message}
                    onChange={(e) => setContactForm({ ...contactForm, message: e.target.value })}
                    placeholder="Share your goals or questions..."
                    className="w-full rounded-lg border border-slate-700 bg-[#080D1A] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-[#3B82F6] focus:outline-none"
                  />
                </div>

                {contactStatus.type === 'success' && (
                  <div className="flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2.5 text-xs text-emerald-300">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>{contactStatus.msg}</span>
                  </div>
                )}
                {contactStatus.type === 'error' && (
                  <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-300">
                    {contactStatus.msg}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={contactStatus.type === 'submitting'}
                  className="rounded-lg bg-[#3B82F6] px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-500 disabled:opacity-60 transition-colors cursor-pointer"
                >
                  {contactStatus.type === 'submitting' ? 'Sending...' : 'Send Message'}
                </button>
              </form>
            </div>
          </div>
        </section>
      </main>

      {/* 10. Quiet Footer */}
      <footer className="bg-[#080D1A] py-10">
        <div className="mx-auto max-w-7xl px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#94A3B8]">
          <div className="flex items-center gap-3">
            <span className="font-bold text-sm text-white">SKILLMAP</span>
            <span aria-hidden="true">·</span>
            <span>Mapping Student Capabilities with Evolving Industry Requirements</span>
          </div>
          <div className="flex items-center gap-6">
            <a href="#features" className="hover:text-white transition-colors">
              Features
            </a>
            <a href="#how-it-works" className="hover:text-white transition-colors">
              Workflow
            </a>
            <Link to="/auth?mode=login" className="hover:text-white transition-colors">
              Sign In
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
