import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Package, Layers, ShoppingBag, Store } from "lucide-react";
import { getAdminSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { LogoutButton } from "@/components/admin/LogoutButton";

async function AdminDashboardContent() {
  const session = await getAdminSession();
  if (!session) {
    redirect("/admin/login");
  }

  const [config, categoriesCount, productsCount, ordersCount] =
    await Promise.all([
      prisma.businessConfig.findUnique({ where: { id: "default" } }),
      prisma.category.count(),
      prisma.product.count(),
      prisma.order.count(),
    ]);

  return (
    <div className="min-h-screen bg-stone-50">
      <header className="border-b border-stone-200 bg-white">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div>
            <p className="font-bold text-stone-900">
              Panel Admin · {config?.name ?? "Plantilla Alimentos"}
            </p>
            <p className="text-xs text-stone-500">{session.email}</p>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="text-sm font-medium text-stone-600 hover:text-stone-900"
            >
              Ver tienda
            </Link>
            <LogoutButton />
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="rounded-xl border border-stone-200 bg-white p-5">
            <div className="flex items-center justify-between text-stone-500 text-sm">
              <span>Categorías</span>
              <Layers className="w-4 h-4" />
            </div>
            <p className="mt-2 text-2xl font-bold text-stone-900">
              {categoriesCount}
            </p>
          </div>

          <div className="rounded-xl border border-stone-200 bg-white p-5">
            <div className="flex items-center justify-between text-stone-500 text-sm">
              <span>Productos</span>
              <Package className="w-4 h-4" />
            </div>
            <p className="mt-2 text-2xl font-bold text-stone-900">
              {productsCount}
            </p>
          </div>

          <div className="rounded-xl border border-stone-200 bg-white p-5">
            <div className="flex items-center justify-between text-stone-500 text-sm">
              <span>Pedidos registrados</span>
              <ShoppingBag className="w-4 h-4" />
            </div>
            <p className="mt-2 text-2xl font-bold text-stone-900">
              {ordersCount}
            </p>
          </div>
        </div>

        <section className="rounded-2xl border border-stone-200 bg-white p-6 space-y-3">
          <div className="flex items-center gap-2 text-stone-900 font-semibold">
            <Store className="w-5 h-5 text-orange-600" />
            <h2>Base lista (Fase 1 completada)</h2>
          </div>
          <p className="text-sm text-stone-600">
            Tu sesión está protegida con JWT en cookie HTTP-only y la base de
            datos relacional ya está conectada. En la siguiente fase
            construiremos aquí los formularios para editar la marca del negocio,
            gestionar categorías y subir productos con fotografía y precio.
          </p>
        </section>
      </main>
    </div>
  );
}

export default function AdminPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center text-sm text-stone-500">
          Cargando panel...
        </div>
      }
    >
      <AdminDashboardContent />
    </Suspense>
  );
}
