import React from 'react';
import { Search, Plus } from 'lucide-react';

interface FilterOption {
  label: string;
  value: string;
}

interface FilterSelect {
  value: string;
  onChange: (val: string) => void;
  options: FilterOption[];
}

interface FilterToolbarProps {
  search: string;
  onSearchChange: (val: string) => void;
  searchPlaceholder?: string;
  filters?: FilterSelect[];
  addLabel?: string;
  onAdd?: () => void;
}

export function FilterToolbar({
  search,
  onSearchChange,
  searchPlaceholder = 'Search...',
  filters = [],
  addLabel,
  onAdd
}: FilterToolbarProps) {
  return (
    <div className="bg-white border border-slate-200 rounded-xl p-3.5 shadow-xs flex flex-wrap items-center justify-between gap-3">
      <div className="flex flex-wrap items-center gap-2.5 flex-1">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={searchPlaceholder}
            className="w-full border border-slate-200 rounded-lg pl-9 pr-3 py-2 text-xs bg-white text-slate-900"
          />
        </div>
        {filters.map((f, idx) => (
          <select
            key={idx}
            value={f.value}
            onChange={(e) => f.onChange(e.target.value)}
            className="border border-slate-200 rounded-lg px-3 py-2 text-xs font-semibold text-slate-700 bg-white"
          >
            {f.options.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        ))}
      </div>
      {addLabel && onAdd && (
        <button
          type="button"
          onClick={onAdd}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#c68a00] hover:bg-[#a87400] text-white text-xs font-bold shadow-xs transition cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>{addLabel}</span>
        </button>
      )}
    </div>
  );
}
