import { z } from "zod"

// Defina seus schemas de validação aqui
export const create[Entity]Schema = z.object({
  // Seus campos aqui
  name: z.string().min(1, "Campo obrigatório"),
})

export const update[Entity]Schema = create[Entity]Schema.partial().extend({
  id: z.string().uuid(),
})

export type Create[Entity]Input = z.infer<typeof create[Entity]Schema>
export type Update[Entity]Input = z.infer<typeof update[Entity]Schema>
