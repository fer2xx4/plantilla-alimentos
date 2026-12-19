"use client";

import Image from "next/image";
import { CSSProperties, FormEvent, useMemo, useRef, useState } from "react";
import {
  UtensilsCrossed,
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
import { readableTextOn } from "@/lib/color";
import { formatPrice } from "@/lib/money";
import { formatOptionLines } from "@/lib/options";
import {
  canCompleteSteps,
  extraCentsOf,
  labelsOf,
  toRequested,
  type Selection,
  type WizardStep,
} from "@/lib/wizard";
import {
  buildWhatsappOrderUrl,
  DELIVERY_TYPE_LABELS,
  PAYMENT_METHOD_LABELS,
} from "@/lib/orders";
import type { DeliveryType, PaymentMethod } from "@/lib/validations";
import { ProductWizard } from "./ProductWizard";
import { ThemeToggle } from "./ThemeToggle";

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
  steps: WizardStep[];
}

export interface StorefrontCategory {
  id: string;
  name: string;
  description: string | null;
  products: StorefrontProduct[];
}

/** Una línea del pedido: el mismo producto con otras opciones es otra línea. */
interface CartLine {
  key: string;
  product: StorefrontProduct;
  quantity: number;
  notes: string;
  selection: Selection;
  extraCents: number;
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
    options?: Array<{
      id: string;
      groupName: string;
      optionName: string;
      quantity: number;
    }>;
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
  const [cart, setCart] = useState<CartLine[]>([]);
  const lineCounter = useRef(0);
  const [wizardProduct, setWizardProduct] = useState<StorefrontProduct | null>(
    null
  );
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

  const cartEntries = cart;
  const totalItemsCount = useMemo(
    () => cartEntries.reduce((sum, entry) => sum + entry.quantity, 0),
    [cartEntries]
  );
  const subtotalCents = useMemo(
    () =>
      cartEntries.reduce(
        (sum, entry) =>
          sum + (entry.product.priceCents + entry.extraCents) * entry.quantity,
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

  function addLine(
    product: StorefrontProduct,
    selection: Selection,
    quantity: number,
    notes: string
  ) {
    if (!canOrder) return;
    setConfirmedOrder(null);
    const signature = JSON.stringify(toRequested(selection));
    setCart((prev) => {
      const same = prev.find(
        (line) =>
          line.product.id === product.id &&
          line.notes === notes &&
          JSON.stringify(toRequested(line.selection)) === signature
      );
      if (same) {
        return prev.map((line) =>
          line.key === same.key
            ? { ...line, quantity: line.quantity + quantity }
            : line
        );
      }
      lineCounter.current += 1;
      return [
        ...prev,
        {
          key: `line-${lineCounter.current}`,
          product,
          quantity,
          notes,
          selection,
          extraCents: extraCentsOf(product.steps, selection),
        },
      ];
    });
  }

  function addToCart(product: StorefrontProduct) {
    addLine(product, {}, 1, "");
  }

  function updateQuantity(key: string, delta: number) {
    setCart((prev) =>
      prev
        .map((line) =>
          line.key === key ? { ...line, quantity: line.quantity + delta } : line
        )
        .filter((line) => line.quantity > 0)
    );
  }

  function updateItemNotes(key: string, notes: string) {
    setCart((prev) =>
      prev.map((line) => (line.key === key ? { ...line, notes } : line))
    );
  }

  function removeItem(key: string) {
    setCart((prev) => prev.filter((line) => line.key !== key));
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
            options: toRequested(entry.selection),
          })),
        }),
      });

      const json = await response.json();
      if (!response.ok || !json.ok) {
        setCheckoutError(json.error ?? "No se pudo registrar tu pedido.");
        return;
      }

      setConfirmedOrder(json.data);
      setCart([]);
      setOrderNotes("");
    } catch {
      setCheckoutError("Error de red al enviar tu pedido. Intenta de nuevo.");
    } finally {
      setSubmitting(false);
    }
  }

  const hasWhatsapp = config.whatsappNumber.replace(/\D/g, "").length >= 7;
  const whatsappUrl =
    confirmedOrder && hasWhatsapp
    ? buildWhatsappOrderUrl(config.whatsappNumber, {
        ...confirmedOrder,
        businessName: config.name,
        currency: config.currency,
      })
    : null;

  const brandStyle = {
    "--brand": config.primaryColor,
    "--on-brand": readableTextOn(config.primaryColor),
    "--accent": config.accentColor,
    "--on-accent": readableTextOn(config.accentColor),
  } as CSSProperties;
  const heroInk = config.heroImageUrl ? "#ffffff" : "var(--on-brand)";

  return (
    <div
      style={brandStyle}
      className="storefront min-h-screen flex flex-col bg-page text-ink pb-24 sm:pb-10"
    >
      {/* Header */}
      <header className="border-b border-line bg-page/90 backdrop-blur sticky top-0 z-20">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            {config.logoUrl ? (
              <div className="relative h-10 w-20 rounded-lg overflow-hidden border border-line bg-surface-2 shrink-0">
                <Image
                  src={config.logoUrl}
                  alt={config.name}
                  fill
                  unoptimized
                  className="object-contain"
                />
              </div>
            ) : (
              <span className="w-10 h-10 rounded-full flex items-center justify-center bg-brand text-on-brand shrink-0">
                <UtensilsCrossed className="w-5 h-5" />
              </span>
            )}
            <div className="min-w-0">
              <p
                className={`font-extrabold tracking-tight leading-tight truncate ${
                  config.logoUrl ? "hidden sm:block" : ""
                }`}
              >
                {config.name}
              </p>
              <p className="flex items-center gap-1.5 text-xs text-muted truncate">
                <span
                  aria-hidden
                  className={`inline-block w-2 h-2 rounded-full ${
                    config.isOpen ? "bg-ok" : "bg-muted"
                  }`}
                />
                {config.isOpen ? "Abierto ahora" : "Cerrado por el momento"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <ThemeToggle />
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label={`Pedido ${totalItemsCount}`}
              className="inline-flex items-center gap-2 rounded-full bg-brand text-on-brand px-3.5 py-2 text-sm font-bold transition hover:opacity-90 cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4" />
              <span className="hidden sm:inline">Pedido</span>
              <span className="rounded-full bg-black/25 text-white px-2 py-0.5 text-xs">
                {totalItemsCount}
              </span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-5 sm:py-8 space-y-8">
        {/* Hero */}
        <section
          className="relative overflow-hidden rounded-[2rem] bg-brand"
          style={{ color: heroInk }}
        >
          {config.heroImageUrl ? (
            <>
              <Image
                src={config.heroImageUrl}
                alt=""
                fill
                unoptimized
                priority
                className="object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/45 to-black/20" />
            </>
          ) : (
            <div
              aria-hidden
              className="absolute inset-0"
              style={{
                backgroundImage:
                  "repeating-linear-gradient(135deg, rgb(0 0 0 / 0.1) 0 14px, transparent 14px 28px)",
              }}
            />
          )}

          <div className="relative px-6 py-10 sm:px-10 sm:py-14 sm:min-h-[22rem] flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
            {config.logoUrl && (
              <div className="relative order-first sm:order-last self-start sm:self-end h-28 w-56 sm:h-36 sm:w-72 shrink-0 overflow-hidden rounded-2xl bg-black ring-2 ring-white/70 shadow-xl -rotate-2">
                <Image
                  src={config.logoUrl}
                  alt=""
                  fill
                  unoptimized
                  priority
                  className="object-contain"
                />
              </div>
            )}
            <div className="flex min-w-0 flex-col justify-end">
            <span className="inline-flex items-center gap-2 self-start rounded-full bg-black/30 px-3 py-1 text-xs font-bold text-white backdrop-blur-sm">
              <span
                aria-hidden
                className={`w-2 h-2 rounded-full ${
                  config.isOpen ? "bg-ok" : "bg-white/60"
                }`}
              />
              {config.isOpen ? "Menú disponible para pedir" : "Cerrado ahora"}
            </span>
            <h1
              className="mt-4 text-4xl sm:text-6xl font-black tracking-tighter leading-[0.95] text-balance"
              style={{ textShadow: "3px 3px 0 rgb(0 0 0 / 0.35)" }}
            >
              {config.name}
            </h1>
            <p className="mt-3 text-lg sm:text-xl font-semibold max-w-xl">
              {config.tagline}
            </p>
            <p className="mt-2 text-sm opacity-90 max-w-xl">
              {config.description}
            </p>

            <div className="mt-6 flex flex-wrap gap-2 text-sm">
              {[
                { Icon: Clock, text: config.openingHours },
                { Icon: MapPin, text: config.address },
                { Icon: Phone, text: config.phone },
              ]
                .filter((chip) => chip.text.trim() !== "")
                .map(({ Icon, text }) => (
                <span
                  key={text}
                  className="inline-flex items-center gap-2 rounded-full bg-black/30 px-3 py-1.5 text-white backdrop-blur-sm"
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  {text}
                </span>
              ))}
            </div>
            </div>
          </div>
        </section>

        {!canOrder && (
          <div className="rounded-2xl border border-warn/40 bg-warn/10 px-4 py-3 text-sm">
            Por el momento no estamos recibiendo pedidos en línea, pero puedes
            consultar nuestro menú.
          </div>
        )}

        {/* Filter Bar */}
        <section
          id="menu"
          className="sticky top-16 z-10 -mx-4 sm:-mx-6 px-4 sm:px-6 py-3 bg-page/90 backdrop-blur border-b border-line"
        >
          <div className="flex flex-col sm:flex-row gap-3 sm:items-center justify-between">
            <div className="flex gap-2 overflow-x-auto pb-1 sm:pb-0">
              {[{ id: "ALL", name: "Todo el menú" }, ...categories].map(
                (cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedCategoryId(cat.id)}
                    aria-pressed={selectedCategoryId === cat.id}
                    className={`px-4 py-2 rounded-full text-sm font-bold whitespace-nowrap transition-colors cursor-pointer ${
                      selectedCategoryId === cat.id
                        ? "bg-brand text-on-brand"
                        : "bg-surface-2 text-ink hover:bg-line"
                    }`}
                  >
                    {cat.name}
                  </button>
                )
              )}
            </div>

            <div className="relative sm:w-64 shrink-0">
              <Search className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar en el menú..."
                className="sf-field !pl-9 !rounded-full"
              />
            </div>
          </div>
        </section>

        {/* Menu Sections */}
        <section className="space-y-12">
          {visibleCategories.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-line bg-surface p-10 text-center text-sm text-muted">
              No encontramos platillos que coincidan con tu búsqueda.
            </div>
          ) : (
            visibleCategories.map((category) => (
              <div key={category.id} className="space-y-5">
                <div className="flex items-end justify-between gap-4 border-b-4 border-brand pb-2">
                  <div>
                    <h2 className="text-2xl sm:text-3xl font-black tracking-tight">
                      {category.name}
                    </h2>
                    {category.description && (
                      <p className="text-sm text-muted">
                        {category.description}
                      </p>
                    )}
                  </div>
                  <span className="text-xs text-muted shrink-0">
                    {category.products.length}{" "}
                    {category.products.length === 1 ? "opción" : "opciones"}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                  {category.products.map((product) => {
                    const hasSteps = product.steps.length > 0;
                    const simpleLine = hasSteps
                      ? undefined
                      : cart.find((line) => line.product.id === product.id);
                    const orderedCount = cart
                      .filter((line) => line.product.id === product.id)
                      .reduce((sum, line) => sum + line.quantity, 0);
                    return (
                      <article
                        key={product.id}
                        className="flex flex-col overflow-hidden rounded-3xl border border-line bg-surface transition-colors hover:border-brand/70"
                      >
                        <div className="relative aspect-[4/3] bg-surface-2">
                          {product.imageUrl ? (
                            <Image
                              src={product.imageUrl}
                              alt={product.name}
                              fill
                              unoptimized
                              className="object-cover"
                            />
                          ) : (
                            <div className="absolute inset-0 flex items-center justify-center">
                              <UtensilsCrossed className="w-8 h-8 text-muted/50" />
                            </div>
                          )}
                          {product.isFeatured && (
                            <span className="absolute top-3 left-3 rounded-full bg-accent text-on-accent border border-white/30 px-3 py-1 text-xs font-bold shadow-sm">
                              Destacado
                            </span>
                          )}
                        </div>

                        <div className="flex-1 p-4">
                          <h3 className="text-lg font-extrabold tracking-tight leading-snug">
                            {product.name}
                          </h3>
                          <p className="mt-1.5 text-sm text-muted line-clamp-2">
                            {product.description}
                          </p>
                        </div>

                        <div className="px-4 pb-4 flex items-center justify-between gap-2">
                          <span className="text-xl font-black tracking-tight">
                            {formatPrice(product.priceCents, config.currency)}
                          </span>

                          {canOrder ? (
                            hasSteps ? (
                              canCompleteSteps(product.steps) ? (
                                <div className="flex items-center gap-2">
                                  {orderedCount > 0 && (
                                    <span className="text-xs text-muted">
                                      {orderedCount} en tu pedido
                                    </span>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => setWizardProduct(product)}
                                    aria-label={`Armar ${product.name}`}
                                    className="inline-flex items-center gap-1.5 rounded-full bg-brand text-on-brand px-4 py-2 text-sm font-bold hover:opacity-90 transition cursor-pointer"
                                  >
                                    <Plus className="w-4 h-4" />
                                    Armar
                                  </button>
                                </div>
                              ) : (
                                <span className="text-xs text-muted">
                                  No disponible por ahora
                                </span>
                              )
                            ) : simpleLine ? (
                              <div className="inline-flex items-center gap-1 rounded-full bg-surface-2 p-1">
                                <button
                                  type="button"
                                  onClick={() => updateQuantity(simpleLine.key, -1)}
                                  className="w-8 h-8 rounded-full bg-surface border border-line flex items-center justify-center hover:bg-line cursor-pointer"
                                  aria-label={`Quitar uno de ${product.name}`}
                                >
                                  <Minus className="w-3.5 h-3.5" />
                                </button>
                                <span className="w-7 text-center text-sm font-bold">
                                  {simpleLine.quantity}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => updateQuantity(simpleLine.key, 1)}
                                  className="w-8 h-8 rounded-full bg-brand text-on-brand flex items-center justify-center cursor-pointer"
                                  aria-label={`Agregar otro ${product.name}`}
                                >
                                  <Plus className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => addToCart(product)}
                                className="inline-flex items-center gap-1.5 rounded-full bg-brand text-on-brand px-4 py-2 text-sm font-bold hover:opacity-90 transition cursor-pointer"
                              >
                                <Plus className="w-4 h-4" />
                                Agregar
                              </button>
                            )
                          ) : (
                            <span className="text-xs text-muted">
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

      <footer className="max-w-5xl w-full mx-auto px-4 sm:px-6 pt-4 pb-2 text-xs text-muted">
        <p className="font-bold text-ink">{config.name}</p>
        <p>
          {[config.address, config.openingHours]
            .filter((text) => text.trim() !== "")
            .join(" · ")}
        </p>
      </footer>

      {/* Mobile Floating Cart Bar */}
      {totalItemsCount > 0 && !drawerOpen && (
        <div className="fixed bottom-4 inset-x-4 sm:hidden z-30 pb-[env(safe-area-inset-bottom)]">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="w-full rounded-full px-6 py-3.5 bg-brand text-on-brand font-bold shadow-xl flex items-center justify-between cursor-pointer"
          >
            <span className="inline-flex items-center gap-2">
              <ShoppingBag className="w-5 h-5" />
              Ver pedido ({totalItemsCount})
            </span>
            <span>{formatPrice(subtotalCents, config.currency)}</span>
          </button>
        </div>
      )}

      {wizardProduct && (
        <ProductWizard
          key={wizardProduct.id}
          product={wizardProduct}
          currency={config.currency}
          onClose={() => setWizardProduct(null)}
          onAdd={({ selection, quantity, notes }) => {
            addLine(wizardProduct, selection, quantity, notes);
            setWizardProduct(null);
          }}
        />
      )}

      {/* Slide-over Cart & Checkout Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-40 flex justify-end bg-black/60 backdrop-blur-[2px]">
          <div className="sf-drawer w-full max-w-md bg-surface text-ink h-full flex flex-col shadow-2xl">
            <div className="px-5 py-4 border-b border-line flex items-center justify-between">
              <h2 className="text-xl font-black tracking-tight">
                {confirmedOrder ? "Pedido confirmado" : "Tu Pedido"}
              </h2>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="rounded-full p-2 text-muted hover:bg-surface-2 cursor-pointer"
                aria-label="Cerrar carrito"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-6">
              {confirmedOrder ? (
                <div className="space-y-5">
                  <div className="rounded-3xl border border-ok/40 bg-ok/10 p-5 text-center space-y-2">
                    <CheckCircle2 className="w-10 h-10 text-ok mx-auto" />
                    <p className="text-sm font-bold text-ok">
                      Pedido registrado
                    </p>
                    <p className="text-3xl font-black tracking-tight">
                      {confirmedOrder.orderNumber}
                    </p>
                    <p className="text-sm text-muted">
                      Gracias, {confirmedOrder.customerName}. Ya recibimos tu
                      orden en cocina.
                    </p>
                  </div>

                  <div className="rounded-2xl border border-line p-4 space-y-3 text-sm">
                    <div className="flex justify-between text-muted">
                      <span>Modalidad</span>
                      <span className="font-semibold text-ink">
                        {DELIVERY_TYPE_LABELS[confirmedOrder.deliveryType]}
                      </span>
                    </div>
                    <div className="flex justify-between text-muted">
                      <span>Pago</span>
                      <span className="font-semibold text-ink">
                        {PAYMENT_METHOD_LABELS[confirmedOrder.paymentMethod]}
                      </span>
                    </div>

                    <div className="border-t border-line pt-3 space-y-1.5">
                      {confirmedOrder.items.map((item) => (
                        <div key={item.id} className="flex justify-between">
                          <span>
                            {item.quantity}x {item.productName}
                            {formatOptionLines(item.options ?? []).map((line) => (
                              <span key={line} className="block text-xs text-muted">
                                {line}
                              </span>
                            ))}
                          </span>
                          <span className="font-semibold">
                            {formatPrice(item.lineTotalCents, config.currency)}
                          </span>
                        </div>
                      ))}
                    </div>

                    <div className="border-t border-line pt-3 flex justify-between font-black text-lg">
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
                      className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#128c4a] px-4 py-3 text-sm font-bold text-white hover:opacity-90 transition"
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
                    className="w-full rounded-full border border-line px-4 py-2.5 text-sm font-bold hover:bg-surface-2 cursor-pointer"
                  >
                    Seguir viendo el menú
                  </button>
                </div>
              ) : cartEntries.length === 0 ? (
                <div className="text-center py-16 space-y-3">
                  <ShoppingBag className="w-10 h-10 text-muted/50 mx-auto" />
                  <p className="text-sm text-muted">
                    Tu carrito está vacío. Agrega platillos del menú para
                    comenzar.
                  </p>
                </div>
              ) : (
                <>
                  {/* Cart items */}
                  <div className="space-y-3">
                    {cartEntries.map((entry) => {
                      const { key, product, quantity, notes } = entry;
                      const optionLines = formatOptionLines(
                        labelsOf(product.steps, entry.selection)
                      );
                      const unitCents = product.priceCents + entry.extraCents;
                      return (
                        <div
                          key={key}
                          className="rounded-2xl border border-line p-3.5 space-y-2.5"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <p className="font-bold text-sm">{product.name}</p>
                              {optionLines.map((line) => (
                                <p key={line} className="text-xs text-muted">
                                  {line}
                                </p>
                              ))}
                              <p className="text-xs text-muted">
                                {formatPrice(unitCents, config.currency)} c/u
                              </p>
                            </div>

                            <button
                              type="button"
                              onClick={() => removeItem(key)}
                              className="text-muted hover:text-danger cursor-pointer"
                              aria-label={`Eliminar ${product.name}`}
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>

                          <div className="flex items-center justify-between">
                            <div className="inline-flex items-center gap-1 rounded-full bg-surface-2 p-1">
                              <button
                                type="button"
                                onClick={() => updateQuantity(key, -1)}
                                className="w-7 h-7 rounded-full flex items-center justify-center hover:bg-line cursor-pointer"
                                aria-label={`Quitar uno de ${product.name}`}
                              >
                                <Minus className="w-3.5 h-3.5" />
                              </button>
                              <span className="text-sm font-bold w-6 text-center">
                                {quantity}
                              </span>
                              <button
                                type="button"
                                onClick={() => updateQuantity(key, 1)}
                                className="w-7 h-7 rounded-full flex items-center justify-center hover:bg-line cursor-pointer"
                                aria-label={`Agregar otro ${product.name}`}
                              >
                                <Plus className="w-3.5 h-3.5" />
                              </button>
                            </div>

                            <span className="font-black text-sm">
                              {formatPrice(unitCents * quantity, config.currency)}
                            </span>
                          </div>

                          <input
                            type="text"
                            value={notes}
                            onChange={(e) => updateItemNotes(key, e.target.value)}
                            placeholder="Nota (ej. sin cebolla, salsa aparte)"
                            className="sf-field !text-xs !py-1.5"
                          />
                        </div>
                      );
                    })}
                  </div>

                  {/* Checkout Form */}
                  <form
                    id="checkout-form"
                    onSubmit={handleCheckoutSubmit}
                    className="space-y-4 pt-4 border-t border-line"
                  >
                    <h3 className="font-extrabold">Datos de tu pedido</h3>

                    {checkoutError && (
                      <div className="rounded-xl border border-danger/40 bg-danger/10 px-3 py-2 text-xs text-danger">
                        {checkoutError}
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-muted mb-1">
                          Tu nombre
                        </label>
                        <input
                          type="text"
                          required
                          value={customerName}
                          onChange={(e) => setCustomerName(e.target.value)}
                          placeholder="Ej. Ana López"
                          className="sf-field"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-muted mb-1">
                          Teléfono / WhatsApp
                        </label>
                        <input
                          type="tel"
                          required
                          value={customerPhone}
                          onChange={(e) => setCustomerPhone(e.target.value)}
                          placeholder="55 1234 5678"
                          className="sf-field"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-muted mb-1.5">
                        Tipo de entrega
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        {config.pickupEnabled && (
                          <button
                            type="button"
                            onClick={() => setDeliveryType("PICKUP")}
                            aria-pressed={deliveryType === "PICKUP"}
                            className={`rounded-full border px-3 py-2 text-xs font-bold transition-colors cursor-pointer ${
                              deliveryType === "PICKUP"
                                ? "border-ink bg-ink text-page"
                                : "border-line text-ink hover:bg-surface-2"
                            }`}
                          >
                            Recoger en local
                          </button>
                        )}
                        {config.deliveryEnabled && (
                          <button
                            type="button"
                            onClick={() => setDeliveryType("DELIVERY")}
                            aria-pressed={deliveryType === "DELIVERY"}
                            className={`rounded-full border px-3 py-2 text-xs font-bold transition-colors cursor-pointer ${
                              deliveryType === "DELIVERY"
                                ? "border-ink bg-ink text-page"
                                : "border-line text-ink hover:bg-surface-2"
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
                        <label className="block text-xs font-semibold text-muted mb-1">
                          Dirección de entrega
                        </label>
                        <textarea
                          rows={2}
                          required
                          value={deliveryAddress}
                          onChange={(e) => setDeliveryAddress(e.target.value)}
                          placeholder="Calle, número, colonia y referencias..."
                          className="sf-field"
                        />
                      </div>
                    )}

                    <div>
                      <label className="block text-xs font-semibold text-muted mb-1.5">
                        Método de pago (al recibir)
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        {(["CASH", "TRANSFER"] as const).map((method) => (
                          <button
                            key={method}
                            type="button"
                            onClick={() => setPaymentMethod(method)}
                            aria-pressed={paymentMethod === method}
                            className={`rounded-full border px-3 py-2 text-xs font-bold transition-colors cursor-pointer ${
                              paymentMethod === method
                                ? "border-ink bg-ink text-page"
                                : "border-line text-ink hover:bg-surface-2"
                            }`}
                          >
                            {PAYMENT_METHOD_LABELS[method]}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-muted mb-1">
                        Comentarios generales (opcional)
                      </label>
                      <input
                        type="text"
                        value={orderNotes}
                        onChange={(e) => setOrderNotes(e.target.value)}
                        placeholder="Ej. Tocar timbre azul"
                        className="sf-field"
                      />
                    </div>
                  </form>
                </>
              )}
            </div>

            {!confirmedOrder && cartEntries.length > 0 && (
              <div className="border-t border-line p-5 space-y-3 bg-surface-2">
                <div className="space-y-1 text-sm">
                  <div className="flex justify-between text-muted">
                    <span>Subtotal</span>
                    <span>{formatPrice(subtotalCents, config.currency)}</span>
                  </div>
                  {activeDeliveryFee > 0 && (
                    <div className="flex justify-between text-muted">
                      <span>Envío</span>
                      <span>{formatPrice(activeDeliveryFee, config.currency)}</span>
                    </div>
                  )}
                  <div className="flex justify-between font-black text-lg pt-1">
                    <span>Total</span>
                    <span>{formatPrice(totalCents, config.currency)}</span>
                  </div>
                </div>

                <button
                  type="submit"
                  form="checkout-form"
                  disabled={submitting}
                  className="w-full rounded-full py-3 text-sm font-bold bg-brand text-on-brand hover:opacity-90 disabled:opacity-60 transition cursor-pointer"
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
