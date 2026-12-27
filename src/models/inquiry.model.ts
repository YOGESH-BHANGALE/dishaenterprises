import type {
  Database,
  InquiryStatus,
  Json,
  NotificationChannel,
  NotificationStatus,
} from "@/types/database";

export type InquiryRow = Database["public"]["Tables"]["inquiries"]["Row"];
export type InquiryInsert = Database["public"]["Tables"]["inquiries"]["Insert"];
export type InquiryUpdate = Database["public"]["Tables"]["inquiries"]["Update"];

export type InquiryItemRow = Database["public"]["Tables"]["inquiry_items"]["Row"];
export type InquiryItemInsert = Database["public"]["Tables"]["inquiry_items"]["Insert"];

export type NotificationLogRow =
  Database["public"]["Tables"]["notification_logs"]["Row"];

export interface VariantSnapshot {
  variantId?: string;
  label?: string;
  size?: string;
  sku?: string;
  diameter?: string;
  roll_length?: string;
  thickness?: string;
  material?: string;
  pressure_rating?: string;
  colour?: string;
}

export interface SpecificationsSnapshot {
  itemNote?: string;
  moq?: number | null;
  categoryName?: string;
  specs?: Array<{ label: string; value: string }>;
}

export interface InquiryItemEntity {
  id: string;
  inquiryId: string;
  productId: string | null;
  productNameSnapshot: string;
  variantSnapshot: VariantSnapshot;
  quantity: number;
  unit: string;
  specificationsSnapshot: SpecificationsSnapshot;
  createdAt: string;
}

export interface NotificationLogEntity {
  id: string;
  inquiryId: string;
  channel: NotificationChannel;
  status: NotificationStatus;
  errorMessage: string | null;
  sentAt: string | null;
  createdAt: string;
}

export interface InquiryEntity {
  id: string;
  referenceNumber: string;
  customerName: string;
  mobileNumber: string;
  whatsappNumber: string | null;
  email: string | null;
  village: string | null;
  district: string | null;
  state: string | null;
  pincode: string | null;
  deliveryAddress: string | null;
  message: string | null;
  status: InquiryStatus;
  adminNotes: string | null;
  items: InquiryItemEntity[];
  notificationLogs: NotificationLogEntity[];
  createdAt: string;
  updatedAt: string;
}

function asObject(value: Json): Record<string, Json | undefined> {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    return value as Record<string, Json | undefined>;
  }
  return {};
}

export function mapInquiryItemRowToEntity(row: InquiryItemRow): InquiryItemEntity {
  const variant = asObject(row.variant_snapshot);
  const specs = asObject(row.specifications_snapshot);

  return {
    id: row.id,
    inquiryId: row.inquiry_id,
    productId: row.product_id,
    productNameSnapshot: row.product_name_snapshot,
    variantSnapshot: {
      variantId: typeof variant.variantId === "string" ? variant.variantId : undefined,
      label: typeof variant.label === "string" ? variant.label : undefined,
      size: typeof variant.size === "string" ? variant.size : undefined,
      sku: typeof variant.sku === "string" ? variant.sku : undefined,
      diameter: typeof variant.diameter === "string" ? variant.diameter : undefined,
      roll_length:
        typeof variant.roll_length === "string" ? variant.roll_length : undefined,
      thickness: typeof variant.thickness === "string" ? variant.thickness : undefined,
      material: typeof variant.material === "string" ? variant.material : undefined,
      pressure_rating:
        typeof variant.pressure_rating === "string"
          ? variant.pressure_rating
          : undefined,
      colour: typeof variant.colour === "string" ? variant.colour : undefined,
    },
    quantity: Number(row.quantity),
    unit: row.unit,
    specificationsSnapshot: {
      itemNote: typeof specs.itemNote === "string" ? specs.itemNote : undefined,
      moq: typeof specs.moq === "number" ? specs.moq : null,
      categoryName:
        typeof specs.categoryName === "string" ? specs.categoryName : undefined,
      specs: Array.isArray(specs.specs)
        ? (specs.specs as Array<{ label: string; value: string }>)
        : undefined,
    },
    createdAt: row.created_at,
  };
}

export function mapNotificationLogRowToEntity(
  row: NotificationLogRow
): NotificationLogEntity {
  return {
    id: row.id,
    inquiryId: row.inquiry_id,
    channel: row.channel,
    status: row.status,
    errorMessage: row.error_message,
    sentAt: row.sent_at,
    createdAt: row.created_at,
  };
}

export function mapInquiryRowToEntity(
  row: InquiryRow,
  items: InquiryItemRow[] = [],
  logs: NotificationLogRow[] = []
): InquiryEntity {
  return {
    id: row.id,
    referenceNumber: row.reference_number,
    customerName: row.customer_name,
    mobileNumber: row.mobile_number,
    whatsappNumber: row.whatsapp_number,
    email: row.email,
    village: row.village,
    district: row.district,
    state: row.state,
    pincode: row.pincode,
    deliveryAddress: row.delivery_address,
    message: row.message,
    status: row.status,
    adminNotes: row.admin_notes,
    items: items.map(mapInquiryItemRowToEntity),
    notificationLogs: logs.map(mapNotificationLogRowToEntity),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/**
 * Requirement List item persisted in client state before submission.
 */
export interface RequirementItem {
  key: string; // `${productId}::${variantId || 'default'}::${unit}`
  productId: string;
  productSlug: string;
  productName: string;
  categoryName: string | null;
  imageUrl: string | null;
  variantId: string;
  variantLabel: string;
  variantDetails?: VariantSnapshot;
  quantity: number;
  unit: string;
  moq: number | null;
  itemNote?: string;
}
