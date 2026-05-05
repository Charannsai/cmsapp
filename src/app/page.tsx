"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  GitBranch,
  Zap,
  Code2,
  ArrowRight,
  Layers,
  Database,
  RefreshCw,
  CheckCircle2,
  Terminal,
  Sparkles,
  ChevronRight,
  Globe,
  Lock,
  Eye,
} from "lucide-react";
import { GithubIcon as Github } from "@/components/icons/GithubIcon";
import styles from "./landing.module.css";

const FLOW_STEPS = [
  { icon: Code2, label: "Build Frontend", desc: "Write your React/Next.js app" },
  { icon: GitBranch, label: "Connect Repo", desc: "Link your GitHub repository" },
  { icon: Sparkles, label: "AI Analyzes", desc: "AST parsing + AI interpretation" },
  { icon: Layers, label: "CMS Generated", desc: "Dynamic admin panel created" },
];

const FEATURES = [
  {
    icon: Terminal,
    title: "AST-Powered Detection",
    desc: "Babel parses your JSX/TSX to find every string, array, image, and link — no manual schema needed.",
    color: "#6366f1",
  },
  {
    icon: Sparkles,
    title: "AI Content Grouping",
    desc: "OpenAI interprets raw AST findings, naming fields, grouping sections, and building your content model.",
    color: "#a78bfa",
  },
  {
    icon: Database,
    title: "Auto Schema Generation",
    desc: "Content schemas are generated per page — Hero, Features, Footer — each with typed fields.",
    color: "#10b981",
  },
  {
    icon: Layers,
    title: "Dynamic Admin Panel",
    desc: "A complete CMS editor UI is generated from your schema — text inputs, image uploaders, array repeaters.",
    color: "#f59e0b",
  },
  {
    icon: GitBranch,
    title: "Git-Native Sync",
    desc: "Every content edit patches your source file, commits to your branch, and pushes to GitHub.",
    color: "#3b82f6",
  },
  {
    icon: RefreshCw,
    title: "Auto Deployment",
    desc: "Push triggers your deployment pipeline — Vercel detects changes, rebuilds, and your site is live.",
    color: "#ec4899",
  },
];

const CODE_BEFORE = `// Your existing code
export default function Hero() {
  return (
    <section>
      <h1>Scale your business</h1>
      <p>The modern platform for growth</p>
      <img src="/hero.png" alt="Hero" />
    </section>
  );
}`;

const CODE_AFTER = `// GitCMS detects ↓
{
  "hero": {
    "title": "Scale your business",
    "subtitle": "The modern platform for growth",
    "image": "/hero.png"
  }
}

// → Editable CMS generated
// → Edits commit back to repo
// → Site auto-deploys`;

export default function LandingPage() {
  const [activeStep, setActiveStep] = useState(0);
  const [codeTab, setCodeTab] = useState<"before" | "after">("before");

  useEffect(() => {
    const interval = setInterval(() => {
      setActiveStep((prev) => (prev + 1) % FLOW_STEPS.length);
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className={styles.page}>
      {/* Navigation */}
      <nav className={styles.nav}>
        <div className={styles.navInner}>
          <div className={styles.logo}>
            <div className={styles.logoIcon}>
              <GitBranch size={20} />
            </div>
            <span className={styles.logoText}>GitCMS</span>
          </div>
          <div className={styles.navLinks}>
            <a href="#how-it-works" className={styles.navLink}>How it Works</a>
            <a href="#features" className={styles.navLink}>Features</a>
            <a href="#demo" className={styles.navLink}>Demo</a>
          </div>
          <div className={styles.navActions}>
            <a href="/login" className="btn btn-ghost">Log in</a>
            <a href="/signup" className="btn btn-primary">
              <Github size={16} />
              Get Started
            </a>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className={styles.hero}>
        <div className={styles.heroGrid} />
        <div className={styles.heroGlow} />

        <motion.div
          className={styles.heroContent}
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
        >
          <div className={styles.heroBadge}>
            <Zap size={14} />
            <span>CMS Generation Engine</span>
          </div>

          <h1 className={styles.heroTitle}>
            Your frontend already
            <br />
            has a <span className="gradient-text">CMS</span>.
            <br />
            We uncover it.
          </h1>

          <p className={styles.heroSubtitle}>
            Connect your GitHub repository. We detect your content architecture
            with AST parsing and AI, then generate a full CMS — automatically.
          </p>

          <div className={styles.heroActions}>
            <a href="/signup" className={`btn btn-primary btn-lg ${styles.heroBtn}`}>
              <Github size={18} />
              Connect Repository
              <ArrowRight size={16} />
            </a>
            <a href="#demo" className={`btn btn-secondary btn-lg ${styles.heroBtnSecondary}`}>
              <Eye size={18} />
              See Demo
            </a>
          </div>

          <div className={styles.heroStats}>
            <div className={styles.stat}>
              <span className={styles.statValue}>0</span>
              <span className={styles.statLabel}>Schema Design</span>
            </div>
            <div className={styles.statDivider} />
            <div className={styles.stat}>
              <span className={styles.statValue}>0</span>
              <span className={styles.statLabel}>Manual Modeling</span>
            </div>
            <div className={styles.statDivider} />
            <div className={styles.stat}>
              <span className={styles.statValue}>0</span>
              <span className={styles.statLabel}>Editor Wiring</span>
            </div>
          </div>
        </motion.div>
      </section>

      {/* How It Works — Flow */}
      <section id="how-it-works" className={styles.flowSection}>
        <div className={styles.sectionHeader}>
          <span className={styles.sectionTag}>How It Works</span>
          <h2 className={styles.sectionTitle}>
            From repo to CMS in <span className="gradient-text-static">four steps</span>
          </h2>
          <p className={styles.sectionSubtitle}>
            The traditional flow is: Build → Design Schema → Build CMS → Connect API.
            <br />
            Our flow is: Build → Connect → Analyze → Done.
          </p>
        </div>

        <div className={styles.flowSteps}>
          {FLOW_STEPS.map((step, i) => (
            <motion.div
              key={step.label}
              className={`${styles.flowStep} ${i === activeStep ? styles.flowStepActive : ""}`}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }}
              viewport={{ once: true }}
              onClick={() => setActiveStep(i)}
            >
              <div className={styles.flowStepNumber}>{String(i + 1).padStart(2, "0")}</div>
              <div className={styles.flowStepIcon}>
                <step.icon size={24} />
              </div>
              <h3 className={styles.flowStepLabel}>{step.label}</h3>
              <p className={styles.flowStepDesc}>{step.desc}</p>
              {i < FLOW_STEPS.length - 1 && (
                <div className={styles.flowConnector}>
                  <ChevronRight size={16} />
                </div>
              )}
            </motion.div>
          ))}
        </div>
      </section>

      {/* Code Demo */}
      <section id="demo" className={styles.demoSection}>
        <div className={styles.sectionHeader}>
          <span className={styles.sectionTag}>Live Detection</span>
          <h2 className={styles.sectionTitle}>
            See what GitCMS <span className="gradient-text-static">sees</span>
          </h2>
        </div>

        <div className={styles.demoContainer}>
          <div className={styles.demoTabs}>
            <button
              className={`${styles.demoTab} ${codeTab === "before" ? styles.demoTabActive : ""}`}
              onClick={() => setCodeTab("before")}
            >
              <Code2 size={14} />
              Your Code
            </button>
            <button
              className={`${styles.demoTab} ${codeTab === "after" ? styles.demoTabActive : ""}`}
              onClick={() => setCodeTab("after")}
            >
              <Sparkles size={14} />
              GitCMS Output
            </button>
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={codeTab}
              className={styles.demoCode}
              initial={{ opacity: 0, x: codeTab === "before" ? -20 : 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: codeTab === "before" ? 20 : -20 }}
              transition={{ duration: 0.3 }}
            >
              <pre>
                <code>{codeTab === "before" ? CODE_BEFORE : CODE_AFTER}</code>
              </pre>
            </motion.div>
          </AnimatePresence>
        </div>
      </section>

      {/* Features Grid */}
      <section id="features" className={styles.featuresSection}>
        <div className={styles.sectionHeader}>
          <span className={styles.sectionTag}>Capabilities</span>
          <h2 className={styles.sectionTitle}>
            Everything happens <span className="gradient-text-static">automatically</span>
          </h2>
          <p className={styles.sectionSubtitle}>
            No schema design. No manual content modeling. No CMS setup. No editor wiring.
          </p>
        </div>

        <div className={styles.featuresGrid}>
          {FEATURES.map((feature, i) => (
            <motion.div
              key={feature.title}
              className={styles.featureCard}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.08 }}
              viewport={{ once: true }}
            >
              <div
                className={styles.featureIcon}
                style={{ background: `${feature.color}15`, color: feature.color }}
              >
                <feature.icon size={22} />
              </div>
              <h3 className={styles.featureTitle}>{feature.title}</h3>
              <p className={styles.featureDesc}>{feature.desc}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Positioning */}
      <section className={styles.positioningSection}>
        <motion.div
          className={styles.positioningContent}
          initial={{ opacity: 0, scale: 0.95 }}
          whileInView={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.6 }}
          viewport={{ once: true }}
        >
          <div className={styles.positioningBadge}>
            <Globe size={14} />
            Not another CMS
          </div>
          <h2 className={styles.positioningTitle}>
            Infrastructure that converts codebases into
            <span className="gradient-text"> editable content systems</span>.
          </h2>
          <div className={styles.positioningPoints}>
            <div className={styles.positioningPoint}>
              <CheckCircle2 size={18} className={styles.checkIcon} />
              <span>Not a headless CMS</span>
            </div>
            <div className={styles.positioningPoint}>
              <CheckCircle2 size={18} className={styles.checkIcon} />
              <span>Not a visual builder</span>
            </div>
            <div className={styles.positioningPoint}>
              <CheckCircle2 size={18} className={styles.checkIcon} />
              <span>A CMS generation engine</span>
            </div>
          </div>
          <div className={styles.positioningActions}>
            <a href="/signup" className="btn btn-primary btn-lg">
              <Github size={18} />
              Start Building
              <ArrowRight size={16} />
            </a>
          </div>
        </motion.div>
      </section>

      {/* Footer */}
      <footer className={styles.footer}>
        <div className={styles.footerInner}>
          <div className={styles.footerBrand}>
            <div className={styles.logo}>
              <div className={styles.logoIcon}>
                <GitBranch size={18} />
              </div>
              <span className={styles.logoText}>GitCMS</span>
            </div>
            <p className={styles.footerDesc}>
              Your frontend already has a CMS. We uncover it.
            </p>
          </div>
          <div className={styles.footerLinks}>
            <div className={styles.footerCol}>
              <h4>Product</h4>
              <a href="#features">Features</a>
              <a href="#how-it-works">How it Works</a>
              <a href="#demo">Demo</a>
            </div>
            <div className={styles.footerCol}>
              <h4>Support</h4>
              <a href="#">Documentation</a>
              <a href="#">GitHub</a>
              <a href="#">Contact</a>
            </div>
            <div className={styles.footerCol}>
              <h4>Legal</h4>
              <a href="#">Privacy</a>
              <a href="#">Terms</a>
            </div>
          </div>
        </div>
        <div className={styles.footerBottom}>
          <p>© 2026 GitCMS. All rights reserved.</p>
          <div className={styles.footerSecurity}>
            <Lock size={12} />
            <span>SOC 2 Compliant</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
