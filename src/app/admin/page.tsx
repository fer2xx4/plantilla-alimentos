import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  Package,
  Layers,
  ShoppingBag,
  Store,
  ArrowRight,
  Clock,
} from "lucide-react";
import { getAdminSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { AdminShell } from "@/components/admin/AdminShell";

async function AdminDashboardContent() {
  const session = await getAdminSession();
  if (!session) {
    redirect("/admin/login");
  }

  const [config, categoriesCount, productsCount, ordersCount, pendingCount] =
    await Promise.all([
      prisma.businessConfig.findUnique({ where: { id: "default" } }),
      prisma.category.count(),
      prisma.product.count(),
      prisma.order.count(),
      prisma.order.count({ where: { status: "PENDING" } }),
    ]);

  const businessName = config?.name ?? "Plantilla Alimentos";

  return (
    <AdminShell
      businessName={businessName}
      userEmail={session.email}
      role={session.role}
      activeTab="overview"
    >
      <div className="space-y-8">
        <div>
          <h1 className="text-2xl font-bold text-stone-900">Resumen</h1>
          <p className="text-sm text-stone-500 mt-1">
            Administra la identidad del restaurante, su menú y sus pedidos.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-5">
            <div className="flex items-center justify-between text-amber-800 text-sm">
              <span>Pedidos pendientes</span>
              <Clock className="w-4 h-4" />
            </div>
            <p className="mt-2 text-2xl font-bold text-amber-950">
              {pendingCount}
            </p>
          </div>

          <div className="rounded-xl border border-stone-200 bg-white p-5">
            <div className="flex items-center justify-between text-stone-500 text-sm">
              <span>Total pedidos</span>
              <ShoppingBag className="w-4 h-4" />
            </div>
            <p className="mt-2 text-2xl font-bold text-stone-900">
              {ordersCount}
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
              <span>Categorías</span>
              <Layers className="w-4 h-4" />
            </div>
            <p className="mt-2 text-2xl font-bold text-stone-900">
              {categoriesCount}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Link
            href="/admin/pedidos"
            className="group rounded-2xl border border-stone-200 bg-white p-6 hover:border-orange-300 hover:shadow-sm transition flex items-start justify-between gap-4"
          >
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 text-stone-900 font-semibold">
                <ShoppingBag className="w-5 h-5 text-orange-600" />
                Atender Pedidos
              </div>
              <p className="text-sm text-stone-600">
                Revisa órdenes nuevas, pasa a cocina y marca entregas
                completadas.
              </p>
            </div>
            <ArrowRight className="w-5 h-5 text-stone-400 group-hover:text-orange-600 shrink-0 mt-1 transition" />
          </Link>

          <Link
            href="/admin/catalogo"
            className="group rounded-2xl border border-stone-200 bg-white p-6 hover:border-orange-300 hover:shadow-sm transition flex items-start justify-between gap-4"
          >
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 text-stone-900 font-semibold">
                <Package className="w-5 h-5 text-orange-600" />
                Categorías y Menú
              </div>
              <p className="text-sm text-stone-600">
                Crea o edita tarjetas de platillos con fotografías, precios y
                disponibilidad.
              </p>
            </div>
            <ArrowRight className="w-5 h-5 text-stone-400 group-hover:text-orange-600 shrink-0 mt-1 transition" />
          </Link>

          <Link
            href="/admin/negocio"
            className="group rounded-2xl border border-stone-200 bg-white p-6 hover:border-orange-300 hover:shadow-sm transition flex items-start justify-between gap-4"
          >
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 text-stone-900 font-semibold">
                <Store className="w-5 h-5 text-orange-600" />
                Negocio y Marca
              </div>
              <p className="text-sm text-stone-600">
                Cambia nombre, sube logo/portada, colores del tema y horarios.
              </p>
            </div>
            <ArrowRight className="w-5 h-5 text-stone-400 group-hover:text-orange-600 shrink-0 mt-1 transition" />
          </Link>
        </div>
      </div>
    </AdminShell>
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
