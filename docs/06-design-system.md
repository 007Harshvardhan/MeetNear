# MeetNear — Design System

Personality: friendly, modern, trustworthy, youthful, social, energetic, welcoming. Premium through restraint: whitespace, crisp type, real photography, two brand colours used deliberately.

## Colour tokens

Defined as CSS variables in `frontend/styles/globals.css` and exposed to Tailwind via `@theme`.

| Token | Light | Dark | Use |
|---|---|---|---|
| `--primary` | `#635BFF` | `#7C75FF` | primary CTAs, links, focus ring |
| `--primary-foreground` | `#FFFFFF` | `#FFFFFF` | |
| `--secondary` | `#14B8A6` | `#2DD4BF` | accents, "spots available", map pins |
| `--background` | `#F8FAFC` | `#0B1120` | page |
| `--surface` (card) | `#FFFFFF` | `#111827` | cards, popovers |
| `--foreground` | `#111827` | `#F1F5F9` | headings, body |
| `--muted-foreground` | `#64748B` | `#94A3B8` | secondary text |
| `--border` | `#E2E8F0` | `#1F2937` | |
| `--success` | `#16A34A` | `#22C55E` | |
| `--warning` | `#F59E0B` | `#FBBF24` | |
| `--destructive` | `#EF4444` | `#F87171` | |

Rules: one primary CTA per view; teal is an accent, never a second CTA colour; gradients only as very soft background washes (≤ 2 stops, low opacity). Contrast ≥ 4.5:1 for text.

## Typography

- **Headings:** Plus Jakarta Sans 600/700/800, tight tracking (`-0.02em`).
- **Body/UI:** Inter 400/500/600.
- Loaded via `next/font/google` (self-hosted, `display: swap`, subset `latin` + `latin-ext`). Hindi falls back to system Devanagari (Noto Sans Devanagari added with i18n).

| Style | Size / line-height | Weight |
|---|---|---|
| Display | 48–72 px / 1.05 (clamp) | 800 |
| H1 | 36–48 / 1.1 | 700 |
| H2 | 28–36 / 1.15 | 700 |
| H3 | 20–24 / 1.3 | 600 |
| Body L | 18 / 1.6 | 400 |
| Body | 16 / 1.6 | 400 |
| Small | 14 / 1.5 | 500 |
| Caption | 12 / 1.4 | 500 |

## Spacing, radius, elevation

- 4 px base grid. Section padding `py-20 md:py-28`. Container `max-w-7xl px-4 sm:px-6 lg:px-8`.
- Radius: `sm 8px` (inputs, badges), `md 12px` (buttons), `lg 16px` (cards), `xl 24px` (hero media, modals), `full` (avatars, pills).
- Shadows: `shadow-card` (`0 1px 2px rgb(15 23 42/.04), 0 4px 16px rgb(15 23 42/.06)`), `shadow-card-hover` (lift + `0 12px 32px rgb(15 23 42/.10)`), `shadow-pop` for popovers. Dark mode uses borders instead of heavier shadows.

## Motion

- Durations 150 ms (hover), 250 ms (enter), 400 ms (page sections). Easing `cubic-bezier(.2,.8,.2,1)`.
- Card hover: `translateY(-2px)` + shadow change + image `scale(1.03)`.
- Section reveals: fade + 12 px rise, once. All disabled under `prefers-reduced-motion`.

## Components (core)

Button (primary / secondary / outline / ghost / link; sm / md / lg / icon), Input, Textarea, Select, Checkbox, Switch, Badge (default / outline / demo / success / warning), Avatar + AvatarStack, Card, Skeleton, Dialog, Sheet (mobile nav, filters), Tabs, Tooltip, DropdownMenu, Toast, EmptyState, ErrorState, Stepper, Pagination.

Domain: ActivityCard, ActivityCardSkeleton, CategoryCard, CommunityCard, CityCard, HostChip, SlotsMeter, PriceTag, DistanceTag, DemoBadge, SafetyNotice, SearchBar (activity + location).

## Imagery

- Real, warm, human-centred photography of Indian people doing things together; outdoor daylight preferred.
- 16:10 card images, 4:5 category tiles, rounded `lg`. Always `next/image` with `sizes` and blur placeholders.
- Demo phase uses Unsplash images (licence permits use) served via `next/image` remote patterns.

## States

- **Loading:** skeletons matching final layout (no spinners for content).
- **Empty:** illustration-free icon in a soft tinted circle + one sentence + one action.
- **Error:** plain-language message, retry button, never raw stack traces.
- **Demo:** small outlined `Demo` badge on any card/data rendered from mock services.

## Accessibility

Visible 2 px focus ring in `--primary` with offset; hit targets ≥ 44 px on touch; semantic landmarks; form errors linked via `aria-describedby`; icons labelled or `aria-hidden`.
