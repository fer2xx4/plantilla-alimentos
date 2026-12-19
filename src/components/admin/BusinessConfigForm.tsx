"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { Save, CheckCircle2 } from "lucide-react";
import { ImageUploadField } from "@/components/admin/ImageUploadField";
import { toCents } from "@/lib/money";

export interface BusinessConfigData {
  name: string;
  tagline: string;
  description: string;
  primaryColor: string;
  accentColor: string;
  logoUrl: string | null;
  heroImageUrl: string | null;
  phone: string;
  whatsappNumber: string;
  address: string;
  openingHours: string;
  currency: string;
  isOpen: boolean;
  deliveryEnabled: boolean;
  pickupEnabled: boolean;
  deliveryFeeCents: number;
}

export function BusinessConfigForm({
  initialData,
  canEditBrand = true,
}: {
  initialData: BusinessConfigData;
  canEditBrand?: boolean;
}) {
  const router = useRouter();
  const [form, setForm] = useState<BusinessConfigData>(initialData);
  const [deliveryFeeText, setDeliveryFeeText] = useState(
    (initialData.deliveryFeeCents / 100).toFixed(2)
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSavedNotice(false);
    setSaving(true);

    try {
      const parsedFee = Number(deliveryFeeText.replace(",", "."));
      if (!Number.isFinite(parsedFee) || parsedFee < 0) {
        setError("El costo de envío debe ser un número válido igual o mayor a 0.");
        setSaving(false);
        return;
      }

      const response = await fetch("/api/admin/business", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          deliveryFeeCents: toCents(parsedFee),
        }),
      });

      const data = await response.json();
      if (!response.ok || !data.ok) {
        setError(data.error ?? "No se pudo guardar la configuración.");
        return;
      }

      setSavedNotice(true);
      router.refresh();
    } catch {
      setError("Error de red al guardar los cambios.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {savedNotice && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          Configuración guardada. Los cambios ya se reflejan en la tienda pública.
        </div>
      )}

      <section className="rounded-2xl border border-stone-200 bg-white p-6 space-y-5">
        <h2 className="text-lg font-semibold text-stone-900">
          Identidad y Apariencia
        </h2>

        {!canEditBrand && (
          <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
            El nombre, el logo y los colores solo los puede cambiar el super
            administrador. Si necesitas un cambio, avísale.
          </p>
        )}

        <fieldset
          disabled={!canEditBrand}
          className="m-0 min-w-0 space-y-5 border-0 p-0 disabled:opacity-60"
        >

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-stone-700 mb-1">
              Nombre del negocio
            </label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full rounded-lg border border-stone-300 px-3.5 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-stone-700 mb-1">
              Eslogan corto
            </label>
            <input
              type="text"
              required
              value={form.tagline}
              onChange={(e) => setForm({ ...form, tagline: e.target.value })}
              className="w-full rounded-lg border border-stone-300 px-3.5 py-2 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-stone-700 mb-1">
            Descripción del negocio
          </label>
          <textarea
            rows={3}
            required
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            className="w-full rounded-lg border border-stone-300 px-3.5 py-2 text-sm"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
          <ImageUploadField
            label="Logo del negocio"
            folder="branding"
            value={form.logoUrl}
            onChange={(logoUrl) => setForm({ ...form, logoUrl })}
          />
          <ImageUploadField
            label="Imagen de portada (opcional)"
            folder="branding"
            value={form.heroImageUrl}
            onChange={(heroImageUrl) => setForm({ ...form, heroImageUrl })}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
          <div>
            <label className="block text-sm font-medium text-stone-700 mb-1">
              Color principal (HEX)
            </label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={form.primaryColor}
                onChange={(e) =>
                  setForm({ ...form, primaryColor: e.target.value })
                }
                className="h-9 w-12 rounded border border-stone-300 cursor-pointer"
              />
              <input
                type="text"
                value={form.primaryColor}
                onChange={(e) =>
                  setForm({ ...form, primaryColor: e.target.value })
                }
                className="flex-1 rounded-lg border border-stone-300 px-3 py-2 text-sm font-mono"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-stone-700 mb-1">
              Color de acento (HEX)
            </label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={form.accentColor}
                onChange={(e) =>
                  setForm({ ...form, accentColor: e.target.value })
                }
                className="h-9 w-12 rounded border border-stone-300 cursor-pointer"
              />
              <input
                type="text"
                value={form.accentColor}
                onChange={(e) =>
                  setForm({ ...form, accentColor: e.target.value })
                }
                className="flex-1 rounded-lg border border-stone-300 px-3 py-2 text-sm font-mono"
              />
            </div>
          </div>
        </div>
        </fieldset>
      </section>

      <section className="rounded-2xl border border-stone-200 bg-white p-6 space-y-5">
        <h2 className="text-lg font-semibold text-stone-900">
          Contacto y Operación
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-stone-700 mb-1">
              Teléfono
            </label>
            <input
              type="text"
              required
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="w-full rounded-lg border border-stone-300 px-3.5 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-stone-700 mb-1">
              WhatsApp (con lada internacional, ej. 5215512345678)
            </label>
            <input
              type="text"
              required
              value={form.whatsappNumber}
              onChange={(e) =>
                setForm({ ...form, whatsappNumber: e.target.value })
              }
              className="w-full rounded-lg border border-stone-300 px-3.5 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-stone-700 mb-1">
              Dirección del local
            </label>
            <input
              type="text"
              required
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="w-full rounded-lg border border-stone-300 px-3.5 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-stone-700 mb-1">
              Horarios de atención
            </label>
            <input
              type="text"
              required
              value={form.openingHours}
              onChange={(e) =>
                setForm({ ...form, openingHours: e.target.value })
              }
              className="w-full rounded-lg border border-stone-300 px-3.5 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-stone-700 mb-1">
              Moneda (código ISO)
            </label>
            <select
              value={form.currency}
              onChange={(e) => setForm({ ...form, currency: e.target.value })}
              className="w-full rounded-lg border border-stone-300 px-3.5 py-2 text-sm bg-white"
            >
              <option value="MXN">MXN — Peso Mexicano</option>
              <option value="USD">USD — Dólar</option>
              <option value="COP">COP — Peso Colombiano</option>
              <option value="ARS">ARS — Peso Argentino</option>
              <option value="EUR">EUR — Euro</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-stone-700 mb-1">
              Costo de envío a domicilio ({form.currency})
            </label>
            <input
              type="number"
              min="0"
              step="0.50"
              value={deliveryFeeText}
              onChange={(e) => setDeliveryFeeText(e.target.value)}
              className="w-full rounded-lg border border-stone-300 px-3.5 py-2 text-sm"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-6 pt-2">
          <label className="inline-flex items-center gap-2 text-sm text-stone-700 cursor-pointer">
            <input
              type="checkbox"
              checked={form.isOpen}
              onChange={(e) => setForm({ ...form, isOpen: e.target.checked })}
              className="rounded border-stone-300"
            />
            Negocio abierto ahora
          </label>

          <label className="inline-flex items-center gap-2 text-sm text-stone-700 cursor-pointer">
            <input
              type="checkbox"
              checked={form.pickupEnabled}
              onChange={(e) =>
                setForm({ ...form, pickupEnabled: e.target.checked })
              }
              className="rounded border-stone-300"
            />
            Permitir recoger en local
          </label>

          <label className="inline-flex items-center gap-2 text-sm text-stone-700 cursor-pointer">
            <input
              type="checkbox"
              checked={form.deliveryEnabled}
              onChange={(e) =>
                setForm({ ...form, deliveryEnabled: e.target.checked })
              }
              className="rounded border-stone-300"
            />
            Permitir envío a domicilio
          </label>
        </div>
      </section>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-xl bg-stone-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-stone-800 disabled:opacity-60 transition cursor-pointer"
        >
          <Save className="w-4 h-4" />
          {saving ? "Guardando..." : "Guardar cambios"}
        </button>
      </div>
    </form>
  );
}
