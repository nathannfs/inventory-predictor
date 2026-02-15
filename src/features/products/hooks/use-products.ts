"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useToast } from "@/hooks/use-toast"
import {
  createProductAction,
  deleteProductAction,
  updateProductAction,
} from "../actions"
import type { CreateProductInput, UpdateProductInput } from "../schema"
import type { Product } from "../types"

/**
 * Hook para gerenciar produtos com React Query
 *
 * Implementa:
 * - Leitura com useQuery
 * - Mutações com useMutation
 * - Optimistic Updates com rollback automático
 * - Invalidação de cache
 */

// Dados mock iniciais (em produção, vem do Supabase)
const MOCK_PRODUCTS: Product[] = [
  {
    id: "1",
    name: "Notebook Dell XPS 13",
    description: "Notebook ultra portátil com processador Intel i7",
    quantity: 5,
    price: 8999.99,
    phone: "11999887766",
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: "2",
    name: "Mouse Logitech MX Master 3",
    description: "Mouse ergonômico sem fio para produtividade",
    quantity: 15,
    price: 599.9,
    phone: "11988776655",
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: "3",
    name: "Teclado Mecânico Keychron K2",
    description: "Teclado mecânico compacto Bluetooth",
    quantity: 8,
    price: 899.0,
    phone: "11977665544",
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
]

export function useProducts() {
  const { toast } = useToast()
  const queryClient = useQueryClient()

  // Leitura: busca produtos
  const query = useQuery({
    queryKey: ["products"],
    queryFn: async () => {
      // Em produção:
      // const { data, error } = await supabase.from("products").select("*").order("created_at", { ascending: false })
      // if (error) throw error
      // return data as Product[]

      // Mock: retorna dados estáticos
      return MOCK_PRODUCTS
    },
  })

  // Mutation: criar produto
  const createMutation = useMutation({
    mutationFn: async (input: CreateProductInput) => {
      const result = await createProductAction(input)
      if (!result.success) throw new Error(result.error)
      return result.data
    },
    // Optimistic Update: Atualiza UI antes da resposta
    onMutate: async (newProduct) => {
      // Cancela queries em andamento
      await queryClient.cancelQueries({ queryKey: ["products"] })

      // Snapshot dos dados anteriores
      const previousData = queryClient.getQueryData<Product[]>(["products"])

      // Atualiza cache otimisticamente
      queryClient.setQueryData<Product[]>(["products"], (old = []) => [
        {
          ...newProduct,
          id: `temp-${Date.now()}`,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        } as Product,
        ...old,
      ])

      return { previousData }
    },
    // Rollback em caso de erro
    onError: (error, _newProduct, context) => {
      if (context?.previousData) {
        queryClient.setQueryData(["products"], context.previousData)
      }
      toast.error("Erro ao criar produto", {
        description: error.message,
      })
    },
    // Sucesso
    onSuccess: () => {
      toast.success("Produto criado com sucesso")
    },
    // Invalidação: garante dados reais
    onSettled: () => {
      queryClient.invalidateQueries({
        predicate: (query) => query.queryKey[0] === "products",
      })
    },
  })

  // Mutation: atualizar produto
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
            ? {
                ...product,
                ...updatedProduct,
                updated_at: new Date().toISOString(),
              }
            : product,
        ),
      )

      return { previousData }
    },
    onError: (error, _updatedProduct, context) => {
      if (context?.previousData) {
        queryClient.setQueryData(["products"], context.previousData)
      }
      toast.error("Erro ao atualizar produto", {
        description: error.message,
      })
    },
    onSuccess: () => {
      toast.success("Produto atualizado com sucesso")
    },
    onSettled: () => {
      queryClient.invalidateQueries({
        predicate: (query) => query.queryKey[0] === "products",
      })
    },
  })

  // Mutation: deletar produto
  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const result = await deleteProductAction(id)
      if (!result.success) throw new Error(result.error)
    },
    onMutate: async (deletedId) => {
      await queryClient.cancelQueries({ queryKey: ["products"] })

      const previousData = queryClient.getQueryData<Product[]>(["products"])

      queryClient.setQueryData<Product[]>(["products"], (old = []) =>
        old.filter((product) => product.id !== deletedId),
      )

      return { previousData }
    },
    onError: (error, _deletedId, context) => {
      if (context?.previousData) {
        queryClient.setQueryData(["products"], context.previousData)
      }
      toast.error("Erro ao deletar produto", {
        description: error.message,
      })
    },
    onSuccess: () => {
      toast.success("Produto deletado com sucesso")
    },
    onSettled: () => {
      queryClient.invalidateQueries({
        predicate: (query) => query.queryKey[0] === "products",
      })
    },
  })

  return {
    // Query data
    products: query.data,
    isLoading: query.isLoading,
    error: query.error,

    // Mutations
    createProduct: createMutation.mutate,
    updateProduct: updateMutation.mutate,
    deleteProduct: deleteMutation.mutate,

    // Mutation states
    isCreating: createMutation.isPending,
    isUpdating: updateMutation.isPending,
    isDeleting: deleteMutation.isPending,
  }
}
