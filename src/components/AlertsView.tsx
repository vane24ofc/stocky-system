import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Cpu,
  PackagePlus,
  Search,
  Truck,
  X,
  XCircle,
} from 'lucide-react';
import { useStocky } from '../context/StockyContext';
import { Product } from '../types';
import { formatCOP } from '../utils/exportUtils';
import { DetailDrawer } from './DetailDrawer';
import { IllusAlerts } from './IllustratedIcons';
import { Pagination } from './Pagination';
import {
  CategoryPill,
  LocationPill,
  StockSemaphorePill,
  TABLE_BODY_ROW_CLASS,
  TABLE_CONTAINER_CLASS,
  TABLE_HEAD_ROW_CLASS,
} from './TableBadges';

type TrafficLevel = 'all' | 'critical' | 'warning' | 'optimal';
const PAGE_SIZE = 7;

const Req = () => <span className="text-red-600 dark:text-red-400 font-bold ml-0.5">*</span>;

export const AlertsView: React.FC = () => {
  const { store, registerKardexMovement, createPurchaseOrder, arduinoLocateProduct } =
    useStocky();

  const [levelFilter, setLevelFilter] = useState<TrafficLevel>('all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const [restockProduct, setRestockProduct] = useState<Product | null>(null);
  const [restockQty, setRestockQty] = useState('20');
  const [restockRef, setRestockRef] = useState('REAB-RAPIDO');
  const [restockErr, setRestockErr] = useState('');

  const [orderProduct, setOrderProduct] = useState<Product | null>(null);
  const [orderQty, setOrderQty] = useState('24');
  const [orderSupplierId, setOrderSupplierId] = useState('');
  const [orderNotes, setOrderNotes] = useState('Reposición prioritaria por alerta de stock mínimo.');
  const [detailProduct, setDetailProduct] = useState<Product | null>(null);

  const classified = useMemo(() => {
    return store.products
      .filter((p) => p.active)
      .map((p) => {
        const level: 'critical' | 'warning' | 'optimal' =
          p.stock <= p.minStock
            ? 'critical'
            : p.stock <= p.minStock * 1.5
            ? 'warning'
            : 'optimal';
        return { product: p, level };
      });
  }, [store.products]);

  const counts = useMemo(
    () => ({
      critical: classified.filter((c) => c.level === 'critical').length,
      warning: classified.filter((c) => c.level === 'warning').length,
      optimal: classified.filter((c) => c.level === 'optimal').length,
    }),
    [classified]
  );

  const visibleItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    const filtered = classified.filter((c) => {
      const matchLevel = levelFilter === 'all' || c.level === levelFilter;
      const matchQ =
        !q ||
        c.product.name.toLowerCase().includes(q) ||
        c.product.sku.toLowerCase().includes(q);
      return matchLevel && matchQ;
    });
    const orderWeight = { critical: 0, warning: 1, optimal: 2 };
    return [...filtered].sort((a, b) => orderWeight[a.level] - orderWeight[b.level]);
  }, [classified, levelFilter, search]);

  const pagedItems = visibleItems.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <div className="space-y-4">
      {/* Traffic Light Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 lg:gap-4">
        <button
          type="button"
          onClick={() => {
            setLevelFilter('all');
            setPage(1);
          }}
          className={`text-left rounded-xl border p-4 transition-colors ${
            levelFilter === 'all'
              ? 'border-violet-600 bg-violet-50/70 dark:bg-violet-950/30'
              : 'border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900'
          }`}
        >
          <p className="text-xs font-semibold text-neutral-500">Todas las referencias</p>
          <p className="mt-1.5 font-display text-2xl font-bold tabular-nums">{classified.length}</p>
        </button>

        <button
          type="button"
          onClick={() => {
            setLevelFilter('critical');
            setPage(1);
          }}
          className={`text-left rounded-xl border p-4 transition-colors ${
            levelFilter === 'critical'
              ? 'border-red-600 bg-red-50/80 dark:bg-red-950/30'
              : 'border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-red-700 dark:text-red-400">
              Rojo · Crítico
            </span>
            <XCircle className="h-4 w-4 text-red-600" />
          </div>
          <p className="mt-1.5 font-display text-2xl font-bold tabular-nums text-red-700 dark:text-red-400">
            {counts.critical}
          </p>
        </button>

        <button
          type="button"
          onClick={() => {
            setLevelFilter('warning');
            setPage(1);
          }}
          className={`text-left rounded-xl border p-4 transition-colors ${
            levelFilter === 'warning'
              ? 'border-amber-500 bg-amber-50/80 dark:bg-amber-950/30'
              : 'border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-amber-700 dark:text-amber-400">
              Amarillo · Próximo
            </span>
            <AlertTriangle className="h-4 w-4 text-amber-600" />
          </div>
          <p className="mt-1.5 font-display text-2xl font-bold tabular-nums text-amber-700 dark:text-amber-400">
            {counts.warning}
          </p>
        </button>

        <button
          type="button"
          onClick={() => {
            setLevelFilter('optimal');
            setPage(1);
          }}
          className={`text-left rounded-xl border p-4 transition-colors ${
            levelFilter === 'optimal'
              ? 'border-emerald-600 bg-emerald-50/80 dark:bg-emerald-950/30'
              : 'border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400">
              Verde · Óptimo
            </span>
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-1.5 font-display text-2xl font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
            {counts.optimal}
          </p>
        </button>
      </div>

      {/* Search */}
      <div className="relative max-w-md">
        <Search className="h-4 w-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          placeholder="Buscar por nombre o SKU..."
          className="w-full rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 pl-9 pr-3 py-2 text-sm focus:border-violet-600 focus:outline-none"
        />
      </div>

      {/* Paginated Alerts Table (Desktop lg+: 7 rows/page) */}
      <div className={`hidden lg:block ${TABLE_CONTAINER_CLASS}`}>
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className={TABLE_HEAD_ROW_CLASS}>
              <th className="py-2.5 px-3">SKU</th>
              <th className="py-2.5 px-3">Producto</th>
              <th className="py-2.5 px-3">Categoría</th>
              <th className="py-2.5 px-3">Ubicación</th>
              <th className="py-2.5 px-3 text-right">Semáforo Stock</th>
              <th className="py-2.5 px-3 text-right">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-200/80 dark:divide-neutral-800">
            {pagedItems.map(({ product }) => {
              const coord = `${product.location.aisle}-${product.location.shelf}-${product.location.level}`;
              const suggestedOrder = Math.max(10, product.minStock * 2 - product.stock);

              return (
                <tr
                  key={product.id}
                  onClick={() => setDetailProduct(product)}
                  className={`${TABLE_BODY_ROW_CLASS} cursor-pointer`}
                >
                  <td className="py-2 px-3 font-mono font-bold text-violet-700 dark:text-violet-300 whitespace-nowrap">
                    {product.sku}
                  </td>
                  <td className="py-2 px-3 font-semibold text-neutral-950 dark:text-white max-w-[220px] truncate">
                    {product.name}
                  </td>
                  <td className="py-2 px-3 whitespace-nowrap">
                    <CategoryPill category={product.category} />
                  </td>
                  <td className="py-2 px-3 whitespace-nowrap">
                    <LocationPill coord={coord} onClick={() => arduinoLocateProduct(product)} />
                  </td>
                  <td className="py-2 px-3 text-right whitespace-nowrap">
                    <StockSemaphorePill stock={product.stock} minStock={product.minStock} />
                  </td>
                  <td
                    className="py-2 px-3 text-right whitespace-nowrap"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => arduinoLocateProduct(product)}
                        className="rounded-lg border border-neutral-200 dark:border-neutral-800 px-2 py-1 font-semibold hover:border-violet-500 inline-flex items-center gap-1"
                      >
                        <Cpu className="h-3.5 w-3.5 text-violet-600" />
                        <span>LED</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setRestockProduct(product);
                          setRestockQty(String(suggestedOrder));
                          setRestockErr('');
                        }}
                        className="rounded-lg border border-neutral-200 dark:border-neutral-800 px-2 py-1 font-semibold hover:border-violet-500 inline-flex items-center gap-1"
                      >
                        <PackagePlus className="h-3.5 w-3.5 text-emerald-600" />
                        <span>Reabastecer</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setOrderProduct(product);
                          setOrderQty(String(suggestedOrder));
                          setOrderSupplierId(product.supplierId);
                        }}
                        className="rounded-lg bg-violet-600 hover:bg-violet-700 px-2.5 py-1 font-semibold text-white inline-flex items-center gap-1"
                      >
                        <Truck className="h-3.5 w-3.5" />
                        <span>Pedir</span>
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Tablet & Mobile Alert Cards (Essentials Only, Tap for DetailDrawer) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 lg:hidden">
        {pagedItems.map(({ product }) => {
          const coord = `${product.location.aisle}-${product.location.shelf}-${product.location.level}`;
          const suggestedOrder = Math.max(10, product.minStock * 2 - product.stock);
          return (
            <div
              key={product.id}
              onClick={() => setDetailProduct(product)}
              className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 hover:border-violet-400 p-3.5 space-y-2.5 cursor-pointer transition-colors"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-xs font-bold text-violet-700 dark:text-violet-300 truncate">
                  {product.sku}
                </span>
                <div onClick={(e) => e.stopPropagation()} className="shrink-0">
                  <LocationPill coord={coord} onClick={() => arduinoLocateProduct(product)} />
                </div>
              </div>

              <p className="font-semibold text-sm text-neutral-950 dark:text-white line-clamp-2 leading-snug">
                {product.name}
              </p>

              <div
                className="flex items-center justify-between gap-2 pt-1 border-t border-neutral-100 dark:border-neutral-800"
                onClick={(e) => e.stopPropagation()}
              >
                <StockSemaphorePill stock={product.stock} minStock={product.minStock} />
                <button
                  type="button"
                  onClick={() => {
                    setOrderProduct(product);
                    setOrderQty(String(suggestedOrder));
                    setOrderSupplierId(product.supplierId);
                  }}
                  className="rounded-lg bg-violet-600 hover:bg-violet-700 px-3 py-1.5 text-xs font-semibold text-white inline-flex items-center gap-1 shrink-0"
                >
                  <Truck className="h-3.5 w-3.5" />
                  <span>Pedir</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <Pagination
        page={page}
        pageSize={PAGE_SIZE}
        totalItems={visibleItems.length}
        onPageChange={setPage}
      />

      {/* Slide-over Alert Product Detail Drawer */}
      <DetailDrawer
        open={!!detailProduct}
        onClose={() => setDetailProduct(null)}
        title={detailProduct?.name ?? ''}
        subtitle={
          detailProduct
            ? `${detailProduct.sku} · ${detailProduct.category}`
            : ''
        }
        icon={<IllusAlerts className="h-6 w-6" />}
        footer={
          detailProduct && (
            <>
              <button
                type="button"
                onClick={() => arduinoLocateProduct(detailProduct)}
                className="inline-flex items-center gap-1 rounded-lg border border-violet-200 dark:border-violet-800 bg-violet-50 dark:bg-violet-950/40 px-3 py-1.5 text-xs font-semibold text-violet-700 dark:text-violet-300"
              >
                <Cpu className="h-3.5 w-3.5" />
                <span>Encender LED</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  const target = detailProduct;
                  const suggested = Math.max(10, target.minStock * 2 - target.stock);
                  setDetailProduct(null);
                  setRestockProduct(target);
                  setRestockQty(String(suggested));
                  setRestockErr('');
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-neutral-300 dark:border-neutral-700 px-3 py-1.5 text-xs font-semibold"
              >
                <PackagePlus className="h-3.5 w-3.5 text-emerald-600" />
                <span>Reabastecer</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  const target = detailProduct;
                  const suggested = Math.max(10, target.minStock * 2 - target.stock);
                  setDetailProduct(null);
                  setOrderProduct(target);
                  setOrderQty(String(suggested));
                  setOrderSupplierId(target.supplierId);
                }}
                className="inline-flex items-center gap-1 rounded-lg bg-violet-600 text-white px-3.5 py-1.5 text-xs font-semibold"
              >
                <Truck className="h-3.5 w-3.5" />
                <span>Pedir a Proveedor</span>
              </button>
            </>
          )
        }
      >
        {detailProduct && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <CategoryPill category={detailProduct.category} />
              <LocationPill
                coord={`${detailProduct.location.aisle}-${detailProduct.location.shelf}-${detailProduct.location.level}`}
                onClick={() => arduinoLocateProduct(detailProduct)}
              />
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 p-3">
                <p className="text-[11px] text-neutral-500">Stock Actual</p>
                <p className="font-mono text-base font-bold tabular-nums mt-0.5">
                  {detailProduct.stock} {detailProduct.unit}
                </p>
              </div>
              <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 p-3">
                <p className="text-[11px] text-neutral-500">Stock Mínimo</p>
                <p className="font-mono text-base font-bold tabular-nums mt-0.5">
                  {detailProduct.minStock}
                </p>
              </div>
              <div className="rounded-xl border border-violet-200 dark:border-violet-800 bg-violet-50/50 dark:bg-violet-950/30 p-3">
                <p className="text-[11px] text-violet-700 dark:text-violet-300">Costo Unit.</p>
                <p className="font-mono text-sm font-bold tabular-nums text-violet-700 dark:text-violet-300 mt-0.5">
                  {formatCOP(detailProduct.costPrice)}
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 p-3.5 flex items-center justify-between">
              <span className="text-xs font-semibold">Estado Semáforo</span>
              <StockSemaphorePill stock={detailProduct.stock} minStock={detailProduct.minStock} />
            </div>
          </div>
        )}
      </DetailDrawer>

      {/* Quick Restock Modal */}
      {restockProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-sm rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-5 space-y-3.5">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-base">Reabastecimiento Rápido</h3>
              <button type="button" onClick={() => setRestockProduct(null)}>
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-xs text-neutral-600 dark:text-neutral-400">
              {restockProduct.name} · Stock actual: <strong>{restockProduct.stock}</strong>
            </p>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (Number(restockQty) <= 0 || !restockRef.trim()) {
                  setRestockErr('Ingresa una cantidad y referencia obligatorias (*).');
                  return;
                }
                registerKardexMovement(
                  restockProduct.id,
                  'entrada',
                  Number(restockQty),
                  restockRef,
                  'Reabastecimiento directo desde Alertas'
                );
                setRestockProduct(null);
              }}
              className="space-y-3"
              noValidate
            >
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Cantidad a ingresar <Req />
                </label>
                <input
                  type="number"
                  min={1}
                  value={restockQty}
                  onChange={(e) => setRestockQty(e.target.value)}
                  className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-950 px-3 py-2 text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Referencia <Req />
                </label>
                <input
                  type="text"
                  value={restockRef}
                  onChange={(e) => setRestockRef(e.target.value)}
                  className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-950 px-3 py-2 text-sm font-mono"
                />
              </div>
              {restockErr && <p className="text-xs text-red-600">{restockErr}</p>}
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRestockProduct(null)}
                  className="rounded-lg border border-neutral-300 dark:border-neutral-700 px-3 py-2 text-xs font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-violet-600 px-4 py-2 text-xs font-semibold text-white"
                >
                  Ingresar Stock
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Supplier Order Modal */}
      {orderProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-md rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-5 space-y-3.5">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-base">Generar Pedido a Proveedor</h3>
              <button type="button" onClick={() => setOrderProduct(null)}>
                <X className="h-4 w-4" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const qty = Math.max(1, Number(orderQty));
                createPurchaseOrder(
                  orderSupplierId,
                  [
                    {
                      productId: orderProduct.id,
                      sku: orderProduct.sku,
                      productName: orderProduct.name,
                      quantity: qty,
                      unitCost: orderProduct.costPrice,
                    },
                  ],
                  orderNotes
                );
                setOrderProduct(null);
              }}
              className="space-y-3"
            >
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Proveedor <Req />
                </label>
                <select
                  value={orderSupplierId}
                  onChange={(e) => setOrderSupplierId(e.target.value)}
                  className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-950 px-3 py-2 text-sm"
                >
                  {store.suppliers.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.leadTimeDays}d)
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Cantidad <Req />
                  </label>
                  <input
                    required
                    type="number"
                    min={1}
                    value={orderQty}
                    onChange={(e) => setOrderQty(e.target.value)}
                    className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-950 px-3 py-2 text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Costo estimado</label>
                  <div className="rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-100 dark:bg-neutral-950 px-3 py-2 text-sm font-mono font-bold tabular-nums">
                    {formatCOP((Number(orderQty) || 0) * orderProduct.costPrice)}
                  </div>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Nota</label>
                <input
                  type="text"
                  value={orderNotes}
                  onChange={(e) => setOrderNotes(e.target.value)}
                  className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-950 px-3 py-2 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setOrderProduct(null)}
                  className="rounded-lg border border-neutral-300 dark:border-neutral-700 px-3 py-2 text-xs font-semibold"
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
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
