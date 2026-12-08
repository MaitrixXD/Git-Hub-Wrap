PRODUCT REQUIREMENTS DOCUMENT (PRD)

CodeWrapped

Your year in code. Your story in commits.

Product Type: Web Application / SaaS
Category: Developer Tools / GitHub Analytics / Personal Recap
Document Version: 1.0
Status: Product Specification – Ready for Development
Working Product Name: CodeWrapped
Default Recap: 2026 Developer Year in Review

1. Product Overview

1.1 Product Vision

CodeWrapped is a personalized year-end developer recap platform inspired by Spotify Wrapped, YouTube Music Recap, and Apple Music Replay.

Users enter their GitHub profile URL, connect their GitHub account, and automatically receive a beautifully designed, interactive recap of their coding year.

The application analyzes GitHub activity, contributions, repositories, programming languages, collaboration patterns, and development habits to generate a personalized storytelling experience.

Instead of presenting statistics in a conventional dashboard, CodeWrapped presents them as a sequence of engaging, visually rich storytelling slides.

The end goal: Make developers feel proud of their progress, discover interesting patterns in their coding habits, and share their achievements with friends and the developer community.

1.2 Core Concept

Input:

GitHub Profile URL

GitHub OAuth authorization for the full recap

Output:

Personalized yearly developer recap

Coding statistics and achievements

Developer personality

Repository highlights

Interactive storytelling slides

Downloadable and shareable recap cards

Example:

https://github.com/username

The application automatically fetches available GitHub data, calculates statistics, identifies patterns, and generates the recap.

1.3 Target Audience

Software developers

Engineering students

Open-source contributors

Freelancers

GitHub enthusiasts

Coding beginners

Professional developers

2. Product Objectives

Generate an automated developer recap using GitHub data.

Convert raw GitHub statistics into an engaging storytelling experience.

Help users understand their yearly development activity.

Recognize developer achievements and milestones.

Encourage users to share their recap on social media.

Create a memorable, personalized year-end experience.

Core Product Principle

Story first. Statistics second.

The application should never look like a traditional analytics dashboard.

Each statistic should have a visual presentation, meaningful context, and a short narrative.

3. Complete Feature Specification

The following features form the complete product feature catalogue.

Chapter 1: The Opening – Your Year Begins

Feature 1: Welcome to Your Coding Year

Create a personalized opening slide.

Display:

Welcome message: "Welcome to your 2026 coding year."

GitHub username

GitHub profile picture

GitHub display name

Selected recap year

Animated background elements

Example:

"Hey Alex! Ready to see what your coding year looked like?"

The opening should create anticipation before revealing the statistics.

Feature 2: Your Year in Numbers

Display the user's overall coding activity.

Metrics:

Total GitHub contributions

Total commits

Pull requests opened

Issues opened

Pull request reviews

Repositories contributed to

Use animated counters and visually prominent numbers.

Avoid presenting all metrics as small dashboard widgets.

Chapter 2: Your Coding Journey

Feature 3: Your Longest Coding Streak

Identify the longest consecutive sequence of days on which the user made GitHub contributions.

Display:

Longest streak

Start date

End date

A celebratory visual

Example:

"14 days. That's how long you kept the momentum going."

Feature 4: Your Most Active Month

Identify the month with the highest number of GitHub contributions.

Display:

Month name

Contribution count

Comparison with the user's average monthly activity

Example:

"October was your month. You were unstoppable."

Feature 5: Your Peak Coding Day

Identify the single day with the highest contribution count.

Display:

Date

Number of contributions

Weekday

Short personalized narrative

Feature 6: Your Coding Hours / Most Active Time

Identify the time of day when the user most frequently made commits.

Possible classifications:

Early Bird: 5 AM – 9 AM

Daytime Developer: 9 AM – 5 PM

Evening Builder: 5 PM – 10 PM

Night Owl: 10 PM – 5 AM

Display:

Most active time window

Activity distribution across time periods

A fun classification

Important: Present this as commit activity timing, not actual hours spent coding. GitHub timestamps cannot establish how long someone worked.

Feature 7: Your GitHub Heatmap

Display the contribution calendar for the selected year.

Requirements:

Animated contribution heatmap

Highlight high-activity days

Distinguish inactive days

Hover interaction to reveal date and contribution count

Full-year calendar layout

Make the heatmap visually engaging, not a plain copy of GitHub's contribution graph.

Chapter 3: Your Developer Identity

Feature 8: Your Top Programming Languages

Identify the user's most prominent programming languages.

Display:

Top five languages

Language distribution

Language icons

Percentage representation

Most prominent language

Use a visually attractive composition rather than a conventional pie chart.

Important: The initial implementation should use GitHub repository language statistics. Label them as repository language distribution, not an exact measurement of the user's code written during that year.

Feature 9: Your Programming Language Personality

Generate a fun personality based on the user's language preferences.

Examples:

The JavaScript Enthusiast

The Python Explorer

The Full-Stack Adventurer

The Systems Thinker

The Polyglot Developer

The classification should be based on transparent rules derived from the language data.

Feature 10: Your Developer Personality

Generate a developer identity based on coding activity patterns.

Possible personalities:

Personality

Description

The Night Owl

Most active during late hours

The Consistent Coder

Maintains frequent activity

The Builder

Focuses heavily on repositories

The Explorer

Experiments with multiple technologies

The Open Source Hero

Contributes frequently to external repositories

The Weekend Warrior

Concentrates activity on weekends

The Sprint Developer

Has concentrated bursts of activity

Personality assignment should be rule-based and explainable, not a psychological assessment.

Feature 11: Your Coding DNA

Create a unique visual identity based on:

Programming language distribution

Contribution frequency

Repository activity

Collaboration activity

Coding time patterns

Present it as a unique graphical fingerprint that represents the user's developer identity.

Chapter 4: Your Projects and Achievements

Feature 12: Your Biggest Project

Identify the repository with the highest user-authored activity during the selected year.

Display:

Repository name

Repository description

Programming languages

Commits made by the user

Stars and forks at generation time

Repository link

Repository image or icon

Example:

"This project kept you busy. Meet your biggest build of 2026."

Avoid selecting a repository only because it has the most stars.

Feature 13: Your Repository Achievements

Display repository-related milestones.

Possible achievements:

First repository created during the year

Number of new repositories

Most active repository

Most starred repository

Most forked repository

Number of repositories contributed to

Repository milestones and releases, when available

Clearly distinguish year-specific achievements from current repository totals.

Feature 14: Your Most Starred Project

Identify the repository with the highest current star count among the user's repositories.

Display:

Repository name

Current star count

Fork count

Repository description

This is a snapshot at recap generation time. Do not label current stars as stars received during the selected year unless historical snapshots exist.

Feature 15: Your Open Source Impact

Highlight the user's involvement in external repositories.

Display:

External repositories contributed to

Pull requests opened

Pull requests merged

Contributions to repositories not owned by the user

Notable public contributions

Make the experience celebratory.

Chapter 5: Your Developer Community

Feature 16: Your Collaboration Story

Reveal how the user collaborated with others.

Display:

Pull requests opened

Pull requests merged

Pull request reviews

Issues opened

Public repositories collaborated on

Other public contributor information when available

Example:

"Code is better together. This year, you collaborated across 12 repositories."

Feature 17: Your Open Source Journey

Show the user's journey outside their own repositories.

Highlight:

External organizations contributed to

External repositories contributed to

Notable contributions

Merged pull requests

Show repository cards with links where information is publicly available.

Chapter 6: Unexpected Discoveries

Feature 18: Developer Comparison

Allow users to compare their activity with developer benchmarks.

Possible comparisons:

Contribution activity

Repository count

Language diversity

Pull request activity

Contribution consistency

Initially, prioritize comparisons against the user's own previous year.

Later, introduce anonymous community benchmarks using opt-in, aggregated data.

Do not display unsupported percentile rankings.

Feature 19: First Commit vs. Last Commit

Display the user's first and last commit in the selected year.

Show:

First commit date

First repository

Last commit date

Last repository

Commit messages where public

Present these as the opening and closing moments of their coding journey.

Feature 20: Unexpected Discovery

Automatically identify an interesting pattern from the user's actual statistics.

Examples:

"You contributed more on weekends than weekdays."

"Python appeared in most of your active repositories."

"You created three repositories in one month."

"You had your most productive month after a quiet start."

Every observation must be calculated from actual data.

Chapter 7: The Finale – Your Year in Review

Feature 21: Your Developer Award

Assign the user a personalized award based on their statistics.

Examples:

Consistency Champion

Open Source Explorer

Repository Architect

Night Owl Developer

Language Collector

The Weekend Warrior

Display:

Award title

Award illustration or badge

Short description explaining why they earned it

Feature 22: Your Year in One Sentence

Generate a personalized sentence summarizing the user's coding year.

Example:

"2026 was the year you explored new technologies, built ambitious projects, and turned consistency into your greatest strength."

The sentence should use calculated data as input. Never invent achievements.

An LLM can optionally improve the writing, but the underlying facts must come from the analytics engine.

Feature 23: Final CodeWrapped Card

Generate an attractive shareable summary card.

Include:

GitHub username and avatar

Selected year

Total contributions

Longest coding streak

Top programming language

Biggest project

Developer personality

Developer award

Actions:

Download as PNG

Copy shareable link

Share using native device sharing where supported

View complete recap again

Feature 24: Shareable Story Slides

Allow users to share individual recap slides or the entire recap.

Each slide should be independently downloadable as an image.

Supported outputs:

Individual slide PNG

Final recap card PNG

Full recap as a shareable link

4. User Journey

The user experience should be straightforward and require minimal effort.

Step 1: Landing Page

User visits CodeWrapped.

They see:
"Your year in code. Your story in commits."

The main action is entering their GitHub profile URL.

Step 2: Enter GitHub Profile

Input:

https://github.com/username

The application validates the URL and extracts the GitHub username.

Step 3: Connect GitHub

Display the detected username and avatar.

Offer a clear GitHub authorization step to retrieve the contribution information required for a complete recap.

Explain the permissions before redirecting the user.

Step 4: Generate Recap

The application:

Fetches the GitHub profile.

Retrieves contribution data.

Retrieves repository information.

Calculates activity statistics.

Identifies interesting patterns.

Assigns developer personalities and awards.

Generates the story content.

Creates the recap.

Step 5: Explore the Story

Display full-screen, interactive storytelling slides.

Users navigate using:

Next

Previous

Keyboard arrow keys

Swipe gestures

Skip recap

Step 6: Share the Recap

At the end, display the final CodeWrapped card.

Users can download or share it.

5. Functional Requirements

ID

Requirement

Priority

FR-01

Accept and validate GitHub profile URLs

P0

FR-02

Authenticate using GitHub OAuth

P0

FR-03

Fetch GitHub contribution data

P0

FR-04

Retrieve repository information

P0

FR-05

Calculate contribution statistics

P0

FR-06

Calculate longest contribution streak

P0

FR-07

Identify active months and peak days

P0

FR-08

Identify top programming languages

P0

FR-09

Generate developer personalities

P0

FR-10

Identify biggest and most starred projects

P0

FR-11

Generate repository achievements

P0

FR-12

Generate collaboration statistics

P0

FR-13

Render interactive recap slides

P0

FR-14

Generate final shareable card

P0

FR-15

Download recap images

P0

FR-16

Generate personalized year summary

P1

FR-17

Generate unexpected discoveries

P1

FR-18

Compare current and previous years

P1

FR-19

Generate coding DNA visualization

P1

FR-20

Anonymous community comparisons

P2

FR-21

Export all recap slides

P1

FR-22

Regenerate recap using refreshed data

P1

P0 = Essential first release
P1 = Subsequent enhancement
P2 = Advanced feature

6. GitHub Integration and Data Collection

6.1 Integration

Use GitHub's official APIs.

Recommended approach:

GitHub GraphQL API for contribution collections and contribution calendars.

GitHub REST API for user profiles, repositories, languages, stars, and repository metadata.

GitHub OAuth or a GitHub App user authorization flow.

The GitHub profile URL should be the user's primary input, but OAuth authorization is required for a reliable, complete contribution recap.

6.2 Data to Fetch

Category

Data

User Profile

Username, avatar, name, profile URL

Contributions

Total contributions and daily contribution counts

Commits

Total commit contributions and repository-level activity

Pull Requests

Opened and merged pull requests

Issues

Issues opened

Reviews

Pull request reviews

Repositories

Name, description, creation date, stars, forks

Languages

Repository language distribution

Collaboration

External repositories and public collaboration activity

Timestamps

Commit dates and activity patterns

6.3 Calculation Rules

These rules are essential to keeping the recap accurate.

Total contributions: Use GitHub's contribution calendar for the selected period. Show individual commit, issue, pull request, and review counts separately. Do not simply add these numbers to the calendar total because the categories may overlap in GitHub's contribution rules.

Longest streak: Find the longest sequence of consecutive calendar dates with at least one contribution.

Most active month: Aggregate daily contribution counts by month.

Peak day: Find the date with the highest contribution count.

Most active time: Group available commit timestamps into time windows, with timezone conversion.

Top languages: Aggregate the language byte statistics of eligible repositories. Clearly label the scope and limitations.

Biggest project: Find the user's repository with the greatest measured contribution activity during the selected year.

Most starred project: Compare current star counts at generation time.

Open-source impact: Identify contributions to repositories not owned by the user.

Unexpected discovery: Generate patterns only from metrics that have been calculated and validated.

6.4 Important Data Limitations

GitHub's contribution definitions determine what qualifies as a contribution.

Private contribution totals require the appropriate authorization.

Public events are not a complete annual activity history.

Repository language statistics do not necessarily reflect code written during the selected year.

GitHub stars represent a current snapshot unless historical snapshots are available.

Commit timestamps are not proof of actual coding hours.

Some achievements may not be available for every user.

The interface must gracefully hide unsupported statistics instead of displaying invented or misleading values.

7. Recommended Technical Architecture

The architecture should remain modular and simple enough for an MVP.

7.1 Suggested Technology Stack

Layer

Recommended Technology

Frontend

React + TypeScript

UI Styling

Tailwind CSS

Component Library

shadcn/ui

Animation

Framer Motion

Charts

Recharts

Backend

Node.js + Express or Next.js API routes

GitHub Integration

GitHub GraphQL API + REST API

Authentication

GitHub OAuth / GitHub App

Database

PostgreSQL

Caching

Redis (optional initially)

Image Export

html-to-image or equivalent

Deployment

Vercel + managed PostgreSQL

This is a suggested stack, not a mandatory restriction.

7.2 Architecture Overview

User Interface
↓
GitHub Profile URL Validation
↓
GitHub OAuth Authorization
↓
Backend API
↓
GitHub Data Collection Service
↓
Data Normalization and Processing
↓
Statistics Calculation Engine
↓
Personality and Achievement Engine
↓
Story Generation Engine
↓
Recap Data API
↓
Interactive Storytelling UI
↓
Shareable Image Generation

7.3 Backend Modules

1. GitHub Integration Service

Responsible for:

OAuth authorization

API authentication

Profile retrieval

Repository retrieval

Contribution retrieval

API pagination and error handling

2. Data Processing Service

Responsible for:

Normalizing GitHub data

Deduplicating records where required

Filtering activity by selected year

Aggregating repository statistics

Handling missing data

3. Analytics Engine

Responsible for:

Total contributions

Contribution streaks

Monthly activity

Peak days

Language distribution

Repository rankings

Collaboration metrics

4. Personality Engine

Responsible for:

Developer classification

Language personality

Developer awards

Coding DNA

Unexpected discoveries

5. Story Generation Engine

Responsible for:

Selecting storytelling slides

Generating narrative text

Building slide-specific data

Preparing the final recap

6. Sharing Service

Responsible for:

Creating shareable recap URLs

Generating PNG images

Downloading final cards

Managing share visibility and revocation

7.4 Suggested Database Structure

users

id

github_id

github_username

avatar_url

created_at

github_connections

id

user_id

encrypted_access_token

granted_scopes

connected_at

recap_runs

id

user_id

year

generated_at

status

data_coverage

recap_metrics

id

recap_id

total_contributions

total_commits

total_issues

total_pull_requests

total_reviews

longest_streak

most_active_month

peak_day

top_languages

biggest_repository

recap_stories

id

recap_id

slide_type

slide_content

slide_order

share_links

id

recap_id

public_token

visibility

expires_at

revoked_at

Do not store private source code or unnecessary repository content.

8. Authentication and Privacy

GitHub authorization must follow least-privilege principles.

Requirements:

Never ask users to paste personal access tokens.

Keep OAuth access tokens on the server.

Encrypt stored tokens.

Do not expose tokens in frontend responses.

Request only the permissions required for the recap.

Do not request write access to repositories.

Do not access private repository names or code in the MVP.

Allow users to disconnect GitHub.

Provide deletion of stored profile and recap data.

Explain which data is public and which comes from authorized access.

Private contribution counts should be optional and clearly explained.

Shareable recaps should be private by default until the user explicitly creates a share link.

The user must be able to revoke a share link.

9. Recap Story Structure

The complete recap should feel like a continuous narrative.

Recommended sequence:

Slide

Story Moment

01

Welcome to your coding year

02

Your year in numbers

03

Your GitHub contribution heatmap

04

Your longest coding streak

05

Your most active month and peak day

06

Your most active time

07

Your top programming languages

08

Your programming language personality

09

Your developer personality and Coding DNA

10

Meet your biggest project

11

Your repository achievements and most starred project

12

Your open-source impact

13

Your collaboration story

14

First commit vs. last commit

15

An unexpected discovery

16

Your developer comparison

17

Your developer award

18

Your year in one sentence

19

Your final CodeWrapped card

Not every user needs all 19 slides. Slides should be conditionally displayed based on data availability.

The default recap should prioritize around 10–12 major moments, while keeping additional insights accessible.

10. UI/UX Requirements

10.1 Design Philosophy

The visual experience should be:

Modern

Premium

Bold

Playful

Developer-oriented

Story-driven

Highly shareable

Avoid:

Conventional analytics dashboards

Excessive cards and tables

Generic AI-generated gradients

Dense charts

Small typography

Excessive decorative elements

Unnecessary sidebars

10.2 Design Direction

Recommended visual style:

Theme: Modern editorial + futuristic developer aesthetic.

Suggested palette:

Midnight Navy: #0B1020

Deep Charcoal: #151A2D

Electric Lime: #C6FF4A

Soft Violet: #9274FF

Cyan: #55DDF2

White: #FFFFFF

Muted Gray: #A3A9B8

Use gradients selectively.

Typography:

Headings: Space Grotesk

Body: Inter

Statistics: Space Grotesk or a clean monospace font

Visual elements:

Large numbers

Dynamic typography

Abstract code-inspired graphics

Repository icons

Contribution heatmaps

Animated counters

Distinct slide compositions

10.3 Main Application Screens

Landing Page

GitHub Profile Input

GitHub Authorization

Generating Recap / Loading Experience

Interactive Storytelling Experience

Individual Story Slides

Final Shareable Card

Shared Recap View

Error and Empty States

10.4 Interaction Requirements

Full-screen storytelling experience.

Smooth slide transitions.

Keyboard navigation.

Mobile swipe gestures.

Story progress indicator.

Previous and next controls.

Skip and replay controls.

Reduced-motion accessibility option.

Responsive layouts.

Downloadable recap images.

11. Non-Functional Requirements

Performance

Target recap generation within 15 seconds for typical profiles.

Use caching for repeat requests.

Handle large repositories efficiently.

Avoid unnecessary parallel GitHub API requests.

Reliability

Handle invalid GitHub URLs.

Handle deleted or suspended accounts.

Handle empty contribution histories.

Handle API rate limits.

Handle partial data availability.

Retry transient failures with backoff.

Security

Secure OAuth implementation.

Server-side token storage.

Input validation.

Rate limiting on application endpoints.

Protection against unauthorized recap access.

Accessibility

Keyboard navigation.

Sufficient contrast.

Screen-reader-friendly labels.

Reduced-motion support.

Responsiveness

Desktop, tablet, and mobile.

Mobile-first sharing experience.

12. Error and Edge Cases

Scenario

Expected Behaviour

Invalid GitHub URL

Show inline validation

GitHub user not found

Show profile not found screen

Empty contribution year

Show a friendly low-activity recap

Private contributions unavailable

Show public-only data explanation

No repositories

Hide repository-specific slides

No programming languages

Hide language personality slide

API rate limit exceeded

Show retry state and respect reset information

GitHub authorization cancelled

Return to connection screen

Missing metrics

Omit the affected slide

Current year incomplete

Label recap as "2026 so far"

Share link revoked

Display unavailable recap page

13. Product Analytics and Success Metrics

Track product-level usage without collecting unnecessary personal data.

Key metrics:

Number of recap generations

Successful generation percentage

Average generation time

Number of completed recaps

Share card downloads

Share link creation

Share link visits

Recap completion rate

Slide drop-off rate

North Star Metric: Number of completed developer recaps shared by users.

14. Development Roadmap

Phase 1 – MVP

Build the fundamental product.

Landing page

GitHub URL validation

GitHub OAuth

GitHub data collection

Statistics engine

Contribution heatmap

Streak calculations

Programming language analysis

Repository highlights

Developer personality

Interactive storytelling slides

Final shareable card

Phase 2 – Experience Enhancement

Coding DNA

Unexpected discoveries

First vs. last commit

More developer awards

Individual story downloads

AI-assisted year summary

Previous-year comparisons

Advanced animations

Phase 3 – Community Features

Opt-in community benchmarks

Developer comparisons

Public recap discovery, if users explicitly opt in

Social sharing integrations

Additional recap themes

More advanced analytics

15. Acceptance Criteria

The first release is considered complete when:

A user can enter a valid GitHub profile URL.

The application identifies the correct GitHub account.

The user can authorize the application through GitHub.

The backend retrieves the required contribution and repository data.

Metrics are calculated using documented and consistent rules.

Missing data does not result in fabricated statistics.

The application generates a personalized story.

Users can navigate through all available slides.

The interface works across desktop and mobile.

The final recap card can be downloaded.

Users can generate and revoke share links.

OAuth tokens are protected and users can disconnect their accounts.
## Technical specification

| Layer | Technology |
|---|---|
| Frontend | React + TypeScript |
| Styling | Tailwind CSS |
| UI components | shadcn/ui |
| Animations | Framer Motion |
| Backend | Next.js API routes |
| GitHub Integration | GraphQL API + REST API |
| Authentication | GitHub App user authorization |
| Database | Supabase (optional for initial MVP) |
| Deployment | Vercel |
