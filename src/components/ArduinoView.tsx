import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Edit3,
  Lightbulb,
  MapPinOff,
  Power,
  Radio,
  Search,
  Terminal,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import { useStocky } from '../context/StockyContext';
import { Product, ProductLocation } from '../types';
import { DetailDrawer } from './DetailDrawer';
import { IllusArduino } from './IllustratedIcons';
import { Pagination } from './Pagination';
import {
  LocationPill,
  TABLE_BODY_ROW_CLASS,
  TABLE_CONTAINER_CLASS,
  TABLE_HEAD_ROW_CLASS,
} from './TableBadges';

const AISLES = ['P1', 'P2', 'P3'];
const SHELVES = ['E1', 'E2'];
const LEVELS = ['N3', 'N2', 'N1'];
const PAGE_SIZE = 7;

const Req = () => <span className="text-red-600 dark:text-red-400 font-bold ml-0.5">*</span>;

function hasAssignedLocation(p: Product): boolean {
  return Boolean(
    p.location &&
      p.location.aisle &&
      p.location.aisle !== 'SIN' &&
      p.location.shelf &&
      p.location.level
  );
}

export const ArduinoView: React.FC = () => {
  const {
    store,
    arduino,
    arduinoConnect,
    arduinoDisconnect,
    arduinoSwitchMode,
    arduinoLocateProduct,
    arduinoClearLeds,
    arduinoRunSweep,
    updateProductLocation,
    addToast,
  } = useStocky();

  const [search, setSearch] = useState('');
  const [onlyUnassigned, setOnlyUnassigned] = useState(false);
  const [page, setPage] = useState(1);
  const [rightTab, setRightTab] = useState<'map' | 'console'>('map');
  const [requestedQty, setRequestedQty] = useState<number>(1);

  // Edit coordinate modal
  const [editingLocProd, setEditingLocProd] = useState<Product | null>(null);
  const [locForm, setLocForm] = useState<ProductLocation>({
    aisle: 'P1',
    shelf: 'E1',
    level: 'N1',
    ledPin: 2,
    ledColor: 'orange',
  });

  // Quick assign modal when clicking an empty shelf cell
  const [emptyCellTarget, setEmptyCellTarget] = useState<{
    aisle: string;
    shelf: string;
    level: string;
  } | null>(null);
  const [assignProdId, setAssignProdId] = useState<string>('');
  const [detailProduct, setDetailProduct] = useState<Product | null>(null);

  const [customPort, setCustomPort] = useState(arduino.portOrIp);

  const unassignedCount = useMemo(
    () => store.products.filter((p) => p.active && !hasAssignedLocation(p)).length,
    [store.products]
  );

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return store.products.filter((p) => {
      if (!p.active) return false;
      const assigned = hasAssignedLocation(p);
      if (onlyUnassigned && assigned) return false;
      if (!q) return true;
      const coord = assigned
        ? `${p.location.aisle}-${p.location.shelf}-${p.location.level}`.toLowerCase()
        : 'sin ubicación';
      return (
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.barcode.includes(q) ||
        coord.includes(q)
      );
    });
  }, [store.products, search, onlyUnassigned]);

  const pagedProducts = filteredProducts.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const activeProduct = store.products.find((p) => p.id === arduino.activeProductId) ?? null;

  const locateWithResetQty = (prod: Product) => {
    setRequestedQty(1);
    arduinoLocateProduct(prod);
  };

  const handleNextProduct = () => {
    const pool = store.products.filter((p) => p.active && hasAssignedLocation(p));
    if (pool.length === 0) return;
    const currentIdx = pool.findIndex((p) => p.id === arduino.activeProductId);
    const nextProd = pool[(currentIdx + 1) % pool.length];
    locateWithResetQty(nextProd);
  };

  const openCoordModal = (p: Product) => {
    setEditingLocProd(p);
    setLocForm({
      aisle: hasAssignedLocation(p) ? p.location.aisle : 'P1',
      shelf: hasAssignedLocation(p) ? p.location.shelf : 'E1',
      level: hasAssignedLocation(p) ? p.location.level : 'N1',
      ledPin: p.location.ledPin || 2,
      ledColor: p.location.ledColor || 'orange',
    });
  };

  const handleSaveCoord = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingLocProd) return;
    updateProductLocation(editingLocProd.id, locForm);
    setEditingLocProd(null);
  };

  const handleUnassignCoord = () => {
    if (!editingLocProd) return;
    updateProductLocation(editingLocProd.id, {
      ...editingLocProd.location,
      aisle: 'SIN',
      shelf: '',
      level: '',
    });
    setEditingLocProd(null);
  };

  const confirmPicking = () => {
    if (!activeProduct) return;
    const qtyPicked = Math.min(Math.max(1, requestedQty), Math.max(1, activeProduct.stock));
    addToast({
      type: 'success',
      title: `Picking confirmado: ${activeProduct.sku}`,
      description: `${qtyPicked} ${activeProduct.unit} recogida(s) de ${arduino.activeCoordCode}. LED apagado.`,
    });
    arduinoClearLeds();
  };

  const openEmptyCellAssign = (aisle: string, shelf: string, level: string) => {
    const candidate =
      store.products.find((p) => p.active && !hasAssignedLocation(p)) ??
      store.products.find((p) => p.active);
    setAssignProdId(candidate?.id ?? '');
    setEmptyCellTarget({ aisle, shelf, level });
  };

  const handleAssignCellProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!emptyCellTarget || !assignProdId) return;
    const target = store.products.find((p) => p.id === assignProdId);
    if (!target) return;
    const nextLoc: ProductLocation = {
      aisle: emptyCellTarget.aisle,
      shelf: emptyCellTarget.shelf,
      level: emptyCellTarget.level,
      ledPin: target.location.ledPin || 2,
      ledColor: target.location.ledColor || 'orange',
    };
    updateProductLocation(target.id, nextLoc);
    setEmptyCellTarget(null);
  };

  return (
    <div className="space-y-4">
      {/* Compact Single-Line Hardware Controller Bar on Desktop, Clean Wrap on Mobile/Tablet */}
      <div className="rounded-xl border border-violet-200/80 dark:border-violet-900/50 bg-white dark:bg-neutral-900 px-4 py-3 flex flex-col xl:flex-row xl:flex-nowrap xl:items-center justify-between gap-2.5 xl:overflow-x-auto">
        <div className="flex items-center gap-2.5 shrink-0">
          <div className="h-9 w-9 rounded-lg bg-violet-50 dark:bg-violet-950/40 flex items-center justify-center shrink-0">
            <IllusArduino className="h-6 w-6" />
          </div>
          <div className="whitespace-nowrap">
            <div className="flex items-center gap-2">
              <h2 className="font-display font-bold text-sm">Picking Arduino</h2>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold ${
                  arduino.connected
                    ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                    : 'bg-red-50 text-red-700 dark:bg-red-950/50 dark:text-red-300'
                }`}
              >
                {arduino.connected ? (
                  <Wifi className="h-3 w-3" />
                ) : (
                  <WifiOff className="h-3 w-3" />
                )}
                {arduino.connected ? 'En línea' : 'Desconectado'}
              </span>
            </div>
            <p className="text-[10px] text-neutral-500 font-mono">
              {arduino.mode === 'UART' ? `${arduino.baudRate} bps` : 'TCP 8080'}
            </p>
          </div>
        </div>

        {/* Single Horizontal Line Controls on Desktop */}
        <div className="flex flex-wrap lg:flex-nowrap items-center gap-1.5 shrink-0">
          <div className="inline-flex rounded-lg border border-neutral-200 dark:border-neutral-800 p-0.5 bg-neutral-50 dark:bg-neutral-950 shrink-0">
            <button
              type="button"
              onClick={() => {
                setCustomPort('COM3 (USB-CH340)');
                arduinoSwitchMode('UART', 'COM3 (USB-CH340)');
              }}
              className={`rounded-md px-2.5 py-1 text-xs font-semibold whitespace-nowrap shrink-0 ${
                arduino.mode === 'UART' ? 'bg-violet-600 text-white' : 'text-neutral-600 dark:text-neutral-300'
              }`}
            >
              Serial UART
            </button>
            <button
              type="button"
              onClick={() => {
                setCustomPort('192.168.1.45:8080');
                arduinoSwitchMode('LAN', '192.168.1.45:8080');
              }}
              className={`rounded-md px-2.5 py-1 text-xs font-semibold whitespace-nowrap shrink-0 ${
                arduino.mode === 'LAN' ? 'bg-violet-600 text-white' : 'text-neutral-600 dark:text-neutral-300'
              }`}
            >
              Red LAN
            </button>
          </div>

          <input
            type="text"
            value={customPort}
            onChange={(e) => setCustomPort(e.target.value)}
            onBlur={() => arduinoSwitchMode(arduino.mode, customPort)}
            className="w-36 shrink-0 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-950 px-2.5 py-1.5 text-xs font-mono focus:border-violet-600 focus:outline-none"
            aria-label="Puerto COM o dirección IP Arduino"
          />

          <button
            type="button"
            onClick={arduinoRunSweep}
            className="inline-flex items-center gap-1 rounded-lg border border-violet-200 dark:border-violet-800 bg-violet-50/70 dark:bg-violet-950/40 px-2.5 py-1.5 text-xs font-semibold text-violet-700 dark:text-violet-300 hover:bg-violet-100 whitespace-nowrap shrink-0"
          >
            <Radio className="h-3.5 w-3.5" />
            <span>Test LEDs</span>
          </button>

          <button
            type="button"
            onClick={arduinoClearLeds}
            className="rounded-lg border border-neutral-200 dark:border-neutral-800 px-2.5 py-1.5 text-xs font-semibold hover:border-violet-500 whitespace-nowrap shrink-0"
          >
            Apagar LEDs
          </button>

          <button
            type="button"
            onClick={arduino.connected ? arduinoDisconnect : arduinoConnect}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-white whitespace-nowrap shrink-0 ${
              arduino.connected
                ? 'bg-violet-700 hover:bg-violet-800'
                : 'bg-emerald-600 hover:bg-emerald-700'
            }`}
          >
            <Power className="h-3.5 w-3.5" />
            <span>{arduino.connected ? 'Desconectar' : 'Conectar'}</span>
          </button>
        </div>
      </div>

      {/* Enriched Active Picking Banner */}
      {activeProduct && (
        <div className="rounded-xl border border-violet-500 bg-gradient-to-r from-violet-50 via-purple-50/70 to-white dark:from-violet-950/40 dark:via-purple-950/25 dark:to-neutral-900 p-3.5 sm:p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="h-9 w-9 rounded-lg bg-violet-600 text-white flex items-center justify-center shrink-0">
              <Lightbulb className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-bold text-violet-700 dark:text-violet-300">
                GUÍA LED ACTIVA · ESTANTE {arduino.activeCoordCode} · PIN GPIO {arduino.activeLedPin}
              </p>
              <p className="text-sm font-bold text-neutral-950 dark:text-white truncate">
                {activeProduct.name}{' '}
                <span className="font-mono text-xs text-violet-700 dark:text-violet-300">
                  ({activeProduct.sku})
                </span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div className="inline-flex items-center gap-2 rounded-lg border border-violet-200 dark:border-violet-800 bg-white dark:bg-neutral-900 px-2.5 py-1 text-xs">
              <span className="text-neutral-500 font-medium">Solicitada:</span>
              <input
                type="number"
                min={1}
                max={Math.max(1, activeProduct.stock)}
                value={requestedQty}
                onChange={(e) => setRequestedQty(Math.max(1, Number(e.target.value) || 1))}
                className="w-12 rounded border border-violet-300 dark:border-violet-700 bg-violet-50/50 dark:bg-neutral-950 px-1.5 py-0.5 text-center font-mono font-bold tabular-nums text-xs"
                aria-label="Cantidad solicitada para picking"
              />
              <span className="text-neutral-400">/</span>
              <span className="font-mono font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                Disp: {activeProduct.stock}
              </span>
            </div>

            <button
              type="button"
              onClick={handleNextProduct}
              className="inline-flex items-center gap-1.5 rounded-lg border border-violet-300 dark:border-violet-700 bg-white dark:bg-neutral-900 hover:bg-violet-50 dark:hover:bg-violet-950 px-3 py-2 text-xs font-semibold text-violet-700 dark:text-violet-300 whitespace-nowrap"
            >
              <span>Siguiente producto</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={confirmPicking}
              className="inline-flex items-center gap-1.5 rounded-lg bg-violet-600 hover:bg-violet-700 px-3.5 py-2 text-xs font-bold text-white whitespace-nowrap"
            >
              <CheckCircle2 className="h-4 w-4" />
              <span>Confirmar Picking</span>
            </button>
          </div>
        </div>
      )}

      {/* Split Layout: Left 7-Row Table / Right Realistic Interactive Shelf Map & UART Console */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-5 items-start">
        <section className="lg:col-span-6 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4 space-y-3">
          {/* Search + Quick Unassigned Filter */}
          <div className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1">
              <Search className="h-4 w-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Buscar artículo, SKU o coordenada..."
                className="w-full rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-950 pl-9 pr-3 py-1.5 text-xs focus:border-violet-600 focus:outline-none"
              />
            </div>

            <button
              type="button"
              onClick={() => {
                setOnlyUnassigned((v) => !v);
                setPage(1);
              }}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                onlyUnassigned
                  ? 'border-violet-600 bg-violet-600 text-white'
                  : 'border-violet-200 dark:border-violet-800 bg-violet-50/70 dark:bg-violet-950/30 text-violet-700 dark:text-violet-300 hover:bg-violet-100'
              }`}
            >
              <MapPinOff className="h-3.5 w-3.5" />
              <span>Sin ubicación asignada ({unassignedCount})</span>
            </button>
          </div>

          <div className={`hidden lg:block ${TABLE_CONTAINER_CLASS}`}>
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className={TABLE_HEAD_ROW_CLASS}>
                  <th className="py-2.5 px-3">Ubicación / Pin</th>
                  <th className="py-2.5 px-3">Artículo</th>
                  <th className="py-2.5 px-3 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200/80 dark:divide-neutral-800">
                {pagedProducts.length === 0 ? (
                  <tr>
                    <td colSpan={3} className="py-8 text-center text-xs text-neutral-500">
                      {onlyUnassigned
                        ? 'Todos los productos activos tienen ubicación asignada.'
                        : 'No hay productos que coincidan con la búsqueda.'}
                    </td>
                  </tr>
                ) : (
                  pagedProducts.map((prod) => {
                    const assigned = hasAssignedLocation(prod);
                    const coord = assigned
                      ? `${prod.location.aisle}-${prod.location.shelf}-${prod.location.level}`
                      : 'Sin ubicar';
                    const isLit = arduino.activeProductId === prod.id;
                    return (
                      <tr key={prod.id} className={TABLE_BODY_ROW_CLASS}>
                        <td className="py-2 px-3 whitespace-nowrap">
                          {assigned ? (
                            <div className="flex items-center gap-1.5">
                              <LocationPill
                                coord={coord}
                                onClick={() => locateWithResetQty(prod)}
                              />
                              <span className="font-mono text-[10px] text-neutral-500">
                                P{prod.location.ledPin}
                              </span>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => openCoordModal(prod)}
                              className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[10px] font-bold text-amber-800 hover:bg-amber-100"
                            >
                              Sin asignar
                            </button>
                          )}
                        </td>
                        <td className="py-2 px-3">
                          <p className="font-semibold text-neutral-950 dark:text-white truncate max-w-[185px]">
                            {prod.name}
                          </p>
                          <p className="font-mono text-[10px] text-neutral-500">
                            {prod.sku} · Stock: {prod.stock}
                          </p>
                        </td>
                        <td className="py-2 px-3 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => openCoordModal(prod)}
                              className="rounded-lg border border-violet-200 dark:border-violet-800 p-1.5 text-violet-600 dark:text-violet-400 hover:bg-violet-50 dark:hover:bg-violet-950"
                              title="Editar coordenada"
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={!assigned}
                              onClick={() => locateWithResetQty(prod)}
                              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors disabled:opacity-40 ${
                                isLit
                                  ? 'bg-violet-600 text-white shadow-xs'
                                  : 'bg-violet-100 dark:bg-violet-950/60 text-violet-700 dark:text-violet-300 border border-violet-300 dark:border-violet-800 hover:bg-violet-600 hover:text-white'
                              }`}
                            >
                              <Lightbulb className="h-3 w-3" />
                              <span>{isLit ? 'Activo' : 'LED'}</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Tablet & Mobile Picking Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 lg:hidden">
            {pagedProducts.length === 0 ? (
              <div className="sm:col-span-2 rounded-xl border border-neutral-200 dark:border-neutral-800 p-6 text-center text-xs text-neutral-500">
                {onlyUnassigned
                  ? 'Todos los productos activos tienen ubicación asignada.'
                  : 'No hay productos que coincidan con la búsqueda.'}
              </div>
            ) : (
              pagedProducts.map((prod) => {
                const assigned = hasAssignedLocation(prod);
                const coord = assigned
                  ? `${prod.location.aisle}-${prod.location.shelf}-${prod.location.level}`
                  : 'Sin ubicar';
                const isLit = arduino.activeProductId === prod.id;
                return (
                  <div
                    key={prod.id}
                    onClick={() => setDetailProduct(prod)}
                    className={`rounded-xl border p-3.5 space-y-2.5 cursor-pointer transition-colors ${
                      isLit
                        ? 'border-violet-600 bg-violet-50/70 dark:bg-violet-950/30'
                        : 'border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 hover:border-violet-400'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-bold text-violet-700 dark:text-violet-300 truncate">
                        {prod.sku}
                      </span>
                      <div onClick={(e) => e.stopPropagation()} className="shrink-0">
                        {assigned ? (
                          <LocationPill coord={coord} onClick={() => locateWithResetQty(prod)} />
                        ) : (
                          <button
                            type="button"
                            onClick={() => openCoordModal(prod)}
                            className="inline-flex items-center rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-800"
                          >
                            Sin asignar
                          </button>
                        )}
                      </div>
                    </div>
                    <p className="font-semibold text-sm text-neutral-950 dark:text-white truncate">
                      {prod.name}
                    </p>
                    <div
                      className="flex items-center justify-between gap-2 pt-1 border-t border-neutral-100 dark:border-neutral-800"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <span className="font-mono text-[11px] text-neutral-500 tabular-nums">
                        Stock: {prod.stock}
                      </span>
                      <button
                        type="button"
                        disabled={!assigned}
                        onClick={() => locateWithResetQty(prod)}
                        className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors disabled:opacity-40 ${
                          isLit
                            ? 'bg-violet-600 text-white'
                            : 'bg-violet-100 dark:bg-violet-950/60 text-violet-700 dark:text-violet-300 border border-violet-300 dark:border-violet-800'
                        }`}
                      >
                        <Lightbulb className="h-3 w-3" />
                        <span>{isLit ? 'Activo' : 'LED'}</span>
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <Pagination
            page={page}
            pageSize={PAGE_SIZE}
            totalItems={filteredProducts.length}
            onPageChange={setPage}
          />
        </section>

        {/* Right: Realistic Interactive Shelf Map (Shelves side-by-side, Levels N3/N2/N1 stacked vertically) */}
        <section className="lg:col-span-6 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4 space-y-3.5">
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-neutral-200 dark:border-neutral-800">
            <div className="inline-flex rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-950 p-0.5">
              <button
                type="button"
                onClick={() => setRightTab('map')}
                className={`rounded-md px-3 py-1 text-xs font-semibold ${
                  rightTab === 'map'
                    ? 'bg-violet-600 text-white'
                    : 'text-neutral-600 dark:text-neutral-300'
                }`}
              >
                Mapa de Estantería
              </button>
              <button
                type="button"
                onClick={() => setRightTab('console')}
                className={`rounded-md px-3 py-1 text-xs font-semibold inline-flex items-center gap-1 ${
                  rightTab === 'console'
                    ? 'bg-violet-600 text-white'
                    : 'text-neutral-600 dark:text-neutral-300'
                }`}
              >
                <Terminal className="h-3 w-3" />
                <span>Monitor {arduino.mode} ({arduino.logs.length})</span>
              </button>
            </div>
            <span className="text-[11px] text-neutral-500">
              Clic en celda para encender LED o asignar
            </span>
          </div>

          {rightTab === 'map' ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
              {AISLES.map((aisle) => (
                <div
                  key={aisle}
                  className="rounded-xl border border-violet-200/80 dark:border-violet-900/60 bg-violet-50/35 dark:bg-neutral-950 p-2.5 space-y-2"
                >
                  <div className="rounded-lg bg-violet-600 text-white py-1 text-center font-mono text-xs font-bold tracking-wide">
                    PASILLO {aisle}
                  </div>

                  {/* Shelves E1 and E2 Side by Side */}
                  <div className="grid grid-cols-2 gap-2">
                    {SHELVES.map((shelf) => (
                      <div key={shelf} className="space-y-1.5">
                        <p className="font-mono text-[10px] font-bold text-center text-violet-700 dark:text-violet-300">
                          Estante {shelf}
                        </p>

                        {/* Levels stacked vertically like a real shelf: N3 top, N2 mid, N1 bottom */}
                        <div className="flex flex-col gap-1.5">
                          {LEVELS.map((level) => {
                            const coord = `${aisle}-${shelf}-${level}`;
                            const cellProduct = store.products.find(
                              (p) =>
                                p.active &&
                                p.location.aisle === aisle &&
                                p.location.shelf === shelf &&
                                p.location.level === level
                            );
                            const isLit =
                              arduino.connected &&
                              (arduino.sweepActive || arduino.activeCoordCode === coord);

                            return (
                              <button
                                key={coord}
                                type="button"
                                onClick={() => {
                                  if (cellProduct) locateWithResetQty(cellProduct);
                                  else openEmptyCellAssign(aisle, shelf, level);
                                }}
                                title={
                                  cellProduct
                                    ? `${coord}: ${cellProduct.name} (Stock ${cellProduct.stock})`
                                    : `${coord}: Espacio libre — clic para asignar producto`
                                }
                                className={`rounded-lg border px-2 py-2.5 text-center transition-all ${
                                  isLit
                                    ? 'border-violet-700 bg-violet-600 text-white shadow-md scale-[1.02]'
                                    : cellProduct
                                    ? 'border-violet-200 dark:border-violet-800/80 bg-white dark:bg-neutral-900 hover:border-violet-500 hover:bg-violet-50 dark:hover:bg-violet-950/40'
                                    : 'border-dashed border-neutral-300 dark:border-neutral-700 bg-neutral-100/60 dark:bg-neutral-900/40 text-neutral-400 hover:border-violet-400 hover:text-violet-600'
                                }`}
                              >
                                <div className="flex items-center justify-between text-[9px] font-mono font-bold px-0.5">
                                  <span>{level}</span>
                                  {cellProduct && (
                                    <span
                                      className={
                                        isLit
                                          ? 'text-violet-100'
                                          : 'text-violet-600 dark:text-violet-400'
                                      }
                                    >
                                      {cellProduct.sku.split('-')[1] ?? cellProduct.sku}
                                    </span>
                                  )}
                                </div>
                                <span className="block text-[10px] font-semibold truncate mt-0.5">
                                  {cellProduct ? cellProduct.name : 'Libre +'}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-xl bg-neutral-950 text-neutral-100 p-3.5 font-mono text-xs space-y-1.5 max-h-80 overflow-y-auto">
              {arduino.logs.map((log) => (
                <div key={log.id} className="flex items-start gap-2">
                  <span className="text-neutral-500 shrink-0">
                    {new Date(log.timestamp).toLocaleTimeString('es-CO')}
                  </span>
                  <span
                    className={`font-bold shrink-0 ${
                      log.direction === 'TX'
                        ? 'text-violet-400'
                        : log.direction === 'RX'
                        ? 'text-emerald-400'
                        : 'text-amber-400'
                    }`}
                  >
                    [{log.direction}]
                  </span>
                  <span className="break-all">{log.payload}</span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Modal: Quick Assign Product to Empty Map Cell */}
      {emptyCellTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-5 space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-neutral-200 dark:border-neutral-800">
              <div>
                <h3 className="font-display font-bold text-base">
                  Asignar Producto a Celda {emptyCellTarget.aisle}-{emptyCellTarget.shelf}-
                  {emptyCellTarget.level}
                </h3>
                <p className="text-xs text-neutral-500">
                  Selecciona un artículo para ubicarlo en este espacio de estantería.
                </p>
              </div>
              <button type="button" onClick={() => setEmptyCellTarget(null)}>
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleAssignCellProduct} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Producto <Req />
                </label>
                <select
                  value={assignProdId}
                  onChange={(e) => setAssignProdId(e.target.value)}
                  className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-950 px-3 py-2 text-sm"
                >
                  {store.products
                    .filter((p) => p.active)
                    .map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.sku} · {p.name} (
                        {hasAssignedLocation(p)
                          ? `${p.location.aisle}-${p.location.shelf}-${p.location.level}`
                          : 'Sin ubicar'}
                        )
                      </option>
                    ))}
                </select>
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEmptyCellTarget(null)}
                  className="rounded-lg border border-neutral-300 dark:border-neutral-700 px-3.5 py-2 text-xs font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-violet-600 hover:bg-violet-700 px-4 py-2 text-xs font-semibold text-white"
                >
                  Asignar a Celda
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Edit Coordinates */}
      {editingLocProd && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-neutral-200 dark:border-neutral-800">
              <div>
                <h3 className="font-display font-bold text-base">Asignar Coordenada Física</h3>
                <p className="text-xs text-neutral-500 truncate">{editingLocProd.name}</p>
              </div>
              <button type="button" onClick={() => setEditingLocProd(null)}>
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveCoord} className="space-y-3.5">
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Pasillo <Req />
                  </label>
                  <select
                    value={locForm.aisle}
                    onChange={(e) => setLocForm((f) => ({ ...f, aisle: e.target.value }))}
                    className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-950 px-3 py-2 text-sm font-mono"
                  >
                    {AISLES.map((a) => (
                      <option key={a} value={a}>
                        {a}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Estante <Req />
                  </label>
                  <select
                    value={locForm.shelf}
                    onChange={(e) => setLocForm((f) => ({ ...f, shelf: e.target.value }))}
                    className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-950 px-3 py-2 text-sm font-mono"
                  >
                    {SHELVES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Nivel <Req />
                  </label>
                  <select
                    value={locForm.level}
                    onChange={(e) => setLocForm((f) => ({ ...f, level: e.target.value }))}
                    className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-950 px-3 py-2 text-sm font-mono"
                  >
                    {['N1', 'N2', 'N3'].map((l) => (
                      <option key={l} value={l}>
                        {l}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Pin GPIO Arduino <Req />
                  </label>
                  <input
                    required
                    type="number"
                    min={2}
                    max={53}
                    value={locForm.ledPin}
                    onChange={(e) =>
                      setLocForm((f) => ({ ...f, ledPin: Number(e.target.value) || 2 }))
                    }
                    className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-950 px-3 py-2 text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Color LED Guía</label>
                  <select
                    value={locForm.ledColor}
                    onChange={(e) =>
                      setLocForm((f) => ({
                        ...f,
                        ledColor: e.target.value as ProductLocation['ledColor'],
                      }))
                    }
                    className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-950 px-3 py-2 text-sm"
                  >
                    <option value="orange">Morado / Estándar</option>
                    <option value="green">Verde</option>
                    <option value="blue">Azul</option>
                    <option value="red">Rojo Prioritario</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 pt-2">
                <button
                  type="button"
                  onClick={handleUnassignCoord}
                  className="text-xs font-semibold text-amber-700 dark:text-amber-400 hover:underline"
                >
                  Dejar sin ubicación
                </button>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingLocProd(null)}
                    className="rounded-lg border border-neutral-300 dark:border-neutral-700 px-3.5 py-2 text-xs font-semibold"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="rounded-lg bg-violet-600 hover:bg-violet-700 px-4 py-2 text-xs font-semibold text-white"
                  >
                    Guardar Coordenada
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Slide-over Picking Detail Drawer */}
      <DetailDrawer
        open={!!detailProduct}
        onClose={() => setDetailProduct(null)}
        title={detailProduct?.name ?? ''}
        subtitle={
          detailProduct ? `SKU ${detailProduct.sku} · Stock ${detailProduct.stock} ${detailProduct.unit}` : ''
        }
        icon={<IllusArduino className="h-6 w-6" />}
        footer={
          detailProduct && (
            <>
              <button
                type="button"
                onClick={() => {
                  const target = detailProduct;
                  setDetailProduct(null);
                  openCoordModal(target);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-300 dark:border-neutral-700 px-3 py-1.5 text-xs font-semibold"
              >
                <Edit3 className="h-3.5 w-3.5" />
                <span>Editar Coordenada</span>
              </button>
              <button
                type="button"
                disabled={!hasAssignedLocation(detailProduct)}
                onClick={() => {
                  locateWithResetQty(detailProduct);
                  setDetailProduct(null);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-violet-600 disabled:opacity-40 text-white px-3.5 py-1.5 text-xs font-semibold"
              >
                <Lightbulb className="h-3.5 w-3.5" />
                <span>Encender LED</span>
              </button>
            </>
          )
        }
      >
        {detailProduct && (
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-2.5">
              <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 p-3">
                <p className="text-[11px] text-neutral-500">Ubicación</p>
                <p className="font-mono text-sm font-bold text-violet-700 dark:text-violet-300 mt-0.5">
                  {hasAssignedLocation(detailProduct)
                    ? `${detailProduct.location.aisle}-${detailProduct.location.shelf}-${detailProduct.location.level}`
                    : 'Sin ubicar'}
                </p>
              </div>
              <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 p-3">
                <p className="text-[11px] text-neutral-500">Pin GPIO</p>
                <p className="font-mono text-sm font-bold mt-0.5">
                  Pin {detailProduct.location.ledPin}
                </p>
              </div>
              <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 p-3">
                <p className="text-[11px] text-neutral-500">Stock</p>
                <p className="font-mono text-sm font-bold tabular-nums mt-0.5">
                  {detailProduct.stock}
                </p>
              </div>
            </div>
          </div>
        )}
      </DetailDrawer>
    </div>
  );
};
