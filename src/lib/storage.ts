import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { getStorageProviderName } from "@/lib/env";

const ALLOWED_MIME_TYPES: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
};

// Vercel rechaza peticiones de más de 4.5 MB; se deja margen para el multipart.
const MAX_UPLOAD_BYTES = 4 * 1024 * 1024; // 4 MB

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
    throw new Error("La imagen debe pesar entre 1 byte y 4 MB.");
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

function requireEnv(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(`Falta la variable de entorno ${name}.`);
  }
  return value;
}

/**
 * Las claves nuevas (sb_secret_...) no son JWT y van solo en `apikey`.
 * Las antiguas service_role (JWT) necesitan además `Authorization`.
 */
export function supabaseAuthHeaders(key: string): Record<string, string> {
  return key.startsWith("sb_")
    ? { apikey: key }
    : { apikey: key, Authorization: `Bearer ${key}` };
}

/** Supabase Storage (bucket público) para producción. */
class SupabaseStorageProvider implements StorageProvider {
  async saveImage(file: File, folder = "products"): Promise<UploadResult> {
    const ext = validateImageFile(file);
    const baseUrl = requireEnv("SUPABASE_URL").replace(/\/+$/, "");
    const key = requireEnv("SUPABASE_SECRET_KEY");
    const bucket = process.env.SUPABASE_STORAGE_BUCKET?.trim() || "uploads";
    const filename = `${randomUUID()}${ext}`;
    const objectPath = `${bucket}/${sanitizeFolderName(folder)}/${filename}`;

    const response = await fetch(`${baseUrl}/storage/v1/object/${objectPath}`, {
      method: "POST",
      headers: { ...supabaseAuthHeaders(key), "Content-Type": file.type },
      body: await file.arrayBuffer(),
    });

    if (!response.ok) {
      console.error("[STORAGE_ERROR]", response.status, await response.text());
      throw new Error("No se pudo guardar la imagen en la nube.");
    }

    return {
      url: `${baseUrl}/storage/v1/object/public/${objectPath}`,
      filename,
      mimeType: file.type,
      size: file.size,
    };
  }
}

export function getStorageProvider(): StorageProvider {
  const provider = getStorageProviderName();
  if (provider === "cloud") {
    return new SupabaseStorageProvider();
  }
  return new LocalStorageProvider();
}
