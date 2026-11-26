import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  MapPin,
  PackageCheck,
  XCircle,
} from 'lucide-react';
import { OrderStatus } from '../types';

const CATEGORY_STYLES: Record<string, string> = {
  'Minimercado y Abarrotes':
    'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/50 dark:text-blue-300 dark:border-blue-800/80',
  'Bebidas y Lácteos':
    'bg-cyan-50 text-cyan-700 border-cyan-200 dark:bg-cyan-950/50 dark:text-cyan-300 dark:border-cyan-800/80',
  'Droguería y Salud':
    'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/80',
  'Papelería y Oficina':
    'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800/80',
  'Ferretería y Hogar':
    'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800/80',
};

const FALLBACK_CATEGORY_PALETTE = [
  'bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-950/50 dark:text-violet-300 dark:border-violet-800/80',
  'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/50 dark:text-indigo-300 dark:border-indigo-800/80',
  'bg-teal-50 text-teal-700 border-teal-200 dark:bg-teal-950/50 dark:text-teal-300 dark:border-teal-800/80',
  'bg-fuchsia-50 text-fuchsia-700 border-fuchsia-200 dark:bg-fuchsia-950/50 dark:text-fuchsia-300 dark:border-fuchsia-800/80',
];

function hashString(str: string): number {
  let h = 0;
  for (let i = 0; i < str.length; i += 1) {
    h = (h * 31 + str.charCodeAt(i)) >>> 0;
  }
  return h;
}

export const CategoryPill: React.FC<{ category: string }> = ({ category }) => {
  const cls =
    CATEGORY_STYLES[category] ??
    FALLBACK_CATEGORY_PALETTE[hashString(category) % FALLBACK_CATEGORY_PALETTE.length];

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap ${cls}`}
    >
      {category}
    </span>
  );
};

export const LocationPill: React.FC<{
  coord: string;
  onClick?: (e: React.MouseEvent) => void;
  title?: string;
}> = ({ coord, onClick, title }) => {
  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        title={title ?? `Ubicar ${coord} con LED`}
        className="inline-flex items-center gap-1 rounded-full border border-violet-200 dark:border-violet-800 bg-violet-100/90 dark:bg-violet-950/70 px-2.5 py-0.5 font-mono text-[11px] font-bold text-violet-700 dark:text-violet-300 hover:bg-violet-600 hover:text-white hover:border-violet-600 transition-colors whitespace-nowrap"
      >
        <MapPin className="h-3 w-3 shrink-0" />
        <span>{coord}</span>
      </button>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-violet-200 dark:border-violet-800 bg-violet-100/90 dark:bg-violet-950/70 px-2.5 py-0.5 font-mono text-[11px] font-bold text-violet-700 dark:text-violet-300 whitespace-nowrap">
      <MapPin className="h-3 w-3 shrink-0" />
      <span>{coord}</span>
    </span>
  );
};

export const StatusPill: React.FC<{ active: boolean }> = ({ active }) => (
  <span
    className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-bold whitespace-nowrap ${
      active
        ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
        : 'border-neutral-300 bg-neutral-100 text-neutral-600 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-300'
    }`}
  >
    {active ? <CheckCircle2 className="h-3 w-3" /> : <XCircle className="h-3 w-3" />}
    <span>{active ? 'Activo' : 'Inactivo'}</span>
  </span>
);

export const StockSemaphorePill: React.FC<{ stock: number; minStock: number }> = ({
  stock,
  minStock,
}) => {
  const level: 'critical' | 'warning' | 'optimal' =
    stock <= minStock ? 'critical' : stock <= minStock * 1.5 ? 'warning' : 'optimal';

  const targetMax = Math.max(minStock * 3, 10);
  const pct = Math.min(100, Math.max(stock === 0 ? 4 : 12, Math.round((stock / targetMax) * 100)));

  const pillCls =
    level === 'critical'
      ? 'border-red-200 bg-red-50 text-red-700 dark:border-red-800 dark:bg-red-950/60 dark:text-red-300'
      : level === 'warning'
      ? 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
      : 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300';

  const barCls =
    level === 'critical'
      ? 'bg-red-500'
      : level === 'warning'
      ? 'bg-amber-500'
      : 'bg-emerald-500';

  const label =
    level === 'critical' ? (stock === 0 ? 'Agotado' : 'Crítico') : level === 'warning' ? 'Próximo' : 'Óptimo';

  return (
    <div className="inline-flex flex-col items-end gap-1 min-w-[96px]">
      <span
        className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold whitespace-nowrap ${pillCls}`}
      >
        {level === 'critical' ? (
          <XCircle className="h-3 w-3 shrink-0" />
        ) : level === 'warning' ? (
          <AlertTriangle className="h-3 w-3 shrink-0" />
        ) : (
          <CheckCircle2 className="h-3 w-3 shrink-0" />
        )}
        <span className="font-mono tabular-nums">
          {stock}/{minStock}
        </span>
        <span>· {label}</span>
      </span>
      <div className="w-full h-1 rounded-full bg-neutral-200 dark:bg-neutral-800 overflow-hidden">
        <div className={`h-full rounded-full ${barCls}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
};

export const OrderStatusPill: React.FC<{ status: OrderStatus }> = ({ status }) => {
  const cfg: Record<OrderStatus, { label: string; cls: string; icon: React.ReactNode }> = {
    pendiente: {
      label: 'Pendiente',
      cls: 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-300',
      icon: <Clock className="h-3 w-3" />,
    },
    aceptada: {
      label: 'Aceptada',
      cls: 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300',
      icon: <CheckCircle2 className="h-3 w-3" />,
    },
    rechazada: {
      label: 'Rechazada',
      cls: 'border-red-200 bg-red-50 text-red-700 dark:border-red-800 dark:bg-red-950/60 dark:text-red-300',
      icon: <XCircle className="h-3 w-3" />,
    },
    recibida: {
      label: 'Recibida',
      cls: 'border-violet-200 bg-violet-50 text-violet-700 dark:border-violet-800 dark:bg-violet-950/60 dark:text-violet-300',
      icon: <PackageCheck className="h-3 w-3" />,
    },
  };
  const item = cfg[status];
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold whitespace-nowrap ${item.cls}`}
    >
      {item.icon}
      <span>{item.label}</span>
    </span>
  );
};

export const TABLE_CONTAINER_CLASS =
  'rounded-xl border border-violet-200/80 dark:border-violet-900/50 bg-white dark:bg-neutral-900 overflow-x-auto shadow-xs';
export const TABLE_HEAD_ROW_CLASS =
  'bg-gradient-to-r from-violet-100/90 via-purple-100/80 to-violet-100/90 dark:from-violet-950/80 dark:via-purple-950/70 dark:to-violet-950/80 border-b border-violet-200 dark:border-violet-800 text-[11px] font-bold uppercase tracking-wide text-violet-950 dark:text-violet-200';
export const TABLE_BODY_ROW_CLASS =
  'odd:bg-white even:bg-violet-50/35 dark:odd:bg-neutral-900 dark:even:bg-violet-950/15 hover:bg-violet-100/70 dark:hover:bg-violet-900/30 transition-colors';
