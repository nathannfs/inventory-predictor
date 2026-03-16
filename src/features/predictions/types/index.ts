export interface ReorderPointRecommendation {
  sku: string
  reorderPoint: number
  velocityDaily: number
  supplierLeadTimeDays: number
  safetyStock: number
  currentStock: number
  stockoutDays: number | null
  isAtRisk: boolean
  recommendedOrderQty: number
}
