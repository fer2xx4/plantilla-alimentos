import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getAdminSession } from "@/lib/auth";
import { DEFAULT_BUSINESS_CONFIG } from "@/lib/catalog";
import { prisma } from "@/lib/db";
import { isSuperAdmin } from "@/lib/permissions";
import { AdminShell } from "@/components/admin/AdminShell";
import { UsersManager } from "@/components/admin/UsersManager";

async function UsersAdminContent() {
  const session = await getAdminSession();
  if (!session) {
    redirect("/admin/login");
  }
  if (!isSuperAdmin(session.role)) {
    redirect("/admin");
  }

  const [config, users] = await Promise.all([
    prisma.businessConfig.findUnique({ where: { id: "default" } }),
    prisma.user.findMany({
      orderBy: { createdAt: "asc" },
      select: { id: true, name: true, email: true, role: true },
    }),
  ]);
  const activeConfig = config ?? DEFAULT_BUSINESS_CONFIG;

  return (
    <AdminShell
      businessName={activeConfig.name}
      userEmail={session.email}
      role={session.role}
      activeTab="users"
    >
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-stone-900">Usuarios</h1>
          <p className="text-sm text-stone-500 mt-1">
            Crea las cuentas de los gerentes del negocio. Tú, como super
            administrador, controlas la marca y quién tiene acceso.
          </p>
        </div>

        <UsersManager initialUsers={users} />
      </div>
    </AdminShell>
  );
}

export default function AdminUsersPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center text-sm text-stone-500">
          Cargando usuarios...
        </div>
      }
    >
      <UsersAdminContent />
    </Suspense>
  );
}
