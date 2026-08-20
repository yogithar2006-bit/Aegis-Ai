import React from "react";
import { X, BookOpen, AlertOctagon, ShieldAlert, Users, FileSignature, Flame, Lock } from "lucide-react";

interface ThreatGlossaryModalProps {
  onClose: () => void;
}

const THREAT_CONCEPTS = [
  {
    title: "1. Brand Typosquatting & Homoglyphs",
    icon: <AlertOctagon className="w-5 h-5 text-rose-600" />,
    badge: "Critical Threat",
    badgeColor: "bg-rose-100 text-rose-800",
    example: "security@paypa1.com vs security@paypal.com",
    explanation: "Attackers register domains with deliberate character replacements (e.g., number '1' instead of letter 'l', '0' for 'o', 'rn' for 'm', or Greek/Cyrillic homoglyphs) to trick users into transmitting credentials or financial payments."
  },
  {
    title: "2. Executive Impersonation & BEC",
    icon: <Users className="w-5 h-5 text-amber-600" />,
    badge: "High Financial Threat",
    badgeColor: "bg-amber-100 text-amber-800",
    example: "CEO Tim Cook <urgent.transfer.ceo@gmail.com>",
    explanation: "Attackers set the email Display Name to match an executive or board member, while using an unauthenticated consumer mailbox. They prey on urgency to coerce employees into wiring funds or emailing confidential employee tax records (W-2s)."
  },
  {
    title: "3. E-Signature & Document Lure Scams",
    icon: <FileSignature className="w-5 h-5 text-blue-600" />,
    badge: "Credential Harvester",
    badgeColor: "bg-blue-100 text-blue-800",
    example: "review-document@docus1gn-view.click",
    explanation: "Scammers forge popular electronic signature services (DocuSign, Adobe Acrobat Sign) to trick employees into uploading legal agreements, contracts, and company credentials into an attacker-controlled portal."
  },
  {
    title: "4. Public Disposable & Burner Mailboxes",
    icon: <Flame className="w-5 h-5 text-purple-600" />,
    badge: "Data Loss Threat",
    badgeColor: "bg-purple-100 text-purple-800",
    example: "confidential-drop@10minutemail.com",
    explanation: "Temporary inboxes (such as Mailinator, 10MinuteMail, GuerillaMail) provide public access without passwords. Any document sent here can be viewed by anyone on the internet or automatically deleted after minutes."
  },
  {
    title: "5. Missing DMARC / SPF Anti-Spoofing",
    icon: <Lock className="w-5 h-5 text-slate-700" />,
    badge: "Protocol Vulnerability",
    badgeColor: "bg-slate-200 text-slate-800",
    example: "Domain without v=dmarc1 policy or v=spf1 records",
    explanation: "If a company domain lacks SPF and DMARC enforcement, third-party attackers can forge exact sender addresses (e.g. sending emails that appear to originate from 'admin@yourcompany.com') without triggering server rejections."
  }
];

export const ThreatGlossaryModal: React.FC<ThreatGlossaryModalProps> = ({ onClose }) => {
  return (
    <div id="threat-glossary-modal-overlay" className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-[#0a0a0a] w-full max-w-3xl rounded-3xl shadow-2xl border border-white/10 overflow-hidden my-8">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-white/5 bg-white/[0.02]">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center">
              <BookOpen className="w-4 h-4 text-emerald-400" />
            </div>
            <div>
              <h3 className="font-serif italic text-white text-lg">Adversarial Threat & Typosquatting Lexicon</h3>
              <p className="text-xs text-white/40">Taxonomy of deceptive vectors targeting email and document gateways</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-full text-white/40 hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content list */}
        <div className="p-6 sm:p-8 space-y-4 max-h-[75vh] overflow-y-auto">
          {THREAT_CONCEPTS.map((concept, idx) => (
            <div key={idx} className="p-5 rounded-2xl border border-white/5 bg-white/[0.02] space-y-2.5 hover:border-white/10 transition-colors">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-2.5">
                  {concept.icon}
                  <h4 className="font-serif italic text-white text-base">{concept.title}</h4>
                </div>
                <span className="px-3 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-white/10 text-white/80 border border-white/10">
                  {concept.badge}
                </span>
              </div>

              <div className="text-xs font-mono bg-black/60 p-3 rounded-xl border border-white/10 text-emerald-300">
                <span className="text-white/40 uppercase text-[9px] block font-sans tracking-widest mb-1">Visual Attack Signature:</span>
                {concept.example}
              </div>

              <p className="text-xs sm:text-sm text-white/70 leading-relaxed font-light">
                {concept.explanation}
              </p>
            </div>
          ))}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-white/[0.02] border-t border-white/5 flex justify-end">
          <button
            onClick={onClose}
            className="px-6 py-2 rounded-full text-xs font-semibold bg-white/10 text-white hover:bg-white/20 transition-colors cursor-pointer"
          >
            Close Lexicon
          </button>
        </div>
      </div>
    </div>
  );
};
