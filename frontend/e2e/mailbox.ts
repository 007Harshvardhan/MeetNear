/** Reads emails the backend sent to Mailpit (docker compose, API on :8025). */
const MAILPIT = process.env.MAILPIT_URL ?? "http://localhost:8025";

interface MailSummary {
  ID: string;
  Subject: string;
}

export async function latestEmail(to: string, subjectIncludes: string, timeoutMs = 10_000): Promise<{ subject: string; text: string }> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const res = await fetch(`${MAILPIT}/api/v1/search?query=${encodeURIComponent(`to:${to}`)}`);
    const { messages } = (await res.json()) as { messages: MailSummary[] };
    const m = messages.find((x) => x.Subject.includes(subjectIncludes));
    if (m) {
      const full = (await (await fetch(`${MAILPIT}/api/v1/message/${m.ID}`)).json()) as { Text: string; Subject: string };
      return { subject: full.Subject, text: full.Text };
    }
    await new Promise((r) => setTimeout(r, 300));
  }
  throw new Error(`No email to ${to} containing "${subjectIncludes}"`);
}
