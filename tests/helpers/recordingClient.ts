import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";

export interface RecordedRequest {
  method: string;
  table: string;
  params: URLSearchParams;
  body: unknown;
}

interface StubbedReply {
  status?: number;
  body?: unknown;
  /** Total reported in the Content-Range header, as `count: "exact"` returns it. */
  count?: number;
}

/**
 * The real Supabase client with `fetch` replaced, so a test can check the query
 * that would be sent. Nothing leaves the process.
 */
export function createRecordingClient(
  reply: (request: RecordedRequest) => StubbedReply
) {
  const requests: RecordedRequest[] = [];
  const client = createClient<Database>("http://supabase.invalid", "test-key", {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      fetch: async (input, init) => {
        const url = new URL(String(input));
        const request: RecordedRequest = {
          method: init?.method ?? "GET",
          table: url.pathname.split("/").pop() ?? "",
          params: url.searchParams,
          body: init?.body ? JSON.parse(String(init.body)) : undefined,
        };
        requests.push(request);
        const { status = 200, body = [], count } = reply(request);
        return new Response(
          request.method === "HEAD" ? null : JSON.stringify(body),
          {
            status,
            headers: {
              "Content-Type": "application/json",
              ...(count === undefined ? {} : { "Content-Range": `*/${count}` }),
            },
          }
        );
      },
    },
  });
  return { client, requests };
}

/** PostgREST's answer when the offset is past the last row. */
export const PAST_LAST_ROW: StubbedReply = {
  status: 416,
  body: {
    code: "PGRST103",
    message: "Requested range not satisfiable",
    details: null,
    hint: null,
  },
};
