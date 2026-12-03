import React, { useMemo, useState } from "react";
import {
  ArrowLeft,
  Award,
  Check,
  Copy,
  ExternalLink,
  Globe,
  Play,
  Search,
  Server,
  Share2,
} from "lucide-react";
import { AgentIdea, AgentSubmission } from "../types";
import { getProjectShowcaseUrl, getShowcaseBaseUrl } from "../services/portalService";

interface ShowcaseSiteProps {
  projects: AgentSubmission[];
  publishedIdeas?: AgentIdea[];
  selectedSlug: string | null;
  onSelectProject: (slug: string | null) => void;
  onReturnToPortal: () => void;
  onOpenCertificate: (submission: AgentSubmission) => void;
  onBuildIdea?: (idea: AgentIdea) => void;
  onViewCandidateProfile?: (uid: string) => void;
}

function getEmbedVideoUrl(rawUrl: string): { type: "iframe" | "video" | "link"; src: string } {
  const url = rawUrl.trim();
  if (!url) return { type: "link", src: "" };

  try {
    const parsed = new URL(url);
    const host = parsed.hostname.toLowerCase();

    if (host.includes("youtube.com")) {
      const v = parsed.searchParams.get("v");
      if (v) return { type: "iframe", src: `https://www.youtube.com/embed/${v}` };
      if (parsed.pathname.startsWith("/embed/")) return { type: "iframe", src: url };
    }
    if (host === "youtu.be") {
      const id = parsed.pathname.slice(1);
      if (id) return { type: "iframe", src: `https://www.youtube.com/embed/${id}` };
    }
    if (host.includes("vimeo.com")) {
      const id = parsed.pathname.split("/").filter(Boolean)[0];
      if (id && /^\d+$/.test(id)) return { type: "iframe", src: `https://player.vimeo.com/video/${id}` };
    }
    if (host.includes("loom.com") && parsed.pathname.includes("/share/")) {
      const id = parsed.pathname.split("/share/")[1]?.split("/")[0];
      if (id) return { type: "iframe", src: `https://www.loom.com/embed/${id}` };
    }
    if (/\.(mp4|webm|ogg)(\?.*)?$/i.test(parsed.pathname)) {
      return { type: "video", src: url };
    }
  } catch {
    return { type: "link", src: url };
  }

  return { type: "link", src: url };
}

const CARD_VISUALS = [
  "/src/assets/images/showcase_agent_atlas_1796305662337.jpg",
  "/src/assets/images/showcase_neural_craft_1796305661283.jpg",
];

function formatComplexityLabel(level: string): string {
  switch (level) {
    case "foundational":
      return "Foundational";
    case "intermediate":
      return "Medium / Intermediate";
    case "advanced":
      return "Advanced";
    case "production_grade":
      return "Production Grade";
    default:
      return level || "Intermediate";
  }
}

export const ShowcaseSite: React.FC<ShowcaseSiteProps> = ({
  projects,
  publishedIdeas = [],
  selectedSlug,
  onSelectProject,
  onReturnToPortal,
  onOpenCertificate,
  onBuildIdea,
  onViewCandidateProfile,
}) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [filterMode, setFilterMode] = useState<"all" | "ideas" | "demos" | "certified">("all");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [showLiveIframe, setShowLiveIframe] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});

  const selectedProject = useMemo(() => {
    if (!selectedSlug) return null;
    return (
      projects.find((p) => p.showcaseSlug === selectedSlug || p.id === selectedSlug) || null
    );
  }, [projects, selectedSlug]);

  const selectedIdea = useMemo(() => {
    if (!selectedSlug || selectedProject) return null;
    return publishedIdeas.find((idea) => idea.id === selectedSlug) || null;
  }, [publishedIdeas, selectedSlug, selectedProject]);

  const ideaCategories = useMemo(() => {
    const cats = new Set<string>();
    for (const idea of publishedIdeas) {
      if (idea.category?.trim()) cats.add(idea.category.trim());
    }
    return Array.from(cats).sort((a, b) => a.localeCompare(b));
  }, [publishedIdeas]);

  const filteredProjects = useMemo(() => {
    if (filterMode === "ideas") return [];
    const q = searchQuery.trim().toLowerCase();
    return [...projects]
      .sort((a, b) => {
        if (a.rank > 0 && b.rank > 0) return a.rank - b.rank;
        if (a.rank > 0) return -1;
        if (b.rank > 0) return 1;
        return 0;
      })
      .filter((p) => {
        if (filterMode === "certified" && p.status !== "certified") return false;
        if (!q) return true;
        return (
          p.projectTitle.toLowerCase().includes(q) ||
          p.candidateName.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          p.hostedPlatform.toLowerCase().includes(q) ||
          p.techStack.some((t) => t.toLowerCase().includes(q))
        );
      });
  }, [projects, searchQuery, filterMode]);

  const filteredIdeas = useMemo(() => {
    if (filterMode === "demos" || filterMode === "certified") return [];
    const q = searchQuery.trim().toLowerCase();
    return publishedIdeas.filter((idea) => {
      if (idea.isPublic === false || idea.status === "rejected" || idea.status === "archived") {
        return false;
      }
      if (categoryFilter !== "all" && idea.category !== categoryFilter) {
        return false;
      }
      if (!q) return true;
      return (
        idea.title.toLowerCase().includes(q) ||
        idea.authorName.toLowerCase().includes(q) ||
        idea.category.toLowerCase().includes(q) ||
        idea.problemStatement.toLowerCase().includes(q) ||
        idea.agentArchitecture.toLowerCase().includes(q) ||
        idea.targetAudience.toLowerCase().includes(q) ||
        idea.targetComplexityLevel.toLowerCase().includes(q)
      );
    });
  }, [publishedIdeas, searchQuery, filterMode, categoryFilter]);

  const currentShowcaseUrl = selectedProject
    ? getProjectShowcaseUrl(selectedProject.showcaseSlug || selectedProject.id)
    : selectedIdea
    ? getProjectShowcaseUrl(selectedIdea.id)
    : getShowcaseBaseUrl();

  const handleCopyShowcaseUrl = async () => {
    try {
      await navigator.clipboard.writeText(currentShowcaseUrl);
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 2000);
    } catch {
      setCopiedUrl(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0B0C0E] text-[#F4F5F7]">
      {/* Standalone Showcase Navigation Bar (3-zone Top Bar Contract) */}
      <header className="border-b border-[#22252C] bg-[#0B0C0E]/95 sticky top-0 z-40 backdrop-blur-xs">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => onSelectProject(null)}
            className="text-lg font-semibold tracking-tight text-white whitespace-nowrap shrink-0"
            style={{ fontFamily: "var(--font-display)" }}
          >
            Indian Mystery Showcase
          </button>

          <nav className="hidden md:flex items-center gap-6 text-sm text-[#A1A7B3]">
            <button
              type="button"
              onClick={() => {
                setFilterMode("all");
                onSelectProject(null);
              }}
              className={`hover:text-white transition-colors whitespace-nowrap shrink-0 ${
                filterMode === "all" && !selectedProject && !selectedIdea ? "text-white font-medium" : ""
              }`}
            >
              All Works
            </button>
            <button
              type="button"
              onClick={() => {
                setFilterMode("ideas");
                onSelectProject(null);
              }}
              className={`hover:text-white transition-colors whitespace-nowrap shrink-0 ${
                filterMode === "ideas" && !selectedProject && !selectedIdea ? "text-white font-medium" : ""
              }`}
            >
              Published Ideas
            </button>
            <button
              type="button"
              onClick={() => {
                setFilterMode("demos");
                onSelectProject(null);
              }}
              className={`hover:text-white transition-colors whitespace-nowrap shrink-0 ${
                filterMode === "demos" && !selectedProject && !selectedIdea ? "text-white font-medium" : ""
              }`}
            >
              Hosted Demos
            </button>
            <button
              type="button"
              onClick={() => {
                setFilterMode("certified");
                onSelectProject(null);
              }}
              className={`hover:text-white transition-colors whitespace-nowrap shrink-0 ${
                filterMode === "certified" && !selectedProject && !selectedIdea ? "text-white font-medium" : ""
              }`}
            >
              Certified
            </button>
            <button
              type="button"
              onClick={onReturnToPortal}
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Builder Portal
            </button>
          </nav>

          <button
            type="button"
            onClick={onReturnToPortal}
            className="px-4 py-2 text-xs font-medium bg-[#2563EB] text-white rounded-lg hover:bg-[#1D4ED8] transition-colors whitespace-nowrap shrink-0"
          >
            Submit Agent
          </button>
        </div>
      </header>

      {/* Dedicated Showcase URL Strip */}
      <div className="border-b border-[#1A1D24] bg-[#111318]">
        <div className="max-w-7xl mx-auto px-6 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 text-[#9CA3AF] min-w-0">
            <Globe className="w-3.5 h-3.5 text-[#60A5FA] shrink-0" />
            <span className="shrink-0">Hosted Exhibition URL:</span>
            <span className="font-mono text-[#E5E7EB] truncate">{currentShowcaseUrl}</span>
          </div>
          <button
            type="button"
            onClick={handleCopyShowcaseUrl}
            className="inline-flex items-center gap-1.5 text-xs text-[#93C5FD] hover:text-white whitespace-nowrap shrink-0"
          >
            {copiedUrl ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            {copiedUrl ? "Copied URL" : "Copy Showcase URL"}
          </button>
        </div>
      </div>

      {/* Individual Project Detail View */}
      {selectedProject ? (
        <main className="max-w-6xl mx-auto px-6 py-12 space-y-12">
          <button
            type="button"
            onClick={() => {
              setShowLiveIframe(false);
              onSelectProject(null);
            }}
            className="inline-flex items-center gap-2 text-xs font-medium text-[#A1A7B3] hover:text-white transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Showcase Directory
          </button>

          {/* Project Hero */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start border-b border-[#22252C] pb-10">
            <div className="lg:col-span-7 space-y-5">
              <div className="text-xs font-mono text-[#93C5FD]">
                {selectedProject.rank > 0 ? `Cohort Rank #${selectedProject.rank} · ` : ""}
                {selectedProject.status === "certified" ? "Certified Agent · " : ""}
                Hosted on {selectedProject.hostedPlatform || "Cloud Infrastructure"}
              </div>
              <h1
                className="text-3xl md:text-5xl font-semibold text-white tracking-tight text-balance"
                style={{ fontFamily: "var(--font-serif)" }}
              >
                {selectedProject.projectTitle}
              </h1>
              <p className="text-sm text-[#A1A7B3]">
                Built by <span className="text-white font-medium">{selectedProject.candidateName}</span>
                {selectedProject.certificateId
                  ? ` · Credential ${selectedProject.certificateId}`
                  : ""}
              </p>
              <p className="text-base text-[#D1D5DB] leading-relaxed">
                {selectedProject.description}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                {selectedProject.demoUrl && (
                  <a
                    href={selectedProject.demoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-medium bg-[#2563EB] text-white rounded-lg hover:bg-[#1D4ED8] transition-colors"
                  >
                    Open Live Demo
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
                {selectedProject.demoUrl && (
                  <button
                    type="button"
                    onClick={() => setShowLiveIframe((prev) => !prev)}
                    className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium border border-[#2C313A] text-white rounded-lg hover:bg-[#181B22] transition-colors"
                  >
                    {showLiveIframe ? "Hide Demo Preview" : "Preview Demo Inline"}
                  </button>
                )}
                {selectedProject.certificateId && (
                  <button
                    type="button"
                    onClick={() => onOpenCertificate(selectedProject)}
                    className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium border border-[#2C313A] text-[#E5E7EB] rounded-lg hover:bg-[#181B22] transition-colors"
                  >
                    <Award className="w-3.5 h-3.5 text-[#60A5FA]" />
                    Verify Certificate
                  </button>
                )}
              </div>
            </div>

            {/* Technical Spec Summary Card */}
            <div className="lg:col-span-5 bg-[#13151A] border border-[#22252C] rounded-xl p-6 space-y-5">
              <div>
                <p className="text-xs font-mono text-[#9CA3AF] mb-1.5">Technology Stack</p>
                <p className="text-sm text-white leading-relaxed">
                  {selectedProject.techStack.join(" · ") || "AI Agent Architecture"}
                </p>
              </div>
              <div className="border-t border-[#22252C] pt-4">
                <p className="text-xs font-mono text-[#9CA3AF] mb-1.5">Where It Has Been Hosted</p>
                <p className="text-sm text-white flex items-center gap-2">
                  <Server className="w-4 h-4 text-[#60A5FA]" />
                  {selectedProject.hostedPlatform || "Not specified"}
                </p>
              </div>
              <div className="border-t border-[#22252C] pt-4">
                <p className="text-xs font-mono text-[#9CA3AF] mb-1.5">Demo URL</p>
                {selectedProject.demoUrl ? (
                  <a
                    href={selectedProject.demoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs font-mono text-[#93C5FD] hover:underline break-all"
                  >
                    {selectedProject.demoUrl}
                  </a>
                ) : (
                  <p className="text-xs text-[#9CA3AF]">Demo URL pending</p>
                )}
              </div>
              <div className="border-t border-[#22252C] pt-4">
                <p className="text-xs font-mono text-[#9CA3AF] mb-1.5">GitHub Repository</p>
                <a
                  href={selectedProject.githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-mono text-[#93C5FD] hover:underline break-all"
                >
                  {selectedProject.githubUrl}
                </a>
              </div>
            </div>
          </div>

          {/* Optional Embedded Live Demo */}
          {showLiveIframe && selectedProject.demoUrl && (
            <section className="space-y-3">
              <div className="flex items-center justify-between text-xs text-[#9CA3AF]">
                <span>Embedded Demo Sandbox ({selectedProject.demoUrl})</span>
                <a
                  href={selectedProject.demoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#93C5FD] hover:underline"
                >
                  Open in new tab if host blocks embedding
                </a>
              </div>
              <div className="border border-[#22252C] rounded-xl overflow-hidden bg-white h-[540px]">
                <iframe
                  src={selectedProject.demoUrl}
                  title={`${selectedProject.projectTitle} Live Demo`}
                  sandbox="allow-scripts allow-same-origin allow-forms"
                  className="w-full h-full"
                />
              </div>
            </section>
          )}

          {/* Video Walkthrough Section */}
          <section className="space-y-4">
            <h2 className="text-xl font-semibold text-white">Walkthrough Video</h2>
            {!selectedProject.videoUrl ? (
              <div className="bg-[#13151A] border border-[#22252C] rounded-xl p-8 text-sm text-[#9CA3AF]">
                No video walkthrough URL was attached to this submission.
              </div>
            ) : (
              (() => {
                const video = getEmbedVideoUrl(selectedProject.videoUrl);
                if (video.type === "iframe") {
                  return (
                    <div className="aspect-video w-full border border-[#22252C] rounded-xl overflow-hidden bg-black">
                      <iframe
                        src={video.src}
                        title={`${selectedProject.projectTitle} Video`}
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                        className="w-full h-full"
                      />
                    </div>
                  );
                }
                if (video.type === "video") {
                  return (
                    <div className="aspect-video w-full border border-[#22252C] rounded-xl overflow-hidden bg-black">
                      <video src={video.src} controls className="w-full h-full" />
                    </div>
                  );
                }
                return (
                  <div className="bg-[#13151A] border border-[#22252C] rounded-xl p-6 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3 min-w-0">
                      <Play className="w-5 h-5 text-[#60A5FA] shrink-0" />
                      <span className="text-sm font-mono text-[#D1D5DB] truncate">
                        {selectedProject.videoUrl}
                      </span>
                    </div>
                    <a
                      href={selectedProject.videoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-[#2563EB] text-white rounded-lg hover:bg-[#1D4ED8] whitespace-nowrap shrink-0"
                    >
                      Watch Video
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                );
              })()
            )}
          </section>

          {/* Audience, Differentiators & Share */}
          <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-[#13151A] border border-[#22252C] rounded-xl p-6 space-y-2">
              <h3 className="text-sm font-semibold text-white">Target Audience</h3>
              <p className="text-sm text-[#A1A7B3] leading-relaxed">
                {selectedProject.targetAudience || "General builders and enterprise AI teams."}
              </p>
            </div>
            <div className="bg-[#13151A] border border-[#22252C] rounded-xl p-6 space-y-2">
              <h3 className="text-sm font-semibold text-white">Market Differentiators</h3>
              <p className="text-sm text-[#A1A7B3] leading-relaxed">
                {selectedProject.marketDifferentiators || "Verified architecture and live deployment."}
              </p>
            </div>
          </section>

          {/* Social Share Bar */}
          <section className="bg-[#13151A] border border-[#22252C] rounded-xl p-6 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2 text-sm text-[#D1D5DB]">
              <Share2 className="w-4 h-4 text-[#60A5FA]" />
              <span>Share this Indian Mystery Showcase project</span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <a
                href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(
                  currentShowcaseUrl
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3.5 py-2 text-xs font-medium border border-[#2C313A] rounded-lg text-white hover:bg-[#181B22]"
              >
                LinkedIn
              </a>
              <a
                href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(
                  `Explore ${selectedProject.projectTitle} by ${selectedProject.candidateName} on Indian Mystery Showcase`
                )}&url=${encodeURIComponent(currentShowcaseUrl)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3.5 py-2 text-xs font-medium border border-[#2C313A] rounded-lg text-white hover:bg-[#181B22]"
              >
                Share on X
              </a>
              <a
                href={`https://wa.me/?text=${encodeURIComponent(
                  `${selectedProject.projectTitle} — ${currentShowcaseUrl}`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3.5 py-2 text-xs font-medium border border-[#2C313A] rounded-lg text-white hover:bg-[#181B22]"
              >
                WhatsApp
              </a>
            </div>
          </section>
        </main>
      ) : selectedIdea ? (
        /* Individual Published Idea Detail View */
        <main className="max-w-6xl mx-auto px-6 py-12 space-y-12">
          <button
            type="button"
            onClick={() => onSelectProject(null)}
            className="inline-flex items-center gap-2 text-xs font-medium text-[#A1A7B3] hover:text-white transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Showcase Directory
          </button>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start border-b border-[#22252C] pb-10">
            <div className="lg:col-span-7 space-y-5">
              <div className="text-xs font-mono text-[#93C5FD]">
                Published AI Agent Idea · {selectedIdea.category || "AI Systems"} ·{" "}
                {formatComplexityLabel(selectedIdea.targetComplexityLevel)}
              </div>
              <h1
                className="text-3xl md:text-5xl font-semibold text-white tracking-tight text-balance"
                style={{ fontFamily: "var(--font-serif)" }}
              >
                {selectedIdea.title}
              </h1>
              <p className="text-sm text-[#A1A7B3]">
                Proposed by <span className="text-white font-medium">{selectedIdea.authorName}</span>
                {selectedIdea.complexityValidationStatus === "approved"
                  ? " · Complexity Standard Approved"
                  : ""}
              </p>
              <p className="text-base text-[#D1D5DB] leading-relaxed">
                {selectedIdea.problemStatement}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                {onBuildIdea && (
                  <button
                    type="button"
                    onClick={() => onBuildIdea(selectedIdea)}
                    className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-medium bg-[#2563EB] text-white rounded-lg hover:bg-[#1D4ED8] transition-colors whitespace-nowrap shrink-0"
                  >
                    Build &amp; Submit Implementation
                  </button>
                )}
                {onViewCandidateProfile && selectedIdea.authorId && (
                  <button
                    type="button"
                    onClick={() => onViewCandidateProfile(selectedIdea.authorId)}
                    className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium border border-[#2C313A] text-white rounded-lg hover:bg-[#181B22] transition-colors whitespace-nowrap shrink-0"
                  >
                    View Builder Career Profile
                  </button>
                )}
                {selectedIdea.githubUrl && (
                  <a
                    href={selectedIdea.githubUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium border border-[#2C313A] text-[#93C5FD] rounded-lg hover:bg-[#181B22] transition-colors whitespace-nowrap shrink-0"
                  >
                    Source Repository
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
            </div>

            <div className="lg:col-span-5 bg-[#13151A] border border-[#22252C] rounded-xl p-6 space-y-5">
              <div>
                <p className="text-xs font-mono text-[#9CA3AF] mb-1.5">Domain Category</p>
                <p className="text-sm text-white">{selectedIdea.category || "AI Agent"}</p>
              </div>
              <div className="border-t border-[#22252C] pt-4">
                <p className="text-xs font-mono text-[#9CA3AF] mb-1.5">Complexity Tier</p>
                <p className="text-sm text-white">
                  {formatComplexityLabel(selectedIdea.targetComplexityLevel)}
                </p>
              </div>
              <div className="border-t border-[#22252C] pt-4">
                <p className="text-xs font-mono text-[#9CA3AF] mb-1.5">Validation Notes</p>
                <p className="text-xs text-[#D1D5DB] leading-relaxed">
                  {selectedIdea.complexityFeedback || "Published and cleared for builder implementation."}
                </p>
              </div>
              {selectedIdea.githubUrl && (
                <div className="border-t border-[#22252C] pt-4">
                  <p className="text-xs font-mono text-[#9CA3AF] mb-1.5">Reference GitHub URL</p>
                  <a
                    href={selectedIdea.githubUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs font-mono text-[#93C5FD] hover:underline break-all"
                  >
                    {selectedIdea.githubUrl}
                  </a>
                </div>
              )}
            </div>
          </div>

          <section className="bg-[#13151A] border border-[#22252C] rounded-xl p-6 space-y-3">
            <h2 className="text-lg font-semibold text-white">Multi-Stage Agent Architecture</h2>
            <p className="text-sm text-[#D1D5DB] leading-relaxed">
              {selectedIdea.agentArchitecture}
            </p>
          </section>

          <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-[#13151A] border border-[#22252C] rounded-xl p-6 space-y-2">
              <h3 className="text-sm font-semibold text-white">Target Audience</h3>
              <p className="text-sm text-[#A1A7B3] leading-relaxed">
                {selectedIdea.targetAudience || "Enterprise engineering and operational teams."}
              </p>
            </div>
            <div className="bg-[#13151A] border border-[#22252C] rounded-xl p-6 space-y-2">
              <h3 className="text-sm font-semibold text-white">Market Differentiators</h3>
              <p className="text-sm text-[#A1A7B3] leading-relaxed">
                {selectedIdea.marketDifferentiators || "Structured agent reliability and deterministic tool orchestration."}
              </p>
            </div>
          </section>

          {selectedIdea.recordingUrl && (
            <section className="space-y-4">
              <h2 className="text-xl font-semibold text-white">Concept Walkthrough</h2>
              {(() => {
                const video = getEmbedVideoUrl(selectedIdea.recordingUrl);
                if (video.type === "iframe") {
                  return (
                    <div className="aspect-video w-full border border-[#22252C] rounded-xl overflow-hidden bg-black">
                      <iframe
                        src={video.src}
                        title={`${selectedIdea.title} Walkthrough`}
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                        className="w-full h-full"
                      />
                    </div>
                  );
                }
                return (
                  <div className="bg-[#13151A] border border-[#22252C] rounded-xl p-6 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3 min-w-0">
                      <Play className="w-5 h-5 text-[#60A5FA] shrink-0" />
                      <span className="text-sm font-mono text-[#D1D5DB] truncate">
                        {selectedIdea.recordingUrl}
                      </span>
                    </div>
                    <a
                      href={selectedIdea.recordingUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-[#2563EB] text-white rounded-lg hover:bg-[#1D4ED8] whitespace-nowrap shrink-0"
                    >
                      Watch Recording
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                );
              })()}
            </section>
          )}

          <section className="bg-[#13151A] border border-[#22252C] rounded-xl p-6 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2 text-sm text-[#D1D5DB]">
              <Share2 className="w-4 h-4 text-[#60A5FA]" />
              <span>Share this published AI idea</span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <a
                href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(
                  currentShowcaseUrl
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3.5 py-2 text-xs font-medium border border-[#2C313A] rounded-lg text-white hover:bg-[#181B22]"
              >
                LinkedIn
              </a>
              <a
                href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(
                  `Explore ${selectedIdea.title} by ${selectedIdea.authorName} on Indian Mystery Showcase`
                )}&url=${encodeURIComponent(currentShowcaseUrl)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3.5 py-2 text-xs font-medium border border-[#2C313A] rounded-lg text-white hover:bg-[#181B22]"
              >
                Share on X
              </a>
              <a
                href={`https://wa.me/?text=${encodeURIComponent(
                  `${selectedIdea.title} — ${currentShowcaseUrl}`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3.5 py-2 text-xs font-medium border border-[#2C313A] rounded-lg text-white hover:bg-[#181B22]"
              >
                WhatsApp
              </a>
            </div>
          </section>
        </main>
      ) : (
        /* Directory View (/showcase) */
        <main className="max-w-7xl mx-auto px-6 py-12 space-y-10">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 border-b border-[#22252C] pb-8">
            <div className="max-w-2xl">
              <p className="text-xs font-mono text-[#60A5FA] mb-2">
                Public Digital Portfolio &amp; Published Ideas Exhibition
              </p>
              <h1
                className="text-3xl md:text-5xl font-semibold text-white tracking-tight text-balance"
                style={{ fontFamily: "var(--font-serif)" }}
              >
                Published Ideas &amp; Hosted AI Agents
              </h1>
              <p className="text-sm md:text-base text-[#A1A7B3] mt-3 leading-relaxed">
                Browse every published AI agent idea, architecture specification, and hosted live demo across the Indian Mystery cohort.
              </p>
              <p className="text-xs font-mono text-[#9CA3AF] mt-3 tabular-nums">
                {filteredIdeas.length} Published Ideas · {filteredProjects.length} Hosted Demos
              </p>
            </div>
            <div className="relative w-full lg:w-80">
              <Search className="w-4 h-4 text-[#9CA3AF] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search ideas, builders, stack, or category..."
                className="w-full pl-9 pr-3 py-2.5 text-sm bg-[#13151A] border border-[#22252C] text-white rounded-lg focus:outline-none focus:border-[#2563EB]"
              />
            </div>
          </div>

          {/* Filter & Category Controls */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-1 p-1 bg-[#13151A] border border-[#22252C] rounded-lg">
              {(
                [
                  ["all", `All Works (${filteredProjects.length + filteredIdeas.length})`],
                  ["ideas", `Published Ideas (${publishedIdeas.filter((i) => i.isPublic !== false).length})`],
                  ["demos", `Hosted Demos (${projects.length})`],
                  ["certified", `Certified (${projects.filter((p) => p.status === "certified").length})`],
                ] as const
              ).map(([mode, label]) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setFilterMode(mode)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                    filterMode === mode
                      ? "bg-[#2563EB] text-white"
                      : "text-[#A1A7B3] hover:text-white"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {ideaCategories.length > 0 && filterMode !== "demos" && filterMode !== "certified" && (
              <div className="flex items-center gap-2">
                <label htmlFor="showcase-category" className="text-xs text-[#9CA3AF]">
                  Category
                </label>
                <select
                  id="showcase-category"
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="bg-[#13151A] border border-[#22252C] text-white text-xs rounded-lg px-3 py-2 focus:outline-none focus:border-[#2563EB]"
                >
                  <option value="all">All Categories</option>
                  {ideaCategories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {filteredProjects.length === 0 && filteredIdeas.length === 0 ? (
            <div className="bg-[#13151A] border border-[#22252C] rounded-2xl p-12 text-center space-y-4">
              <h2 className="text-xl font-semibold text-white">
                No Matching Works Found
              </h2>
              <p className="text-sm text-[#A1A7B3] max-w-lg mx-auto leading-relaxed">
                Adjust your search or category filter, or submit a new AI agent idea or live demo in the Builder Portal.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setCategoryFilter("all");
                  setFilterMode("all");
                }}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-medium bg-[#2563EB] text-white rounded-lg hover:bg-[#1D4ED8] transition-colors"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="space-y-12">
              {filteredProjects.length > 0 && (
                <section className="space-y-5">
                  <div className="flex items-baseline justify-between border-b border-[#22252C] pb-3">
                    <h2 className="text-lg font-semibold text-white">
                      Hosted AI Agent Demos
                    </h2>
                    <span className="text-xs font-mono text-[#9CA3AF] tabular-nums">
                      {filteredProjects.length} projects
                    </span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {filteredProjects.map((project, index) => {
                      const imgSrc = CARD_VISUALS[index % CARD_VISUALS.length];
                      const hasBrokenImg = Boolean(brokenImages[project.id]);
                      return (
                        <article
                          key={project.id}
                          onClick={() => onSelectProject(project.showcaseSlug || project.id)}
                          className="group cursor-pointer bg-[#13151A] border border-[#22252C] hover:border-[#3B82F6]/60 rounded-2xl overflow-hidden flex flex-col justify-between transition-colors"
                        >
                          <div>
                            <div className="aspect-4/3 bg-[#1A1D24] overflow-hidden relative">
                              {index < 2 && !hasBrokenImg ? (
                                <img
                                  src={imgSrc}
                                  alt={project.projectTitle}
                                  referrerPolicy="no-referrer"
                                  onError={() =>
                                    setBrokenImages((prev) => ({ ...prev, [project.id]: true }))
                                  }
                                  className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                                />
                              ) : (
                                <div className="w-full h-full bg-gradient-to-br from-[#161922] via-[#111318] to-[#0B0C0E] p-6 flex flex-col justify-between">
                                  <span className="text-xs font-mono text-[#60A5FA]">
                                    {project.hostedPlatform || "Cloud Deployment"}
                                  </span>
                                  <p
                                    className="text-xl text-white font-medium line-clamp-2"
                                    style={{ fontFamily: "var(--font-serif)" }}
                                  >
                                    {project.projectTitle}
                                  </p>
                                </div>
                              )}
                            </div>

                            <div className="p-6 space-y-3">
                              <div className="text-xs text-[#9CA3AF] truncate">
                                {project.candidateName}
                                {project.rank > 0 ? ` · Rank #${project.rank}` : ""}
                                {project.hostedPlatform ? ` · ${project.hostedPlatform}` : ""}
                              </div>
                              <h3 className="text-xl font-semibold text-white group-hover:text-[#93C5FD] transition-colors">
                                {project.projectTitle}
                              </h3>
                              <p className="text-sm text-[#A1A7B3] line-clamp-2 leading-relaxed">
                                {project.description}
                              </p>
                            </div>
                          </div>

                          <div className="px-6 py-4 border-t border-[#22252C] flex items-center justify-between gap-3 text-xs">
                            <span className="text-[#9CA3AF] truncate">
                              {project.techStack.slice(0, 3).join(" · ") || "AI Agent"}
                            </span>
                            <span className="font-medium text-[#60A5FA] whitespace-nowrap shrink-0">
                              View Details →
                            </span>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                </section>
              )}

              {filteredIdeas.length > 0 && (
                <section className="space-y-5">
                  <div className="flex items-baseline justify-between border-b border-[#22252C] pb-3">
                    <h2 className="text-lg font-semibold text-white">
                      Published AI Agent Ideas
                    </h2>
                    <span className="text-xs font-mono text-[#9CA3AF] tabular-nums">
                      {filteredIdeas.length} ideas
                    </span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {filteredIdeas.map((idea, index) => {
                      const showImage = filteredProjects.length === 0 && index < 2 && !brokenImages[idea.id];
                      const imgSrc = CARD_VISUALS[index % CARD_VISUALS.length];
                      return (
                        <article
                          key={idea.id}
                          onClick={() => onSelectProject(idea.id)}
                          className="group cursor-pointer bg-[#13151A] border border-[#22252C] hover:border-[#3B82F6]/60 rounded-2xl overflow-hidden flex flex-col justify-between transition-colors"
                        >
                          <div>
                            <div className="aspect-4/3 bg-[#1A1D24] overflow-hidden relative">
                              {showImage ? (
                                <img
                                  src={imgSrc}
                                  alt={idea.title}
                                  referrerPolicy="no-referrer"
                                  onError={() =>
                                    setBrokenImages((prev) => ({ ...prev, [idea.id]: true }))
                                  }
                                  className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                                />
                              ) : (
                                <div className="w-full h-full bg-gradient-to-br from-[#161922] via-[#111318] to-[#0B0C0E] p-6 flex flex-col justify-between">
                                  <span className="text-xs font-mono text-[#60A5FA]">
                                    {idea.category || "AI Agent"} · {formatComplexityLabel(idea.targetComplexityLevel)}
                                  </span>
                                  <p
                                    className="text-xl text-white font-medium line-clamp-2"
                                    style={{ fontFamily: "var(--font-serif)" }}
                                  >
                                    {idea.title}
                                  </p>
                                </div>
                              )}
                            </div>

                            <div className="p-6 space-y-3">
                              <div className="text-xs text-[#9CA3AF] truncate">
                                {idea.authorName} · {idea.category || "AI Systems"} · {formatComplexityLabel(idea.targetComplexityLevel)}
                              </div>
                              <h3 className="text-xl font-semibold text-white group-hover:text-[#93C5FD] transition-colors">
                                {idea.title}
                              </h3>
                              <p className="text-sm text-[#A1A7B3] line-clamp-2 leading-relaxed">
                                {idea.problemStatement}
                              </p>
                            </div>
                          </div>

                          <div className="px-6 py-4 border-t border-[#22252C] flex items-center justify-between gap-3 text-xs">
                            <span className="text-[#9CA3AF] truncate">
                              {idea.complexityValidationStatus === "approved" ? "Standard Approved" : "Published"} · {idea.status}
                            </span>
                            <span className="font-medium text-[#60A5FA] whitespace-nowrap shrink-0">
                              View Idea →
                            </span>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                </section>
              )}
            </div>
          )}
        </main>
      )}
    </div>
  );
};
