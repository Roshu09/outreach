# Startup Outreach

A cold-email tool for Indian startups. Upload your CV, see founders ranked by how well they fit you, read a short profile of each, get an editable personalised email, test it on yourself, and track every outreach in one place.

Built for the Proofr Founding Full-Stack Tech Internship take-home.

- Live tool: https://outreach-eight-dusky.vercel.app/
- Backend health: open `/api/health` on the Render URL. It reports `api`, `database`, and whether the AI is switched on (`ai: true` or `false`).
- Methodology doc: linked in the submission form.

The free backend sleeps after 15 minutes without traffic, so the first request after a gap can take about a minute.

## What it does

| Brief requirement | Where to see it |
| --- | --- |
| CV or profile turned into extracted facts | **My Profile**: upload a PDF or write a few lines. Name, location, education, companies, skills, interests, projects and links are extracted, shown, and editable. |
| Ranked list of people with reasons | **Matches**: 31 founders at 18 startups, each with a score out of 100 and plain-language reasons. |
| Profile view per person | Click any founder in **Matches**: role, background (with source link), company, why work there, sector, city, email and how sure we are about it. |
| Personalised email, reviewed, edited, test-sent to yourself only | **Drafts**: edit subject and body, then "Open in Gmail" with your own address as the recipient. The app never sends to a founder. |
| Outreach tracker | **Tracker**: Draft, Test sent, Replied, No reply, with a note per entry. **Overview** shows the pipeline. |
| Own database of Indian startups and founders | 18 startups, 31 founders, compiled by hand from public sources. Every startup has source links. |
| Founder-email method with verification and cost | Described below and in the methodology doc. |

## Run it locally (Node 22.12 or newer)

You need a free MongoDB Atlas cluster. Create a database user, allow your IP in Network Access, and copy the connection string.

Terminal 1, the API:

```
cd server
cp .env.example .env      # then fill in MONGODB_URI
npm install
npm run seed              # loads the startups, founders and backgrounds
npm run dev
```

Terminal 2, the app:

```
cd client
cp .env.example .env      # VITE_API_URL=http://localhost:5000
npm install
npm run dev
```

Open http://localhost:5173.

Optional, to look for public founder emails and refresh the guesses:

```
cd server
npm run emails
```

### Environment variables

Server (`server/.env`, never committed):

| Name | Purpose |
| --- | --- |
| `MONGODB_URI` | MongoDB Atlas connection string |
| `CLIENT_URL` | Frontend origin allowed by CORS |
| `GROQ_API_KEY` | Optional. Without it the app still works, using keyword extraction and a template email. |
| `GROQ_MODEL` | Defaults to `openai/gpt-oss-20b` |
| `PORT` | Defaults to 5000 |

Client (`client/.env`): `VITE_API_URL`, the API address.

No key is needed to run or review the app. The only secrets are the database string and the optional Groq key, and both stay out of the repo: `.env` files are git-ignored and only the `.env.example` files are committed.

## How it works

### Data
Startups and founders live in `server/src/data/*.json` and are loaded into MongoDB by `npm run seed`. Running it again is safe: it updates by name and removes entries you deleted. Founder background lines live in `founder-background.json`, each with the page that states it. A founder with nothing confirmable has no background rather than a guess.

Selection: India-linked product companies that a full-stack or DevOps student could realistically work at, spread over six sectors (DevOps, developer tools, AI infrastructure, cloud platform, AI SaaS, SaaS). Each entry cites at least one source.

### Founder emails
Run with `npm run emails` (about four minutes for all 31 founders). Every result carries a confidence label and, where there is one, the page it came from.
1. Read `robots.txt` for each company site and skip anything it disallows.
2. Read up to ten public pages (home, about, team, company, contact, careers, plus team, leadership or press pages named in the sitemap), pausing 0.4 seconds between requests. Collect addresses on the company's own domain and the LinkedIn and X links the company publishes.
3. If an address clearly belongs to a founder (first, first.last, firstlast, flast, f.last, first_last, firstl or last), store it as **public** with its source page.
4. A published founder address reveals the company's format. Apply it to the other founders there and label them **inferred**, naming the address it was copied from.
5. Where a company shows nothing, rank the formats by how often they appear across all companies, then by common startup defaults. Store the top three and show the best, labelled **guessed**, after an MX lookup confirms the domain accepts mail. No mail servers means **unknown**.
6. Attach a LinkedIn or X link to a founder only if the handle contains both their first and last name.

Result on the current database (31 founders): 1 public, 1 inferred, 29 guessed, 0 unknown, 9 LinkedIn and 5 X links. The API returns addresses masked (`a***@domain`). Mailbox existence is not verified; see Limitations.

### Matching
Rule-based and fully explainable, with no AI involved. Four topics (DevOps and cloud, AI, developer tools, SaaS products) are matched between a startup's description and your skills, interests and what you are looking for. Shared skills add up to 40 points per topic, a stated interest adds 15, and a city you mentioned adds 15. The score is capped at 100. Ties are broken by CEO, then CTO, then name. The reasons shown are generated from exactly the rules that fired.

### Email drafts
The AI writes only three short pieces: a two-sentence intro, a line on why this company, and a closing ask. Everything else is built by code from your saved profile:

- the greeting and signature
- your skills, grouped (Frontend, Backend, Data, Cloud and DevOps, AI), with the groups matching the company's field first
- the two projects closest to the company, with their links
- the subject line, built from the role you are looking for

Because the code owns the skills and projects, the model cannot invent one, and the email keeps the same shape every time. The model's reply is validated (no brackets, length limits); if it fails, a template is used instead. You can edit everything before using it.

### Privacy and safety
- Your CV file is never stored, only the extracted facts.
- Email and phone patterns are removed from the CV text before it goes to the AI service.
- Skills and companies the model returns are dropped unless they appear in your CV. Projects must be named in it, and links must be written in it or in the PDF's hyperlinks.
- There is no login. Each browser gets a random ID stored in local storage and can only read its own profile, drafts and tracker.
- Upload and draft endpoints are rate limited to protect the free AI quota.
- Test emails go only to an address you type yourself.

## Project structure

```
client/                React 19, Vite, Tailwind CSS 4
  src/pages/           Overview, Matches, Drafts, Tracker, Profile
  src/lib/             api, client ID, toast, profile completion
server/                Node, Express 5, Mongoose
  src/routes/          health, startups, profile, matches, drafts
  src/lib/             extract, match, draft, email
  src/models/          Startup, Founder, Profile, Draft
  src/scripts/         seed, findEmails
  src/data/            startups, founders' backgrounds
```

## Deployment

- Backend: Render free web service. Root directory `server`, start command `npm start`. Set `MONGODB_URI`, `CLIENT_URL`, and optionally `GROQ_API_KEY`.
- Frontend: Vercel. Root directory `client`, with `VITE_API_URL` pointing at the Render URL.
- Database: MongoDB Atlas free cluster.

Render's free tier blocks outgoing SMTP ports, so the app does not send mail itself. The Gmail compose link opens in your own account instead, so the message is sent by you, from your own address.

## Limitations

- Only 1 of 31 founder emails is public and 1 more is inferred from a published format. The other 29 are guesses with an MX check, so they are plausible but not proven.
- 6 of 18 company sites returned nothing to the page reader (one timed out), probably because they render with JavaScript or block automated readers. A headless browser would help.
- Founder background exists for 27 of 31 founders. The other four are blank because nothing public could be confirmed.
- Some company cities are not confirmed and show "city not confirmed".
- The database is hand-curated and small (18 startups). It does not refresh itself.
- Ranking is rule-based. Founders at the same company share a score.
- There is no login, so a profile belongs to one browser. Clearing site data loses it.
- The Gmail link cannot tell whether a message was actually sent, so you mark the test as sent yourself.
- The free server cold-starts, and the free AI tier has daily limits. Extraction and drafting fall back to simpler methods if the AI is unavailable.

## Added beyond the brief

Email format learning with ranked candidates, LinkedIn and X links matched by name, a data-quality panel on the Overview, profile completion tracker, resume project and link extraction, grouped skills and project sections in the email, a background and "why work here" line per founder, a getting-started checklist, the page remembered across refresh, toast and saved-state feedback, and a light white, green and yellow interface that works on phones.

## What I would build next

- Real verification: SMTP-level checks from a host that allows them, with results stored per address.
- Sending through the Gmail API with the user's own consent, with open and reply detection.
- Follow-up reminders and a second-touch draft after a set number of days.
- A larger, self-refreshing database from open sources such as funding announcements and public job boards, kept within each site's rules.
- Accounts, so a profile follows the user across devices.
- A learning loop: record which drafts got replies and use that to decide what each email emphasises.
