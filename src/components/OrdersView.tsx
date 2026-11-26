import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Eye,
  PackageCheck,
  Phone,
  Plus,
  Search,
  Trash2,
  Truck,
  X,
  XCircle,
} from 'lucide-react';
import { useStocky } from '../context/StockyContext';
import { OrderStatus, PurchaseOrder, PurchaseOrderItem } from '../types';
import { formatCOP, formatDateTime } from '../utils/exportUtils';
import { DetailDrawer } from './DetailDrawer';
import { IllusOrders } from './IllustratedIcons';
import { Pagination } from './Pagination';
import {
  OrderStatusPill,
  TABLE_BODY_ROW_CLASS,
  TABLE_CONTAINER_CLASS,
  TABLE_HEAD_ROW_CLASS,
} from './TableBadges';

const PAGE_SIZE = 7;

const Req = () => <span className="text-red-600 dark:text-red-400 font-bold ml-0.5">*</span>;

export const OrdersView: React.FC = () => {
  const {
    store,
    currentUser,
    createPurchaseOrder,
    respondPurchaseOrder,
    receivePurchaseOrder,
  } = useStocky();

  const isSupplier = currentUser?.role === 'supplier';
  const [tab, setTab] = useState<'orders' | 'suppliers'>('orders');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const [detailOrder, setDetailOrder] = useState<PurchaseOrder | null>(null);

  // Create Order Modal
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [supplierId, setSupplierId] = useState(store.suppliers[0]?.id ?? 'sup-1');
  const [orderNotes, setOrderNotes] = useState('');
  const [draftItems, setDraftItems] = useState<PurchaseOrderItem[]>([
    {
      productId: store.products[2]?.id ?? store.products[0].id,
      sku: store.products[2]?.sku ?? store.products[0].sku,
      productName: store.products[2]?.name ?? store.products[0].name,
      quantity: 12,
      unitCost: store.products[2]?.costPrice ?? store.products[0].costPrice,
    },
  ]);

  // Supplier Respond Modal
  const [respondingOrder, setRespondingOrder] = useState<PurchaseOrder | null>(null);
  const [decision, setDecision] = useState<'aceptada' | 'rechazada'>('aceptada');
  const [responseNote, setResponseNote] = useState('');
  const [etaDate, setEtaDate] = useState('2026-11-27');
  const [respErr, setRespErr] = useState('');

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    return store.orders.filter(
      (o) =>
        !q ||
        o.orderNumber.toLowerCase().includes(q) ||
        o.supplierName.toLowerCase().includes(q)
    );
  }, [store.orders, search]);

  const pagedOrders = filteredOrders.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const addDraftLine = () => {
    const p = store.products[0];
    if (!p) return;
    setDraftItems((prev) => [
      ...prev,
      {
        productId: p.id,
        sku: p.sku,
        productName: p.name,
        quantity: 10,
        unitCost: p.costPrice,
      },
    ]);
  };

  const handleCreateOrder = (e: React.FormEvent) => {
    e.preventDefault();
    if (draftItems.length === 0) return;
    createPurchaseOrder(supplierId, draftItems, orderNotes);
    setShowCreateModal(false);
    setOrderNotes('');
  };

  const handleSubmitSupplierResponse = (e: React.FormEvent) => {
    e.preventDefault();
    if (!respondingOrder) return;
    if (decision === 'rechazada' && !responseNote.trim()) {
      setRespErr('Debes indicar el motivo del rechazo (*).');
      return;
    }
    respondPurchaseOrder(respondingOrder.id, decision, responseNote, etaDate);
    setRespondingOrder(null);
    setResponseNote('');
    setRespErr('');
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="inline-flex rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-1 w-fit">
          <button
            type="button"
            onClick={() => setTab('orders')}
            className={`rounded-lg px-4 py-1.5 text-xs font-semibold ${
              tab === 'orders'
                ? 'bg-violet-600 text-white'
                : 'text-neutral-600 dark:text-neutral-300'
            }`}
          >
            {isSupplier ? 'Portal Órdenes' : `Órdenes (${store.orders.length})`}
          </button>
          {!isSupplier && (
            <button
              type="button"
              onClick={() => setTab('suppliers')}
              className={`rounded-lg px-4 py-1.5 text-xs font-semibold ${
                tab === 'suppliers'
                  ? 'bg-violet-600 text-white'
                  : 'text-neutral-600 dark:text-neutral-300'
              }`}
            >
              Proveedores ({store.suppliers.length})
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          {tab === 'orders' && (
            <div className="relative">
              <Search className="h-3.5 w-3.5 text-neutral-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Buscar orden o proveedor..."
                className="rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 pl-8 pr-3 py-1.5 text-xs focus:border-violet-600 focus:outline-none"
              />
            </div>
          )}
          {!isSupplier && (
            <button
              type="button"
              onClick={() => setShowCreateModal(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-violet-600 hover:bg-violet-700 px-3.5 py-1.5 text-xs font-semibold text-white whitespace-nowrap"
            >
              <Plus className="h-4 w-4" />
              <span>Crear Pedido</span>
            </button>
          )}
        </div>
      </div>

      {tab === 'orders' ? (
        <div className="space-y-3.5">
          <div className={`hidden lg:block ${TABLE_CONTAINER_CLASS}`}>
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className={TABLE_HEAD_ROW_CLASS}>
                  <th className="py-2.5 px-3">Orden</th>
                  <th className="py-2.5 px-3">Proveedor</th>
                  <th className="py-2.5 px-3">Estado</th>
                  <th className="py-2.5 px-3">Fecha</th>
                  <th className="py-2.5 px-3 text-right">Total</th>
                  <th className="py-2.5 px-3 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200/80 dark:divide-neutral-800">
                {pagedOrders.map((order) => (
                  <tr
                    key={order.id}
                    onClick={() => setDetailOrder(order)}
                    className={`${TABLE_BODY_ROW_CLASS} cursor-pointer`}
                  >
                    <td className="py-2.5 px-3 font-mono font-bold text-violet-700 dark:text-violet-300">
                      {order.orderNumber}
                    </td>
                    <td className="py-2.5 px-3">
                      <p className="font-semibold text-neutral-950 dark:text-white">
                        {order.supplierName}
                      </p>
                      <p className="text-[10px] text-neutral-500">{order.items.length} ítems</p>
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      <OrderStatusPill status={order.status} />
                    </td>
                    <td className="py-2.5 px-3 font-mono tabular-nums whitespace-nowrap">
                      {formatDateTime(order.createdAt)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono font-bold tabular-nums">
                      {formatCOP(order.totalCost)}
                    </td>
                    <td
                      className="py-2.5 px-3 text-right whitespace-nowrap"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setDetailOrder(order)}
                          className="rounded-lg border border-neutral-200 dark:border-neutral-800 px-2 py-1 font-semibold hover:border-violet-500 inline-flex items-center gap-1"
                        >
                          <Eye className="h-3.5 w-3.5 text-violet-600" />
                          <span>Detalle</span>
                        </button>
                        {order.status === 'pendiente' &&
                          (isSupplier || currentUser?.role === 'owner') && (
                            <>
                              <button
                                type="button"
                                onClick={() => {
                                  setRespondingOrder(order);
                                  setDecision('aceptada');
                                  setResponseNote('Stock confirmado para despacho.');
                                  setRespErr('');
                                }}
                                className="rounded-lg bg-emerald-600 hover:bg-emerald-700 px-2.5 py-1 font-semibold text-white"
                              >
                                Aceptar
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setRespondingOrder(order);
                                  setDecision('rechazada');
                                  setResponseNote('');
                                  setRespErr('');
                                }}
                                className="rounded-lg border border-red-300 text-red-600 px-2.5 py-1 font-semibold"
                              >
                                Rechazar
                              </button>
                            </>
                          )}
                        {order.status === 'aceptada' && !isSupplier && (
                          <button
                            type="button"
                            onClick={() => receivePurchaseOrder(order.id)}
                            className="rounded-lg bg-violet-600 hover:bg-violet-700 px-2.5 py-1 font-semibold text-white"
                          >
                            Ingresar Kárdex
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Tablet & Mobile Order Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 lg:hidden">
            {pagedOrders.map((order) => (
              <div
                key={order.id}
                onClick={() => setDetailOrder(order)}
                className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 hover:border-violet-400 p-3.5 space-y-2.5 cursor-pointer transition-colors"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-bold text-violet-700 dark:text-violet-300">
                    {order.orderNumber}
                  </span>
                  <OrderStatusPill status={order.status} />
                </div>
                <div className="min-w-0">
                  <p className="font-semibold text-sm text-neutral-950 dark:text-white truncate">
                    {order.supplierName}
                  </p>
                  <p className="text-[11px] text-neutral-500">
                    {order.items.length} ítems · {formatDateTime(order.createdAt)}
                  </p>
                </div>
                <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-neutral-100 dark:border-neutral-800">
                  <span className="font-mono text-sm font-bold tabular-nums">
                    {formatCOP(order.totalCost)}
                  </span>
                  <span className="text-[11px] font-semibold text-violet-600 dark:text-violet-400">
                    Ver detalle →
                  </span>
                </div>
              </div>
            ))}
          </div>

          <Pagination
            page={page}
            pageSize={PAGE_SIZE}
            totalItems={filteredOrders.length}
            onPageChange={setPage}
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 lg:gap-5">
          {store.suppliers.map((sup) => (
            <div
              key={sup.id}
              className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-5 space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-mono text-xs text-neutral-500">NIT {sup.nit}</p>
                  <h3 className="font-display font-bold text-base mt-0.5">{sup.name}</h3>
                </div>
                <Truck className="h-5 w-5 text-violet-600 shrink-0" />
              </div>
              <div className="text-xs text-neutral-600 dark:text-neutral-400 space-y-1">
                <p>Contacto: {sup.contactName}</p>
                <p className="inline-flex items-center gap-1.5">
                  <Phone className="h-3.5 w-3.5" />
                  <span>{sup.phone}</span>
                </p>
                <p>{sup.email}</p>
                <p>Entrega estimada: {sup.leadTimeDays} días</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSupplierId(sup.id);
                  setShowCreateModal(true);
                }}
                className="w-full rounded-lg border border-neutral-200 dark:border-neutral-800 py-1.5 text-xs font-semibold hover:border-violet-500"
              >
                Generar Pedido
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Slide-over Order Detail Drawer */}
      <DetailDrawer
        open={!!detailOrder}
        onClose={() => setDetailOrder(null)}
        title={detailOrder?.orderNumber ?? ''}
        subtitle={detailOrder ? `${detailOrder.supplierName} · ${formatDateTime(detailOrder.createdAt)}` : ''}
        icon={<IllusOrders className="h-6 w-6" />}
        footer={
          detailOrder && (
            <>
              {detailOrder.status === 'pendiente' &&
                (isSupplier || currentUser?.role === 'owner') && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        const target = detailOrder;
                        setDetailOrder(null);
                        setRespondingOrder(target);
                        setDecision('rechazada');
                        setResponseNote('');
                        setRespErr('');
                      }}
                      className="rounded-lg border border-red-300 text-red-600 px-3 py-1.5 text-xs font-semibold"
                    >
                      Rechazar
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const target = detailOrder;
                        setDetailOrder(null);
                        setRespondingOrder(target);
                        setDecision('aceptada');
                        setResponseNote('Stock confirmado para despacho.');
                        setRespErr('');
                      }}
                      className="rounded-lg bg-emerald-600 text-white px-3.5 py-1.5 text-xs font-semibold"
                    >
                      Aceptar Orden
                    </button>
                  </>
                )}
              {detailOrder.status === 'aceptada' && !isSupplier && (
                <button
                  type="button"
                  onClick={() => {
                    receivePurchaseOrder(detailOrder.id);
                    setDetailOrder(null);
                  }}
                  className="rounded-lg bg-violet-600 text-white px-3.5 py-1.5 text-xs font-semibold"
                >
                  Ingresar a Kárdex
                </button>
              )}
              <button
                type="button"
                onClick={() => setDetailOrder(null)}
                className="rounded-lg border border-neutral-300 dark:border-neutral-700 px-3.5 py-1.5 text-xs font-semibold"
              >
                Cerrar
              </button>
            </>
          )
        }
      >
        {detailOrder && (
          <div className="space-y-4">
            <div className="flex items-center justify-between rounded-xl border border-neutral-200 dark:border-neutral-800 p-3">
              <div>
                <p className="text-[11px] text-neutral-500">Estado Actual</p>
                <div className="mt-1">
                  <OrderStatusPill status={detailOrder.status} />
                </div>
              </div>
              <div className="text-right">
                <p className="text-[11px] text-neutral-500">Costo Total Orden</p>
                <p className="font-mono text-base font-bold text-violet-700 dark:text-violet-300 tabular-nums">
                  {formatCOP(detailOrder.totalCost)}
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <h4 className="text-xs font-bold uppercase tracking-wide text-violet-700 dark:text-violet-300">
                Detalle de Artículos ({detailOrder.items.length})
              </h4>
              <div className="divide-y divide-neutral-200 dark:divide-neutral-800 border border-neutral-200 dark:border-neutral-800 rounded-xl text-xs">
                {detailOrder.items.map((item, i) => (
                  <div key={i} className="p-3 flex justify-between items-center">
                    <div>
                      <p className="font-semibold">{item.productName}</p>
                      <p className="font-mono text-[11px] text-neutral-500">
                        {item.sku} · {item.quantity} x {formatCOP(item.unitCost)}
                      </p>
                    </div>
                    <span className="font-mono font-bold tabular-nums">
                      {formatCOP(item.quantity * item.unitCost)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {detailOrder.notes && (
              <div className="rounded-xl bg-violet-50/60 dark:bg-violet-950/30 border border-violet-200 dark:border-violet-800 p-3 text-xs">
                <p className="font-bold text-violet-800 dark:text-violet-200 mb-0.5">Notas:</p>
                <p className="text-neutral-700 dark:text-neutral-300">{detailOrder.notes}</p>
              </div>
            )}
          </div>
        )}
      </DetailDrawer>

      {/* Modal: Create Purchase Order */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-2xl rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 space-y-4 max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-neutral-200 dark:border-neutral-800">
              <h3 className="font-display text-lg font-bold">Crear Pedido a Proveedor</h3>
              <button type="button" onClick={() => setShowCreateModal(false)}>
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreateOrder} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Proveedor <Req />
                </label>
                <select
                  value={supplierId}
                  onChange={(e) => setSupplierId(e.target.value)}
                  className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-950 px-3 py-2 text-sm"
                >
                  {store.suppliers.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.category})
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold">
                    Artículos del pedido <Req />
                  </label>
                  <button
                    type="button"
                    onClick={addDraftLine}
                    className="text-xs font-semibold text-violet-600 hover:underline inline-flex items-center gap-1"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Añadir línea</span>
                  </button>
                </div>

                {draftItems.map((line, idx) => (
                  <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                    <select
                      value={line.productId}
                      onChange={(e) => {
                        const prod = store.products.find((p) => p.id === e.target.value);
                        if (!prod) return;
                        setDraftItems((prev) =>
                          prev.map((x, i) =>
                            i === idx
                              ? {
                                  ...x,
                                  productId: prod.id,
                                  sku: prod.sku,
                                  productName: prod.name,
                                  unitCost: prod.costPrice,
                                }
                              : x
                          )
                        );
                      }}
                      className="col-span-7 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-950 px-2.5 py-2 text-xs"
                    >
                      {store.products.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.sku} · {p.name}
                        </option>
                      ))}
                    </select>
                    <input
                      type="number"
                      min={1}
                      value={line.quantity}
                      onChange={(e) =>
                        setDraftItems((prev) =>
                          prev.map((x, i) =>
                            i === idx ? { ...x, quantity: Math.max(1, Number(e.target.value)) } : x
                          )
                        )
                      }
                      className="col-span-3 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-950 px-2.5 py-2 text-xs font-mono text-right"
                    />
                    <button
                      type="button"
                      onClick={() => setDraftItems((prev) => prev.filter((_, i) => i !== idx))}
                      className="col-span-2 flex justify-center p-2 text-neutral-400 hover:text-red-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Notas de entrega</label>
                <input
                  type="text"
                  value={orderNotes}
                  onChange={(e) => setOrderNotes(e.target.value)}
                  placeholder="Horario de recepción en bodega"
                  className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-950 px-3 py-2 text-sm"
                />
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-neutral-200 dark:border-neutral-800">
                <span className="text-sm font-bold tabular-nums">
                  Total estimado:{' '}
                  {formatCOP(draftItems.reduce((a, b) => a + b.quantity * b.unitCost, 0))}
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setShowCreateModal(false)}
                    className="rounded-lg border border-neutral-300 dark:border-neutral-700 px-4 py-2 text-xs font-semibold"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="rounded-lg bg-violet-600 hover:bg-violet-700 px-4 py-2 text-xs font-semibold text-white"
                  >
                    Enviar Orden
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Supplier Accept / Reject */}
      {respondingOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-md rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-neutral-200 dark:border-neutral-800">
              <h3 className="font-display font-bold text-base">
                {decision === 'aceptada' ? 'Aceptar Orden' : 'Rechazar Orden'} ·{' '}
                {respondingOrder.orderNumber}
              </h3>
              <button type="button" onClick={() => setRespondingOrder(null)}>
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSubmitSupplierResponse} className="space-y-3.5" noValidate>
              {decision === 'aceptada' && (
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Fecha estimada de despacho <Req />
                  </label>
                  <input
                    type="date"
                    value={etaDate}
                    onChange={(e) => setEtaDate(e.target.value)}
                    className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-950 px-3 py-2 text-sm font-mono"
                  />
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold mb-1">
                  {decision === 'aceptada' ? 'Observaciones' : 'Motivo del rechazo'}
                  {decision === 'rechazada' && <Req />}
                </label>
                <textarea
                  rows={3}
                  value={responseNote}
                  onChange={(e) => setResponseNote(e.target.value)}
                  className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-950 px-3 py-2 text-sm"
                />
              </div>
              {respErr && <p className="text-xs text-red-600">{respErr}</p>}
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRespondingOrder(null)}
                  className="rounded-lg border border-neutral-300 dark:border-neutral-700 px-3.5 py-2 text-xs font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className={`rounded-lg px-4 py-2 text-xs font-semibold text-white ${
                    decision === 'aceptada'
                      ? 'bg-emerald-600 hover:bg-emerald-700'
                      : 'bg-red-600 hover:bg-red-700'
                  }`}
                >
                  Confirmar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
