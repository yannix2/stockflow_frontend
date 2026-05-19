"use client";

import { useEffect, useMemo, useRef, useState } from "react";

export interface SelectableDropdownOption {
  id: string | number;
  label: string;
}

interface SelectableDropdownProps {
  options: SelectableDropdownOption[];
  value?: string | number | null;
  placeholder?: string;
  searchable?: boolean;
  className?: string;
  onSelect: (option: SelectableDropdownOption) => void;
  dark?: boolean;
}

export function SelectableDropdown({
  options,
  value,
  placeholder = "Sélectionner...",
  searchable = false,
  className = "",
  onSelect,
  dark = false,
}: SelectableDropdownProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const ref = useRef<HTMLDivElement | null>(null);

  const selected = useMemo(
    () => options.find((option) => String(option.id) === String(value)),
    [options, value]
  );

  const filteredOptions = useMemo(() => {
    if (!searchable || !query.trim()) return options;
    return options.filter((option) =>
      option.label.toLowerCase().includes(query.trim().toLowerCase())
    );
  }, [options, query, searchable]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <div ref={ref} className={`relative ${className}`}>
      <button
        type="button"
        onClick={() => setOpen((state) => !state)}
        className={`w-full text-left px-4 py-3 rounded-xl border transition-colors focus:outline-none ${
          dark
            ? "bg-[#111] border-white/[0.07] text-white hover:border-white/30"
            : "bg-white border-black/[0.07] text-[#111] hover:border-black/30"
        }`}
      >
        <span className={selected ? "" : "text-[#999]"}>
          {selected?.label || placeholder}
        </span>
      </button>

      {open && (
        <div className={`absolute z-50 mt-2 w-full rounded-2xl border bg-white shadow-xl ${
          dark ? "border-white/[0.08] bg-[#111] text-white" : "border-black/[0.08] bg-white text-[#111]"
        }`}>
          {searchable && (
            <div className="p-3">
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Rechercher..."
                className={`w-full rounded-xl border px-3 py-2 text-[13px] focus:outline-none ${
                  dark
                    ? "bg-[#181818] border-white/[0.08] text-white placeholder:text-white/40"
                    : "bg-white border-black/[0.08] text-[#111] placeholder:text-[#999]"
                }`}
              />
            </div>
          )}

          <div className="max-h-72 overflow-y-auto py-1">
            {filteredOptions.length === 0 ? (
              <div className="px-4 py-3 text-[13px] text-[#777]">Aucun résultat</div>
            ) : (
              filteredOptions.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => {
                    onSelect(option);
                    setOpen(false);
                    setQuery("");
                  }}
                  className={`w-full px-4 py-3 text-left text-[13px] transition-colors hover:bg-[#f5f5f5] ${
                    dark ? "hover:bg-white/[0.08]" : "hover:bg-black/[0.03]"
                  } ${String(value) === String(option.id) ? "font-semibold" : "font-medium"}`}
                >
                  {option.label}
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
