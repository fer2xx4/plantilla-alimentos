export const SUPER_ADMIN_ROLE = "SUPER_ADMIN";
export const MANAGER_ROLE = "ADMIN";

/** Campos que definen la marca: solo los cambia el super administrador. */
export const BRAND_FIELDS = [
  "name",
  "tagline",
  "description",
  "primaryColor",
  "accentColor",
  "logoUrl",
  "heroImageUrl",
] as const;

export function isSuperAdmin(role: string): boolean {
  return role === SUPER_ADMIN_ROLE;
}

export function canEditBrand(role: string): boolean {
  return isSuperAdmin(role);
}

/** Devuelve los datos recibidos pero con la marca tal como ya estaba guardada. */
export function lockBrandFields<T extends Record<string, unknown>>(
  incoming: T,
  stored: Record<string, unknown>
): T {
  const result: Record<string, unknown> = { ...incoming };
  for (const field of BRAND_FIELDS) {
    result[field] = stored[field];
  }
  return result as T;
}
