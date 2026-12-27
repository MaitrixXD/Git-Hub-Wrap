export const sampleRecap = {
  year: 2026,
  displayName: "Alex Morgan",
  username: "alexdev",
  contributions: "12,480",
  streak: "28 days",
  month: "October",
  language: "JavaScript",
  project: "portfolio-platform",
  personality: "The Consistent Coder",
  discovery: "You contributed on 64% of your weekends.",
  award: "The Builder",
} as const;

export const storySlides = [
  { slug: "welcome", kicker: "01 // THE OPENING", title: "Hey Alex, this was your year.", body: "A year of ideas, experiments, and all the little commits in between.", accent: "lime", visual: "2026" },
  { slug: "numbers", kicker: "02 // THE YEAR IN NUMBERS", title: "You showed up. A lot.", body: `${sampleRecap.contributions} contributions across the year. This is what momentum looked like for you.`, accent: "lime", visual: sampleRecap.contributions },
  { slug: "rhythm", kicker: "03 // YOUR CODING RHYTHM", title: "Consistency looks good on you.", body: `${sampleRecap.streak} of steady commits. ${sampleRecap.month} was your most active month in this sample recap.`, accent: "coral", visual: sampleRecap.streak },
  { slug: "languages", kicker: "04 // YOUR LANGUAGES", title: "Apparently, you speak fluent code.", body: `${sampleRecap.language} leads this sample repository language mix.`, accent: "lime", visual: sampleRecap.language },
  { slug: "personality", kicker: "05 // YOUR DEVELOPER PERSONALITY", title: "The Consistent Coder", body: "Your sample calendar shows a 28-day contribution streak, meeting the live rule of a 14-day streak or longer. This is a playful activity label, not a personality assessment.", accent: "violet", visual: "28 DAYS" },
  { slug: "project", kicker: "06 // YOUR BIGGEST PROJECT", title: "portfolio-platform", body: "The sample build that kept showing up across your year.", accent: "lime", visual: "</>" },
  { slug: "opensource", kicker: "07 // OPEN SOURCE", title: "You built more than your own projects.", body: "A look at the work you shared with other repositories and maintainers.", accent: "violet", visual: "↗" },
  { slug: "discovery", kicker: "08 // AN UNEXPECTED DISCOVERY", title: "64% of your weekends.", body: "In this sample story, weekends became a favorite time to contribute.", accent: "coral", visual: "64%" },
  { slug: "dna", kicker: "09 // YOUR CODING DNA", title: "This is your coding DNA.", body: "A visual fingerprint built from the sample story’s language mix, rhythm, and project activity.", accent: "lime", visual: "⌘" },
  { slug: "award", kicker: "10 // YOUR DEVELOPER AWARD", title: "The Builder", body: "Your year includes recorded contributions.", accent: "coral", visual: "✳" },
  { slug: "summary", kicker: "11 // YOUR YEAR IN ONE SENTENCE", title: "Curiosity turned into projects.", body: "2026 was the year you explored new ideas, built ambitious projects, and made consistency part of your story.", accent: "violet", visual: "“ ”" },
] as const;
