"use client";

import { Check, ChevronsUpDown, Plus } from "lucide-react";
import { useId, useMemo, useRef, useState } from "react";
import { normalizeSearch } from "@/lib/format";
import { cn } from "./ui";

export type ComboOption = { id: number; label: string; sub?: string | null; keywords?: string };

/** Searchable single-select. Submits the chosen id through a hidden input named `name`. */
export function Combobox({
  id,
  name,
  options,
  defaultValue,
  placeholder = "Gõ để tìm…",
  emptyText = "Không có kết quả",
  invalid,
  describedBy,
  onChange,
  onCreate,
  createLabel = (q) => `Thêm “${q}”`,
}: {
  id: string;
  name: string;
  options: ComboOption[];
  defaultValue?: number | null;
  placeholder?: string;
  emptyText?: string;
  invalid?: boolean;
  describedBy?: string;
  onChange?: (option: ComboOption | null) => void;
  /** When set, a last row offers to create a new entry from the typed text. */
  onCreate?: (query: string) => void;
  createLabel?: (query: string) => string;
}) {
  const [selected, setSelected] = useState<ComboOption | null>(
    () => options.find((o) => o.id === defaultValue) ?? null,
  );
  const [query, setQuery] = useState(selected?.label ?? "");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const listId = useId();
  const listRef = useRef<HTMLUListElement>(null);

  const index = useMemo(
    () => options.map((o) => ({ o, key: normalizeSearch(`${o.label} ${o.sub ?? ""} ${o.keywords ?? ""}`) })),
    [options],
  );
  const filtered = useMemo(() => {
    const term = normalizeSearch(query);
    const showAll = !term || (selected && query === selected.label);
    return (showAll ? index : index.filter((x) => x.key.includes(term))).slice(0, 50).map((x) => x.o);
  }, [index, query, selected]);

  // Offer "create" unless the typed text already matches an option's label exactly.
  const trimmed = query.trim();
  const canCreate =
    !!onCreate && !!trimmed && !selected && !options.some((o) => normalizeSearch(o.label) === normalizeSearch(trimmed));
  const total = filtered.length + (canCreate ? 1 : 0);
  const createIndex = canCreate ? filtered.length : -1;

  const create = () => {
    setOpen(false);
    onCreate?.(trimmed);
  };

  const choose = (o: ComboOption) => {
    setSelected(o);
    setQuery(o.label);
    setOpen(false);
    onChange?.(o);
  };

  const scrollTo = (i: number) =>
    listRef.current?.children[i]?.scrollIntoView({ block: "nearest" });

  return (
    <div className="relative">
      <input type="hidden" name={name} value={selected?.id ?? ""} />
      <input
        id={id}
        role="combobox"
        aria-expanded={open}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={
          !open ? undefined : active === createIndex ? `${listId}-create` : filtered[active] ? `${listId}-${filtered[active].id}` : undefined
        }
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        autoComplete="off"
        placeholder={placeholder}
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setOpen(true);
          setActive(0);
          if (selected) {
            setSelected(null);
            onChange?.(null);
          }
        }}
        onFocus={(e) => {
          e.target.select();
          setOpen(true);
        }}
        onBlur={() => setTimeout(() => setOpen(false), 120)}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") {
            e.preventDefault();
            setOpen(true);
            const next = Math.min(active + 1, total - 1);
            setActive(next);
            scrollTo(next);
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            const next = Math.max(active - 1, 0);
            setActive(next);
            scrollTo(next);
          } else if (e.key === "Enter" && open) {
            e.preventDefault();
            if (active === createIndex) create();
            else if (filtered[active]) choose(filtered[active]);
          } else if (e.key === "Escape" && open) {
            e.stopPropagation();
            e.preventDefault();
            setOpen(false);
          }
        }}
        className="block h-11 w-full rounded-lg border border-border-strong bg-surface pr-9 pl-3 text-base sm:text-[15px] placeholder:text-subtle-foreground focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none aria-[invalid=true]:border-danger"
      />
      <ChevronsUpDown
        className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-subtle-foreground"
        aria-hidden
      />
      {open && (
        <ul
          ref={listRef}
          id={listId}
          role="listbox"
          className="absolute z-10 mt-1 max-h-64 w-full overflow-y-auto rounded-lg border border-border bg-surface py-1 shadow-lg"
        >
          {filtered.length === 0 && !canCreate ? (
            <li className="px-3 py-2.5 text-sm text-muted-foreground">{emptyText}</li>
          ) : (
            filtered.map((o, i) => (
              <li
                key={o.id}
                id={`${listId}-${o.id}`}
                role="option"
                aria-selected={selected?.id === o.id}
                onMouseDown={(e) => {
                  e.preventDefault();
                  choose(o);
                }}
                onMouseEnter={() => setActive(i)}
                className={cn(
                  "flex cursor-pointer items-center gap-2 px-3 py-2",
                  i === active && "bg-muted",
                )}
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[15px] text-foreground">{o.label}</p>
                  {o.sub && <p className="truncate text-xs text-muted-foreground">{o.sub}</p>}
                </div>
                {selected?.id === o.id && <Check className="h-4 w-4 text-primary" aria-hidden />}
              </li>
            ))
          )}
          {canCreate && (
            <li
              id={`${listId}-create`}
              role="option"
              aria-selected={false}
              onMouseDown={(e) => {
                e.preventDefault();
                create();
              }}
              onMouseEnter={() => setActive(createIndex)}
              className={cn(
                "flex cursor-pointer items-center gap-2 px-3 py-2.5 text-[15px] font-medium text-primary",
                filtered.length > 0 && "border-t border-border",
                active === createIndex && "bg-primary-soft",
              )}
            >
              <Plus className="h-4 w-4 shrink-0" aria-hidden />
              <span className="min-w-0 truncate">{createLabel(trimmed)}</span>
            </li>
          )}
        </ul>
      )}
    </div>
  );
}
