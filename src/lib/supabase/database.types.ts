export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export interface Database {
  public: {
    Tables: {
      organizers: {
        Row: {
          id: string;
          name: string;
          canonical_url: string | null;
          contact_url: string | null;
          notes: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          canonical_url?: string | null;
          contact_url?: string | null;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["organizers"]["Insert"]>;
        Relationships: [];
      };
      events: {
        Row: {
          id: string;
          organizer_id: string | null;
          title: string;
          date: string | null;
          region: string | null;
          application_url: string | null;
          source_url: string | null;
          price_text: string | null;
          price_man: number | null;
          price_woman: number | null;
          price_common: number | null;
          price_min: number | null;
          price_max: number | null;
          age_range_text: string | null;
          age_min: number | null;
          age_max: number | null;
          age_man_min: number | null;
          age_man_max: number | null;
          age_woman_min: number | null;
          age_woman_max: number | null;
          capacity: number | null;
          concept: string | null;
          gender_price_notes: string | null;
          freshness_status: "fresh" | "needs_review" | "stale" | "incomplete";
          approval_status: "candidate" | "approved" | "paused" | "rejected";
          approved_at: string | null;
          last_checked_at: string | null;
          next_check_at: string | null;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          organizer_id?: string | null;
          title: string;
          date?: string | null;
          region?: string | null;
          application_url?: string | null;
          source_url?: string | null;
          price_text?: string | null;
          price_man?: number | null;
          price_woman?: number | null;
          price_common?: number | null;
          price_min?: number | null;
          price_max?: number | null;
          age_range_text?: string | null;
          age_min?: number | null;
          age_max?: number | null;
          age_man_min?: number | null;
          age_man_max?: number | null;
          age_woman_min?: number | null;
          age_woman_max?: number | null;
          capacity?: number | null;
          concept?: string | null;
          gender_price_notes?: string | null;
          freshness_status?: "fresh" | "needs_review" | "stale" | "incomplete";
          approval_status?: "candidate" | "approved" | "paused" | "rejected";
          approved_at?: string | null;
          last_checked_at?: string | null;
          next_check_at?: string | null;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["events"]["Insert"]>;
        Relationships: [];
      };
      event_check_logs: {
        Row: {
          id: string;
          event_id: string;
          checked_at: string;
          result: "fresh" | "needs_review" | "stale" | "incomplete";
          notes: string | null;
          checked_by: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          event_id: string;
          checked_at?: string;
          result: "fresh" | "needs_review" | "stale" | "incomplete";
          notes?: string | null;
          checked_by?: string | null;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["event_check_logs"]["Insert"]>;
        Relationships: [];
      };
      profiles: {
        Row: {
          id: string;
          role: "authenticated_user" | "admin_operator";
          display_name: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          role?: "authenticated_user" | "admin_operator";
          display_name?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["profiles"]["Insert"]>;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: {
      source_approval_status: "candidate" | "approved" | "paused" | "rejected";
      freshness_status: "fresh" | "needs_review" | "stale" | "incomplete";
      user_role: "authenticated_user" | "admin_operator";
    };
    CompositeTypes: Record<string, never>;
  };
}
