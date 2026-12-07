export type PersonSlug = "mushfique" | "towfiq" | "nilima" | "nuhin";

export interface AdaptivePalette {
  canvas: string;
  surface: string;
  ink: string;
  muted: string;
  accent: string;
  accentSoft: string;
  aura: string;
  hairline: string;
  swatches: string[];
}

export interface PersonProfile {
  slug: PersonSlug;
  index: string;
  name: string;
  monogram: string;
  tagline: string;
  chapterTitle: string;
  description: string;
  coverImage: string;
  defaultPalette: AdaptivePalette;
}

export interface MediaItem {
  id: string;
  personSlug: PersonSlug;
  url: string;
  thumbnailUrl?: string;
  resourceType: "image" | "video";
  width: number;
  height: number;
  caption?: string;
  moment?: string;
  createdAt: string;
  source: "cloudinary" | "local" | "curated";
  publicId?: string;
}

export const MOMENTS = [
  "Ceremony",
  "Portraits",
  "Candid",
  "Cap Toss",
  "Afterglow",
] as const;

export const PEOPLE: PersonProfile[] = [
  {
    slug: "mushfique",
    index: "01",
    name: "Mushfique",
    monogram: "MR",
    tagline: "Golden Hour & Geometry",
    chapterTitle: "Chapter I — The Quiet Milestone",
    description:
      "Warm afternoon light across travertine and regalia—unhurried frames from the day everything came together.",
    coverImage: "/images/plate-mushfique.jpg",
    defaultPalette: {
      canvas: "#F7F4EE",
      surface: "#FCFBF8",
      ink: "#191612",
      muted: "#70685D",
      accent: "#9C6E3B",
      accentSoft: "rgba(156, 110, 59, 0.11)",
      aura: "rgba(186, 138, 76, 0.17)",
      hairline: "rgba(25, 22, 18, 0.09)",
      swatches: ["#B88A52", "#D8C3A5", "#6E5438", "#EFE7DA"],
    },
  },
  {
    slug: "towfiq",
    index: "02",
    name: "Towfiq",
    monogram: "TQ",
    tagline: "Courtyard Light & Stillness",
    chapterTitle: "Chapter II — Between Shadows",
    description:
      "Dappled campus foliage, crisp architectural lines, and candid pauses caught between ceremonies.",
    coverImage: "/images/plate-towfiq.jpg",
    defaultPalette: {
      canvas: "#F3F5F1",
      surface: "#FAFBF9",
      ink: "#141915",
      muted: "#616C63",
      accent: "#4E6B56",
      accentSoft: "rgba(78, 107, 86, 0.11)",
      aura: "rgba(96, 130, 104, 0.16)",
      hairline: "rgba(20, 25, 21, 0.09)",
      swatches: ["#5C7A63", "#A9BBA8", "#3B4F40", "#E5ECE4"],
    },
  },
  {
    slug: "nilima",
    index: "03",
    name: "Nilima",
    monogram: "NL",
    tagline: "Silk, Marigold & Grace",
    chapterTitle: "Chapter III — Warmth in Every Frame",
    description:
      "Soft sunlit portraits, celebratory blooms, and intimate moments preserved in warm archival tones.",
    coverImage: "/images/plate-nilima.svg",
    defaultPalette: {
      canvas: "#F8F3F1",
      surface: "#FDFBFA",
      ink: "#1B1514",
      muted: "#756562",
      accent: "#9C554D",
      accentSoft: "rgba(156, 85, 77, 0.11)",
      aura: "rgba(181, 107, 98, 0.16)",
      hairline: "rgba(27, 21, 20, 0.09)",
      swatches: ["#A85C54", "#DDB8AE", "#6E3A36", "#F1E3DF"],
    },
  },
  {
    slug: "nuhin",
    index: "04",
    name: "Nuhin",
    monogram: "NH",
    tagline: "Blue Hour & Horizon",
    chapterTitle: "Chapter IV — Afterglow",
    description:
      "Tossed mortarboards against twilight skies and the quiet euphoria of closing one chapter together.",
    coverImage: "/images/plate-nuhin.jpg",
    defaultPalette: {
      canvas: "#F2F4F7",
      surface: "#F9FAFC",
      ink: "#14171D",
      muted: "#606875",
      accent: "#4B617D",
      accentSoft: "rgba(75, 97, 125, 0.11)",
      aura: "rgba(92, 118, 152, 0.17)",
      hairline: "rgba(20, 23, 29, 0.09)",
      swatches: ["#566F8E", "#A7B8CC", "#36465C", "#E4EAF1"],
    },
  },
];

export const PEOPLE_MAP: Record<PersonSlug, PersonProfile> = PEOPLE.reduce(
  (acc, p) => {
    acc[p.slug] = p;
    return acc;
  },
  {} as Record<PersonSlug, PersonProfile>
);

export function isPersonSlug(value: string): value is PersonSlug {
  return value in PEOPLE_MAP;
}

export function getCuratedPlaceholder(person: PersonProfile): MediaItem {
  return {
    id: `curated-${person.slug}-cover`,
    personSlug: person.slug,
    url: person.coverImage,
    thumbnailUrl: person.coverImage,
    resourceType: "image",
    width: 1200,
    height: 1500,
    caption: `${person.name}'s Opening Plate — Upload your convocation photos & videos to build this chapter.`,
    moment: "Portraits",
    createdAt: "2026-12-07T00:00:00.000Z",
    source: "curated",
  };
}
