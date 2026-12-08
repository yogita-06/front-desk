"use client";

import React, { useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ChevronDown, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

const CATEGORIES = [
  "All",
  "AI & Accuracy",
  "Scheduling",
  "Security & Privacy",
  "Integrations",
] as const;

const FAQS = [
  {
    q: "How does HomeServe AI prevent the AI from making up prices or availability?",
    a: "The Gemini receptionist uses strict server-validated function calling. It never guesses prices or open times—it queries your live Services table, Knowledge Base, and real-time Availability Engine before answering.",
    category: "AI & Accuracy",
  },
  {
    q: "How do you prevent double-booking when two customers book at the same time?",
    a: "Bookings are executed through an atomic PostgreSQL transaction (`book_appointment_atomic`) backed by a GiST exclusion constraint (`no_overlapping_business_appointments`) on active time ranges, plus idempotency keys.",
    category: "Scheduling",
  },
  {
    q: "Can I embed the chatbot on an existing WordPress, Webflow, or custom website?",
    a: "Yes. From the Business Dashboard Settings, copy your one-line JavaScript embed snippet, configure your brand color, greeting, and approved domains, and paste it before </body>.",
    category: "Integrations",
  },
  {
    q: "What happens if a customer has an emergency or a question outside the knowledge base?",
    a: "Aria automatically triggers the `request_human_support` tool, flags the conversation as escalated, and sends an immediate notification to your dashboard.",
    category: "AI & Accuracy",
  },
  {
    q: "Is business data isolated between different client accounts?",
    a: "Yes. Every tenant table in Supabase PostgreSQL enforces Row-Level Security (RLS) scoped by `business_id` and verified against `business_members`.",
    category: "Security & Privacy",
  },
  {
    q: "Does Voice AI require paid phone APIs right away?",
    a: "No. Browser-based voice interaction works out of the box using Web Speech APIs, while Vapi, Retell AI, and Twilio remain optional integrations when you are ready for live PSTN phone lines.",
    category: "Integrations",
  },
];

export function FaqSection() {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>("All");
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  const filtered = useMemo(() => {
    return FAQS.filter((item) => {
      const matchCat = category === "All" || item.category === category;
      const qLower = search.trim().toLowerCase();
      const matchSearch =
        !qLower ||
        item.q.toLowerCase().includes(qLower) ||
        item.a.toLowerCase().includes(qLower);
      return matchCat && matchSearch;
    });
  }, [search, category]);

  return (
    <section id="faq" className="mx-auto max-w-4xl px-4 py-20 sm:px-6 lg:px-8">
      <div className="text-center space-y-3 mb-10">
        <p className="text-xs font-semibold uppercase tracking-widest text-blue-500">
          FAQ
        </p>
        <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
          Technical &amp; operational answers
        </h2>
      </div>

      {/* Search & Filter Controls */}
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search questions (e.g., double-booking, embed, RLS)..."
            className="pl-9"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={cn(
                "rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer",
                category === cat
                  ? "border-blue-500 bg-blue-500/15 text-blue-500"
                  : "border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:border-slate-300 dark:hover:border-slate-700"
              )}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Animated Expandable Cards */}
      <div className="space-y-3">
        {filtered.length === 0 ? (
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-6 text-center text-sm text-slate-500">
            No matching questions found. Try clearing your search filter.
          </div>
        ) : (
          filtered.map((item, idx) => {
            const isOpen = openIdx === idx;
            return (
              <div
                key={item.q}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-[#0B1021]/80 overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => setOpenIdx(isOpen ? null : idx)}
                  className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left font-medium text-sm sm:text-base cursor-pointer"
                >
                  <span>{item.q}</span>
                  <ChevronDown
                    className={cn(
                      "h-4 w-4 shrink-0 text-slate-400 transition-transform duration-200",
                      isOpen && "rotate-180 text-blue-500"
                    )}
                  />
                </button>
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.2 }}
                      className="overflow-hidden"
                    >
                      <div className="px-5 pb-4 pt-0 text-sm text-slate-600 dark:text-slate-300 leading-relaxed border-t border-slate-200/50 dark:border-slate-800/50 mt-1 pt-3">
                        {item.a}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}
