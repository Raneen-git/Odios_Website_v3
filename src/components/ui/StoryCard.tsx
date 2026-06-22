import React, { forwardRef } from 'react';

interface StoryCardProps {
  driverStats: any;
  latestLap: any;
  currentRankTitle: string;
}

const ADRNLN = '#ff2a2a';

const mono: React.CSSProperties = { fontFamily: "'Share Tech Mono', monospace", fontVariantNumeric: 'tabular-nums' };
const display: React.CSSProperties = { fontFamily: "'Space Grotesk', sans-serif" };

const StoryCard = forwardRef<HTMLDivElement, StoryCardProps>(
  ({ driverStats, latestLap, currentRankTitle }, ref) => {
    const callsign = (driverStats?.username || 'UNKNOWN').toUpperCase();
    const lapStr = latestLap ? latestLap.lap_time_seconds.toFixed(3) : '--.---';

    const rows = [
      { label: 'PILOT', value: callsign, icon: '→' },
      { label: 'FASTEST LAP', value: `${lapStr}s`, icon: '↗' },
      { label: 'CLASS', value: currentRankTitle, icon: '←' },
      { label: 'STAGE', value: `LEVEL ${driverStats?.current_level ?? '--'}`, icon: '↗' },
      { label: 'CHASSIS', value: `#${String(latestLap?.karts?.kart_number ?? '00').padStart(2, '0')}`, icon: '→' },
    ];

    return (
      <div
        ref={ref}
        style={{
          width: '1080px',
          height: '1920px',
          position: 'relative',
          background: 'transparent', // Transparent base for the Instagram sticker drop
          padding: '120px 60px',
          boxSizing: 'border-box',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
        }}
      >
        <div style={{ 
          display: 'flex', 
          flexDirection: 'column', 
          gap: '12px', 
          filter: 'drop-shadow(0 20px 40px rgba(0,0,0,0.6))' 
        }}>
          
          {/* HEADER BLOCK (Untouched exactly as you requested) */}
          <div style={{
            background: ADRNLN,
            borderRadius: '40px 40px 0 0',
            padding: '60px',
            color: '#000',
            display: 'flex',
            justifyContent: 'space-between',
            boxShadow: 'inset 0 4px 15px rgba(255,255,255,0.3)'
          }}>
            <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <div>
                <div style={{ ...display, fontSize: 50, fontWeight: 700, lineHeight: 1, textTransform: 'uppercase' }}>ODIOS RACING</div>
                <div style={{ ...display, fontSize: 50, fontWeight: 700, lineHeight: 1, textTransform: 'uppercase' }}>TELEMETRY</div>
                <div style={{ 
                  ...mono, 
                  background: '#000', 
                  color: ADRNLN, 
                  padding: '8px 24px', 
                  display: 'inline-block', 
                  marginTop: '24px',
                  fontSize: '30px',
                  borderRadius: '12px',
                  letterSpacing: '2px'
                }}>
                  LIVE-DATA
                </div>
              </div>
              <div style={{ ...mono, marginTop: '100px', fontSize: '24px', textTransform: 'uppercase', fontWeight: 600 }}>
                ENGINEERED VIA NIT CALICUT<br/>
                ODIOS HARDWARE © 2026
              </div>
            </div>
            
            <div style={{ 
              ...display, 
              fontSize: '280px', 
              fontWeight: 900, 
              lineHeight: 0.75, 
              letterSpacing: '-15px', 
              marginRight: '-20px', 
              overflow: 'hidden' 
            }}>
              OX
            </div>
          </div>

          {/* ROWS SECTION (LCD Digital Clock Style: Mono font, pure black, no glow) */}
          {rows.map((row, i) => (
            <div key={i} style={{
              background: 'rgba(245, 245, 245, 0.95)',
              backdropFilter: 'blur(20px)',
              padding: '45px 60px',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              color: '#000000', // Pure black
              borderRadius: i === rows.length - 1 ? '0 0 40px 40px' : '0'
            }}>
              <div style={{ 
                ...mono, // Switched to monospace for the clock aesthetic
                fontSize: 60, 
                fontWeight: 700, 
                textTransform: 'uppercase', 
                letterSpacing: '-2px',
                color: '#000000',
                textShadow: 'none' // Zero glow
              }}>
                {row.label}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '40px' }}>
                <div style={{ 
                  ...mono, 
                  // Make the fastest lap time slightly larger to pop out like a stopwatch
                  fontSize: row.label === 'FASTEST LAP' ? 100 : 80, 
                  fontWeight: 900, 
                  letterSpacing: '-4px',
                  color: '#000000', // Pure black
                  textShadow: 'none' // Zero glow
                }}>
                  {row.value}
                </div>
                <div style={{ 
                  ...mono, 
                  fontSize: 75, 
                  fontWeight: 900,
                  color: '#000000',
                  textShadow: 'none'
                }}>
                  {row.icon}
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* FOOTER BADGES (Kept white so they remain visible over random Instagram photos) */}
        <div style={{ 
          display: 'flex', 
          gap: '20px', 
          marginTop: '40px', 
          alignItems: 'center', 
          color: '#fff', 
          textShadow: '0 4px 10px rgba(0,0,0,0.8)' 
        }}>
          <div style={{ ...display, background: '#000', color: '#fff', padding: '15px 30px', borderRadius: '20px', fontSize: '30px', fontWeight: 700 }}>
            OR
          </div>
          <div style={{ ...mono, border: '3px solid #fff', borderRadius: '50%', width: '70px', height: '70px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '30px' }}>
            1
          </div>
          <div style={{ ...mono, border: '3px solid #fff', borderRadius: '50%', width: '70px', height: '70px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '30px' }}>
            ⚡
          </div>
          <div style={{ ...mono, marginLeft: '20px', fontSize: '26px', lineHeight: 1.2 }}>
            <span style={{ fontWeight: 700 }}>ODIOS TELEMETRY CORE</span><br/>
            <span style={{ opacity: 0.8 }}>WWW.ODIOSRACING.COM</span>
          </div>
        </div>

      </div>
    );
  }
);

StoryCard.displayName = 'StoryCard';
export default StoryCard;