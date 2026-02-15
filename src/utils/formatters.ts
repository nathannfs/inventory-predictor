export const formatCurrency = (
  value?: number | null,
  fallback = "R$ 0,00",
): string => {
  if (typeof value !== "number" || Number.isNaN(value)) {
    return fallback
  }
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(value)
}

export const formatPercentage = (
  value?: number | null,
  fallback = "0,00%",
): string => {
  if (typeof value !== "number" || Number.isNaN(value)) {
    return fallback
  }
  return `${value.toFixed(2)}%`.replace(".", ",")
}

export const formatCurrencyInput = (value: number | string): string => {
  if (value === null || value === undefined || value === "") {
    return ""
  }

  const amount = typeof value === "number" ? value : parseCurrencyInput(value)

  if (Number.isNaN(amount)) {
    return ""
  }

  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(amount)
}

export const parseCurrencyInput = (value: string): number => {
  const numbers = value.replace(/\D/g, "")
  if (!numbers) return 0

  return parseFloat(numbers) / 100
}

export const formatPercentageInput = (value: number | string): string => {
  if (value === null || value === undefined || value === "") {
    return ""
  }

  const num = typeof value === "number" ? value : parsePercentageInput(value)

  if (Number.isNaN(num)) return ""

  return num.toLocaleString("pt-BR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

export function onlyNumbers(value: string): string {
  return value.replace(/\D/g, "")
}

export const parsePercentageInput = (value: string): number => {
  const numbers = value.replace(/\D/g, "")
  if (!numbers) return 0

  const num = parseFloat(numbers) / 100
  return Math.min(num, 100)
}

export const formatPhone = (value: string): string => {
  const numbers = onlyNumbers(value)

  if (numbers.length <= 2) {
    return numbers
  }

  if (numbers.length <= 6) {
    return `(${numbers.slice(0, 2)}) ${numbers.slice(2)}`
  }

  if (numbers.length <= 10) {
    return `(${numbers.slice(0, 2)}) ${numbers.slice(2, 6)}-${numbers.slice(6)}`
  }

  return `(${numbers.slice(0, 2)}) ${numbers.slice(2, 7)}-${numbers.slice(7, 11)}`
}
