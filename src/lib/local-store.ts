import type { MediaItem, PersonSlug } from "./people";

const DB_NAME = "convocation-archive-local-db";
const STORE_NAME = "media";
const DB_VERSION = 1;

interface StoredRecord {
  id: string;
  personSlug: PersonSlug;
  blob: Blob;
  resourceType: "image" | "video";
  width: number;
  height: number;
  caption?: string;
  moment?: string;
  createdAt: string;
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === "undefined" || !("indexedDB" in window)) {
      reject(new Error("IndexedDB unavailable"));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: "id" });
        store.createIndex("personSlug", "personSlug", { unique: false });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function saveLocalMedia(
  personSlug: PersonSlug,
  file: File,
  meta: { width: number; height: number; caption?: string; moment?: string }
): Promise<MediaItem> {
  const db = await openDb();
  const id = `local-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const resourceType: "image" | "video" = file.type.startsWith("video/")
    ? "video"
    : "image";
  const createdAt = new Date().toISOString();

  const record: StoredRecord = {
    id,
    personSlug,
    blob: file,
    resourceType,
    width: meta.width,
    height: meta.height,
    caption: meta.caption,
    moment: meta.moment,
    createdAt,
  };

  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    tx.objectStore(STORE_NAME).put(record);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });

  const url = URL.createObjectURL(file);
  return {
    id,
    personSlug,
    url,
    thumbnailUrl: resourceType === "image" ? url : undefined,
    resourceType,
    width: meta.width,
    height: meta.height,
    caption: meta.caption,
    moment: meta.moment,
    createdAt,
    source: "local",
  };
}

export async function listLocalMedia(
  personSlug?: PersonSlug
): Promise<MediaItem[]> {
  try {
    const db = await openDb();
    const records: StoredRecord[] = await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readonly");
      const store = tx.objectStore(STORE_NAME);
      const req = personSlug
        ? store.index("personSlug").getAll(personSlug)
        : store.getAll();
      req.onsuccess = () => resolve((req.result as StoredRecord[]) || []);
      req.onerror = () => reject(req.error);
    });

    return records
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map((rec) => {
        const url = URL.createObjectURL(rec.blob);
        return {
          id: rec.id,
          personSlug: rec.personSlug,
          url,
          thumbnailUrl: rec.resourceType === "image" ? url : undefined,
          resourceType: rec.resourceType,
          width: rec.width,
          height: rec.height,
          caption: rec.caption,
          moment: rec.moment,
          createdAt: rec.createdAt,
          source: "local",
        };
      });
  } catch {
    return [];
  }
}

export async function updateLocalMedia(
  id: string,
  updates: { caption?: string; moment?: string }
): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      const store = tx.objectStore(STORE_NAME);
      const getReq = store.get(id);
      getReq.onsuccess = () => {
        const existing = getReq.result as StoredRecord | undefined;
        if (existing) {
          store.put({
            ...existing,
            caption: updates.caption,
            moment: updates.moment,
          });
        }
      };
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // ignore
  }
}

export async function deleteLocalMedia(id: string): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      tx.objectStore(STORE_NAME).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // ignore
  }
}

export function readMediaDimensions(
  file: File
): Promise<{ width: number; height: number }> {
  return new Promise((resolve) => {
    const objectUrl = URL.createObjectURL(file);
    if (file.type.startsWith("video/")) {
      const video = document.createElement("video");
      video.preload = "metadata";
      video.onloadedmetadata = () => {
        const width = video.videoWidth || 1280;
        const height = video.videoHeight || 720;
        URL.revokeObjectURL(objectUrl);
        resolve({ width, height });
      };
      video.onerror = () => {
        URL.revokeObjectURL(objectUrl);
        resolve({ width: 1280, height: 720 });
      };
      video.src = objectUrl;
    } else {
      const img = new Image();
      img.onload = () => {
        const width = img.naturalWidth || 1200;
        const height = img.naturalHeight || 1500;
        URL.revokeObjectURL(objectUrl);
        resolve({ width, height });
      };
      img.onerror = () => {
        URL.revokeObjectURL(objectUrl);
        resolve({ width: 1200, height: 1500 });
      };
      img.src = objectUrl;
    }
  });
}
