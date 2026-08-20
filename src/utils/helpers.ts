import { EmailAnalysisResult, RiskLevel, SafetyLevel } from "../types";

export function getRiskBadgeClasses(level: RiskLevel): { bg: string; text: string; border: string; label: string } {
  switch (level) {
    case "low":
      return { bg: "bg-emerald-500/10 text-emerald-400", text: "text-emerald-400", border: "border-emerald-500/20", label: "Low Risk" };
    case "medium":
      return { bg: "bg-amber-500/10 text-amber-400", text: "text-amber-400", border: "border-amber-500/20", label: "Medium Risk" };
    case "high":
      return { bg: "bg-orange-500/10 text-orange-400", text: "text-orange-400", border: "border-orange-500/20", label: "High Risk" };
    case "critical":
      return { bg: "bg-rose-500/15 text-rose-400", text: "text-rose-400", border: "border-rose-500/30", label: "Critical Threat" };
    default:
      return { bg: "bg-white/5 text-white/70", text: "text-white/60", border: "border-white/10", label: "Unknown" };
  }
}

export function getStatusBadge(status: string): { bg: string; text: string; label: string } {
  switch (status) {
    case "real":
      return { bg: "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30", text: "text-emerald-400", label: "Genuine Active Inbox" };
    case "likely_real":
      return { bg: "bg-blue-500/15 text-blue-300 border border-blue-500/30", text: "text-blue-400", label: "Likely Real" };
    case "suspicious":
      return { bg: "bg-amber-500/15 text-amber-300 border border-amber-500/30", text: "text-amber-400", label: "Suspicious / Anomalous" };
    case "disposable":
      return { bg: "bg-purple-500/15 text-purple-300 border border-purple-500/30", text: "text-purple-400", label: "Disposable Burner" };
    case "fake":
    default:
      return { bg: "bg-rose-500/15 text-rose-300 border border-rose-500/30", text: "text-rose-400", label: "Fake / Undeliverable" };
  }
}

export function getSafetyLevelBadge(level: SafetyLevel): { bg: string; text: string; icon: string; label: string } {
  switch (level) {
    case "safe":
      return { bg: "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40", text: "text-emerald-400", icon: "CheckCircle2", label: "Safe for Documents" };
    case "caution":
      return { bg: "bg-amber-500/20 text-amber-300 border border-amber-500/40", text: "text-amber-400", icon: "AlertTriangle", label: "Caution Required" };
    case "high_risk":
      return { bg: "bg-orange-500/20 text-orange-300 border border-orange-500/40", text: "text-orange-400", icon: "ShieldAlert", label: "High Risk / Restricted" };
    case "prohibited":
    default:
      return { bg: "bg-rose-500/20 text-rose-300 border border-rose-500/40", text: "text-rose-400", icon: "ShieldX", label: "Dispatch Prohibited" };
  }
}

export function exportToCSV(results: EmailAnalysisResult[], filename = "email-security-audit.csv") {
  const headers = [
    "Email",
    "Domain",
    "Status",
    "Is Real",
    "Real Confidence %",
    "Overall Risk",
    "Safe to Send Docs",
    "Doc Safety Score",
    "Doc Safety Level",
    "Phishing Threat",
    "Threat Score",
    "Typosquatting Detected",
    "Impersonated Brand",
    "MX Active",
    "SPF Configured",
    "DMARC Active",
    "Disposable Provider",
    "Analyzed At"
  ];

  const rows = results.map(r => [
    `"${r.email}"`,
    `"${r.domain}"`,
    `"${r.status}"`,
    r.isReal ? "YES" : "NO",
    r.realConfidence,
    `"${r.overallRiskLevel}"`,
    r.documentSafety.isSafeToSend ? "YES" : "NO",
    r.documentSafety.safetyScore,
    `"${r.documentSafety.safetyLevel}"`,
    r.threatAnalysis.isPhishingThreat ? "YES" : "NO",
    r.threatAnalysis.threatScore,
    r.threatAnalysis.isTyposquatting ? "YES" : "NO",
    `"${r.threatAnalysis.impersonatedBrand || "None"}"`,
    r.dnsAnalysis.hasMxRecords ? "YES" : "NO",
    r.dnsAnalysis.hasSpf ? "YES" : "NO",
    r.dnsAnalysis.hasDmarc ? "YES" : "NO",
    r.dnsAnalysis.isDisposable ? "YES" : "NO",
    `"${r.analyzedAt}"`
  ]);

  const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map(e => e.join(","))].join("\n");
  const encodedUri = encodeURI(csvContent);
  const link = document.createElement("a");
  link.setAttribute("href", encodedUri);
  link.setAttribute("download", filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export function exportToJSON(results: EmailAnalysisResult[], filename = "email-security-audit.json") {
  const jsonString = `data:text/json;charset=utf-8,${encodeURIComponent(JSON.stringify(results, null, 2))}`;
  const downloadAnchor = document.createElement("a");
  downloadAnchor.setAttribute("href", jsonString);
  downloadAnchor.setAttribute("download", filename);
  document.body.appendChild(downloadAnchor);
  downloadAnchor.click();
  downloadAnchor.remove();
}
