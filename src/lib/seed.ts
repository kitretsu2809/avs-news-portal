import { prisma } from "./prisma";
import { generateArticleMedia } from "./agents/media";
import { formatWhatsAppPost } from "./agents/whatsapp";
import { getRuntimeConfig } from "./settings";

let seededPromise: Promise<void> | null = null;

export async function ensureSeeded(): Promise<void> {
  if (!seededPromise) {
    seededPromise = runSeed().catch((err) => {
      seededPromise = null;
      console.error("Seed error:", err);
    });
  }
  return seededPromise;
}

async function runSeed(): Promise<void> {
  const config = await getRuntimeConfig();

  const paramCount = await prisma.agentParameter.count();
  if (paramCount === 0) {
    await prisma.agentParameter.createMany({
      data: [
        {
          name: "India Policy, Economy & Infrastructure",
          description: "Tracks national governance, digital public infrastructure, RBI policy, and major corridors.",
          topics: "Digital Public Infrastructure, Indian Economy, Semiconductor Policy, Parliament",
          people: "Nirmala Sitharaman, Shaktikanta Das, Ashwini Vaishnaw",
          locations: "New Delhi, Bengaluru, Mumbai, Gujarat",
          keywords: "India policy, RBI, infrastructure, UPI, manufacturing",
          excludeKeywords: "celebrity gossip, lottery",
          category: "National",
          tone: "Authoritative Broadsheet (The Hindu Style)",
          language: "English",
          rssFeeds: "https://www.thehindu.com/news/national/feeder/default.rss",
          maxArticlesPerRun: 2,
          isActive: true,
        },
        {
          name: "AI, DeepTech & Global Innovation",
          description: "Covers frontier AI regulation, Indian startup ecosystem, ISRO missions, and semiconductor supply chains.",
          topics: "Artificial Intelligence, ISRO, Semiconductor, Cloud Computing",
          people: "Sundar Pichai, Demis Hassabis, S. Somanath",
          locations: "Bengaluru, Hyderabad, Silicon Valley, London",
          keywords: "AI regulation, Gemini, space mission, chips, GPU",
          excludeKeywords: "crypto scam",
          category: "Sci-Tech",
          tone: "Analytical Policy Brief",
          language: "English",
          rssFeeds: "https://www.thehindu.com/sci-tech/technology/feeder/default.rss",
          maxArticlesPerRun: 2,
          isActive: true,
        },
        {
          name: "Global Geopolitics & Trade",
          description: "International diplomacy, Indo-Pacific security, energy transitions, and G20 trade.",
          topics: "Geopolitics, Trade Agreements, Clean Energy, Diplomacy",
          people: "S. Jaishankar, Ursula von der Leyen",
          locations: "Geneva, Washington, Tokyo, Brussels",
          keywords: "diplomacy, bilateral trade, summit, supply chain",
          excludeKeywords: "",
          category: "World",
          tone: "Authoritative Broadsheet (The Hindu Style)",
          language: "English",
          rssFeeds: "https://feeds.bbci.co.uk/news/world/rss.xml",
          maxArticlesPerRun: 1,
          isActive: false,
        },
      ],
    });
  }

  const articleCount = await prisma.article.count();
  if (articleCount === 0) {
    const starterArticles = [
      {
        slug: "india-sovereign-ai-compute-corridor-bengaluru-hyderabad",
        title: "India Accelerates Sovereign AI Compute Corridor Across Bengaluru and Hyderabad Tech Hubs",
        subtitle:
          "Public-private GPU clusters and vernacular foundation models anchor Phase-1 digital infrastructure expansion",
        summary:
          "Policy planners and domestic cloud providers have outlined an accelerated rollout of shared GPU compute clusters aimed at lowering inference costs for Indian newsrooms, startups, and public-sector research labs.",
        content: `**NEW DELHI / BENGALURU:** India's push toward sovereign artificial intelligence capacity has entered an operational phase, with technology hubs in Bengaluru and Hyderabad slated to host expanded high-density compute clusters under a public-private co-investment framework.

### Subsidised Compute for Domestic Builders
Officials reviewing the deployment roadmap noted that access to predictable GPU hours remains the single largest bottleneck for regional-language models, civic-tech automation, and media verification tools. Under the updated framework, eligible startups and research consortia will be able to reserve compute capacity at benchmarked rates.

### Implications for Digital Public Infrastructure
Industry observers point out that pairing open API standards with domestic compute mirrors the architectural discipline that powered UPI and Aadhaar. Rather than concentrating capability inside a handful of proprietary silos, the corridor seeks to support interoperable AI agents across governance, healthcare, and independent journalism.

### What Happens Next
Technical working groups are expected to publish procurement benchmarks and energy-efficiency norms for liquid-cooled data centres next quarter, alongside guidelines on provenance watermarking for synthetic media.`,
        category: "Sci-Tech",
        dateline: "NEW DELHI / BENGALURU",
        tags: "Sovereign AI, Compute, Bengaluru, Policy",
        people: "Ashwini Vaishnaw",
        locations: "New Delhi, Bengaluru, Hyderabad",
        isFeatured: true,
        isBreaking: true,
        readTimeMinutes: 4,
      },
      {
        slug: "rbi-liquidity-framework-digital-lending-stability",
        title: "RBI Signals Calibrated Liquidity Stance Amid Steady Domestic Credit Demand",
        subtitle:
          "Central bank emphasises inflation vigilance while safeguarding rural and MSME credit transmission",
        summary:
          "The Reserve Bank of India reiterated its commitment to durable price stability while ensuring productive sectors face no abrupt liquidity friction during the fiscal quarter.",
        content: `**MUMBAI:** Reviewing macroeconomic indicators at Mint Road, senior monetary policy officials underscored that headline inflation trajectories must remain anchored even as domestic manufacturing and services post resilient expansion.

### Balancing Growth and Price Stability
Economists tracking money-market operations observed that fine-tuning repo auctions has kept overnight call rates closely aligned with the policy corridor. MSME borrowers and infrastructure financiers continue to benefit from improved bank balance sheets.

### Global Spillover Watch
With energy markets and major central bank rate paths remaining sensitive to geopolitical developments, the central bank stressed that external buffers and foreign exchange reserves remain robust.`,
        category: "Business",
        dateline: "MUMBAI",
        tags: "RBI, Economy, Markets, MSME",
        people: "Shaktikanta Das",
        locations: "Mumbai",
        isFeatured: false,
        isBreaking: false,
        readTimeMinutes: 3,
      },
      {
        slug: "indo-pacific-maritime-logistics-clean-port-corridors",
        title: "Indo-Pacific Partners Expand Green Maritime Corridors and Port Digitisation Pact",
        subtitle:
          "New customs interoperability standards aim to trim container turnaround times across regional hubs",
        summary:
          "Trade ministries from key Indo-Pacific economies concluded talks on harmonising electronic bills of lading and shore-power infrastructure for commercial shipping.",
        content: `**SINGAPORE / CHENNAI:** Maritime authorities and trade envoys have agreed to pilot paperless port-clearance corridors connecting major Indian eastern coast terminals with Southeast Asian transshipment hubs.

### Cutting Customs Friction
Port operators estimate that real-time digital manifest sharing can reduce vessel dwell times by up to 18 hours per call, lowering demurrage costs for electronics and pharmaceutical exporters.`,
        category: "World",
        dateline: "SINGAPORE",
        tags: "Indo-Pacific, Trade, Maritime, Ports",
        people: "S. Jaishankar",
        locations: "Singapore, Chennai",
        isFeatured: false,
        isBreaking: false,
        readTimeMinutes: 3,
      },
      {
        slug: "autonomous-newsrooms-verification-standards-phase-one",
        title: "Editorial Note: How Autonomous Verification Agents Strengthen Independent Broadsheets",
        subtitle:
          "Why human-in-the-loop newsrooms pair real-time RSS intelligence with transparent source attribution",
        summary:
          "As digital news cycles compress into minutes, structured AI research pipelines allow lean editorial desks to monitor beats, verify primary sources, and deliver multi-channel dispatches without sacrificing rigour.",
        content: `**CHENNAI:** Modern newsrooms face a dual challenge: tracking breaking developments across dozens of beats simultaneously while preserving the analytical depth expected of a classic broadsheet.

### Multi-Agent Discipline
By separating live wire research, editorial framing, visual production, and instant Telegram or WhatsApp distribution into distinct auditable stages, editors retain complete command over tone, parameters, and final publication approval.`,
        category: "Opinion",
        dateline: "CHENNAI",
        tags: "Journalism, AI Agents, Editorial, Verification",
        people: "",
        locations: "Chennai",
        isFeatured: false,
        isBreaking: false,
        readTimeMinutes: 3,
      },
      {
        slug: "states-urban-transit-electric-bus-grid-expansion",
        title: "Southern States Fast-Track Electric Bus Corridors and Multimodal Metro Links",
        subtitle:
          "Joint procurement pools cut per-kilometre operating costs for tier-two municipal fleets",
        summary:
          "Transport corporations across Tamil Nadu, Karnataka, and Telangana are integrating unified smart-card ticketing with high-capacity depot charging infrastructure.",
        content: `**HYDERABAD / CHENNAI:** Municipal transport planners have unveiled coordinated fleet electrification targets designed to link suburban rail and metro stations with zero-emission feeder buses.

### Commuter-First Scheduling
Real-time telemetry feeds from buses are being opened to commuter apps to improve reliability during peak monsoon and office hours.`,
        category: "States",
        dateline: "HYDERABAD",
        tags: "Transit, EV, States, Urban Mobility",
        people: "",
        locations: "Hyderabad, Chennai, Bengaluru",
        isFeatured: false,
        isBreaking: false,
        readTimeMinutes: 3,
      },
      {
        slug: "national-rail-freight-automated-signalling-upgrade",
        title: "Railways Rolls Out Kavach Safety and Automated Freight Signalling on Trunk Routes",
        subtitle:
          "High-density Delhi-Mumbai and Howrah corridors see stepped-up trackside sensor deployment",
        summary:
          "Railway engineering teams have completed trial stretches of upgraded cab-signalling systems intended to boost both passenger safety margins and freight average speeds.",
        content: `**NEW DELHI:** Senior railway board engineers confirmed that continuous trackside radio-frequency relays are being commissioned across priority trunk routes, enabling tighter headway between express passenger trains and container rakes.`,
        category: "National",
        dateline: "NEW DELHI",
        tags: "Railways, Infrastructure, Kavach, Safety",
        people: "Ashwini Vaishnaw",
        locations: "New Delhi, Mumbai",
        isFeatured: false,
        isBreaking: false,
        readTimeMinutes: 3,
      },
    ];

    for (let idx = 0; idx < starterArticles.length; idx++) {
      const s = starterArticles[idx];
      const media = await generateArticleMedia({
        slug: s.slug,
        title: s.title,
        category: s.category,
        dateline: s.dateline,
        siteName: config.siteName,
        imagePrompt: s.title,
      });

      const whatsappPost = formatWhatsAppPost({
        siteName: config.siteName,
        category: s.category,
        dateline: s.dateline,
        title: s.title,
        summary: s.summary,
        articleUrl: `${config.siteUrl}/news/${s.slug}`,
        tags: s.tags.split(",").map((t) => t.trim()),
        isBreaking: s.isBreaking,
      });

      await prisma.article.create({
        data: {
          slug: s.slug,
          title: s.title,
          subtitle: s.subtitle,
          summary: s.summary,
          content: s.content,
          whatsappPost,
          category: s.category,
          dateline: s.dateline,
          tags: s.tags,
          people: s.people,
          locations: s.locations,
          sourceUrls: JSON.stringify([
            {
              title: "Starter Editorial Sample — Ready for Live Agent Runs",
              url: "https://localhost:3000",
              source: "AVS Newsroom Starter Desk",
              publishedAt: new Date().toISOString(),
            },
          ]),
          imageUrl: media.imageUrl,
          imageCaption: `Editorial Graphic — ${s.category} Desk`,
          authorAgent: "AVS Newsroom Desk",
          status: "PUBLISHED",
          isFeatured: s.isFeatured,
          isBreaking: s.isBreaking,
          readTimeMinutes: s.readTimeMinutes,
          publishedAt: new Date(Date.now() - idx * 3600 * 1000),
        },
      });
    }
  }
}
