import Link from "next/link";
import { PEOPLE } from "@/lib/people";

export default function Footer() {
  return (
    <footer className="border-t border-black/[0.08] bg-[#F6F4EF] px-6 md:px-12 py-16 md:py-20">
      <div className="mx-auto max-w-[1320px] flex flex-col md:flex-row items-start md:items-end justify-between gap-10">
        <div>
          <p className="font-serif text-3xl md:text-4xl font-light tracking-[-0.02em] text-[#171614]">
            Convocation Archive
          </p>
          <p className="mt-2 font-mono text-[10px] tracking-[0.22em] uppercase text-[#6E6A63]">
            BRAC University &middot; Class Keepsake &middot; Mushfique, Towfiq,
            Nilima &amp; Nuhin
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-6">
          {PEOPLE.map((p) => (
            <Link
              key={p.slug}
              href={`/${p.slug}`}
              className="font-mono text-[11px] tracking-[0.18em] uppercase text-[#6E6A63] hover:text-[#171614] transition-colors"
            >
              {p.index} {p.name}
            </Link>
          ))}
        </div>
      </div>
    </footer>
  );
}
