/**
 * Netlify Scheduled Function (runs hourly) to trigger 24-hour appointment reminders.
 * Requires CRON_SECRET and URL (auto-set by Netlify) or NEXT_PUBLIC_APP_URL.
 */
export const config = {
  schedule: "0 * * * *",
};

export default async function handler() {
  const baseUrl = process.env.URL || process.env.NEXT_PUBLIC_APP_URL;
  const cronSecret = process.env.CRON_SECRET;

  if (!baseUrl || !cronSecret) {
    console.warn("Reminders scheduler skipped: URL or CRON_SECRET not set.");
    return new Response(
      JSON.stringify({ skipped: true, reason: "Missing URL or CRON_SECRET" }),
      { status: 200, headers: { "Content-Type": "application/json" } }
    );
  }

  const res = await fetch(`${baseUrl.replace(/\/$/, "")}/api/cron/reminders`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${cronSecret}`,
    },
  });

  const body = await res.text();
  return new Response(body, {
    status: res.status,
    headers: { "Content-Type": "application/json" },
  });
}
