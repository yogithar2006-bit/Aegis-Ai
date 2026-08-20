import React from "react";
import { Sparkles, ShieldAlert, CheckCircle, AlertTriangle, Flame, Ghost, Zap } from "lucide-react";

interface PresetItem {
  label: string;
  email: string;
  category: "legitimate" | "typosquatting" | "bec" | "disposable" | "fake_mx" | "urgency";
  description: string;
  badge: string;
}

const PRESETS: PresetItem[] = [
  {
    label: "Google Workspace Verified",
    email: "security-team@google.com",
    category: "legitimate",
    description: "Real enterprise domain, active MX servers & SPF/DMARC authentication.",
    badge: "Real & Safe"
  },
  {
    label: "PayPal Phishing & Typosquatting",
    email: "urgent-verify@paypa1-security.xyz",
    category: "typosquatting",
    description: "Homoglyph '1' for 'l', risky .xyz TLD, and urgency trap keywords.",
    badge: "Phishing Trap"
  },
  {
    label: "CEO Wire Transfer BEC",
    email: "CEO Tim Cook <ceo.urgent.transfer@gmail.com>",
    category: "bec",
    description: "Executive display name paired with a free webmail account targeting finance.",
    badge: "BEC Impersonation"
  },
  {
    label: "DocuSign Credential Harvester",
    email: "review-document@docus1gn-view.click",
    category: "typosquatting",
    description: "Spoofing electronic signature provider to hijack company attachments.",
    badge: "Document Stealer"
  },
  {
    label: "10-Minute Disposable Burner",
    email: "contract-drop@10minutemail.com",
    category: "disposable",
    description: "Temporary inbox where uploaded docs become public or expire in minutes.",
    badge: "Burner Mailbox"
  },
  {
    label: "Undeliverable / Dead Domain",
    email: "billing@nonexistent-fake-domain-zero123.com",
    category: "fake_mx",
    description: "No MX mail server records in DNS; email will bounce or fail delivery.",
    badge: "Dead / Fake"
  }
];

interface QuickPresetsProps {
  onSelectPreset: (email: string) => void;
  isLoading: boolean;
}

export const QuickPresets: React.FC<QuickPresetsProps> = ({ onSelectPreset, isLoading }) => {
  return (
    <div id="quick-presets-container" className="w-full space-y-3">
      <div className="flex items-center gap-2">
        <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
        <h3 className="text-[10px] uppercase tracking-[0.25em] text-white/40 font-semibold">
          Threat & Legitimacy Presets
        </h3>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {PRESETS.map((preset, idx) => {
          let badgeColor = "bg-white/5 text-white/70 border-white/10";
          let icon = <Zap className="w-3 h-3 text-white/60" />;

          if (preset.category === "legitimate") {
            badgeColor = "bg-emerald-500/10 text-emerald-400 border-emerald-500/30";
            icon = <CheckCircle className="w-3 h-3 text-emerald-400" />;
          } else if (preset.category === "typosquatting") {
            badgeColor = "bg-rose-500/10 text-rose-400 border-rose-500/30";
            icon = <ShieldAlert className="w-3 h-3 text-rose-400" />;
          } else if (preset.category === "bec") {
            badgeColor = "bg-amber-500/10 text-amber-400 border-amber-500/30";
            icon = <AlertTriangle className="w-3 h-3 text-amber-400" />;
          } else if (preset.category === "disposable") {
            badgeColor = "bg-purple-500/10 text-purple-400 border-purple-500/30";
            icon = <Flame className="w-3 h-3 text-purple-400" />;
          } else if (preset.category === "fake_mx") {
            badgeColor = "bg-white/10 text-white/70 border-white/15";
            icon = <Ghost className="w-3 h-3 text-white/50" />;
          }

          return (
            <button
              key={idx}
              id={`preset-btn-${idx}`}
              disabled={isLoading}
              onClick={() => onSelectPreset(preset.email)}
              className="text-left p-3.5 rounded-2xl border border-white/5 bg-white/[0.02] hover:bg-white/[0.05] hover:border-white/15 transition-all flex flex-col justify-between group disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              <div className="flex items-start justify-between gap-2 mb-1.5">
                <span className="font-medium text-white text-xs sm:text-sm group-hover:text-emerald-400 transition-colors line-clamp-1">
                  {preset.label}
                </span>
                <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold border ${badgeColor} shrink-0`}>
                  {icon}
                  {preset.badge}
                </span>
              </div>
              <p className="text-[11px] text-white/40 font-mono truncate mb-1">
                {preset.email}
              </p>
              <p className="text-xs text-white/50 line-clamp-2 leading-relaxed">
                {preset.description}
              </p>
            </button>
          );
        })}
      </div>
    </div>
  );
};
