import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb, isDatabaseConfigured } from "@/db";
import { businesses, businessMembers, profiles } from "@/db/schema";
import { setSessionCookie } from "@/lib/auth/session";

const registerSchema = z.object({
  fullName: z.string().min(2).max(120),
  email: z.string().email(),
  password: z.string().min(8).max(128),
  businessName: z.string().min(2).max(120),
  industry: z.string().min(2).max(60).default("hvac"),
});

export async function POST(req: NextRequest) {
  try {
    if (!isDatabaseConfigured()) {
      return NextResponse.json(
        { error: "Database is not configured." },
        { status: 503 }
      );
    }

    const body = await req.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid registration input", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const db = getDb();
    const emailLower = parsed.data.email.toLowerCase().trim();
    const [existing] = await db
      .select({ id: profiles.id })
      .from(profiles)
      .where(eq(profiles.email, emailLower))
      .limit(1);

    if (existing) {
      return NextResponse.json(
        { error: "An account with this email already exists." },
        { status: 409 }
      );
    }

    const passwordHash = await bcrypt.hash(parsed.data.password, 10);
    const slugBase = parsed.data.businessName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    const slug = `${slugBase}-${Date.now().toString(36).slice(-4)}`;

    const created = await db.transaction(async (tx) => {
      const [user] = await tx
        .insert(profiles)
        .values({
          fullName: parsed.data.fullName,
          email: emailLower,
          passwordHash,
        })
        .returning();

      const [biz] = await tx
        .insert(businesses)
        .values({
          slug,
          name: parsed.data.businessName,
          industry: parsed.data.industry,
          isDemo: false,
        })
        .returning();

      await tx.insert(businessMembers).values({
        businessId: biz.id,
        userId: user.id,
        role: "owner",
      });

      return { user, biz };
    });

    await setSessionCookie({
      userId: created.user.id,
      email: created.user.email,
      fullName: created.user.fullName ?? created.user.email,
    });

    return NextResponse.json(
      {
        user: {
          id: created.user.id,
          email: created.user.email,
          fullName: created.user.fullName,
        },
        business: {
          id: created.biz.id,
          slug: created.biz.slug,
          name: created.biz.name,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("Register error:", err);
    return NextResponse.json({ error: "Registration failed." }, { status: 500 });
  }
}
