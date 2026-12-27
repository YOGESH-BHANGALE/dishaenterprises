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
      await client.from("inquiries").delete().eq("id", inquiryRow.id);
      throw new Error(`Failed to persist inquiry items: ${itemsError.message}`);
    }

    return mapInquiryRowToEntity(inquiryRow, insertedItems ?? [], []);
  }

  async findAllInquiries(
    filters: InquiryListFilter = {},
    client: SupabaseClient<Database>
  ): Promise<PaginatedInquiriesResult> {
    const page = Math.max(1, filters.page ?? 1);
    const pageSize = Math.min(100, Math.max(1, filters.pageSize ?? 25));
    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;

    let query = client
      .from("inquiries")
      .select("*", { count: "exact" })
      .order("created_at", { ascending: false });

    if (filters.status && filters.status !== "all") {
      query = query.eq("status", filters.status);
    }

    if (filters.dateFrom) {
      query = query.gte("created_at", `${filters.dateFrom}T00:00:00.000Z`);
    }

    if (filters.dateTo) {
      query = query.lte("created_at", `${filters.dateTo}T23:59:59.999Z`);
    }

    if (filters.search?.trim()) {
      const term = filters.search.trim().replace(/[%_]/g, "");
      if (term) {
        query = query.or(
          `customer_name.ilike.%${term}%,mobile_number.ilike.%${term}%,reference_number.ilike.%${term}%`
        );
      }
    }

    const { data: rows, error, count } = await query.range(from, to);

    if (error) {
      throw new Error(`Failed to fetch inquiries: ${error.message}`);
    }

    const inquiryRows = rows ?? [];
    if (inquiryRows.length === 0) {
      return {
        items: [],
        total: count ?? 0,
        page,
        pageSize,
        totalPages: 0,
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
    const [productsRes, categoriesRes, inquiriesRes, recentRes] =
      await Promise.all([
        client.from("products").select("id, is_active"),
        client.from("categories").select("id", { count: "exact", head: true }),
        client.from("inquiries").select("id, status"),
        this.findAllInquiries({ page: 1, pageSize: 6 }, client),
      ]);

    const products = productsRes.data ?? [];
    const inquiries = inquiriesRes.data ?? [];

    const stats: DashboardStats = {
      totalProducts: products.length,
      activeProducts: products.filter((p) => p.is_active).length,
      totalCategories: categoriesRes.count ?? 0,
      newEnquiries: inquiries.filter((i) => i.status === "New").length,
      contactedEnquiries: inquiries.filter((i) => i.status === "Contacted").length,
      quotationSentEnquiries: inquiries.filter(
        (i) => i.status === "Quotation Sent"
      ).length,
      closedEnquiries: inquiries.filter((i) => i.status === "Closed").length,
    };

    return {
      stats,
      recentEnquiries: recentRes.items,
    };
  }
}

export const inquiryRepository = new InquiryRepository();
