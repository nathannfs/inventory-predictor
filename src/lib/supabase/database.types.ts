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
    PostgrestVersion: "14.4"
  }
  public: {
    Tables: {
      inventory_ledger: {
        Row: {
          available: number
          created_at: string
          id: string
          inventory_item_id: string
          last_shopify_update_at: string | null
          location_id: string
          organization_id: string
          product_title: string | null
          shop_domain: string | null
          sku: string
          unit_cost_amount: number | null
          unit_cost_currency: string | null
          updated_at: string
        }
        Insert: {
          available?: number
          created_at?: string
          id?: string
          inventory_item_id: string
          last_shopify_update_at?: string | null
          location_id: string
          organization_id: string
          product_title?: string | null
          shop_domain?: string | null
          sku: string
          unit_cost_amount?: number | null
          unit_cost_currency?: string | null
          updated_at?: string
        }
        Update: {
          available?: number
          created_at?: string
          id?: string
          inventory_item_id?: string
          last_shopify_update_at?: string | null
          location_id?: string
          organization_id?: string
          product_title?: string | null
          shop_domain?: string | null
          sku?: string
          unit_cost_amount?: number | null
          unit_cost_currency?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "inventory_ledger_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      inventory_purchase_orders: {
        Row: {
          created_at: string
          id: string
          organization_id: string
          sku: string
          status: string
          suggested_quantity: number
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          organization_id: string
          sku: string
          status?: string
          suggested_quantity: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          organization_id?: string
          sku?: string
          status?: string
          suggested_quantity?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "inventory_purchase_orders_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      inventory_sales_daily: {
        Row: {
          created_at: string
          id: string
          organization_id: string
          quantity_sold: number
          sales_date: string
          sku: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          organization_id: string
          quantity_sold?: number
          sales_date: string
          sku: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          organization_id?: string
          quantity_sold?: number
          sales_date?: string
          sku?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "inventory_sales_daily_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      inventory_scheduled_adjustments: {
        Row: {
          applied_at: string | null
          created_at: string
          created_by: string | null
          id: string
          inventory_item_id: string | null
          location_id: string | null
          organization_id: string
          quantity_delta: number
          reason: string | null
          scheduled_for: string
          sku: string
          source: string
          status: string
          updated_at: string
        }
        Insert: {
          applied_at?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          inventory_item_id?: string | null
          location_id?: string | null
          organization_id: string
          quantity_delta: number
          reason?: string | null
          scheduled_for: string
          sku: string
          source?: string
          status?: string
          updated_at?: string
        }
        Update: {
          applied_at?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          inventory_item_id?: string | null
          location_id?: string | null
          organization_id?: string
          quantity_delta?: number
          reason?: string | null
          scheduled_for?: string
          sku?: string
          source?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "inventory_scheduled_adjustments_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      inventory_sku_settings: {
        Row: {
          created_at: string
          id: string
          organization_id: string
          product_title: string | null
          reorder_quantity: number | null
          safety_stock: number
          sku: string
          supplier_lead_time_days: number
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          organization_id: string
          product_title?: string | null
          reorder_quantity?: number | null
          safety_stock?: number
          sku: string
          supplier_lead_time_days?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          organization_id?: string
          product_title?: string | null
          reorder_quantity?: number | null
          safety_stock?: number
          sku?: string
          supplier_lead_time_days?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "inventory_sku_settings_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      organization_members: {
        Row: {
          created_at: string
          id: string
          organization_id: string
          role: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          organization_id?: string
          role?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          organization_id?: string
          role?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "organization_members_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      organization_subscriptions: {
        Row: {
          amount_subtotal: number | null
          amount_tax: number | null
          amount_total: number | null
          billing_interval: string | null
          billing_interval_count: number | null
          currency: string
          current_period_end: string | null
          id: string
          net_amount_confirmed: boolean
          organization_id: string
          plan_code: string
          purchased_at: string
          status: string
          stripe_customer_id: string
          stripe_session_id: string | null
          stripe_subscription_id: string | null
          updated_at: string
        }
        Insert: {
          amount_subtotal?: number | null
          amount_tax?: number | null
          amount_total?: number | null
          billing_interval?: string | null
          billing_interval_count?: number | null
          currency?: string
          current_period_end?: string | null
          id?: string
          net_amount_confirmed?: boolean
          organization_id: string
          plan_code: string
          purchased_at?: string
          status?: string
          stripe_customer_id: string
          stripe_session_id?: string | null
          stripe_subscription_id?: string | null
          updated_at?: string
        }
        Update: {
          amount_subtotal?: number | null
          amount_tax?: number | null
          amount_total?: number | null
          billing_interval?: string | null
          billing_interval_count?: number | null
          currency?: string
          current_period_end?: string | null
          id?: string
          net_amount_confirmed?: boolean
          organization_id?: string
          plan_code?: string
          purchased_at?: string
          status?: string
          stripe_customer_id?: string
          stripe_session_id?: string | null
          stripe_subscription_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "organization_subscriptions_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      organizations: {
        Row: {
          created_at: string
          id: string
          name: string
          owner_user_id: string
          slug: string
          status: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          name: string
          owner_user_id: string
          slug: string
          status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          owner_user_id?: string
          slug?: string
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          cpf: string | null
          created_at: string
          email: string | null
          full_name: string | null
          id: string
          phone: string | null
          updated_at: string
        }
        Insert: {
          avatar_url?: string | null
          cpf?: string | null
          created_at?: string
          email?: string | null
          full_name?: string | null
          id: string
          phone?: string | null
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          cpf?: string | null
          created_at?: string
          email?: string | null
          full_name?: string | null
          id?: string
          phone?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      shopify_connections: {
        Row: {
          access_token: string
          created_at: string
          id: string
          organization_id: string | null
          scopes: string[]
          shop_domain: string
          updated_at: string
        }
        Insert: {
          access_token: string
          created_at?: string
          id?: string
          organization_id?: string | null
          scopes?: string[]
          shop_domain: string
          updated_at?: string
        }
        Update: {
          access_token?: string
          created_at?: string
          id?: string
          organization_id?: string | null
          scopes?: string[]
          shop_domain?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "shopify_connections_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      subscriptions: {
        Row: {
          amount: number | null
          billing_interval: string | null
          billing_interval_count: number
          created_at: string
          current_period_end: string | null
          external_subscription_id: string | null
          id: string
          last_order_id: string | null
          payment_method: string | null
          payment_type: string
          plan_code: string
          project_slug: string
          purchased_at: string
          source_project: string | null
          status: string
          updated_at: string
          user_id: string
        }
        Insert: {
          amount?: number | null
          billing_interval?: string | null
          billing_interval_count?: number
          created_at?: string
          current_period_end?: string | null
          external_subscription_id?: string | null
          id?: string
          last_order_id?: string | null
          payment_method?: string | null
          payment_type?: string
          plan_code?: string
          project_slug: string
          purchased_at?: string
          source_project?: string | null
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          amount?: number | null
          billing_interval?: string | null
          billing_interval_count?: number
          created_at?: string
          current_period_end?: string | null
          external_subscription_id?: string | null
          id?: string
          last_order_id?: string | null
          payment_method?: string | null
          payment_type?: string
          plan_code?: string
          project_slug?: string
          purchased_at?: string
          source_project?: string | null
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          email: string | null
          full_name: string | null
          phone: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string
          email?: string | null
          full_name?: string | null
          phone?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          email?: string | null
          full_name?: string | null
          phone?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      webhook_events: {
        Row: {
          created_at: string
          error: string | null
          event_id: string
          id: string
          order_id: string
          payload: Json
          processed_at: string
          project_slug: string
          status: string
          user_id: string | null
        }
        Insert: {
          created_at?: string
          error?: string | null
          event_id: string
          id?: string
          order_id: string
          payload: Json
          processed_at?: string
          project_slug: string
          status?: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          error?: string | null
          event_id?: string
          id?: string
          order_id?: string
          payload?: Json
          processed_at?: string
          project_slug?: string
          status?: string
          user_id?: string | null
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      current_org_id: { Args: never; Returns: string }
      current_org_subdomain: { Args: never; Returns: string }
      has_role_on_org: {
        Args: { org_id: string; required_role: string }
        Returns: boolean
      }
      resolve_org_id_by_slug: { Args: { org_slug: string }; Returns: string }
      role_rank: { Args: { role_name: string }; Returns: number }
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
