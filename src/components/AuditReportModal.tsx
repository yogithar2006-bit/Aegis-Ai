import React from "react";
import { X, Printer, Download, ShieldCheck, CheckCircle2, XCircle, FileText, Lock } from "lucide-react";
import { EmailAnalysisResult } from "../types";
import { exportToCSV, exportToJSON } from "../utils/helpers";

interface AuditReportModalProps {
  results: EmailAnalysisResult[];
  onClose: () => void;
}

export const AuditReportModal: React.FC<AuditReportModalProps> = ({ results, onClose }) => {
  const handlePrint = () => {
    window.print();
  };

  const total = results.length;
  const realCount = results.filter(r => r.isReal).length;
  const safeDocsCount = results.filter(r => r.documentSafety.isSafeToSend).length;
  const threatsCount = results.filter(r => r.threatAnalysis.isPhishingThreat || r.threatAnalysis.isTyposquatting).length;

  return (
    <div id="audit-report-modal-overlay" className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto print:p-0 print:bg-white">
      <div className="bg-[#0a0a0a] w-full max-w-4xl rounded-3xl shadow-2xl border border-white/10 overflow-hidden my-8 print:bg-white print:text-black print:border-none print:shadow-none print:my-0">
        {/* Modal Top Bar (Hidden during print) */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-white/5 bg-white/[0.02] print:hidden">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center">
              <ShieldCheck className="w-5 h-5 text-emerald-400" />
            </div>
            <h3 className="font-serif italic text-white text-base sm:text-lg">Security & Transmission Audit Executive Dossier</h3>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-white/10 bg-white/5 hover:bg-white/10 text-xs font-semibold text-white/80 cursor-pointer transition-colors"
            >
              <Printer className="w-3.5 h-3.5 text-white/60" />
              <span>Print Report</span>
            </button>
            <button
              onClick={() => exportToCSV(results)}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-emerald-500 hover:bg-emerald-400 text-black text-xs font-bold uppercase tracking-wider cursor-pointer transition-colors"
            >
              <Download className="w-3.5 h-3.5 text-black" />
              <span>Export CSV</span>
            </button>
            <button
              onClick={onClose}
              className="p-2 rounded-full text-white/40 hover:text-white hover:bg-white/5 cursor-pointer transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Report Document Body */}
        <div className="p-8 space-y-6 text-white print:text-black print:p-4">
          {/* Document Header */}
          <div className="border-b border-white/10 print:border-slate-300 pb-5 flex justify-between items-start">
            <div>
              <div className="text-[10px] font-bold uppercase tracking-[0.25em] text-emerald-400 print:text-slate-600">Enterprise Security Assessment</div>
              <h1 className="text-2xl sm:text-3xl font-serif italic text-white print:text-slate-900 mt-1">Email Legitimacy & Threat Audit Log</h1>
              <p className="text-xs text-white/40 print:text-slate-500 mt-1">
                Generated via MailGuard AI • Real-time DNS MX Resolution + Gemini 3.7 Threat Analysis
              </p>
            </div>
            <div className="text-right text-xs font-mono text-white/40 print:text-slate-500">
              <div>Date: {new Date().toLocaleDateString()}</div>
              <div>Time: {new Date().toLocaleTimeString()}</div>
              <div>Records: {total}</div>
            </div>
          </div>

          {/* KPI Summary Block */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-4 rounded-2xl bg-white/[0.02] border border-white/5 print:bg-slate-50 print:border-slate-200">
            <div>
              <span className="text-[10px] uppercase font-bold text-white/40 print:text-slate-500 tracking-wider">Total Inspected</span>
              <div className="text-2xl font-serif italic text-white print:text-slate-900 mt-0.5">{total}</div>
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold text-emerald-400 print:text-emerald-700 tracking-wider">Genuine Inboxes</span>
              <div className="text-2xl font-serif italic text-emerald-400 print:text-emerald-900 mt-0.5">{realCount}</div>
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold text-teal-400 print:text-blue-700 tracking-wider">Safe For Documents</span>
              <div className="text-2xl font-serif italic text-teal-300 print:text-blue-900 mt-0.5">{safeDocsCount}</div>
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold text-rose-400 print:text-rose-700 tracking-wider">Phishing / Threats</span>
              <div className="text-2xl font-serif italic text-rose-400 print:text-rose-900 mt-0.5">{threatsCount}</div>
            </div>
          </div>

          {/* Audit Records Table */}
          <div className="overflow-x-auto rounded-2xl border border-white/5 print:border-slate-300">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-white/[0.03] print:bg-slate-100 border-b border-white/5 print:border-slate-300 text-white/40 print:text-slate-600 font-bold uppercase text-[10px] tracking-wider">
                  <th className="py-3 px-4">Email Target</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-3">Doc Protocol</th>
                  <th className="py-3 px-3">Threat</th>
                  <th className="py-3 px-3">DNS Auth</th>
                  <th className="py-3 px-4">Key Risk Vectors</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 print:divide-slate-200">
                {results.map((r, i) => (
                  <tr key={i} className="hover:bg-white/[0.02] print:hover:bg-slate-50">
                    <td className="py-3 px-4 font-mono text-white print:text-slate-900">
                      {r.email}
                      {r.displayName && <div className="text-[10px] text-white/40 print:text-slate-500 font-sans">"{r.displayName}"</div>}
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap font-medium">
                      <span className={r.isReal ? "text-emerald-400 print:text-emerald-700" : "text-rose-400 print:text-rose-700"}>
                        {r.isReal ? `Real (${r.realConfidence}%)` : `Fake / Dead`}
                      </span>
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      <span className={r.documentSafety.isSafeToSend ? "text-emerald-400 print:text-emerald-700 font-semibold" : "text-rose-400 print:text-rose-700 font-semibold"}>
                        {r.documentSafety.isSafeToSend ? `Safe (${r.documentSafety.safetyScore}%)` : `Prohibited`}
                      </span>
                    </td>
                    <td className="py-3 px-3 font-mono font-bold text-white print:text-slate-900">
                      {r.threatAnalysis.threatScore}%
                    </td>
                    <td className="py-3 px-3 font-mono text-[11px] text-white/50 print:text-slate-600 whitespace-nowrap">
                      MX: {r.dnsAnalysis.hasMxRecords ? "PASS" : "FAIL"} | SPF: {r.dnsAnalysis.hasSpf ? "PASS" : "NONE"}
                    </td>
                    <td className="py-3 px-4 text-[11px] text-white/60 print:text-slate-600">
                      {r.threatAnalysis.isTyposquatting ? (
                        <span className="text-rose-400 print:text-rose-700 font-bold">Typosquatting {r.threatAnalysis.impersonatedBrand}</span>
                      ) : r.threatAnalysis.detectedThreats.length > 0 ? (
                        r.threatAnalysis.detectedThreats[0].title
                      ) : (
                        "Clean verification profile"
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Compliance Disclaimer Footer */}
          <div className="text-[11px] text-white/30 print:text-slate-400 border-t border-white/10 print:border-slate-300 pt-4 leading-relaxed font-light">
            <strong className="text-white/60 print:text-slate-700">Security Disclaimer:</strong> This automated report evaluates RFC deliverability, DNS mail exchanger configurations, SPF/DMARC anti-spoofing policies, and AI heuristic risk patterns. Organizations must still enforce secondary out-of-band verification before transmitting sensitive financial assets or executive authentication credentials.
          </div>
        </div>
      </div>
    </div>
  );
};
