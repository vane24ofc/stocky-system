import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface PaginationProps {
  page: number;
  pageSize?: number;
  totalItems: number;
  onPageChange: (nextPage: number) => void;
}

export const Pagination: React.FC<PaginationProps> = ({
  page,
  pageSize = 7,
  totalItems,
  onPageChange,
}) => {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const start = totalItems === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const end = Math.min(safePage * pageSize, totalItems);

  const pageNumbers: number[] = [];
  const maxButtons = 5;
  let first = Math.max(1, safePage - Math.floor(maxButtons / 2));
  const last = Math.min(totalPages, first + maxButtons - 1);
  if (last - first + 1 < maxButtons) {
    first = Math.max(1, last - maxButtons + 1);
  }
  for (let i = first; i <= last; i += 1) {
    pageNumbers.push(i);
  }

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-2 text-xs text-neutral-600 dark:text-neutral-400">
      <p className="tabular-nums">
        Mostrando <strong className="text-neutral-950 dark:text-white">{start}–{end}</strong> de{' '}
        <strong className="text-neutral-950 dark:text-white">{totalItems}</strong> registros
      </p>

      <div className="flex items-center gap-1">
        <button
          type="button"
          disabled={safePage <= 1}
          onClick={() => onPageChange(safePage - 1)}
          className="inline-flex items-center gap-1 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 px-2.5 py-1.5 font-semibold hover:border-violet-500 disabled:opacity-40 whitespace-nowrap"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
          <span>Anterior</span>
        </button>

        {pageNumbers.map((num) => (
          <button
            key={num}
            type="button"
            onClick={() => onPageChange(num)}
            className={`min-w-[30px] rounded-lg px-2.5 py-1.5 font-mono font-semibold tabular-nums transition-colors ${
              num === safePage
                ? 'bg-violet-600 text-white'
                : 'border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 hover:border-violet-500'
            }`}
          >
            {num}
          </button>
        ))}

        <button
          type="button"
          disabled={safePage >= totalPages}
          onClick={() => onPageChange(safePage + 1)}
          className="inline-flex items-center gap-1 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 px-2.5 py-1.5 font-semibold hover:border-violet-500 disabled:opacity-40 whitespace-nowrap"
        >
          <span>Siguiente</span>
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
};
