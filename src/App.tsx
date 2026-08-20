import React, { useState, useEffect } from "react";
import { Header } from "./components/Header";
import { SingleEmailChecker } from "./components/SingleEmailChecker";
import { BulkEmailUploader } from "./components/BulkEmailUploader";
import { AnalysisResultCard } from "./components/AnalysisResultCard";
import { BatchResultsTable } from "./components/BatchResultsTable";
import { ThreatGlossaryModal } from "./components/ThreatGlossaryModal";
import { AuditReportModal } from "./components/AuditReportModal";
import { EmailAnalysisResult } from "./types";
import { ShieldCheck, ArrowRight, History, Sparkles, FileText, CheckCircle2, Lock, ShieldAlert } from "lucide-react";

export default function App() {
  const [activeTab, setActiveTab] = useState<"single" | "bulk" | "history">("single");
  const [singleResult, setSingleResult] = useState<EmailAnalysisResult | null>(null);
  const [batchResults, setBatchResults] = useState<EmailAnalysisResult[]>([]);
  const [historyList, setHistoryList] = useState<EmailAnalysisResult[]>([]);
  const [isLoadingSingle, setIsLoadingSingle] = useState(false);
  const [isLoadingBatch, setIsLoadingBatch] = useState(false);
  const [batchProgress, setBatchProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);

  // Modals
  const [showGlossary, setShowGlossary] = useState(false);
  const [showReport, setShowReport] = useState(false);

  // Load history from localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem("mailguard_audit_history");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          setHistoryList(parsed);
        }
      }
    } catch (e) {
      console.warn("Could not load audit history from localStorage", e);
    }
  }, []);

  // Save to history helper
  const saveToHistory = (newItems: EmailAnalysisResult[]) => {
    setHistoryList((prev) => {
      // deduplicate by email + timestamp
      const combined = [...newItems, ...prev];
      const seen = new Set<string>();
      const deduplicated: EmailAnalysisResult[] = [];
      for (const item of combined) {
        if (!seen.has(item.email)) {
          seen.add(item.email);
          deduplicated.push(item);
        }
      }
      const trimmed = deduplicated.slice(0, 100);
      try {
        localStorage.setItem("mailguard_audit_history", JSON.stringify(trimmed));
      } catch (_) {}
      return trimmed;
    });
  };

  // Run single email analysis
  const handleAnalyzeSingle = async (emailInput: string) => {
    setIsLoadingSingle(true);
    setError(null);
    try {
      const res = await fetch("/api/analyze-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: emailInput })
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || `Server returned error ${res.status}`);
      }

      const result: EmailAnalysisResult = await res.json();
      setSingleResult(result);
      saveToHistory([result]);
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Failed to analyze email address. Please verify network connectivity.");
    } finally {
      setIsLoadingSingle(false);
    }
  };

  // Run batch email analysis
  const handleAnalyzeBatch = async (emails: string[]) => {
    setIsLoadingBatch(true);
    setBatchProgress(10);
    setError(null);

    // Simulate progress while waiting for chunked server DNS resolutions
    const progressInterval = setInterval(() => {
      setBatchProgress((p) => (p < 90 ? p + 15 : p));
    }, 400);

    try {
      const res = await fetch("/api/analyze-batch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ emails })
      });

      clearInterval(progressInterval);
      setBatchProgress(100);

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || "Batch processing failed.");
      }

      const data = await res.json();
      const results: EmailAnalysisResult[] = data.results || [];
      setBatchResults(results);
      saveToHistory(results);
      setActiveTab("bulk");
    } catch (err: any) {
      clearInterval(progressInterval);
      console.error(err);
      setError(err.message || "Failed to complete batch email analysis.");
    } finally {
      setTimeout(() => {
        setIsLoadingBatch(false);
        setBatchProgress(0);
      }, 300);
    }
  };

  const handleClearHistory = () => {
    setHistoryList([]);
    try {
      localStorage.removeItem("mailguard_audit_history");
    } catch (_) {}
  };

  const activeAuditList = batchResults.length > 0 ? batchResults : historyList;

  return (
    <div className="min-h-screen bg-[#050505] text-[#e0e0e0] flex flex-col font-sans selection:bg-emerald-500 selection:text-black">
      {/* Navigation Header */}
      <Header
        onOpenGlossary={() => setShowGlossary(true)}
        onOpenReport={() => setShowReport(true)}
        hasResults={singleResult !== null || activeAuditList.length > 0}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
      />

      {/* Main Workspace Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* TAB 1: Single Email Inspector */}
        {activeTab === "single" && (
          <div className="space-y-8">
            <SingleEmailChecker
              onAnalyze={handleAnalyzeSingle}
              isLoading={isLoadingSingle}
              error={error}
            />

            {/* Analysis Output View */}
            {singleResult && (
              <div className="pt-2 animate-in fade-in duration-300">
                <div className="flex items-center justify-between mb-3 px-1">
                  <h3 className="text-[10px] font-bold uppercase tracking-[0.25em] text-white/40 flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-emerald-400" />
                    Security & Transmission Dossier
                  </h3>
                  <button
                    onClick={() => setSingleResult(null)}
                    className="text-xs font-semibold text-white/40 hover:text-white transition-colors cursor-pointer"
                  >
                    Close Dossier
                  </button>
                </div>
                <AnalysisResultCard result={singleResult} />
              </div>
            )}
          </div>
        )}

        {/* TAB 2: Bulk Upload & Batch Inspector */}
        {activeTab === "bulk" && (
          <div className="space-y-8">
            <BulkEmailUploader
              onAnalyzeBatch={handleAnalyzeBatch}
              isLoading={isLoadingBatch}
              progress={batchProgress}
            />

            {batchResults.length > 0 && (
              <div className="pt-4 space-y-3 animate-in fade-in duration-300">
                <div className="flex items-center justify-between px-1">
                  <h3 className="text-sm font-serif italic text-white flex items-center gap-2">
                    <FileText className="w-4 h-4 text-emerald-400" />
                    Batch Scanning Telemetry ({batchResults.length} Verified)
                  </h3>
                </div>
                <BatchResultsTable
                  results={batchResults}
                  onClearBatch={() => setBatchResults([])}
                />
              </div>
            )}
          </div>
        )}

        {/* TAB 3: Audit Log / History Table */}
        {activeTab === "history" && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#0a0a0a] p-6 rounded-3xl border border-white/5 shadow-2xl">
              <div>
                <h2 className="text-xl sm:text-2xl font-serif italic text-white tracking-tight flex items-center gap-2.5">
                  <History className="w-5 h-5 text-emerald-400" />
                  Historical Email Audit Dossier
                </h2>
                <p className="text-xs sm:text-sm text-white/40 font-light mt-1">
                  All verified email targets, DNS deliverability records, and DLP safety ratings archived in this local session.
                </p>
              </div>
              {historyList.length > 0 && (
                <button
                  type="button"
                  onClick={() => setShowReport(true)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 text-white text-xs font-semibold transition-colors cursor-pointer shrink-0"
                >
                  <FileText className="w-4 h-4 text-emerald-400" />
                  <span>Generate Executive Audit</span>
                </button>
              )}
            </div>

            {historyList.length === 0 ? (
              <div className="p-16 text-center bg-[#0a0a0a] rounded-3xl border border-white/5 space-y-4">
                <div className="w-14 h-14 rounded-full bg-white/5 border border-white/10 flex items-center justify-center mx-auto text-white/40">
                  <History className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-serif italic text-white">No Telemetry Recorded Yet</h3>
                <p className="text-xs text-white/40 max-w-md mx-auto font-light leading-relaxed">
                  Execute a single address verification or upload a roster of bulk targets to build a cryptographically sound audit trail.
                </p>
                <button
                  onClick={() => setActiveTab("single")}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-emerald-500 hover:bg-emerald-400 text-black font-bold text-xs uppercase tracking-wider transition-all shadow-[0_0_20px_rgba(16,185,129,0.3)] mt-2 cursor-pointer"
                >
                  <span>Begin Target Scan</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <BatchResultsTable
                results={historyList}
                onClearBatch={handleClearHistory}
              />
            )}
          </div>
        )}
      </main>

      {/* Threat Glossary Modal */}
      {showGlossary && (
        <ThreatGlossaryModal onClose={() => setShowGlossary(false)} />
      )}

      {/* Printable / Downloadable Audit Report Modal */}
      {showReport && (
        <AuditReportModal
          results={singleResult ? [singleResult, ...activeAuditList.filter(x => x.id !== singleResult.id)] : activeAuditList}
          onClose={() => setShowReport(false)}
        />
      )}

      {/* Clean Professional Footer */}
      <footer className="w-full border-t border-white/5 bg-[#080808] py-8 mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-white/40">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span className="font-semibold text-white/80">MailGuard AI Threat Guardian</span>
            <span>• RFC 5322 Syntax + DNS MX / SPF / DMARC + Gemini 3.7 Threat Analysis</span>
          </div>
          <div className="flex items-center gap-4">
            <button
              onClick={() => setShowGlossary(true)}
              className="hover:text-emerald-400 transition-colors cursor-pointer"
            >
              Adversarial Threat Lexicon
            </button>
            <span className="text-white/20">•</span>
            <span>Zero-Trust Document DLP Ready</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
