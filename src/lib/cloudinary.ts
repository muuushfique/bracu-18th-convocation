import { v2 as cloudinary } from "cloudinary";
import type { PersonSlug } from "./people";

export function isCloudinaryConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET
  );
}

export function getCloudinaryClient() {
  cloudinary.config({
    cloud_name: process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true,
  });
  return cloudinary;
}

export function getPasscodeMap(): Record<PersonSlug, string> {
  return {
    mushfique: (process.env.PASSCODE_MUSHFIQUE || "").trim(),
    towfiq: (process.env.PASSCODE_TOWFIQ || "").trim(),
    nilima: (process.env.PASSCODE_NILIMA || "").trim(),
    nuhin: (process.env.PASSCODE_NUHIN || "").trim(),
  };
}

export function isPasscodeRequired(): boolean {
  const map = getPasscodeMap();
  const hasPerPerson = Object.values(map).some((v) => v.length > 0);
  const hasLegacy = Boolean(
    process.env.UPLOAD_PASSCODE && process.env.UPLOAD_PASSCODE.trim().length > 0
  );
  return hasPerPerson || hasLegacy;
}

/**
 * Verifies a passcode for a specific person's chapter.
 * Mushfique's passcode (PASSCODE_MUSHFIQUE) acts as a master bypass for all chapters.
 */
export function verifyPasscodeForPerson(
  personSlug: PersonSlug,
  provided?: string | null
): boolean {
  if (!isPasscodeRequired()) return true;
  const candidate = (provided || "").trim();
  if (!candidate) return false;

  const map = getPasscodeMap();
  // Master bypass: Mushfique's passcode unlocks every chapter
  if (map.mushfique && candidate === map.mushfique) {
    return true;
  }

  // Chapter-specific passcode
  if (map[personSlug] && candidate === map[personSlug]) {
    return true;
  }

  // Optional legacy fallback
  const legacy = (process.env.UPLOAD_PASSCODE || "").trim();
  if (legacy && candidate === legacy) {
    return true;
  }

  return false;
}

export function isRecoveryEmailConfigured(): boolean {
  const hasResend = Boolean(process.env.RESEND_API_KEY?.trim());
  const hasGmail = Boolean(
    process.env.GMAIL_USER?.trim() && process.env.GMAIL_APP_PASSWORD?.trim()
  );
  return hasResend || hasGmail;
}

export function getRecoveryEmailAddress(): string {
  return (process.env.RECOVERY_EMAIL || "muuushfique@gmail.com").trim();
}
