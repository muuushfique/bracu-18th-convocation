"use client";

import { useRef, useState } from "react";
import {
  motion,
  useScroll,
  useTransform,
  useSpring,
} from "framer-motion";
import { Volume2, VolumeX, Pause, Play, ArrowDown } from "lucide-react";
import Magnetic from "./Magnetic";

export default function HeroSection() {
  const containerRef = useRef<HTMLElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [muted, setMuted] = useState(true);
  const [paused, setPaused] = useState(false);

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start start", "end start"],
  });

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 120,
    damping: 26,
    mass: 0.35,
  });

  // Editorial scroll choreography: cinema frame gently scales and insets into an archival plate
  const frameScale = useTransform(smoothProgress, [0, 1], [1, 0.91]);
  const frameRadius = useTransform(smoothProgress, [0, 1], [0, 28]);
  const videoScale = useTransform(smoothProgress, [0, 1], [1.02, 1.14]);
  const titleY = useTransform(smoothProgress, [0, 1], [0, -75]);
  const titleOpacity = useTransform(smoothProgress, [0, 0.65], [1, 0]);

  const toggleMute = () => {
    const v = videoRef.current;
    if (!v) return;
    v.muted = !v.muted;
    setMuted(v.muted);
  };

  const togglePlay = () => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) {
      void v.play();
      setPaused(false);
    } else {
      v.pause();
      setPaused(true);
    }
  };

  const scrollToQuartet = () => {
    const el = document.getElementById("quartet");
    el?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <section
      ref={containerRef}
      className="relative h-[100svh] min-h-[680px] w-full overflow-hidden bg-[#F6F4EF]"
    >
      <motion.div
        style={{
          scale: frameScale,
          borderRadius: frameRadius,
        }}
        className="relative h-full w-full overflow-hidden bg-[#141311] origin-center will-change-transform"
      >
        <motion.video
          ref={videoRef}
          style={{ scale: videoScale }}
          autoPlay
          muted
          loop
          playsInline
          preload="auto"
          poster="https://res.cloudinary.com/qkr7tieb/video/upload/so_0,f_jpg,q_auto,w_1400/v1796662361/convocation/mushfique/nzyptektj9kgrdyper5f.jpg"
          className="h-full w-full object-cover will-change-transform"
        >
          <source
            src="https://res.cloudinary.com/qkr7tieb/video/upload/q_auto,f_auto/v1796662361/convocation/mushfique/nzyptektj9kgrdyper5f.mp4"
            type="video/mp4"
          />
          <source src="/videos/bracu-hero.mp4" type="video/mp4" />
        </motion.video>

        {/* Refined editorial film vignette so serif typography breathes cleanly */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/45 via-black/15 to-black/62"
        />

        {/* Editorial top-left / bottom metadata & headline */}
        <motion.div
          style={{ y: titleY, opacity: titleOpacity }}
          className="absolute inset-0 flex flex-col justify-between px-6 md:px-12 pt-28 pb-10 md:pb-14 max-w-[1440px] mx-auto"
        >
          <div className="flex items-center justify-between text-[#F6F4EF]/75">
            <motion.p
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.9, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="font-mono text-[10px] md:text-[11px] tracking-[0.24em] uppercase"
            >
              BRAC University &middot; Dhaka
            </motion.p>
            <motion.p
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.9, delay: 0.3, ease: [0.22, 1, 0.36, 1] }}
              className="hidden sm:block font-mono text-[10px] md:text-[11px] tracking-[0.24em] uppercase"
            >
              23.7805° N, 90.4074° E
            </motion.p>
          </div>

          <div className="max-w-4xl">
            <div className="overflow-hidden">
              <motion.p
                initial={{ y: "100%", opacity: 0 }}
                animate={{ y: "0%", opacity: 1 }}
                transition={{
                  duration: 0.95,
                  delay: 0.25,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="font-mono text-[11px] tracking-[0.26em] uppercase text-[#F6F4EF]/75 mb-4"
              >
                An Archival Film &amp; Photography Collection
              </motion.p>
            </div>

            <h1 className="font-serif text-[#F6F4EF] font-light tracking-[-0.025em] leading-[0.94] text-[clamp(3.1rem,8.2vw,7.4rem)]">
              <span className="block overflow-hidden pb-1">
                <motion.span
                  initial={{ y: "105%" }}
                  animate={{ y: "0%" }}
                  transition={{
                    duration: 1.05,
                    delay: 0.35,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  className="block"
                >
                  Four Friends,
                </motion.span>
              </span>
              <span className="block overflow-hidden pb-2">
                <motion.span
                  initial={{ y: "105%" }}
                  animate={{ y: "0%" }}
                  transition={{
                    duration: 1.05,
                    delay: 0.48,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  className="block italic font-light text-[#EFE6D8]"
                >
                  One Convocation.
                </motion.span>
              </span>
            </h1>
          </div>

          {/* Bottom bar: scroll cue + tactile cinema controls */}
          <div className="flex items-end justify-between gap-6">
            <Magnetic strength={0.2}>
              <button
                type="button"
                onClick={scrollToQuartet}
                data-cursor="SCROLL"
                className="group flex items-center gap-3 text-[#F6F4EF]/85 hover:text-[#F6F4EF] transition-colors cursor-pointer"
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-full border border-[#F6F4EF]/30 group-hover:border-[#F6F4EF]/80 transition-colors">
                  <ArrowDown className="h-4 w-4 transition-transform duration-500 group-hover:translate-y-0.5" />
                </span>
                <span className="font-mono text-[10px] tracking-[0.22em] uppercase">
                  Enter the Archive
                </span>
              </button>
            </Magnetic>

            <div className="flex items-center gap-2.5">
              <Magnetic strength={0.22}>
                <button
                  type="button"
                  onClick={togglePlay}
                  aria-label={paused ? "Play hero film" : "Pause hero film"}
                  data-cursor={paused ? "PLAY" : "PAUSE"}
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-[#F6F4EF]/25 bg-black/20 backdrop-blur-md text-[#F6F4EF]/85 hover:text-[#F6F4EF] hover:border-[#F6F4EF]/60 transition-all cursor-pointer"
                >
                  {paused ? (
                    <Play className="h-3.5 w-3.5 translate-x-[1px]" />
                  ) : (
                    <Pause className="h-3.5 w-3.5" />
                  )}
                </button>
              </Magnetic>

              <Magnetic strength={0.22}>
                <button
                  type="button"
                  onClick={toggleMute}
                  aria-label={muted ? "Unmute hero film" : "Mute hero film"}
                  data-cursor={muted ? "SOUND ON" : "MUTE"}
                  className="flex h-10 px-4 items-center gap-2 rounded-full border border-[#F6F4EF]/25 bg-black/20 backdrop-blur-md text-[#F6F4EF]/85 hover:text-[#F6F4EF] hover:border-[#F6F4EF]/60 transition-all cursor-pointer"
                >
                  {muted ? (
                    <VolumeX className="h-3.5 w-3.5" />
                  ) : (
                    <Volume2 className="h-3.5 w-3.5" />
                  )}
                  <span className="hidden sm:inline font-mono text-[10px] tracking-[0.18em] uppercase">
                    {muted ? "Muted" : "Audio"}
                  </span>
                </button>
              </Magnetic>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </section>
  );
}
