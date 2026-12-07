import { v2 as cloudinary } from "cloudinary";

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

export function isPasscodeRequired(): boolean {
  return Boolean(process.env.UPLOAD_PASSCODE && process.env.UPLOAD_PASSCODE.trim().length > 0);
}

export function verifyPasscode(provided?: string | null): boolean {
  if (!isPasscodeRequired()) return true;
  return (provided || "").trim() === process.env.UPLOAD_PASSCODE?.trim();
}
