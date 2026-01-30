// Claim status types
export type ClaimStatus = "pending" | "digitizing" | "adjudicating" | "adjudicated" | "submitted"

// UI status types (uppercase)
export type ClaimStatusUI = "PENDING" | "DIGITIZING" | "ADJUDICATING" | "ADJUDICATED" | "SUBMITTED"

// URL structure
export interface DocumentUrl {
  url: string
  documentId?: number | string
}

// Patient details
export interface PatientDetails {
  name: string
}

// Policy document
export interface PolicyDocument {
  policyName: string
}

// Create claim request
export interface CreateClaimRequest {
  patientDetails: PatientDetails
  prescriptionsUrls: DocumentUrl[]
  invoiceUrls: DocumentUrl[]
  supportDocumentsUrl: DocumentUrl[]
  userRaisedAmount: string
  requestDate: string
  policyDocuments: PolicyDocument[]
}

// Invoice metadata
export interface InvoiceMetadata {
  invoice_number: string
  invoice_date: string
}

// Patient provider details
export interface PatientProviderDetails {
  patient_name: string
  clinic_name: string
  clinic_address?: string
  doctor_name?: string
  pharmacy_name?: string
}

// Line item
export interface LineItem {
  service_name: string
  description?: string
  quantity?: number
  unit_cost?: number
  total_cost: number
  adjudicated_cost?: number
  ai_note?: string
}

// Billing info line items
export interface BillingLineItems {
  lab_tests?: LineItem[]
  medicines?: LineItem[]
  others?: LineItem[]
}

// Billing info
export interface BillingInfo {
  line_items: BillingLineItems
  gross_total: number
  tax_amount: number
  discount_amount: number
  final_amount: number
}

// Invoice data
export interface InvoiceData {
  invoice_metadata: InvoiceMetadata
  patient_provider_details: PatientProviderDetails
  billing_info: BillingInfo
}

// Prescription content data
export interface PrescriptionContentData {
  clinic_name?: string
  doctor_name?: string
  doctor_qualification?: string
  doctor_specialization?: string
  patient_name?: string
  patient_gender?: string
  patient_age?: string
  consult_date?: string
  chief_complaints?: string[]
  diagnosis_name?: string
  icd_10_code?: string
}

// Prescription content
export interface PrescriptionContent {
  data: PrescriptionContentData
}

// Prescription data
export interface PrescriptionData {
  content: PrescriptionContent
}

// Lab report data (if needed)
export interface LabReportData {
  [key: string]: any
}

// Rejection reason
export interface RejectionReason {
  value: string
  title: string
  reasoning: string
}

// Policy validation
export interface PolicyValidation {
  isActive: boolean
  isDateValid: boolean
  benefitCoverage: boolean
  coverageLimits: boolean
}

// Matching results
export interface MatchingResults {
  medicines?: any[]
  labTests?: any[]
  others?: any[]
}

// Adjudication result
export interface AdjudicationResult {
  approved: boolean
  rejectionReasons?: RejectionReason[]
  notes?: string
  totalClaimedAmount?: number
  totalReimbursableAmount?: number
  aiExplanation?: string
  processedAt: string
  policyValidation?: PolicyValidation
  matchingResults?: MatchingResults
}

// Medicine match
export interface MedicineMatch {
  index: number
  name: string
  isPrescriptionMatch: boolean
  remark?: string
  reason?: string
  isLabReportPresent?: boolean
  adjudicatedAmount?: number
}

// Lab test match
export interface LabTestMatch {
  index: number
  name?: string | null
  isPrescriptionMatch: boolean
  remark?: string
  reason?: string
  isLabReportPresent?: boolean
  adjudicatedAmount?: number
}

// Others match
export interface OthersMatch {
  index: number
  name?: string
  isPrescriptionMatch?: boolean
  remark?: string
  reason?: string
}

// Claim data (full claim response)
export interface Claim {
  _id: string
  patientDetails: PatientDetails
  prescriptionsUrls: DocumentUrl[]
  invoiceUrls: DocumentUrl[]
  supportDocumentsUrl: DocumentUrl[]
  userRaisedAmount: string
  requestDate: string
  policyDocuments: PolicyDocument[]
  policyName: string
  status: ClaimStatus
  prescriptionData?: PrescriptionData
  invoiceData?: InvoiceData
  labReportData?: LabReportData
  medicineMatches?: MedicineMatch[]
  labTestMatches?: LabTestMatch[]
  othersMatches?: OthersMatch[]
  adjudicationResult?: AdjudicationResult
  matchingResults?: MatchingResults
  createdAt: string
  updatedAt: string
}

// API response wrapper
export interface ApiResponse<T> {
  success: boolean
  message?: string
  data: T
}

// Get all claims response
export interface GetAllClaimsResponse {
  claims: Claim[]
  total: number
  page: number
  totalPages: number
}

// Health check response
export interface HealthCheckResponse {
  status: string
}
