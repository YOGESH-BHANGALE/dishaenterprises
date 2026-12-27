"use client";

import { useState } from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { Search, SlidersHorizontal, X } from "lucide-react";
import type { CategoryEntity } from "@/models/category.model";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils/cn";

interface CatalogueFilterBarProps {
  categories?: CategoryEntity[];
  activeCategorySlug?: string;
  initialSearch?: string;
  initialSort?: string;
  hideCategoryPills?: boolean;
}

export function CatalogueFilterBar({
  categories = [],
  activeCategorySlug,
  initialSearch = "",
  initialSort = "featured",
  hideCategoryPills = false,
}: CatalogueFilterBarProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [searchValue, setSearchValue] = useState(initialSearch);

  // This component stays mounted when only the query string changes, so follow
  // the URL when it moves (back button, "Products" link, cleared filters).
  const [syncedSearch, setSyncedSearch] = useState(initialSearch);
  if (initialSearch !== syncedSearch) {
    setSyncedSearch(initialSearch);
    setSearchValue(initialSearch);
  }

  const pushParams = (updates: Record<string, string | null>) => {
    const params = new URLSearchParams(searchParams.toString());
    for (const [key, val] of Object.entries(updates)) {
      if (!val) {
        params.delete(key);
      } else {
        params.set(key, val);
      }
    }
    params.delete("page");
    const qs = params.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    pushParams({ search: searchValue.trim() || null });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 rounded-2xl border border-[#dce5d7] bg-white p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <form
          onSubmit={handleSearchSubmit}
          className="flex flex-1 items-center gap-2"
        >
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7c897d]" />
            <Input
              id="catalogue-search"
              name="search"
              type="search"
              value={searchValue}
              onChange={(e) => setSearchValue(e.target.value)}
              placeholder="Search drip fittings, grommets, Black Ghadi Pipe, SKU..."
              aria-label="Search products"
              className="pl-10"
            />
          </div>
          <Button type="submit" variant="secondary">
            Search
          </Button>
          {initialSearch && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="Clear search"
              onClick={() => {
                setSearchValue("");
                pushParams({ search: null });
              }}
            >
              <X className="h-4 w-4" />
            </Button>
          )}
        </form>

        <div className="flex items-center gap-2 sm:w-56">
          <SlidersHorizontal className="h-4 w-4 shrink-0 text-[#5b675d]" />
          <Select
            name="sort"
            value={initialSort}
            onValueChange={(value) => pushParams({ sort: value })}
          >
            <SelectTrigger id="catalogue-sort" aria-label="Sort products">
              <SelectValue placeholder="Sort by" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="featured">Featured First</SelectItem>
              <SelectItem value="newest">Newest Added</SelectItem>
              <SelectItem value="name-asc">Name: A to Z</SelectItem>
              <SelectItem value="name-desc">Name: Z to A</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {!hideCategoryPills && categories.length > 0 && (
        <div
          className="flex flex-wrap items-center gap-2"
          role="navigation"
          aria-label="Category filter"
        >
          <button
            type="button"
            onClick={() => pushParams({ category: null })}
            className={cn(
              "rounded-full border px-4 py-2 text-xs font-semibold transition-all cursor-pointer",
              !activeCategorySlug
                ? "border-[#173F2B] bg-[#173F2B] text-[#F8FAF5]"
                : "border-[#cdd9c7] bg-white text-[#202820] hover:border-[#2E7D50] hover:bg-[#edf3e8]"
            )}
          >
            All Categories
          </button>
          {categories.map((cat) => {
            const active = activeCategorySlug === cat.slug;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => pushParams({ category: cat.slug })}
                className={cn(
                  "rounded-full border px-4 py-2 text-xs font-semibold transition-all cursor-pointer",
                  active
                    ? "border-[#173F2B] bg-[#173F2B] text-[#F8FAF5]"
                    : "border-[#cdd9c7] bg-white text-[#202820] hover:border-[#2E7D50] hover:bg-[#edf3e8]"
                )}
              >
                {cat.name}
                {typeof cat.productCount === "number"
                  ? ` (${cat.productCount})`
                  : ""}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
