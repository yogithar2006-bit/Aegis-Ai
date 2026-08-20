import React, { useState, useRef } from "react";
import { Upload, FileText, Loader2, CheckCircle2, AlertTriangle, Play, RefreshCw, Database } from "lucide-react";

interface BulkEmailUploaderProps {
  onAnalyzeBatch: (emails: string[]) => Promise<void>;
  isLoading: boolean;
  progress: number;
}

const SAMPLE_BATCH_EMAILS = [
  "support@stripe.com",
  "account-alert@paypa1-security.xyz",
  "legal-counsel@microsoft.com",
  "docusign-envelope@docus1gn-view.click",
  "john.doe@10minutemail.com",
  "finance-urgent@nonexistent-fake-domain-zero123.com",
  "investor-relations@apple.com",
  "CEO Tim Cook <urgent.payment.request@gmail.com>",
  "billing-support@netflix.com",
  "admin@random-burner-mailbox.xyz"
];

export const BulkEmailUploader: React.FC<BulkEmailUploaderProps> = ({
  onAnalyzeBatch,
  isLoading,
  progress
}) => {
  const [textInput, setTextInput] = useState("");
  const [dragActive, setDragActive] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);
  const [parsedCount, setParsedCount] = useState<number>(0);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const extractEmails = (text: string): string[] => {
    // Matches email addresses, including display names
    const lines = text.split(/[\r\n,;]+/);
    const result: string[] = [];

    for (const rawLine of lines) {
      const trimmed = rawLine.trim().replace(/^["']|["']$/g, '');
      if (!trimmed) continue;

      // Extract email or display name pattern
      if (trimmed.includes("@")) {
        result.push(trimmed);
      }
    }

    // Deduplicate
    return Array.from(new Set(result));
  };

  const handleTextChange = (val: string) => {
    setTextInput(val);
    const emails = extractEmails(val);
    setParsedCount(emails.length);
  };

  const handleFile = (file: File) => {
    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = (e) => {
      const content = e.target?.result as string;
      if (content) {
        setTextInput(content);
        const emails = extractEmails(content);
        setParsedCount(emails.length);
      }
    };
    reader.readAsText(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
  };

  const handleStartScan = () => {
    const emails = extractEmails(textInput);
    if (emails.length === 0) return;
    onAnalyzeBatch(emails);
  };

  const handleLoadSampleBatch = () => {
    const sampleText = SAMPLE_BATCH_EMAILS.join("\n");
    setTextInput(sampleText);
    setFileName("sample-threat-matrix.csv");
    setParsedCount(SAMPLE_BATCH_EMAILS.length);
  };

  return (
    <div id="bulk-uploader-section" className="w-full bg-[#0a0a0a] rounded-3xl border border-white/5 p-6 sm:p-8 shadow-2xl space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/5 pb-5">
        <div>
          <h2 className="text-2xl sm:text-3xl font-serif italic text-white tracking-tight flex items-center gap-2.5">
            <Upload className="w-6 h-6 text-emerald-400" />
            Bulk Address Vector Audit
          </h2>
          <p className="text-xs sm:text-sm text-white/50 mt-1 font-light">
            Upload CSV/TXT list or paste addresses to batch-audit real vs fake status, document transmission safety, and threat vectors.
          </p>
        </div>
        <button
          type="button"
          onClick={handleLoadSampleBatch}
          disabled={isLoading}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-white/10 bg-white/5 text-white/80 hover:bg-white/10 text-xs font-semibold tracking-wide transition-colors shrink-0 cursor-pointer"
        >
          <Database className="w-3.5 h-3.5 text-emerald-400" />
          <span>Load 10 Threat Matrix Samples</span>
        </button>
      </div>

      {/* Drag & Drop File Zone */}
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        className={`border border-dashed rounded-3xl p-8 text-center cursor-pointer transition-all ${
          dragActive
            ? "border-emerald-500 bg-emerald-500/10"
            : "border-white/10 hover:border-emerald-500/40 bg-white/[0.02] hover:bg-white/[0.04]"
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".csv,.txt,.json"
          onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
          className="hidden"
        />
        <div className="flex flex-col items-center justify-center space-y-2">
          <div className="w-12 h-12 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-emerald-400">
            <FileText className="w-6 h-6 text-emerald-400" />
          </div>
          <p className="text-sm font-medium text-white">
            {fileName ? `Loaded file: ${fileName}` : "Click to select or drop CSV / TXT batch file here"}
          </p>
          <p className="text-xs text-white/40">
            Supports comma-separated, newline-separated, or angle-bracket display names
          </p>
        </div>
      </div>

      {/* Manual Input / Paste Area */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <label htmlFor="bulk-emails-textarea" className="text-[10px] font-bold uppercase tracking-[0.25em] text-white/40">
            Or Paste Raw Mail Addresses
          </label>
          <span className="text-xs font-mono px-2.5 py-0.5 rounded-full bg-white/5 border border-white/10 text-emerald-400">
            {parsedCount} {parsedCount === 1 ? "address" : "addresses"} detected
          </span>
        </div>
        <textarea
          id="bulk-emails-textarea"
          rows={5}
          value={textInput}
          onChange={(e) => handleTextChange(e.target.value)}
          placeholder={`support@stripe.com\nurgent-verify@paypa1-security.xyz\nlegal@microsoft.com\nCEO Tim <ceo.urgent@gmail.com>`}
          className="w-full p-4 text-xs sm:text-sm font-mono text-emerald-300 bg-black/60 rounded-2xl border border-white/10 focus:border-emerald-500/50 focus:outline-hidden transition-all placeholder:text-white/20"
          disabled={isLoading}
        />
      </div>

      {/* Progress & Submit Bar */}
      {isLoading && (
        <div className="space-y-2.5 p-4 rounded-2xl bg-white/[0.02] border border-white/5">
          <div className="flex items-center justify-between text-xs text-white/70">
            <span className="flex items-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin text-emerald-400" />
              Auditing DNS records, anti-spoofing policies & Gemini threat intelligence...
            </span>
            <span className="font-mono text-emerald-400">{progress}%</span>
          </div>
          <div className="w-full h-1.5 bg-white/10 rounded-full overflow-hidden">
            <div
              className="h-full bg-emerald-500 transition-all duration-300 rounded-full"
              style={{ width: `${Math.max(5, progress)}%` }}
            />
          </div>
        </div>
      )}

      <div className="flex items-center justify-between pt-2">
        <button
          type="button"
          onClick={() => {
            setTextInput("");
            setFileName(null);
            setParsedCount(0);
          }}
          disabled={isLoading || !textInput}
          className="text-xs text-white/40 hover:text-white/80 disabled:opacity-30 cursor-pointer"
        >
          Clear Workspace
        </button>

        <button
          id="start-batch-scan-btn"
          type="button"
          onClick={handleStartScan}
          disabled={isLoading || parsedCount === 0}
          className="inline-flex items-center gap-2 px-8 py-3 rounded-full bg-emerald-500 hover:bg-emerald-400 text-black font-bold text-xs uppercase tracking-widest disabled:opacity-30 disabled:cursor-not-allowed shadow-[0_0_20px_rgba(16,185,129,0.3)] transition-all cursor-pointer"
        >
          {isLoading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin text-black" />
              <span>Processing Batch...</span>
            </>
          ) : (
            <>
              <Play className="w-3.5 h-3.5 text-black fill-black" />
              <span>Audit {parsedCount} Addresses</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
};
