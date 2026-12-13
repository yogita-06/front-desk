import { NextRequest, NextResponse } from "next/server";
import { withDbUserContext } from "@/db";
import { getSessionUser } from "@/lib/auth/session";
import {
  createLead,
  DEMO_BUSINESS_ID,
  getLeads,
  updateLead,
} from "@/lib/data/repository";
import { authorizeBusinessAccess } from "@/lib/security/auth-guard";
import { createLeadSchema, updateLeadSchema } from "@/lib/validation/schemas";

export async function GET(req: NextRequest) {
  const session = await getSessionUser();
  return await withDbUserContext(session?.userId, async () => {
    const { searchParams } = new URL(req.url);
    const businessId = searchParams.get("businessId") ?? DEMO_BUSINESS_ID;
    const auth = await authorizeBusinessAccess(businessId);
    if (!auth.authorized) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const leads = await getLeads(businessId);

    if (searchParams.get("format") === "csv") {
      const header = [
        "ID",
        "Name",
        "Email",
        "Phone",
        "Service",
        "ZIP",
        "Urgency",
        "Status",
        "Source",
        "Created At",
      ].join(",");
      const rows = leads.map((l) =>
        [
          l.id,
          `"${(l.customer_name || "").replace(/"/g, '""')}"`,
          l.customer_email || "",
          l.customer_phone || "",
          `"${(l.service_requested || "").replace(/"/g, '""')}"`,
          l.postal_code || "",
          l.urgency,
          l.status,
          l.source,
          l.created_at,
        ].join(",")
      );
      return new NextResponse([header, ...rows].join("\n"), {
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": 'attachment; filename="homeserve-leads.csv"',
        },
      });
    }

    return NextResponse.json({ leads });
  });
}

export async function POST(req: NextRequest) {
  try {
    const session = await getSessionUser();
    return await withDbUserContext(session?.userId, async () => {
      const body = await req.json();
      const parsed = createLeadSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json(
          { error: "Invalid lead payload", details: parsed.error.flatten() },
          { status: 400 }
        );
      }

      const businessId = parsed.data.businessId ?? DEMO_BUSINESS_ID;
      const lead = await createLead(businessId, parsed.data);
      return NextResponse.json({ lead }, { status: 201 });
    });
  } catch (err) {
    console.error("Create lead error:", err);
    return NextResponse.json({ error: "Failed to create lead" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const session = await getSessionUser();
    return await withDbUserContext(session?.userId, async () => {
      const body = await req.json();
      const businessId = (body.businessId as string | undefined) ?? DEMO_BUSINESS_ID;
      const leadId = body.leadId as string | undefined;

      if (!leadId) {
        return NextResponse.json({ error: "leadId is required" }, { status: 400 });
      }

      const auth = await authorizeBusinessAccess(businessId);
      if (!auth.authorized) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      }

      const parsed = updateLeadSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json(
          { error: "Invalid update payload", details: parsed.error.flatten() },
          { status: 400 }
        );
      }

      const updated = await updateLead(businessId, leadId, parsed.data);
      if (!updated) {
        return NextResponse.json({ error: "Lead not found" }, { status: 404 });
      }
      return NextResponse.json({ lead: updated });
    });
  } catch (err) {
    console.error("Update lead error:", err);
    return NextResponse.json({ error: "Failed to update lead" }, { status: 500 });
  }
}
