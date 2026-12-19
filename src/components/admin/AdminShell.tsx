import Link from "next/link";
import {
  LayoutDashboard,
  Store,
  UtensilsCrossed,
  ShoppingBag,
  ListChecks,
  Users,
  ExternalLink,
} from "lucide-react";
import { LogoutButton } from "@/components/admin/LogoutButton";

interface AdminShellProps {
  businessName: string;
  userEmail: string;
  role?: string;
  activeTab: "overview" | "orders" | "business" | "catalog" | "options" | "users";
  children: React.ReactNode;
}

const NAV_ITEMS = [
  {
    key: "overview" as const,
    href: "/admin",
    label: "Resumen",
    icon: LayoutDashboard,
  },
  {
    key: "orders" as const,
    href: "/admin/pedidos",
    label: "Pedidos",
    icon: ShoppingBag,
  },
  {
    key: "catalog" as const,
    href: "/admin/catalogo",
    label: "Categorías y Menú",
    icon: UtensilsCrossed,
  },
  {
    key: "options" as const,
    href: "/admin/opciones",
    label: "Opciones y Pasos",
    icon: ListChecks,
  },
  {
    key: "users" as const,
    href: "/admin/usuarios",
    label: "Usuarios",
    icon: Users,
    superOnly: true,
  },
  {
    key: "business" as const,
    href: "/admin/negocio",
    label: "Negocio y Marca",
    icon: Store,
  },
];

export function AdminShell({
  businessName,
  userEmail,
  role,
  activeTab,
  children,
}: AdminShellProps) {
  return (
    <div className="min-h-screen bg-stone-50 flex flex-col">
      <header className="border-b border-stone-200 bg-white sticky top-0 z-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="font-bold text-stone-900 truncate">
              Panel Admin · {businessName}
            </p>
            <p className="text-xs text-stone-500 truncate">
              {userEmail}
              {role === "SUPER_ADMIN" ? " · Super administrador" : " · Gerente"}
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <Link
              href="/"
              target="_blank"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-stone-600 hover:text-stone-900"
            >
              <ExternalLink className="w-4 h-4" />
              <span className="hidden sm:inline">Ver tienda</span>
            </Link>
            <LogoutButton />
          </div>
        </div>

        <nav className="max-w-6xl mx-auto px-4 sm:px-6 flex gap-1 overflow-x-auto border-t border-stone-100">
          {NAV_ITEMS.filter(
            (item) => !("superOnly" in item) || role === "SUPER_ADMIN"
          ).map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.key;
            return (
              <Link
                key={item.key}
                href={item.href}
                className={`inline-flex items-center gap-2 px-3.5 py-2.5 text-sm font-medium border-b-2 whitespace-nowrap transition ${
                  isActive
                    ? "border-orange-600 text-orange-700"
                    : "border-transparent text-stone-600 hover:text-stone-900 hover:border-stone-300"
                }`}
              >
                <Icon className="w-4 h-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8">
        {children}
      </main>
    </div>
  );
}
