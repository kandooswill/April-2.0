import { useState, useEffect } from "react";
import { Link } from "react-router";
import { motion, AnimatePresence } from "motion/react";
import { ArrowRight, Play, Check, Star, Menu, X } from "lucide-react";

function AprilLogo({ light = false }: { light?: boolean }) {
  return (
    <div className="flex items-center gap-0">
      <span className="text-xl font-extrabold tracking-tight" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", color: light ? "#E0E0E2" : undefined }}>
        April
      </span>
      <span className="text-xl font-medium tracking-tight text-gray-400 dark:text-gray-500" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
        .ink
      </span>
    </div>
  );
}

function LogoMark() {
  return (
    <motion.div
      whileHover={{ scale: 1.05, rotate: 10 }}
      transition={{ type: "spring", stiffness: 300 }}
      className="w-8 h-8 rounded-full bg-gradient-to-br from-[#0047FF] to-[#002299] flex items-center justify-center shadow-[0_4px_16px_-2px_rgba(0,71,255,0.4)] flex-shrink-0"
    >
      <div className="w-3.5 h-3.5 rounded-full border-[2.5px] border-white/90" />
    </motion.div>
  );
}

const fadeInUp = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.6, ease: "easeOut" },
};

const staggerContainer = {
  animate: { transition: { staggerChildren: 0.1 } },
};

// ─── NAV ────────────────────────────────────────────────────
function LandingNav() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <nav
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        scrolled
          ? "bg-white/72 dark:bg-[#08080A]/72 backdrop-blur-xl border-b border-black/[0.04] dark:border-white/[0.04]"
          : "bg-transparent"
      }`}
    >
      <div className="max-w-6xl mx-auto px-4 md:px-8 h-16 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2.5 no-underline">
          <LogoMark />
          <AprilLogo />
        </Link>

        <ul className="hidden md:flex items-center gap-8 list-none">
          {["Features", "How it works", "Pricing", "Reviews"].map((label) => (
            <li key={label}>
              <a
                href={`#${label.toLowerCase().replace(/\s+/g, "-")}`}
                className="text-sm font-medium text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors no-underline"
              >
                {label}
              </a>
            </li>
          ))}
        </ul>

        <div className="hidden md:flex items-center gap-3">
          <Link to="/login" className="text-sm font-medium text-gray-700 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white transition-colors px-3 py-2 rounded-lg hover:bg-black/[0.03] dark:hover:bg-white/[0.04]">
            Sign in
          </Link>
          <Link
            to="/login"
            className="text-sm font-bold text-white px-4 py-2 rounded-lg bg-gradient-to-r from-[#0047FF] to-[#002299] shadow-[0_4px_16px_-2px_rgba(0,71,255,0.4)] hover:shadow-[0_8px_28px_-4px_rgba(0,71,255,0.5)] hover:-translate-y-px transition-all"
          >
            Start free
          </Link>
        </div>

        <button
          onClick={() => setMobileOpen(!mobileOpen)}
          className="md:hidden p-2 rounded-lg text-gray-600 dark:text-gray-400 hover:bg-black/[0.04] dark:hover:bg-white/[0.04]"
          aria-label="Toggle menu"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile menu */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="md:hidden bg-white/95 dark:bg-[#08080A]/95 backdrop-blur-xl border-b border-black/[0.04] dark:border-white/[0.04]"
          >
            <div className="px-6 py-4 flex flex-col gap-3">
              {["Features", "How it works", "Pricing", "Reviews"].map((label) => (
                <a
                  key={label}
                  href={`#${label.toLowerCase().replace(/\s+/g, "-")}`}
                  onClick={() => setMobileOpen(false)}
                  className="text-sm font-medium text-gray-600 dark:text-gray-400 py-2"
                >
                  {label}
                </a>
              ))}
              <div className="flex gap-3 mt-2 pt-3 border-t border-black/[0.04] dark:border-white/[0.04]">
                <Link to="/login" onClick={() => setMobileOpen(false)} className="flex-1 text-center text-sm font-medium text-gray-700 dark:text-gray-300 py-2.5 rounded-lg bg-black/[0.03] dark:bg-white/[0.04]">
                  Sign in
                </Link>
                <Link to="/login" onClick={() => setMobileOpen(false)} className="flex-1 text-center text-sm font-bold text-white py-2.5 rounded-lg bg-gradient-to-r from-[#0047FF] to-[#002299]">
                  Start free
                </Link>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
}

// ─── HERO MOCKUP ────────────────────────────────────────────
function HeroMockup() {
  return (
    <div className="mt-16 md:mt-20 px-3 max-w-5xl mx-auto">
      <motion.div
        initial={{ opacity: 0, y: 40 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, delay: 0.5, ease: "easeOut" }}
        className="bg-white dark:bg-white/[0.03] border border-black/[0.06] dark:border-white/[0.06] rounded-2xl overflow-hidden shadow-[0_32px_80px_-20px_rgba(0,0,0,0.1)] dark:shadow-[0_32px_80px_-20px_rgba(0,0,0,0.4)]"
      >
        {/* Browser bar */}
        <div className="px-4 py-3 border-b border-black/[0.04] dark:border-white/[0.04] bg-gray-50/80 dark:bg-white/[0.02] flex items-center gap-2">
          <div className="flex gap-1.5">
            <div className="w-2.5 h-2.5 rounded-full bg-red-500" />
            <div className="w-2.5 h-2.5 rounded-full bg-amber-500" />
            <div className="w-2.5 h-2.5 rounded-full bg-green-500" />
          </div>
          <div className="flex-1 text-center">
            <span className="text-[11px] text-gray-400 dark:text-gray-500 bg-white dark:bg-white/[0.03] border border-black/[0.04] dark:border-white/[0.06] rounded px-3 py-1 inline-block">
              app.april.ink/dashboard
            </span>
          </div>
        </div>

        {/* Mock app */}
        <div className="grid grid-cols-[200px_1fr] min-h-[400px]">
          {/* Sidebar */}
          <div className="border-r border-black/[0.04] dark:border-white/[0.04] p-4 flex flex-col gap-1 bg-white/60 dark:bg-white/[0.02]">
            <div className="flex items-center gap-2 mb-4 px-1">
              <div className="w-6 h-6 rounded-full bg-gradient-to-br from-[#0047FF] to-[#002299] flex items-center justify-center">
                <div className="w-2.5 h-2.5 rounded-full border-2 border-white/90" />
              </div>
              <div className="flex items-baseline gap-0">
                <span className="text-xs font-extrabold text-gray-900 dark:text-white tracking-tight">April</span>
                <span className="text-xs font-medium text-gray-400 tracking-tight">.ink</span>
              </div>
            </div>
            {[
              { label: "Dashboard", active: true },
              { label: "Inventory" },
              { label: "Invoices" },
              { label: "Vendors" },
              { label: "Settings" },
            ].map((item) => (
              <div
                key={item.label}
                className={`flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium transition-all ${
                  item.active
                    ? "text-[#0047FF] dark:text-[#4D7FFF] bg-[#0047FF]/[0.07] dark:bg-[#4D7FFF]/[0.1]"
                    : "text-gray-400 dark:text-gray-500"
                }`}
              >
                <div className="w-4 h-4 rounded bg-gray-200/60 dark:bg-white/[0.06]" />
                {item.label}
              </div>
            ))}
          </div>

          {/* Content */}
          <div className="p-4 md:p-6">
            <div className="flex items-center justify-between mb-5">
              <div>
                <div className="text-sm font-bold text-gray-900 dark:text-white">Dashboard</div>
                <div className="text-[11px] text-gray-400 dark:text-gray-500 mt-0.5">Your business at a glance</div>
              </div>
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-white bg-gradient-to-r from-[#0047FF] to-[#002299] px-3 py-1.5 rounded-lg">
                <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
                New Invoice
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2.5 mb-4">
              {[
                { label: "Revenue", value: "₹1.24L", delta: "↑ 18%", color: "text-emerald-500" },
                { label: "Invoices", value: "38", delta: "12 unpaid", color: "text-[#0047FF] dark:text-[#4D7FFF]" },
                { label: "Products", value: "142", delta: "3 low stock", color: "text-amber-500" },
              ].map((stat) => (
                <div key={stat.label} className="bg-white dark:bg-white/[0.03] border border-black/[0.04] dark:border-white/[0.06] rounded-xl p-3">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-gray-400 dark:text-gray-500 mb-1">{stat.label}</div>
                  <div className="text-lg font-extrabold text-gray-900 dark:text-white tracking-tight">{stat.value}</div>
                  <div className={`text-[10px] font-semibold mt-0.5 ${stat.color}`}>{stat.delta}</div>
                </div>
              ))}
            </div>

            <div className="bg-white dark:bg-white/[0.03] border border-black/[0.04] dark:border-white/[0.06] rounded-xl p-3">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-gray-400 dark:text-gray-500 mb-2">Revenue — Last 6 months</div>
              <svg viewBox="0 0 600 60" className="w-full h-14" preserveAspectRatio="none">
                <defs>
                  <linearGradient id="chartGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#0047FF" stopOpacity="0.15" />
                    <stop offset="100%" stopColor="#0047FF" stopOpacity="0" />
                  </linearGradient>
                </defs>
                <path d="M0,50 C60,45 100,38 160,28 C220,18 260,32 320,18 C380,5 420,15 480,5 C520,2 560,4 600,1" fill="none" stroke="#0047FF" strokeWidth="2" strokeLinecap="round" />
                <path d="M0,50 C60,45 100,38 160,28 C220,18 260,32 320,18 C380,5 420,15 480,5 C520,2 560,4 600,1 L600,60 L0,60 Z" fill="url(#chartGrad)" />
                <circle cx="600" cy="1" r="3" fill="#0047FF" />
                <circle cx="600" cy="1" r="6" fill="rgba(0,71,255,0.2)" />
              </svg>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

// ─── LANDING PAGE ───────────────────────────────────────────
export function Landing() {
  const [isDark, setIsDark] = useState(() => {
    if (typeof window !== "undefined") {
      const stored = localStorage.getItem("april-ink-theme");
      if (stored) return stored === "dark";
      return window.matchMedia("(prefers-color-scheme: dark)").matches;
    }
    return false;
  });

  useEffect(() => {
    if (isDark) {
      document.documentElement.classList.add("dark");
      localStorage.setItem("april-ink-theme", "dark");
    } else {
      document.documentElement.classList.remove("dark");
      localStorage.setItem("april-ink-theme", "light");
    }
  }, [isDark]);

  const features = [
    {
      icon: "📄",
      title: "GST-ready invoices in seconds",
      desc: "Create professional, GST-compliant invoices with your GSTIN, HSN codes, CGST/SGST split — everything the tax department expects. 4 beautiful templates.",
    },
    {
      icon: "📱",
      title: "UPI QR on every invoice",
      desc: "Your UPI QR code is automatically embedded. Clients scan and pay instantly — no chasing payments, no awkward follow-ups.",
    },
    {
      icon: "📦",
      title: "Inventory that thinks ahead",
      desc: "Real-time stock levels, low-stock alerts, SKU tracking, and order history. Know exactly what you have — and what you're running out of.",
    },
    {
      icon: "👥",
      title: "Client & vendor directory",
      desc: "Store GSTIN numbers, billing addresses, and contact details for every client. One click to populate a new invoice — no retyping.",
    },
    {
      icon: "📊",
      title: "Revenue at a glance",
      desc: "A dashboard that actually tells you something — top products, monthly revenue trends, unpaid invoices, and low-stock warnings front and center.",
    },
    {
      icon: "🌙",
      title: "Paper & Obsidian modes",
      desc: "A UI so good you'll actually enjoy opening it. Light or dark, it feels like a premium consumer app — not enterprise software from 2012.",
    },
  ];

  const steps = [
    { num: 1, title: "Create your profile", desc: "Add your business name, GSTIN, and UPI VPA. Takes under 3 minutes." },
    { num: 2, title: "Add your clients", desc: "Save client details once. GST numbers, addresses — auto-filled every invoice after that." },
    { num: 3, title: "Create an invoice", desc: "Pick a client, add line items, choose a template. GST calculated, QR embedded. Done." },
    { num: 4, title: "Watch the dashboard", desc: "Revenue, outstanding invoices, stock levels — your business health, always visible." },
  ];

  const testimonials = [
    {
      stars: 5,
      text: "I used to spend 30 minutes on every invoice. Now it's 2 minutes, with the UPI QR already embedded. My clients actually pay faster.",
      initials: "RK",
      name: "Rahul K.",
      role: "UI/UX Freelancer, Bangalore",
      gradient: "from-[#0047FF] to-[#002299]",
    },
    {
      stars: 5,
      text: "Finally something that gets Indian business. GST split, GSTIN validation, UPI — not an afterthought, it's just how it works out of the box.",
      initials: "PS",
      name: "Priya S.",
      role: "Brand Consultant, Mumbai",
      gradient: "from-emerald-500 to-emerald-700",
    },
    {
      stars: 5,
      text: "The dashboard alone is worth it. I can see at a glance what's paid, what's pending, what's running low. It's just clean.",
      initials: "AM",
      name: "Arjun M.",
      role: "Product Manager, Delhi",
      gradient: "from-violet-500 to-violet-700",
    },
  ];

  const plans = [
    {
      name: "Free",
      price: "0",
      desc: "Everything you need to get started. No expiry, no credit card.",
      features: ["50 invoices / month", "100 inventory items", "UPI QR on invoices", "Basic invoice templates", "GST-compliant invoices"],
      featured: false,
    },
    {
      name: "Starter",
      price: "299",
      desc: "For freelancers doing serious volume. Save ₹610 with annual billing.",
      features: ["500 invoices / month", "1,000 inventory items", "2 team members", "All 4 invoice templates", "Bulk PDF reports", "Priority support"],
      featured: true,
    },
    {
      name: "Professional",
      price: "699",
      desc: "For growing teams and agencies managing multiple clients.",
      features: ["Unlimited invoices & items", "5 team members", "Custom branding", "Advanced analytics", "API access", "Multi-location inventory"],
      featured: false,
    },
  ];

  return (
    <div className="min-h-screen bg-[#FDFDFD] dark:bg-[#08080A] text-[#1A1A1B] dark:text-[#E0E0E2]">
      <LandingNav />

      {/* ─── HERO ─── */}
      <section className="min-h-screen flex flex-col items-center justify-center text-center px-4 pt-20 pb-16 relative overflow-hidden">
        <div className="absolute w-[800px] h-[800px] rounded-full bg-gradient-to-br from-[#0047FF]/8 to-transparent top-1/2 left-1/2 -translate-x-1/2 -translate-y-[60%] pointer-events-none" />

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#0047FF] dark:text-[#4D7FFF] bg-[#0047FF]/[0.08] dark:bg-[#4D7FFF]/[0.1] border border-[#0047FF]/[0.15] px-4 py-1.5 rounded-full mb-8"
        >
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shadow-[0_0_8px_2px_rgba(0,200,83,0.5)] animate-pulse" />
          Now live — Free for freelancers
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.1 }}
          className="text-5xl sm:text-6xl md:text-7xl lg:text-8xl font-extrabold tracking-tight max-w-[14ch] mb-6 leading-[1.1]"
          style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
        >
          Your business,
          <br />
          <em className="not-italic bg-gradient-to-r from-[#0047FF] via-[#4D7FFF] to-[#002299] bg-clip-text text-transparent">
            written better.
          </em>
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="text-base md:text-lg text-gray-500 dark:text-gray-400 max-w-[50ch] mx-auto mb-10 leading-relaxed"
        >
          GST invoices, UPI payments, and inventory — all in one place. Built for Indian freelancers and consultants who'd rather be working than doing paperwork.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.3 }}
          className="flex items-center gap-3 flex-wrap justify-center mb-12"
        >
          <Link
            to="/login"
            className="inline-flex items-center gap-2 text-base font-bold text-white px-8 py-3.5 rounded-xl bg-gradient-to-r from-[#0047FF] to-[#002299] shadow-[0_8px_32px_-4px_rgba(0,71,255,0.5)] hover:shadow-[0_12px_40px_-4px_rgba(0,71,255,0.6)] hover:-translate-y-0.5 transition-all"
          >
            Start for free
            <ArrowRight className="w-4 h-4" />
          </Link>
          <button
            className="inline-flex items-center gap-2 text-base font-semibold text-gray-700 dark:text-gray-300 px-8 py-3.5 rounded-xl bg-gray-100 dark:bg-white/[0.04] border border-black/[0.06] dark:border-white/[0.06] hover:bg-white dark:hover:bg-white/[0.06] transition-all"
          >
            <Play className="w-4 h-4" />
            See a demo
          </button>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.4 }}
          className="flex items-center gap-6 text-xs text-gray-400 dark:text-gray-500 flex-wrap justify-center"
        >
          {[
            "No credit card required",
            "GST-compliant by default",
            "50 invoices free, always",
          ].map((text) => (
            <div key={text} className="flex items-center gap-1.5">
              <span className="w-4 h-4 rounded-full bg-emerald-500/15 flex items-center justify-center text-[9px] text-emerald-500">✓</span>
              {text}
            </div>
          ))}
        </motion.div>

        <HeroMockup />
      </section>

      {/* ─── FEATURES ─── */}
      <section id="features" className="py-24 px-4">
        <div className="max-w-5xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="mb-14"
          >
            <div className="text-[11px] font-bold uppercase tracking-widest text-[#0047FF] dark:text-[#4D7FFF] mb-4">Features</div>
            <h2 className="text-3xl md:text-5xl font-extrabold tracking-tight max-w-[22ch] mb-4" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
              Everything a freelancer actually needs
            </h2>
            <p className="text-base md:text-lg text-gray-500 dark:text-gray-400 max-w-[52ch] leading-relaxed">
              No accounting jargon. No double-entry headaches. Just the tools that keep your business running and your clients paying on time.
            </p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {features.map((f, i) => (
              <motion.div
                key={f.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: i * 0.08 }}
                whileHover={{ y: -3 }}
                className="bg-white dark:bg-white/[0.03] border border-black/[0.06] dark:border-white/[0.06] rounded-2xl p-7 relative overflow-hidden group hover:shadow-[0_20px_60px_-12px_rgba(0,0,0,0.1)] dark:hover:shadow-[0_20px_60px_-12px_rgba(0,0,0,0.3)] transition-all"
              >
                <div className="absolute top-0 left-0 right-0 h-0.5 bg-gradient-to-r from-transparent via-[#0047FF]/30 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                <div className="w-11 h-11 rounded-xl bg-[#0047FF]/[0.08] dark:bg-[#4D7FFF]/[0.1] flex items-center justify-center text-xl mb-5">
                  {f.icon}
                </div>
                <h3 className="text-base font-bold tracking-tight mb-2" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
                  {f.title}
                </h3>
                <p className="text-sm text-gray-500 dark:text-gray-400 leading-relaxed">{f.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── HOW IT WORKS ─── */}
      <section id="how-it-works" className="py-24 px-4 bg-gray-50/80 dark:bg-white/[0.02]">
        <div className="max-w-5xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="mb-14 text-center"
          >
            <div className="text-[11px] font-bold uppercase tracking-widest text-[#0047FF] dark:text-[#4D7FFF] mb-4">How it works</div>
            <h2 className="text-3xl md:text-5xl font-extrabold tracking-tight max-w-[22ch] mx-auto mb-4" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
              Set up in 5 minutes, invoice in 2
            </h2>
            <p className="text-base md:text-lg text-gray-500 dark:text-gray-400 max-w-[52ch] mx-auto leading-relaxed">
              April.ink is built around the principle that your tools should stay out of your way.
            </p>
          </motion.div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {steps.map((s, i) => (
              <motion.div
                key={s.num}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: i * 0.1 }}
                className="text-center"
              >
                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-[#0047FF] to-[#002299] text-white flex items-center justify-center text-lg font-extrabold mx-auto mb-5 shadow-[0_8px_24px_-4px_rgba(0,71,255,0.4)]">
                  {s.num}
                </div>
                <h3 className="text-base font-bold mb-2" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>{s.title}</h3>
                <p className="text-sm text-gray-500 dark:text-gray-400 leading-relaxed">{s.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── TESTIMONIALS ─── */}
      <section id="reviews" className="py-24 px-4 bg-gray-50/80 dark:bg-white/[0.02]">
        <div className="max-w-5xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="mb-12 text-center"
          >
            <div className="text-[11px] font-bold uppercase tracking-widest text-[#0047FF] dark:text-[#4D7FFF] mb-4">Early users</div>
            <h2 className="text-3xl md:text-5xl font-extrabold tracking-tight max-w-[22ch] mx-auto" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
              Built with feedback from real freelancers
            </h2>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {testimonials.map((t, i) => (
              <motion.div
                key={t.name}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: i * 0.1 }}
                className="bg-white dark:bg-white/[0.03] border border-black/[0.06] dark:border-white/[0.06] rounded-2xl p-7"
              >
                <div className="text-amber-500 text-sm mb-4">{"★".repeat(t.stars)}</div>
                <p className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed mb-5 italic">"{t.text}"</p>
                <div className="flex items-center gap-3">
                  <div className={`w-9 h-9 rounded-full bg-gradient-to-br ${t.gradient} text-white flex items-center justify-center text-xs font-bold flex-shrink-0`}>
                    {t.initials}
                  </div>
                  <div>
                    <div className="text-sm font-bold" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>{t.name}</div>
                    <div className="text-xs text-gray-400 dark:text-gray-500">{t.role}</div>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── PRICING ─── */}
      <section id="pricing" className="py-24 px-4">
        <div className="max-w-5xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="mb-14 text-center"
          >
            <div className="text-[11px] font-bold uppercase tracking-widest text-[#0047FF] dark:text-[#4D7FFF] mb-4">Pricing</div>
            <h2 className="text-3xl md:text-5xl font-extrabold tracking-tight max-w-[22ch] mx-auto mb-4" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
              Start free. Grow when you're ready.
            </h2>
            <p className="text-base md:text-lg text-gray-500 dark:text-gray-400 max-w-[52ch] mx-auto leading-relaxed">
              No surprise charges. No credit card to start. Upgrade only when April.ink has genuinely made your business better.
            </p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-start">
            {plans.map((p, i) => (
              <motion.div
                key={p.name}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: i * 0.1 }}
                className={`bg-white dark:bg-white/[0.03] border rounded-2xl p-7 relative ${
                  p.featured
                    ? "border-[#0047FF]/30 dark:border-[#4D7FFF]/30 bg-gradient-to-br from-[#0047FF]/[0.03] to-transparent"
                    : "border-black/[0.06] dark:border-white/[0.06]"
                }`}
              >
                {p.featured && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-gradient-to-r from-[#0047FF] to-[#002299] text-white text-[11px] font-bold uppercase tracking-wider px-3.5 py-1 rounded-full shadow-[0_4px_12px_-2px_rgba(0,71,255,0.4)] whitespace-nowrap">
                    Most popular
                  </div>
                )}
                <div className="text-[11px] font-bold uppercase tracking-widest text-gray-400 dark:text-gray-500 mb-3.5">{p.name}</div>
                <div className="flex items-baseline gap-1 mb-1.5">
                  <span className="text-lg font-bold">₹</span>
                  <span className="text-5xl font-extrabold tracking-tight leading-none" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>{p.price}</span>
                  <span className="text-sm text-gray-400 dark:text-gray-500">/ month</span>
                </div>
                <p className="text-sm text-gray-500 dark:text-gray-400 mb-6 pb-6 border-b border-black/[0.06] dark:border-white/[0.06] leading-relaxed">{p.desc}</p>
                <ul className="space-y-2.5 mb-7">
                  {p.features.map((f) => (
                    <li key={f} className="flex items-start gap-2.5 text-sm">
                      <span className="w-4 h-4 rounded-full bg-emerald-500/15 flex items-center justify-center text-[9px] text-emerald-500 flex-shrink-0 mt-0.5">✓</span>
                      {f}
                    </li>
                  ))}
                </ul>
                <Link
                  to="/login"
                  className={`block text-center text-sm font-bold py-3 rounded-xl transition-all ${
                    p.featured
                      ? "text-white bg-gradient-to-r from-[#0047FF] to-[#002299] shadow-[0_6px_20px_-4px_rgba(0,71,255,0.45)] hover:shadow-[0_10px_30px_-4px_rgba(0,71,255,0.55)] hover:-translate-y-px"
                      : "text-gray-700 dark:text-gray-300 bg-gray-100 dark:bg-white/[0.04] border border-black/[0.06] dark:border-white/[0.06] hover:bg-white dark:hover:bg-white/[0.06]"
                  }`}
                >
                  {p.price === "0" ? "Start for free" : `Get ${p.name}`}
                </Link>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── CTA ─── */}
      <section className="py-24 px-4 text-center relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-[#0047FF]/4 to-transparent pointer-events-none" />
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="relative max-w-3xl mx-auto"
        >
          <div className="text-[11px] font-bold uppercase tracking-widest text-[#0047FF] dark:text-[#4D7FFF] mb-4">Get started</div>
          <h2 className="text-4xl md:text-6xl font-extrabold tracking-tight max-w-[18ch] mx-auto mb-5 leading-[1.1]" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
            Your first invoice is
            <br />
            <em className="not-italic bg-gradient-to-r from-[#0047FF] to-[#4D7FFF] bg-clip-text text-transparent">already waiting.</em>
          </h2>
          <p className="text-base md:text-lg text-gray-500 dark:text-gray-400 max-w-[44ch] mx-auto mb-10 leading-relaxed">
            Join thousands of freelancers and consultants across India who send GST invoices, collect UPI payments, and run their business from one clean tool.
          </p>
          <Link
            to="/login"
            className="inline-flex items-center gap-2 text-base font-bold text-white px-8 py-3.5 rounded-xl bg-gradient-to-r from-[#0047FF] to-[#002299] shadow-[0_8px_32px_-4px_rgba(0,71,255,0.5)] hover:shadow-[0_12px_40px_-4px_rgba(0,71,255,0.6)] hover:-translate-y-0.5 transition-all"
          >
            Start free — no card needed
            <ArrowRight className="w-4 h-4" />
          </Link>
          <div className="flex items-center gap-6 text-xs text-gray-400 dark:text-gray-500 justify-center mt-8 flex-wrap">
            {["Free forever plan", "Cancel any time", "Data always yours"].map((text) => (
              <div key={text} className="flex items-center gap-1.5">
                <span className="w-4 h-4 rounded-full bg-emerald-500/15 flex items-center justify-center text-[9px] text-emerald-500">✓</span>
                {text}
              </div>
            ))}
          </div>
        </motion.div>
      </section>

      {/* ─── FOOTER ─── */}
      <footer className="border-t border-black/[0.04] dark:border-white/[0.04] py-12 px-4">
        <div className="max-w-5xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex flex-col items-center md:items-start gap-1.5">
            <Link to="/" className="flex items-center gap-2.5 no-underline">
              <LogoMark />
              <AprilLogo />
            </Link>
            <div className="text-sm text-gray-400 dark:text-gray-500">Business, written better.</div>
          </div>
          <ul className="flex items-center gap-6 list-none flex-wrap justify-center">
            {["Features", "Pricing", "Blog", "Privacy", "Terms"].map((link) => (
              <li key={link}>
                <a href="#" className="text-sm text-gray-400 dark:text-gray-500 hover:text-gray-700 dark:hover:text-gray-300 transition-colors no-underline">
                  {link}
                </a>
              </li>
            ))}
          </ul>
          <div className="text-xs text-gray-400 dark:text-gray-500">© 2025 April.ink. Made in India 🇮🇳</div>
        </div>
      </footer>

      {/* Theme toggle — fixed bottom-right */}
      <button
        onClick={() => setIsDark(!isDark)}
        className="fixed bottom-6 right-6 z-50 w-10 h-10 rounded-xl bg-white dark:bg-white/[0.04] border border-black/[0.06] dark:border-white/[0.06] shadow-[0_4px_16px_-2px_rgba(0,0,0,0.08)] dark:shadow-[0_4px_16px_-2px_rgba(0,0,0,0.3)] flex items-center justify-center text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 transition-colors"
        aria-label="Toggle theme"
      >
        {isDark ? (
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><circle cx="12" cy="12" r="5" /><path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42" /></svg>
        ) : (
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" /></svg>
        )}
      </button>
    </div>
  );
}
