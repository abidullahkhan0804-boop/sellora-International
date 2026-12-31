import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, Globe, Search } from 'lucide-react';
import { GLOBAL_CURRENCIES, getCurrencyInfo } from '../lib/currencies';

interface CurrencySelectProps {
  value: string;
  onChange: (code: string) => void;
  /** Compact button style for top headers and toolbars */
  compact?: boolean;
  /** Full-width form field style for settings / onboarding */
  fullWidth?: boolean;
  className?: string;
  align?: 'left' | 'right';
}

export function CurrencySelect({
  value,
  onChange,
  compact = false,
  fullWidth = false,
  className = '',
  align = 'right',
}: CurrencySelectProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const wrapperRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const selected = getCurrencyInfo(value);

  useEffect(() => {
    if (!open) return;
    const onDocClick = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKey);
    requestAnimationFrame(() => inputRef.current?.focus());
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return GLOBAL_CURRENCIES;
    return GLOBAL_CURRENCIES.filter(
      (c) =>
        c.code.toLowerCase().includes(q) ||
        c.name.toLowerCase().includes(q) ||
        c.symbol.toLowerCase().includes(q),
    );
  }, [query]);

  return (
    <div ref={wrapperRef} className={`relative ${fullWidth ? 'w-full' : 'inline-block'} ${className}`}>
      <button
        type="button"
        onClick={() => {
          setOpen((v) => !v);
          setQuery('');
        }}
        aria-haspopup="listbox"
        aria-expanded={open}
        title="Select currency (all countries)"
        className={
          compact
            ? 'inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded border border-light-outline-variant bg-light-surface-container-low hover:border-light-primary text-[11px] font-label text-light-on-surface whitespace-nowrap transition-colors'
            : `inline-flex items-center justify-between gap-2 px-3 py-2 rounded border border-light-outline-variant bg-light-surface hover:border-light-primary text-body-md font-label text-light-on-surface transition-colors ${
                fullWidth ? 'w-full' : ''
              }`
        }
      >
        <span className="inline-flex items-center gap-1.5 min-w-0 truncate">
          <Globe className={compact ? 'w-3.5 h-3.5 text-light-primary shrink-0' : 'w-4 h-4 text-light-primary shrink-0'} />
          <span className="font-mono font-semibold">{selected.code}</span>
          {!compact && (
            <span className="text-light-on-surface-variant font-normal truncate">
              — {selected.name} ({selected.symbol.trim()})
            </span>
          )}
          {compact && (
            <span className="text-light-outline font-normal">{selected.symbol.trim()}</span>
          )}
        </span>
        <ChevronDown className={compact ? 'w-3 h-3 text-light-outline shrink-0' : 'w-4 h-4 text-light-outline shrink-0'} />
      </button>

      {open && (
        <div
          role="listbox"
          className={`absolute z-50 mt-1.5 w-72 rounded-md border border-light-outline-variant bg-light-surface shadow-lg overflow-hidden ${
            align === 'right' ? 'right-0' : 'left-0'
          }`}
        >
          <div className="p-2 border-b border-light-outline-variant bg-light-surface-container-low">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-light-outline absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={`Search ${GLOBAL_CURRENCIES.length} world currencies...`}
                className="w-full rounded border border-light-outline-variant bg-light-surface pl-8 pr-2.5 py-1.5 text-[12px] text-light-on-surface placeholder:text-light-outline focus:border-light-primary focus:outline-none"
              />
            </div>
          </div>

          <div className="max-h-64 overflow-y-auto divide-y divide-light-outline-variant/50">
            {filtered.length === 0 ? (
              <p className="p-3 text-center text-[12px] text-light-outline">
                No currencies match &ldquo;{query}&rdquo;
              </p>
            ) : (
              filtered.map((c) => {
                const isSelected = c.code === selected.code;
                return (
                  <button
                    key={c.code}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => {
                      onChange(c.code);
                      setOpen(false);
                    }}
                    className={`w-full px-3 py-2 text-left flex items-center justify-between gap-2 text-[12px] hover:bg-light-surface-container-low transition-colors ${
                      isSelected ? 'bg-light-surface-container text-light-primary font-semibold' : 'text-light-on-surface'
                    }`}
                  >
                    <div className="min-w-0 flex items-center gap-2">
                      <span className="font-mono font-semibold w-9 shrink-0">{c.code}</span>
                      <span className="truncate">{c.name}</span>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="text-light-outline font-mono text-[11px]">{c.symbol.trim()}</span>
                      {isSelected && <Check className="w-3.5 h-3.5 text-light-primary" />}
                    </div>
                  </button>
                );
              })
            )}
          </div>
          <div className="px-3 py-1.5 border-t border-light-outline-variant bg-light-surface-container-low text-[10px] text-light-outline flex items-center justify-between">
            <span>{GLOBAL_CURRENCIES.length} ISO 4217 currencies</span>
            <span>Preview FX vs USD</span>
          </div>
        </div>
      )}
    </div>
  );
}
