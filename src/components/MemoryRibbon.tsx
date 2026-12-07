"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { PEOPLE } from "@/lib/people";

export default function MemoryRibbon() {
  const ribbonItems = [...PEOPLE, ...PEOPLE];

  return (
    <section className="relative overflow-hidden bg-[#F1EEE7] py-24 md:py-32 border-t border-black/[0.06]">
      <div className="mx-auto max-w-[1320px] px-6 md:px-12 mb-12 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[10px] tracking-[0.24em] uppercase text-[#6E6A63]">
            Contact Sheet &middot; BRACU Convocation
          </p>
          <h2 className="mt-3 font-serif text-3xl md:text-5xl font-light tracking-[-0.02em] text-[#171614]">
            Captured in <span className="italic">natural light</span>.
          </h2>
        </div>
        <p className="max-w-xs text-xs leading-relaxed text-[#6E6A63] font-mono uppercase tracking-[0.14em]">
          Hover to pause &middot; Select any plate to enter
        </p>
      </div>

      {/* Infinite seamless horizontal gallery strip */}
      <div className="relative w-full overflow-hidden">
        <div className="flex w-max gap-8 md:gap-12 animate-editorial-marquee px-6">
          {ribbonItems.map((person, idx) => (
            <motion.div
              key={`${person.slug}-${idx}`}
              whileHover={{ y: -6 }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              className="w-[240px] sm:w-[290px] md:w-[330px] shrink-0"
            >
              <Link
                href={`/${person.slug}`}
                data-cursor="OPEN"
                className="group block"
              >
                <div className="relative aspect-[4/5] overflow-hidden rounded-[3px] bg-[#E5E0D7]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={person.coverImage}
                    alt={person.name}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-105"
                  />
                </div>
                <div className="mt-3.5 flex items-center justify-between text-[#6E6A63]">
                  <span className="font-serif text-lg text-[#171614]">
                    {person.name}
                  </span>
                  <span className="font-mono text-[10px] tracking-[0.2em] uppercase">
                    No. {person.index}
                  </span>
                </div>
              </Link>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
