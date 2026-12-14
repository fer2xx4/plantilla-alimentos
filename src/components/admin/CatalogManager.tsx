"use client";

import Image from "next/image";
import { FormEvent, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Plus,
  Pencil,
  Trash2,
  Eye,
  EyeOff,
  Star,
  Search,
  UtensilsCrossed,
  X,
} from "lucide-react";
import { ImageUploadField } from "@/components/admin/ImageUploadField";
import { formatPrice, toCents } from "@/lib/money";

export interface AdminCategoryItem {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  sortOrder: number;
  isActive: boolean;
  _count: { products: number };
}

export interface AdminProductItem {
  id: string;
  categoryId: string;
  name: string;
  slug: string;
  description: string;
  priceCents: number;
  imageUrl: string | null;
  isAvailable: boolean;
  isFeatured: boolean;
  sortOrder: number;
  category: { id: string; name: string };
}

interface CatalogManagerProps {
  initialCategories: AdminCategoryItem[];
  initialProducts: AdminProductItem[];
  currency: string;
}

export function CatalogManager({
  initialCategories,
  initialProducts,
  currency,
}: CatalogManagerProps) {
  const router = useRouter();
  const [categories, setCategories] =
    useState<AdminCategoryItem[]>(initialCategories);
  const [products, setProducts] = useState<AdminProductItem[]>(initialProducts);
  const [bannerError, setBannerError] = useState<string | null>(null);

  // Category form state
  const [editingCatId, setEditingCatId] = useState<string | null>(null);
  const [catName, setCatName] = useState("");
  const [catDescription, setCatDescription] = useState("");
  const [catOrder, setCatOrder] = useState("0");
  const [catSaving, setCatSaving] = useState(false);

  // Product form state
  const [showProductForm, setShowProductForm] = useState(false);
  const [editingProdId, setEditingProdId] = useState<string | null>(null);
  const [prodCategoryId, setProdCategoryId] = useState(
    initialCategories[0]?.id ?? ""
  );
  const [prodName, setProdName] = useState("");
  const [prodDescription, setProdDescription] = useState("");
  const [prodPrice, setProdPrice] = useState("");
  const [prodImageUrl, setProdImageUrl] = useState<string | null>(null);
  const [prodAvailable, setProdAvailable] = useState(true);
  const [prodFeatured, setProdFeatured] = useState(false);
  const [prodOrder, setProdOrder] = useState("0");
  const [prodSaving, setProdSaving] = useState(false);

  // Product list filters
  const [searchQuery, setSearchQuery] = useState("");
  const [filterCategoryId, setFilterCategoryId] = useState("ALL");

  const filteredProducts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      const matchesCategory =
        filterCategoryId === "ALL" || p.categoryId === filterCategoryId;
      const matchesQuery =
        !query ||
        p.name.toLowerCase().includes(query) ||
        p.description.toLowerCase().includes(query);
      return matchesCategory && matchesQuery;
    });
  }, [products, searchQuery, filterCategoryId]);

  function resetCategoryForm() {
    setEditingCatId(null);
    setCatName("");
    setCatDescription("");
    setCatOrder("0");
  }

  function startEditCategory(cat: AdminCategoryItem) {
    setEditingCatId(cat.id);
    setCatName(cat.name);
    setCatDescription(cat.description ?? "");
    setCatOrder(String(cat.sortOrder));
  }

  async function handleCategorySubmit(event: FormEvent) {
    event.preventDefault();
    setBannerError(null);
    setCatSaving(true);

    try {
      const payload = {
        name: catName,
        description: catDescription || null,
        sortOrder: Number.parseInt(catOrder, 10) || 0,
      };

      const url = editingCatId
        ? `/api/admin/categories/${editingCatId}`
        : "/api/admin/categories";
      const method = editingCatId ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setBannerError(json.error ?? "No se pudo guardar la categoría.");
        return;
      }

      const saved: AdminCategoryItem = json.data;
      if (editingCatId) {
        setCategories((prev) =>
          prev.map((c) => (c.id === saved.id ? saved : c))
        );
        setProducts((prev) =>
          prev.map((p) =>
            p.categoryId === saved.id
              ? { ...p, category: { id: saved.id, name: saved.name } }
              : p
          )
        );
      } else {
        setCategories((prev) => [...prev, saved]);
        if (!prodCategoryId) {
          setProdCategoryId(saved.id);
        }
      }

      resetCategoryForm();
      router.refresh();
    } catch {
      setBannerError("Error de red al guardar la categoría.");
    } finally {
      setCatSaving(false);
    }
  }

  async function toggleCategoryActive(cat: AdminCategoryItem) {
    setBannerError(null);
    const res = await fetch(`/api/admin/categories/${cat.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !cat.isActive }),
    });
    const json = await res.json();
    if (!res.ok || !json.ok) {
      setBannerError(json.error ?? "No se pudo actualizar la categoría.");
      return;
    }
    setCategories((prev) =>
      prev.map((c) => (c.id === cat.id ? json.data : c))
    );
    router.refresh();
  }

  async function deleteCategory(cat: AdminCategoryItem) {
    setBannerError(null);
    if (!window.confirm(`¿Eliminar la categoría "${cat.name}"?`)) return;

    const res = await fetch(`/api/admin/categories/${cat.id}`, {
      method: "DELETE",
    });
    const json = await res.json();
    if (!res.ok || !json.ok) {
      setBannerError(json.error ?? "No se pudo eliminar la categoría.");
      return;
    }
    setCategories((prev) => prev.filter((c) => c.id !== cat.id));
    router.refresh();
  }

  function openNewProductForm() {
    setEditingProdId(null);
    setProdCategoryId(categories[0]?.id ?? "");
    setProdName("");
    setProdDescription("");
    setProdPrice("");
    setProdImageUrl(null);
    setProdAvailable(true);
    setProdFeatured(false);
    setProdOrder("0");
    setShowProductForm(true);
  }

  function startEditProduct(product: AdminProductItem) {
    setEditingProdId(product.id);
    setProdCategoryId(product.categoryId);
    setProdName(product.name);
    setProdDescription(product.description);
    setProdPrice((product.priceCents / 100).toFixed(2));
    setProdImageUrl(product.imageUrl);
    setProdAvailable(product.isAvailable);
    setProdFeatured(product.isFeatured);
    setProdOrder(String(product.sortOrder));
    setShowProductForm(true);
  }

  async function handleProductSubmit(event: FormEvent) {
    event.preventDefault();
    setBannerError(null);

    const parsedPrice = Number(prodPrice.replace(",", "."));
    if (!Number.isFinite(parsedPrice) || parsedPrice < 1) {
      setBannerError("Ingresa un precio válido (mínimo 1.00).");
      return;
    }

    setProdSaving(true);
    try {
      const payload = {
        categoryId: prodCategoryId,
        name: prodName,
        description: prodDescription,
        priceCents: toCents(parsedPrice),
        imageUrl: prodImageUrl,
        isAvailable: prodAvailable,
        isFeatured: prodFeatured,
        sortOrder: Number.parseInt(prodOrder, 10) || 0,
      };

      const url = editingProdId
        ? `/api/admin/products/${editingProdId}`
        : "/api/admin/products";
      const method = editingProdId ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setBannerError(json.error ?? "No se pudo guardar el producto.");
        return;
      }

      const saved: AdminProductItem = json.data;
      if (editingProdId) {
        setProducts((prev) =>
          prev.map((p) => (p.id === saved.id ? saved : p))
        );
      } else {
        setProducts((prev) => [saved, ...prev]);
        setCategories((prev) =>
          prev.map((c) =>
            c.id === saved.categoryId
              ? { ...c, _count: { products: c._count.products + 1 } }
              : c
          )
        );
      }

      setShowProductForm(false);
      setEditingProdId(null);
      router.refresh();
    } catch {
      setBannerError("Error de red al guardar el producto.");
    } finally {
      setProdSaving(false);
    }
  }

  async function toggleProductAvailability(product: AdminProductItem) {
    setBannerError(null);
    const res = await fetch(`/api/admin/products/${product.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isAvailable: !product.isAvailable }),
    });
    const json = await res.json();
    if (!res.ok || !json.ok) {
      setBannerError(json.error ?? "No se pudo cambiar la disponibilidad.");
      return;
    }
    setProducts((prev) =>
      prev.map((p) => (p.id === product.id ? json.data : p))
    );
    router.refresh();
  }

  async function deleteProduct(product: AdminProductItem) {
    setBannerError(null);
    if (!window.confirm(`¿Eliminar el producto "${product.name}"?`)) return;

    const res = await fetch(`/api/admin/products/${product.id}`, {
      method: "DELETE",
    });
    const json = await res.json();
    if (!res.ok || !json.ok) {
      setBannerError(json.error ?? "No se pudo eliminar el producto.");
      return;
    }
    setProducts((prev) => prev.filter((p) => p.id !== product.id));
    setCategories((prev) =>
      prev.map((c) =>
        c.id === product.categoryId
          ? {
              ...c,
              _count: { products: Math.max(0, c._count.products - 1) },
            }
          : c
      )
    );
    router.refresh();
  }

  return (
    <div className="space-y-10">
      {bannerError && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 flex items-center justify-between gap-2">
          <span>{bannerError}</span>
          <button
            type="button"
            onClick={() => setBannerError(null)}
            className="text-red-500 hover:text-red-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Categorías */}
      <section className="rounded-2xl border border-stone-200 bg-white p-6 space-y-5">
        <div>
          <h2 className="text-lg font-semibold text-stone-900">Categorías</h2>
          <p className="text-sm text-stone-500">
            Organiza tu menú en secciones (ej. Tacos, Hamburguesas, Bebidas).
          </p>
        </div>

        <form
          onSubmit={handleCategorySubmit}
          className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end bg-stone-50 p-4 rounded-xl border border-stone-200"
        >
          <div className="md:col-span-4">
            <label className="block text-xs font-medium text-stone-700 mb-1">
              Nombre de categoría
            </label>
            <input
              type="text"
              required
              value={catName}
              onChange={(e) => setCatName(e.target.value)}
              placeholder="Ej. Postres"
              className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm"
            />
          </div>

          <div className="md:col-span-4">
            <label className="block text-xs font-medium text-stone-700 mb-1">
              Descripción breve (opcional)
            </label>
            <input
              type="text"
              value={catDescription}
              onChange={(e) => setCatDescription(e.target.value)}
              placeholder="Ej. Hechos en casa cada día"
              className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-medium text-stone-700 mb-1">
              Orden
            </label>
            <input
              type="number"
              min="0"
              value={catOrder}
              onChange={(e) => setCatOrder(e.target.value)}
              className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm"
            />
          </div>

          <div className="md:col-span-2 flex gap-2">
            <button
              type="submit"
              disabled={catSaving}
              className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-stone-900 px-3 py-2 text-sm font-medium text-white hover:bg-stone-800 disabled:opacity-60 transition cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              {editingCatId ? "Guardar" : "Agregar"}
            </button>
            {editingCatId && (
              <button
                type="button"
                onClick={resetCategoryForm}
                className="rounded-lg border border-stone-300 bg-white px-2.5 py-2 text-sm text-stone-600 hover:bg-stone-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </form>

        <div className="divide-y divide-stone-100">
          {categories.map((cat) => (
            <div
              key={cat.id}
              className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-medium text-stone-900">{cat.name}</span>
                  <span className="text-xs px-2 py-0.5 rounded-full bg-stone-100 text-stone-600">
                    {cat._count.products} productos
                  </span>
                  {!cat.isActive && (
                    <span className="text-xs px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
                      Oculta
                    </span>
                  )}
                </div>
                {cat.description && (
                  <p className="text-xs text-stone-500 mt-0.5">
                    {cat.description}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => toggleCategoryActive(cat)}
                  className="inline-flex items-center gap-1 rounded-lg border border-stone-200 px-2.5 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-100 cursor-pointer"
                >
                  {cat.isActive ? (
                    <>
                      <Eye className="w-3.5 h-3.5" /> Visible
                    </>
                  ) : (
                    <>
                      <EyeOff className="w-3.5 h-3.5" /> Oculta
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => startEditCategory(cat)}
                  className="inline-flex items-center gap-1 rounded-lg border border-stone-200 px-2.5 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-100 cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" /> Editar
                </button>
                <button
                  type="button"
                  onClick={() => deleteCategory(cat)}
                  className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-2.5 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Productos */}
      <section className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-stone-900">
              Tarjetas de Productos ({products.length})
            </h2>
            <p className="text-sm text-stone-500">
              Sube fotografías, define precios y controla disponibilidad al
              instante.
            </p>
          </div>

          <button
            type="button"
            disabled={categories.length === 0}
            onClick={openNewProductForm}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-orange-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-orange-700 disabled:opacity-50 transition cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Nuevo producto
          </button>
        </div>

        {showProductForm && (
          <form
            onSubmit={handleProductSubmit}
            className="rounded-2xl border border-orange-200 bg-white p-6 shadow-sm space-y-5"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-stone-900">
                {editingProdId ? "Editar producto" : "Agregar nuevo producto"}
              </h3>
              <button
                type="button"
                onClick={() => setShowProductForm(false)}
                className="text-stone-400 hover:text-stone-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <ImageUploadField
              label="Fotografía del platillo"
              folder="products"
              value={prodImageUrl}
              onChange={setProdImageUrl}
            />

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-stone-700 mb-1">
                  Categoría
                </label>
                <select
                  required
                  value={prodCategoryId}
                  onChange={(e) => setProdCategoryId(e.target.value)}
                  className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm"
                >
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-stone-700 mb-1">
                  Nombre del producto
                </label>
                <input
                  type="text"
                  required
                  value={prodName}
                  onChange={(e) => setProdName(e.target.value)}
                  placeholder="Ej. Tacos al Pastor (4 pzas)"
                  className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-stone-700 mb-1">
                  Precio ({currency})
                </label>
                <input
                  type="number"
                  required
                  min="1"
                  step="0.50"
                  value={prodPrice}
                  onChange={(e) => setProdPrice(e.target.value)}
                  placeholder="125.00"
                  className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-stone-700 mb-1">
                Descripción
              </label>
              <textarea
                rows={2}
                required
                value={prodDescription}
                onChange={(e) => setProdDescription(e.target.value)}
                placeholder="Ingredientes, porción o acompañamientos..."
                className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-stone-100">
              <div className="flex flex-wrap items-center gap-5">
                <label className="inline-flex items-center gap-2 text-sm text-stone-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={prodAvailable}
                    onChange={(e) => setProdAvailable(e.target.checked)}
                    className="rounded border-stone-300"
                  />
                  Disponible para pedir
                </label>

                <label className="inline-flex items-center gap-2 text-sm text-stone-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={prodFeatured}
                    onChange={(e) => setProdFeatured(e.target.checked)}
                    className="rounded border-stone-300"
                  />
                  Destacar en menú
                </label>

                <div className="flex items-center gap-2">
                  <label className="text-sm text-stone-600">Orden:</label>
                  <input
                    type="number"
                    min="0"
                    value={prodOrder}
                    onChange={(e) => setProdOrder(e.target.value)}
                    className="w-20 rounded-lg border border-stone-300 px-2.5 py-1 text-sm"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowProductForm(false)}
                  className="rounded-lg border border-stone-300 px-4 py-2 text-sm font-medium text-stone-700 hover:bg-stone-100 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={prodSaving}
                  className="rounded-lg bg-stone-900 px-4 py-2 text-sm font-semibold text-white hover:bg-stone-800 disabled:opacity-60 cursor-pointer"
                >
                  {prodSaving
                    ? "Guardando..."
                    : editingProdId
                    ? "Guardar cambios"
                    : "Crear producto"}
                </button>
              </div>
            </div>
          </form>
        )}

        {/* Filtros */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar producto por nombre o descripción..."
              className="w-full rounded-xl border border-stone-300 bg-white pl-9 pr-3.5 py-2 text-sm"
            />
          </div>

          <select
            value={filterCategoryId}
            onChange={(e) => setFilterCategoryId(e.target.value)}
            className="rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-sm sm:w-56"
          >
            <option value="ALL">Todas las categorías</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>
        </div>

        {/* Grid de productos */}
        {filteredProducts.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-10 text-center text-sm text-stone-500">
            No hay productos que coincidan con el filtro actual.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredProducts.map((product) => (
              <article
                key={product.id}
                className={`rounded-2xl border bg-white overflow-hidden flex flex-col justify-between transition ${
                  product.isAvailable
                    ? "border-stone-200"
                    : "border-stone-200 opacity-75"
                }`}
              >
                <div>
                  <div className="relative h-40 bg-stone-100 flex items-center justify-center">
                    {product.imageUrl ? (
                      <Image
                        src={product.imageUrl}
                        alt={product.name}
                        fill
                        unoptimized
                        className="object-cover"
                      />
                    ) : (
                      <UtensilsCrossed className="w-8 h-8 text-stone-300" />
                    )}

                    <div className="absolute top-2.5 left-2.5 flex gap-1.5">
                      <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-white/90 text-stone-800 shadow-xs">
                        {product.category.name}
                      </span>
                      {product.isFeatured && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
                          <Star className="w-3 h-3" /> Destacado
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="p-4 space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-semibold text-stone-900">
                        {product.name}
                      </h3>
                      <span className="font-bold text-stone-900 shrink-0">
                        {formatPrice(product.priceCents, currency)}
                      </span>
                    </div>
                    <p className="text-sm text-stone-600 line-clamp-2">
                      {product.description}
                    </p>
                  </div>
                </div>

                <div className="px-4 py-3 border-t border-stone-100 flex items-center justify-between gap-2 bg-stone-50/50">
                  <button
                    type="button"
                    onClick={() => toggleProductAvailability(product)}
                    className={`text-xs font-semibold px-2.5 py-1 rounded-full transition cursor-pointer ${
                      product.isAvailable
                        ? "bg-emerald-100 text-emerald-800 hover:bg-emerald-200"
                        : "bg-stone-200 text-stone-700 hover:bg-stone-300"
                    }`}
                  >
                    {product.isAvailable ? "Disponible" : "Agotado"}
                  </button>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => startEditProduct(product)}
                      className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-100 cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" /> Editar
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteProduct(product)}
                      className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-white px-2 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
