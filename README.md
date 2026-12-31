# Final Fantasy XIV Party Bot

A Discord bot for organizing **Final Fantasy XIV** Light Parties (4), Full
Parties (8), and Alliance Raids (24). Post a listing with role slots, let
people join with one click, track loot/gil splits after merc runs, and
configure defaults per server — all through slash commands and buttons,
no typing required to sign up.

## Features

### Party organizing
- `/party create` — post a party listing with activity name, time, note,
  and how many of each role you need. Any role left blank uses
  this server's default composition (see `/config` below).
- Click-to-join buttons for FFXIV roles: **Tank, Healer, Melee DPS,
  Phys Ranged, Caster, Flexible, Blue Mage**. Clicking a different role moves
  you there.
- Each role opens a job picker (a dropdown) after you click the role button,
  so you can specify exactly which job you're bringing (e.g. Tank →
  Paladin/Warrior/Dark Knight/Gunbreaker). The roster shows your job next to
  your name.
- **Ping** — tag every current party member with a custom message you type.
- **Leave** — drop your own slot.
- **Kick** — party leader (or a server admin) can remove another member.
- **Edit** — party leader (or a server admin) can change the party's title,
  time, note, and its **slots per role**, all from one form.
  The slots box lists every role as `Role: number`; change a number to add
  slots, or set a role to `0` to remove it (a role that still has members
  can't go below its member count, and a party holds at most 24 slots in
  total — supporting Light Parties, Full Parties, and 24-player Alliance Raids).
  If the slots text has a problem, the other changes are still saved and the
  reply tells you what to fix.
- **Finish** — wraps up a completed run (see below).
- **Disband** — cancel the listing outright (leader or admin).
- Roles auto-disable once full; the embed turns green when the party is
  completely filled.
- `/party list` — see all active parties in the current channel.
- `/party recall` — repost a party's listing if it's gotten buried in chat
  (deletes the old message, keeps the same roster).

### Finishing a run & loot tracking
Clicking **Finish** (leader or admin only) walks through:
1. Pick who's holding the loot
2. Fill in what dropped and the clear date
3. The bot creates a thread named `[Party name] [Date] [Loot holder]`,
   adds every party member to it, and posts a loot recap embed —
   broken down by role, with each member's class shown
4. You're asked whether to also disband the original party listing, or
   keep it open for another run

Inside the loot thread, the recap embed has its own buttons:
- **SOLD** — mark an item sold and log the gil price
- **FEE** *(BIAYA)* — record a member's gil fee/deduction
- **PAYOUT** *(GAJI)* — calculate each member's gil payout share (splits
  `(total gil - total fee)` evenly across the actual number of party members)
- **Change Loot Holder** *(Ubah Pembawa Loot)* — change who's holding the loot after the fact
- **Delete** *(server admins only)* — deletes the thread and its saved
  record, after a confirmation prompt

### Character registry
- `/character add` — register one of your characters (in-game name + class,
  picked from a dropdown of every class in the game)
- `/character list` — view your own characters, or someone else's by
  tagging them
- `/character search` — pick a class and see which players in this server
  have a character of that class (with their in-game names)
- `/character remove` — remove a character you registered

### Per-server configuration
`/config` (admin-only):
- `set-loot-channel` / `clear-loot-channel` — choose a specific channel
  (text or forum) where Finish always creates its loot thread, instead of
  wherever the party happened to be posted
- `set-default-party` / `clear-default-party` — set this server's own
  default party composition. Leave any role blank when setting it and that
  role falls back to the bot's built-in default (2 Tank, 2 Healer, 2 Melee,
  1 Phys Ranged, 1 Caster — 8 total Full Party)
- `view` — see the server's current settings

## Editing classes and roles

Everything about classes and party roles lives in **one file:
`src/config/classes.js`** — the list of classes, and for each party role its
name, emoji, button code, default slots, slash-command option name, and which
classes can join it. The file is plain data with comments explaining each
field; you don't need to touch any other file.

Common edits:

- **Add a class** — add its name to `CLASSES`. It shows up in
  `/character add` / `/character search` right away, and in any role that uses
  `subclasses: "all"`. To allow it in a specific role, also add the name to that
  role's `subclasses` list.
- **Change which classes a role allows** — edit that role's `subclasses`
  (`[]` = no class dropdown, `"all"` = every class).
- **Rename a role / change its emoji, button code or default slots** — edit
  `label`, `emoji`, `code` or `defaultSlots`. Don't change `key` once servers
  are using the bot; their saved default party setup refers to it.
- **Add a role** — copy an existing role block (max 9 roles) and give it a
  unique `key`, `code` and `option`.

After editing, **restart the bot**. If you added, removed or renamed a role,
or changed its `option` / `description`, also run **`npm run deploy`** so the
`/party create` and `/config set-default-party` options update.

If something in the file is invalid (a typo in a class name, a duplicate code,
too many roles…), the bot refuses to start and prints exactly what to fix.
Characters people already registered keep their saved class name even if you
later rename or remove that class.

## Data persistence

Everything that should survive a bot restart is saved to JSON files in a
`data/` folder, created automatically the first time it's needed:
- `data/characters.json` — registered characters
- `data/loot.json` — loot recap records (items, roster, sold/STAMP status)
- `data/guildConfig.json` — per-server settings from `/config`

Active party listings themselves are **not** persisted — they're meant to
be short-lived for a single session, so a restart clears them (finished
runs are safe either way, since Finish already moves everything into a
saved loot record before the party listing is cleared).

## Setup

### 1. Create a Discord Application & Bot
1. Go to <https://discord.com/developers/applications> and click **New Application**.
2. Go to the **Bot** tab, click **Reset Token** to get your bot token (save it — you won't see it again).
3. No privileged gateway intents are needed — this bot only uses slash commands, buttons, and threads.
4. Go to **OAuth2 → URL Generator**, check scopes `bot` and `applications.commands`, and under Bot Permissions check `Send Messages`, `Embed Links`, `Use Slash Commands`, `Create Public Threads`, `Send Messages in Threads`, and `Manage Threads` (needed for the loot thread Delete button). Copy the generated URL and open it to invite the bot to your server.

### 2. Configure the project
```
cp .env.example .env
```
Fill in `.env`:
- `DISCORD_TOKEN` — the bot token from step 1
- `CLIENT_ID` — your application's **Application ID** (General Information tab)
- `GUILD_ID` — (optional but recommended while testing) your Discord server's ID, so commands register instantly instead of taking up to an hour. Right-click your server icon → Copy Server ID (needs Developer Mode on in Discord settings). Leave blank to register commands globally across every server the bot is in.

### 3. Install & run
```
npm install
npm run deploy   # registers all slash commands with Discord
npm start        # starts the bot
```
If it worked, you'll see `✅ Logged in as YourBot#1234` in the console.

## Usage

**8-player Full Party (uses default 2T/2H/2M/1R/1C):**
```
/party create activity: AAC Cruiserweight M1S (Savage) time: Tonight 8pm ST note: From start prog
```

**4-player Light Party:**
```
/party create activity: Extreme Farm tanks: 1 healers: 1 flexible: 2
```

**24-player Alliance Raid:**
```
/party create activity: Jeuno: The First Walk tanks: 3 healers: 6 melee: 6 ranged: 3 casters: 6
```

Any role left out uses this server's default when no role counts are specified. This posts an embed with join buttons — anyone can click a role to sign up and pick their specific job.

When the run wraps up, the leader (or an admin) clicks **Finish** to log loot and spin up a recap thread automatically.

## Troubleshooting

- **Seeing duplicate slash commands?** This usually means commands got registered both globally and to a specific `GUILD_ID` server at different points. Clear the guild-specific ones and redeploy with `GUILD_ID` blank in `.env` for global-only commands.
- **"Missing Access" or permission errors on Finish/Kick/thread creation?** Double-check the bot's role has the right permissions in that specific channel — Discord channel-level overrides can restrict a bot even if it has the permission server-wide.

## Notes & next steps

- Want auto-expiring parties, DM notifications when a party fills, or more granular per-role permissions? Those are natural next additions.