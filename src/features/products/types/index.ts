/**
 * Product Types
 *
 * Em produção, estes tipos devem estender os tipos do Supabase:
 *
 * import type { Database } from "@/lib/supabase/types"
 * type ProductRow = Database["public"]["Tables"]["products"]["Row"]
 * export interface Product extends ProductRow { ... }
 */

export interface Product {
  id: string
  name: string
  description: string
  quantity: number
  price: number
  phone: string
  created_at: string
  updated_at: string
}
