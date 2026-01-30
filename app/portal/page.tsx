"use client"

import React, { useState, useEffect } from "react"

import Link from "next/link"
import { ArrowLeft, Clock, FileSearch, Scale, CheckCircle, Send, Loader2, Eye, RefreshCw } from "lucide-react"
import { Button } from "@/components/ui/button"
import { toast } from "sonner"
import { getAllClaims } from "@/lib/api/claims"
import type { Claim, ClaimStatusUI } from "@/lib/types/claim"
import { mapStatusToUI } from "@/lib/utils/claim"

const statusConfig: Record<ClaimStatusUI, { 
  label: string
  helperText: string
  icon: React.ReactNode
  color: string
  bgColor: string
}> = {
  PENDING: {
    label: "Pending",
    helperText: "Claim received",
    icon: <Clock className="w-4 h-4" />,
    color: "text-muted-foreground",
    bgColor: "bg-muted",
  },
  DIGITIZING: {
    label: "Digitizing",
    helperText: "AI is reading documents",
    icon: <FileSearch className="w-4 h-4" />,
    color: "text-primary",
    bgColor: "bg-primary/10",
  },
  ADJUDICATING: {
    label: "Adjudicating",
    helperText: "AI agent evaluating policy",
    icon: <Scale className="w-4 h-4" />,
    color: "text-chart-4",
    bgColor: "bg-chart-4/10",
  },
  ADJUDICATED: {
    label: "Adjudicated",
    helperText: "Decision completed",
    icon: <CheckCircle className="w-4 h-4" />,
    color: "text-accent",
    bgColor: "bg-accent/10",
  },
  SUBMITTED: {
    label: "Submitted",
    helperText: "Sent to insurer",
    icon: <Send className="w-4 h-4" />,
    color: "text-accent",
    bgColor: "bg-accent/10",
  },
}

export default function PortalPage() {
  const [claims, setClaims] = useState<Claim[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [total, setTotal] = useState(0)
  const limit = 10

  const fetchClaims = async () => {
    try {
      setLoading(true)
      setError(null)
      const response = await getAllClaims(page, limit)
      
      if (response.success && response.data) {
        setClaims(response.data.claims)
        setTotalPages(response.data.totalPages)
        setTotal(response.data.total)
      } else {
        throw new Error(response.message || "Failed to fetch claims")
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Failed to fetch claims"
      setError(errorMessage)
      toast.error(errorMessage)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchClaims()
  }, [page])

  // Poll for status updates every 10 seconds if there are claims in processing states
  useEffect(() => {
    const hasProcessingClaims = claims.some(
      claim => claim.status === "pending" || claim.status === "digitizing" || claim.status === "adjudicating"
    )

    if (hasProcessingClaims) {
      const interval = setInterval(() => {
        fetchClaims()
      }, 10000) // Poll every 10 seconds

      return () => clearInterval(interval)
    }
  }, [claims])

  const handleRefresh = () => {
    fetchClaims()
  }
  return (
    <main className="min-h-screen p-4 md:p-8">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-6">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors mb-4"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Home
          </Link>
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-foreground">
                Insurance Portal
              </h1>
              <p className="text-muted-foreground mt-1">
                Track and process reimbursement claims
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={handleRefresh}
              disabled={loading}
            >
              <RefreshCw className={`w-4 h-4 mr-2 ${loading ? "animate-spin" : ""}`} />
              Refresh
            </Button>
          </div>
        </div>

        {/* Claims Dashboard */}
        <div className="bg-card rounded-2xl shadow-lg overflow-hidden">
          {loading && claims.length === 0 ? (
            <div className="p-12 text-center">
              <Loader2 className="w-8 h-8 mx-auto mb-4 animate-spin text-primary" />
              <p className="text-muted-foreground">Loading claims...</p>
            </div>
          ) : error && claims.length === 0 ? (
            <div className="p-12 text-center">
              <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-destructive/10 flex items-center justify-center">
                <FileSearch className="w-8 h-8 text-destructive" />
              </div>
              <h3 className="text-lg font-semibold text-foreground mb-1">
                Error loading claims
              </h3>
              <p className="text-muted-foreground mb-4">{error}</p>
              <Button onClick={handleRefresh}>Try Again</Button>
            </div>
          ) : (
            <>
              {/* Desktop Table View */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-border bg-secondary/50">
                      <th className="text-left px-6 py-4 text-sm font-semibold text-foreground">
                        Reimbursement ID
                      </th>
                      <th className="text-left px-6 py-4 text-sm font-semibold text-foreground">
                        Patient Name
                      </th>
                      <th className="text-left px-6 py-4 text-sm font-semibold text-foreground">
                        Raised Amount
                      </th>
                      <th className="text-left px-6 py-4 text-sm font-semibold text-foreground">
                        Claim Status
                      </th>
                      <th className="text-left px-6 py-4 text-sm font-semibold text-foreground">
                        Action
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {claims.map((claim) => {
                      const statusUI = mapStatusToUI(claim.status)
                      const config = statusConfig[statusUI]
                      const isActionable = claim.status === "adjudicated"
                      const isSubmitted = claim.status === "submitted"
                      
                      return (
                        <tr key={claim._id} className="border-b border-border last:border-0 hover:bg-secondary/30 transition-colors">
                          <td className="px-6 py-4">
                            <span className="font-mono text-sm text-foreground">
                              {claim._id || "N/A"}
                            </span>
                          </td>
                          <td className="px-6 py-4">
                            <span className="text-sm text-foreground">
                              {claim.patientDetails?.name || "N/A"}
                            </span>
                          </td>
                          <td className="px-6 py-4">
                            <span className="text-sm font-medium text-foreground">
                              ₹{claim.userRaisedAmount ? parseFloat(claim.userRaisedAmount).toLocaleString("en-IN") : "0.00"}
                            </span>
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-2">
                              <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${config.color} ${config.bgColor}`}>
                                {config.icon}
                                {config.label}
                              </span>
                            </div>
                            <p className="text-xs text-muted-foreground mt-1">
                              {config.helperText}
                            </p>
                          </td>
                          <td className="px-6 py-4">
                            {isActionable ? (
                              <Link href={`/claim/${claim._id}/review`}>
                                <Button size="sm" variant="default">
                                  Go to Claim
                                </Button>
                              </Link>
                            ) : isSubmitted ? (
                              <Link href={`/claim/${claim._id}/summary`}>
                                <Button size="sm" variant="outline" className="bg-transparent">
                                  <Eye className="w-3 h-3 mr-1.5" />
                                  View Summary
                                </Button>
                              </Link>
                            ) : (
                              <div>
                                <Button size="sm" variant="outline" disabled className="opacity-50 bg-transparent">
                                  <Loader2 className="w-3 h-3 mr-1.5 animate-spin" />
                                  Processing
                                </Button>
                                <p className="text-xs text-muted-foreground mt-1">
                                  AI agent is working
                                </p>
                              </div>
                            )}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>

              {/* Mobile Card View */}
              <div className="md:hidden divide-y divide-border">
                {claims.map((claim) => {
                  const statusUI = mapStatusToUI(claim.status)
                  const config = statusConfig[statusUI]
                  const isActionable = claim.status === "adjudicated"
                  const isSubmitted = claim.status === "submitted"
                  
                  return (
                    <div key={claim._id} className="p-4">
                      <div className="flex items-start justify-between mb-3">
                        <div>
                      <span className="font-mono text-sm text-foreground font-medium">
                        {claim._id || "N/A"}
                      </span>
                      <p className="text-sm text-foreground mt-0.5">
                        {claim.patientDetails?.name || "N/A"}
                      </p>
                        </div>
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${config.color} ${config.bgColor}`}>
                          {config.icon}
                          {config.label}
                        </span>
                      </div>
                      
                      <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-foreground">
                        ₹{claim.userRaisedAmount ? parseFloat(claim.userRaisedAmount).toLocaleString("en-IN") : "0.00"}
                      </p>
                          <p className="text-xs text-muted-foreground">
                            {config.helperText}
                          </p>
                        </div>
                        
                        {isActionable ? (
                          <Link href={`/claim/${claim._id}/review`}>
                            <Button size="sm" variant="default">
                              Go to Claim
                            </Button>
                          </Link>
                        ) : isSubmitted ? (
                          <Link href={`/claim/${claim._id}/summary`}>
                            <Button size="sm" variant="outline" className="bg-transparent">
                              <Eye className="w-3 h-3 mr-1.5" />
                              View Summary
                            </Button>
                          </Link>
                        ) : (
                          <Button size="sm" variant="outline" disabled className="opacity-50 bg-transparent">
                            <Loader2 className="w-3 h-3 mr-1.5 animate-spin" />
                            Processing
                          </Button>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="px-6 py-4 border-t border-border flex items-center justify-between">
                  <p className="text-sm text-muted-foreground">
                    Showing {((page - 1) * limit) + 1} to {Math.min(page * limit, total)} of {total} claims
                  </p>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setPage(p => Math.max(1, p - 1))}
                      disabled={page === 1 || loading}
                    >
                      Previous
                    </Button>
                    <span className="text-sm text-muted-foreground">
                      Page {page} of {totalPages}
                    </span>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                      disabled={page === totalPages || loading}
                    >
                      Next
                    </Button>
                  </div>
                </div>
              )}

              {/* Empty State */}
              {claims.length === 0 && !loading && (
                <div className="p-12 text-center">
                  <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-secondary flex items-center justify-center">
                    <FileSearch className="w-8 h-8 text-muted-foreground" />
                  </div>
                  <h3 className="text-lg font-semibold text-foreground mb-1">
                    No claims yet
                  </h3>
                  <p className="text-muted-foreground">
                    Claims will appear here once submitted.
                  </p>
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer Info */}
        <div className="mt-6 text-center">
          <p className="text-xs text-muted-foreground">
            Claims are processed by AI agents and reviewed before submission to insurers.
          </p>
        </div>
      </div>
    </main>
  )
}
