import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getAdminSession } from "@/lib/auth";
import { DEFAULT_BUSINESS_CONFIG } from "@/lib/catalog";
import { prisma } from "@/lib/db";
import { AdminShell } from "@/components/admin/AdminShell";
import { OptionsManager } from "@/components/admin/OptionsManager";

async function OptionsAdminContent() {
  const session = await getAdminSession();
  if (!session) {
    redirect("/admin/login");
  }

  const [config, groups, products] = await Promise.all([
    prisma.businessConfig.findUnique({ where: { id: "default" } }),
    prisma.optionGroup.findMany({
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
      include: { options: { orderBy: { sortOrder: "asc" } } },
    }),
    prisma.product.findMany({
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
      select: {
        id: true,
        name: true,
        category: { select: { name: true } },
        optionGroups: {
          orderBy: { sortOrder: "asc" },
          select: {
            groupId: true,
            title: true,
            minSelect: true,
            maxSelect: true,
            allowRepeat: true,
          },
        },
      },
    }),
  ]);

  const activeConfig = config ?? DEFAULT_BUSINESS_CONFIG;

  return (
    <AdminShell
      businessName={activeConfig.name}
      userEmail={session.email}
      role={session.role}
      activeTab="options"
    >
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-stone-900">
            Opciones y Pasos
          </h1>
          <p className="text-sm text-stone-500 mt-1">
            Crea listas de opciones (cervezas, polvos, extras) y decide en qué
            pasos las elige el cliente al pedir cada producto.
          </p>
        </div>

        <OptionsManager
          initialGroups={groups}
          initialProducts={products.map((product) => ({
            id: product.id,
            name: product.name,
            categoryName: product.category.name,
            steps: product.optionGroups.map((step) => ({
              groupId: step.groupId,
              title: step.title ?? "",
              minSelect: step.minSelect,
              maxSelect: step.maxSelect,
              allowRepeat: step.allowRepeat,
            })),
          }))}
          currency={activeConfig.currency}
        />
      </div>
    </AdminShell>
  );
}

export default function AdminOptionsPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center text-sm text-stone-500">
          Cargando opciones...
        </div>
      }
    >
      <OptionsAdminContent />
    </Suspense>
  );
}
