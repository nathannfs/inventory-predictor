import { z } from "zod"

export const createProductSchema = z.object({
  name: z.string().min(1, "Nome é obrigatório"),
  description: z.string().min(1, "Descrição é obrigatória"),
  quantity: z.coerce
    .number()
    .int()
    .min(0, "Quantidade deve ser maior ou igual a zero"),
  price: z.coerce.number().min(0.01, "Preço deve ser maior que zero"),
  phone: z.string().min(10, "Telefone deve ter no mínimo 10 dígitos"),
})

export const updateProductSchema = createProductSchema.partial().extend({
  id: z.uuid(),
})

export type CreateProductInput = z.infer<typeof createProductSchema>
export type UpdateProductInput = z.infer<typeof updateProductSchema>
