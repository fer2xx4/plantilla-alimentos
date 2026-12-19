import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getAdminSession } from "@/lib/auth";
import { canEditBrand } from "@/lib/permissions";
import { DEFAULT_BUSINESS_CONFIG } from "@/lib/catalog";
import { prisma } from "@/lib/db";
import { AdminShell } from "@/components/admin/AdminShell";
import { BusinessConfigForm } from "@/components/admin/BusinessConfigForm";

async function BusinessAdminContent() {
  const session = await getAdminSession();
  if (!session) {
    redirect("/admin/login");
  }

  const config =
    (await prisma.businessConfig.findUnique({ where: { id: "default" } })) ??
    DEFAULT_BUSINESS_CONFIG;

  return (
    <AdminShell
      businessName={config.name}
      userEmail={session.email}
      role={session.role}
      activeTab="business"
    >
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-stone-900">
            Configuración del Negocio
          </h1>
          <p className="text-sm text-stone-500 mt-1">
            Adapta la plantilla a cualquier restaurante: cambia nombre, logo,
            colores, horarios y modalidades de entrega sin tocar código.
          </p>
        </div>

        <BusinessConfigForm
          initialData={config}
          canEditBrand={canEditBrand(session.role)}
        />
      </div>
    </AdminShell>
  );
}

export default function AdminBusinessPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center text-sm text-stone-500">
          Cargando configuración...
        </div>
      }
    >
      <BusinessAdminContent />
    </Suspense>
  );
}
