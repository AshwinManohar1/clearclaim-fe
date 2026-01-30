"use client"

import React, { useState, useEffect, useCallback } from "react"
import Link from "next/link"
import { useParams, useRouter } from "next/navigation"
import { 
  ArrowLeft, 
  ArrowRight,
  CheckCircle, 
  AlertTriangle,
  FileText,
  Receipt,
  FolderOpen,
  User,
  Building,
  Stethoscope,
  Calendar,
  Hash,
  FlaskConical,
  Pill,
  Package,
  Send,
  XCircle,
  Check,
  Edit3,
  Sparkles,
  ShieldCheck,
  AlertCircle,
  X,
  Plus,
  Trash2,
  MessageSquare,
  Ban,
  FileWarning,
  ShieldAlert,
  ChevronLeft,
  ChevronRight
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { toast } from "sonner"
import { getClaimById, submitClaim } from "@/lib/api/claims"
import type { Claim } from "@/lib/types/claim"
import { Loader2 } from "lucide-react"

// Mock data based on the API response structure
const mockClaimData = {
  _id: "697bd02220274201bc17ce49",
  patientDetails: {
    name: "Jaswanth Nanduri",
  },
  prescriptionsUrls: [
    {
      url: "https://api.getvisitapp.com/v3/reimbursements/6091928/b3c6b0f793da7964b3445253c94c593a.jpg",
    }
  ],
  invoiceUrls: [
    {
      url: "https://api.getvisitapp.com/v3/reimbursements/6091928/fff150710134ad80526827b5b5a94990.jpg",
    }
  ],
  supportDocumentsUrl: [],
  userRaisedAmount: "13500.00",
  requestDate: "15/12/2025",
  policyName: "Niva Bupa",
  status: "adjudicated",
  invoiceData: {
    invoice_metadata: {
      invoice_number: "CR34567900",
      invoice_date: "2026-06-20",
    },
    patient_provider_details: {
      patient_name: "Jaswanth Nanduri",
      clinic_name: "Apollo Hospitals",
      clinic_address: "Opposite IIMB, 154/11, Amalodbhavi Nagar, Panduranga Nagar, Bangalore-560076",
      doctor_name: "",
      pharmacy_name: "Apollo Pharmacy",
    },
    billing_info: {
      line_items: {
        lab_tests: [
          {
            service_name: "MRI SCANNING",
            description: "Multiplanar mutsequenta non-contrast MR study of lumbar spine",
            quantity: 1,
            unit_cost: 13600,
            total_cost: 13600,
            adjudicated_cost: 13600,
            ai_note: ""
          }
        ],
        medicines: [],
        others: []
      },
      gross_total: 13600,
      tax_amount: 0,
      discount_amount: 100,
      final_amount: 13500
    }
  },
  prescriptionData: {
    content: {
      data: {
        clinic_name: "Apollo 247",
        doctor_name: "Dr. Nitish Kumar",
        doctor_qualification: "MBBS",
        doctor_specialization: "Family Physician",
        patient_name: "Jaswanth Nanduri",
        patient_gender: "Male",
        patient_age: "23",
        consult_date: "2025-06-20",
        chief_complaints: ["MRI Scanning"],
        diagnosis_name: "Lower Back Pain",
        icd_10_code: "M54.5"
      }
    }
  },
  adjudicationResult: {
    approved: true,
    rejectionReasons: [],
    notes: "All items validated successfully",
    totalClaimedAmount: 13500,
    totalReimbursableAmount: 13500,
    aiExplanation: "All claimed items are covered under the policy. Patient details match prescription records.",
    processedAt: "2026-01-29T21:25:05.799Z",
    policyValidation: {
      isActive: true,
      isDateValid: true,
      benefitCoverage: true,
      coverageLimits: true
    }
  }
}

type DocumentTab = "prescription" | "invoice" | "extras"
type Step = 1 | 2 | 3

const steps = [
  { id: 1, name: "Patient & Clinical Validation" },
  { id: 2, name: "Item Adjudication" },
  { id: 3, name: "Final Summary & Submission" }
]

export default function ClaimReviewPage() {
  const params = useParams()
  const router = useRouter()
  const claimId = params.id as string
  
  // All state hooks must be declared first
  const [currentStep, setCurrentStep] = useState<Step>(1)
  const [activeTab, setActiveTab] = useState<DocumentTab>("prescription")
  const [isEditing, setIsEditing] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [messageToInsurer, setMessageToInsurer] = useState("")
  const [activeInsightIndex, setActiveInsightIndex] = useState(0)
  const [activeStep1InsightIndex, setActiveStep1InsightIndex] = useState(0)
  const [claim, setClaim] = useState<Claim | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [imageLoading, setImageLoading] = useState(true)
  
  // Editable form data
  const [formData, setFormData] = useState({
    patientName: "",
    doctorName: "",
    clinicName: "",
    merchantName: "",
    invoiceNumber: "",
    invoiceDate: "",
  })

  // Diagnosis as editable tags
  const [diagnosisTags, setDiagnosisTags] = useState<string[]>([])
  const [newDiagnosis, setNewDiagnosis] = useState("")

  // Chief Complaints as editable tags
  const [chiefComplaints, setChiefComplaints] = useState<string[]>([])
  const [newComplaint, setNewComplaint] = useState("")

  // Editable item data
  const [labItems, setLabItems] = useState<Array<{
    name: string
    price: number
    eligibleAmount: number
    approvedAmount: number
    isPrescriptionMatch?: boolean
    remark?: string
    reason?: string
  }>>([])
  const [medicineItems, setMedicineItems] = useState<Array<{
    name: string
    price: number
    itemCount: number
    eligibleAmount: number
    approvedAmount: number
    isPrescriptionMatch?: boolean
    remark?: string
    reason?: string
  }>>([])
  const [otherItems, setOtherItems] = useState<Array<{
    name: string
    price: number
    eligibleAmount: number
    approvedAmount: number
    isPrescriptionMatch?: boolean
    remark?: string
    reason?: string
  }>>([])

  // Fetch claim data
  useEffect(() => {
    const fetchClaim = async () => {
      try {
        setLoading(true)
        setError(null)
        const response = await getClaimById(claimId)
        
        if (response.success && response.data) {
          setClaim(response.data)
          
          // Validate that claim is in adjudicated status
          if (response.data.status !== "adjudicated") {
            toast.error(`Claim must be in 'adjudicated' status to submit. Current status: ${response.data.status}`)
          }
        } else {
          throw new Error(response.message || "Failed to fetch claim")
        }
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : "Failed to fetch claim"
        setError(errorMessage)
        toast.error(errorMessage)
      } finally {
        setLoading(false)
      }
    }

    if (claimId) {
      fetchClaim()
    }
  }, [claimId])

  // Update form data when claim loads
  useEffect(() => {
    if (claim) {
      setFormData({
        patientName: claim.patientDetails?.name || "",
        doctorName: (claim.prescriptionData?.content?.data?.doctor_name || claim.prescriptionData?.content?.doctor_name) || "",
        clinicName: claim.invoiceData?.patient_provider_details?.clinic_name || "",
        merchantName: claim.invoiceData?.patient_provider_details?.pharmacy_name || "",
        invoiceNumber: claim.invoiceData?.invoice_metadata?.invoice_number || "",
        invoiceDate: claim.invoiceData?.invoice_metadata?.invoice_date || "",
      })
    }
  }, [claim])

  // Update diagnosis tags when claim loads
  useEffect(() => {
    if (claim) {
      const prescription = claim.prescriptionData?.content?.data || claim.prescriptionData?.content
      if (prescription?.diagnosis_name) {
        setDiagnosisTags([prescription.diagnosis_name])
      }
    }
  }, [claim])

  // Update chief complaints when claim loads
  useEffect(() => {
    if (claim) {
      const prescription = claim.prescriptionData?.content?.data || claim.prescriptionData?.content
      if (prescription?.chief_complaints) {
        const complaints = Array.isArray(prescription.chief_complaints) 
          ? prescription.chief_complaints 
          : prescription.Chief_Complaints 
            ? [prescription.Chief_Complaints]
            : []
        setChiefComplaints(complaints)
      }
    }
  }, [claim])

  // Update item data when claim loads - use matches arrays from API
  useEffect(() => {
    if (!claim) return

    // Helper function to get invoice item by index
    const getInvoiceItemByIndex = (index: number, type: 'lab_tests' | 'medicines' | 'others') => {
      return claim.invoiceData?.billing_info?.line_items?.[type]?.[index]
    }

    // Lab Tests - use labTestMatches
    if (claim.labTestMatches && claim.labTestMatches.length > 0) {
      setLabItems(
        claim.labTestMatches.map((match) => {
          const invoiceItem = getInvoiceItemByIndex(match.index, 'lab_tests')
          const itemCost = invoiceItem?.total_cost ?? invoiceItem?.total ?? 0
          return {
            name: match.name || invoiceItem?.service_name || invoiceItem?.name || "Unknown",
            price: itemCost,
            eligibleAmount: itemCost,
            approvedAmount: invoiceItem?.adjudicated_cost ?? itemCost,
            isPrescriptionMatch: match.isPrescriptionMatch,
            remark: match.remark,
            reason: match.reason,
          }
        })
      )
    } else {
      // Fallback to invoice data if no matches
      setLabItems(
        claim.invoiceData?.billing_info?.line_items?.lab_tests?.map(item => {
          const itemCost = item.total_cost ?? item.total ?? 0
          return {
            name: item.service_name || item.name || "",
            price: itemCost,
            eligibleAmount: itemCost,
            approvedAmount: item.adjudicated_cost ?? itemCost,
            isPrescriptionMatch: true,
            remark: "",
            reason: "",
          }
        }) || []
      )
    }

    // Medicines - use medicineMatches
    if (claim.medicineMatches && claim.medicineMatches.length > 0) {
      setMedicineItems(
        claim.medicineMatches.map((match) => {
          const invoiceItem = getInvoiceItemByIndex(match.index, 'medicines')
          const itemCost = invoiceItem?.total_cost ?? invoiceItem?.total ?? 0
          const unitCost = invoiceItem?.unit_cost ?? itemCost
          return {
            name: match.name || invoiceItem?.service_name || invoiceItem?.name || "Unknown",
            price: unitCost,
            itemCount: invoiceItem?.quantity || 1,
            eligibleAmount: itemCost,
            approvedAmount: invoiceItem?.adjudicated_cost ?? itemCost,
            isPrescriptionMatch: match.isPrescriptionMatch,
            remark: match.remark,
            reason: match.reason,
          }
        })
      )
    } else {
      // Fallback to invoice data if no matches
      setMedicineItems(
        claim.invoiceData?.billing_info?.line_items?.medicines?.map(item => {
          const itemCost = item.total_cost ?? item.total ?? 0
          const unitCost = item.unit_cost ?? itemCost
          return {
            name: item.service_name || item.name || "",
            price: unitCost,
            itemCount: item.quantity || 1,
            eligibleAmount: itemCost,
            approvedAmount: item.adjudicated_cost ?? itemCost,
            isPrescriptionMatch: true,
            remark: "",
            reason: "",
          }
        }) || []
      )
    }

    // Others - use othersMatches
    if (claim.othersMatches && claim.othersMatches.length > 0) {
      setOtherItems(
        claim.othersMatches.map((match) => {
          const invoiceItem = getInvoiceItemByIndex(match.index, 'others')
          const itemCost = invoiceItem?.total_cost ?? invoiceItem?.total ?? 0
          return {
            name: match.name || invoiceItem?.service_name || invoiceItem?.name || "Unknown",
            price: itemCost,
            eligibleAmount: itemCost,
            approvedAmount: invoiceItem?.adjudicated_cost ?? itemCost,
            isPrescriptionMatch: match.isPrescriptionMatch ?? true,
            remark: match.remark,
            reason: match.reason,
          }
        })
      )
    } else {
      // Fallback to invoice data if no matches
      setOtherItems(
        claim.invoiceData?.billing_info?.line_items?.others?.map(item => {
          const itemCost = item.total_cost ?? item.total ?? 0
          return {
            name: item.service_name || item.name || "",
            price: itemCost,
            eligibleAmount: itemCost,
            approvedAmount: item.adjudicated_cost ?? itemCost,
            isPrescriptionMatch: true,
            remark: "",
            reason: "",
          }
        }) || []
      )
    }
  }, [claim])

  // Handle different prescription data structures
  const prescription = claim?.prescriptionData?.content?.data || claim?.prescriptionData?.content || null
  const invoice = claim?.invoiceData
  const adjudication = claim?.adjudicationResult

  // Calculate total reimbursable amount from adjudication result or matching results
  const calculateTotalReimbursable = (): number => {
    // First try to use totalReimbursableAmount from adjudication result
    if (adjudication?.totalReimbursableAmount !== undefined) {
      return adjudication.totalReimbursableAmount
    }

    // Fallback: Calculate from adjudicatedAmount in matching results
    let total = 0
    
    // Sum from medicine matches
    if (adjudication?.matchingResults?.medicines) {
      adjudication.matchingResults.medicines.forEach((match: any) => {
        if (match.adjudicatedAmount !== undefined) {
          total += match.adjudicatedAmount
        } else if (match.isPrescriptionMatch) {
          // If matched but no adjudicatedAmount, get from invoice
          const invoiceItem = invoice?.billing_info?.line_items?.medicines?.[match.index]
          if (invoiceItem) {
            total += invoiceItem.total_cost || invoiceItem.total || 0
          }
        }
      })
    }

    // Sum from lab test matches
    if (adjudication?.matchingResults?.labTests) {
      adjudication.matchingResults.labTests.forEach((match: any) => {
        if (match.adjudicatedAmount !== undefined) {
          total += match.adjudicatedAmount
        } else if (match.isPrescriptionMatch) {
          const invoiceItem = invoice?.billing_info?.line_items?.lab_tests?.[match.index]
          if (invoiceItem) {
            total += invoiceItem.total_cost || invoiceItem.total || 0
          }
        }
      })
    }

    // Sum from others matches
    if (adjudication?.matchingResults?.others) {
      adjudication.matchingResults.others.forEach((match: any) => {
        if (match.adjudicatedAmount !== undefined) {
          total += match.adjudicatedAmount
        } else if (match.isPrescriptionMatch !== false) {
          const invoiceItem = invoice?.billing_info?.line_items?.others?.[match.index]
          if (invoiceItem) {
            total += invoiceItem.total_cost || invoiceItem.total || 0
          }
        }
      })
    }

    return total
  }

  const totalReimbursableAmount = calculateTotalReimbursable()

  // AI Insights data - dynamically generated from API data
  const aiInsights = (() => {
    if (!adjudication) return []
    
    const insights: Array<{
      id: string
      icon: React.ReactNode
      text: string
      bgClass: string
      textClass: string
    }> = []

    // Approval status insight - handle partial claims
    const totalClaimed = adjudication.totalClaimedAmount || parseFloat(claim?.userRaisedAmount || "0")
    const totalReimbursable = adjudication.totalReimbursableAmount || 0
    const isPartialClaim = totalReimbursable > 0 && totalReimbursable < totalClaimed
    
    if (isPartialClaim) {
      insights.push({
        id: 'approval-status',
        icon: <AlertTriangle className="w-4 h-4 text-chart-4 mt-0.5 shrink-0" />,
        text: `Partial claim approved: ₹${totalReimbursable.toLocaleString("en-IN")} of ₹${totalClaimed.toLocaleString("en-IN")} reimbursable (${((totalReimbursable / totalClaimed) * 100).toFixed(1)}%)`,
        bgClass: 'bg-chart-4/5 border-chart-4/30',
        textClass: 'text-chart-4',
      })
    } else {
      insights.push({
        id: 'approval-status',
        icon: adjudication.approved ? <CheckCircle className="w-4 h-4 text-accent mt-0.5 shrink-0" /> : <XCircle className="w-4 h-4 text-destructive mt-0.5 shrink-0" />,
        text: adjudication.approved 
          ? "Claim approved - all items validated successfully" 
          : `Claim requires review: ${adjudication.notes || "Adjudication failed"}`,
        bgClass: adjudication.approved ? 'bg-accent/5 border-accent/30' : 'bg-destructive/5 border-destructive/30',
        textClass: adjudication.approved ? 'text-accent' : 'text-destructive',
      })
    }

    // Policy validation insights
    if (adjudication.policyValidation) {
      const validation = adjudication.policyValidation
      if (!validation.benefitCoverage) {
        insights.push({
          id: 'benefit-coverage',
          icon: <XCircle className="w-4 h-4 text-destructive mt-0.5 shrink-0" />,
          text: "Some items are not covered under the policy benefits",
          bgClass: 'bg-destructive/5 border-destructive/30',
          textClass: 'text-destructive',
        })
      }
      if (!validation.coverageLimits) {
        insights.push({
          id: 'coverage-limits',
          icon: <AlertTriangle className="w-4 h-4 text-chart-4 mt-0.5 shrink-0" />,
          text: "Claim amount exceeds policy coverage limits",
          bgClass: 'bg-chart-4/5 border-chart-4/30',
          textClass: 'text-chart-4',
        })
      }
    }

    // Matching results insights
    const matchingResults = adjudication.matchingResults
    if (matchingResults) {
      // Medicine matches
      if (matchingResults.medicines && matchingResults.medicines.length > 0) {
        const unmatchedMedicines = matchingResults.medicines.filter(m => !m.isPrescriptionMatch)
        if (unmatchedMedicines.length > 0) {
          insights.push({
            id: 'medicine-mismatch',
            icon: <Pill className="w-4 h-4 text-destructive mt-0.5 shrink-0" />,
            text: `${unmatchedMedicines.length} medicine(s) not found in prescription: ${unmatchedMedicines.map(m => m.name || "Unknown").join(", ")}`,
            bgClass: 'bg-destructive/5 border-destructive/30',
            textClass: 'text-destructive',
          })
        } else {
          insights.push({
            id: 'medicine-match',
            icon: <CheckCircle className="w-4 h-4 text-accent mt-0.5 shrink-0" />,
            text: "All medicines match prescription records",
            bgClass: 'bg-accent/5 border-accent/30',
            textClass: 'text-accent',
          })
        }
      }

      // Lab test matches
      if (matchingResults.labTests && matchingResults.labTests.length > 0) {
        const unmatchedLabTests = matchingResults.labTests.filter((t: any) => !t.isPrescriptionMatch)
        if (unmatchedLabTests.length > 0) {
          insights.push({
            id: 'labtest-mismatch',
            icon: <FlaskConical className="w-4 h-4 text-destructive mt-0.5 shrink-0" />,
            text: `${unmatchedLabTests.length} lab test(s) not found in prescription`,
            bgClass: 'bg-destructive/5 border-destructive/30',
            textClass: 'text-destructive',
          })
        } else {
          insights.push({
            id: 'labtest-match',
            icon: <CheckCircle className="w-4 h-4 text-accent mt-0.5 shrink-0" />,
            text: "All lab tests match prescription records",
            bgClass: 'bg-accent/5 border-accent/30',
            textClass: 'text-accent',
          })
        }
      }

      // Other items matches
      if (matchingResults.others && matchingResults.others.length > 0) {
        const unmatchedOthers = matchingResults.others.filter((o: any) => !o.isPrescriptionMatch)
        if (unmatchedOthers.length > 0) {
          insights.push({
            id: 'others-mismatch',
            icon: <Package className="w-4 h-4 text-destructive mt-0.5 shrink-0" />,
            text: `${unmatchedOthers.length} other item(s) not found in prescription`,
            bgClass: 'bg-destructive/5 border-destructive/30',
            textClass: 'text-destructive',
          })
        }
      }
    }

    // Rejection reasons insights
    if (adjudication.rejectionReasons && adjudication.rejectionReasons.length > 0) {
      adjudication.rejectionReasons.forEach((reason, index) => {
        insights.push({
          id: `rejection-${index}`,
          icon: <AlertCircle className="w-4 h-4 text-destructive mt-0.5 shrink-0" />,
          text: `${reason.title}: ${reason.reasoning}`,
          bgClass: 'bg-destructive/5 border-destructive/30',
          textClass: 'text-destructive',
        })
      })
    }

    // AI Explanation insight
    if (adjudication.aiExplanation) {
      insights.push({
        id: 'ai-explanation',
        icon: <Sparkles className="w-4 h-4 text-primary mt-0.5 shrink-0" />,
        text: adjudication.aiExplanation,
        bgClass: 'bg-primary/5 border-primary/30',
        textClass: 'text-primary',
      })
    }

    // Amount insights - show detailed breakdown for partial claims
    if (adjudication.totalClaimedAmount !== undefined || adjudication.totalReimbursableAmount !== undefined) {
      const claimed = adjudication.totalClaimedAmount || parseFloat(claim?.userRaisedAmount || "0")
      const reimbursable = adjudication.totalReimbursableAmount || 0
      const difference = claimed - reimbursable
      
      if (isPartialClaim && difference > 0) {
        insights.push({
          id: 'amount-detail',
          icon: <AlertTriangle className="w-4 h-4 text-chart-4 mt-0.5 shrink-0" />,
          text: `Total claimed: ₹${claimed.toLocaleString("en-IN")} | Reimbursable: ₹${reimbursable.toLocaleString("en-IN")} | Not covered: ₹${difference.toLocaleString("en-IN")}`,
          bgClass: 'bg-chart-4/5 border-chart-4/30',
          textClass: 'text-chart-4',
        })
      } else {
        insights.push({
          id: 'amount',
          icon: adjudication.approved ? <CheckCircle className="w-4 h-4 text-accent mt-0.5 shrink-0" /> : <AlertTriangle className="w-4 h-4 text-chart-4 mt-0.5 shrink-0" />,
          text: `Claimed: ₹${claimed.toLocaleString("en-IN")} | Reimbursable: ₹${reimbursable.toLocaleString("en-IN")}`,
          bgClass: adjudication.approved ? 'bg-accent/5 border-accent/30' : 'bg-chart-4/5 border-chart-4/30',
          textClass: adjudication.approved ? 'text-accent' : 'text-chart-4',
        })
      }
    }

    // Policy limit insights
    if (adjudication.policyValidation && !adjudication.policyValidation.coverageLimits) {
      insights.push({
        id: 'policy-limit',
        icon: <AlertTriangle className="w-4 h-4 text-chart-4 mt-0.5 shrink-0" />,
        text: `Policy coverage limits exceeded. Some items may be partially reimbursed based on remaining limits.`,
        bgClass: 'bg-chart-4/5 border-chart-4/30',
        textClass: 'text-chart-4',
      })
    }

    // Adjudication notes
    if (adjudication.notes && adjudication.notes !== "Adjudication completed successfully - all checks passed" && adjudication.notes !== "Adjudication completed successfully - all items approved") {
      insights.push({
        id: 'notes',
        icon: <FileText className="w-4 h-4 text-primary mt-0.5 shrink-0" />,
        text: adjudication.notes,
        bgClass: 'bg-primary/5 border-primary/30',
        textClass: 'text-primary',
      })
    }

    return insights
  })()

  // Auto-advance carousel
  useEffect(() => {
    if (currentStep !== 2) return
    if (aiInsights.length === 0) return
    const interval = setInterval(() => {
      setActiveInsightIndex((prev) => (prev + 1) % aiInsights.length)
    }, 5000)
    return () => clearInterval(interval)
  }, [currentStep, aiInsights.length])

  const goToPrevInsight = useCallback(() => {
    if (aiInsights.length === 0) return
    setActiveInsightIndex((prev) => (prev - 1 + aiInsights.length) % aiInsights.length)
  }, [aiInsights.length])

  const goToNextInsight = useCallback(() => {
    if (aiInsights.length === 0) return
    setActiveInsightIndex((prev) => (prev + 1) % aiInsights.length)
  }, [aiInsights.length])

  // Step 1 insights - dynamically generated from API data
  const prescriptionPatientName = prescription?.patient_name || prescription?.["Patient/Customer Name"] || ""
  const invoicePatientName = invoice?.patient_provider_details?.patient_name || ""
  const patientNameMatch = prescription 
    ? (formData.patientName || claim?.patientDetails?.name || "").toLowerCase() === prescriptionPatientName.toLowerCase()
    : invoicePatientName 
      ? (formData.patientName || claim?.patientDetails?.name || "").toLowerCase() === invoicePatientName.toLowerCase()
      : true

  const step1Insights = (() => {
    const insights: Array<{
      id: string
      icon: React.ReactNode
      text: string
      bgClass: string
      textClass: string
    }> = []

    // Patient name match
    insights.push({
      id: 'patient-match',
      icon: patientNameMatch ? <ShieldCheck className="w-4 h-4 text-accent mt-0.5 shrink-0" /> : <AlertCircle className="w-4 h-4 text-destructive mt-0.5 shrink-0" />,
      text: patientNameMatch 
        ? "Patient name matches the prescription and invoice. No fraud indicators detected." 
        : "Patient name does not match prescription/invoice records. Please verify.",
      bgClass: patientNameMatch ? 'bg-accent/5 border-accent/30' : 'bg-destructive/5 border-destructive/30',
      textClass: patientNameMatch ? 'text-accent' : 'text-destructive',
    })

    // Policy validation insights
    if (adjudication?.policyValidation) {
      const validation = adjudication.policyValidation
      
      if (validation.isActive) {
        insights.push({
          id: 'policy-active',
          icon: <CheckCircle className="w-4 h-4 text-accent mt-0.5 shrink-0" />,
          text: "Policy is active and valid",
          bgClass: 'bg-accent/5 border-accent/30',
          textClass: 'text-accent',
        })
      } else {
        insights.push({
          id: 'policy-inactive',
          icon: <XCircle className="w-4 h-4 text-destructive mt-0.5 shrink-0" />,
          text: "Policy is not active",
          bgClass: 'bg-destructive/5 border-destructive/30',
          textClass: 'text-destructive',
        })
      }

      if (validation.isDateValid) {
        insights.push({
          id: 'date-valid',
          icon: <Calendar className="w-4 h-4 text-accent mt-0.5 shrink-0" />,
          text: `Invoice date (${invoice?.invoice_metadata?.invoice_date || formData.invoiceDate || "N/A"}) is within the policy coverage period`,
          bgClass: 'bg-accent/5 border-accent/30',
          textClass: 'text-accent',
        })
      } else {
        insights.push({
          id: 'date-invalid',
          icon: <AlertCircle className="w-4 h-4 text-destructive mt-0.5 shrink-0" />,
          text: `Invoice date (${invoice?.invoice_metadata?.invoice_date || formData.invoiceDate || "N/A"}) is outside the policy coverage period`,
          bgClass: 'bg-destructive/5 border-destructive/30',
          textClass: 'text-destructive',
        })
      }
    }

    // Clinic information
    if (invoice?.patient_provider_details?.clinic_name) {
      insights.push({
        id: 'clinic-info',
        icon: <Building className="w-4 h-4 text-primary mt-0.5 shrink-0" />,
        text: `Clinic: ${invoice.patient_provider_details.clinic_name}`,
        bgClass: 'bg-primary/5 border-primary/30',
        textClass: 'text-primary',
      })
    }

    // Document quality (if we have prescription data, assume documents were processed)
    if (prescription || invoice) {
      insights.push({
        id: 'document-quality',
        icon: <FileText className="w-4 h-4 text-primary mt-0.5 shrink-0" />,
        text: "Documents processed successfully. OCR extraction completed.",
        bgClass: 'bg-primary/5 border-primary/30',
        textClass: 'text-primary',
      })
    }

    return insights
  })()

  // Auto-advance Step 1 carousel
  useEffect(() => {
    if (currentStep !== 1) return
    if (step1Insights.length === 0) return
    const interval = setInterval(() => {
      setActiveStep1InsightIndex((prev) => (prev + 1) % step1Insights.length)
    }, 5000)
    return () => clearInterval(interval)
  }, [currentStep, step1Insights.length])

  const goToPrevStep1Insight = useCallback(() => {
    if (step1Insights.length === 0) return
    setActiveStep1InsightIndex((prev) => (prev - 1 + step1Insights.length) % step1Insights.length)
  }, [step1Insights.length])

  const goToNextStep1Insight = useCallback(() => {
    if (step1Insights.length === 0) return
    setActiveStep1InsightIndex((prev) => (prev + 1) % step1Insights.length)
  }, [step1Insights.length])

  // Reset image loading when tab changes
  useEffect(() => {
    setImageLoading(true)
  }, [activeTab])

  const addDiagnosis = () => {
    if (newDiagnosis.trim() && !diagnosisTags.includes(newDiagnosis.trim())) {
      setDiagnosisTags([...diagnosisTags, newDiagnosis.trim()])
      setNewDiagnosis("")
    }
  }

  const removeDiagnosis = (index: number) => {
    setDiagnosisTags(diagnosisTags.filter((_, i) => i !== index))
  }

  const addComplaint = () => {
    if (newComplaint.trim() && !chiefComplaints.includes(newComplaint.trim())) {
      setChiefComplaints([...chiefComplaints, newComplaint.trim()])
      setNewComplaint("")
    }
  }

  const removeComplaint = (index: number) => {
    setChiefComplaints(chiefComplaints.filter((_, i) => i !== index))
  }

  // Early returns after all hooks
  if (loading) {
    return (
      <main className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-8 h-8 mx-auto mb-4 animate-spin text-primary" />
          <p className="text-muted-foreground">Loading claim details...</p>
        </div>
      </main>
    )
  }

  if (error || !claim) {
    return (
      <main className="min-h-screen bg-background flex items-center justify-center p-4">
        <div className="text-center max-w-md">
          <XCircle className="w-12 h-12 mx-auto mb-4 text-destructive" />
          <h2 className="text-xl font-semibold text-foreground mb-2">Error Loading Claim</h2>
          <p className="text-muted-foreground mb-4">{error || "Claim not found"}</p>
          <Button asChild>
            <Link href="/portal">Back to Portal</Link>
          </Button>
        </div>
      </main>
    )
  }

  // Add new item functions
  const addLabItem = () => {
    setLabItems([...labItems, { name: "", price: 0, eligibleAmount: 0, approvedAmount: 0 }])
  }

  const addMedicineItem = () => {
    setMedicineItems([...medicineItems, { name: "", price: 0, itemCount: 1, eligibleAmount: 0, approvedAmount: 0 }])
  }

  const addOtherItem = () => {
    setOtherItems([...otherItems, { name: "", price: 0, eligibleAmount: 0, approvedAmount: 0 }])
  }

  const removeLabItem = (index: number) => {
    setLabItems(labItems.filter((_, i) => i !== index))
  }

  const removeMedicineItem = (index: number) => {
    setMedicineItems(medicineItems.filter((_, i) => i !== index))
  }

  const removeOtherItem = (index: number) => {
    setOtherItems(otherItems.filter((_, i) => i !== index))
  }

  const tabs: { id: DocumentTab; label: string; icon: React.ReactNode; count: number }[] = [
    { id: "prescription", label: "Prescription", icon: <FileText className="w-4 h-4" />, count: claim?.prescriptionsUrls?.length || 0 },
    { id: "invoice", label: "Invoice", icon: <Receipt className="w-4 h-4" />, count: claim?.invoiceUrls?.length || 0 },
    { id: "extras", label: "Extra Docs", icon: <FolderOpen className="w-4 h-4" />, count: claim?.supportDocumentsUrl?.length || 0 },
  ]

  const getDocumentUrl = () => {
    if (!claim) return null
    switch (activeTab) {
      case "prescription":
        return claim.prescriptionsUrls?.[0]?.url
      case "invoice":
        return claim.invoiceUrls?.[0]?.url
      case "extras":
        return claim.supportDocumentsUrl?.[0]?.url
      default:
        return null
    }
  }

  const handleNext = () => {
    if (currentStep < 3) {
      setCurrentStep((prev) => (prev + 1) as Step)
      setIsEditing(false)
    }
  }

  const handleBack = () => {
    if (currentStep > 1) {
      setCurrentStep((prev) => (prev - 1) as Step)
      setIsEditing(false)
    }
  }

  const handleSubmit = async () => {
    if (!claim) {
      toast.error("Claim data not loaded")
      return
    }

    if (claim.status !== "adjudicated") {
      toast.error(`Claim must be in 'adjudicated' status to submit. Current status: ${claim.status}`)
      return
    }

    setIsSubmitting(true)
    
    try {
      toast.loading("Submitting claim...", { id: "submit-claim" })
      const response = await submitClaim(claimId)
      toast.dismiss("submit-claim")

      if (response.success && response.data) {
        toast.success("Claim submitted successfully!")
        router.push("/portal")
      } else {
        throw new Error(response.message || "Failed to submit claim")
      }
    } catch (err) {
      console.error("Error submitting claim:", err)
      toast.error(err instanceof Error ? err.message : "Failed to submit claim. Please try again.")
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <main className="min-h-screen bg-background">
      {/* Header */}
      <div className="bg-card border-b border-border px-4 md:px-8 py-4">
        <div className="max-w-7xl mx-auto">
          <Link
            href="/portal"
            className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors mb-3"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Portal
          </Link>
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl font-bold text-foreground">
                Claim Review & Submission
              </h1>
              <p className="text-sm text-muted-foreground mt-0.5">
                {claimId} - Review AI-processed data and submit
              </p>
            </div>
            {claim.status === "adjudicated" && (
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-chart-4/10 text-chart-4">
                <CheckCircle className="w-4 h-4" />
                <span className="text-sm font-medium">Adjudicated</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Step Indicator */}
      <div className="bg-card border-b border-border px-4 md:px-8 py-4">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center justify-between">
            {steps.map((step, index) => (
              <React.Fragment key={step.id}>
                <div className="flex items-center gap-3">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold transition-colors ${
                    currentStep > step.id 
                      ? 'bg-accent text-accent-foreground' 
                      : currentStep === step.id 
                        ? 'bg-primary text-primary-foreground' 
                        : 'bg-secondary text-muted-foreground'
                  }`}>
                    {currentStep > step.id ? <Check className="w-4 h-4" /> : step.id}
                  </div>
                  <span className={`hidden md:block text-sm font-medium ${
                    currentStep >= step.id ? 'text-foreground' : 'text-muted-foreground'
                  }`}>
                    {step.name}
                  </span>
                </div>
                {index < steps.length - 1 && (
                  <div className={`flex-1 h-0.5 mx-4 ${
                    currentStep > step.id ? 'bg-accent' : 'bg-border'
                  }`} />
                )}
              </React.Fragment>
            ))}
          </div>
        </div>
      </div>

      {/* Main Content - 60:40 Split */}
      <div className="max-w-7xl mx-auto p-4 md:p-8">
        <div className="flex flex-col lg:flex-row gap-6">
          {/* Left Panel - 60% Workflow */}
          <div className="lg:w-3/5 space-y-6">
            {/* Step 1: Patient & Clinical Validation */}
            {currentStep === 1 && (
              <>
                {/* AI Insights Carousel - Step 1 */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-primary" />
                      <h3 className="text-sm font-semibold text-foreground">AI Insights</h3>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={goToPrevStep1Insight}
                        className="p-1.5 rounded-full hover:bg-secondary transition-colors"
                        aria-label="Previous insight"
                      >
                        <ChevronLeft className="w-4 h-4 text-muted-foreground" />
                      </button>
                      <span className="text-xs text-muted-foreground min-w-[40px] text-center">
                        {activeStep1InsightIndex + 1} / {step1Insights.length}
                      </span>
                      <button
                        type="button"
                        onClick={goToNextStep1Insight}
                        className="p-1.5 rounded-full hover:bg-secondary transition-colors"
                        aria-label="Next insight"
                      >
                        <ChevronRight className="w-4 h-4 text-muted-foreground" />
                      </button>
                    </div>
                  </div>
                  
                  {/* Carousel Content */}
                  <div className="relative overflow-hidden">
                    <div 
                      className="flex transition-transform duration-300 ease-in-out"
                      style={{ transform: `translateX(-${activeStep1InsightIndex * 100}%)` }}
                    >
                      {step1Insights.map((insight) => (
                        <div 
                          key={insight.id} 
                          className="w-full flex-shrink-0 px-0.5"
                        >
                          <div className={`rounded-lg p-6 border min-h-[90px] flex items-center ${insight.bgClass}`}>
                            <div className="flex items-start gap-3">
                              {insight.icon}
                              <p className={`text-base leading-relaxed ${insight.textClass}`}>
                                {insight.text}
                              </p>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Dot Indicators */}
                  <div className="flex items-center justify-center gap-1.5">
                    {step1Insights.map((insight, index) => (
                      <button
                        key={insight.id}
                        type="button"
                        onClick={() => setActiveStep1InsightIndex(index)}
                        className={`w-2 h-2 rounded-full transition-colors ${
                          index === activeStep1InsightIndex ? 'bg-primary' : 'bg-border hover:bg-muted-foreground'
                        }`}
                        aria-label={`Go to insight ${index + 1}`}
                      />
                    ))}
                  </div>
                </div>

                {/* Patient & Clinical Details Form */}
                <div className="bg-card rounded-xl shadow-sm border border-border overflow-hidden">
                  <div className="px-5 py-4 border-b border-border bg-secondary/30 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-primary" />
                      <h2 className="font-semibold text-foreground">Patient, Clinic & Invoice Details</h2>
                    </div>
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      onClick={() => setIsEditing(!isEditing)}
                      className="text-primary"
                    >
                      <Edit3 className="w-4 h-4 mr-1.5" />
                      {isEditing ? 'Done' : 'Edit'}
                    </Button>
                  </div>
                  <div className="p-5 space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {/* Patient Name */}
                      <div className="space-y-1.5">
                        <Label className="text-xs text-muted-foreground">Patient Name</Label>
                        {isEditing ? (
                          <Input 
                            value={formData.patientName}
                            onChange={(e) => setFormData({...formData, patientName: e.target.value})}
                          />
                        ) : (
                      <div className="flex items-center gap-2 p-2.5 bg-secondary/50 rounded-lg">
                        <User className="w-4 h-4 text-primary" />
                        <span className="text-sm font-medium text-foreground">{formData.patientName || claim.patientDetails?.name || "N/A"}</span>
                      </div>
                        )}
                      </div>

                      {/* Doctor Name */}
                      <div className="space-y-1.5">
                        <Label className="text-xs text-muted-foreground">Doctor Name</Label>
                        {isEditing ? (
                          <Input 
                            value={formData.doctorName}
                            onChange={(e) => setFormData({...formData, doctorName: e.target.value})}
                          />
                        ) : (
                          <div className="flex items-center gap-2 p-2.5 bg-secondary/50 rounded-lg">
                            <Stethoscope className="w-4 h-4 text-primary" />
                            <span className="text-sm font-medium text-foreground">{formData.doctorName || '-'}</span>
                          </div>
                        )}
                      </div>

                      {/* Diagnosis (multi-tag) */}
                      <div className="space-y-1.5 md:col-span-2">
                        <Label className="text-xs text-muted-foreground">Diagnosis</Label>
                        <div className="p-2.5 bg-secondary/50 rounded-lg">
                          <div className="flex flex-wrap gap-2">
                            {diagnosisTags.map((diagnosis, index) => (
                              <div 
                                key={index} 
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-primary/10 text-primary rounded-full text-sm"
                              >
                                <span>{diagnosis}</span>
                                {isEditing && (
                                  <button 
                                    type="button"
                                    onClick={() => removeDiagnosis(index)}
                                    className="hover:bg-primary/20 rounded-full p-0.5 transition-colors"
                                  >
                                    <X className="w-3 h-3" />
                                  </button>
                                )}
                              </div>
                            ))}
                            {diagnosisTags.length === 0 && !isEditing && (
                              <span className="text-sm text-muted-foreground">-</span>
                            )}
                          </div>
                          {isEditing && (
                            <div className="flex items-center gap-2 mt-2">
                              <Input 
                                value={newDiagnosis}
                                onChange={(e) => setNewDiagnosis(e.target.value)}
                                placeholder="Add diagnosis..."
                                className="h-8 text-sm flex-1"
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    e.preventDefault()
                                    addDiagnosis()
                                  }
                                }}
                              />
                              <Button 
                                type="button" 
                                size="sm" 
                                variant="outline" 
                                onClick={addDiagnosis}
                                className="h-8 bg-transparent"
                              >
                                <Plus className="w-4 h-4" />
                              </Button>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Clinic Name */}
                      <div className="space-y-1.5">
                        <Label className="text-xs text-muted-foreground">Clinic Name</Label>
                        {isEditing ? (
                          <Input 
                            value={formData.clinicName}
                            onChange={(e) => setFormData({...formData, clinicName: e.target.value})}
                          />
                        ) : (
                          <div className="flex items-center gap-2 p-2.5 bg-secondary/50 rounded-lg">
                            <Building className="w-4 h-4 text-primary" />
                            <span className="text-sm font-medium text-foreground">{formData.clinicName || '-'}</span>
                          </div>
                        )}
                      </div>

                      {/* Merchant Name */}
                      <div className="space-y-1.5">
                        <Label className="text-xs text-muted-foreground">Merchant Name</Label>
                        {isEditing ? (
                          <Input 
                            value={formData.merchantName}
                            onChange={(e) => setFormData({...formData, merchantName: e.target.value})}
                          />
                        ) : (
                          <div className="flex items-center gap-2 p-2.5 bg-secondary/50 rounded-lg">
                            <Building className="w-4 h-4 text-primary" />
                            <span className="text-sm font-medium text-foreground">{formData.merchantName || '-'}</span>
                          </div>
                        )}
                      </div>

                      {/* Invoice Number */}
                      <div className="space-y-1.5">
                        <Label className="text-xs text-muted-foreground">Invoice Number</Label>
                        {isEditing ? (
                          <Input 
                            value={formData.invoiceNumber}
                            onChange={(e) => setFormData({...formData, invoiceNumber: e.target.value})}
                          />
                        ) : (
                          <div className="flex items-center gap-2 p-2.5 bg-secondary/50 rounded-lg">
                            <Hash className="w-4 h-4 text-primary" />
                            <span className="text-sm font-medium text-foreground font-mono">{formData.invoiceNumber || '-'}</span>
                          </div>
                        )}
                      </div>

                      {/* Invoice Date */}
                      <div className="space-y-1.5">
                        <Label className="text-xs text-muted-foreground">Invoice Date</Label>
                        {isEditing ? (
                          <Input 
                            type="date"
                            value={formData.invoiceDate}
                            onChange={(e) => setFormData({...formData, invoiceDate: e.target.value})}
                          />
                        ) : (
                          <div className="flex items-center gap-2 p-2.5 bg-secondary/50 rounded-lg">
                            <Calendar className="w-4 h-4 text-primary" />
                            <span className="text-sm font-medium text-foreground">{formData.invoiceDate || '-'}</span>
                          </div>
                        )}
                      </div>

                      {/* Pharmacy Name */}
                      <div className="space-y-1.5">
                        <Label className="text-xs text-muted-foreground">Pharmacy Name</Label>
                        {isEditing ? (
                          <Input 
                            value={formData.pharmacyName}
                            onChange={(e) => setFormData({...formData, pharmacyName: e.target.value})}
                          />
                        ) : (
                          <div className="flex items-center gap-2 p-2.5 bg-secondary/50 rounded-lg">
                            <Building className="w-4 h-4 text-primary" />
                            <span className="text-sm font-medium text-foreground">{formData.pharmacyName || '-'}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </>
            )}

            {/* Step 2: Item Adjudication */}
            {currentStep === 2 && (
              <>
                {/* AI Insights Carousel */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-primary" />
                      <h3 className="text-sm font-semibold text-foreground">AI Insights</h3>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={goToPrevInsight}
                        className="p-1.5 rounded-full hover:bg-secondary transition-colors"
                        aria-label="Previous insight"
                      >
                        <ChevronLeft className="w-4 h-4 text-muted-foreground" />
                      </button>
                      <span className="text-xs text-muted-foreground min-w-[40px] text-center">
                        {activeInsightIndex + 1} / {aiInsights.length}
                      </span>
                      <button
                        type="button"
                        onClick={goToNextInsight}
                        className="p-1.5 rounded-full hover:bg-secondary transition-colors"
                        aria-label="Next insight"
                      >
                        <ChevronRight className="w-4 h-4 text-muted-foreground" />
                      </button>
                    </div>
                  </div>
                  
                  {/* Carousel Content */}
                  <div className="relative overflow-hidden">
                    <div 
                      className="flex transition-transform duration-300 ease-in-out"
                      style={{ transform: `translateX(-${activeInsightIndex * 100}%)` }}
                    >
                      {aiInsights.map((insight) => (
                        <div 
                          key={insight.id} 
                          className="w-full flex-shrink-0 px-0.5"
                        >
                          <div className={`rounded-lg p-6 border min-h-[90px] flex items-center ${insight.bgClass}`}>
                            <div className="flex items-start gap-3">
                              {insight.icon}
                              <p className={`text-base leading-relaxed ${insight.textClass}`}>
                                {insight.text}
                              </p>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Dot Indicators */}
                  <div className="flex items-center justify-center gap-1.5">
                    {aiInsights.map((insight, index) => (
                      <button
                        key={insight.id}
                        type="button"
                        onClick={() => setActiveInsightIndex(index)}
                        className={`w-2 h-2 rounded-full transition-colors ${
                          index === activeInsightIndex ? 'bg-primary' : 'bg-border hover:bg-muted-foreground'
                        }`}
                        aria-label={`Go to insight ${index + 1}`}
                      />
                    ))}
                  </div>
                </div>

                {/* Item Breakdown */}
                <div className="bg-card rounded-xl shadow-sm border border-border overflow-hidden">
                  <div className="px-5 py-4 border-b border-border bg-secondary/30">
                    <h2 className="font-semibold text-foreground">Item Breakdown</h2>
                  </div>
                  <div className="p-5 space-y-6">
                    {/* Lab Tests */}
                    <div>
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-2">
                          <FlaskConical className="w-4 h-4 text-chart-3" />
                          <h3 className="text-sm font-semibold text-foreground">Lab Tests</h3>
                        </div>
                        <Button 
                          type="button" 
                          size="sm" 
                          variant="outline" 
                          onClick={addLabItem}
                          className="h-7 text-xs bg-transparent"
                        >
                          <Plus className="w-3 h-3 mr-1" />
                          Add Item
                        </Button>
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full">
                          <thead>
                            <tr className="bg-secondary/50">
                              <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground">Item name</th>
                              <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground">Match Status</th>
                              <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground">Price</th>
                              <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground">Approved amount</th>
                              <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground w-12"></th>
                            </tr>
                          </thead>
                          <tbody>
                            {labItems.length === 0 ? (
                              <tr>
                                <td colSpan={5} className="px-4 py-6 text-center text-sm text-muted-foreground">
                                  No lab tests found.
                                </td>
                              </tr>
                            ) : (
                              labItems.map((item, index) => (
                                <tr key={index} className="border-b border-border last:border-0">
                                  <td className="px-4 py-3">
                                    <Input
                                      value={item.name}
                                      onChange={(e) => {
                                        const updated = [...labItems]
                                        updated[index].name = e.target.value
                                        setLabItems(updated)
                                      }}
                                      placeholder="Enter item name"
                                      className="h-8 text-sm"
                                    />
                                    {item.remark && !item.isPrescriptionMatch && (
                                      <p className="text-xs text-muted-foreground mt-1">{item.remark}</p>
                                    )}
                                    {item.reason && !item.isPrescriptionMatch && (
                                      <p className="text-xs text-destructive mt-0.5">{item.reason}</p>
                                    )}
                                  </td>
                                  <td className="px-4 py-3">
                                    {item.isPrescriptionMatch !== undefined && (
                                      <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${
                                        item.isPrescriptionMatch 
                                          ? 'bg-accent/10 text-accent border border-accent/20' 
                                          : 'bg-destructive/10 text-destructive border border-destructive/20'
                                      }`}>
                                        {item.isPrescriptionMatch ? (
                                          <CheckCircle className="w-3 h-3" />
                                        ) : (
                                          <XCircle className="w-3 h-3" />
                                        )}
                                        {item.isPrescriptionMatch ? 'Matched' : 'Not Matched'}
                                      </span>
                                    )}
                                  </td>
                                  <td className="px-4 py-3">
                                    <Input
                                      type="number"
                                      value={item.price}
                                      onChange={(e) => {
                                        const updated = [...labItems]
                                        updated[index].price = Number(e.target.value)
                                        setLabItems(updated)
                                      }}
                                      placeholder="0"
                                      className="h-8 text-sm w-24"
                                    />
                                  </td>
                                  <td className="px-4 py-3">
                                    <Input
                                      type="number"
                                      value={item.approvedAmount}
                                      onChange={(e) => {
                                        const updated = [...labItems]
                                        updated[index].approvedAmount = Number(e.target.value)
                                        setLabItems(updated)
                                      }}
                                      placeholder="0"
                                      className="h-8 text-sm w-24"
                                    />
                                  </td>
                                  <td className="px-4 py-3">
                                    <Button
                                      type="button"
                                      size="sm"
                                      variant="ghost"
                                      onClick={() => removeLabItem(index)}
                                      className="h-8 w-8 p-0 text-destructive hover:text-destructive hover:bg-destructive/10"
                                    >
                                      <Trash2 className="w-4 h-4" />
                                    </Button>
                                  </td>
                                </tr>
                              ))
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    {/* Medicines */}
                    <div>
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-2">
                          <Pill className="w-4 h-4 text-chart-1" />
                          <h3 className="text-sm font-semibold text-foreground">Medicines</h3>
                        </div>
                        <Button 
                          type="button" 
                          size="sm" 
                          variant="outline" 
                          onClick={addMedicineItem}
                          className="h-7 text-xs bg-transparent"
                        >
                          <Plus className="w-3 h-3 mr-1" />
                          Add Item
                        </Button>
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full">
                          <thead>
                            <tr className="bg-secondary/50">
                              <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground">Item name</th>
                              <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground">Match Status</th>
                              <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground">Price</th>
                              <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground">Item count</th>
                              <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground">Approved amount</th>
                              <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground w-12"></th>
                            </tr>
                          </thead>
                          <tbody>
                            {medicineItems.length === 0 ? (
                              <tr>
                                <td colSpan={6} className="px-4 py-6 text-center text-sm text-muted-foreground">
                                  No medicines found.
                                </td>
                              </tr>
                            ) : (
                              medicineItems.map((item, index) => (
                                <tr key={index} className="border-b border-border last:border-0">
                                  <td className="px-4 py-3">
                                    <Input
                                      value={item.name}
                                      onChange={(e) => {
                                        const updated = [...medicineItems]
                                        updated[index].name = e.target.value
                                        setMedicineItems(updated)
                                      }}
                                      placeholder="Enter item name"
                                      className="h-8 text-sm"
                                    />
                                    {item.remark && !item.isPrescriptionMatch && (
                                      <p className="text-xs text-muted-foreground mt-1">{item.remark}</p>
                                    )}
                                    {item.reason && !item.isPrescriptionMatch && (
                                      <p className="text-xs text-destructive mt-0.5">{item.reason}</p>
                                    )}
                                  </td>
                                  <td className="px-4 py-3">
                                    {item.isPrescriptionMatch !== undefined && (
                                      <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${
                                        item.isPrescriptionMatch 
                                          ? 'bg-accent/10 text-accent border border-accent/20' 
                                          : 'bg-destructive/10 text-destructive border border-destructive/20'
                                      }`}>
                                        {item.isPrescriptionMatch ? (
                                          <CheckCircle className="w-3 h-3" />
                                        ) : (
                                          <XCircle className="w-3 h-3" />
                                        )}
                                        {item.isPrescriptionMatch ? 'Matched' : 'Not Matched'}
                                      </span>
                                    )}
                                  </td>
                                  <td className="px-4 py-3">
                                    <Input
                                      type="number"
                                      value={item.price}
                                      onChange={(e) => {
                                        const updated = [...medicineItems]
                                        updated[index].price = Number(e.target.value)
                                        setMedicineItems(updated)
                                      }}
                                      placeholder="0"
                                      className="h-8 text-sm w-24"
                                    />
                                  </td>
                                  <td className="px-4 py-3">
                                    <Input
                                      type="number"
                                      value={item.itemCount}
                                      onChange={(e) => {
                                        const updated = [...medicineItems]
                                        updated[index].itemCount = Number(e.target.value)
                                        setMedicineItems(updated)
                                      }}
                                      placeholder="1"
                                      className="h-8 text-sm w-20"
                                    />
                                  </td>
                                  <td className="px-4 py-3">
                                    <Input
                                      type="number"
                                      value={item.approvedAmount}
                                      onChange={(e) => {
                                        const updated = [...medicineItems]
                                        updated[index].approvedAmount = Number(e.target.value)
                                        setMedicineItems(updated)
                                      }}
                                      placeholder="0"
                                      className="h-8 text-sm w-24"
                                    />
                                  </td>
                                  <td className="px-4 py-3">
                                    <Button
                                      type="button"
                                      size="sm"
                                      variant="ghost"
                                      onClick={() => removeMedicineItem(index)}
                                      className="h-8 w-8 p-0 text-destructive hover:text-destructive hover:bg-destructive/10"
                                    >
                                      <Trash2 className="w-4 h-4" />
                                    </Button>
                                  </td>
                                </tr>
                              ))
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    {/* Others */}
                    <div>
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-2">
                          <Package className="w-4 h-4 text-chart-4" />
                          <h3 className="text-sm font-semibold text-foreground">Others</h3>
                        </div>
                        <Button 
                          type="button" 
                          size="sm" 
                          variant="outline" 
                          onClick={addOtherItem}
                          className="h-7 text-xs bg-transparent"
                        >
                          <Plus className="w-3 h-3 mr-1" />
                          Add Item
                        </Button>
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full">
                          <thead>
                            <tr className="bg-secondary/50">
                              <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground">Item name</th>
                              <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground">Match Status</th>
                              <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground">Price</th>
                              <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground">Approved amount</th>
                              <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground w-12"></th>
                            </tr>
                          </thead>
                          <tbody>
                            {otherItems.length === 0 ? (
                              <tr>
                                <td colSpan={5} className="px-4 py-6 text-center text-sm text-muted-foreground">
                                  No other items found.
                                </td>
                              </tr>
                            ) : (
                              otherItems.map((item, index) => (
                                <tr key={index} className="border-b border-border last:border-0">
                                  <td className="px-4 py-3">
                                    <Input
                                      value={item.name}
                                      onChange={(e) => {
                                        const updated = [...otherItems]
                                        updated[index].name = e.target.value
                                        setOtherItems(updated)
                                      }}
                                      placeholder="Enter item name"
                                      className="h-8 text-sm"
                                    />
                                    {item.remark && !item.isPrescriptionMatch && (
                                      <p className="text-xs text-muted-foreground mt-1">{item.remark}</p>
                                    )}
                                    {item.reason && !item.isPrescriptionMatch && (
                                      <p className="text-xs text-destructive mt-0.5">{item.reason}</p>
                                    )}
                                  </td>
                                  <td className="px-4 py-3">
                                    {item.isPrescriptionMatch !== undefined && (
                                      <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${
                                        item.isPrescriptionMatch 
                                          ? 'bg-accent/10 text-accent border border-accent/20' 
                                          : 'bg-destructive/10 text-destructive border border-destructive/20'
                                      }`}>
                                        {item.isPrescriptionMatch ? (
                                          <CheckCircle className="w-3 h-3" />
                                        ) : (
                                          <XCircle className="w-3 h-3" />
                                        )}
                                        {item.isPrescriptionMatch ? 'Matched' : 'Not Matched'}
                                      </span>
                                    )}
                                  </td>
                                  <td className="px-4 py-3">
                                    <Input
                                      type="number"
                                      value={item.price}
                                      onChange={(e) => {
                                        const updated = [...otherItems]
                                        updated[index].price = Number(e.target.value)
                                        setOtherItems(updated)
                                      }}
                                      placeholder="0"
                                      className="h-8 text-sm w-24"
                                    />
                                  </td>
                                  <td className="px-4 py-3">
                                    <Input
                                      type="number"
                                      value={item.approvedAmount}
                                      onChange={(e) => {
                                        const updated = [...otherItems]
                                        updated[index].approvedAmount = Number(e.target.value)
                                        setOtherItems(updated)
                                      }}
                                      placeholder="0"
                                      className="h-8 text-sm w-24"
                                    />
                                  </td>
                                  <td className="px-4 py-3">
                                    <Button
                                      type="button"
                                      size="sm"
                                      variant="ghost"
                                      onClick={() => removeOtherItem(index)}
                                      className="h-8 w-8 p-0 text-destructive hover:text-destructive hover:bg-destructive/10"
                                    >
                                      <Trash2 className="w-4 h-4" />
                                    </Button>
                                  </td>
                                </tr>
                              ))
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                </div>
              </>
            )}

            {/* Step 3: Final Summary & Submission */}
            {currentStep === 3 && (
              <>
                {/* Final Summary Card */}
                <div className="bg-card rounded-xl shadow-sm border border-border overflow-hidden">
                  <div className="px-5 py-4 border-b border-border bg-secondary/30">
                    <h2 className="font-semibold text-foreground">Final Reimbursement Summary</h2>
                  </div>
                  <div className="p-5 space-y-4">
                    {/* Patient Info */}
                    <div className="flex items-center gap-3 pb-4 border-b border-border">
                      <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                        <User className="w-5 h-5 text-primary" />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-foreground">{formData.patientName}</p>
                        <p className="text-xs text-muted-foreground">{claim.policyName || "N/A"}</p>
                      </div>
                    </div>

                    {/* Amounts */}
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-muted-foreground">Gross Total</span>
                        <span className="text-sm text-foreground">₹{(invoice?.billing_info?.gross_total || 0).toLocaleString("en-IN")}</span>
                      </div>
                      {invoice?.billing_info?.discount_amount > 0 && (
                        <div className="flex items-center justify-between">
                          <span className="text-sm text-muted-foreground">Discount</span>
                          <span className="text-sm text-accent">-₹{invoice.billing_info.discount_amount.toLocaleString("en-IN")}</span>
                        </div>
                      )}
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-muted-foreground">User Claimed Amount</span>
                        <span className="text-sm text-foreground">₹{claim.userRaisedAmount ? parseFloat(claim.userRaisedAmount).toLocaleString("en-IN") : "0.00"}</span>
                      </div>
                      <div className="pt-3 border-t border-border">
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-semibold text-foreground">Total Reimbursable</span>
                          <span className="text-xl font-bold text-accent">₹{totalReimbursableAmount.toLocaleString("en-IN")}</span>
                        </div>
                      </div>
                    </div>

                    {/* Validation Status */}
                    {adjudication?.policyValidation && (
                      <div className="pt-4 border-t border-border space-y-2">
                        <p className="text-xs font-medium text-muted-foreground mb-2">Policy Validation</p>
                        <div className="grid grid-cols-2 gap-2">
                          <div className="flex items-center gap-2">
                            {adjudication.policyValidation.isActive ? (
                              <CheckCircle className="w-4 h-4 text-accent" />
                            ) : (
                              <XCircle className="w-4 h-4 text-destructive" />
                            )}
                            <span className="text-xs text-foreground">Policy Active</span>
                          </div>
                          <div className="flex items-center gap-2">
                            {adjudication.policyValidation.isDateValid ? (
                              <CheckCircle className="w-4 h-4 text-accent" />
                            ) : (
                              <XCircle className="w-4 h-4 text-destructive" />
                            )}
                            <span className="text-xs text-foreground">Date Valid</span>
                          </div>
                          <div className="flex items-center gap-2">
                            {adjudication.policyValidation.benefitCoverage ? (
                              <CheckCircle className="w-4 h-4 text-accent" />
                            ) : (
                              <XCircle className="w-4 h-4 text-destructive" />
                            )}
                            <span className="text-xs text-foreground">Benefit Covered</span>
                          </div>
                          <div className="flex items-center gap-2">
                            {adjudication.policyValidation.coverageLimits ? (
                              <CheckCircle className="w-4 h-4 text-accent" />
                            ) : (
                              <XCircle className="w-4 h-4 text-destructive" />
                            )}
                            <span className="text-xs text-foreground">Within Limits</span>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Message to Insurer */}
                <div className="bg-card rounded-xl shadow-sm border border-border overflow-hidden">
                  <div className="px-5 py-4 border-b border-border bg-secondary/30">
                    <div className="flex items-center gap-2">
                      <MessageSquare className="w-4 h-4 text-primary" />
                      <h2 className="font-semibold text-foreground">Message to Insurer</h2>
                    </div>
                  </div>
                  <div className="p-5">
                    <Textarea
                      value={messageToInsurer}
                      onChange={(e) => setMessageToInsurer(e.target.value)}
                      placeholder="Add any additional notes or comments for the insurer (optional)..."
                      className="min-h-[100px] resize-none"
                    />
                    <p className="text-xs text-muted-foreground mt-2">
                      This message will be included with your claim submission.
                    </p>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="bg-card rounded-xl shadow-sm border border-border p-5">
                  <div className="flex items-start gap-3 mb-5">
                    <div className="p-2 rounded-lg bg-accent/10">
                      <Send className="w-5 h-5 text-accent" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-foreground">Ready to Submit</h3>
                      <p className="text-sm text-muted-foreground">
                        Choose an action for this claim based on your review.
                      </p>
                    </div>
                  </div>
                  
                  {/* Primary Action - Submit */}
                  <Button 
                    className="w-full mb-4" 
                    size="lg"
                    onClick={handleSubmit}
                    disabled={isSubmitting}
                  >
                    {isSubmitting ? (
                      <>
                        <svg className="animate-spin -ml-1 mr-2 h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        Submitting to Insurer...
                      </>
                    ) : (
                      <>
                        <Send className="w-4 h-4 mr-2" />
                        Submit to Insurer
                      </>
                    )}
                  </Button>

                  {/* Secondary Actions */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <Button 
                      variant="outline" 
                      className="bg-transparent border-destructive/50 text-destructive hover:bg-destructive/10 hover:text-destructive"
                      disabled={isSubmitting}
                    >
                      <Ban className="w-4 h-4 mr-2" />
                      Reject Claim
                    </Button>
                    <Button 
                      variant="outline" 
                      className="bg-transparent border-chart-4/50 text-chart-4 hover:bg-chart-4/10 hover:text-chart-4"
                      disabled={isSubmitting}
                    >
                      <FileWarning className="w-4 h-4 mr-2" />
                      Docs Deficit
                    </Button>
                    <Button 
                      variant="outline" 
                      className="bg-transparent border-destructive/50 text-destructive hover:bg-destructive/10 hover:text-destructive"
                      disabled={isSubmitting}
                    >
                      <ShieldAlert className="w-4 h-4 mr-2" />
                      Suspicious
                    </Button>
                  </div>
                </div>
              </>
            )}

            {/* Navigation Buttons */}
            <div className="flex items-center justify-between pt-4">
              <Button 
                variant="outline" 
                onClick={handleBack}
                disabled={currentStep === 1}
                className="bg-transparent"
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back
              </Button>
              {currentStep < 3 && (
                <Button onClick={handleNext}>
                  Next
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              )}
            </div>
          </div>

          {/* Right Panel - 40% Document Viewer */}
          <div className="lg:w-2/5">
            <div className="bg-card rounded-xl shadow-sm border border-border overflow-hidden sticky top-4">
              {/* Document Tabs */}
              <div className="flex border-b border-border">
                {tabs.map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 text-sm font-medium transition-colors ${
                      activeTab === tab.id
                        ? 'text-primary border-b-2 border-primary bg-primary/5'
                        : 'text-muted-foreground hover:text-foreground hover:bg-secondary/50'
                    }`}
                  >
                    {tab.icon}
                    <span className="hidden sm:inline">{tab.label}</span>
                    {tab.count > 0 && (
                      <span className="ml-1 px-1.5 py-0.5 text-xs rounded-full bg-secondary text-muted-foreground">
                        {tab.count}
                      </span>
                    )}
                  </button>
                ))}
              </div>

              {/* Document Display */}
              <div className="h-[400px] lg:h-[550px] bg-secondary/30 flex items-center justify-center overflow-auto relative">
                {getDocumentUrl() ? (
                  <>
                    {imageLoading && (
                      <div className="absolute inset-0 flex items-center justify-center bg-secondary/30">
                        <div className="text-center">
                          <Loader2 className="w-8 h-8 mx-auto mb-2 animate-spin text-primary" />
                          <p className="text-sm text-muted-foreground">Loading image...</p>
                        </div>
                      </div>
                    )}
                    <img
                      src={getDocumentUrl() || ""}
                      alt={`${activeTab} document`}
                      className={`max-w-full max-h-full object-contain ${imageLoading ? 'opacity-0' : 'opacity-100'} transition-opacity duration-300`}
                      onError={(e) => {
                        console.error("Image failed to load:", getDocumentUrl())
                        setImageLoading(false)
                        const target = e.target as HTMLImageElement
                        target.style.display = 'none'
                      }}
                      onLoad={() => {
                        console.log("Image loaded successfully:", getDocumentUrl())
                        setImageLoading(false)
                      }}
                    />
                  </>
                ) : (
                  <div className="text-center p-8">
                    <FolderOpen className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
                    <p className="text-sm text-muted-foreground">No documents available</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  )
}
