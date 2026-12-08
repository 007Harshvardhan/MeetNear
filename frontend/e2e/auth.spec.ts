import { expect, test, type Page } from "@playwright/test";
import { randomBytes } from "node:crypto";
import { latestEmail } from "./mailbox";

// Note: Next.js renders its own (empty) role="alert" route announcer, so alerts are scoped to the form.
// Throwaway accounts on the local dev database, unique per run.
export const uniqueEmail = (tag: string) => `e2e-${tag}-${Date.now()}-${randomBytes(3).toString("hex")}@example.test`;
const testPassword = () => `Trail${randomBytes(4).toString("hex")}9`;

async function register(page: Page, email: string, password: string, next = "/dashboard") {
  await page.goto(`/register?next=${encodeURIComponent(next)}`);
  await page.getByLabel("Full name").fill("Ravi Verma");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByLabel("Confirm password").fill(password);
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/verify-email/);
}

async function openAccountMenu(page: Page) {
  const menu = page.getByRole("button", { name: /Account menu/ });
  if (await menu.isVisible()) {
    await menu.click();
    return "desktop";
  }
  await page.getByRole("button", { name: "Open menu" }).click();
  return "mobile";
}

test("register → verify email → protected pages → log out → log in", async ({ page }) => {
  const email = uniqueEmail("flow");
  const password = testPassword();

  // Signed-out visitors are sent to log in, keeping their destination.
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/login\?next=%2Fdashboard/);

  await register(page, email, password);

  // Wrong code is rejected, the emailed one works.
  await page.getByLabel("Verification code").fill("000000");
  await page.getByRole("button", { name: "Verify email" }).click();
  await expect(page.locator("main form").getByRole("alert")).toContainText("incorrect or has expired");

  const { subject } = await latestEmail(email, "verification code");
  const code = subject.match(/\d{6}/)![0];
  await page.getByLabel("Verification code").fill(code);
  await page.getByRole("button", { name: "Verify email" }).click();

  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.getByRole("heading", { name: /Hi Ravi/ })).toBeVisible();
  await expect(page.getByText("25% complete")).toBeVisible(); // 1 of 4 setup steps (phone verification is hidden)

  // Profile is protected and shows the verified email.
  await page.goto("/profile");
  await expect(page.getByRole("heading", { name: "Ravi Verma" })).toBeVisible();
  await expect(page.getByText("Email verified")).toBeVisible();

  // Log out from the header.
  const layout = await openAccountMenu(page);
  if (layout === "desktop") await page.getByRole("menuitem", { name: "Log out" }).click();
  else await page.getByRole("button", { name: "Log out" }).click();
  await expect(page).toHaveURL(/\/$/);
  await page.goto("/profile");
  await expect(page).toHaveURL(/\/login\?next=%2Fprofile/);

  // Wrong password, then the right one returns to the original destination.
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill("not-the-password-1");
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page.locator("main form").getByRole("alert")).toContainText("don't match");
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page).toHaveURL(/\/profile$/);
});

test("profile edits persist", async ({ page }) => {
  const email = uniqueEmail("profile");
  await register(page, email, testPassword(), "/profile/edit");
  await page.getByRole("button", { name: "Do this later" }).click();
  await expect(page).toHaveURL(/\/profile\/edit$/);

  await page.getByLabel("Bio").fill("Badminton most evenings, treks on weekends.");
  await page.getByLabel("City", { exact: true }).selectOption({ label: "Patna, Bihar" });
  for (const name of ["Doubles", "Day hikes", "Street food"]) await page.getByRole("button", { name, exact: true }).click();
  // First group = "Who can see your profile".
  await page.locator("label", { hasText: "Signed-in MeetNear members" }).first().click();
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Saved" })).toBeVisible();

  await page.goto("/profile");
  await expect(page.getByText("Badminton most evenings, treks on weekends.")).toBeVisible();
  await expect(page.getByText("Patna, Bihar")).toBeVisible();
  for (const name of ["Doubles", "Day hikes", "Street food"]) await expect(page.getByText(name, { exact: true })).toBeVisible();
  await expect(page.locator("dl > div").filter({ hasText: "Who can see your profile" })).toContainText("Signed-in members");
});

test("forgot password → emailed link → new password", async ({ page, context }) => {
  const email = uniqueEmail("reset");
  await register(page, email, testPassword());
  await context.clearCookies();

  await page.goto("/forgot-password");
  await page.getByLabel("Email").fill(email);
  await page.getByRole("button", { name: "Send reset link" }).click();
  await expect(page.getByRole("status")).toContainText(email);

  const { text } = await latestEmail(email, "Reset your MeetNear password");
  const link = text.match(/https?:\/\/\S+\/reset-password\?token=[\w-]+/)![0];
  const newPassword = testPassword();
  await page.goto(new URL(link).pathname + new URL(link).search);
  await page.getByLabel("New password", { exact: true }).fill(newPassword);
  await page.getByLabel("Confirm new password").fill(newPassword);
  await page.getByRole("button", { name: "Set new password" }).click();
  await expect(page.getByRole("status")).toContainText("signed out on all devices");

  // The link is single-use.
  await page.goto(new URL(link).pathname + new URL(link).search);
  await page.getByLabel("New password", { exact: true }).fill(newPassword);
  await page.getByLabel("Confirm new password").fill(newPassword);
  await page.getByRole("button", { name: "Set new password" }).click();
  await expect(page.locator("main form").getByRole("alert")).toContainText("invalid or has expired");

  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(newPassword);
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
});

test("signed-in users skip the login page and see their avatar", async ({ page }) => {
  await register(page, uniqueEmail("redirect"), testPassword());
  await page.goto("/login?next=/profile");
  await expect(page).toHaveURL(/\/profile$/);
  await page.goto("/");
  await expect(page.getByRole("link", { name: "Log in" })).toHaveCount(0);
});
