import { expect, test } from "@playwright/test";
import { pngBuffer, signUp } from "./helpers";

test("organiser starts a community, someone joins, organiser edits it", async ({ browser }, info) => {
  test.setTimeout(120_000);
  const name = `E2E Cyclists ${Date.now()}`;

  const owner = await signUp(browser, "Anjali Verma", { verify: true, next: "/communities/new" });
  await expect(owner.getByRole("heading", { name: "Start a community" })).toBeVisible();

  // Empty form is blocked with clear messages.
  await owner.getByRole("button", { name: "Create community" }).click();
  await expect(owner.getByText("Choose what you'll do together")).toBeVisible();

  await owner.getByLabel("Community name").fill(name);
  await owner.getByLabel("Tagline").fill("Easy early-morning rides around the city every Sunday");
  await owner.getByText("Cycling", { exact: true }).click();
  await owner.getByLabel("City", { exact: true }).selectOption({ label: "Patna, Bihar" });
  await owner.locator('input[type="file"]').setInputFiles({ name: "cover.png", mimeType: "image/png", buffer: pngBuffer() });
  await expect(owner.getByAltText("Cover preview")).toBeVisible();
  await owner.getByLabel("Description").fill("Relaxed 20 km rides at an easy pace. Helmets on, lights for early starts, breakfast after.");
  const interests = owner.getByLabel(/Interests/);
  await interests.fill("Road cycling");
  await interests.press("Enter");
  await interests.fill("Beginners");
  await interests.press("Enter");
  await owner.getByRole("button", { name: "Add a regular meetup" }).click();
  await owner.getByLabel("Meetup name").fill("Sunday ride");
  await owner.getByLabel("When").fill("Sundays · 6:00 AM");
  await owner.getByRole("button", { name: "Create community" }).click();

  await expect(owner).toHaveURL(/\/communities\/e2e-cyclists-\d+-patna$/);
  const url = new URL(owner.url()).pathname;
  await expect(owner.getByRole("heading", { name })).toBeVisible();
  await expect(owner.getByText("1 member", { exact: true })).toBeVisible();
  await expect(owner.getByText("Sunday ride")).toBeVisible();
  await expect(owner.getByRole("link", { name: "Edit community" })).toBeVisible();

  // Someone else joins.
  const member = await signUp(browser, "Kabir Rao", { next: url });
  await member.goto(url);
  await member.getByRole("button", { name: "Join community" }).click();
  await expect(member.getByText("2 members", { exact: true })).toBeVisible();
  await expect(member.getByRole("link", { name: "Edit community" })).toHaveCount(0);
  await member.goto("/my-communities");
  await expect(member.getByText(name)).toBeVisible();

  // Organiser edits.
  await owner.goto(`${url}/edit`);
  await owner.getByLabel("Tagline").fill("Easy early-morning rides around Patna every Sunday");
  await owner.getByRole("button", { name: "Save changes" }).click();
  await expect(owner).toHaveURL(new RegExp(`${url}$`));
  await expect(owner.getByText("Easy early-morning rides around Patna every Sunday")).toBeVisible();

  // Members can't open the edit page.
  await member.goto(`${url}/edit`);
  await expect(member.getByText("This page isn't here yet")).toBeVisible();
  void info;
});
