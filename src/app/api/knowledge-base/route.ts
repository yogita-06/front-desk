import { NextRequest, NextResponse } from "next/server";
import { withDbUserContext } from "@/db";
import { getSessionUser } from "@/lib/auth/session";
import {
  addKnowledgeBaseItem,
  deleteKnowledgeBaseItem,
  DEMO_BUSINESS_ID,
  getKnowledgeBaseForBusiness,
} from "@/lib/data/repository";
import { authorizeBusinessAccess } from "@/lib/security/auth-guard";
import { knowledgeBaseItemSchema } from "@/lib/validation/schemas";

export async function GET(req: NextRequest) {
  const session = await getSessionUser();
  return await withDbUserContext(session?.userId, async () => {
    const { searchParams } = new URL(req.url);
    const businessId = searchParams.get("businessId") ?? DEMO_BUSINESS_ID;
    const items = await getKnowledgeBaseForBusiness(businessId);
    return NextResponse.json({ items });
  });
}

export async function POST(req: NextRequest) {
  try {
    const session = await getSessionUser();
    return await withDbUserContext(session?.userId, async () => {
      const body = await req.json();
      const businessId = (body.businessId as string | undefined) ?? DEMO_BUSINESS_ID;
      const auth = await authorizeBusinessAccess(businessId);
      if (!auth.authorized) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      }

      const parsed = knowledgeBaseItemSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json(
          { error: "Invalid knowledge base entry", details: parsed.error.flatten() },
          { status: 400 }
        );
      }

      const item = await addKnowledgeBaseItem(businessId, parsed.data);
      return NextResponse.json({ item }, { status: 201 });
    });
  } catch (err) {
    console.error("KB POST error:", err);
    return NextResponse.json({ error: "Failed to create entry" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const session = await getSessionUser();
  return await withDbUserContext(session?.userId, async () => {
    const { searchParams } = new URL(req.url);
    const businessId = searchParams.get("businessId") ?? DEMO_BUSINESS_ID;
    const itemId = searchParams.get("id");
    if (!itemId) {
      return NextResponse.json({ error: "id is required" }, { status: 400 });
    }

    const auth = await authorizeBusinessAccess(businessId);
    if (!auth.authorized) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const deleted = await deleteKnowledgeBaseItem(businessId, itemId);
    if (!deleted) {
      return NextResponse.json({ error: "Entry not found" }, { status: 404 });
    }
    return NextResponse.json({ deleted: true });
  });
}
