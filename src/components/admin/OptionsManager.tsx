"use client";

import { FormEvent, useState } from "react";
import { ArrowDown, ArrowUp, Pencil, Plus, Trash2 } from "lucide-react";
import { formatPrice, toCents } from "@/lib/money";
import { describeRule, validateSteps } from "@/lib/options";

export interface AdminOptionItem {
  id: string;
  groupId: string;
  name: string;
  priceDeltaCents: number;
  isAvailable: boolean;
  sortOrder: number;
}

export interface AdminOptionGroup {
  id: string;
  name: string;
  options: AdminOptionItem[];
}

export interface AdminStep {
  groupId: string;
  title: string;
  minSelect: number;
  maxSelect: number;
  allowRepeat: boolean;
}

export interface AdminProductSteps {
  id: string;
  name: string;
  categoryName: string;
  steps: AdminStep[];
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

/** "12.5" -> 1250 centavos. Devuelve null si no es un monto válido. */
function parsePrice(text: string): number | null {
  const value = text.trim() === "" ? 0 : Number(text);
  try {
    return toCents(value);
  } catch {
    return null;
  }
}

const inputClass =
  "w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900";
const primaryButton =
  "inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-orange-600 px-3.5 py-2 text-sm font-semibold text-white hover:bg-orange-700 disabled:opacity-60 cursor-pointer";
const ghostButton =
  "inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-100 disabled:opacity-60 cursor-pointer";

export function OptionsManager({
  initialGroups,
  initialProducts,
  currency,
}: {
  initialGroups: AdminOptionGroup[];
  initialProducts: AdminProductSteps[];
  currency: string;
}) {
  const [view, setView] = useState<"lists" | "products">("lists");
  const [groups, setGroups] = useState(initialGroups);
  const [products, setProducts] = useState(initialProducts);
  const [error, setError] = useState<string | null>(null);

  const usageOf = (groupId: string) =>
    products.filter((p) => p.steps.some((s) => s.groupId === groupId)).length;

  async function run(action: () => Promise<void>) {
    setError(null);
    try {
      await action();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ocurrió un error.");
    }
  }

  function replaceGroup(next: AdminOptionGroup) {
    setGroups((prev) => prev.map((g) => (g.id === next.id ? next : g)));
  }

  const tabClass = (active: boolean) =>
    `rounded-full px-4 py-2 text-sm font-semibold cursor-pointer ${
      active
        ? "bg-stone-900 text-white"
        : "bg-white border border-stone-300 text-stone-700 hover:bg-stone-100"
    }`;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        <button type="button" className={tabClass(view === "lists")} onClick={() => setView("lists")}>
          Listas de opciones
        </button>
        <button type="button" className={tabClass(view === "products")} onClick={() => setView("products")}>
          Pasos por producto
        </button>
      </div>

      {error && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {view === "lists" ? (
        <ListsView
          groups={groups}
          currency={currency}
          usageOf={usageOf}
          run={run}
          onCreate={(group) => setGroups((prev) => [...prev, group])}
          onReplace={replaceGroup}
          onRemove={(id) => setGroups((prev) => prev.filter((g) => g.id !== id))}
        />
      ) : (
        <ProductsView
          groups={groups}
          products={products}
          run={run}
          onSaved={(productId, steps) =>
            setProducts((prev) => prev.map((p) => (p.id === productId ? { ...p, steps } : p)))
          }
        />
      )}
    </div>
  );
}

/* ------------------------------ Listas ------------------------------ */

type Run = (action: () => Promise<void>) => Promise<void>;

function ListsView({
  groups,
  currency,
  usageOf,
  run,
  onCreate,
  onReplace,
  onRemove,
}: {
  groups: AdminOptionGroup[];
  currency: string;
  usageOf: (groupId: string) => number;
  run: Run;
  onCreate: (group: AdminOptionGroup) => void;
  onReplace: (group: AdminOptionGroup) => void;
  onRemove: (id: string) => void;
}) {
  const [name, setName] = useState("");

  function createGroup(event: FormEvent) {
    event.preventDefault();
    void run(async () => {
      const created = await api<AdminOptionGroup>("/api/admin/option-groups", "POST", { name });
      onCreate(created);
      setName("");
    });
  }

  return (
    <div className="space-y-5">
      <form onSubmit={createGroup} className="flex flex-col sm:flex-row gap-2 sm:max-w-xl">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Nombre de la lista (ej. Cerveza)"
          aria-label="Nombre de la nueva lista"
          className={inputClass}
        />
        <button type="submit" className={primaryButton}>
          <Plus className="w-4 h-4" />
          Crear lista
        </button>
      </form>

      {groups.length === 0 && (
        <p className="rounded-2xl border border-dashed border-stone-300 bg-white p-8 text-center text-sm text-stone-500">
          Aún no hay listas. Crea la primera, por ejemplo &quot;Cerveza&quot; o &quot;Polvo&quot;.
        </p>
      )}

      <div className="grid gap-5 lg:grid-cols-2">
        {groups.map((group) => (
          <GroupCard
            key={group.id}
            group={group}
            currency={currency}
            usage={usageOf(group.id)}
            run={run}
            onReplace={onReplace}
            onRemove={onRemove}
          />
        ))}
      </div>
    </div>
  );
}

function GroupCard({
  group,
  currency,
  usage,
  run,
  onReplace,
  onRemove,
}: {
  group: AdminOptionGroup;
  currency: string;
  usage: number;
  run: Run;
  onReplace: (group: AdminOptionGroup) => void;
  onRemove: (id: string) => void;
}) {
  const [renaming, setRenaming] = useState(false);
  const [draftName, setDraftName] = useState(group.name);
  const [newName, setNewName] = useState("");
  const [newPrice, setNewPrice] = useState("");

  function rename(event: FormEvent) {
    event.preventDefault();
    void run(async () => {
      const updated = await api<AdminOptionGroup>(`/api/admin/option-groups/${group.id}`, "PATCH", {
        name: draftName,
      });
      onReplace(updated);
      setRenaming(false);
    });
  }

  function removeGroup() {
    if (!window.confirm(`¿Eliminar la lista "${group.name}" y todas sus opciones?`)) return;
    void run(async () => {
      await api(`/api/admin/option-groups/${group.id}`, "DELETE");
      onRemove(group.id);
    });
  }

  function addOption(event: FormEvent) {
    event.preventDefault();
    const priceDeltaCents = parsePrice(newPrice);
    if (priceDeltaCents === null) {
      void run(async () => {
        throw new Error("El precio extra no es válido.");
      });
      return;
    }
    void run(async () => {
      const created = await api<AdminOptionItem>(
        `/api/admin/option-groups/${group.id}/options`,
        "POST",
        { name: newName, priceDeltaCents }
      );
      onReplace({ ...group, options: [...group.options, created] });
      setNewName("");
      setNewPrice("");
    });
  }

  function replaceOption(next: AdminOptionItem) {
    onReplace({ ...group, options: group.options.map((o) => (o.id === next.id ? next : o)) });
  }

  return (
    <section
      aria-label={`Lista ${group.name}`}
      className="rounded-2xl border border-stone-200 bg-white p-5 space-y-4"
    >
      <div className="flex items-start justify-between gap-3">
        {renaming ? (
          <form onSubmit={rename} className="flex flex-1 gap-2">
            <input
              value={draftName}
              onChange={(e) => setDraftName(e.target.value)}
              aria-label="Nuevo nombre de la lista"
              className={inputClass}
            />
            <button type="submit" className={ghostButton}>Guardar</button>
            <button type="button" className={ghostButton} onClick={() => setRenaming(false)}>
              Cancelar
            </button>
          </form>
        ) : (
          <div>
            <h2 className="text-lg font-bold text-stone-900">{group.name}</h2>
            <p className="text-xs text-stone-500">
              {usage === 0
                ? "No se usa en ningún producto todavía"
                : `Usada en ${usage} ${usage === 1 ? "producto" : "productos"}`}
            </p>
          </div>
        )}

        {!renaming && (
          <div className="flex gap-2 shrink-0">
            <button type="button" className={ghostButton} onClick={() => setRenaming(true)}>
              <Pencil className="w-3.5 h-3.5" />
              Renombrar
            </button>
            <button
              type="button"
              className={`${ghostButton} !text-red-700 !border-red-200`}
              onClick={removeGroup}
            >
              <Trash2 className="w-3.5 h-3.5" />
              Eliminar lista
            </button>
          </div>
        )}
      </div>

      <ul className="divide-y divide-stone-100">
        {group.options.length === 0 && (
          <li className="py-3 text-sm text-stone-500">Esta lista todavía no tiene opciones.</li>
        )}
        {group.options.map((option) => (
          <OptionRow
            key={option.id}
            option={option}
            currency={currency}
            run={run}
            onReplace={replaceOption}
            onRemove={(id) =>
              onReplace({ ...group, options: group.options.filter((o) => o.id !== id) })
            }
          />
        ))}
      </ul>

      <form onSubmit={addOption} className="flex flex-col sm:flex-row gap-2 border-t border-stone-100 pt-4">
        <input
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          placeholder="Nueva opción (ej. Corona)"
          className={inputClass}
        />
        <input
          value={newPrice}
          onChange={(e) => setNewPrice(e.target.value)}
          placeholder="Extra $"
          inputMode="decimal"
          className={`${inputClass} sm:w-28`}
        />
        <button type="submit" className={primaryButton}>
          Agregar opción
        </button>
      </form>
    </section>
  );
}

function OptionRow({
  option,
  currency,
  run,
  onReplace,
  onRemove,
}: {
  option: AdminOptionItem;
  currency: string;
  run: Run;
  onReplace: (option: AdminOptionItem) => void;
  onRemove: (id: string) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(option.name);
  const [price, setPrice] = useState(String(option.priceDeltaCents / 100));

  function toggleAvailability() {
    void run(async () => {
      const updated = await api<AdminOptionItem>(`/api/admin/options/${option.id}`, "PATCH", {
        isAvailable: !option.isAvailable,
      });
      onReplace(updated);
    });
  }

  function save(event: FormEvent) {
    event.preventDefault();
    const priceDeltaCents = parsePrice(price);
    if (priceDeltaCents === null) {
      void run(async () => {
        throw new Error("El precio extra no es válido.");
      });
      return;
    }
    void run(async () => {
      const updated = await api<AdminOptionItem>(`/api/admin/options/${option.id}`, "PATCH", {
        name,
        priceDeltaCents,
      });
      onReplace(updated);
      setEditing(false);
    });
  }

  function remove() {
    if (!window.confirm(`¿Eliminar la opción "${option.name}"?`)) return;
    void run(async () => {
      await api(`/api/admin/options/${option.id}`, "DELETE");
      onRemove(option.id);
    });
  }

  if (editing) {
    return (
      <li className="py-3">
        <form onSubmit={save} className="flex flex-col sm:flex-row gap-2">
          <input value={name} onChange={(e) => setName(e.target.value)} aria-label="Nombre de la opción" className={inputClass} />
          <input
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            aria-label="Precio extra"
            inputMode="decimal"
            className={`${inputClass} sm:w-28`}
          />
          <button type="submit" className={ghostButton}>Guardar</button>
          <button type="button" className={ghostButton} onClick={() => setEditing(false)}>
            Cancelar
          </button>
        </form>
      </li>
    );
  }

  return (
    <li className="py-3 flex flex-wrap items-center justify-between gap-2">
      <div className={option.isAvailable ? "" : "opacity-60"}>
        <span className="font-medium text-stone-900">{option.name}</span>
        {option.priceDeltaCents > 0 && (
          <span className="ml-2 text-sm text-stone-500">
            +{formatPrice(option.priceDeltaCents, currency)}
          </span>
        )}
      </div>
      <div className="flex gap-2">
        <button
          type="button"
          onClick={toggleAvailability}
          className={`${ghostButton} ${
            option.isAvailable ? "!text-emerald-700 !border-emerald-200" : "!text-amber-800 !border-amber-300 !bg-amber-50"
          }`}
        >
          {option.isAvailable ? "Disponible" : "Agotada"}
        </button>
        <button type="button" className={ghostButton} onClick={() => setEditing(true)}>
          Editar
        </button>
        <button type="button" className={`${ghostButton} !text-red-700 !border-red-200`} onClick={remove}>
          Eliminar
        </button>
      </div>
    </li>
  );
}

/* ------------------------- Pasos por producto ------------------------- */

function ProductsView({
  groups,
  products,
  run,
  onSaved,
}: {
  groups: AdminOptionGroup[];
  products: AdminProductSteps[];
  run: Run;
  onSaved: (productId: string, steps: AdminStep[]) => void;
}) {
  const [selectedId, setSelectedId] = useState(products[0]?.id ?? "");
  const selected = products.find((p) => p.id === selectedId);

  const categories = Array.from(new Set(products.map((p) => p.categoryName)));

  if (products.length === 0) {
    return (
      <p className="rounded-2xl border border-dashed border-stone-300 bg-white p-8 text-center text-sm text-stone-500">
        Primero crea productos en &quot;Categorías y Menú&quot;.
      </p>
    );
  }

  return (
    <div className="space-y-5">
      <div className="sm:max-w-md">
        <label htmlFor="producto" className="block text-sm font-semibold text-stone-700 mb-1">
          Producto
        </label>
        <select
          id="producto"
          value={selectedId}
          onChange={(e) => setSelectedId(e.target.value)}
          className={inputClass}
        >
          {categories.map((category) => (
            <optgroup key={category} label={category}>
              {products
                .filter((p) => p.categoryName === category)
                .map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                    {p.steps.length > 0 ? ` (${p.steps.length} ${p.steps.length === 1 ? "paso" : "pasos"})` : ""}
                  </option>
                ))}
            </optgroup>
          ))}
        </select>
      </div>

      {selected && (
        <StepsEditor
          key={selected.id}
          product={selected}
          others={products.filter((p) => p.id !== selected.id && p.steps.length > 0)}
          groups={groups}
          run={run}
          onSaved={(steps) => onSaved(selected.id, steps)}
        />
      )}
    </div>
  );
}

function StepsEditor({
  product,
  others,
  groups,
  run,
  onSaved,
}: {
  product: AdminProductSteps;
  others: AdminProductSteps[];
  groups: AdminOptionGroup[];
  run: Run;
  onSaved: (steps: AdminStep[]) => void;
}) {
  const [saved, setSaved] = useState(JSON.stringify(product.steps));
  const [steps, setSteps] = useState<AdminStep[]>(product.steps);
  const [notice, setNotice] = useState<string | null>(null);
  const [copyFrom, setCopyFrom] = useState("");

  const dirty = JSON.stringify(steps) !== saved;
  const unusedGroup = groups.find((g) => !steps.some((s) => s.groupId === g.id));

  function patch(index: number, change: Partial<AdminStep>) {
    setNotice(null);
    setSteps((prev) => prev.map((s, i) => (i === index ? { ...s, ...change } : s)));
  }

  function move(index: number, delta: number) {
    const target = index + delta;
    if (target < 0 || target >= steps.length) return;
    setNotice(null);
    setSteps((prev) => {
      const next = [...prev];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  }

  function addStep() {
    if (!unusedGroup) return;
    setNotice(null);
    setSteps((prev) => [
      ...prev,
      { groupId: unusedGroup.id, title: "", minSelect: 1, maxSelect: 1, allowRepeat: false },
    ]);
  }

  function copySteps() {
    const source = others.find((p) => p.id === copyFrom);
    if (!source) return;
    setSteps(source.steps.map((s) => ({ ...s })));
    setNotice("Pasos copiados. Revísalos y pulsa Guardar pasos.");
  }

  function save() {
    const problem = validateSteps(steps);
    if (problem) {
      void run(async () => {
        throw new Error(problem);
      });
      return;
    }
    void run(async () => {
      await api(`/api/admin/products/${product.id}/option-groups`, "PUT", { steps });
      setSaved(JSON.stringify(steps));
      onSaved(steps);
      setNotice("Pasos guardados.");
    });
  }

  return (
    <div className="rounded-2xl border border-stone-200 bg-white p-5 space-y-5">
      <div>
        <h2 className="text-lg font-bold text-stone-900">{product.name}</h2>
        <p className="text-sm text-stone-500">
          El cliente verá estos pasos en este orden al agregar el producto a su pedido.
        </p>
      </div>

      {steps.length === 0 && (
        <p className="rounded-xl border border-dashed border-stone-300 p-5 text-sm text-stone-500">
          Este producto no tiene pasos: el cliente solo pulsa Agregar.
        </p>
      )}

      <div className="space-y-4">
        {steps.map((step, index) => {
          const group = groups.find((g) => g.id === step.groupId);
          const available = group?.options.filter((o) => o.isAvailable).length ?? 0;
          const n = index + 1;
          return (
            <div key={step.groupId} className="rounded-xl border border-stone-200 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-bold text-stone-900">Paso {n}</p>
                <div className="flex gap-1.5">
                  <button type="button" className={ghostButton} onClick={() => move(index, -1)} disabled={index === 0}>
                    <ArrowUp className="w-3.5 h-3.5" />
                    Subir
                  </button>
                  <button type="button" className={ghostButton} onClick={() => move(index, 1)} disabled={index === steps.length - 1}>
                    <ArrowDown className="w-3.5 h-3.5" />
                    Bajar
                  </button>
                  <button
                    type="button"
                    className={`${ghostButton} !text-red-700 !border-red-200`}
                    onClick={() => {
                      setNotice(null);
                      setSteps((prev) => prev.filter((_, i) => i !== index));
                    }}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Quitar paso
                  </button>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-stone-600 mb-1" htmlFor={`lista-${n}`}>
                    Lista de opciones
                  </label>
                  <select
                    id={`lista-${n}`}
                    aria-label={`Lista del paso ${n}`}
                    value={step.groupId}
                    onChange={(e) => patch(index, { groupId: e.target.value })}
                    className={inputClass}
                  >
                    {groups.map((g) => (
                      <option
                        key={g.id}
                        value={g.id}
                        disabled={g.id !== step.groupId && steps.some((s) => s.groupId === g.id)}
                      >
                        {g.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-stone-600 mb-1" htmlFor={`texto-${n}`}>
                    Pregunta para el cliente
                  </label>
                  <input
                    id={`texto-${n}`}
                    aria-label={`Texto del paso ${n}`}
                    value={step.title}
                    onChange={(e) => patch(index, { title: e.target.value })}
                    placeholder="Ej. Escoge tu cerveza"
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-end gap-4">
                <div>
                  <label className="block text-xs font-semibold text-stone-600 mb-1" htmlFor={`min-${n}`}>
                    Mínimo (0 = opcional)
                  </label>
                  <input
                    id={`min-${n}`}
                    aria-label={`Mínimo paso ${n}`}
                    type="number"
                    min={0}
                    max={20}
                    value={step.minSelect}
                    onChange={(e) => patch(index, { minSelect: Number.parseInt(e.target.value, 10) || 0 })}
                    className={`${inputClass} w-24`}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-stone-600 mb-1" htmlFor={`max-${n}`}>
                    Máximo
                  </label>
                  <input
                    id={`max-${n}`}
                    aria-label={`Máximo paso ${n}`}
                    type="number"
                    min={1}
                    max={20}
                    value={step.maxSelect}
                    onChange={(e) => patch(index, { maxSelect: Number.parseInt(e.target.value, 10) || 1 })}
                    className={`${inputClass} w-24`}
                  />
                </div>
                <label className="flex items-center gap-2 text-sm text-stone-700 pb-2">
                  <input
                    type="checkbox"
                    checked={step.allowRepeat}
                    onChange={(e) => patch(index, { allowRepeat: e.target.checked })}
                  />
                  Se puede repetir la misma opción
                </label>
              </div>

              <p className="text-xs text-stone-500">
                {describeRule(step.minSelect, step.maxSelect, step.allowRepeat)}
              </p>
              {step.minSelect > 0 && available === 0 && (
                <p className="text-xs font-semibold text-red-700">
                  Esta lista no tiene opciones disponibles: los clientes no podrán pedir este producto.
                </p>
              )}
            </div>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center gap-3 border-t border-stone-100 pt-4">
        <button type="button" className={ghostButton} onClick={addStep} disabled={!unusedGroup}>
          <Plus className="w-3.5 h-3.5" />
          Agregar paso
        </button>
        {!unusedGroup && (
          <span className="text-xs text-stone-500">
            {groups.length === 0
              ? "Primero crea una lista en la pestaña Listas de opciones."
              : "Ya usaste todas las listas en este producto."}
          </span>
        )}

        {others.length > 0 && (
          <div className="flex items-center gap-2 sm:ml-auto">
            <select
              aria-label="Copiar pasos de"
              value={copyFrom}
              onChange={(e) => setCopyFrom(e.target.value)}
              className={`${inputClass} !w-56`}
            >
              <option value="">Copiar pasos de...</option>
              {others.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
            <button type="button" className={ghostButton} onClick={copySteps} disabled={!copyFrom}>
              Copiar
            </button>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button type="button" className={primaryButton} onClick={save} disabled={!dirty}>
          Guardar pasos
        </button>
        {dirty && <span className="text-xs font-medium text-amber-700">Hay cambios sin guardar.</span>}
        {notice && !dirty && <span className="text-sm font-medium text-emerald-700">{notice}</span>}
        {notice && dirty && <span className="text-sm text-stone-600">{notice}</span>}
      </div>
    </div>
  );
}
