import { createFileRoute } from '@tanstack/react-router';
import React, { useState, useEffect } from 'react';
import { z } from 'zod';
import { supabase } from '@/integrations/supabase/client';
import { toBlob } from 'html-to-image';
import StoryCard from '@/components/ui/StoryCard';
export const Route = createFileRoute('/racer-portal')({
  component: RacerPortalHub,
});

// --- TYPES & SCHEMAS ---
interface DriverStats {
  id: string;
  username: string;
  total_xp: number;
  current_level: number;
  streak_tier: number;
  wallet_balance_laps: number;
}

interface TopRank {
  rank_position: number;
  profiles: { username: string; current_level: number; total_xp: number } | null;
  tracks: { name: string } | null;
}

interface LapRecord {
  id: number;
  lap_time_seconds: number;
  xp_earned: number;
  created_at: string;
  karts: { kart_number: number } | null;
}

const registerSchema = z.object({
  username: z
    .string()
    .trim()
    .min(3, "Min 3 characters")
    .max(32, "Max 32 characters")
    .regex(/^[a-zA-Z0-9_]+$/, "Letters, numbers, and underscores only"),
  email: z.string().trim().email("Valid email required").max(255),
  mobile_number: z
    .string()
    .trim()
    .min(7, "Valid mobile required")
    .max(20)
    .regex(/^\+?[0-9\s\-()]+$/, "Digits, spaces, +, -, () only"),
  password: z
    .string()
    .min(8, "Min 8 characters")
    .max(72, "Password too long"),
});

type RegisterFormState = z.infer<typeof registerSchema>;

// --- CONSTANTS ---
const RANK_MILESTONES = [
  { level: 1, title: 'ROOKIE RECRUIT', minXp: 0, maxXp: 3000, color: 'text-neutral-300 border-neutral-700 bg-neutral-900/60' },
  { level: 3, title: 'ASPHALT STRIKER', minXp: 3000, maxXp: 10000, color: 'text-cyan-300 border-cyan-800/80 bg-cyan-950/30' },
  { level: 5, title: 'TRACK INTERCEPTOR', minXp: 10000, maxXp: 25000, color: 'text-emerald-300 border-emerald-800/80 bg-emerald-950/30' },
  { level: 8, title: 'APEX APPARITION', minXp: 25000, maxXp: 50000, color: 'text-purple-300 border-purple-800/80 bg-purple-950/30' },
  { level: 12, title: 'BLACK_LIST MASTER', minXp: 50000, maxXp: 999999, color: 'text-adrnln border-adrnln/60 bg-adrnln/10' },
];

const BADGE_RULES = [
  { id: 'b1', name: 'FIRST IGNITION', desc: 'Cleared telemetry check.', req: (s: DriverStats) => true },
  { id: 'b2', name: 'APEX HUNTER', desc: 'Reach Level 5+ on track loops.', req: (s: DriverStats) => s.current_level >= 5 },
  { id: 'b3', name: 'XP OVERLOAD', desc: 'Accumulate over 10,000 total tracking XP.', req: (s: DriverStats) => s.total_xp >= 10000 },
  { id: 'b4', name: 'ENDURANCE PILOT', desc: 'Possess 30+ reserve laps.', req: (s: DriverStats) => s.wallet_balance_laps >= 30 },
];

const HERO_BG = 'https://images.unsplash.com/photo-1541447271487-09612b3f49f7?auto=format&fit=crop&w=2400&q=80';
const GARAGE_IMG = 'https://images.unsplash.com/photo-1568772585407-9361f9bf3a87?auto=format&fit=crop&w=1600&q=80';
const LOGIN_BG = 'https://images.hdqwalls.com/wallpapers/ferrari-f1-p9.jpg?auto=format&fit=crop&w=2400&q=80';


// --- MAIN COMPONENT ---
function RacerPortalHub() {
  const storyRef = React.useRef<HTMLDivElement>(null);
  const [sessionUser, setSessionUser] = useState<any>(null);
  const [driverStats, setDriverStats] = useState<DriverStats | null>(null);
  const [leaderboard, setLeaderboard] = useState<TopRank[]>([]);
  const [personalLaps, setPersonalLaps] = useState<LapRecord[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [shareStatus, setShareStatus] = useState<string>('⚡ BROADCAST LIVE STATS');

  // Auth States
  const [authMode, setAuthMode] = useState<'login' | 'register' | 'forgot'>('login');
  const [authStatus, setAuthStatus] = useState<{ type: 'error' | 'success', msg: string } | null>(null);

  // Login Form
  const [loginIdentifier, setLoginIdentifier] = useState('');
  const [password, setPassword] = useState('');

  // Register Form
  const [registerForm, setRegisterForm] = useState<RegisterFormState>({ username: '', email: '', mobile_number: '', password: '' });
  const [registerErrors, setRegisterErrors] = useState<Partial<Record<keyof RegisterFormState, string>>>({});

  // Forgot Password Form
  const [forgotEmail, setForgotEmail] = useState('');

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) {
        setSessionUser(session.user);
        fetchUserData(session.user.id);
      } else {
        setLoading(false);
      }
    });
    fetchLeaderboard();
  }, []);

  const fetchUserData = async (userId: string) => {
    try {
      setLoading(true);
      const { data: profile } = await supabase
        .from('profiles')
        .select('id, username, total_xp, current_level, streak_tier, wallet_balance_laps')
        .eq('id', userId)
        .single();

      if (profile) setDriverStats(profile as unknown as DriverStats);

      const { data: laps } = await supabase
        .from('lap_records')
        .select('id, lap_time_seconds, xp_earned, created_at, karts ( kart_number )')
        .eq('profile_id', userId)
        .order('created_at', { ascending: false })
        .limit(5);

      if (laps) setPersonalLaps(laps as unknown as LapRecord[]);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchLeaderboard = async () => {
    const { data } = await supabase
      .from('blacklist_ranks')
      .select('rank_position, profiles ( username, current_level, total_xp ), tracks ( name )')
      .order('rank_position', { ascending: true })
      .limit(10);
    if (data) setLeaderboard(data as unknown as TopRank[]);
  };

  // --- AUTH HANDLERS ---
  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setAuthStatus(null);
    let resolvedEmail = loginIdentifier.trim();

    if (!resolvedEmail.includes('@')) {
      try {
        const { data: profileLookup, error: lookupError } = await supabase
          .from('profiles')
          .select('username')
          .or(`username.eq.${resolvedEmail},mobile_number.eq.${resolvedEmail}`)
          .maybeSingle();

        if (lookupError || !profileLookup) {
          setAuthStatus({ type: 'error', msg: 'System Failure: Driver username or mobile credential match not found.' });
          setLoading(false);
          return;
        }

        if (profileLookup.username === 'test_racer_01') {
          resolvedEmail = 'test01@gmail.com';
        } else if (profileLookup.username === 'raneen_user1') {
          resolvedEmail = 'roguehacker00@gmail.com';
        } else {
          resolvedEmail = `${profileLookup.username.toLowerCase()}@gmail.com`;
        }
      } catch (err) {
        setAuthStatus({ type: 'error', msg: 'Verification failed.' });
        setLoading(false);
        return;
      }
    }

    const { data, error = null } = await supabase.auth.signInWithPassword({ email: resolvedEmail, password });
    if (error) {
      setAuthStatus({ type: 'error', msg: `Authentication Failed: ${error.message}` });
      setLoading(false);
    } else if (data?.user) {
      setSessionUser(data.user);
      await fetchUserData(data.user.id);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthStatus(null);
    const parsed = registerSchema.safeParse(registerForm);
    
    if (!parsed.success) {
      const fieldErrors: Partial<Record<keyof RegisterFormState, string>> = {};
      for (const issue of parsed.error.issues) {
        fieldErrors[issue.path[0] as keyof RegisterFormState] = issue.message;
      }
      setRegisterErrors(fieldErrors);
      return;
    }
    
    setRegisterErrors({});
    setLoading(true);
    
    try {
      const { data, error } = await supabase.auth.signUp({
        email: parsed.data.email,
        password: parsed.data.password,
        options: {
          emailRedirectTo: typeof window !== "undefined" ? window.location.origin : undefined,
          data: {
            username: parsed.data.username,
            mobile_number: parsed.data.mobile_number,
            email: parsed.data.email,
          },
        },
      });

      if (error) {
        setAuthStatus({ type: 'error', msg: error.message });
      } else {
        setAuthStatus({ type: 'success', msg: `Link transmitted. Verify ${parsed.data.email} to activate profile.` });
        setRegisterForm({ username: '', email: '', mobile_number: '', password: '' });
      }
    } catch (err: any) {
      setAuthStatus({ type: 'error', msg: err.message || 'System error during registration.' });
    } finally {
      setLoading(false);
    }
  };

  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthStatus(null);
    if (!forgotEmail) return;
    
    setLoading(true);
    const { error } = await supabase.auth.resetPasswordForEmail(forgotEmail, {
      redirectTo: window.location.origin + '/reset-password',
    });
    
    setLoading(false);
    if (error) {
      setAuthStatus({ type: 'error', msg: error.message });
    } else {
      setAuthStatus({ type: 'success', msg: 'Recovery sequence initiated. Check your secure inbox.' });
      setForgotEmail('');
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setSessionUser(null);
    setDriverStats(null);
    setPersonalLaps([]);
  };

  const handleNativeShare = async () => {
    if (!storyRef.current) {
      alert("SYSTEM ERROR: StoryCard element not found in DOM.");
      return;
    }
    
    setShareStatus('COMPILING STICKER...');

    try {
      // 🟢 Uses html-to-image to extract crisp alpha transparent channels
      const blob = await toBlob(storyRef.current, {
        pixelRatio: 2, // Upgraded to 2 for crisp ultra-high-definition story assets
        backgroundColor: null, // Critical: Removes canvas default backing for true transparency
        cacheBust: true
      });

      if (!blob) throw new Error('Image extraction engine failed to build file data stream.');

      // Bypasses the finicky mobile navigator gesture timeout by converting directly to object link download
      const imageURL = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = imageURL;
      link.download = `odios_sticker_${driverStats?.username || 'racer'}.png`;
      link.click();
      
      // Clean up memory space allocations
      URL.revokeObjectURL(imageURL);
      
      setShareStatus('✓ SAVED AS STICKER');
      setTimeout(() => setShareStatus('⚡ BROADCAST LIVE STATS'), 3000);

    } catch (err) {
      console.error('Extraction critical failure:', err);
      setShareStatus('COMPILATION FAILED');
      setTimeout(() => setShareStatus('⚡ BROADCAST LIVE STATS'), 3000);
    }
  };
  // --- RENDERING ---
  if (loading && !authStatus) {
    return (
      <div className="min-h-screen bg-background grid-bg scanlines flex items-center justify-center">
        <div className="font-tech text-xs tracking-[0.3em] text-muted-foreground flex items-center gap-3">
          <span className="inline-block w-2 h-2 bg-adrnln blink" />
          COMMUNICATING WITH MULTI-IDENTIFIER GATEWAY
          <span className="inline-block w-2 h-2 bg-adrnln blink" />
        </div>
      </div>
    );
  }

  // 🛡️ UN-AUTHENTICATED HUB (LOGIN / REGISTER / FORGOT)
  if (!sessionUser) {
    return (
      <div className="min-h-screen bg-background relative overflow-hidden">
        <div
          className="absolute inset-0 opacity-40"
          style={{
            backgroundImage: `url(${LOGIN_BG})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-br from-background via-background/80 to-background" />
        <div className="absolute inset-0 grid-bg opacity-50" />
        <div className="absolute inset-0 scanlines" />

        <div className="relative z-10 min-h-screen flex items-center justify-center p-6">
          <div className="glass w-full max-w-md p-8 backdrop-blur-xl">
            
            {/* AUTH MODE TABS */}
            <div className="flex justify-between items-center mb-6 pb-4 border-b border-border/40 font-tech text-[10px] tracking-[0.2em] uppercase">
              <button 
                onClick={() => { setAuthMode('login'); setAuthStatus(null); }} 
                className={`transition-colors hover:text-adrnln ${authMode === 'login' ? 'text-adrnln flex items-center gap-2' : 'text-muted-foreground'}`}
              >
                {authMode === 'login' && <span className="w-1.5 h-1.5 bg-adrnln blink rounded-full" />}
                [ SIGN-IN ]
              </button>
              <button 
                onClick={() => { setAuthMode('register'); setAuthStatus(null); }} 
                className={`transition-colors hover:text-adrnln ${authMode === 'register' ? 'text-adrnln flex items-center gap-2' : 'text-muted-foreground'}`}
              >
                {authMode === 'register' && <span className="w-1.5 h-1.5 bg-adrnln blink rounded-full" />}
                [ CREATE ]
              </button>
              <button 
                onClick={() => { setAuthMode('forgot'); setAuthStatus(null); }} 
                className={`transition-colors hover:text-adrnln ${authMode === 'forgot' ? 'text-adrnln flex items-center gap-2' : 'text-muted-foreground'}`}
              >
                {authMode === 'forgot' && <span className="w-1.5 h-1.5 bg-adrnln blink rounded-full" />}
                [ RECOVER ]
              </button>
            </div>

            {/* STATUS MESSAGES */}
            {authStatus && (
              <div className={`mb-6 p-3 border text-xs font-tech tracking-wide ${
                authStatus.type === 'error' 
                  ? 'border-red-500/40 bg-red-500/10 text-red-400' 
                  : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-400'
              }`}>
                {authStatus.msg}
              </div>
            )}

            {/* VIEW: LOGIN */}
            {authMode === 'login' && (
              <form onSubmit={handleLoginSubmit}>
                <div className="border-l-2 border-adrnln pl-4 mb-8">
                  <div className="font-tech text-[10px] tracking-[0.25em] text-muted-foreground uppercase mb-1">SYS / IDENTITY</div>
                  <h1 className="text-2xl font-sans font-bold tracking-tight">RACER SIGN-IN</h1>
                  <p className="text-xs text-muted-foreground font-tech mt-1">Username · Phone (+91...) · Email identity path</p>
                </div>

                <div className="space-y-5">
                  <div>
                    <label className="block text-[10px] font-tech tracking-[0.25em] text-muted-foreground uppercase mb-2">▸ USER_ID / PHONE / EMAIL</label>
                    <input
                      type="text"
                      value={loginIdentifier}
                      onChange={(e) => setLoginIdentifier(e.target.value)}
                      placeholder="enter identifier…"
                      className="w-full bg-background/60 border border-border/60 px-4 py-3 font-tech text-sm text-foreground focus:outline-none focus:border-adrnln focus:ring-1 focus:ring-adrnln/40 placeholder:text-muted-foreground/40 transition-colors"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-tech tracking-[0.25em] text-muted-foreground uppercase mb-2">▸ SECURITY_KEY</label>
                    <input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••••"
                      className="w-full bg-background/60 border border-border/60 px-4 py-3 font-tech text-sm focus:outline-none focus:border-adrnln focus:ring-1 focus:ring-adrnln/40 transition-colors"
                      required
                    />
                  </div>
                  <button type="submit" disabled={loading} className="group relative w-full bg-adrnln text-adrnln-foreground py-3.5 text-xs uppercase font-tech font-bold tracking-[0.3em] hover:bg-foreground hover:text-background transition-all duration-200 border border-adrnln hover:border-foreground disabled:opacity-50">
                    <span className="flex items-center justify-center gap-3">
                      <span>////</span>
                      <span>{loading ? 'AUTHENTICATING...' : 'CONNECT TO THE BLACKLIST'}</span>
                      <span className="opacity-0 group-hover:opacity-100 transition-opacity">→</span>
                    </span>
                  </button>
                </div>
              </form>
            )}

            {/* VIEW: REGISTER */}
            {authMode === 'register' && (
              <form onSubmit={handleRegisterSubmit}>
                <div className="border-l-2 border-adrnln pl-4 mb-8">
                  <div className="font-tech text-[10px] tracking-[0.25em] text-muted-foreground uppercase mb-1">SYS / NEW_PILOT</div>
                  <h1 className="text-2xl font-sans font-bold tracking-tight">CREATE PROFILE</h1>
                  <p className="text-xs text-muted-foreground font-tech mt-1">Start at Level 1. Earn XP every lap.</p>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="block text-[10px] font-tech tracking-[0.25em] text-muted-foreground uppercase mb-2">▸ CALLSIGN / USERNAME</label>
                    <input
                      type="text"
                      value={registerForm.username}
                      onChange={(e) => setRegisterForm({...registerForm, username: e.target.value})}
                      placeholder="apex_runner"
                      className={`w-full bg-background/60 border ${registerErrors.username ? 'border-red-500/60' : 'border-border/60'} px-4 py-3 font-tech text-sm text-foreground focus:outline-none focus:border-adrnln focus:ring-1 focus:ring-adrnln/40 transition-colors`}
                    />
                    {registerErrors.username && <span className="text-[10px] font-tech text-red-400 mt-1 block">{registerErrors.username}</span>}
                  </div>
                  <div>
                    <label className="block text-[10px] font-tech tracking-[0.25em] text-muted-foreground uppercase mb-2">▸ COMMS / EMAIL</label>
                    <input
                      type="email"
                      value={registerForm.email}
                      onChange={(e) => setRegisterForm({...registerForm, email: e.target.value})}
                      placeholder="pilot@domain.com"
                      className={`w-full bg-background/60 border ${registerErrors.email ? 'border-red-500/60' : 'border-border/60'} px-4 py-3 font-tech text-sm text-foreground focus:outline-none focus:border-adrnln focus:ring-1 focus:ring-adrnln/40 transition-colors`}
                    />
                    {registerErrors.email && <span className="text-[10px] font-tech text-red-400 mt-1 block">{registerErrors.email}</span>}
                  </div>
                  <div>
                    <label className="block text-[10px] font-tech tracking-[0.25em] text-muted-foreground uppercase mb-2">▸ MOBILE RELAY</label>
                    <input
                      type="tel"
                      value={registerForm.mobile_number}
                      onChange={(e) => setRegisterForm({...registerForm, mobile_number: e.target.value})}
                      placeholder="+91 9876543210"
                      className={`w-full bg-background/60 border ${registerErrors.mobile_number ? 'border-red-500/60' : 'border-border/60'} px-4 py-3 font-tech text-sm text-foreground focus:outline-none focus:border-adrnln focus:ring-1 focus:ring-adrnln/40 transition-colors`}
                    />
                    {registerErrors.mobile_number && <span className="text-[10px] font-tech text-red-400 mt-1 block">{registerErrors.mobile_number}</span>}
                  </div>
                  <div>
                    <label className="block text-[10px] font-tech tracking-[0.25em] text-muted-foreground uppercase mb-2">▸ SECURITY_KEY / PASSWORD</label>
                    <input
                      type="password"
                      value={registerForm.password}
                      onChange={(e) => setRegisterForm({...registerForm, password: e.target.value})}
                      placeholder="Min 8 characters"
                      className={`w-full bg-background/60 border ${registerErrors.password ? 'border-red-500/60' : 'border-border/60'} px-4 py-3 font-tech text-sm text-foreground focus:outline-none focus:border-adrnln focus:ring-1 focus:ring-adrnln/40 transition-colors`}
                    />
                    {registerErrors.password && <span className="text-[10px] font-tech text-red-400 mt-1 block">{registerErrors.password}</span>}
                  </div>
                  
                  <button type="submit" disabled={loading} className="group relative w-full bg-foreground text-background py-3.5 mt-2 text-xs uppercase font-tech font-bold tracking-[0.3em] hover:bg-adrnln hover:text-adrnln-foreground transition-all duration-200 border border-border hover:border-adrnln disabled:opacity-50">
                    {loading ? 'GENERATING...' : '///ENTER THE BLACKLIST'}
                  </button>
                </div>
              </form>
            )}

            {/* VIEW: FORGOT PASSWORD */}
            {authMode === 'forgot' && (
              <form onSubmit={handleForgotSubmit}>
                <div className="border-l-2 border-adrnln pl-4 mb-8">
                  <div className="font-tech text-[10px] tracking-[0.25em] text-muted-foreground uppercase mb-1">SYS / RECOVERY</div>
                  <h1 className="text-2xl font-sans font-bold tracking-tight">RESET KEY</h1>
                  <p className="text-xs text-muted-foreground font-tech mt-1">Transmit a reset link to your linked email.</p>
                </div>

                <div className="space-y-5">
                  <div>
                    <label className="block text-[10px] font-tech tracking-[0.25em] text-muted-foreground uppercase mb-2">▸ LINKED EMAIL</label>
                    <input
                      type="email"
                      value={forgotEmail}
                      onChange={(e) => setForgotEmail(e.target.value)}
                      placeholder="pilot@domain.com"
                      className="w-full bg-background/60 border border-border/60 px-4 py-3 font-tech text-sm text-foreground focus:outline-none focus:border-adrnln transition-colors"
                      required
                    />
                  </div>
                  <button type="submit" disabled={loading} className="group relative w-full bg-transparent text-foreground py-3.5 text-xs uppercase font-tech font-bold tracking-[0.3em] hover:bg-foreground hover:text-background transition-all duration-200 border border-border hover:border-foreground disabled:opacity-50">
                    {loading ? 'TRANSMITTING...' : 'SEND RESET LINK'}
                  </button>
                </div>
              </form>
            )}

            <div className="mt-8 pt-4 border-t border-border/40 flex justify-between font-tech text-[9px] tracking-[0.2em] text-muted-foreground/60 uppercase">
              <span>NODE_A1 · ENCRYPTED</span>
              <span className="flex items-center gap-1"><span className="w-1.5 h-1.5 bg-emerald-500 rounded-full" />ONLINE</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 🛡️ AUTHENTICATED DASHBOARD PORTAL (UNCHANGED CORE LOGIC)
  const getLevelBoundaries = (lvl: number) => {
    if (lvl >= 12) {
      return { minXp: 50000 + (lvl - 12) * 10000, maxXp: 50000 + (lvl - 11) * 10000 };
    }
    if (lvl >= 8) {
      return { minXp: 25000 + (lvl - 8) * 6250, maxXp: 25000 + (lvl - 7) * 6250 };
    }
    if (lvl >= 5) {
      return { minXp: 10000 + (lvl - 5) * 5000, maxXp: 10000 + (lvl - 4) * 5000 };
    }
    if (lvl >= 3) {
      return { minXp: 3000 + (lvl - 3) * 3500, maxXp: 3000 + (lvl - 2) * 3500 };
    }
    return { minXp: (lvl - 1) * 1500, maxXp: lvl * 1500 };
  };

  const currentRank = driverStats
    ? [...RANK_MILESTONES].reverse().find(r => driverStats.current_level >= r.level) || RANK_MILESTONES[0]
    : RANK_MILESTONES[0];

  const targetLevel = driverStats?.current_level ?? 1;
  const { minXp, maxXp } = getLevelBoundaries(targetLevel);
  const totalXp = driverStats ? driverStats.total_xp : 0;

  const xpInCurrentLevel = totalXp - minXp;
  const levelTotalRange = maxXp - minXp;
  const xpProgress = Math.min(Math.max((xpInCurrentLevel / levelTotalRange) * 100, 0), 100);

  const latestLap = personalLaps[0];
  const fastestLap = personalLaps.length ? Math.min(...personalLaps.map(l => l.lap_time_seconds)) : null;
  const globalRank = driverStats
    ? leaderboard.find(r => r.profiles?.username === driverStats.username)?.rank_position ?? null
    : null;
  const initials = driverStats?.username ? driverStats.username.slice(0, 2).toUpperCase() : '??';

  return (
    <div className="min-h-screen bg-background text-foreground">
      
      {/* 🟢 ADD THIS ENTIRE BLOCK RIGHT HERE 🟢 */}
      <div 
        style={{ 
          position: 'absolute', 
          zIndex: -50, 
          opacity: 0.01, // Forces rendering while keeping it invisible
          pointerEvents: 'none' 
        }}
      >
        <StoryCard 
          ref={storyRef}
          driverStats={driverStats}
          latestLap={latestLap}
          currentRankTitle={currentRank.title}
        />
      </div>
      {/* --------------------------------------- */}

      {/* ============ HERO BANNER ============ */}
      <section className="relative overflow-hidden border-b border-border/40">
        <div
          className="absolute inset-0"
          style={{
            backgroundImage: `url(${HERO_BG})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-background/40 via-background/70 to-background" />
        <div className="absolute inset-0 bg-gradient-to-r from-background via-transparent to-background/60" />
        <div className="absolute inset-0 grid-bg opacity-30" />
        <div className="absolute inset-0 scanlines opacity-60" />

        <div className="relative z-10 border-b border-border/30 bg-background/40 backdrop-blur-sm">
          <div className="max-w-7xl mx-auto px-6 py-2.5 flex items-center justify-between font-tech text-[10px] tracking-[0.25em] uppercase">
            <div className="flex items-center gap-6">
              <span className="flex items-center gap-2 text-adrnln">
                <span className="w-1.5 h-1.5 bg-adrnln rounded-full blink" />
                LIVE TELEMETRY
              </span>
              <span className="hidden sm:inline text-muted-foreground">NODE_A1</span>
              <span className="hidden md:inline text-muted-foreground">{new Date().toUTCString().slice(17, 25)} UTC</span>
            </div>
            <button
              onClick={handleLogout}
              className="border border-border/60 px-3 py-1 text-muted-foreground hover:text-adrnln hover:border-adrnln transition-colors"
            >
              &gt; DISCONNECT
            </button>
          </div>
        </div>

        <div className="relative z-10 max-w-7xl mx-auto px-6 py-12 md:py-20">
          <div className="flex flex-col md:flex-row md:items-end gap-8">
            <div className="relative">
              <div className="w-28 h-28 md:w-36 md:h-36 bg-card border border-adrnln/60 glow-adrnln flex items-center justify-center font-tech text-4xl md:text-5xl text-adrnln text-glow-adrnln">
                {initials}
              </div>
              <div className="absolute -top-2 -right-2 bg-adrnln text-adrnln-foreground font-tech text-[9px] tracking-widest px-1.5 py-0.5">
                LVL {driverStats?.current_level ?? 1}
              </div>
            </div>

            <div className="flex-1 min-w-0">
              <div className="font-tech text-[10px] tracking-[0.3em] text-adrnln mb-2 flex items-center gap-2">
                <span>PILOT_TERMINAL // ACTIVE_SESSION</span>
              </div>
              <h1 className="text-4xl md:text-6xl font-sans font-bold tracking-tight text-glow-adrnln">
                {driverStats?.username ?? 'PILOT'}
              </h1>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <span className={`border px-2.5 py-1 font-tech text-[10px] tracking-[0.2em] uppercase ${currentRank.color}`}>
                  {currentRank.title}
                </span>
                <span className="border border-emerald-700/60 bg-emerald-950/30 text-emerald-300 px-2.5 py-1 font-tech text-[10px] tracking-[0.2em] uppercase flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full blink" />
                  STATUS: STAGED · PIT LANE OPEN
                </span>
                <span className="border border-border/60 bg-card/40 backdrop-blur-sm px-2.5 py-1 font-tech text-[10px] tracking-[0.2em] text-muted-foreground uppercase">
                  STREAK · TIER {driverStats?.streak_tier ?? 0}
                </span>
              </div>
            </div>

            <div className="hidden lg:block glass p-4 min-w-[200px]">
              <div className="font-tech text-[9px] tracking-[0.25em] text-muted-foreground uppercase">LEVEL PROGRESSION</div>
              <div className="font-tech text-3xl text-adrnln text-glow-adrnln mt-1">{totalXp.toLocaleString()}</div>
              <div className="font-tech text-[9px] text-muted-foreground mt-1">/ {maxXp.toLocaleString()} NEXT LEVEL</div>
              <div className="w-full bg-background/60 h-1 mt-2 border border-border/40">
                <div className="bg-adrnln h-full transition-all duration-700" style={{ width: `${xpProgress}%` }} />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ============ TACTICAL TELEMETRY GRID ============ */}
      <section className="border-b border-border/40">
        <div className="max-w-7xl mx-auto px-6 py-8">
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-3">
              <div className="w-1 h-6 bg-adrnln" />
              <h2 className="font-tech text-xs tracking-[0.3em] uppercase text-muted-foreground">// TACTICAL TELEMETRY GRID</h2>
            </div>
            <span className="font-tech text-[10px] tracking-[0.2em] text-muted-foreground/60">REFRESH · LIVE</span>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-px bg-border/30">
            {[
              { label: 'TOTAL XP', value: totalXp.toLocaleString(), suffix: 'XP ACCUMULATED', progress: xpProgress, accent: true },
              { label: 'GLOBAL RANK', value: globalRank ? `#${globalRank}` : 'UNRANKED', suffix: globalRank ? 'TOP TEN' : 'QUALIFY', progress: globalRank ? Math.max(10, 110 - globalRank * 10) : 0 },
              { label: 'FASTEST LAP', value: fastestLap ? `${fastestLap.toFixed(3)}s` : '—:—', suffix: latestLap?.karts?.kart_number ? `KART #${latestLap.karts.kart_number}` : 'NO_DATA', progress: fastestLap ? Math.min(100, (1 / fastestLap) * 5000) : 0 },
              { label: 'RESERVE LAPS', value: String(driverStats?.wallet_balance_laps ?? 0), suffix: 'IN WALLET', progress: Math.min(100, ((driverStats?.wallet_balance_laps ?? 0) / 50) * 100) },
            ].map((cell, i) => (
              <div key={i} className="hover-lift bg-card/40 backdrop-blur-sm p-5 relative group">
                <div className="flex items-start justify-between">
                  <span className="font-tech text-[10px] tracking-[0.25em] text-muted-foreground uppercase">{cell.label}</span>
                  <span className="font-tech text-[9px] text-muted-foreground/60">[{String(i + 1).padStart(2, '0')}]</span>
                </div>
                <div className={`font-tech text-3xl md:text-4xl mt-3 tracking-tight ${cell.accent ? 'text-adrnln text-glow-adrnln' : 'text-foreground'}`}>
                  {cell.value}
                </div>
                <div className="font-tech text-[9px] tracking-[0.2em] text-muted-foreground mt-1 uppercase">{cell.suffix}</div>

                <div className="mt-4 space-y-1.5">
                  <div className="flex justify-between font-tech text-[8px] tracking-[0.2em] text-muted-foreground/60 uppercase">
                    <span>PROGRESSION</span>
                    <span>{Math.round(cell.progress)}%</span>
                  </div>
                  <div className="flex gap-0.5">
                    {Array.from({ length: 20 }).map((_, j) => (
                      <div
                        key={j}
                        className={`flex-1 h-1.5 ${j < Math.round(cell.progress / 5) ? (cell.accent ? 'bg-adrnln' : 'bg-foreground/70') : 'bg-border/40'}`}
                      />
                    ))}
                  </div>
                </div>

                <span className="absolute top-0 left-0 w-2 h-2 border-l border-t border-adrnln/0 group-hover:border-adrnln transition-colors" />
                <span className="absolute top-0 right-0 w-2 h-2 border-r border-t border-adrnln/0 group-hover:border-adrnln transition-colors" />
                <span className="absolute bottom-0 left-0 w-2 h-2 border-l border-b border-adrnln/0 group-hover:border-adrnln transition-colors" />
                <span className="absolute bottom-0 right-0 w-2 h-2 border-r border-b border-adrnln/0 group-hover:border-adrnln transition-colors" />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ============ MAIN GRID ============ */}
      <div className="max-w-7xl mx-auto px-6 py-10 grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="space-y-6">
          {driverStats && (
            <div className="relative">
              <div className="glass p-0 overflow-hidden glow-adrnln">
                <div className="relative aspect-[4/3] overflow-hidden">
                  <img src={GARAGE_IMG} alt="Racer livery" className="w-full h-full object-cover" />
                  <div className="absolute inset-0 bg-gradient-to-t from-background via-background/30 to-transparent" />
                  <div className="absolute inset-0 scanlines opacity-40" />

                  <div className="absolute top-3 left-3 right-3 flex justify-between font-tech text-[9px] tracking-[0.25em] uppercase">
                    <span className="text-adrnln flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 bg-adrnln rounded-full blink" />
                      GARAGE_01 · LIVE
                    </span>
                    <span className="text-muted-foreground bg-background/60 px-2 py-0.5 backdrop-blur-sm">CHASSIS_ACTIVE</span>
                  </div>

                  <div className="absolute bottom-3 left-3 right-3">
                    <div className="font-tech text-[9px] tracking-[0.25em] text-muted-foreground uppercase">ACTIVE_LIVERY</div>
                    <div className="font-sans font-bold text-xl text-foreground">CARBON_X · {driverStats.username.slice(0, 8).toUpperCase()}</div>
                  </div>
                </div>

                <div className="p-5 grid grid-cols-3 gap-px bg-border/30">
                  <div className="bg-background/60 p-3 text-center">
                    <div className="font-tech text-[8px] tracking-[0.2em] text-muted-foreground uppercase">ENGINE</div>
                    <div className="font-tech text-sm text-adrnln mt-1">270cc</div>
                  </div>
                  <div className="bg-background/60 p-3 text-center">
                    <div className="font-tech text-[8px] tracking-[0.2em] text-muted-foreground uppercase">TYRE</div>
                    <div className="font-tech text-sm text-foreground mt-1">SLICK_R</div>
                  </div>
                  <div className="bg-background/60 p-3 text-center">
                    <div className="font-tech text-[8px] tracking-[0.2em] text-muted-foreground uppercase">PWR</div>
                    <div className="font-tech text-sm text-foreground mt-1">98%</div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {driverStats && (
            <div className="glass p-6 relative">
              <div className="flex items-center justify-between mb-4 pb-3 border-b border-border/40">
                <span className="font-tech text-[10px] tracking-[0.25em] text-muted-foreground uppercase">// PILOT_PROFILE</span>
                <span className={`border px-2 py-0.5 font-tech text-[9px] tracking-[0.2em] uppercase ${currentRank.color}`}>
                  {currentRank.title}
                </span>
              </div>

              <div className="font-tech text-[10px] tracking-[0.25em] text-muted-foreground uppercase">CALLSIGN</div>
              <h2 className="font-sans font-bold text-2xl text-foreground tracking-tight">{driverStats.username}</h2>

              <div className="grid grid-cols-2 gap-px bg-border/30 mt-5 border border-border/30">
                <div className="bg-background/40 p-3">
                  <div className="font-tech text-[9px] tracking-[0.2em] text-muted-foreground uppercase">LEVEL</div>
                  <div className="font-tech text-2xl text-foreground mt-1">#{driverStats.current_level}</div>
                </div>
                <div className="bg-background/40 p-3">
                  <div className="font-tech text-[9px] tracking-[0.2em] text-muted-foreground uppercase">LAPS</div>
                  <div className="font-tech text-2xl text-adrnln mt-1">{driverStats.wallet_balance_laps}</div>
                </div>
              </div>

              <div className="mt-5">
                <div className="flex justify-between font-tech text-[9px] tracking-[0.2em] text-muted-foreground uppercase mb-1.5">
                  <span>ACTIVE LEVEL PROGRESS</span>
                  <span className="text-adrnln">{totalXp.toLocaleString()} / {maxXp.toLocaleString()} XP</span>
                </div>
                <div className="relative w-full bg-background/60 h-2 border border-border/40">
                  <div className="bg-adrnln h-full transition-all duration-700" style={{ width: `${xpProgress}%` }} />
                  <div className="absolute inset-0 scanlines opacity-50 pointer-events-none" />
                </div>
              </div>
            </div>
          )}

          {driverStats && (
            <div className="glass p-6 border border-adrnln/30">
              <div className="border-l-2 border-adrnln pl-3 mb-4">
                <h3 className="font-tech text-[11px] tracking-[0.3em] text-adrnln uppercase">// STORY_GENERATOR</h3>
                <p className="text-[10px] text-muted-foreground font-tech mt-0.5">Screenshot the card or transmit via native share sheet.</p>
              </div>

              <div className="w-full aspect-[9/16] max-w-[260px] mx-auto bg-background border-2 border-adrnln/70 p-5 flex flex-col justify-between relative overflow-hidden glow-adrnln scanlines my-4">
                <div className="flex justify-between items-start border-b border-border/40 pb-3">
                  <div>
                    <h4 className="text-[13px] font-bold tracking-tighter font-sans text-foreground leading-none">ODIOS //THE GRID</h4>
                    <span className="text-[7px] font-tech tracking-[0.25em] text-adrnln uppercase">Live Circuit Data</span>
                  </div>
                  <span className="text-[8px] font-tech text-muted-foreground bg-background/60 px-1.5 py-0.5 border border-border/40">
                    {new Date().toLocaleDateString()}
                  </span>
                </div>

                <div className="space-y-6 my-auto relative z-10">
                  <div>
                    <span className="text-[8px] font-tech text-muted-foreground block uppercase tracking-[0.2em]">//GRID CALLSIGN</span>
                    <div className="text-lg font-extrabold font-sans tracking-tight text-foreground truncate">
                      {driverStats.username}
                    </div>
                    <span className={`inline-block border text-[7px] px-1 py-0.5 uppercase tracking-wider mt-1 font-tech font-bold ${currentRank.color}`}>
                      {currentRank.title}
                    </span>
                  </div>

                  <div className="bg-background/60 border border-border/40 p-3">
                    <span className="text-[8px] font-tech text-muted-foreground block uppercase tracking-[0.2em]">LAP TIME SUMMARY</span>
                    <div className="text-3xl font-tech text-adrnln text-glow-adrnln tracking-tighter mt-0.5">
                      {latestLap ? `${latestLap.lap_time_seconds.toFixed(3)}s` : 'STAGE_READY'}
                    </div>
                    <div className="flex justify-between text-[8px] font-tech text-muted-foreground mt-1">
                      <span>CHASSIS #{latestLap?.karts?.kart_number || '??'}</span>
                      <span className="text-emerald-400">+{latestLap?.xp_earned || 0} XP</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 font-tech">
                    <div className="border border-border/40 bg-background/40 p-2 text-center">
                      <span className="text-[7px] text-muted-foreground block uppercase">RANK STAGE</span>
                      <span className="text-xs font-bold text-foreground tracking-wide">LVL {driverStats.current_level}</span>
                    </div>
                    <div className="border border-border/40 bg-background/40 p-2 text-center">
                      <span className="text-[7px] text-muted-foreground block uppercase">STREAK TIER</span>
                      <span className="text-xs font-bold text-adrnln tracking-wide">🔥 TIER {driverStats.streak_tier}</span>
                    </div>
                  </div>
                </div>

                <div className="border-t border-border/40 pt-3 flex flex-col items-center">
                  <div className="text-[8px] font-bold font-tech tracking-[0.25em] text-muted-foreground">WWW.ODIOS.IN</div>
                  <div className="text-[6px] font-tech text-muted-foreground/60 uppercase tracking-[0.25em] mt-0.5">
                    Engineered via NIT Calicut
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={handleNativeShare}
                className="group w-full mt-2 bg-adrnln hover:bg-foreground hover:text-background text-adrnln-foreground font-tech text-xs font-bold py-3 uppercase tracking-[0.3em] transition-all border border-adrnln hover:border-foreground"
              >
                {shareStatus}
              </button>
            </div>
          )}

          {driverStats && (
            <div className="glass p-6">
              <div className="flex items-center gap-2 mb-4">
                <div className="w-1 h-5 bg-adrnln" />
                <h3 className="font-tech text-[11px] tracking-[0.3em] text-muted-foreground uppercase">// INSIGNIA_VAULT</h3>
              </div>
              <div className="space-y-2">
                {BADGE_RULES.map(badge => {
                  const status = badge.req(driverStats);
                  return (
                    <div
                      key={badge.id}
                      className={`flex items-center gap-3 p-3 border transition-colors ${
                        status
                          ? 'border-border/40 bg-background/40 hover:border-adrnln/60'
                          : 'border-border/20 bg-background/20 opacity-40'
                      }`}
                    >
                      <div className={`w-10 h-10 flex items-center justify-center font-tech font-bold border ${
                        status ? 'bg-adrnln/15 text-adrnln border-adrnln/50' : 'bg-background border-border/40 text-muted-foreground'
                      }`}>
                        {status ? '✓' : '🔒'}
                      </div>
                      <div className="flex-1 min-w-0">
                        <h4 className="text-xs font-tech font-bold tracking-[0.15em] text-foreground uppercase">{badge.name}</h4>
                        <p className="text-[10px] text-muted-foreground font-sans mt-0.5">{badge.desc}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        <div className="lg:col-span-2 space-y-6">
          <section className="glass p-6">
            <div className="flex items-center justify-between mb-5 pb-3 border-b border-border/40">
              <div className="flex items-center gap-3">
                <div className="w-1 h-6 bg-adrnln" />
                <div>
                  <h2 className="font-sans font-bold text-lg tracking-tight">GLOBAL BLACKLIST</h2>
                  <p className="font-tech text-[10px] tracking-[0.25em] text-muted-foreground uppercase">TOP SPEED LEAGUE · TOP 10</p>
                </div>
              </div>
              <span className="font-tech text-[10px] tracking-[0.2em] text-adrnln flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 bg-adrnln rounded-full blink" />
                LIVE
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse font-tech text-xs">
                <thead>
                  <tr className="border-b border-border/40 text-muted-foreground bg-background/40">
                    <th className="p-3 w-16 text-center tracking-[0.2em] uppercase text-[10px]">POS</th>
                    <th className="p-3 tracking-[0.2em] uppercase text-[10px]">PILOT</th>
                    <th className="p-3 tracking-[0.2em] uppercase text-[10px]">CIRCUIT</th>
                    <th className="p-3 text-right tracking-[0.2em] uppercase text-[10px]">ENERGY</th>
                  </tr>
                </thead>
                <tbody>
                  {leaderboard.length > 0 ? (
                    leaderboard.map((row) => {
                      const isMe = row.profiles?.username === driverStats?.username;
                      return (
                        <tr
                          key={row.rank_position}
                          className={`border-b border-border/20 transition-colors ${
                            isMe ? 'bg-adrnln/10 hover:bg-adrnln/15' : 'hover:bg-background/40'
                          }`}
                        >
                          <td className="p-3 text-center">
                            <span className={`inline-block min-w-[28px] py-0.5 text-[10px] font-bold font-tech ${
                              row.rank_position === 1
                                ? 'bg-adrnln text-adrnln-foreground'
                                : row.rank_position <= 3
                                ? 'bg-adrnln/20 text-adrnln border border-adrnln/40'
                                : 'bg-background border border-border/40 text-muted-foreground'
                            }`}>
                              #{row.rank_position}
                            </span>
                          </td>
                          <td className="p-3">
                            <span className="font-sans font-bold text-foreground">
                              {row.profiles?.username}
                              {isMe && <span className="ml-2 text-[9px] font-tech text-adrnln">◄ YOU</span>}
                            </span>
                            <span className="text-[9px] font-tech text-muted-foreground ml-2">LVL {row.profiles?.current_level}</span>
                          </td>
                          <td className="p-3 text-muted-foreground uppercase tracking-tight">{row.tracks?.name || 'MAIN_TRACK'}</td>
                          <td className="p-3 text-right">
                            <span className="font-tech text-adrnln tracking-wider">{row.profiles?.total_xp?.toLocaleString()}</span>
                            <span className="font-tech text-[9px] text-muted-foreground ml-1">XP</span>
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td colSpan={4} className="p-10 text-center text-muted-foreground/60 uppercase tracking-[0.25em] font-tech text-[10px]">
                        [ SEEDING POSITIONS PENDING ]
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>

          <section className="glass p-6">
            <div className="flex items-center justify-between mb-5">
              <div className="flex items-center gap-3">
                <div className="w-1 h-5 bg-adrnln" />
                <h3 className="font-tech text-[11px] tracking-[0.3em] text-muted-foreground uppercase">// RECENT_TIMING_LOGS</h3>
              </div>
              <span className="font-tech text-[10px] tracking-[0.2em] text-muted-foreground/60">LAST {personalLaps.length} ENTRIES</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {personalLaps.length > 0 ? (
                personalLaps.map((lap, idx) => (
                  <div
                    key={lap.id}
                    className="hover-lift border border-border/40 bg-background/40 p-4 relative group"
                  >
                    <div className="flex justify-between items-start">
                      <div>
                        <div className="font-tech text-[9px] tracking-[0.25em] text-muted-foreground uppercase">LAP_{String(idx + 1).padStart(2, '0')}</div>
                        <div className="font-tech text-2xl text-adrnln text-glow-adrnln mt-1 tracking-tight">
                          {lap.lap_time_seconds.toFixed(3)}s
                        </div>
                        <div className="font-tech text-[10px] text-muted-foreground mt-1">
                          CHASSIS #{lap.karts?.kart_number || '??'}
                        </div>
                      </div>
                      <div className="text-right">
                        <span className="inline-block bg-emerald-950/40 border border-emerald-700/50 text-emerald-300 font-tech text-[10px] tracking-[0.2em] px-2 py-0.5">
                          +{lap.xp_earned} XP
                        </span>
                        <div className="font-tech text-[9px] text-muted-foreground/70 mt-1.5">
                          {new Date(lap.created_at).toLocaleDateString()}
                        </div>
                      </div>
                    </div>
                    <span className="absolute top-0 left-0 w-2 h-2 border-l border-t border-adrnln/0 group-hover:border-adrnln transition-colors" />
                    <span className="absolute bottom-0 right-0 w-2 h-2 border-r border-b border-adrnln/0 group-hover:border-adrnln transition-colors" />
                  </div>
                ))
              ) : (
                <div className="col-span-2 border border-dashed border-border/40 p-10 text-center font-tech text-[10px] tracking-[0.25em] text-muted-foreground/60 uppercase">
                  [ NO TIMED LAPS LINKED TO THIS ACCOUNT ]
                </div>
              )}
            </div>
          </section>

          <section className="glass p-4 flex flex-wrap items-center justify-between gap-3 font-tech text-[10px] tracking-[0.25em] text-muted-foreground uppercase">
            <span className="flex items-center gap-2 text-adrnln">
              <span className="w-1.5 h-1.5 bg-adrnln rounded-full blink" />
              SYS_OK · TELEMETRY STABLE
            </span>
            <span>DOC · PILOT-TERMINAL-V2.6</span>
            <span className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full" />
              NODE_A1 · 32ms
            </span>
          </section>
        </div>
      </div>
    </div>
  );
}