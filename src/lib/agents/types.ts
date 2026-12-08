import { TranslationsMap } from "../i18n";

export interface ResearchSourceItem {
  title: string;
  url: string;
  source: string;
  publishedAt: string;
  snippet: string;
  score: number;
  imageUrl?: string;
  videoUrl?: string;
}

export interface ResearchQueryParams {
  topics: string[];
  people: string[];
  locations: string[];
  keywords: string[];
  excludeKeywords: string[];
  category: string;
  tone: string;
  language: string;
  rssFeeds: string[];
  maxArticles: number;
}

export interface DraftedArticlePayload {
  title: string;
  subtitle: string;
  summary: string;
  content: string;
  whatsappPost: string;
  category: string;
  dateline: string;
  tags: string[];
  people: string[];
  locations: string[];
  imagePrompt: string;
  imageCaption: string;
  readTimeMinutes: number;
  isBreaking?: boolean;
  translations?: TranslationsMap;
}

export interface AgentLogEntry {
  ts: string;
  agent: "ORCHESTRATOR" | "RESEARCH_AGENT" | "WRITER_AGENT" | "MEDIA_AGENT" | "TELEGRAM_AGENT";
  level: "info" | "success" | "warn" | "error";
  message: string;
}

export interface ParsedCommandIntent {
  action: "RESEARCH_AND_CREATE" | "RUN_ACTIVE_PARAMETERS" | "PUBLISH_DRAFTS" | "SEND_LATEST_TELEGRAM";
  topics: string[];
  people: string[];
  locations: string[];
  keywords: string[];
  category: string;
  tone: string;
  maxArticles: number;
  publishImmediately?: boolean;
  sendToTelegram?: boolean;
  isBreaking?: boolean;
  summaryNote: string;
}
