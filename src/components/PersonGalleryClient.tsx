"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  Plus,
  LayoutGrid,
  List,
  Play,
  Sparkles,
} from "lucide-react";
import {
  PEOPLE,
  getCuratedPlaceholder,
  type AdaptivePalette,
  type MediaItem,
  type PersonProfile,
} from "@/lib/people";
import { extractAdaptivePalette } from "@/lib/color-engine";
import {
  deleteLocalMedia,
  listLocalMedia,
  updateLocalMedia,
} from "@/lib/local-store";
import Navbar from "./Navbar";
import Magnetic from "./Magnetic";
import UploadModal from "./UploadModal";
import Lightbox from "./Lightbox";

interface PersonGalleryClientProps {
  person: PersonProfile;
}

export default function PersonGalleryClient({
  person,
}: PersonGalleryClientProps) {
  const [items, setItems] = useState<MediaItem[]>([
    getCuratedPlaceholder(person),
  ]);
  const [loading, setLoading] = useState(true);
  const [cloudinaryConfigured, setCloudinaryConfigured] = useState(false);
  const [passcodeRequired, setPasscodeRequired] = useState(false);

  // Adaptive color engine state
  const [basePalette, setBasePalette] = useState<AdaptivePalette>(
    person.defaultPalette
  );
  const [activePalette, setActivePalette] = useState<AdaptivePalette>(
    person.defaultPalette
  );
  const [liveAdapt, setLiveAdapt] = useState(true);

  // Filters & view mode
  const [mediaFilter, setMediaFilter] = useState<"all" | "image" | "video">(
    "all"
  );
  const [momentFilter, setMomentFilter] = useState<string>("All");
  const [viewMode, setViewMode] = useState<"masonry" | "index">("masonry");

  // Modals
  const [uploadOpen, setUploadOpen] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  // Cache extracted palettes per image URL so hover shifts are instant
  const paletteCache = useMemo(() => new Map<string, AdaptivePalette>(), []);

  const adaptFromImage = useCallback(
    async (imageUrl: string, setAsBase = false) => {
      const cached = paletteCache.get(imageUrl);
      if (cached) {
        setActivePalette(cached);
        if (setAsBase) setBasePalette(cached);
        return;
      }
      const extracted = await extractAdaptivePalette(
        imageUrl,
        person.defaultPalette
      );
      paletteCache.set(imageUrl, extracted);
      setActivePalette(extracted);
      if (setAsBase) setBasePalette(extracted);
    },
    [paletteCache, person.defaultPalette]
  );

  useEffect(() => {
    let active = true;

    async function loadGallery() {
      setLoading(true);
      const [cloudRes, localItems] = await Promise.all([
        fetch(`/api/media?person=${person.slug}`)
          .then((r) =>
            r.ok
              ? r.json()
              : { configured: false, passcodeRequired: false, items: [] }
          )
          .catch(() => ({
            configured: false,
            passcodeRequired: false,
            items: [],
          })),
        listLocalMedia(person.slug),
      ]);

      if (!active) return;

      setCloudinaryConfigured(Boolean(cloudRes.configured));
      setPasscodeRequired(Boolean(cloudRes.passcodeRequired));

      const uploaded: MediaItem[] = [
        ...((cloudRes.items as MediaItem[]) || []),
        ...localItems,
      ];

      const finalItems =
        uploaded.length > 0 ? uploaded : [getCuratedPlaceholder(person)];
      setItems(finalItems);
      setLoading(false);

      // Extract adaptive palette from the lead photograph
      const leadPhoto = finalItems.find(
        (i) => i.resourceType === "image" || i.thumbnailUrl
      );
      if (leadPhoto) {
        void adaptFromImage(leadPhoto.thumbnailUrl || leadPhoto.url, true);
      }
    }

    void loadGallery();
    return () => {
      active = false;
    };
  }, [person, adaptFromImage]);

  const availableMoments = useMemo(() => {
    const set = new Set<string>();
    items.forEach((i) => {
      if (i.moment) set.add(i.moment);
    });
    return ["All", ...Array.from(set)];
  }, [items]);

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      if (mediaFilter !== "all" && item.resourceType !== mediaFilter) {
        return false;
      }
      if (momentFilter !== "All" && item.moment !== momentFilter) {
        return false;
      }
      return true;
    });
  }, [items, mediaFilter, momentFilter]);

  const handleUploaded = (newItems: MediaItem[]) => {
    setItems((prev) => {
      const withoutPlaceholder = prev.filter((i) => i.source !== "curated");
      return [...newItems, ...withoutPlaceholder];
    });
    const lead = newItems.find(
      (i) => i.resourceType === "image" || i.thumbnailUrl
    );
    if (lead) {
      void adaptFromImage(lead.thumbnailUrl || lead.url, true);
    }
  };

  const handleUpdate = async (
    target: MediaItem,
    updates: { caption?: string; moment?: string; passcode?: string }
  ): Promise<{ ok: boolean; error?: string }> => {
    if (target.source === "curated") {
      return { ok: false, error: "Opening plate cannot be edited." };
    }

    if (target.source === "local") {
      await updateLocalMedia(target.id, {
        caption: updates.caption,
        moment: updates.moment,
      });
      setItems((prev) =>
        prev.map((i) =>
          i.id === target.id
            ? { ...i, caption: updates.caption, moment: updates.moment }
            : i
        )
      );
      return { ok: true };
    }

    if (target.source === "cloudinary" && target.publicId) {
      const res = await fetch("/api/media", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          publicId: target.publicId,
          resourceType: target.resourceType,
          personSlug: person.slug,
          caption: updates.caption || "",
          moment: updates.moment || "Ceremony",
          passcode: updates.passcode || "",
        }),
      });

      const json = (await res.json()) as {
        ok?: boolean;
        caption?: string;
        moment?: string;
        error?: string;
      };

      if (!res.ok) {
        if (res.status === 401 && typeof window !== "undefined") {
          sessionStorage.removeItem("convocation_passcode");
        }
        return {
          ok: false,
          error: json.error || "Failed to update frame details.",
        };
      }

      if (updates.passcode && typeof window !== "undefined") {
        sessionStorage.setItem("convocation_passcode", updates.passcode);
      }

      setItems((prev) =>
        prev.map((i) =>
          i.id === target.id
            ? { ...i, caption: json.caption, moment: json.moment }
            : i
        )
      );
      return { ok: true };
    }

    return { ok: false, error: "Unsupported item." };
  };

  const handleDelete = async (target: MediaItem) => {
    if (target.source === "curated") return;

    if (target.source === "local") {
      await deleteLocalMedia(target.id);
    } else if (target.source === "cloudinary" && target.publicId) {
      let code =
        typeof window !== "undefined"
          ? sessionStorage.getItem("convocation_passcode") || ""
          : "";
      if (passcodeRequired && !code) {
        const entered = window.prompt(
          `Enter ${person.name}'s passcode to delete this frame:`
        );
        if (!entered) return;
        code = entered.trim();
      }

      const res = await fetch("/api/media", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          publicId: target.publicId,
          resourceType: target.resourceType,
          personSlug: person.slug,
          passcode: code,
        }),
      });
      if (!res.ok) {
        if (res.status === 401 && typeof window !== "undefined") {
          sessionStorage.removeItem("convocation_passcode");
          window.alert("Incorrect passcode for this chapter.");
        }
        return;
      }
      if (code && typeof window !== "undefined") {
        sessionStorage.setItem("convocation_passcode", code);
      }
    }

    setLightboxIndex(null);
    setItems((prev) => {
      const remaining = prev.filter((i) => i.id !== target.id);
      return remaining.length > 0 ? remaining : [getCuratedPlaceholder(person)];
    });
  };

  const currentIdx = PEOPLE.findIndex((p) => p.slug === person.slug);
  const prevPerson = PEOPLE[(currentIdx - 1 + PEOPLE.length) % PEOPLE.length];
  const nextPerson = PEOPLE[(currentIdx + 1) % PEOPLE.length];

  const photoCount = items.filter((i) => i.resourceType === "image").length;
  const videoCount = items.filter((i) => i.resourceType === "video").length;

  return (
    <div
      style={{
        backgroundColor: activePalette.canvas,
        color: activePalette.ink,
      }}
      className="adaptive-canvas relative min-h-screen overflow-x-hidden"
    >
      {/* Photo-adaptive ambient top aura */}
      <div
        aria-hidden="true"
        style={{
          background: `radial-gradient(ellipse 75% 45% at 50% 0%, ${activePalette.aura}, transparent 72%)`,
        }}
        className="pointer-events-none fixed inset-x-0 top-0 h-[520px] transition-all duration-1000"
      />

      <Navbar accentColor={activePalette.accent} />

      <main className="relative z-10 mx-auto max-w-[1380px] px-6 md:px-12 pt-28 md:pt-36 pb-24">
        {/* Back link & chapter header */}
        <div
          style={{ borderColor: activePalette.hairline }}
          className="border-b pb-12 md:pb-16"
        >
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="flex flex-wrap items-center justify-between gap-4 mb-10"
          >
            <Link
              href="/"
              className="group inline-flex items-center gap-2 font-mono text-[10px] tracking-[0.22em] uppercase opacity-65 hover:opacity-100 transition-opacity"
            >
              <ArrowLeft className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-0.5" />
              Back to Archive
            </Link>

            {/* Adaptive Palette Live Indicator */}
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setLiveAdapt((v) => !v);
                  if (liveAdapt) setActivePalette(basePalette);
                }}
                style={{
                  backgroundColor: activePalette.accentSoft,
                  color: activePalette.ink,
                }}
                className="inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 font-mono text-[10px] tracking-[0.16em] uppercase transition-colors cursor-pointer"
                title="Page tones adapt automatically to the photographs"
              >
                <Sparkles
                  style={{ color: activePalette.accent }}
                  className="h-3 w-3"
                />
                <span>{liveAdapt ? "Photo-Adaptive On" : "Base Palette"}</span>
                <span className="flex items-center gap-1 ml-1">
                  {activePalette.swatches.map((hex, i) => (
                    <span
                      key={`${hex}-${i}`}
                      style={{ backgroundColor: hex }}
                      className="h-2.5 w-2.5 rounded-full ring-1 ring-black/15 transition-colors duration-700"
                    />
                  ))}
                </span>
              </button>
            </div>
          </motion.div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
            <div className="lg:col-span-8">
              <motion.p
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.7, delay: 0.05 }}
                style={{ color: activePalette.accent }}
                className="font-mono text-[11px] tracking-[0.24em] uppercase mb-3"
              >
                Chapter {person.index} &middot; {person.tagline}
              </motion.p>

              <motion.h1
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.9,
                  delay: 0.1,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="font-serif text-[clamp(3.2rem,7.8vw,6.8rem)] font-light leading-[0.94] tracking-[-0.03em]"
              >
                {person.name}
              </motion.h1>

              <motion.p
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.8, delay: 0.18 }}
                style={{ color: activePalette.muted }}
                className="mt-5 max-w-xl text-[15px] leading-relaxed font-light"
              >
                {person.description}
              </motion.p>
            </div>

            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.24 }}
              className="lg:col-span-4 flex flex-col sm:flex-row lg:flex-col items-start sm:items-center lg:items-end justify-between gap-5"
            >
              <div
                style={{ color: activePalette.muted }}
                className="flex items-center gap-5 font-mono text-[10px] tracking-[0.2em] uppercase"
              >
                <span>
                  {photoCount} {photoCount === 1 ? "Still" : "Stills"}
                </span>
                <span>&middot;</span>
                <span>
                  {videoCount} {videoCount === 1 ? "Film" : "Films"}
                </span>
              </div>

              <Magnetic strength={0.18}>
                <button
                  type="button"
                  onClick={() => setUploadOpen(true)}
                  data-cursor="UPLOAD"
                  style={{
                    backgroundColor: activePalette.ink,
                    color: activePalette.surface,
                  }}
                  className="inline-flex items-center gap-2.5 rounded-full px-6 py-3.5 font-mono text-[11px] tracking-[0.2em] uppercase shadow-sm transition-transform hover:scale-[1.02] cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                  Add Photos &amp; Videos
                </button>
              </Magnetic>
            </motion.div>
          </div>
        </div>

        {/* Clean, uncluttered filter & layout toolbar */}
        <div className="py-8 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            {(["all", "image", "video"] as const).map((type) => {
              const active = mediaFilter === type;
              return (
                <button
                  key={type}
                  type="button"
                  onClick={() => setMediaFilter(type)}
                  style={{
                    backgroundColor: active
                      ? activePalette.ink
                      : "transparent",
                    color: active ? activePalette.surface : activePalette.muted,
                    borderColor: active
                      ? activePalette.ink
                      : activePalette.hairline,
                  }}
                  className="rounded-full border px-4 py-1.5 font-mono text-[10px] tracking-[0.18em] uppercase transition-all cursor-pointer"
                >
                  {type === "all"
                    ? "All"
                    : type === "image"
                      ? "Photos"
                      : "Videos"}
                </button>
              );
            })}

            {availableMoments.length > 1 && (
              <span
                style={{ backgroundColor: activePalette.hairline }}
                className="mx-1 h-4 w-[1px]"
              />
            )}

            {availableMoments.length > 1 &&
              availableMoments.map((m) => {
                const active = momentFilter === m;
                return (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMomentFilter(m)}
                    style={{
                      backgroundColor: active
                        ? activePalette.accentSoft
                        : "transparent",
                      color: active ? activePalette.accent : activePalette.muted,
                    }}
                    className="rounded-full px-3 py-1.5 text-xs transition-colors cursor-pointer"
                  >
                    {m}
                  </button>
                );
              })}
          </div>

          <div
            style={{ borderColor: activePalette.hairline }}
            className="inline-flex items-center rounded-full border p-1"
          >
            <button
              type="button"
              onClick={() => setViewMode("masonry")}
              aria-label="Masonry gallery view"
              style={{
                backgroundColor:
                  viewMode === "masonry"
                    ? activePalette.ink
                    : "transparent",
                color:
                  viewMode === "masonry"
                    ? activePalette.surface
                    : activePalette.muted,
              }}
              className="rounded-full p-1.5 transition-colors cursor-pointer"
            >
              <LayoutGrid className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode("index")}
              aria-label="Minimal index view"
              style={{
                backgroundColor:
                  viewMode === "index" ? activePalette.ink : "transparent",
                color:
                  viewMode === "index"
                    ? activePalette.surface
                    : activePalette.muted,
              }}
              className="rounded-full p-1.5 transition-colors cursor-pointer"
            >
              <List className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Gallery Content */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8 py-12">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                style={{ backgroundColor: activePalette.accentSoft }}
                className="aspect-[4/5] rounded-[4px] animate-pulse"
              />
            ))}
          </div>
        ) : filteredItems.length === 0 ? (
          <div
            style={{ borderColor: activePalette.hairline }}
            className="my-12 rounded-xl border border-dashed py-24 text-center"
          >
            <p className="font-serif text-2xl font-light">
              No frames match this filter yet.
            </p>
            <button
              type="button"
              onClick={() => {
                setMediaFilter("all");
                setMomentFilter("All");
              }}
              style={{ color: activePalette.accent }}
              className="mt-4 font-mono text-[11px] tracking-[0.2em] uppercase underline underline-offset-4 cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        ) : viewMode === "masonry" ? (
          /* Adaptive aspect-ratio editorial masonry */
          <div className="columns-1 sm:columns-2 lg:columns-3 gap-8 md:gap-10 space-y-8 md:space-y-10">
            <AnimatePresence mode="popLayout">
              {filteredItems.map((item, idx) => (
                <motion.figure
                  key={item.id}
                  layout
                  initial={{ opacity: 0, y: 28 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.96 }}
                  transition={{
                    duration: 0.75,
                    delay: Math.min(idx * 0.05, 0.35),
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  onMouseEnter={() => {
                    if (
                      liveAdapt &&
                      (item.resourceType === "image" || item.thumbnailUrl)
                    ) {
                      void adaptFromImage(item.thumbnailUrl || item.url);
                    }
                  }}
                  onClick={() => setLightboxIndex(idx)}
                  data-cursor={item.resourceType === "video" ? "PLAY" : "VIEW"}
                  className="group break-inside-avoid cursor-pointer"
                >
                  <div
                    style={{ backgroundColor: activePalette.accentSoft }}
                    className="relative overflow-hidden rounded-[4px]"
                  >
                    {item.resourceType === "video" ? (
                      <div className="relative">
                        {item.thumbnailUrl ? (
                          /* eslint-disable-next-line @next/next/no-img-element */
                          <img
                            src={item.thumbnailUrl}
                            alt={item.caption || "Convocation video"}
                            loading="lazy"
                            className="w-full h-auto block transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03]"
                          />
                        ) : (
                          <video
                            src={item.url}
                            muted
                            playsInline
                            preload="metadata"
                            className="w-full h-auto block"
                          />
                        )}
                        <div className="absolute inset-0 flex items-center justify-center bg-black/15 group-hover:bg-black/25 transition-colors">
                          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#F6F4EF]/90 text-[#171614] shadow-lg transition-transform duration-500 group-hover:scale-110">
                            <Play className="h-4 w-4 translate-x-[1px]" />
                          </span>
                        </div>
                      </div>
                    ) : (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={item.thumbnailUrl || item.url}
                        alt={item.caption || `${person.name} convocation photo`}
                        loading="lazy"
                        className="w-full h-auto block transition-transform duration-[950ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.035]"
                      />
                    )}
                  </div>

                  <figcaption className="mt-3 flex items-baseline justify-between gap-3">
                    <span className="text-sm font-light leading-snug opacity-85 line-clamp-2">
                      {item.caption ||
                        `${person.name} — Frame ${String(idx + 1).padStart(2, "0")}`}
                    </span>
                    <span
                      style={{ color: activePalette.muted }}
                      className="font-mono text-[10px] tracking-[0.18em] uppercase shrink-0"
                    >
                      {item.moment || (item.resourceType === "video" ? "Film" : "Still")}
                    </span>
                  </figcaption>
                </motion.figure>
              ))}
            </AnimatePresence>
          </div>
        ) : (
          /* Minimalist Archival Index View */
          <div
            style={{ borderColor: activePalette.hairline }}
            className="divide-y border-y"
          >
            {filteredItems.map((item, idx) => (
              <div
                key={item.id}
                onClick={() => setLightboxIndex(idx)}
                onMouseEnter={() => {
                  if (
                    liveAdapt &&
                    (item.resourceType === "image" || item.thumbnailUrl)
                  ) {
                    void adaptFromImage(item.thumbnailUrl || item.url);
                  }
                }}
                data-cursor={item.resourceType === "video" ? "PLAY" : "VIEW"}
                style={{ borderColor: activePalette.hairline }}
                className="group flex items-center justify-between gap-6 py-4 px-2 -mx-2 hover:bg-black/[0.02] transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-5 min-w-0">
                  <span
                    style={{ color: activePalette.muted }}
                    className="font-mono text-[10px] tracking-[0.2em]"
                  >
                    {String(idx + 1).padStart(2, "0")}
                  </span>
                  <div className="h-12 w-10 shrink-0 overflow-hidden rounded-[2px] bg-black/5">
                    {item.resourceType === "video" && !item.thumbnailUrl ? (
                      <div className="h-full w-full flex items-center justify-center">
                        <Play className="h-3.5 w-3.5 opacity-60" />
                      </div>
                    ) : (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={item.thumbnailUrl || item.url}
                        alt=""
                        className="h-full w-full object-cover"
                      />
                    )}
                  </div>
                  <span className="truncate font-serif text-xl font-light group-hover:translate-x-1 transition-transform">
                    {item.caption ||
                      `${person.name} — Frame ${String(idx + 1).padStart(2, "0")}`}
                  </span>
                </div>

                <div
                  style={{ color: activePalette.muted }}
                  className="hidden sm:flex items-center gap-6 font-mono text-[10px] tracking-[0.18em] uppercase shrink-0"
                >
                  <span>{item.moment || "Archive"}</span>
                  <span>
                    {item.width}&times;{item.height}
                  </span>
                  <span>{item.resourceType}</span>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Next / Previous Friend Monograph Navigation */}
        <nav
          aria-label="Other chapters"
          style={{ borderColor: activePalette.hairline }}
          className="mt-28 md:mt-36 pt-12 border-t grid grid-cols-2 gap-6"
        >
          <Link
            href={`/${prevPerson.slug}`}
            data-cursor="PREV"
            className="group flex flex-col items-start"
          >
            <span
              style={{ color: activePalette.muted }}
              className="inline-flex items-center gap-1.5 font-mono text-[10px] tracking-[0.22em] uppercase"
            >
              <ArrowLeft className="h-3 w-3 transition-transform group-hover:-translate-x-1" />
              Previous Chapter
            </span>
            <span className="mt-2 font-serif text-2xl sm:text-4xl font-light tracking-[-0.02em]">
              {prevPerson.name}
            </span>
          </Link>

          <Link
            href={`/${nextPerson.slug}`}
            data-cursor="NEXT"
            className="group flex flex-col items-end text-right"
          >
            <span
              style={{ color: activePalette.muted }}
              className="inline-flex items-center gap-1.5 font-mono text-[10px] tracking-[0.22em] uppercase"
            >
              Next Chapter
              <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-1" />
            </span>
            <span className="mt-2 font-serif text-2xl sm:text-4xl font-light tracking-[-0.02em]">
              {nextPerson.name}
            </span>
          </Link>
        </nav>
      </main>

      <UploadModal
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        person={person}
        palette={activePalette}
        cloudinaryConfigured={cloudinaryConfigured}
        passcodeRequired={passcodeRequired}
        onUploaded={handleUploaded}
      />

      <Lightbox
        items={filteredItems}
        activeIndex={lightboxIndex}
        palette={activePalette}
        passcodeRequired={passcodeRequired}
        onClose={() => setLightboxIndex(null)}
        onNavigate={(i) => setLightboxIndex(i)}
        onDelete={handleDelete}
        onUpdate={handleUpdate}
      />
    </div>
  );
}
