# THE AVS CHRONICLE — AI-Automated News Portal & Multi-Agent System (Phase 1)

An end-to-end **AI-automated newsroom** featuring a broadsheet portal modeled after *The Hindu* and a full **Agent Control Dashboard** to research news by custom parameters (topics, people, locations, keywords), frame broadsheet-grade articles, generate editorial images, create formatted WhatsApp posts, and dispatch updates + images through a Telegram Bot.

## Key Features (Phase 1)

1. **Multi-Agent Pipeline (`src/lib/agents/`)**
   - **Orchestrator & Command Interpreter (`orchestrator.ts`)**: Accepts natural-language commands from the Dashboard Command Center or scheduled parameter profiles.
   - **Research Agent (`researcher.ts`)**: Queries live Google News RSS search (constructed dynamically from your topics, people, locations, keywords) and custom RSS feeds, deduplicates against existing stories, and extracts article context.
   - **Editorial Writer Agent (`writer.ts`)**: Uses Google Gemini (`gemini-2.5-flash` or configurable model) to synthesize verified facts into authoritative broadsheet journalism (headline, deck, dateline, structured body, source citations, and **WhatsApp Ready-to-Share Post**). Includes a deterministic RSS fallback mode when no API key is configured yet.
   - **Visual Media Agent (`media.ts`)**: Generates editorial 16:9 images via Gemini Imagen / Flash Image Generation, with automatic broadsheet SVG + raster PNG fallback so Telegram photo dispatch always works.
   - **Telegram Distribution Agent (`telegram.ts`)**: Sends the article image, formatted HTML summary, and a copyable WhatsApp forwardable post directly to your Telegram Bot / Channel.

2. **Public News Portal (`src/app/`)**
   - Broadsheet masthead, edition & live wire bar, breaking news ticker, 3-column front-page grid, category sections (`National`, `World`, `States`, `Business`, `Sci-Tech`, `Opinion`, `Sport`, `Culture`), archive search, and article detail pages with Verified Research Sources and one-click **WhatsApp Share Card**.

3. **Newsroom Operations Dashboard (`/admin`)**
   - **Command Center (`/admin`)**: Issue direct natural-language commands to agents and view live multi-agent trace logs.
   - **Research Parameters (`/admin/parameters`)**: Manage parameter profiles (Topics, People, Locations, Keywords, Exclude Keywords, Custom RSS Feeds) and run them on demand.
   - **Editorial Queue (`/admin/articles`)**: Review drafts, edit headlines/copy/WhatsApp posts, approve & publish, toggle Breaking/Lead flags, copy/share to WhatsApp, and send to Telegram.
   - **Operations & Integrations (`/admin/settings`)**: Toggle Auto-Pilot vs Review Mode, configure Telegram Bot Token & Chat ID (with connection test), Gemini API Key, and trigger scheduled sweeps (`/api/cron/run`).

## Quick Start

1. **Install & Initialize Database**
   ```bash
   npm install
   npx prisma db push
   ```

2. **Configure Environment (`.env`) or via `/admin/settings`**
   Copy `.env.example` to `.env` and fill in:
   - `GEMINI_API_KEY` — from Google AI Studio
   - `TELEGRAM_BOT_TOKEN` — from `@BotFather` on Telegram
   - `TELEGRAM_CHAT_ID` — your Telegram chat ID or `@channel_username`
   - `NEXT_PUBLIC_SITE_URL` — your deployed URL (used inside WhatsApp & Telegram links)

3. **Run Development Server**
   ```bash
   npm run dev
   ```
   - Public News Portal: `http://localhost:3000`
   - Agent Command Dashboard: `http://localhost:3000/admin`

## Automated Scheduling (Cron)

Trigger all active research parameter profiles automatically on a schedule by calling:
```bash
curl -X POST http://localhost:3000/api/cron/run
```
(If `CRON_SECRET` is set in `.env`, pass `-H "Authorization: Bearer $CRON_SECRET"`.)
