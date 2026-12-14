"use client";

import Image from "next/image";
import Link from "next/link";
import { FormEvent, useMemo, useState } from "react";
import {
  UtensilsCrossed,
  ShieldCheck,
  Clock,
  MapPin,
  Phone,
  ShoppingBag,
  Plus,
  Minus,
  Trash2,
  Search,
  X,
  CheckCircle2,
  MessageCircle,
} from "lucide-react";
import { formatPrice } from "@/lib/money";
import {
  buildWhatsappOrderUrl,
  DELIVERY_TYPE_LABELS,
  PAYMENT_METHOD_LABELS,
} from "@/lib/orders";
import type { DeliveryType, PaymentMethod } from "@/lib/validations";

export interface StorefrontConfig {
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

export interface StorefrontProduct {
  id: string;
  categoryId: string;
  name: string;
  description: string;
  priceCents: number;
  imageUrl: string | null;
  isFeatured: boolean;
}

export interface StorefrontCategory {
  id: string;
  name: string;
  description: string | null;
  products: StorefrontProduct[];
}

interface CartEntry {
  product: StorefrontProduct;
  quantity: number;
  notes: string;
}

interface ConfirmedOrder {
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  deliveryType: DeliveryType;
  deliveryAddress: string | null;
  paymentMethod: PaymentMethod;
  notes: string | null;
  subtotalCents: number;
  deliveryFeeCents: number;
  totalCents: number;
  items: Array<{
    id: string;
    productName: string;
    quantity: number;
    lineTotalCents: number;
    notes: string | null;
  }>;
}

export function StorefrontApp({
  config,
  categories,
}: {
  config: StorefrontConfig;
  categories: StorefrontCategory[];
}) {
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [cart, setCart] = useState<Record<string, CartEntry>>({});
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Checkout state
  const defaultDeliveryType: DeliveryType = config.pickupEnabled
    ? "PICKUP"
    : "DELIVERY";
  const [deliveryType, setDeliveryType] =
    useState<DeliveryType>(defaultDeliveryType);
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("CASH");
  const [orderNotes, setOrderNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<ConfirmedOrder | null>(
    null
  );

  const canOrder =
    config.isOpen && (config.pickupEnabled || config.deliveryEnabled);

  const cartEntries = useMemo(() => Object.values(cart), [cart]);
  const totalItemsCount = useMemo(
    () => cartEntries.reduce((sum, entry) => sum + entry.quantity, 0),
    [cartEntries]
  );
  const subtotalCents = useMemo(
    () =>
      cartEntries.reduce(
        (sum, entry) => sum + entry.product.priceCents * entry.quantity,
        0
      ),
    [cartEntries]
  );
  const activeDeliveryFee =
    deliveryType === "DELIVERY" && config.deliveryEnabled
      ? config.deliveryFeeCents
      : 0;
  const totalCents = subtotalCents + activeDeliveryFee;

  const visibleCategories = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return categories
      .filter(
        (cat) => selectedCategoryId === "ALL" || cat.id === selectedCategoryId
      )
      .map((cat) => ({
        ...cat,
        products: cat.products.filter(
          (p) =>
            !query ||
            p.name.toLowerCase().includes(query) ||
            p.description.toLowerCase().includes(query)
        ),
      }))
      .filter((cat) => cat.products.length > 0);
  }, [categories, selectedCategoryId, searchQuery]);

  function addToCart(product: StorefrontProduct) {
    if (!canOrder) return;
    setConfirmedOrder(null);
    setCart((prev) => {
      const existing = prev[product.id];
      return {
        ...prev,
        [product.id]: {
          product,
          quantity: existing ? existing.quantity + 1 : 1,
          notes: existing?.notes ?? "",
        },
      };
    });
  }

  function updateQuantity(productId: string, delta: number) {
    setCart((prev) => {
      const existing = prev[productId];
      if (!existing) return prev;
      const nextQty = existing.quantity + delta;
      if (nextQty <= 0) {
        const rest = { ...prev };
        delete rest[productId];
        return rest;
      }
      return {
        ...prev,
        [productId]: { ...existing, quantity: nextQty },
      };
    });
  }

  function updateItemNotes(productId: string, notes: string) {
    setCart((prev) => {
      const existing = prev[productId];
      if (!existing) return prev;
      return {
        ...prev,
        [productId]: { ...existing, notes },
      };
    });
  }

  function removeItem(productId: string) {
    setCart((prev) => {
      const rest = { ...prev };
      delete rest[productId];
      return rest;
    });
  }

  async function handleCheckoutSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setCheckoutError(null);
    if (cartEntries.length === 0) return;

    setSubmitting(true);
    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName,
          customerPhone,
          deliveryType,
          deliveryAddress:
            deliveryType === "DELIVERY" ? deliveryAddress : undefined,
          paymentMethod,
          notes: orderNotes || undefined,
          items: cartEntries.map((entry) => ({
            productId: entry.product.id,
            quantity: entry.quantity,
            notes: entry.notes || undefined,
          })),
        }),
      });

      const json = await response.json();
      if (!response.ok || !json.ok) {
        setCheckoutError(json.error ?? "No se pudo registrar tu pedido.");
        return;
      }

      setConfirmedOrder(json.data);
      setCart({});
      setOrderNotes("");
    } catch {
      setCheckoutError("Error de red al enviar tu pedido. Intenta de nuevo.");
    } finally {
      setSubmitting(false);
    }
  }

  const whatsappUrl = confirmedOrder
    ? buildWhatsappOrderUrl(config.whatsappNumber, {
        ...confirmedOrder,
        businessName: config.name,
        currency: config.currency,
      })
    : null;

  return (
    <div className="min-h-screen flex flex-col pb-24 sm:pb-10">
      {/* Header */}
      <header className="border-b border-stone-200 bg-white/95 backdrop-blur sticky top-0 z-20">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            {config.logoUrl ? (
              <div className="relative w-10 h-10 rounded-xl overflow-hidden border border-stone-200 bg-white shrink-0">
                <Image
                  src={config.logoUrl}
                  alt={config.name}
                  fill
                  unoptimized
                  className="object-cover"
                />
              </div>
            ) : (
              <span
                className="w-9 h-9 rounded-xl flex items-center justify-center text-white shadow-sm shrink-0"
                style={{ backgroundColor: config.primaryColor }}
              >
                <UtensilsCrossed className="w-5 h-5" />
              </span>
            )}
            <div className="min-w-0">
              <p className="font-bold text-stone-900 leading-tight truncate">
                {config.name}
              </p>
              <p className="text-xs text-stone-500 truncate">
                {config.isOpen ? "Abierto ahora" : "Cerrado por el momento"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-semibold text-white shadow-xs transition cursor-pointer"
              style={{ backgroundColor: config.primaryColor }}
            >
              <ShoppingBag className="w-4 h-4" />
              <span className="hidden sm:inline">Pedido</span>
              <span className="rounded-full bg-black/20 px-2 py-0.5 text-xs">
                {totalItemsCount}
              </span>
            </button>

            <Link
              href="/admin"
              className="inline-flex items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm font-medium text-stone-700 hover:bg-stone-100 transition"
              title="Panel de administración"
            >
              <ShieldCheck className="w-4 h-4" />
              <span className="hidden md:inline">Admin</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-8">
        {/* Hero */}
        <section className="rounded-2xl bg-white border border-stone-200 overflow-hidden shadow-sm">
          {config.heroImageUrl && (
            <div className="relative h-48 sm:h-64 w-full bg-stone-100">
              <Image
                src={config.heroImageUrl}
                alt={config.name}
                fill
                unoptimized
                className="object-cover"
              />
            </div>
          )}

          <div className="p-6 sm:p-8">
            <span
              className="inline-block text-xs font-semibold uppercase tracking-wider px-3 py-1 rounded-full text-white mb-4"
              style={{
                backgroundColor: config.isOpen
                  ? config.primaryColor
                  : "#57534e",
              }}
            >
              {config.isOpen ? "Menú disponible para pedir" : "Cerrado ahora"}
            </span>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-stone-900">
              {config.name}
            </h1>
            <p className="mt-2 text-lg text-stone-600">{config.tagline}</p>
            <p className="mt-3 text-sm text-stone-500 max-w-2xl">
              {config.description}
            </p>

            <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm text-stone-600 pt-5 border-t border-stone-100">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-stone-400 shrink-0" />
                <span>{config.openingHours}</span>
              </div>
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-stone-400 shrink-0" />
                <span>{config.address}</span>
              </div>
              <div className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-stone-400 shrink-0" />
                <span>{config.phone}</span>
              </div>
            </div>
          </div>
        </section>

        {!canOrder && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            Por el momento no estamos recibiendo pedidos en línea, pero puedes
            consultar nuestro menú.
          </div>
        )}

        {/* Filter Bar */}
        <section className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-3 sm:items-center justify-between">
            <div className="flex gap-2 overflow-x-auto pb-1">
              <button
                type="button"
                onClick={() => setSelectedCategoryId("ALL")}
                className={`px-3.5 py-1.5 rounded-full text-sm font-medium whitespace-nowrap transition cursor-pointer ${
                  selectedCategoryId === "ALL"
                    ? "text-white shadow-xs"
                    : "bg-white border border-stone-200 text-stone-700 hover:bg-stone-100"
                }`}
                style={
                  selectedCategoryId === "ALL"
                    ? { backgroundColor: config.primaryColor }
                    : undefined
                }
              >
                Todo el menú
              </button>
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategoryId(cat.id)}
                  className={`px-3.5 py-1.5 rounded-full text-sm font-medium whitespace-nowrap transition cursor-pointer ${
                    selectedCategoryId === cat.id
                      ? "text-white shadow-xs"
                      : "bg-white border border-stone-200 text-stone-700 hover:bg-stone-100"
                  }`}
                  style={
                    selectedCategoryId === cat.id
                      ? { backgroundColor: config.primaryColor }
                      : undefined
                  }
                >
                  {cat.name}
                </button>
              ))}
            </div>

            <div className="relative sm:w-64 shrink-0">
              <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar platillo..."
                className="w-full rounded-xl border border-stone-300 bg-white pl-9 pr-3 py-2 text-sm"
              />
            </div>
          </div>
        </section>

        {/* Menu Sections */}
        <section className="space-y-10">
          {visibleCategories.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-10 text-center text-sm text-stone-500">
              No encontramos platillos que coincidan con tu búsqueda.
            </div>
          ) : (
            visibleCategories.map((category) => (
              <div key={category.id} className="space-y-4">
                <div>
                  <h2 className="text-xl font-bold text-stone-900">
                    {category.name}
                  </h2>
                  {category.description && (
                    <p className="text-sm text-stone-500">
                      {category.description}
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {category.products.map((product) => {
                    const inCart = cart[product.id];
                    return (
                      <article
                        key={product.id}
                        className="rounded-2xl border border-stone-200 bg-white overflow-hidden flex flex-col justify-between shadow-xs hover:shadow-md transition"
                      >
                        <div>
                          {product.imageUrl ? (
                            <div className="relative h-44 bg-stone-100">
                              <Image
                                src={product.imageUrl}
                                alt={product.name}
                                fill
                                unoptimized
                                className="object-cover"
                              />
                            </div>
                          ) : (
                            <div className="h-32 bg-stone-100 flex items-center justify-center">
                              <UtensilsCrossed className="w-7 h-7 text-stone-300" />
                            </div>
                          )}

                          <div className="p-4">
                            <div className="flex items-start justify-between gap-2">
                              <h3 className="font-semibold text-stone-900">
                                {product.name}
                              </h3>
                              {product.isFeatured && (
                                <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 shrink-0">
                                  Destacado
                                </span>
                              )}
                            </div>
                            <p className="mt-2 text-sm text-stone-600 line-clamp-2">
                              {product.description}
                            </p>
                          </div>
                        </div>

                        <div className="px-4 pb-4 pt-3 border-t border-stone-100 flex items-center justify-between gap-2">
                          <span className="font-bold text-stone-900 text-base">
                            {formatPrice(product.priceCents, config.currency)}
                          </span>

                          {canOrder ? (
                            inCart ? (
                              <div className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-stone-50 p-1">
                                <button
                                  type="button"
                                  onClick={() => updateQuantity(product.id, -1)}
                                  className="w-7 h-7 rounded-lg bg-white border border-stone-200 flex items-center justify-center text-stone-700 hover:bg-stone-100 cursor-pointer"
                                  aria-label={`Quitar uno de ${product.name}`}
                                >
                                  <Minus className="w-3.5 h-3.5" />
                                </button>
                                <span className="w-6 text-center text-sm font-semibold">
                                  {inCart.quantity}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => updateQuantity(product.id, 1)}
                                  className="w-7 h-7 rounded-lg text-white flex items-center justify-center cursor-pointer"
                                  style={{ backgroundColor: config.primaryColor }}
                                  aria-label={`Agregar otro ${product.name}`}
                                >
                                  <Plus className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => addToCart(product)}
                                className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold text-white hover:opacity-90 transition cursor-pointer"
                                style={{ backgroundColor: config.primaryColor }}
                              >
                                <Plus className="w-3.5 h-3.5" />
                                Agregar
                              </button>
                            )
                          ) : (
                            <span className="text-xs text-stone-400">
                              Solo consulta
                            </span>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </section>
      </main>

      {/* Mobile Floating Cart Bar */}
      {totalItemsCount > 0 && !drawerOpen && (
        <div className="fixed bottom-4 inset-x-4 sm:hidden z-30">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="w-full rounded-2xl px-5 py-3.5 text-white font-semibold shadow-lg flex items-center justify-between cursor-pointer"
            style={{ backgroundColor: config.primaryColor }}
          >
            <span className="inline-flex items-center gap-2">
              <ShoppingBag className="w-5 h-5" />
              Ver pedido ({totalItemsCount})
            </span>
            <span>{formatPrice(subtotalCents, config.currency)}</span>
          </button>
        </div>
      )}

      {/* Slide-over Cart & Checkout Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-40 flex justify-end bg-black/40 backdrop-blur-[1px]">
          <div className="w-full max-w-md bg-white h-full flex flex-col shadow-2xl">
            <div className="px-5 py-4 border-b border-stone-200 flex items-center justify-between">
              <h2 className="text-lg font-bold text-stone-900">
                {confirmedOrder ? "Pedido confirmado" : "Tu Pedido"}
              </h2>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="rounded-lg p-1.5 text-stone-500 hover:bg-stone-100 cursor-pointer"
                aria-label="Cerrar carrito"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-6">
              {confirmedOrder ? (
                <div className="space-y-5">
                  <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-center space-y-2">
                    <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
                    <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
                      Pedido registrado
                    </p>
                    <p className="text-2xl font-bold text-stone-900">
                      {confirmedOrder.orderNumber}
                    </p>
                    <p className="text-sm text-stone-600">
                      Gracias, {confirmedOrder.customerName}. Ya recibimos tu
                      orden en cocina.
                    </p>
                  </div>

                  <div className="rounded-xl border border-stone-200 p-4 space-y-3 text-sm">
                    <div className="flex justify-between text-stone-600">
                      <span>Modalidad</span>
                      <span className="font-medium text-stone-900">
                        {DELIVERY_TYPE_LABELS[confirmedOrder.deliveryType]}
                      </span>
                    </div>
                    <div className="flex justify-between text-stone-600">
                      <span>Pago</span>
                      <span className="font-medium text-stone-900">
                        {PAYMENT_METHOD_LABELS[confirmedOrder.paymentMethod]}
                      </span>
                    </div>

                    <div className="border-t border-stone-100 pt-3 space-y-1.5">
                      {confirmedOrder.items.map((item) => (
                        <div
                          key={item.id}
                          className="flex justify-between text-stone-700"
                        >
                          <span>
                            {item.quantity}x {item.productName}
                          </span>
                          <span className="font-medium">
                            {formatPrice(item.lineTotalCents, config.currency)}
                          </span>
                        </div>
                      ))}
                    </div>

                    <div className="border-t border-stone-100 pt-3 flex justify-between font-bold text-base text-stone-900">
                      <span>Total</span>
                      <span>
                        {formatPrice(confirmedOrder.totalCents, config.currency)}
                      </span>
                    </div>
                  </div>

                  {whatsappUrl && (
                    <a
                      href={whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white hover:bg-emerald-700 transition"
                    >
                      <MessageCircle className="w-4 h-4" />
                      Enviar resumen por WhatsApp
                    </a>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      setConfirmedOrder(null);
                      setDrawerOpen(false);
                    }}
                    className="w-full rounded-xl border border-stone-300 px-4 py-2.5 text-sm font-medium text-stone-700 hover:bg-stone-100 cursor-pointer"
                  >
                    Seguir viendo el menú
                  </button>
                </div>
              ) : cartEntries.length === 0 ? (
                <div className="text-center py-16 space-y-3">
                  <ShoppingBag className="w-10 h-10 text-stone-300 mx-auto" />
                  <p className="text-sm text-stone-500">
                    Tu carrito está vacío. Agrega platillos del menú para
                    comenzar.
                  </p>
                </div>
              ) : (
                <>
                  {/* Cart items */}
                  <div className="space-y-3">
                    {cartEntries.map(({ product, quantity, notes }) => (
                      <div
                        key={product.id}
                        className="rounded-xl border border-stone-200 p-3.5 space-y-2.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="font-semibold text-sm text-stone-900">
                              {product.name}
                            </p>
                            <p className="text-xs text-stone-500">
                              {formatPrice(product.priceCents, config.currency)}{" "}
                              c/u
                            </p>
                          </div>

                          <button
                            type="button"
                            onClick={() => removeItem(product.id)}
                            className="text-stone-400 hover:text-red-600 cursor-pointer"
                            aria-label={`Eliminar ${product.name}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>

                        <div className="flex items-center justify-between">
                          <div className="inline-flex items-center gap-2 rounded-lg border border-stone-200 px-1.5 py-1">
                            <button
                              type="button"
                              onClick={() => updateQuantity(product.id, -1)}
                              className="p-1 text-stone-600 hover:text-stone-900 cursor-pointer"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="text-sm font-semibold w-5 text-center">
                              {quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateQuantity(product.id, 1)}
                              className="p-1 text-stone-600 hover:text-stone-900 cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <span className="font-bold text-sm text-stone-900">
                            {formatPrice(
                              product.priceCents * quantity,
                              config.currency
                            )}
                          </span>
                        </div>

                        <input
                          type="text"
                          value={notes}
                          onChange={(e) =>
                            updateItemNotes(product.id, e.target.value)
                          }
                          placeholder="Nota (ej. sin cebolla, salsa aparte)"
                          className="w-full rounded-lg border border-stone-200 px-2.5 py-1.5 text-xs text-stone-700"
                        />
                      </div>
                    ))}
                  </div>

                  {/* Checkout Form */}
                  <form
                    id="checkout-form"
                    onSubmit={handleCheckoutSubmit}
                    className="space-y-4 pt-4 border-t border-stone-200"
                  >
                    <h3 className="font-semibold text-sm text-stone-900">
                      Datos de tu pedido
                    </h3>

                    {checkoutError && (
                      <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                        {checkoutError}
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-stone-700 mb-1">
                          Tu nombre
                        </label>
                        <input
                          type="text"
                          required
                          value={customerName}
                          onChange={(e) => setCustomerName(e.target.value)}
                          placeholder="Ej. Ana López"
                          className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-stone-700 mb-1">
                          Teléfono / WhatsApp
                        </label>
                        <input
                          type="tel"
                          required
                          value={customerPhone}
                          onChange={(e) => setCustomerPhone(e.target.value)}
                          placeholder="55 1234 5678"
                          className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-stone-700 mb-1.5">
                        Tipo de entrega
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        {config.pickupEnabled && (
                          <button
                            type="button"
                            onClick={() => setDeliveryType("PICKUP")}
                            className={`rounded-xl border px-3 py-2 text-xs font-semibold transition cursor-pointer ${
                              deliveryType === "PICKUP"
                                ? "border-stone-900 bg-stone-900 text-white"
                                : "border-stone-300 bg-white text-stone-700"
                            }`}
                          >
                            Recoger en local
                          </button>
                        )}
                        {config.deliveryEnabled && (
                          <button
                            type="button"
                            onClick={() => setDeliveryType("DELIVERY")}
                            className={`rounded-xl border px-3 py-2 text-xs font-semibold transition cursor-pointer ${
                              deliveryType === "DELIVERY"
                                ? "border-stone-900 bg-stone-900 text-white"
                                : "border-stone-300 bg-white text-stone-700"
                            }`}
                          >
                            Envío (
                            {config.deliveryFeeCents > 0
                              ? formatPrice(
                                  config.deliveryFeeCents,
                                  config.currency
                                )
                              : "Gratis"}
                            )
                          </button>
                        )}
                      </div>
                    </div>

                    {deliveryType === "DELIVERY" && config.deliveryEnabled && (
                      <div>
                        <label className="block text-xs font-medium text-stone-700 mb-1">
                          Dirección de entrega
                        </label>
                        <textarea
                          rows={2}
                          required
                          value={deliveryAddress}
                          onChange={(e) => setDeliveryAddress(e.target.value)}
                          placeholder="Calle, número, colonia y referencias..."
                          className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                        />
                      </div>
                    )}

                    <div>
                      <label className="block text-xs font-medium text-stone-700 mb-1.5">
                        Método de pago (al recibir)
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        {(["CASH", "TRANSFER"] as const).map((method) => (
                          <button
                            key={method}
                            type="button"
                            onClick={() => setPaymentMethod(method)}
                            className={`rounded-xl border px-3 py-2 text-xs font-semibold transition cursor-pointer ${
                              paymentMethod === method
                                ? "border-stone-900 bg-stone-900 text-white"
                                : "border-stone-300 bg-white text-stone-700"
                            }`}
                          >
                            {PAYMENT_METHOD_LABELS[method]}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-stone-700 mb-1">
                        Comentarios generales (opcional)
                      </label>
                      <input
                        type="text"
                        value={orderNotes}
                        onChange={(e) => setOrderNotes(e.target.value)}
                        placeholder="Ej. Tocar timbre azul"
                        className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                      />
                    </div>
                  </form>
                </>
              )}
            </div>

            {!confirmedOrder && cartEntries.length > 0 && (
              <div className="border-t border-stone-200 p-5 space-y-3 bg-stone-50">
                <div className="space-y-1 text-sm">
                  <div className="flex justify-between text-stone-600">
                    <span>Subtotal</span>
                    <span>{formatPrice(subtotalCents, config.currency)}</span>
                  </div>
                  {activeDeliveryFee > 0 && (
                    <div className="flex justify-between text-stone-600">
                      <span>Envío</span>
                      <span>
                        {formatPrice(activeDeliveryFee, config.currency)}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between font-bold text-base text-stone-900 pt-1">
                    <span>Total</span>
                    <span>{formatPrice(totalCents, config.currency)}</span>
                  </div>
                </div>

                <button
                  type="submit"
                  form="checkout-form"
                  disabled={submitting}
                  className="w-full rounded-xl py-3 text-sm font-semibold text-white hover:opacity-95 disabled:opacity-60 transition cursor-pointer"
                  style={{ backgroundColor: config.primaryColor }}
                >
                  {submitting ? "Enviando pedido..." : "Confirmar pedido"}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
