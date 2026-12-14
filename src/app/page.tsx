import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { UtensilsCrossed, ShieldCheck, Clock, MapPin, Phone } from "lucide-react";
import { prisma } from "@/lib/db";
import { formatPrice } from "@/lib/money";

async function StorefrontPreview() {
  const [config, categories] = await Promise.all([
    prisma.businessConfig.findUnique({ where: { id: "default" } }),
    prisma.category.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: "asc" },
      include: {
        products: {
          where: { isAvailable: true },
          orderBy: { sortOrder: "asc" },
        },
      },
    }),
  ]);

  const businessName = config?.name ?? "Mi Negocio de Alimentos";
  const primaryColor = config?.primaryColor ?? "#ea580c";
  const visibleCategories = categories.filter((c) => c.products.length > 0);

  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b border-stone-200 bg-white/90 backdrop-blur sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            {config?.logoUrl ? (
              <div className="relative w-10 h-10 rounded-xl overflow-hidden border border-stone-200 bg-white shrink-0">
                <Image
                  src={config.logoUrl}
                  alt={businessName}
                  fill
                  unoptimized
                  className="object-cover"
                />
              </div>
            ) : (
              <span
                className="w-9 h-9 rounded-xl flex items-center justify-center text-white shadow-sm shrink-0"
                style={{ backgroundColor: primaryColor }}
              >
                <UtensilsCrossed className="w-5 h-5" />
              </span>
            )}
            <div>
              <p className="font-bold text-stone-900 leading-tight">
                {businessName}
              </p>
              <p className="text-xs text-stone-500">
                {config?.isOpen ? "Abierto ahora" : "Cerrado por el momento"}
              </p>
            </div>
          </div>

          <Link
            href="/admin"
            className="inline-flex items-center gap-2 rounded-lg border border-stone-300 bg-white px-3.5 py-2 text-sm font-medium text-stone-700 hover:bg-stone-100 transition"
          >
            <ShieldCheck className="w-4 h-4" />
            Panel Admin
          </Link>
        </div>
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-8 space-y-10">
        <section className="rounded-2xl bg-white border border-stone-200 overflow-hidden shadow-sm">
          {config?.heroImageUrl && (
            <div className="relative h-48 sm:h-64 w-full bg-stone-100">
              <Image
                src={config.heroImageUrl}
                alt={businessName}
                fill
                unoptimized
                className="object-cover"
              />
            </div>
          )}

          <div className="p-6 sm:p-8">
            <span
              className="inline-block text-xs font-semibold uppercase tracking-wider px-3 py-1 rounded-full text-white mb-4"
              style={{ backgroundColor: primaryColor }}
            >
              {config?.isOpen ? "Menú en línea" : "Temporalmente cerrado"}
            </span>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-stone-900">
              {businessName}
            </h1>
            <p className="mt-2 text-lg text-stone-600">
              {config?.tagline ?? "Comida recién hecha, lista para disfrutar"}
            </p>
            <p className="mt-3 text-sm text-stone-500 max-w-2xl">
              {config?.description}
            </p>

            {config && (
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
            )}
          </div>
        </section>

        <section className="space-y-8">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-stone-900">Nuestro Menú</h2>
            <span className="text-xs text-stone-500">
              Carrito y checkout llegarán en Fase 3
            </span>
          </div>

          {visibleCategories.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-10 text-center text-sm text-stone-500">
              Aún no hay productos disponibles en el menú.
            </div>
          ) : (
            visibleCategories.map((category) => (
              <div key={category.id} className="space-y-4">
                <div>
                  <h3 className="text-lg font-semibold text-stone-900">
                    {category.name}
                  </h3>
                  {category.description && (
                    <p className="text-sm text-stone-500">
                      {category.description}
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {category.products.map((product) => (
                    <article
                      key={product.id}
                      className="rounded-xl border border-stone-200 bg-white overflow-hidden flex flex-col justify-between shadow-xs hover:shadow-md transition"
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
                            <h4 className="font-semibold text-stone-900">
                              {product.name}
                            </h4>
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

                      <div className="px-4 pb-4 pt-3 border-t border-stone-100 flex items-center justify-between">
                        <span className="font-bold text-stone-900">
                          {formatPrice(
                            product.priceCents,
                            config?.currency ?? "MXN"
                          )}
                        </span>
                        <span className="text-xs text-emerald-700 font-medium">
                          Disponible
                        </span>
                      </div>
                    </article>
                  ))}
                </div>
              </div>
            ))
          )}
        </section>
      </main>
    </div>
  );
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center text-stone-500 text-sm">
          Cargando menú...
        </div>
      }
    >
      <StorefrontPreview />
    </Suspense>
  );
}
