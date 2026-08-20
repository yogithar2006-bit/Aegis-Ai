import React, { useState } from "react";
import { X, ShieldCheck, ShieldAlert, AlertTriangle, FileText, Send, CheckCircle2, Lock, Key, AlertOctagon, Loader2 } from "lucide-react";
import { EmailAnalysisResult } from "../types";

interface DocumentSimulatorModalProps {
  emailResult: EmailAnalysisResult;
  onClose: () => void;
}

const DOCUMENT_PRESETS = [
  { name: "Executive Mutual NDA.pdf", category: "Legal Contracts / NDA", defaultSensitivity: "confidential" },
  { name: "Q3_Financial_Audit_P&L.xlsx", category: "Financial Records", defaultSensitivity: "confidential" },
  { name: "W2_Employee_Tax_Returns.pdf", category: "Personal Identifiable Info (PII)", defaultSensitivity: "restricted_secret" },
  { name: "Production_Database_Root_Keys.env", category: "Credentials & Secrets", defaultSensitivity: "restricted_secret" },
  { name: "Proprietary_Source_Code.zip", category: "Intellectual Property", defaultSensitivity: "confidential" },
  { name: "Product_Catalog_2026.pdf", category: "Public Marketing Collateral", defaultSensitivity: "public" },
  { name: "Software_Engineering_Resume.pdf", category: "Employment Application", defaultSensitivity: "internal" }
];

export const DocumentSimulatorModal: React.FC<DocumentSimulatorModalProps> = ({
  emailResult,
  onClose
}) => {
  const [selectedDocName, setSelectedDocName] = useState(DOCUMENT_PRESETS[0].name);
  const [selectedCategory, setSelectedCategory] = useState(DOCUMENT_PRESETS[0].category);
  const [sensitivity, setSensitivity] = useState(DOCUMENT_PRESETS[0].defaultSensitivity);
  const [customDocName, setCustomDocName] = useState("");
  const [isSimulating, setIsSimulating] = useState(false);
  const [simulationVerdict, setSimulationVerdict] = useState<any>(null);

  const handleSelectPreset = (doc: typeof DOCUMENT_PRESETS[0]) => {
    setSelectedDocName(doc.name);
    setSelectedCategory(doc.category);
    setSensitivity(doc.defaultSensitivity);
    setCustomDocName("");
    setSimulationVerdict(null);
  };

  const handleRunSimulation = async () => {
    setIsSimulating(true);
    setSimulationVerdict(null);
    try {
      const response = await fetch("/api/simulate-document-dispatch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          emailResult,
          documentType: selectedCategory,
          documentName: customDocName.trim() || selectedDocName,
          sensitivityLevel: sensitivity
        })
      });

      if (!response.ok) {
        throw new Error("Failed to simulate transmission");
      }

      const data = await response.json();
      setSimulationVerdict(data);
    } catch (e: any) {
      console.error(e);
      // Fallback
      setSimulationVerdict({
        verdict: emailResult.documentSafety.isSafeToSend ? "CAUTION_REQUIRED" : "BLOCKED",
        allowDispatch: emailResult.documentSafety.isSafeToSend,
        riskScore: emailResult.threatAnalysis.threatScore,
        decisionRationale: `Dispatch evaluated based on recipient threat rating (${emailResult.threatAnalysis.threatScore}%) and sensitivity (${sensitivity}).`,
        requiredSafeguards: [
          "Mandatory recipient confirmation via phone.",
          "AES-256 PDF encryption.",
          "Restrict forwarding rights on attachments."
        ]
      });
    } finally {
      setIsSimulating(false);
    }
  };

  return (
    <div id="document-simulator-modal-overlay" className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-[#0a0a0a] w-full max-w-2xl rounded-3xl shadow-2xl border border-white/10 overflow-hidden my-8">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-white/5 bg-white/[0.02]">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center">
              <FileText className="w-4 h-4 text-emerald-400" />
            </div>
            <div>
              <h3 className="font-serif italic text-white text-lg">Document Transmission Gateway</h3>
              <p className="text-xs text-white/40 font-mono">Recipient: {emailResult.email}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-full text-white/40 hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5">
          {/* Quick preset selector */}
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-[0.25em] text-white/40 mb-2.5">
              Select Document To Transmit
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {DOCUMENT_PRESETS.map((doc, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleSelectPreset(doc)}
                  className={`text-left p-3 rounded-2xl border text-xs transition-all cursor-pointer ${
                    selectedDocName === doc.name && !customDocName
                      ? "border-emerald-500/80 bg-emerald-500/10 text-white shadow-[0_0_15px_rgba(16,185,129,0.15)]"
                      : "border-white/10 bg-white/[0.02] text-white/70 hover:border-white/20 hover:bg-white/[0.04]"
                  }`}
                >
                  <div className="font-medium text-white truncate">{doc.name}</div>
                  <div className={`text-[11px] mt-0.5 ${selectedDocName === doc.name && !customDocName ? "text-emerald-300" : "text-white/40"}`}>
                    {doc.category}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Custom Document Name */}
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-[0.2em] text-white/40 mb-1.5">
              Or Custom File Identifier
            </label>
            <input
              type="text"
              placeholder="e.g. Confidential_Board_Meeting_Minutes.pdf"
              value={customDocName}
              onChange={(e) => {
                setCustomDocName(e.target.value);
                setSimulationVerdict(null);
              }}
              className="w-full px-4 py-2.5 text-xs sm:text-sm rounded-xl border border-white/10 bg-black/60 text-white placeholder:text-white/20 focus:outline-hidden focus:border-emerald-500/50"
            />
          </div>

          {/* Classification & Sensitivity */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-[0.2em] text-white/40 mb-1.5">Document Category</label>
              <select
                value={selectedCategory}
                onChange={(e) => {
                  setSelectedCategory(e.target.value);
                  setSimulationVerdict(null);
                }}
                className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-white/10 bg-black/60 text-white focus:outline-hidden cursor-pointer"
              >
                <option value="Legal Contracts / NDA" className="bg-[#0a0a0a] text-white">Legal Contracts / NDA</option>
                <option value="Financial Records" className="bg-[#0a0a0a] text-white">Financial Records / Banking</option>
                <option value="Personal Identifiable Info (PII)" className="bg-[#0a0a0a] text-white">Personal Identifiable Info (PII)</option>
                <option value="Credentials & Secrets" className="bg-[#0a0a0a] text-white">Credentials & Passwords</option>
                <option value="Intellectual Property" className="bg-[#0a0a0a] text-white">Intellectual Property & Source</option>
                <option value="Internal Operations" className="bg-[#0a0a0a] text-white">Internal Operations & Planning</option>
                <option value="Public Marketing Collateral" className="bg-[#0a0a0a] text-white">Public Marketing Collateral</option>
                <option value="Employment Application" className="bg-[#0a0a0a] text-white">Employment Application / Resume</option>
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-bold uppercase tracking-[0.2em] text-white/40 mb-1.5">Security Classification</label>
              <select
                value={sensitivity}
                onChange={(e) => {
                  setSensitivity(e.target.value);
                  setSimulationVerdict(null);
                }}
                className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-white/10 bg-black/60 text-white focus:outline-hidden cursor-pointer"
              >
                <option value="public" className="bg-[#0a0a0a] text-white">Public (Unrestricted)</option>
                <option value="internal" className="bg-[#0a0a0a] text-white">Internal (Standard Confidentiality)</option>
                <option value="confidential" className="bg-[#0a0a0a] text-white">Confidential (High Impact if Leaked)</option>
                <option value="restricted_secret" className="bg-[#0a0a0a] text-white">Restricted / Secret (Critical Risk)</option>
              </select>
            </div>
          </div>

          {/* Run test button */}
          <button
            id="run-dispatch-sim-btn"
            type="button"
            onClick={handleRunSimulation}
            disabled={isSimulating}
            className="w-full py-3.5 rounded-full bg-emerald-500 hover:bg-emerald-400 text-black font-bold text-xs uppercase tracking-widest transition-all flex items-center justify-center gap-2 shadow-[0_0_20px_rgba(16,185,129,0.3)] disabled:opacity-40 cursor-pointer"
          >
            {isSimulating ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin text-black" />
                <span>Evaluating DLP Policy Gates...</span>
              </>
            ) : (
              <>
                <Send className="w-4 h-4 text-black" />
                <span>Execute Gateway Simulation</span>
              </>
            )}
          </button>

          {/* Simulation Output Card */}
          {simulationVerdict && (
            <div className={`p-5 rounded-2xl border transition-all ${
              simulationVerdict.verdict === "APPROVED"
                ? "bg-emerald-500/10 border-emerald-500/30 text-white"
                : simulationVerdict.verdict === "CAUTION_REQUIRED"
                ? "bg-amber-500/10 border-amber-500/30 text-white"
                : "bg-rose-500/10 border-rose-500/30 text-white"
            }`}>
              <div className="flex items-center justify-between pb-3 border-b border-white/10">
                <div className="flex items-center gap-2.5">
                  {simulationVerdict.verdict === "APPROVED" && <ShieldCheck className="w-5 h-5 text-emerald-400" />}
                  {simulationVerdict.verdict === "CAUTION_REQUIRED" && <AlertTriangle className="w-5 h-5 text-amber-400" />}
                  {simulationVerdict.verdict === "BLOCKED" && <AlertOctagon className="w-5 h-5 text-rose-400" />}
                  <span className="font-serif italic text-base">
                    {simulationVerdict.verdict === "APPROVED" && "Dispatch Approved: Safe To Transmit"}
                    {simulationVerdict.verdict === "CAUTION_REQUIRED" && "Caution: Conditional Transmission Only"}
                    {simulationVerdict.verdict === "BLOCKED" && "Dispatch Blocked: High Leak Risk"}
                  </span>
                </div>
                <span className="text-xs font-mono font-bold px-2.5 py-0.5 rounded-full bg-white/10 border border-white/10 text-white">
                  Risk: {simulationVerdict.riskScore}%
                </span>
              </div>

              <p className="text-xs sm:text-sm mt-3 leading-relaxed text-white/80 font-light">
                {simulationVerdict.decisionRationale}
              </p>

              {simulationVerdict.requiredSafeguards && simulationVerdict.requiredSafeguards.length > 0 && (
                <div className="mt-4 pt-3 border-t border-white/10">
                  <div className="text-[10px] font-bold uppercase tracking-[0.2em] text-emerald-400 mb-2 flex items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5" />
                    Mandatory Transmission Safeguards
                  </div>
                  <ul className="space-y-1.5">
                    {simulationVerdict.requiredSafeguards.map((s: string, idx: number) => (
                      <li key={idx} className="text-xs text-white/70 flex items-start gap-2">
                        <span className="text-emerald-400 font-bold">•</span>
                        <span>{s}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-white/[0.02] border-t border-white/5 flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-full text-xs font-semibold bg-white/10 text-white hover:bg-white/20 transition-colors cursor-pointer"
          >
            Close Gateway
          </button>
        </div>
      </div>
    </div>
  );
};
