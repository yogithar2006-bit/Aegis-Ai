import express from "express";
import path from "path";
import dns from "dns/promises";
import dotenv from "dotenv";
import { GoogleGenAI, Type } from "@google/genai";
import { createServer as createViteServer } from "vite";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json({ limit: "5mb" }));

// Initialize Gemini Client
let geminiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI | null {
  if (!geminiClient && process.env.GEMINI_API_KEY) {
    geminiClient = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return geminiClient;
}

// Known disposable email domains database
const DISPOSABLE_DOMAINS = new Set([
  "mailinator.com", "tempmail.com", "guerrillamail.com", "10minutemail.com",
  "sharklasers.com", "throwawaymail.com", "yopmail.com", "trashmail.com",
  "getairmail.com", "dispostable.com", "fakemailgenerator.com", "temp-mail.org",
  "nada.ltd", "burnermail.io", "crazymailing.com", "mohmal.com",
  "emailondeck.com", "generator.email", "inboxkitten.com", "maildrop.cc",
  "trashmail.net", "getnada.com", "dropmail.me", "mytemp.email", "guerrillamail.net"
]);

// Known free email providers
const FREE_EMAIL_PROVIDERS = new Set([
  "gmail.com", "googlemail.com", "yahoo.com", "ymail.com", "hotmail.com",
  "outlook.com", "live.com", "msn.com", "icloud.com", "me.com", "mac.com",
  "aol.com", "proton.me", "protonmail.com", "zoho.com", "gmx.com", "mail.com",
  "yandex.com", "fastmail.com", "tutanota.com", "tuta.com"
]);

// High-risk top-level domains commonly used in bulk phishing
const SUSPICIOUS_TLDS = new Set([
  "xyz", "top", "click", "download", "work", "rest", "gq", "cf", "tk", "ml", "ga",
  "buzz", "cam", "surf", "monster", "cfd", "sbs", "quest", "beauty", "hair", "skin",
  "autos", "boats", "homes", "lat", "link"
]);

// High-profile brands frequently targeted by typosquatting/phishing
const TARGET_BRANDS = [
  { name: "PayPal", domain: "paypal.com", patterns: ["paypa1", "paypal-security", "pay-pal", "paypaI", "paypal-service", "paypal-verify"] },
  { name: "Microsoft", domain: "microsoft.com", patterns: ["micros0ft", "micro-soft", "m1crosoft", "microsoft-support", "ms-office365", "office365-verify"] },
  { name: "Google", domain: "google.com", patterns: ["goog1e", "g00gle", "google-security", "gmai1", "google-support", "google-workspace"] },
  { name: "Apple", domain: "apple.com", patterns: ["app1e", "apple-id", "icloud-security", "apple-support", "appleid-verify"] },
  { name: "Amazon", domain: "amazon.com", patterns: ["amaz0n", "amazn", "amazon-billing", "aws-verify", "amazon-security"] },
  { name: "Netflix", domain: "netflix.com", patterns: ["netf1ix", "net-flix", "netflix-billing", "netflix-verify"] },
  { name: "DocuSign", domain: "docusign.com", patterns: ["docus1gn", "docu-sign", "docusign-docs", "docusign-envelope", "docusign-view"] },
  { name: "Bank of America", domain: "bankofamerica.com", patterns: ["bofa-security", "bankofamerica-verify", "bankofamer1ca"] },
  { name: "Chase", domain: "chase.com", patterns: ["chase-online", "chase-security", "chase-verify"] },
  { name: "Dropbox", domain: "dropbox.com", patterns: ["dr0pbox", "dropbox-files", "drop-box", "dropbox-share"] },
  { name: "Stripe", domain: "stripe.com", patterns: ["str1pe", "stripe-billing", "stripe-payments"] },
  { name: "FedEx", domain: "fedex.com", patterns: ["fed-ex", "fedex-delivery", "fedx"] },
  { name: "DHL", domain: "dhl.com", patterns: ["dhl-express", "dhl-tracking", "dhl-parcel"] },
  { name: "IRS / Government", domain: "irs.gov", patterns: ["irs-gov", "tax-refund-irs", "internalrevenueservice", "irs-tax"] }
];

// Suspicious keywords in email local-part or subdomains
const SUSPICIOUS_EMAIL_KEYWORDS = [
  "urgent", "suspended", "verify", "security", "alert", "billing", "invoice",
  "payroll", "wire-transfer", "tax-refund", "kyc-update", "docusign", "password-reset",
  "ceo", "cfo", "executive", "helpdesk-admin", "account-closure", "funds-release",
  "login-attempt", "compliance-team"
];

// Standard role-based local parts
const ROLE_BASED_LOCAL_PARTS = new Set([
  "admin", "support", "billing", "info", "contact", "sales", "help",
  "noreply", "no-reply", "security", "office", "team", "compliance", "legal", "hr"
]);

// Helper for timeout-bounded DNS lookups
async function withTimeout<T>(promise: Promise<T>, ms: number, fallback: T): Promise<T> {
  let timeoutHandle: NodeJS.Timeout;
  const timeoutPromise = new Promise<T>((resolve) => {
    timeoutHandle = setTimeout(() => resolve(fallback), ms);
  });
  return Promise.race([
    promise.then((res) => {
      clearTimeout(timeoutHandle);
      return res;
    }),
    timeoutPromise
  ]);
}

// Parse display name and email address from raw input: e.g. "CEO John <john.ceo@example.com>" or "john@example.com"
function parseRawEmailInput(input: string): { email: string; displayName?: string; localPart: string; domain: string } | null {
  const trimmed = input.trim();
  const matchWithDisplay = trimmed.match(/^([^<]*)<([^>]+)>$/);
  let email = trimmed;
  let displayName: string | undefined = undefined;

  if (matchWithDisplay) {
    displayName = matchWithDisplay[1].trim().replace(/^["']|["']$/g, '');
    email = matchWithDisplay[2].trim();
  }

  // Basic RFC regex sanity check
  const emailRegex = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/;
  if (!emailRegex.test(email)) {
    // If not standard email, check if it's just "local@domain"
    const simpleParts = email.split('@');
    if (simpleParts.length !== 2 || !simpleParts[0] || !simpleParts[1]) {
      return null;
    }
  }

  const [localPart, domain] = email.toLowerCase().split('@');
  return {
    email: email.toLowerCase(),
    displayName,
    localPart,
    domain
  };
}

// Heuristic Threat & Typosquatting Checker
function analyzeHeuristics(localPart: string, domain: string, displayName?: string) {
  const threats: Array<{ id: string; type: any; severity: 'low' | 'medium' | 'high' | 'critical'; title: string; description: string }> = [];
  let isTyposquatting = false;
  let typosquattingTarget: string | null = null;
  let isHomoglyph = false;
  let isExecutiveImpersonation = false;
  let impersonatedBrand: string | null = null;
  const detectedKeywords: string[] = [];

  const domainLower = domain.toLowerCase();
  const localLower = localPart.toLowerCase();
  const displayLower = displayName ? displayName.toLowerCase() : "";

  // 1. Check TLD
  const tld = domainLower.split('.').pop() || '';
  if (SUSPICIOUS_TLDS.has(tld)) {
    threats.push({
      id: "suspicious-tld",
      type: "suspicious_tld",
      severity: "medium",
      title: `High-Risk TLD (.${tld})`,
      description: `The top-level domain .${tld} is frequently favored by mass phishing campaigns and ephemeral attack infrastructure.`
    });
  }

  // 2. Check Brands & Typosquatting / Homoglyph
  for (const brand of TARGET_BRANDS) {
    if (domainLower === brand.domain) {
      // It IS the official domain
      continue;
    }

    // Check if domain includes brand name or known spoof patterns
    const brandNameLower = brand.name.toLowerCase().replace(/\s+/g, '');
    const hasBrandWord = domainLower.includes(brandNameLower);
    const matchedPattern = brand.patterns.find(p => domainLower.includes(p.toLowerCase()));

    if (hasBrandWord || matchedPattern) {
      isTyposquatting = true;
      impersonatedBrand = brand.name;
      typosquattingTarget = brand.domain;
      threats.push({
        id: `typosquat-${brand.name.toLowerCase()}`,
        type: "typosquatting",
        severity: "critical",
        title: `Brand Typosquatting / Impersonation (${brand.name})`,
        description: `The domain "${domain}" mimics the legitimate brand "${brand.name}" (${brand.domain}). This is a strong indicator of a credential harvesting or document interception campaign.`
      });
      break;
    }
  }

  // 3. Check Homoglyphs / Lookalikes (0 instead of o, 1 instead of l, rn instead of m, etc.)
  const homoglyphSubstitutions = [
    { pattern: /[0]/g, replacement: "o", desc: "0 substituted for o" },
    { pattern: /[1]/g, replacement: "l", desc: "1 substituted for l or i" },
    { pattern: /vv/g, replacement: "w", desc: "vv substituted for w" },
    { pattern: /rn/g, replacement: "m", desc: "rn substituted for m" }
  ];

  for (const sub of homoglyphSubstitutions) {
    if (sub.pattern.test(domainLower)) {
      isHomoglyph = true;
      threats.push({
        id: `homoglyph-${sub.desc}`,
        type: "homoglyph",
        severity: "high",
        title: `Visual Deception Pattern (${sub.desc})`,
        description: `The domain contains character substitution patterns ("${sub.desc}") designed to visually deceive recipients.`
      });
      break;
    }
  }

  // 4. Check Suspicious keywords in local-part or display name
  for (const kw of SUSPICIOUS_EMAIL_KEYWORDS) {
    if (localLower.includes(kw) || displayLower.includes(kw)) {
      detectedKeywords.push(kw);
    }
  }

  if (detectedKeywords.length > 0) {
    threats.push({
      id: "urgent-keywords",
      type: "urgent_trigger",
      severity: detectedKeywords.length >= 2 ? "high" : "medium",
      title: `Social Engineering Keywords Detected`,
      description: `Contains high-risk trigger keywords: ${detectedKeywords.map(k => `"${k}"`).join(", ")}. These words frequently accompany Business Email Compromise (BEC) and phishing lures.`
    });
  }

  // 5. Check Executive Impersonation in local or display name
  if (
    localLower.includes("ceo") || localLower.includes("cfo") || localLower.includes("president") ||
    localLower.includes("executive") || displayLower.includes("ceo") || displayLower.includes("cfo")
  ) {
    isExecutiveImpersonation = true;
    threats.push({
      id: "exec-impersonation",
      type: "impersonation",
      severity: "high",
      title: `Potential Executive Impersonation (BEC)`,
      description: `The email address or display name references executive leadership positions ("CEO/CFO/Executive"). Scammers routinely forge executive addresses to request unauthorized wire transfers or confidential files.`
    });
  }

  // 6. Check Disposable domain list
  const isDisposable = DISPOSABLE_DOMAINS.has(domainLower);
  if (isDisposable) {
    threats.push({
      id: "disposable-inbox",
      type: "disposable",
      severity: "critical",
      title: "Temporary / Disposable Burner Email",
      description: `"${domain}" is a publicly known disposable/throwaway inbox service. Any confidential document sent here will be publicly readable or destroyed shortly.`
    });
  }

  const isFreeProvider = FREE_EMAIL_PROVIDERS.has(domainLower);
  const isRoleBased = ROLE_BASED_LOCAL_PARTS.has(localLower);

  return {
    threats,
    isTyposquatting,
    typosquattingTarget,
    isHomoglyph,
    isExecutiveImpersonation,
    impersonatedBrand,
    detectedKeywords,
    isDisposable,
    isFreeProvider,
    isRoleBased
  };
}

// Live DNS Resolution (MX, A, TXT for SPF & DMARC)
async function performDnsAudit(domain: string) {
  let domainExists = false;
  let hasMxRecords = false;
  let mxRecords: Array<{ exchange: string; priority: number }> = [];
  let hasSpf = false;
  let spfRecord: string | null = null;
  let hasDmarc = false;
  let dmarcRecord: string | null = null;
  let ipAddresses: string[] = [];

  try {
    // 1. Resolve A records (check domain existence)
    const ips = await withTimeout(dns.resolve4(domain), 3000, [] as string[]);
    if (ips && ips.length > 0) {
      domainExists = true;
      ipAddresses = ips;
    }
  } catch (e) {
    // try AAAA or CNAME fallback
    try {
      const aaaa = await withTimeout(dns.resolve6(domain), 2000, [] as string[]);
      if (aaaa && aaaa.length > 0) {
        domainExists = true;
        ipAddresses = aaaa;
      }
    } catch (_) {
      domainExists = false;
    }
  }

  try {
    // 2. Resolve MX records (mail server deliverability)
    const rawMx = await withTimeout(dns.resolveMx(domain), 3500, [] as Array<{ exchange: string; priority: number }>);
    if (rawMx && rawMx.length > 0) {
      hasMxRecords = true;
      domainExists = true;
      mxRecords = rawMx.map(r => ({ exchange: r.exchange, priority: r.priority })).sort((a, b) => a.priority - b.priority);
    }
  } catch (e) {
    hasMxRecords = false;
  }

  try {
    // 3. Resolve TXT records for SPF
    const txtRecords = await withTimeout(dns.resolveTxt(domain), 2500, [] as string[][]);
    if (txtRecords && txtRecords.length > 0) {
      const flattened = txtRecords.map(parts => parts.join(''));
      const spf = flattened.find(t => t.toLowerCase().startsWith('v=spf1'));
      if (spf) {
        hasSpf = true;
        spfRecord = spf;
      }
    }
  } catch (e) {
    hasSpf = false;
  }

  try {
    // 4. Resolve DMARC record at _dmarc.domain
    const dmarcTxt = await withTimeout(dns.resolveTxt(`_dmarc.${domain}`), 2500, [] as string[][]);
    if (dmarcTxt && dmarcTxt.length > 0) {
      const flattenedDmarc = dmarcTxt.map(parts => parts.join(''));
      const dmarc = flattenedDmarc.find(t => t.toLowerCase().startsWith('v=dmarc1'));
      if (dmarc) {
        hasDmarc = true;
        dmarcRecord = dmarc;
      }
    }
  } catch (e) {
    hasDmarc = false;
  }

  return {
    domainExists,
    hasMxRecords,
    mxRecords,
    hasSpf,
    spfRecord,
    hasDmarc,
    dmarcRecord,
    ipAddresses
  };
}

// Deep Security Analysis via Gemini 3.7 Flash
async function performGeminiSecurityAudit(
  email: string,
  localPart: string,
  domain: string,
  displayName: string | undefined,
  dnsData: any,
  heuristicData: any
) {
  const ai = getGeminiClient();
  if (!ai) {
    // Graceful offline fallback calculations if Gemini key is not yet set
    return generateFallbackAiEvaluation(email, domain, dnsData, heuristicData);
  }

  const prompt = `You are an elite Cybersecurity Threat Analyst and Email Fraud Specialist.
Analyze this email address, its name/local-part, and domain verification telemetry:

EMAIL UNDER TEST: "${email}"
DISPLAY NAME: "${displayName || 'None provided'}"
LOCAL PART: "${localPart}"
DOMAIN: "${domain}"

LIVE DNS & PROTOCOL AUDIT:
- Domain Resolves (A/AAAA): ${dnsData.domainExists ? "YES" : "NO"}
- Mail Exchange (MX) Exists: ${dnsData.hasMxRecords ? `YES (${dnsData.mxRecords.length} servers: ${dnsData.mxRecords.map((m: any) => m.exchange).slice(0, 2).join(', ')})` : "NO (Domain cannot receive email / Dead or Spoofed)"}
- SPF Configured: ${dnsData.hasSpf ? "YES (" + dnsData.spfRecord + ")" : "NO"}
- DMARC Anti-Spoofing Policy: ${dnsData.hasDmarc ? "YES (" + dnsData.dmarcRecord + ")" : "NO"}
- Known Disposable Provider: ${heuristicData.isDisposable ? "YES" : "NO"}
- Free Webmail Provider: ${heuristicData.isFreeProvider ? "YES" : "NO"}
- Role-based Inbox: ${heuristicData.isRoleBased ? "YES" : "NO"}
- Detected Threats/Typosquatting: ${heuristicData.threats.map((t: any) => t.title).join("; ") || "None"}

YOUR ASSESSMENT OBJECTIVES:
1. Determine if this email address is REAL (valid deliverable inbox), LIKELY_REAL, SUSPICIOUS, FAKE/INVALID, or DISPOSABLE.
2. Determine if it is SAFE TO SEND CONFIDENTIAL DOCUMENTS (Contracts, NDAs, Financials, Passwords, PII, Blueprints).
3. Identify all PHISHING, TYPOSQUATTING, BRAND IMPERSONATION, and THREAT VECTORS in the email name or domain.
4. Provide structured, precise recommendations.

Respond strictly in JSON matching the schema.`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3.7-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            status: {
              type: Type.STRING,
              description: "One of: 'real', 'likely_real', 'suspicious', 'fake', 'disposable'",
            },
            isReal: {
              type: Type.BOOLEAN,
              description: "True if the email appears genuine and capable of receiving mail",
            },
            realConfidence: {
              type: Type.INTEGER,
              description: "Confidence percentage 0-100 that this email is real/active",
            },
            overallRiskLevel: {
              type: Type.STRING,
              description: "One of: 'low', 'medium', 'high', 'critical'",
            },
            documentSafety: {
              type: Type.OBJECT,
              properties: {
                isSafeToSend: { type: Type.BOOLEAN },
                safetyScore: { type: Type.INTEGER, description: "0-100 safety rating for sending documents" },
                safetyLevel: { type: Type.STRING, description: "One of: 'safe', 'caution', 'high_risk', 'prohibited'" },
                summary: { type: Type.STRING, description: "Clear 1-2 sentence executive verdict on sending documents" },
                allowedDocumentTypes: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: "List of document types safe to send (e.g., 'Public Marketing Materials', 'Standard Inquiries', 'Non-confidential Brochures')"
                },
                restrictedDocumentTypes: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: "List of document types that must NOT be sent (e.g., 'NDAs', 'Tax Records/SSN', 'Financial Statements', 'Credentials', 'Identity Documents')"
                },
                recommendedPrecautions: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: "Actionable protocols before dispatch (e.g., 'Verify recipient via out-of-band phone call', 'Require password-protected PDF with separate key')"
                }
              },
              required: ["isSafeToSend", "safetyScore", "safetyLevel", "summary", "allowedDocumentTypes", "restrictedDocumentTypes", "recommendedPrecautions"]
            },
            threatAnalysis: {
              type: Type.OBJECT,
              properties: {
                isPhishingThreat: { type: Type.BOOLEAN },
                threatScore: { type: Type.INTEGER, description: "0-100 score where 0 is clean and 100 is critical danger" },
                impersonatedBrand: { type: Type.STRING, description: "Brand being spoofed or null" },
                isTyposquatting: { type: Type.BOOLEAN },
                typosquattingTarget: { type: Type.STRING, description: "Official domain being impersonated or null" },
                isHomoglyphAttack: { type: Type.BOOLEAN },
                isExecutiveImpersonation: { type: Type.BOOLEAN },
                detectedThreats: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      id: { type: Type.STRING },
                      type: { type: Type.STRING },
                      severity: { type: Type.STRING, description: "'low', 'medium', 'high', or 'critical'" },
                      title: { type: Type.STRING },
                      description: { type: Type.STRING }
                    },
                    required: ["id", "type", "severity", "title", "description"]
                  }
                }
              },
              required: ["isPhishingThreat", "threatScore", "isTyposquatting", "isHomoglyphAttack", "isExecutiveImpersonation", "detectedThreats"]
            },
            aiEvaluation: {
              type: Type.OBJECT,
              properties: {
                verdictHeadline: { type: Type.STRING, description: "Concise punchy verdict e.g. 'Legitimate Enterprise Domain Verified' or 'Critical Typosquatting Phishing Trap'" },
                detailedExplanation: { type: Type.STRING, description: "Deep analysis explaining the findings, domain posture, and risks" },
                keyRisks: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING }
                },
                safetyRecommendations: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING }
                }
              },
              required: ["verdictHeadline", "detailedExplanation", "keyRisks", "safetyRecommendations"]
            }
          },
          required: ["status", "isReal", "realConfidence", "overallRiskLevel", "documentSafety", "threatAnalysis", "aiEvaluation"]
        }
      }
    });

    const parsed = JSON.parse(response.text || "{}");
    return parsed;
  } catch (err) {
    console.error("Gemini API evaluation failed, falling back to heuristics:", err);
    return generateFallbackAiEvaluation(email, domain, dnsData, heuristicData);
  }
}

// Fallback rule engine when AI is unavailable
function generateFallbackAiEvaluation(email: string, domain: string, dnsData: any, heuristicData: any) {
  let isReal = dnsData.hasMxRecords && !heuristicData.isDisposable;
  let status: 'real' | 'likely_real' | 'suspicious' | 'fake' | 'disposable' = 'real';
  let overallRiskLevel: 'low' | 'medium' | 'high' | 'critical' = 'low';
  let realConfidence = 90;

  if (heuristicData.isDisposable) {
    status = 'disposable';
    isReal = false;
    overallRiskLevel = 'critical';
    realConfidence = 20;
  } else if (!dnsData.domainExists || !dnsData.hasMxRecords) {
    status = 'fake';
    isReal = false;
    overallRiskLevel = 'high';
    realConfidence = 5;
  } else if (heuristicData.isTyposquatting || heuristicData.isHomoglyph) {
    status = 'suspicious';
    overallRiskLevel = 'critical';
    realConfidence = 45;
  } else if (heuristicData.isExecutiveImpersonation && heuristicData.isFreeProvider) {
    status = 'suspicious';
    overallRiskLevel = 'high';
    realConfidence = 60;
  } else if (!dnsData.hasDmarc || !dnsData.hasSpf) {
    status = 'likely_real';
    overallRiskLevel = 'medium';
    realConfidence = 80;
  }

  const threatScore = heuristicData.isTyposquatting ? 95 :
    heuristicData.isDisposable ? 90 :
    !dnsData.hasMxRecords ? 85 :
    heuristicData.isExecutiveImpersonation ? 75 :
    !dnsData.hasDmarc ? 35 : 10;

  const safetyScore = Math.max(0, 100 - threatScore);
  const isSafeToSend = safetyScore >= 70 && isReal;
  const safetyLevel: 'safe' | 'caution' | 'high_risk' | 'prohibited' =
    safetyScore >= 80 ? 'safe' :
    safetyScore >= 50 ? 'caution' :
    safetyScore >= 25 ? 'high_risk' : 'prohibited';

  return {
    status,
    isReal,
    realConfidence,
    overallRiskLevel,
    documentSafety: {
      isSafeToSend,
      safetyScore,
      safetyLevel,
      summary: isSafeToSend
        ? `Domain verified with active MX records and anti-spoofing controls. Standard documents can be transmitted.`
        : `Sending sensitive documents to this address carries high risk due to detected domain anomalies or phishing vectors.`,
      allowedDocumentTypes: isSafeToSend
        ? ["General Business Inquiries", "Public Marketing Collateral", "Standard Proposals", "Non-Confidential Documents"]
        : ["Public Information Only"],
      restrictedDocumentTypes: isSafeToSend
        ? ["Unencrypted Passwords", "Master Root Keys"]
        : ["NDAs", "Financial Statements", "Banking Coordinates", "Passports & IDs", "Confidential Contracts", "Intellectual Property"],
      recommendedPrecautions: [
        "Verify recipient identity through a verified phone number or known out-of-band channel.",
        "Always encrypt sensitive PDF attachments with AES-256 and deliver passwords separately.",
        "Inspect the full RFC headers on incoming replies to check DKIM/SPF alignment."
      ]
    },
    threatAnalysis: {
      isPhishingThreat: heuristicData.threats.length > 0 && overallRiskLevel !== 'low',
      threatScore,
      impersonatedBrand: heuristicData.impersonatedBrand,
      isTyposquatting: heuristicData.isTyposquatting,
      typosquattingTarget: heuristicData.typosquattingTarget,
      isHomoglyphAttack: heuristicData.isHomoglyph,
      isExecutiveImpersonation: heuristicData.isExecutiveImpersonation,
      detectedThreats: heuristicData.threats
    },
    aiEvaluation: {
      verdictHeadline: heuristicData.isTyposquatting
        ? `Brand Impersonation & Typosquatting Threat`
        : !dnsData.hasMxRecords
        ? `Undeliverable / Inactive Mail Exchange`
        : heuristicData.isDisposable
        ? `Public Disposable / Burner Mailbox`
        : `Legitimate Active Email Address`,
      detailedExplanation: `Audit of ${email}: Domain ${domain} ${dnsData.hasMxRecords ? `has ${dnsData.mxRecords.length} active MX server(s)` : 'has NO active MX records and cannot receive incoming mail'}. ${dnsData.hasDmarc ? 'DMARC is enforced.' : 'No DMARC policy detected, making it easier for bad actors to spoof.'}`,
      keyRisks: heuristicData.threats.map((t: any) => t.description),
      safetyRecommendations: [
        "Check recipient email character-by-character for subtle lookalike misspellings.",
        "Enforce end-to-end encryption for any sensitive attachments.",
        "Never share financial transaction credentials or login passwords via unauthenticated channels."
      ]
    }
  };
}

// Master Single Email Inspection Pipeline
async function analyzeSingleEmail(input: string) {
  const parsed = parseRawEmailInput(input);
  if (!parsed) {
    throw new Error(`Invalid email address format: "${input}"`);
  }

  const { email, displayName, localPart, domain } = parsed;

  // 1. Run Live DNS checks
  const dnsResult = await performDnsAudit(domain);

  // 2. Run Heuristic analysis
  const heuristicResult = analyzeHeuristics(localPart, domain, displayName);

  // 3. Run Gemini deep AI reasoning
  const aiAudit = await performGeminiSecurityAudit(
    email,
    localPart,
    domain,
    displayName,
    dnsResult,
    heuristicResult
  );

  // Merge threat lists seamlessly
  const mergedThreats = [...heuristicResult.threats];
  if (aiAudit.threatAnalysis?.detectedThreats) {
    for (const t of aiAudit.threatAnalysis.detectedThreats) {
      if (!mergedThreats.some(existing => existing.id === t.id || existing.title === t.title)) {
        mergedThreats.push(t);
      }
    }
  }

  // Combine results into comprehensive response
  return {
    id: `scan-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
    email,
    rawInput: input,
    displayName,
    localPart,
    domain,
    status: aiAudit.status || (dnsResult.hasMxRecords ? 'real' : 'fake'),
    overallRiskLevel: aiAudit.overallRiskLevel || (dnsResult.hasMxRecords ? 'low' : 'high'),
    isReal: aiAudit.isReal !== undefined ? aiAudit.isReal : dnsResult.hasMxRecords,
    realConfidence: aiAudit.realConfidence || (dnsResult.hasMxRecords ? 95 : 10),
    documentSafety: aiAudit.documentSafety,
    threatAnalysis: {
      ...aiAudit.threatAnalysis,
      detectedThreats: mergedThreats,
      suspiciousKeywords: heuristicResult.detectedKeywords
    },
    dnsAnalysis: {
      ...dnsResult,
      isDisposable: heuristicResult.isDisposable,
      isFreeProvider: heuristicResult.isFreeProvider,
      isRoleBased: heuristicResult.isRoleBased
    },
    aiEvaluation: aiAudit.aiEvaluation,
    analyzedAt: new Date().toISOString()
  };
}

// API Routes
app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    hasGeminiKey: !!process.env.GEMINI_API_KEY,
    timestamp: new Date().toISOString()
  });
});

// Single email analysis
app.post("/api/analyze-email", async (req, res) => {
  try {
    const { email } = req.body;
    if (!email || typeof email !== "string") {
      return res.status(400).json({ error: "Please provide an email address string in the 'email' field." });
    }

    const result = await analyzeSingleEmail(email);
    res.json(result);
  } catch (error: any) {
    console.error("Error analyzing email:", error);
    res.status(400).json({ error: error.message || "Failed to analyze email address." });
  }
});

// Batch / Bulk email analysis (up to 50 emails)
app.post("/api/analyze-batch", async (req, res) => {
  try {
    const { emails } = req.body;
    if (!Array.isArray(emails) || emails.length === 0) {
      return res.status(400).json({ error: "Please provide an array of email strings in the 'emails' field." });
    }

    const maxLimit = 35;
    const targets = emails.slice(0, maxLimit);

    // Run parallel analysis in bounded chunks of 5 for optimal latency
    const results = [];
    const chunkSize = 5;
    for (let i = 0; i < targets.length; i += chunkSize) {
      const chunk = targets.slice(i, i + chunkSize);
      const chunkResults = await Promise.all(
        chunk.map(async (rawItem: string) => {
          try {
            return await analyzeSingleEmail(rawItem);
          } catch (e: any) {
            return {
              id: `error-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
              email: String(rawItem),
              rawInput: String(rawItem),
              localPart: "unknown",
              domain: "unknown",
              status: "fake",
              overallRiskLevel: "high",
              isReal: false,
              realConfidence: 0,
              documentSafety: {
                isSafeToSend: false,
                safetyScore: 0,
                safetyLevel: "prohibited",
                summary: `Invalid email address syntax: ${e.message}`,
                allowedDocumentTypes: [],
                restrictedDocumentTypes: ["All Documents"],
                recommendedPrecautions: ["Fix email format syntax"]
              },
              threatAnalysis: {
                isPhishingThreat: false,
                threatScore: 90,
                detectedThreats: [{
                  id: "syntax-error",
                  type: "no_mx",
                  severity: "high",
                  title: "Invalid Email Address Format",
                  description: e.message || "Failed to parse email address."
                }],
                impersonatedBrand: null,
                isTyposquatting: false,
                typosquattingTarget: null,
                isHomoglyphAttack: false,
                isExecutiveImpersonation: false,
                suspiciousKeywords: []
              },
              dnsAnalysis: {
                domainExists: false,
                hasMxRecords: false,
                mxRecords: [],
                hasSpf: false,
                spfRecord: null,
                hasDmarc: false,
                dmarcRecord: null,
                isDisposable: false,
                isFreeProvider: false,
                isRoleBased: false,
                ipAddresses: []
              },
              aiEvaluation: {
                verdictHeadline: "Malformed Email Address",
                detailedExplanation: "This string does not conform to valid email syntax.",
                keyRisks: ["Invalid syntax"],
                safetyRecommendations: ["Correct the recipient email address"]
              },
              analyzedAt: new Date().toISOString()
            };
          }
        })
      );
      results.push(...chunkResults);
    }

    res.json({
      results,
      count: results.length,
      processedAt: new Date().toISOString()
    });
  } catch (error: any) {
    console.error("Error in batch analysis:", error);
    res.status(500).json({ error: error.message || "Failed to process batch email analysis." });
  }
});

// Interactive Document Dispatch Simulator
app.post("/api/simulate-document-dispatch", async (req, res) => {
  try {
    const { emailResult, documentType, documentName, sensitivityLevel } = req.body;
    if (!emailResult) {
      return res.status(400).json({ error: "Missing email analysis result." });
    }

    const ai = getGeminiClient();
    if (!ai) {
      // Rule-based simulation fallback
      const isDangerous = !emailResult.isReal || emailResult.threatAnalysis.isPhishingThreat || emailResult.documentSafety.safetyScore < 40;
      const isCautious = emailResult.documentSafety.safetyScore < 75 || sensitivityLevel === "confidential" || sensitivityLevel === "secret";

      return res.json({
        allowDispatch: !isDangerous && (sensitivityLevel === "public" || !isCautious),
        verdict: isDangerous ? "BLOCKED" : isCautious ? "CAUTION_REQUIRED" : "APPROVED",
        riskScore: isDangerous ? 95 : isCautious ? 55 : 15,
        decisionRationale: isDangerous
          ? `DISPATCH BLOCKED: Sending "${documentName || documentType}" to ${emailResult.email} is prohibited due to high threat rating (${emailResult.threatAnalysis.threatScore}%) or unverified inbox.`
          : isCautious
          ? `APPROVAL WITH CONDITIONS: "${documentName || documentType}" has sensitivity level "${sensitivityLevel}". Ensure strong encryption and verify identity before transmission.`
          : `DISPATCH APPROVED: ${emailResult.email} meets baseline security compliance for "${documentName || documentType}".`,
        requiredSafeguards: [
          "Mandatory AES-256 PDF encryption with separate passphrase channel.",
          "Apply visible confidential watermark with recipient name and date.",
          "Keep audit log of document dispatch event."
        ]
      });
    }

    const prompt = `You are an automated Data Loss Prevention (DLP) and Document Transmission Security Gateway.
The user wants to email the following file to the recipient:

RECIPIENT: ${emailResult.email} (Status: ${emailResult.status}, Real Confidence: ${emailResult.realConfidence}%, Threat Score: ${emailResult.threatAnalysis.threatScore}%, Typosquatting: ${emailResult.threatAnalysis.isTyposquatting ? 'YES' : 'NO'}, Impersonated Brand: ${emailResult.threatAnalysis.impersonatedBrand || 'None'}, MX Server Active: ${emailResult.dnsAnalysis.hasMxRecords ? 'YES' : 'NO'}, DMARC Active: ${emailResult.dnsAnalysis.hasDmarc ? 'YES' : 'NO'})

DOCUMENT DETAILS:
- Name: "${documentName || 'Unnamed Document'}"
- Category: "${documentType}" (e.g. Legal NDA, Financial Ledger, Passwords, Product Roadmap, General Resume, Public Brochure)
- Classification/Sensitivity: "${sensitivityLevel}" (public / internal / confidential / restricted_secret)

Evaluate whether our company's DLP policy should APPROVE, REQUIRE_CAUTION, or BLOCK this document dispatch.
Provide actionable justification and required safeguards.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.7-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            verdict: { type: Type.STRING, description: "'APPROVED', 'CAUTION_REQUIRED', or 'BLOCKED'" },
            allowDispatch: { type: Type.BOOLEAN },
            riskScore: { type: Type.INTEGER, description: "0 to 100 risk rating for this specific transmission" },
            decisionRationale: { type: Type.STRING, description: "Clear explanation of why this decision was made" },
            requiredSafeguards: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "List of exact safeguards required before or during transmission"
            },
            dataExposureThreats: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "Potential damage if this document falls into wrong hands at this destination"
            }
          },
          required: ["verdict", "allowDispatch", "riskScore", "decisionRationale", "requiredSafeguards"]
        }
      }
    });

    const parsed = JSON.parse(response.text || "{}");
    res.json(parsed);
  } catch (error: any) {
    console.error("Error simulating document dispatch:", error);
    res.status(500).json({ error: error.message || "Failed to simulate document dispatch." });
  }
});

// Vite middleware setup
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Email Security Server running on http://localhost:${PORT}`);
  });
}

startServer();
