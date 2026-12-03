/**
 * Supabase database types.
 *
 * HAND-WRITTEN to match supabase/migrations until a database is available to
 * generate from. Regenerate and overwrite this file with:
 *
 *   pnpm db:types        (local stack, needs Docker)
 *   pnpm db:types:remote (linked Supabase project)
 *
 * The shape follows `supabase gen types typescript` output so the swap is drop-in.
 */
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  __InternalSupabase: {
    PostgrestVersion: "13.0.5";
  };
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          first_name: string | null;
          birth_date: string | null;
          gender: Database["public"]["Enums"]["gender"] | null;
          pronouns: string | null;
          city: string | null;
          job: string | null;
          bio: string | null;
          intention: Database["public"]["Enums"]["intention"] | null;
          visibility: Database["public"]["Enums"]["visibility"];
          is_verified: boolean;
          is_seed: boolean;
          onboarded_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          first_name?: string | null;
          birth_date?: string | null;
          gender?: Database["public"]["Enums"]["gender"] | null;
          pronouns?: string | null;
          city?: string | null;
          job?: string | null;
          bio?: string | null;
          intention?: Database["public"]["Enums"]["intention"] | null;
          visibility?: Database["public"]["Enums"]["visibility"];
          is_verified?: boolean;
          is_seed?: boolean;
          onboarded_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          first_name?: string | null;
          birth_date?: string | null;
          gender?: Database["public"]["Enums"]["gender"] | null;
          pronouns?: string | null;
          city?: string | null;
          job?: string | null;
          bio?: string | null;
          intention?: Database["public"]["Enums"]["intention"] | null;
          visibility?: Database["public"]["Enums"]["visibility"];
          is_verified?: boolean;
          is_seed?: boolean;
          onboarded_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      preferences: {
        Row: {
          user_id: string;
          genders: Database["public"]["Enums"]["gender"][];
          age_min: number;
          age_max: number;
          cities: string[];
          intentions: Database["public"]["Enums"]["intention"][];
          updated_at: string;
        };
        Insert: {
          user_id: string;
          genders?: Database["public"]["Enums"]["gender"][];
          age_min?: number;
          age_max?: number;
          cities?: string[];
          intentions?: Database["public"]["Enums"]["intention"][];
          updated_at?: string;
        };
        Update: {
          user_id?: string;
          genders?: Database["public"]["Enums"]["gender"][];
          age_min?: number;
          age_max?: number;
          cities?: string[];
          intentions?: Database["public"]["Enums"]["intention"][];
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "preferences_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: true;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      photos: {
        Row: {
          id: string;
          user_id: string;
          path: string;
          position: number;
          is_primary: boolean;
          status: Database["public"]["Enums"]["photo_status"];
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          path: string;
          position?: number;
          is_primary?: boolean;
          status?: Database["public"]["Enums"]["photo_status"];
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          path?: string;
          position?: number;
          is_primary?: boolean;
          status?: Database["public"]["Enums"]["photo_status"];
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "photos_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      interests: {
        Row: { id: number; slug: string; label: string; category: string };
        Insert: { id?: never; slug: string; label: string; category: string };
        Update: { id?: never; slug?: string; label?: string; category?: string };
        Relationships: [];
      };
      profile_interests: {
        Row: { user_id: string; interest_id: number };
        Insert: { user_id: string; interest_id: number };
        Update: { user_id?: string; interest_id?: number };
        Relationships: [
          {
            foreignKeyName: "profile_interests_interest_id_fkey";
            columns: ["interest_id"];
            isOneToOne: false;
            referencedRelation: "interests";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "profile_interests_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      prompts: {
        Row: { id: number; slug: string; text: string; is_active: boolean };
        Insert: { id?: never; slug: string; text: string; is_active?: boolean };
        Update: { id?: never; slug?: string; text?: string; is_active?: boolean };
        Relationships: [];
      };
      profile_prompts: {
        Row: { user_id: string; prompt_id: number; answer: string; position: number; created_at: string };
        Insert: { user_id: string; prompt_id: number; answer: string; position: number; created_at?: string };
        Update: { user_id?: string; prompt_id?: number; answer?: string; position?: number; created_at?: string };
        Relationships: [
          {
            foreignKeyName: "profile_prompts_prompt_id_fkey";
            columns: ["prompt_id"];
            isOneToOne: false;
            referencedRelation: "prompts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "profile_prompts_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      complete_onboarding: { Args: never; Returns: string };
      reorder_photos: { Args: { p_photo_ids: string[] }; Returns: undefined };
    };
    Enums: {
      gender: "woman" | "man" | "nonbinary";
      intention: "long_term" | "long_term_open_short" | "figuring_out" | "friends_first";
      photo_status: "pending" | "approved" | "rejected";
      visibility: "visible" | "paused";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type PublicSchema = Database["public"];

export type Tables<T extends keyof PublicSchema["Tables"]> = PublicSchema["Tables"][T]["Row"];
export type TablesInsert<T extends keyof PublicSchema["Tables"]> = PublicSchema["Tables"][T]["Insert"];
export type TablesUpdate<T extends keyof PublicSchema["Tables"]> = PublicSchema["Tables"][T]["Update"];
export type Enums<T extends keyof PublicSchema["Enums"]> = PublicSchema["Enums"][T];
