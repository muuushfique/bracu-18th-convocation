"use client";

import { useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  X,
  UploadCloud,
  Film,
  Image as ImageIcon,
  CheckCircle2,
  AlertCircle,
  Lock,
  Unlock,
  Mail,
  Sparkles,
} from "lucide-react";
import {
  MOMENTS,
  type AdaptivePalette,
  type MediaItem,
  type PersonProfile,
} from "@/lib/people";
import { readMediaDimensions, saveLocalMedia } from "@/lib/local-store";
import {
  clearSavedPasscode,
  getSavedPasscode,
  savePasscode,
} from "@/lib/passcode-client";

interface UploadModalProps {
  open: boolean;
  onClose: () => void;
  person: PersonProfile;
  palette: AdaptivePalette;
  cloudinaryConfigured: boolean;
  passcodeRequired: boolean;
  onUploaded: (items: MediaItem[]) => void;
}

interface QueuedFile {
  id: string;
  file: File;
  previewUrl: string;
  isVideo: boolean;
  progress: number;
  status: "queued" | "uploading" | "done" | "error";
  error?: string;
}

export default function UploadModal({
  open,
  onClose,
  person,
  palette,
  cloudinaryConfigured,
  passcodeRequired,
  onUploaded,
}: UploadModalProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [queue, setQueue] = useState<QueuedFile[]>([]);
  const [dragging, setDragging] = useState(false);
  const [caption, setCaption] = useState("");
  const [moment, setMoment] = useState<string>(MOMENTS[0]);
  const [passcode, setPasscode] = useState(() => getSavedPasscode());
  const [showPasscodeInput, setShowPasscodeInput] = useState(
    () => !getSavedPasscode()
  );
  const [submitting, setSubmitting] = useState(false);
  const [generatingAi, setGeneratingAi] = useState(false);
  const [globalError, setGlobalError] = useState<string | null>(null);
  const [recovering, setRecovering] = useState(false);
  const [recoveryNotice, setRecoveryNotice] = useState<{
    type: "ok" | "error";
    text: string;
  } | null>(null);

  const fileToCompressedBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        const maxDim = 840;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          URL.revokeObjectURL(url);
          reject(new Error("Canvas unavailable"));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        const dataUrl = canvas.toDataURL("image/jpeg", 0.82);
        URL.revokeObjectURL(url);
        resolve(dataUrl.split(",")[1] || "");
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error("Could not read image"));
      };
      img.src = url;
    });
  };

  const handleGenerateAiCaption = async () => {
    const firstImage = queue.find((q) => !q.isVideo);
    if (!firstImage || generatingAi) return;
    setGeneratingAi(true);
    setGlobalError(null);
    try {
      const base64 = await fileToCompressedBase64(firstImage.file);
      const res = await fetch("/api/ai/caption", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          imageBase64: base64,
          mimeType: "image/jpeg",
          personName: person.name,
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        caption?: string;
        moment?: string;
        error?: string;
      };
      if (res.ok && json.ok && json.caption) {
        setCaption(json.caption);
        if (json.moment) setMoment(json.moment);
      } else {
        setGlobalError(json.error || "Could not generate AI caption.");
      }
    } catch {
      setGlobalError("Could not analyze this photo right now.");
    } finally {
      setGeneratingAi(false);
    }
  };

  const handleRecoverPasscode = async () => {
    if (recovering) return;
    setRecovering(true);
    setRecoveryNotice(null);
    try {
      const res = await fetch("/api/passcode/recover", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ personSlug: person.slug }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        message?: string;
        error?: string;
      };
      if (res.ok && json.ok) {
        setRecoveryNotice({
          type: "ok",
          text: json.message || "Passcode reminder emailed to muuushfique@gmail.com.",
        });
      } else {
        setRecoveryNotice({
          type: "error",
          text: json.error || "Could not send recovery email.",
        });
      }
    } catch {
      setRecoveryNotice({
        type: "error",
        text: "Network error while requesting passcode reminder.",
      });
    } finally {
      setRecovering(false);
    }
  };

  const addFiles = (fileList: FileList | null) => {
    if (!fileList) return;
    const accepted = Array.from(fileList).filter(
      (f) => f.type.startsWith("image/") || f.type.startsWith("video/")
    );
    const next: QueuedFile[] = accepted.map((file) => ({
      id: `${file.name}-${file.size}-${Math.random().toString(36).slice(2, 6)}`,
      file,
      previewUrl: URL.createObjectURL(file),
      isVideo: file.type.startsWith("video/"),
      progress: 0,
      status: "queued",
    }));
    setQueue((prev) => [...prev, ...next]);
    setGlobalError(null);
  };

  const removeQueued = (id: string) => {
    setQueue((prev) => {
      const target = prev.find((q) => q.id === id);
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((q) => q.id !== id);
    });
  };

  const resetAndClose = () => {
    queue.forEach((q) => URL.revokeObjectURL(q.previewUrl));
    setQueue([]);
    setCaption("");
    setGlobalError(null);
    setSubmitting(false);
    onClose();
  };

  const uploadToCloudinary = (
    item: QueuedFile,
    signData: {
      signature: string;
      timestamp: number;
      folder: string;
      context: string;
      tags: string;
      apiKey: string;
      cloudName: string;
    }
  ): Promise<MediaItem> => {
    return new Promise((resolve, reject) => {
      const resourceType = item.isVideo ? "video" : "image";
      const endpoint = `https://api.cloudinary.com/v1_1/${signData.cloudName}/${resourceType}/upload`;
      const formData = new FormData();
      formData.append("file", item.file);
      formData.append("api_key", signData.apiKey);
      formData.append("timestamp", String(signData.timestamp));
      formData.append("signature", signData.signature);
      formData.append("folder", signData.folder);
      formData.append("context", signData.context);
      formData.append("tags", signData.tags);

      const xhr = new XMLHttpRequest();
      xhr.open("POST", endpoint);

      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable) {
          const pct = Math.round((event.loaded / event.total) * 100);
          setQueue((prev) =>
            prev.map((q) =>
              q.id === item.id ? { ...q, progress: pct, status: "uploading" } : q
            )
          );
        }
      };

      xhr.onload = () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          try {
            const res = JSON.parse(xhr.responseText) as {
              public_id: string;
              secure_url: string;
              resource_type: "image" | "video";
              width?: number;
              height?: number;
              created_at: string;
            };
            const thumbnailUrl =
              res.resource_type === "video"
                ? res.secure_url
                    .replace(
                      "/video/upload/",
                      "/video/upload/so_1,f_jpg,q_auto,w_900/"
                    )
                    .replace(/\.[a-zA-Z0-9]+$/, ".jpg")
                : res.secure_url.replace(
                    "/image/upload/",
                    "/image/upload/f_auto,q_auto,w_1200/"
                  );

            resolve({
              id: res.public_id,
              publicId: res.public_id,
              personSlug: person.slug,
              url: res.secure_url,
              thumbnailUrl,
              resourceType: res.resource_type,
              width: res.width || 1200,
              height: res.height || 1500,
              caption: caption.trim() || undefined,
              moment,
              createdAt: res.created_at || new Date().toISOString(),
              source: "cloudinary",
            });
          } catch {
            reject(new Error("Invalid Cloudinary response"));
          }
        } else {
          reject(new Error(`Upload failed (${xhr.status})`));
        }
      };

      xhr.onerror = () => reject(new Error("Network error during upload"));
      xhr.send(formData);
    });
  };

  const handleSubmit = async () => {
    if (queue.length === 0 || submitting) return;
    setSubmitting(true);
    setGlobalError(null);

    const createdItems: MediaItem[] = [];

    for (const item of queue) {
      setQueue((prev) =>
        prev.map((q) =>
          q.id === item.id ? { ...q, status: "uploading", progress: 12 } : q
        )
      );

      try {
        if (cloudinaryConfigured) {
          const activeCode = (passcode || getSavedPasscode()).trim();
          const signRes = await fetch("/api/cloudinary/sign", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              personSlug: person.slug,
              caption: caption.trim(),
              moment,
              passcode: activeCode,
            }),
          });

          const signJson = await signRes.json();
          if (!signRes.ok) {
            if (signRes.status === 401) {
              clearSavedPasscode();
              setPasscode("");
              setShowPasscodeInput(true);
            }
            throw new Error(signJson.error || "Could not authorize upload");
          }

          if (activeCode) {
            savePasscode(activeCode);
            setShowPasscodeInput(false);
          }

          const uploaded = await uploadToCloudinary(item, signJson);
          createdItems.push(uploaded);
        } else {
          // Local IndexedDB preview mode until Cloudinary keys are added
          const dims = await readMediaDimensions(item.file);
          const saved = await saveLocalMedia(person.slug, item.file, {
            ...dims,
            caption: caption.trim() || undefined,
            moment,
          });
          createdItems.push(saved);
        }

        setQueue((prev) =>
          prev.map((q) =>
            q.id === item.id ? { ...q, progress: 100, status: "done" } : q
          )
        );
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Upload failed";
        setGlobalError(message);
        setQueue((prev) =>
          prev.map((q) =>
            q.id === item.id ? { ...q, status: "error", error: message } : q
          )
        );
      }
    }

    if (createdItems.length > 0) {
      onUploaded(createdItems);
    }

    setSubmitting(false);
    if (createdItems.length === queue.length) {
      window.setTimeout(() => {
        resetAndClose();
      }, 450);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          data-lenis-prevent
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.28 }}
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/45 backdrop-blur-md p-4 md:p-6"
          onClick={resetAndClose}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Upload Photos and Films"
            initial={{ opacity: 0, y: 24, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.98 }}
            transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            style={{
              backgroundColor: palette.surface,
              color: palette.ink,
              borderColor: palette.hairline,
            }}
            className="relative w-full max-w-2xl max-h-[90svh] overflow-y-auto rounded-xl border shadow-2xl p-6 md:p-9"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-4">
              <div>
                <p
                  style={{ color: palette.muted }}
                  className="font-mono text-[10px] tracking-[0.24em] uppercase"
                >
                  Add to {person.name}&apos;s Chapter
                </p>
                <h2 className="mt-1.5 font-serif text-3xl md:text-4xl font-light tracking-[-0.02em]">
                  Upload Photos &amp; Films
                </h2>
              </div>

              <button
                type="button"
                onClick={resetAndClose}
                aria-label="Close upload dialog"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-black/10 hover:bg-black/5 transition-colors cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Storage status pill */}
            <div
              style={{
                backgroundColor: palette.accentSoft,
                color: palette.ink,
              }}
              className="mt-5 rounded-lg px-4 py-3 text-xs leading-relaxed flex items-start gap-2.5"
            >
              <span
                style={{ backgroundColor: palette.accent }}
                className="mt-1.5 h-2 w-2 shrink-0 rounded-full"
              />
              {cloudinaryConfigured ? (
                <span>
                  <strong>Cloudinary Cloud Storage connected.</strong> Direct
                  uploads support high-res photos &amp; large convocation videos
                  with automatic optimization.
                </span>
              ) : (
                <span>
                  <strong>Browser Preview Mode active.</strong> Uploads save
                  instantly in this browser so you can preview the adaptive
                  gallery right away. Add your free Cloudinary keys in Vercel to
                  sync uploads for everyone.
                </span>
              )}
            </div>

            {/* Dropzone */}
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragging(false);
                addFiles(e.dataTransfer.files);
              }}
              onClick={() => inputRef.current?.click()}
              style={{
                borderColor: dragging ? palette.accent : palette.hairline,
                backgroundColor: dragging ? palette.accentSoft : "transparent",
              }}
              className="mt-6 flex flex-col items-center justify-center rounded-xl border border-dashed px-6 py-10 text-center transition-all cursor-pointer hover:bg-black/[0.015]"
            >
              <input
                ref={inputRef}
                type="file"
                accept="image/*,video/*"
                multiple
                className="hidden"
                onChange={(e) => addFiles(e.target.files)}
              />
              <UploadCloud
                style={{ color: palette.accent }}
                className="h-7 w-7 mb-3 stroke-[1.5]"
              />
              <p className="font-serif text-xl font-normal">
                Drop convocation photos or videos here
              </p>
              <p
                style={{ color: palette.muted }}
                className="mt-1 font-mono text-[10px] tracking-[0.18em] uppercase"
              >
                JPG, PNG, WEBP, HEIC, MP4, MOV &middot; Multiple files supported
              </p>
            </div>

            {/* Queued files preview */}
            {queue.length > 0 && (
              <div className="mt-5 space-y-2.5 max-h-48 overflow-y-auto pr-1">
                {queue.map((item) => (
                  <div
                    key={item.id}
                    style={{ borderColor: palette.hairline }}
                    className="flex items-center gap-3 rounded-lg border p-2.5"
                  >
                    <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded bg-black/5 flex items-center justify-center">
                      {item.isVideo ? (
                        <Film className="h-4 w-4 opacity-60" />
                      ) : (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img
                          src={item.previewUrl}
                          alt={item.file.name}
                          className="h-full w-full object-cover"
                        />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-medium">
                        {item.file.name}
                      </p>
                      <div className="mt-1 flex items-center gap-2">
                        <span
                          style={{ color: palette.muted }}
                          className="font-mono text-[10px] flex items-center gap-1"
                        >
                          {item.isVideo ? (
                            <Film className="h-3 w-3" />
                          ) : (
                            <ImageIcon className="h-3 w-3" />
                          )}
                          {(item.file.size / (1024 * 1024)).toFixed(1)} MB
                        </span>
                        {item.status === "uploading" && (
                          <div className="h-1 flex-1 overflow-hidden rounded-full bg-black/10">
                            <div
                              style={{
                                width: `${item.progress}%`,
                                backgroundColor: palette.accent,
                              }}
                              className="h-full transition-all duration-200"
                            />
                          </div>
                        )}
                      </div>
                    </div>

                    {item.status === "done" ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                    ) : item.status === "error" ? (
                      <AlertCircle className="h-4 w-4 text-rose-600 shrink-0" />
                    ) : (
                      !submitting && (
                        <button
                          type="button"
                          onClick={() => removeQueued(item.id)}
                          aria-label="Remove file"
                          className="p-1 opacity-50 hover:opacity-100 cursor-pointer"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      )
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* Moment & Caption */}
            <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  style={{ color: palette.muted }}
                  className="block font-mono text-[10px] tracking-[0.2em] uppercase mb-2"
                >
                  Moment Tag
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {MOMENTS.map((m) => {
                    const active = moment === m;
                    return (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setMoment(m)}
                        style={{
                          backgroundColor: active
                            ? palette.accent
                            : "transparent",
                          color: active ? "#F6F4EF" : palette.ink,
                          borderColor: active
                            ? palette.accent
                            : palette.hairline,
                        }}
                        className="rounded-full border px-3 py-1 text-[11px] transition-colors cursor-pointer"
                      >
                        {m}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <label
                    htmlFor="upload-caption"
                    style={{ color: palette.muted }}
                    className="block font-mono text-[10px] tracking-[0.2em] uppercase"
                  >
                    Caption (Optional)
                  </label>
                  {queue.some((q) => !q.isVideo) && (
                    <button
                      type="button"
                      onClick={handleGenerateAiCaption}
                      disabled={generatingAi}
                      style={{
                        backgroundColor: palette.accentSoft,
                        color: palette.accent,
                      }}
                      className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-mono text-[10px] tracking-[0.14em] uppercase transition-opacity disabled:opacity-50 cursor-pointer"
                    >
                      <Sparkles className="h-3 w-3" />
                      {generatingAi ? "Looking..." : "AI Caption"}
                    </button>
                  )}
                </div>
                <input
                  id="upload-caption"
                  type="text"
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  placeholder="e.g., Right after the cap toss"
                  style={{ borderColor: palette.hairline }}
                  className="w-full rounded-lg border bg-transparent px-3.5 py-2 text-sm focus:outline-none focus:border-black/40"
                />
              </div>
            </div>

            {passcodeRequired && cloudinaryConfigured && (
              <div className="mt-5">
                {showPasscodeInput ? (
                  <>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <label
                        htmlFor="archive-passcode"
                        style={{ color: palette.muted }}
                        className="flex items-center gap-1.5 font-mono text-[10px] tracking-[0.2em] uppercase"
                      >
                        <Lock className="h-3 w-3" /> {person.name}&apos;s Passcode
                      </label>
                      <button
                        type="button"
                        onClick={handleRecoverPasscode}
                        disabled={recovering}
                        style={{ color: palette.accent }}
                        className="inline-flex items-center gap-1 font-mono text-[10px] tracking-[0.12em] uppercase hover:underline underline-offset-4 disabled:opacity-50 cursor-pointer"
                      >
                        <Mail className="h-3 w-3" />
                        {recovering ? "Sending..." : "Forgot passcode?"}
                      </button>
                    </div>
                    <input
                      id="archive-passcode"
                      type="password"
                      value={passcode}
                      onChange={(e) => setPasscode(e.target.value)}
                      placeholder={`Enter ${person.name}'s passcode (remembered on this device)`}
                      style={{ borderColor: palette.hairline }}
                      className="w-full rounded-lg border bg-transparent px-3.5 py-2 text-sm focus:outline-none focus:border-black/40"
                    />
                  </>
                ) : (
                  <div
                    style={{ borderColor: palette.hairline }}
                    className="flex items-center justify-between rounded-lg border px-3.5 py-2.5 text-xs"
                  >
                    <span className="inline-flex items-center gap-2">
                      <Unlock
                        style={{ color: palette.accent }}
                        className="h-3.5 w-3.5"
                      />
                      <span>
                        Passcode remembered on this device
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        clearSavedPasscode();
                        setPasscode("");
                        setShowPasscodeInput(true);
                      }}
                      style={{ color: palette.muted }}
                      className="font-mono text-[10px] tracking-[0.16em] uppercase hover:underline cursor-pointer"
                    >
                      Switch / Lock
                    </button>
                  </div>
                )}
                {recoveryNotice && (
                  <p
                    className={`mt-2 text-xs rounded-lg px-3 py-2 border ${
                      recoveryNotice.type === "ok"
                        ? "text-emerald-800 bg-emerald-50 border-emerald-200"
                        : "text-amber-900 bg-amber-50 border-amber-200"
                    }`}
                  >
                    {recoveryNotice.text}
                  </p>
                )}
              </div>
            )}

            {globalError && (
              <p className="mt-4 text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3.5 py-2.5">
                {globalError}
              </p>
            )}

            {/* Actions */}
            <div className="mt-7 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={resetAndClose}
                disabled={submitting}
                className="rounded-full px-5 py-2.5 text-xs font-mono tracking-[0.18em] uppercase opacity-65 hover:opacity-100 transition-opacity cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={queue.length === 0 || submitting}
                onClick={handleSubmit}
                style={{
                  backgroundColor: palette.ink,
                  color: palette.surface,
                }}
                className="rounded-full px-6 py-2.5 text-xs font-mono tracking-[0.18em] uppercase transition-opacity disabled:opacity-35 cursor-pointer"
              >
                {submitting
                  ? "Uploading..."
                  : `Upload ${queue.length || ""} ${queue.length === 1 ? "Frame" : "Frames"}`}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
