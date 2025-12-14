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
    PostgrestVersion: "13.0.5"
  }
  public: {
    Tables: {
      daily_insights: {
        Row: {
          biology_content: string
          biology_title: string
          cravings_content: string
          cravings_title: string
          cycle_day: number
          emotional_content: string
          emotional_title: string
          energy_content: string
          energy_title: string
          id: string
          mission_content: string
          mission_title: string
          phase: string
        }
        Insert: {
          biology_content: string
          biology_title: string
          cravings_content: string
          cravings_title: string
          cycle_day: number
          emotional_content: string
          emotional_title: string
          energy_content: string
          energy_title: string
          id?: string
          mission_content: string
          mission_title: string
          phase: string
        }
        Update: {
          biology_content?: string
          biology_title?: string
          cravings_content?: string
          cravings_title?: string
          cycle_day?: number
          emotional_content?: string
          emotional_title?: string
          energy_content?: string
          energy_title?: string
          id?: string
          mission_content?: string
          mission_title?: string
          phase?: string
        }
        Relationships: []
      }
      faq_content: {
        Row: {
          answer: string
          category: string
          id: string
          question: string
          sort_order: number
        }
        Insert: {
          answer: string
          category: string
          id?: string
          question: string
          sort_order?: number
        }
        Update: {
          answer?: string
          category?: string
          id?: string
          question?: string
          sort_order?: number
        }
        Relationships: []
      }
      life_stages_content: {
        Row: {
          age_range: string
          common_experiences: string[]
          cycle_characteristics: string[]
          description: string
          id: string
          stage: string
          subtitle: string
          support_tips: string[]
          title: string
        }
        Insert: {
          age_range: string
          common_experiences: string[]
          cycle_characteristics: string[]
          description: string
          id?: string
          stage: string
          subtitle: string
          support_tips: string[]
          title: string
        }
        Update: {
          age_range?: string
          common_experiences?: string[]
          cycle_characteristics?: string[]
          description?: string
          id?: string
          stage?: string
          subtitle?: string
          support_tips?: string[]
          title?: string
        }
        Relationships: []
      }
      phase_content: {
        Row: {
          avoid_this: string[]
          color: string
          description: string
          do_this: string[]
          duration_days: string
          emotional_patterns: string[]
          hormone_summary: string
          id: string
          phase: string
          physical_symptoms: string[]
          subtitle: string
          title: string
        }
        Insert: {
          avoid_this: string[]
          color: string
          description: string
          do_this: string[]
          duration_days: string
          emotional_patterns: string[]
          hormone_summary: string
          id?: string
          phase: string
          physical_symptoms: string[]
          subtitle: string
          title: string
        }
        Update: {
          avoid_this?: string[]
          color?: string
          description?: string
          do_this?: string[]
          duration_days?: string
          emotional_patterns?: string[]
          hormone_summary?: string
          id?: string
          phase?: string
          physical_symptoms?: string[]
          subtitle?: string
          title?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string
          email: string | null
          id: string
          stripe_customer_id: string | null
          subscription_tier: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          email?: string | null
          id?: string
          stripe_customer_id?: string | null
          subscription_tier?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          email?: string | null
          id?: string
          stripe_customer_id?: string | null
          subscription_tier?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      tracked_persons: {
        Row: {
          birth_year: number | null
          created_at: string
          cycle_length: number
          id: string
          last_period_date: string
          name: string
          notes: string | null
          period_length: number
          updated_at: string
          user_id: string
        }
        Insert: {
          birth_year?: number | null
          created_at?: string
          cycle_length?: number
          id?: string
          last_period_date: string
          name: string
          notes?: string | null
          period_length?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          birth_year?: number | null
          created_at?: string
          cycle_length?: number
          id?: string
          last_period_date?: string
          name?: string
          notes?: string | null
          period_length?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      [_ in never]: never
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
    Enums: {},
  },
} as const
