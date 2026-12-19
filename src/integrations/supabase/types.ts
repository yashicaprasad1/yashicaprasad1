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
  public: {
    Tables: {
      company_financials: {
        Row: {
          cost_of_revenue: number | null
          currency: string
          current_assets: number | null
          current_liabilities: number | null
          end_date: string
          fiscal_year: number
          gross_profit: number | null
          interest_expense: number | null
          net_income: number | null
          operating_expenses: number | null
          operating_income: number | null
          other_income_expense: number | null
          research_development: number | null
          selling_general_admin: number | null
          source: string
          stockholders_equity: number | null
          symbol: string
          tax_provision: number | null
          total_assets: number | null
          total_debt: number | null
          total_revenue: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cost_of_revenue?: number | null
          currency: string
          current_assets?: number | null
          current_liabilities?: number | null
          end_date: string
          fiscal_year: number
          gross_profit?: number | null
          interest_expense?: number | null
          net_income?: number | null
          operating_expenses?: number | null
          operating_income?: number | null
          other_income_expense?: number | null
          research_development?: number | null
          selling_general_admin?: number | null
          source?: string
          stockholders_equity?: number | null
          symbol: string
          tax_provision?: number | null
          total_assets?: number | null
          total_debt?: number | null
          total_revenue?: number | null
          updated_at?: string
        }
        Update: {
          cost_of_revenue?: number | null
          currency?: string
          current_assets?: number | null
          current_liabilities?: number | null
          end_date?: string
          fiscal_year?: number
          gross_profit?: number | null
          interest_expense?: number | null
          net_income?: number | null
          operating_expenses?: number | null
          operating_income?: number | null
          other_income_expense?: number | null
          research_development?: number | null
          selling_general_admin?: number | null
          source?: string
          stockholders_equity?: number | null
          symbol?: string
          tax_provision?: number | null
          total_assets?: number | null
          total_debt?: number | null
          total_revenue?: number | null
          updated_at?: string
        }
        Relationships: []
      }
      company_profiles: {
        Row: {
          annual_returns: Json | null
          aum: number | null
          cagr_10y: number | null
          cagr_1y: number | null
          cagr_2y: number | null
          cagr_3y: number | null
          cagr_5y: number | null
          description: string | null
          dividend_yield: number | null
          expense_ratio: number | null
          financial_ratios: Json | null
          financials_checked_at: string | null
          financials_status: string | null
          fund_family: string | null
          industry: string | null
          market_cap: number | null
          pe_ratio: number | null
          returns_as_of: string | null
          sector: string | null
          symbol: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          annual_returns?: Json | null
          aum?: number | null
          cagr_10y?: number | null
          cagr_1y?: number | null
          cagr_2y?: number | null
          cagr_3y?: number | null
          cagr_5y?: number | null
          description?: string | null
          dividend_yield?: number | null
          expense_ratio?: number | null
          financial_ratios?: Json | null
          financials_checked_at?: string | null
          financials_status?: string | null
          fund_family?: string | null
          industry?: string | null
          market_cap?: number | null
          pe_ratio?: number | null
          returns_as_of?: string | null
          sector?: string | null
          symbol: string
          updated_at?: string
        }
        Update: {
          annual_returns?: Json | null
          aum?: number | null
          cagr_10y?: number | null
          cagr_1y?: number | null
          cagr_2y?: number | null
          cagr_3y?: number | null
          cagr_5y?: number | null
          description?: string | null
          dividend_yield?: number | null
          expense_ratio?: number | null
          financial_ratios?: Json | null
          financials_checked_at?: string | null
          financials_status?: string | null
          fund_family?: string | null
          industry?: string | null
          market_cap?: number | null
          pe_ratio?: number | null
          returns_as_of?: string | null
          sector?: string | null
          symbol?: string
          updated_at?: string
        }
        Relationships: []
      }
      daily_candles: {
        Row: {
          adj_close: number
          close: number
          date: string
          high: number
          low: number
          open: number
          symbol: string
          volume: number
        }
        ComputedFields: never
        Insert: {
          adj_close: number
          close: number
          date: string
          high: number
          low: number
          open: number
          symbol: string
          volume?: number
        }
        Update: {
          adj_close?: number
          close?: number
          date?: string
          high?: number
          low?: number
          open?: number
          symbol?: string
          volume?: number
        }
        Relationships: []
      }
      monthly_candles: {
        Row: {
          adj_close: number
          change_pct: number | null
          close: number
          date: string
          high: number
          low: number
          open: number
          symbol: string
          volume: number
        }
        ComputedFields: never
        Insert: {
          adj_close: number
          change_pct?: number | null
          close: number
          date: string
          high: number
          low: number
          open: number
          symbol: string
          volume?: number
        }
        Update: {
          adj_close?: number
          change_pct?: number | null
          close?: number
          date?: string
          high?: number
          low?: number
          open?: number
          symbol?: string
          volume?: number
        }
        Relationships: []
      }
      monthly_drawdowns: {
        Row: {
          active_episode: Json | null
          as_of: string
          episodes: NonNullable<Json>
          symbol: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active_episode?: Json | null
          as_of: string
          episodes?: NonNullable<Json>
          symbol: string
          updated_at?: string
        }
        Update: {
          active_episode?: Json | null
          as_of?: string
          episodes?: NonNullable<Json>
          symbol?: string
          updated_at?: string
        }
        Relationships: []
      }
      paper_orders: {
        Row: {
          cancelled_at: string | null
          created_at: string
          filled_at: string | null
          filled_price: number | null
          id: string
          limit_price: number | null
          order_type: string
          quantity: number
          realized_pnl: number | null
          reserved_cash: number
          side: string
          status: string
          stop_price: number | null
          symbol: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          cancelled_at?: string | null
          created_at?: string
          filled_at?: string | null
          filled_price?: number | null
          id?: string
          limit_price?: number | null
          order_type: string
          quantity: number
          realized_pnl?: number | null
          reserved_cash?: number
          side: string
          status?: string
          stop_price?: number | null
          symbol: string
          user_id: string
        }
        Update: {
          cancelled_at?: string | null
          created_at?: string
          filled_at?: string | null
          filled_price?: number | null
          id?: string
          limit_price?: number | null
          order_type?: string
          quantity?: number
          realized_pnl?: number | null
          reserved_cash?: number
          side?: string
          status?: string
          stop_price?: number | null
          symbol?: string
          user_id?: string
        }
        Relationships: []
      }
      paper_portfolios: {
        Row: {
          cash_balance: number
          created_at: string
          initial_cash: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          cash_balance?: number
          created_at?: string
          initial_cash?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          cash_balance?: number
          created_at?: string
          initial_cash?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      paper_positions: {
        Row: {
          quantity: number
          symbol: string
          total_cost: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          quantity: number
          symbol: string
          total_cost: number
          updated_at?: string
          user_id: string
        }
        Update: {
          quantity?: number
          symbol?: string
          total_cost?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      saved_comparisons: {
        Row: {
          range: string
          symbols: string[]
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          range?: string
          symbols: string[]
          updated_at?: string
          user_id?: string
        }
        Update: {
          range?: string
          symbols?: string[]
          updated_at?: string
          user_id?: string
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
        ComputedFields: never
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
      video_channel_cache: {
        Row: {
          channel_id: string
          fetched_at: string
          items: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          channel_id: string
          fetched_at: string
          items: NonNullable<Json>
        }
        Update: {
          channel_id?: string
          fetched_at?: string
          items?: NonNullable<Json>
        }
        Relationships: []
      }
      watchlist_items: {
        Row: {
          created_at: string
          id: string
          symbol: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          symbol: string
          user_id?: string
        }
        Update: {
          created_at?: string
          id?: string
          symbol?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      admin_data_health: { Args: { p_symbols: string[] }; Returns: Json }
      cancel_paper_order: { Args: { p_order_id: string }; Returns: undefined }
      execute_due_paper_orders: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      fill_paper_order: { Args: { p_order_id: string }; Returns: undefined }
      get_market_sizes: {
        Args: Record<PropertyKey, never>
        Returns: {
          size: number
          symbol: string
        }[]
      }
      get_market_ytd: { Args: Record<PropertyKey, never>; Returns: Json }
      get_paper_prices: {
        Args: { p_symbols: string[] }
        Returns: {
          close: number
          date: string
          symbol: string
        }[]
      }
      get_top_movers: {
        Args: { p_limit?: number }
        Returns: {
          as_of: string
          change: number
          close: number
          direction: string
          symbol: string
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      place_paper_order: {
        Args: {
          p_limit_price?: number
          p_order_type: string
          p_quantity: number
          p_side: string
          p_stop_price?: number
          p_symbol: string
        }
        Returns: string
      }
      reset_paper_portfolio: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
    }
    Enums: {
      app_role: "admin" | "user"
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
  public: {
    Enums: {
      app_role: ["admin", "user"],
    },
  },
} as const
