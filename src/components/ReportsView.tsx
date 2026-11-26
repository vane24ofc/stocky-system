import React, { useMemo, useState } from 'react';
import { Eye, FileSpreadsheet, FileText, RefreshCw, Search } from 'lucide-react';
import { useStocky } from '../context/StockyContext';
import { Sale } from '../types';
import {
  exportConsolidatedExcel,
  exportConsolidatedPDF,
  exportInventoryPDF,
  exportKardexPDF,
  exportSaleReceiptPDF,
  formatCOP,
  formatDateTime,
} from '../utils/exportUtils';
import {
  InventoryDistributionChart,
  RotationAndStockChart,
  SalesBarChart,
} from './Charts';
import { DetailDrawer } from './DetailDrawer';
import { IllusReports } from './IllustratedIcons';
import { Pagination } from './Pagination';
import {
  TABLE_BODY_ROW_CLASS,
  TABLE_CONTAINER_CLASS,
  TABLE_HEAD_ROW_CLASS,
} from './TableBadges';

const PAGE_SIZE = 7;

export const ReportsView: React.FC = () => {
  const { store, addToast } = useStocky();
  const [tab, setTab] = useState<'analytics' | 'rotation' | 'invoices'>('analytics');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [loadingSkeleton, setLoadingSkeleton] = useState(false);
  const [detailSale, setDetailSale] = useState<Sale | null>(null);

  const metrics = useMemo(() => {
    const validSales = store.sales.filter((s) => s.status !== 'anulada');
    const totalSales = validSales.reduce((a, b) => a + b.total, 0);
    const totalTax = validSales.reduce((a, b) => a + b.taxAmount, 0);
    const byMethod = {
      efectivo: validSales
        .filter((s) => s.paymentMethod === 'efectivo')
        .reduce((a, b) => a + b.total, 0),
      tarjeta: validSales
        .filter((s) => s.paymentMethod === 'tarjeta')
        .reduce((a, b) => a + b.total, 0),
      transferencia: validSales
        .filter((s) => s.paymentMethod === 'transferencia')
        .reduce((a, b) => a + b.total, 0),
    };
    const costValuation = store.products.reduce((a, p) => a + p.costPrice * p.stock, 0);
    const retailValuation = store.products.reduce((a, p) => a + p.salePrice * p.stock, 0);
    const expectedProfit = retailValuation - costValuation;

    const productRevenue = new Map<string, { name: string; qty: number; revenue: number }>();
    validSales.forEach((s) => {
      s.items.forEach((i) => {
        const prev = productRevenue.get(i.productId) ?? { name: i.name, qty: 0, revenue: 0 };
        productRevenue.set(i.productId, {
          name: i.name,
          qty: prev.qty + i.quantity,
          revenue: prev.revenue + i.subtotal,
        });
      });
    });
    const topProducts = Array.from(productRevenue.values())
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 5);

    return {
      totalSales,
      totalTax,
      byMethod,
      costValuation,
      retailValuation,
      expectedProfit,
      topProducts,
    };
  }, [store.sales, store.products]);

  const filteredSales = useMemo(() => {
    const q = search.trim().toLowerCase();
    return store.sales.filter(
      (s) =>
        !q ||
        s.invoiceNumber.toLowerCase().includes(q) ||
        s.clientName.toLowerCase().includes(q) ||
        s.sellerName.toLowerCase().includes(q)
    );
  }, [store.sales, search]);

  const pagedSales = filteredSales.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const handleRecalculate = () => {
    setLoadingSkeleton(true);
    setTimeout(() => {
      setLoadingSkeleton(false);
      addToast({ type: 'success', title: 'Indicadores recalculados' });
    }, 300);
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-violet-50 dark:bg-violet-950/40 flex items-center justify-center shrink-0">
            <IllusReports className="h-7 w-7" />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold">Reportes Consolidados y Analítica</h2>
            <p className="text-xs text-neutral-500">
              Gráficas multicolor, exportación PDF profesional, libro Excel y detalle de comprobantes.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleRecalculate}
            className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 px-3 py-1.5 text-xs font-semibold hover:border-violet-500"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loadingSkeleton ? 'animate-spin' : ''}`} />
            <span>Actualizar</span>
          </button>
          <button
            type="button"
            onClick={() => {
              exportInventoryPDF(store);
              addToast({ type: 'success', title: 'PDF de Inventario descargado' });
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 px-3 py-1.5 text-xs font-semibold hover:border-violet-500"
          >
            <FileText className="h-3.5 w-3.5 text-blue-600" />
            <span>PDF Inventario</span>
          </button>
          <button
            type="button"
            onClick={() => {
              exportKardexPDF(store);
              addToast({ type: 'success', title: 'PDF de Kárdex descargado' });
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 px-3 py-1.5 text-xs font-semibold hover:border-violet-500"
          >
            <FileText className="h-3.5 w-3.5 text-amber-600" />
            <span>PDF Kárdex</span>
          </button>
          <button
            type="button"
            onClick={() => {
              exportConsolidatedPDF(store);
              addToast({ type: 'success', title: 'Reporte Consolidado PDF descargado' });
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-violet-300 dark:border-violet-800 bg-violet-50 dark:bg-violet-950/40 px-3.5 py-1.5 text-xs font-semibold text-violet-700 dark:text-violet-300 hover:bg-violet-100"
          >
            <FileText className="h-4 w-4" />
            <span>PDF Consolidado</span>
          </button>
          <button
            type="button"
            onClick={() => {
              exportConsolidatedExcel(store);
              addToast({ type: 'success', title: 'Libro Excel (.xlsx) descargado' });
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-violet-600 hover:bg-violet-700 px-3.5 py-1.5 text-xs font-semibold text-white"
          >
            <FileSpreadsheet className="h-4 w-4" />
            <span>Excel</span>
          </button>
        </div>
      </div>

      {/* KPI Row */}
      {loadingSkeleton ? (
        <div className="grid grid-cols-2 xl:grid-cols-4 gap-3.5 lg:gap-4">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="h-24 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-200/60 dark:bg-neutral-800/60"
            />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 xl:grid-cols-4 gap-3.5 lg:gap-4">
          <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4">
            <p className="text-xs text-neutral-500">Facturación Total</p>
            <p className="mt-1.5 font-display text-xl font-bold tabular-nums text-violet-700 dark:text-violet-300">
              {formatCOP(metrics.totalSales)}
            </p>
          </div>
          <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4">
            <p className="text-xs text-neutral-500">Costo Inventario</p>
            <p className="mt-1.5 font-display text-xl font-bold tabular-nums">
              {formatCOP(metrics.costValuation)}
            </p>
          </div>
          <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4">
            <p className="text-xs text-neutral-500">Valor Comercial</p>
            <p className="mt-1.5 font-display text-xl font-bold tabular-nums">
              {formatCOP(metrics.retailValuation)}
            </p>
          </div>
          <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4">
            <p className="text-xs text-neutral-500">Utilidad Potencial</p>
            <p className="mt-1.5 font-display text-xl font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
              {formatCOP(metrics.expectedProfit)}
            </p>
          </div>
        </div>
      )}

      {/* Tabs to avoid vertical stack */}
      <div className="inline-flex rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-1 flex-wrap">
        <button
          type="button"
          onClick={() => setTab('analytics')}
          className={`rounded-lg px-4 py-1.5 text-xs font-semibold ${
            tab === 'analytics' ? 'bg-violet-600 text-white' : 'text-neutral-600 dark:text-neutral-300'
          }`}
        >
          Ventas y Distribución
        </button>
        <button
          type="button"
          onClick={() => setTab('rotation')}
          className={`rounded-lg px-4 py-1.5 text-xs font-semibold ${
            tab === 'rotation' ? 'bg-violet-600 text-white' : 'text-neutral-600 dark:text-neutral-300'
          }`}
        >
          Rotación y Métodos de Pago
        </button>
        <button
          type="button"
          onClick={() => setTab('invoices')}
          className={`rounded-lg px-4 py-1.5 text-xs font-semibold ${
            tab === 'invoices' ? 'bg-violet-600 text-white' : 'text-neutral-600 dark:text-neutral-300'
          }`}
        >
          Historial de Facturas ({store.sales.length})
        </button>
      </div>

      {tab === 'analytics' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          <div className="lg:col-span-6 min-w-0 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4 lg:p-5 flex flex-col justify-between">
            <SalesBarChart sales={store.sales} />
          </div>
          <div className="lg:col-span-6 min-w-0 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4 lg:p-5 flex flex-col justify-between">
            <InventoryDistributionChart products={store.products} />
          </div>
        </div>
      ) : tab === 'rotation' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          <div className="lg:col-span-6 min-w-0 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4 lg:p-5">
            <RotationAndStockChart products={store.products} kardex={store.kardex} />
          </div>
          <div className="lg:col-span-6 min-w-0 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4 lg:p-5 space-y-4">
            <div className="space-y-2.5">
              <p className="text-xs font-bold">Ingresos por método de pago</p>
              {[
                { label: 'Efectivo', value: metrics.byMethod.efectivo, color: '#7C3AED' },
                { label: 'Tarjeta', value: metrics.byMethod.tarjeta, color: '#2563EB' },
                { label: 'Transferencia', value: metrics.byMethod.transferencia, color: '#10B981' },
              ].map((row) => {
                const pct =
                  metrics.totalSales > 0 ? Math.round((row.value / metrics.totalSales) * 100) : 0;
                return (
                  <div key={row.label} className="space-y-1.5">
                    <div className="flex justify-between text-xs">
                      <span>{row.label}</span>
                      <span className="font-mono font-bold tabular-nums">
                        {formatCOP(row.value)} ({pct}%)
                      </span>
                    </div>
                    <div className="h-3.5 rounded-full bg-neutral-100 dark:bg-neutral-800 overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{ width: `${pct}%`, backgroundColor: row.color }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="pt-2 border-t border-neutral-200 dark:border-neutral-800 space-y-1.5">
              <p className="text-xs font-bold">Top artículos por ingresos</p>
              <div className="divide-y divide-neutral-200 dark:divide-neutral-800">
                {metrics.topProducts.map((item) => (
                  <div key={item.name} className="py-1.5 flex items-center justify-between text-xs">
                    <span className="truncate pr-2 font-medium">{item.name}</span>
                    <span className="font-mono font-bold tabular-nums shrink-0 text-violet-700 dark:text-violet-300">
                      {item.qty} uds · {formatCOP(item.revenue)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-3.5">
          <div className="relative max-w-md">
            <Search className="h-4 w-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Buscar factura, cliente o cajero..."
              className="w-full rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 pl-9 pr-3 py-2 text-sm"
            />
          </div>

          <div className={`hidden lg:block ${TABLE_CONTAINER_CLASS}`}>
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className={TABLE_HEAD_ROW_CLASS}>
                  <th className="py-2.5 px-3">Factura</th>
                  <th className="py-2.5 px-3">Fecha</th>
                  <th className="py-2.5 px-3">Cliente</th>
                  <th className="py-2.5 px-3">Cajero</th>
                  <th className="py-2.5 px-3">Pago</th>
                  <th className="py-2.5 px-3 text-right">Total</th>
                  <th className="py-2.5 px-3 text-right">Comprobante</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200/80 dark:divide-neutral-800">
                {pagedSales.map((s) => (
                  <tr
                    key={s.id}
                    onClick={() => setDetailSale(s)}
                    className={`${TABLE_BODY_ROW_CLASS} cursor-pointer`}
                  >
                    <td className="py-2.5 px-3 font-mono font-bold text-violet-700 dark:text-violet-300">
                      {s.invoiceNumber}
                    </td>
                    <td className="py-2.5 px-3 font-mono tabular-nums">{formatDateTime(s.date)}</td>
                    <td className="py-2.5 px-3 font-medium">{s.clientName}</td>
                    <td className="py-2.5 px-3">{s.sellerName}</td>
                    <td className="py-2.5 px-3">
                      <span className="inline-flex items-center rounded-full border border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-800 dark:bg-blue-950/50 dark:text-blue-300 px-2 py-0.5 text-[10px] font-bold capitalize">
                        {s.paymentMethod}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono font-bold tabular-nums">
                      {formatCOP(s.total)}
                    </td>
                    <td
                      className="py-2.5 px-3 text-right whitespace-nowrap"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setDetailSale(s)}
                          className="rounded-lg border border-neutral-200 dark:border-neutral-800 p-1 hover:border-violet-500"
                          title="Ver detalle"
                        >
                          <Eye className="h-3.5 w-3.5 text-violet-600" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            exportSaleReceiptPDF(s, store);
                            addToast({ type: 'success', title: `Comprobante ${s.invoiceNumber} PDF descargado` });
                          }}
                          className="rounded-lg bg-violet-600 text-white px-2.5 py-1 text-[11px] font-semibold inline-flex items-center gap-1"
                        >
                          <FileText className="h-3 w-3" />
                          <span>PDF</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Tablet & Mobile Invoice Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 lg:hidden">
            {pagedSales.map((s) => (
              <div
                key={s.id}
                onClick={() => setDetailSale(s)}
                className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 hover:border-violet-400 p-3.5 space-y-2.5 cursor-pointer transition-colors"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-bold text-violet-700 dark:text-violet-300">
                    {s.invoiceNumber}
                  </span>
                  <span className="inline-flex items-center rounded-full border border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-800 dark:bg-blue-950/50 dark:text-blue-300 px-2 py-0.5 text-[10px] font-bold capitalize">
                    {s.paymentMethod}
                  </span>
                </div>
                <div className="min-w-0">
                  <p className="font-semibold text-sm text-neutral-950 dark:text-white truncate">
                    {s.clientName}
                  </p>
                  <p className="font-mono text-[11px] text-neutral-500">
                    {formatDateTime(s.date)}
                  </p>
                </div>
                <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-neutral-100 dark:border-neutral-800">
                  <span className="font-mono text-sm font-bold tabular-nums">
                    {formatCOP(s.total)}
                  </span>
                  <span className="text-[11px] font-semibold text-violet-600 dark:text-violet-400">
                    Ver recibo →
                  </span>
                </div>
              </div>
            ))}
          </div>

          <Pagination
            page={page}
            pageSize={PAGE_SIZE}
            totalItems={filteredSales.length}
            onPageChange={setPage}
          />
        </div>
      )}

      {/* Slide-over Sale Receipt Drawer */}
      <DetailDrawer
        open={!!detailSale}
        onClose={() => setDetailSale(null)}
        title={detailSale ? `Factura ${detailSale.invoiceNumber}` : ''}
        subtitle={
          detailSale ? `${detailSale.clientName} · ${formatDateTime(detailSale.date)}` : ''
        }
        icon={<IllusReports className="h-6 w-6" />}
        footer={
          detailSale && (
            <>
              <button
                type="button"
                onClick={() => {
                  exportSaleReceiptPDF(detailSale, store);
                  addToast({
                    type: 'success',
                    title: `Comprobante ${detailSale.invoiceNumber} PDF descargado`,
                  });
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-violet-600 text-white px-3.5 py-1.5 text-xs font-semibold"
              >
                <FileText className="h-3.5 w-3.5" />
                <span>Descargar Comprobante PDF</span>
              </button>
              <button
                type="button"
                onClick={() => setDetailSale(null)}
                className="rounded-lg border border-neutral-300 dark:border-neutral-700 px-3.5 py-1.5 text-xs font-semibold"
              >
                Cerrar
              </button>
            </>
          )
        }
      >
        {detailSale && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 p-3 text-xs">
                <p className="text-neutral-500">Cajero / Pago</p>
                <p className="font-bold mt-0.5 capitalize">
                  {detailSale.sellerName} · {detailSale.paymentMethod}
                </p>
              </div>
              <div className="rounded-xl border border-violet-200 dark:border-violet-800 bg-violet-50/50 dark:bg-violet-950/30 p-3 text-xs">
                <p className="text-violet-700 dark:text-violet-300">Total Pagado</p>
                <p className="font-mono text-base font-bold text-violet-700 dark:text-violet-300 tabular-nums mt-0.5">
                  {formatCOP(detailSale.total)}
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 divide-y divide-neutral-200 dark:divide-neutral-800 text-xs">
              {detailSale.items.map((item) => (
                <div key={item.productId} className="p-3 flex justify-between items-center">
                  <div>
                    <p className="font-semibold">{item.name}</p>
                    <p className="font-mono text-[11px] text-neutral-500">
                      {item.sku} · {item.quantity} x {formatCOP(item.unitPrice)}
                    </p>
                  </div>
                  <span className="font-mono font-bold tabular-nums">
                    {formatCOP(item.subtotal)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </DetailDrawer>
    </div>
  );
};
