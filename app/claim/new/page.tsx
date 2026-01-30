"use client"

import React from "react"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { ArrowLeft, Upload, X, FileText, Loader2, CheckCircle2, AlertCircle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { toast } from "sonner"
import { uploadFilesToAzure } from "@/lib/azure-storage"
import { createClaim } from "@/lib/api/claims"
import { formatAmount, formatDateToDDMMYYYY } from "@/lib/utils/claim"

interface FileUpload {
  id: string
  name: string
  file: File
  uploading?: boolean
  uploaded?: boolean
  url?: string
}

export default function NewClaimPage() {
  const router = useRouter()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitStatus, setSubmitStatus] = useState<"idle" | "success" | "error">("idle")
  
  const [formData, setFormData] = useState({
    patientName: "",
    claimAmount: "",
    insuranceProvider: "",
  })
  
  const [prescriptions, setPrescriptions] = useState<FileUpload[]>([])
  const [invoices, setInvoices] = useState<FileUpload[]>([])
  const [supportDocs, setSupportDocs] = useState<FileUpload[]>([])

  const handleFileUpload = (
    e: React.ChangeEvent<HTMLInputElement>,
    setFiles: React.Dispatch<React.SetStateAction<FileUpload[]>>
  ) => {
    const files = e.target.files
    if (!files) return
    
    const newFiles: FileUpload[] = Array.from(files).map((file) => ({
      id: crypto.randomUUID(),
      name: file.name,
      file: file,
    }))
    
    setFiles((prev) => [...prev, ...newFiles])
    e.target.value = ""
  }

  const removeFile = (
    id: string,
    setFiles: React.Dispatch<React.SetStateAction<FileUpload[]>>
  ) => {
    setFiles((prev) => prev.filter((f) => f.id !== id))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!formData.patientName || !formData.claimAmount || !formData.insuranceProvider) {
      toast.error("Please fill in all required fields")
      return
    }

    if (prescriptions.length === 0) {
      toast.error("Please upload at least one prescription")
      return
    }

    if (invoices.length === 0) {
      toast.error("Please upload at least one invoice")
      return
    }
    
    setIsSubmitting(true)
    
    try {
      // Upload all files to Azure
      toast.loading("Uploading files to Azure...", { id: "upload-files" })
      
      const prescriptionFiles = prescriptions.map(f => f.file)
      const invoiceFiles = invoices.map(f => f.file)
      const supportFiles = supportDocs.map(f => f.file)

      const [prescriptionUrls, invoiceUrls, supportUrls] = await Promise.all([
        prescriptionFiles.length > 0 ? uploadFilesToAzure(prescriptionFiles) : Promise.resolve([]),
        invoiceFiles.length > 0 ? uploadFilesToAzure(invoiceFiles) : Promise.resolve([]),
        supportFiles.length > 0 ? uploadFilesToAzure(supportFiles) : Promise.resolve([]),
      ])

      toast.dismiss("upload-files")
      toast.success("Files uploaded successfully")

      // Create claim payload
      const payload = {
        patientDetails: {
          name: formData.patientName,
        },
        prescriptionsUrls: prescriptionUrls.map((result) => ({ 
          url: result.url,
          ...(result.documentId && { documentId: result.documentId })
        })),
        invoiceUrls: invoiceUrls.map((result) => ({ 
          url: result.url,
          ...(result.documentId && { documentId: result.documentId })
        })),
        supportDocumentsUrl: supportUrls.map((result) => ({ 
          url: result.url,
          ...(result.documentId && { documentId: result.documentId })
        })),
        userRaisedAmount: formatAmount(parseFloat(formData.claimAmount)),
        requestDate: formatDateToDDMMYYYY(new Date()),
        policyDocuments: [
          {
            policyName: formData.insuranceProvider,
          },
        ],
      }
      
      // Create claim
      toast.loading("Creating claim...", { id: "create-claim" })
      const response = await createClaim(payload)
      toast.dismiss("create-claim")

      if (response.success && response.data) {
        toast.success("Claim created successfully!")
        // Redirect to claim detail page
        router.push(`/claim/${response.data._id}/summary`)
      } else {
        throw new Error(response.message || "Failed to create claim")
      }
    } catch (error) {
      console.error("Error creating claim:", error)
      toast.error(error instanceof Error ? error.message : "Failed to create claim. Please try again.")
      setSubmitStatus("error")
    } finally {
      setIsSubmitting(false)
    }
  }

  if (submitStatus === "success") {
    return (
      <main className="min-h-screen flex items-center justify-center p-4">
        <div className="w-full max-w-md">
          <div className="bg-card rounded-2xl shadow-lg p-8 text-center">
            <div className="w-16 h-16 mx-auto mb-6 rounded-full bg-accent/10 flex items-center justify-center">
              <CheckCircle2 className="w-8 h-8 text-accent" />
            </div>
            <h1 className="text-2xl font-bold text-card-foreground mb-2">
              Claim Submitted!
            </h1>
            <p className="text-muted-foreground mb-8">
              Your claim has been submitted successfully. Our AI agents are processing it.
            </p>
            <div className="space-y-3">
              <Button
                onClick={() => {
                  setSubmitStatus("idle")
                  setFormData({ patientName: "", claimAmount: "", insuranceProvider: "" })
                  setPrescriptions([])
                  setInvoices([])
                  setSupportDocs([])
                }}
                className="w-full"
              >
                Raise Another Claim
              </Button>
              <Button variant="outline" asChild className="w-full bg-transparent">
                <Link href="/">Go Back to Home</Link>
              </Button>
            </div>
          </div>
        </div>
      </main>
    )
  }

  return (
    <main className="min-h-screen p-4 md:p-8">
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="mb-6">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors mb-4"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Home
          </Link>
          <h1 className="text-2xl font-bold text-foreground">
            Raise Reimbursement Claim
          </h1>
          <p className="text-muted-foreground mt-1">
            Fill in the details below to submit your claim
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="bg-card rounded-2xl shadow-lg p-6 md:p-8">
          {submitStatus === "error" && (
            <div className="mb-6 p-4 rounded-lg bg-destructive/10 border border-destructive/20 flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-destructive flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-medium text-destructive">Submission Failed</p>
                <p className="text-sm text-destructive/80">
                  Please try again. Your data has been preserved.
                </p>
              </div>
            </div>
          )}

          <div className="space-y-6">
            {/* Patient Name */}
            <div className="space-y-2">
              <Label htmlFor="patientName">
                Patient Name <span className="text-destructive">*</span>
              </Label>
              <Input
                id="patientName"
                placeholder="Enter patient name"
                value={formData.patientName}
                onChange={(e) =>
                  setFormData({ ...formData, patientName: e.target.value })
                }
                required
              />
            </div>

            {/* Claim Amount */}
            <div className="space-y-2">
              <Label htmlFor="claimAmount">
                Claim Amount (INR) <span className="text-destructive">*</span>
              </Label>
              <Input
                id="claimAmount"
                type="number"
                placeholder="Enter amount"
                value={formData.claimAmount}
                onChange={(e) =>
                  setFormData({ ...formData, claimAmount: e.target.value })
                }
                required
                min="0"
              />
            </div>

            {/* Insurance Provider */}
            <div className="space-y-2">
              <Label htmlFor="insuranceProvider">
                Health Insurance Provider <span className="text-destructive">*</span>
              </Label>
              <Select
                value={formData.insuranceProvider}
                onValueChange={(value) =>
                  setFormData({ ...formData, insuranceProvider: value })
                }
                required
              >
                <SelectTrigger id="insuranceProvider">
                  <SelectValue placeholder="Select provider" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Niva Bupa">Niva Bupa</SelectItem>
                  <SelectItem value="Aditya Birla Health Insurance">Aditya Birla Health Insurance</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Prescriptions Upload */}
            <FileUploadSection
              label="Prescription Upload"
              required
              files={prescriptions}
              onUpload={(e) => handleFileUpload(e, setPrescriptions)}
              onRemove={(id) => removeFile(id, setPrescriptions)}
            />

            {/* Invoice Upload */}
            <FileUploadSection
              label="Invoice Upload"
              required
              files={invoices}
              onUpload={(e) => handleFileUpload(e, setInvoices)}
              onRemove={(id) => removeFile(id, setInvoices)}
            />

            {/* Supporting Documents */}
            <FileUploadSection
              label="Supporting Documents"
              helperText="Lab reports, discharge summary, etc."
              files={supportDocs}
              onUpload={(e) => handleFileUpload(e, setSupportDocs)}
              onRemove={(id) => removeFile(id, setSupportDocs)}
            />
          </div>

          {/* Submit Button */}
          <div className="mt-8">
            <Button
              type="submit"
              className="w-full"
              disabled={isSubmitting || !formData.patientName || !formData.claimAmount || !formData.insuranceProvider}
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Submitting...
                </>
              ) : (
                "Submit Claim"
              )}
            </Button>
          </div>
        </form>
      </div>
    </main>
  )
}

interface FileUploadSectionProps {
  label: string
  required?: boolean
  helperText?: string
  files: FileUpload[]
  onUpload: (e: React.ChangeEvent<HTMLInputElement>) => void
  onRemove: (id: string) => void
}

function FileUploadSection({
  label,
  required,
  helperText,
  files,
  onUpload,
  onRemove,
}: FileUploadSectionProps) {
  const inputId = label.toLowerCase().replace(/\s+/g, "-")
  
  return (
    <div className="space-y-2">
      <Label htmlFor={inputId}>
        {label} {required && <span className="text-destructive">*</span>}
      </Label>
      {helperText && (
        <p className="text-xs text-muted-foreground">{helperText}</p>
      )}
      
      <div className="border-2 border-dashed border-border rounded-lg p-4 hover:border-primary/50 transition-colors">
        <input
          id={inputId}
          type="file"
          multiple
          accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
          onChange={onUpload}
          className="hidden"
        />
        <label
          htmlFor={inputId}
          className="flex flex-col items-center justify-center cursor-pointer py-4"
        >
          <Upload className="w-8 h-8 text-muted-foreground mb-2" />
          <span className="text-sm font-medium text-foreground">
            Click to upload
          </span>
          <span className="text-xs text-muted-foreground mt-1">
            PDF, JPG, PNG, DOC (multiple allowed)
          </span>
        </label>
      </div>
      
      {files.length > 0 && (
        <div className="space-y-2 mt-3">
          {files.map((file) => (
            <div
              key={file.id}
              className="flex items-center justify-between p-3 bg-secondary rounded-lg"
            >
              <div className="flex items-center gap-2 min-w-0">
                <FileText className="w-4 h-4 text-primary flex-shrink-0" />
                <span className="text-sm truncate">{file.name}</span>
              </div>
              <button
                type="button"
                onClick={() => onRemove(file.id)}
                className="p-1 hover:bg-muted rounded transition-colors flex-shrink-0"
                aria-label={`Remove ${file.name}`}
              >
                <X className="w-4 h-4 text-muted-foreground" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
