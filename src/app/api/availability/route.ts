import { NextRequest, NextResponse } from "next/server";
import { DEMO_BUSINESS_SLUG, getAvailableTimeSlots, getBusinessBySlugOrId } from "@/lib/data/repository";
import { availabilityQuerySchema } from "@/lib/validation/schemas";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const parsed = availabilityQuerySchema.safeParse({
      businessId: searchParams.get("businessId") ?? undefined,
      businessSlug: searchParams.get("businessSlug") ?? DEMO_BUSINESS_SLUG,
      serviceId: searchParams.get("serviceId") ?? undefined,
      date: searchParams.get("date"),
    });

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid availability parameters", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const business = await getBusinessBySlugOrId(
      parsed.data.businessId ?? parsed.data.businessSlug
    );
    if (!business) {
      return NextResponse.json({ error: "Business not found" }, { status: 404 });
    }

    const result = await getAvailableTimeSlots({
      businessId: business.id,
      serviceId: parsed.data.serviceId,
      date: parsed.data.date,
    });

    return NextResponse.json({
      date: parsed.data.date,
      timezone: business.timezone,
      service: result.service,
      slots: result.slots,
    });
  } catch (err) {
    console.error("Availability error:", err);
    return NextResponse.json({ error: "Failed to check availability" }, { status: 500 });
  }
}
