import { z } from "zod";

export const ORDER_STATUSES = [
  "PENDING",
  "PREPARING",
  "READY",
  "DELIVERED",
  "CANCELLED",
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const DELIVERY_TYPES = ["PICKUP", "DELIVERY"] as const;
export type DeliveryType = (typeof DELIVERY_TYPES)[number];

export const PAYMENT_METHODS = ["CASH", "TRANSFER"] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export const loginSchema = z.object({
  email: z.string().trim().email("Ingresa un correo electrónico válido."),
  password: z.string().min(6, "La contraseña debe tener al menos 6 caracteres."),
});

export const businessConfigSchema = z.object({
  name: z.string().trim().min(2, "El nombre es obligatorio.").max(80),
  tagline: z.string().trim().min(2).max(140),
  description: z.string().trim().min(2).max(600),
  primaryColor: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/, "Color principal debe ser HEX válido (ej. #ea580c)."),
  accentColor: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/, "Color de acento debe ser HEX válido."),
  logoUrl: z.string().trim().optional().nullable(),
  heroImageUrl: z.string().trim().optional().nullable(),
  phone: z.string().trim().min(7, "Teléfono inválido.").max(30),
  whatsappNumber: z.string().trim().min(7, "WhatsApp inválido.").max(30),
  address: z.string().trim().min(3).max(200),
  openingHours: z.string().trim().min(3).max(120),
  currency: z.string().trim().min(3).max(5).default("MXN"),
  isOpen: z.boolean().default(true),
  deliveryEnabled: z.boolean().default(true),
  pickupEnabled: z.boolean().default(true),
  deliveryFeeCents: z.number().int().min(0).max(500000).default(0),
});

export const categorySchema = z.object({
  name: z.string().trim().min(2, "El nombre es obligatorio.").max(60),
  description: z.string().trim().max(240).optional().nullable(),
  sortOrder: z.number().int().min(0).max(9999).default(0),
  isActive: z.boolean().default(true),
});

export const productSchema = z.object({
  categoryId: z.string().min(1, "Selecciona una categoría."),
  name: z.string().trim().min(2, "El nombre es obligatorio.").max(100),
  description: z.string().trim().min(2, "La descripción es obligatoria.").max(400),
  priceCents: z.number().int().min(100, "El precio mínimo es 1.00.").max(10000000),
  imageUrl: z.string().trim().optional().nullable(),
  isAvailable: z.boolean().default(true),
  isFeatured: z.boolean().default(false),
  sortOrder: z.number().int().min(0).max(9999).default(0),
});

export const createOrderSchema = z
  .object({
    customerName: z.string().trim().min(2, "Tu nombre es obligatorio.").max(80),
    customerPhone: z.string().trim().min(8, "Ingresa un teléfono válido.").max(25),
    deliveryType: z.enum(DELIVERY_TYPES),
    deliveryAddress: z.string().trim().max(240).optional().nullable(),
    paymentMethod: z.enum(PAYMENT_METHODS),
    notes: z.string().trim().max(300).optional().nullable(),
    items: z
      .array(
        z.object({
          productId: z.string().min(1),
          quantity: z.number().int().min(1).max(99),
          notes: z.string().trim().max(160).optional().nullable(),
          options: z
            .array(
              z.object({
                optionId: z.string().min(1),
                quantity: z.number().int().min(1).max(12),
              })
            )
            .max(30)
            .optional(),
        })
      )
      .min(1, "Agrega al menos un producto al pedido."),
  })
  .refine(
    (data) =>
      data.deliveryType !== "DELIVERY" ||
      (typeof data.deliveryAddress === "string" &&
        data.deliveryAddress.trim().length >= 5),
    {
      message: "La dirección es obligatoria para pedidos a domicilio.",
      path: ["deliveryAddress"],
    }
  );

export const updateOrderStatusSchema = z.object({
  status: z.enum(ORDER_STATUSES),
});

export const optionGroupSchema = z.object({
  name: z.string().trim().min(2, "El nombre de la lista es obligatorio.").max(60),
});

export const optionSchema = z.object({
  name: z.string().trim().min(1, "El nombre de la opción es obligatorio.").max(60),
  priceDeltaCents: z.number().int().min(0).max(1000000).default(0),
  isAvailable: z.boolean().default(true),
});

export const productStepsSchema = z.object({
  steps: z
    .array(
      z.object({
        groupId: z.string().min(1),
        title: z.string().trim().max(80).optional().nullable(),
        minSelect: z.number().int().min(0).max(20),
        maxSelect: z.number().int().min(1).max(20),
        allowRepeat: z.boolean(),
      })
    )
    .max(12, "Un producto puede tener hasta 12 pasos."),
});

const passwordField = z
  .string()
  .min(10, "La contraseña debe tener al menos 10 caracteres.")
  .max(72, "La contraseña es demasiado larga.");

export const managerCreateSchema = z.object({
  name: z.string().trim().min(2, "El nombre es obligatorio.").max(60),
  email: z.string().trim().toLowerCase().email("Correo inválido.").max(120),
  password: passwordField,
});

export const passwordResetSchema = z.object({ password: passwordField });

