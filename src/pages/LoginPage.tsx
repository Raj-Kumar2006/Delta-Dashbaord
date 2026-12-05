import React, { useState, useRef } from 'react';
import {
  Lock,
  Mail,
  Eye,
  EyeOff,
  ShieldCheck,
  ArrowRight,
  AlertCircle,
  Sparkles,
  TrendingUp,
  Database,
  CheckCircle2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.js';
import { useGsapStagger } from '../lib/animations.js';
import { AnimatedThemeToggler } from '../components/common/AnimatedThemeToggler.js';
import { DeltaLogo } from '../components/common/DeltaLogo.js';

export const LoginPage: React.FC = () => {
  const { login, authNotice, clearAuthNotice } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const pageRef = useRef<HTMLDivElement>(null);
  const rightPanelRef = useRef<HTMLDivElement>(null);

  useGsapStagger(pageRef, [], { y: 12, duration: 0.5, stagger: 0.06 });

  const handlePanelMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const panel = rightPanelRef.current;
    if (!panel) return;
    const rect = panel.getBoundingClientRect();
    panel.style.setProperty('--mx', `${e.clientX - rect.left}px`);
    panel.style.setProperty('--my', `${e.clientY - rect.top}px`);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    clearAuthNotice();
    setSubmitting(true);
    const result = await login(email, password);
    if (!result.success) {
      setError(result.error || 'Authentication failed');
    }
    setSubmitting(false);
  };

  return (
    <div
      ref={pageRef}
      className="min-h-screen bg-[#F1F5F9] dark:bg-black text-slate-900 dark:text-zinc-100 flex flex-col lg:flex-row relative transition-colors duration-200"
    >
      {/* Desktop Top-right Theme Toggle */}
      <div className="hidden lg:block absolute top-6 right-6 z-30">
        <AnimatedThemeToggler className="bg-white dark:bg-[#070709] border border-slate-300 dark:border-white/[0.12] shadow-2xs hover:bg-slate-50 dark:hover:bg-white/[0.08]" />
      </div>

      {/* Left Panel: Editorial Showcase */}
      <div className="hidden lg:flex lg:w-[54%] relative overflow-hidden bg-white dark:bg-[#050507] border-r border-slate-200/90 dark:border-white/[0.08] p-12 flex-col justify-between bg-grid-pattern">
        <div className="absolute -top-24 -left-24 w-[500px] h-[500px] rounded-full bg-indigo-500/8 dark:bg-indigo-500/15 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-32 right-0 w-[420px] h-[420px] rounded-full bg-emerald-500/8 dark:bg-emerald-500/10 blur-3xl pointer-events-none" />

        {/* Brand Header */}
        <div data-animate="text" className="relative z-10">
          <DeltaLogo subtitle="Master Performance Intelligence" size="md" />
        </div>

        {/* Center Value Prop + Mini Preview */}
        <div className="relative z-10 max-w-[560px] space-y-8 my-auto">
          <div className="space-y-4">
            <div data-animate="text" className="inline-flex items-center gap-2 px-2.5 py-1 rounded bg-slate-100 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 text-[11px] font-medium text-slate-600 dark:text-zinc-300">
              <Sparkles className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
              <span>Synchronized with DELTA MASTER DATABASE</span>
            </div>
            <h1 data-animate="text" className="font-display text-[44px] xl:text-[54px] font-extrabold tracking-[-0.03em] text-slate-900 dark:text-white leading-[1.08]">
              Clarity across every{' '}
              <span className="text-indigo-600 dark:text-indigo-400">
                rupee spent
              </span>{' '}
              and deposited.
            </h1>
            <p data-animate="text" className="text-sm xl:text-[15px] text-slate-600 dark:text-zinc-400 leading-relaxed max-w-lg">
              Monitor Meta, Google, and Telegram acquisition funnels alongside fixed and variable business expenses — in one secure, read-only executive workspace.
            </p>
          </div>

          {/* Mini Snapshot Card */}
          <div
            data-animate="card"
            className="surface-card rounded-lg p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-zinc-300">
                <TrendingUp className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <span>Live Unit Economics Snapshot</span>
              </div>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Verified
              </span>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="p-3 rounded-md bg-slate-50 dark:bg-zinc-950/70 border border-slate-200 dark:border-zinc-800/80">
                <div className="text-[10px] font-semibold text-slate-500 dark:text-zinc-400 uppercase tracking-wider">
                  Deposit ROAS
                </div>
                <div className="text-lg font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-0.5">
                  2.64x
                </div>
              </div>
              <div className="p-3 rounded-md bg-slate-50 dark:bg-zinc-950/70 border border-slate-200 dark:border-zinc-800/80">
                <div className="text-[10px] font-semibold text-slate-500 dark:text-zinc-400 uppercase tracking-wider">
                  All-in CPL
                </div>
                <div className="text-lg font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-0.5">
                  ₹84
                </div>
              </div>
              <div className="p-3 rounded-md bg-slate-50 dark:bg-zinc-950/70 border border-slate-200 dark:border-zinc-800/80">
                <div className="text-[10px] font-semibold text-slate-500 dark:text-zinc-400 uppercase tracking-wider">
                  Cost Multiple
                </div>
                <div className="text-lg font-bold font-mono tabular-nums text-emerald-600 dark:text-emerald-400 mt-0.5">
                  2.31x
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer Feature Bullets */}
        <div data-animate="footer" className="relative z-10 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-500 dark:text-zinc-400">
          <div className="flex items-center gap-1.5">
            <Database className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
            <span>6-Tab Sheet Sync</span>
          </div>
          <div className="flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>Encrypted Server Session</span>
          </div>
          <div className="flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-slate-400" />
            <span>Read-Only Data Integrity</span>
          </div>
        </div>
      </div>

      {/* Mobile Top Header Bar: Logo + Light/Dark Switch (transparent over backdrop) */}
      <header className="lg:hidden fixed top-0 inset-x-0 z-30 h-16 px-4 sm:px-6 flex items-center justify-between bg-transparent backdrop-blur-xs">
        <DeltaLogo subtitle="Business Performance Analytics" size="sm" />
        <AnimatedThemeToggler className="bg-white/80 dark:bg-white/[0.05] border border-slate-300/90 dark:border-white/[0.12] shadow-2xs hover:bg-white dark:hover:bg-white/[0.1] shrink-0" />
      </header>

      {/* Right Panel: Unique Architectural Backdrop & Centered Glass Card */}
      <div
        ref={rightPanelRef}
        onMouseMove={handlePanelMouseMove}
        className="relative flex-1 flex flex-col justify-center items-center px-4 pt-20 pb-8 sm:p-10 overflow-hidden bg-[#EEF2F7] dark:bg-black"
        style={{ '--mx': '50%', '--my': '45%' } as React.CSSProperties}
      >
        {/* Ambient Dual-Tone Auroras Outside the Card */}
        <div className="pointer-events-none absolute -top-28 right-[-8%] w-[440px] h-[440px] rounded-full bg-indigo-500/[0.09] dark:bg-indigo-500/[0.16] blur-[110px]" />
        <div className="pointer-events-none absolute -bottom-32 left-[4%] w-[380px] h-[380px] rounded-full bg-emerald-500/[0.07] dark:bg-emerald-500/[0.1] blur-[110px]" />

        {/* Subtle Diagonal Architectural Light Beam Behind Card */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[560px] h-[180px] -rotate-24 bg-gradient-to-r from-transparent via-indigo-500/[0.08] dark:via-indigo-400/[0.12] to-transparent blur-2xl" />
        </div>

        {/* Fine Architectural Dot-Matrix Grid (crisp slate in light mode, lit obsidian in dark mode) */}
        <div
          className="pointer-events-none absolute inset-0 opacity-45 dark:opacity-25 [mask-image:radial-gradient(ellipse_at_center,black_28%,transparent_75%)]"
          style={{
            backgroundImage: 'radial-gradient(rgba(100,116,139,0.38) 1px, transparent 1px)',
            backgroundSize: '22px 22px',
          }}
        />
        <div
          className="pointer-events-none absolute inset-0 opacity-0 sm:opacity-80 transition-opacity duration-300"
          style={{
            backgroundImage: 'radial-gradient(rgba(79,70,229,0.65) 1.2px, transparent 1.2px)',
            backgroundSize: '22px 22px',
            WebkitMaskImage:
              'radial-gradient(240px circle at var(--mx) var(--my), black 0%, transparent 75%)',
            maskImage:
              'radial-gradient(240px circle at var(--mx) var(--my), black 0%, transparent 75%)',
          }}
        />

        {/* Concentric Vector Orbit Backdrop */}
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <svg
            viewBox="0 0 640 640"
            fill="none"
            aria-hidden="true"
            className="w-[660px] h-[660px] max-w-none text-slate-400/25 dark:text-white/[0.06]"
          >
            <circle cx="320" cy="320" r="175" stroke="currentColor" strokeDasharray="3 7" />
            <circle cx="320" cy="320" r="245" stroke="currentColor" />
            <circle cx="320" cy="320" r="312" stroke="currentColor" strokeOpacity="0.55" strokeDasharray="2 9" />
            <line x1="320" y1="0" x2="320" y2="640" stroke="currentColor" strokeOpacity="0.4" />
            <line x1="0" y1="320" x2="640" y2="320" stroke="currentColor" strokeOpacity="0.4" />
          </svg>
        </div>

        {/* Cursor-Tracking Ambient Glow */}
        <div
          className="pointer-events-none absolute inset-0 transition-opacity duration-300"
          style={{
            background:
              'radial-gradient(380px circle at var(--mx) var(--my), rgba(99, 102, 241, 0.12), transparent 70%)',
          }}
        />

        <div className="relative z-10 w-full max-w-[428px] space-y-4 sm:space-y-5">
          {/* Outer Frosted Double-Bezel Halo Frame with 4-Corner Zoom-In Viewfinder Brackets */}
          <div className="group/frame relative p-1.5 rounded-xl border border-slate-300/80 dark:border-white/[0.09] bg-white/70 dark:bg-white/[0.025] backdrop-blur-xl shadow-[0_20px_50px_-16px_rgba(15,23,42,0.14)] dark:shadow-[0_0_70px_-24px_rgba(99,102,241,0.28),0_28px_80px_rgba(0,0,0,0.98)] transition-transform duration-300 ease-out hover:scale-[1.012] focus-within:scale-[1.012]">
            {/* 4 Corner Zoom-In Focus Brackets */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -top-2 -left-2 w-4 h-4 border-t-2 border-l-2 border-indigo-500/70 dark:border-white/45 rounded-tl-[4px] transition-all duration-300 ease-out group-hover/frame:translate-x-1 group-hover/frame:translate-y-1 group-focus-within/frame:translate-x-1 group-focus-within/frame:translate-y-1 group-hover/frame:border-indigo-600 dark:group-hover/frame:border-white/90 group-focus-within/frame:border-indigo-600 dark:group-focus-within/frame:border-white/90"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -top-2 -right-2 w-4 h-4 border-t-2 border-r-2 border-indigo-500/70 dark:border-white/45 rounded-tr-[4px] transition-all duration-300 ease-out group-hover/frame:-translate-x-1 group-hover/frame:translate-y-1 group-focus-within/frame:-translate-x-1 group-focus-within/frame:translate-y-1 group-hover/frame:border-indigo-600 dark:group-hover/frame:border-white/90 group-focus-within/frame:border-indigo-600 dark:group-focus-within/frame:border-white/90"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-2 -left-2 w-4 h-4 border-b-2 border-l-2 border-indigo-500/70 dark:border-white/45 rounded-bl-[4px] transition-all duration-300 ease-out group-hover/frame:translate-x-1 group-hover/frame:-translate-y-1 group-focus-within/frame:translate-x-1 group-focus-within/frame:-translate-y-1 group-hover/frame:border-indigo-600 dark:group-hover/frame:border-white/90 group-focus-within/frame:border-indigo-600 dark:group-focus-within/frame:border-white/90"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-2 -right-2 w-4 h-4 border-b-2 border-r-2 border-indigo-500/70 dark:border-white/45 rounded-br-[4px] transition-all duration-300 ease-out group-hover/frame:-translate-x-1 group-hover/frame:-translate-y-1 group-focus-within/frame:-translate-x-1 group-focus-within/frame:-translate-y-1 group-hover/frame:border-indigo-600 dark:group-hover/frame:border-white/90 group-focus-within/frame:border-indigo-600 dark:group-focus-within/frame:border-white/90"
            />

            <div
              data-animate="card"
              className="group relative overflow-hidden rounded-lg border border-slate-200 dark:border-white/[0.12] bg-white dark:bg-[#050508] shadow-[0_2px_12px_rgba(15,23,42,0.04)] dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.14)]"
            >
              {/* Top specular rim */}
              <div className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-indigo-500/50 dark:via-white/55 to-transparent z-20" />

              {/* Split Top Card Header Zone */}
              <div
                data-animate="text"
                className="relative overflow-hidden px-5 sm:px-7 pt-5 sm:pt-6 pb-4 sm:pb-5 border-b border-slate-200/80 dark:border-white/[0.08] bg-gradient-to-b from-slate-50/95 via-slate-50/60 to-white dark:from-white/[0.04] dark:via-white/[0.015] dark:to-transparent"
              >
                <div className="pointer-events-none absolute inset-0 opacity-45 dark:opacity-25 bg-grid-pattern [mask-image:linear-gradient(to_bottom,black,transparent)]" />
                <div className="pointer-events-none absolute -top-16 right-6 w-40 h-40 rounded-full bg-indigo-500/[0.08] dark:bg-indigo-500/20 blur-2xl" />

                <div className="relative z-10 text-center">
                  <h2 className="font-display text-2xl sm:text-[25px] font-bold tracking-tight text-slate-950 dark:text-white leading-tight">
                    Welcome back
                  </h2>
                  <p className="text-xs sm:text-[13px] text-slate-500 dark:text-zinc-400 mt-1">
                    Sign in to your DELTA workspace
                  </p>
                </div>
              </div>

              {/* Card Form Body */}
              <div className="p-5 sm:p-7">
                {authNotice && !error && (
                  <div className="mb-5 p-3 rounded-md bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 text-amber-800 dark:text-amber-300 text-xs flex items-start gap-2.5">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{authNotice}</span>
                  </div>
                )}

                {error && (
                  <div className="mb-5 p-3 rounded-md bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/70 text-rose-700 dark:text-rose-300 text-xs flex items-start gap-2.5">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{error}</span>
                  </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">
                      Email address
                    </label>
                    <div className="group/input flex items-center rounded-md border border-slate-300 dark:border-white/[0.11] bg-slate-50/70 dark:bg-[#020203] shadow-[inset_0_1px_2px_rgba(15,23,42,0.03)] dark:shadow-[inset_0_1px_3px_rgba(0,0,0,0.65)] hover:border-slate-400 dark:hover:border-white/[0.2] focus-within:bg-white dark:focus-within:bg-[#020203] focus-within:border-indigo-500 dark:focus-within:border-indigo-400/70 focus-within:ring-2 focus-within:ring-indigo-500/15 transition-all overflow-hidden">
                      <div className="w-10 h-10 flex items-center justify-center border-r border-slate-200/80 dark:border-white/[0.07] text-slate-400 dark:text-zinc-500 group-focus-within/input:text-indigo-600 dark:group-focus-within/input:text-indigo-400 transition-colors shrink-0">
                        <Mail className="w-4 h-4" />
                      </div>
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={e => setEmail(e.target.value)}
                        placeholder="admin@example.com"
                        className="w-full px-3.5 py-2.5 text-sm bg-transparent text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-zinc-600 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">
                      Password
                    </label>
                    <div className="group/input flex items-center rounded-md border border-slate-300 dark:border-white/[0.11] bg-slate-50/70 dark:bg-[#020203] shadow-[inset_0_1px_2px_rgba(15,23,42,0.03)] dark:shadow-[inset_0_1px_3px_rgba(0,0,0,0.65)] hover:border-slate-400 dark:hover:border-white/[0.2] focus-within:bg-white dark:focus-within:bg-[#020203] focus-within:border-indigo-500 dark:focus-within:border-indigo-400/70 focus-within:ring-2 focus-within:ring-indigo-500/15 transition-all overflow-hidden">
                      <div className="w-10 h-10 flex items-center justify-center border-r border-slate-200/80 dark:border-white/[0.07] text-slate-400 dark:text-zinc-500 group-focus-within/input:text-indigo-600 dark:group-focus-within/input:text-indigo-400 transition-colors shrink-0">
                        <Lock className="w-4 h-4" />
                      </div>
                      <input
                        type={showPassword ? 'text' : 'password'}
                        required
                        value={password}
                        onChange={e => setPassword(e.target.value)}
                        placeholder="••••••••••••"
                        className="w-full px-3.5 py-2.5 text-sm bg-transparent text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-zinc-600 focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        className="px-3 h-10 flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-zinc-200 transition-colors cursor-pointer shrink-0"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="group/btn relative overflow-hidden w-full flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-semibold rounded-md bg-gradient-to-b from-slate-800 to-slate-950 hover:from-slate-700 hover:to-slate-900 dark:from-indigo-500 dark:to-indigo-600 dark:hover:from-indigo-400 dark:hover:to-indigo-600 text-white border border-slate-700/80 dark:border-indigo-400/40 shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_10px_24px_-8px_rgba(15,23,42,0.4)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.3),0_14px_34px_-8px_rgba(79,70,229,0.75)] transition-all disabled:opacity-50 mt-2 cursor-pointer"
                  >
                    <span className="pointer-events-none absolute inset-0 -translate-x-full group-hover/btn:translate-x-full transition-transform duration-700 bg-gradient-to-r from-transparent via-white/25 to-transparent" />
                    <span className="relative">{submitting ? 'Signing in...' : 'Sign In'}</span>
                    <ArrowRight className="relative w-4 h-4 transition-transform duration-150 group-hover/btn:translate-x-0.5" />
                  </button>
                </form>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
