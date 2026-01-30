import type {
  ApiResponse,
  Claim,
  CreateClaimRequest,
  GetAllClaimsResponse,
  HealthCheckResponse,
} from "@/lib/types/claim"

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000"

/**
 * Generic API request handler
 */
async function apiRequest<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<ApiResponse<T>> {
  const url = `${API_BASE_URL}${endpoint}`
  
  const defaultHeaders: HeadersInit = {
    "Content-Type": "application/json",
  }

  const response = await fetch(url, {
    ...options,
    headers: {
      ...defaultHeaders,
      ...options.headers,
    },
  })

  const data = await response.json()

  if (!response.ok) {
    return {
      success: false,
      message: data.message || `Request failed with status ${response.status}`,
      data: data as T,
    }
  }

  return {
    success: true,
    message: data.message,
    data: data.data || data,
  }
}

/**
 * Health check endpoint
 */
export async function healthCheck(): Promise<ApiResponse<HealthCheckResponse>> {
  return apiRequest<HealthCheckResponse>("/health", {
    method: "GET",
  })
}

/**
 * Create a new claim
 */
export async function createClaim(
  claimData: CreateClaimRequest
): Promise<ApiResponse<Claim>> {
  return apiRequest<Claim>("/api/claims", {
    method: "POST",
    body: JSON.stringify(claimData),
  })
}

/**
 * Get all claims with pagination
 */
export async function getAllClaims(
  page: number = 1,
  limit: number = 10
): Promise<ApiResponse<GetAllClaimsResponse>> {
  const queryParams = new URLSearchParams({
    page: page.toString(),
    limit: limit.toString(),
  })

  return apiRequest<GetAllClaimsResponse>(`/api/claims?${queryParams}`, {
    method: "GET",
  })
}

/**
 * Get claim by ID
 */
export async function getClaimById(id: string): Promise<ApiResponse<Claim>> {
  return apiRequest<Claim>(`/api/claims/${id}`, {
    method: "GET",
  })
}

/**
 * Submit a claim (only works if status is "adjudicated")
 */
export async function submitClaim(id: string): Promise<ApiResponse<Claim>> {
  return apiRequest<Claim>(`/api/claims/${id}/submit`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
  })
}
