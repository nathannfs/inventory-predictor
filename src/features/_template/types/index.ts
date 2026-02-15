import type { Database } from "@/lib/supabase/types"

// Tipo base do Supabase
type [Entity]Row = Database["public"]["Tables"]["[table_name]"]["Row"]

// Interface estendendo o tipo do Supabase
export interface [Entity] extends [Entity]Row {
  // Adicione campos extras ou redefina se necessário
  // Ex: status: "active" | "inactive" (para enums mais estritos)
  // Ex: category?: Category | null (para relações)
}
