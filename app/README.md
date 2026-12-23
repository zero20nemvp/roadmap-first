# The coach: steps 1–6 as a conversation

A web app that runs the first six steps of the v2 workshop (problems → workarounds → jobs → fit → features, then Ground Zero argued down) as a consultative, Socratic conversation. Founders need only a browser and the link: **https://roadmap.zero2one.ee**

- `coach.ts`: the method (system prompt), the tools Claude records the wall with, and the gates between steps. Pure; `npm test` runs `coach.spec.ts`.
- `fit.ts`: the fit rubric (step 4): can the job be an ILX app, and what a model does in it, and `fit.cases.json`, its table, which ground's ilx runs too. Pure; `fit.spec.ts`.
- `auth.ts`: accounts by emailed code (see below). Pure plus files; `auth.spec.ts`.
- `team.ts`: team mode, `/team` (see below): members, join codes, the named turn lock, polling, each member's end. Pure plus files; `team.spec.ts`.
- `server.ts`: one Node process, no framework. It streams each reply, applies tool calls, stores each conversation as JSON, and enforces the limits.
- `public/kiosk.js`, `public/kiosk.css`: the kiosk kit, vendored from `~/Code/kits/kiosk-pattern` (see its PATTERN.md); copy them again when the kit changes, keeping the `echo` option this copy adds (it writes the line above a reply, for team mode) until the kit has it. `server.ts` serves them beside the page.
- `public/index.html`: only what the coach says and means, on the kit; the kit gives it the Gist kiosk's face (`~/Code/kits/macmail/kiosk`): one full screen, one exchange at a time. The founder sees only the prompt; Enter plays the send (streaks gather into a message that becomes a ball), three balls bounce while the coach thinks, and the reply lands with a flash, its lines condensing in one by one. A quiet status line says the step and what has been noted; `/wall` lists it; ↑ walks back through earlier exchanges; `/new` starts a new conversation (mid-way, one screen asks first; the old one stays with the facilitator). At the end it asks name, email, the code we email to it, and consent, one screen each (logged in, only what isn't known yet), then plays the founder's roadmap back as a tour (`k.tour`): their product, problems, workarounds, jobs and features, then their flight plan, release by release from Ground Zero. Enter goes on and ↑ goes back. Enter on the tour's last screen opens the founder's roadmap website, rising over the kiosk: the plugin coach's whiteboard page in v2 words (`web/roadmap.ts` and `web/roadmap.template.html`, served at `/roadmap/<conversation id>`, with its libraries from `assets/vendor` as one gzipped, cached `/roadmap-vendor.js`). It runs the 3D flight path, the trace (each problem → workarounds → the jobs in them), the wall (jobs and features), the stories sized per release, "would they pay for it?", the flight plan as the flipchart, Ground Zero's stories, unknowns, the brief, build day, and the conversation; Escape or "back to the flow" returns to the tour's last screen, and "open as its own page" keeps it in a tab. Enter after the end walks it again, and `/roadmap` opens the report website straight away. Commands are offered only while they can do something: `/wall` once something is noted, `/trash` once something is in it (or when logged in), `/conversations` and `/logout` when logged in, `/login` when not, `/new` once the conversation has started, `/roadmap` once the email is in and the flight plan is cut.

## Accounts, and nothing deleted

- **Logging in is by a code, never a password.** `/login` asks for an email and sends a six-digit code from `noreply@zero2one.ee` (`CODE_FROM`). It works once, for 15 minutes and 5 tries, at most 3 codes an email and 60 an IP an hour (a room of teams on one wifi), and is kept only as a hash in `data/codes/`. Nobody has to log in to start: a founder who doesn't is asked for the code at the end, and that makes their account (`data/accounts/<id>.json`, the id coming from the email).
- **Staying logged in:** an `httpOnly` cookie, `coach_auth`, for a year, rolled forward as it is used; the server keeps only its hash (`data/logins/`). `/logout` ends it.
- **Conversations belong to the account.** Proving an email claims the conversation open in that browser (if anything was said in it) and any finished earlier with that email. `/conversations` lists them, Enter opens one, `t` trashes one. A conversation with an account answers only to its login; `/roadmap/<id>` and `/stop/<id>` stay open, because the emails link them.
- **Nothing on the wall is deleted.** `t` on a lit item in `/wall` sends it to the trash with what hangs off it (a problem's workarounds, a job's features); `/trash` brings it back with exactly what went with it. The coach's `remove` tool does the same. The coach hears about the founder's own changes on their next turn; if one opens an earlier step again, the conversation steps back to it, and a flight plan already cut is cut again (the one before is kept beside it). Trashed conversations stay on disk and on the admin page, and can't be carried on until they are brought back.

## Team mode: /team
A founding team shares one conversation, each member on their own laptop or phone in the same room, so the whole team argues Ground Zero down (AX-ROADMAP-FIRST-00050 onwards). One-laptop mode is untouched: a conversation without members behaves exactly as before.

- **Starting:** `/team` (offered until the conversation is done) shows a sheet over the kiosk with a QR code, the join link `/join/<code>` and the code. Whoever types it becomes the first member; if they aren't logged in, it asks their name and proves their email first. The code is six letters and digits (no 0/O or 1/I/L), stored only as a hash in `data/team/`, good for two hours and for every teammate; `/team` again shows a fresh one and retires the old. Wrong codes are limited to 30 an IP an hour.
- **Joining:** the link asks the teammate's name and email code (unless they're logged in) and puts them in the conversation. At most 5 members, the owner included. Phones may join by the link, and keep working once joined; the plain page still turns phones away.
- **Together:** every member's screen polls `GET /api/session/<id>?since=<v>` every 3 seconds and gets `304` when nothing changed (`v` is the conversation's save count, doubled, plus one while someone is answering). One turn at a time: while Greg's runs, the others see "Greg is answering…", and a send gets `409` with his name, their words kept in the prompt. Each founder line records who said it (`by`), shown above the reply as "Greg · …" (your own stays "you · …"), and reaches the coach as `[Greg] …`, with a note in the system prompt (`TEAM_NOTE`) to address them by name and check the team agrees before recording a decision.
- **Per member:** trash and `/conversations` are per account: a member trashing the conversation only sets their copy aside. At the end each member gives their own name and consent (`contacts`, by account); the first to finish stands for the conversation (`contact`). The intake is one per conversation and lists `members`; the roadmap page names everyone who finished. Emails 01–04 and the facilitator's note go per member, each with their own log (`data/mail/<id>.<account>.json`) and their own stop link (`/stop/<id>/<account>`). The admin page shows a team's members, each with their end and emails.
- **Caps** stay per conversation: a team shares one conversation's 80 turns and the day's spend.

## Fit (step 4)

After the jobs, the coach judges whether each one can be an AI-first product, which is the same thing as an ILX app: one built from an ILX model and run on ilxr, with its API and MCP server as its only surfaces (AX-ROADMAP-FIRST-00072, 00073, AX-AGENTICS-00291). Whether a model does work in the job at run time is a note beside the verdict (`model`: does, none, helps or open), never the verdict itself, so a job of fixed steps still fits. For each job it asks, one question per turn, what the work starts from, what is decided or done, what a mistake costs, who sees the result before it counts, and what using it looks like, and records each answer with `assess` as it comes. It never judges: `fit.ts` turns the answers into **fit**, **adapt**, **open** or **poor** (from what using it looks like, and adapt where a model does harmful work nobody checks) with fixed notes, such as "a person approves what the model did before it counts", and the coach says that back in those words. A founder who can't say parks the question as `unknown`: an unknown cost reads as harmful and an unknown checker as nobody, so the safe adaptation is suggested; an unknown kind of work leaves the model's part open, to test with customers, and an unknown way of using it leaves the job **open**. The status line counts the jobs assessed; `/wall`, the tour and the roadmap website show each verdict. An adapt note becomes a feature to ask about at step 5 and a story in the flight plan; at step 6 the coach questions a Ground Zero job that doesn't fit, once, and the founder still decides. The server sends each verdict in the view as `fits`; the page never works one out.

## Ground Zero, argued down (step 6)

After the features, the founder decides what gets built and sold first. They pick one job (`choose_job`); the coach steers toward one drawn from a workaround the customer already pays for. Then it says, out loud, "I'm now the visiting table", and argues each feature of that job, one per turn: could they still get the job done, and still pay, without it? It pushes back once on a keep that sounds like habit; the founder has the last word, and `decide` records keep or later with their reason. Then they name the month it could be in someone's hands (`set_month`). The step is done when every feature of the job is argued, at least one is kept, and the month is set. Features of other jobs go to later releases. The status line counts kept, later and still to argue; `/wall`, the tour at the end and the roadmap website (*Argue it down*) show the decisions with the reasons, and the intake carries them as `argued` for the report run. Trashing Ground Zero's job opens the step again.

Done is step 7. Conversations from before this step, or from before Fit, move their end there when they're loaded; one still going steps back to Fit, whose questions it was never asked.

## The flight plan at the end

As a founder reaches the end, the server cuts a first flight plan from their wall: one more model call (`CUT_SYSTEM` in `coach.ts`, with a JSON schema) writes the stories for each feature and cuts them into releases, taking Ground Zero as the founder argued it (their job, their month, exactly the features they kept), and `web/report.ts`'s `check()` and `fromCut` hold it to the release rules and to those decisions, with one retry if it breaks one. It is saved in `data/plans/<id>.json`, added to the founder's intake as `plan`, and shown to them on screen. If it isn't ready when they leave their email, the thinking holds for up to two minutes; past that, or if it fails, they see their roadmap without it, and the plan shows up on their next visit if it lands. The emailed report is still the facilitator's run, starting from this plan.

## Email

The coach sends its own email through the `smtp` container's relay (Postfix at `10.14.235.25:25`, which relays through iCloud for `db@zero2one.ee`, signed with DKIM). `mail.ts` holds the series and how each email is put together; `server.ts` checks every ten minutes, and straight away when a founder leaves their email or their flight plan lands.

- **To the facilitator** (`FACILITATOR_EMAIL`): one note per finished conversation, with who, what, whether they said yes, and their roadmap link.
- **To founders who said yes:** the four emails in `docs/emails`. Email 01 goes as soon as the flight plan is cut and links their roadmap website; 02, 03 and 04 follow 3, 4 and 4 days after the one before. Each one ends with a link (`/stop/<id>`) that stops the rest.
- Only conversations finished after email was switched on (`data/mail/since`) get any, so nobody from before is surprised. What each founder has been sent is in `data/mail/<id>.json` and on the admin page.
- Settings in `/etc/roadmap-coach.env`: `SMTP_HOST` (no host, no email), `SMTP_PORT`, `FACILITATOR_EMAIL`, and optionally `FACILITATOR` (the name the emails are signed with, default Delaney), `MAIL_FROM`, `PUBLIC_URL`, `BRAND` (the folder under `brands/` this coach wears, default zero2one; see Brands), `COACH_NAME` (what the page calls the coach, default the brand's name), `CODE_FROM` (default the brand's sender), `BOOKING_LINK` (without it, email 04 asks them to reply to book time).
- The relay accepts `db@zero2one.ee` and `noreply@zero2one.ee` as senders: the series comes from `db@`, so replies come back there; login codes come from `noreply@`.

## Limits (it's free, so it's capped)

| Limit | Value |
|---|---|
| Daily spend across everyone | `DAILY_USD`, default $40; after that the coach says it's resting until tomorrow |
| Founder turns per conversation | 80 |
| Characters per answer | 2,000 |
| New conversations per browser per hour | 6 (the page sends a random id it keeps in the browser) |
| New conversations per IP per hour | 60, so a room on one wifi isn't stopped at the seventh founder |

Cost is estimated from each response's token usage at Claude Opus 5.5 prices. The admin page shows it per conversation and for the day.

## Facilitator

`/admin?key=<ADMIN_KEY>` lists every conversation with its step, turns, cost, transcript, and, once the founder has left an email, the intake to feed the report run (`skills/report`), and the flight plan they were shown.

## Brands
Each coach wears one brand and does exactly the same things (AX-ROADMAP-FIRST-00067 to 00071). A brand is a folder, `brands/<name>/`, chosen per container by `BRAND` in `/etc/roadmap-coach.env`: `zero2one` (roadmap.zero2one.ee, the default) and `igniter` (igniter.zero2one.ee).

- `brand.json`:
  - `name`, `title`, and the `hint` under the prompt
  - `page`: the ground, text and accent around the kiosk, and an optional `ember` that tints the kiosk's lower corner glow
  - `theme`: the kiosk's colours, as `kiosk.js` names them
  - `mark`: an `svg` file in the folder, or a `text` set in a Google `font` with a two-colour `gradient`; with `href` and `label`
  - `byline`: a small line under the mark, e.g. "with zero2one"
  - `roadmap`: the roadmap page's dark and light accents, dark ground, top line (HTML) and footer
  - `email`: the login code's sender, and what the coach and the code are called in it
- `favicon.svg` is the tab icon.
- `brand.ts` loads and checks the brand at boot, so a missing or malformed field stops the coach before anyone sees it. It also fills the page's `{{brand_head}}`, `{{brand_mark}}` and `{{brand}}` (`window.BRAND`). `web/roadmap.ts` takes the `roadmap` part, and callers without a brand get zero2one's.
- Series emails 01–04 aren't branded: "roadmap-first" is the method's name.
- `brand.spec.ts` holds the zero2one brand to exactly the page, roadmap page and login email the coach had before brands. A new brand is a new folder, plus a test like igniter's.

## Where it runs

- **Container:** `roadmap-coach` on the Hetzner host (`ssh hetzner`), Ubuntu 24.04, Node 24, user `coach`.
- **Code:** `/opt/roadmap-coach/{app,web}`. Data: `/var/lib/roadmap-coach/data/{sessions,intakes,plans,mail,usage}`.
- **Service:** `systemctl status roadmap-coach`; logs with `journalctl -u roadmap-coach`.
- **Settings:** `/etc/roadmap-coach.env` (mode 600): `ANTHROPIC_API_KEY`, `ADMIN_KEY`, `DAILY_USD`, `DATA_DIR`, `PORT`, and the email settings above. For another company to answer in Claude's place: `AI_BASE_URL` (a service that speaks the Messages format, such as `https://openrouter.ai/api`), `AI_API_KEY` and `AI_MODEL`, all three or none.
- **Proxy:** the host's Caddy, `/etc/caddy/roadmap-coach.caddy` (imported from the Caddyfile), with `flush_interval -1` so replies stream.

Ship a change with `app/deploy.sh` from the repo root.

A second coach, `igniter-coach` (igniter.zero2one.ee, `/etc/caddy/igniter-coach.caddy`), began as a copy of this container with empty data, its own `PUBLIC_URL` and `ADMIN_KEY`, and wears `BRAND=igniter`. Until it diverges, `app/deploy.sh` ships the same code to both; `COACH_TARGETS=roadmap-coach app/deploy.sh` ships to one. When igniter goes its own way, take it out of the script's default list.
