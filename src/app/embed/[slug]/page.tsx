import React, { Suspense } from "react";
import { ReceptionistChat } from "@/components/chat/ReceptionistChat";
import { getBusinessBySlugOrId } from "@/lib/data/repository";

async function EmbedWidgetContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const business = await getBusinessBySlugOrId(slug);

  return (
    <ReceptionistChat
      businessSlug={business?.slug ?? slug}
      channel="embed_widget"
      brandColor={business?.brand_color ?? "#3B82F6"}
      greeting={
        business?.widget_greeting ??
        "Hi! How can I help you schedule a service or answer a question today?"
      }
    />
  );
}

export default function EmbedWidgetPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <div className="min-h-screen bg-[#050816] p-2 sm:p-4 flex items-center justify-center">
      <div className="w-full max-w-md">
        <Suspense
          fallback={
            <div className="h-[520px] rounded-2xl border border-slate-800 bg-[#0B1021] flex items-center justify-center text-sm text-slate-400">
              Loading AI Receptionist...
            </div>
          }
        >
          <EmbedWidgetContent params={params} />
        </Suspense>
      </div>
    </div>
  );
}
