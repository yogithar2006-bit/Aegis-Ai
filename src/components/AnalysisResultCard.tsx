import React, { useState } from "react";
import {
  ShieldCheck, ShieldAlert, AlertTriangle, CheckCircle2, XCircle,
  FileText, Server, Lock, ExternalLink, Zap, Flame, UserCheck,
  Building, Globe, Key, AlertOctagon, HelpCircle, Send, Download
} from "lucide-react";
import { EmailAnalysisResult } from "../types";
import { getRiskBadgeClasses, getStatusBadge, getSafetyLevelBadge } from "../utils/helpers";
import { DocumentSimulatorModal } from "./DocumentSimulatorModal";

interface AnalysisResultCardProps {
  result: EmailAnalysisResult;
  onSimulateDocs?: () => void;
}

export const AnalysisResultCard: React.FC<AnalysisResultCardProps> = ({ result }) => {
  const [showSimModal, setShowSimModal] = useState(false);
  const riskBadge = getRiskBadgeClasses(result.overallRiskLevel);
  const statusBadge = getStatusBadge(result.status);
  const safetyBadge = getSafetyLevelBadge(result.documentSafety.safetyLevel);

  return (
    <div id="email-analysis-master-card" className="w-full bg-[#0a0a0a] rounded-3xl border border-white/5 shadow-2xl overflow-hidden space-y-6 p-6 sm:p-8 relative">
      {/* Background watermark */}
      <div className="absolute top-4 right-8 text-7xl sm:text-8xl font-serif italic text-white/[0.02] select-none pointer-events-none uppercase">
        {result.isReal ? "SAFE" : "RISK"}
      </div>

      {/* 1. Master Header Banner */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 border-b border-white/5 relative z-10">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${statusBadge.bg}`}>
              {result.isReal ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> : <XCircle className="w-3.5 h-3.5 text-rose-400" />}
              {statusBadge.label}
            </span>
            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold border ${riskBadge.bg} ${riskBadge.border}`}>
              {riskBadge.label}
            </span>
            <span className="text-[11px] text-white/40 font-mono tracking-wider">
              Audited: {new Date(result.analyzedAt).toLocaleTimeString()}
            </span>
          </div>

          <div className="flex items-baseline gap-2.5 flex-wrap">
            <h3 className="text-2xl sm:text-3xl font-serif italic text-white break-all">
              {result.email}
            </h3>
            {result.displayName && (
              <span className="text-xs font-medium text-white/70 bg-white/5 px-2.5 py-1 rounded-full border border-white/10">
                Display: "{result.displayName}"
              </span>
            )}
          </div>
          <p className="text-xs text-white/40">
            Local: <span className="font-mono text-white/70">{result.localPart}</span> • Domain: <span className="font-mono text-emerald-400">{result.domain}</span>
          </p>
        </div>

        {/* Quick Simulator CTA */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            id="btn-open-doc-sim"
            type="button"
            onClick={() => setShowSimModal(true)}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-emerald-500 hover:bg-emerald-400 text-black text-xs font-bold tracking-wider uppercase shadow-[0_0_20px_rgba(16,185,129,0.3)] transition-all active:scale-[0.98] cursor-pointer"
          >
            <FileText className="w-4 h-4 text-black" />
            <span>Simulate Document Dispatch</span>
          </button>
        </div>
      </div>

      {/* 2. Top Summary KPI Metrics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Real vs Fake Metric */}
        <div className="p-5 rounded-2xl border border-white/5 bg-white/[0.02] flex flex-col justify-between hover:border-white/10 transition-colors">
          <div className="flex items-center justify-between text-[10px] font-medium text-white/40 uppercase tracking-[0.25em] mb-3">
            <span>Inbox Realness</span>
            <Globe className="w-3.5 h-3.5 text-white/30" />
          </div>
          <div>
            <div className="text-2xl font-serif italic text-white flex items-baseline gap-1.5">
              {result.isReal ? "Verified Real" : "Fake / Inactive"}
              <span className="text-xs font-mono text-emerald-400 font-normal">
                ({result.realConfidence}%)
              </span>
            </div>
            <p className="text-xs text-white/50 mt-1">
              {result.dnsAnalysis.hasMxRecords
                ? `${result.dnsAnalysis.mxRecords.length} live MX server(s) active`
                : "No MX mail exchangers in DNS"}
            </p>
          </div>
        </div>

        {/* Document Safety Rating */}
        <div className="p-5 rounded-2xl border border-white/5 bg-white/[0.02] flex flex-col justify-between hover:border-white/10 transition-colors">
          <div className="flex items-center justify-between text-[10px] font-medium text-white/40 uppercase tracking-[0.25em] mb-3">
            <span>Doc Safety Score</span>
            <FileText className="w-3.5 h-3.5 text-white/30" />
          </div>
          <div>
            <div className="text-2xl font-serif italic text-white flex items-baseline gap-2">
              <span>{result.documentSafety.safetyScore}<span className="text-sm font-sans text-white/40">/100</span></span>
              <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase ${safetyBadge.bg}`}>
                {safetyBadge.label}
              </span>
            </div>
            <p className="text-xs text-white/50 mt-1">
              {result.documentSafety.isSafeToSend ? "Permitted for standard files" : "High data leakage vulnerability"}
            </p>
          </div>
        </div>

        {/* Threat Score */}
        <div className="p-5 rounded-2xl border border-white/5 bg-white/[0.02] flex flex-col justify-between hover:border-white/10 transition-colors">
          <div className="flex items-center justify-between text-[10px] font-medium text-white/40 uppercase tracking-[0.25em] mb-3">
            <span>Threat Score</span>
            <ShieldAlert className="w-3.5 h-3.5 text-white/30" />
          </div>
          <div>
            <div className="text-2xl font-serif italic text-white flex items-baseline gap-2">
              <span className={result.threatAnalysis.threatScore > 50 ? "text-rose-400" : "text-emerald-400"}>
                {result.threatAnalysis.threatScore}%
              </span>
              <span className="text-xs text-white/40 font-normal">
                {result.threatAnalysis.threatScore > 50 ? "High Risk" : "Minimal Risk"}
              </span>
            </div>
            <p className="text-xs text-white/50 mt-1 truncate">
              {result.threatAnalysis.isTyposquatting
                ? `Mimics ${result.threatAnalysis.impersonatedBrand || 'Brand'}`
                : `${result.threatAnalysis.detectedThreats.length} threat vectors detected`}
            </p>
          </div>
        </div>

        {/* Anti-Spoofing Authentication */}
        <div className="p-5 rounded-2xl border border-white/5 bg-white/[0.02] flex flex-col justify-between hover:border-white/10 transition-colors">
          <div className="flex items-center justify-between text-[10px] font-medium text-white/40 uppercase tracking-[0.25em] mb-3">
            <span>Anti-Spoofing Auth</span>
            <Lock className="w-3.5 h-3.5 text-white/30" />
          </div>
          <div>
            <div className="text-sm font-mono font-semibold text-white flex items-center gap-2">
              <span className={`inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full ${result.dnsAnalysis.hasSpf ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30' : 'bg-white/5 text-white/50'}`}>
                SPF: {result.dnsAnalysis.hasSpf ? 'PASS' : 'NONE'}
              </span>
              <span className={`inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full ${result.dnsAnalysis.hasDmarc ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30' : 'bg-rose-500/15 text-rose-300 border border-rose-500/30'}`}>
                DMARC: {result.dnsAnalysis.hasDmarc ? 'PASS' : 'MISSING'}
              </span>
            </div>
            <p className="text-xs text-white/50 mt-1">
              {result.dnsAnalysis.hasDmarc ? "Enforcing mailbox authenticity" : "Vulnerable to sender spoofing"}
            </p>
          </div>
        </div>
      </div>

      {/* 3. Deep Dive Grid: Document Transmission & Threat Detection */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Document Transmission Safety Details */}
        <div className="p-6 rounded-3xl border border-white/5 bg-white/[0.03] space-y-4">
          <div className="flex items-center justify-between border-b border-white/5 pb-4">
            <h4 className="font-serif italic text-white text-base sm:text-lg flex items-center gap-2">
              <FileText className="w-4 h-4 text-emerald-400" />
              Document Transmission Assessment
            </h4>
            <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
              result.documentSafety.isSafeToSend ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30" : "bg-rose-500/15 text-rose-300 border border-rose-500/30"
            }`}>
              {result.documentSafety.isSafeToSend ? "Safe To Send" : "Restricted Dispatch"}
            </span>
          </div>

          <p className="text-xs sm:text-sm text-white/70 leading-relaxed font-light">
            {result.documentSafety.summary}
          </p>

          {/* Allowed vs Restricted Lists */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
            <div className="p-3.5 rounded-2xl bg-emerald-500/5 border border-emerald-500/15">
              <div className="text-[10px] font-bold text-emerald-400 uppercase tracking-widest mb-2 flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                Permitted Documents
              </div>
              <ul className="space-y-1.5">
                {result.documentSafety.allowedDocumentTypes.map((doc, idx) => (
                  <li key={idx} className="text-xs text-emerald-200/90 flex items-start gap-1.5">
                    <span className="text-emerald-400 font-bold">•</span>
                    <span>{doc}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="p-3.5 rounded-2xl bg-rose-500/5 border border-rose-500/15">
              <div className="text-[10px] font-bold text-rose-400 uppercase tracking-widest mb-2 flex items-center gap-1">
                <XCircle className="w-3.5 h-3.5 text-rose-400" />
                Restricted / Prohibited
              </div>
              <ul className="space-y-1.5">
                {result.documentSafety.restrictedDocumentTypes.map((doc, idx) => (
                  <li key={idx} className="text-xs text-rose-200/90 flex items-start gap-1.5">
                    <span className="text-rose-400 font-bold">•</span>
                    <span>{doc}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Precautions */}
          <div className="pt-2">
            <div className="text-[10px] font-bold text-white/40 uppercase tracking-widest mb-2 flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5 text-white/40" />
              Recommended Security Controls
            </div>
            <ul className="space-y-1.5 bg-black/40 p-3.5 rounded-2xl border border-white/5">
              {result.documentSafety.recommendedPrecautions.map((prec, idx) => (
                <li key={idx} className="text-xs text-white/70 flex items-start gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 mt-1.5 shrink-0" />
                  <span>{prec}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Phishing, Typosquatting & Email Name Threat Details */}
        <div className="p-6 rounded-3xl border border-white/5 bg-white/[0.03] space-y-4">
          <div className="flex items-center justify-between border-b border-white/5 pb-4">
            <h4 className="font-serif italic text-white text-base sm:text-lg flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-rose-400" />
              Threat & Typosquatting Matrix
            </h4>
            <span className="text-xs font-mono text-white/40">
              {result.threatAnalysis.detectedThreats.length} Flagged Item(s)
            </span>
          </div>

          {/* Typosquatting Visual Alert */}
          {result.threatAnalysis.isTyposquatting && (
            <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 space-y-2.5">
              <div className="flex items-center gap-2 text-rose-300 font-bold text-xs sm:text-sm">
                <AlertOctagon className="w-4 h-4 text-rose-400 shrink-0" />
                Brand Impersonation & Typosquatting Detected!
              </div>
              <div className="flex items-center gap-4 text-xs font-mono bg-black/60 p-2.5 rounded-xl border border-rose-500/20">
                <div>
                  <span className="text-white/40 text-[10px] block">TARGET BRAND:</span>
                  <span className="text-emerald-400 font-bold">{result.threatAnalysis.typosquattingTarget || result.threatAnalysis.impersonatedBrand}</span>
                </div>
                <div className="text-white/30 font-sans">vs</div>
                <div>
                  <span className="text-white/40 text-[10px] block">SPOOFED DOMAIN:</span>
                  <span className="text-rose-400 font-bold bg-rose-500/20 px-2 py-0.5 rounded">{result.domain}</span>
                </div>
              </div>
              <p className="text-xs text-rose-300/90 leading-relaxed">
                This email mimics <strong>{result.threatAnalysis.impersonatedBrand}</strong> to deceive users into dispatching contracts, wire transfers, or sensitive corporate credentials.
              </p>
            </div>
          )}

          {/* Homoglyph notice */}
          {result.threatAnalysis.isHomoglyphAttack && !result.threatAnalysis.isTyposquatting && (
            <div className="p-3 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-300">
              <span className="font-bold">Visual Homoglyph Attack: </span>
              Domain leverages character substitutions (e.g. numeric '1' or '0') designed to evade visual human detection.
            </div>
          )}

          {/* Detected Threats List */}
          <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
            {result.threatAnalysis.detectedThreats.length === 0 ? (
              <div className="p-4 rounded-2xl bg-emerald-500/5 border border-emerald-500/20 text-emerald-300 text-xs flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Zero typosquatting, brand impersonation, or dangerous keywords identified.</span>
              </div>
            ) : (
              result.threatAnalysis.detectedThreats.map((threat, idx) => {
                const threatRisk = getRiskBadgeClasses(threat.severity);
                return (
                  <div key={idx} className="p-3.5 rounded-2xl border border-white/5 bg-black/40 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium text-white text-xs">{threat.title}</span>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${threatRisk.bg} ${threatRisk.border}`}>
                        {threat.severity.toUpperCase()}
                      </span>
                    </div>
                    <p className="text-xs text-white/60 leading-relaxed">
                      {threat.description}
                    </p>
                  </div>
                );
              })
            )}
          </div>

          {/* Trigger keywords badge list if any */}
          {result.threatAnalysis.suspiciousKeywords && result.threatAnalysis.suspiciousKeywords.length > 0 && (
            <div className="pt-2 border-t border-white/5 flex items-center gap-2 flex-wrap">
              <span className="text-[10px] font-bold uppercase tracking-wider text-white/40">Urgency Flags:</span>
              {result.threatAnalysis.suspiciousKeywords.map((kw, idx) => (
                <span key={idx} className="px-2 py-0.5 rounded-full text-xs font-mono font-semibold bg-rose-500/15 text-rose-300 border border-rose-500/30">
                  "{kw}"
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* 4. Live DNS Technical Matrix */}
      <div className="p-6 rounded-3xl border border-white/5 bg-white/[0.02] space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-[10px] uppercase tracking-[0.3em] text-white/40 flex items-center gap-2">
            <Server className="w-3.5 h-3.5 text-emerald-400" />
            Threat Matrix & Network Telemetry
          </h2>
          <span className="text-xs text-white/40 font-mono">
            Direct DNS Nameserver Verification
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="bg-black/40 p-4 rounded-2xl border border-white/5">
            <div className="text-[10px] text-white/40 uppercase tracking-wider mb-1">MX Mail Routing</div>
            <div className="text-xs font-bold text-emerald-400">
              {result.dnsAnalysis.hasMxRecords ? "VALID" : "DEAD"}
            </div>
            {result.dnsAnalysis.mxRecords.length > 0 && (
              <p className="text-[11px] font-mono text-white/40 truncate mt-1">
                {result.dnsAnalysis.mxRecords[0].exchange}
              </p>
            )}
          </div>

          <div className="bg-black/40 p-4 rounded-2xl border border-white/5">
            <div className="text-[10px] text-white/40 uppercase tracking-wider mb-1">Domain Type</div>
            <div className="text-xs font-bold text-white">
              {result.dnsAnalysis.isDisposable ? (
                <span className="text-purple-400">BURNER</span>
              ) : result.dnsAnalysis.isFreeProvider ? (
                <span className="text-blue-400">CONSUMER</span>
              ) : (
                <span className="text-emerald-400">ENTERPRISE</span>
              )}
            </div>
            <p className="text-[11px] text-white/40 mt-1">
              {result.dnsAnalysis.isRoleBased ? "Role / Generic Inbox" : "Personal User"}
            </p>
          </div>

          <div className="bg-black/40 p-4 rounded-2xl border border-white/5">
            <div className="text-[10px] text-white/40 uppercase tracking-wider mb-1">SPF Policy</div>
            <div className={`text-xs font-bold ${result.dnsAnalysis.hasSpf ? "text-emerald-400" : "text-white/40"}`}>
              {result.dnsAnalysis.hasSpf ? "ACTIVE" : "NONE"}
            </div>
            {result.dnsAnalysis.spfRecord && (
              <p className="text-[11px] font-mono text-white/40 truncate mt-1">
                {result.dnsAnalysis.spfRecord}
              </p>
            )}
          </div>

          <div className="bg-black/40 p-4 rounded-2xl border border-white/5">
            <div className="text-[10px] text-white/40 uppercase tracking-wider mb-1">DMARC Protection</div>
            <div className={`text-xs font-bold ${result.dnsAnalysis.hasDmarc ? "text-emerald-400" : "text-rose-400"}`}>
              {result.dnsAnalysis.hasDmarc ? "ENFORCED" : "UNPROTECTED"}
            </div>
            {result.dnsAnalysis.dmarcRecord && (
              <p className="text-[11px] font-mono text-white/40 truncate mt-1">
                {result.dnsAnalysis.dmarcRecord}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* 5. AI Verdict & Conclusion */}
      {result.aiEvaluation && (
        <div className="p-6 rounded-3xl bg-emerald-600/10 border border-emerald-500/20 text-white space-y-3 relative overflow-hidden">
          <div className="flex items-center justify-between border-b border-emerald-500/20 pb-3">
            <div className="flex items-center gap-2">
              <Zap className="w-4 h-4 text-emerald-400" />
              <span className="text-[10px] uppercase tracking-[0.25em] font-semibold text-emerald-400">
                AI Threat Assessment
              </span>
            </div>
            <span className="text-xs font-serif italic text-white/80">
              {result.aiEvaluation.verdictHeadline}
            </span>
          </div>

          <p className="text-sm sm:text-base font-serif italic text-white/90 leading-relaxed">
            "{result.aiEvaluation.detailedExplanation}"
          </p>

          {result.aiEvaluation.safetyRecommendations && result.aiEvaluation.safetyRecommendations.length > 0 && (
            <div className="pt-2 border-t border-emerald-500/15">
              <div className="text-[10px] uppercase tracking-[0.2em] font-bold text-emerald-400 mb-2">
                Operational Directives
              </div>
              <ul className="space-y-1">
                {result.aiEvaluation.safetyRecommendations.map((rec, idx) => (
                  <li key={idx} className="text-xs text-white/80 flex items-start gap-2 font-light">
                    <span className="text-emerald-400 font-bold">•</span>
                    <span>{rec}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {/* Document Simulator Modal Popup */}
      {showSimModal && (
        <DocumentSimulatorModal
          emailResult={result}
          onClose={() => setShowSimModal(false)}
        />
      )}
    </div>
  );
};
