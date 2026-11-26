import React, { useMemo, useState } from 'react';
import { KardexEntry, Product, Sale } from '../types';
import { formatCOP, formatDateTime } from '../utils/exportUtils';

const MULTI_PALETTE = [
  { hex: '#7C3AED', name: 'Morado' },
  { hex: '#2563EB', name: 'Azul' },
  { hex: '#10B981', name: 'Esmeralda' },
  { hex: '#F59E0B', name: 'Ámbar' },
  { hex: '#F43F5E', name: 'Coral' },
];

interface SalesBarChartProps {
  sales: Sale[];
  compact?: boolean;
}

export const SalesBarChart: React.FC<SalesBarChartProps> = ({ sales, compact = false }) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [chartType, setChartType] = useState<'bar' | 'line'>('bar');

  const data = useMemo(() => {
    return [...sales]
      .filter((s) => s.status !== 'anulada')
      .slice(0, 7)
      .reverse();
  }, [sales]);

  const maxVal = Math.max(10000, ...data.map((d) => d.total));

  // SVG line chart coordinates
  const linePoints = useMemo(() => {
    if (data.length === 0) return [];
    const width = 360;
    const height = 150;
    const padX = 28;
    const topPad = 18;
    const bottomY = 126;
    const spanX = data.length > 1 ? (width - padX * 2) / (data.length - 1) : 0;
    return data.map((d, idx) => {
      const x = data.length === 1 ? width / 2 : padX + idx * spanX;
      const y = bottomY - (d.total / maxVal) * (bottomY - topPad);
      return { x, y, sale: d, color: MULTI_PALETTE[idx % MULTI_PALETTE.length].hex };
    });
  }, [data, maxVal]);

  const polylineStr = linePoints.map((p) => `${p.x},${p.y}`).join(' ');
  const areaStr =
    linePoints.length > 0
      ? `${linePoints[0].x},126 ${polylineStr} ${linePoints[linePoints.length - 1].x},126`
      : '';

  return (
    <div className={`${compact ? 'space-y-2' : 'space-y-3'} relative`}>
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="font-semibold text-neutral-700 dark:text-neutral-300">
          Ventas recientes ({data.length})
        </span>

        <div className="inline-flex rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-950 p-0.5">
          <button
            type="button"
            onClick={() => setChartType('bar')}
            className={`rounded-md px-2.5 py-0.5 text-[11px] font-semibold cursor-pointer transition-colors ${
              chartType === 'bar' ? 'bg-violet-600 text-white' : 'text-neutral-500'
            }`}
          >
            Barras
          </button>
          <button
            type="button"
            onClick={() => setChartType('line')}
            className={`rounded-md px-2.5 py-0.5 text-[11px] font-semibold cursor-pointer transition-colors ${
              chartType === 'line' ? 'bg-violet-600 text-white' : 'text-neutral-500'
            }`}
          >
            Línea
          </button>
        </div>
      </div>

      <div
        className={`relative w-full ${
          compact ? 'h-44 lg:h-[11.5rem] p-3.5' : 'h-64 sm:h-72 p-4 sm:p-5'
        } rounded-xl border border-neutral-200/80 dark:border-neutral-800 bg-neutral-50/70 dark:bg-neutral-950/60 flex flex-col justify-end`}
      >
        {/* Interactive Floating Tooltip */}
        {hoveredIdx !== null && data[hoveredIdx] && (
          <div className="pointer-events-none absolute top-2.5 right-2.5 z-10 rounded-lg border border-violet-200 dark:border-violet-800 bg-white/95 dark:bg-neutral-900/95 px-2.5 py-1.5 shadow-md text-[11px]">
            <p className="font-mono font-bold text-violet-700 dark:text-violet-300">
              {data[hoveredIdx].invoiceNumber} · {formatCOP(data[hoveredIdx].total)}
            </p>
            <p className="text-neutral-500 dark:text-neutral-400 truncate max-w-[190px]">
              {data[hoveredIdx].clientName} · {data[hoveredIdx].paymentMethod}
            </p>
          </div>
        )}

        {data.length === 0 ? (
          <div className="w-full h-full flex items-center justify-center text-xs text-neutral-400">
            Sin ventas registradas aún
          </div>
        ) : chartType === 'bar' ? (
          <div className="w-full h-full flex items-end gap-2.5 pt-4">
            {data.map((s, idx) => {
              const pct = Math.max(12, Math.round((s.total / maxVal) * 100));
              const isHovered = hoveredIdx === idx;
              const color = MULTI_PALETTE[idx % MULTI_PALETTE.length].hex;
              return (
                <div
                  key={s.id}
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                  className="flex-1 h-full flex flex-col items-center justify-end gap-1.5 cursor-pointer"
                >
                  <div className="w-full flex-1 flex items-end justify-center">
                    <div
                      className={`w-full ${
                        compact ? 'max-w-[44px]' : 'max-w-[54px]'
                      } rounded-t-lg transition-all duration-150`}
                      style={{
                        height: `${pct}%`,
                        backgroundColor: color,
                        opacity: hoveredIdx === null || isHovered ? 1 : 0.45,
                        transform: isHovered ? 'translateY(-2px)' : 'none',
                      }}
                    />
                  </div>
                  <span className="font-mono text-[10px] text-neutral-500 dark:text-neutral-400 truncate max-w-full">
                    #{s.invoiceNumber.slice(-3)}
                  </span>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="w-full h-full flex flex-col justify-between pt-2">
            <svg viewBox="0 0 360 150" className="w-full h-full overflow-visible">
              <defs>
                <linearGradient id="stockyLineArea" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#7C3AED" stopOpacity="0.3" />
                  <stop offset="100%" stopColor="#2563EB" stopOpacity="0.03" />
                </linearGradient>
              </defs>
              {/* Grid lines */}
              {[30, 62, 94, 126].map((gy) => (
                <line
                  key={gy}
                  x1="14"
                  y1={gy}
                  x2="346"
                  y2={gy}
                  stroke="currentColor"
                  className="text-neutral-200 dark:text-neutral-800"
                  strokeDasharray="3 3"
                  strokeWidth="1"
                />
              ))}
              {areaStr && <polygon points={areaStr} fill="url(#stockyLineArea)" />}
              {polylineStr && (
                <polyline
                  fill="none"
                  stroke="#7C3AED"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  points={polylineStr}
                />
              )}
              {linePoints.map((pt, idx) => {
                const isHovered = hoveredIdx === idx;
                return (
                  <g
                    key={pt.sale.id}
                    onMouseEnter={() => setHoveredIdx(idx)}
                    onMouseLeave={() => setHoveredIdx(null)}
                    className="cursor-pointer"
                  >
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={isHovered ? 6.5 : 4.8}
                      fill={pt.color}
                      stroke="#ffffff"
                      strokeWidth="2"
                    />
                    <text
                      x={pt.x}
                      y={144}
                      textAnchor="middle"
                      className="fill-neutral-500 font-mono text-[9px]"
                    >
                      #{pt.sale.invoiceNumber.slice(-3)}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        )}
      </div>
    </div>
  );
};

interface InventoryDistributionChartProps {
  products: Product[];
  compact?: boolean;
}

export const InventoryDistributionChart: React.FC<InventoryDistributionChartProps> = ({
  products,
  compact = false,
}) => {
  const [activeCat, setActiveCat] = useState<string | null>(null);

  const summary = useMemo(() => {
    const active = products.filter((p) => p.active);
    const map = new Map<string, { category: string; units: number; value: number }>();
    active.forEach((p) => {
      const prev = map.get(p.category) ?? { category: p.category, units: 0, value: 0 };
      map.set(p.category, {
        category: p.category,
        units: prev.units + p.stock,
        value: prev.value + p.salePrice * p.stock,
      });
    });
    const rows = Array.from(map.values()).sort((a, b) => b.units - a.units);
    const totalUnits = rows.reduce((a, b) => a + b.units, 0);
    const totalValue = rows.reduce((a, b) => a + b.value, 0);
    return { rows, totalUnits, totalValue };
  }, [products]);

  const activeRow = summary.rows.find((r) => r.category === activeCat) ?? null;

  // Build SVG Donut segments with larger diameter and thicker ring
  const donutSegments = useMemo(() => {
    const r = 49;
    const c = 2 * Math.PI * r;
    let offset = 0;
    return summary.rows.map((row, idx) => {
      const ratio = summary.totalUnits > 0 ? row.units / summary.totalUnits : 0;
      const dash = ratio * c;
      const seg = {
        ...row,
        color: MULTI_PALETTE[idx % MULTI_PALETTE.length].hex,
        dashArray: `${dash} ${c - dash}`,
        dashOffset: -offset,
        pct: Math.round(ratio * 100),
      };
      offset += dash;
      return seg;
    });
  }, [summary]);

  return (
    <div className={`min-w-0 w-full overflow-hidden ${compact ? 'space-y-2' : 'space-y-3'}`}>
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="font-semibold text-neutral-700 dark:text-neutral-300 truncate">
          Distribución de inventario por categoría
        </span>
        <span className="font-mono font-bold tabular-nums text-violet-600 dark:text-violet-400 shrink-0 whitespace-nowrap">
          {summary.totalUnits} uds
        </span>
      </div>

      <div
        className={`rounded-xl border border-neutral-200/80 dark:border-neutral-800 bg-neutral-50/70 dark:bg-neutral-950/60 ${
          compact ? 'p-3.5 gap-4' : 'p-5 gap-6'
        } flex flex-col sm:flex-row items-center min-w-0 overflow-hidden`}
      >
        {/* Interactive Multicolor Donut */}
        <div
          className={`relative ${
            compact ? 'h-32 w-32 lg:h-36 lg:w-36' : 'h-44 w-44 sm:h-48 sm:w-48'
          } shrink-0 flex items-center justify-center`}
        >
          <svg
            viewBox="0 0 140 140"
            className={`${
              compact ? 'h-32 w-32 lg:h-36 lg:w-36' : 'h-44 w-44 sm:h-48 sm:w-48'
            } -rotate-90`}
          >
            <circle
              cx="70"
              cy="70"
              r="49"
              fill="none"
              stroke="currentColor"
              strokeWidth="22"
              className="text-neutral-200 dark:text-neutral-800"
            />
            {donutSegments.map((seg) => {
              const isHighlighted = activeCat === null || activeCat === seg.category;
              return (
                <circle
                  key={seg.category}
                  cx="70"
                  cy="70"
                  r="49"
                  fill="none"
                  stroke={seg.color}
                  strokeWidth={activeCat === seg.category ? 25 : 22}
                  strokeDasharray={seg.dashArray}
                  strokeDashoffset={seg.dashOffset}
                  onMouseEnter={() => setActiveCat(seg.category)}
                  onMouseLeave={() => setActiveCat(null)}
                  className="cursor-pointer transition-all duration-150"
                  style={{ opacity: isHighlighted ? 1 : 0.35 }}
                />
              );
            })}
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none px-3">
            <span
              className={`font-display ${
                compact ? 'text-lg sm:text-xl' : 'text-2xl sm:text-3xl'
              } font-bold tabular-nums leading-none text-neutral-950 dark:text-white`}
            >
              {activeRow ? `${activeRow.units}` : `${summary.totalUnits}`}
            </span>
            <span
              className={`${
                compact ? 'text-[11px] max-w-[80px] mt-0.5' : 'text-xs max-w-[100px] mt-1'
              } font-semibold text-neutral-500 dark:text-neutral-400 truncate`}
            >
              {activeRow ? activeRow.category.split(' ')[0] : 'Unidades'}
            </span>
          </div>
        </div>

        {/* Interactive Legend with strict min-w-0 containment */}
        <div className={`flex-1 w-full min-w-0 ${compact ? 'space-y-1.5' : 'space-y-2'}`}>
          {donutSegments.map((seg) => {
            const highlighted = activeCat === seg.category;
            return (
              <div
                key={seg.category}
                onMouseEnter={() => setActiveCat(seg.category)}
                onMouseLeave={() => setActiveCat(null)}
                className={`flex items-center justify-between gap-2 min-w-0 w-full rounded-lg border ${
                  compact ? 'px-2.5 py-1.5 text-[11px]' : 'px-3.5 py-2.5 text-xs'
                } transition-colors cursor-pointer ${
                  highlighted
                    ? 'border-violet-500 bg-violet-50 dark:bg-violet-950/40'
                    : 'border-neutral-200/80 dark:border-neutral-800 bg-white dark:bg-neutral-900'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0 flex-1 overflow-hidden">
                  <span
                    className="h-2.5 w-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: seg.color }}
                  />
                  <span className="truncate font-medium min-w-0">{seg.category}</span>
                </div>
                <span className="font-mono font-bold tabular-nums shrink-0 whitespace-nowrap text-[11px] text-neutral-800 dark:text-neutral-200">
                  {seg.units} ({seg.pct}%)
                </span>
              </div>
            );
          })}
          {activeRow && (
            <p className="text-[11px] font-mono text-violet-700 dark:text-violet-300 text-right tabular-nums pt-0.5">
              Valorizado: {formatCOP(activeRow.value)}
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

export const RotationAndStockChart: React.FC<{
  products: Product[];
  kardex: KardexEntry[];
  compact?: boolean;
}> = ({ products, kardex, compact = false }) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const stockHealth = useMemo(() => {
    const active = products.filter((p) => p.active);
    const optimal = active.filter((p) => p.stock > p.minStock * 1.5).length;
    const warning = active.filter((p) => p.stock > p.minStock && p.stock <= p.minStock * 1.5).length;
    const critical = active.filter((p) => p.stock <= p.minStock).length;
    const total = Math.max(1, active.length);
    return [
      { label: 'Óptimo', count: optimal, pct: Math.round((optimal / total) * 100), color: '#10B981' },
      { label: 'Próximo mín.', count: warning, pct: Math.round((warning / total) * 100), color: '#F59E0B' },
      { label: 'Crítico', count: critical, pct: Math.round((critical / total) * 100), color: '#F43F5E' },
    ];
  }, [products]);

  const movementSummary = useMemo(() => {
    const latest = kardex.slice(0, 6);
    const entries = kardex.filter((k) => k.quantity > 0).reduce((a, b) => a + b.quantity, 0);
    const exits = kardex.filter((k) => k.quantity < 0).reduce((a, b) => a + Math.abs(b.quantity), 0);
    return { latest, entries, exits };
  }, [kardex]);

  return (
    <div className={`min-w-0 w-full overflow-hidden ${compact ? 'space-y-2' : 'space-y-3'}`}>
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="font-semibold text-neutral-700 dark:text-neutral-300 truncate">
          Estado del stock y rotación Kárdex
        </span>
        <span className="font-mono text-[11px] tabular-nums text-neutral-500 shrink-0 whitespace-nowrap">
          +{movementSummary.entries} ent. / -{movementSummary.exits} sal.
        </span>
      </div>

      {/* Multicolor Stock Health Bar */}
      <div
        className={`rounded-xl border border-neutral-200/80 dark:border-neutral-800 bg-neutral-50/70 dark:bg-neutral-950/60 ${
          compact ? 'p-3.5 space-y-3' : 'p-5 space-y-4'
        } min-w-0 overflow-hidden`}
      >
        <div
          className={`${
            compact ? 'h-5' : 'h-7'
          } w-full rounded-full overflow-hidden flex bg-neutral-200 dark:bg-neutral-800`}
        >
          {stockHealth.map((item, idx) => (
            <div
              key={item.label}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              style={{
                width: `${item.pct}%`,
                backgroundColor: item.color,
                opacity: hoveredIdx === null || hoveredIdx === idx ? 1 : 0.6,
              }}
              className="h-full flex items-center justify-center transition-opacity cursor-pointer"
              title={`${item.label}: ${item.count} productos (${item.pct}%)`}
            >
              {item.pct >= 12 && (
                <span className="font-mono text-[10px] font-bold text-white leading-none select-none tabular-nums">
                  {item.pct}%
                </span>
              )}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 min-w-0">
          {stockHealth.map((item, idx) => (
            <div
              key={item.label}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              className={`rounded-lg border ${
                compact ? 'px-2.5 py-2' : 'px-3 py-2.5'
              } text-xs transition-colors min-w-0 ${
                hoveredIdx === idx
                  ? 'border-violet-500 bg-violet-50 dark:bg-violet-950/30'
                  : 'border-neutral-200/80 dark:border-neutral-800 bg-white dark:bg-neutral-900'
              }`}
            >
              <div className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
                <span className="text-[11px] font-medium text-neutral-600 dark:text-neutral-300 whitespace-nowrap">
                  {item.label}
                </span>
              </div>
              <p className={`font-mono font-bold tabular-nums ${compact ? 'mt-1 text-xs' : 'mt-1.5 text-sm'} whitespace-nowrap`}>
                {item.count}{' '}
                <span className="text-[10px] font-normal text-neutral-500">({item.pct}%)</span>
              </p>
            </div>
          ))}
        </div>

        {/* Mini recent rotation feed with generous bottom spacing */}
        <div
          className={`${
            compact ? 'pt-2 space-y-1.5' : 'pt-3 pb-1 space-y-2'
          } border-t border-neutral-200 dark:border-neutral-800`}
        >
          {movementSummary.latest.slice(0, compact ? 2 : 3).map((k) => (
            <div key={k.id} className="flex items-center justify-between gap-2 min-w-0 text-[11px]">
              <span className="truncate min-w-0 text-neutral-600 dark:text-neutral-300">
                <strong className="font-mono text-violet-700 dark:text-violet-300">{k.sku}</strong> ·{' '}
                {k.productName}
              </span>
              <span
                className={`font-mono font-bold tabular-nums shrink-0 whitespace-nowrap ${
                  k.quantity > 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
                }`}
              >
                {k.quantity > 0 ? `+${k.quantity}` : k.quantity} · {formatDateTime(k.timestamp).split(',')[0]}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
