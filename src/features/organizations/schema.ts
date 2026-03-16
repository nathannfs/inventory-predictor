import { z } from "zod"

export const organizationSlugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/, "Slug invalido")

export const organizationNameSchema = z
  .string()
  .trim()
  .min(2, "Nome da organizacao muito curto")
  .max(120, "Nome da organizacao muito longo")

export const organizationRoleSchema = z.enum([
  "owner",
  "admin",
  "member",
  "viewer",
])

export const createOrganizationSchema = z
  .object({
    name: organizationNameSchema,
    slug: organizationSlugSchema,
  })
  .strict()

export const updateOrganizationSchema = z
  .object({
    organizationId: z.uuid(),
    name: organizationNameSchema.optional(),
    slug: organizationSlugSchema.optional(),
  })
  .strict()

export const inviteOrganizationMemberSchema = z
  .object({
    organizationId: z.uuid(),
    email: z.email("Email invalido").transform((value) => value.toLowerCase()),
    role: organizationRoleSchema.default("member"),
  })
  .strict()

export type CreateOrganizationInput = z.input<typeof createOrganizationSchema>
export type UpdateOrganizationInput = z.input<typeof updateOrganizationSchema>
export type InviteOrganizationMemberInput = z.input<
  typeof inviteOrganizationMemberSchema
>
