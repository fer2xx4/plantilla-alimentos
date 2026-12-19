import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getAdminSession } from "@/lib/auth";
import { DEFAULT_BUSINESS_CONFIG } from "@/lib/catalog";
import { prisma } from "@/lib/db";
import { AdminShell } from "@/components/admin/AdminShell";
import { CatalogManager } from "@/components/admin/CatalogManager";

async function CatalogAdminContent() {
  const session = await getAdminSession();
  if (!session) {
    redirect("/admin/login");
  }

  const [config, categories, products] = await Promise.all([
    prisma.businessConfig.findUnique({ where: { id: "default" } }),
    prisma.category.findMany({
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
      include: { _count: { select: { products: true } } },
    }),
    prisma.product.findMany({
      orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
      include: { category: { select: { id: true, name: true } } },
    }),
  ]);

  const activeConfig = config ?? DEFAULT_BUSINESS_CONFIG;

  return (
    <AdminShell
      businessName={activeConfig.name}
      userEmail={session.email}
      role={session.role}
      activeTab="catalog"
    >
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-stone-900">
            Categorías y Menú
          </h1>
          <p className="text-sm text-stone-500 mt-1">
            Crea las categorías de tu negocio y administra las tarjetas de
            productos con fotografía, precio y disponibilidad.
          </p>
        </div>

        <CatalogManager
          initialCategories={categories}
          initialProducts={products}
          currency={activeConfig.currency}
        />
      </div>
    </AdminShell>
  );
}

export default function AdminCatalogPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center text-sm text-stone-500">
          Cargando catálogo...
        </div>
      }
    >
      <CatalogAdminContent />
    </Suspense>
  );
}
