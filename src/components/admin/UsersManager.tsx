"use client";

import { FormEvent, useState } from "react";
import { KeyRound, Trash2, UserPlus } from "lucide-react";
import { generatePassword } from "@/lib/password";

export interface AdminUserRow {
  id: string;
  name: string;
  email: string;
  role: string;
}

async function api<T>(url: string, method: string, body?: unknown): Promise<T> {
  const response = await fetch(url, {
    method,
    headers: body === undefined ? undefined : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const json = await response.json();
  if (!response.ok || !json.ok) {
    throw new Error(json.error ?? "No se pudo completar la acción.");
  }
  return json.data as T;
}

const inputClass =
  "w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900";
const primaryButton =
  "inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-orange-600 px-3.5 py-2 text-sm font-semibold text-white hover:bg-orange-700 disabled:opacity-60 cursor-pointer";
const ghostButton =
  "inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-100 disabled:opacity-60 cursor-pointer";

export function UsersManager({ initialUsers }: { initialUsers: AdminUserRow[] }) {
  const [users, setUsers] = useState(initialUsers);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  async function run(action: () => Promise<void>) {
    setError(null);
    setNotice(null);
    try {
      await action();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ocurrió un error.");
    }
  }

  function createManager(event: FormEvent) {
    event.preventDefault();
    void run(async () => {
      const created = await api<AdminUserRow>("/api/admin/users", "POST", {
        name,
        email,
        password,
      });
      setUsers((prev) => [...prev, created]);
      setNotice(`Cuenta creada. Entrégale a ${created.name} su correo y su contraseña.`);
      setName("");
      setEmail("");
      setPassword("");
    });
  }

  function resetPassword(user: AdminUserRow) {
    const next = generatePassword();
    if (!window.confirm(`¿Cambiar la contraseña de ${user.name}? Se generará una nueva.`)) return;
    void run(async () => {
      await api(`/api/admin/users/${user.id}`, "PATCH", { password: next });
      setNotice(`Nueva contraseña de ${user.name}: ${next}  (cópiala ahora, no se vuelve a mostrar).`);
    });
  }

  function removeManager(user: AdminUserRow) {
    if (!window.confirm(`¿Eliminar la cuenta de ${user.name}? Perderá el acceso de inmediato.`)) return;
    void run(async () => {
      await api(`/api/admin/users/${user.id}`, "DELETE");
      setUsers((prev) => prev.filter((u) => u.id !== user.id));
      setNotice(`Cuenta de ${user.name} eliminada.`);
    });
  }

  const managers = users.filter((u) => u.role === "ADMIN");
  const owners = users.filter((u) => u.role === "SUPER_ADMIN");

  return (
    <div className="space-y-6">
      {error && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}
      {notice && (
        <div role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 break-words">
          {notice}
        </div>
      )}

      <section aria-label="Nuevo gerente" className="rounded-2xl border border-stone-200 bg-white p-5 space-y-4">
        <h2 className="text-lg font-bold text-stone-900">Nuevo gerente</h2>
        <form onSubmit={createManager} className="grid gap-3 sm:grid-cols-2">
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Nombre" aria-label="Nombre del gerente" className={inputClass} />
          <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Correo" type="email" aria-label="Correo del gerente" className={inputClass} />
          <div className="flex gap-2 sm:col-span-2">
            <input
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Contraseña (mínimo 10 caracteres)"
              aria-label="Contraseña del gerente"
              className={inputClass}
            />
            <button type="button" className={ghostButton} onClick={() => setPassword(generatePassword())}>
              <KeyRound className="w-3.5 h-3.5" />
              Generar
            </button>
          </div>
          <div className="sm:col-span-2">
            <button type="submit" className={primaryButton}>
              <UserPlus className="w-4 h-4" />
              Crear gerente
            </button>
          </div>
        </form>
        <p className="text-xs text-stone-500">
          El gerente administra productos, opciones, pedidos y datos de contacto. No puede cambiar el nombre, el logo ni los colores.
        </p>
      </section>

      <section aria-label="Cuentas" className="rounded-2xl border border-stone-200 bg-white p-5">
        <h2 className="text-lg font-bold text-stone-900 mb-3">Cuentas</h2>
        <ul className="divide-y divide-stone-100">
          {owners.map((user) => (
            <li key={user.id} className="py-3 flex items-center justify-between gap-3">
              <div>
                <p className="font-medium text-stone-900">{user.name}</p>
                <p className="text-xs text-stone-500">{user.email}</p>
              </div>
              <span className="rounded-full bg-stone-900 px-3 py-1 text-xs font-semibold text-white">Super administrador</span>
            </li>
          ))}
          {managers.length === 0 && (
            <li className="py-3 text-sm text-stone-500">Todavía no hay gerentes.</li>
          )}
          {managers.map((user) => (
            <li key={user.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-medium text-stone-900">{user.name}</p>
                <p className="text-xs text-stone-500">{user.email}</p>
              </div>
              <div className="flex gap-2">
                <span className="rounded-full bg-stone-100 px-3 py-1 text-xs font-semibold text-stone-700">Gerente</span>
                <button type="button" className={ghostButton} onClick={() => resetPassword(user)}>
                  <KeyRound className="w-3.5 h-3.5" />
                  Nueva contraseña
                </button>
                <button type="button" className={`${ghostButton} !text-red-700 !border-red-200`} onClick={() => removeManager(user)}>
                  <Trash2 className="w-3.5 h-3.5" />
                  Eliminar
                </button>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
