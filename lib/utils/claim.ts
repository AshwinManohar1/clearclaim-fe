import type { ClaimStatus, ClaimStatusUI } from "@/lib/types/claim"

/**
 * Maps API status (lowercase) to UI status (uppercase)
 */
export function mapStatusToUI(status: ClaimStatus): ClaimStatusUI {
  return status.toUpperCase() as ClaimStatusUI
}

/**
 * Formats a number to string with 2 decimal places
 */
export function formatAmount(amount: number | string): string {
  const num = typeof amount === "string" ? parseFloat(amount) : amount
  return num.toFixed(2)
}

/**
 * Formats date to DD/MM/YYYY format
 */
export function formatDateToDDMMYYYY(date: Date): string {
  const day = String(date.getDate()).padStart(2, "0")
  const month = String(date.getMonth() + 1).padStart(2, "0")
  const year = date.getFullYear()
  return `${day}/${month}/${year}`
}
