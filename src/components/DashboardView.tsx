import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  FileSpreadsheet,
  FileText,
  Lightbulb,
  ShoppingCart,
  Wifi,
  WifiOff,
  X,
  XCircle,
} from 'lucide-react';
import { canAccessRoute, useStocky } from '../context/StockyContext';
import {
  exportConsolidatedExcel,
  exportConsolidatedPDF,
  formatCOP,
  formatDateTime,
} from '../utils/exportUtils';
import {
  InventoryDistributionChart,
  RotationAndStockChart,
  SalesBarChart,
} from './Charts';
import {
  IllusAlerts,
  IllusArduino,
  IllusInventory,
  IllusOrders,
  IllusReports,
} from './IllustratedIcons';

interface RoadmapModule {
  id: string;
  title: string;
  targetVersion: string;
  description: string;
  specs: string[];
}

const ROADMAP_MODULES: RoadmapModule[] = [
  {
    id: 'dian',
    title: 'Facturación Electrónica DIAN',
    targetVersion: 'Stocky 1.2',
    description:
      'Conexión con proveedor tecnológico autorizado para firma digital XAdES-EPES, generación de CUFE y envío automático al correo del comprador.',
    specs: [
      'Generación automática de CUFE y código QR fiscal en tirilla térmica.',
      'Contingencia offline con cola de sincronización al restablecer red.',
      'Notas crédito automáticas vinculadas al flujo de devoluciones POS.',
    ],
  },
  {
    id: 'rfid',
    title: 'Integración RFID UHF',
    targetVersion: 'Stocky 1.3',
    description:
      'Conteo cíclico sin línea de vista mediante antenas UHF EPC Gen2 para inventarios completos en minutos.',
    specs: [
      'Lectura simultánea de hasta 200 etiquetas por segundo en recepción.',
      'Conciliación directa contra saldo teórico del Kárdex.',
      'Activación automática de guía LED Arduino al detectar discrepancias.',
    ],
  },
  {
    id: 'mobile',
    title: 'App Móvil de Pasillo',
    targetVersion: 'Stocky 1.4',
    description:
      'App nativa ligera para escaneo con cámara, toma rápida de pedidos y consulta de precios en pasillo.',
    specs: [
      'Escáner de cámara optimizado para códigos EAN-13, UPC y QR.',
      'Notificaciones push ante stock crítico y aprobación de órdenes.',
      'Modo offline con sincronización local vía Wi-Fi LAN.',
    ],
  },
  {
    id: 'scales',
    title: 'Balanzas Comerciales',
    targetVersion: 'Stocky 1.5',
    description:
      'Lectura en tiempo real del peso neto desde balanzas digitales de mostrador para fruver, charcutería y granos.',
    specs: [
      'Captura instantánea de kilogramos/gramos directo al carrito POS.',
      'Cálculo automático de precio proporcional y tara configurable.',
      'Compatible con protocolos estándar CAS, Datalogic y Torrey.',
    ],
  },
];

export const DashboardView: React.FC = () => {
  const { store, arduino, currentUser, setCurrentRoute, addToast } = useStocky();
  const [selectedRoadmap, setSelectedRoadmap] = useState<RoadmapModule | null>(null);
  const [panelTab, setPanelTab] = useState<'charts' | 'activity' | 'roadmap'>('charts');

  if (!currentUser) return null;

  const activeProducts = store.products.filter((p) => p.active);
  const optimalProducts = activeProducts.filter((p) => p.stock > p.minStock * 1.5);
  const warningProducts = activeProducts.filter(
    (p) => p.stock > p.minStock && p.stock <= p.minStock * 1.5
  );
  const criticalProducts = activeProducts.filter((p) => p.stock <= p.minStock);

  const validSales = store.sales.filter((s) => s.status !== 'anulada');
  const totalRevenue = validSales.reduce((acc, s) => acc + s.total, 0);
  const inventoryRetailValue = activeProducts.reduce((acc, p) => acc + p.salePrice * p.stock, 0);
  const pendingOrders = store.orders.filter((o) => o.status === 'pendiente').length;
  const recentSales = store.sales.slice(0, 4);

  return (
    <div className="space-y-3">
      {/* 1. Compact Horizontal Banner: Arduino / LED Status + Quick Actions */}
      <div className="rounded-xl border border-violet-200/80 dark:border-violet-900/50 bg-white dark:bg-neutral-900 px-4 py-2 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2.5 min-w-0">
          <div className="h-8 w-8 rounded-lg bg-violet-50 dark:bg-violet-950/40 flex items-center justify-center shrink-0">
            <IllusArduino className="h-5 w-5" />
          </div>

          <div className="flex flex-wrap items-center gap-2 min-w-0 text-xs">
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold shrink-0 ${
                arduino.connected
                  ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                  : 'bg-red-50 text-red-700 dark:bg-red-950/60 dark:text-red-300'
              }`}
            >
              {arduino.connected ? <Wifi className="h-3 w-3" /> : <WifiOff className="h-3 w-3" />}
              <span>Arduino {arduino.connected ? 'En línea' : 'Sin enlace'}</span>
            </span>

            <span className="font-mono text-[11px] text-neutral-500 dark:text-neutral-400 truncate">
              {arduino.mode} · {arduino.portOrIp}
            </span>

            {arduino.activeCoordCode ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-violet-300 dark:border-violet-700 bg-violet-50 dark:bg-violet-950/50 px-2 py-0.5 font-mono text-[11px] font-bold text-violet-700 dark:text-violet-300">
                <Lightbulb className="h-3 w-3" />
                <span>LED {arduino.activeCoordCode}</span>
              </span>
            ) : (
              <span className="hidden sm:inline-flex items-center gap-1 text-[11px] text-neutral-500 dark:text-neutral-400">
                <Lightbulb className="h-3 w-3 text-violet-500" />
                <span>Guía LED lista</span>
              </span>
            )}

            <span className="hidden xl:inline text-neutral-300 dark:text-neutral-700">|</span>
            <span className="hidden xl:inline text-[11px] font-medium text-neutral-500 dark:text-neutral-400 truncate">
              NIT {store.businessNit} · {store.businessMode === 'small' ? 'Unificado' : 'Multirol'}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
          {canAccessRoute(currentUser.role, store.businessMode, 'pos') && (
            <button
              type="button"
              onClick={() => setCurrentRoute('pos')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-violet-600 hover:bg-violet-700 active:bg-violet-800 px-3 py-1.5 text-xs font-semibold text-white whitespace-nowrap cursor-pointer transition-colors"
            >
              <ShoppingCart className="h-3.5 w-3.5" />
              <span>Abrir POS (F4)</span>
            </button>
          )}
          {canAccessRoute(currentUser.role, store.businessMode, 'arduino') && (
            <button
              type="button"
              onClick={() => setCurrentRoute('arduino')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-950 hover:border-violet-500 px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors"
            >
              <IllusArduino className="h-3.5 w-3.5" />
              <span>Picking Arduino</span>
            </button>
          )}
          {canAccessRoute(currentUser.role, store.businessMode, 'reports') && (
            <>
              <button
                type="button"
                onClick={() => {
                  exportConsolidatedPDF(store);
                  addToast({ type: 'success', title: 'Reporte PDF generado' });
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-950 hover:border-violet-500 px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors"
              >
                <FileText className="h-3.5 w-3.5 text-violet-600 dark:text-violet-400" />
                <span>PDF</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  exportConsolidatedExcel(store);
                  addToast({ type: 'success', title: 'Libro Excel (.xlsx) descargado' });
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-950 hover:border-violet-500 px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors"
              >
                <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>Excel</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* 2. 4 Compact KPI Cards in One Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 lg:gap-3.5">
        <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-2.5 sm:p-3 flex items-center gap-3 min-w-0">
          <div className="h-9 w-9 sm:h-10 sm:w-10 rounded-xl bg-violet-50 dark:bg-violet-950/40 flex items-center justify-center shrink-0">
            <IllusReports className="h-6 w-6" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate">
              Ventas Acumuladas
            </p>
            <p className="font-display text-base sm:text-lg font-bold tabular-nums truncate">
              {formatCOP(totalRevenue)}
            </p>
            <p className="text-[10px] text-neutral-500 tabular-nums truncate">
              {validSales.length} comprobantes
            </p>
          </div>
        </div>

        <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-2.5 sm:p-3 flex items-center gap-3 min-w-0">
          <div className="h-9 w-9 sm:h-10 sm:w-10 rounded-xl bg-violet-50 dark:bg-violet-950/40 flex items-center justify-center shrink-0">
            <IllusInventory className="h-6 w-6" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate">
              Inventario Comercial
            </p>
            <p className="font-display text-base sm:text-lg font-bold tabular-nums truncate">
              {formatCOP(inventoryRetailValue)}
            </p>
            <p className="text-[10px] text-neutral-500 tabular-nums truncate">
              {activeProducts.length} refs activas
            </p>
          </div>
        </div>

        <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-2.5 sm:p-3 flex items-center gap-3 min-w-0">
          <div className="h-9 w-9 sm:h-10 sm:w-10 rounded-xl bg-amber-50 dark:bg-amber-950/40 flex items-center justify-center shrink-0">
            <IllusAlerts className="h-6 w-6" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate">
              Alertas Stock Mín.
            </p>
            <div className="flex items-baseline justify-between gap-1.5">
              <p className="font-display text-base sm:text-lg font-bold tabular-nums text-red-600 dark:text-red-400">
                {criticalProducts.length}
              </p>
              {canAccessRoute(currentUser.role, store.businessMode, 'alerts') && (
                <button
                  type="button"
                  onClick={() => setCurrentRoute('alerts')}
                  className="text-[11px] font-bold text-violet-600 dark:text-violet-400 hover:underline inline-flex items-center gap-0.5 shrink-0 cursor-pointer"
                >
                  <span>Revisar</span>
                  <ArrowRight className="h-3 w-3" />
                </button>
              )}
            </div>
            <p className="text-[10px] text-neutral-500 tabular-nums truncate">
              {warningProducts.length} próximas al mín.
            </p>
          </div>
        </div>

        <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-2.5 sm:p-3 flex items-center gap-3 min-w-0">
          <div className="h-9 w-9 sm:h-10 sm:w-10 rounded-xl bg-violet-50 dark:bg-violet-950/40 flex items-center justify-center shrink-0">
            <IllusOrders className="h-6 w-6" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate">
              Órdenes Pendientes
            </p>
            <div className="flex items-baseline justify-between gap-1.5">
              <p className="font-display text-base sm:text-lg font-bold tabular-nums">
                {pendingOrders}
              </p>
              <button
                type="button"
                onClick={() => setCurrentRoute('orders')}
                className="text-[11px] font-bold text-violet-600 dark:text-violet-400 hover:underline inline-flex items-center gap-0.5 shrink-0 cursor-pointer"
              >
                <span>Ver</span>
                <ArrowRight className="h-3 w-3" />
              </button>
            </div>
            <p className="text-[10px] text-neutral-500 tabular-nums truncate">
              {store.orders.length} órdenes totales
            </p>
          </div>
        </div>
      </div>

      {/* 3. Sales Chart (Barras / Línea) + Compact Stock Semaphore Snapshot */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 lg:gap-3.5 items-stretch">
        <div className="lg:col-span-7 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-3 lg:p-3.5 min-w-0">
          <SalesBarChart sales={store.sales} compact />
        </div>

        <div className="lg:col-span-5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-3 lg:p-3.5 flex flex-col justify-between gap-2.5 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-neutral-700 dark:text-neutral-300">
              Semáforo Rápido de Existencias
            </span>
            {canAccessRoute(currentUser.role, store.businessMode, 'inventory') && (
              <button
                type="button"
                onClick={() => setCurrentRoute('inventory')}
                className="text-[11px] font-semibold text-violet-600 dark:text-violet-400 hover:underline cursor-pointer"
              >
                Ir a Kárdex →
              </button>
            )}
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div className="rounded-lg border border-emerald-200/80 dark:border-emerald-900/60 bg-emerald-50/50 dark:bg-emerald-950/20 px-2.5 py-2">
              <div className="flex items-center gap-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">Óptimo</span>
              </div>
              <p className="font-mono text-base font-bold tabular-nums text-emerald-700 dark:text-emerald-300 mt-0.5">
                {optimalProducts.length}
              </p>
            </div>

            <div className="rounded-lg border border-amber-200/80 dark:border-amber-900/60 bg-amber-50/50 dark:bg-amber-950/20 px-2.5 py-2">
              <div className="flex items-center gap-1 text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">Próximo</span>
              </div>
              <p className="font-mono text-base font-bold tabular-nums text-amber-700 dark:text-amber-300 mt-0.5">
                {warningProducts.length}
              </p>
            </div>

            <div className="rounded-lg border border-red-200/80 dark:border-red-900/60 bg-red-50/50 dark:bg-red-950/20 px-2.5 py-2">
              <div className="flex items-center gap-1 text-[11px] font-semibold text-red-700 dark:text-red-300">
                <XCircle className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">Crítico</span>
              </div>
              <p className="font-mono text-base font-bold tabular-nums text-red-700 dark:text-red-300 mt-0.5">
                {criticalProducts.length}
              </p>
            </div>
          </div>

          <div className="rounded-lg border border-neutral-200/80 dark:border-neutral-800 bg-neutral-50/70 dark:bg-neutral-950/60 px-2.5 py-2 flex items-center justify-between gap-2 text-xs">
            <div className="min-w-0">
              <p className="text-[11px] text-neutral-500 dark:text-neutral-400">Última factura emitida</p>
              <p className="font-semibold truncate text-neutral-900 dark:text-neutral-100">
                {recentSales[0]
                  ? `${recentSales[0].invoiceNumber} · ${recentSales[0].clientName}`
                  : 'Sin comprobantes aún'}
              </p>
            </div>
            {recentSales[0] && (
              <span className="font-mono font-bold tabular-nums text-violet-700 dark:text-violet-300 shrink-0">
                {formatCOP(recentSales[0].total)}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* 4. Bottom Tabbed Section (Tight Margins, Zero Overflow) */}
      <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-3 lg:p-3.5 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-neutral-200 dark:border-neutral-800">
          <div className="inline-flex flex-wrap rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-950 p-0.5">
            <button
              type="button"
              onClick={() => setPanelTab('charts')}
              className={`rounded-md px-2.5 py-1 text-xs font-semibold cursor-pointer transition-colors ${
                panelTab === 'charts'
                  ? 'bg-violet-600 text-white'
                  : 'text-neutral-600 dark:text-neutral-300 hover:text-violet-600'
              }`}
            >
              Distribución y Rotación
            </button>
            <button
              type="button"
              onClick={() => setPanelTab('activity')}
              className={`rounded-md px-2.5 py-1 text-xs font-semibold cursor-pointer transition-colors ${
                panelTab === 'activity'
                  ? 'bg-violet-600 text-white'
                  : 'text-neutral-600 dark:text-neutral-300 hover:text-violet-600'
              }`}
            >
              Últimas Ventas ({recentSales.length})
            </button>
            <button
              type="button"
              onClick={() => setPanelTab('roadmap')}
              className={`rounded-md px-2.5 py-1 text-xs font-semibold cursor-pointer transition-colors ${
                panelTab === 'roadmap'
                  ? 'bg-violet-600 text-white'
                  : 'text-neutral-600 dark:text-neutral-300 hover:text-violet-600'
              }`}
            >
              Próximos Módulos
            </button>
          </div>

          <span className="hidden sm:inline text-[11px] text-neutral-500 dark:text-neutral-400">
            Sincronización local en tiempo real
          </span>
        </div>

        {panelTab === 'charts' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 lg:gap-5 items-start">
            <div className="min-w-0">
              <InventoryDistributionChart products={store.products} compact />
            </div>
            <div className="min-w-0">
              <RotationAndStockChart products={store.products} kardex={store.kardex} compact />
            </div>
          </div>
        )}

        {panelTab === 'activity' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {recentSales.map((sale) => (
              <div
                key={sale.id}
                className="rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-50/70 dark:bg-neutral-950/60 px-3 py-2 flex items-center justify-between gap-3 text-xs"
              >
                <div className="min-w-0">
                  <p className="font-semibold truncate">
                    <span className="font-mono text-violet-700 dark:text-violet-300">
                      {sale.invoiceNumber}
                    </span>{' '}
                    · {sale.clientName}
                  </p>
                  <p className="text-[11px] text-neutral-500 truncate">
                    {formatDateTime(sale.date)} · <span className="capitalize">{sale.paymentMethod}</span>
                  </p>
                </div>
                <span className="font-mono font-bold tabular-nums shrink-0">
                  {formatCOP(sale.total)}
                </span>
              </div>
            ))}
          </div>
        )}

        {panelTab === 'roadmap' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {ROADMAP_MODULES.map((mod) => (
              <button
                key={mod.id}
                type="button"
                onClick={() => setSelectedRoadmap(mod)}
                className="text-left rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-50/70 dark:bg-neutral-950/60 hover:border-violet-500 p-2.5 space-y-1 cursor-pointer transition-colors"
              >
                <span className="inline-block rounded bg-violet-100 dark:bg-violet-950 px-1.5 py-0.5 font-mono text-[10px] font-bold text-violet-700 dark:text-violet-300">
                  {mod.targetVersion}
                </span>
                <p className="text-xs font-bold text-neutral-950 dark:text-white truncate">
                  {mod.title}
                </p>
                <p className="text-[11px] text-neutral-500 dark:text-neutral-400 line-clamp-2">
                  {mod.description}
                </p>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Roadmap Spec Modal */}
      {selectedRoadmap && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 space-y-4">
            <div className="flex items-start justify-between gap-4 pb-3 border-b border-neutral-200 dark:border-neutral-800">
              <div>
                <p className="font-mono text-xs font-bold text-violet-600 dark:text-violet-400">
                  Módulo Preparado · {selectedRoadmap.targetVersion}
                </p>
                <h4 className="font-display text-lg font-bold mt-0.5">{selectedRoadmap.title}</h4>
              </div>
              <button
                type="button"
                onClick={() => setSelectedRoadmap(null)}
                className="rounded-lg p-1 text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed">
              {selectedRoadmap.description}
            </p>
            <ul className="space-y-1.5 text-xs text-neutral-600 dark:text-neutral-400 list-disc pl-4">
              {selectedRoadmap.specs.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ul>
            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedRoadmap(null)}
                className="rounded-lg bg-violet-600 text-white px-4 py-2 text-xs font-semibold"
              >
                Cerrar ficha técnica
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
