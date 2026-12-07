"use client";

import { useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, ChevronLeft, ChevronRight, Download, Trash2 } from "lucide-react";
import type { AdaptivePalette, MediaItem } from "@/lib/people";

interface LightboxProps {
  items: MediaItem[];
  activeIndex: number | null;
  palette: AdaptivePalette;
  onClose: () => void;
  onNavigate: (index: number) => void;
  onDelete?: (item: MediaItem) => void;
}

export default function Lightbox({
  items,
  activeIndex,
  palette,
  onClose,
  onNavigate,
  onDelete,
}: LightboxProps) {
  const item =
    activeIndex !== null && items[activeIndex] ? items[activeIndex] : null;

  useEffect(() => {
    if (activeIndex === null) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") {
        onNavigate((activeIndex + 1) % items.length);
      }
      if (e.key === "ArrowLeft") {
        onNavigate((activeIndex - 1 + items.length) % items.length);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeIndex, items.length, onClose, onNavigate]);

  return (
    <AnimatePresence>
      {item && activeIndex !== null && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3 }}
          onClick={onClose}
          className="fixed inset-0 z-[110] flex flex-col justify-between bg-[#11100E]/95 backdrop-blur-2xl text-[#F6F4EF] p-4 md:p-8"
        >
          {/* Adaptive ambient glow behind active photograph */}
          <div
            aria-hidden="true"
            style={{ backgroundColor: palette.aura }}
            className="pointer-events-none fixed inset-1/4 rounded-full blur-[120px] opacity-60"
          />

          {/* Top bar */}
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative z-10 flex items-center justify-between"
          >
            <div className="flex items-center gap-3 font-mono text-[11px] tracking-[0.22em] uppercase text-[#F6F4EF]/70">
              <span>
                {String(activeIndex + 1).padStart(2, "0")} /{" "}
                {String(items.length).padStart(2, "0")}
              </span>
              {item.moment && (
                <>
                  <span>&middot;</span>
                  <span>{item.moment}</span>
                </>
              )}
            </div>

            <div className="flex items-center gap-2">
              <a
                href={item.url}
                download
                target="_blank"
                rel="noreferrer"
                aria-label="Download original"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 hover:bg-white/10 transition-colors"
              >
                <Download className="h-4 w-4" />
              </a>

              {onDelete && item.source !== "curated" && (
                <button
                  type="button"
                  onClick={() => onDelete(item)}
                  aria-label="Delete frame"
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 hover:bg-rose-500/20 hover:border-rose-400/50 transition-colors cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}

              <button
                type="button"
                onClick={onClose}
                aria-label="Close lightbox"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 hover:bg-white/10 transition-colors cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Centerpiece frame */}
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative z-10 flex flex-1 items-center justify-center my-4 min-h-0"
          >
            {items.length > 1 && (
              <button
                type="button"
                onClick={() =>
                  onNavigate((activeIndex - 1 + items.length) % items.length)
                }
                aria-label="Previous frame"
                className="hidden sm:flex absolute left-0 md:left-4 h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-black/30 hover:bg-white/15 transition-colors cursor-pointer"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
            )}

            <motion.div
              key={item.id}
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              className="max-h-[76svh] max-w-[88vw] md:max-w-[78vw] flex items-center justify-center"
            >
              {item.resourceType === "video" ? (
                <video
                  src={item.url}
                  controls
                  autoPlay
                  playsInline
                  className="max-h-[76svh] max-w-full rounded-[4px] shadow-2xl"
                />
              ) : (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={item.url}
                  alt={item.caption || "Convocation frame"}
                  className="max-h-[76svh] max-w-full object-contain rounded-[4px] shadow-2xl"
                />
              )}
            </motion.div>

            {items.length > 1 && (
              <button
                type="button"
                onClick={() => onNavigate((activeIndex + 1) % items.length)}
                aria-label="Next frame"
                className="hidden sm:flex absolute right-0 md:right-4 h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-black/30 hover:bg-white/15 transition-colors cursor-pointer"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            )}
          </div>

          {/* Bottom caption & dimensions */}
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative z-10 flex flex-col sm:flex-row items-start sm:items-end justify-between gap-2 border-t border-white/10 pt-4"
          >
            <p className="font-serif text-lg md:text-xl font-light text-[#F6F4EF]/90">
              {item.caption || "Untitled Convocation Frame"}
            </p>
            <p className="font-mono text-[10px] tracking-[0.2em] uppercase text-[#F6F4EF]/55">
              {item.width} &times; {item.height} &middot;{" "}
              {item.resourceType === "video" ? "Film" : "Still"}
            </p>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
