import { expect, type Browser, type Page } from "@playwright/test";
import { randomBytes } from "node:crypto";
import { deflateSync, crc32 } from "node:zlib";
import { latestEmail } from "./mailbox";

export const uniqueEmail = (tag: string) => `e2e-${tag}-${Date.now()}-${randomBytes(3).toString("hex")}@example.test`;
export const testPassword = () => `Trail${randomBytes(4).toString("hex")}9`;

/** Signs up through the UI; optionally verifies the email via Mailpit. Returns a page signed in as that user. */
export async function signUp(browser: Browser, name: string, opts: { verify?: boolean; next?: string } = {}): Promise<Page> {
  const context = await browser.newContext();
  const page = await context.newPage();
  const email = uniqueEmail(name.split(" ")[0]!.toLowerCase());
  const password = testPassword();
  await page.goto(`/register?next=${encodeURIComponent(opts.next ?? "/dashboard")}`);
  await page.getByLabel("Full name").fill(name);
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByLabel("Confirm password").fill(password);
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/verify-email/);
  if (opts.verify) {
    const { subject } = await latestEmail(email, "verification code");
    await page.getByLabel("Verification code").fill(subject.match(/\d{6}/)![0]);
    await page.getByRole("button", { name: "Verify email" }).click();
  } else {
    await page.getByRole("button", { name: "Do this later" }).click();
  }
  await expect(page).not.toHaveURL(/\/verify-email/);
  return page;
}

/** A valid solid-colour PNG (the server decodes uploads, so it must be a real image ≥ 200×120). */
export function pngBuffer(width = 640, height = 360): Buffer {
  const chunk = (type: string, data: Buffer) => {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length);
    const td = Buffer.concat([Buffer.from(type, "ascii"), data]);
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(crc32(td) >>> 0);
    return Buffer.concat([len, td, crc]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // RGB
  const row = Buffer.alloc(1 + width * 3);
  for (let x = 0; x < width; x++) row.set([0x63, 0x5b, 0xff], 1 + x * 3);
  const raw = Buffer.concat(Array.from({ length: height }, () => row));
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw)),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

/** YYYY-MM-DD in IST, `days` from now. */
export function istDate(days: number): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date(Date.now() + days * 86_400_000));
}
