/**
 * Runs once when the Next.js server starts.
 *
 * On Render's free plan both the website and the API sleep after ~15 minutes without traffic. Waking the API
 * here means a visitor who wakes the website doesn't then wait a second time for the API; pinging it while the
 * website is up keeps the API from falling asleep underneath an awake website.
 */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs" || process.env.NODE_ENV !== "production") return;

  const backend = (process.env.BACKEND_URL ?? "").replace(/\/$/, "");
  if (!backend) return;

  const ping = () => {
    fetch(`${backend}/actuator/health`, { cache: "no-store", signal: AbortSignal.timeout(120_000) }).catch(() => {
      /* waking up or briefly unavailable; the next ping or a real request will retry */
    });
  };

  ping();
  setInterval(ping, 10 * 60 * 1000).unref();
}
