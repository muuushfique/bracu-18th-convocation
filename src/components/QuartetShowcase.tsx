"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  motion,
  useMotionValue,
  useScroll,
  useSpring,
  useTransform,
  AnimatePresence,
} from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import { PEOPLE, type MediaItem, type PersonProfile, type PersonSlug } from "@/lib/people";
import { listLocalMedia } from "@/lib/local-store";

interface FriendCardProps {
  person: PersonProfile;
  coverUrl: string;
  itemCount: number;
  staggerOffset?: boolean;
}

function FriendCard({
  person,
  coverUrl,
  itemCount,
  staggerOffset = false,
}: FriendCardProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const rotateX = useMotionValue(0);
  const rotateY = useMotionValue(0);

  const smoothRotateX = useSpring(rotateX, { stiffness: 180, damping: 22 });
  const smoothRotateY = useSpring(rotateY, { stiffness: 180, damping: 22 });

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    rotateX.set(-py * 5.5);
    rotateY.set(px * 5.5);
  };

  const handleMouseLeave = () => {
    rotateX.set(0);
    rotateY.set(0);
  };

  return (
    <motion.article
      initial={{ opacity: 0, y: 44 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{ duration: 0.95, ease: [0.22, 1, 0.36, 1] }}
      className={staggerOffset ? "md:mt-28" : ""}
    >
      <Link
        href={`/${person.slug}`}
        data-cursor={`VIEW ${person.name.toUpperCase()}`}
        className="group block focus:outline-none"
      >
        <div style={{ perspective: 1200 }}>
          <motion.div
            ref={cardRef}
            onMouseMove={handleMouseMove}
            onMouseLeave={handleMouseLeave}
            style={{
              rotateX: smoothRotateX,
              rotateY: smoothRotateY,
              transformStyle: "preserve-3d",
            }}
            className="relative overflow-hidden rounded-[4px] bg-[#EAE6DF]"
          >
            {/* Soft adaptive hover glow behind image */}
            <div
              aria-hidden="true"
              style={{ backgroundColor: person.defaultPalette.aura }}
              className="pointer-events-none absolute -inset-6 opacity-0 blur-3xl transition-opacity duration-700 group-hover:opacity-100"
            />

            {/* Curtain reveal wrapper */}
            <motion.div
              initial={{ clipPath: "inset(10% 0% 0% 0%)", scale: 1.07 }}
              whileInView={{ clipPath: "inset(0% 0% 0% 0%)", scale: 1 }}
              viewport={{ once: true, margin: "-60px" }}
              transition={{ duration: 1.15, ease: [0.22, 1, 0.36, 1] }}
              className="relative aspect-[4/5] w-full overflow-hidden"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={coverUrl}
                alt={`${person.name} — ${person.tagline}`}
                loading="lazy"
                className="h-full w-full object-cover transition-transform duration-[1100ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.055]"
              />

              {/* Subtle bottom gradient for editorial legibility */}
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/35 via-black/10 to-transparent opacity-60 transition-opacity duration-500 group-hover:opacity-85" />

              {/* Top archival frame index */}
              <div className="absolute top-4 left-4 right-4 flex items-center justify-between text-[#F6F4EF]">
                <span className="font-mono text-[10px] tracking-[0.22em] uppercase px-2.5 py-1 rounded-full bg-black/25 backdrop-blur-md">
                  Plate {person.index}
                </span>
                <span className="font-mono text-[10px] tracking-[0.18em] uppercase px-2.5 py-1 rounded-full bg-black/25 backdrop-blur-md">
                  {itemCount} {itemCount === 1 ? "Frame" : "Frames"}
                </span>
              </div>

              {/* Palette swatch dots */}
              <div className="absolute bottom-4 left-4 flex items-center gap-1.5">
                {person.defaultPalette.swatches.slice(0, 3).map((hex) => (
                  <span
                    key={hex}
                    style={{ backgroundColor: hex }}
                    className="h-2.5 w-2.5 rounded-full ring-1 ring-white/40 transition-transform duration-500 group-hover:scale-110"
                  />
                ))}
              </div>

              <div className="absolute bottom-4 right-4 flex h-9 w-9 items-center justify-center rounded-full bg-[#F6F4EF]/90 text-[#171614] opacity-0 translate-y-2 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:opacity-100 group-hover:translate-y-0">
                <ArrowUpRight className="h-4 w-4" />
              </div>
            </motion.div>
          </motion.div>
        </div>

        {/* Clean editorial caption below image with generous breathing room */}
        <div className="mt-6 flex items-baseline justify-between gap-4 border-t border-black/[0.08] pt-4">
          <div>
            <h3 className="font-serif text-3xl md:text-4xl font-light tracking-[-0.02em] text-[#171614] transition-transform duration-500 group-hover:translate-x-1">
              {person.name}
            </h3>
            <p className="mt-1 text-sm text-[#6E6A63] font-light">
              {person.tagline}
            </p>
          </div>
          <span className="font-mono text-[10px] tracking-[0.2em] uppercase text-[#6E6A63] group-hover:text-[#171614] transition-colors shrink-0">
            /{person.slug}
          </span>
        </div>
      </Link>
    </motion.article>
  );
}

export default function QuartetShowcase() {
  const sectionRef = useRef<HTMLElement>(null);
  const [counts, setCounts] = useState<Record<PersonSlug, number>>({
    mushfique: 1,
    towfiq: 1,
    nilima: 1,
    nuhin: 1,
  });
  const [covers, setCovers] = useState<Record<PersonSlug, string>>({
    mushfique: PEOPLE[0].coverImage,
    towfiq: PEOPLE[1].coverImage,
    nilima: PEOPLE[2].coverImage,
    nuhin: PEOPLE[3].coverImage,
  });

  // Floating preview state for the minimalist archival index
  const [hoveredPerson, setHoveredPerson] = useState<PersonProfile | null>(null);
  const previewX = useMotionValue(0);
  const previewY = useMotionValue(0);
  const smoothPreviewX = useSpring(previewX, { stiffness: 180, damping: 24 });
  const smoothPreviewY = useSpring(previewY, { stiffness: 180, damping: 24 });

  // Subtle column parallax on scroll
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start end", "end start"],
  });
  const rightColY = useTransform(scrollYProgress, [0, 1], [32, -32]);

  useEffect(() => {
    let active = true;

    async function hydrateStats() {
      const [cloudRes, localItems] = await Promise.all([
        fetch("/api/media")
          .then((r) => (r.ok ? r.json() : { items: [] }))
          .catch(() => ({ items: [] })),
        listLocalMedia(),
      ]);

      if (!active) return;

      const allItems: MediaItem[] = [
        ...((cloudRes.items as MediaItem[]) || []),
        ...localItems,
      ];

      const nextCounts: Record<PersonSlug, number> = {
        mushfique: 0,
        towfiq: 0,
        nilima: 0,
        nuhin: 0,
      };
      const nextCovers: Record<PersonSlug, string> = {
        mushfique: PEOPLE[0].coverImage,
        towfiq: PEOPLE[1].coverImage,
        nilima: PEOPLE[2].coverImage,
        nuhin: PEOPLE[3].coverImage,
      };

      for (const person of PEOPLE) {
        const items = allItems.filter((item) => item.personSlug === person.slug);
        nextCounts[person.slug] = Math.max(1, items.length);
        const firstImage = items.find(
          (i) => i.resourceType === "image" || i.thumbnailUrl
        );
        if (firstImage) {
          nextCovers[person.slug] = firstImage.thumbnailUrl || firstImage.url;
        }
      }

      setCounts(nextCounts);
      setCovers(nextCovers);
    }

    void hydrateStats();
    return () => {
      active = false;
    };
  }, []);

  const leftPeople = [PEOPLE[0], PEOPLE[2]];
  const rightPeople = [PEOPLE[1], PEOPLE[3]];

  return (
    <section
      id="quartet"
      ref={sectionRef}
      className="relative bg-[#F6F4EF] py-28 md:py-40 px-6 md:px-12"
    >
      <div className="mx-auto max-w-[1320px]">
        {/* Editorial introduction with generous breathing room */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 pb-20 md:pb-32 border-b border-black/[0.08]">
          <div className="lg:col-span-4">
            <motion.p
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.7 }}
              className="font-mono text-[11px] tracking-[0.24em] uppercase text-[#6E6A63]"
            >
              The Quartet &middot; Index 01—04
            </motion.p>
          </div>
          <div className="lg:col-span-8">
            <motion.h2
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
              className="font-serif text-[clamp(2.1rem,4.4vw,3.9rem)] font-light leading-[1.12] tracking-[-0.02em] text-[#171614]"
            >
              A living visual monograph for{" "}
              <span className="italic">
                Mushfique, Towfiq, Nilima &amp; Nuhin
              </span>
              —each room adapts its palette and rhythm to the photographs inside.
            </motion.h2>
            <motion.p
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.9, delay: 0.12 }}
              className="mt-7 max-w-xl text-[15px] leading-relaxed text-[#6E6A63] font-light"
            >
              Select a chapter below to explore convocation stills and films, or
              contribute new frames directly into each collection.
            </motion.p>
          </div>
        </div>

        {/* Asymmetric 2-column editorial portrait gallery */}
        <div className="mt-20 md:mt-28 grid grid-cols-1 md:grid-cols-2 gap-16 md:gap-24 lg:gap-32 items-start">
          <div className="space-y-20 md:space-y-32">
            {leftPeople.map((person) => (
              <FriendCard
                key={person.slug}
                person={person}
                coverUrl={covers[person.slug]}
                itemCount={counts[person.slug]}
              />
            ))}
          </div>

          <motion.div
            style={{ y: rightColY }}
            className="space-y-20 md:space-y-32"
          >
            {rightPeople.map((person, i) => (
              <FriendCard
                key={person.slug}
                person={person}
                coverUrl={covers[person.slug]}
                itemCount={counts[person.slug]}
                staggerOffset={i === 0}
              />
            ))}
          </motion.div>
        </div>

        {/* Minimalist Interactive Archival Directory with floating hover plate */}
        <div
          className="relative mt-32 md:mt-44 pt-16 border-t border-black/[0.08]"
          onMouseMove={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            previewX.set(e.clientX - rect.left + 28);
            previewY.set(e.clientY - rect.top - 110);
          }}
          onMouseLeave={() => setHoveredPerson(null)}
        >
          <div className="flex items-center justify-between mb-10">
            <span className="font-mono text-[11px] tracking-[0.24em] uppercase text-[#6E6A63]">
              Direct Chapters
            </span>
            <span className="font-mono text-[11px] tracking-[0.2em] uppercase text-[#6E6A63]">
              Hover to preview
            </span>
          </div>

          <div className="divide-y divide-black/[0.08] border-y border-black/[0.08]">
            {PEOPLE.map((person) => (
              <Link
                key={person.slug}
                href={`/${person.slug}`}
                data-cursor="OPEN"
                onMouseEnter={() => setHoveredPerson(person)}
                className="group flex flex-col sm:flex-row sm:items-center justify-between py-7 md:py-9 transition-colors hover:bg-black/[0.015] px-2 -mx-2"
              >
                <div className="flex items-baseline gap-6 md:gap-10">
                  <span className="font-mono text-xs tracking-[0.2em] text-[#6E6A63]">
                    {person.index}
                  </span>
                  <span className="font-serif text-3xl md:text-5xl font-light tracking-[-0.02em] text-[#171614] transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-3">
                    {person.name}
                  </span>
                </div>

                <div className="mt-2 sm:mt-0 flex items-center gap-8 pl-11 sm:pl-0">
                  <span className="text-sm text-[#6E6A63] font-light hidden md:inline">
                    {person.chapterTitle}
                  </span>
                  <span className="font-mono text-[11px] tracking-[0.18em] uppercase text-[#6E6A63]">
                    {counts[person.slug]}{" "}
                    {counts[person.slug] === 1 ? "Frame" : "Frames"}
                  </span>
                  <ArrowUpRight className="h-4 w-4 text-[#171614]/50 transition-transform duration-500 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#171614]" />
                </div>
              </Link>
            ))}
          </div>

          {/* Floating cursor-following archival preview on desktop */}
          <AnimatePresence>
            {hoveredPerson && (
              <motion.div
                key={hoveredPerson.slug}
                initial={{ opacity: 0, scale: 0.9, rotate: -2 }}
                animate={{ opacity: 1, scale: 1, rotate: 0 }}
                exit={{ opacity: 0, scale: 0.92, rotate: 2 }}
                transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                style={{
                  x: smoothPreviewX,
                  y: smoothPreviewY,
                }}
                className="pointer-events-none hidden lg:block absolute top-0 left-0 z-30 w-52 overflow-hidden rounded-[4px] bg-[#EAE6DF] shadow-2xl ring-1 ring-black/10"
              >
                <div className="aspect-[4/5] w-full">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={covers[hoveredPerson.slug]}
                    alt={hoveredPerson.name}
                    className="h-full w-full object-cover"
                  />
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
