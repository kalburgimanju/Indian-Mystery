import React, { useState } from "react";
import { Check, Copy, ExternalLink, Printer, Share2, X } from "lucide-react";
import { AgentSubmission } from "../types";
import { getProjectShowcaseUrl } from "../services/portalService";

interface CertificateModalProps {
  submission: AgentSubmission;
  onClose: () => void;
}

export const CertificateModal: React.FC<CertificateModalProps> = ({ submission, onClose }) => {
  const [copied, setCopied] = useState(false);
  const [sealError, setSealError] = useState(false);

  const showcaseUrl = getProjectShowcaseUrl(submission.showcaseSlug || submission.id);
  const shareText = `I completed and certified "${submission.projectTitle}" on Indian Mystery!`;
  const twitterShareUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(
    shareText
  )}&url=${encodeURIComponent(showcaseUrl)}`;
  const linkedInShareUrl = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(
    showcaseUrl
  )}`;
  const whatsappShareUrl = `https://wa.me/?text=${encodeURIComponent(`${shareText} ${showcaseUrl}`)}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(showcaseUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#111318]/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="certificate-title"
    >
      <div className="bg-white border border-[#E2E4E9] rounded-2xl max-w-4xl w-full shadow-2xl overflow-hidden my-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E2E4E9]">
          <div className="flex items-center gap-3 text-sm text-[#4A505C]">
            <span className="font-medium text-[#111318]">Official Completion Credential</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono text-xs tabular-nums">{submission.certificateId}</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium bg-[#111318] text-white rounded-lg hover:bg-[#272B35] transition-colors whitespace-nowrap"
            >
              <Printer className="w-3.5 h-3.5" />
              Print / Save PDF
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close certificate"
              className="p-2 text-[#4A505C] hover:text-[#111318] rounded-lg hover:bg-[#F1F3F6] transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Printable Certificate Canvas */}
        <div className="p-6 md:p-10 bg-[#F8F9FA]">
          <div
            id="printable-certificate"
            className="bg-white border border-[#D4D8E0] p-8 md:p-12 relative"
          >
            <div className="border border-[#E2E4E9] p-8 md:p-10">
              <div className="flex flex-col md:flex-row md:items-start justify-between gap-6 border-b border-[#E2E4E9] pb-8">
                <div>
                  <p className="text-xs font-mono tracking-wider text-[#1D4ED8] mb-2">
                    INDIAN MYSTERY PORTFOLIO &amp; AGENT REGISTRY
                  </p>
                  <h2
                    id="certificate-title"
                    className="text-3xl md:text-4xl font-semibold text-[#111318] tracking-tight"
                    style={{ fontFamily: "var(--font-serif)" }}
                  >
                    Certificate of Agent Completion
                  </h2>
                </div>
                <div className="w-20 h-20 shrink-0 rounded-full overflow-hidden border border-[#E2E4E9] bg-[#F8F9FA] flex items-center justify-center">
                  {!sealError ? (
                    <img
                      src="/src/assets/images/certificate_seal_emblem_1796305661287.jpg"
                      alt="Indian Mystery Verification Seal"
                      referrerPolicy="no-referrer"
                      onError={() => setSealError(true)}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="text-xs font-serif font-semibold text-[#1D4ED8]">IM Seal</span>
                  )}
                </div>
              </div>

              <div className="py-8 space-y-5">
                <p className="text-sm text-[#4A505C]">This certifies that</p>
                <p
                  className="text-3xl md:text-4xl font-medium text-[#111318]"
                  style={{ fontFamily: "var(--font-serif)" }}
                >
                  {submission.candidateName}
                </p>
                <p className="text-sm text-[#4A505C] leading-relaxed max-w-2xl">
                  has successfully designed, implemented, passed automated AI agent &amp; GitHub code verification, and delivered the project:
                </p>
                <div className="pt-2">
                  <h3 className="text-2xl font-semibold text-[#111318]">{submission.projectTitle}</h3>
                  <p className="text-sm text-[#4A505C] mt-2">
                    {submission.techStack.join(" · ") || "AI Agent Architecture"}
                    {submission.hostedPlatform ? ` · Hosted on ${submission.hostedPlatform}` : ""}
                    {submission.rank > 0 ? ` · Cohort Rank #${submission.rank}` : ""}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-8 border-t border-[#E2E4E9] text-xs">
                <div>
                  <p className="text-[#6B7280] mb-1">Verification Code</p>
                  <p className="font-mono text-[#111318] tabular-nums">{submission.certificateId}</p>
                </div>
                <div>
                  <p className="text-[#6B7280] mb-1">Source Repository</p>
                  <p className="font-mono text-[#111318] truncate">{submission.githubUrl}</p>
                </div>
                <div>
                  <p className="text-[#6B7280] mb-1">Issued By</p>
                  <p className="font-medium text-[#111318]">Indian Mystery Review Board</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Social Media Share Strip */}
        <div className="px-6 py-4 bg-white border-t border-[#E2E4E9] flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-xs text-[#4A505C]">
            <Share2 className="w-3.5 h-3.5 text-[#1D4ED8]" />
            <span>Share certification and showcase link on social media</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <a
              href={linkedInShareUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[#E2E4E9] rounded-lg text-[#111318] hover:bg-[#F8F9FA] transition-colors whitespace-nowrap"
            >
              LinkedIn
              <ExternalLink className="w-3 h-3" />
            </a>
            <a
              href={twitterShareUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[#E2E4E9] rounded-lg text-[#111318] hover:bg-[#F8F9FA] transition-colors whitespace-nowrap"
            >
              Share on X
              <ExternalLink className="w-3 h-3" />
            </a>
            <a
              href={whatsappShareUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[#E2E4E9] rounded-lg text-[#111318] hover:bg-[#F8F9FA] transition-colors whitespace-nowrap"
            >
              WhatsApp
              <ExternalLink className="w-3 h-3" />
            </a>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#1D4ED8] text-white rounded-lg hover:bg-[#1E40AF] transition-colors whitespace-nowrap"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? "Link Copied" : "Copy Link"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
