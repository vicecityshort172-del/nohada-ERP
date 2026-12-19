import React from 'react';

interface PaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}

export function Pagination({ currentPage, totalPages, onPageChange }: PaginationProps) {
  const safeTotal = Math.max(1, totalPages || 1);
  const safeCurrent = Math.min(safeTotal, Math.max(1, currentPage || 1));

  let start = Math.max(1, safeCurrent - 2);
  const end = Math.min(safeTotal, start + 4);
  if (end - start < 4) start = Math.max(1, end - 4);

  const pages: number[] = [];
  for (let i = start; i <= end; i++) pages.push(i);

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 bg-white border-t border-slate-200 text-xs text-slate-500">
      <span className="font-medium">
        Page {safeCurrent} of {safeTotal}
      </span>
      <div className="flex items-center gap-1.5 flex-wrap">
        <button
          type="button"
          disabled={safeCurrent <= 1}
          onClick={() => onPageChange(safeCurrent - 1)}
          className="px-3 py-1.5 rounded-md border border-slate-200 bg-white text-slate-600 font-semibold disabled:opacity-45 hover:bg-slate-50 cursor-pointer"
        >
          Previous
        </button>
        {pages.map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => onPageChange(p)}
            className={`px-3 py-1.5 rounded-md border font-semibold cursor-pointer ${
              p === safeCurrent
                ? 'bg-[#c68a00] border-[#c68a00] text-white font-bold'
                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            {p}
          </button>
        ))}
        <button
          type="button"
          disabled={safeCurrent >= safeTotal}
          onClick={() => onPageChange(safeCurrent + 1)}
          className="px-3 py-1.5 rounded-md border border-slate-200 bg-white text-slate-600 font-semibold disabled:opacity-45 hover:bg-slate-50 cursor-pointer"
        >
          Next
        </button>
      </div>
    </div>
  );
}
