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
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      categories: {
        Row: {
          created_at: string
          description: string | null
          id: string
          name: string
          slug: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          name: string
          slug: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          name?: string
          slug?: string
        }
        Relationships: []
      }
      community_messages: {
        Row: {
          content: string
          created_at: string
          id: string
          parent_id: string | null
          user_id: string
        }
        Insert: {
          content: string
          created_at?: string
          id?: string
          parent_id?: string | null
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          parent_id?: string | null
          user_id?: string
        }
        Relationships: []
      }
      discography_tracks: {
        Row: {
          album_name: string | null
          apple_music_url: string | null
          artist_name: string
          audio_url: string | null
          audiomack_url: string | null
          cover_image_url: string | null
          created_at: string
          created_by: string | null
          description: string | null
          duration_seconds: number | null
          id: string
          is_featured: boolean
          is_published: boolean
          lyrics: string | null
          order_index: number
          plays_count: number
          release_type: string
          release_year: number | null
          slug: string | null
          spotify_url: string | null
          theme: string | null
          title: string
          track_number: number
          updated_at: string
          video_url: string | null
          youtube_url: string | null
        }
        Insert: {
          album_name?: string | null
          apple_music_url?: string | null
          artist_name?: string
          audio_url?: string | null
          audiomack_url?: string | null
          cover_image_url?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          duration_seconds?: number | null
          id?: string
          is_featured?: boolean
          is_published?: boolean
          lyrics?: string | null
          order_index?: number
          plays_count?: number
          release_type?: string
          release_year?: number | null
          slug?: string | null
          spotify_url?: string | null
          theme?: string | null
          title: string
          track_number?: number
          updated_at?: string
          video_url?: string | null
          youtube_url?: string | null
        }
        Update: {
          album_name?: string | null
          apple_music_url?: string | null
          artist_name?: string
          audio_url?: string | null
          audiomack_url?: string | null
          cover_image_url?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          duration_seconds?: number | null
          id?: string
          is_featured?: boolean
          is_published?: boolean
          lyrics?: string | null
          order_index?: number
          plays_count?: number
          release_type?: string
          release_year?: number | null
          slug?: string | null
          spotify_url?: string | null
          theme?: string | null
          title?: string
          track_number?: number
          updated_at?: string
          video_url?: string | null
          youtube_url?: string | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          bio: string | null
          country: string | null
          created_at: string
          full_name: string | null
          id: string
          phone: string | null
          updated_at: string
        }
        Insert: {
          avatar_url?: string | null
          bio?: string | null
          country?: string | null
          created_at?: string
          full_name?: string | null
          id: string
          phone?: string | null
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          bio?: string | null
          country?: string | null
          created_at?: string
          full_name?: string | null
          id?: string
          phone?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      teachings: {
        Row: {
          author_id: string | null
          category_id: string | null
          content: string
          country: string | null
          cover_image_url: string | null
          created_at: string
          excerpt: string | null
          id: string
          published: boolean
          slug: string | null
          title: string
          updated_at: string
          video_url: string | null
          video_thumbnail_url: string | null
          audio_url: string | null
        }
        Insert: {
          author_id?: string | null
          category_id?: string | null
          content: string
          country?: string | null
          cover_image_url?: string | null
          created_at?: string
          excerpt?: string | null
          id?: string
          published?: boolean
          slug?: string | null
          title: string
          updated_at?: string
          video_url?: string | null
          video_thumbnail_url?: string | null
          audio_url?: string | null
        }
        Update: {
          author_id?: string | null
          category_id?: string | null
          content?: string
          country?: string | null
          cover_image_url?: string | null
          created_at?: string
          excerpt?: string | null
          id?: string
          published?: boolean
          slug?: string | null
          title?: string
          updated_at?: string
          video_url?: string | null
          video_thumbnail_url?: string | null
          audio_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "teachings_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
        ]
      }
      teaching_comments: {
        Row: {
          content: string
          created_at: string
          id: string
          parent_id: string | null
          teaching_id: string
          user_id: string
        }
        Insert: {
          content: string
          created_at?: string
          id?: string
          parent_id?: string | null
          teaching_id: string
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          parent_id?: string | null
          teaching_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "teaching_comments_teaching_id_fkey"
            columns: ["teaching_id"]
            isOneToOne: false
            referencedRelation: "teachings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "teaching_comments_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "teaching_comments_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "teaching_comments"
            referencedColumns: ["id"]
          },
        ]
      }
      teaching_likes: {
        Row: {
          created_at: string
          id: string
          teaching_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          teaching_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          teaching_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "teaching_likes_teaching_id_fkey"
            columns: ["teaching_id"]
            isOneToOne: false
            referencedRelation: "teachings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "teaching_likes_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      teaching_comment_likes: {
        Row: {
          comment_id: string
          created_at: string
          id: string
          user_id: string
        }
        Insert: {
          comment_id: string
          created_at?: string
          id?: string
          user_id: string
        }
        Update: {
          comment_id?: string
          created_at?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "teaching_comment_likes_comment_id_fkey"
            columns: ["comment_id"]
            isOneToOne: false
            referencedRelation: "teaching_comments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "teaching_comment_likes_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      home_settings: {
        Row: {
          active: boolean
          carousel_images: string[]
          carousel_slides: Json[]
          created_at: string
          facebook_url: string | null
          id: string
          live_enabled: boolean
          live_url: string | null
          marquee_speed: number | null
          marquee_text: string | null
          tiktok_url: string | null
          whatsapp_url: string | null
          youtube_channel_url: string | null
          youtube_duration_days: number | null
          youtube_expires_at: string | null
          youtube_url: string | null
          updated_at: string
        }
        Insert: {
          active?: boolean
          carousel_images?: string[]
          carousel_slides?: Json[]
          created_at?: string
          facebook_url?: string | null
          id?: string
          live_enabled?: boolean
          live_url?: string | null
          marquee_speed?: number | null
          marquee_text?: string | null
          tiktok_url?: string | null
          whatsapp_url?: string | null
          youtube_channel_url?: string | null
          youtube_duration_days?: number | null
          youtube_expires_at?: string | null
          youtube_url?: string | null
          updated_at?: string
        }
        Update: {
          active?: boolean
          carousel_images?: string[]
          carousel_slides?: Json[]
          created_at?: string
          facebook_url?: string | null
          id?: string
          live_enabled?: boolean
          live_url?: string | null
          marquee_speed?: number | null
          marquee_text?: string | null
          tiktok_url?: string | null
          whatsapp_url?: string | null
          youtube_channel_url?: string | null
          youtube_duration_days?: number | null
          youtube_expires_at?: string | null
          youtube_url?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      popups: {
        Row: {
          id: string
          created_at: string
          updated_at: string
          title: string
          description: string | null
          image_url: string | null
          cta_text: string | null
          cta_url: string | null
          is_active: boolean
          frequency_days: number
          pages: Json
          bg_color: string
          text_color: string
          accent_color: string
          animation_type: string
          position: string
        }
        Insert: {
          id?: string
          created_at?: string
          updated_at?: string
          title: string
          description?: string | null
          image_url?: string | null
          cta_text?: string | null
          cta_url?: string | null
          is_active?: boolean
          frequency_days?: number
          pages?: Json
          bg_color?: string
          text_color?: string
          accent_color?: string
          animation_type?: string
          position?: string
        }
        Update: {
          id?: string
          created_at?: string
          updated_at?: string
          title?: string
          description?: string | null
          image_url?: string | null
          cta_text?: string | null
          cta_url?: string | null
          is_active?: boolean
          frequency_days?: number
          pages?: Json
          bg_color?: string
          text_color?: string
          accent_color?: string
          animation_type?: string
          position?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      increment_track_play_count: {
        Args: {
          track_id: string
        }
        Returns: undefined
      }
    }
    Enums: {
      app_role: "admin" | "member"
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
    Enums: {
      app_role: ["admin", "member"],
    },
  },
} as const
