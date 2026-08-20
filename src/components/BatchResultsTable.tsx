import React, { useState } from "react";
import {
  Search, Download, Filter, CheckCircle2, XCircle, AlertTriangle,
  ShieldAlert, FileText, ChevronRight, RefreshCw, Eye
} from "lucide-react";
import { EmailAnalysisResult } from "../types";
import { getRiskBadgeClasses, getStatusBadge, exportToCSV, exportToJSON } from "../utils/helpers";
import { AnalysisResultCard } from "./AnalysisResultCard";

interface BatchResultsTableProps {
  results: EmailAnalysisResult[];
  onClearBatch: () => void;
}

export const BatchResultsTable: React.FC<BatchResultsTableProps> = ({
  results,
  onClearBatch
}) => {
  const [searchTerm, setSearchTerm] = useState("");
  const [filterRisk, setFilterRisk] = useState<string>("all");
  const [selectedResult, setSelectedResult] = useState<EmailAnalysisResult | null>(null);

  // Filter logic
  const filtered = results.filter((r) => {
    const matchesSearch =
      r.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      r.domain.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (r.displayName && r.displayName.toLowerCase().includes(searchTerm.toLowerCase()));

    if (!matchesSearch) return false;

    if (filterRisk === "safe_docs") return r.documentSafety.isSafeToSend;
    if (filterRisk === "unsafe_docs") return !r.documentSafety.isSafeToSend;
    if (filterRisk === "real") return r.isReal;
    if (filterRisk === "fake") return !r.isReal;
    if (filterRisk === "phishing") return r.threatAnalysis.isPhishingThreat || r.threatAnalysis.isTyposquatting;
    if (filterRisk === "disposable") return r.dnsAnalysis.isDisposable;
    if (filterRisk === "critical") return r.overallRiskLevel === "critical";

    return true;
  });

  // Calculate Batch KPIs
  const total = results.length;
  const realCount = results.filter(r => r.isReal).length;
  const fakeCount = results.filter(r => !r.isReal).length;
  const safeDocsCount = results.filter(r => r.documentSafety.isSafeToSend).length;
  const threatsCount = results.filter(r => r.threatAnalysis.isPhishingThreat || r.threatAnalysis.isTyposquatting).length;
  const avgThreatScore = total > 0 ? Math.round(results.reduce((acc, r) => acc + r.threatAnalysis.threatScore, 0) / total) : 0;

  return (
    <div id="batch-results-section" className="w-full space-y-6">
      {/* Batch KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="p-4 rounded-2xl bg-[#0a0a0a] border border-white/5 shadow-lg">
          <span className="text-[10px] font-bold text-white/40 uppercase tracking-[0.2em]">Total Scanned</span>
          <div className="text-2xl font-serif italic text-white mt-1">{total}</div>
        </div>
        <div className="p-4 rounded-2xl bg-[#0a0a0a] border border-white/5 shadow-lg">
          <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-[0.2em]">Real Inboxes</span>
          <div className="text-2xl font-serif italic text-emerald-400 mt-1">{realCount}</div>
        </div>
        <div className="p-4 rounded-2xl bg-[#0a0a0a] border border-white/5 shadow-lg">
          <span className="text-[10px] font-bold text-rose-400 uppercase tracking-[0.2em]">Fake / Dead MX</span>
          <div className="text-2xl font-serif italic text-rose-400 mt-1">{fakeCount}</div>
        </div>
        <div className="p-4 rounded-2xl bg-[#0a0a0a] border border-white/5 shadow-lg">
          <span className="text-[10px] font-bold text-purple-400 uppercase tracking-[0.2em]">Phishing Traps</span>
          <div className="text-2xl font-serif italic text-purple-300 mt-1">{threatsCount}</div>
        </div>
        <div className="p-4 rounded-2xl bg-[#0a0a0a] border border-white/5 shadow-lg">
          <span className="text-[10px] font-bold text-teal-400 uppercase tracking-[0.2em]">Safe For Docs</span>
          <div className="text-2xl font-serif italic text-teal-300 mt-1">{safeDocsCount}</div>
        </div>
        <div className="p-4 rounded-2xl bg-[#0a0a0a] border border-white/5 shadow-lg">
          <span className="text-[10px] font-bold text-white/40 uppercase tracking-[0.2em]">Avg Threat</span>
          <div className="text-2xl font-serif italic text-emerald-400 mt-1">{avgThreatScore}%</div>
        </div>
      </div>

      {/* Filter & Export Toolbar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-[#0a0a0a] p-4 rounded-2xl border border-white/5 shadow-lg">
        {/* Search */}
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-white/30 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search email, domain, or display name..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-3 py-2 text-xs sm:text-sm rounded-full border border-white/10 bg-white/5 text-white placeholder:text-white/30 focus:outline-hidden focus:border-emerald-500/50"
          />
        </div>

        {/* Filter Dropdown */}
        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center gap-1.5 bg-white/5 px-3 py-1.5 rounded-full border border-white/10 text-xs font-medium">
            <Filter className="w-3.5 h-3.5 text-white/40" />
            <select
              value={filterRisk}
              onChange={(e) => setFilterRisk(e.target.value)}
              className="bg-transparent border-0 text-xs text-white focus:outline-hidden pr-2 cursor-pointer"
            >
              <option value="all" className="bg-[#0a0a0a] text-white">All Records ({results.length})</option>
              <option value="safe_docs" className="bg-[#0a0a0a] text-white">Safe for Docs ({safeDocsCount})</option>
              <option value="unsafe_docs" className="bg-[#0a0a0a] text-white">Unsafe for Docs ({total - safeDocsCount})</option>
              <option value="real" className="bg-[#0a0a0a] text-white">Real Inboxes Only ({realCount})</option>
              <option value="fake" className="bg-[#0a0a0a] text-white">Fake / Dead ({fakeCount})</option>
              <option value="phishing" className="bg-[#0a0a0a] text-white">Phishing & Typosquats ({threatsCount})</option>
              <option value="disposable" className="bg-[#0a0a0a] text-white">Disposable Burners</option>
              <option value="critical" className="bg-[#0a0a0a] text-white">Critical Risk</option>
            </select>
          </div>

          {/* Export Actions */}
          <button
            type="button"
            onClick={() => exportToCSV(results)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-white/10 bg-white/5 hover:bg-white/10 text-xs font-semibold text-white/80 transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-emerald-400" />
            <span>CSV</span>
          </button>
          <button
            type="button"
            onClick={() => exportToJSON(results)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-white/10 bg-white/5 hover:bg-white/10 text-xs font-semibold text-white/80 transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-teal-400" />
            <span>JSON</span>
          </button>
          <button
            type="button"
            onClick={onClearBatch}
            className="text-xs font-medium text-white/40 hover:text-white/80 px-2 py-1 cursor-pointer"
          >
            Clear Log
          </button>
        </div>
      </div>

      {/* Table Card */}
      <div className="bg-[#0a0a0a] rounded-3xl border border-white/5 shadow-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-white/5 bg-white/[0.02] text-[10px] font-bold text-white/40 uppercase tracking-[0.2em]">
                <th className="py-4 px-5">Target Address</th>
                <th className="py-4 px-4">Inbox Health</th>
                <th className="py-4 px-4">Doc Protocol</th>
                <th className="py-4 px-4">Threat Vectors</th>
                <th className="py-4 px-4">Authentication</th>
                <th className="py-4 px-5 text-right">Inspect</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-white/40 text-xs">
                    No email addresses match your filter criteria.
                  </td>
                </tr>
              ) : (
                filtered.map((item) => {
                  const status = getStatusBadge(item.status);
                  const risk = getRiskBadgeClasses(item.overallRiskLevel);

                  return (
                    <tr
                      key={item.id}
                      className="hover:bg-white/[0.03] transition-colors group cursor-pointer"
                      onClick={() => setSelectedResult(item)}
                    >
                      <td className="py-4 px-5">
                        <div className="font-mono text-white break-all">
                          {item.email}
                        </div>
                        {item.displayName && (
                          <div className="text-[11px] text-white/40 font-sans mt-0.5">
                            Display: "{item.displayName}"
                          </div>
                        )}
                      </td>

                      <td className="py-4 px-4 whitespace-nowrap">
                        <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold ${status.bg}`}>
                          {item.isReal ? <CheckCircle2 className="w-3 h-3 text-emerald-400" /> : <XCircle className="w-3 h-3 text-rose-400" />}
                          {item.isReal ? `Real (${item.realConfidence}%)` : `Fake / Dead`}
                        </span>
                      </td>

                      <td className="py-4 px-4 whitespace-nowrap">
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold ${
                          item.documentSafety.isSafeToSend
                            ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30"
                            : "bg-rose-500/15 text-rose-300 border border-rose-500/30"
                        }`}>
                          <FileText className="w-3 h-3" />
                          {item.documentSafety.isSafeToSend ? `Safe (${item.documentSafety.safetyScore}%)` : `Restricted`}
                        </span>
                      </td>

                      <td className="py-4 px-4">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${risk.bg} ${risk.border}`}>
                            {item.threatAnalysis.threatScore}% Risk
                          </span>
                          {item.threatAnalysis.isTyposquatting && (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/15 text-rose-300 border border-rose-500/30">
                              Typosquat
                            </span>
                          )}
                          {item.dnsAnalysis.isDisposable && (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-500/15 text-purple-300 border border-purple-500/30">
                              Burner
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="py-4 px-4 whitespace-nowrap text-xs font-mono text-white/50">
                        <span className={item.dnsAnalysis.hasMxRecords ? "text-emerald-400" : "text-rose-400"}>
                          MX:{item.dnsAnalysis.hasMxRecords ? "OK" : "FAIL"}
                        </span>{" "}
                        •{" "}
                        <span className={item.dnsAnalysis.hasDmarc ? "text-emerald-400" : "text-rose-400"}>
                          DMARC:{item.dnsAnalysis.hasDmarc ? "OK" : "MISS"}
                        </span>
                      </td>

                      <td className="py-4 px-5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedResult(item);
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-white/5 hover:bg-emerald-500 hover:text-black text-white/80 transition-all cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>View</span>
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Selected Item Modal Drilldown */}
      {selectedResult && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="w-full max-w-4xl max-h-[90vh] overflow-y-auto bg-[#080808] border border-white/10 rounded-3xl shadow-2xl p-6 sm:p-8 relative my-6">
            <button
              onClick={() => setSelectedResult(null)}
              className="absolute top-6 right-6 text-white/60 hover:text-white text-xs font-bold bg-white/10 hover:bg-white/20 px-4 py-2 rounded-full transition-colors cursor-pointer"
            >
              Close Full Audit
            </button>
            <AnalysisResultCard result={selectedResult} />
          </div>
        </div>
      )}
    </div>
  );
};
