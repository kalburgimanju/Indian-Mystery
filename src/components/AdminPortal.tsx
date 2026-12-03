import React, { useEffect, useMemo, useState } from "react";
import {
  Archive,
  Award,
  Check,
  Copy,
  ExternalLink,
  FolderUp,
  Lock,
  LogOut,
  Mail,
  RefreshCw,
  Search,
  Settings2,
  Sparkles,
} from "lucide-react";
import {
  AgentIdea,
  AgentSubmission,
  ComplexityLevel,
  IdeaStandardSettings,
  MailDispatch,
  PortfolioAnalysisResponse,
  StoredZipMeta,
  SubmissionStatus,
  TARGET_DRIVE_FOLDER_URL,
} from "../types";
import { getDriveAccessToken, googleSignInWithDrive } from "../firebase";
import {
  adminLoginRequest,
  adminPushZipToDrive,
  adminReviewSubmissionServer,
  fetchAdminOverview,
  getProjectShowcaseUrl,
  runPortfolioIdeasAnalysis,
  saveAdminStandards,
  sendRankEmailRequest,
} from "../services/portalService";

interface AdminPortalProps {
  adminToken: string | null;
  adminEmail: string | null;
  onAdminAuthenticated: (token: string, email: string) => void;
  onAdminLogout: () => void;
  onStandardsUpdated: (standards: IdeaStandardSettings) => void;
  onOpenShowcaseProject: (slugOrId: string) => void;
}

export const AdminPortal: React.FC<AdminPortalProps> = ({
  adminToken,
  adminEmail,
  onAdminAuthenticated,
  onAdminLogout,
  onStandardsUpdated,
  onOpenShowcaseProject,
}) => {
  // Login form state (zero pre-filled or hinted credentials)
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loggingIn, setLoggingIn] = useState(false);
  const [loginError, setLoginError] = useState("");

  // Overview state
  const [loadingOverview, setLoadingOverview] = useState(false);
  const [ideas, setIdeas] = useState<AgentIdea[]>([]);
  const [submissions, setSubmissions] = useState<AgentSubmission[]>([]);
  const [mailDispatches, setMailDispatches] = useState<MailDispatch[]>([]);
  const [zips, setZips] = useState<StoredZipMeta[]>([]);
  const [driveConnected, setDriveConnected] = useState<boolean>(() => Boolean(getDriveAccessToken()));

  // Complexity standard controls
  const [complexityLevel, setComplexityLevel] = useState<ComplexityLevel>("intermediate");
  const [minimumArchitectureDepth, setMinimumArchitectureDepth] = useState("");
  const [requireGithubOrZip, setRequireGithubOrZip] = useState(true);
  const [requireRecording, setRequireRecording] = useState(false);
  const [savingStandards, setSavingStandards] = useState(false);

  // Submission review & mail state
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [selectedSub, setSelectedSub] = useState<AgentSubmission | null>(null);
  const [rankInput, setRankInput] = useState<number>(0);
  const [statusInput, setStatusInput] = useState<SubmissionStatus>("analyzed");
  const [adminNotesInput, setAdminNotesInput] = useState("");
  const [isShowcasedInput, setIsShowcasedInput] = useState(false);
  const [savingReview, setSavingReview] = useState(false);

  const [recipientEmail, setRecipientEmail] = useState("");
  const [mailing, setMailing] = useState(false);
  const [mailResult, setMailResult] = useState<{
    deliveryMethod: string;
    subject: string;
    body: string;
    mailtoUrl: string;
    message: string;
  } | null>(null);
  const [copiedBody, setCopiedBody] = useState(false);

  const [pushingZipId, setPushingZipId] = useState<string | null>(null);
  const [feedbackBanner, setFeedbackBanner] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );

  const [analyzingCohort, setAnalyzingCohort] = useState(false);
  const [cohortAnalysis, setCohortAnalysis] = useState<PortfolioAnalysisResponse | null>(null);

  const loadOverview = async (token: string) => {
    setLoadingOverview(true);
    try {
      const data = await fetchAdminOverview(token);
      setIdeas(data.ideas);
      setSubmissions(data.submissions);
      setMailDispatches(data.mailDispatches);
      setZips(data.zips);
      if (data.ideaStandards) {
        setComplexityLevel(data.ideaStandards.complexityLevel);
        setMinimumArchitectureDepth(data.ideaStandards.minimumArchitectureDepth);
        setRequireGithubOrZip(data.ideaStandards.requireGithubOrZip);
        setRequireRecording(data.ideaStandards.requireRecording);
      }
    } catch (err) {
      setFeedbackBanner({
        type: "err",
        text: err instanceof Error ? err.message : "Could not load admin registry.",
      });
    } finally {
      setLoadingOverview(false);
    }
  };

  useEffect(() => {
    if (adminToken) {
      void loadOverview(adminToken);
    }
  }, [adminToken]);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError("");
    setLoggingIn(true);
    try {
      const res = await adminLoginRequest(loginEmail.trim(), loginPassword);
      setLoginPassword("");
      onAdminAuthenticated(res.token, res.email);
    } catch (err) {
      setLoginError(err instanceof Error ? err.message : "Invalid administrator credentials.");
    } finally {
      setLoggingIn(false);
    }
  };

  const handleConnectDrive = async () => {
    setFeedbackBanner(null);
    try {
      const { accessToken } = await googleSignInWithDrive();
      setDriveConnected(Boolean(accessToken));
      if (accessToken) {
        setFeedbackBanner({
          type: "ok",
          text: "Google Drive access connected. You can now push staged ZIP archives directly to your target folder.",
        });
      } else {
        setFeedbackBanner({
          type: "err",
          text: "Google Drive permission scope was not granted during sign-in.",
        });
      }
    } catch (err) {
      setFeedbackBanner({
        type: "err",
        text: err instanceof Error ? err.message : "Google Drive authorization failed.",
      });
    }
  };

  const handleSaveStandards = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminToken) return;
    setSavingStandards(true);
    setFeedbackBanner(null);
    try {
      const updated = await saveAdminStandards(adminToken, {
        complexityLevel,
        minimumArchitectureDepth,
        requireGithubOrZip,
        requireRecording,
      });
      onStandardsUpdated(updated);
      setFeedbackBanner({
        type: "ok",
        text: `Updated active Idea Complexity Standard to "${complexityLevel}". New candidate ideas will be validated against these criteria.`,
      });
    } catch (err) {
      setFeedbackBanner({
        type: "err",
        text: err instanceof Error ? err.message : "Could not save complexity standards.",
      });
    } finally {
      setSavingStandards(false);
    }
  };

  const handlePushZip = async (serverZipId: string) => {
    if (!adminToken) return;
    setPushingZipId(serverZipId);
    setFeedbackBanner(null);
    try {
      const res = await adminPushZipToDrive(adminToken, serverZipId);
      setFeedbackBanner({
        type: "ok",
        text: `Pushed ZIP ${serverZipId} directly into your Google Drive folder (${res.driveFileId}).`,
      });
      await loadOverview(adminToken);
    } catch (err) {
      setFeedbackBanner({
        type: "err",
        text: err instanceof Error ? err.message : "Could not push ZIP to Google Drive.",
      });
    } finally {
      setPushingZipId(null);
    }
  };

  const stats = useMemo(() => {
    const certified = submissions.filter((s) => s.status === "certified").length;
    const ranked = submissions.filter((s) => s.rank > 0).length;
    const showcased = submissions.filter((s) => s.isShowcased).length;
    const stagedZips = zips.filter((z) => z.zipUploadStatus !== "uploaded_to_drive").length;
    return {
      ideasCount: ideas.length,
      submissionsCount: submissions.length,
      certified,
      ranked,
      showcased,
      stagedZips,
      mailed: mailDispatches.length,
    };
  }, [ideas, submissions, zips, mailDispatches]);

  const filteredSubmissions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...submissions]
      .sort((a, b) => {
        if (a.rank > 0 && b.rank > 0) return a.rank - b.rank;
        if (a.rank > 0) return -1;
        if (b.rank > 0) return 1;
        return 0;
      })
      .filter((s) => {
        if (statusFilter === "ranked" && s.rank <= 0) return false;
        if (statusFilter !== "all" && statusFilter !== "ranked" && s.status !== statusFilter) {
          return false;
        }
        if (!q) return true;
        return (
          s.projectTitle.toLowerCase().includes(q) ||
          s.candidateName.toLowerCase().includes(q) ||
          s.techStack.some((t) => t.toLowerCase().includes(q)) ||
          s.targetAudience.toLowerCase().includes(q)
        );
      });
  }, [submissions, searchQuery, statusFilter]);

  const handleSelectSubmission = (sub: AgentSubmission) => {
    setSelectedSub(sub);
    setRankInput(sub.rank || 0);
    setStatusInput(sub.status);
    setAdminNotesInput(sub.adminNotes || "");
    setIsShowcasedInput(Boolean(sub.isShowcased));
    setRecipientEmail(sub.candidateEmail || "");
    setMailResult(null);
    setFeedbackBanner(null);
  };

  const handleSaveReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSub || !adminToken) return;
    setSavingReview(true);
    setFeedbackBanner(null);

    const certId =
      statusInput === "certified" && !selectedSub.certificateId
        ? `IM-2026-${Math.random().toString(36).substring(2, 8).toUpperCase()}`
        : selectedSub.certificateId;

    try {
      const updated = await adminReviewSubmissionServer(adminToken, selectedSub.id, {
        rank: rankInput,
        status: statusInput,
        adminNotes: adminNotesInput,
        certificateId: certId,
        isShowcased: isShowcasedInput,
      });
      setSelectedSub(updated);
      setSubmissions((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
      setFeedbackBanner({
        type: "ok",
        text: "Rank, certification status, and showcase visibility updated.",
      });
    } catch (err) {
      setFeedbackBanner({
        type: "err",
        text: err instanceof Error ? err.message : "Could not update submission.",
      });
    } finally {
      setSavingReview(false);
    }
  };

  const handleSendRankMail = async () => {
    if (!selectedSub || !adminToken) return;
    if (!recipientEmail.trim()) {
      setFeedbackBanner({
        type: "err",
        text: "Enter the candidate's email address to prepare or send rank details.",
      });
      return;
    }
    if (rankInput <= 0) {
      setFeedbackBanner({
        type: "err",
        text: "Assign a numeric rank (1 or higher) before sending rank mail.",
      });
      return;
    }

    setMailing(true);
    setFeedbackBanner(null);
    try {
      const showcaseUrl = selectedSub.isShowcased
        ? getProjectShowcaseUrl(selectedSub.showcaseSlug || selectedSub.id)
        : "";
      const res = await sendRankEmailRequest(adminToken, {
        submissionId: selectedSub.id,
        recipientEmail: recipientEmail.trim(),
        candidateName: selectedSub.candidateName,
        projectTitle: selectedSub.projectTitle,
        rank: rankInput,
        adminNotes: adminNotesInput,
        showcaseUrl,
        certificateId: selectedSub.certificateId,
      });

      setMailResult(res);
      setFeedbackBanner({ type: "ok", text: res.message });
      await loadOverview(adminToken);
    } catch (err) {
      setFeedbackBanner({
        type: "err",
        text: err instanceof Error ? err.message : "Could not dispatch rank email.",
      });
    } finally {
      setMailing(false);
    }
  };

  const handleRunCohortAnalysis = async () => {
    if (!adminToken) return;
    setAnalyzingCohort(true);
    setFeedbackBanner(null);
    try {
      const result = await runPortfolioIdeasAnalysis(ideas, submissions, adminToken);
      setCohortAnalysis(result);
    } catch (err) {
      setFeedbackBanner({
        type: "err",
        text: err instanceof Error ? err.message : "Could not analyze cohort ideas.",
      });
    } finally {
      setAnalyzingCohort(false);
    }
  };

  if (!adminToken) {
    return (
      <div className="max-w-md mx-auto px-6 py-20">
        <form
          onSubmit={handleLoginSubmit}
          className="bg-white border border-[#E2E4E9] rounded-2xl p-8 space-y-6"
        >
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 text-xs font-mono text-[#1D4ED8]">
              <Lock className="w-3.5 h-3.5" />
              Administrator Sign In
            </div>
            <h1 className="text-2xl font-semibold text-[#111318] tracking-tight">
              Review Board Console
            </h1>
            <p className="text-xs text-[#4A505C] leading-relaxed">
              Sign in with your administrator credentials to configure idea complexity standards, push project ZIPs to Google Drive, rank submissions, and email candidates.
            </p>
          </div>

          {loginError && (
            <div className="bg-[#FEF2F2] border border-[#FECACA] text-[#B91C1C] text-xs px-3.5 py-2.5 rounded-lg">
              {loginError}
            </div>
          )}

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-[#374151] mb-1.5">
                Administrator Email
              </label>
              <input
                type="email"
                required
                autoComplete="email"
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                placeholder="Enter administrator email"
                className="w-full px-3.5 py-2.5 text-sm border border-[#E2E4E9] rounded-lg focus:outline-none focus:border-[#1D4ED8]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#374151] mb-1.5">
                Password
              </label>
              <input
                type="password"
                required
                autoComplete="current-password"
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                placeholder="Enter password"
                className="w-full px-3.5 py-2.5 text-sm border border-[#E2E4E9] rounded-lg focus:outline-none focus:border-[#1D4ED8]"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loggingIn}
            className="w-full py-2.5 text-xs font-medium bg-[#111318] text-white rounded-lg hover:bg-[#272B35] disabled:opacity-50 transition-colors"
          >
            {loggingIn ? "Signing In..." : "Sign In to Admin Console"}
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-6 py-12 space-y-10">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 border-b border-[#E2E4E9] pb-8">
        <div>
          <p className="text-xs font-mono text-[#1D4ED8] mb-2">
            Indian Mystery Review Board · {adminEmail}
          </p>
          <h1 className="text-3xl md:text-4xl font-semibold text-[#111318] tracking-tight">
            Admin Complexity Gate, Drive Sync &amp; Ranking Console
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          {!driveConnected ? (
            <button
              type="button"
              onClick={() => void handleConnectDrive()}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium bg-white border border-[#D1D5DB] text-[#111318] rounded-lg hover:bg-[#F8F9FA]"
            >
              <FolderUp className="w-3.5 h-3.5 text-[#1D4ED8]" />
              Connect Google Drive
            </button>
          ) : (
            <a
              href={TARGET_DRIVE_FOLDER_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium border border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D] rounded-lg hover:bg-[#DCFCE7]"
            >
              Drive Connected · Open Target Folder
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}

          <button
            type="button"
            onClick={() => void loadOverview(adminToken)}
            disabled={loadingOverview}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium border border-[#E2E4E9] bg-white text-[#111318] rounded-lg hover:bg-[#F8F9FA]"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingOverview ? "animate-spin" : ""}`} />
            Refresh
          </button>

          <button
            type="button"
            onClick={handleRunCohortAnalysis}
            disabled={analyzingCohort}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium bg-[#111318] text-white rounded-lg hover:bg-[#272B35] disabled:opacity-50 whitespace-nowrap"
          >
            <Sparkles className="w-3.5 h-3.5" />
            {analyzingCohort ? "Analyzing Cohort..." : "Analyze Ideas & Audiences"}
          </button>

          <button
            type="button"
            onClick={onAdminLogout}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium border border-[#E2E4E9] text-[#4A505C] hover:text-[#111318] rounded-lg"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </div>

      {feedbackBanner && (
        <div
          className={`text-sm px-4 py-3 rounded-xl border ${
            feedbackBanner.type === "ok"
              ? "bg-[#F0FDF4] border-[#BBF7D0] text-[#15803D]"
              : "bg-[#FEF2F2] border-[#FECACA] text-[#B91C1C]"
          }`}
        >
          {feedbackBanner.text}
        </div>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-2 md:grid-cols-6 gap-4">
        {[
          { label: "Submitted Ideas", value: stats.ideasCount },
          { label: "Implementations", value: stats.submissionsCount },
          { label: "Certified", value: stats.certified },
          { label: "Showcased", value: stats.showcased },
          { label: "ZIPs Staged", value: stats.stagedZips },
          { label: "Rank Mails Sent", value: stats.mailed },
        ].map((kpi) => (
          <div key={kpi.label} className="bg-white border border-[#E2E4E9] rounded-xl p-4">
            <p className="text-xs text-[#6B7280]">{kpi.label}</p>
            <p className="text-2xl font-semibold text-[#111318] mt-1 tabular-nums">{kpi.value}</p>
          </div>
        ))}
      </div>

      {/* Idea Complexity Standard Configurator */}
      <section className="bg-white border border-[#E2E4E9] rounded-xl p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E2E4E9] pb-4">
          <div className="flex items-center gap-2">
            <Settings2 className="w-4 h-4 text-[#1D4ED8]" />
            <div>
              <h2 className="text-base font-semibold text-[#111318]">
                Idea Complexity Standard &amp; Gatekeeper Criteria
              </h2>
              <p className="text-xs text-[#6B7280]">
                Every candidate idea is validated against this level. Ideas failing the rubric are rejected (saved unpublished) with revision suggestions.
              </p>
            </div>
          </div>
        </div>

        <form onSubmit={handleSaveStandards} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div>
              <label className="block text-xs font-medium text-[#374151] mb-1.5">
                Required Complexity Level
              </label>
              <select
                value={complexityLevel}
                onChange={(e) => setComplexityLevel(e.target.value as ComplexityLevel)}
                className="w-full px-3.5 py-2.5 text-sm border border-[#E2E4E9] rounded-lg bg-white"
              >
                <option value="foundational">Foundational</option>
                <option value="intermediate">Intermediate</option>
                <option value="advanced">Advanced</option>
                <option value="production_grade">Production Grade</option>
              </select>
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-[#374151] mb-1.5">
                Minimum Architecture &amp; Technical Depth Rubric
              </label>
              <input
                type="text"
                required
                value={minimumArchitectureDepth}
                onChange={(e) => setMinimumArchitectureDepth(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-[#E2E4E9] rounded-lg"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
            <div className="flex flex-wrap items-center gap-6 text-xs text-[#374151]">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={requireGithubOrZip}
                  onChange={(e) => setRequireGithubOrZip(e.target.checked)}
                  className="rounded border-[#D1D5DB] text-[#1D4ED8]"
                />
                Require GitHub Link or Project ZIP
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={requireRecording}
                  onChange={(e) => setRequireRecording(e.target.checked)}
                  className="rounded border-[#D1D5DB] text-[#1D4ED8]"
                />
                Require Walkthrough Recording
              </label>
            </div>

            <button
              type="submit"
              disabled={savingStandards}
              className="px-5 py-2 text-xs font-medium bg-[#1D4ED8] text-white rounded-lg hover:bg-[#1E40AF] disabled:opacity-50"
            >
              {savingStandards ? "Saving..." : "Save Complexity Standard"}
            </button>
          </div>
        </form>
      </section>

      {cohortAnalysis && (
        <section className="bg-white border border-[#E2E4E9] rounded-xl p-6 space-y-5">
          <div className="flex items-center justify-between border-b border-[#E2E4E9] pb-3">
            <h2 className="text-base font-semibold text-[#111318]">
              Cohort Intelligence: Ideas, Target Audiences &amp; Differentiators
            </h2>
            <button
              type="button"
              onClick={() => setCohortAnalysis(null)}
              className="text-xs text-[#6B7280] hover:text-[#111318]"
            >
              Close
            </button>
          </div>
          <p className="text-sm text-[#111318] leading-relaxed">{cohortAnalysis.themesSummary}</p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-xs text-[#374151]">
            <div>
              <p className="font-mono text-[#6B7280] mb-2">Target Audiences</p>
              <ul className="space-y-1.5">
                {cohortAnalysis.audienceSegments.map((a, i) => (
                  <li key={i}>• {a}</li>
                ))}
              </ul>
            </div>
            <div>
              <p className="font-mono text-[#6B7280] mb-2">Market Differentiators</p>
              <ul className="space-y-1.5">
                {cohortAnalysis.differentiatorPatterns.map((d, i) => (
                  <li key={i}>• {d}</li>
                ))}
              </ul>
            </div>
            <div>
              <p className="font-mono text-[#6B7280] mb-2">Cohort Recommendations</p>
              <ul className="space-y-1.5">
                {cohortAnalysis.strategicRecommendations.map((r, i) => (
                  <li key={i}>• {r}</li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      )}

      {/* Google Drive & Project ZIP Sync Queue */}
      <section className="bg-white border border-[#E2E4E9] rounded-xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E4E9] pb-3">
          <div className="flex items-center gap-2">
            <Archive className="w-4 h-4 text-[#1D4ED8]" />
            <h2 className="text-base font-semibold text-[#111318]">
              Google Drive &amp; Project ZIP Archives ({zips.length})
            </h2>
          </div>
          <a
            href={TARGET_DRIVE_FOLDER_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-xs font-medium text-[#1D4ED8] hover:underline"
          >
            Open Target Drive Folder <ExternalLink className="w-3 h-3" />
          </a>
        </div>

        {zips.length === 0 ? (
          <p className="text-xs text-[#6B7280]">
            No project ZIP archives uploaded or generated yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-[#E2E4E9] font-mono text-[#6B7280]">
                  <th className="py-2.5 pr-4 font-medium">Archive</th>
                  <th className="py-2.5 pr-4 font-medium">Builder</th>
                  <th className="py-2.5 pr-4 font-medium">User Folder</th>
                  <th className="py-2.5 pr-4 font-medium">Contents</th>
                  <th className="py-2.5 pr-4 font-medium">Drive Status</th>
                  <th className="py-2.5 text-right font-medium">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E4E9]">
                {zips.map((z) => (
                  <tr key={z.serverZipId}>
                    <td className="py-2.5 pr-4 font-mono text-[#111318]">{z.fileName}</td>
                    <td className="py-2.5 pr-4 text-[#4A505C]">{z.authorName}</td>
                    <td className="py-2.5 pr-4 font-mono text-[#4A505C]">
                      {z.driveSubfolderUrl ? (
                        <a
                          href={z.driveSubfolderUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[#1D4ED8] hover:underline"
                        >
                          {z.driveSubfolderName || "Open Folder"}
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      ) : (
                        <span>{z.driveSubfolderName || "—"}</span>
                      )}
                    </td>
                    <td className="py-2.5 pr-4 text-[#4A505C]">
                      {z.filesList.slice(0, 4).join(", ")}
                      {z.filesList.length > 4 ? ` (+${z.filesList.length - 4})` : ""}
                    </td>
                    <td className="py-2.5 pr-4">
                      {z.zipUploadStatus === "uploaded_to_drive" ? (
                        <a
                          href={z.driveFileUrl || TARGET_DRIVE_FOLDER_URL}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[#15803D] font-medium hover:underline"
                        >
                          Uploaded to Drive <ExternalLink className="w-3 h-3" />
                        </a>
                      ) : (
                        <span className="text-[#B45309] font-medium">Staged on Server</span>
                      )}
                    </td>
                    <td className="py-2.5 text-right">
                      {z.zipUploadStatus !== "uploaded_to_drive" && (
                        <button
                          type="button"
                          disabled={pushingZipId === z.serverZipId}
                          onClick={() => void handlePushZip(z.serverZipId)}
                          className="inline-flex items-center gap-1 px-3 py-1 bg-[#1D4ED8] text-white rounded-md hover:bg-[#1E40AF] disabled:opacity-50"
                        >
                          <FolderUp className="w-3 h-3" />
                          {pushingZipId === z.serverZipId ? "Pushing..." : "Push to Drive"}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Main Split: Submissions Table + Rank/Mail Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 bg-white border border-[#E2E4E9] rounded-xl overflow-hidden">
          <div className="p-4 border-b border-[#E2E4E9] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-1 p-1 bg-[#F1F3F6] rounded-lg overflow-x-auto">
              {[
                { id: "all", label: "All" },
                { id: "certified", label: "Certified" },
                { id: "analyzed", label: "Analyzed" },
                { id: "rejected", label: "Rejected" },
                { id: "ranked", label: "Ranked" },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusFilter(tab.id)}
                  className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    statusFilter === tab.id
                      ? "bg-white text-[#111318] shadow-xs"
                      : "text-[#4A505C] hover:text-[#111318]"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#6B7280] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter submissions..."
                className="pl-8 pr-3 py-1.5 text-xs border border-[#E2E4E9] rounded-lg focus:outline-none focus:border-[#1D4ED8]"
              />
            </div>
          </div>

          {filteredSubmissions.length === 0 ? (
            <div className="p-10 text-center text-sm text-[#6B7280]">
              No candidate submissions match this filter yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E2E4E9] text-xs font-mono text-[#6B7280]">
                    <th className="py-3 px-4 font-medium">Rank</th>
                    <th className="py-3 px-4 font-medium">Project &amp; Candidate</th>
                    <th className="py-3 px-4 font-medium">Status</th>
                    <th className="py-3 px-4 font-medium">Showcase</th>
                    <th className="py-3 px-4 font-medium text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E4E9] text-sm">
                  {filteredSubmissions.map((sub) => (
                    <tr
                      key={sub.id}
                      onClick={() => handleSelectSubmission(sub)}
                      className={`cursor-pointer transition-colors ${
                        selectedSub?.id === sub.id ? "bg-[#EFF6FF]" : "hover:bg-[#F8F9FA]"
                      }`}
                    >
                      <td className="py-3 px-4 font-mono text-xs tabular-nums text-[#111318]">
                        {sub.rank > 0 ? `#${sub.rank}` : "—"}
                      </td>
                      <td className="py-3 px-4">
                        <p className="font-medium text-[#111318]">{sub.projectTitle}</p>
                        <p className="text-xs text-[#6B7280]">
                          {sub.candidateName}
                          {sub.zipFileName ? ` · ${sub.zipFileName}` : ""}
                        </p>
                      </td>
                      <td className="py-3 px-4 text-xs">
                        <span
                          className={
                            sub.status === "certified"
                              ? "text-[#15803D] font-medium"
                              : sub.status === "rejected"
                              ? "text-[#DC2626] font-medium"
                              : "text-[#B45309] font-medium"
                          }
                        >
                          {sub.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-xs text-[#4A505C]">
                        {sub.isShowcased ? sub.hostedPlatform || "Live" : "Unpublished"}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleSelectSubmission(sub);
                          }}
                          className="text-xs font-medium text-[#1D4ED8] hover:underline"
                        >
                          Review
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Inspector Drawer */}
        <div className="lg:col-span-5 bg-white border border-[#E2E4E9] rounded-xl p-6 space-y-6">
          {!selectedSub ? (
            <div className="py-12 text-center text-sm text-[#6B7280]">
              Select any candidate submission from the table to inspect code/ZIP audit findings, assign a cohort rank, and dispatch rank details via mail.
            </div>
          ) : (
            <>
              <div className="border-b border-[#E2E4E9] pb-4 flex items-start justify-between gap-4">
                <div>
                  <h2 className="text-lg font-semibold text-[#111318]">
                    {selectedSub.projectTitle}
                  </h2>
                  <p className="text-xs text-[#6B7280] mt-1">
                    Candidate: {selectedSub.candidateName} · Status: {selectedSub.status}
                  </p>
                </div>
                {selectedSub.isShowcased && (
                  <button
                    type="button"
                    onClick={() => onOpenShowcaseProject(selectedSub.showcaseSlug || selectedSub.id)}
                    className="text-xs font-medium text-[#1D4ED8] hover:underline whitespace-nowrap"
                  >
                    Open Showcase
                  </button>
                )}
              </div>

              <div className="space-y-3 text-xs text-[#374151]">
                <div>
                  <span className="font-semibold text-[#111318]">Target Audience: </span>
                  {selectedSub.targetAudience || "Not specified"}
                </div>
                <div>
                  <span className="font-semibold text-[#111318]">Market Differentiators: </span>
                  {selectedSub.marketDifferentiators || "Not specified"}
                </div>
                <div>
                  <span className="font-semibold text-[#111318]">AI Code Audit Summary: </span>
                  {selectedSub.aiFeedbackSummary || "Not audited yet"}
                </div>
                <div className="flex flex-wrap gap-4 pt-1">
                  {selectedSub.githubUrl && (
                    <a
                      href={selectedSub.githubUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[#1D4ED8] hover:underline"
                    >
                      GitHub Repo <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                  {selectedSub.driveFileUrl && (
                    <a
                      href={selectedSub.driveFileUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[#15803D] hover:underline"
                    >
                      Drive ZIP <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                  {selectedSub.demoUrl && (
                    <a
                      href={selectedSub.demoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[#1D4ED8] hover:underline"
                    >
                      Live Demo <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                  {selectedSub.videoUrl && (
                    <a
                      href={selectedSub.videoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[#1D4ED8] hover:underline"
                    >
                      Recording <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              </div>

              <form onSubmit={handleSaveReview} className="space-y-4 pt-4 border-t border-[#E2E4E9]">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-[#374151] mb-1">
                      Cohort Rank (#)
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={9999}
                      value={rankInput}
                      onChange={(e) => setRankInput(Number(e.target.value) || 0)}
                      className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-[#E2E4E9] rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#374151] mb-1">
                      Certification Status
                    </label>
                    <select
                      value={statusInput}
                      onChange={(e) => setStatusInput(e.target.value as SubmissionStatus)}
                      className="w-full px-3 py-2 text-sm border border-[#E2E4E9] rounded-lg bg-white"
                    >
                      <option value="draft">Draft</option>
                      <option value="analyzed">Analyzed</option>
                      <option value="certified">Certified</option>
                      <option value="rejected">Rejected</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#374151] mb-1">
                    Reviewer Notes
                  </label>
                  <textarea
                    rows={3}
                    value={adminNotesInput}
                    onChange={(e) => setAdminNotesInput(e.target.value)}
                    placeholder="Feedback on complexity alignment, ranking rationale, and market potential..."
                    className="w-full px-3 py-2 text-xs border border-[#E2E4E9] rounded-lg"
                  />
                </div>

                <label className="inline-flex items-center gap-2 text-xs text-[#374151] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isShowcasedInput}
                    onChange={(e) => setIsShowcasedInput(e.target.checked)}
                    className="rounded border-[#D1D5DB] text-[#1D4ED8]"
                  />
                  Publish on standalone Showcase website
                </label>

                <button
                  type="submit"
                  disabled={savingReview}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-medium bg-[#111318] text-white rounded-lg hover:bg-[#272B35] disabled:opacity-50"
                >
                  <Award className="w-3.5 h-3.5" />
                  {savingReview ? "Saving..." : "Save Rank & Certification"}
                </button>
              </form>

              {/* Rank Email Dispatch */}
              <div className="space-y-3 pt-4 border-t border-[#E2E4E9]">
                <h3 className="text-xs font-semibold text-[#111318] flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5 text-[#1D4ED8]" />
                  Deliver Rank Details via Mail
                </h3>
                <div>
                  <label className="block text-xs text-[#6B7280] mb-1">
                    Candidate Email Address
                  </label>
                  <input
                    type="email"
                    value={recipientEmail}
                    onChange={(e) => setRecipientEmail(e.target.value)}
                    placeholder="candidate@example.com"
                    className="w-full px-3 py-2 text-xs font-mono border border-[#E2E4E9] rounded-lg"
                  />
                </div>
                <button
                  type="button"
                  disabled={mailing}
                  onClick={() => void handleSendRankMail()}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-medium bg-[#1D4ED8] text-white rounded-lg hover:bg-[#1E40AF] disabled:opacity-50"
                >
                  <Mail className="w-3.5 h-3.5" />
                  {mailing ? "Preparing & Sending..." : "Send Rank Notification Mail"}
                </button>

                {mailResult && (
                  <div className="bg-[#F8F9FA] border border-[#E2E4E9] rounded-lg p-3.5 space-y-3 text-xs">
                    <p className="font-medium text-[#111318]">{mailResult.subject}</p>
                    <pre className="whitespace-pre-wrap font-sans text-[#4A505C] text-xs leading-relaxed">
                      {mailResult.body}
                    </pre>
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <a
                        href={mailResult.mailtoUrl}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#111318] text-white rounded-md hover:bg-[#272B35]"
                      >
                        Open Mail Client
                        <ExternalLink className="w-3 h-3" />
                      </a>
                      <button
                        type="button"
                        onClick={async () => {
                          await navigator.clipboard.writeText(`${mailResult.subject}\n\n${mailResult.body}`);
                          setCopiedBody(true);
                          setTimeout(() => setCopiedBody(false), 2000);
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[#E2E4E9] bg-white rounded-md text-[#111318]"
                      >
                        {copiedBody ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                        {copiedBody ? "Copied" : "Copy Email"}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Mail Dispatch Log */}
      <section className="bg-white border border-[#E2E4E9] rounded-xl p-6 space-y-4">
        <h2 className="text-base font-semibold text-[#111318]">
          Recent Rank Mail Dispatches ({mailDispatches.length})
        </h2>
        {mailDispatches.length === 0 ? (
          <p className="text-xs text-[#6B7280]">No rank emails dispatched yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-[#E2E4E9] font-mono text-[#6B7280]">
                  <th className="py-2.5 pr-4 font-medium">Rank</th>
                  <th className="py-2.5 pr-4 font-medium">Candidate</th>
                  <th className="py-2.5 pr-4 font-medium">Recipient</th>
                  <th className="py-2.5 pr-4 font-medium">Project</th>
                  <th className="py-2.5 font-medium">Delivery</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E4E9]">
                {mailDispatches.slice(0, 15).map((m) => (
                  <tr key={m.id}>
                    <td className="py-2.5 pr-4 font-mono tabular-nums">#{m.rank}</td>
                    <td className="py-2.5 pr-4 font-medium text-[#111318]">{m.candidateName}</td>
                    <td className="py-2.5 pr-4 font-mono text-[#4A505C]">{m.recipientEmail}</td>
                    <td className="py-2.5 pr-4 text-[#4A505C]">{m.projectTitle}</td>
                    <td className="py-2.5 text-[#4A505C]">
                      {m.deliveryMethod === "smtp" ? "Sent via SMTP" : "Prepared via Mail Client"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
