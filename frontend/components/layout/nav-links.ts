export const mainNav = [
  { href: "/discover", label: "Explore" },
  { href: "/activities", label: "Activities" },
  { href: "/communities", label: "Communities" },
  { href: "/how-it-works", label: "How it works" },
  { href: "/about", label: "About" },
] as const;

export const footerNav = {
  Product: [
    { href: "/discover", label: "Discover activities" },
    { href: "/communities", label: "Communities" },
    { href: "/cities", label: "Cities" },
    { href: "/how-it-works", label: "How it works" },
  ],
  Company: [
    { href: "/about", label: "About" },
    { href: "/contact", label: "Contact" },
    { href: "/contact?topic=help", label: "Help" },
  ],
  Trust: [
    { href: "/safety", label: "Safety" },
    { href: "/privacy", label: "Privacy" },
    { href: "/terms", label: "Terms" },
  ],
} as const;
