export function isEmailConfigured(): boolean {
  return Boolean(
    process.env.RESEND_API_KEY &&
      !process.env.RESEND_API_KEY.includes("your-resend")
  );
}

export async function sendTransactionalEmail(params: {
  to: string;
  subject: string;
  html: string;
}): Promise<{ sent: boolean; id?: string; reason?: string }> {
  if (!isEmailConfigured()) {
    return {
      sent: false,
      reason: "RESEND_API_KEY is not configured in .env.local.",
    };
  }

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM || "HomeServe AI <onboarding@resend.dev>",
        to: [params.to],
        subject: params.subject,
        html: params.html,
      }),
    });

    if (!res.ok) {
      return { sent: false, reason: `Resend API returned ${res.status}` };
    }

    const data = (await res.json()) as { id?: string };
    return { sent: true, id: data.id };
  } catch (err) {
    return {
      sent: false,
      reason: err instanceof Error ? err.message : "Email delivery error",
    };
  }
}
