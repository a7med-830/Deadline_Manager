export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  __InternalSupabase: {
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      calendar_feeds: {
        Row: {
          created_at: string
          token: string
          user_id: string
        }
        Insert: {
          created_at?: string
          token?: string
          user_id: string
        }
        Update: {
          created_at?: string
          token?: string
          user_id?: string
        }
        Relationships: []
      }
      classes: {
        Row: {
          course_id: string
          created_at: string
          created_by: string | null
          day: number
          end_time: string
          group_id: string
          id: string
          kind: string
          location: string | null
          start_time: string
        }
        Insert: {
          course_id: string
          created_at?: string
          created_by?: string | null
          day: number
          end_time: string
          group_id: string
          id?: string
          kind?: string
          location?: string | null
          start_time: string
        }
        Update: {
          course_id?: string
          created_at?: string
          created_by?: string | null
          day?: number
          end_time?: string
          group_id?: string
          id?: string
          kind?: string
          location?: string | null
          start_time?: string
        }
        Relationships: [
          {
            foreignKeyName: "classes_course_fkey"
            columns: ["group_id", "course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["group_id", "id"]
          },
          {
            foreignKeyName: "classes_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "groups"
            referencedColumns: ["id"]
          },
        ]
      }
      course_links: {
        Row: {
          course_id: string
          created_at: string
          created_by: string | null
          group_id: string
          id: string
          label: string
          url: string
        }
        Insert: {
          course_id: string
          created_at?: string
          created_by?: string | null
          group_id: string
          id?: string
          label: string
          url: string
        }
        Update: {
          course_id?: string
          created_at?: string
          created_by?: string | null
          group_id?: string
          id?: string
          label?: string
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "course_links_course_fkey"
            columns: ["group_id", "course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["group_id", "id"]
          },
          {
            foreignKeyName: "course_links_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "groups"
            referencedColumns: ["id"]
          },
        ]
      }
      course_notes: {
        Row: {
          body: string | null
          course_id: string
          created_at: string
          created_by: string | null
          group_id: string
          id: string
          title: string
          updated_at: string
        }
        Insert: {
          body?: string | null
          course_id: string
          created_at?: string
          created_by?: string | null
          group_id: string
          id?: string
          title: string
          updated_at?: string
        }
        Update: {
          body?: string | null
          course_id?: string
          created_at?: string
          created_by?: string | null
          group_id?: string
          id?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "course_notes_course_fkey"
            columns: ["group_id", "course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["group_id", "id"]
          },
          {
            foreignKeyName: "course_notes_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "groups"
            referencedColumns: ["id"]
          },
        ]
      }
      courses: {
        Row: {
          color: string
          created_at: string
          group_id: string
          id: string
          name: string
        }
        Insert: {
          color?: string
          created_at?: string
          group_id: string
          id?: string
          name: string
        }
        Update: {
          color?: string
          created_at?: string
          group_id?: string
          id?: string
          name?: string
        }
        Relationships: [
          {
            foreignKeyName: "courses_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "groups"
            referencedColumns: ["id"]
          },
        ]
      }
      groups: {
        Row: {
          created_at: string
          id: string
          invite_code: string
          name: string
        }
        Insert: {
          created_at?: string
          id?: string
          invite_code: string
          name: string
        }
        Update: {
          created_at?: string
          id?: string
          invite_code?: string
          name?: string
        }
        Relationships: []
      }
      members: {
        Row: {
          display_name: string
          group_id: string
          joined_at: string
          user_id: string
        }
        Insert: {
          display_name: string
          group_id: string
          joined_at?: string
          user_id: string
        }
        Update: {
          display_name?: string
          group_id?: string
          joined_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "members_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "groups"
            referencedColumns: ["id"]
          },
        ]
      }
      task_comments: {
        Row: {
          author_id: string
          body: string
          created_at: string
          group_id: string
          id: string
          task_id: string
        }
        Insert: {
          author_id?: string
          body: string
          created_at?: string
          group_id: string
          id?: string
          task_id: string
        }
        Update: {
          author_id?: string
          body?: string
          created_at?: string
          group_id?: string
          id?: string
          task_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "task_comments_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "task_comments_task_fkey"
            columns: ["group_id", "task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["group_id", "id"]
          },
        ]
      }
      task_points: {
        Row: {
          awarded_at: string
          group_id: string
          points: number
          task_id: string
          user_id: string
        }
        Insert: {
          awarded_at?: string
          group_id: string
          points: number
          task_id: string
          user_id: string
        }
        Update: {
          awarded_at?: string
          group_id?: string
          points?: number
          task_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "task_points_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "task_points_member_fkey"
            columns: ["group_id", "user_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["group_id", "user_id"]
          },
          {
            foreignKeyName: "task_points_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: true
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      tasks: {
        Row: {
          assignee_id: string | null
          completed_at: string | null
          course_id: string | null
          created_at: string
          created_by: string
          deadline: string
          estimate_minutes: number | null
          group_id: string
          id: string
          link: string | null
          notes: string | null
          parent_task_id: string | null
          priority: string
          status: string
          title: string
          type: string
          updated_at: string
        }
        Insert: {
          assignee_id?: string | null
          completed_at?: string | null
          course_id?: string | null
          created_at?: string
          created_by?: string
          deadline: string
          estimate_minutes?: number | null
          group_id: string
          id?: string
          link?: string | null
          notes?: string | null
          parent_task_id?: string | null
          priority?: string
          status?: string
          title: string
          type?: string
          updated_at?: string
        }
        Update: {
          assignee_id?: string | null
          completed_at?: string | null
          course_id?: string | null
          created_at?: string
          created_by?: string
          deadline?: string
          estimate_minutes?: number | null
          group_id?: string
          id?: string
          link?: string | null
          notes?: string | null
          parent_task_id?: string | null
          priority?: string
          status?: string
          title?: string
          type?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "tasks_assignee_member_fkey"
            columns: ["group_id", "assignee_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["group_id", "user_id"]
          },
          {
            foreignKeyName: "tasks_course_fkey"
            columns: ["group_id", "course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["group_id", "id"]
          },
          {
            foreignKeyName: "tasks_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_parent_fkey"
            columns: ["group_id", "parent_task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["group_id", "id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      calendar_feed_token: { Args: Record<PropertyKey, never>; Returns: string }
      create_group: {
        Args: { p_name: string }
        Returns: {
          id: string
          invite_code: string
          name: string
        }[]
      }
      group_leaderboard: {
        Args: { p_group_id: string }
        Returns: {
          display_name: string
          late: number
          on_time: number
          points: number
          recent_days: string[]
          streak_days: number
          tasks_done: number
          user_id: string
        }[]
      }
      join_group: {
        Args: { p_code: string }
        Returns: {
          id: string
          invite_code: string
          name: string
        }[]
      }
      rotate_calendar_feed_token: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      rotate_invite_code: { Args: { p_group_id: string }; Returns: string }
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
    ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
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
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
