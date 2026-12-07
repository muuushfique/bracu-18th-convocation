# BRAC University 18th Convocation Archive

An editorial photography and film archive celebrating BRAC University's 18th Convocation for **Mushfique, Towfiq, Nilima & Nuhin**.

**Live Site:** https://convocation-archive.vercel.app

## Live Chapters

| Chapter | Route | Direct Link |
| :--- | :--- | :--- |
| **01 — Mushfique** | `/mushfique` | https://convocation-archive.vercel.app/mushfique |
| **02 — Towfiq** | `/towfiq` | https://convocation-archive.vercel.app/towfiq |
| **03 — Nilima** | `/nilima` | https://convocation-archive.vercel.app/nilima |
| **04 — Nuhin** | `/nuhin` | https://convocation-archive.vercel.app/nuhin |

## Highlights

- **Cinematic BRACU Hero:** Full-bleed BRAC University hero film with scroll-linked frame choreography, masked serif typography reveals, and minimal play/mute controls.
- **Interactive Editorial Experience:** Smooth inertia scrolling (Lenis), custom magnetic editorial cursor, asymmetric staggered portrait cards with column parallax, 3D hover tilt, cursor-following chapter preview index, and an infinite contact sheet ribbon.
- **Photo-Adaptive Color Engine:** Each individual chapter samples dominant hues from its photographs on the fly and smoothly adapts the page's canvas tint, ambient aura, accent ink, and palette swatches while preserving gallery-grade readability.
- **Adaptive Layouts & Full-Screen Lightbox:** Natural aspect-ratio masonry (no awkward cropping across portraits, landscapes, or films), Minimal Index view toggle, media & moment filters, and a keyboard-navigable lightbox.
- **Direct-to-Cloudinary Uploads:** Signed client-side uploads send photos and large convocation videos straight to Cloudinary (bypassing Vercel's 4.5 MB serverless body limit) with automatic `f_auto,q_auto` optimization and zero external database required.

## Tech Stack

- **Framework:** Next.js 16 (App Router, TypeScript)
- **Styling:** Tailwind CSS v4
- **Motion:** Framer Motion & Lenis
- **Media Storage & Delivery:** Cloudinary (direct signed uploads + tag-based listing)
- **Hosting:** Vercel

## Local Development

```bash
npm install
cp .env.example .env.local
# Fill in your Cloudinary credentials in .env.local
npm run dev
```

Open http://localhost:3000 in your browser.

## Environment Variables

See [`.env.example`](./.env.example):

```env
NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
UPLOAD_PASSCODE= # optional shared passcode for uploads & deletions
```
