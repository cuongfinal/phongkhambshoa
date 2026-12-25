import { Search } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "./ui";

/** Plain GET form: works without JS and keeps the query in the URL (shareable, back-button friendly). */
export function SearchBox({
  placeholder,
  defaultValue,
  hidden,
  children,
}: {
  placeholder: string;
  defaultValue?: string;
  hidden?: Record<string, string>;
  children?: ReactNode;
}) {
  return (
    <form role="search" className="flex flex-wrap items-center gap-2">
      {hidden &&
        Object.entries(hidden).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      <div className="relative min-w-0 flex-1 sm:max-w-sm">
        <Search
          className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-subtle-foreground"
          aria-hidden
        />
        <input
          type="search"
          name="q"
          defaultValue={defaultValue}
          placeholder={placeholder}
          aria-label={placeholder}
          className="h-11 w-full rounded-lg border border-border-strong bg-surface pr-3 pl-9 text-base sm:text-[15px] placeholder:text-subtle-foreground focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
        />
      </div>
      <Button type="submit" variant="secondary">
        Tìm
      </Button>
      {children}
    </form>
  );
}
