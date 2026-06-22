import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Nav } from "@/components/site/Nav";
import { Footer } from "@/components/site/Footer";
import { supabase } from "@/integrations/supabase/client";
import heroPit from "@/assets/grid-hero-pit.jpg";
import chassis from "@/assets/grid-chassis.jpg";
import tire from "@/assets/grid-tire.jpg";
import motion from "@/assets/grid-motion.jpg";
import cockpit from "@/assets/grid-cockpit.jpg";

export const Route = createFileRoute("/the-grid")({
  head: () => ({
    meta: [
      { title: "The Grid — India's First Ranked Karting League | Odios" },
      {
        name: "description",
        content:
          "Odios: THE GRID. India's first ranked karting league — a competitive, leveled ecosystem of telemetry, XP, and elite Blacklist duels across premium tracks.",
      },
      { property: "og:title", content: "Odios: THE GRID — Ranked Karting League" },
      {
        property: "og:description",
        content:
          "A ranked, competitive karting ecosystem. Lap times, XP, levels, and the elite Top 15 Blacklist.",
      },
      { property: "og:image", content: heroPit },
    ],
  }),
  component: TheGridPage,
});

// ---------- micro components -------------------------------------------------

function Eyebrow({ children }: { children: React.ReactNode }) {
  return (
    <div className="font-tech text-[11px] uppercase tracking-[0.45em] text-white/40 flex items-center gap-3">
      <span className="inline-block w-1.5 h-1.5 bg-adrnln" />
      Odios: THE GRID <span className="text-white/25">//</span>{" "}
      <span className="text-white/60">{children}</span>
    </div>
  );
}

function Rule() {
  return <div className="h-px w-full bg-white/10" />;
}

// ---------- types + helpers --------------------------------------------------

type TrackRow = {
  id: string;
  name: string;
  lap: string;
  drivers: number;
};

type BlacklistRow = {
  id: string;
  name: string;
  track: string;
  lap: string;
  status: "ELITE" | "RISING";
};

function formatLap(seconds: number | null | undefined): string {
  if (seconds == null || !isFinite(seconds) || seconds <= 0) return "—";
  const m = Math.floor(seconds / 60);
  const s = seconds - m * 60;
  return `${m}:${s.toFixed(3).padStart(6, "0")}`;
}

function shortDriverId(uuid: string, rank: number): string {
  const tail = uuid.replace(/-/g, "").slice(-4).toUpperCase();
  return `#${String(rank).padStart(2, "0")}${tail.slice(0, 2)}-${tail.slice(2)}`;
}

// Static editorial schedule — non-database content.
const EVENTS = [
  { date: "12 JUL", title: "Monsoon Sprint", city: "Mumbai", round: "R03" },
  { date: "26 JUL", title: "Silicon Showdown", city: "Bengaluru", round: "R04" },
  { date: "09 AUG", title: "Capital Crown", city: "Delhi NCR", round: "R05" },
  { date: "23 AUG", title: "Coastal Classic", city: "Goa", round: "R06" },
  { date: "06 SEP", title: "Deccan Derby", city: "Hyderabad", round: "R07" },
];

// ---------- page ------------------------------------------------------------

function TheGridPage() {
  const [tracks, setTracks] = useState<TrackRow[]>([]);
  const [tracksLoading, setTracksLoading] = useState(true);
  const [blacklist, setBlacklist] = useState<BlacklistRow[]>([]);
  const [blacklistLoading, setBlacklistLoading] = useState(true);

  useEffect(() => {
    let alive = true;

    (async () => {
      try {
        const [{ data: trackRows }, { data: lapRows }] = await Promise.all([
          supabase.from("tracks").select("id, name"),
          supabase.from("lap_records").select("track_id, profile_id, lap_time_seconds"),
        ]);

        const byTrack = new Map<string, { best: number; drivers: Set<string> }>();
        (lapRows ?? []).forEach((r: { track_id: string | null; profile_id: string | null; lap_time_seconds: number | null }) => {
          if (!r.track_id) return;
          const entry = byTrack.get(r.track_id) ?? { best: Infinity, drivers: new Set<string>() };
          if (r.lap_time_seconds != null && r.lap_time_seconds < entry.best) entry.best = r.lap_time_seconds;
          if (r.profile_id) entry.drivers.add(r.profile_id);
          byTrack.set(r.track_id, entry);
        });

        const mapped: TrackRow[] = (trackRows ?? []).map((t: { id: string; name: string }) => {
          const agg = byTrack.get(t.id);
          return {
            id: t.id,
            name: t.name,
            lap: formatLap(agg?.best),
            drivers: agg?.drivers.size ?? 0,
          };
        });
        if (alive) setTracks(mapped);
      } catch (err) {
        console.error("[the-grid] tracks fetch failed", err);
      } finally {
        if (alive) setTracksLoading(false);
      }
    })();

    (async () => {
      try {
        const { data } = await supabase
          .from("blacklist_ranks")
          .select("rank_position, profile_id, profiles ( username ), tracks ( name )")
          .order("rank_position", { ascending: true })
          .limit(15);

        const rows = (data ?? []) as unknown as Array<{
          rank_position: number;
          profile_id: string | null;
          profiles: { username: string | null } | null;
          tracks: { name: string | null } | null;
        }>;

        const profileIds = rows.map((r) => r.profile_id).filter((x): x is string => !!x);
        const bestByProfile = new Map<string, number>();
        if (profileIds.length > 0) {
          const { data: lapData } = await supabase
            .from("lap_records")
            .select("profile_id, lap_time_seconds")
            .in("profile_id", profileIds);
          (lapData ?? []).forEach((r: { profile_id: string | null; lap_time_seconds: number | null }) => {
            if (!r.profile_id || r.lap_time_seconds == null) return;
            const cur = bestByProfile.get(r.profile_id);
            if (cur == null || r.lap_time_seconds < cur) bestByProfile.set(r.profile_id, r.lap_time_seconds);
          });
        }

        const mapped: BlacklistRow[] = rows.map((r, idx) => ({
          id: r.profile_id ? shortDriverId(r.profile_id, idx + 1) : `#${String(idx + 1).padStart(2, "0")}--`,
          name: (r.profiles?.username ?? "UNREGISTERED").toUpperCase(),
          track: (r.tracks?.name ?? "UNASSIGNED").toUpperCase(),
          lap: formatLap(r.profile_id ? bestByProfile.get(r.profile_id) : undefined),
          status: r.rank_position <= 5 ? "ELITE" : "RISING",
        }));
        if (alive) setBlacklist(mapped);
      } catch (err) {
        console.error("[the-grid] blacklist fetch failed", err);
      } finally {
        if (alive) setBlacklistLoading(false);
      }
    })();

    return () => {
      alive = false;
    };
  }, []);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Nav />

      {/* 1. HERO ------------------------------------------------------------- */}
      <section className="relative min-h-[100svh] w-full overflow-hidden flex flex-col">
        <img
          src={heroPit}
          alt="Premium racing kart staged in a dim misty pit lane"
          width={1920}
          height={1280}
          className="absolute inset-0 w-full h-full object-cover opacity-70"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-background/60 via-background/30 to-background" />

        <div className="relative z-10 flex-1 flex flex-col">
          <div className="flex-1" />
          <div className="px-8 md:px-16 lg:px-24 pb-16 md:pb-24">
            <div className="mb-10">
              <Eyebrow>THE LEAGUE</Eyebrow>
            </div>
            <h1 className="font-tech uppercase text-[18vw] md:text-[15vw] lg:text-[13vw] leading-[0.85] tracking-[0.02em]">
              THE GRID<span className="text-adrnln">.</span>
            </h1>
            <div className="mt-12 grid md:grid-cols-[1fr_auto] gap-10 items-end">
              <p className="max-w-2xl font-sans text-lg md:text-xl text-white/70 leading-relaxed">
                India's first ranked karting league. Shifting go-karting from amusement
                to a ranked, leveled, competitive ecosystem that keeps drivers coming back.
              </p>
              <div className="font-tech text-[11px] uppercase tracking-[0.4em] text-white/40 md:text-right">
                EST. 2025 — IN/SOUTHEAST ASIA
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. ECOSYSTEM ------------------------------------------------------- */}
      <section className="px-8 md:px-16 lg:px-24 py-32 md:py-48">
        <div className="max-w-[1500px] mx-auto">
          <div className="mb-20 md:mb-32 max-w-3xl">
            <Eyebrow>ECOSYSTEM</Eyebrow>
            <h2 className="font-tech uppercase text-5xl md:text-7xl lg:text-8xl mt-8 leading-[0.95] tracking-tight">
              A ranked world,<br />built on lap times.
            </h2>
          </div>

          {[
            {
              n: "01",
              tag: "OUR STORY",
              title: "From amusement to arena.",
              body:
                "Recreational tracks have been treated as one-time rides for decades. Odios transitions them into true professional arenas — instrumented, ranked, and worth returning to. The Grid is the league layer that turns a lap into a legacy.",
              img: motion,
              flip: false,
            },
            {
              n: "02",
              tag: "LAP TIME & RANKING",
              title: "Real-time leaderboards. Per track.",
              body:
                "The board updates the moment your session ends. Beat your personal best and climb. Rank is per track — every circuit maintains its own competitive hierarchy, because Goa's curves are not Mumbai's straights.",
              img: tire,
              flip: true,
            },
            {
              n: "03",
              tag: "XP & LEVELING",
              title: "Every lap is a promotion.",
              body:
                "Each lap earns XP weighted by lap time. The more you drive, the more you earn — and the higher you level. Each level unlocks new engineering specs, performance features, or access to a faster kart tier.",
              img: cockpit,
              flip: false,
            },
            {
              n: "04",
              tag: "THE BLACKLIST",
              title: "Top 15. Held by duel.",
              body:
                "The fastest fifteen drivers per track form the elite roster — the Blacklist. Any ranked driver can challenge anyone above them. Win the duel and you take their rank. Lose, and the board doesn't move. Holding is harder than climbing.",
              img: chassis,
              flip: true,
            },
          ].map((row) => (
            <article
              key={row.n}
              className="grid md:grid-cols-2 gap-12 md:gap-20 items-center py-20 md:py-28 border-t border-white/10 first:border-t-0"
            >
              <div className={row.flip ? "md:order-2" : ""}>
                <div className="font-tech text-[11px] uppercase tracking-[0.4em] text-white/40 mb-6">
                  <span className="text-adrnln">{row.n}</span> &nbsp;/&nbsp; {row.tag}
                </div>
                <h3 className="font-tech uppercase text-3xl md:text-5xl leading-[1.05] tracking-tight">
                  {row.title}
                </h3>
                <p className="mt-8 font-sans text-base md:text-lg text-white/60 leading-[1.8] max-w-xl">
                  {row.body}
                </p>
              </div>
              <div className={row.flip ? "md:order-1" : ""}>
                <div className="relative aspect-[4/5] md:aspect-[5/6] overflow-hidden bg-card">
                  <img
                    src={row.img}
                    alt={row.title}
                    loading="lazy"
                    width={1600}
                    height={1920}
                    className="absolute inset-0 w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-background/60 to-transparent" />
                  <div className="absolute bottom-4 left-4 font-tech text-[10px] uppercase tracking-[0.35em] text-white/60">
                    PLATE.{row.n}
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* 3. HARDWARE -------------------------------------------------------- */}
      <section className="px-8 md:px-16 lg:px-24 py-32 md:py-48 border-t border-white/10">
        <div className="max-w-[1500px] mx-auto">
          <div className="grid md:grid-cols-[auto_1fr] gap-12 md:gap-24 items-end mb-20">
            <Eyebrow>RAW HARDWARE</Eyebrow>
            <h2 className="font-tech uppercase text-4xl md:text-6xl lg:text-7xl leading-[0.95] tracking-tight max-w-3xl md:justify-self-end md:text-right">
              The machine,<br />stripped to truth.
            </h2>
          </div>

          <div className="relative aspect-[16/9] overflow-hidden bg-card mb-20">
            <img
              src={chassis}
              alt="Top-down studio photo of a raw chromoly racing chassis"
              loading="lazy"
              width={1600}
              height={900}
              className="absolute inset-0 w-full h-full object-cover"
            />
            <div className="absolute top-6 left-6 font-tech text-[10px] uppercase tracking-[0.4em] text-white/60">
              CHASSIS / CHROMOLY 4130 / 1.5KG TUBING
            </div>
            <div className="absolute bottom-6 right-6 font-tech text-[10px] uppercase tracking-[0.4em] text-white/60">
              SPEC.GRID.01
            </div>
          </div>

          <div className="grid md:grid-cols-3 gap-12 md:gap-20">
            {[
              {
                n: "I",
                title: "TELEMETRY",
                body:
                  "Sub-millisecond timing arrays log every apex, sector, and split. Your data, recorded with race-grade precision.",
              },
              {
                n: "II",
                title: "MODERN",
                body:
                  "Next-generation aerodynamic architecture wraps a reinforced safety cell. Tested at speed, built for repetition.",
              },
              {
                n: "III",
                title: "SPORTY",
                body:
                  "Ultra-responsive mechanical steering and aggressive low-rake handling. The kart answers thought, not input.",
              },
            ].map((p) => (
              <div key={p.n} className="pt-8 border-t border-white/15">
                <div className="font-tech text-adrnln text-sm tracking-[0.4em] mb-6">{p.n}</div>
                <h3 className="font-tech uppercase text-2xl md:text-3xl tracking-tight">
                  {p.title}
                </h3>
                <p className="mt-6 font-sans text-white/55 leading-[1.8]">{p.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. CIRCUITS -------------------------------------------------------- */}
      <section className="px-8 md:px-16 lg:px-24 py-32 md:py-48 border-t border-white/10">
        <div className="max-w-[1500px] mx-auto">
          <div className="mb-20 max-w-3xl">
            <Eyebrow>CIRCUITS</Eyebrow>
            <h2 className="font-tech uppercase text-5xl md:text-7xl lg:text-8xl mt-8 leading-[0.95] tracking-tight">
              Six circuits.<br />One league.
            </h2>
          </div>

          <Rule />
          {tracksLoading ? (
            <div className="py-16 font-tech text-[11px] uppercase tracking-[0.4em] text-white/30">
              SYNCING CIRCUIT LEDGER…
            </div>
          ) : tracks.length === 0 ? (
            <div className="py-16 font-tech text-[11px] uppercase tracking-[0.4em] text-white/30">
              No circuits online — ledger will populate once tracks are commissioned.
            </div>
          ) : (
            tracks.map((t, i) => (
              <div key={t.id}>
                <div className="grid grid-cols-12 gap-6 py-8 md:py-10 items-baseline group hover:bg-white/[0.02] transition-colors px-2 -mx-2">
                  <div className="col-span-1 font-tech text-white/30 text-sm">
                    {String(i + 1).padStart(2, "0")}
                  </div>
                  <div className="col-span-12 md:col-span-6">
                    <div className="font-tech text-[10px] uppercase tracking-[0.4em] text-white/40">
                      CIRCUIT
                    </div>
                    <div className="font-tech uppercase text-2xl md:text-3xl mt-2 tracking-tight group-hover:text-adrnln transition-colors">
                      {t.name}
                    </div>
                  </div>
                  <div className="col-span-6 md:col-span-3">
                    <div className="font-tech text-[10px] uppercase tracking-[0.35em] text-white/40">
                      LAP RECORD
                    </div>
                    <div className="font-tech text-xl mt-2 tabular-nums">{t.lap}</div>
                  </div>
                  <div className="col-span-6 md:col-span-2 md:text-right">
                    <div className="font-tech text-[10px] uppercase tracking-[0.35em] text-white/40">
                      ACTIVE
                    </div>
                    <div className="font-tech text-xl mt-2 tabular-nums">{t.drivers}</div>
                  </div>
                </div>
                <Rule />
              </div>
            ))
          )}
        </div>
      </section>

      {/* 5. BLACKLIST TOP 15 ------------------------------------------------ */}
      <section className="px-8 md:px-16 lg:px-24 py-32 md:py-48 border-t border-white/10">
        <div className="max-w-[1500px] mx-auto">
          <div className="grid md:grid-cols-[1fr_auto] gap-10 items-end mb-20">
            <div>
              <Eyebrow>THE TOP 15</Eyebrow>
              <h2 className="font-tech uppercase text-5xl md:text-7xl lg:text-8xl mt-8 leading-[0.95] tracking-tight">
                The Blacklist.
              </h2>
            </div>
            <div className="font-tech text-[11px] uppercase tracking-[0.4em] text-white/40">
              LIVE LEDGER — UPDATED PER SESSION
            </div>
          </div>

          <div className="grid grid-cols-12 gap-6 py-4 font-tech text-[10px] uppercase tracking-[0.4em] text-white/35">
            <div className="col-span-1">RANK</div>
            <div className="col-span-3">DRIVER_ID</div>
            <div className="col-span-3">NAME</div>
            <div className="col-span-2">CIRCUIT</div>
            <div className="col-span-2">PR LAP</div>
            <div className="col-span-1 text-right">STATUS</div>
          </div>
          <Rule />
          {blacklistLoading ? (
            <div className="py-16 font-tech text-[11px] uppercase tracking-[0.4em] text-white/30">
              SYNCING TOP 15 LEDGER…
            </div>
          ) : blacklist.length === 0 ? (
            <div className="py-16 font-tech text-[11px] uppercase tracking-[0.4em] text-white/30">
              No elites locked in yet. The board opens with the first ranked session.
            </div>
          ) : (
            blacklist.map((d, i) => (
              <div key={`${d.id}-${i}`}>
                <div className="grid grid-cols-12 gap-6 py-6 items-center hover:bg-white/[0.02] transition-colors px-2 -mx-2">
                  <div className="col-span-1 font-tech text-2xl tabular-nums">
                    {String(i + 1).padStart(2, "0")}
                  </div>
                  <div className="col-span-3 font-tech text-base text-white/80 tabular-nums">
                    {d.id}
                  </div>
                  <div className="col-span-3 font-sans uppercase tracking-wide">{d.name}</div>
                  <div className="col-span-2 font-tech text-[11px] uppercase tracking-[0.3em] text-white/55">
                    {d.track}
                  </div>
                  <div className="col-span-2 font-tech text-lg tabular-nums">{d.lap}</div>
                  <div className="col-span-1 flex justify-end">
                    <span
                      className={`font-tech text-[10px] uppercase tracking-[0.3em] px-2.5 py-1 ${
                        d.status === "ELITE"
                          ? "bg-adrnln text-adrnln-foreground"
                          : "border border-white/20 text-white/60"
                      }`}
                    >
                      {d.status}
                    </span>
                  </div>
                </div>
                <Rule />
              </div>
            ))
          )}
        </div>
      </section>

      {/* 6. JOIN ------------------------------------------------------------ */}
      <section className="px-8 md:px-16 lg:px-24 py-32 md:py-48 border-t border-white/10">
        <div className="max-w-[1500px] mx-auto">
          <div className="relative overflow-hidden">
            <div
              className="absolute inset-0"
              style={{
                background:
                  "radial-gradient(120% 80% at 50% 100%, oklch(0.62 0.245 27.5 / 0.18), transparent 60%), linear-gradient(180deg, oklch(0.06 0 0), oklch(0 0 0))",
              }}
            />
            <div className="relative px-8 md:px-20 py-24 md:py-40 text-center">
              <Eyebrow>ACCESS</Eyebrow>
              <h2 className="font-tech uppercase text-5xl md:text-7xl lg:text-8xl mt-10 leading-[0.95] tracking-tight">
                Join the grid.
              </h2>
              <p className="mt-10 max-w-2xl mx-auto font-sans text-lg text-white/60 leading-relaxed">
                Claim your driver ID. Begin logging laps. Climb a real leaderboard
                against real drivers across India.
              </p>
              <div className="mt-16">
                <Link
                  to="/racer-portal"
                  className="group inline-flex items-center gap-6 px-12 py-5 bg-adrnln text-adrnln-foreground font-tech uppercase tracking-[0.4em] text-sm transition-colors hover:bg-white hover:text-background"
                >
                  ENTER RACER PORTAL
                  <span className="inline-block w-8 h-px bg-current" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 7. EVENTS + PARTNER ------------------------------------------------ */}
      <section className="px-8 md:px-16 lg:px-24 py-32 md:py-48 border-t border-white/10">
        <div className="max-w-[1500px] mx-auto">
          <div className="mb-20">
            <Eyebrow>GLOBAL TIES</Eyebrow>
            <h2 className="font-tech uppercase text-4xl md:text-6xl lg:text-7xl mt-8 leading-[0.95] tracking-tight">
              Upcoming events.
            </h2>
          </div>

          <div className="overflow-x-auto -mx-2 pb-4">
            <div className="flex gap-6 min-w-max px-2">
              {EVENTS.map((e) => (
                <div
                  key={e.title}
                  className="w-[300px] md:w-[340px] shrink-0 border border-white/10 p-8 hover:border-adrnln transition-colors"
                >
                  <div className="font-tech text-[10px] uppercase tracking-[0.4em] text-adrnln">
                    {e.round}
                  </div>
                  <div className="font-tech text-4xl mt-4 tabular-nums">{e.date}</div>
                  <div className="font-tech uppercase text-xl mt-8 tracking-tight">{e.title}</div>
                  <div className="font-sans text-white/50 text-sm mt-2">{e.city}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-40 grid md:grid-cols-2 gap-16 md:gap-24 items-start">
            <div>
              <Eyebrow>BECOME A PARTNER</Eyebrow>
              <h3 className="font-tech uppercase text-4xl md:text-5xl mt-8 leading-[0.95] tracking-tight">
                For operators<br />& track owners.
              </h3>
              <p className="mt-8 font-sans text-white/60 leading-[1.8] max-w-lg">
                Integrate the Odios hardware ecosystem into your venue. Telemetry,
                ranking, XP, and league access — wired into your existing circuit
                without disrupting operations.
              </p>
            </div>

            <form
              className="space-y-8"
              onSubmit={(e) => {
                e.preventDefault();
              }}
            >
              {[
                { label: "VENUE / COMPANY", name: "company" },
                { label: "FULL NAME", name: "name" },
                { label: "EMAIL", name: "email", type: "email" },
                { label: "CITY", name: "city" },
              ].map((f) => (
                <div key={f.name}>
                  <label
                    htmlFor={f.name}
                    className="font-tech text-[10px] uppercase tracking-[0.4em] text-white/40"
                  >
                    {f.label}
                  </label>
                  <input
                    id={f.name}
                    name={f.name}
                    type={f.type ?? "text"}
                    className="mt-3 w-full bg-transparent border-b border-white/15 py-3 font-sans text-lg text-white focus:outline-none focus:border-adrnln transition-colors"
                  />
                </div>
              ))}
              <div>
                <label
                  htmlFor="notes"
                  className="font-tech text-[10px] uppercase tracking-[0.4em] text-white/40"
                >
                  PROJECT NOTES
                </label>
                <textarea
                  id="notes"
                  name="notes"
                  rows={3}
                  className="mt-3 w-full bg-transparent border-b border-white/15 py-3 font-sans text-lg text-white focus:outline-none focus:border-adrnln transition-colors resize-none"
                />
              </div>
              <button
                type="submit"
                className="mt-6 inline-flex items-center gap-6 px-10 py-4 border border-white/30 text-white font-tech uppercase tracking-[0.4em] text-xs hover:bg-adrnln hover:border-adrnln hover:text-adrnln-foreground transition-colors"
              >
                TRANSMIT INQUIRY
                <span className="inline-block w-6 h-px bg-current" />
              </button>
            </form>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
