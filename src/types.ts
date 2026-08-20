export type RiskLevel = 'low' | 'medium' | 'high' | 'critical';
export type EmailStatus = 'real' | 'likely_real' | 'suspicious' | 'fake' | 'disposable';
export type SafetyLevel = 'safe' | 'caution' | 'high_risk' | 'prohibited';

export interface ThreatItem {
  id: string;
  type: 'typosquatting' | 'homoglyph' | 'impersonation' | 'disposable' | 'no_mx' | 'suspicious_tld' | 'urgent_trigger' | 'no_dmarc' | 'spoofed_display';
  severity: RiskLevel;
  title: string;
  description: string;
}

export interface DocumentSafetyAssessment {
  isSafeToSend: boolean;
  safetyScore: number; // 0 to 100
  safetyLevel: SafetyLevel;
  summary: string;
  allowedDocumentTypes: string[];
  restrictedDocumentTypes: string[];
  recommendedPrecautions: string[];
}

export interface ThreatAnalysis {
  isPhishingThreat: boolean;
  threatScore: number; // 0 to 100
  detectedThreats: ThreatItem[];
  impersonatedBrand: string | null;
  isTyposquatting: boolean;
  typosquattingTarget: string | null;
  isHomoglyphAttack: boolean;
  isExecutiveImpersonation: boolean;
  suspiciousKeywords: string[];
}

export interface DnsAnalysis {
  domainExists: boolean;
  hasMxRecords: boolean;
  mxRecords: Array<{ exchange: string; priority: number }>;
  hasSpf: boolean;
  spfRecord: string | null;
  hasDmarc: boolean;
  dmarcRecord: string | null;
  isDisposable: boolean;
  isFreeProvider: boolean;
  isRoleBased: boolean;
  ipAddresses: string[];
}

export interface AiEvaluation {
  verdictHeadline: string;
  detailedExplanation: string;
  keyRisks: string[];
  safetyRecommendations: string[];
}

export interface EmailAnalysisResult {
  id: string;
  email: string;
  rawInput: string;
  displayName?: string;
  localPart: string;
  domain: string;
  status: EmailStatus;
  overallRiskLevel: RiskLevel;
  isReal: boolean;
  realConfidence: number; // 0 - 100
  documentSafety: DocumentSafetyAssessment;
  threatAnalysis: ThreatAnalysis;
  dnsAnalysis: DnsAnalysis;
  aiEvaluation: AiEvaluation;
  analyzedAt: string;
}

export interface BatchAnalysisSummary {
  total: number;
  realCount: number;
  fakeCount: number;
  suspiciousCount: number;
  disposableCount: number;
  safeForDocsCount: number;
  threatsDetectedCount: number;
  averageThreatScore: number;
}
