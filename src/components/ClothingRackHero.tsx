import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Product, formatPrice } from '../data/products';

interface ClothingRackHeroProps {
  products: Product[];
  searchQuery: string;
  liftedProductId: string | null;
  onSelectProduct: (product: Product) => void;
  onShopEdit: () => void;
}

// Crisp physical hanger-turn pivot spring
const HANGER_TURN_SPRING = {
  type: 'spring' as const,
  stiffness: 230,
  damping: 25,
  mass: 0.85,
};

const RAIL_EDGE_Y = 18;

interface RailLayout {
  restPositions: number[];
  positions: number[];
  sideWidths: number[];
  effSideHookXs: number[];
  garmentH: number;
  garmentGap: number;
  restSpan: number;
  edgePad: number;
  maxPan: number;
  arcSag: number;
  stageInnerH: number;
  isCompact: boolean;
}

interface GarmentPhysics {
  posX: number;
  posVel: number;
  prevScreenX: number;
  prevVx: number;
  angle: number;
  vel: number;
  tagAngle: number;
  tagVel: number;
  enterOffset: number;
  visible: boolean;
}

/** Compute vertical rod centerline drop along the smooth quadratic arch at screenX (relative to center) */
function getArcDropY(screenX: number, containerW: number, arcSag: number): number {
  const halfW = Math.max(1, containerW * 0.5);
  const u = Math.max(-1.12, Math.min(1.12, screenX / halfW));
  return arcSag * (1 - u * u);
}

/**
 * Curved showroom rail layout for natural-proportion garments:
 * - Uniform 3/4 right-facing angle across every piece on the rail.
 * - True visual gap-aware spacing: every neighboring pair keeps the exact same generous
 *   clean white breathing gap regardless of shirt vs jacket width.
 * - Gentle downward parabolic arch (highest at left/right wall mounts, lowest in center).
 * - Hover opens a generous white showcase bay around the turned front-facing garment while
 *   keeping every hook glued precisely along the curved steel rod.
 */
function computeCurvedRailLayout(
  products: Product[],
  containerW: number,
  containerH: number,
  hoveredIdx: number | null
): RailLayout {
  const count = products.length;
  const isCompact = containerW < 820;

  const arcSag = isCompact
    ? Math.max(20, Math.min(28, Math.round(containerW * 0.048)))
    : Math.max(40, Math.min(58, Math.round(containerW * 0.039)));

  const maxByHeight = Math.max(255, Math.min(378, containerH - arcSag - 38));
  const maxByWidth = isCompact ? 278 : Math.min(385, containerW * 0.28);
  const garmentH = Math.round(Math.max(235, Math.min(maxByHeight, maxByWidth)));

  const garmentGap = isCompact
    ? Math.max(18, Math.round(garmentH * 0.075))
    : Math.max(26, Math.min(38, Math.round(garmentH * 0.095)));

  const sideWidths = products.map((p) => garmentH * p.sideMeta.aspectRatio);
  const effSideHookXs = products.map((p) =>
    p.sideFlipX ? 1 - p.sideMeta.hookX : p.sideMeta.hookX
  );

  const rawX: number[] = [];
  for (let i = 0; i < count; i++) {
    if (i === 0) {
      rawX.push(0);
    } else {
      const prevRight = sideWidths[i - 1] * (1 - effSideHookXs[i - 1]);
      const currLeft = sideWidths[i] * effSideHookXs[i];
      rawX.push(rawX[i - 1] + prevRight + garmentGap + currLeft);
    }
  }

  const firstLeftEdge = count > 0 ? rawX[0] - sideWidths[0] * effSideHookXs[0] : 0;
  const lastRightEdge =
    count > 0
      ? rawX[count - 1] + sideWidths[count - 1] * (1 - effSideHookXs[count - 1])
      : 0;
  const totalVisualSpan = lastRightEdge - firstLeftEdge;
  const centerOffset = (firstLeftEdge + lastRightEdge) * 0.5;

  const restPositions = rawX.map((x) => x - centerOffset);

  const edgePad = isCompact ? 34 : Math.max(64, Math.min(96, containerW * 0.055));
  const totalTrackNeeded = totalVisualSpan + edgePad * 2;
  const maxPan = totalTrackNeeded > containerW ? (totalTrackNeeded - containerW) / 2 : 0;

  let positions = [...restPositions];

  if (hoveredIdx !== null && products[hoveredIdx]) {
    const active = products[hoveredIdx];
    const activeScale = isCompact ? 1.06 : 1.09;
    const activeFrontW = garmentH * active.frontMeta.aspectRatio * activeScale;
    const activeLeftExtent = activeFrontW * active.frontMeta.hookX;
    const activeRightExtent = activeFrontW * (1 - active.frontMeta.hookX);
    const activeX = restPositions[hoveredIdx];

    const hoverGap = isCompact
      ? Math.max(62, Math.round(containerW * 0.088))
      : Math.max(128, Math.min(196, Math.round(containerW * 0.125)));
    const flankGap = isCompact
      ? Math.max(14, Math.round(garmentGap * 0.72))
      : Math.max(18, Math.round(garmentGap * 0.76));

    positions = [...restPositions];

    for (let i = hoveredIdx - 1; i >= 0; i--) {
      const nextLeftEdge =
        i === hoveredIdx - 1
          ? activeX - activeLeftExtent - hoverGap
          : positions[i + 1] - sideWidths[i + 1] * effSideHookXs[i + 1] - flankGap;
      const maxCenterX = nextLeftEdge - sideWidths[i] * (1 - effSideHookXs[i]);
      positions[i] = Math.min(positions[i], maxCenterX);
    }

    for (let i = hoveredIdx + 1; i < count; i++) {
      const prevRightEdge =
        i === hoveredIdx + 1
          ? activeX + activeRightExtent + hoverGap
          : positions[i - 1] + sideWidths[i - 1] * (1 - effSideHookXs[i - 1]) + flankGap;
      const minCenterX = prevRightEdge + sideWidths[i] * effSideHookXs[i];
      positions[i] = Math.max(positions[i], minCenterX);
    }
  }

  return {
    restPositions,
    positions,
    sideWidths,
    effSideHookXs,
    garmentH,
    garmentGap,
    restSpan: totalVisualSpan,
    edgePad,
    maxPan,
    arcSag,
    stageInnerH: garmentH + arcSag + 26,
    isCompact,
  };
}

export const ClothingRackHero: React.FC<ClothingRackHeroProps> = ({
  products,
  searchQuery,
  liftedProductId,
  onSelectProduct,
  onShopEdit,
}) => {
  const stageRef = useRef<HTMLDivElement>(null);
  const progressBarRef = useRef<HTMLDivElement>(null);
  const thumbRef = useRef<HTMLDivElement>(null);
  const [stageSize, setStageSize] = useState({ width: 1280, height: 420 });
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [isPanning, setIsPanning] = useState(false);

  // Discrete UI-only indicators updated ONLY when thresholds actually flip (zero per-pixel re-renders)
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);
  const [visibleRange, setVisibleRange] = useState(() =>
    `01–${String(Math.min(products.length, 8)).padStart(2, '0')}`
  );
  const lastUiRef = useRef({
    canLeft: false,
    canRight: true,
    range: '',
    lastCheck: 0,
  });

  // Direct 60fps DOM refs (outer positioned strictly on curved rod, pendulum pivoted at hook, tag secondary)
  const garmentOuterRefs = useRef<Array<HTMLDivElement | null>>([]);
  const pendulumRefs = useRef<Array<HTMLDivElement | null>>([]);
  const tagRefs = useRef<Array<HTMLDivElement | null>>([]);

  // Continuous rail camera refs (zero React state updates during drag, wheel, momentum, or scrub!)
  const hasInitPanRef = useRef(false);
  const panCurrentRef = useRef(0);
  const panTargetRef = useRef(0);
  const isDraggingRef = useRef(false);
  const physicsRef = useRef<GarmentPhysics[]>([]);
  const wheelSwayCooldownRef = useRef(0);
  const lastBrushXRef = useRef<number | null>(null);
  const lastBrushTimeRef = useRef(0);

  const dragStateRef = useRef<{
    idx: number | null;
    startX: number;
    startPanX: number;
    lastX: number;
    lastTime: number;
    velocity: number;
    moved: boolean;
    pointerId: number;
    captureEl: HTMLElement | null;
  } | null>(null);

  const normalizedQuery = searchQuery.trim().toLowerCase();

  // Eagerly preload all transparent cutout PNGs for instant zero-blink turning
  useEffect(() => {
    products.forEach((p) => {
      const s = new Image();
      s.src = p.sideImage;
      const f = new Image();
      f.src = p.frontImage;
    });
  }, [products]);

  // Measure rail viewport cleanly
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const update = () => {
      setStageSize({
        width: el.clientWidth || 1280,
        height: el.clientHeight || 420,
      });
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const layout = useMemo(
    () =>
      computeCurvedRailLayout(
        products,
        stageSize.width,
        stageSize.height,
        hoveredIdx
      ),
    [products, stageSize.width, stageSize.height, hoveredIdx]
  );

  // Mirror latest reactive values into refs so the single rAF loop never tears down/restarts
  const layoutRef = useRef(layout);
  layoutRef.current = layout;
  const stageWidthRef = useRef(stageSize.width);
  stageWidthRef.current = stageSize.width;
  const productsRef = useRef(products);
  productsRef.current = products;
  const hoveredIdxRef = useRef(hoveredIdx);
  hoveredIdxRef.current = hoveredIdx;

  const clampPan = useCallback((value: number) => {
    const limit = layoutRef.current.maxPan;
    return Math.max(-limit, Math.min(limit, value));
  }, []);

  const thumbWidthPct = useMemo(() => {
    const totalW = layout.restSpan + layout.edgePad * 2;
    if (totalW <= stageSize.width) return 100;
    return Math.max(18, Math.min(68, Math.round((stageSize.width / totalW) * 100)));
  }, [layout.restSpan, layout.edgePad, stageSize.width]);
  const thumbWidthPctRef = useRef(thumbWidthPct);
  thumbWidthPctRef.current = thumbWidthPct;

  // Initialize pan starting cleanly at piece #1 on the left so dragging right reveals the rest
  useEffect(() => {
    if (stageSize.width <= 0) return;
    if (!hasInitPanRef.current && layout.maxPan > 0) {
      hasInitPanRef.current = true;
      panCurrentRef.current = layout.maxPan;
      panTargetRef.current = layout.maxPan;
      setCanScrollLeft(false);
      setCanScrollRight(true);
      lastUiRef.current.canLeft = false;
      lastUiRef.current.canRight = true;
    } else if (hasInitPanRef.current) {
      panTargetRef.current = Math.max(-layout.maxPan, Math.min(layout.maxPan, panTargetRef.current));
      panCurrentRef.current = Math.max(-layout.maxPan, Math.min(layout.maxPan, panCurrentRef.current));
    }
  }, [layout.maxPan, stageSize.width]);

  // Initialize/sync per-garment physics states without resetting existing positions on resize
  useEffect(() => {
    if (physicsRef.current.length !== products.length) {
      const startPan = layout.maxPan > 0 ? layout.maxPan : 0;
      physicsRef.current = products.map((_, i) => {
        const rx = layout.restPositions[i] ?? 0;
        const enterOff = -Math.min(stageSize.width * 0.25, 320) - Math.min(i, 10) * 16;
        return {
          posX: rx,
          posVel: 0,
          prevScreenX: rx + startPan + enterOff,
          prevVx: 0,
          angle: 0,
          vel: 1.8 - i * 0.05,
          tagAngle: 0,
          tagVel: 0,
          enterOffset: enterOff,
          visible: true,
        };
      });
    }
  }, [products, layout.restPositions, layout.maxPan, stageSize.width]);

  // Single unified 60fps rail, hover-parting, frustum-culling & coupled pendulum engine
  // ZERO getBoundingClientRect() reflows, ZERO React re-renders during scroll/drag/glide!
  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let rafId = 0;
    let lastTs = performance.now();
    const startTs = lastTs;

    const tick = (now: number) => {
      const dt = Math.min(0.032, Math.max(0.004, (now - lastTs) / 1000));
      lastTs = now;
      const t = (now - startTs) / 1000;

      const curLayout = layoutRef.current;
      const curProducts = productsRef.current;
      const states = physicsRef.current;
      const containerW = Math.max(320, stageWidthRef.current);
      const halfCull = containerW * 0.5 + 290;
      const halfView = containerW * 0.46;
      const maxPan = curLayout.maxPan;
      const count = Math.min(curProducts.length, states.length);

      // 1) Silky exponential camera glide (instant direct tracking during drag, silky momentum on release/wheel)
      const prevPan = panCurrentRef.current;
      const panRate = isDraggingRef.current ? 32 : 10.5;
      const panAlpha = 1 - Math.exp(-panRate * dt);
      let nextPan = prevPan + (panTargetRef.current - prevPan) * panAlpha;
      if (Math.abs(panTargetRef.current - nextPan) < 0.04) {
        nextPan = panTargetRef.current;
      }
      panCurrentRef.current = nextPan;

      // Update scrub bar thumb directly on GPU (zero React re-render)
      const thumbEl = thumbRef.current;
      if (thumbEl && maxPan > 0) {
        const prog = Math.max(0, Math.min(1, (maxPan - nextPan) / (maxPan * 2)));
        const wPct = thumbWidthPctRef.current;
        const leftPct = prog * (100 - wPct);
        // translateX percentage relative to the thumb width itself:
        thumbEl.style.transform = `translate3d(${(leftPct / Math.max(1, wPct)) * 100}%, 0, 0)`;
      }

      // Track visible item range cleanly without triggering per-frame React state updates
      let firstVis = curProducts.length;
      let lastVis = 1;

      // 2) Update each garment's analytic curved-rail position + coupled damped pendulum physics
      for (let i = 0; i < count; i++) {
        const p = states[i];
        const targetPosX = curLayout.positions[i] ?? 0;

        // Smooth hover-parting spring per garment (eliminates conflicting Framer Motion spring switches)
        if (prefersReduced) {
          p.posX = targetPosX;
          p.posVel = 0;
          p.enterOffset = 0;
        } else {
          const partOmega = hoveredIdxRef.current !== null ? 13.5 : 11.5;
          const partZeta = 0.88;
          const partAcc =
            -partOmega * partOmega * (p.posX - targetPosX) -
            2 * partZeta * partOmega * p.posVel;
          p.posVel += partAcc * dt;
          p.posX += p.posVel * dt;
          if (Math.abs(p.posX - targetPosX) < 0.05 && Math.abs(p.posVel) < 0.2) {
            p.posX = targetPosX;
            p.posVel = 0;
          }

          // One-time entrance glide
          if (Math.abs(p.enterOffset) > 0.2) {
            p.enterOffset *= Math.exp(-6.8 * dt);
          } else {
            p.enterOffset = 0;
          }
        }

        const screenX = p.posX + nextPan + p.enterOffset;

        // Analytic visible-range tracking from resting slots
        const restSX = (curLayout.restPositions[i] ?? 0) + nextPan;
        if (restSX >= -halfView && restSX <= halfView) {
          if (i + 1 < firstVis) firstVis = i + 1;
          if (i + 1 > lastVis) lastVis = i + 1;
        }

        const outerEl = garmentOuterRefs.current[i];
        if (!outerEl) continue;

        // GPU frustum culling: completely skip painting/drop-shadowing offscreen garments (~25 of 36!)
        const inView = Math.abs(screenX) <= halfCull;
        if (inView !== p.visible) {
          p.visible = inView;
          outerEl.style.visibility = inView ? 'visible' : 'hidden';
        }

        // Exact analytic velocity & acceleration (ZERO getBoundingClientRect reflow!)
        const rawVx = (screenX - p.prevScreenX) / dt;
        const vx = p.prevVx * 0.55 + rawVx * 0.45;
        const ax = Math.max(-1900, Math.min(1900, (vx - p.prevVx) / dt));
        p.prevScreenX = screenX;
        p.prevVx = Math.max(-1700, Math.min(1700, vx));

        if (!inView) {
          // Gently decay offscreen pendulum energy so garments re-enter calmly
          p.angle *= 0.92;
          p.vel *= 0.9;
          p.tagAngle *= 0.92;
          p.tagVel *= 0.9;
          continue;
        }

        const arcDropY = getArcDropY(screenX, containerW, curLayout.arcSag);
        const garmentTopY = RAIL_EDGE_Y + arcDropY - 5;
        outerEl.style.transform = `translate3d(${screenX.toFixed(2)}px, ${garmentTopY.toFixed(2)}px, 0)`;

        if (prefersReduced) continue;

        const pendEl = pendulumRefs.current[i];
        const tagEl = tagRefs.current[i];
        if (!pendEl) continue;

        const product = curProducts[i];
        const isHeavy =
          product.category === 'Outerwear' ||
          product.category === 'Sweatshirts & Hoodies';
        const omega = isHeavy ? 3.25 : 3.85;
        const zeta = isHeavy ? 0.24 : 0.27;

        const breeze =
          Math.sin(t * 0.82 - i * 0.11) * 1.25 +
          Math.sin(t * 0.37 - i * 0.06) * 0.55;

        const inertiaTorque = ax * (isHeavy ? 0.0042 : 0.005);
        const restoring = -omega * omega * (p.angle - breeze);
        const damping = -2 * zeta * omega * p.vel;

        p.vel += (inertiaTorque + restoring + damping) * dt;
        p.angle += p.vel * dt;

        if (p.angle > 12) {
          p.angle = 12;
          p.vel *= -0.3;
        } else if (p.angle < -12) {
          p.angle = -12;
          p.vel *= -0.3;
        }

        const skew = Math.max(-1.0, Math.min(1.0, p.vel * 0.022));
        pendEl.style.transform = `rotateZ(${p.angle.toFixed(2)}deg) skewX(${skew.toFixed(2)}deg)`;

        if (tagEl) {
          const tagOmega = 6.6;
          const tagZeta = 0.24;
          const tagTarget = -5 + p.angle * 0.4 + Math.sin(t * 1.3 - i * 0.13) * 0.8;
          const tagDrive = -p.vel * 0.78 + ax * 0.0024;
          const tagRestoring = -tagOmega * tagOmega * (p.tagAngle - tagTarget);
          const tagDamping = -2 * tagZeta * tagOmega * p.tagVel;

          p.tagVel += (tagDrive + tagRestoring + tagDamping) * dt;
          p.tagAngle += p.tagVel * dt;
          if (p.tagAngle > 20) {
            p.tagAngle = 20;
            p.tagVel *= -0.28;
          } else if (p.tagAngle < -24) {
            p.tagAngle = -24;
            p.tagVel *= -0.28;
          }
          tagEl.style.transform = `rotateZ(${p.tagAngle.toFixed(2)}deg)`;
        }
      }

      // 3) Throttled discrete UI updates (edge chevrons & visible range counter)
      if (now - lastUiRef.current.lastCheck > 120) {
        lastUiRef.current.lastCheck = now;
        const canL = maxPan > 4 && nextPan < maxPan - 4;
        const canR = maxPan > 4 && nextPan > -maxPan + 4;
        if (canL !== lastUiRef.current.canLeft) {
          lastUiRef.current.canLeft = canL;
          setCanScrollLeft(canL);
        }
        if (canR !== lastUiRef.current.canRight) {
          lastUiRef.current.canRight = canR;
          setCanScrollRight(canR);
        }
        const rangeStr =
          firstVis > lastVis
            ? `01–${String(Math.min(curProducts.length, 7)).padStart(2, '0')}`
            : `${String(firstVis).padStart(2, '0')}–${String(lastVis).padStart(2, '0')}`;
        if (rangeStr !== lastUiRef.current.range) {
          lastUiRef.current.range = rangeStr;
          setVisibleRange(rangeStr);
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  // Add physical angular velocity impulse directly into the live pendulum engine
  const triggerSwayImpulse = useCallback((centerIdx: number, impulseVel: number) => {
    const states = physicsRef.current;
    const clamped = Math.max(-32, Math.min(32, impulseVel));
    for (let i = Math.max(0, centerIdx - 4); i <= Math.min(states.length - 1, centerIdx + 4); i++) {
      const dist = Math.abs(i - centerIdx);
      const weight =
        dist === 0 ? 1 : dist === 1 ? 0.56 : dist === 2 ? 0.3 : dist === 3 ? 0.14 : 0.06;
      states[i].vel += clamped * weight;
      states[i].tagVel += clamped * weight * 1.2;
    }
  }, []);

  // Add gentle sweeping breeze wave across visible garments when gliding along the curved rail
  const triggerRailWave = useCallback((impulseVel: number) => {
    const states = physicsRef.current;
    const clamped = Math.max(-24, Math.min(24, impulseVel));
    for (let i = 0; i < states.length; i++) {
      if (!states[i].visible) continue;
      const lag = 0.85 + (i % 3) * 0.08;
      states[i].vel += clamped * lag;
      states[i].tagVel += clamped * lag * 1.1;
    }
  }, []);

  // Smoothly pan the curved rail so a specific garment index sits centered
  const scrollToProductIndex = useCallback(
    (idx: number) => {
      const baseX = layoutRef.current.restPositions[idx] ?? 0;
      panTargetRef.current = clampPan(-baseX);
    },
    [clampPan]
  );

  // Auto-focus & auto-pan to the first matching piece on live search
  useEffect(() => {
    if (!normalizedQuery) return;
    const idx = products.findIndex(
      (p) =>
        p.name.toLowerCase().includes(normalizedQuery) ||
        p.color.toLowerCase().includes(normalizedQuery) ||
        p.category.toLowerCase().includes(normalizedQuery) ||
        p.code.toLowerCase().includes(normalizedQuery)
    );
    if (idx >= 0) {
      setHoveredIdx(idx);
      scrollToProductIndex(idx);
    }
  }, [normalizedQuery, products, scrollToProductIndex]);

  // Step rail left/right via edge chevrons (reveals ~3–4 more garments per click)
  const panBySteps = useCallback(
    (dir: -1 | 1) => {
      if (layoutRef.current.maxPan <= 0) return;
      const stepDist = Math.max(stageWidthRef.current * 0.5, 380);
      setHoveredIdx(null);
      panTargetRef.current = clampPan(panTargetRef.current - dir * stepDist);
      triggerRailWave(-dir * 10);
    },
    [clampPan, triggerRailWave]
  );

  // Native non-passive wheel listener for silky 1:1 trackpad two-finger swipe & Shift+Wheel panning
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;

    const onWheel = (e: WheelEvent) => {
      if (liftedProductId || layoutRef.current.maxPan <= 0) return;
      const isHorizontalIntent =
        Math.abs(e.deltaX) > Math.abs(e.deltaY) || e.shiftKey;
      if (!isHorizontalIntent) return;

      const rawDelta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      if (rawDelta === 0) return;

      e.preventDefault();
      if (hoveredIdxRef.current !== null) setHoveredIdx(null);
      panTargetRef.current = clampPan(panTargetRef.current - rawDelta * 1.15);

      const now = performance.now();
      if (now - wheelSwayCooldownRef.current > 110) {
        wheelSwayCooldownRef.current = now;
        triggerRailWave(Math.max(-10, Math.min(10, -rawDelta * 0.1)));
      }
    };

    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [liftedProductId, clampPan, triggerRailWave]);

  // Start dragging from either empty rail background OR any garment
  const startDrag = useCallback(
    (e: React.PointerEvent<HTMLElement>, idx: number | null) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      if (liftedProductId) return;
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Ignore
      }
      dragStateRef.current = {
        idx,
        startX: e.clientX,
        startPanX: panTargetRef.current,
        lastX: e.clientX,
        lastTime: performance.now(),
        velocity: 0,
        moved: false,
        pointerId: e.pointerId,
        captureEl: e.currentTarget,
      };
    },
    [liftedProductId]
  );

  const handleStagePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      const now = performance.now();
      const st = dragStateRef.current;

      if (st) {
        const dx = e.clientX - st.startX;
        if (!st.moved && Math.abs(dx) > 6) {
          st.moved = true;
          isDraggingRef.current = true;
          setIsPanning(true);
          setHoveredIdx(null);
        }

        if (st.moved) {
          const dt = Math.max(8, now - st.lastTime);
          const instVel = (e.clientX - st.lastX) / dt;
          st.velocity = st.velocity * 0.6 + instVel * 0.4;
          st.lastX = e.clientX;
          st.lastTime = now;

          const rawNext = st.startPanX + dx;
          const limit = layoutRef.current.maxPan;
          panTargetRef.current =
            rawNext > limit
              ? limit + (rawNext - limit) * 0.22
              : rawNext < -limit
              ? -limit + (rawNext + limit) * 0.22
              : rawNext;
        }
        return;
      }

      const dt = now - lastBrushTimeRef.current;
      if (lastBrushXRef.current !== null && dt > 22 && dt < 140) {
        const vel = (e.clientX - lastBrushXRef.current) / dt;
        const hIdx = hoveredIdxRef.current;
        if (Math.abs(vel) > 0.25 && hIdx !== null) {
          triggerSwayImpulse(hIdx, -vel * 14);
        }
      }
      lastBrushXRef.current = e.clientX;
      lastBrushTimeRef.current = now;
    },
    [triggerSwayImpulse]
  );

  const finishDrag = useCallback(
    (e: React.PointerEvent<HTMLElement>, clickedProduct?: Product) => {
      const st = dragStateRef.current;
      if (!st) return;

      const wasClick = !st.moved;
      const vel = st.velocity;
      const dragIdx = st.idx;

      if (st.captureEl) {
        try {
          st.captureEl.releasePointerCapture(st.pointerId);
        } catch {
          // Ignore
        }
      }

      dragStateRef.current = null;
      isDraggingRef.current = false;
      setIsPanning(false);

      if (wasClick && clickedProduct) {
        onSelectProduct(clickedProduct);
        return;
      }

      if (st.moved) {
        const projected = panTargetRef.current + vel * 240;
        panTargetRef.current = clampPan(projected);
        const waveImpulse = Math.max(-22, Math.min(22, -vel * 18));
        if (Math.abs(waveImpulse) > 1.8) {
          triggerRailWave(waveImpulse);
        } else if (dragIdx !== null) {
          triggerSwayImpulse(dragIdx, (e.clientX - st.startX) * 0.06);
        }
      }
    },
    [onSelectProduct, clampPan, triggerRailWave, triggerSwayImpulse]
  );

  const handleHangerEnter = useCallback(
    (idx: number) => {
      if (dragStateRef.current?.moved || liftedProductId) return;
      const prevIdx = hoveredIdxRef.current;
      if (prevIdx === idx) return;
      setHoveredIdx(idx);
      if (prevIdx !== null) {
        const dir = Math.sign(idx - prevIdx);
        triggerSwayImpulse(idx, dir * 16);
      } else {
        triggerSwayImpulse(idx, 10);
      }
    },
    [liftedProductId, triggerSwayImpulse]
  );

  const handleProgressTrackPointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      const bar = progressBarRef.current;
      if (!bar || layoutRef.current.maxPan <= 0) return;
      isDraggingRef.current = true;

      const updateFromClientX = (clientX: number) => {
        const rect = bar.getBoundingClientRect();
        const t = Math.max(0, Math.min(1, (clientX - rect.left) / Math.max(1, rect.width)));
        const limit = layoutRef.current.maxPan;
        const nextPan = limit - t * limit * 2;
        if (hoveredIdxRef.current !== null) setHoveredIdx(null);
        panTargetRef.current = nextPan;
      };

      const startX = e.clientX;
      updateFromClientX(e.clientX);
      triggerRailWave(e.clientX > startX ? -3 : 3);

      const onMove = (ev: PointerEvent) => updateFromClientX(ev.clientX);
      const onUp = () => {
        isDraggingRef.current = false;
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
      };
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
    },
    [triggerRailWave]
  );

  const activeProduct = hoveredIdx !== null ? products[hoveredIdx] : null;
  const isDimmed = Boolean(liftedProductId);

  const isMatch = (product: Product) => {
    if (!normalizedQuery) return true;
    return (
      product.name.toLowerCase().includes(normalizedQuery) ||
      product.color.toLowerCase().includes(normalizedQuery) ||
      product.category.toLowerCase().includes(normalizedQuery) ||
      product.code.toLowerCase().includes(normalizedQuery)
    );
  };

  // Exact SVG quadratic Bézier control point matching getArcDropY()
  const svgW = Math.max(320, stageSize.width);
  const svgH = layout.arcSag + 48;
  const curveCy = RAIL_EDGE_Y + layout.arcSag * 2;
  const railPath = `M -8 ${RAIL_EDGE_Y} Q ${svgW / 2} ${curveCy} ${svgW + 8} ${RAIL_EDGE_Y}`;
  const highlightPath = `M -8 ${RAIL_EDGE_Y - 1.6} Q ${svgW / 2} ${curveCy - 1.6} ${svgW + 8} ${RAIL_EDGE_Y - 1.6}`;
  const shadowPath = `M -8 ${RAIL_EDGE_Y + 6} Q ${svgW / 2} ${curveCy + 6} ${svgW + 8} ${RAIL_EDGE_Y + 6}`;

  return (
    <section
      id="home"
      className="relative w-full min-h-[calc(100svh-64px)] bg-white flex flex-col justify-between overflow-x-clip select-none"
    >
      {/* Subtle ambient Google 4-color studio wash behind white rail canvas */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden z-0"
        style={{
          WebkitMaskImage:
            'linear-gradient(180deg, rgba(0,0,0,0) 0%, rgba(0,0,0,0.9) 18%, rgba(0,0,0,1) 85%, rgba(0,0,0,0) 100%)',
          maskImage:
            'linear-gradient(180deg, rgba(0,0,0,0) 0%, rgba(0,0,0,0.9) 18%, rgba(0,0,0,1) 85%, rgba(0,0,0,0) 100%)',
        }}
      >
        <div className="absolute top-[10%] left-[8%] w-[380px] h-[380px] rounded-full bg-[#4285F4]/[0.055] blur-[90px]" />
        <div className="absolute top-[14%] right-[10%] w-[340px] h-[340px] rounded-full bg-[#EA4335]/[0.045] blur-[90px]" />
        <div className="absolute bottom-[8%] left-[22%] w-[320px] h-[320px] rounded-full bg-[#FBBC05]/[0.05] blur-[90px]" />
        <div className="absolute bottom-[10%] right-[18%] w-[360px] h-[360px] rounded-full bg-[#34A853]/[0.045] blur-[90px]" />
      </div>

      {/* Top Centered Editorial Heading */}
      <motion.div
        animate={{
          opacity: isDimmed ? 0 : 1,
          y: isDimmed ? -10 : 0,
          filter: isDimmed ? 'blur(8px)' : 'none',
        }}
        transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
        className={`w-full max-w-4xl mx-auto px-5 pt-4 sm:pt-5 lg:pt-6 pb-0 text-center relative z-20 shrink-0 ${
          isDimmed ? 'pointer-events-none' : ''
        }`}
      >
        <p className="inline-flex items-center justify-center gap-2.5 text-[11px] font-medium tracking-[0.2em] text-neutral-500 uppercase">
          <span className="inline-flex items-center gap-1" aria-hidden="true">
            <span className="w-1.5 h-1.5 rounded-full bg-[#4285F4]" />
            <span className="w-1.5 h-1.5 rounded-full bg-[#EA4335]" />
            <span className="w-1.5 h-1.5 rounded-full bg-[#FBBC05]" />
            <span className="w-1.5 h-1.5 rounded-full bg-[#34A853]" />
          </span>
          <span>{products.length} pieces &middot; Official Merch</span>
        </p>
        <h1 className="font-serif-editorial mt-1.5 text-[clamp(1.75rem,3vw,2.65rem)] font-medium tracking-[-0.02em] leading-[1.08] text-[#141414] text-balance">
          Google Merch, on the rail.
        </h1>
      </motion.div>

      {/* Curved Brushed-Metal Scrollable Rail Stage */}
      <div
        ref={stageRef}
        onPointerDown={(e) => startDrag(e, null)}
        onPointerMove={handleStagePointerMove}
        onPointerUp={(e) => finishDrag(e)}
        onPointerCancel={(e) => finishDrag(e)}
        onPointerLeave={() => {
          lastBrushXRef.current = null;
          if (!dragStateRef.current) setHoveredIdx(null);
        }}
        className={`relative w-full flex-1 min-h-[380px] sm:min-h-[430px] lg:min-h-[468px] flex items-center overflow-x-clip ${
          isPanning ? 'cursor-grabbing' : layout.maxPan > 0 ? 'cursor-grab' : ''
        }`}
        style={{ touchAction: 'pan-y' }}
      >
        {/* Fixed-Height Centered Stage Wrapper Shared by Curved Rod & Hanging Garments */}
        <div
          className="relative w-full"
          style={{
            height: `${layout.stageInnerH}px`,
            perspective: '1600px',
          }}
        >
          {/* Smooth Curved Brushed Stainless Steel Rail Rod + Wall Mounting Caps */}
          <motion.div
            animate={{
              opacity: isDimmed ? 0 : 1,
              filter: isDimmed ? 'blur(8px)' : 'none',
            }}
            transition={{ duration: 0.34 }}
            aria-hidden="true"
            className="pointer-events-none absolute left-0 right-0 top-0 z-10 overflow-visible"
            style={{ height: `${svgH}px` }}
          >
            <svg
              width="100%"
              height={svgH}
              viewBox={`0 0 ${svgW} ${svgH}`}
              preserveAspectRatio="none"
              className="block w-full h-full overflow-visible"
            >
              <defs>
                <linearGradient id="curvedRailMetal" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#6c7078" />
                  <stop offset="22%" stopColor="#bfc3ca" />
                  <stop offset="44%" stopColor="#f5f6f8" />
                  <stop offset="68%" stopColor="#9fa3ab" />
                  <stop offset="100%" stopColor="#4f525a" />
                </linearGradient>
                <filter id="curvedRailShadow" x="-5%" y="-40%" width="110%" height="220%">
                  <feGaussianBlur stdDeviation="4.5" />
                </filter>
              </defs>

              <path
                d={shadowPath}
                fill="none"
                stroke="rgba(17, 17, 17, 0.09)"
                strokeWidth="9"
                filter="url(#curvedRailShadow)"
              />
              <path
                d={railPath}
                fill="none"
                stroke="#585b63"
                strokeWidth="9.5"
                strokeLinecap="round"
              />
              <path
                d={railPath}
                fill="none"
                stroke="url(#curvedRailMetal)"
                strokeWidth="7.5"
                strokeLinecap="round"
              />
              <path
                d={highlightPath}
                fill="none"
                stroke="rgba(255, 255, 255, 0.88)"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
            </svg>

            <div
              className="absolute left-0 w-2.5 sm:w-3.5 h-[22px] rounded-r-[3px] bg-gradient-to-b from-neutral-800 via-neutral-600 to-neutral-900 shadow-md -translate-y-1/2"
              style={{ top: `${RAIL_EDGE_Y}px` }}
            />
            <div
              className="absolute right-0 w-2.5 sm:w-3.5 h-[22px] rounded-l-[3px] bg-gradient-to-b from-neutral-800 via-neutral-600 to-neutral-900 shadow-md -translate-y-1/2"
              style={{ top: `${RAIL_EDGE_Y}px` }}
            />
          </motion.div>

          {/* Soft Pure-White Edge Fade Masks */}
          <motion.div
            aria-hidden="true"
            animate={{ opacity: !isDimmed && canScrollLeft ? 1 : 0 }}
            transition={{ duration: 0.25 }}
            className="pointer-events-none absolute left-[10px] sm:left-[18px] top-[34px] bottom-0 w-14 sm:w-24 z-[52] bg-gradient-to-r from-white via-white/75 to-transparent"
          />
          <motion.div
            aria-hidden="true"
            animate={{ opacity: !isDimmed && canScrollRight ? 1 : 0 }}
            transition={{ duration: 0.25 }}
            className="pointer-events-none absolute right-[10px] sm:right-[18px] top-[34px] bottom-0 w-14 sm:w-24 z-[52] bg-gradient-to-l from-white via-white/75 to-transparent"
          />

          {/* Subtle Left / Right Rail Glide Buttons */}
          <AnimatePresence>
            {!isDimmed && canScrollLeft && (
              <motion.button
                type="button"
                aria-label="Scroll rail left"
                initial={{ opacity: 0, x: -6 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -6 }}
                transition={{ duration: 0.2 }}
                onPointerDown={(e) => e.stopPropagation()}
                onClick={() => panBySteps(-1)}
                className="absolute left-5 sm:left-8 top-1/2 -translate-y-1/2 z-[56] w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-white/92 hover:bg-white border border-neutral-200/90 shadow-[0_4px_14px_rgba(0,0,0,0.08)] flex items-center justify-center text-[#141414] hover:scale-105 active:scale-95 transition-all cursor-pointer"
              >
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                  <path
                    d="M10 3.5L5.5 8L10 12.5"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </motion.button>
            )}
          </AnimatePresence>

          <AnimatePresence>
            {!isDimmed && canScrollRight && (
              <motion.button
                type="button"
                aria-label="Scroll rail right"
                initial={{ opacity: 0, x: 6 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 6 }}
                transition={{ duration: 0.2 }}
                onPointerDown={(e) => e.stopPropagation()}
                onClick={() => panBySteps(1)}
                className="absolute right-5 sm:right-8 top-1/2 -translate-y-1/2 z-[56] w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-white/92 hover:bg-white border border-neutral-200/90 shadow-[0_4px_14px_rgba(0,0,0,0.08)] flex items-center justify-center text-[#141414] hover:scale-105 active:scale-95 transition-all cursor-pointer"
              >
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                  <path
                    d="M6 3.5L10.5 8L6 12.5"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </motion.button>
            )}
          </AnimatePresence>

          {/* All Garments Gliding at Silky 60fps Directly Along the Curved Steel Rod */}
          <div className="relative w-full h-full overflow-x-clip">
            {products.map((product, idx) => {
              const isActive = hoveredIdx === idx;
              const isLifted = liftedProductId === product.id;
              const matched = isMatch(product);

              const sideW = layout.sideWidths[idx] ?? layout.garmentH * product.sideMeta.aspectRatio;
              const effSideHookX = layout.effSideHookXs[idx] ?? product.sideMeta.hookX;
              const frontW = layout.garmentH * product.frontMeta.aspectRatio;
              const sideOffsetY = -product.sideMeta.hookTopY * layout.garmentH;
              const frontOffsetY = -product.frontMeta.hookTopY * layout.garmentH;
              const tagTop = Math.round(layout.garmentH * 0.056);

              const distFromActive = hoveredIdx !== null ? Math.abs(idx - hoveredIdx) : 0;
              const zIndex = isActive
                ? 45
                : hoveredIdx !== null
                ? Math.max(12, 34 - distFromActive)
                : 15 + (idx % 24);

              const targetOpacity = isLifted
                ? 0
                : isDimmed
                ? 0
                : !matched
                ? 0.2
                : hoveredIdx !== null && !isActive
                ? 0.72
                : 1;

              const targetScale = isActive
                ? layout.isCompact
                  ? 1.06
                  : 1.09
                : hoveredIdx !== null
                ? 0.96
                : 1;

              const initX =
                (layout.restPositions[idx] ?? 0) +
                (layout.maxPan > 0 ? layout.maxPan : 0);
              const initY =
                RAIL_EDGE_Y + getArcDropY(initX, stageSize.width, layout.arcSag) - 5;

              return (
                <div
                  key={product.id}
                  ref={(el) => {
                    garmentOuterRefs.current[idx] = el;
                  }}
                  style={{
                    position: 'absolute',
                    left: '50%',
                    top: 0,
                    zIndex,
                    transform: `translate3d(${initX}px, ${initY}px, 0)`,
                    transformOrigin: '0px 8px',
                    width: 0,
                    height: `${layout.garmentH}px`,
                    willChange: 'transform',
                  }}
                >
                  {/* Hover Scale, Lift & Dim Layer (separate from rAF translate3d so zero transform conflicts!) */}
                  <motion.div
                    animate={{
                      y: isActive ? -4 : 0,
                      opacity: targetOpacity,
                      scale: targetScale,
                      filter: isDimmed && !isLifted ? 'blur(8px)' : 'none',
                    }}
                    transition={{
                      y: HANGER_TURN_SPRING,
                      opacity: { duration: isDimmed ? 0.26 : 0.28, ease: 'easeOut' },
                      scale: HANGER_TURN_SPRING,
                      filter: { duration: 0.28 },
                    }}
                    style={{
                      transformOrigin: '0px 8px',
                      width: 0,
                      height: `${layout.garmentH}px`,
                      position: 'relative',
                    }}
                  >
                    {/* Real-time 60fps Damped Pendulum Pivot pinned strictly at hook-on-rod contact point */}
                    <div
                      ref={(el) => {
                        pendulumRefs.current[idx] = el;
                      }}
                      style={{
                        transformOrigin: '0px 8px',
                        width: 0,
                        height: `${layout.garmentH}px`,
                        position: 'relative',
                        willChange: 'transform',
                      }}
                    >
                      {/* Hitbox matched accurately to un-flipped or mirrored side extents */}
                      <button
                        type="button"
                        aria-label={`${product.name}, ${formatPrice(product.price)} — click to lift & inspect`}
                        onPointerEnter={() => handleHangerEnter(idx)}
                        onPointerDown={(e) => {
                          e.stopPropagation();
                          startDrag(e, idx);
                        }}
                        onPointerUp={(e) => {
                          e.stopPropagation();
                          finishDrag(e, product);
                        }}
                        onPointerCancel={(e) => {
                          e.stopPropagation();
                          finishDrag(e);
                        }}
                        onFocus={() => {
                          setHoveredIdx(idx);
                          scrollToProductIndex(idx);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'ArrowRight') {
                            e.preventDefault();
                            const next = (idx + 1) % products.length;
                            setHoveredIdx(next);
                            scrollToProductIndex(next);
                          } else if (e.key === 'ArrowLeft') {
                            e.preventDefault();
                            const prev = (idx - 1 + products.length) % products.length;
                            setHoveredIdx(prev);
                            scrollToProductIndex(prev);
                          }
                        }}
                        className={`group absolute top-0 bg-transparent border-0 p-0 focus:outline-none focus-visible:ring-1 focus-visible:ring-neutral-400 rounded-md ${
                          isPanning ? 'cursor-grabbing' : isActive ? 'cursor-pointer' : 'cursor-grab'
                        }`}
                        style={{
                          left: `${
                            isActive
                              ? -frontW * product.frontMeta.hookX
                              : -sideW * effSideHookX
                          }px`,
                          width: `${isActive ? frontW : sideW}px`,
                          height: `${layout.garmentH}px`,
                          touchAction: 'pan-y',
                        }}
                      />

                      {/* Side Profile View — uniform right-facing angle */}
                      <div
                        className="pointer-events-none absolute top-0 left-0 h-full"
                        style={{
                          transform: `translateX(${-effSideHookX * 100}%)`,
                          marginTop: `${sideOffsetY}px`,
                        }}
                      >
                        <div
                          className="h-full"
                          style={{
                            transform: product.sideFlipX ? 'scaleX(-1)' : undefined,
                            transformOrigin: '50% 50%',
                          }}
                        >
                          <motion.img
                            src={product.sideImage}
                            alt=""
                            aria-hidden={isActive}
                            draggable={false}
                            animate={{
                              opacity: isActive ? 0 : 1,
                              rotateY: isActive ? 74 : 0,
                              scale: isActive ? 0.96 : 1,
                            }}
                            transition={{
                              rotateY: HANGER_TURN_SPRING,
                              scale: HANGER_TURN_SPRING,
                              opacity: { duration: isActive ? 0.16 : 0.22, ease: 'easeOut' },
                            }}
                            className={`block h-full w-auto max-w-none object-contain select-none ${
                              product.isLightTone ? 'garment-cutout-light' : 'garment-cutout'
                            }`}
                            style={{
                              transformOrigin: `${product.sideMeta.hookX * 100}% 2%`,
                              backfaceVisibility: 'hidden',
                            }}
                          />
                        </div>
                      </div>

                      {/* Straight-On Front View — always crisp & un-mirrored */}
                      <div
                        className="pointer-events-none absolute top-0 left-0 h-full"
                        style={{
                          transform: `translateX(${-product.frontMeta.hookX * 100}%)`,
                          marginTop: `${frontOffsetY}px`,
                        }}
                      >
                        <motion.img
                          src={product.frontImage}
                          alt={`${product.name} in ${product.color}`}
                          draggable={false}
                          animate={{
                            opacity: isActive ? 1 : 0,
                            rotateY: isActive ? 0 : -74,
                            scale: isActive ? 1 : 0.94,
                          }}
                          transition={{
                            rotateY: HANGER_TURN_SPRING,
                            scale: HANGER_TURN_SPRING,
                            opacity: { duration: isActive ? 0.2 : 0.14, ease: 'easeOut' },
                          }}
                          className={`block h-full w-auto max-w-none object-contain select-none ${
                            product.isLightTone ? 'garment-cutout-light' : 'garment-cutout'
                          }`}
                          style={{
                            transformOrigin: `${product.frontMeta.hookX * 100}% 2%`,
                            backfaceVisibility: 'hidden',
                          }}
                        />
                      </div>

                      {/* Small subtle white paper price tag driven by its own coupled secondary pendulum */}
                      <motion.div
                        aria-hidden="true"
                        animate={{
                          x: isActive ? 16 : 11,
                          scale: isActive ? 1 : 0.94,
                        }}
                        transition={HANGER_TURN_SPRING}
                        className="pointer-events-none absolute z-30 origin-top"
                        style={{
                          top: `${tagTop}px`,
                          left: '0px',
                        }}
                      >
                        <div
                          ref={(el) => {
                            tagRefs.current[idx] = el;
                          }}
                          className="origin-top"
                          style={{ willChange: 'transform' }}
                        >
                          <div className="w-[1px] h-[5px] bg-neutral-400/75 mx-auto" />
                          <div className="bg-white/95 border border-neutral-200/90 rounded-[2px] px-[5px] py-[2px] shadow-[0_2px_6px_rgba(0,0,0,0.09)] flex flex-col items-center -mt-[1px] min-w-[24px]">
                            <span className="w-[2.5px] h-[2.5px] rounded-full bg-neutral-300 mb-[1.5px]" />
                            <span className="text-[8.5px] font-medium tracking-[-0.01em] text-[#141414] leading-none tabular-nums whitespace-nowrap">
                              ${Math.round(product.price)}
                            </span>
                          </div>
                        </div>
                      </motion.div>
                    </div>
                  </motion.div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Compact Bottom Active Label, Scrub Bar & Single Thumb-Friendly CTA */}
      <motion.div
        animate={{
          opacity: isDimmed ? 0 : 1,
          y: isDimmed ? 10 : 0,
          filter: isDimmed ? 'blur(8px)' : 'none',
        }}
        transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
        className={`w-full max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-10 pt-1 pb-5 sm:pb-6 flex flex-col items-center text-center relative z-20 shrink-0 ${
          isDimmed ? 'pointer-events-none' : ''
        }`}
      >
        <div className="min-h-[30px] flex flex-col items-center justify-center">
          <AnimatePresence mode="wait">
            {activeProduct ? (
              <motion.p
                key={activeProduct.id}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                className="font-serif-editorial text-[19px] sm:text-[21px] font-medium tracking-[-0.01em] text-[#141414] leading-snug"
              >
                {activeProduct.name}
                <span className="text-neutral-400 font-normal text-[16px] tabular-nums">
                  {' '}
                  &middot; {formatPrice(activeProduct.price)}
                </span>
              </motion.p>
            ) : (
              <motion.p
                key="default-caption"
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                className="text-[12.5px] text-neutral-400 tracking-[0.02em]"
              >
                Swipe rail &middot; Tap any piece
              </motion.p>
            )}
          </AnimatePresence>
        </div>

        {/* Hairline Scrub Progress Bar synced directly in rAF */}
        {layout.maxPan > 4 && (
          <div
            ref={progressBarRef}
            onPointerDown={handleProgressTrackPointerDown}
            role="slider"
            aria-label="Rail scroll position"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(
              layout.maxPan > 0
                ? ((layout.maxPan - panCurrentRef.current) / (layout.maxPan * 2)) * 100
                : 0
            )}
            tabIndex={-1}
            className="mt-1.5 w-40 sm:w-52 h-4 flex items-center cursor-pointer group"
          >
            <div className="relative w-full h-[3px] rounded-full bg-neutral-200/90 overflow-hidden">
              <div
                ref={thumbRef}
                className="absolute top-0 bottom-0 left-0 rounded-full google-gradient-bar"
                style={{
                  width: `${thumbWidthPct}%`,
                  willChange: 'transform',
                }}
              />
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={onShopEdit}
          className="mt-3 w-full max-w-[260px] sm:w-auto sm:min-w-[204px] px-8 h-12 rounded-full bg-[#4285F4] hover:bg-[#3367D6] active:scale-[0.98] text-white text-[14px] font-medium tracking-[0.01em] transition-all duration-150 cursor-pointer whitespace-nowrap shadow-[0_8px_22px_rgba(66,133,244,0.32)]"
        >
          Shop apparel
        </button>

        <span className="sr-only">{visibleRange} of {products.length} pieces</span>
      </motion.div>
    </section>
  );
};
