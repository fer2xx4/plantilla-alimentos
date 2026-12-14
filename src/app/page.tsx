import { Suspense } from "react";
import { connection } from "next/server";
import { DEFAULT_BUSINESS_CONFIG } from "@/lib/catalog";
import { prisma } from "@/lib/db";
import { StorefrontApp } from "@/components/storefront/StorefrontApp";

async function StorefrontLoader() {
  // El menú vive en la BD: se consulta en cada visita, no durante el build.
  await connection();
  const [config, categories] = await Promise.all([
    prisma.businessConfig.findUnique({ where: { id: "default" } }),
    prisma.category.findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
      include: {
        products: {
          where: { isAvailable: true },
          orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
          select: {
            id: true,
            categoryId: true,
            name: true,
            description: true,
            priceCents: true,
            imageUrl: true,
            isFeatured: true,
          },
        },
      },
    }),
  ]);

  const activeConfig = config ?? DEFAULT_BUSINESS_CONFIG;
  const visibleCategories = categories.filter((c) => c.products.length > 0);

  return (
    <StorefrontApp config={activeConfig} categories={visibleCategories} />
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
      <StorefrontLoader />
    </Suspense>
  );
}
