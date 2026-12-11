// Tipos escritos a mano a partir de supabase/migrations/*.sql mientras no hay
// un proyecto Supabase enlazado. En cuanto exista, sustituir por:
//   supabase gen types typescript --project-id <id> > src/types/database.ts
// Cubre las tablas usadas por el código actual; se amplía módulo a módulo.

export type Json = string | number | boolean | null | { [key: string]: Json } | Json[];

export interface Database {
  public: {
    Tables: {
      company_settings: {
        Row: {
          id: boolean;
          legal_name: string;
          commercial_name: string;
          tax_id: string | null;
          address: string | null;
          phone: string | null;
          email: string | null;
          default_timezone: string;
          default_locale: string;
          default_currency: string;
          default_vat_rate: number;
          logo_url: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["company_settings"]["Row"]>;
        Update: Partial<Database["public"]["Tables"]["company_settings"]["Row"]>;
        Relationships: [];
      };
      locations: {
        Row: {
          id: string;
          slug: string;
          name: string;
          address: string | null;
          phone: string | null;
          email: string | null;
          timezone: string;
          photos: Json;
          booking_policy: string | null;
          business_hours: Json;
          is_active: boolean;
          display_order: number;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["locations"]["Row"]> & { name: string; slug: string };
        Update: Partial<Database["public"]["Tables"]["locations"]["Row"]>;
        Relationships: [];
      };
      roles: {
        Row: { id: string; key: string; name: string; description: string | null; created_at: string };
        Insert: Partial<Database["public"]["Tables"]["roles"]["Row"]> & { key: string; name: string };
        Update: Partial<Database["public"]["Tables"]["roles"]["Row"]>;
        Relationships: [];
      };
      permissions: {
        Row: { id: string; key: string; description: string | null };
        Insert: Partial<Database["public"]["Tables"]["permissions"]["Row"]> & { key: string };
        Update: Partial<Database["public"]["Tables"]["permissions"]["Row"]>;
        Relationships: [];
      };
      role_permissions: {
        Row: { role_id: string; permission_id: string };
        Insert: Database["public"]["Tables"]["role_permissions"]["Row"];
        Update: Partial<Database["public"]["Tables"]["role_permissions"]["Row"]>;
        Relationships: [];
      };
      profiles: {
        Row: {
          id: string;
          role_id: string;
          full_name: string;
          email: string | null;
          phone: string | null;
          avatar_url: string | null;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["profiles"]["Row"]> & { id: string; role_id: string; full_name: string };
        Update: Partial<Database["public"]["Tables"]["profiles"]["Row"]>;
        Relationships: [];
      };
      user_locations: {
        Row: { user_id: string; location_id: string };
        Insert: Database["public"]["Tables"]["user_locations"]["Row"];
        Update: Partial<Database["public"]["Tables"]["user_locations"]["Row"]>;
        Relationships: [];
      };
      staff: {
        Row: {
          id: string;
          profile_id: string | null;
          display_name: string;
          photo_url: string | null;
          phone: string | null;
          email: string | null;
          position: string | null;
          specialties: string[];
          calendar_color: string;
          hire_date: string | null;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["staff"]["Row"]> & { display_name: string };
        Update: Partial<Database["public"]["Tables"]["staff"]["Row"]>;
        Relationships: [];
      };
      staff_locations: {
        Row: { staff_id: string; location_id: string };
        Insert: Database["public"]["Tables"]["staff_locations"]["Row"];
        Update: Partial<Database["public"]["Tables"]["staff_locations"]["Row"]>;
        Relationships: [];
      };
      staff_schedules: {
        Row: {
          id: string;
          staff_id: string;
          location_id: string;
          weekday: number;
          start_time: string;
          end_time: string;
          effective_from: string;
          effective_to: string | null;
          created_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["staff_schedules"]["Row"]> & {
          staff_id: string;
          location_id: string;
          weekday: number;
          start_time: string;
          end_time: string;
        };
        Update: Partial<Database["public"]["Tables"]["staff_schedules"]["Row"]>;
        Relationships: [];
      };
      staff_absences: {
        Row: {
          id: string;
          staff_id: string;
          location_id: string | null;
          type: "vacation" | "sick_leave" | "break" | "other";
          starts_at: string;
          ends_at: string;
          note: string | null;
          created_by: string | null;
          created_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["staff_absences"]["Row"]> & {
          staff_id: string;
          type: "vacation" | "sick_leave" | "break" | "other";
          starts_at: string;
          ends_at: string;
        };
        Update: Partial<Database["public"]["Tables"]["staff_absences"]["Row"]>;
        Relationships: [];
      };
      staff_services: {
        Row: { staff_id: string; service_id: string };
        Insert: Database["public"]["Tables"]["staff_services"]["Row"];
        Update: Partial<Database["public"]["Tables"]["staff_services"]["Row"]>;
        Relationships: [];
      };
      reviews: {
        Row: {
          id: string;
          appointment_id: string;
          location_id: string;
          customer_id: string;
          staff_id: string | null;
          rating: number;
          comment: string | null;
          created_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["reviews"]["Row"]> & {
          appointment_id: string;
          location_id: string;
          customer_id: string;
          rating: number;
        };
        Update: Partial<Database["public"]["Tables"]["reviews"]["Row"]>;
        Relationships: [];
      };
      customers: {
        Row: {
          id: string;
          home_location_id: string | null;
          preferred_staff_id: string | null;
          first_name: string;
          last_name: string | null;
          phone: string | null;
          email: string | null;
          birth_date: string | null;
          notes: string | null;
          tags: string[];
          registered_at: string;
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
          merged_into_id: string | null;
        };
        Insert: Partial<Database["public"]["Tables"]["customers"]["Row"]> & { first_name: string };
        Update: Partial<Database["public"]["Tables"]["customers"]["Row"]>;
        Relationships: [];
      };
      service_categories: {
        Row: { id: string; name: string; display_order: number; created_at: string };
        Insert: Partial<Database["public"]["Tables"]["service_categories"]["Row"]> & { name: string };
        Update: Partial<Database["public"]["Tables"]["service_categories"]["Row"]>;
        Relationships: [];
      };
      services: {
        Row: {
          id: string;
          category_id: string;
          name: string;
          description: string | null;
          photo_url: string | null;
          duration_minutes: number;
          prep_minutes: number;
          cleanup_minutes: number;
          commission_type: "percentage" | "fixed" | null;
          commission_value: number | null;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["services"]["Row"]> & {
          category_id: string;
          name: string;
          duration_minutes: number;
        };
        Update: Partial<Database["public"]["Tables"]["services"]["Row"]>;
        Relationships: [];
      };
      location_services: {
        Row: {
          id: string;
          service_id: string;
          location_id: string;
          price: number;
          vat_rate: number;
          is_active: boolean;
        };
        Insert: Partial<Database["public"]["Tables"]["location_services"]["Row"]> & {
          service_id: string;
          location_id: string;
          price: number;
        };
        Update: Partial<Database["public"]["Tables"]["location_services"]["Row"]>;
        Relationships: [];
      };
      resources: {
        Row: {
          id: string;
          location_id: string;
          name: string;
          type: string;
          is_active: boolean;
        };
        Insert: Partial<Database["public"]["Tables"]["resources"]["Row"]> & {
          location_id: string;
          name: string;
        };
        Update: Partial<Database["public"]["Tables"]["resources"]["Row"]>;
        Relationships: [];
      };
      service_resources: {
        Row: { service_id: string; resource_id: string };
        Insert: Database["public"]["Tables"]["service_resources"]["Row"];
        Update: Partial<Database["public"]["Tables"]["service_resources"]["Row"]>;
        Relationships: [];
      };
      appointments: {
        Row: {
          id: string;
          location_id: string;
          customer_id: string;
          status: "pending" | "confirmed" | "checked_in" | "in_progress" | "completed" | "cancelled" | "no_show";
          payment_status: "unpaid" | "partial" | "paid";
          source: "admin" | "online" | "phone";
          notes: string | null;
          created_by: string | null;
          cancelled_at: string | null;
          cancel_reason: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["appointments"]["Row"]> & {
          location_id: string;
          customer_id: string;
        };
        Update: Partial<Database["public"]["Tables"]["appointments"]["Row"]>;
        Relationships: [];
      };
      appointment_services: {
        Row: {
          id: string;
          appointment_id: string;
          service_id: string;
          staff_id: string;
          starts_at: string;
          ends_at: string;
          price: number;
          vat_rate: number;
          duration_minutes: number;
          status: "pending" | "confirmed" | "completed" | "cancelled";
          created_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["appointment_services"]["Row"]> & {
          appointment_id: string;
          service_id: string;
          staff_id: string;
          starts_at: string;
          ends_at: string;
          price: number;
          duration_minutes: number;
        };
        Update: Partial<Database["public"]["Tables"]["appointment_services"]["Row"]>;
        Relationships: [];
      };
      appointment_allocations: {
        Row: {
          id: string;
          appointment_service_id: string;
          resource_id: string;
          starts_at: string;
          ends_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["appointment_allocations"]["Row"]> & {
          appointment_service_id: string;
          resource_id: string;
          starts_at: string;
          ends_at: string;
        };
        Update: Partial<Database["public"]["Tables"]["appointment_allocations"]["Row"]>;
        Relationships: [];
      };
      sales: {
        Row: {
          id: string;
          location_id: string;
          customer_id: string | null;
          appointment_id: string | null;
          staff_id: string | null;
          status: "open" | "completed" | "refunded" | "partially_refunded" | "cancelled";
          subtotal: number;
          discount_total: number;
          tax_total: number;
          tip_total: number;
          total: number;
          payment_status: "unpaid" | "partial" | "paid";
          created_by: string | null;
          created_at: string;
          closed_at: string | null;
        };
        Insert: Partial<Database["public"]["Tables"]["sales"]["Row"]> & {
          location_id: string;
        };
        Update: Partial<Database["public"]["Tables"]["sales"]["Row"]>;
        Relationships: [];
      };
      sale_items: {
        Row: {
          id: string;
          sale_id: string;
          item_type: "service" | "product" | "package";
          reference_id: string | null;
          description: string;
          quantity: number;
          unit_price: number;
          vat_rate: number;
          discount: number;
          commission_staff_id: string | null;
          total: number;
        };
        Insert: Partial<Database["public"]["Tables"]["sale_items"]["Row"]> & {
          sale_id: string;
          item_type: "service" | "product" | "package";
          description: string;
          quantity: number;
          unit_price: number;
          total: number;
        };
        Update: Partial<Database["public"]["Tables"]["sale_items"]["Row"]>;
        Relationships: [];
      };
      payments: {
        Row: {
          id: string;
          sale_id: string;
          method: "cash" | "card" | "bizum" | "transfer" | "online";
          amount: number;
          status: "pending" | "completed" | "failed";
          reference: string | null;
          processed_at: string;
          created_by: string | null;
        };
        Insert: Partial<Database["public"]["Tables"]["payments"]["Row"]> & {
          sale_id: string;
          method: "cash" | "card" | "bizum" | "transfer" | "online";
          amount: number;
        };
        Update: Partial<Database["public"]["Tables"]["payments"]["Row"]>;
        Relationships: [];
      };
      cash_registers: {
        Row: {
          id: string;
          location_id: string;
          name: string;
        };
        Insert: Partial<Database["public"]["Tables"]["cash_registers"]["Row"]> & {
          location_id: string;
        };
        Update: Partial<Database["public"]["Tables"]["cash_registers"]["Row"]>;
        Relationships: [];
      };
      cash_sessions: {
        Row: {
          id: string;
          cash_register_id: string;
          opened_by: string | null;
          opened_at: string;
          opening_balance: number;
          closed_by: string | null;
          closed_at: string | null;
          closing_balance_declared: number | null;
          closing_balance_expected: number | null;
          difference: number | null;
          status: "open" | "closed";
          notes: string | null;
        };
        Insert: Partial<Database["public"]["Tables"]["cash_sessions"]["Row"]> & {
          cash_register_id: string;
        };
        Update: Partial<Database["public"]["Tables"]["cash_sessions"]["Row"]>;
        Relationships: [];
      };
      cash_movements: {
        Row: {
          id: string;
          cash_session_id: string;
          type: "income" | "expense" | "withdrawal" | "sale_payment";
          method: "cash" | "card" | "bizum" | "transfer" | "other";
          amount: number;
          concept: string;
          reference_sale_id: string | null;
          created_by: string | null;
          created_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["cash_movements"]["Row"]> & {
          cash_session_id: string;
          type: "income" | "expense" | "withdrawal" | "sale_payment";
          method: "cash" | "card" | "bizum" | "transfer" | "other";
          amount: number;
          concept: string;
        };
        Update: Partial<Database["public"]["Tables"]["cash_movements"]["Row"]>;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      search_customers: {
        Args: { search_term: string | null; max_rows?: number };
        Returns: Database["public"]["Tables"]["customers"]["Row"][];
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}
