"use client"

import React, { useState, useEffect } from "react"
import Link from "next/link"
import { useParams } from "next/navigation"
import { 
  ArrowLeft, 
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
  Loader2
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { toast } from "sonner"
import { getClaimById } from "@/lib/api/claims"
import type { Claim } from "@/lib/types/claim"
import { mapStatusToUI } from "@/lib/utils/claim"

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
    },
    billing_info: {
      line_items: {
        lab_tests: [
          {
            service_name: "MRI SCANNING",
            description: "Multiplanar mutsequenta non-contrast MR study of lumbar spine",
            quantity: 1,
            unit_cost: 13600,
            total_cost: 13600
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
      }
    }
  },
  adjudicationResult: {
    approved: false,
    rejectionReasons: [
      {
        value: "benefitNotCovered",
        title: "Lab tests not covered under policy",
        reasoning: "Lab test \"undefined\" is not prescribed in the prescription"
      }
    ],
    notes: "Adjudication failed with 1 rejection reason(s)",
    processedAt: "2026-01-29T21:25:05.799Z",
    policyValidation: {
      isActive: true,
      isDateValid: true,
      benefitCoverage: false,
      coverageLimits: false
    }
  }
}

type DocumentTab = "prescription" | "invoice" | "extras"

export default function ClaimSummaryPage() {
  const params = useParams()
  const claimId = params.id as string
  const [activeTab, setActiveTab] = useState<DocumentTab>("prescription")
  const [claim, setClaim] = useState<Claim | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [imageLoading, setImageLoading] = useState(true)

  useEffect(() => {
    const fetchClaim = async () => {
      try {
        setLoading(true)
        setError(null)
        const response = await getClaimById(claimId)
        
        if (response.success && response.data) {
          setClaim(response.data)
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

  // Reset image loading when tab changes
  useEffect(() => {
    setImageLoading(true)
  }, [activeTab])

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

  // Handle different prescription data structures
  const prescription = claim.prescriptionData?.content?.data || claim.prescriptionData?.content || null
  const invoice = claim.invoiceData
  const adjudication = claim.adjudicationResult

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

    // Add financial items (discounts are negative, but we should include them in the calculation)
    // Note: Discounts reduce the total, so they're already accounted for in the final_amount
    // But if we're calculating from line items, we need to handle them separately
    // For now, we'll rely on the adjudicatedAmount or totalReimbursableAmount from backend

    return total
  }

  const totalReimbursableAmount = calculateTotalReimbursable()
  const totalClaimedAmount = adjudication?.totalClaimedAmount || parseFloat(claim.userRaisedAmount || "0")

  const tabs: { id: DocumentTab; label: string; icon: React.ReactNode; count: number }[] = [
    { id: "prescription", label: "Prescription", icon: <FileText className="w-4 h-4" />, count: claim.prescriptionsUrls?.length || 0 },
    { id: "invoice", label: "Invoice", icon: <Receipt className="w-4 h-4" />, count: claim.invoiceUrls?.length || 0 },
    { id: "extras", label: "Extra Documents", icon: <FolderOpen className="w-4 h-4" />, count: claim.supportDocumentsUrl?.length || 0 },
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
                Claim Summary
              </h1>
              <p className="text-sm text-muted-foreground mt-0.5">
                {claimId} - {claim.status === "submitted" ? "Submitted to insurer" : mapStatusToUI(claim.status)}
              </p>
            </div>
            {claim.status === "submitted" && (
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-accent/10 text-accent">
                <Send className="w-4 h-4" />
                <span className="text-sm font-medium">Submitted</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Main Content - 60:40 Split */}
      <div className="max-w-7xl mx-auto p-4 md:p-8">
        <div className="flex flex-col lg:flex-row gap-6">
          {/* Left Panel - 60% Summary */}
          <div className="lg:w-3/5 space-y-6">
            {/* Adjudication Status */}
            {adjudication && (
              <div className={`rounded-xl p-4 ${adjudication.approved ? 'bg-accent/10 border border-accent/20' : 'bg-destructive/10 border border-destructive/20'}`}>
                <div className="flex items-start gap-3">
                  {adjudication.approved ? (
                    <CheckCircle className="w-5 h-5 text-accent mt-0.5" />
                  ) : (
                    <XCircle className="w-5 h-5 text-destructive mt-0.5" />
                  )}
                  <div>
                    <h3 className={`font-semibold ${adjudication.approved ? 'text-accent' : 'text-destructive'}`}>
                      {adjudication.approved ? 'Claim Approved' : 'Claim Requires Review'}
                    </h3>
                    <p className="text-sm text-muted-foreground mt-1">
                      {adjudication.notes}
                    </p>
                    {adjudication.rejectionReasons && adjudication.rejectionReasons.length > 0 && (
                      <div className="mt-3 space-y-2">
                        {adjudication.rejectionReasons.map((reason, index) => (
                          <div key={index} className="flex items-start gap-2 text-sm">
                            <AlertTriangle className="w-4 h-4 text-destructive mt-0.5 shrink-0" />
                            <div>
                              <span className="font-medium text-foreground">{reason.title}</span>
                              <p className="text-muted-foreground">{reason.reasoning}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Patient & Clinical Details */}
            <div className="bg-card rounded-xl shadow-sm border border-border overflow-hidden">
              <div className="px-5 py-4 border-b border-border bg-secondary/30">
                <h2 className="font-semibold text-foreground">Patient & Clinical Details</h2>
              </div>
              <div className="p-5 space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="flex items-start gap-3">
                    <div className="p-2 rounded-lg bg-primary/10">
                      <User className="w-4 h-4 text-primary" />
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Patient Name</p>
                      <p className="text-sm font-medium text-foreground">{claim.patientDetails?.name || "N/A"}</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <div className="p-2 rounded-lg bg-primary/10">
                      <Calendar className="w-4 h-4 text-primary" />
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Request Date</p>
                      <p className="text-sm font-medium text-foreground">{claim.requestDate || "N/A"}</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <div className="p-2 rounded-lg bg-primary/10">
                      <Building className="w-4 h-4 text-primary" />
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Hospital / Clinic</p>
                      <p className="text-sm font-medium text-foreground">{invoice?.patient_provider_details?.clinic_name || '-'}</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <div className="p-2 rounded-lg bg-primary/10">
                      <Stethoscope className="w-4 h-4 text-primary" />
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Doctor</p>
                      <p className="text-sm font-medium text-foreground">
                        {prescription?.doctor_name || '-'}
                        {prescription?.doctor_specialization && (
                          <span className="text-muted-foreground font-normal"> ({prescription.doctor_specialization})</span>
                        )}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <div className="p-2 rounded-lg bg-primary/10">
                      <Hash className="w-4 h-4 text-primary" />
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Invoice Number</p>
                      <p className="text-sm font-medium text-foreground font-mono">{invoice?.invoice_metadata?.invoice_number || '-'}</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <div className="p-2 rounded-lg bg-primary/10">
                      <FileText className="w-4 h-4 text-primary" />
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Policy</p>
                      <p className="text-sm font-medium text-foreground">{claim.policyName || "N/A"}</p>
                    </div>
                  </div>
                </div>
                {prescription?.chief_complaints && prescription.chief_complaints.length > 0 && (
                  <div className="pt-3 border-t border-border">
                    <p className="text-xs text-muted-foreground mb-2">Chief Complaints</p>
                    <div className="flex flex-wrap gap-2">
                      {prescription.chief_complaints.map((complaint, index) => (
                        <span key={index} className="px-2.5 py-1 bg-secondary rounded-full text-xs font-medium text-foreground">
                          {complaint}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Item Breakdown */}
            <div className="bg-card rounded-xl shadow-sm border border-border overflow-hidden">
              <div className="px-5 py-4 border-b border-border bg-secondary/30">
                <h2 className="font-semibold text-foreground">Item Breakdown</h2>
              </div>
              <div className="p-5 space-y-4">
                {/* Lab Tests */}
                {invoice?.billing_info?.line_items?.lab_tests && invoice.billing_info.line_items.lab_tests.length > 0 && (
                  <div>
                    <div className="flex items-center gap-2 mb-3">
                      <FlaskConical className="w-4 h-4 text-chart-3" />
                      <h3 className="text-sm font-semibold text-foreground">Lab Tests</h3>
                    </div>
                    <div className="space-y-2">
                      {invoice.billing_info.line_items.lab_tests.map((item, index) => {
                        const itemName = item.service_name || item.name || "N/A"
                        const itemCost = item.total_cost ?? item.total ?? 0
                        return (
                          <div key={index} className="flex items-center justify-between p-3 bg-secondary/50 rounded-lg">
                            <div>
                              <p className="text-sm font-medium text-foreground">{itemName}</p>
                              {item.description && (
                                <p className="text-xs text-muted-foreground">{item.description}</p>
                              )}
                            </div>
                            <div className="text-right">
                              <p className="text-sm font-semibold text-foreground">₹{itemCost.toLocaleString("en-IN")}</p>
                              {item.quantity && (
                                <p className="text-xs text-muted-foreground">Qty: {item.quantity}</p>
                              )}
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                )}

                {/* Medicines */}
                {invoice?.billing_info?.line_items?.medicines && invoice.billing_info.line_items.medicines.length > 0 && (
                  <div>
                    <div className="flex items-center gap-2 mb-3">
                      <Pill className="w-4 h-4 text-chart-1" />
                      <h3 className="text-sm font-semibold text-foreground">Medicines</h3>
                    </div>
                    <div className="space-y-2">
                      {invoice.billing_info.line_items.medicines.map((item, index) => {
                        const itemName = item.service_name || item.name || "N/A"
                        const itemCost = item.total_cost ?? item.total ?? 0
                        return (
                          <div key={index} className="flex items-center justify-between p-3 bg-secondary/50 rounded-lg">
                            <div>
                              <p className="text-sm font-medium text-foreground">{itemName}</p>
                            </div>
                            <p className="text-sm font-semibold text-foreground">₹{itemCost.toLocaleString("en-IN")}</p>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                )}

                {/* Others */}
                {invoice?.billing_info?.line_items?.others && invoice.billing_info.line_items.others.length > 0 && (
                  <div>
                    <div className="flex items-center gap-2 mb-3">
                      <Package className="w-4 h-4 text-chart-4" />
                      <h3 className="text-sm font-semibold text-foreground">Others</h3>
                    </div>
                    <div className="space-y-2">
                      {invoice.billing_info.line_items.others.map((item, index) => {
                        const itemName = item.service_name || item.name || "N/A"
                        const itemCost = item.total_cost ?? item.total ?? 0
                        return (
                          <div key={index} className="flex items-center justify-between p-3 bg-secondary/50 rounded-lg">
                            <p className="text-sm font-medium text-foreground">{itemName}</p>
                            <p className="text-sm font-semibold text-foreground">₹{itemCost.toLocaleString("en-IN")}</p>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                )}

                {/* Empty state for items */}
                {(!invoice?.billing_info?.line_items?.lab_tests?.length && 
                  !invoice?.billing_info?.line_items?.medicines?.length && 
                  !invoice?.billing_info?.line_items?.others?.length) && (
                  <p className="text-sm text-muted-foreground text-center py-4">No items found</p>
                )}
              </div>
            </div>

            {/* Final Summary */}
            <div className="bg-card rounded-xl shadow-sm border border-border overflow-hidden">
              <div className="px-5 py-4 border-b border-border bg-secondary/30">
                <h2 className="font-semibold text-foreground">Final Summary</h2>
              </div>
              <div className="p-5">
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
                  {invoice?.billing_info?.tax_amount > 0 && (
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-muted-foreground">Tax</span>
                      <span className="text-sm text-foreground">₹{invoice.billing_info.tax_amount.toLocaleString("en-IN")}</span>
                    </div>
                  )}
                  <div className="pt-3 border-t border-border">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-semibold text-foreground">User Claimed Amount</span>
                      <span className="text-lg font-bold text-foreground">₹{claim.userRaisedAmount ? parseFloat(claim.userRaisedAmount).toLocaleString("en-IN") : "0.00"}</span>
                    </div>
                    {totalReimbursableAmount > 0 && (
                      <div className="flex items-center justify-between mt-3">
                        <span className="text-sm font-semibold text-foreground">Total Reimbursable</span>
                        <span className={`text-lg font-bold ${totalReimbursableAmount < totalClaimedAmount ? 'text-chart-4' : 'text-accent'}`}>
                          ₹{totalReimbursableAmount.toLocaleString("en-IN")}
                        </span>
                      </div>
                    )}
                    {totalReimbursableAmount > 0 && totalReimbursableAmount < totalClaimedAmount && (
                      <div className="flex items-center justify-between mt-2">
                        <span className="text-xs text-muted-foreground">Not Covered</span>
                        <span className="text-xs text-destructive">
                          ₹{(totalClaimedAmount - totalReimbursableAmount).toLocaleString("en-IN")}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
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
              <div className="h-[500px] lg:h-[600px] bg-secondary/30 flex items-center justify-center overflow-auto relative">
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
                      src={getDocumentUrl() || "/placeholder.svg"}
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
