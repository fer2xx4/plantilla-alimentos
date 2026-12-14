"use client";

import Image from "next/image";
import { ChangeEvent, useRef, useState } from "react";
import { ImagePlus, Trash2, Loader2 } from "lucide-react";

interface ImageUploadFieldProps {
  label: string;
  folder: "products" | "branding";
  value: string | null | undefined;
  onChange: (nextUrl: string | null) => void;
  aspectHint?: string;
}

export function ImageUploadField({
  label,
  folder,
  value,
  onChange,
  aspectHint = "JPG, PNG o WEBP (máx. 5 MB)",
}: ImageUploadFieldProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    setError(null);
    setUploading(true);

    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("folder", folder);

      const response = await fetch("/api/admin/upload", {
        method: "POST",
        body: formData,
      });
      const data = await response.json();

      if (!response.ok || !data.ok) {
        setError(data.error ?? "No se pudo subir la imagen.");
        return;
      }

      onChange(data.data.url);
    } catch {
      setError("Error de red al subir la imagen.");
    } finally {
      setUploading(false);
      if (inputRef.current) {
        inputRef.current.value = "";
      }
    }
  }

  return (
    <div className="space-y-2">
      <label className="block text-sm font-medium text-stone-700">
        {label}
      </label>

      <div className="flex flex-col sm:flex-row sm:items-center gap-4">
        <div className="relative w-28 h-24 rounded-xl border border-stone-200 bg-stone-100 overflow-hidden flex items-center justify-center shrink-0">
          {value ? (
            <Image
              src={value}
              alt={label}
              fill
              unoptimized
              className="object-cover"
            />
          ) : (
            <span className="text-xs text-stone-400 text-center px-2">
              Sin imagen
            </span>
          )}
        </div>

        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={inputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              disabled={uploading}
              onClick={() => inputRef.current?.click()}
              className="inline-flex items-center gap-2 rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-sm font-medium text-stone-700 hover:bg-stone-100 disabled:opacity-60 transition cursor-pointer"
            >
              {uploading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <ImagePlus className="w-4 h-4" />
              )}
              {uploading ? "Subiendo..." : value ? "Cambiar imagen" : "Subir imagen"}
            </button>

            {value && (
              <button
                type="button"
                onClick={() => onChange(null)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-sm font-medium text-red-700 hover:bg-red-100 transition cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                Quitar
              </button>
            )}
          </div>
          <p className="text-xs text-stone-500">{aspectHint}</p>
          {error && <p className="text-xs text-red-600">{error}</p>}
        </div>
      </div>
    </div>
  );
}
