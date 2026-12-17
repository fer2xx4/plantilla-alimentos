import { toCents } from "@/lib/money";
import { slugify } from "@/lib/slug";

export const DEFAULT_BUSINESS_CONFIG = {
  id: "default",
  name: "Mi Negocio de Alimentos",
  tagline: "Comida recién hecha, lista para disfrutar",
  description: "Personaliza este texto desde el panel de administración.",
  primaryColor: "#ea580c",
  accentColor: "#fbbf24",
  logoUrl: null as string | null,
  heroImageUrl: null as string | null,
  phone: "55 0000 0000",
  whatsappNumber: "5215500000000",
  address: "Dirección del local",
  openingHours: "Lun - Dom: 9:00 AM - 9:00 PM",
  currency: "MXN",
  isOpen: true,
  deliveryEnabled: true,
  pickupEnabled: true,
  deliveryFeeCents: 0,
};

/**
 * Generates a unique URL slug by checking `exists` and appending `-2`, `-3`, etc.
 */
export async function buildUniqueSlug(
  rawName: string,
  exists: (candidate: string) => Promise<boolean>
): Promise<string> {
  const base = slugify(rawName) || "item";
  let candidate = base;
  let counter = 2;

  while (await exists(candidate)) {
    candidate = `${base}-${counter}`;
    counter += 1;
  }

  return candidate;
}

/**
 * Parses a decimal string/number price (e.g. "135.50") into integer cents.
 */
export function parsePriceToCents(value: string | number): number {
  const normalized =
    typeof value === "number" ? value : Number(value.replace(",", ".").trim());
  if (!Number.isFinite(normalized) || normalized < 0) {
    throw new Error("Ingresa un precio numérico válido.");
  }
  return toCents(normalized);
}
