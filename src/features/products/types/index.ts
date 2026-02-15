import type { Database } from "@/lib/supabase/types"

// Tipo base do Supabase (quando você gerar os tipos reais, vai ficar assim)
type ProductRow = Database["public"]["Tables"]["products"]["Row"]

// Para este exemplo, vamos definir manualmente pois não temos banco ainda
export interface Product {
  id: string
  name: string
  description: string
  quantity: number
  price: number
  phone: string
  created_at: string
  updated_at: string
  user_id: string
}

// Se você tivesse tipos do Supabase, faria assim:
// export interface Product extends ProductRow {
//   // Adicione campos extras ou redefina se necessário
// }
