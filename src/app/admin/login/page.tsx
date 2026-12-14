import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getAdminSession } from "@/lib/auth";
import { LoginForm } from "@/components/admin/LoginForm";

async function LoginGate() {
  const session = await getAdminSession();
  if (session) {
    redirect("/admin");
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4 bg-stone-100">
      <div className="w-full max-w-md rounded-2xl border border-stone-200 bg-white p-6 sm:p-8 shadow-sm space-y-6">
        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-wider text-orange-600">
            Administración
          </p>
          <h1 className="text-2xl font-bold text-stone-900">
            Iniciar sesión
          </h1>
          <p className="text-sm text-stone-500">
            Administra tu menú, precios, imágenes y pedidos.
          </p>
        </div>

        <LoginForm />

        <div className="pt-4 border-t border-stone-100 flex items-center justify-between text-xs text-stone-500">
          <Link href="/" className="hover:text-stone-800 underline">
            ← Volver a la tienda
          </Link>
          <span>Plantilla Alimentos MVP</span>
        </div>
      </div>
    </div>
  );
}

export default function AdminLoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center text-sm text-stone-500">
          Cargando acceso...
        </div>
      }
    >
      <LoginGate />
    </Suspense>
  );
}
