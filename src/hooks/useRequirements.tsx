"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import { toast } from "sonner";
import type { RequirementItem } from "@/models/inquiry.model";

const STORAGE_KEY = "disha_enterprises_requirements_v1";
const EMPTY_ARRAY_JSON = "[]";

interface RequirementsContextValue {
  items: RequirementItem[];
  hydrated: boolean;
  isDrawerOpen: boolean;
  openDrawer: () => void;
  closeDrawer: () => void;
  setDrawerOpen: (open: boolean) => void;
  addRequirement: (item: Omit<RequirementItem, "key">) => void;
  updateQuantity: (key: string, quantity: number) => void;
  updateItemNote: (key: string, itemNote: string) => void;
  removeRequirement: (key: string) => void;
  clearRequirements: () => void;
  totalLineItems: number;
}

const RequirementsContext = createContext<RequirementsContextValue | null>(null);

const listeners = new Set<() => void>();
let inMemorySnapshot = EMPTY_ARRAY_JSON;

function subscribeToStore(callback: () => void) {
  listeners.add(callback);
  const handleStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) {
      inMemorySnapshot = e.newValue ?? EMPTY_ARRAY_JSON;
      callback();
    }
  };
  if (typeof window !== "undefined") {
    window.addEventListener("storage", handleStorage);
  }
  return () => {
    listeners.delete(callback);
    if (typeof window !== "undefined") {
      window.removeEventListener("storage", handleStorage);
    }
  };
}

function getStoreSnapshot(): string {
  if (typeof window === "undefined") return EMPTY_ARRAY_JSON;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw !== null) {
      inMemorySnapshot = raw;
      return raw;
    }
    return EMPTY_ARRAY_JSON;
  } catch {
    return inMemorySnapshot;
  }
}

function getServerSnapshot(): string {
  return EMPTY_ARRAY_JSON;
}

function writeStoreItems(nextItems: RequirementItem[]) {
  const serialized = JSON.stringify(nextItems);
  inMemorySnapshot = serialized;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(STORAGE_KEY, serialized);
    } catch {
      // Fallback to inMemorySnapshot in restricted storage contexts
    }
  }
  for (const listener of listeners) {
    listener();
  }
}

const noopSubscribe = () => () => {};

export function buildRequirementKey(
  productId: string,
  variantId: string,
  unit: string
): string {
  return `${productId}::${variantId || "default"}::${unit}`;
}

export function RequirementsProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const rawSnapshot = useSyncExternalStore(
    subscribeToStore,
    getStoreSnapshot,
    getServerSnapshot
  );
  const hydrated = useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false
  );
  const [isDrawerOpen, setDrawerOpen] = useState(false);

  const items = useMemo<RequirementItem[]>(() => {
    try {
      const parsed = JSON.parse(rawSnapshot);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }, [rawSnapshot]);

  const addRequirement = useCallback(
    (incoming: Omit<RequirementItem, "key">) => {
      const current = (() => {
        try {
          const parsed = JSON.parse(getStoreSnapshot());
          return Array.isArray(parsed) ? (parsed as RequirementItem[]) : [];
        } catch {
          return [];
        }
      })();

      const key = buildRequirementKey(
        incoming.productId,
        incoming.variantId,
        incoming.unit
      );

      const idx = current.findIndex((x) => x.key === key);
      let next: RequirementItem[];
      if (idx >= 0) {
        next = [...current];
        const existing = next[idx];
        next[idx] = {
          ...existing,
          quantity: existing.quantity + incoming.quantity,
          itemNote: incoming.itemNote?.trim()
            ? incoming.itemNote.trim()
            : existing.itemNote,
        };
      } else {
        next = [...current, { ...incoming, key }];
      }

      writeStoreItems(next);

      toast.success(`Added ${incoming.productName} to My Requirements`, {
        description: `${incoming.variantLabel} • ${incoming.quantity} ${incoming.unit}`,
        action: {
          label: "View List",
          onClick: () => setDrawerOpen(true),
        },
      });
    },
    []
  );

  const updateQuantity = useCallback((key: string, quantity: number) => {
    if (!Number.isFinite(quantity) || quantity <= 0) return;
    const current = (() => {
      try {
        const parsed = JSON.parse(getStoreSnapshot());
        return Array.isArray(parsed) ? (parsed as RequirementItem[]) : [];
      } catch {
        return [];
      }
    })();

    const next = current.map((item) => {
      if (item.key !== key) return item;
      const minQty = item.moq && item.moq > 0 ? item.moq : 1;
      return {
        ...item,
        quantity: Math.max(minQty, quantity),
      };
    });
    writeStoreItems(next);
  }, []);

  const updateItemNote = useCallback((key: string, itemNote: string) => {
    const current = (() => {
      try {
        const parsed = JSON.parse(getStoreSnapshot());
        return Array.isArray(parsed) ? (parsed as RequirementItem[]) : [];
      } catch {
        return [];
      }
    })();

    const next = current.map((item) =>
      item.key === key ? { ...item, itemNote } : item
    );
    writeStoreItems(next);
  }, []);

  const removeRequirement = useCallback((key: string) => {
    const current = (() => {
      try {
        const parsed = JSON.parse(getStoreSnapshot());
        return Array.isArray(parsed) ? (parsed as RequirementItem[]) : [];
      } catch {
        return [];
      }
    })();
    writeStoreItems(current.filter((item) => item.key !== key));
  }, []);

  const clearRequirements = useCallback(() => {
    writeStoreItems([]);
  }, []);

  const openDrawer = useCallback(() => setDrawerOpen(true), []);
  const closeDrawer = useCallback(() => setDrawerOpen(false), []);

  const value = useMemo<RequirementsContextValue>(
    () => ({
      items,
      hydrated,
      isDrawerOpen,
      openDrawer,
      closeDrawer,
      setDrawerOpen,
      addRequirement,
      updateQuantity,
      updateItemNote,
      removeRequirement,
      clearRequirements,
      totalLineItems: items.length,
    }),
    [
      items,
      hydrated,
      isDrawerOpen,
      openDrawer,
      closeDrawer,
      addRequirement,
      updateQuantity,
      updateItemNote,
      removeRequirement,
      clearRequirements,
    ]
  );

  return (
    <RequirementsContext.Provider value={value}>
      {children}
    </RequirementsContext.Provider>
  );
}

export function useRequirements() {
  const ctx = useContext(RequirementsContext);
  if (!ctx) {
    throw new Error(
      "useRequirements must be used within a RequirementsProvider."
    );
  }
  return ctx;
}
