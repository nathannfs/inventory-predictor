"use server"

import { createSupabaseServerClient } from "@/lib/supabase/server"
import { create[Entity]Schema, update[Entity]Schema } from "./schema"
import type { Create[Entity]Input, Update[Entity]Input } from "./schema"

export async function create[Entity]Action(input: Create[Entity]Input) {
  try {
    const validated = create[Entity]Schema.parse(input)
    const supabase = await createSupabaseServerClient()

    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return { success: false, error: "Usuário não autenticado" }
    }

    const { data, error } = await supabase
      .from("[table_name]")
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

export async function update[Entity]Action(input: Update[Entity]Input) {
  try {
    const validated = update[Entity]Schema.parse(input)
    const supabase = await createSupabaseServerClient()

    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return { success: false, error: "Usuário não autenticado" }
    }

    const { id, ...updateData } = validated

    const { data, error } = await supabase
      .from("[table_name]")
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

export async function delete[Entity]Action(id: string) {
  try {
    const supabase = await createSupabaseServerClient()

    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return { success: false, error: "Usuário não autenticado" }
    }

    const { error } = await supabase
      .from("[table_name]")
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
