export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type InquiryStatus = "New" | "Contacted" | "Quotation Sent" | "Closed";

export type NotificationChannel =
  | "email_owner"
  | "email_customer"
  | "whatsapp_owner";

export type NotificationStatus = "sent" | "failed" | "skipped" | "pending";

export type AdminRole = "super_admin" | "admin";

export interface Database {
  public: {
    Tables: {
      categories: {
        Row: {
          id: string;
          name: string;
          slug: string;
          description: string | null;
          image_url: string | null;
          sort_order: number;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          slug: string;
          description?: string | null;
          image_url?: string | null;
          sort_order?: number;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          slug?: string;
          description?: string | null;
          image_url?: string | null;
          sort_order?: number;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      products: {
        Row: {
          id: string;
          category_id: string | null;
          name: string;
          slug: string;
          sku: string | null;
          short_description: string | null;
          description: string | null;
          brand: string;
          images: Json;
          specifications: Json;
          variants: Json;
          available_units: Json;
          minimum_order_quantity: number | null;
          colour: string | null;
          is_featured: boolean;
          is_active: boolean;
          sort_order: number;
          seo_title: string | null;
          seo_description: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          category_id?: string | null;
          name: string;
          slug: string;
          sku?: string | null;
          short_description?: string | null;
          description?: string | null;
          brand?: string;
          images?: Json;
          specifications?: Json;
          variants?: Json;
          available_units?: Json;
          minimum_order_quantity?: number | null;
          colour?: string | null;
          is_featured?: boolean;
          is_active?: boolean;
          sort_order?: number;
          seo_title?: string | null;
          seo_description?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          category_id?: string | null;
          name?: string;
          slug?: string;
          sku?: string | null;
          short_description?: string | null;
          description?: string | null;
          brand?: string;
          images?: Json;
          specifications?: Json;
          variants?: Json;
          available_units?: Json;
          minimum_order_quantity?: number | null;
          colour?: string | null;
          is_featured?: boolean;
          is_active?: boolean;
          sort_order?: number;
          seo_title?: string | null;
          seo_description?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "products_category_id_fkey";
            columns: ["category_id"];
            isOneToOne: false;
            referencedRelation: "categories";
            referencedColumns: ["id"];
          },
        ];
      };
      inquiries: {
        Row: {
          id: string;
          reference_number: string;
          customer_name: string;
          mobile_number: string;
          whatsapp_number: string | null;
          email: string | null;
          village: string | null;
          district: string | null;
          state: string | null;
          pincode: string | null;
          delivery_address: string | null;
          message: string | null;
          status: InquiryStatus;
          admin_notes: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          reference_number: string;
          customer_name: string;
          mobile_number: string;
          whatsapp_number?: string | null;
          email?: string | null;
          village?: string | null;
          district?: string | null;
          state?: string | null;
          pincode?: string | null;
          delivery_address?: string | null;
          message?: string | null;
          status?: InquiryStatus;
          admin_notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          reference_number?: string;
          customer_name?: string;
          mobile_number?: string;
          whatsapp_number?: string | null;
          email?: string | null;
          village?: string | null;
          district?: string | null;
          state?: string | null;
          pincode?: string | null;
          delivery_address?: string | null;
          message?: string | null;
          status?: InquiryStatus;
          admin_notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      inquiry_items: {
        Row: {
          id: string;
          inquiry_id: string;
          product_id: string | null;
          product_name_snapshot: string;
          variant_snapshot: Json;
          quantity: number;
          unit: string;
          specifications_snapshot: Json;
          created_at: string;
        };
        Insert: {
          id?: string;
          inquiry_id: string;
          product_id?: string | null;
          product_name_snapshot: string;
          variant_snapshot?: Json;
          quantity: number;
          unit: string;
          specifications_snapshot?: Json;
          created_at?: string;
        };
        Update: {
          id?: string;
          inquiry_id?: string;
          product_id?: string | null;
          product_name_snapshot?: string;
          variant_snapshot?: Json;
          quantity?: number;
          unit?: string;
          specifications_snapshot?: Json;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "inquiry_items_inquiry_id_fkey";
            columns: ["inquiry_id"];
            isOneToOne: false;
            referencedRelation: "inquiries";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "inquiry_items_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
        ];
      };
      notification_logs: {
        Row: {
          id: string;
          inquiry_id: string;
          channel: NotificationChannel;
          status: NotificationStatus;
          error_message: string | null;
          sent_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          inquiry_id: string;
          channel: NotificationChannel;
          status: NotificationStatus;
          error_message?: string | null;
          sent_at?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          inquiry_id?: string;
          channel?: NotificationChannel;
          status?: NotificationStatus;
          error_message?: string | null;
          sent_at?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "notification_logs_inquiry_id_fkey";
            columns: ["inquiry_id"];
            isOneToOne: false;
            referencedRelation: "inquiries";
            referencedColumns: ["id"];
          },
        ];
      };
      admin_profiles: {
        Row: {
          id: string;
          role: AdminRole;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          role?: AdminRole;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          role?: AdminRole;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      site_settings: {
        Row: {
          id: string;
          singleton_key: string;
          company_name: string;
          logo_url: string | null;
          announcement_text: string | null;
          contact_number: string | null;
          whatsapp_number: string | null;
          email: string | null;
          address: string | null;
          city: string | null;
          state: string | null;
          pincode: string | null;
          google_maps_embed_url: string | null;
          business_hours: string | null;
          about_intro: string | null;
          about_values: Json;
          social_links: Json;
          footer_content: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          singleton_key?: string;
          company_name?: string;
          logo_url?: string | null;
          announcement_text?: string | null;
          contact_number?: string | null;
          whatsapp_number?: string | null;
          email?: string | null;
          address?: string | null;
          city?: string | null;
          state?: string | null;
          pincode?: string | null;
          google_maps_embed_url?: string | null;
          business_hours?: string | null;
          about_intro?: string | null;
          about_values?: Json;
          social_links?: Json;
          footer_content?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          singleton_key?: string;
          company_name?: string;
          logo_url?: string | null;
          announcement_text?: string | null;
          contact_number?: string | null;
          whatsapp_number?: string | null;
          email?: string | null;
          address?: string | null;
          city?: string | null;
          state?: string | null;
          pincode?: string | null;
          google_maps_embed_url?: string | null;
          business_hours?: string | null;
          about_intro?: string | null;
          about_values?: Json;
          social_links?: Json;
          footer_content?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      is_admin: {
        Args: Record<string, never>;
        Returns: boolean;
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}
