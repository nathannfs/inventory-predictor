"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useToast } from "@/hooks/use-toast"
import { createSupabaseBrowserClient } from "@/lib/supabase/client"
import {
  createProductAction,
  deleteProductAction,
  updateProductAction,
} from "../actions"
import type { CreateProductInput, UpdateProductInput } from "../schema"
import type { Product } from "../types"

export function useProducts() {
  const queryClient = useQueryClient()
  const { toast } = useToast()
  const supabase = createSupabaseBrowserClient()

  // Leitura com React Query
  const query = useQuery({
    queryKey: ["products"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("products")
        .select("*")
        .order("created_at", { ascending: false })

      if (error) throw error
      return data as Product[]
    },
  })

  // Mutation de criação com Optimistic Update
  const createMutation = useMutation({
    mutationFn: async (input: CreateProductInput) => {
      const result = await createProductAction(input)
      if (!result.success) throw new Error(result.error)
      return result.data
    },
    onMutate: async (newProduct) => {
      // Cancela queries em andamento
      await queryClient.cancelQueries({ queryKey: ["products"] })

      // Snapshot do estado anterior
      const previousData = queryClient.getQueryData<Product[]>(["products"])

      // Atualiza cache com item temporário
      queryClient.setQueryData<Product[]>(["products"], (old = []) => [
        {
          ...newProduct,
          id: "temp-id",
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          user_id: "temp-user-id",
        } as Product,
        ...old,
      ])

      return { previousData }
    },
    onError: (_err, _newProduct, context) => {
      // Rollback em caso de erro
      if (context?.previousData) {
        queryClient.setQueryData(["products"], context.previousData)
      }
      toast({
        title: "Erro",
        description: "Não foi possível criar o produto",
        variant: "destructive",
      })
    },
    onSuccess: () => {
      toast({
        title: "Sucesso",
        description: "Produto criado com sucesso",
      })
    },
    onSettled: () => {
      // Invalida para buscar dados reais
      queryClient.invalidateQueries({
        predicate: (query) => query.queryKey[0] === "products",
      })
    },
  })

  // Mutation de atualização
  const updateMutation = useMutation({
    mutationFn: async (input: UpdateProductInput) => {
      const result = await updateProductAction(input)
      if (!result.success) throw new Error(result.error)
      return result.data
    },
    onMutate: async (updatedProduct) => {
      await queryClient.cancelQueries({ queryKey: ["products"] })

      const previousData = queryClient.getQueryData<Product[]>(["products"])

      queryClient.setQueryData<Product[]>(["products"], (old = []) =>
        old.map((product) =>
          product.id === updatedProduct.id
            ? { ...product, ...updatedProduct }
            : product,
        ),
      )

      return { previousData }
    },
    onError: (_err, _updatedProduct, context) => {
      if (context?.previousData) {
        queryClient.setQueryData(["products"], context.previousData)
      }
      toast({
        title: "Erro",
        description: "Não foi possível atualizar o produto",
        variant: "destructive",
      })
    },
    onSuccess: () => {
      toast({
        title: "Sucesso",
        description: "Produto atualizado com sucesso",
      })
    },
    onSettled: () => {
      queryClient.invalidateQueries({
        predicate: (query) => query.queryKey[0] === "products",
      })
    },
  })

  // Mutation de exclusão
  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const result = await deleteProductAction(id)
      if (!result.success) throw new Error(result.error)
      return id
    },
    onMutate: async (deletedId) => {
      await queryClient.cancelQueries({ queryKey: ["products"] })

      const previousData = queryClient.getQueryData<Product[]>(["products"])

      queryClient.setQueryData<Product[]>(["products"], (old = []) =>
        old.filter((product) => product.id !== deletedId),
      )

      return { previousData }
    },
    onError: (_err, _deletedId, context) => {
      if (context?.previousData) {
        queryClient.setQueryData(["products"], context.previousData)
      }
      toast({
        title: "Erro",
        description: "Não foi possível deletar o produto",
        variant: "destructive",
      })
    },
    onSuccess: () => {
      toast({
        title: "Sucesso",
        description: "Produto deletado com sucesso",
      })
    },
    onSettled: () => {
      queryClient.invalidateQueries({
        predicate: (query) => query.queryKey[0] === "products",
      })
    },
  })

  return {
    products: query.data ?? [],
    isLoading: query.isLoading,
    error: query.error,
    createProduct: createMutation.mutate,
    updateProduct: updateMutation.mutate,
    deleteProduct: deleteMutation.mutate,
    isCreating: createMutation.isPending,
    isUpdating: updateMutation.isPending,
    isDeleting: deleteMutation.isPending,
  }
}
