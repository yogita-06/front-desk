import React from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-16 space-y-6">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-sm text-blue-500 hover:underline"
      >
        <ArrowLeft className="h-4 w-4" /> Back to HomeServe AI
      </Link>
      <h1 className="text-3xl font-bold">Terms of Service</h1>
      <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
        HomeServe AI is provided as an AI-assisted front desk and scheduling
        platform. Businesses remain responsible for reviewing escalated human
        handoff requests, emergency dispatches, and published service policies.
      </p>
      <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
        Sample pricing tiers displayed on the landing page are illustrative
        service packages for client engagements and do not constitute an active
        online subscription contract.
      </p>
    </div>
  );
}
