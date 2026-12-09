"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  X,
  ChevronLeft,
  ChevronRight,
  Download,
  Trash2,
  Pencil,
  Check,
  Lock,
  Sparkles,
  Unlock,
} from "lucide-react";
import { MOMENTS, type AdaptivePalette, type MediaItem } from "@/lib/people";
import {
  clearSavedPasscode,
  getSavedPasscode,
} from "@/lib/passcode-client";

interface LightboxProps {
  items: MediaItem[];
  activeIndex: number | null;
  personName?: string;
  palette: AdaptivePalette;
  passcodeRequired?: boolean;
  onClose: () => void;
  onNavigate: (index: number) => void;
  onDelete?: (item: MediaItem) => void;
  onUpdate?: (
    item: MediaItem,
    updates: { caption?: string; moment?: string; passcode?: string }
  ) => Promise<{ ok: boolean; error?: string; unauthorized?: boolean }>;
}

export default function Lightbox({
  items,
  activeIndex,
  personName,
  palette,
  passcodeRequired = false,
  onClose,
  onNavigate,
  onDelete,
  onUpdate,
}: LightboxProps) {
  const item =
    activeIndex !== null && items[activeIndex] ? items[activeIndex] : null;

  const [editing, setEditing] = useState(false);
  const [draftCaption, setDraftCaption] = useState("");
  const [draftMoment, setDraftMoment] = useState("");
  const [draftPasscode, setDraftPasscode] = useState("");
  const [showPasscodeInput, setShowPasscodeInput] = useState(false);
  const [saving, setSaving] = useState(false);
  const [generatingAi, setGeneratingAi] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  const openEditor = () => {
    if (!item) return;
    const saved = getSavedPasscode();
    setDraftCaption(item.caption || "");
    setDraftMoment(item.moment || "Ceremony");
    setDraftPasscode(saved);
    setShowPasscodeInput(passcodeRequired && item.source === "cloudinary" && !saved);
    setEditError(null);
    setEditing(true);
  };

  const closeEditor = () => {
    setEditing(false);
    setEditError(null);
    setSaving(false);
    setGeneratingAi(false);
  };

  useEffect(() => {
    setEditing(false);
    setEditError(null);
    setSaving(false);
    setGeneratingAi(false);
  }, [activeIndex]);

  useEffect(() => {
    if (activeIndex === null) return;

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isInput =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable);

      if (e.key === "Escape") {
        if (editing) {
          closeEditor();
        } else {
          onClose();
        }
        return;
      }

      if (isInput || editing) return;

      if (e.key === "ArrowRight") {
        onNavigate((activeIndex + 1) % items.length);
      }
      if (e.key === "ArrowLeft") {
        onNavigate((activeIndex - 1 + items.length) % items.length);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeIndex, items.length, onClose, onNavigate, editing]);

  const handleGenerateAiCaption = async () => {
    if (!item || generatingAi) return;
    const targetUrl = item.thumbnailUrl || item.url;
    if (!targetUrl) return;

    setGeneratingAi(true);
    setEditError(null);

    try {
      const res = await fetch("/api/ai/caption", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          imageUrl: targetUrl,
          personName,
          isVideo: item.resourceType === "video",
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        caption?: string;
        moment?: string;
        error?: string;
      };
      if (res.ok && json.ok && json.caption) {
        setDraftCaption(json.caption);
        if (json.moment) setDraftMoment(json.moment);
      } else {
        setEditError(json.error || "Could not generate AI caption.");
      }
    } catch {
      setEditError("Network error while generating AI caption.");
    } finally {
      setGeneratingAi(false);
    }
  };

  const handleSave = async () => {
    if (!item || !onUpdate || saving) return;
    const codeToUse = (draftPasscode || getSavedPasscode()).trim();
    if (passcodeRequired && item.source === "cloudinary" && !codeToUse) {
      setShowPasscodeInput(true);
      setEditError("Enter your passcode once to unlock editing on this device.");
      return;
    }

    setSaving(true);
    setEditError(null);

    const result = await onUpdate(item, {
      caption: draftCaption.trim() || undefined,
      moment: draftMoment.trim() || "Ceremony",
      passcode: codeToUse,
    });

    setSaving(false);
    if (result.ok) {
      setShowPasscodeInput(false);
      setEditing(false);
    } else {
      if (result.unauthorized) {
        setDraftPasscode("");
        setShowPasscodeInput(true);
      }
      setEditError(result.error || "Could not save changes.");
    }
  };

  return (
    <AnimatePresence>
      {item && activeIndex !== null && (
        <motion.div
          data-lenis-prevent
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
              {onUpdate && item.source !== "curated" && (
                <button
                  type="button"
                  onClick={() => (editing ? closeEditor() : openEditor())}
                  aria-label="Edit caption and tag"
                  title="Edit caption & tag"
                  className={`flex h-9 w-9 items-center justify-center rounded-full border transition-colors cursor-pointer ${
                    editing
                      ? "border-[#F6F4EF] bg-[#F6F4EF] text-[#11100E]"
                      : "border-white/15 hover:bg-white/10"
                  }`}
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
              )}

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
            {items.length > 1 && !editing && (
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
              className={`max-w-[88vw] md:max-w-[78vw] flex items-center justify-center ${
                editing ? "max-h-[52svh]" : "max-h-[76svh]"
              }`}
            >
              {item.resourceType === "video" ? (
                <video
                  src={item.url}
                  controls
                  autoPlay
                  playsInline
                  className={`${
                    editing ? "max-h-[52svh]" : "max-h-[76svh]"
                  } max-w-full rounded-[4px] shadow-2xl`}
                />
              ) : (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={item.url}
                  alt={item.caption || "Convocation frame"}
                  className={`${
                    editing ? "max-h-[52svh]" : "max-h-[76svh]"
                  } max-w-full object-contain rounded-[4px] shadow-2xl`}
                />
              )}
            </motion.div>

            {items.length > 1 && !editing && (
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

          {/* Bottom bar: inline AI + Caption/Tag Editor OR static metadata */}
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative z-10 border-t border-white/10 pt-4"
          >
            {editing ? (
              <div className="mx-auto max-w-3xl space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label
                        htmlFor="edit-caption-input"
                        className="font-mono text-[10px] tracking-[0.2em] uppercase text-[#F6F4EF]/55"
                      >
                        Caption
                      </label>
                      <button
                        type="button"
                        onClick={handleGenerateAiCaption}
                        disabled={generatingAi}
                        className="inline-flex items-center gap-1 rounded-full bg-white/10 hover:bg-white/20 px-2.5 py-0.5 font-mono text-[10px] tracking-[0.14em] uppercase text-[#F6F4EF] transition-colors disabled:opacity-50 cursor-pointer"
                      >
                        <Sparkles className="h-3 w-3" />
                        {generatingAi ? "Looking..." : "AI Caption"}
                      </button>
                    </div>
                    <input
                      id="edit-caption-input"
                      type="text"
                      value={draftCaption}
                      onChange={(e) => setDraftCaption(e.target.value)}
                      placeholder="Add a caption or click AI Caption..."
                      className="w-full rounded-lg border border-white/15 bg-white/[0.06] px-3 py-2 text-sm text-[#F6F4EF] placeholder:text-white/35 focus:outline-none focus:border-white/40"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="edit-moment-input"
                      className="block font-mono text-[10px] tracking-[0.2em] uppercase text-[#F6F4EF]/55 mb-1.5"
                    >
                      Tag / Moment
                    </label>
                    <input
                      id="edit-moment-input"
                      type="text"
                      value={draftMoment}
                      onChange={(e) => setDraftMoment(e.target.value)}
                      placeholder="e.g., Ceremony, Cap Toss, Candid..."
                      className="w-full rounded-lg border border-white/15 bg-white/[0.06] px-3 py-2 text-sm text-[#F6F4EF] placeholder:text-white/35 focus:outline-none focus:border-white/40"
                    />
                  </div>
                </div>

                {/* Quick tag pills + persistent unlock state + Save/Cancel */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {MOMENTS.map((m) => {
                      const active =
                        draftMoment.trim().toLowerCase() === m.toLowerCase();
                      return (
                        <button
                          key={m}
                          type="button"
                          onClick={() => setDraftMoment(m)}
                          className={`rounded-full border px-2.5 py-1 text-[11px] transition-colors cursor-pointer ${
                            active
                              ? "border-[#F6F4EF] bg-[#F6F4EF] text-[#11100E]"
                              : "border-white/15 text-[#F6F4EF]/75 hover:border-white/40"
                          }`}
                        >
                          {m}
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {passcodeRequired && item.source === "cloudinary" && (
                      showPasscodeInput ? (
                        <div className="relative flex items-center">
                          <Lock className="pointer-events-none absolute left-2.5 h-3 w-3 text-white/45" />
                          <input
                            type="password"
                            value={draftPasscode}
                            onChange={(e) => setDraftPasscode(e.target.value)}
                            placeholder="Passcode (saved once)"
                            className="w-44 rounded-full border border-white/15 bg-white/[0.06] pl-7 pr-3 py-1.5 text-xs text-[#F6F4EF] placeholder:text-white/35 focus:outline-none focus:border-white/40"
                          />
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            clearSavedPasscode();
                            setDraftPasscode("");
                            setShowPasscodeInput(true);
                          }}
                          title="Passcode remembered on this device — click to switch"
                          className="inline-flex items-center gap-1.5 rounded-full border border-white/15 px-3 py-1.5 font-mono text-[10px] tracking-[0.14em] uppercase text-emerald-300/90 hover:border-white/35 cursor-pointer"
                        >
                          <Unlock className="h-3 w-3" />
                          Unlocked
                        </button>
                      )
                    )}

                    <button
                      type="button"
                      onClick={closeEditor}
                      disabled={saving}
                      className="rounded-full px-3.5 py-1.5 font-mono text-[10px] tracking-[0.18em] uppercase text-white/65 hover:text-white cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={handleSave}
                      disabled={saving}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#F6F4EF] text-[#11100E] px-4 py-1.5 font-mono text-[10px] tracking-[0.18em] uppercase hover:opacity-90 disabled:opacity-45 cursor-pointer"
                    >
                      <Check className="h-3 w-3" />
                      {saving ? "Saving..." : "Save"}
                    </button>
                  </div>
                </div>

                {editError && (
                  <p className="text-xs text-rose-300">{editError}</p>
                )}
              </div>
            ) : (
              <div className="flex flex-col sm:flex-row items-start sm:items-end justify-between gap-2">
                <p className="font-serif text-lg md:text-xl font-light text-[#F6F4EF]/90">
                  {item.caption || "Untitled Convocation Frame"}
                </p>
                <p className="font-mono text-[10px] tracking-[0.2em] uppercase text-[#F6F4EF]/55">
                  {item.width} &times; {item.height} &middot;{" "}
                  {item.resourceType === "video" ? "Film" : "Still"}
                </p>
              </div>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
