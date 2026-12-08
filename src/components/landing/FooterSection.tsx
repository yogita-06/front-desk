"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, Mail, MapPin, Phone, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";

export function FooterSection() {
  return (
    <footer
      id="contact"
      className="border-t border-slate-200/70 dark:border-slate-800/70 bg-slate-50 dark:bg-[#050816]"
    >
      {/* Final CTA Banner */}
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="rounded-3xl border border-blue-500/30 bg-gradient-to-br from-blue-600/15 via-violet-600/10 to-transparent p-8 sm:p-12 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8">
          <div className="space-y-3 max-w-2xl">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
              Ready to automate your front desk 24/7?
            </h2>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300">
              Book a consultation or request a customized HomeServe AI deployment
              tailored to your services, CRM, and local market.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <a href="#live-demo">
              <Button variant="gradient" size="lg">
                Book a Consultation
                <ArrowRight className="h-4 w-4" />
              </Button>
            </a>
            <Link href="/dashboard">
              <Button variant="outline" size="lg">
                Request Customized Solution
              </Button>
            </Link>
          </div>
        </div>

        {/* Footer Links */}
        <div className="mt-14 grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-4 text-sm">
          <div className="space-y-3">
            <div className="flex items-center gap-2 font-semibold">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-tr from-blue-600 to-violet-600 text-white">
                <Sparkles className="h-3.5 w-3.5" />
              </span>
              <span>HomeServe AI</span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Intelligent AI front desk &amp; appointment automation platform for
              home services and appointment-driven businesses.
            </p>
          </div>

          <div className="space-y-2.5">
            <h4 className="font-semibold">Platform</h4>
            <ul className="space-y-2 text-xs text-slate-500 dark:text-slate-400">
              <li><a href="#features" className="hover:text-foreground">Features</a></li>
              <li><a href="#industries" className="hover:text-foreground">Industries</a></li>
              <li><a href="#live-demo" className="hover:text-foreground">Live AI Demo</a></li>
              <li><Link href="/dashboard" className="hover:text-foreground">Owner Dashboard</Link></li>
              <li><Link href="/voice" className="hover:text-foreground">Voice AI Preview</Link></li>
            </ul>
          </div>

          <div className="space-y-2.5">
            <h4 className="font-semibold">Contact</h4>
            <ul className="space-y-2 text-xs text-slate-500 dark:text-slate-400">
              <li className="flex items-center gap-2">
                <Mail className="h-3.5 w-3.5 text-blue-500" />
                hello@homeserve-ai.example.com
              </li>
              <li className="flex items-center gap-2">
                <Phone className="h-3.5 w-3.5 text-blue-500" />
                +1 (512) 555-0190
              </li>
              <li className="flex items-center gap-2">
                <MapPin className="h-3.5 w-3.5 text-blue-500" />
                USA • UK • Canada • UAE
              </li>
            </ul>
          </div>

          <div className="space-y-2.5">
            <h4 className="font-semibold">Legal &amp; Social</h4>
            <ul className="space-y-2 text-xs text-slate-500 dark:text-slate-400">
              <li><Link href="/privacy" className="hover:text-foreground">Privacy Policy</Link></li>
              <li><Link href="/terms" className="hover:text-foreground">Terms of Service</Link></li>
              <li>
                <a
                  href="https://github.com"
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-foreground"
                >
                  GitHub (Configurable)
                </a>
              </li>
              <li>
                <a
                  href="https://linkedin.com"
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-foreground"
                >
                  LinkedIn (Configurable)
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 border-t border-slate-200 dark:border-slate-800 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <p>© 2026 HomeServe AI. Portfolio &amp; Commercial SaaS Architecture.</p>
          <p>Demo company &ldquo;ComfortPro Home Services&rdquo; uses fictional data.</p>
        </div>
      </div>
    </footer>
  );
}
