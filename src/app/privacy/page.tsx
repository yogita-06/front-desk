import React from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-16 space-y-6">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-sm text-blue-500 hover:underline"
      >
        <ArrowLeft className="h-4 w-4" /> Back to HomeServe AI
      </Link>
      <h1 className="text-3xl font-bold">Privacy Policy</h1>
      <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
        HomeServe AI processes customer inquiry details, contact information, and
        appointment records strictly on behalf of the configured service business
        tenant. Business data is isolated using PostgreSQL Row-Level Security (RLS).
      </p>
      <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
        Public portfolio demonstrations run against fictional demonstration data
        for &ldquo;ComfortPro Home Services&rdquo;. Do not submit sensitive personal,
        medical, or financial information into public demo chats.
      </p>
    </div>
  );
}
