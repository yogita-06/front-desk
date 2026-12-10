import React from "react";
import { Navbar } from "@/components/landing/Navbar";
import { HeroSection } from "@/components/landing/HeroSection";
import { ProblemSolutionSection } from "@/components/landing/ProblemSolutionSection";
import { FeatureShowcaseSection } from "@/components/landing/FeatureShowcaseSection";
import { HowItWorksSection } from "@/components/landing/HowItWorksSection";
import { IndustriesSection } from "@/components/landing/IndustriesSection";
import { LiveDemoSection } from "@/components/landing/LiveDemoSection";
import { PricingSection } from "@/components/landing/PricingSection";
import { FaqSection } from "@/components/landing/FaqSection";
import { FooterSection } from "@/components/landing/FooterSection";
import { FloatingChatWidget } from "@/components/chat/FloatingChatWidget";

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col overflow-x-hidden">
      <Navbar />
      <main className="flex-1">
        <HeroSection />
        <ProblemSolutionSection />
        <FeatureShowcaseSection />
        <HowItWorksSection />
        <IndustriesSection />
        <LiveDemoSection />
        <PricingSection />
        <FaqSection />
      </main>
      <FooterSection />
      <FloatingChatWidget />
    </div>
  );
}
