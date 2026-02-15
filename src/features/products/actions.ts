"use server"

import { createSupabaseServerClient } from "@/lib/supabase/server"
import type { CreateProductInput, UpdateProductInput } from "./schema"
import { createProductSchema, updateProductSchema } from "./schema"

export async function createProductAction(input: CreateProductInput) {
  try {
    // Validação com Zod
    const validated = createProductSchema.parse(input)

    // Cliente Supabase Server-Side
    const supabase = await createSupabaseServerClient()

    // Verifica autenticação
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return { success: false, error: "Usuário não autenticado" }
    }

    // Insert no banco
    const { data, error } = await supabase
      .from("products")
      .insert({
        ...validated,
        user_id: user.id,
      })
      .select()
      .single()

    if (error) {
      return { success: false, error: error.message }
    }

    return { success: true, data }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Erro desconhecido",
    }
  }
}

export async function updateProductAction(input: UpdateProductInput) {
  try {
    const validated = updateProductSchema.parse(input)

    const supabase = await createSupabaseServerClient()

    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return { success: false, error: "Usuário não autenticado" }
    }

    const { id, ...updateData } = validated

    const { data, error } = await supabase
      .from("products")
      .update(updateData)
      .eq("id", id)
      .eq("user_id", user.id)
      .select()
      .single()

    if (error) {
      return { success: false, error: error.message }
    }

    return { success: true, data }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Erro desconhecido",
    }
  }
}

export async function deleteProductAction(id: string) {
  try {
    const supabase = await createSupabaseServerClient()

    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return { success: false, error: "Usuário não autenticado" }
    }

    const { error } = await supabase
      .from("products")
      .delete()
      .eq("id", id)
      .eq("user_id", user.id)

    if (error) {
      return { success: false, error: error.message }
    }

    return { success: true }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Erro desconhecido",
    }
  }
}
