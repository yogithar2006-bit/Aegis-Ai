import React from "react";
import { ShieldCheck, BookOpen, Download, Activity } from "lucide-react";

interface HeaderProps {
  onOpenGlossary: () => void;
  onOpenReport: () => void;
  hasResults: boolean;
  activeTab: "single" | "bulk" | "history";
  setActiveTab: (tab: "single" | "bulk" | "history") => void;
}

export const Header: React.FC<HeaderProps> = ({
  onOpenGlossary,
  onOpenReport,
  hasResults,
  activeTab,
  setActiveTab
}) => {
  return (
    <header id="app-header" className="w-full border-b border-white/10 bg-[#080808]/90 backdrop-blur-xl sticky top-0 z-30">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20">
          {/* Logo & Title */}
          <div className="flex items-center gap-3.5">
            <div className="relative flex items-center justify-center">
              <div className="w-9 h-9 bg-gradient-to-br from-emerald-400 via-emerald-600 to-teal-800 rounded-sm rotate-45 flex items-center justify-center shadow-[0_0_20px_rgba(16,185,129,0.3)]">
                <ShieldCheck className="w-4 h-4 text-black -rotate-45" />
              </div>
            </div>
            <div>
              <div className="flex items-center gap-2.5">
                <span className="text-xl sm:text-2xl font-serif italic tracking-tight text-white">Aegis AI</span>
              </div>
              <p className="text-[11px] uppercase tracking-[0.18em] text-white/40 hidden sm:block mt-0.5">
                Realness Verification • Document DLP • Phishing & Typosquat Intel
              </p>
            </div>
          </div>

          {/* Navigation Mode Tabs */}
          <div className="flex items-center gap-1 sm:gap-6 text-xs uppercase tracking-[0.15em] sm:tracking-[0.2em] font-medium">
            <button
              id="tab-single-scan"
              onClick={() => setActiveTab("single")}
              className={`px-3 py-1.5 sm:pb-1 transition-all rounded-md sm:rounded-none cursor-pointer ${
                activeTab === "single"
                  ? "text-emerald-400 sm:border-b-2 sm:border-emerald-400 bg-white/10 sm:bg-transparent font-semibold shadow-xs"
                  : "text-white/50 hover:text-white/80"
              }`}
            >
              Intelligence
            </button>
            <button
              id="tab-bulk-upload"
              onClick={() => setActiveTab("bulk")}
              className={`px-3 py-1.5 sm:pb-1 transition-all rounded-md sm:rounded-none cursor-pointer ${
                activeTab === "bulk"
                  ? "text-emerald-400 sm:border-b-2 sm:border-emerald-400 bg-white/10 sm:bg-transparent font-semibold shadow-xs"
                  : "text-white/50 hover:text-white/80"
              }`}
            >
              Bulk Upload
            </button>
            <button
              id="tab-audit-history"
              onClick={() => setActiveTab("history")}
              className={`px-3 py-1.5 sm:pb-1 transition-all rounded-md sm:rounded-none cursor-pointer ${
                activeTab === "history"
                  ? "text-emerald-400 sm:border-b-2 sm:border-emerald-400 bg-white/10 sm:bg-transparent font-semibold shadow-xs"
                  : "text-white/50 hover:text-white/80"
              }`}
            >
              Audit Log
            </button>
          </div>

          {/* Action Tools */}
          <div className="flex items-center gap-2.5">
            <button
              id="btn-threat-glossary"
              onClick={onOpenGlossary}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-white/10 bg-white/[0.03] text-white/80 hover:bg-white/10 hover:text-white text-xs font-medium tracking-wider transition-colors cursor-pointer"
              title="Learn about email name threats"
            >
              <BookOpen className="w-3.5 h-3.5 text-emerald-400" />
              <span className="hidden md:inline text-[11px] uppercase tracking-wider">Threat Lexicon</span>
            </button>

            {hasResults && (
              <button
                id="btn-generate-report"
                onClick={onOpenReport}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-emerald-500 hover:bg-emerald-400 text-black text-xs font-bold tracking-wider uppercase transition-all shadow-[0_0_15px_rgba(16,185,129,0.3)] cursor-pointer"
                title="View & export security report"
              >
                <Download className="w-3.5 h-3.5 text-black" />
                <span className="hidden sm:inline text-[11px]">Audit Report</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
