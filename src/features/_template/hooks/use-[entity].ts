"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { createSupabaseBrowserClient } from "@/lib/supabase/client"
import { useToast } from "@/hooks/use-toast"
import {
  create[Entity]Action,
  delete[Entity]Action,
  update[Entity]Action,
} from "../actions"
import type { Create[Entity]Input, Update[Entity]Input } from "../schema"
import type { [Entity] } from "../types"

export function use[Entity]() {
  const queryClient = useQueryClient()
  const { toast } = useToast()
  const supabase = createSupabaseBrowserClient()

  // Leitura com React Query
  const query = useQuery({
    queryKey: ["[entity_plural]"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("[table_name]")
        .select("*")
        .order("created_at", { ascending: false })

      if (error) throw error
      return data as [Entity][]
    },
  })

  // Mutation de criação com Optimistic Update
  const createMutation = useMutation({
    mutationFn: async (input: Create[Entity]Input) => {
      const result = await create[Entity]Action(input)
      if (!result.success) throw new Error(result.error)
      return result.data
    },
    onMutate: async (newItem) => {
      await queryClient.cancelQueries({ queryKey: ["[entity_plural]"] })

      const previousData = queryClient.getQueryData<[Entity][]>(["[entity_plural]"])

      queryClient.setQueryData<[Entity][]>(["[entity_plural]"], (old = []) => [
        {
          ...newItem,
          id: "temp-id",
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          user_id: "temp-user-id",
        } as [Entity],
        ...old,
      ])

      return { previousData }
    },
    onError: (_err, _newItem, context) => {
      if (context?.previousData) {
        queryClient.setQueryData(["[entity_plural]"], context.previousData)
      }
      toast({
        title: "Erro",
        description: "Não foi possível criar o item",
        variant: "destructive",
      })
    },
    onSuccess: () => {
      toast({
        title: "Sucesso",
        description: "Item criado com sucesso",
      })
    },
    onSettled: () => {
      queryClient.invalidateQueries({
        predicate: (query) => query.queryKey[0] === "[entity_plural]",
      })
    },
  })

  // Mutation de atualização
  const updateMutation = useMutation({
    mutationFn: async (input: Update[Entity]Input) => {
      const result = await update[Entity]Action(input)
      if (!result.success) throw new Error(result.error)
      return result.data
    },
    onMutate: async (updatedItem) => {
      await queryClient.cancelQueries({ queryKey: ["[entity_plural]"] })

      const previousData = queryClient.getQueryData<[Entity][]>(["[entity_plural]"])

      queryClient.setQueryData<[Entity][]>(["[entity_plural]"], (old = []) =>
        old.map((item) =>
          item.id === updatedItem.id ? { ...item, ...updatedItem } : item,
        ),
      )

      return { previousData }
    },
    onError: (_err, _updatedItem, context) => {
      if (context?.previousData) {
        queryClient.setQueryData(["[entity_plural]"], context.previousData)
      }
      toast({
        title: "Erro",
        description: "Não foi possível atualizar o item",
        variant: "destructive",
      })
    },
    onSuccess: () => {
      toast({
        title: "Sucesso",
        description: "Item atualizado com sucesso",
      })
    },
    onSettled: () => {
      queryClient.invalidateQueries({
        predicate: (query) => query.queryKey[0] === "[entity_plural]",
      })
    },
  })

  // Mutation de exclusão
  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const result = await delete[Entity]Action(id)
      if (!result.success) throw new Error(result.error)
      return id
    },
    onMutate: async (deletedId) => {
      await queryClient.cancelQueries({ queryKey: ["[entity_plural]"] })

      const previousData = queryClient.getQueryData<[Entity][]>(["[entity_plural]"])

      queryClient.setQueryData<[Entity][]>(["[entity_plural]"], (old = []) =>
        old.filter((item) => item.id !== deletedId),
      )

      return { previousData }
    },
    onError: (_err, _deletedId, context) => {
      if (context?.previousData) {
        queryClient.setQueryData(["[entity_plural]"], context.previousData)
      }
      toast({
        title: "Erro",
        description: "Não foi possível deletar o item",
        variant: "destructive",
      })
    },
    onSuccess: () => {
      toast({
        title: "Sucesso",
        description: "Item deletado com sucesso",
      })
    },
    onSettled: () => {
      queryClient.invalidateQueries({
        predicate: (query) => query.queryKey[0] === "[entity_plural]",
      })
    },
  })

  return {
    [entity_plural]: query.data ?? [],
    isLoading: query.isLoading,
    error: query.error,
    create[Entity]: createMutation.mutate,
    update[Entity]: updateMutation.mutate,
    delete[Entity]: deleteMutation.mutate,
    isCreating: createMutation.isPending,
    isUpdating: updateMutation.isPending,
    isDeleting: deleteMutation.isPending,
  }
}
