"use server"

import type { CreateProductInput, UpdateProductInput } from "./schema"
import { createProductSchema, updateProductSchema } from "./schema"
import type { Product } from "./types"

/**
 * MOCK Server Actions
 *
 * Estas actions simulam operações com o banco de dados.
 * Em produção, substitua por chamadas reais ao Supabase:
 *
 * const supabase = await createSupabaseServerClient()
 * const { data: { user } } = await supabase.auth.getUser()
 * const { data, error } = await supabase.from("products").insert(...)
 */

// Simula delay de rede
const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

export async function createProductAction(
  input: CreateProductInput,
): Promise<
  { success: true; data: Product } | { success: false; error: string }
> {
  try {
    // Validação com Zod
    const validated = createProductSchema.parse(input)

    // Simula delay de rede
    await delay(500)

    // Simula criação no banco
    const newProduct: Product = {
      id: crypto.randomUUID(),
      ...validated,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }

    return { success: true, data: newProduct }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Erro desconhecido",
    }
  }
}

export async function updateProductAction(
  input: UpdateProductInput,
): Promise<
  { success: true; data: Product } | { success: false; error: string }
> {
  try {
    const validated = updateProductSchema.parse(input)

    await delay(500)

    // Simula update no banco
    const updatedProduct: Product = {
      id: validated.id,
      name: validated.name || "",
      description: validated.description || "",
      quantity: validated.quantity || 0,
      price: validated.price || 0,
      phone: validated.phone || "",
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }

    return { success: true, data: updatedProduct }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Erro desconhecido",
    }
  }
}

export async function deleteProductAction(
  _id: string,
): Promise<{ success: true } | { success: false; error: string }> {
  try {
    await delay(500)

    // Simula delete no banco
    return { success: true }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Erro desconhecido",
    }
  }
}
