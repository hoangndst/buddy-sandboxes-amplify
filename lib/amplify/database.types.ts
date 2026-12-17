// This file was auto-generated. Do not edit.

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  public: {
    Tables: {
      marketplace_agent_drafts: {
        Row: {
          created_at: string
          created_by: string
          description: string
          harness_ids: string[]
          id: string
          max_steps: number
          model_name: string | null
          name: string
          publisher_name: string
          release_notes: string
          revision: number
          slug: string
          source_agent_id: string | null
          source_agent_updated_at: string | null
          source_namespace: string | null
          source_snapshot: Json
          status: Database["public"]["Enums"]["marketplace_draft_status"]
          summary: string
          system_prompt: string
          tags: string[]
          timeout_seconds: number
          updated_at: string
          updated_by: string
          version: string
        }
        Insert: {
          created_at?: string
          created_by: string
          description?: string
          harness_ids: string[]
          id?: string
          max_steps?: number
          model_name?: string | null
          name: string
          publisher_name: string
          release_notes?: string
          revision?: number
          slug: string
          source_agent_id?: string | null
          source_agent_updated_at?: string | null
          source_namespace?: string | null
          source_snapshot?: Json
          status?: Database["public"]["Enums"]["marketplace_draft_status"]
          summary: string
          system_prompt: string
          tags: string[]
          timeout_seconds?: number
          updated_at?: string
          updated_by: string
          version?: string
        }
        Update: {
          created_at?: string
          created_by?: string
          description?: string
          harness_ids?: string[]
          id?: string
          max_steps?: number
          model_name?: string | null
          name?: string
          publisher_name?: string
          release_notes?: string
          revision?: number
          slug?: string
          source_agent_id?: string | null
          source_agent_updated_at?: string | null
          source_namespace?: string | null
          source_snapshot?: Json
          status?: Database["public"]["Enums"]["marketplace_draft_status"]
          summary?: string
          system_prompt?: string
          tags?: string[]
          timeout_seconds?: number
          updated_at?: string
          updated_by?: string
          version?: string
        }
        Relationships: []
      }
      marketplace_agent_listings: {
        Row: {
          avatar_key: string | null
          description: string
          harness_ids: string[]
          id: string
          max_steps: number
          model_name: string | null
          name: string
          published_at: string
          publisher_name: string
          release_notes: string
          slug: string
          status: Database["public"]["Enums"]["marketplace_listing_status"]
          summary: string
          system_prompt: string
          tags: string[]
          timeout_seconds: number
          updated_at: string
          version: string
        }
        Insert: {
          avatar_key?: string | null
          description?: string
          harness_ids: string[]
          id?: string
          max_steps?: number
          model_name?: string | null
          name: string
          published_at?: string
          publisher_name: string
          release_notes?: string
          slug: string
          status?: Database["public"]["Enums"]["marketplace_listing_status"]
          summary: string
          system_prompt: string
          tags: string[]
          timeout_seconds?: number
          updated_at?: string
          version?: string
        }
        Update: {
          avatar_key?: string | null
          description?: string
          harness_ids?: string[]
          id?: string
          max_steps?: number
          model_name?: string | null
          name?: string
          published_at?: string
          publisher_name?: string
          release_notes?: string
          slug?: string
          status?: Database["public"]["Enums"]["marketplace_listing_status"]
          summary?: string
          system_prompt?: string
          tags?: string[]
          timeout_seconds?: number
          updated_at?: string
          version?: string
        }
        Relationships: []
      }
      marketplace_agent_versions: {
        Row: {
          created_by: string
          description: string
          harness_ids: string[]
          id: string
          listing_slug: string
          max_steps: number
          model_name: string | null
          name: string
          published_at: string
          published_by: string
          publisher_name: string
          release_notes: string
          source_agent_id: string | null
          source_agent_updated_at: string | null
          source_namespace: string | null
          source_snapshot: Json
          summary: string
          system_prompt: string
          tags: string[]
          timeout_seconds: number
          version: string
        }
        Insert: {
          created_by: string
          description: string
          harness_ids: string[]
          id?: string
          listing_slug: string
          max_steps: number
          model_name?: string | null
          name: string
          published_at?: string
          published_by: string
          publisher_name: string
          release_notes?: string
          source_agent_id?: string | null
          source_agent_updated_at?: string | null
          source_namespace?: string | null
          source_snapshot?: Json
          summary: string
          system_prompt: string
          tags: string[]
          timeout_seconds: number
          version: string
        }
        Update: {
          created_by?: string
          description?: string
          harness_ids?: string[]
          id?: string
          listing_slug?: string
          max_steps?: number
          model_name?: string | null
          name?: string
          published_at?: string
          published_by?: string
          publisher_name?: string
          release_notes?: string
          source_agent_id?: string | null
          source_agent_updated_at?: string | null
          source_namespace?: string | null
          source_snapshot?: Json
          summary?: string
          system_prompt?: string
          tags?: string[]
          timeout_seconds?: number
          version?: string
        }
        Relationships: [
          {
            foreignKeyName: "marketplace_agent_versions_listing_slug_marketplace_agent_listi"
            columns: ["listing_slug"]
            isOneToOne: false
            referencedRelation: "marketplace_agent_listings"
            referencedColumns: ["slug"]
          },
        ]
      }
      marketplace_audit_events: {
        Row: {
          action: Database["public"]["Enums"]["marketplace_audit_action"]
          actor_subject: string
          details: Json
          id: number
          listing_slug: string
          occurred_at: string
          outcome: Database["public"]["Enums"]["marketplace_audit_outcome"]
          revision: number | null
        }
        Insert: {
          action: Database["public"]["Enums"]["marketplace_audit_action"]
          actor_subject: string
          details?: Json
          id?: never
          listing_slug: string
          occurred_at?: string
          outcome: Database["public"]["Enums"]["marketplace_audit_outcome"]
          revision?: number | null
        }
        Update: {
          action?: Database["public"]["Enums"]["marketplace_audit_action"]
          actor_subject?: string
          details?: Json
          id?: never
          listing_slug?: string
          occurred_at?: string
          outcome?: Database["public"]["Enums"]["marketplace_audit_outcome"]
          revision?: number | null
        }
        Relationships: []
      }
      profile_image_uploads: {
        Row: {
          byte_size: number
          created_at: string
          expires_at: string
          id: string
          namespace: string
          object_key: string
          owner_subject: string
          profile_type: string
          resource_id: string
        }
        Insert: {
          byte_size: number
          created_at?: string
          expires_at: string
          id?: string
          namespace?: string
          object_key: string
          owner_subject: string
          profile_type: string
          resource_id: string
        }
        Update: {
          byte_size?: number
          created_at?: string
          expires_at?: string
          id?: string
          namespace?: string
          object_key?: string
          owner_subject?: string
          profile_type?: string
          resource_id?: string
        }
        Relationships: []
      }
      profile_images: {
        Row: {
          byte_size: number
          id: string
          namespace: string
          object_key: string
          owner_subject: string
          profile_type: string
          resource_id: string
          updated_at: string
        }
        Insert: {
          byte_size: number
          id?: string
          namespace?: string
          object_key: string
          owner_subject: string
          profile_type: string
          resource_id: string
          updated_at?: string
        }
        Update: {
          byte_size?: number
          id?: string
          namespace?: string
          object_key?: string
          owner_subject?: string
          profile_type?: string
          resource_id?: string
          updated_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      marketplace_create_draft: {
        Args: {
          p_actor: string
          p_description: string
          p_expected_revision: number
          p_harness_ids: string[]
          p_max_steps: number
          p_model_name: string
          p_name: string
          p_publisher_name: string
          p_release_notes: string
          p_slug: string
          p_source_agent_id: string
          p_source_agent_updated_at: string
          p_source_namespace: string
          p_source_snapshot: Json
          p_summary: string
          p_system_prompt: string
          p_tags: string[]
          p_timeout_seconds: number
          p_version: string
        }
        Returns: {
          id: string
          revision: number
          slug: string
        }[]
      }
      marketplace_discard_draft: {
        Args: {
          p_actor: string
          p_draft_id: string
          p_expected_revision: number
        }
        Returns: boolean
      }
      marketplace_publish_draft: {
        Args: {
          p_actor: string
          p_draft_id: string
          p_expected_revision: number
        }
        Returns: {
          published_at: string
          slug: string
          version: string
        }[]
      }
      marketplace_withdraw_draft: {
        Args: {
          p_actor: string
          p_draft_id: string
          p_expected_revision: number
        }
        Returns: {
          revision: number
          slug: string
          withdrawn_at: string
        }[]
      }
      profile_image_delete: {
        Args: {
          p_namespace: string
          p_owner_subject: string
          p_profile_type: string
          p_resource_id: string
        }
        Returns: {
          previous_key: string
        }[]
      }
      profile_image_set: {
        Args: {
          p_byte_size: number
          p_namespace: string
          p_object_key: string
          p_owner_subject: string
          p_profile_type: string
          p_resource_id: string
        }
        Returns: {
          previous_key: string
        }[]
      }
    }
    Enums: {
      marketplace_audit_action:
        | "draft_created"
        | "draft_updated"
        | "draft_discarded"
        | "published"
        | "withdrawn"
      marketplace_audit_outcome: "succeeded" | "failed"
      marketplace_draft_status: "draft" | "published" | "withdrawn"
      marketplace_listing_status: "published" | "withdrawn"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalAmplify">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      marketplace_audit_action: [
        "draft_created",
        "draft_updated",
        "draft_discarded",
        "published",
        "withdrawn",
      ],
      marketplace_audit_outcome: ["succeeded", "failed"],
      marketplace_draft_status: ["draft", "published", "withdrawn"],
      marketplace_listing_status: ["published", "withdrawn"],
    },
  },
} as const
