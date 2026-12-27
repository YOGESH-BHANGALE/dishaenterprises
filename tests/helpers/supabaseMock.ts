import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";

export interface QueryResponse<T = unknown> {
  data: T;
  error: { message: string; code?: string } | null;
  count?: number | null;
}

type TableHandler = (ctx: {
  action: "select" | "insert" | "update" | "delete" | "upsert";
  payload?: unknown;
  filters: Array<{ op: string; col?: string; val?: unknown }>;
  range?: [number, number];
}) => Promise<QueryResponse> | QueryResponse;

export function createMockSupabaseClient(
  handlers: Record<string, TableHandler>,
  authOverrides?: {
    user?: { id: string; email?: string } | null;
    authError?: { message: string } | null;
  }
): SupabaseClient<Database> {
  return {
    auth: {
      getUser: async () => ({
        data: { user: authOverrides?.user ?? null },
        error: authOverrides?.authError ?? null,
      }),
    },
    from: (table: string) => {
      let action: "select" | "insert" | "update" | "delete" | "upsert" = "select";
      let payload: unknown;
      const filters: Array<{ op: string; col?: string; val?: unknown }> = [];
      let rangeVal: [number, number] | undefined;

      const execute = async () => {
        const handler = handlers[table];
        if (!handler) {
          return { data: null, error: null, count: 0 };
        }
        return handler({ action, payload, filters, range: rangeVal });
      };

      const builder: Record<string, unknown> = {
        select: () => builder,
        insert: (data: unknown) => {
          action = "insert";
          payload = data;
          return builder;
        },
        update: (data: unknown) => {
          action = "update";
          payload = data;
          return builder;
        },
        upsert: (data: unknown) => {
          action = "upsert";
          payload = data;
          return builder;
        },
        delete: () => {
          action = "delete";
          return builder;
        },
        eq: (col: string, val: unknown) => {
          filters.push({ op: "eq", col, val });
          return builder;
        },
        neq: (col: string, val: unknown) => {
          filters.push({ op: "neq", col, val });
          return builder;
        },
        in: (col: string, val: unknown) => {
          filters.push({ op: "in", col, val });
          return builder;
        },
        gte: (col: string, val: unknown) => {
          filters.push({ op: "gte", col, val });
          return builder;
        },
        lte: (col: string, val: unknown) => {
          filters.push({ op: "lte", col, val });
          return builder;
        },
        or: (expr: string) => {
          filters.push({ op: "or", val: expr });
          return builder;
        },
        order: () => builder,
        limit: () => builder,
        range: (from: number, to: number) => {
          rangeVal = [from, to];
          return builder;
        },
        single: () => execute(),
        maybeSingle: () => execute(),
        then: (
          onFulfilled?: (v: QueryResponse) => unknown,
          onRejected?: (e: unknown) => unknown
        ) => execute().then(onFulfilled, onRejected),
      };

      return builder;
    },
  } as unknown as SupabaseClient<Database>;
}
