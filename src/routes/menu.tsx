import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";

export const Route = createFileRoute("/menu")({
  head: () => ({
    meta: [
      { title: "Network Core — ODIOS Racing" },
      { name: "description", content: "Tactical menu interface for the ODIOS Racing platform." },
    ],
  }),
  component: MenuPage,
});

type NavItem = { id: string; label: string; to: string; primary?: boolean };
const NAV_ITEMS: NavItem[] = [
  { id: "01", label: "RACE", to: "/the-grid", primary: true },
  { id: "02", label: "LEADERBOARD", to: "/leaderboard" },
  { id: "03", label: "BLACKLIST", to: "/pitlane" },
  { id: "04", label: "ACHIEVEMENTS", to: "/racer-portal" },
  { id: "05", label: "STORE", to: "/skill-games" },
];

const TECH = { fontFamily: "'Share Tech Mono', monospace" } as const;
const DISPLAY = { fontFamily: "'Space Grotesk', sans-serif" } as const;

function Corner({ pos }: { pos: "tl" | "tr" | "bl" | "br" }) {
  const base = "absolute w-6 h-6 border-[#ff2a2a]";
  const map = {
    tl: "top-4 left-4 border-l-2 border-t-2",
    tr: "top-4 right-4 border-r-2 border-t-2",
    bl: "bottom-4 left-4 border-l-2 border-b-2",
    br: "bottom-4 right-4 border-r-2 border-b-2",
  } as const;
  return <div className={`${base} ${map[pos]}`} />;
}

function MenuPage() {
  const [active, setActive] = useState<string>("01");
  const [time, setTime] = useState<string>("");

  useEffect(() => {
    const tick = () => {
      const d = new Date();
      setTime(
        `${String(d.getUTCHours()).padStart(2, "0")}:${String(d.getUTCMinutes()).padStart(2, "0")}:${String(d.getUTCSeconds()).padStart(2, "0")} UTC`,
      );
    };
    tick();
    const i = setInterval(tick, 1000);
    return () => clearInterval(i);
  }, []);

  const scanlines = {
    backgroundImage:
      "repeating-linear-gradient(0deg, rgba(255,255,255,0.025) 0px, rgba(255,255,255,0.025) 1px, transparent 1px, transparent 3px)",
  } as const;

  return (
    <div
      className="relative min-h-screen w-full overflow-hidden bg-[#000000] text-white"
      style={DISPLAY}
    >
      {/* atmospheric layers */}
      <div
        className="pointer-events-none absolute inset-0 opacity-60"
        style={{
          background:
            "radial-gradient(ellipse at 30% 40%, rgba(255,42,42,0.10), transparent 55%), radial-gradient(ellipse at 80% 80%, rgba(255,42,42,0.06), transparent 60%), linear-gradient(180deg, #000 0%, #0a0a0a 100%)",
        }}
      />
      <div className="pointer-events-none absolute inset-0 opacity-40" style={scanlines} />

      {/* viewfinder corners */}
      <Corner pos="tl" />
      <Corner pos="tr" />
      <Corner pos="bl" />
      <Corner pos="br" />

      {/* TOP HUD */}
      <header className="relative z-20 grid grid-cols-[minmax(0,1fr)_auto] items-start gap-4 px-4 pt-6 sm:px-6 md:px-10 md:pt-8">
        <div className="min-w-0">
          <div className="flex items-center gap-3">
            <span className="block h-[2px] w-6 shrink-0 bg-[#ff2a2a] sm:w-10" />
            <h2 className="truncate text-[11px] font-bold tracking-[0.25em] text-white sm:text-sm sm:tracking-[0.35em]">
              ODIOS // NETWORK CORE
            </h2>
          </div>
          <p
            className="mt-2 pl-9 text-[9px] tracking-[0.3em] text-white/40 sm:pl-[3.25rem] sm:text-[10px] sm:tracking-[0.4em]"
            style={TECH}
          >
            SYS_ACT_02 // ONLINE · {time}
          </p>
        </div>

        <div className="flex items-center gap-3 sm:gap-4">
          <div className="hidden text-right sm:block">
            <p className="text-sm font-bold tracking-[0.3em]" style={DISPLAY}>
              R. KAPOOR
            </p>
            <div className="mt-1 flex items-center justify-end gap-3 text-[10px] tracking-[0.3em] text-white/60" style={TECH}>
              <span className="text-[#ff2a2a]">LVL 12</span>
              <span className="h-3 w-px bg-white/20" />
              <span>RESERVE LAPS: 45</span>
            </div>
          </div>
          <div className="relative shrink-0">
            <div className="flex h-11 w-11 items-center justify-center border border-[#ff2a2a]/70 bg-black/60 sm:h-14 sm:w-14">
              <span className="text-sm font-bold tracking-widest text-white sm:text-base" style={DISPLAY}>
                RK
              </span>
            </div>
            <span className="absolute -bottom-1 -right-1 h-3 w-3 border border-black bg-[#ff2a2a]" />
          </div>
        </div>
      </header>

      {/* MAIN GRID */}
      <main className="relative z-10 grid grid-cols-1 gap-6 px-4 pt-8 pb-10 sm:px-6 md:px-10 md:pt-12 lg:grid-cols-12">
        {/* LEFT NAV */}
        <nav className="flex flex-col lg:col-span-4">
          <p className="mb-4 text-[10px] tracking-[0.5em] text-white/40 sm:mb-6" style={TECH}>
            // PRIMARY DIRECTIVE
          </p>

          <ul className="space-y-2 sm:space-y-3">
            {NAV_ITEMS.map((item) => {
              const isActive = active === item.id;
              return (
                <li
                  key={item.id}
                  onMouseEnter={() => setActive(item.id)}
                  onFocus={() => setActive(item.id)}
                  className="group flex items-center gap-3 sm:gap-4"
                >
                  <span
                    className={`shrink-0 text-xs transition-all ${
                      isActive ? "text-[#ff2a2a] translate-x-1" : "text-white/20"
                    }`}
                    style={TECH}
                  >
                    ▸
                  </span>
                  <span
                    className={`shrink-0 text-[10px] tracking-[0.35em] transition-colors ${
                      isActive ? "text-[#ff2a2a]" : "text-white/30"
                    }`}
                    style={TECH}
                  >
                    [{item.id}]
                  </span>
                  <Link
                    to={item.to}
                    className={`relative block min-w-0 truncate font-bold uppercase leading-none tracking-[0.02em] transition-all duration-300 ${
                      item.primary
                        ? "text-3xl sm:text-4xl lg:text-5xl"
                        : "text-2xl sm:text-3xl lg:text-4xl"
                    } ${
                      isActive
                        ? "text-white"
                        : "text-white/25 hover:text-white"
                    }`}
                    style={{
                      ...DISPLAY,
                      textShadow: isActive
                        ? "0 0 18px rgba(255,42,42,0.55), 0 0 2px rgba(255,42,42,0.9)"
                        : "none",
                    }}
                  >
                    {item.label}
                    <span
                      className={`absolute -bottom-1 left-0 h-[2px] bg-[#ff2a2a] transition-all duration-300 ${
                        isActive ? "w-full" : "w-0 group-hover:w-1/3"
                      }`}
                    />
                  </Link>
                </li>
              );
            })}
          </ul>

          <div className="mt-8 max-w-xs border-l border-[#ff2a2a]/60 pl-4 sm:mt-12">
            <p className="text-[10px] tracking-[0.4em] text-white/40" style={TECH}>
              NODE.STATUS
            </p>
            <p className="mt-1 text-xs tracking-[0.2em] text-white/70" style={TECH}>
              ALL SYSTEMS NOMINAL — AWAITING PILOT INPUT.
            </p>
          </div>
        </nav>

        {/* CENTER VIEWPORT */}
        <section className="relative lg:col-span-5">
          <div className="relative h-[55vh] min-h-[360px] w-full overflow-hidden border border-white/10 bg-black/40 sm:h-[60vh] lg:h-[68vh]">
            {/* background image */}
            <div
              className="absolute inset-0 opacity-50"
              style={{
                backgroundImage:
                  "url('https://images.unsplash.com/photo-1517994112540-009c47ea476b?auto=format&fit=crop&w=1600&q=80')",
                backgroundSize: "cover",
                backgroundPosition: "center",
                filter: "grayscale(60%) contrast(1.1) brightness(0.7)",
              }}
            />
            <div
              className="absolute inset-0"
              style={{
                background:
                  "linear-gradient(180deg, rgba(0,0,0,0.2) 0%, rgba(0,0,0,0.85) 100%), radial-gradient(circle at 50% 50%, transparent 0%, rgba(0,0,0,0.6) 100%)",
              }}
            />
            <div className="absolute inset-0 opacity-30" style={scanlines} />

            {/* HUD overlay */}
            <div className="absolute inset-0 flex flex-col justify-between p-4 sm:p-6">
              <div className="flex justify-between text-[10px] tracking-[0.35em] text-white/60" style={TECH}>
                <span>CAM_03 // COCKPIT_FEED</span>
                <span className="flex items-center gap-2">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#ff2a2a]" />
                  REC
                </span>
              </div>

              {/* center crosshair */}
              <div className="flex items-center justify-center">
                <div className="relative h-24 w-24 sm:h-32 sm:w-32 md:h-40 md:w-40">
                  <div className="absolute inset-0 rotate-45 border border-[#ff2a2a]/40" />
                  <div className="absolute inset-4 border border-white/20" />
                  <div className="absolute top-1/2 left-0 right-0 h-px bg-[#ff2a2a]/40" />
                  <div className="absolute left-1/2 top-0 bottom-0 w-px bg-[#ff2a2a]/40" />
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-[10px] tracking-[0.5em] text-[#ff2a2a]" style={TECH}>
                  // PILOT BRIEFING
                </p>
                <h1
                  className="text-xl font-bold uppercase leading-tight tracking-tight sm:text-2xl md:text-3xl"
                  style={DISPLAY}
                >
                  Engage The Apex.<br />Own The Telemetry.
                </h1>
                <div className="grid grid-cols-3 gap-4 pt-3 text-[10px] tracking-[0.3em] text-white/60" style={TECH}>
                  <div>
                    <p className="text-white/40">TRACK_TEMP</p>
                    <p className="text-white">42.7°C</p>
                  </div>
                  <div>
                    <p className="text-white/40">G-LOAD</p>
                    <p className="text-white">2.4G</p>
                  </div>
                  <div>
                    <p className="text-white/40">SLIPSTREAM</p>
                    <p className="text-[#ff2a2a]">OPTIMAL</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* RIGHT STACK */}
        <aside className="flex flex-col gap-4 lg:col-span-3">
          {/* Primary event card */}
          <article className="relative overflow-hidden border border-white/10 bg-black/40 backdrop-blur-md">
            <div className="relative h-48 w-full sm:h-56 lg:h-64">
              <div
                className="absolute inset-0"
                style={{
                  backgroundImage:
                    "url('https://images.unsplash.com/photo-1583900985737-6d0495555783?auto=format&fit=crop&w=900&q=80')",
                  backgroundSize: "cover",
                  backgroundPosition: "center",
                  filter: "grayscale(40%) brightness(0.65) contrast(1.1)",
                }}
              />
              <div
                className="absolute inset-0"
                style={{
                  background:
                    "linear-gradient(180deg, rgba(0,0,0,0.1) 30%, rgba(0,0,0,0.95) 100%)",
                }}
              />
              <div className="absolute top-3 left-3 right-3 flex items-center justify-between text-[9px] tracking-[0.3em]" style={TECH}>
                <span className="bg-[#ff2a2a] px-2 py-1 text-black font-bold">FEATURED</span>
                <span className="text-white/70">EVT_0481</span>
              </div>
              <div className="absolute bottom-3 left-3 right-3">
                <p className="text-[10px] tracking-[0.35em] text-white/60" style={TECH}>
                  ACTIVE TIMING HEAT
                </p>
                <h3 className="mt-1 text-lg font-bold uppercase leading-tight" style={DISPLAY}>
                  Apex Circuit<br />
                  <span className="text-[#ff2a2a]">// Night Sector</span>
                </h3>
              </div>
            </div>
            <div className="border-t border-white/10 px-3 py-2 flex items-center justify-between" style={TECH}>
              <span className="flex items-center gap-2 text-[10px] tracking-[0.3em] text-[#ff2a2a]">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#ff2a2a]" />
                TRACK LOGS OPEN
              </span>
              <span className="text-[10px] tracking-[0.3em] text-white/50">23 PILOTS</span>
            </div>
          </article>

          {/* Secondary mini card */}
          <article className="border border-white/10 bg-black/40 backdrop-blur-md p-4">
            <div className="flex items-center justify-between">
              <p className="text-[10px] tracking-[0.4em] text-white/50" style={TECH}>
                SYS.TELEMETRY
              </p>
              <span className="text-[9px] tracking-[0.3em] text-[#ff2a2a]" style={TECH}>
                LIVE
              </span>
            </div>
            <div className="mt-3 space-y-2.5" style={TECH}>
              {[
                { k: "TOP SPEED", v: "147.3 KPH", hot: true },
                { k: "FASTEST LAP", v: "00:42.118" },
                { k: "SECTOR DELTA", v: "-0.214s" },
                { k: "TIRE WEAR", v: "62%" },
              ].map((row) => (
                <div
                  key={row.k}
                  className="flex items-center justify-between border-b border-white/5 pb-1.5 text-[11px] tracking-[0.2em]"
                >
                  <span className="text-white/50">{row.k}</span>
                  <span className={row.hot ? "text-[#ff2a2a]" : "text-white"}>{row.v}</span>
                </div>
              ))}
            </div>
          </article>

          {/* footer chip */}
          <div className="mt-auto flex items-center justify-between text-[9px] tracking-[0.4em] text-white/30" style={TECH}>
            <span>// CHANNEL_SECURE</span>
            <span>0x7F::ACT_02</span>
          </div>
        </aside>
      </main>

      {/* bottom footer band */}
      <footer
        className="relative z-10 mx-4 mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-3 pb-6 text-[9px] tracking-[0.4em] text-white/30 sm:mx-6 md:mx-10"
        style={TECH}
      >
        <span>WWW.ODIOSRACING.COM</span>
        <span className="hidden sm:inline">ENGINEERED IN INDIA</span>
        <span>BUILD.2026.06 // STABLE</span>
      </footer>
    </div>
  );
}
