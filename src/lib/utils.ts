import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function roundMoney(value: number) {
  return Math.round(value * 100) / 100
}

export function formatMoney(value: number) {
  return `$${new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 }).format(value)}`
}

export function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!)
}
