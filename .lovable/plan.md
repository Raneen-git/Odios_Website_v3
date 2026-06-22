## New Route: `/the-grid` — Track Operational Directive

A standalone, data-dense "tactical terminal" page for THE GRID's arena rules, blacklist, and penalty matrix. Independent layout from the marketing homepage but uses existing global tokens (`adrnln`, `font-dot`, `font-tech`, `font-sans`, `.glass`, `.grid-bg`, `.dot-grid`, `.hover-lift`, `.text-glow-adrnln`, `.scanlines`).

### Files

- **New:** `src/routes/the-grid.tsx` — single route file, all sections inline (or split into `src/components/site/grid/*` if it grows past ~400 lines). Registers `createFileRoute("/the-grid")` with full `head()` metadata (title, description, og:title, og:description).
- **New:** `src/components/site/grid/` — small presentational pieces only if needed (`StatusTicker`, `RuleCard`, `BlacklistTable`, `PenaltyMatrix`, `AppealToggle`).
- **No edits** to `__root.tsx`, `Nav.tsx`, existing routes, or styling tokens. Nav linking to the new page is out of scope unless you want it added (ask if so).
- No backend, no Supabase calls — all content is static mock data defined at the top of the route file.

### Page Structure

1. **Terminal Header Bar**
   - Sticky-feel top strip: `SYS / THE GRID // TRACK OPERATIONAL DIRECTIVE` on the left; live-feel status pills on the right (`TRACK STATUS: HOT`, `COMPLIANCE ENGINE: ACTIVE`, `MARSHALS ONLINE: 04`, `UTC ##:##:##` ticking via `useEffect`).
   - Adrenaline-red pulsing dot (reuse the `animate-ping` pattern from `TheGrid.tsx`).
   - Sits over a `.grid-bg` backdrop with `.scanlines` overlay at low opacity.

2. **Directive Overview Block**
   - Large `font-sans` H1 "TRACK OPERATIONAL DIRECTIVE" with a `font-dot` subtitle `DOC-REV 24.11 // CLASSIFICATION: PUBLIC`.
   - Three-up telemetry stat row (`ACTIVE INFRACTIONS`, `OPEN APPEALS`, `AVG RESPONSE TIME`) in the same border-divided strip style as `TheGrid.tsx` Counter row, so it feels visually familiar.

3. **The 5 Core Arena Rules (Interactive Grid)**
   - Responsive grid: 1 / 2 / 5 columns at sm/md/xl with `.hover-lift` cards.
   - Each card: `REG-0X` index in `font-dot`, short codename (e.g. `ZERO-CONTACT`), heading, 2–3 sentence body, and a micro spec strip (ENFORCEMENT / PENALTY-TIER / SENSOR).
   - HUD corner brackets that fade in on hover (reuse the bracket pattern from `TheGrid.tsx`).
   - Rules: Absolute Zero Contact, Marshal Command Compliance, Pit Lane Velocity Limit, Helmet & Restraint Protocol, Track-Limit Discipline.

4. **The Blacklist / Marshal Ban Log (Tactical Data Table)**
   - Section header with `LIVE FEED` adrenaline-glow indicator.
   - Custom-styled table (not shadcn `Table` — built directly for the tactical look): columns `DRIVER_ID`, `INFRACTION_CODE`, `INCIDENT`, `SEVERITY`, `STATUS`, `LOGGED`.
   - 8–12 mock rows. Severity rendered as glowing badges (CRITICAL = `bg-adrnln text-adrnln-foreground glow-adrnln`, HIGH = outlined adrnln, MED = muted). Status pills similar.
   - Row hover: subtle adrnln left-border accent + bg shift, monospace cells in `font-dot`.
   - "Auto-refreshing" affordance: a `font-dot` timestamp at the bottom that ticks every second to feel live (no real network calls).

5. **Penalty Matrix & Incident Reporting**
   - Two-column block. Left: escalation matrix as a connected horizontal flow `WARNING → POWER DE-RATE → PIT HOLD → GRID EJECTION → SEASON BAN`, each step a numbered tile with severity color ramp toward adrnln.
   - Right: "File Incident Appeal / Report" panel — a beefy cockpit-style toggle switch (custom div, not shadcn `Switch`, styled like a guarded missile toggle with a red safety cover frame) plus a primary `bg-adrnln` button `TRANSMIT REPORT` (decorative — no submit handler beyond a toast or visual flash). Small `font-dot` legal print below: "ALL APPEALS REVIEWED WITHIN 72H · MARSHAL DECISIONS FINAL".

6. **Footer Strip**
   - `font-dot` rail: `// END OF DIRECTIVE — DOC HASH 0x##### — REV 24.11 — RACE CONTROL`.

### Technical Notes

- Pure client-rendered. No loaders, no server functions, no data fetching.
- Time/ticker updates use `useEffect` + `setInterval`, cleaned up on unmount; gated so they only start client-side (avoids SSR hydration mismatch).
- All colors via tokens — no hardcoded hex outside the existing `#FF0055` already used in `TheGrid.tsx` (we'll prefer `var(--color-adrnln)` / `text-adrnln` consistently).
- Page has no `<Nav />` or `<Footer />` from `site/` — it owns its own chrome to keep the "tactical terminal" feel independent. Confirm if you instead want it wrapped in the standard site shell.

### Open Question

The brief mentions `/the-grid` OR `/the-grid-rules`. I'll use `/the-grid` unless you say otherwise. Also: should this page be linked from the main `Nav.tsx`, or stay an unlisted/internal-feeling URL?
