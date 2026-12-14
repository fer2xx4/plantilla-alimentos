import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { getStorageProviderName } from "@/lib/env";

const ALLOWED_MIME_TYPES: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
};

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB

export interface UploadResult {
  url: string;
  filename: string;
  mimeType: string;
  size: number;
}

export interface StorageProvider {
  saveImage(file: File, folder?: string): Promise<UploadResult>;
}

function validateImageFile(file: File): string {
  const ext = ALLOWED_MIME_TYPES[file.type];
  if (!ext) {
    throw new Error(
      "Formato no permitido. Solo se aceptan imágenes JPG, PNG o WEBP."
    );
  }
  if (file.size <= 0 || file.size > MAX_UPLOAD_BYTES) {
    throw new Error("La imagen debe pesar entre 1 byte y 5 MB.");
  }
  return ext;
}

function sanitizeFolderName(folder: string): string {
  const cleaned = folder.replace(/[^a-zA-Z0-9_-]/g, "");
  return cleaned || "general";
}

/**
 * Local disk storage adapter for MVP development.
 * Writes files to `public/uploads/<folder>/` and returns a public relative URL.
 */
class LocalStorageProvider implements StorageProvider {
  async saveImage(file: File, folder = "products"): Promise<UploadResult> {
    const ext = validateImageFile(file);
    const safeFolder = sanitizeFolderName(folder);
    const filename = `${randomUUID()}${ext}`;
    const targetDir = path.join(process.cwd(), "public", "uploads", safeFolder);
    await mkdir(targetDir, { recursive: true });

    const buffer = Buffer.from(await file.arrayBuffer());
    await writeFile(path.join(targetDir, filename), buffer);

    return {
      url: `/uploads/${safeFolder}/${filename}`,
      filename,
      mimeType: file.type,
      size: file.size,
    };
  }
}

export function getStorageProvider(): StorageProvider {
  const provider = getStorageProviderName();
  if (provider === "cloud") {
    throw new Error(
      "El adaptador de almacenamiento en la nube aún no está configurado."
    );
  }
  return new LocalStorageProvider();
}
