import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  Database,
  InquiryStatus,
  NotificationChannel,
  NotificationStatus,
} from "@/types/database";
import {
  mapInquiryRowToEntity,
  type InquiryEntity,
  type InquiryInsert,
  type InquiryItemInsert,
  type InquiryItemRow,
  type InquiryUpdate,
  type NotificationLogRow,
} from "@/models/inquiry.model";
import type { DashboardStats } from "@/models/admin.model";
import {
  isMissingRowError,
  NotFoundError,
  RequestValidationError,
} from "@/lib/utils/errors";
import {
  buildSearchFilter,
  RANGE_NOT_SATISFIABLE,
  toPositiveInt,
} from "@/lib/utils/postgrest";

export interface InquiryListFilter {
  search?: string;
  status?: InquiryStatus | "all";
  dateFrom?: string;
  dateTo?: string;
  page?: number;
  pageSize?: number;
}

export interface PaginatedInquiriesResult {
  items: InquiryEntity[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

/** The admin area shows India time, so a filter day is an India day, not a UTC day. */
function indiaDayBoundary(day: string, time: string): string {
  const instant = new Date(`${day}T${time}+05:30`);
  if (Number.isNaN(instant.getTime())) {
    throw new RequestValidationError("Enter dates in the format YYYY-MM-DD.");
  }
  return instant.toISOString();
}

export class InquiryRepository {
  async createInquiryWithItems(
    inquiryInsert: InquiryInsert,
    itemsInsert: Omit<InquiryItemInsert, "inquiry_id">[],
    client: SupabaseClient<Database>
  ): Promise<InquiryEntity> {
    const { data: inquiryRow, error: inquiryError } = await client
      .from("inquiries")
      .insert(inquiryInsert)
      .select("*")
      .single();

    if (inquiryError || !inquiryRow) {
      throw new Error(inquiryError?.message || "Failed to persist inquiry record.");
    }

    const itemsPayload: InquiryItemInsert[] = itemsInsert.map((item) => ({
      ...item,
      inquiry_id: inquiryRow.id,
    }));

    const { data: insertedItems, error: itemsError } = await client
      .from("inquiry_items")
      .insert(itemsPayload)
      .select("*");

    if (itemsError) {
      // Compensating cleanup to avoid orphaned inquiry without line items
      const { error: cleanupError } = await client
        .from("inquiries")
        .delete()
        .eq("id", inquiryRow.id);
      if (cleanupError) {
        console.error(
          `[inquiries] ${inquiryRow.reference_number} was saved without its items and could not be removed:`,
          cleanupError.message
        );
      }
      throw new Error(`Failed to persist inquiry items: ${itemsError.message}`);
    }

    return mapInquiryRowToEntity(inquiryRow, insertedItems ?? [], []);
  }

  /** Without this an enquiry whose items failed to load looks like one with no products. */
  private assertRelatedRowsLoaded(
    itemsError: { message: string } | null,
    logsError: { message: string } | null
  ): void {
    const error = itemsError ?? logsError;
    if (error) {
      throw new Error(`Failed to fetch inquiry details: ${error.message}`);
    }
  }

  async findAllInquiries(
    filters: InquiryListFilter = {},
    client: SupabaseClient<Database>
  ): Promise<PaginatedInquiriesResult> {
    const page = toPositiveInt(filters.page, 1, 1_000_000);
    const pageSize = toPositiveInt(filters.pageSize, 25, 100);
    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;

    let query = client
      .from("inquiries")
      .select("*", { count: "exact" })
      .order("created_at", { ascending: false })
      .order("id", { ascending: true });

    if (filters.status && filters.status !== "all") {
      query = query.eq("status", filters.status);
    }

    if (filters.dateFrom) {
      query = query.gte(
        "created_at",
        indiaDayBoundary(filters.dateFrom, "00:00:00.000")
      );
    }

    if (filters.dateTo) {
      query = query.lte(
        "created_at",
        indiaDayBoundary(filters.dateTo, "23:59:59.999")
      );
    }

    const term = filters.search?.trim();
    if (term) {
      query = query.or(
        buildSearchFilter(
          ["customer_name", "mobile_number", "reference_number"],
          term
        )
      );
    }

    const { data: rows, error, count } = await query.range(from, to);

    if (error) {
      if (error.code === RANGE_NOT_SATISFIABLE && page > 1) {
        const firstPage = await this.findAllInquiries({ ...filters, page: 1 }, client);
        return { ...firstPage, items: [], page };
      }
      throw new Error(`Failed to fetch inquiries: ${error.message}`);
    }

    const inquiryRows = rows ?? [];
    if (inquiryRows.length === 0) {
      const matching = count ?? 0;
      return {
        items: [],
        total: matching,
        page,
        pageSize,
        totalPages: Math.ceil(matching / pageSize),
      };
    }

    const inquiryIds = inquiryRows.map((row) => row.id);

    // Batch fetch items and notification logs to eliminate N+1 queries
    const [itemsRes, logsRes] = await Promise.all([
      client
        .from("inquiry_items")
        .select("*")
        .in("inquiry_id", inquiryIds)
        .order("created_at", { ascending: true }),
      client
        .from("notification_logs")
        .select("*")
        .in("inquiry_id", inquiryIds)
        .order("created_at", { ascending: false }),
    ]);
    this.assertRelatedRowsLoaded(itemsRes.error, logsRes.error);

    const itemsByInquiry = new Map<string, InquiryItemRow[]>();
    for (const item of itemsRes.data ?? []) {
      const bucket = itemsByInquiry.get(item.inquiry_id) ?? [];
      bucket.push(item);
      itemsByInquiry.set(item.inquiry_id, bucket);
    }

    const logsByInquiry = new Map<string, NotificationLogRow[]>();
    for (const log of logsRes.data ?? []) {
      const bucket = logsByInquiry.get(log.inquiry_id) ?? [];
      bucket.push(log);
      logsByInquiry.set(log.inquiry_id, bucket);
    }

    const entities = inquiryRows.map((row) =>
      mapInquiryRowToEntity(
        row,
        itemsByInquiry.get(row.id) ?? [],
        logsByInquiry.get(row.id) ?? []
      )
    );

    const total = count ?? entities.length;
    return {
      items: entities,
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
    };
  }

  async findById(
    id: string,
    client: SupabaseClient<Database>
  ): Promise<InquiryEntity | null> {
    const { data: row, error } = await client
      .from("inquiries")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (isMissingRowError(error)) return null;
    if (error) {
      throw new Error(`Failed to fetch inquiry: ${error.message}`);
    }
    if (!row) return null;

    const [itemsRes, logsRes] = await Promise.all([
      client
        .from("inquiry_items")
        .select("*")
        .eq("inquiry_id", id)
        .order("created_at", { ascending: true }),
      client
        .from("notification_logs")
        .select("*")
        .eq("inquiry_id", id)
        .order("created_at", { ascending: false }),
    ]);
    this.assertRelatedRowsLoaded(itemsRes.error, logsRes.error);

    return mapInquiryRowToEntity(row, itemsRes.data ?? [], logsRes.data ?? []);
  }

  async findByReferenceNumber(
    referenceNumber: string,
    client: SupabaseClient<Database>
  ): Promise<InquiryEntity | null> {
    const { data: row, error } = await client
      .from("inquiries")
      .select("*")
      .eq("reference_number", referenceNumber)
      .maybeSingle();

    if (error) {
      throw new Error(`Failed to fetch inquiry by reference: ${error.message}`);
    }
    if (!row) return null;

    const [itemsRes, logsRes] = await Promise.all([
      client.from("inquiry_items").select("*").eq("inquiry_id", row.id),
      client.from("notification_logs").select("*").eq("inquiry_id", row.id),
    ]);
    this.assertRelatedRowsLoaded(itemsRes.error, logsRes.error);

    return mapInquiryRowToEntity(row, itemsRes.data ?? [], logsRes.data ?? []);
  }

  async updateStatusAndNotes(
    id: string,
    payload: Pick<InquiryUpdate, "status" | "admin_notes">,
    client: SupabaseClient<Database>
  ): Promise<InquiryEntity> {
    const { data, error } = await client
      .from("inquiries")
      .update(payload)
      .eq("id", id)
      .select("*")
      .single();

    if (isMissingRowError(error)) {
      throw new NotFoundError("Enquiry not found.");
    }
    if (error || !data) {
      throw new Error(error?.message || "Failed to update inquiry.");
    }

    const updated = await this.findById(id, client);
    if (!updated) {
      throw new Error("Updated inquiry could not be reloaded.");
    }
    return updated;
  }

  async insertNotificationLog(
    entry: {
      inquiryId: string;
      channel: NotificationChannel;
      status: NotificationStatus;
      errorMessage?: string | null;
      sentAt?: string | null;
    },
    client: SupabaseClient<Database>
  ): Promise<void> {
    const { error } = await client.from("notification_logs").insert({
      inquiry_id: entry.inquiryId,
      channel: entry.channel,
      status: entry.status,
      error_message: entry.errorMessage ?? null,
      sent_at: entry.sentAt ?? null,
    });

    if (error) {
      // Do not throw and lose parent flow if log insert fails, just log diagnostics
      console.error("[notification_logs] insert error:", error.message);
    }
  }

  async getDashboardOverview(client: SupabaseClient<Database>): Promise<{
    stats: DashboardStats;
    recentEnquiries: InquiryEntity[];
  }> {
    // Counted by the database: fetching rows to count them stops at Supabase's
    // default limit of 1000 rows per request.
    const exact = { count: "exact", head: true } as const;
    const countRows = async (
      request: PromiseLike<{
        count: number | null;
        error: { message: string } | null;
      }>
    ): Promise<number> => {
      const { count, error } = await request;
      if (error) {
        throw new Error(`Failed to load dashboard counts: ${error.message}`);
      }
      return count ?? 0;
    };
    const countEnquiries = (status: InquiryStatus) =>
      countRows(
        client.from("inquiries").select("id", exact).eq("status", status)
      );

    const [
      totalProducts,
      activeProducts,
      totalCategories,
      newEnquiries,
      contactedEnquiries,
      quotationSentEnquiries,
      closedEnquiries,
      recentRes,
    ] = await Promise.all([
      countRows(client.from("products").select("id", exact)),
      countRows(client.from("products").select("id", exact).eq("is_active", true)),
      countRows(client.from("categories").select("id", exact)),
      countEnquiries("New"),
      countEnquiries("Contacted"),
      countEnquiries("Quotation Sent"),
      countEnquiries("Closed"),
      this.findAllInquiries({ page: 1, pageSize: 6 }, client),
    ]);

    const stats: DashboardStats = {
      totalProducts,
      activeProducts,
      totalCategories,
      newEnquiries,
      contactedEnquiries,
      quotationSentEnquiries,
      closedEnquiries,
    };

    return {
      stats,
      recentEnquiries: recentRes.items,
    };
  }
}

export const inquiryRepository = new InquiryRepository();
