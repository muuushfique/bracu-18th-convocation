import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isPersonSlug, PEOPLE, PEOPLE_MAP } from "@/lib/people";
import PersonGalleryClient from "@/components/PersonGalleryClient";

export function generateStaticParams() {
  return PEOPLE.map((person) => ({ slug: person.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  if (!isPersonSlug(slug)) {
    return { title: "Chapter Not Found — Convocation Archive" };
  }
  const person = PEOPLE_MAP[slug];
  return {
    title: `${person.name} — Convocation Archive`,
    description: person.description,
  };
}

export default async function PersonPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  if (!isPersonSlug(slug)) {
    notFound();
  }
  const person = PEOPLE_MAP[slug];
  return <PersonGalleryClient person={person} />;
}
