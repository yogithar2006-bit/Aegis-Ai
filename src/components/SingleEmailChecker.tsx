import React, { useState } from "react";
import { Search, Loader2, ShieldCheck, Mail, AlertCircle } from "lucide-react";
import { QuickPresets } from "./QuickPresets";

interface SingleEmailCheckerProps {
  onAnalyze: (email: string) => Promise<void>;
  isLoading: boolean;
  error: string | null;
}

export const SingleEmailChecker: React.FC<SingleEmailCheckerProps> = ({
  onAnalyze,
  isLoading,
  error
}) => {
  const [inputVal, setInputVal] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputVal.trim()) return;
    onAnalyze(inputVal.trim());
  };

  const handleSelectPreset = (presetEmail: string) => {
    setInputVal(presetEmail);
    onAnalyze(presetEmail);
  };

  return (
    <div id="single-email-checker-section" className="w-full space-y-6">
      {/* Search & Audit Bar */}
      <div className="bg-[#0a0a0a] rounded-3xl border border-white/5 p-6 sm:p-10 shadow-2xl relative overflow-hidden">
        {/* Subtle ambient gradient */}
        <div className="absolute top-0 right-1/4 w-96 h-96 bg-emerald-500/5 rounded-full blur-3xl pointer-events-none -z-10"></div>
        <div className="absolute bottom-0 left-1/4 w-96 h-96 bg-teal-500/5 rounded-full blur-3xl pointer-events-none -z-10"></div>

        <div className="max-w-3xl mx-auto text-center mb-8">
          <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-white/5 border border-white/10 text-[10px] uppercase tracking-[0.25em] font-semibold text-emerald-400 mb-2">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            <span>Deep Mail & Domain Threat Intelligence</span>
          </div>
          <p className="text-xs sm:text-sm text-white/50 max-w-xl mx-auto font-light leading-relaxed">
            Inspect sender deliverability, DNS mail exchanger health, document transmission risk levels, and exposed typosquatting vectors.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="max-w-3xl mx-auto">
          <div className="relative bg-white/5 border border-white/10 rounded-full p-1.5 sm:p-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-2 focus-within:border-emerald-500/50 focus-within:ring-2 focus-within:ring-emerald-500/10 transition-all shadow-inner">
            <div className="relative flex-1 flex items-center pl-3">
              <Mail className="w-5 h-5 text-white/30 absolute left-3.5 pointer-events-none" />
              <input
                id="email-input-field"
                type="text"
                value={inputVal}
                onChange={(e) => setInputVal(e.target.value)}
                placeholder="Enter email address or display name (e.g. billing@company.com)..."
                className="w-full pl-10 pr-3 py-3 bg-transparent text-sm sm:text-base text-white placeholder:text-white/20 font-light focus:outline-hidden"
                disabled={isLoading}
              />
              {inputVal && (
                <button
                  type="button"
                  onClick={() => setInputVal("")}
                  className="mr-2 text-xs text-white/40 hover:text-white/80 px-2 py-1 cursor-pointer"
                >
                  Clear
                </button>
              )}
            </div>
            <button
              id="submit-email-audit-btn"
              type="submit"
              disabled={isLoading || !inputVal.trim()}
              className="inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-full bg-emerald-500 hover:bg-emerald-400 text-black font-bold text-xs uppercase tracking-widest disabled:opacity-40 disabled:cursor-not-allowed transition-all shadow-[0_0_20px_rgba(16,185,129,0.3)] shrink-0 cursor-pointer"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-black" />
                  <span>Auditing...</span>
                </>
              ) : (
                <>
                  <Search className="w-4 h-4 text-black" />
                  <span>Analyze</span>
                </>
              )}
            </button>
          </div>

          {/* Input Format Hint */}
          <div className="flex items-center justify-between text-[11px] text-white/30 mt-3 px-3">
            <span>RFC 5322 syntax • Subdomains • Executive display names with angles</span>
            <span className="font-mono text-emerald-400/80">Real-Time Socket Resolution</span>
          </div>

          {error && (
            <div className="mt-4 p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs sm:text-sm flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <div>
                <span className="font-semibold text-rose-200">Analysis Notice: </span>
                {error}
              </div>
            </div>
          )}
        </form>

        {/* Divider */}
        <div className="max-w-4xl mx-auto flex items-center gap-4 my-8">
          <div className="h-[1px] flex-1 bg-white/5"></div>
          <span className="text-[10px] uppercase tracking-[0.25em] text-white/30 font-medium">Or select scenario preset</span>
          <div className="h-[1px] flex-1 bg-white/5"></div>
        </div>

        {/* Quick Presets Carousel */}
        <div className="max-w-4xl mx-auto">
          <QuickPresets onSelectPreset={handleSelectPreset} isLoading={isLoading} />
        </div>
      </div>
    </div>
  );
};
