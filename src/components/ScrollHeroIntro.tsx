import React, { useEffect } from 'react';
import { motion, animate, useMotionValue, useTransform } from 'framer-motion';
import { ArrowDown, ArrowRight } from 'lucide-react';

interface ScrollHeroIntroProps {
  onSkipToRail: () => void;
  onExploreApparel: () => void;
}

const TEE_IMAGE = '/assets/rail/GGOEGXXX2134-front.png';
// Exact measured center & width of the printed 4-color "Google" wordmark on GGOEGXXX2134-front.png (562 x 760)
const LOGO_CENTER_X_PCT = '49.82%';
const LOGO_CENTER_Y_PCT = '43.36%';
const LOGO_WIDTH_PCT = '24.56%';

// Slow, calm continuous loop duration (seconds)
const LOOP_DURATION_S = 12.5;

export const ScrollHeroIntro: React.FC<ScrollHeroIntroProps> = ({
  onSkipToRail,
  onExploreApparel,
}) => {
  // Single GPU-driven timeline 0 → 1 looping infinitely at a calm, fluid pace
  const p = useMotionValue(0);

  useEffect(() => {
    const controls = animate(p, 1, {
      duration: LOOP_DURATION_S,
      ease: 'linear',
      repeat: Infinity,
      repeatType: 'loop',
    });
    return () => controls.stop();
  }, [p]);

  // ── PHASE 1 (0.00 – 0.25): Four floating, pulsing Google dots ──────────────
  const dotsOpacity = useTransform(p, [0, 0.05, 0.22, 0.30, 0.94, 1], [0, 1, 1, 0, 0, 0]);
  const dotsRotate = useTransform(p, [0.18, 0.31], [0, 200]);
  const dotsScale = useTransform(p, [0, 0.06, 0.20, 0.30], [0.82, 1, 1, 0.36]);

  const d1Y = useTransform(p, [0.02, 0.07, 0.13, 0.19, 0.24, 0.30], [0, -16, 6, -12, 0, -18]);
  const d2Y = useTransform(p, [0.02, 0.08, 0.14, 0.20, 0.24, 0.30], [0, 8, -18, 6, -4, 14]);
  const d3Y = useTransform(p, [0.02, 0.07, 0.13, 0.19, 0.24, 0.30], [0, -6, 10, -18, 4, 18]);
  const d4Y = useTransform(p, [0.02, 0.08, 0.14, 0.20, 0.24, 0.30], [0, 12, -8, 10, -12, -14]);

  const d1SY = useTransform(p, [0.02, 0.07, 0.13, 0.19, 0.24], [1, 1.48, 0.92, 1.24, 1]);
  const d2SY = useTransform(p, [0.02, 0.08, 0.14, 0.20, 0.24], [1, 0.94, 1.52, 0.96, 1]);
  const d3SY = useTransform(p, [0.02, 0.07, 0.13, 0.19, 0.24], [1, 1.15, 0.92, 1.48, 1]);
  const d4SY = useTransform(p, [0.02, 0.08, 0.14, 0.20, 0.24], [1, 1.4, 0.95, 1.18, 1]);

  const d1X = useTransform(p, [0, 0.20, 0.30], [-60, -60, 0]);
  const d2X = useTransform(p, [0, 0.20, 0.30], [-20, -20, 0]);
  const d3X = useTransform(p, [0, 0.20, 0.30], [20, 20, 0]);
  const d4X = useTransform(p, [0, 0.20, 0.30], [60, 60, 0]);

  // ── PHASE 2 (0.24 – 0.44): Swirl & morph into bold 4-color G emblem ─────────
  const gOpacity = useTransform(p, [0.23, 0.31, 0.42, 0.49], [0, 1, 1, 0]);
  const gScale = useTransform(p, [0.23, 0.35, 0.42, 0.49], [0.35, 1.06, 1, 0.9]);
  const gRotate = useTransform(p, [0.23, 0.37], [-145, 0]);
  const gShiftX = useTransform(p, [0.38, 0.49], [0, -78]);

  // ── PHASE 3 (0.44 – 0.62): Expand into full 4-color Google wordmark ─────────
  // Generous negative vertical/horizontal insets ensure the lowercase 'g' descender NEVER clips
  const wordmarkOpacity = useTransform(p, [0.43, 0.50, 0.72, 0.79], [0, 1, 1, 0]);
  const wordmarkClip = useTransform(
    p,
    [0.43, 0.58],
    ['inset(-30% 72% -35% -15%)', 'inset(-30% -15% -35% -15%)']
  );
  const wordmarkScale = useTransform(p, [0.43, 0.58, 0.74], [2.4, 2.5, 1]);
  const wordmarkY = useTransform(p, [0.43, 0.58, 0.74], [14, 14, 0]);

  // ── PHASE 4 (0.68 – 0.96): White Google Eco Tee gently reveals & breathes ───
  // Tee fades in right as the flying wordmark finishes settling onto the chest so no double logo flashes
  const teeOpacity = useTransform(p, [0.68, 0.79, 0.91, 0.97], [0, 1, 1, 0]);
  const teeScale = useTransform(p, [0.68, 0.80, 0.91, 0.97], [0.95, 1, 1.015, 0.97]);
  const teeY = useTransform(p, [0.68, 0.80, 0.91, 0.97], [20, 0, -4, 14]);

  return (
    <section
      aria-label="Google Merch Hero"
      className="relative w-full bg-white overflow-hidden"
    >
      {/* Ultra-soft ambient Google 4-color wash that fades completely into pure white at bottom edge */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
        style={{
          WebkitMaskImage:
            'linear-gradient(180deg, rgba(0,0,0,1) 0%, rgba(0,0,0,0.9) 62%, rgba(0,0,0,0) 100%)',
          maskImage:
            'linear-gradient(180deg, rgba(0,0,0,1) 0%, rgba(0,0,0,0.9) 62%, rgba(0,0,0,0) 100%)',
        }}
      >
        <div className="absolute top-[10%] left-[8%] w-[34vw] h-[34vw] max-w-[420px] max-h-[420px] rounded-full bg-[#4285F4]/[0.055] blur-[90px]" />
        <div className="absolute top-[14%] right-[10%] w-[34vw] h-[34vw] max-w-[420px] max-h-[420px] rounded-full bg-[#EA4335]/[0.045] blur-[90px]" />
        <div className="absolute top-[34%] left-[28%] w-[30vw] h-[30vw] max-w-[380px] max-h-[380px] rounded-full bg-[#FBBC05]/[0.045] blur-[90px]" />
        <div className="absolute top-[30%] right-[24%] w-[32vw] h-[32vw] max-w-[400px] max-h-[400px] rounded-full bg-[#34A853]/[0.045] blur-[90px]" />
      </div>

      {/* Seamless 2-column gallery layout on desktop, clean vertical stack on mobile */}
      <div className="relative z-10 w-full max-w-[1360px] mx-auto px-6 sm:px-10 lg:px-16 py-10 sm:py-12 lg:py-10 min-h-[calc(100svh-70px)] max-h-[820px] grid grid-cols-1 lg:grid-cols-12 items-center gap-6 lg:gap-10">
        {/* LEFT COLUMN: Always-visible crisp headline, subline & CTAs */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          className="lg:col-span-5 order-2 lg:order-1 text-center lg:text-left"
        >
          <div className="inline-flex items-center justify-center lg:justify-start gap-2 text-[11px] font-medium tracking-[0.2em] uppercase text-neutral-500">
            <span className="inline-flex items-center gap-1" aria-hidden="true">
              <span className="w-1.5 h-1.5 rounded-full bg-[#4285F4]" />
              <span className="w-1.5 h-1.5 rounded-full bg-[#EA4335]" />
              <span className="w-1.5 h-1.5 rounded-full bg-[#FBBC05]" />
              <span className="w-1.5 h-1.5 rounded-full bg-[#34A853]" />
            </span>
            <span>Google Merch &middot; 36 Pieces</span>
          </div>

          <h1 className="font-serif-editorial mt-3.5 text-[clamp(2.35rem,4.7vw,3.95rem)] font-medium tracking-[-0.025em] leading-[1.06] text-[#141414] text-balance">
            Made for everyday.
          </h1>

          <p className="mt-3.5 text-[14.5px] sm:text-[15.5px] leading-[1.65] text-neutral-600 max-w-[38ch] mx-auto lg:mx-0">
            Official Google apparel — clean silhouettes, organic cotton, and effortless fit.
          </p>

          <div className="mt-7 flex flex-wrap items-center justify-center lg:justify-start gap-3">
            <button
              type="button"
              onClick={onExploreApparel}
              className="inline-flex items-center gap-2 h-11 sm:h-12 px-7 rounded-full bg-[#111111] hover:bg-neutral-800 active:scale-[0.98] text-white text-[13.5px] font-medium shadow-[0_10px_24px_-12px_rgba(17,17,17,0.42)] transition-all cursor-pointer"
            >
              <span>Explore Apparel</span>
              <ArrowRight className="w-4 h-4" strokeWidth={1.85} />
            </button>
            <button
              type="button"
              onClick={onSkipToRail}
              className="inline-flex items-center gap-1.5 h-11 sm:h-12 px-5 rounded-full border border-neutral-200 bg-white hover:border-neutral-400 text-[13.5px] font-medium text-[#111111] transition-colors cursor-pointer"
            >
              <span>Browse the rail</span>
              <ArrowDown className="w-3.5 h-3.5" strokeWidth={1.85} />
            </button>
          </div>
        </motion.div>

        {/* RIGHT COLUMN: Locked coordinate stage for Dots → G → Google Wordmark → Eco Tee White */}
        <div className="lg:col-span-7 order-1 lg:order-2 flex items-center justify-center">
          <div className="relative h-[44vh] sm:h-[56vh] lg:h-[70vh] max-h-[580px] aspect-[562/760] flex items-center justify-center">
            {/* Soft white-compatible studio tee (zero ugly patch, blends straight into white canvas) */}
            <motion.div
              style={{ opacity: teeOpacity, scale: teeScale, y: teeY }}
              className="absolute inset-0 flex items-center justify-center will-change-transform"
            >
              <div
                aria-hidden="true"
                className="absolute bottom-1 inset-x-[18%] h-6 rounded-full bg-black/[0.06] blur-xl"
              />
              <img
                src={TEE_IMAGE}
                alt="Google Eco Tee White"
                draggable={false}
                className="w-full h-full object-contain select-none garment-cutout-light"
              />
            </motion.div>

            {/* Phase 1: Four Bouncing Google Dots — static center wrapper + inner GPU motion */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 z-10 flex items-center justify-center"
              style={{ left: LOGO_CENTER_X_PCT, top: LOGO_CENTER_Y_PCT }}
            >
              <motion.div
                style={{
                  opacity: dotsOpacity,
                  rotate: dotsRotate,
                  scale: dotsScale,
                }}
              >
                <svg
                  width="260"
                  height="140"
                  viewBox="-120 -70 240 140"
                  className="overflow-visible w-[200px] sm:w-[250px] lg:w-[270px] h-auto"
                >
                  <motion.circle cx="0" cy="0" r="11" fill="#4285F4" style={{ x: d1X, y: d1Y, scaleY: d1SY }} />
                  <motion.circle cx="0" cy="0" r="11" fill="#EA4335" style={{ x: d2X, y: d2Y, scaleY: d2SY }} />
                  <motion.circle cx="0" cy="0" r="11" fill="#FBBC05" style={{ x: d3X, y: d3Y, scaleY: d3SY }} />
                  <motion.circle cx="0" cy="0" r="11" fill="#34A853" style={{ x: d4X, y: d4Y, scaleY: d4SY }} />
                </svg>
              </motion.div>
            </div>

            {/* Phase 2: Bold 4-Color Google G Emblem */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 z-20 flex items-center justify-center"
              style={{ left: LOGO_CENTER_X_PCT, top: LOGO_CENTER_Y_PCT }}
            >
              <motion.div
                style={{
                  opacity: gOpacity,
                  scale: gScale,
                  rotate: gRotate,
                  x: gShiftX,
                }}
              >
                <svg
                  width="108"
                  height="108"
                  viewBox="0 0 100 100"
                  className="w-[82px] h-[82px] sm:w-[100px] sm:h-[100px] lg:w-[112px] lg:h-[112px]"
                >
                  <defs>
                    <clipPath id="hero-loop-g-clip">
                      <circle cx="50" cy="50" r="45" />
                    </clipPath>
                  </defs>
                  <g clipPath="url(#hero-loop-g-clip)">
                    <path d="M 24.54 24.54 A 36 36 0 0 1 78.37 27.84" fill="none" stroke="#EA4335" strokeWidth="19" />
                    <path d="M 23.25 74.09 A 36 36 0 0 1 24.54 24.54" fill="none" stroke="#FBBC05" strokeWidth="19" />
                    <path d="M 76.33 74.55 A 36 36 0 0 1 23.25 74.09" fill="none" stroke="#34A853" strokeWidth="19" />
                    <path d="M 85.98 48.74 A 36 36 0 0 1 75.46 75.46" fill="none" stroke="#4285F4" strokeWidth="19" />
                    <rect x="50" y="41" width="46" height="18" fill="#4285F4" />
                  </g>
                </svg>
              </motion.div>
            </div>

            {/* Phase 3 & 4: Full 4-Color Google Wordmark — locked dead-center onto exact chest print */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 z-20 flex items-center justify-center"
              style={{
                left: LOGO_CENTER_X_PCT,
                top: LOGO_CENTER_Y_PCT,
                width: LOGO_WIDTH_PCT,
              }}
            >
              <motion.div
                style={{
                  opacity: wordmarkOpacity,
                  scale: wordmarkScale,
                  y: wordmarkY,
                  clipPath: wordmarkClip,
                }}
                className="w-full will-change-transform flex items-center justify-center origin-center"
              >
                <svg
                  viewBox="0 0 240 110"
                  className="w-full h-auto overflow-visible"
                  style={{ overflow: 'visible' }}
                >
                  <text
                    x="120"
                    y="51"
                    textAnchor="middle"
                    dominantBaseline="central"
                    fontFamily="'Plus Jakarta Sans', 'Inter', sans-serif"
                    fontWeight="600"
                    fontSize="66"
                    letterSpacing="-2.6"
                  >
                    <tspan fill="#4285F4">G</tspan>
                    <tspan fill="#EA4335">o</tspan>
                    <tspan fill="#FBBC05">o</tspan>
                    <tspan fill="#4285F4">g</tspan>
                    <tspan fill="#34A853">l</tspan>
                    <tspan fill="#EA4335">e</tspan>
                  </text>
                </svg>
              </motion.div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
