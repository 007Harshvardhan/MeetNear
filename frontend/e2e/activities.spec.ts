import { expect, test } from "@playwright/test";
import { istDate, pngBuffer, signUp } from "./helpers";

// Two people: a host who creates an activity through the wizard, and someone who requests to join.
test.describe.configure({ mode: "serial" });

test("host creates via wizard → member requests → host approves → group → member leaves", async ({ browser }, info) => {
  test.skip(info.project.name === "mobile", "Two-person flow runs once (desktop); the wizard itself is covered on mobile below.");
  test.setTimeout(120_000);
  const title = `E2E badminton ${Date.now()}`;

  // ---- Host: wizard
  const host = await signUp(browser, "Rahul Kumar", { verify: true, next: "/create-activity" });
  await expect(host.getByRole("heading", { name: "Host an activity" })).toBeVisible();

  await host.getByRole("button", { name: "Next", exact: true }).click();
  await expect(host.locator("main form").getByRole("alert").first()).toBeVisible(); // empty step 1 is blocked

  await host.getByLabel("Title").fill(title);
  await host.getByLabel("Category").selectOption({ label: "Badminton" });
  await host.getByLabel("Description").fill("Friendly doubles for intermediate players. Shuttles provided, bring a racquet.");
  await host.locator('input[type="file"]').setInputFiles({ name: "cover.png", mimeType: "image/png", buffer: pngBuffer() });
  await expect(host.getByAltText("Cover preview")).toBeVisible();
  await host.getByRole("button", { name: "Next", exact: true }).click();

  await host.getByLabel("City", { exact: true }).selectOption({ label: "Patna, Bihar" });
  await expect(host.getByRole("application")).toHaveAttribute("aria-busy", "false"); // map loaded and centred on Patna
  await host.getByRole("application").click(); // drop the pin at the map centre
  await expect(host.getByText(/^Pin set at/)).toBeVisible();
  await host.getByLabel("Venue name").fill("Patliputra Indoor Stadium");
  await host.getByLabel("Address").fill("Patliputra Colony, Patna 800013");
  await host.getByLabel("Meeting point").fill("Court 2 entrance");
  await host.getByRole("button", { name: "Next", exact: true }).click();

  const day = istDate(10);
  await host.getByLabel("Date", { exact: true }).fill(day);
  await host.getByLabel("Start time").fill("18:00");
  await host.getByLabel("End date").fill(day);
  await host.getByLabel("End time").fill("20:00");
  await host.getByRole("button", { name: "Next", exact: true }).click();

  await host.getByLabel("Maximum people (including you)").fill("4");
  await host.getByLabel("Minimum to go ahead").fill("2");
  await host.getByRole("button", { name: "Next", exact: true }).click();

  await host.getByText("I approve each person").click();
  await host.getByLabel(/Group rules/).fill("Non-marking shoes only");
  await host.getByRole("button", { name: "Next", exact: true }).click();
  await expect(host.getByText("You approve each request")).toBeVisible();
  await host.getByRole("button", { name: "Publish activity" }).click();

  await expect(host).toHaveURL(/\/activities\/[0-9a-f-]{36}$/);
  const activityUrl = new URL(host.url()).pathname;
  await expect(host.getByRole("heading", { name: title })).toBeVisible();
  await expect(host.getByText("Host tools")).toBeVisible();
  await expect(host.getByText("No requests waiting.")).toBeVisible();

  // ---- Discover finds it
  const guest = await signUp(browser, "Neha Singh", { next: "/discover" });
  await guest.goto(`/discover?q=${encodeURIComponent(title)}`);
  await expect(guest.getByRole("link", { name: title })).toBeVisible();
  await guest.getByRole("link", { name: title }).click();
  await expect(guest).toHaveURL(new RegExp(`${activityUrl}$`));
  await expect(guest.getByText("Shared with the group after you join")).toBeVisible(); // no meeting point for strangers

  // ---- Request to join
  await guest.getByRole("button", { name: "Request to Join" }).first().click();
  await guest.getByLabel(/Message to the host/).fill("I play every weekend!");
  await guest.getByRole("button", { name: "Send request" }).click();
  await expect(guest.getByRole("button", { name: "Request sent" }).first()).toBeVisible();

  // ---- Host approves
  await host.reload();
  await expect(host.getByText("“I play every weekend!”")).toBeVisible();
  await host.getByRole("button", { name: "Approve Neha S." }).click();
  await expect(host.getByText("No requests waiting.")).toBeVisible();
  await expect(host.getByText("2 of 4 joined")).toBeVisible();

  // ---- Member sees the group and meeting point
  await guest.reload();
  await expect(guest.getByText("Court 2 entrance").first()).toBeVisible();
  await guest.getByRole("link", { name: /You're going · Open group/ }).first().click();
  await expect(guest).toHaveURL(/\/groups\//);
  await expect(guest.getByRole("heading", { name: "Who's going (2/4)" })).toBeVisible();
  await expect(guest.getByText("Rahul Kumar")).toBeVisible();
  await guest.goto("/my-activities");
  await expect(guest.getByText(title)).toBeVisible();
  await expect(guest.getByText("Going", { exact: true })).toBeVisible();

  // ---- Leaves (with confirmation) and the spot frees up
  await guest.goto(activityUrl);
  await guest.getByRole("button", { name: "Leave this activity" }).first().click();
  await guest.getByRole("button", { name: "Leave", exact: true }).click();
  await expect(guest.getByRole("button", { name: "Request to Join" }).first()).toBeVisible();
  await expect(guest.getByText("1 of 4 joined")).toBeVisible();

  // ---- Strangers can't open the group
  await guest.goto(activityUrl.replace("/activities/", "/groups/"));
  await expect(guest.getByText("This page isn't here yet")).toBeVisible();
});

test("wizard works on a phone and keeps a draft", async ({ browser }) => {
  test.setTimeout(90_000);
  const host = await signUp(browser, "Ira Das", { verify: true, next: "/create-activity" });
  await host.getByLabel("Title").fill("Phone draft check");
  await host.getByLabel("Category").selectOption({ label: "Cycling" });
  await host.getByLabel("Description").fill("Checking that drafts survive a reload on small screens.");
  await host.getByRole("button", { name: "Next", exact: true }).click();
  await expect(host.getByRole("heading", { name: /Step 2 of 6/ })).toBeVisible();
  await host.waitForTimeout(900); // autosave debounce
  await host.reload();
  await expect(host.getByText(/We restored your draft/)).toBeVisible();
  await expect(host.getByRole("heading", { name: /Step 2 of 6/ })).toBeVisible();
  await host.getByRole("button", { name: "Start over" }).click();
  await expect(host.getByRole("heading", { name: /Step 1 of 6/ })).toBeVisible();
  await expect(host.getByLabel("Title")).toHaveValue("");
});

test("unverified users are asked to verify before hosting", async ({ browser }) => {
  const page = await signUp(browser, "Kabir Rao", { next: "/create-activity" });
  await expect(page.getByRole("heading", { name: "Verify your email to host" })).toBeVisible();
});
