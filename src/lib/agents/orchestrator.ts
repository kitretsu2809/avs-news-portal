import { prisma } from "../prisma";
import { getRuntimeConfig } from "../settings";
import { resolveArticleMedia } from "./media";
import { runNewsResearch, splitCsvList } from "./researcher";
import { sendArticleToTelegram } from "./telegram";
import { AgentLogEntry, ResearchQueryParams } from "./types";
import { formatWhatsAppPost } from "./whatsapp";
import { frameNewsArticles, parseCommandToIntent } from "./writer";

function slugify(input: string): string {
  const base = input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 64);
  const suffix = Math.random().toString(36).slice(2, 7);
  return `${base || "dispatch"}-${suffix}`;
}

async function appendRunLog(
  runId: string,
  entry: Omit<AgentLogEntry, "ts">,
  currentStep?: string
) {
  const run = await prisma.agentRun.findUnique({
    where: { id: runId },
    select: { logs: true },
  });
  const existing: AgentLogEntry[] = run?.logs ? JSON.parse(run.logs) : [];
  existing.push({ ...entry, ts: new Date().toISOString() });
  await prisma.agentRun.update({
    where: { id: runId },
    data: {
      logs: JSON.stringify(existing),
      ...(currentStep ? { currentStep } : {}),
    },
  });
}

function isSensitiveEditorialTopic(text: string): boolean {
  return /\b(court|verdict|fir|arrest|arrested|accused|allegation|alleged|scam|fraud|murder|rape|riot|communal|defamation|bail|convicted|election|exit poll|polling|bribe|corruption)\b|न्यायालय|अटक|आरोप|खटला|गुन्हा|निवडणूक|भ्रष्टाचार|अदालत|गिरफ्तार|चुनाव/i.test(
    text
  );
}

export async function executeAgentRun(options: {
  triggerType: "MANUAL" | "COMMAND" | "SCHEDULED";
  commandPrompt: string;
  parameterId?: string;
  queryParams: ResearchQueryParams;
  publishOverride?: boolean;
  sendTelegramOverride?: boolean;
  isBreaking?: boolean;
}) {
  const config = await getRuntimeConfig();
  const run = await prisma.agentRun.create({
    data: {
      triggerType: options.triggerType,
      commandPrompt: options.commandPrompt,
      parameterId: options.parameterId ?? null,
      status: "RUNNING",
      currentStep: "RESEARCHING",
      logs: JSON.stringify([
        {
          ts: new Date().toISOString(),
          agent: "ORCHESTRATOR",
          level: "info",
          message: `Mission started: ${options.commandPrompt}`,
        },
      ]),
    },
  });

  try {
    // 1. Research Agent
    await appendRunLog(
      run.id,
      {
        agent: "RESEARCH_AGENT",
        level: "info",
        message: `Scanning live news wires for topics=[${options.queryParams.topics.join(", ")}], people=[${options.queryParams.people.join(", ")}], locations=[${options.queryParams.locations.join(", ")}].`,
      },
      "RESEARCHING"
    );

    const sources = await runNewsResearch(options.queryParams, (msg) => {
      void appendRunLog(run.id, { agent: "RESEARCH_AGENT", level: "info", message: msg });
    });

    if (sources.length === 0) {
      await appendRunLog(
        run.id,
        {
          agent: "RESEARCH_AGENT",
          level: "warn",
          message: "No new matching stories found across configured feeds and search queries.",
        },
        "COMPLETED"
      );
      await prisma.agentRun.update({
        where: { id: run.id },
        data: { status: "COMPLETED", finishedAt: new Date(), articlesCreated: 0 },
      });
      return { runId: run.id, articles: [] };
    }

    await appendRunLog(
      run.id,
      {
        agent: "RESEARCH_AGENT",
        level: "success",
        message: `Verified ${sources.length} relevant source item(s). Handing dossier to Editorial Writer Agent.`,
      },
      "WRITING"
    );

    // 2. Editorial Framing Agent
    const { articles: drafted, usedGemini } = await frameNewsArticles(
      options.queryParams,
      sources,
      config.geminiApiKey,
      config.geminiModel,
      (msg) => {
        void appendRunLog(run.id, { agent: "WRITER_AGENT", level: "info", message: msg });
      }
    );

    await appendRunLog(
      run.id,
      {
        agent: "WRITER_AGENT",
        level: usedGemini ? "success" : "warn",
        message: usedGemini
          ? `Framed ${drafted.length} broadsheet-grade article(s) via ${config.geminiModel}.`
          : `Synthesized ${drafted.length} structured wire report(s) in fallback mode (add GEMINI_API_KEY for full AI synthesis).`,
      },
      "GENERATING_MEDIA"
    );

    const shouldPublish =
      options.publishOverride !== undefined ? options.publishOverride : config.autoPilot;
    const shouldSendTelegram =
      options.sendTelegramOverride !== undefined
        ? options.sendTelegramOverride
        : config.autoSendTelegram;

    const createdArticles = [];

    for (let i = 0; i < drafted.length; i++) {
      const draft = drafted[i];
      const englishTitle = draft.translations?.en?.title || draft.title;
      const slug = slugify(englishTitle);
      const articleUrl = `${config.siteUrl}/news/${slug}`;

      const sourceSlice = sources.slice(i, i + 5);

      // 3. Media Agent (Priority: existing Video -> existing Image -> fallback)
      const media = await resolveArticleMedia({
        slug,
        title: englishTitle,
        category: draft.category,
        dateline: draft.translations?.en?.dateline || draft.dateline,
        siteName: config.siteName,
        imagePrompt: draft.imagePrompt,
        sources: sourceSlice.length > 0 ? sourceSlice : sources,
        geminiApiKey: config.geminiApiKey,
        imageModel: config.imageModel,
        onLog: (msg) => {
          void appendRunLog(run.id, { agent: "MEDIA_AGENT", level: "info", message: msg });
        },
      });

      const whatsappPost = formatWhatsAppPost({
        siteName: config.siteName,
        category: draft.category,
        dateline: draft.dateline,
        title: draft.title,
        summary: draft.whatsappPost || draft.summary,
        articleUrl,
        tags: draft.tags,
        isBreaking: options.isBreaking || draft.isBreaking,
      });

      const translationsObj = draft.translations ? { ...draft.translations } : {};
      for (const code of ["mr", "hi", "en"] as const) {
        const loc = translationsObj[code];
        if (loc) {
          loc.whatsappPost = formatWhatsAppPost({
            siteName: config.siteName,
            category: draft.category,
            dateline: loc.dateline || draft.dateline,
            title: loc.title,
            summary: loc.whatsappPost || loc.summary,
            articleUrl,
            tags: draft.tags,
            isBreaking: options.isBreaking || draft.isBreaking,
          });
        }
      }

      const sourceRefs = sourceSlice.map((s) => ({
        title: s.title,
        url: s.url,
        source: s.source,
        publishedAt: s.publishedAt,
      }));

      const isSensitiveTopic = isSensitiveEditorialTopic(
        `${draft.title} ${englishTitle} ${draft.tags.join(" ")} ${draft.category}`
      );
      const publishThisArticle =
        options.publishOverride !== undefined
          ? options.publishOverride
          : shouldPublish && !isSensitiveTopic;

      if (shouldPublish && options.publishOverride === undefined && isSensitiveTopic) {
        void appendRunLog(run.id, {
          agent: "ORCHESTRATOR",
          level: "warn",
          message: `Editorial Guard: Held "${englishTitle}" in DRAFT for human review (sensitive court/crime/election topic).`,
        });
      }

      const saved = await prisma.article.create({
        data: {
          slug,
          title: draft.title,
          subtitle: draft.subtitle,
          summary: draft.summary,
          content: draft.content,
          whatsappPost,
          translations: JSON.stringify(translationsObj),
          category: draft.category,
          dateline: draft.dateline,
          tags: draft.tags.join(", "),
          people: draft.people.join(", "),
          locations: draft.locations.join(", "),
          sourceUrls: JSON.stringify(sourceRefs),
          imageUrl: media.imageUrl,
          videoUrl: media.videoUrl,
          mediaType: media.mediaType,
          imagePrompt: draft.imagePrompt,
          imageCaption: media.generatedByAi
            ? `${draft.title} (Illustrative AI Editorial Graphic)`
            : media.sourceAttribution
              ? `${draft.title} (${media.sourceAttribution})`
              : draft.imageCaption,
          authorAgent: usedGemini ? "AVS News Bureau" : "AVS Wire Desk",
          status: publishThisArticle ? "PUBLISHED" : "DRAFT",
          isFeatured: publishThisArticle && i === 0,
          isBreaking: Boolean(options.isBreaking || draft.isBreaking),
          readTimeMinutes: draft.readTimeMinutes,
          publishedAt: publishThisArticle ? new Date() : null,
          parameterId: options.parameterId ?? null,
          runId: run.id,
        },
      });

      await appendRunLog(
        run.id,
        {
          agent: "ORCHESTRATOR",
          level: "success",
          message: `Saved ${saved.status} story "${saved.title}" (/news/${saved.slug}).`,
        },
        shouldSendTelegram ? "DISTRIBUTING" : "COMPLETED"
      );

      // 4. Telegram Bot Distribution Agent
      if (shouldSendTelegram) {
        if (config.telegramBotToken && config.telegramChatId) {
          const tgResult = await sendArticleToTelegram(saved, config, media.telegramPhoto);
          if (tgResult.ok) {
            await prisma.article.update({
              where: { id: saved.id },
              data: {
                telegramSentAt: new Date(),
                telegramMessageId: tgResult.messageId ?? null,
              },
            });
            await appendRunLog(run.id, {
              agent: "TELEGRAM_AGENT",
              level: "success",
              message: `Sent story + image + WhatsApp card to Telegram (msg #${tgResult.messageId}).`,
            });
          } else {
            await appendRunLog(run.id, {
              agent: "TELEGRAM_AGENT",
              level: "warn",
              message: `Telegram dispatch skipped/failed: ${tgResult.error}`,
            });
          }
        } else {
          await appendRunLog(run.id, {
            agent: "TELEGRAM_AGENT",
            level: "warn",
            message: "Telegram Bot Token / Chat ID not configured yet; article ready in dashboard.",
          });
        }
      }

      createdArticles.push(saved);
    }

    if (options.parameterId) {
      await prisma.agentParameter.update({
        where: { id: options.parameterId },
        data: { lastRunAt: new Date() },
      });
    }

    await prisma.agentRun.update({
      where: { id: run.id },
      data: {
        status: "COMPLETED",
        currentStep: "COMPLETED",
        articlesCreated: createdArticles.length,
        finishedAt: new Date(),
      },
    });

    return { runId: run.id, articles: createdArticles };
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Pipeline failed";
    await appendRunLog(
      run.id,
      { agent: "ORCHESTRATOR", level: "error", message: msg },
      "FAILED"
    );
    await prisma.agentRun.update({
      where: { id: run.id },
      data: { status: "FAILED", errorMessage: msg, finishedAt: new Date() },
    });
    return { runId: run.id, articles: [], error: msg };
  }
}

export async function runParameterById(
  parameterId: string,
  triggerType: "MANUAL" | "SCHEDULED" = "MANUAL"
) {
  const param = await prisma.agentParameter.findUnique({ where: { id: parameterId } });
  if (!param) throw new Error("Research parameter profile not found");

  return executeAgentRun({
    triggerType,
    commandPrompt: `Parameter Profile: ${param.name}`,
    parameterId: param.id,
    queryParams: {
      topics: splitCsvList(param.topics),
      people: splitCsvList(param.people),
      locations: splitCsvList(param.locations),
      keywords: splitCsvList(param.keywords),
      excludeKeywords: splitCsvList(param.excludeKeywords),
      category: param.category,
      tone: param.tone,
      language: param.language,
      rssFeeds: splitCsvList(param.rssFeeds),
      maxArticles: param.maxArticlesPerRun,
    },
  });
}

export async function handleDashboardCommand(commandText: string) {
  const config = await getRuntimeConfig();
  const intent = await parseCommandToIntent(
    commandText,
    config.geminiApiKey,
    config.geminiModel
  );

  if (intent.action === "RUN_ACTIVE_PARAMETERS") {
    const activeParams = await prisma.agentParameter.findMany({ where: { isActive: true } });
    if (activeParams.length === 0) {
      const log = await prisma.commandLog.create({
        data: {
          command: commandText,
          parsedIntent: JSON.stringify(intent),
          response: "No active parameter profiles found. Create or activate one under Parameters.",
          status: "COMPLETED",
        },
      });
      return { log, articlesCreated: 0, runIds: [] as string[] };
    }

    const runIds: string[] = [];
    let totalCreated = 0;
    for (const p of activeParams) {
      const res = await runParameterById(p.id, "MANUAL");
      runIds.push(res.runId);
      totalCreated += res.articles.length;
    }

    const log = await prisma.commandLog.create({
      data: {
        command: commandText,
        parsedIntent: JSON.stringify(intent),
        response: `Executed ${activeParams.length} active parameter profile(s); created ${totalCreated} article(s).`,
        status: "COMPLETED",
        runId: runIds[0] ?? null,
      },
    });
    return { log, articlesCreated: totalCreated, runIds };
  }

  if (intent.action === "PUBLISH_DRAFTS") {
    const drafts = await prisma.article.findMany({
      where: { status: { in: ["DRAFT", "IN_REVIEW"] } },
      orderBy: { createdAt: "desc" },
      take: 10,
    });
    let tgCount = 0;
    for (const d of drafts) {
      const updated = await prisma.article.update({
        where: { id: d.id },
        data: { status: "PUBLISHED", publishedAt: new Date() },
      });
      if ((intent.sendToTelegram || config.autoSendTelegram) && !d.telegramSentAt) {
        const tg = await sendArticleToTelegram(updated, config);
        if (tg.ok) {
          tgCount++;
          await prisma.article.update({
            where: { id: d.id },
            data: { telegramSentAt: new Date(), telegramMessageId: tg.messageId ?? null },
          });
        }
      }
    }
    const log = await prisma.commandLog.create({
      data: {
        command: commandText,
        parsedIntent: JSON.stringify(intent),
        response: `Published ${drafts.length} pending draft(s)${tgCount > 0 ? ` and delivered ${tgCount} to Telegram` : ""}.`,
        status: "COMPLETED",
      },
    });
    return { log, articlesCreated: 0, runIds: [] as string[] };
  }

  if (intent.action === "SEND_LATEST_TELEGRAM") {
    const latest = await prisma.article.findFirst({
      orderBy: { createdAt: "desc" },
    });
    if (!latest) {
      const log = await prisma.commandLog.create({
        data: {
          command: commandText,
          parsedIntent: JSON.stringify(intent),
          response: "No articles exist yet to send to Telegram.",
          status: "FAILED",
        },
      });
      return { log, articlesCreated: 0, runIds: [] as string[] };
    }
    const tg = await sendArticleToTelegram(latest, config);
    if (tg.ok) {
      await prisma.article.update({
        where: { id: latest.id },
        data: { telegramSentAt: new Date(), telegramMessageId: tg.messageId ?? null },
      });
    }
    const log = await prisma.commandLog.create({
      data: {
        command: commandText,
        parsedIntent: JSON.stringify(intent),
        response: tg.ok
          ? `Sent "${latest.title}" with image and WhatsApp post to Telegram.`
          : `Telegram failed: ${tg.error}`,
        status: tg.ok ? "COMPLETED" : "FAILED",
      },
    });
    return { log, articlesCreated: 0, runIds: [] as string[] };
  }

  // Default: RESEARCH_AND_CREATE
  const result = await executeAgentRun({
    triggerType: "COMMAND",
    commandPrompt: commandText,
    queryParams: {
      topics: intent.topics,
      people: intent.people,
      locations: intent.locations,
      keywords: intent.keywords,
      excludeKeywords: [],
      category: intent.category,
      tone: intent.tone,
      language: "English",
      rssFeeds: [],
      maxArticles: intent.maxArticles,
    },
    publishOverride: intent.publishImmediately,
    sendTelegramOverride: intent.sendToTelegram,
    isBreaking: intent.isBreaking,
  });

  const responseText = result.error
    ? `Agent pipeline failed: ${result.error}`
    : result.articles.length > 0
      ? `${intent.summaryNote} Created ${result.articles.length} article(s): ${result.articles.map((a) => `"${a.title}" [${a.status}]`).join("; ")}.`
      : `${intent.summaryNote} No matching fresh reports were found right now — try broader topics or check internet access.`;

  const log = await prisma.commandLog.create({
    data: {
      command: commandText,
      parsedIntent: JSON.stringify(intent),
      response: responseText,
      status: result.error ? "FAILED" : "COMPLETED",
      runId: result.runId,
    },
  });

  return { log, articlesCreated: result.articles.length, runIds: [result.runId] };
}
