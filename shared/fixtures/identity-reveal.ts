import type { IdentityReveal } from "@/shared/types/identity-reveal";

export const sampleIdentityReveal: IdentityReveal = {
  year: 2026,
  features: [
    { category: "developer", title: "The Consistent Coder", description: "Your available contribution calendar includes a two-week or longer run of activity.", stats: [{ label: "Active days", value: "142" }, { label: "Longest streak", value: "25 days" }] },
    { category: "timing", title: "Night Owl", description: "Your most frequent observed commit window in UTC.", stats: [{ label: "Dominant window", value: "22:00–04:59" }, { label: "Commit share", value: "62%" }, { label: "Observed commits", value: "620" }] },
    { category: "language", title: "The TypeScript Enthusiast", description: "TypeScript has the largest byte count in the included repository language data.", stats: [{ label: "Leading language", value: "TypeScript" }, { label: "Byte share", value: "68%" }, { label: "Language bytes", value: "3,296,000" }] },
  ],
  days: Array.from({ length: 350 }, (_,i) => {
    const date = new Date(Date.UTC(2026,0,i+1));
    return { date: date.toISOString().slice(0,10), weekday: date.getUTCDay(), count: i>=100 && i<125 ? 8+i%12 : (i*11+Math.floor(i/7))%13 };
  }),
  buckets: [
    { id: "early_bird", label: "Early Bird (05:00–08:59)", count: 80, share: .08 },
    { id: "daytime", label: "Daytime Developer (09:00–16:59)", count: 160, share: .16 },
    { id: "evening", label: "Evening Builder (17:00–21:59)", count: 140, share: .14 },
    { id: "night_owl", label: "Night Owl (22:00–04:59)", count: 620, share: .62 },
  ],
  languages: [{ name: "TypeScript", bytes: 3296000, share: .68 }, { name: "Rust", bytes: 925000, share: .19 }, { name: "Python", bytes: 598000, share: .13 }],
};
