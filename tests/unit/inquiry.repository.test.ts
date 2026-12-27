import { afterEach, describe, expect, it, vi } from "vitest";
import { NotFoundError, RequestValidationError } from "@/lib/utils/errors";
import { InquiryRepository } from "@/repositories/inquiry.repository";
import { createRecordingClient, PAST_LAST_ROW } from "../helpers/recordingClient";
import { createMockSupabaseClient } from "../helpers/supabaseMock";

const inquiryRow = {
  id: "inq-1",
  reference_number: "DE-20260101-AB12",
  customer_name: "Ramesh Patil",
  mobile_number: "+919812345678",
  status: "New",
  created_at: "2026-01-01T00:00:00Z",
  updated_at: "2026-01-01T00:00:00Z",
};
const newInquiry = {
  reference_number: "DE-20260101-AB12",
  customer_name: "Ramesh Patil",
  mobile_number: "+919812345678",
};
const newItem = { product_name_snapshot: "Grommet", quantity: 5, unit: "Pieces" };

describe("InquiryRepository", () => {
  const repo = new InquiryRepository();
  afterEach(() => vi.restoreAllMocks());

  it("quotes search text so it cannot add filter conditions", async () => {
    const { client, requests } = createRecordingClient(() => ({ count: 0 }));
    await repo.findAllInquiries({ search: "x,status.eq.Closed)" }, client);
    expect(requests[0].params.get("or")).toBe(
      '(customer_name.ilike."%x,status.eq.Closed)%",mobile_number.ilike."%x,status.eq.Closed)%",reference_number.ilike."%x,status.eq.Closed)%")'
    );
  });

  it("filters by India days, matching the dates the admin area shows", async () => {
    const { client, requests } = createRecordingClient(() => ({ count: 0 }));
    await repo.findAllInquiries(
      { dateFrom: "2026-03-10", dateTo: "2026-03-10" },
      client
    );
    expect(requests[0].params.getAll("created_at")).toEqual([
      "gte.2026-03-09T18:30:00.000Z",
      "lte.2026-03-10T18:29:59.999Z",
    ]);
    await expect(
      repo.findAllInquiries({ dateFrom: "yesterday" }, client)
    ).rejects.toBeInstanceOf(RequestValidationError);
  });

  it("returns an empty page with the real totals when the page is past the end", async () => {
    const { client } = createRecordingClient(({ table, params }) => {
      if (table !== "inquiries") return {};
      return params.get("offset") === "0"
        ? { body: [inquiryRow], count: 30 }
        : PAST_LAST_ROW;
    });
    await expect(
      repo.findAllInquiries({ page: 9, pageSize: 25 }, client)
    ).resolves.toEqual({ items: [], total: 30, page: 9, pageSize: 25, totalPages: 2 });
  });

  it.each(["inquiry_items", "notification_logs"])(
    "fails when %s cannot be read, rather than showing none",
    async (table) => {
      const client = createMockSupabaseClient({
        inquiries: ({ range }) => ({
          data: range ? [inquiryRow] : inquiryRow,
          error: null,
          count: 1,
        }),
        [table]: () => ({ data: null, error: { message: "timeout" } }),
      });
      await expect(repo.findById("inq-1", client)).rejects.toThrow("timeout");
      await expect(repo.findAllInquiries({}, client)).rejects.toThrow("timeout");
    }
  );

  it("treats an id that matches nothing as not found", async () => {
    const client = createMockSupabaseClient({
      inquiries: ({ action }) => ({
        data: null,
        error:
          action === "update"
            ? { message: "0 rows", code: "PGRST116" }
            : { message: "invalid input syntax for type uuid", code: "22P02" },
      }),
    });
    await expect(repo.findById("nope", client)).resolves.toBeNull();
    await expect(
      repo.updateStatusAndNotes("nope", { status: "Closed" }, client)
    ).rejects.toBeInstanceOf(NotFoundError);
  });

  it("updates only the fields it is given", async () => {
    let written: unknown;
    const client = createMockSupabaseClient({
      inquiries: ({ action, payload }) => {
        if (action === "update") written = payload;
        return { data: inquiryRow, error: null };
      },
    });
    await repo.updateStatusAndNotes("inq-1", { status: "Contacted" }, client);
    expect(written).toEqual({ status: "Contacted" });
  });

  it("removes the enquiry when its items fail, and logs it if that fails too", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    let deletedId: unknown;
    const client = createMockSupabaseClient({
      inquiries: ({ action, filters }) => {
        if (action !== "delete") return { data: inquiryRow, error: null };
        deletedId = filters[0].val;
        return { data: null, error: { message: "connection lost" } };
      },
      inquiry_items: () => ({ data: null, error: { message: "bad item" } }),
    });
    await expect(
      repo.createInquiryWithItems(newInquiry, [newItem], client)
    ).rejects.toThrow("bad item");
    expect(deletedId).toBe("inq-1");
    expect(log).toHaveBeenCalledWith(
      expect.stringContaining("DE-20260101-AB12"),
      "connection lost"
    );
  });

  it("keeps the database message, which the service reads to retry a taken reference", async () => {
    const message =
      'duplicate key value violates unique constraint "inquiries_reference_number_key"';
    const client = createMockSupabaseClient({
      inquiries: () => ({ data: null, error: { message, code: "23505" } }),
    });
    await expect(
      repo.createInquiryWithItems(newInquiry, [newItem], client)
    ).rejects.toThrow(message);
  });

  it("takes dashboard counts from the database, not from the rows returned", async () => {
    const { client, requests } = createRecordingClient(({ table, params }) => {
      if (table === "products") return { count: params.has("is_active") ? 1100 : 1200 };
      if (table === "categories") return { count: 7 };
      const status = params.get("status");
      return { count: status === "eq.New" ? 1500 : status === "eq.Closed" ? 2400 : 3 };
    });
    const { stats } = await repo.getDashboardOverview(client);
    expect(stats).toEqual({
      totalProducts: 1200,
      activeProducts: 1100,
      totalCategories: 7,
      newEnquiries: 1500,
      contactedEnquiries: 3,
      quotationSentEnquiries: 3,
      closedEnquiries: 2400,
    });
    expect(requests.filter((r) => r.method === "HEAD")).toHaveLength(7);
  });

  it("fails the dashboard on a count error instead of showing zero", async () => {
    const client = createMockSupabaseClient({
      products: () => ({ data: null, error: { message: "timeout" } }),
    });
    await expect(repo.getDashboardOverview(client)).rejects.toThrow("timeout");
  });
});
