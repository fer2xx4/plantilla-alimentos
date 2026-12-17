"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  RefreshCw,
  Search,
  Phone,
  MapPin,
  Clock,
  CheckCircle2,
  XCircle,
  ChefHat,
  PackageCheck,
  Trash2,
} from "lucide-react";
import { formatPrice } from "@/lib/money";
import { formatOptionLines } from "@/lib/options";
import {
  DELIVERY_TYPE_LABELS,
  ORDER_STATUS_META,
  PAYMENT_METHOD_LABELS,
} from "@/lib/orders";
import {
  ORDER_STATUSES,
  type DeliveryType,
  type OrderStatus,
  type PaymentMethod,
} from "@/lib/validations";

export interface AdminOrderRecord {
  id: string;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  deliveryType: string;
  deliveryAddress: string | null;
  paymentMethod: string;
  notes: string | null;
  status: string;
  subtotalCents: number;
  deliveryFeeCents: number;
  totalCents: number;
  createdAt: string;
  items: Array<{
    id: string;
    productName: string;
    unitPriceCents: number;
    quantity: number;
    notes: string | null;
    lineTotalCents: number;
    options: Array<{
      id: string;
      groupName: string;
      optionName: string;
      quantity: number;
    }>;
  }>;
}

export function OrdersBoard({
  initialOrders,
  currency,
}: {
  initialOrders: AdminOrderRecord[];
  currency: string;
}) {
  const router = useRouter();
  const [orders, setOrders] = useState<AdminOrderRecord[]>(initialOrders);
  const [statusFilter, setStatusFilter] = useState<"ALL" | OrderStatus>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const countsByStatus = useMemo(() => {
    const counts: Record<string, number> = { ALL: orders.length };
    for (const status of ORDER_STATUSES) {
      counts[status] = 0;
    }
    for (const order of orders) {
      counts[order.status] = (counts[order.status] ?? 0) + 1;
    }
    return counts;
  }, [orders]);

  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return orders.filter((order) => {
      const matchesStatus =
        statusFilter === "ALL" || order.status === statusFilter;
      const matchesQuery =
        !q ||
        order.orderNumber.toLowerCase().includes(q) ||
        order.customerName.toLowerCase().includes(q) ||
        order.customerPhone.toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [orders, statusFilter, searchQuery]);

  async function refreshOrders() {
    setError(null);
    setRefreshing(true);
    try {
      const res = await fetch("/api/admin/orders");
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setError(json.error ?? "No se pudieron actualizar los pedidos.");
        return;
      }
      setOrders(json.data);
      router.refresh();
    } catch {
      setError("Error de red al consultar pedidos.");
    } finally {
      setRefreshing(false);
    }
  }

  async function changeOrderStatus(orderId: string, nextStatus: OrderStatus) {
    setError(null);
    setUpdatingId(orderId);
    try {
      const res = await fetch(`/api/admin/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setError(json.error ?? "No se pudo actualizar el estado del pedido.");
        return;
      }
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? json.data : o))
      );
      router.refresh();
    } catch {
      setError("Error de red al actualizar el pedido.");
    } finally {
      setUpdatingId(null);
    }
  }

  async function deleteOrder(order: AdminOrderRecord) {
    const confirmed = window.confirm(
      `¿Eliminar el pedido ${order.orderNumber}? Esta acción no se puede deshacer.`
    );
    if (!confirmed) return;

    setError(null);
    setUpdatingId(order.id);
    try {
      const res = await fetch(`/api/admin/orders/${order.id}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setError(json.error ?? "No se pudo eliminar el pedido.");
        return;
      }
      setOrders((prev) => prev.filter((o) => o.id !== order.id));
      router.refresh();
    } catch {
      setError("Error de red al eliminar el pedido.");
    } finally {
      setUpdatingId(null);
    }
  }

  return (
    <div className="space-y-6">
      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Controls */}
      <div className="flex flex-col md:flex-row gap-3 md:items-center justify-between">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setStatusFilter("ALL")}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
              statusFilter === "ALL"
                ? "bg-stone-900 text-white"
                : "bg-white border border-stone-200 text-stone-700 hover:bg-stone-100"
            }`}
          >
            Todos ({countsByStatus.ALL})
          </button>

          {ORDER_STATUSES.map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setStatusFilter(status)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
                statusFilter === status
                  ? "bg-stone-900 text-white"
                  : "bg-white border border-stone-200 text-stone-700 hover:bg-stone-100"
              }`}
            >
              {ORDER_STATUS_META[status].label} ({countsByStatus[status] ?? 0})
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <div className="relative flex-1 sm:w-64">
            <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Folio, cliente o teléfono..."
              className="w-full rounded-xl border border-stone-300 bg-white pl-9 pr-3 py-2 text-sm"
            />
          </div>

          <button
            type="button"
            onClick={refreshOrders}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-sm font-medium text-stone-700 hover:bg-stone-100 disabled:opacity-60 cursor-pointer"
          >
            <RefreshCw
              className={`w-4 h-4 ${refreshing ? "animate-spin" : ""}`}
            />
            Actualizar
          </button>
        </div>
      </div>

      {/* Orders List */}
      {filteredOrders.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-12 text-center text-sm text-stone-500">
          No hay pedidos registrados con este filtro.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filteredOrders.map((order) => {
            const statusKey = (
              ORDER_STATUSES.includes(order.status as OrderStatus)
                ? order.status
                : "PENDING"
            ) as OrderStatus;
            const statusMeta = ORDER_STATUS_META[statusKey];
            const deliveryLabel =
              DELIVERY_TYPE_LABELS[order.deliveryType as DeliveryType] ??
              order.deliveryType;
            const paymentLabel =
              PAYMENT_METHOD_LABELS[order.paymentMethod as PaymentMethod] ??
              order.paymentMethod;
            const isUpdating = updatingId === order.id;

            return (
              <article
                key={order.id}
                className="rounded-2xl border border-stone-200 bg-white p-5 flex flex-col justify-between gap-4 shadow-xs"
              >
                <div className="space-y-4">
                  {/* Top Header */}
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-stone-900">
                          {order.orderNumber}
                        </span>
                        <span
                          className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border ${statusMeta.badgeClass}`}
                        >
                          {statusMeta.label}
                        </span>
                      </div>
                      <p className="text-xs text-stone-500 mt-1 inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" />
                        {new Date(order.createdAt).toLocaleString("es-MX", {
                          dateStyle: "medium",
                          timeStyle: "short",
                        })}
                      </p>
                    </div>

                    <span className="text-lg font-bold text-stone-900">
                      {formatPrice(order.totalCents, currency)}
                    </span>
                  </div>

                  {/* Customer & Delivery */}
                  <div className="rounded-xl bg-stone-50 border border-stone-100 p-3 space-y-1.5 text-sm">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-stone-900">
                        {order.customerName}
                      </span>
                      <a
                        href={`tel:${order.customerPhone}`}
                        className="inline-flex items-center gap-1 text-xs font-medium text-orange-700 hover:underline"
                      >
                        <Phone className="w-3.5 h-3.5" />
                        {order.customerPhone}
                      </a>
                    </div>

                    <div className="flex flex-wrap gap-3 text-xs text-stone-600">
                      <span>{deliveryLabel}</span>
                      <span>·</span>
                      <span>Pago: {paymentLabel}</span>
                    </div>

                    {order.deliveryAddress && (
                      <p className="text-xs text-stone-600 flex items-start gap-1.5 pt-1">
                        <MapPin className="w-3.5 h-3.5 shrink-0 mt-0.5 text-stone-400" />
                        <span>{order.deliveryAddress}</span>
                      </p>
                    )}

                    {order.notes && (
                      <p className="text-xs text-amber-800 bg-amber-50 rounded-lg px-2.5 py-1.5 mt-1">
                        Nota del cliente: {order.notes}
                      </p>
                    )}
                  </div>

                  {/* Items */}
                  <div className="space-y-2">
                    {order.items.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-start justify-between gap-2 text-sm"
                      >
                        <div>
                          <span className="font-medium text-stone-900">
                            {item.quantity}x {item.productName}
                          </span>
                          {formatOptionLines(item.options ?? []).map((line) => (
                            <p key={line} className="text-xs text-stone-600">
                              {line}
                            </p>
                          ))}
                          {item.notes && (
                            <p className="text-xs text-stone-500">
                              Nota: {item.notes}
                            </p>
                          )}
                        </div>
                        <span className="text-stone-700 font-medium shrink-0">
                          {formatPrice(item.lineTotalCents, currency)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Action buttons */}
                <div className="pt-3 border-t border-stone-100 flex flex-wrap gap-2">
                  {statusKey === "PENDING" && (
                    <button
                      type="button"
                      disabled={isUpdating}
                      onClick={() => changeOrderStatus(order.id, "PREPARING")}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-60 cursor-pointer"
                    >
                      <ChefHat className="w-3.5 h-3.5" />
                      Preparar
                    </button>
                  )}

                  {(statusKey === "PENDING" || statusKey === "PREPARING") && (
                    <button
                      type="button"
                      disabled={isUpdating}
                      onClick={() => changeOrderStatus(order.id, "READY")}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-purple-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-purple-700 disabled:opacity-60 cursor-pointer"
                    >
                      <PackageCheck className="w-3.5 h-3.5" />
                      Marcar listo
                    </button>
                  )}

                  {(statusKey === "PREPARING" || statusKey === "READY") && (
                    <button
                      type="button"
                      disabled={isUpdating}
                      onClick={() => changeOrderStatus(order.id, "DELIVERED")}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60 cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Entregado
                    </button>
                  )}

                  {statusKey !== "DELIVERED" && statusKey !== "CANCELLED" && (
                    <button
                      type="button"
                      disabled={isUpdating}
                      onClick={() => changeOrderStatus(order.id, "CANCELLED")}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-60 cursor-pointer ml-auto"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      Cancelar
                    </button>
                  )}

                  {statusKey === "CANCELLED" && (
                    <button
                      type="button"
                      disabled={isUpdating}
                      onClick={() => deleteOrder(order)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-60 cursor-pointer ml-auto"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Eliminar
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
