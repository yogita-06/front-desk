import { expect, test } from "@playwright/test";

test.describe("HomeServe AI — Full Browser E2E Suite", () => {
  test("Landing page renders across desktop, tablet, and mobile without overflow", async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));

    for (const vp of [
      { width: 1280, height: 800, name: "desktop" },
      { width: 768, height: 1024, name: "tablet" },
      { width: 390, height: 844, name: "mobile" },
    ]) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto("/", { waitUntil: "domcontentloaded" });
      await expect(
        page.getByRole("heading", {
          name: /Your Front Desk\. Powered by AI\. Available 24\/7\./i,
        })
      ).toBeVisible();

      const hasHorizontalOverflow = await page.evaluate(() => {
        return document.documentElement.scrollWidth > window.innerWidth + 2;
      });
      expect(
        hasHorizontalOverflow,
        `Horizontal overflow detected on ${vp.name}`
      ).toBe(false);
    }

    // Theme toggle & FAQ search/filter on desktop
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.getByRole("button", { name: "Toggle color theme" }).click();
    await page.getByRole("button", { name: "Toggle color theme" }).click();

    await page.getByPlaceholder(/Search questions/i).fill("double-booking");
    await expect(
      page.getByText(/How do you prevent double-booking/i)
    ).toBeVisible();

    expect(errors).toEqual([]);
  });

  test("Customer journey: chatbot availability check and appointment booking", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/#live-demo", { waitUntil: "domcontentloaded" });

    // Click suggested question to trigger real Gemini AI + check_availability tool
    await page
      .getByRole("button", { name: "Check availability for tomorrow" })
      .click();

    // Wait for an open time slot button to appear (e.g. 8:00 AM / 9:00 AM)
    const firstSlot = page
      .locator("button")
      .filter({ hasText: /^\d{1,2}:\d{2}\s?(AM|PM)$/ })
      .first();
    await expect(firstSlot).toBeVisible({ timeout: 25_000 });
    await firstSlot.click();

    // Fill confirmation form
    await page.getByPlaceholder("Full Name *").fill("Playwright E2E Customer");
    await page.getByPlaceholder("Phone Number *").fill("(512) 555-0194");
    await page
      .getByPlaceholder("Email (for confirmation)")
      .fill("pw-e2e@example.com");
    await page
      .getByRole("button", { name: /Confirm & Book Appointment/i })
      .click();

    // Verify Appointment Confirmed card appears
    await expect(page.getByText(/Appointment Confirmed \(HS-/i)).toBeVisible({
      timeout: 15_000,
    });
  });

  test("Admin Dashboard tabs, CRM, Knowledge Base, and Settings", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/dashboard", { waitUntil: "domcontentloaded" });

    await expect(page.getByText("Total Leads")).toBeVisible({ timeout: 15_000 });
    await expect(page.getByText("Conversion Rate")).toBeVisible();

    // Leads CRM
    await page.getByRole("button", { name: "Leads CRM" }).click();
    await page.getByRole("button", { name: "Kanban Pipeline" }).click();
    await expect(page.getByText("qualified", { exact: true }).first()).toBeVisible();

    // Appointments
    await page.getByRole("button", { name: "Appointments" }).click();
    await expect(page.getByText("Manual Appointment")).toBeVisible();

    // AI Conversations
    await page.getByRole("button", { name: "AI Conversations" }).click();
    await expect(page.getByText(/Sarah Jenkins/i).first()).toBeVisible();

    // Knowledge Base (add & delete)
    await page.getByRole("button", { name: "Knowledge Base" }).click();
    await page
      .getByPlaceholder(/Title \(e\.g\., Weekend Dispatch Policy\)/i)
      .fill("PW Temp Rule");
    await page
      .getByPlaceholder(/Policy or FAQ content/i)
      .fill("Playwright temporary knowledge base rule.");
    await page
      .getByRole("button", { name: /Add to AI Knowledge Base/i })
      .click();
    await expect(page.getByText("PW Temp Rule")).toBeVisible({ timeout: 10_000 });

    // Clean up temporary KB rule
    const row = page.locator("div").filter({ hasText: "PW Temp Rule" }).first();
    await row.getByTitle("Delete entry").first().click();

    // Integrations & Embed
    await page.getByRole("button", { name: /Integrations & Embed/i }).click();
    await expect(
      page.getByText(/Embeddable Website Chatbot Snippet/i)
    ).toBeVisible();

    // Settings
    await page.getByRole("button", { name: "Settings" }).click();
    await expect(
      page.getByText(/Business & AI Receptionist Settings/i)
    ).toBeVisible();
  });

  test("Voice AI, Embed Widget, and PostgreSQL Login flow", async ({ page }) => {
    await page.goto("/voice", { waitUntil: "networkidle" });
    await expect(
      page.getByText(/PSTN Telephony \(Vapi\/Retell\/Twilio\): Not Connected/i)
    ).toBeVisible();
    await page
      .getByRole("button", { name: /Start Browser Voice Session/i })
      .click();
    await expect(page.getByRole("button", { name: /End Call/i })).toBeVisible();
    await page.getByRole("button", { name: /End Call/i }).click();

    await page.goto("/embed/comfortpro-home-services", {
      waitUntil: "domcontentloaded",
    });
    await expect(page.getByText(/Aria — AI Receptionist/i)).toBeVisible();

    // PostgreSQL Login
    await page.goto("/login", { waitUntil: "domcontentloaded" });
    await page
      .getByPlaceholder("demo@comfortpro-demo.example.com")
      .fill("demo@comfortpro-demo.example.com");
    await page.getByPlaceholder("••••••••").fill("ComfortProDemo!2026");
    await page.locator("form").getByRole("button", { name: "Sign In" }).click();
    await page.waitForURL("**/dashboard**", { timeout: 15_000 });
  });

  test("Non-demo owner login loads HomeServe Test Business, Account Menu, and Connect Google Calendar", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/login", { waitUntil: "domcontentloaded" });
    await page
      .getByPlaceholder("demo@comfortpro-demo.example.com")
      .fill("test-owner@homeserve-demo.local");
    await page.getByPlaceholder("••••••••").fill("HS-6694961fa1408acd!26");
    await page.locator("form").getByRole("button", { name: "Sign In" }).click();
    await page.waitForURL("**/dashboard**", { timeout: 15_000 });

    await expect(page.getByText("Authenticated Business Session")).toBeVisible({
      timeout: 15_000,
    });
    await expect(page.getByText("HomeServe Test Business").first()).toBeVisible();
    await expect(page.getByText("ComfortPro Demo")).toHaveCount(0);

    // Account menu & Sign Out visible
    await page.getByRole("button", { name: "Account menu" }).click();
    await expect(page.getByText("test-owner@homeserve-demo.local")).toBeVisible();
    await expect(page.getByRole("button", { name: "Sign Out" })).toBeVisible();
    await page.getByRole("button", { name: "Account menu" }).click();

    // Integrations & Embed -> Connect Google Calendar visible
    await page.getByRole("button", { name: /Integrations & Embed/i }).click();
    const connectLink = page.getByRole("link", { name: /Connect Google Calendar/i });
    await expect(connectLink).toBeVisible();
    const href = await connectLink.getAttribute("href");
    expect(href).toContain("/api/integrations/google-calendar/connect?businessId=");

    // Sign out
    await page.getByRole("button", { name: "Account menu" }).click();
    await page.getByRole("button", { name: "Sign Out" }).click();
    await page.waitForURL("**/login", { timeout: 15_000 });
  });
});
