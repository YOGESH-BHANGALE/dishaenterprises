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
// Set when the browser refuses writes (quota, restricted storage) even though
// reads still work, so the in-memory list stays the source of truth.
let storageWriteFailed = false;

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
  if (storageWriteFailed) return inMemorySnapshot;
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
      storageWriteFailed = false;
    } catch {
      // Fallback to inMemorySnapshot in restricted storage contexts
      storageWriteFailed = true;
    }
  }
  for (const listener of listeners) {
    listener();
  }
}

function isUsableItem(value: unknown): value is RequirementItem {
  if (!value || typeof value !== "object") return false;
  const item = value as Partial<RequirementItem>;
  const requiredText = [
    item.key,
    item.productId,
    item.productName,
    item.variantId,
    item.variantLabel,
    item.unit,
  ];
  return (
    requiredText.every((text) => typeof text === "string" && text !== "") &&
    typeof item.quantity === "number" &&
    item.quantity > 0 &&
    (item.imageUrl == null || typeof item.imageUrl === "string") &&
    (item.moq == null || typeof item.moq === "number") &&
    (item.itemNote == null || typeof item.itemNote === "string")
  );
}

// Stored data can be corrupt or from an older release, so unusable entries are
// dropped instead of crashing every page that shows the list.
function parseStoredItems(raw: string): RequirementItem[] {
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter(isUsableItem) : [];
  } catch {
    return [];
  }
}

function readStoreItems(): RequirementItem[] {
  return parseStoredItems(getStoreSnapshot());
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

  const items = useMemo<RequirementItem[]>(
    () => parseStoredItems(rawSnapshot),
    [rawSnapshot]
  );

  const addRequirement = useCallback(
    (incoming: Omit<RequirementItem, "key">) => {
      const current = readStoreItems();

      const baseKey = buildRequirementKey(
        incoming.productId,
        incoming.variantId,
        incoming.unit
      );
      const incomingNote = incoming.itemNote?.trim() ?? "";

      // A different note is a different specification (e.g. another roll
      // length), so only identical requests are added together.
      const idx = current.findIndex(
        (x) =>
          buildRequirementKey(x.productId, x.variantId, x.unit) === baseKey &&
          (x.itemNote?.trim() ?? "") === incomingNote
      );
      let next: RequirementItem[];
      if (idx >= 0) {
        next = [...current];
        const existing = next[idx];
        next[idx] = {
          ...existing,
          ...incoming,
          key: existing.key,
          quantity: existing.quantity + incoming.quantity,
        };
      } else {
        let key = baseKey;
        for (let n = 2; current.some((x) => x.key === key); n += 1) {
          key = `${baseKey}::${n}`;
        }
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
    const current = readStoreItems();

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
    const current = readStoreItems();

    const next = current.map((item) =>
      item.key === key ? { ...item, itemNote } : item
    );
    writeStoreItems(next);
  }, []);

  const removeRequirement = useCallback((key: string) => {
    const current = readStoreItems();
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
