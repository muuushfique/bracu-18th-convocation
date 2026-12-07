"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { PEOPLE } from "@/lib/people";
import Magnetic from "./Magnetic";

interface NavbarProps {
  lightOverHero?: boolean;
  accentColor?: string;
}

export default function Navbar({
  lightOverHero = false,
  accentColor,
}: NavbarProps) {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 48);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const isLight = lightOverHero && !scrolled;

  return (
    <motion.header
      initial={{ y: -24, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-500 ${
        scrolled
          ? "py-3.5 bg-[#F6F4EF]/82 backdrop-blur-xl border-b border-black/[0.06]"
          : "py-6 bg-transparent"
      }`}
    >
      <div className="mx-auto max-w-[1440px] px-6 md:px-12 flex items-center justify-between">
        <Magnetic strength={0.14}>
          <Link
            href="/"
            className={`group flex items-baseline gap-2.5 transition-colors duration-300 ${
              isLight ? "text-[#F6F4EF]" : "text-[#171614]"
            }`}
          >
            <span className="font-serif text-xl md:text-2xl tracking-[-0.02em] font-normal">
              Convocation
            </span>
            <span className="font-mono text-[10px] tracking-[0.22em] uppercase opacity-60 group-hover:opacity-100 transition-opacity">
              BRACU &apos;26
            </span>
          </Link>
        </Magnetic>

        <nav
          aria-label="Graduates"
          className="hidden md:flex items-center gap-1"
        >
          {PEOPLE.map((person) => {
            const active = pathname === `/${person.slug}`;
            return (
              <Magnetic key={person.slug} strength={0.18}>
                <Link
                  href={`/${person.slug}`}
                  data-cursor="OPEN"
                  className={`relative px-4 py-2 text-[13px] tracking-[0.04em] transition-colors duration-300 ${
                    isLight
                      ? "text-[#F6F4EF]/80 hover:text-[#F6F4EF]"
                      : active
                        ? "text-[#171614] font-medium"
                        : "text-[#171614]/60 hover:text-[#171614]"
                  }`}
                >
                  <span className="font-mono text-[9px] mr-1.5 opacity-45">
                    {person.index}
                  </span>
                  {person.name}
                  {active && (
                    <motion.span
                      layoutId="nav-active-dot"
                      style={{
                        backgroundColor: accentColor || "#171614",
                      }}
                      className="absolute left-1/2 -bottom-0.5 h-1 w-1 -translate-x-1/2 rounded-full"
                    />
                  )}
                </Link>
              </Magnetic>
            );
          })}
        </nav>

        {/* Mobile compact switcher */}
        <div className="flex md:hidden items-center gap-3">
          {PEOPLE.map((person) => {
            const active = pathname === `/${person.slug}`;
            return (
              <Link
                key={person.slug}
                href={`/${person.slug}`}
                className={`font-mono text-[10px] tracking-[0.12em] uppercase px-2 py-1 rounded-full transition-colors ${
                  isLight
                    ? active
                      ? "bg-[#F6F4EF] text-[#171614]"
                      : "text-[#F6F4EF]/80"
                    : active
                      ? "bg-[#171614] text-[#F6F4EF]"
                      : "text-[#171614]/65"
                }`}
              >
                {person.name.slice(0, 3)}
              </Link>
            );
          })}
        </div>
      </div>
    </motion.header>
  );
}
