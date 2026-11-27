import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ASSETS,
  createArabicWordmarkCanvas,
  createBandStripCanvas,
  makeSeededRandom,
  slatCanvas,
  type SlatController,
} from './lib/slatEngine';
import { ambientAudio } from './lib/ambientAudio';
import {
  DESTINATIONS,
  type BookedTicket,
  type CategoryId,
  type Destination,
} from './data/destinations';
import { BookingSection } from './components/BookingSection';
import { BookingModal } from './components/BookingModal';
import { MyTicketsDrawer } from './components/MyTicketsDrawer';
import { NavDrawer } from './components/NavDrawer';

// Minimal ambient typings for jsDelivr-loaded GSAP 3.13 + Lenis 1.3.15
interface GsapLike {
  registerPlugin: (...plugins: unknown[]) => void;
  config: (cfg: Record<string, unknown>) => void;
  ticker: {
    add: (fn: (time: number) => void) => void;
    remove: (fn: (time: number) => void) => void;
    lagSmoothing: (threshold: number) => void;
  };
  utils: {
    wrap: <T>(arr: T[]) => (i: number) => T;
  };
  set: (target: unknown, vars: Record<string, unknown>) => void;
  to: (target: unknown, vars: Record<string, unknown>) => GsapTweenLike;
  from: (target: unknown, vars: Record<string, unknown>) => GsapTweenLike;
  fromTo: (
    target: unknown,
    fromVars: Record<string, unknown>,
    toVars: Record<string, unknown>
  ) => GsapTweenLike;
  timeline: (vars?: Record<string, unknown>) => GsapTimelineLike;
}

interface GsapTweenLike {
  kill: () => void;
  pause: () => void;
  play: () => void;
}

interface GsapTimelineLike extends GsapTweenLike {
  to: (target: unknown, vars: Record<string, unknown>, position?: number | string) => GsapTimelineLike;
  from: (target: unknown, vars: Record<string, unknown>, position?: number | string) => GsapTimelineLike;
  fromTo: (
    target: unknown,
    fromVars: Record<string, unknown>,
    toVars: Record<string, unknown>,
    position?: number | string
  ) => GsapTimelineLike;
}

interface ScrollTriggerStatic {
  update: () => void;
  refresh: () => void;
  getAll: () => Array<{ kill: () => void }>;
  create: (cfg: Record<string, unknown>) => { kill: () => void };
}

interface CustomEaseStatic {
  create: (id: string, path: string) => unknown;
}

interface LenisInstance {
  raf: (time: number) => void;
  on: (event: string, cb: () => void) => void;
  scrollTo: (target: string | HTMLElement | number, opts?: { duration?: number; offset?: number }) => void;
  stop: () => void;
  start: () => void;
  destroy: () => void;
}

declare global {
  interface Window {
    gsap?: GsapLike;
    ScrollTrigger?: ScrollTriggerStatic;
    CustomEase?: CustomEaseStatic;
    SplitText?: unknown;
    Lenis?: new (opts: Record<string, unknown>) => LenisInstance;
  }
}

const BP = 992;
const STORAGE_KEY = 'safari_egypt_booked_tickets_v1';

const PROLOGUE_TEXT =
  'حيث تمتد الرمال الذهبية حتى أفق السماء، وتروي المعابد الخالدة حكايات الفراعنة، وتنبض ليالي الملاهي بالحياة… تفتح لك سفاري باباً إلى سحر مصر لا يُغلق أبداً';

const HERO_LABEL_TEXT = 'رحلات وتذاكر مصر الفاخرة';

function loadSavedTickets(): BookedTicket[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function App() {
  // Interactive booking state
  const [activeCategory, setActiveCategory] = useState<CategoryId>('all');
  const [selectedDestination, setSelectedDestination] = useState<Destination | null>(null);
  const [viewingTicket, setViewingTicket] = useState<BookedTicket | null>(null);
  const [bookedTickets, setBookedTickets] = useState<BookedTicket[]>(() => loadSavedTickets());
  const [myTicketsOpen, setMyTicketsOpen] = useState<boolean>(false);
  const [navDrawerOpen, setNavDrawerOpen] = useState<boolean>(false);
  const [soundActive, setSoundActive] = useState<boolean>(false);
  const [soundOnLight, setSoundOnLight] = useState<boolean>(false);

  // Refs for DOM & WebGL canvases
  const lenisRef = useRef<LenisInstance | null>(null);
  const heroAreaRef = useRef<HTMLElement | null>(null);
  const heroWrapRef = useRef<HTMLDivElement | null>(null);
  const heroOverlayRef = useRef<HTMLDivElement | null>(null);
  const heroVideoCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const wordmarkCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const wordmarkWrapRef = useRef<HTMLDivElement | null>(null);
  const heroLabelRef = useRef<HTMLParagraphElement | null>(null);
  const heroNavRef = useRef<HTMLElement | null>(null);
  const heroInfoRef = useRef<HTMLDivElement | null>(null);
  const heroBadgeRef = useRef<HTMLAnchorElement | null>(null);
  const introBgCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const introOverCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const prologueSecRef = useRef<HTMLElement | null>(null);
  const prologueCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const prologueQuoteRef = useRef<HTMLParagraphElement | null>(null);
  const bandStripCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const bandStripReverseCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const whySecRef = useRef<HTMLElement | null>(null);
  const whyCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const whyTitleRef = useRef<HTMLDivElement | null>(null);
  const card1Ref = useRef<HTMLButtonElement | null>(null);
  const card2Ref = useRef<HTMLButtonElement | null>(null);
  const card3Ref = useRef<HTMLButtonElement | null>(null);

  // Pause Lenis while modal or drawers are open
  useEffect(() => {
    const anyOverlayOpen = Boolean(selectedDestination || viewingTicket || myTicketsOpen || navDrawerOpen);
    if (lenisRef.current) {
      if (anyOverlayOpen) lenisRef.current.stop();
      else lenisRef.current.start();
    }
    document.body.style.overflow = anyOverlayOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [selectedDestination, viewingTicket, myTicketsOpen, navDrawerOpen]);

  const scrollToTarget = useCallback((selector: string) => {
    const target = document.querySelector(selector) as HTMLElement | null;
    if (!target) return;
    if (lenisRef.current) {
      lenisRef.current.scrollTo(target, { duration: 1.6 });
    } else {
      target.scrollIntoView({ behavior: 'smooth' });
    }
  }, []);

  const jumpToCategory = useCallback(
    (cat: CategoryId) => {
      setActiveCategory(cat);
      window.setTimeout(() => scrollToTarget('#booking'), 40);
    },
    [scrollToTarget]
  );

  const handleBookingConfirmed = useCallback((ticket: BookedTicket) => {
    setBookedTickets((prev) => {
      const next = [ticket, ...prev];
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Storage quota ignored
      }
      return next;
    });
  }, []);

  const handleCancelTicket = useCallback((bookingCode: string) => {
    setBookedTickets((prev) => {
      const next = prev.filter((t) => t.bookingCode !== bookingCode);
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore
      }
      return next;
    });
  }, []);

  const handleToggleSound = () => {
    const nowPlaying = ambientAudio.toggle();
    setSoundActive(nowPlaying);
  };

  // Master Initialization Pipeline (Fonts -> Lenis -> ScrollVideo -> HeroMotion -> Scenes -> Why -> Text -> Magnetic -> Refresh)
  useEffect(() => {
    const gsap = window.gsap;
    const ScrollTrigger = window.ScrollTrigger;
    const CustomEase = window.CustomEase;
    const SplitText = window.SplitText;
    const Lenis = window.Lenis;

    if (!gsap || !ScrollTrigger) return;

    const isDesktop = window.innerWidth >= BP;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const controllers: SlatController[] = [];
    const tweens: GsapTweenLike[] = [];
    const observers: IntersectionObserver[] = [];
    const cleanups: Array<() => void> = [];
    let cancelled = false;

    // Reload when crossing the 992px desktop/mobile breakpoint
    let lastWasDesktop = isDesktop;
    const onResizeBreakpoint = () => {
      const nowDesktop = window.innerWidth >= BP;
      if (nowDesktop !== lastWasDesktop) {
        lastWasDesktop = nowDesktop;
        window.location.reload();
      }
    };
    window.addEventListener('resize', onResizeBreakpoint);
    cleanups.push(() => window.removeEventListener('resize', onResizeBreakpoint));

    gsap.registerPlugin(
      ...[ScrollTrigger, CustomEase, SplitText].filter(Boolean)
    );
    gsap.config({ nullTargetWarn: false });

    if (CustomEase) {
      CustomEase.create('InOut', '0.76,0,0.24,1');
      CustomEase.create('Out', '0.25,1,0.5,1');
      CustomEase.create('In', '0.5,0,0.75,0');
    }

    const durL = 1.2;
    const stagger = 0.1;
    const delayReveal = 0.2;

    // 1. Lenis Smooth Scroll
    let lenisTickerFn: ((time: number) => void) | null = null;
    if (!reducedMotion && Lenis) {
      const lenis = new Lenis({
        duration: 1.2,
        smoothWheel: true,
        touchMultiplier: 2,
        easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        infinite: false,
        autoRaf: false,
      });
      lenisRef.current = lenis;
      lenis.on('scroll', () => ScrollTrigger.update());
      lenisTickerFn = (t: number) => lenis.raf(t * 1000);
      gsap.ticker.add(lenisTickerFn);
      gsap.ticker.lagSmoothing(0);
      cleanups.push(() => {
        if (lenisTickerFn) gsap.ticker.remove(lenisTickerFn);
        lenis.destroy();
        lenisRef.current = null;
      });
    }

    // Helper: Cover-fit draw with optional source crop
    const drawCover = (
      ctx: CanvasRenderingContext2D,
      source: CanvasImageSource,
      sw: number,
      sh: number,
      cw: number,
      ch: number,
      cropTopRatio = 0,
      cropHeightRatio = 1
    ) => {
      const sy = sh * cropTopRatio;
      const croppedH = sh * cropHeightRatio;
      const srcAspect = sw / croppedH;
      const dstAspect = cw / ch;
      let drawW = sw;
      let drawH = croppedH;
      let sx = 0;
      let sOffY = sy;

      if (srcAspect > dstAspect) {
        drawW = croppedH * dstAspect;
        sx = (sw - drawW) * 0.5;
      } else {
        drawH = sw / dstAspect;
        sOffY = sy + (croppedH - drawH) * 0.5;
      }
      ctx.drawImage(source, sx, sOffY, drawW, drawH, 0, 0, cw, ch);
    };

    // 2. initScrollVideo (Desktop 120-frame dolly video scrub + immediate cropped plate poster)
    const initScrollVideo = () => {
      const canvas = heroVideoCanvasRef.current;
      const area = heroAreaRef.current;
      if (!canvas || !area || !isDesktop) return;

      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      let posterImg: HTMLImageElement | null = null;
      const frameCache: Array<ImageBitmap | HTMLImageElement | undefined> = new Array(120);
      const blobUrls: string[] = [];
      let currentFrameIdx = 0;

      const resizeHeroCanvas = () => {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const w = Math.max(1, Math.round(canvas.clientWidth * dpr));
        const h = Math.max(1, Math.round(canvas.clientHeight * dpr));
        if (canvas.width !== w || canvas.height !== h) {
          canvas.width = w;
          canvas.height = h;
        }
        paintFrame(currentFrameIdx);
      };

      const paintFrame = (idx: number) => {
        if (!ctx || canvas.width === 0 || canvas.height === 0) return;
        let target: ImageBitmap | HTMLImageElement | undefined = frameCache[idx];
        if (!target) {
          // Find nearest cached frame
          for (let offset = 1; offset < 120; offset++) {
            if (idx - offset >= 0 && frameCache[idx - offset]) {
              target = frameCache[idx - offset];
              break;
            }
            if (idx + offset < 120 && frameCache[idx + offset]) {
              target = frameCache[idx + offset];
              break;
            }
          }
        }

        if (target) {
          const sw = target instanceof ImageBitmap ? target.width : target.naturalWidth;
          const sh = target instanceof ImageBitmap ? target.height : target.naturalHeight;
          if (sw && sh) {
            drawCover(ctx, target, sw, sh, canvas.width, canvas.height, 0, 1);
            return;
          }
        }

        if (posterImg && posterImg.complete && posterImg.naturalWidth > 0) {
          // Crop 40/2048 from top, 1152/2048 tall to match frame 0 of dolly clip
          drawCover(
            ctx,
            posterImg,
            posterImg.naturalWidth,
            posterImg.naturalHeight,
            canvas.width,
            canvas.height,
            40 / 2048,
            1152 / 2048
          );
        }
      };

      const poster = new Image();
      poster.crossOrigin = 'anonymous';
      poster.onload = () => {
        posterImg = poster;
        resizeHeroCanvas();
      };
      poster.src = ASSETS.plate2048;

      const ro = new ResizeObserver(resizeHeroCanvas);
      ro.observe(canvas);
      cleanups.push(() => ro.disconnect());

      if (reducedMotion) return;

      // Load dolly video & cache frames via requestVideoFrameCallback
      const vid = document.createElement('video');
      vid.src = ASSETS.dolly;
      vid.muted = true;
      vid.playsInline = true;
      vid.crossOrigin = 'anonymous';
      vid.preload = 'auto';

      const grabCanvas = document.createElement('canvas');
      const grabCtx = grabCanvas.getContext('2d');
      let cachingDone = false;

      const captureFrame = (mediaTime: number) => {
        if (cancelled || cachingDone || !grabCtx || !vid.videoWidth) return;
        const idx = Math.max(0, Math.min(119, Math.round(mediaTime * 24)));
        if (!frameCache[idx]) {
          if (grabCanvas.width !== vid.videoWidth || grabCanvas.height !== vid.videoHeight) {
            grabCanvas.width = vid.videoWidth;
            grabCanvas.height = vid.videoHeight;
          }
          grabCtx.drawImage(vid, 0, 0, grabCanvas.width, grabCanvas.height);
          grabCanvas.toBlob(
            (blob) => {
              if (!blob || cancelled) return;
              if (typeof window.createImageBitmap === 'function') {
                window
                  .createImageBitmap(blob)
                  .then((bmp) => {
                    if (cancelled) {
                      bmp.close();
                      return;
                    }
                    frameCache[idx] = bmp;
                    if (idx === currentFrameIdx) paintFrame(currentFrameIdx);
                  })
                  .catch(() => {});
              } else {
                const url = URL.createObjectURL(blob);
                blobUrls.push(url);
                const im = new Image();
                im.onload = () => {
                  frameCache[idx] = im;
                  if (idx === currentFrameIdx) paintFrame(currentFrameIdx);
                };
                im.src = url;
              }
            },
            'image/jpeg',
            0.9
          );
        }
      };

      const rvfcVid = vid as HTMLVideoElement & {
        requestVideoFrameCallback?: (cb: (now: number, meta: { mediaTime: number }) => void) => number;
      };

      const stepCapture = () => {
        if (cancelled || cachingDone) return;
        if (typeof rvfcVid.requestVideoFrameCallback === 'function') {
          rvfcVid.requestVideoFrameCallback((_now, meta) => {
            captureFrame(meta.mediaTime);
            if (!vid.ended && !cancelled) stepCapture();
          });
        }
      };

      vid.addEventListener('ended', () => {
        cachingDone = true;
        vid.pause();
      });

      vid.addEventListener(
        'canplay',
        () => {
          if (cancelled) return;
          stepCapture();
          vid.play().catch(() => {});
        },
        { once: true }
      );
      vid.load();

      // Scrub timeline 0..119
      const state = { f: 0 };
      const scrubTween = gsap.to(state, {
        f: 119,
        snap: 'f',
        ease: 'none',
        scrollTrigger: {
          trigger: area,
          start: 'top top',
          end: '75% bottom',
          scrub: 0.25,
        },
        onUpdate: () => {
          currentFrameIdx = Math.round(state.f);
          paintFrame(currentFrameIdx);
        },
      });
      tweens.push(scrubTween);

      cleanups.push(() => {
        vid.pause();
        vid.src = '';
        for (const bmp of frameCache) {
          if (bmp && bmp instanceof ImageBitmap) bmp.close();
        }
        for (const u of blobUrls) URL.revokeObjectURL(u);
      });
    };

    // 3. initHeroMotion (Giant Arabic "سفاري" Slat Wordmark + Load Reveals + Scroll Shrink)
    const initHeroMotion = () => {
      const wmCanvas = wordmarkCanvasRef.current;
      const area = heroAreaRef.current;
      const heroW = heroWrapRef.current;
      const heroS = heroOverlayRef.current;

      // Render giant Arabic "سفاري" slat wordmark with vertical drips
      if (wmCanvas) {
        const cols = isDesktop ? 240 : 150;
        const wmSource = createArabicWordmarkCanvas('سفاري', cols);
        const wmCtrl = slatCanvas(
          wmCanvas,
          [
            {
              type: 'canvas',
              el: wmSource,
              cut: 0.02,
              config: {
                xSquares: cols,
                ySquares: 60,
                blackPoint: 255,
                whitePoint: reducedMotion ? 0 : 255.5,
                bgOpacity: 0,
                fillOpacity: 1,
              },
            },
          ],
          { bg: '#120c07', fill: '#f0e2d4' }
        );
        controllers.push(wmCtrl);

        if (!reducedMotion && wmCtrl.layers[0]) {
          tweens.push(
            gsap.to(wmCtrl.layers[0].config, {
              whitePoint: 0,
              duration: 1.6,
              delay: 0.35,
              ease: 'Out',
              onUpdate: () => wmCtrl.renderOnce(),
            })
          );
        } else {
          wmCtrl.renderOnce();
        }
      }

      if (reducedMotion) return;

      // Label word-pop load animation
      if (heroLabelRef.current) {
        const words = heroLabelRef.current.querySelectorAll('.h-word');
        if (words.length > 0) {
          tweens.push(
            gsap.from(words, {
              scale: 0,
              opacity: 0,
              yPercent: gsap.utils.wrap([-150, 75, -75, 150]),
              duration: durL,
              delay: 0.25,
              stagger: { each: 0.025, from: 'random' },
              ease: 'Out',
            })
          );
        }
      }

      // Nav & info row entrance
      const entranceTargets = [heroNavRef.current, heroInfoRef.current].filter(Boolean);
      if (entranceTargets.length) {
        tweens.push(
          gsap.from(entranceTargets, {
            yPercent: 60,
            opacity: 0,
            duration: durL,
            delay: 0.3,
            stagger,
            ease: 'Out',
          })
        );
      }

      // Circular badge pop
      if (heroBadgeRef.current) {
        tweens.push(
          gsap.from(heroBadgeRef.current, {
            scale: 0,
            rotation: -25,
            opacity: 0,
            duration: durL,
            delay: 0.5,
            ease: 'Out',
          })
        );
      }

      // Scroll motion
      if (area && heroW && heroS) {
        const liftTargets = [heroLabelRef.current, wordmarkWrapRef.current].filter(Boolean);
        if (isDesktop) {
          tweens.push(
            gsap.to(liftTargets, {
              yPercent: -100,
              scale: 0.5,
              opacity: 0,
              ease: 'none',
              scrollTrigger: {
                trigger: area,
                start: 'top top',
                end: '50% bottom',
                scrub: 0.25,
              },
            })
          );

          const shrinkTl = gsap.timeline({
            scrollTrigger: {
              trigger: area,
              start: '70% bottom',
              end: 'bottom bottom',
              scrub: 1,
            },
          });
          shrinkTl.to(heroW, { scale: 0.3, ease: 'Out', duration: 1 }, 0);
          shrinkTl.to(heroS, { opacity: 0, ease: 'none', duration: 0.33 }, 0);
          tweens.push(shrinkTl);
        } else {
          tweens.push(
            gsap.to(liftTargets, {
              yPercent: -60,
              opacity: 0,
              ease: 'none',
              scrollTrigger: {
                trigger: area,
                start: 'top top',
                end: '45% bottom',
                scrub: 0.25,
              },
            })
          );
          tweens.push(
            gsap.to(heroW, {
              scale: 0.55,
              ease: 'Out',
              scrollTrigger: {
                trigger: area,
                start: '50% bottom',
                end: 'bottom bottom',
                scrub: 1,
              },
            })
          );
        }
      }
    };

    // Helper: Pause/play an egret flight timeline strictly while canvas intersects
    const bindVisibilityFlight = (
      el: Element,
      tl: GsapTweenLike
    ) => {
      tl.pause();
      const io = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting) tl.play();
            else tl.pause();
          }
        },
        { rootMargin: '15% 0px 15% 0px' }
      );
      io.observe(el);
      observers.push(io);
    };

    // 4. initScenes (.intro-over, .intro-bg, Prologue slat scene, and Wavy Band Strips)
    const initScenes = () => {
      const area = heroAreaRef.current;

      // .intro-over scene (sand bg, dark bars)
      if (introOverCanvasRef.current && area) {
        const overLayers = [
          {
            type: 'image' as const,
            src: ASSETS.hills,
            cut: 0.003,
            config: {
              x: 0,
              y: '40%',
              width: '100%',
              height: '60%',
              blackPoint: reducedMotion ? 45 : 25,
              whitePoint: reducedMotion ? 175 : 200,
              bgOpacity: 0,
            },
          },
          {
            type: 'image' as const,
            src: ASSETS.huts,
            config: {
              x: '56%',
              y: '66%',
              width: '14%',
              height: '12%',
              blackPoint: reducedMotion ? 75 : 25,
              whitePoint: reducedMotion ? 150 : 200,
              bgOpacity: 0,
            },
          },
          ...(isDesktop
            ? [
                {
                  type: 'image' as const,
                  src: ASSETS.acacia,
                  config: {
                    x: '70%',
                    y: '42%',
                    width: '43.5%',
                    height: '52%',
                    blackPoint: 55,
                    whitePoint: 175,
                    xSquares: 150,
                    ySquares: 100,
                    bgOpacity: 0,
                  },
                },
              ]
            : []),
          {
            type: 'video' as const,
            src: ASSETS.herd,
            loop: true,
            config: {
              x: 0,
              y: '72%',
              width: '72%',
              height: '32%',
              blackPoint: 15,
              whitePoint: 255,
              xSquares: 200,
              ySquares: 150,
              bgOpacity: 0,
            },
          },
          ...(isDesktop
            ? [
                {
                  type: 'image' as const,
                  src: ASSETS.cloud,
                  config: {
                    x: '5%',
                    y: '25%',
                    width: '65%',
                    height: '45vw',
                    gamma: 0.55,
                    blackPoint: 25,
                    whitePoint: 255,
                    bgOpacity: 0,
                  },
                },
              ]
            : []),
          {
            type: 'video' as const,
            src: ASSETS.egrets,
            loop: true,
            config: {
              x: reducedMotion ? '30%' : '-33.33%',
              y: '30%',
              width: isDesktop ? '33.33%' : '66.66%',
              height: isDesktop ? '33.33vw' : '66.66vw',
              blackPoint: 255,
              whitePoint: 0,
              bgOpacity: 0,
            },
          },
        ];

        const overCtrl = slatCanvas(introOverCanvasRef.current, overLayers, {
          bg: '#c09272',
          fill: '#120c07',
        });
        controllers.push(overCtrl);

        if (!reducedMotion) {
          const hillsLayer = overCtrl.layers[0];
          const hutsLayer = overCtrl.layers[1];
          const cloudLayer = isDesktop ? overCtrl.layers[4] : null;
          const egretsLayer = overCtrl.layers[overCtrl.layers.length - 1];

          const levelsTl = gsap.timeline({
            scrollTrigger: {
              trigger: introOverCanvasRef.current,
              start: '50% bottom',
              end: 'bottom top',
              scrub: true,
            },
          });
          levelsTl.to(hillsLayer.config, { blackPoint: 45, whitePoint: 175, ease: 'none' }, 0);
          levelsTl.to(hutsLayer.config, { blackPoint: 75, whitePoint: 150, ease: 'none' }, 0);
          tweens.push(levelsTl);

          if (cloudLayer) {
            const cProxy = { x: 5 };
            tweens.push(
              gsap.to(cProxy, {
                x: -30,
                ease: 'none',
                scrollTrigger: {
                  trigger: introOverCanvasRef.current,
                  start: 'top bottom',
                  end: 'bottom 50%',
                  scrub: true,
                },
                onUpdate: () => {
                  cloudLayer.config.x = `${cProxy.x}%`;
                },
              })
            );
          }

          if (egretsLayer) {
            const eProxy = { x: -33.33 };
            const flightTl = gsap.timeline({ repeat: -1, repeatDelay: 5, delay: 5 });
            flightTl.fromTo(
              eProxy,
              { x: -33.33 },
              {
                x: 100,
                duration: 5,
                ease: 'none',
                onUpdate: () => {
                  egretsLayer.config.x = `${eProxy.x}%`;
                },
              }
            );
            tweens.push(flightTl);
            bindVisibilityFlight(introOverCanvasRef.current, flightTl);
          }
        }
      }

      // .intro-bg scene (desktop only, sand bg, dark bars)
      if (isDesktop && introBgCanvasRef.current) {
        const bgCtrl = slatCanvas(
          introBgCanvasRef.current,
          [
            {
              type: 'image',
              src: ASSETS.ridge,
              config: {
                x: 0,
                y: '45%',
                width: '100%',
                height: '60%',
                blackPoint: 0,
                whitePoint: 255,
                bgOpacity: 0,
              },
            },
            {
              type: 'image',
              src: ASSETS.cloud,
              flipX: true,
              config: {
                x: '30%',
                y: 0,
                width: '65%',
                height: '45vw',
                gamma: 0.55,
                blackPoint: 25,
                whitePoint: 255,
                bgOpacity: 0,
              },
            },
            {
              type: 'video',
              src: ASSETS.egrets,
              loop: true,
              config: {
                x: reducedMotion ? '45%' : '-33.33%',
                y: 0,
                width: '33.33%',
                height: '33.33vw',
                blackPoint: 255,
                whitePoint: 0,
                bgOpacity: 0,
              },
            },
          ],
          { bg: '#c09272', fill: '#120c07' }
        );
        controllers.push(bgCtrl);

        if (!reducedMotion) {
          const cloudBg = bgCtrl.layers[1];
          const cProxy = { x: 30 };
          tweens.push(
            gsap.to(cProxy, {
              x: 60,
              ease: 'none',
              scrollTrigger: {
                trigger: introBgCanvasRef.current,
                start: 'top bottom',
                end: 'bottom 50%',
                scrub: true,
              },
              onUpdate: () => {
                cloudBg.config.x = `${cProxy.x}%`;
              },
            })
          );

          const egretsBg = bgCtrl.layers[2];
          const eProxy = { x: -33.33 };
          const bgFlight = gsap.timeline({ repeat: -1, repeatDelay: 5, delay: 2 });
          bgFlight.fromTo(
            eProxy,
            { x: -33.33 },
            {
              x: 100,
              duration: 5,
              ease: 'none',
              onUpdate: () => {
                egretsBg.config.x = `${eProxy.x}%`;
              },
            }
          );
          tweens.push(bgFlight);
          bindVisibilityFlight(introBgCanvasRef.current, bgFlight);
        }
      }

      // Section 2 — Prologue slat scene (dark bg, cream bars, inverted videos)
      if (prologueCanvasRef.current && prologueSecRef.current) {
        const pCtrl = slatCanvas(
          prologueCanvasRef.current,
          [
            {
              type: 'video',
              src: ASSETS.grow,
              loop: false,
              config: {
                x: isDesktop ? '-8%' : '-22%',
                y: isDesktop ? '8%' : '52%',
                width: isDesktop ? '36%' : '70%',
                height: isDesktop ? '90%' : '48%',
                xSquares: 125,
                ySquares: 150,
                blackPoint: 200,
                whitePoint: 25,
                bgOpacity: 0,
              },
            },
            {
              type: 'video',
              src: ASSETS.grow,
              loop: false,
              flipX: true,
              config: {
                x: isDesktop ? '62%' : '52%',
                y: isDesktop ? '40%' : '64%',
                width: isDesktop ? '24%' : '52%',
                height: isDesktop ? '58%' : '36%',
                xSquares: 125,
                ySquares: 150,
                blackPoint: 200,
                whitePoint: 25,
                bgOpacity: 0,
              },
            },
            {
              type: 'video',
              src: ASSETS.herd,
              loop: true,
              config: {
                x: isDesktop ? '8%' : '-4%',
                y: isDesktop ? '52%' : '72%',
                width: isDesktop ? '50%' : '92%',
                height: isDesktop ? '38%' : '26%',
                xSquares: 200,
                ySquares: 120,
                blackPoint: 200,
                whitePoint: 25,
                bgOpacity: 0,
              },
            },
            {
              type: 'video',
              src: ASSETS.egrets,
              loop: true,
              config: {
                x: reducedMotion ? '35%' : isDesktop ? '-20%' : '-50%',
                y: isDesktop ? '39%' : '40%',
                width: isDesktop ? '20%' : '50%',
                height: isDesktop ? '20vw' : '50vw',
                xSquares: 140,
                ySquares: 140,
                blackPoint: 255,
                whitePoint: 0,
                bgOpacity: 0,
              },
            },
          ],
          { bg: '#120c07', fill: '#f0e2d4' }
        );
        controllers.push(pCtrl);

        if (!reducedMotion) {
          const egretLayer = pCtrl.layers[3];
          const startX = isDesktop ? -20 : -50;
          const proxy = { x: startX };
          const pFlight = gsap.timeline({ repeat: -1, repeatDelay: 2 });
          pFlight.fromTo(
            proxy,
            { x: startX },
            {
              x: 100,
              duration: isDesktop ? 7 : 5,
              ease: 'none',
              onUpdate: () => {
                egretLayer.config.x = `${proxy.x}%`;
              },
            }
          );
          tweens.push(pFlight);
          bindVisibilityFlight(prologueSecRef.current, pFlight);
        }
      }

      // Wavy Slat Band Strip (Dark -> Cream #edd9cf)
      if (bandStripCanvasRef.current) {
        const bandTex = createBandStripCanvas(false);
        const bandCtrl = slatCanvas(
          bandStripCanvasRef.current,
          [
            {
              type: 'canvas',
              el: bandTex,
              cut: 0.001,
              config: {
                xSquares: 150,
                ySquares: 40,
                blackPoint: 255,
                whitePoint: 0,
                bgOpacity: 0,
              },
            },
          ],
          { bg: '#120c07', fill: '#edd9cf' }
        );
        controllers.push(bandCtrl);
      }

      // Reverse Wavy Slat Band Strip (Cream #edd9cf -> Dark Booking Section #120c07)
      if (bandStripReverseCanvasRef.current) {
        const bandRevTex = createBandStripCanvas(true);
        const bandRevCtrl = slatCanvas(
          bandStripReverseCanvasRef.current,
          [
            {
              type: 'canvas',
              el: bandRevTex,
              cut: 0.001,
              config: {
                xSquares: 150,
                ySquares: 40,
                blackPoint: 255,
                whitePoint: 0,
                bgOpacity: 0,
              },
            },
          ],
          { bg: '#edd9cf', fill: '#120c07' }
        );
        controllers.push(bandRevCtrl);
      }
    };

    // 5. initWhy (Section 3 sticky slat scene, title scale, flying tilted cards, equalizer light mode)
    const initWhy = () => {
      const sec = whySecRef.current;
      const canvas = whyCanvasRef.current;
      if (!sec || !canvas) return;

      // Turn sound icon dark ink while Section 3 is in view
      const lightTrigger = ScrollTrigger.create({
        trigger: sec,
        start: 'top 60%',
        end: 'bottom 60%',
        onEnter: () => setSoundOnLight(true),
        onLeave: () => setSoundOnLight(false),
        onEnterBack: () => setSoundOnLight(true),
        onLeaveBack: () => setSoundOnLight(false),
      });
      cleanups.push(() => lightTrigger.kill());

      // Compute design rects [x, y, w, h] in 1440x900 units to live viewport %
      const rectToPct = (r: [number, number, number, number]) => {
        const vw = Math.max(1, canvas.clientWidth || window.innerWidth);
        const vh = Math.max(1, canvas.clientHeight || window.innerHeight);
        const u = Math.min(vw / 1440, vh / 900);
        const offX = (vw - 1440 * u) * 0.5;
        const offY = (vh - 900 * u) * 0.5;
        return {
          x: `${((offX + r[0] * u) / vw) * 100}%`,
          y: `${((offY + r[1] * u) / vh) * 100}%`,
          wPct: ((r[2] * u) / vw) * 100,
          width: `${((r[2] * u) / vw) * 100}%`,
          height: `${((r[3] * u) / vh) * 100}%`,
        };
      };

      const eRect = isDesktop
        ? rectToPct([130, 102, 317, 316])
        : { x: '52%', y: '0%', wPct: 46, width: '46%', height: '18%' };
      const topTreeRect = isDesktop
        ? rectToPct([1110, 35, 300, 452])
        : { x: '62%', y: '1%', wPct: 34, width: '34%', height: '13%' };
      const botTreeRect = isDesktop
        ? rectToPct([15, 560, 200, 301])
        : { x: '2%', y: '86%', wPct: 30, width: '30%', height: '12%' };

      const wCtrl = slatCanvas(
        canvas,
        [
          {
            type: 'video',
            src: ASSETS.egrets,
            loop: true,
            config: {
              x: reducedMotion ? eRect.x : `-${eRect.wPct}%`,
              y: eRect.y,
              width: eRect.width,
              height: eRect.height,
              xSquares: 140,
              ySquares: 140,
              blackPoint: reducedMotion ? 200 : 256,
              whitePoint: reducedMotion ? 55 : 255,
              bgOpacity: 0,
            },
          },
          {
            type: 'image',
            src: ASSETS.acacia,
            flipX: true,
            config: {
              x: topTreeRect.x,
              y: topTreeRect.y,
              width: topTreeRect.width,
              height: topTreeRect.height,
              gamma: 0.6,
              xSquares: 170,
              ySquares: 150,
              blackPoint: reducedMotion ? 30 : 256,
              whitePoint: reducedMotion ? 235 : 255,
              bgOpacity: 0,
            },
          },
          {
            type: 'image',
            src: ASSETS.acacia,
            config: {
              x: botTreeRect.x,
              y: botTreeRect.y,
              width: botTreeRect.width,
              height: botTreeRect.height,
              gamma: 0.6,
              xSquares: 170,
              ySquares: 150,
              blackPoint: reducedMotion ? 30 : 256,
              whitePoint: reducedMotion ? 235 : 255,
              bgOpacity: 0,
            },
          },
        ],
        { bg: '#edd9cf', fill: '#29190c' }
      );
      controllers.push(wCtrl);

      const syncDesktopWhyRects = () => {
        if (!isDesktop) return;
        const er = rectToPct([130, 102, 317, 316]);
        const tr = rectToPct([1110, 35, 300, 452]);
        const br = rectToPct([15, 560, 200, 301]);
        wCtrl.layers[0].config.y = er.y;
        wCtrl.layers[0].config.width = er.width;
        wCtrl.layers[0].config.height = er.height;
        Object.assign(wCtrl.layers[1].config, { x: tr.x, y: tr.y, width: tr.width, height: tr.height });
        Object.assign(wCtrl.layers[2].config, { x: br.x, y: br.y, width: br.width, height: br.height });
      };
      window.addEventListener('resize', syncDesktopWhyRects);
      cleanups.push(() => window.removeEventListener('resize', syncDesktopWhyRects));

      if (reducedMotion) return;

      // Egrets fly across full viewport while Section 3 is visible
      const egretProxy = { x: -eRect.wPct };
      const whyFlight = gsap.timeline({ repeat: -1, repeatDelay: 2 });
      whyFlight.fromTo(
        egretProxy,
        { x: -eRect.wPct },
        {
          x: 100,
          duration: 7,
          ease: 'none',
          onUpdate: () => {
            wCtrl.layers[0].config.x = `${egretProxy.x}%`;
          },
        }
      );
      tweens.push(whyFlight);
      bindVisibilityFlight(sec, whyFlight);

      // Draw-in levels on scroll
      const drawTl = gsap.timeline({
        scrollTrigger: {
          trigger: sec,
          start: 'top 80%',
          end: 'top -60%',
          scrub: true,
        },
      });
      drawTl.to(wCtrl.layers[0].config, { blackPoint: 200, whitePoint: 55, ease: 'none' }, 0);
      drawTl.to(wCtrl.layers[1].config, { blackPoint: 30, whitePoint: 235, ease: 'none' }, 0);
      drawTl.to(wCtrl.layers[2].config, { blackPoint: 30, whitePoint: 235, ease: 'none' }, 0);
      tweens.push(drawTl);

      const cards = [card1Ref.current, card2Ref.current, card3Ref.current].filter(
        (c): c is HTMLButtonElement => Boolean(c)
      );

      if (isDesktop) {
        // Title scale 0 -> 1
        if (whyTitleRef.current) {
          tweens.push(
            gsap.fromTo(
              whyTitleRef.current,
              { scale: 0 },
              {
                scale: 1,
                ease: 'InOut',
                scrollTrigger: {
                  trigger: sec,
                  start: 'top 70%',
                  end: 'top -40%',
                  scrub: true,
                },
              }
            )
          );
        }

        // Flying tilted cards timeline (seed 3)
        const rand = makeSeededRandom(3);
        const cardsTl = gsap.timeline({
          scrollTrigger: {
            trigger: sec,
            start: 'top top',
            end: 'bottom bottom',
            scrub: true,
          },
        });

        cards.forEach((card, i) => {
          const signX = rand() > 0.5 ? 1 : -1;
          const signY = rand() > 0.5 ? 1 : -1;
          const signR = rand() > 0.5 ? 1 : -1;
          const rx = (10 * rand() + 20) * signX;
          const ry = 5 * signY;
          const rrot = (5 * rand() + 5) * signR;
          const rect = card.getBoundingClientRect();
          const startX = window.innerWidth - rect.left + 40;

          cardsTl.fromTo(
            card,
            {
              x: startX,
              xPercent: rx,
              yPercent: ry + 75 + (i % 2 === 0 ? 15 : -15),
              rotation: rrot,
            },
            {
              x: 0,
              xPercent: 0,
              yPercent: 0,
              rotation: 0,
              ease: 'Out',
              duration: 1,
            },
            i * 0.45
          );
        });
        // Final 0.35 hold
        cardsTl.to({}, { duration: 0.35 });
        tweens.push(cardsTl);
      } else {
        // Mobile card flips
        cards.forEach((card) => {
          tweens.push(
            gsap.from(card, {
              scale: 0,
              rotateY: -90,
              rotation: -25,
              duration: durL,
              delay: delayReveal,
              ease: 'Out',
              transformPerspective: 1000,
              scrollTrigger: {
                trigger: card,
                start: 'top 85%',
                toggleActions: 'play none none reset',
              },
            })
          );
        });
      }
    };

    // 6. initText (Prologue scroll-scrubbed quote illumination + dot labels)
    const initText = () => {
      if (reducedMotion) return;

      if (prologueQuoteRef.current && prologueSecRef.current) {
        const words = prologueQuoteRef.current.querySelectorAll('.q-word');
        if (words.length > 0) {
          tweens.push(
            gsap.from(words, {
              opacity: 0.14,
              stagger: 0.1,
              ease: 'Out',
              scrollTrigger: {
                trigger: prologueSecRef.current,
                start: 'top 75%',
                end: 'bottom 60%',
                scrub: true,
              },
            })
          );
        }
      }

      document.querySelectorAll('.reveal-pop').forEach((el) => {
        tweens.push(
          gsap.from(el, {
            scale: 0.85,
            opacity: 0,
            y: 22,
            duration: durL,
            ease: 'Out',
            scrollTrigger: {
              trigger: el,
              start: 'top 92%',
              once: true,
            },
          })
        );
      });
    };

    // 7. initMagnetic (MENU, CONSULTATION CTA, Circular Badge on hover-capable devices)
    const initMagnetic = () => {
      if (reducedMotion || !window.matchMedia('(hover: hover)').matches) return;

      const els = document.querySelectorAll<HTMLElement>('.magnetic-btn');
      els.forEach((el) => {
        const onMove = (e: MouseEvent) => {
          const r = el.getBoundingClientRect();
          const dx = (e.clientX - (r.left + r.width * 0.5)) / (r.width * 0.5);
          const dy = (e.clientY - (r.top + r.height * 0.5)) / (r.height * 0.5);
          gsap.to(el, {
            x: (e.clientX - (r.left + r.width * 0.5)) * 0.35,
            y: (e.clientY - (r.top + r.height * 0.5)) * 0.35,
            rotation: dx * 4,
            duration: 0.6,
            ease: 'power3.out',
          });
          void dy;
        };
        const onLeave = () => {
          gsap.to(el, {
            x: 0,
            y: 0,
            rotation: 0,
            duration: 1.2,
            ease: 'elastic.out(1, 0.3)',
          });
        };
        el.addEventListener('mousemove', onMove);
        el.addEventListener('mouseleave', onLeave);
        cleanups.push(() => {
          el.removeEventListener('mousemove', onMove);
          el.removeEventListener('mouseleave', onLeave);
        });
      });
    };

    // Start everything strictly after fonts load (with 2.5s safety fallback)
    const waitFonts = Promise.race([
      Promise.allSettled([
        document.fonts.load('800 100px "Changa"'),
        document.fonts.load('700 40px "Amiri"'),
        document.fonts.load('700 20px "Cairo"'),
      ]),
      new Promise((resolve) => window.setTimeout(resolve, 2500)),
    ]);

    waitFonts.then(() => {
      if (cancelled) return;
      initScrollVideo();
      initHeroMotion();
      initScenes();
      initWhy();
      initText();
      initMagnetic();
      ScrollTrigger.refresh();
    });

    return () => {
      cancelled = true;
      tweens.forEach((t) => t.kill());
      observers.forEach((o) => o.disconnect());
      controllers.forEach((c) => c.destroy());
      ScrollTrigger.getAll().forEach((st) => st.kill());
      cleanups.forEach((fn) => fn());
    };
  }, []);

  return (
    <div id="top" className="min-h-screen bg-[#120c07] text-[#f0e2d4] selection:bg-[#c9926a] selection:text-[#120c07]">
      {/* =================================================================
          SECTION 1 — HERO (400vh scroll area, sand #c09272)
          ================================================================= */}
      <section ref={heroAreaRef} className="hero-scroll-area" aria-label="واجهة سفاري الرئيسية">
        {/* Background Slat Scene (Desktop 200vh..400vh, z 0) */}
        <div className="intro-bg" aria-hidden="true">
          <canvas ref={introBgCanvasRef} />
        </div>

        {/* Sticky Cinema Window (z 1) */}
        <div ref={heroWrapRef} className="hero-w">
          <canvas ref={heroVideoCanvasRef} className="hero-video" />
          <img
            src={ASSETS.plate1400}
            alt="ساحة مخيم سفاري الذهبي"
            className="hero-plate-mobile"
            referrerPolicy="no-referrer"
          />

          <div ref={heroOverlayRef} className="hero-s">
            {/* Top Navigation Bar */}
            <header ref={heroNavRef} className="hero-nav">
              <div className="hero-nav-group">
                <button
                  type="button"
                  onClick={() => setNavDrawerOpen(true)}
                  className="burger-btn lbl magnetic-btn"
                  aria-label="فتح القائمة"
                >
                  <span className="burger-lines" aria-hidden="true" />
                  <span>القائمة</span>
                </button>
                <a
                  href="#prologue"
                  onClick={(e) => {
                    e.preventDefault();
                    scrollToTarget('#prologue');
                  }}
                  className="nav-link-item lbl desktop-only-nav"
                >
                  عن سفاري
                </a>
                <a
                  href="#why"
                  onClick={(e) => {
                    e.preventDefault();
                    scrollToTarget('#why');
                  }}
                  className="nav-link-item lbl desktop-only-nav"
                >
                  الوجهات
                </a>
              </div>

              <a
                href="#top"
                onClick={(e) => {
                  e.preventDefault();
                  scrollToTarget('#top');
                }}
                className="nav-logo"
              >
                سفاري
              </a>

              <div className="hero-nav-right">
                <button
                  type="button"
                  onClick={() => setMyTicketsOpen(true)}
                  className="nav-link-item lbl desktop-only-nav"
                >
                  تذاكري{bookedTickets.length > 0 ? ` (${bookedTickets.length})` : ''}
                </button>
                <a
                  href="#booking"
                  onClick={(e) => {
                    e.preventDefault();
                    scrollToTarget('#booking');
                  }}
                  className="cta-pill magnetic-btn"
                >
                  احجز تذكرتك
                </a>
              </div>
            </header>

            {/* Hero Kicker Label */}
            <p ref={heroLabelRef} className="hero-label lbl">
              {HERO_LABEL_TEXT.split(' ').map((word, idx) => (
                <span key={idx} className="h-word inline-block ml-[0.32em]">
                  {word}
                </span>
              ))}
            </p>

            {/* Circular Magnetic Badge */}
            <a
              ref={heroBadgeRef}
              href="#booking"
              onClick={(e) => {
                e.preventDefault();
                scrollToTarget('#booking');
              }}
              className="hero-badge lbl magnetic-btn"
            >
              <span>احجز رحلتك</span>
              <span>مع سفاري</span>
            </a>

            {/* Monumental WebGL Slat Wordmark ("سفاري" with vertical slats & drips) */}
            <div ref={wordmarkWrapRef} className="wordmark-w" aria-label="سفاري">
              <canvas ref={wordmarkCanvasRef} />
            </div>

            {/* Bottom 3-Column Info Row */}
            <div ref={heroInfoRef} className="hero-info-row lbl">
              <div className="hero-info-col">
                <div className="hero-info-title">سفاري الصحراء</div>
                <div className="hero-info-sub">سيوة · الصحراء البيضاء · سيناء</div>
              </div>
              <div className="hero-info-col">
                <div className="hero-info-title">الأماكن التاريخية</div>
                <div className="hero-info-sub">الأهرامات · الكرنك · أبو سمبل</div>
              </div>
              <div className="hero-info-col">
                <div className="hero-info-title">أشهر الملاهي</div>
                <div className="hero-info-sub">دريم بارك · زيد بارك · الغردقة</div>
              </div>
            </div>
          </div>
        </div>

        {/* Foreground Slat Scene (200vh..400vh desktop, 100vh..200vh mobile, z 2) */}
        <div className="intro-over" aria-hidden="true">
          <canvas ref={introOverCanvasRef} />
        </div>
      </section>

      {/* =================================================================
          SECTION 2 — PROLOGUE (118vh, dark #120c07, z 3)
          ================================================================= */}
      <section id="prologue" ref={prologueSecRef} className="prologue-sec">
        <canvas ref={prologueCanvasRef} className="prologue-canvas" aria-hidden="true" />

        <div className="prologue-quote-box">
          <p ref={prologueQuoteRef} className="prologue-quote">
            {PROLOGUE_TEXT.split(' ').map((word, idx) => (
              <span key={idx} className="q-word">
                {word}
              </span>
            ))}
          </p>
        </div>

        <div className="prologue-bottom-lbl dot-label reveal-pop">المقدمة</div>
      </section>

      {/* Wavy Slat Band Transition Strip (Dark -> Stage Cream) */}
      <div className="band-strip" aria-hidden="true">
        <canvas ref={bandStripCanvasRef} />
      </div>

      {/* =================================================================
          SECTION 3 — WHY SAFARI / THREE WORLDS OF EGYPT (300vh, stage #edd9cf)
          ================================================================= */}
      <section id="why" ref={whySecRef} className="why-sec">
        <div className="why-sticky">
          <canvas ref={whyCanvasRef} className="why-canvas" aria-hidden="true" />

          <div className="why-frame">
            <div ref={whyTitleRef} className="why-title-block">
              <div className="why-uniq-lbl dot-label reveal-pop">ثلاثة عوالم في تذكرة واحدة</div>
              <h2 className="why-heading">
                <span>لماذا سفاري</span>
                <span className="why-heading-l2">وجهتك الأولى</span>
              </h2>
            </div>

            {/* Card 1: Desert Safari */}
            <button
              ref={card1Ref}
              type="button"
              onClick={() => jumpToCategory('safari')}
              aria-label="تصفح تذاكر السفاري والصحراء"
              className="why-card why-c1"
            >
              <img
                src="/src/assets/images/egypt_siwa_safari_1795796224197.jpg"
                alt="سفاري واحة سيوة وبحر الرمال الأعظم"
                referrerPolicy="no-referrer"
              />
              <div className="why-card-scrim">
                <span className="why-card-kicker">01 · رحلات الدفع الرباعي والتخييم</span>
                <span className="why-card-title">عالم السفاري والواحات</span>
              </div>
              <span className="why-card-arrow" aria-hidden="true" />
            </button>

            {/* Card 2: Historical Landmarks */}
            <button
              ref={card2Ref}
              type="button"
              onClick={() => jumpToCategory('historical')}
              aria-label="تصفح تذاكر الأماكن التاريخية"
              className="why-card why-c2"
            >
              <img
                src="/src/assets/images/egypt_pyramids_giza_1795796223136.jpg"
                alt="أهرامات الجيزة والمعابد المصرية"
                referrerPolicy="no-referrer"
              />
              <div className="why-card-scrim">
                <span className="why-card-kicker">02 · الحضارة الخالدة</span>
                <span className="why-card-title">الأماكن التاريخية</span>
              </div>
              <span className="why-card-arrow" aria-hidden="true" />
            </button>

            {/* Card 3: Theme & Water Parks */}
            <button
              ref={card3Ref}
              type="button"
              onClick={() => jumpToCategory('parks')}
              aria-label="تصفح تذاكر الملاهي والمدن الترفيهية"
              className="why-card why-c3"
            >
              <img
                src="/src/assets/images/egypt_theme_park_cairo_1795796228657.jpg"
                alt="أشهر مدن الملاهي والألعاب المائية في مصر"
                referrerPolicy="no-referrer"
              />
              <div className="why-card-scrim">
                <span className="why-card-kicker">03 · الترفيه والألعاب المائية</span>
                <span className="why-card-title">عالم الملاهي والترفيه</span>
              </div>
              <span className="why-card-arrow" aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>

      {/* Reverse Wavy Slat Band Transition Strip (Stage Cream -> Deep Dark Booking Hub) */}
      <div className="band-strip-reverse" aria-hidden="true">
        <canvas ref={bandStripReverseCanvasRef} />
      </div>

      {/* =================================================================
          SECTION 4 — COMPLETE EGYPT TICKET BOOKING HUB
          ================================================================= */}
      <BookingSection
        activeCategory={activeCategory}
        onCategoryChange={setActiveCategory}
        onSelectDestination={(dest) => {
          setViewingTicket(null);
          setSelectedDestination(dest);
        }}
        onOpenMyTickets={() => setMyTicketsOpen(true)}
        bookedCount={bookedTickets.length}
      />

      {/* Quiet Editorial Footer */}
      <footer className="bg-[#0d0805] border-t border-[#f0e2d4]/10 text-[#f0e2d4]/70 py-12 px-4 sm:px-8 lg:px-14">
        <div className="max-w-[1320px] mx-auto flex flex-col md:flex-row items-start md:items-center justify-between gap-8">
          <div>
            <div className="font-wide-brand text-2xl font-extrabold text-[#f0e2d4]">سفاري</div>
            <p className="mt-1.5 text-xs text-[#f0e2d4]/55 max-w-sm leading-relaxed">
              منصتك المتكاملة لحجز تذاكر رحلات السفاري، المعالم التاريخية، وأشهر مدن الملاهي في مصر.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-xs font-semibold">
            <button
              type="button"
              onClick={() => jumpToCategory('safari')}
              className="hover:text-[#c9926a] transition-colors cursor-pointer"
            >
              تذاكر السفاري
            </button>
            <button
              type="button"
              onClick={() => jumpToCategory('historical')}
              className="hover:text-[#c9926a] transition-colors cursor-pointer"
            >
              الأماكن التاريخية
            </button>
            <button
              type="button"
              onClick={() => jumpToCategory('parks')}
              className="hover:text-[#c9926a] transition-colors cursor-pointer"
            >
              تذاكر الملاهي
            </button>
            <button
              type="button"
              onClick={() => setMyTicketsOpen(true)}
              className="hover:text-[#c9926a] transition-colors cursor-pointer"
            >
              تذاكري المحجوزة
            </button>
          </div>

          <div className="text-xs text-[#f0e2d4]/45 tabular-nums">
            © {new Date().getFullYear()} سفاري مصر · خدمة العملاء 19842
          </div>
        </div>
      </footer>

      {/* Fixed 5-bar Sound Equalizer Toggle */}
      <button
        type="button"
        onClick={handleToggleSound}
        aria-label={soundActive ? 'إيقاف الصوت المحيطي' : 'تشغيل الصوت المحيطي الصحراوي'}
        aria-pressed={soundActive}
        title={soundActive ? 'إيقاف الصوت المحيطي' : 'تشغيل الصوت المحيطي'}
        className={`sound-btn ${soundActive ? '' : 'off'} ${soundOnLight ? 'on-light' : ''}`}
      >
        <span className="eq-bar" />
        <span className="eq-bar" />
        <span className="eq-bar" />
        <span className="eq-bar" />
        <span className="eq-bar" />
      </button>

      {/* Modals & Drawers */}
      {(selectedDestination || viewingTicket) && (
        <BookingModal
          destination={
            selectedDestination ??
            DESTINATIONS.find((d) => d.id === viewingTicket?.destinationId) ??
            null
          }
          existingTicket={viewingTicket}
          onClose={() => {
            setSelectedDestination(null);
            setViewingTicket(null);
          }}
          onBookingConfirmed={handleBookingConfirmed}
        />
      )}

      <MyTicketsDrawer
        open={myTicketsOpen}
        tickets={bookedTickets}
        onClose={() => setMyTicketsOpen(false)}
        onViewTicket={(ticket) => {
          setMyTicketsOpen(false);
          setSelectedDestination(null);
          setViewingTicket(ticket);
        }}
        onCancelTicket={handleCancelTicket}
      />

      <NavDrawer
        open={navDrawerOpen}
        bookedCount={bookedTickets.length}
        onClose={() => setNavDrawerOpen(false)}
        onNavigateSection={scrollToTarget}
        onJumpCategory={jumpToCategory}
        onOpenMyTickets={() => setMyTicketsOpen(true)}
      />
    </div>
  );
}
