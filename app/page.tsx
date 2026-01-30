"use client"

import Link from "next/link"
import { FileText, Building2, Shield, Sparkles } from "lucide-react"

export default function HomePage() {
  return (
    <main className="min-h-screen flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="bg-card rounded-2xl shadow-lg overflow-hidden">
          {/* Header Section */}
          <div className="bg-primary px-6 py-12 text-center">
            {/* Logo */}
            <div className="flex justify-center mb-6">
              <div className="w-24 h-24 rounded-full border-4 border-primary-foreground flex items-center justify-center bg-primary">
                <Shield className="w-12 h-12 text-primary-foreground" />
              </div>
            </div>
            
            {/* Title */}
            <h1 className="text-3xl font-bold text-primary-foreground mb-2">
              ClearClaim
            </h1>
            <p className="text-primary-foreground/80 text-sm">
              AI-Powered Claims Processing
            </p>
            
            {/* Powered by badge */}
            <div className="mt-6 inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary-foreground/10 border border-primary-foreground/20">
              <Sparkles className="w-4 h-4 text-primary-foreground" />
              <span className="text-sm text-primary-foreground">
                Powered by <strong>ClearClaim AI</strong>
              </span>
            </div>
          </div>

          {/* Role Selection Section */}
          <div className="p-6">
            <h2 className="text-xl font-semibold text-card-foreground text-center mb-6">
              Select your role to continue
            </h2>

            <div className="space-y-4">
              {/* Raise Reimbursement Card */}
              <Link href="/claim/new" className="block group">
                <div className="flex items-center gap-4 p-4 rounded-xl border border-border bg-card hover:border-primary/50 hover:shadow-md transition-all duration-200">
                  <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                    <FileText className="w-6 h-6 text-primary" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-card-foreground group-hover:text-primary transition-colors">
                      Raise Reimbursement
                    </h3>
                    <p className="text-sm text-muted-foreground">
                      Submit claims & track status
                    </p>
                  </div>
                </div>
              </Link>

              {/* Insurance Portal Card */}
              <Link href="/portal" className="block group">
                <div className="flex items-center gap-4 p-4 rounded-xl border border-border bg-card hover:border-primary/50 hover:shadow-md transition-all duration-200">
                  <div className="w-12 h-12 rounded-full bg-destructive/10 flex items-center justify-center flex-shrink-0">
                    <Building2 className="w-6 h-6 text-destructive" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-card-foreground group-hover:text-primary transition-colors">
                      Insurance Portal
                    </h3>
                    <p className="text-sm text-muted-foreground">
                      Review & process claims
                    </p>
                  </div>
                </div>
              </Link>
            </div>

            {/* Footer */}
            <div className="mt-8 text-center">
              <p className="text-xs text-muted-foreground">
                Secure HIPAA-compliant environment.
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                Version 1.0.0 (Build 20260130)
              </p>
            </div>
          </div>
        </div>
      </div>
    </main>
  )
}
