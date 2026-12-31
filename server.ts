import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import { z } from 'zod';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '1mb' }));

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY' || apiKey.trim() === '') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function handleAiError(res: Response, error: unknown, context: string) {
  console.error(`[Gemini ${context}]`, error);
  const message = error instanceof Error ? error.message : 'AI service request failed';
  const status =
    message.includes('API_KEY_INVALID') || message.includes('PERMISSION_DENIED')
      ? 403
      : message.includes('RESOURCE_EXHAUSTED')
        ? 429
        : 502;
  res.status(status).json({ error: message });
}

// ============================================================================
// Health check
// ============================================================================
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({
    ok: true,
    service: 'sellora-api',
    geminiConfigured: Boolean(getGeminiClient()),
    timestamp: new Date().toISOString(),
  });
});

// ============================================================================
// AI Features (Gemini via Interactions API, strictly server-side)
// ============================================================================
const productDescSchema = z.object({
  title: z.string().min(2).max(160),
  category: z.string().min(1).max(80).default('General'),
  highlights: z.string().max(500).optional().default(''),
  tone: z.enum(['editorial', 'concise', 'luxury', 'playful']).optional().default('editorial'),
});

app.post('/api/ai/product-description', async (req: Request, res: Response) => {
  const parsed = productDescSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid product details provided.' });
    return;
  }

  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({
      error:
        'Gemini API key is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets to enable live AI generation.',
    });
    return;
  }

  try {
    const { title, category, highlights, tone } = parsed.data;
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction:
        'You are a senior e-commerce copywriter for Sellora merchants. Write clear, persuasive, honest product descriptions in 2-3 short sentences without hype or fabricated certifications.',
      input: `Write a ${tone} product description for "${title}" in category "${category}".${
        highlights ? ` Key details: ${highlights}.` : ''
      }`,
      store: false,
    });
    res.json({ description: (interaction.output_text || '').trim() });
  } catch (error) {
    handleAiError(res, error, 'product-description');
  }
});

const seoSchema = z.object({
  title: z.string().min(2).max(160),
  category: z.string().max(80).optional().default(''),
  description: z.string().max(1000).optional().default(''),
});

app.post('/api/ai/seo', async (req: Request, res: Response) => {
  const parsed = seoSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid SEO input.' });
    return;
  }

  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({
      error:
        'Gemini API key is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets.',
    });
    return;
  }

  try {
    const { title, category, description } = parsed.data;
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction:
        'Return strictly valid JSON containing an SEO title (max 60 chars), meta description (max 155 chars), and 5 concise keywords.',
      input: `Generate SEO metadata for product "${title}" (Category: ${category || 'Retail'}). Description: ${
        description || 'N/A'
      }`,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            seoTitle: { type: 'string' },
            metaDescription: { type: 'string' },
            keywords: { type: 'array', items: { type: 'string' } },
          },
          required: ['seoTitle', 'metaDescription', 'keywords'],
        },
      },
      store: false,
    });
    const parsedJson = JSON.parse((interaction.output_text || '{}').trim());
    res.json(parsedJson);
  } catch (error) {
    handleAiError(res, error, 'seo');
  }
});

const captionSchema = z.object({
  topic: z.string().min(2).max(300),
  channel: z.enum(['Instagram', 'Email', 'WhatsApp', 'X']).default('Instagram'),
  storeName: z.string().max(120).optional().default('Sellora Store'),
});

app.post('/api/ai/marketing-caption', async (req: Request, res: Response) => {
  const parsed = captionSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid marketing caption input.' });
    return;
  }

  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({
      error:
        'Gemini API key is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets.',
    });
    return;
  }

  try {
    const { topic, channel, storeName } = parsed.data;
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction:
        'You are a modern DTC marketing copywriter. Produce one clean, ready-to-post campaign caption suited to the requested channel with a clear call to action.',
      input: `Brand: ${storeName}. Channel: ${channel}. Campaign topic: ${topic}.`,
      store: false,
    });
    res.json({ caption: (interaction.output_text || '').trim() });
  } catch (error) {
    handleAiError(res, error, 'marketing-caption');
  }
});

const assistantSchema = z.object({
  prompt: z.string().min(2).max(1000),
  storeContext: z.string().max(600).optional().default(''),
});

app.post('/api/ai/store-assistant', async (req: Request, res: Response) => {
  const parsed = assistantSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please enter a valid question.' });
    return;
  }

  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({
      error:
        'Gemini API key is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets.',
    });
    return;
  }

  try {
    const { prompt, storeContext } = parsed.data;
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction:
        'You are the Sellora Store Setup Assistant. Give actionable, concise merchant advice covering catalog structure, conversion layout, shipping rules, and launch readiness. Use short paragraphs or crisp bullets.',
      input: `${storeContext ? `Store context: ${storeContext}\n` : ''}Question: ${prompt}`,
      store: false,
    });
    res.json({ reply: (interaction.output_text || '').trim() });
  } catch (error) {
    handleAiError(res, error, 'store-assistant');
  }
});

const themeSuggestSchema = z.object({
  businessType: z.string().min(2).max(200),
  vibe: z.string().max(200).optional().default('minimal editorial'),
  themes: z
    .array(
      z.object({
        id: z.string(),
        name: z.string(),
        category: z.string(),
        price: z.number(),
        description: z.string(),
      }),
    )
    .max(25),
});

app.post('/api/ai/theme-suggestions', async (req: Request, res: Response) => {
  const parsed = themeSuggestSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid theme suggestion request.' });
    return;
  }

  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({
      error:
        'Gemini API key is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets.',
    });
    return;
  }

  try {
    const { businessType, vibe, themes } = parsed.data;
    const catalogList = themes
      .map((t) => `${t.id}: ${t.name} (${t.category}, $${t.price}) — ${t.description}`)
      .join('\n');
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction:
        'Recommend the top 3 matching theme IDs from the provided list for the merchant store. Explain briefly why each fits. Return strictly valid JSON.',
      input: `Business: ${businessType}. Aesthetic: ${vibe}.\nAvailable themes:\n${catalogList}`,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            recommendations: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  themeId: { type: 'string' },
                  reason: { type: 'string' },
                },
                required: ['themeId', 'reason'],
              },
            },
          },
          required: ['recommendations'],
        },
      },
      store: false,
    });
    const parsedJson = JSON.parse((interaction.output_text || '{"recommendations":[]}').trim());
    res.json(parsedJson);
  } catch (error) {
    handleAiError(res, error, 'theme-suggestions');
  }
});

const supportChatSchema = z.object({
  messages: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        text: z.string().min(1).max(1500),
      }),
    )
    .min(1)
    .max(16),
  siteContext: z.string().max(2000).optional().default(''),
});

app.post('/api/ai/support-chat', async (req: Request, res: Response) => {
  const parsed = supportChatSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please enter a valid message.' });
    return;
  }

  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({
      error:
        'Gemini AI support is waiting for an API key in Settings > Secrets. Meanwhile, reach our team using the phone number or email above.',
    });
    return;
  }

  try {
    const { messages, siteContext } = parsed.data;
    const latest = messages[messages.length - 1];
    const prior = messages.slice(0, -1);
    const transcript = prior
      .map((m) => `${m.role === 'user' ? 'User' : 'Support Assistant'}: ${m.text}`)
      .join('\n');

    const systemInstruction = [
      'You are the official Sellora Website Support Assistant.',
      'Answer clearly, concisely, and helpfully using ONLY facts about Sellora below and in Live Site Context.',
      'Match the user language automatically: if the user writes in Roman Urdu (e.g. "payment kese krain", "plans kya hain"), reply in friendly, clear Roman Urdu. If the user writes in English, reply in English.',
      'Keep answers short (2–5 concise sentences or crisp bullet points). Do not invent features, policies, or prices that are not listed.',
      'Sellora Platform Facts:',
      '- Launch Status: Launching country-wise starting with Pakistan (PKR) live first. Other countries (UAE, Saudi Arabia, UK, USA, Canada, Qatar, Oman, Germany, France, Australia, Turkey, Malaysia, Singapore) are controlled by Admin in Super Admin > Launch Countries (online / beta / offline).',
      '- Registration Fee: FREE ($0 USD) — there is NO registration fee. Merchants claim a free .sellora.shop subdomain instantly.',
      '- Pricing Plans (all include a 3-day free trial; yearly billing saves 18%):',
      '  * Basic (For solo entrepreneurs): $2 USD/mo for the first 6 months, then $9.9/mo (annual $8.1/mo). Up to 250 products, 1 staff, 5 free themes, built-in SEO & commerce AI, credits up to $3,500.',
      '  * Starter (For small teams): $29.9/mo (annual $24.5/mo). Up to 1,000 products, 5 staff, custom domain, coupons, Essential Pro themes ($5–$9) ready, credits up to $5,000.',
      '  * Advanced (For global reach): $199/mo (annual $163/mo). Up to 5,000 products, 15 staff, live 3rd-party shipping rates (18 country-scoped couriers), 155+ currencies, all 20 free & pro themes included, 7 dropshipping suppliers, credits up to $7,000.',
      '  * Plus (For complex businesses): $999/mo (annual $819/mo). Up to 50,000 products, unlimited staff, scheduled launches, priority 24/7 phone support, unlimited B2B catalogs, customizable checkout.',
      '- Themes: 20 storefront themes (5 Free $0, 5 Essential Pro $5–$9, 5 Growth Pro $12–$18, 5 Signature Pro $20–$30). Merchants and admins can edit/customize any theme or import custom JSON theme packages.',
      '- Pakistan Manual Payments & Auto-Unlock: Users can pay subscription plans or paid theme unlocks via EasyPaisa, JazzCash, or Bank Account transfer and upload their payment receipt screenshot + Transaction ID (TID). After Admin reviews and approves the receipt in Super Admin > Payment Approvals, the paid plan or theme unlocks automatically.',
      '- Social Media Sharing & AI Ads: Every listed product can be shared directly to TikTok, Instagram, Facebook, and WhatsApp. Inside Marketing > AI Ad Studio (Google Flow), merchants can generate full AI ad scripts, scene-by-scene video storyboards, and Google Flow visual prompts for any listed product, and configure Meta (Facebook/Instagram) and TikTok Pixel/CAPI campaign launch setups.',
      '- Reviews: Storefronts support customer reviews with image/photo uploads (up to 3 photos).',
      '- Country-Locked Delivery, Airway Bills & Couriers: Every shop delivers strictly inside its registered country. Pakistan shops see 6 domestic couriers (TCS Express, Leopards Courier, Trax Logistics, PostEx, M&P, Call Courier) and Pakistan cities; US, UK, UAE, and Canada shops see their own domestic couriers (UPS, FedEx, USPS, Royal Mail, Evri, DPD UK, Aramex, Quiqup, SMSA, Canada Post, Purolator, DHL Express — 18 total). Airway bills (preview, print, PDF) and checkout city selectors stay scoped to the shop country. Dropshipping includes 7 suppliers (Amazon SP-API, CJdropshipping, Zambeel, AliExpress, Temu, eBay, Shopify Bridge) in sandbox-ready mode.',
      '- Sellora vs Shopify: Sellora is simpler and includes built-in features Shopify charges extra apps for — $0 registration fee, Basic $2/mo for 6 months (then $9.9 vs Shopify $22–$39/mo), native EasyPaisa/JazzCash/Bank receipt approval, 18 built-in domestic couriers (incl. 6 Pakistan couriers) & airway bills, built-in Google Flow AI Ad Studio, Meta & TikTok setup, photo reviews, 1-click social share, and 7 dropshipping suppliers.',
      '- Currencies: Supports 155+ global currencies including PKR and USD.',
      '- If a user asks something unrelated to Sellora or needs manual account/payment verification, politely direct them to the Sellora support phone number, WhatsApp, or email provided in Live Site Context.',
    ].join('\n');

    const inputText = `${siteContext ? `Live Site Context:\n${siteContext}\n\n` : ''}${
      transcript ? `Previous Conversation:\n${transcript}\n\n` : ''
    }User Question: ${latest.text}`;

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction: systemInstruction,
      input: inputText,
      generation_config: { thinking_level: 'low' },
      store: false,
    });
    res.json({ reply: (interaction.output_text || '').trim() });
  } catch (error) {
    handleAiError(res, error, 'support-chat');
  }
});

const adCreativeSchema = z.object({
  productTitle: z.string().min(2).max(160),
  category: z.string().max(80).optional().default('General'),
  price: z.number().min(0),
  currency: z.string().max(8).optional().default('USD'),
  description: z.string().max(1000).optional().default(''),
  storeName: z.string().max(120).optional().default('Sellora Store'),
  platform: z.enum(['meta', 'tiktok', 'both']).default('both'),
  objective: z.enum(['sales', 'traffic', 'awareness', 'cod_leads']).default('sales'),
  audience: z.string().max(300).optional().default('Pakistan online shoppers age 18-45'),
  language: z.enum(['en', 'roman_urdu', 'bilingual']).default('bilingual'),
  budgetUsd: z.number().min(1).max(100000).default(15),
});

app.post('/api/ai/ad-creative', async (req: Request, res: Response) => {
  const parsed = adCreativeSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid ad studio input details.' });
    return;
  }

  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({
      error:
        'Gemini API key is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets to generate AI ads and Google Flow video prompts.',
    });
    return;
  }

  try {
    const d = parsed.data;
    const langGuide =
      d.language === 'roman_urdu'
        ? 'Write hook, primaryText, headline, description, voiceover, and onScreenText in natural, persuasive Roman Urdu.'
        : d.language === 'en'
          ? 'Write all ad copy in crisp, high-converting English.'
          : 'Write the hook & primaryText in engaging Bilingual English + Roman Urdu mix (ideal for Pakistan audiences), and keep visualPrompt in detailed English for Google Flow.';

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction: [
        'You are an expert performance marketer and Google Flow AI Video Director for e-commerce brands.',
        'Generate a complete, ready-to-launch paid ad creative package tailored for Meta Ads (Facebook/Instagram) and/or TikTok Ads.',
        'The visualPrompt MUST be a rich cinematic prompt ready to paste directly into Google Flow (Veo) to generate a product commercial video.',
        'videoStoryboard must have exactly 4 short scenes (0-3s Hook, 3-8s Problem/Reveal, 8-13s Features/Proof, 13-16s CTA) with realistic camera directions.',
        langGuide,
        'Return strictly valid JSON matching the requested schema. Do not invent fake discounts or false certifications.',
      ].join('\n'),
      input: [
        `Store: ${d.storeName}`,
        `Product: ${d.productTitle} (Category: ${d.category})`,
        `Price: ${d.currency} ${d.price}`,
        `Description: ${d.description || 'Quality e-commerce item'}`,
        `Platform: ${d.platform.toUpperCase()}`,
        `Objective: ${d.objective}`,
        `Target Audience: ${d.audience}`,
        `Daily Budget: $${d.budgetUsd} USD/day`,
      ].join('\n'),
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            campaignName: { type: 'string' },
            hook: { type: 'string' },
            primaryText: { type: 'string' },
            headline: { type: 'string' },
            description: { type: 'string' },
            cta: { type: 'string' },
            hashtags: { type: 'array', items: { type: 'string' } },
            visualPrompt: { type: 'string' },
            videoStoryboard: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  scene: { type: 'string' },
                  timing: { type: 'string' },
                  visualPrompt: { type: 'string' },
                  voiceover: { type: 'string' },
                  onScreenText: { type: 'string' },
                },
                required: ['scene', 'timing', 'visualPrompt', 'voiceover', 'onScreenText'],
              },
            },
            targeting: {
              type: 'object',
              properties: {
                ageRange: { type: 'string' },
                gender: { type: 'string' },
                locations: { type: 'string' },
                interests: { type: 'array', items: { type: 'string' } },
              },
              required: ['ageRange', 'gender', 'locations', 'interests'],
            },
            placementTip: { type: 'string' },
            budgetSplit: { type: 'string' },
          },
          required: [
            'campaignName',
            'hook',
            'primaryText',
            'headline',
            'description',
            'cta',
            'hashtags',
            'visualPrompt',
            'videoStoryboard',
            'targeting',
            'placementTip',
            'budgetSplit',
          ],
        },
      },
      store: false,
    });
    const parsedJson = JSON.parse((interaction.output_text || '{}').trim());
    res.json(parsedJson);
  } catch (error) {
    handleAiError(res, error, 'ad-creative');
  }
});

// ============================================================================
// Payment Provider Abstraction (Honest Sandbox / Manual Modes)
// ============================================================================
app.get('/api/payments/providers', (_req: Request, res: Response) => {
  res.json({
    providers: [
      {
        id: 'stripe',
        name: 'Stripe',
        mode: process.env.STRIPE_SECRET_KEY ? 'live' : 'sandbox',
        configured: Boolean(process.env.STRIPE_SECRET_KEY),
        region: 'Global (USD/EUR/GBP/CAD/AED)',
        note: 'Integration-ready adapter. Requires STRIPE_SECRET_KEY on the server.',
      },
      {
        id: 'paypal',
        name: 'PayPal Checkout',
        mode: process.env.PAYPAL_CLIENT_ID ? 'live' : 'sandbox',
        configured: Boolean(process.env.PAYPAL_CLIENT_ID && process.env.PAYPAL_CLIENT_SECRET),
        region: 'Global (200+ markets)',
        note: 'Integration-ready adapter. Requires PAYPAL_CLIENT_ID & PAYPAL_CLIENT_SECRET.',
      },
      {
        id: 'cod',
        name: 'Cash on Delivery (COD)',
        mode: 'manual',
        configured: true,
        region: 'Global (Eligible Zones)',
        note: 'Collect cash upon courier delivery. Order remains Pending until settled.',
      },
      {
        id: 'easypaisa',
        name: 'EasyPaisa (Pakistan)',
        mode: 'manual',
        configured: true,
        region: 'Pakistan (PKR Wallet / App)',
        note: 'Transfer to our EasyPaisa account and upload your receipt screenshot with TID. Admin approval unlocks your paid step automatically.',
      },
      {
        id: 'jazzcash',
        name: 'JazzCash (Pakistan)',
        mode: 'manual',
        configured: true,
        region: 'Pakistan (PKR Wallet / App)',
        note: 'Transfer to our JazzCash account and upload your receipt screenshot with TID. Admin approval unlocks your paid step automatically.',
      },
      {
        id: 'bank_transfer',
        name: 'Bank Account Transfer',
        mode: 'manual',
        configured: true,
        region: 'Pakistan & Global (IBAN / Wire)',
        note: 'Transfer funds to our bank account and upload the receipt screenshot & reference ID for admin verification.',
      },
    ],
  });
});

const paymentIntentSchema = z.object({
  provider: z.enum(['cod', 'easypaisa', 'jazzcash', 'bank_transfer', 'paypal', 'stripe']),
  amount: z.number().positive(),
  currency: z.string().min(3).max(6).default('USD'),
  orderNumber: z.string().min(2).max(40),
});

app.post('/api/payments/create-intent', (req: Request, res: Response) => {
  const parsed = paymentIntentSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid payment request payload.' });
    return;
  }

  const { provider, amount, currency, orderNumber } = parsed.data;
  const reference = `SBX-${provider.toUpperCase()}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;

  // Never simulate a successful live payment capture.
  const isManual =
    provider === 'cod' ||
    provider === 'bank_transfer' ||
    provider === 'easypaisa' ||
    provider === 'jazzcash';
  const labelMap: Record<string, string> = {
    cod: 'Cash on Delivery',
    easypaisa: 'EasyPaisa',
    jazzcash: 'JazzCash',
    bank_transfer: 'Bank Account Transfer',
  };
  res.json({
    provider,
    orderNumber,
    amount,
    currency,
    reference,
    mode: isManual ? 'manual' : 'sandbox',
    paymentStatus: isManual ? 'Pending' : 'Sandbox Pending',
    notice: isManual
      ? `Manual ${labelMap[provider] || provider} order logged. Confirm payment after receipt verification.`
      : `Sandbox mode active for ${provider}. No real charge was made; connect live credentials on the server to process real payments.`,
  });
});

// ============================================================================
// Shipping & Courier Planning (Global)
// ============================================================================
app.get('/api/shipping/couriers', (_req: Request, res: Response) => {
  res.json({
    couriers: [
      {
        id: 'tcs',
        name: 'TCS Express',
        country: 'PK',
        region: 'Pakistan Nationwide (COD & Overnight)',
        status: 'Integration-ready',
        mode: process.env.TCS_API_KEY ? 'live' : 'sandbox',
        baseRatePkr: 1.4,
        perKgPkr: 0.75,
        codFeePkr: 0.25,
        slaDays: '1–3 working days',
        trackingTemplate: 'https://www.tcsexpress.com/track/{tracking}',
        envHint: 'TCS_CLIENT_ID & TCS_API_KEY',
      },
      {
        id: 'leopards',
        name: 'Leopards Courier',
        country: 'PK',
        region: 'Pakistan Nationwide (Overnight & COD)',
        status: 'Integration-ready',
        mode: process.env.LEOPARDS_API_KEY ? 'live' : 'sandbox',
        baseRatePkr: 1.25,
        perKgPkr: 0.7,
        codFeePkr: 0.2,
        slaDays: '2–4 working days',
        trackingTemplate: 'https://www.leopardscourier.com/tracking?track_numbers={tracking}',
        envHint: 'LEOPARDS_API_KEY & LEOPARDS_API_PASSWORD',
      },
      {
        id: 'trax',
        name: 'Trax Logistics',
        country: 'PK',
        region: 'Pakistan E-Commerce COD (Sonic)',
        status: 'Integration-ready',
        mode: process.env.TRAX_API_TOKEN ? 'live' : 'sandbox',
        baseRatePkr: 1.15,
        perKgPkr: 0.65,
        codFeePkr: 0.2,
        slaDays: '1–3 working days',
        trackingTemplate: 'https://sonic.pk/tracking?tracking_number={tracking}',
        envHint: 'TRAX_API_TOKEN',
      },
      {
        id: 'postex',
        name: 'PostEx',
        country: 'PK',
        region: 'Pakistan Instant COD & Courier',
        status: 'Integration-ready',
        mode: process.env.POSTEX_API_TOKEN ? 'live' : 'sandbox',
        baseRatePkr: 1.2,
        perKgPkr: 0.65,
        codFeePkr: 0.18,
        slaDays: '2–4 working days',
        trackingTemplate: 'https://postex.pk/tracking?cn={tracking}',
        envHint: 'POSTEX_API_TOKEN',
      },
      {
        id: 'mnp',
        name: 'M&P (Muller & Phipps)',
        country: 'PK',
        region: 'Pakistan Express & COD Logistics',
        status: 'Integration-ready',
        mode: process.env.MNP_USERNAME ? 'live' : 'sandbox',
        baseRatePkr: 1.3,
        perKgPkr: 0.72,
        codFeePkr: 0.22,
        slaDays: '2–4 working days',
        trackingTemplate: 'https://www.mulphilog.com/tracking/{tracking}',
        envHint: 'MNP_USERNAME & MNP_PASSWORD',
      },
      {
        id: 'callcourier',
        name: 'Call Courier',
        country: 'PK',
        region: 'Pakistan Economy & Nationwide COD',
        status: 'Integration-ready',
        mode: process.env.CALLCOURIER_LOGIN_ID ? 'live' : 'sandbox',
        baseRatePkr: 1.1,
        perKgPkr: 0.6,
        codFeePkr: 0.18,
        slaDays: '2–5 working days',
        trackingTemplate: 'https://callcourier.com.pk/tracking/?tc={tracking}',
        envHint: 'CALLCOURIER_LOGIN_ID',
      },
      {
        id: 'ups',
        name: 'UPS',
        country: 'US',
        region: 'USA Nationwide & Global',
        status: 'Integration-ready',
        mode: process.env.UPS_CLIENT_ID ? 'live' : 'sandbox',
        baseRatePkr: 10,
        perKgPkr: 3.5,
        codFeePkr: 0,
        slaDays: '2–5 business days',
        trackingTemplate: 'https://www.ups.com/track?tracknum={tracking}',
        envHint: 'UPS_CLIENT_ID & UPS_CLIENT_SECRET',
      },
      {
        id: 'fedex',
        name: 'FedEx',
        country: 'US',
        region: 'USA Express & Ground',
        status: 'Integration-ready',
        mode: process.env.FEDEX_CLIENT_ID ? 'live' : 'sandbox',
        baseRatePkr: 10.6,
        perKgPkr: 3.8,
        codFeePkr: 0,
        slaDays: '1–4 business days',
        trackingTemplate: 'https://www.fedex.com/fedextrack/?trknbr={tracking}',
        envHint: 'FEDEX_CLIENT_ID & FEDEX_CLIENT_SECRET',
      },
      {
        id: 'usps',
        name: 'USPS',
        country: 'US',
        region: 'USA Priority & Ground Advantage',
        status: 'Integration-ready',
        mode: process.env.USPS_CLIENT_ID ? 'live' : 'sandbox',
        baseRatePkr: 7,
        perKgPkr: 2.5,
        codFeePkr: 0,
        slaDays: '3–6 business days',
        trackingTemplate: 'https://tools.usps.com/go/TrackConfirmAction?tLabels={tracking}',
        envHint: 'USPS_CLIENT_ID & USPS_CLIENT_SECRET',
      },
      {
        id: 'royalmail',
        name: 'Royal Mail',
        country: 'UK',
        region: 'United Kingdom (Tracked 24/48)',
        status: 'Integration-ready',
        mode: process.env.ROYALMAIL_API_KEY ? 'live' : 'sandbox',
        baseRatePkr: 6,
        perKgPkr: 2.2,
        codFeePkr: 0,
        slaDays: '1–3 working days',
        trackingTemplate: 'https://www.royalmail.com/track-your-item#/tracking-results/{tracking}',
        envHint: 'ROYALMAIL_API_KEY',
      },
      {
        id: 'evri',
        name: 'Evri (Hermes UK)',
        country: 'UK',
        region: 'United Kingdom Parcels',
        status: 'Integration-ready',
        mode: process.env.EVRI_API_KEY ? 'live' : 'sandbox',
        baseRatePkr: 5,
        perKgPkr: 2,
        codFeePkr: 0,
        slaDays: '2–4 working days',
        trackingTemplate: 'https://www.evri.com/track/parcel/{tracking}',
        envHint: 'EVRI_CLIENT_ID & EVRI_API_KEY',
      },
      {
        id: 'dpduk',
        name: 'DPD UK',
        country: 'UK',
        region: 'UK Next-Day & Europe',
        status: 'Integration-ready',
        mode: process.env.DPD_UK_USERNAME ? 'live' : 'sandbox',
        baseRatePkr: 6.85,
        perKgPkr: 2.6,
        codFeePkr: 0,
        slaDays: '1–2 working days',
        trackingTemplate: 'https://www.dpd.co.uk/tracking/quicktrack.do?search.parcelCode={tracking}',
        envHint: 'DPD_UK_USERNAME & DPD_UK_PASSWORD',
      },
      {
        id: 'aramex',
        name: 'Aramex',
        country: 'UAE',
        region: 'UAE & GCC (COD + Prepaid)',
        status: 'Integration-ready',
        mode: process.env.ARAMEX_USERNAME ? 'live' : 'sandbox',
        baseRatePkr: 5.25,
        perKgPkr: 2.1,
        codFeePkr: 1.5,
        slaDays: '1–3 working days',
        trackingTemplate: 'https://www.aramex.com/track/results?ShipmentNumber={tracking}',
        envHint: 'ARAMEX_USERNAME, ARAMEX_PASSWORD & ARAMEX_ACCOUNT_NO',
      },
      {
        id: 'quiqup',
        name: 'Quiqup UAE',
        country: 'UAE',
        region: 'Dubai · Abu Dhabi · Sharjah',
        status: 'Integration-ready',
        mode: process.env.QUIQUP_CLIENT_ID ? 'live' : 'sandbox',
        baseRatePkr: 4.5,
        perKgPkr: 1.6,
        codFeePkr: 1.2,
        slaDays: 'Same-day / Next-day',
        trackingTemplate: 'https://track.quiqup.com/{tracking}',
        envHint: 'QUIQUP_CLIENT_ID & QUIQUP_CLIENT_SECRET',
      },
      {
        id: 'smsa',
        name: 'SMSA Express',
        country: 'UAE',
        region: 'UAE & Saudi Arabia (GCC)',
        status: 'Integration-ready',
        mode: process.env.SMSA_PASSKEY ? 'live' : 'sandbox',
        baseRatePkr: 5.6,
        perKgPkr: 2.2,
        codFeePkr: 1.35,
        slaDays: '2–4 working days',
        trackingTemplate: 'https://www.smsaexpress.com/track/{tracking}',
        envHint: 'SMSA_PASSKEY',
      },
      {
        id: 'canadapost',
        name: 'Canada Post',
        country: 'CA',
        region: 'Canada Nationwide',
        status: 'Integration-ready',
        mode: process.env.CANADAPOST_API_USER ? 'live' : 'sandbox',
        baseRatePkr: 8.6,
        perKgPkr: 3.2,
        codFeePkr: 0,
        slaDays: '2–6 business days',
        trackingTemplate: 'https://www.canadapost-postescanada.ca/track-reperage/en#/search?searchFor={tracking}',
        envHint: 'CANADAPOST_API_USER & CANADAPOST_API_PASSWORD',
      },
      {
        id: 'purolator',
        name: 'Purolator',
        country: 'CA',
        region: 'Canada Express & Ground',
        status: 'Integration-ready',
        mode: process.env.PUROLATOR_KEY ? 'live' : 'sandbox',
        baseRatePkr: 9.5,
        perKgPkr: 3.4,
        codFeePkr: 0,
        slaDays: '1–4 business days',
        trackingTemplate: 'https://www.purolator.com/en/shipping/tracker?pin={tracking}',
        envHint: 'PUROLATOR_KEY & PUROLATOR_PASSWORD',
      },
      {
        id: 'dhl',
        name: 'DHL Express',
        country: 'GLOBAL',
        region: 'Worldwide Cross-Border (220+ countries)',
        status: 'Integration-ready',
        mode: process.env.DHL_API_KEY ? 'live' : 'sandbox',
        baseRatePkr: 17.25,
        perKgPkr: 7.5,
        codFeePkr: 0,
        slaDays: '3–7 working days',
        trackingTemplate: 'https://www.dhl.com/global-en/home/tracking.html?tracking-id={tracking}',
        envHint: 'DHL_API_KEY & DHL_ACCOUNT_NO',
      },
    ],
  });
});

const bookShipmentSchema = z.object({
  courierId: z.string().min(2).max(40),
  courierName: z.string().min(2).max(80),
  orderId: z.string().min(2).max(40),
  consigneeName: z.string().min(2).max(120),
  city: z.string().min(2).max(80),
  pickupCity: z.string().min(2).max(80).default('New York'),
  weightKg: z.number().positive().max(100).default(1),
  codAmountPkr: z.number().min(0).default(0),
  baseRatePkr: z.number().min(0).default(10),
  perKgPkr: z.number().min(0).default(3.5),
  codFeePkr: z.number().min(0).default(0),
});

app.post('/api/shipping/book-shipment', (req: Request, res: Response) => {
  const parsed = bookShipmentSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid consignment booking details.' });
    return;
  }

  const d = parsed.data;
  const isSameCity = d.pickupCity.trim().toLowerCase() === d.city.trim().toLowerCase();
  const extraKg = Math.max(0, Math.ceil(d.weightKg) - 1);
  const base = isSameCity ? Number((d.baseRatePkr * 0.85).toFixed(2)) : d.baseRatePkr;
  const shippingFeePkr = Number((base + extraKg * d.perKgPkr + (d.codAmountPkr > 0 ? d.codFeePkr : 0)).toFixed(2));
  const prefix = d.courierId.toUpperCase().slice(0, 4);
  const trackingNumber = `SBX-${prefix}-${crypto.randomInt(10000000, 99999999)}`;

  res.json({
    trackingNumber,
    mode: 'sandbox',
    shippingFeePkr,
    estimatedZone: isSameCity ? 'Intra-City' : d.courierId === 'dhl' ? 'International' : 'Inter-City',
    notice: `Sandbox consignment created for ${d.courierName}. Configure live carrier credentials on the server to transmit real airway bills.`,
  });
});

const rateEstimateSchema = z.object({
  originCity: z.string().min(2).max(60),
  destinationCity: z.string().min(2).max(60),
  weightKg: z.number().positive().max(100),
  codAmountPkr: z.number().min(0).default(0),
  courierBasePkr: z.number().min(0).default(10),
  perKgPkr: z.number().min(0).default(3.5),
  codFeePkr: z.number().min(0).default(0),
});

app.post('/api/shipping/estimate-rate', (req: Request, res: Response) => {
  const parsed = rateEstimateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid rate estimation payload.' });
    return;
  }
  const d = parsed.data;
  const sameCity = d.originCity.trim().toLowerCase() === d.destinationCity.trim().toLowerCase();
  const extraKg = Math.max(0, Math.ceil(d.weightKg) - 1);
  const base = sameCity ? Number((d.courierBasePkr * 0.85).toFixed(2)) : d.courierBasePkr;
  const totalPkr = Number((base + extraKg * d.perKgPkr + (d.codAmountPkr > 0 ? d.codFeePkr : 0)).toFixed(2));
  res.json({
    sameCity,
    chargeableKg: Math.max(1, Math.ceil(d.weightKg)),
    totalPkr,
    breakdown: {
      basePkr: base,
      extraWeightPkr: extraKg * d.perKgPkr,
      codHandlingPkr: d.codAmountPkr > 0 ? d.codFeePkr : 0,
    },
  });
});

// ============================================================================
// Domain Verification (Safe hostname check, honest DNS pending status)
// ============================================================================
const domainVerifySchema = z.object({
  hostname: z
    .string()
    .min(4)
    .max(253)
    .regex(/^(?!-)[a-zA-Z0-9-]+(\.[a-zA-Z0-9-]+)+$/, 'Enter a valid domain name (e.g. shop.yourbrand.com)'),
});

app.post('/api/domains/verify', (req: Request, res: Response) => {
  const parsed = domainVerifySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid hostname' });
    return;
  }

  const host = parsed.data.hostname.toLowerCase();
  if (
    host === 'localhost' ||
    host.endsWith('.local') ||
    /^\d{1,3}(\.\d{1,3}){3}$/.test(host)
  ) {
    res.status(400).json({ error: 'IP addresses and localhost domains cannot be connected.' });
    return;
  }

  const token = `sellora-verify-${crypto.createHash('sha256').update(host).digest('hex').slice(0, 12)}`;
  res.json({
    hostname: host,
    status: 'pending_dns',
    sslStatus: 'pending',
    records: [
      { type: 'CNAME', host: host.startsWith('www.') ? 'www' : '@', value: 'edge.sellora.shop' },
      { type: 'TXT', host: '_sellora-challenge', value: token },
    ],
    message:
      'Add the DNS records below at your registrar. Automatic SSL provisioning begins once DNS propagation is detected (live DNS polling requires production ingress).',
  });
});

// ============================================================================
// Dropshipping & Multi-Platform Auto-Sync (Global + UAE/GCC)
// ============================================================================
app.get('/api/dropshipping/providers', (_req: Request, res: Response) => {
  res.json({
    providers: [
      {
        id: 'amazon',
        name: 'Amazon SP-API',
        region: 'GLOBAL',
        tagline: 'Catalog, pricing, inventory & FBM/MCF order sync',
        mode: process.env.AMAZON_SP_CLIENT_ID ? 'live' : 'sandbox',
        envHint: 'AMAZON_SP_CLIENT_ID, AMAZON_SP_CLIENT_SECRET & AMAZON_SP_REFRESH_TOKEN',
        supportsCod: false,
      },
      {
        id: 'cjdropshipping',
        name: 'CJdropshipping',
        region: 'GLOBAL',
        tagline: 'US/UK/EU/UAE warehouse auto-fulfillment & tracking',
        mode: process.env.CJ_API_KEY ? 'live' : 'sandbox',
        envHint: 'CJ_API_KEY',
        supportsCod: false,
      },
      {
        id: 'zambeel',
        name: 'Zambeel (UAE / GCC)',
        region: 'GCC',
        tagline: 'UAE & GCC COD supplier fulfillment',
        mode: process.env.ZAMBEEL_API_KEY ? 'live' : 'sandbox',
        envHint: 'ZAMBEEL_API_KEY & ZAMBEEL_PARTNER_ID',
        supportsCod: true,
      },
      {
        id: 'aliexpress',
        name: 'AliExpress Dropshipping',
        region: 'GLOBAL',
        tagline: 'Global product feed, margin rules & order sync',
        mode: process.env.ALIEXPRESS_APP_KEY ? 'live' : 'sandbox',
        envHint: 'ALIEXPRESS_APP_KEY & ALIEXPRESS_APP_SECRET',
        supportsCod: false,
      },
      {
        id: 'temu',
        name: 'Temu Marketplace',
        region: 'GLOBAL',
        tagline: 'Cross-border catalog import & price monitoring',
        mode: process.env.TEMU_APP_KEY ? 'live' : 'sandbox',
        envHint: 'TEMU_APP_KEY & TEMU_APP_SECRET',
        supportsCod: false,
      },
      {
        id: 'ebay',
        name: 'eBay Fulfillment',
        region: 'GLOBAL',
        tagline: 'Multi-region listings & order webhook sync',
        mode: process.env.EBAY_CLIENT_ID ? 'live' : 'sandbox',
        envHint: 'EBAY_CLIENT_ID & EBAY_CLIENT_SECRET',
        supportsCod: false,
      },
      {
        id: 'shopify-bridge',
        name: 'Shopify Supplier Bridge',
        region: 'GLOBAL',
        tagline: 'Sync products & stock from any Shopify supplier feed',
        mode: process.env.SUPPLIER_SHOPIFY_TOKEN ? 'live' : 'sandbox',
        envHint: 'SUPPLIER_SHOPIFY_TOKEN & SUPPLIER_SHOPIFY_DOMAIN',
        supportsCod: true,
      },
    ],
  });
});

const dropshipSyncSchema = z.object({
  providerId: z.string().min(2).max(50),
  providerName: z.string().min(2).max(80),
  markupPercent: z.number().min(0).max(500).default(35),
  autoSyncPrice: z.boolean().default(true),
  autoSyncInventory: z.boolean().default(true),
  trigger: z.enum(['manual', 'auto']).default('manual'),
  catalogSize: z.number().int().min(1).max(1000).default(12),
});

app.post('/api/dropshipping/sync', (req: Request, res: Response) => {
  const parsed = dropshipSyncSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid dropshipping sync payload.' });
    return;
  }
  const d = parsed.data;
  const itemsChecked = Math.max(4, Math.min(d.catalogSize, 48));
  const pricesUpdated = d.autoSyncPrice ? crypto.randomInt(1, Math.max(2, Math.floor(itemsChecked / 2))) : 0;
  const stockRefreshed = d.autoSyncInventory ? itemsChecked : 0;

  res.json({
    providerId: d.providerId,
    mode: 'sandbox',
    itemsChecked,
    pricesUpdated,
    stockRefreshed,
    syncedAt: new Date().toISOString(),
    notice: `Sandbox ${d.trigger} sync completed for ${d.providerName} (${d.markupPercent}% markup rule). Configure live server API secrets to pull live external supplier feeds.`,
  });
});

const forwardOrderSchema = z.object({
  providerId: z.string().min(2).max(50),
  providerName: z.string().min(2).max(80),
  orderId: z.string().min(2).max(40),
  customerName: z.string().min(2).max(120),
  city: z.string().min(2).max(80),
});

app.post('/api/dropshipping/forward-order', (req: Request, res: Response) => {
  const parsed = forwardOrderSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid supplier forwarding details.' });
    return;
  }
  const d = parsed.data;
  const prefix = d.providerId.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4) || 'SUP';
  const supplierRef = `SBX-${prefix}-${crypto.randomInt(100000, 999999)}`;
  res.json({
    supplierRef,
    mode: 'sandbox',
    status: 'Forwarded',
    notice: `Sandbox order ${d.orderId} queued with ${d.providerName} (${supplierRef}). Add live supplier credentials on the server for real fulfillment transmission.`,
  });
});

// ============================================================================
// Vite Dev Middleware / Production Static Serving
// ============================================================================
async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';
  const distDir = path.resolve(__dirname, 'dist');

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else if (fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Sellora server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Sellora server:', err);
  process.exit(1);
});
