export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.1"
  }
  graphql_public: {
    Tables: {
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      graphql: {
        Args: {
          extensions?: Json
          operationName?: string
          query?: string
          variables?: Json
        }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  public: {
    Tables: {
      blocks: {
        Row: {
          blocked: string
          blocker: string
          created_at: string
        }
        ComputedFields: never
        Insert: {
          blocked: string
          blocker?: string
          created_at?: string
        }
        Update: {
          blocked?: string
          blocker?: string
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "blocks_blocked_fkey"
            columns: ["blocked"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "blocks_blocked_fkey"
            columns: ["blocked"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "blocks_blocker_fkey"
            columns: ["blocker"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "blocks_blocker_fkey"
            columns: ["blocker"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      editions: {
        Row: {
          created_at: string
          date: string
          issue_number: number
          profile_ids: string[]
          served_at: string | null
          theme: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          date: string
          issue_number: number
          profile_ids: string[]
          served_at?: string | null
          theme: string
          user_id: string
        }
        Update: {
          created_at?: string
          date?: string
          issue_number?: number
          profile_ids?: string[]
          served_at?: string | null
          theme?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "editions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "editions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      icebreakers: {
        Row: {
          id: number
          is_active: boolean
          options: string[]
          question: string
          slug: string
        }
        ComputedFields: never
        Insert: {
          id?: never
          is_active?: boolean
          options: string[]
          question: string
          slug: string
        }
        Update: {
          id?: never
          is_active?: boolean
          options?: string[]
          question?: string
          slug?: string
        }
        Relationships: []
      }
      interests: {
        Row: {
          category: string
          id: number
          label: string
          slug: string
        }
        ComputedFields: never
        Insert: {
          category: string
          id?: never
          label: string
          slug: string
        }
        Update: {
          category?: string
          id?: never
          label?: string
          slug?: string
        }
        Relationships: []
      }
      matches: {
        Row: {
          created_at: string
          id: string
          last_message_at: string | null
          status: Database["public"]["Enums"]["match_status"]
          updated_at: string
          user_a: string | null
          user_b: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          last_message_at?: string | null
          status?: Database["public"]["Enums"]["match_status"]
          updated_at?: string
          user_a?: string | null
          user_b?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          last_message_at?: string | null
          status?: Database["public"]["Enums"]["match_status"]
          updated_at?: string
          user_a?: string | null
          user_b?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "matches_user_a_fkey"
            columns: ["user_a"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "matches_user_a_fkey"
            columns: ["user_a"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "matches_user_b_fkey"
            columns: ["user_b"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "matches_user_b_fkey"
            columns: ["user_b"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      message_reactions: {
        Row: {
          created_at: string
          emoji: string
          message_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          emoji: string
          message_id: string
          user_id?: string
        }
        Update: {
          created_at?: string
          emoji?: string
          message_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "message_reactions_message_id_fkey"
            columns: ["message_id"]
            isOneToOne: false
            referencedRelation: "messages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "message_reactions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "message_reactions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      messages: {
        Row: {
          body: string | null
          created_at: string
          deleted_at: string | null
          id: string
          kind: Database["public"]["Enums"]["message_kind"]
          match_id: string
          media_path: string | null
          meta: NonNullable<Json>
          poll_options: string[] | null
          read_at: string | null
          reply_to: string | null
          sender: string | null
        }
        ComputedFields: never
        Insert: {
          body?: string | null
          created_at?: string
          deleted_at?: string | null
          id?: string
          kind?: Database["public"]["Enums"]["message_kind"]
          match_id: string
          media_path?: string | null
          meta?: NonNullable<Json>
          poll_options?: string[] | null
          read_at?: string | null
          reply_to?: string | null
          sender?: string | null
        }
        Update: {
          body?: string | null
          created_at?: string
          deleted_at?: string | null
          id?: string
          kind?: Database["public"]["Enums"]["message_kind"]
          match_id?: string
          media_path?: string | null
          meta?: NonNullable<Json>
          poll_options?: string[] | null
          read_at?: string | null
          reply_to?: string | null
          sender?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "messages_match_id_fkey"
            columns: ["match_id"]
            isOneToOne: false
            referencedRelation: "matches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messages_reply_to_fkey"
            columns: ["reply_to"]
            isOneToOne: false
            referencedRelation: "messages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messages_sender_fkey"
            columns: ["sender"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messages_sender_fkey"
            columns: ["sender"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          actor: string | null
          created_at: string
          id: string
          kind: Database["public"]["Enums"]["notification_kind"]
          match_id: string | null
          payload: NonNullable<Json>
          read_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          actor?: string | null
          created_at?: string
          id?: string
          kind: Database["public"]["Enums"]["notification_kind"]
          match_id?: string | null
          payload?: NonNullable<Json>
          read_at?: string | null
          user_id: string
        }
        Update: {
          actor?: string | null
          created_at?: string
          id?: string
          kind?: Database["public"]["Enums"]["notification_kind"]
          match_id?: string | null
          payload?: NonNullable<Json>
          read_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_actor_fkey"
            columns: ["actor"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_actor_fkey"
            columns: ["actor"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_match_id_fkey"
            columns: ["match_id"]
            isOneToOne: false
            referencedRelation: "matches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      pass_undos: {
        Row: {
          created_at: string
          date: string
          target: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          date: string
          target: string
          user_id: string
        }
        Update: {
          created_at?: string
          date?: string
          target?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "pass_undos_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pass_undos_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      photos: {
        Row: {
          created_at: string
          id: string
          is_primary: boolean
          path: string
          position: number
          status: Database["public"]["Enums"]["photo_status"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_primary?: boolean
          path: string
          position?: number
          status?: Database["public"]["Enums"]["photo_status"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          is_primary?: boolean
          path?: string
          position?: number
          status?: Database["public"]["Enums"]["photo_status"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "photos_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "photos_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      poll_votes: {
        Row: {
          created_at: string
          message_id: string
          option_index: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          message_id: string
          option_index: number
          user_id?: string
        }
        Update: {
          created_at?: string
          message_id?: string
          option_index?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "poll_votes_message_id_fkey"
            columns: ["message_id"]
            isOneToOne: false
            referencedRelation: "messages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "poll_votes_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "poll_votes_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      preferences: {
        Row: {
          age_max: number
          age_min: number
          cities: string[]
          genders: Database["public"]["Enums"]["gender"][]
          intentions: Database["public"]["Enums"]["intention"][]
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          age_max?: number
          age_min?: number
          cities?: string[]
          genders?: Database["public"]["Enums"]["gender"][]
          intentions?: Database["public"]["Enums"]["intention"][]
          updated_at?: string
          user_id: string
        }
        Update: {
          age_max?: number
          age_min?: number
          cities?: string[]
          genders?: Database["public"]["Enums"]["gender"][]
          intentions?: Database["public"]["Enums"]["intention"][]
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "preferences_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "preferences_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profile_interests: {
        Row: {
          interest_id: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          interest_id: number
          user_id: string
        }
        Update: {
          interest_id?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "profile_interests_interest_id_fkey"
            columns: ["interest_id"]
            isOneToOne: false
            referencedRelation: "interests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "profile_interests_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "profile_interests_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profile_prompts: {
        Row: {
          answer: string
          created_at: string
          position: number
          prompt_id: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          answer: string
          created_at?: string
          position: number
          prompt_id: number
          user_id: string
        }
        Update: {
          answer?: string
          created_at?: string
          position?: number
          prompt_id?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "profile_prompts_prompt_id_fkey"
            columns: ["prompt_id"]
            isOneToOne: false
            referencedRelation: "prompts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "profile_prompts_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "profile_prompts_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          bio: string | null
          birth_date: string | null
          city: string | null
          created_at: string
          first_name: string | null
          gender: Database["public"]["Enums"]["gender"] | null
          id: string
          intention: Database["public"]["Enums"]["intention"] | null
          is_seed: boolean
          is_verified: boolean
          job: string | null
          onboarded_at: string | null
          pronouns: string | null
          updated_at: string
          visibility: Database["public"]["Enums"]["visibility"]
        }
        ComputedFields: never
        Insert: {
          bio?: string | null
          birth_date?: string | null
          city?: string | null
          created_at?: string
          first_name?: string | null
          gender?: Database["public"]["Enums"]["gender"] | null
          id: string
          intention?: Database["public"]["Enums"]["intention"] | null
          is_seed?: boolean
          is_verified?: boolean
          job?: string | null
          onboarded_at?: string | null
          pronouns?: string | null
          updated_at?: string
          visibility?: Database["public"]["Enums"]["visibility"]
        }
        Update: {
          bio?: string | null
          birth_date?: string | null
          city?: string | null
          created_at?: string
          first_name?: string | null
          gender?: Database["public"]["Enums"]["gender"] | null
          id?: string
          intention?: Database["public"]["Enums"]["intention"] | null
          is_seed?: boolean
          is_verified?: boolean
          job?: string | null
          onboarded_at?: string | null
          pronouns?: string | null
          updated_at?: string
          visibility?: Database["public"]["Enums"]["visibility"]
        }
        Relationships: []
      }
      prompts: {
        Row: {
          id: number
          is_active: boolean
          slug: string
          text: string
        }
        ComputedFields: never
        Insert: {
          id?: never
          is_active?: boolean
          slug: string
          text: string
        }
        Update: {
          id?: never
          is_active?: boolean
          slug?: string
          text?: string
        }
        Relationships: []
      }
      reports: {
        Row: {
          created_at: string
          details: string | null
          id: string
          match_id: string | null
          message_id: string | null
          photo_id: string | null
          reason: Database["public"]["Enums"]["report_reason"]
          reporter: string | null
          resolved_at: string | null
          resolved_by: string | null
          status: Database["public"]["Enums"]["report_status"]
          target: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          details?: string | null
          id?: string
          match_id?: string | null
          message_id?: string | null
          photo_id?: string | null
          reason: Database["public"]["Enums"]["report_reason"]
          reporter?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          status?: Database["public"]["Enums"]["report_status"]
          target?: string | null
        }
        Update: {
          created_at?: string
          details?: string | null
          id?: string
          match_id?: string | null
          message_id?: string | null
          photo_id?: string | null
          reason?: Database["public"]["Enums"]["report_reason"]
          reporter?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          status?: Database["public"]["Enums"]["report_status"]
          target?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "reports_match_id_fkey"
            columns: ["match_id"]
            isOneToOne: false
            referencedRelation: "matches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reports_message_id_fkey"
            columns: ["message_id"]
            isOneToOne: false
            referencedRelation: "messages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reports_photo_id_fkey"
            columns: ["photo_id"]
            isOneToOne: false
            referencedRelation: "photos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reports_reporter_fkey"
            columns: ["reporter"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reports_reporter_fkey"
            columns: ["reporter"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reports_resolved_by_fkey"
            columns: ["resolved_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reports_resolved_by_fkey"
            columns: ["resolved_by"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reports_target_fkey"
            columns: ["target"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reports_target_fkey"
            columns: ["target"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      swipes: {
        Row: {
          actor: string
          created_at: string
          kind: Database["public"]["Enums"]["swipe_kind"]
          liked_item: Json | null
          note: string | null
          target: string
        }
        ComputedFields: never
        Insert: {
          actor?: string
          created_at?: string
          kind: Database["public"]["Enums"]["swipe_kind"]
          liked_item?: Json | null
          note?: string | null
          target: string
        }
        Update: {
          actor?: string
          created_at?: string
          kind?: Database["public"]["Enums"]["swipe_kind"]
          liked_item?: Json | null
          note?: string | null
          target?: string
        }
        Relationships: [
          {
            foreignKeyName: "swipes_actor_fkey"
            columns: ["actor"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "swipes_actor_fkey"
            columns: ["actor"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "swipes_target_fkey"
            columns: ["target"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "swipes_target_fkey"
            columns: ["target"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      public_profiles: {
        Row: {
          age: number | null
          bio: string | null
          city: string | null
          first_name: string | null
          gender: Database["public"]["Enums"]["gender"] | null
          id: string | null
          intention: Database["public"]["Enums"]["intention"] | null
          interests: Json | null
          is_seed: boolean | null
          is_verified: boolean | null
          job: string | null
          photos: Json | null
          prompts: Json | null
          pronouns: string | null
        }
        ComputedFields: never
        Insert: {
          age?: never
          bio?: string | null
          city?: string | null
          first_name?: string | null
          gender?: Database["public"]["Enums"]["gender"] | null
          id?: string | null
          intention?: Database["public"]["Enums"]["intention"] | null
          interests?: never
          is_seed?: boolean | null
          is_verified?: boolean | null
          job?: string | null
          photos?: never
          prompts?: never
          pronouns?: string | null
        }
        Update: {
          age?: never
          bio?: string | null
          city?: string | null
          first_name?: string | null
          gender?: Database["public"]["Enums"]["gender"] | null
          id?: string | null
          intention?: Database["public"]["Enums"]["intention"] | null
          interests?: never
          is_seed?: boolean | null
          is_verified?: boolean | null
          job?: string | null
          photos?: never
          prompts?: never
          pronouns?: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      block_user: { Args: { p_target: string }; Returns: undefined }
      complete_onboarding: { Args: Record<PropertyKey, never>; Returns: string }
      delete_message: { Args: { p_message_id: string }; Returns: undefined }
      delete_my_account: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      get_edition: {
        Args: { p_date?: string }
        Returns: {
          age: number | null
          bio: string | null
          city: string | null
          first_name: string | null
          gender: Database["public"]["Enums"]["gender"] | null
          id: string | null
          intention: Database["public"]["Enums"]["intention"] | null
          interests: Json | null
          is_seed: boolean | null
          is_verified: boolean | null
          job: string | null
          photos: Json | null
          prompts: Json | null
          pronouns: string | null
        }[]
        SetofOptions: {
          from: "*"
          to: "public_profiles"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      mark_messages_read: { Args: { p_match_id: string }; Returns: number }
      reorder_photos: { Args: { p_photo_ids: string[] }; Returns: undefined }
      undo_last_pass: { Args: Record<PropertyKey, never>; Returns: string }
      unmatch: { Args: { p_match_id: string }; Returns: undefined }
    }
    Enums: {
      gender: "woman" | "man" | "nonbinary"
      intention:
        | "long_term"
        | "long_term_open_short"
        | "figuring_out"
        | "friends_first"
      match_status: "active" | "unmatched" | "blocked"
      message_kind: "text" | "image" | "poll" | "system"
      notification_kind: "like" | "match" | "message"
      photo_status: "pending" | "approved" | "rejected"
      report_reason:
        | "fake_profile"
        | "inappropriate_photos"
        | "harassment"
        | "spam"
        | "underage"
        | "other"
      report_status: "open" | "actioned" | "dismissed"
      swipe_kind: "like" | "super" | "pass"
      visibility: "visible" | "paused"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {
      gender: ["woman", "man", "nonbinary"],
      intention: [
        "long_term",
        "long_term_open_short",
        "figuring_out",
        "friends_first",
      ],
      match_status: ["active", "unmatched", "blocked"],
      message_kind: ["text", "image", "poll", "system"],
      notification_kind: ["like", "match", "message"],
      photo_status: ["pending", "approved", "rejected"],
      report_reason: [
        "fake_profile",
        "inappropriate_photos",
        "harassment",
        "spam",
        "underage",
        "other",
      ],
      report_status: ["open", "actioned", "dismissed"],
      swipe_kind: ["like", "super", "pass"],
      visibility: ["visible", "paused"],
    },
  },
} as const
