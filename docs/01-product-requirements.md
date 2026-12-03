# MeetNear — Product Requirements Document

> **Find your people. Make memories. Live more.**
> Status: v0.1 (foundation) · Owner: Product · Last updated: 2026-12-02

## 1. Problem

People across India regularly miss out on things they love — a cricket match, a weekend trek, a new café — because their friends are busy, live elsewhere, or don't share the interest. Existing options are fragmented: WhatsApp groups are closed and noisy, event platforms favour ticketed commercial events, and social networks optimise for scrolling rather than meeting.

## 2. Vision

MeetNear connects people through shared interests and real-world experiences. Anyone can find people nearby who want to do the same thing, at the same time, and meet safely in a public place.

**Mission:** nobody should miss an experience just because their friends are unavailable.

## 3. Target users

| Persona | Need | Example |
|---|---|---|
| **Host** — "Rahul, 24, Patna" | Fill missing spots for an activity he's already planning | Has 3 players for cricket, needs 3 more by 6 PM |
| **Joiner** — "Ananya, 27, Bangalore" | Find something to do with people who share her interest | New to the city, wants a weekend trek group |
| **Community organiser** — "Meera, 31, Delhi" | Run a recurring interest group | Weekly food-walk community |
| **Admin / moderator** | Keep the platform safe | Review reports, suspend abusive accounts |

Market: all of India — every state and UT, Tier 1–3 cities and small towns. Launch focus (marketing only, never hardcoded): Bangalore, Delhi, Mumbai, Hyderabad, Chennai, Kolkata, Pune, Patna, Jaipur, Lucknow, Ahmedabad, Chandigarh, Guwahati, Indore, Bhopal.

## 4. Goals and non-goals

**Goals (v1)**
1. A user can find a relevant nearby activity in under 60 seconds without signing up.
2. A host can publish an activity in under 3 minutes.
3. Joining is safe by default: verified profiles, public meeting points, visible safety info before joining.
4. Works well on low-end Android devices and slow 3G/4G connections.

**Non-goals (v1)**
- Dating features or 1:1 matching.
- Ticketing for large commercial events.
- Native mobile apps (architecture must be ready for them; API-first).
- Continuous background location tracking.

## 5. Scope — features by priority

### P0 — MVP
| Area | Requirement |
|---|---|
| Discovery | Browse/search activities by text, category, city/location, date, distance, price, open slots; sort; paginate; list + map views. Works without login and without GPS. |
| Activity detail | All activity info, host card, participants count, slots, fee, rules, cancellation policy, meeting point, map preview, safety notes, report option. |
| Join flow | "Join Now" (auto) or "Request to Join" (host approval). Capacity enforced server-side. Unauthenticated users go to login and return to intent. |
| Create activity | 6-step wizard with validation, draft saving, image upload, duplicate-submit protection. |
| Auth | Email+password registration/login, email verification, phone OTP verification, password reset, refresh tokens (httpOnly cookies), logout. |
| Profile | Name, photo, city, bio, interests, language; hosted/attended counts; verification badges; privacy controls. |
| Groups | Every activity has a group; members see group page and chat. |
| Safety | Report user/activity, block user, community guidelines, public meeting points only. |

### P1 — Growth
Communities (create/join/leave, member lists, recurring activities), real-time group chat (WebSocket) with images, read receipts and announcements, notification centre + push (FCM), reviews after activity, Hindi localisation, admin dashboard and moderation queue.

### P2 — Intelligence
Personalised recommendations, natural-language search ("badminton tomorrow evening in Patna"), AI description writer, suspicious-activity detection. All provided by a separate optional AI service; core discovery never depends on it.

### P3 — Monetisation
Paid activities via Razorpay (INR), host payouts, featured communities.

## 6. Key user flows

1. **Discover → Join:** Landing → search "cricket" + city → results → activity → Join → (login if needed, return) → joined / request pending → group chat.
2. **Host:** Dashboard → Create activity → 6 steps → Publish → activity page → manage requests.
3. **Community:** Communities → community page → Join → see upcoming activities.
4. **Safety:** Any profile/activity → Report → reason → submitted → admin reviews → action + audit log.

## 7. Trust & safety requirements

- Never show home addresses or phone numbers to other users.
- Meeting point is a public venue; exact meeting point details may be restricted to joined members for private activities.
- Approximate distance only (rounded, ≥ 0.1 km); user coordinates never returned by APIs.
- Location used only on explicit user action; no background tracking.
- Safety summary shown on every activity page before the join button.
- Block hides both users from each other's discovery, chat and profiles.

## 8. Data honesty rules

- No fabricated platform statistics on marketing pages.
- Demo content is visibly labelled "Demo" until the real backend is connected.
- Admin analytics show only real aggregated data (empty states when none).

## 9. Non-functional requirements

| Area | Target |
|---|---|
| Performance | LCP < 2.5 s on Moto G-class device over 4G; JS < 200 KB gz for landing |
| Accessibility | WCAG 2.2 AA; keyboard navigable; reduced-motion respected |
| Security | OWASP ASVS L2; BCrypt/Argon2 hashing; rate limits on auth; server-side authorisation everywhere |
| Availability | 99.5% for v1 |
| i18n | English + Hindi at launch; message catalogue architecture for more |
| Locale | INR (₹), Asia/Kolkata default, all timestamps stored in UTC |
| SEO | SSR public pages, sitemap, OG tags, JSON-LD `Event` for public activities |

## 10. Success metrics

- Activation: % of new users who join or host an activity within 7 days.
- Fill rate: % of activities reaching minimum participants.
- Repeat participation: % of users attending ≥ 2 activities in 30 days.
- Safety: reports per 1,000 activities; median report resolution time.

## 11. Open questions

- Payment provider confirmation (Razorpay proposed).
- Maps provider: Mapbox/MapLibre (proposed, cheaper at scale) vs Google Maps.
- SMS OTP provider (MSG91 / Twilio).
