import React, { useMemo, useState } from "react";
import { User } from "firebase/auth";
import {
  AlertTriangle,
  Archive,
  ArrowRight,
  ExternalLink,
  FolderUp,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from "lucide-react";
import {
  AgentIdea,
  AgentSubmission,
  IdeaStandardSettings,
  IdeaValidationResponse,
  PortfolioAnalysisResponse,
  TARGET_DRIVE_FOLDER_URL,
  VALIDATION_LIMITS,
  ZipUploadStatus,
} from "../types";
import {
  deleteIdea,
  generateAndPushProjectZip,
  runPortfolioIdeasAnalysis,
  saveAgentIdea,
  uploadProjectZip,
  validateIdeaComplexity,
} from "../services/portalService";

interface IdeasStudioProps {
  user: User | null;
  standards: IdeaStandardSettings | null;
  ideas: AgentIdea[];
  userIdeas: AgentIdea[];
  submissions: AgentSubmission[];
  onSignInCandidate: () => Promise<void>;
  onBuildIdea: (idea: AgentIdea) => void;
}

const IDEA_CATEGORIES = [
  "Autonomous Workflow",
  "Developer Tools",
  "Healthcare & Biotech",
  "Commerce & Operations",
  "Education & Research",
  "Creative & Media",
];

function formatComplexityLabel(level: string): string {
  switch (level) {
    case "foundational":
      return "Foundational";
    case "intermediate":
      return "Intermediate";
    case "advanced":
      return "Advanced";
    case "production_grade":
      return "Production Grade";
    default:
      return level;
  }
}

export const IdeasStudio: React.FC<IdeasStudioProps> = ({
  user,
  standards,
  ideas,
  userIdeas,
  submissions,
  onSignInCandidate,
  onBuildIdea,
}) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [showCreateForm, setShowCreateForm] = useState(false);

  const [editingIdeaId, setEditingIdeaId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState(IDEA_CATEGORIES[0]);
  const [problemStatement, setProblemStatement] = useState("");
  const [agentArchitecture, setAgentArchitecture] = useState("");
  const [targetAudience, setTargetAudience] = useState("");
  const [marketDifferentiators, setMarketDifferentiators] = useState("");
  const [githubUrl, setGithubUrl] = useState("");
  const [recordingUrl, setRecordingUrl] = useState("");
  const [zipFileName, setZipFileName] = useState("");
  const [driveFileId, setDriveFileId] = useState("");
  const [driveFileUrl, setDriveFileUrl] = useState("");
  const [driveSubfolderName, setDriveSubfolderName] = useState("");
  const [driveSubfolderUrl, setDriveSubfolderUrl] = useState("");
  const [serverZipId, setServerZipId] = useState("");
  const [zipUploadStatus, setZipUploadStatus] = useState<ZipUploadStatus>("none");
  const [zipMessage, setZipMessage] = useState("");
  const [uploadingZip, setUploadingZip] = useState(false);
  const [isPublic, setIsPublic] = useState(true);

  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const [formSuccess, setFormSuccess] = useState("");
  const [validationResult, setValidationResult] = useState<IdeaValidationResponse | null>(null);

  const [analyzing, setAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState("");
  const [analysis, setAnalysis] = useState<PortfolioAnalysisResponse | null>(null);

  const filteredIdeas = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return ideas.filter((idea) => {
      if (selectedCategory !== "All" && idea.category !== selectedCategory) return false;
      if (!q) return true;
      return (
        idea.title.toLowerCase().includes(q) ||
        idea.problemStatement.toLowerCase().includes(q) ||
        idea.targetAudience.toLowerCase().includes(q) ||
        idea.marketDifferentiators.toLowerCase().includes(q)
      );
    });
  }, [ideas, searchQuery, selectedCategory]);

  const resetForm = () => {
    setEditingIdeaId(null);
    setTitle("");
    setCategory(IDEA_CATEGORIES[0]);
    setProblemStatement("");
    setAgentArchitecture("");
    setTargetAudience("");
    setMarketDifferentiators("");
    setGithubUrl("");
    setRecordingUrl("");
    setZipFileName("");
    setDriveFileId("");
    setDriveFileUrl("");
    setDriveSubfolderName("");
    setDriveSubfolderUrl("");
    setServerZipId("");
    setZipUploadStatus("none");
    setZipMessage("");
    setIsPublic(true);
    setFormError("");
    setValidationResult(null);
  };

  const loadIdeaForRevision = (idea: AgentIdea) => {
    setEditingIdeaId(idea.id);
    setTitle(idea.title);
    setCategory(idea.category || IDEA_CATEGORIES[0]);
    setProblemStatement(idea.problemStatement);
    setAgentArchitecture(idea.agentArchitecture);
    setTargetAudience(idea.targetAudience);
    setMarketDifferentiators(idea.marketDifferentiators);
    setGithubUrl(idea.githubUrl || "");
    setRecordingUrl(idea.recordingUrl || "");
    setZipFileName(idea.zipFileName || "");
    setDriveFileId(idea.driveFileId || "");
    setDriveFileUrl(idea.driveFileUrl || "");
    setDriveSubfolderName("");
    setDriveSubfolderUrl("");
    setServerZipId(idea.serverZipId || "");
    setZipUploadStatus(idea.zipUploadStatus || "none");
    setZipMessage(
      idea.zipFileName
        ? idea.zipUploadStatus === "uploaded_to_drive"
          ? `Uploaded to Google Drive (${idea.zipFileName})`
          : `ZIP attached and staged for Drive (${idea.zipFileName})`
        : ""
    );
    setIsPublic(true);
    setFormError("");
    setFormSuccess("");
    setValidationResult(
      idea.complexityValidationStatus === "rejected"
        ? {
            meetsStandard: false,
            targetComplexityLevel:
              (idea.targetComplexityLevel as IdeaValidationResponse["targetComplexityLevel"]) ||
              standards?.complexityLevel ||
              "intermediate",
            evaluatedComplexity: idea.targetComplexityLevel || "below_standard",
            verdictSummary: idea.complexityFeedback,
            suggestions: idea.complexitySuggestions || [],
          }
        : null
    );
    setShowCreateForm(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleZipFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!user) {
      await onSignInCandidate();
      return;
    }
    setFormError("");
    setZipMessage("");
    setUploadingZip(true);
    try {
      const uploaded = await uploadProjectZip(file);
      setZipFileName(uploaded.zipFileName);
      setDriveFileId(uploaded.driveFileId);
      setDriveFileUrl(uploaded.driveFileUrl);
      setDriveSubfolderName(uploaded.driveSubfolderName || "");
      setDriveSubfolderUrl(uploaded.driveSubfolderUrl || "");
      setServerZipId(uploaded.serverZipId);
      setZipUploadStatus(uploaded.zipUploadStatus);
      setZipMessage(uploaded.message);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Could not upload ZIP file.");
    } finally {
      setUploadingZip(false);
      e.target.value = "";
    }
  };

  const handleGenerateAndPushZip = async () => {
    if (!user) {
      await onSignInCandidate();
      return;
    }
    if (title.trim().length < 3 || problemStatement.trim().length < 10) {
      setFormError("Enter an idea title and problem statement before generating a project ZIP.");
      return;
    }
    setFormError("");
    setZipMessage("");
    setUploadingZip(true);
    try {
      const generated = await generateAndPushProjectZip({
        title: title.trim(),
        description: problemStatement.trim(),
        architecture: agentArchitecture.trim(),
        githubUrl: githubUrl.trim(),
        targetAudience: targetAudience.trim(),
        marketDifferentiators: marketDifferentiators.trim(),
      });
      setZipFileName(generated.zipFileName);
      setDriveFileId(generated.driveFileId);
      setDriveFileUrl(generated.driveFileUrl);
      setDriveSubfolderName(generated.driveSubfolderName || "");
      setDriveSubfolderUrl(generated.driveSubfolderUrl || "");
      setServerZipId(generated.serverZipId);
      setZipUploadStatus(generated.zipUploadStatus);
      setZipMessage(generated.message);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Failed to generate project ZIP.");
    } finally {
      setUploadingZip(false);
    }
  };

  const handleSubmitIdea = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      await onSignInCandidate();
      return;
    }
    setFormError("");
    setFormSuccess("");
    setValidationResult(null);

    if (title.trim().length < 3) {
      setFormError("Please enter a title of at least 3 characters.");
      return;
    }
    if (problemStatement.trim().length < 10 || agentArchitecture.trim().length < 10) {
      setFormError("Problem statement and agent architecture must each be at least 10 characters.");
      return;
    }
    if (targetAudience.trim().length < 5 || marketDifferentiators.trim().length < 5) {
      setFormError("Please describe your target audience and market differentiators (at least 5 characters).");
      return;
    }
    if (githubUrl.trim() && !VALIDATION_LIMITS.GITHUB_PATTERN.test(githubUrl.trim())) {
      setFormError("GitHub URL must be formatted as https://github.com/owner/repo.");
      return;
    }
    if (recordingUrl.trim() && !/^https?:\/\/.+/.test(recordingUrl.trim())) {
      setFormError("Recording URL must start with https:// or http://.");
      return;
    }

    setSubmitting(true);
    try {
      const check = await validateIdeaComplexity({
        title: title.trim(),
        category,
        problemStatement: problemStatement.trim(),
        agentArchitecture: agentArchitecture.trim(),
        targetAudience: targetAudience.trim(),
        marketDifferentiators: marketDifferentiators.trim(),
        githubUrl: githubUrl.trim(),
        serverZipId,
        recordingUrl: recordingUrl.trim(),
      });

      const saved = await saveAgentIdea(user, {
        existingId: editingIdeaId,
        title,
        category,
        problemStatement,
        agentArchitecture,
        targetAudience,
        marketDifferentiators,
        githubUrl,
        zipFileName,
        driveFileId,
        driveFileUrl,
        serverZipId,
        zipUploadStatus,
        recordingUrl,
        targetComplexityLevel: check.targetComplexityLevel,
        complexityValidationStatus: check.meetsStandard ? "approved" : "rejected",
        complexityFeedback: check.verdictSummary,
        complexitySuggestions: check.suggestions,
        wantPublic: isPublic,
      });

      setValidationResult(check);

      if (check.meetsStandard) {
        resetForm();
        setShowCreateForm(false);
        setFormSuccess(
          saved.isPublic
            ? "Complexity check passed. Your product-like AI idea has been published to Indian Mystery and added to your Career Showcase."
            : "Complexity check passed. Your idea has been saved privately."
        );
      } else {
        setEditingIdeaId(saved.id);
        setFormError(
          "Your idea did not meet the Admin complexity standard. It was saved as unpublished (rejected) with improvement suggestions below so you can revise, re-upload your ZIP/recording, and resubmit."
        );
      }
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Could not validate or save your idea.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleAnalyzePortfolio = async () => {
    if (!user) {
      await onSignInCandidate();
      return;
    }
    setAnalyzing(true);
    setAnalysisError("");
    try {
      const result = await runPortfolioIdeasAnalysis(ideas, submissions);
      setAnalysis(result);
    } catch (err) {
      setAnalysisError(err instanceof Error ? err.message : "Could not analyze portfolio ideas.");
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-6 py-12 space-y-12">
      {/* Header Row */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 border-b border-[#E2E4E9] pb-8">
        <div className="max-w-2xl">
          <p className="text-xs font-mono text-[#1D4ED8] mb-2">01. Ideas &amp; Concept Registry</p>
          <h1 className="text-3xl md:text-4xl font-semibold text-[#111318] tracking-tight text-balance">
            Propose AI agent concepts, attach GitHub or ZIP, and pass complexity checks
          </h1>
          <p className="text-sm md:text-base text-[#4A505C] mt-3 leading-relaxed">
            Every idea documents target audiences, market differentiators, GitHub/ZIP project bundles synced to Google Drive, and is validated against the review board's complexity rubric before publishing.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={handleAnalyzePortfolio}
            disabled={analyzing || ideas.length === 0}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium border border-[#E2E4E9] bg-white text-[#111318] rounded-lg hover:bg-[#F1F3F6] disabled:opacity-50 transition-colors whitespace-nowrap"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#1D4ED8]" />
            {analyzing ? "Analyzing Ideas..." : "Analyze Ideas & Audiences"}
          </button>
          <button
            type="button"
            onClick={() => {
              if (!user) {
                void onSignInCandidate();
                return;
              }
              if (showCreateForm) {
                resetForm();
                setShowCreateForm(false);
              } else {
                setShowCreateForm(true);
              }
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium bg-[#1D4ED8] text-white rounded-lg hover:bg-[#1E40AF] transition-colors whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            {showCreateForm ? "Close Idea Form" : "Propose AI Idea"}
          </button>
        </div>
      </div>

      {/* Active Complexity Standard Banner */}
      {standards && (
        <section className="bg-white border border-[#E2E4E9] rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-mono text-[#1D4ED8]">
              Active Submission Standard · Level: {formatComplexityLabel(standards.complexityLevel)}
              {standards.requireGithubOrZip ? " · GitHub or ZIP Required" : ""}
              {standards.requireRecording ? " · Recording Required" : ""}
            </p>
            <p className="text-sm text-[#374151] leading-relaxed">
              {standards.minimumArchitectureDepth}
            </p>
          </div>
          <a
            href={TARGET_DRIVE_FOLDER_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1D4ED8] hover:underline whitespace-nowrap shrink-0"
          >
            Project Drive Archive
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </section>
      )}

      {formSuccess && (
        <div className="bg-[#F0FDF4] border border-[#BBF7D0] rounded-xl px-5 py-4 text-sm text-[#15803D]">
          {formSuccess}
        </div>
      )}

      {/* AI Idea & Market Landscape Analysis */}
      {analysisError && (
        <div className="bg-white border border-[#DC2626]/30 rounded-xl px-5 py-4 text-sm text-[#DC2626]">
          {analysisError}
        </div>
      )}

      {analysis && (
        <section className="bg-white border border-[#E2E4E9] rounded-xl p-6 md:p-8 space-y-6">
          <div className="flex items-center justify-between border-b border-[#E2E4E9] pb-4">
            <div>
              <h2 className="text-lg font-semibold text-[#111318]">
                Portfolio Idea &amp; Market Differentiator Analysis
              </h2>
              <p className="text-xs text-[#6B7280] mt-1">
                Synthesized across {ideas.length} submitted ideas and {submissions.length} implementations
              </p>
            </div>
            <button
              type="button"
              onClick={() => setAnalysis(null)}
              className="text-xs text-[#4A505C] hover:text-[#111318]"
            >
              Dismiss
            </button>
          </div>

          <p className="text-sm text-[#111318] leading-relaxed">{analysis.themesSummary}</p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-2">
            <div>
              <h3 className="text-xs font-mono text-[#6B7280] mb-2">Target Audiences Served</h3>
              <ul className="space-y-2 text-sm text-[#374151]">
                {analysis.audienceSegments.map((item, idx) => (
                  <li key={idx} className="leading-snug">
                    {idx + 1}. {item}
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className="text-xs font-mono text-[#6B7280] mb-2">Market Differentiators</h3>
              <ul className="space-y-2 text-sm text-[#374151]">
                {analysis.differentiatorPatterns.map((item, idx) => (
                  <li key={idx} className="leading-snug">
                    {idx + 1}. {item}
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className="text-xs font-mono text-[#6B7280] mb-2">Strategic Opportunities</h3>
              <ul className="space-y-2 text-sm text-[#374151]">
                {analysis.strategicRecommendations.map((item, idx) => (
                  <li key={idx} className="leading-snug">
                    {idx + 1}. {item}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      )}

      {/* Propose / Revise Idea Form */}
      {showCreateForm && (
        <form
          onSubmit={handleSubmitIdea}
          className="bg-white border border-[#E2E4E9] rounded-xl p-6 md:p-8 space-y-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E4E9] pb-4">
            <div>
              <h2 className="text-xl font-semibold text-[#111318]">
                {editingIdeaId ? "Revise & Resubmit AI Agent Idea" : "Submit a New AI Agent Idea"}
              </h2>
              <p className="text-xs text-[#4A505C] mt-1">
                Ideas are validated against the active{" "}
                <span className="font-medium text-[#111318]">
                  {formatComplexityLabel(standards?.complexityLevel || "intermediate")}
                </span>{" "}
                complexity standard before publishing.
              </p>
            </div>
            {editingIdeaId && (
              <button
                type="button"
                onClick={resetForm}
                className="text-xs font-medium text-[#4A505C] hover:text-[#111318]"
              >
                Start Fresh Idea
              </button>
            )}
          </div>

          {formError && (
            <div className="bg-[#FEF2F2] border border-[#FECACA] text-[#B91C1C] text-sm px-4 py-3 rounded-lg">
              {formError}
            </div>
          )}

          {validationResult && !validationResult.meetsStandard && (
            <div className="bg-[#FFFBEB] border border-[#FDE68A] rounded-xl p-5 space-y-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#B45309]">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                Saved as Unpublished (Rejected — Below {formatComplexityLabel(validationResult.targetComplexityLevel)} Standard)
              </div>
              <p className="text-sm text-[#78350F] leading-relaxed">
                {validationResult.verdictSummary}
              </p>
              {validationResult.suggestions.length > 0 && (
                <div className="space-y-1.5 pt-2 border-t border-[#FDE68A]">
                  <p className="text-xs font-semibold text-[#92400E]">
                    Required Improvements Before Resubmission:
                  </p>
                  <ul className="space-y-1.5 text-xs text-[#78350F]">
                    {validationResult.suggestions.map((s, idx) => (
                      <li key={idx}>
                        {idx + 1}. {s}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-[#374151] mb-1.5">
                Idea Title *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Vernacular Legal Contract Auditor Agent"
                className="w-full px-3.5 py-2.5 text-sm border border-[#E2E4E9] rounded-lg focus:outline-none focus:border-[#1D4ED8]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#374151] mb-1.5">
                Domain Category *
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-[#E2E4E9] rounded-lg bg-white focus:outline-none focus:border-[#1D4ED8]"
              >
                {IDEA_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-xs font-medium text-[#374151] mb-1.5">
                Problem Statement *
              </label>
              <textarea
                rows={4}
                required
                value={problemStatement}
                onChange={(e) => setProblemStatement(e.target.value)}
                placeholder="What friction or gap does this AI agent solve?"
                className="w-full px-3.5 py-2.5 text-sm border border-[#E2E4E9] rounded-lg focus:outline-none focus:border-[#1D4ED8]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#374151] mb-1.5">
                Proposed Agent Architecture *
              </label>
              <textarea
                rows={4}
                required
                value={agentArchitecture}
                onChange={(e) => setAgentArchitecture(e.target.value)}
                placeholder="Tools, reasoning loops, validation steps, error recovery, and model pipeline."
                className="w-full px-3.5 py-2.5 text-sm border border-[#E2E4E9] rounded-lg focus:outline-none focus:border-[#1D4ED8]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-xs font-medium text-[#374151] mb-1.5">
                Target Audience (Who are you building this product for?) *
              </label>
              <textarea
                rows={3}
                required
                value={targetAudience}
                onChange={(e) => setTargetAudience(e.target.value)}
                placeholder="Describe the primary users, industry roles, or teams."
                className="w-full px-3.5 py-2.5 text-sm border border-[#E2E4E9] rounded-lg focus:outline-none focus:border-[#1D4ED8]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#374151] mb-1.5">
                Market Differentiators *
              </label>
              <textarea
                rows={3}
                required
                value={marketDifferentiators}
                onChange={(e) => setMarketDifferentiators(e.target.value)}
                placeholder="What makes this product-like idea defensible and better than existing tools?"
                className="w-full px-3.5 py-2.5 text-sm border border-[#E2E4E9] rounded-lg focus:outline-none focus:border-[#1D4ED8]"
              />
            </div>
          </div>

          {/* GitHub, Project ZIP (Google Drive), and Recording URL */}
          <div className="pt-4 border-t border-[#E2E4E9] space-y-5">
            <div>
              <h3 className="text-sm font-semibold text-[#111318]">
                Repository, Project ZIP (Google Drive) &amp; Recording
              </h3>
              <p className="text-xs text-[#6B7280] mt-0.5">
                Attach a GitHub repository link and/or upload or package a project ZIP archive pushed to the configured Google Drive folder.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className="block text-xs font-medium text-[#374151] mb-1.5">
                  GitHub Repository URL
                </label>
                <input
                  type="url"
                  value={githubUrl}
                  onChange={(e) => setGithubUrl(e.target.value)}
                  placeholder="https://github.com/username/agent-project"
                  className="w-full px-3.5 py-2.5 text-sm font-mono border border-[#E2E4E9] rounded-lg focus:outline-none focus:border-[#1D4ED8]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#374151] mb-1.5">
                  Walkthrough Recording URL {standards?.requireRecording ? "*" : "(Optional)"}
                </label>
                <input
                  type="url"
                  value={recordingUrl}
                  onChange={(e) => setRecordingUrl(e.target.value)}
                  placeholder="https://loom.com/share/... or YouTube/MP4 URL"
                  className="w-full px-3.5 py-2.5 text-sm font-mono border border-[#E2E4E9] rounded-lg focus:outline-none focus:border-[#1D4ED8]"
                />
              </div>
            </div>

            <div className="bg-[#F8F9FA] border border-[#E2E4E9] rounded-xl p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-[#111318]">
                    Project ZIP Upload &amp; Google Drive Push
                  </p>
                  <p className="text-xs text-[#6B7280] mt-0.5">
                    Upload your `.zip` codebase (max 15 MB) or generate a starter spec ZIP directly.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <label className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-white border border-[#E2E4E9] text-[#111318] rounded-lg hover:bg-[#F1F3F6] cursor-pointer">
                    <FolderUp className="w-3.5 h-3.5 text-[#1D4ED8]" />
                    {uploadingZip ? "Uploading..." : "Upload .zip File"}
                    <input
                      type="file"
                      accept=".zip,application/zip,application/x-zip-compressed"
                      disabled={uploadingZip}
                      onChange={handleZipFileSelect}
                      className="hidden"
                    />
                  </label>
                  <button
                    type="button"
                    disabled={uploadingZip}
                    onClick={() => void handleGenerateAndPushZip()}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium border border-[#E2E4E9] bg-white text-[#111318] rounded-lg hover:bg-[#F1F3F6] disabled:opacity-50"
                  >
                    <Archive className="w-3.5 h-3.5 text-[#1D4ED8]" />
                    Package &amp; Push ZIP
                  </button>
                </div>
              </div>

              {(zipFileName || zipMessage) && (
                <div className="text-xs text-[#374151] pt-2 border-t border-[#E2E4E9] flex flex-wrap items-center justify-between gap-2">
                  <div className="space-y-0.5">
                    <span>
                      <span className="font-mono font-medium text-[#111318]">{zipFileName}</span>
                      {zipMessage ? ` — ${zipMessage}` : ""}
                    </span>
                    {driveSubfolderName && (
                      <p className="text-[11px] text-[#6B7280] font-mono">
                        User Folder: {driveSubfolderName}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-3">
                    {driveSubfolderUrl && (
                      <a
                        href={driveSubfolderUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[#1D4ED8] hover:underline font-medium"
                      >
                        User Folder <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                    {driveFileUrl && (
                      <a
                        href={driveFileUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[#1D4ED8] hover:underline font-medium"
                      >
                        Open in Drive <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-[#E2E4E9]">
            <label className="inline-flex items-center gap-2 text-xs text-[#4A505C] cursor-pointer">
              <input
                type="checkbox"
                checked={isPublic}
                onChange={(e) => setIsPublic(e.target.checked)}
                className="rounded border-[#D1D5DB] text-[#1D4ED8]"
              />
              Publish publicly once complexity check passes (rejected ideas remain unpublished)
            </label>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  resetForm();
                  setShowCreateForm(false);
                }}
                className="px-4 py-2 text-xs font-medium text-[#4A505C] hover:text-[#111318]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting || uploadingZip}
                className="px-5 py-2.5 text-xs font-medium bg-[#111318] text-white rounded-lg hover:bg-[#272B35] disabled:opacity-50 transition-colors"
              >
                {submitting
                  ? "Validating Complexity & Saving..."
                  : editingIdeaId
                  ? "Re-Validate & Resubmit Idea"
                  : "Validate & Submit Idea"}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Candidate's Own Ideas & Rejected Revisions Section */}
      {user && userIdeas.length > 0 && (
        <section className="space-y-4">
          <div className="border-b border-[#E2E4E9] pb-3 flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold text-[#111318]">
                My Submitted Ideas &amp; Revisions ({userIdeas.length})
              </h2>
              <p className="text-xs text-[#6B7280]">
                Rejected ideas are saved privately with suggestions so you can refine, re-upload your ZIP/recording, and resubmit.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {userIdeas.map((idea) => {
              const isRejected = idea.status === "rejected" || idea.complexityValidationStatus === "rejected";
              return (
                <article
                  key={idea.id}
                  className={`bg-white border rounded-xl p-5 space-y-3 ${
                    isRejected ? "border-[#FCA5A5]" : "border-[#E2E4E9]"
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-mono text-[#6B7280]">
                        {idea.category} ·{" "}
                        <span className={isRejected ? "text-[#DC2626] font-semibold" : "text-[#15803D] font-semibold"}>
                          {isRejected ? "Rejected (Unpublished)" : idea.isPublic ? "Approved & Published" : "Approved (Private)"}
                        </span>
                      </p>
                      <h3 className="text-base font-semibold text-[#111318] mt-1">{idea.title}</h3>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => loadIdeaForRevision(idea)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium border border-[#E2E4E9] rounded-md text-[#111318] hover:bg-[#F8F9FA]"
                      >
                        <Pencil className="w-3 h-3" />
                        {isRejected ? "Revise & Resubmit" : "Edit"}
                      </button>
                      <button
                        type="button"
                        onClick={() => void deleteIdea(idea.id)}
                        aria-label={`Delete ${idea.title}`}
                        className="text-[#6B7280] hover:text-[#DC2626] p-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {idea.complexityFeedback && (
                    <p className="text-xs text-[#4A505C] leading-relaxed">
                      {idea.complexityFeedback}
                    </p>
                  )}

                  {isRejected && idea.complexitySuggestions?.length > 0 && (
                    <div className="bg-[#FEF2F2] border border-[#FECACA] rounded-lg p-3 space-y-1">
                      <p className="text-xs font-semibold text-[#B91C1C]">
                        Suggestions to Meet Standard:
                      </p>
                      <ul className="space-y-1 text-xs text-[#7F1D1D]">
                        {idea.complexitySuggestions.map((s, idx) => (
                          <li key={idx}>
                            {idx + 1}. {s}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#F1F3F6] text-xs text-[#6B7280]">
                    <span className="truncate">
                      {idea.zipFileName ? `ZIP: ${idea.zipFileName}` : ""}
                      {idea.zipFileName && idea.githubUrl ? " · " : ""}
                      {idea.githubUrl ? "GitHub Linked" : ""}
                    </span>
                    {!isRejected && (
                      <button
                        type="button"
                        onClick={() => onBuildIdea(idea)}
                        className="inline-flex items-center gap-1 font-medium text-[#1D4ED8] hover:underline"
                      >
                        Implement in Portal <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* Filter Toolbar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-1 p-1 bg-[#ECEEF2] rounded-lg overflow-x-auto">
          {["All", ...IDEA_CATEGORIES].map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                selectedCategory === cat
                  ? "bg-white text-[#111318] shadow-xs"
                  : "text-[#4A505C] hover:text-[#111318]"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-[#6B7280] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search ideas or audiences..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-[#E2E4E9] rounded-lg focus:outline-none focus:border-[#1D4ED8]"
          />
        </div>
      </div>

      {/* Published Ideas Grid */}
      {filteredIdeas.length === 0 ? (
        <div className="bg-white border border-[#E2E4E9] rounded-xl p-12 text-center">
          <h3 className="text-lg font-semibold text-[#111318]">No published AI agent ideas match this view yet</h3>
          <p className="text-sm text-[#4A505C] mt-2 max-w-md mx-auto">
            Propose a product-like AI agent idea with its target audience, market differentiators, and GitHub/ZIP bundle to pass the complexity gate.
          </p>
          <button
            type="button"
            onClick={() => {
              if (!user) {
                void onSignInCandidate();
                return;
              }
              setShowCreateForm(true);
            }}
            className="mt-5 inline-flex items-center gap-2 px-4 py-2 text-xs font-medium bg-[#1D4ED8] text-white rounded-lg hover:bg-[#1E40AF] transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            Propose First Idea
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredIdeas.map((idea) => (
            <article
              key={idea.id}
              className="bg-white border border-[#E2E4E9] rounded-xl p-6 flex flex-col justify-between gap-6"
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2 text-xs text-[#6B7280]">
                  <span className="truncate">
                    {idea.category} · {idea.status === "submitted" ? "Implemented" : "Verified Brief"}
                  </span>
                  {user && user.uid === idea.authorId && (
                    <button
                      type="button"
                      onClick={() => loadIdeaForRevision(idea)}
                      className="text-xs font-medium text-[#1D4ED8] hover:underline"
                    >
                      Edit
                    </button>
                  )}
                </div>

                <h3 className="text-lg font-semibold text-[#111318] leading-snug">
                  {idea.title}
                </h3>

                <p className="text-sm text-[#4A505C] leading-relaxed line-clamp-3">
                  {idea.problemStatement}
                </p>

                <div className="pt-3 border-t border-[#F1F3F6] space-y-2.5 text-xs">
                  <div>
                    <span className="font-medium text-[#111318]">Target Audience: </span>
                    <span className="text-[#4A505C]">{idea.targetAudience}</span>
                  </div>
                  <div>
                    <span className="font-medium text-[#111318]">Market Differentiators: </span>
                    <span className="text-[#4A505C]">{idea.marketDifferentiators}</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between pt-4 border-t border-[#E2E4E9]">
                <span className="text-xs text-[#6B7280] truncate">By {idea.authorName}</span>
                <button
                  type="button"
                  onClick={() => onBuildIdea(idea)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1D4ED8] hover:text-[#1E40AF] whitespace-nowrap shrink-0"
                >
                  Build &amp; Submit
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};
