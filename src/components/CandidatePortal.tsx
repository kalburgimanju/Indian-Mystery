import React, { useEffect, useState } from "react";
import { User } from "firebase/auth";
import {
  AlertTriangle,
  Archive,
  Award,
  Briefcase,
  CheckCircle2,
  ExternalLink,
  FileCode2,
  FolderUp,
  Globe,
  LogIn,
  Sparkles,
} from "lucide-react";
import {
  AgentIdea,
  AgentSubmission,
  AuditStatus,
  IdeaStandardSettings,
  SubmissionAuditResponse,
  TARGET_DRIVE_FOLDER_URL,
  VALIDATION_LIMITS,
  ZipUploadStatus,
} from "../types";
import {
  generateAndPushProjectZip,
  getProjectShowcaseUrl,
  runAgentCodeAudit,
  saveCandidateSubmission,
  uploadProjectZip,
} from "../services/portalService";

interface CandidatePortalProps {
  user: User | null;
  standards: IdeaStandardSettings | null;
  ideas: AgentIdea[];
  mySubmissions: AgentSubmission[];
  preselectedIdea: AgentIdea | null;
  onClearPreselectedIdea: () => void;
  onSignInCandidate: () => Promise<void>;
  onOpenCertificate: (submission: AgentSubmission) => void;
  onOpenShowcaseProject: (slugOrId: string) => void;
  onOpenCareerPage: () => void;
}

const HOSTING_PLATFORMS = [
  "Vercel",
  "Google Cloud Run",
  "Firebase Hosting",
  "Render",
  "Railway",
  "Netlify",
  "AWS Amplify / EC2",
  "Hugging Face Spaces",
  "Other",
];

export const CandidatePortal: React.FC<CandidatePortalProps> = ({
  user,
  standards,
  ideas,
  mySubmissions,
  preselectedIdea,
  onClearPreselectedIdea,
  onSignInCandidate,
  onOpenCertificate,
  onOpenShowcaseProject,
  onOpenCareerPage,
}) => {
  const [editingSub, setEditingSub] = useState<AgentSubmission | null>(null);
  const [ideaId, setIdeaId] = useState("");
  const [projectTitle, setProjectTitle] = useState("");
  const [description, setDescription] = useState("");
  const [techStackText, setTechStackText] = useState("TypeScript, React, Gemini API, Express");
  const [githubUrl, setGithubUrl] = useState("");
  const [zipFileName, setZipFileName] = useState("");
  const [driveFileId, setDriveFileId] = useState("");
  const [driveFileUrl, setDriveFileUrl] = useState("");
  const [driveSubfolderName, setDriveSubfolderName] = useState("");
  const [driveSubfolderUrl, setDriveSubfolderUrl] = useState("");
  const [serverZipId, setServerZipId] = useState("");
  const [zipUploadStatus, setZipUploadStatus] = useState<ZipUploadStatus>("none");
  const [zipNotice, setZipNotice] = useState("");
  const [uploadingZip, setUploadingZip] = useState(false);

  const [codeSnippet, setCodeSnippet] = useState("");
  const [demoUrl, setDemoUrl] = useState("");
  const [videoUrl, setVideoUrl] = useState("");
  const [hostedPlatform, setHostedPlatform] = useState("Vercel");
  const [targetAudience, setTargetAudience] = useState("");
  const [marketDifferentiators, setMarketDifferentiators] = useState("");

  const [auditing, setAuditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [auditReport, setAuditReport] = useState<SubmissionAuditResponse | null>(null);

  useEffect(() => {
    if (preselectedIdea) {
      setEditingSub(null);
      setIdeaId(preselectedIdea.id);
      setProjectTitle(preselectedIdea.title);
      setDescription(preselectedIdea.problemStatement);
      setTargetAudience(preselectedIdea.targetAudience);
      setMarketDifferentiators(preselectedIdea.marketDifferentiators);
      setGithubUrl(preselectedIdea.githubUrl || "");
      setZipFileName(preselectedIdea.zipFileName || "");
      setDriveFileId(preselectedIdea.driveFileId || "");
      setDriveFileUrl(preselectedIdea.driveFileUrl || "");
      setDriveSubfolderName("");
      setDriveSubfolderUrl("");
      setServerZipId(preselectedIdea.serverZipId || "");
      setZipUploadStatus(preselectedIdea.zipUploadStatus || "none");
      setVideoUrl(preselectedIdea.recordingUrl || "");
      setZipNotice(
        preselectedIdea.zipFileName
          ? `Inherited ZIP archive: ${preselectedIdea.zipFileName}`
          : ""
      );
      setAuditReport(null);
      setSuccessMsg("");
      setErrorMsg("");
    }
  }, [preselectedIdea]);

  const loadSubmissionIntoEditor = (sub: AgentSubmission) => {
    onClearPreselectedIdea();
    setEditingSub(sub);
    setIdeaId(sub.ideaId);
    setProjectTitle(sub.projectTitle);
    setDescription(sub.description);
    setTechStackText(sub.techStack.join(", "));
    setGithubUrl(sub.githubUrl || "");
    setZipFileName(sub.zipFileName || "");
    setDriveFileId(sub.driveFileId || "");
    setDriveFileUrl(sub.driveFileUrl || "");
    setDriveSubfolderName("");
    setDriveSubfolderUrl("");
    setServerZipId(sub.serverZipId || "");
    setZipUploadStatus(sub.zipUploadStatus || "none");
    setZipNotice(
      sub.zipFileName
        ? sub.zipUploadStatus === "uploaded_to_drive"
          ? `Uploaded to Google Drive (${sub.zipFileName})`
          : `ZIP staged for Google Drive (${sub.zipFileName})`
        : ""
    );
    setCodeSnippet(sub.codeSnippet);
    setDemoUrl(sub.demoUrl);
    setVideoUrl(sub.videoUrl);
    setHostedPlatform(sub.hostedPlatform || "Vercel");
    setTargetAudience(sub.targetAudience);
    setMarketDifferentiators(sub.marketDifferentiators);
    setAuditReport(
      sub.aiFeedbackSummary
        ? {
            auditStatus: sub.aiAuditStatus === "pending" ? "needs_revision" : sub.aiAuditStatus,
            summary: sub.aiFeedbackSummary,
            issuesFound: sub.aiIssues,
            strengths: sub.aiStrengths,
            marketFitAnalysis: sub.aiMarketFitNote,
            certificateEligible: sub.status === "certified",
          }
        : null
    );
    setErrorMsg("");
    setSuccessMsg("");
  };

  const resetForm = () => {
    onClearPreselectedIdea();
    setEditingSub(null);
    setIdeaId("");
    setProjectTitle("");
    setDescription("");
    setTechStackText("TypeScript, React, Gemini API, Express");
    setGithubUrl("");
    setZipFileName("");
    setDriveFileId("");
    setDriveFileUrl("");
    setDriveSubfolderName("");
    setDriveSubfolderUrl("");
    setServerZipId("");
    setZipUploadStatus("none");
    setZipNotice("");
    setCodeSnippet("");
    setDemoUrl("");
    setVideoUrl("");
    setHostedPlatform("Vercel");
    setTargetAudience("");
    setMarketDifferentiators("");
    setAuditReport(null);
    setErrorMsg("");
    setSuccessMsg("");
  };

  const parseTechStack = () =>
    techStackText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, VALIDATION_LIMITS.TECH_STACK_MAX_ITEMS);

  const handleZipUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg("");
    setZipNotice("");
    setUploadingZip(true);
    try {
      const res = await uploadProjectZip(file);
      setZipFileName(res.zipFileName);
      setDriveFileId(res.driveFileId);
      setDriveFileUrl(res.driveFileUrl);
      setDriveSubfolderName(res.driveSubfolderName || "");
      setDriveSubfolderUrl(res.driveSubfolderUrl || "");
      setServerZipId(res.serverZipId);
      setZipUploadStatus(res.zipUploadStatus);
      setZipNotice(res.message);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to upload project ZIP.");
    } finally {
      setUploadingZip(false);
      e.target.value = "";
    }
  };

  const handleGenerateZip = async () => {
    if (projectTitle.trim().length < 3 || description.trim().length < 10) {
      setErrorMsg("Enter project title and description before packaging a project ZIP.");
      return;
    }
    setErrorMsg("");
    setZipNotice("");
    setUploadingZip(true);
    try {
      const res = await generateAndPushProjectZip({
        title: projectTitle.trim(),
        description: description.trim(),
        codeSnippet,
        githubUrl: githubUrl.trim(),
        targetAudience: targetAudience.trim(),
        marketDifferentiators: marketDifferentiators.trim(),
      });
      setZipFileName(res.zipFileName);
      setDriveFileId(res.driveFileId);
      setDriveFileUrl(res.driveFileUrl);
      setDriveSubfolderName(res.driveSubfolderName || "");
      setDriveSubfolderUrl(res.driveSubfolderUrl || "");
      setServerZipId(res.serverZipId);
      setZipUploadStatus(res.zipUploadStatus);
      setZipNotice(res.message);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Could not package project ZIP.");
    } finally {
      setUploadingZip(false);
    }
  };

  const validateFields = (): string | null => {
    if (projectTitle.trim().length < 3) return "Project title must be at least 3 characters.";
    if (description.trim().length < 10) return "Project description must be at least 10 characters.";
    if (githubUrl.trim() && !VALIDATION_LIMITS.GITHUB_PATTERN.test(githubUrl.trim())) {
      return "Please provide a valid GitHub repository URL (https://github.com/owner/repo).";
    }
    if (!githubUrl.trim() && !zipFileName.trim() && !codeSnippet.trim()) {
      return "Provide at least one of: GitHub Repository URL, Project ZIP archive, or Source Code Snippet.";
    }
    if (demoUrl.trim() && !/^https?:\/\/.+/.test(demoUrl.trim())) {
      return "Demo URL must start with https:// or http://.";
    }
    if (videoUrl.trim() && !/^https?:\/\/.+/.test(videoUrl.trim())) {
      return "Recording / Video URL must start with https:// or http://.";
    }
    return null;
  };

  const handleRunAuditAndSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const validationErr = validateFields();
    if (validationErr) {
      setErrorMsg(validationErr);
      return;
    }

    setErrorMsg("");
    setSuccessMsg("");
    setAuditing(true);

    try {
      const techStack = parseTechStack();
      const result = await runAgentCodeAudit({
        projectTitle: projectTitle.trim(),
        description: description.trim(),
        githubUrl: githubUrl.trim(),
        serverZipId,
        codeSnippet,
        techStack,
        demoUrl: demoUrl.trim(),
        videoUrl: videoUrl.trim(),
        hostedPlatform: hostedPlatform.trim(),
        targetAudience: targetAudience.trim(),
        marketDifferentiators: marketDifferentiators.trim(),
      });

      setAuditReport(result);

      const certId =
        editingSub?.certificateId ||
        (result.certificateEligible
          ? `IM-2026-${Math.random().toString(36).substring(2, 8).toUpperCase()}`
          : "");

      const nextStatus = result.certificateEligible
        ? "certified"
        : result.auditStatus === "critical_issues"
        ? "rejected"
        : "analyzed";

      const saved = await saveCandidateSubmission(user, {
        existing: editingSub,
        ideaId,
        projectTitle,
        description,
        techStack,
        githubUrl,
        zipFileName,
        driveFileId,
        driveFileUrl,
        serverZipId,
        zipUploadStatus,
        codeSnippet,
        demoUrl,
        videoUrl,
        hostedPlatform,
        targetAudience,
        marketDifferentiators,
        aiAuditStatus: result.auditStatus as AuditStatus,
        aiFeedbackSummary: result.summary,
        aiIssues: result.issuesFound,
        aiStrengths: result.strengths,
        aiMarketFitNote: result.marketFitAnalysis,
        status: editingSub?.status === "certified" ? "certified" : nextStatus,
        certificateId: certId,
      });

      setEditingSub(saved);
      if (result.certificateEligible) {
        setSuccessMsg(
          saved.isShowcased
            ? "Agent code verified, Certificate of Completion issued, and live project published to the Showcase site and your Career Portfolio."
            : "Agent code verified and Certificate of Completion issued. Add a Demo URL to publish it to the Showcase site."
        );
      } else if (nextStatus === "rejected") {
        setErrorMsg(
          "Submission failed complexity or quality verification and was saved as unpublished (rejected). Review the required fixes, update your project ZIP and recording, and resubmit."
        );
      } else {
        setSuccessMsg(
          "Code & ZIP audit complete. Review the suggestions below, resolve any flagged items, and re-run verification."
        );
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Could not complete audit.");
    } finally {
      setAuditing(false);
    }
  };

  const handleSaveDraftOrDemoUpdate = async () => {
    if (!user) return;
    const validationErr = validateFields();
    if (validationErr) {
      setErrorMsg(validationErr);
      return;
    }

    setErrorMsg("");
    setSuccessMsg("");
    setSaving(true);
    try {
      const saved = await saveCandidateSubmission(user, {
        existing: editingSub,
        ideaId,
        projectTitle,
        description,
        techStack: parseTechStack(),
        githubUrl,
        zipFileName,
        driveFileId,
        driveFileUrl,
        serverZipId,
        zipUploadStatus,
        codeSnippet,
        demoUrl,
        videoUrl,
        hostedPlatform,
        targetAudience,
        marketDifferentiators,
        aiAuditStatus: editingSub?.aiAuditStatus || "pending",
        aiFeedbackSummary: editingSub?.aiFeedbackSummary || "",
        aiIssues: editingSub?.aiIssues || [],
        aiStrengths: editingSub?.aiStrengths || [],
        aiMarketFitNote: editingSub?.aiMarketFitNote || "",
        status: editingSub?.status === "rejected" ? "draft" : editingSub?.status || "draft",
        certificateId: editingSub?.certificateId || "",
      });
      setEditingSub(saved);
      setSuccessMsg(
        saved.isShowcased
          ? "Submission saved and published on the Indian Mystery Showcase URL."
          : "Submission draft saved."
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to save submission.");
    } finally {
      setSaving(false);
    }
  };

  if (!user) {
    return (
      <div className="max-w-3xl mx-auto px-6 py-20">
        <div className="bg-white border border-[#E2E4E9] rounded-2xl p-10 text-center space-y-6">
          <p className="text-xs font-mono text-[#1D4ED8]">Candidate Workspace</p>
          <h1 className="text-3xl font-semibold text-[#111318] tracking-tight">
            Sign in separately as a Candidate
          </h1>
          <p className="text-sm text-[#4A505C] max-w-lg mx-auto leading-relaxed">
            Submit your implemented AI agent GitHub link and project ZIP (pushed to Google Drive) for automated diagnostics, earn your Completion Certificate, and publish your work to the Showcase and Career portfolio.
          </p>
          <button
            type="button"
            onClick={() => void onSignInCandidate()}
            className="inline-flex items-center gap-2.5 px-6 py-3 text-sm font-medium bg-[#1D4ED8] text-white rounded-lg hover:bg-[#1E40AF] transition-colors"
          >
            <LogIn className="w-4 h-4" />
            Candidate Sign In with Google
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-6 py-12 space-y-12">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-[#E2E4E9] pb-8">
        <div>
          <p className="text-xs font-mono text-[#1D4ED8] mb-2">
            02. Candidate Implementation &amp; Verification Workbench
          </p>
          <h1 className="text-3xl md:text-4xl font-semibold text-[#111318] tracking-tight">
            Submit your AI agent, upload project ZIP, and publish demo
          </h1>
          <p className="text-sm text-[#4A505C] mt-2">
            Signed in as <span className="font-medium text-[#111318]">{user.displayName || user.email}</span>
            {standards ? ` · Active Complexity Standard: ${standards.complexityLevel}` : ""}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onOpenCareerPage}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium border border-[#E2E4E9] bg-white rounded-lg text-[#111318] hover:bg-[#F1F3F6] whitespace-nowrap"
          >
            <Briefcase className="w-3.5 h-3.5 text-[#1D4ED8]" />
            Career Portfolio
          </button>
          {editingSub && (
            <button
              type="button"
              onClick={resetForm}
              className="px-4 py-2 text-xs font-medium border border-[#E2E4E9] bg-white rounded-lg text-[#111318] hover:bg-[#F1F3F6] whitespace-nowrap"
            >
              New Submission
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Submission Form */}
        <form
          onSubmit={handleRunAuditAndSave}
          className="lg:col-span-7 bg-white border border-[#E2E4E9] rounded-xl p-6 md:p-8 space-y-6"
        >
          <div className="flex items-center justify-between border-b border-[#E2E4E9] pb-4">
            <h2 className="text-lg font-semibold text-[#111318]">
              {editingSub ? `Editing: ${editingSub.projectTitle}` : "New Agent Implementation"}
            </h2>
            {editingSub && (
              <span
                className={`text-xs font-mono ${
                  editingSub.status === "rejected"
                    ? "text-[#DC2626]"
                    : editingSub.status === "certified"
                    ? "text-[#15803D]"
                    : "text-[#4A505C]"
                }`}
              >
                Status: {editingSub.status}
              </span>
            )}
          </div>

          {errorMsg && (
            <div className="bg-[#FEF2F2] border border-[#FECACA] text-[#B91C1C] text-sm px-4 py-3 rounded-lg">
              {errorMsg}
            </div>
          )}

          {successMsg && (
            <div className="bg-[#F0FDF4] border border-[#BBF7D0] text-[#15803D] text-sm px-4 py-3 rounded-lg">
              {successMsg}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label className="block text-xs font-medium text-[#374151] mb-1.5">
                Link to Idea Brief (Optional)
              </label>
              <select
                value={ideaId}
                onChange={(e) => setIdeaId(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-[#E2E4E9] rounded-lg bg-white focus:outline-none focus:border-[#1D4ED8]"
              >
                <option value="">Standalone Project (No linked idea)</option>
                {ideas.map((idea) => (
                  <option key={idea.id} value={idea.id}>
                    {idea.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#374151] mb-1.5">
                Project Title *
              </label>
              <input
                type="text"
                required
                value={projectTitle}
                onChange={(e) => setProjectTitle(e.target.value)}
                placeholder="e.g., Kaveri Supply Chain Agent"
                className="w-full px-3.5 py-2.5 text-sm border border-[#E2E4E9] rounded-lg focus:outline-none focus:border-[#1D4ED8]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#374151] mb-1.5">
              Description of the Project *
            </label>
            <textarea
              rows={3}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Explain what your AI agent or portal does, how it runs, and key capabilities."
              className="w-full px-3.5 py-2.5 text-sm border border-[#E2E4E9] rounded-lg focus:outline-none focus:border-[#1D4ED8]"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label className="block text-xs font-medium text-[#374151] mb-1.5">
                Technology Stack (comma separated) *
              </label>
              <input
                type="text"
                required
                value={techStackText}
                onChange={(e) => setTechStackText(e.target.value)}
                placeholder="Python, LangGraph, FastAPI, React"
                className="w-full px-3.5 py-2.5 text-sm border border-[#E2E4E9] rounded-lg focus:outline-none focus:border-[#1D4ED8]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#374151] mb-1.5">
                GitHub Repository URL
              </label>
              <input
                type="url"
                value={githubUrl}
                onChange={(e) => setGithubUrl(e.target.value)}
                placeholder="https://github.com/username/agent-repo"
                className="w-full px-3.5 py-2.5 text-sm font-mono border border-[#E2E4E9] rounded-lg focus:outline-none focus:border-[#1D4ED8]"
              />
            </div>
          </div>

          {/* Project ZIP Archive Upload & Google Drive Sync */}
          <div className="bg-[#F8F9FA] border border-[#E2E4E9] rounded-xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-[#111318]">
                  Project ZIP Bundle (Google Drive Folder Sync)
                </p>
                <p className="text-xs text-[#6B7280] mt-0.5">
                  Upload your `.zip` archive or generate a packaged bundle synced toward the Google Drive folder.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-white border border-[#E2E4E9] text-[#111318] rounded-lg hover:bg-[#F1F3F6] cursor-pointer">
                  <FolderUp className="w-3.5 h-3.5 text-[#1D4ED8]" />
                  {uploadingZip ? "Uploading..." : "Upload Project ZIP"}
                  <input
                    type="file"
                    accept=".zip,application/zip,application/x-zip-compressed"
                    disabled={uploadingZip}
                    onChange={handleZipUpload}
                    className="hidden"
                  />
                </label>
                <button
                  type="button"
                  disabled={uploadingZip}
                  onClick={() => void handleGenerateZip()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium border border-[#E2E4E9] bg-white text-[#111318] rounded-lg hover:bg-[#F1F3F6] disabled:opacity-50"
                >
                  <Archive className="w-3.5 h-3.5 text-[#1D4ED8]" />
                  Package &amp; Push ZIP
                </button>
              </div>
            </div>

            {(zipFileName || zipNotice) && (
              <div className="text-xs text-[#374151] pt-2 border-t border-[#E2E4E9] flex flex-wrap items-center justify-between gap-2">
                <div className="space-y-0.5">
                  <span>
                    <span className="font-mono font-medium text-[#111318]">{zipFileName}</span>
                    {zipNotice ? ` — ${zipNotice}` : ""}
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
                  <a
                    href={driveFileUrl || TARGET_DRIVE_FOLDER_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[#1D4ED8] hover:underline font-medium"
                  >
                    {driveFileUrl ? "Open ZIP in Drive" : "Drive Folder"}
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-[#374151] mb-1.5">
              Agent / Portal Source Code Snippet (For Deep Code Audit)
            </label>
            <textarea
              rows={5}
              value={codeSnippet}
              onChange={(e) => setCodeSnippet(e.target.value)}
              placeholder="Paste core AI agent logic, tool definitions, or portal handlers for deep inspection alongside your GitHub/ZIP..."
              className="w-full px-3.5 py-2.5 text-xs font-mono border border-[#E2E4E9] rounded-lg focus:outline-none focus:border-[#1D4ED8]"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label className="block text-xs font-medium text-[#374151] mb-1.5">
                Target Audience
              </label>
              <input
                type="text"
                value={targetAudience}
                onChange={(e) => setTargetAudience(e.target.value)}
                placeholder="Who is the product built for?"
                className="w-full px-3.5 py-2.5 text-sm border border-[#E2E4E9] rounded-lg focus:outline-none focus:border-[#1D4ED8]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#374151] mb-1.5">
                Market Differentiators
              </label>
              <input
                type="text"
                value={marketDifferentiators}
                onChange={(e) => setMarketDifferentiators(e.target.value)}
                placeholder="What differentiates this agent in the market?"
                className="w-full px-3.5 py-2.5 text-sm border border-[#E2E4E9] rounded-lg focus:outline-none focus:border-[#1D4ED8]"
              />
            </div>
          </div>

          {/* Demo & Showcase Hosting Details */}
          <div className="pt-4 border-t border-[#E2E4E9] space-y-5">
            <div>
              <h3 className="text-sm font-semibold text-[#111318]">
                Live Demo, Recording &amp; Showcase Hosting Details
              </h3>
              <p className="text-xs text-[#6B7280] mt-0.5">
                Verified submissions with a Demo URL automatically publish to the separate Indian Mystery Showcase website.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <div>
                <label className="block text-xs font-medium text-[#374151] mb-1.5">
                  Demo URL
                </label>
                <input
                  type="url"
                  value={demoUrl}
                  onChange={(e) => setDemoUrl(e.target.value)}
                  placeholder="https://my-agent-demo.vercel.app"
                  className="w-full px-3.5 py-2.5 text-sm font-mono border border-[#E2E4E9] rounded-lg focus:outline-none focus:border-[#1D4ED8]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#374151] mb-1.5">
                  Recording / Video URL {standards?.requireRecording ? "*" : ""}
                </label>
                <input
                  type="url"
                  value={videoUrl}
                  onChange={(e) => setVideoUrl(e.target.value)}
                  placeholder="https://youtube.com/watch?v=... or Loom"
                  className="w-full px-3.5 py-2.5 text-sm font-mono border border-[#E2E4E9] rounded-lg focus:outline-none focus:border-[#1D4ED8]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#374151] mb-1.5">
                  Where It Has Been Hosted
                </label>
                <select
                  value={hostedPlatform}
                  onChange={(e) => setHostedPlatform(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-[#E2E4E9] rounded-lg bg-white focus:outline-none focus:border-[#1D4ED8]"
                >
                  {HOSTING_PLATFORMS.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-[#E2E4E9]">
            <button
              type="button"
              disabled={saving || auditing || uploadingZip}
              onClick={() => void handleSaveDraftOrDemoUpdate()}
              className="px-4 py-2.5 text-xs font-medium border border-[#E2E4E9] text-[#111318] rounded-lg hover:bg-[#F1F3F6] disabled:opacity-50 transition-colors"
            >
              {saving ? "Saving..." : "Save Draft / Update Demo"}
            </button>
            <button
              type="submit"
              disabled={auditing || saving || uploadingZip}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-medium bg-[#1D4ED8] text-white rounded-lg hover:bg-[#1E40AF] disabled:opacity-50 transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5" />
              {auditing ? "Analyzing GitHub, ZIP & Standards..." : "Analyze Code, Verify & Certify"}
            </button>
          </div>
        </form>

        {/* Right Column: Audit Diagnostic Report & Candidate Submissions */}
        <div className="lg:col-span-5 space-y-6">
          <section className="bg-white border border-[#E2E4E9] rounded-xl p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-[#E2E4E9] pb-4">
              <div className="flex items-center gap-2">
                <FileCode2 className="w-4 h-4 text-[#1D4ED8]" />
                <h2 className="text-base font-semibold text-[#111318]">
                  AI Agent &amp; Portal Audit Report
                </h2>
              </div>
              {auditReport && (
                <span
                  className={`text-xs font-medium ${
                    auditReport.auditStatus === "verified"
                      ? "text-[#15803D]"
                      : auditReport.auditStatus === "critical_issues"
                      ? "text-[#DC2626]"
                      : "text-[#B45309]"
                  }`}
                >
                  {auditReport.auditStatus === "verified"
                    ? "Verified"
                    : auditReport.auditStatus === "critical_issues"
                    ? "Rejected — Critical Issues"
                    : "Needs Revision"}
                </span>
              )}
            </div>

            {!auditReport ? (
              <p className="text-sm text-[#4A505C] leading-relaxed">
                Provide your GitHub repository link and/or project ZIP archive, then run the analyzer. The reviewer checks both code defects and the Admin complexity standard before certification.
              </p>
            ) : (
              <div className="space-y-4">
                <p className="text-sm text-[#111318] leading-relaxed">{auditReport.summary}</p>

                {auditReport.repoMeta && (
                  <div className="text-xs font-mono text-[#4A505C] bg-[#F8F9FA] border border-[#E2E4E9] rounded-lg p-3">
                    Code Source: {auditReport.repoMeta.accessible ? "Connected" : "Unreachable"} · Files Inspected:{" "}
                    {auditReport.repoMeta.filesInspected.length > 0
                      ? auditReport.repoMeta.filesInspected.join(", ")
                      : "None"}
                  </div>
                )}

                {auditReport.issuesFound.length > 0 && (
                  <div className="space-y-2">
                    <h3 className="text-xs font-semibold text-[#DC2626] flex items-center gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      Issues Detected &amp; Required Fixes
                    </h3>
                    <ul className="space-y-2 text-xs text-[#374151] bg-[#FEF2F2] border border-[#FECACA] rounded-lg p-3.5">
                      {auditReport.issuesFound.map((issue, i) => (
                        <li key={i} className="leading-relaxed">
                          {i + 1}. {issue}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {auditReport.strengths.length > 0 && (
                  <div className="space-y-2">
                    <h3 className="text-xs font-semibold text-[#15803D] flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Verified Strengths
                    </h3>
                    <ul className="space-y-1.5 text-xs text-[#374151]">
                      {auditReport.strengths.map((str, i) => (
                        <li key={i}>• {str}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {auditReport.marketFitAnalysis && (
                  <div className="pt-3 border-t border-[#E2E4E9]">
                    <p className="text-xs font-medium text-[#111318] mb-1">
                      Audience &amp; Differentiator Assessment
                    </p>
                    <p className="text-xs text-[#4A505C] leading-relaxed">
                      {auditReport.marketFitAnalysis}
                    </p>
                  </div>
                )}
              </div>
            )}
          </section>

          {/* My Submissions & Certificates */}
          <section className="bg-white border border-[#E2E4E9] rounded-xl p-6 space-y-4">
            <h2 className="text-base font-semibold text-[#111318] border-b border-[#E2E4E9] pb-3">
              Your Submissions &amp; Certificates ({mySubmissions.length})
            </h2>

            {mySubmissions.length === 0 ? (
              <p className="text-sm text-[#6B7280]">
                No implementations submitted yet. Use the workbench to submit and verify your first AI agent.
              </p>
            ) : (
              <div className="divide-y divide-[#E2E4E9]">
                {mySubmissions.map((sub) => (
                  <div key={sub.id} className="py-4 first:pt-0 last:pb-0 space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <button
                          type="button"
                          onClick={() => loadSubmissionIntoEditor(sub)}
                          className="text-sm font-semibold text-[#111318] hover:text-[#1D4ED8] text-left"
                        >
                          {sub.projectTitle}
                        </button>
                        <p className="text-xs text-[#6B7280] mt-0.5 tabular-nums">
                          Status: {sub.status} · Audit: {sub.aiAuditStatus}
                          {sub.rank > 0 ? ` · Cohort Rank #${sub.rank}` : ""}
                          {sub.isShowcased ? " · Live on Showcase" : " · Unpublished"}
                        </p>
                        {sub.zipFileName && (
                          <p className="text-xs font-mono text-[#4A505C] mt-0.5">
                            ZIP: {sub.zipFileName} (
                            {sub.zipUploadStatus === "uploaded_to_drive"
                              ? "In Drive"
                              : "Staged for Drive"}
                            )
                          </p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => loadSubmissionIntoEditor(sub)}
                        className="text-xs font-medium text-[#1D4ED8] hover:underline whitespace-nowrap"
                      >
                        {sub.status === "rejected" ? "Revise & Re-upload" : "Edit"}
                      </button>
                    </div>

                    {sub.adminNotes && (
                      <p className="text-xs text-[#374151] bg-[#F8F9FA] border border-[#E2E4E9] rounded-lg p-2.5">
                        <span className="font-medium">Reviewer Note: </span>
                        {sub.adminNotes}
                      </p>
                    )}

                    <div className="flex flex-wrap items-center gap-2">
                      {sub.certificateId && (
                        <button
                          type="button"
                          onClick={() => onOpenCertificate(sub)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#15803D] text-white rounded-md hover:bg-[#166534] transition-colors"
                        >
                          <Award className="w-3.5 h-3.5" />
                          Certificate &amp; Share
                        </button>
                      )}
                      {sub.isShowcased && (
                        <button
                          type="button"
                          onClick={() => onOpenShowcaseProject(sub.showcaseSlug || sub.id)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[#E2E4E9] text-[#111318] rounded-md hover:bg-[#F8F9FA] transition-colors"
                        >
                          <Globe className="w-3.5 h-3.5 text-[#1D4ED8]" />
                          Showcase Page
                        </button>
                      )}
                      {sub.isShowcased && (
                        <a
                          href={getProjectShowcaseUrl(sub.showcaseSlug || sub.id)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs text-[#4A505C] hover:text-[#111318]"
                        >
                          URL
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};
