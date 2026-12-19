import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getAdminSession } from "@/lib/auth";
import { DEFAULT_BUSINESS_CONFIG } from "@/lib/catalog";
import { prisma } from "@/lib/db";
import { AdminShell } from "@/components/admin/AdminShell";
import { OrdersBoard } from "@/components/admin/OrdersBoard";

async function OrdersAdminContent() {
  const session = await getAdminSession();
  if (!session) {
    redirect("/admin/login");
  }

  const [config, orders] = await Promise.all([
    prisma.businessConfig.findUnique({ where: { id: "default" } }),
    prisma.order.findMany({
      orderBy: { createdAt: "desc" },
      include: { items: { include: { options: true } } },
    }),
  ]);

  const activeConfig = config ?? DEFAULT_BUSINESS_CONFIG;
  const serializedOrders = orders.map((order) => ({
    ...order,
    createdAt: order.createdAt.toISOString(),
  }));

  return (
    <AdminShell
      businessName={activeConfig.name}
      userEmail={session.email}
      role={session.role}
      activeTab="orders"
    >
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-stone-900">
            Tablero de Pedidos
          </h1>
          <p className="text-sm text-stone-500 mt-1">
            Supervisa los pedidos entrantes y actualiza su estado de cocina a
            entrega.
          </p>
        </div>

        <OrdersBoard
          initialOrders={serializedOrders}
          currency={activeConfig.currency}
        />
      </div>
    </AdminShell>
  );
}

export default function AdminOrdersPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center text-sm text-stone-500">
          Cargando pedidos...
        </div>
      }
    >
      <OrdersAdminContent />
    </Suspense>
  );
}
