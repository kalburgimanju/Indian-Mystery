import { User } from "firebase/auth";
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from "firebase/firestore";
import {
  auth,
  db,
  getDriveAccessToken,
  handleFirestoreError,
  OperationType,
} from "../firebase";
import {
  AgentIdea,
  AgentSubmission,
  CandidateQualificationMatch,
  CandidateReferral,
  CareerProfile,
  CompanyAccount,
  CompanyHrMember,
  CompanyInquiry,
  ComplexityLevel,
  IdeaStandardSettings,
  IdeaValidationResponse,
  JobApplication,
  JobOpening,
  MailDispatch,
  PortfolioAnalysisResponse,
  ReferralStatus,
  StoredZipMeta,
  SubmissionAuditResponse,
  SubmissionStatus,
  UserProfile,
  VALIDATION_LIMITS,
  ZipUploadResponse,
  ZipUploadStatus,
} from "../types";

export function makeSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now()}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, "");
}

export function makeSafeSlug(title: string, fallbackId: string): string {
  const base = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  const suffix = fallbackId.slice(-6);
  const slug = base ? `${base}-${suffix}` : `agent-${suffix}`;
  return slug.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, VALIDATION_LIMITS.SLUG_MAX);
}

export function getShowcaseBaseUrl(): string {
  const configured = import.meta.env.VITE_SHOWCASE_BASE_URL as string | undefined;
  if (configured && configured.trim().length > 0) {
    return configured.trim().replace(/\/+$/, "");
  }
  if (typeof window !== "undefined") {
    return `${window.location.origin}/showcase`;
  }
  return "/showcase";
}

export function getProjectShowcaseUrl(slugOrId: string): string {
  return `${getShowcaseBaseUrl()}/${encodeURIComponent(slugOrId)}`;
}

export async function syncUserProfile(user: User): Promise<UserProfile> {
  const profilePath = `users/${user.uid}`;
  const contactPath = `users/${user.uid}/private/contact`;
  const displayName = (user.displayName || user.email?.split("@")[0] || "Builder").slice(
    0,
    VALIDATION_LIMITS.DISPLAY_NAME_MAX
  );
  const photoURL = (user.photoURL || "").slice(0, VALIDATION_LIMITS.URL_MAX);

  try {
    const ref = doc(db, "users", user.uid);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        uid: user.uid,
        displayName,
        photoURL,
        role: "candidate",
        bio: "",
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        displayName,
        photoURL,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, profilePath);
  }

  if (user.email) {
    try {
      await setDoc(
        doc(db, "users", user.uid, "private", "contact"),
        {
          uid: user.uid,
          email: user.email.slice(0, 254),
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, contactPath);
    }
  }

  const finalSnap = await getDoc(doc(db, "users", user.uid));
  const data = finalSnap.data() as UserProfile | undefined;
  return (
    data || {
      uid: user.uid,
      displayName,
      photoURL,
      role: "candidate",
    }
  );
}

function getMillis(ts: unknown): number {
  if (!ts) return 0;
  if (typeof ts === "string") {
    const parsed = Date.parse(ts);
    return Number.isNaN(parsed) ? 0 : parsed;
  }
  if (
    typeof ts === "object" &&
    ts !== null &&
    "toMillis" in ts &&
    typeof (ts as { toMillis: () => number }).toMillis === "function"
  ) {
    return (ts as { toMillis: () => number }).toMillis();
  }
  return 0;
}

export function subscribePublicIdeas(onData: (ideas: AgentIdea[]) => void): () => void {
  const q = query(collection(db, "ideas"), where("isPublic", "==", true));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs
        .map((d) => d.data() as AgentIdea)
        .sort((a, b) => getMillis(b.createdAt) - getMillis(a.createdAt));
      onData(list);
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, "ideas");
    }
  );
}

export function subscribeUserIdeas(uid: string, onData: (ideas: AgentIdea[]) => void): () => void {
  const q = query(collection(db, "ideas"), where("authorId", "==", uid));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs
        .map((d) => d.data() as AgentIdea)
        .sort((a, b) => getMillis(b.createdAt) - getMillis(a.createdAt));
      onData(list);
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, "ideas");
    }
  );
}

export function subscribeUserSubmissions(uid: string, onData: (items: AgentSubmission[]) => void): () => void {
  const q = query(collection(db, "submissions"), where("authorId", "==", uid));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs
        .map((d) => d.data() as AgentSubmission)
        .sort((a, b) => getMillis(b.createdAt) - getMillis(a.createdAt));
      onData(list);
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, "submissions");
    }
  );
}

export function subscribeShowcasedProjects(onData: (items: AgentSubmission[]) => void): () => void {
  const q = query(collection(db, "submissions"), where("isShowcased", "==", true));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs
        .map((d) => d.data() as AgentSubmission)
        .sort((a, b) => getMillis(b.createdAt) - getMillis(a.createdAt));
      onData(list);
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, "submissions");
    }
  );
}

async function getFirebaseBearerHeaders(): Promise<Record<string, string>> {
  const token = await auth.currentUser?.getIdToken();
  if (!token) {
    throw new Error("Please sign in with a verified Google account first.");
  }
  return {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`,
  };
}

export async function fetchIdeaStandards(): Promise<IdeaStandardSettings> {
  const res = await fetch("/api/standards");
  if (!res.ok) {
    throw new Error("Could not load idea complexity standards.");
  }
  return (await res.json()) as IdeaStandardSettings;
}

export async function fetchServerShowcaseSubmissions(): Promise<AgentSubmission[]> {
  try {
    const res = await fetch("/api/public/showcase");
    if (!res.ok) return [];
    const data = (await res.json()) as { submissions?: AgentSubmission[] };
    return data.submissions || [];
  } catch {
    return [];
  }
}

export async function fetchPublicServerIdeas(): Promise<AgentIdea[]> {
  try {
    const headers: Record<string, string> = {};
    if (auth.currentUser) {
      const token = await auth.currentUser.getIdToken();
      if (token) headers.Authorization = `Bearer ${token}`;
    }
    const res = await fetch("/api/ideas/visible", { headers });
    if (!res.ok) return [];
    const data = (await res.json()) as { ideas?: AgentIdea[] };
    return data.ideas || [];
  } catch {
    return [];
  }
}

export async function fetchMyServerSubmissions(): Promise<AgentSubmission[]> {
  try {
    const headers = await getFirebaseBearerHeaders();
    const res = await fetch("/api/submissions/my", { headers });
    if (!res.ok) return [];
    const data = (await res.json()) as { submissions?: AgentSubmission[] };
    return data.submissions || [];
  } catch {
    return [];
  }
}

export async function uploadProjectZip(file: File): Promise<ZipUploadResponse> {
  const token = await auth.currentUser?.getIdToken();
  if (!token) {
    throw new Error("Please sign in as a Candidate before uploading a project ZIP.");
  }
  const driveToken = getDriveAccessToken();
  const buf = await file.arrayBuffer();
  const headers: Record<string, string> = {
    "Content-Type": "application/zip",
    Authorization: `Bearer ${token}`,
    "X-Filename": file.name,
  };
  if (driveToken) {
    headers["X-Drive-Token"] = driveToken;
  }

  const res = await fetch("/api/upload-zip", {
    method: "POST",
    headers,
    body: buf,
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || "ZIP upload failed.");
  }
  return data as ZipUploadResponse;
}

export async function generateAndPushProjectZip(input: {
  title: string;
  description: string;
  architecture?: string;
  codeSnippet?: string;
  githubUrl?: string;
  targetAudience?: string;
  marketDifferentiators?: string;
}): Promise<ZipUploadResponse> {
  const headers = await getFirebaseBearerHeaders();
  const driveToken = getDriveAccessToken();
  if (driveToken) {
    headers["X-Drive-Token"] = driveToken;
  }
  const res = await fetch("/api/generate-zip", {
    method: "POST",
    headers,
    body: JSON.stringify(input),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || "Could not generate project ZIP.");
  }
  return data as ZipUploadResponse;
}

export async function validateIdeaComplexity(input: {
  title: string;
  category: string;
  problemStatement: string;
  agentArchitecture: string;
  targetAudience: string;
  marketDifferentiators: string;
  githubUrl: string;
  serverZipId: string;
  recordingUrl: string;
}): Promise<IdeaValidationResponse> {
  const headers = await getFirebaseBearerHeaders();
  const res = await fetch("/api/validate-idea", {
    method: "POST",
    headers,
    body: JSON.stringify(input),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || "Idea complexity validation failed.");
  }
  return data as IdeaValidationResponse;
}

export async function saveAgentIdea(
  user: User,
  input: {
    existingId?: string | null;
    title: string;
    category: string;
    problemStatement: string;
    agentArchitecture: string;
    targetAudience: string;
    marketDifferentiators: string;
    githubUrl: string;
    zipFileName: string;
    driveFileId: string;
    driveFileUrl: string;
    serverZipId: string;
    zipUploadStatus: ZipUploadStatus;
    recordingUrl: string;
    targetComplexityLevel: string;
    complexityValidationStatus: "approved" | "rejected";
    complexityFeedback: string;
    complexitySuggestions: string[];
    wantPublic: boolean;
  }
): Promise<AgentIdea> {
  const isUpdate = Boolean(input.existingId);
  const id = input.existingId || makeSafeId("idea");
  const path = `ideas/${id}`;
  const authorName = (user.displayName || user.email?.split("@")[0] || "Builder").slice(
    0,
    VALIDATION_LIMITS.DISPLAY_NAME_MAX
  );

  // If rejected by complexity check, save unpublished (isPublic: false, status: 'rejected')
  const approved = input.complexityValidationStatus === "approved";
  const status = approved ? "open" : "rejected";
  const isPublic = approved ? Boolean(input.wantPublic) : false;

  const cleanSuggestions = input.complexitySuggestions
    .map((s) => s.trim().slice(0, 580))
    .filter(Boolean)
    .slice(0, 15);

  const docPayload = {
    id,
    authorId: user.uid,
    authorName,
    title: input.title.trim().slice(0, VALIDATION_LIMITS.IDEA_TITLE_MAX),
    category: input.category.trim().slice(0, VALIDATION_LIMITS.CATEGORY_MAX),
    problemStatement: input.problemStatement.trim().slice(0, VALIDATION_LIMITS.PROBLEM_MAX),
    agentArchitecture: input.agentArchitecture.trim().slice(0, VALIDATION_LIMITS.ARCHITECTURE_MAX),
    targetAudience: input.targetAudience.trim().slice(0, VALIDATION_LIMITS.AUDIENCE_MAX),
    marketDifferentiators: input.marketDifferentiators
      .trim()
      .slice(0, VALIDATION_LIMITS.DIFFERENTIATORS_MAX),
    githubUrl: input.githubUrl.trim().slice(0, VALIDATION_LIMITS.GITHUB_URL_MAX),
    zipFileName: input.zipFileName.trim().slice(0, VALIDATION_LIMITS.ZIP_NAME_MAX),
    driveFileId: input.driveFileId.trim().slice(0, VALIDATION_LIMITS.DRIVE_ID_MAX),
    driveFileUrl: input.driveFileUrl.trim().slice(0, VALIDATION_LIMITS.URL_MAX),
    serverZipId: input.serverZipId.trim().slice(0, VALIDATION_LIMITS.ID_MAX),
    zipUploadStatus: input.zipUploadStatus,
    recordingUrl: input.recordingUrl.trim().slice(0, VALIDATION_LIMITS.URL_MAX),
    targetComplexityLevel: input.targetComplexityLevel.slice(0, 60),
    complexityValidationStatus: input.complexityValidationStatus,
    complexityFeedback: input.complexityFeedback.slice(0, 3000),
    complexitySuggestions: cleanSuggestions,
    isPublic,
    status,
  };

  try {
    if (!isUpdate) {
      await setDoc(doc(db, "ideas", id), {
        ...docPayload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, "ideas", id), {
        title: docPayload.title,
        category: docPayload.category,
        problemStatement: docPayload.problemStatement,
        agentArchitecture: docPayload.agentArchitecture,
        targetAudience: docPayload.targetAudience,
        marketDifferentiators: docPayload.marketDifferentiators,
        githubUrl: docPayload.githubUrl,
        zipFileName: docPayload.zipFileName,
        driveFileId: docPayload.driveFileId,
        driveFileUrl: docPayload.driveFileUrl,
        serverZipId: docPayload.serverZipId,
        zipUploadStatus: docPayload.zipUploadStatus,
        recordingUrl: docPayload.recordingUrl,
        targetComplexityLevel: docPayload.targetComplexityLevel,
        complexityValidationStatus: docPayload.complexityValidationStatus,
        complexityFeedback: docPayload.complexityFeedback,
        complexitySuggestions: docPayload.complexitySuggestions,
        isPublic: docPayload.isPublic,
        status: docPayload.status,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, isUpdate ? OperationType.UPDATE : OperationType.CREATE, path);
  }

  // Mirror to server store for Admin Console visibility
  try {
    const headers = await getFirebaseBearerHeaders();
    await fetch("/api/sync-idea", {
      method: "POST",
      headers,
      body: JSON.stringify({
        idea: {
          ...docPayload,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
      }),
    });
  } catch {
    // non-fatal sync
  }

  const savedSnap = await getDoc(doc(db, "ideas", id));
  return savedSnap.data() as AgentIdea;
}

export async function deleteIdea(ideaId: string): Promise<void> {
  const path = `ideas/${ideaId}`;
  try {
    await deleteDoc(doc(db, "ideas", ideaId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function saveCandidateSubmission(
  user: User,
  payload: {
    existing?: AgentSubmission | null;
    ideaId: string;
    projectTitle: string;
    description: string;
    techStack: string[];
    githubUrl: string;
    zipFileName: string;
    driveFileId: string;
    driveFileUrl: string;
    serverZipId: string;
    zipUploadStatus: ZipUploadStatus;
    codeSnippet: string;
    demoUrl: string;
    videoUrl: string;
    hostedPlatform: string;
    targetAudience: string;
    marketDifferentiators: string;
    aiAuditStatus: AgentSubmission["aiAuditStatus"];
    aiFeedbackSummary: string;
    aiIssues: string[];
    aiStrengths: string[];
    aiMarketFitNote: string;
    status: SubmissionStatus;
    certificateId: string;
  }
): Promise<AgentSubmission> {
  const isUpdate = Boolean(payload.existing);
  const id = payload.existing ? payload.existing.id : makeSafeId("sub");
  const slug = payload.existing
    ? payload.existing.showcaseSlug
    : makeSafeSlug(payload.projectTitle, id);

  const cleanTech = payload.techStack
    .map((t) => t.trim().slice(0, 60))
    .filter(Boolean)
    .slice(0, VALIDATION_LIMITS.TECH_STACK_MAX_ITEMS);

  const cleanIssues = payload.aiIssues
    .map((i) => i.trim().slice(0, 580))
    .filter(Boolean)
    .slice(0, VALIDATION_LIMITS.AI_ISSUES_MAX_ITEMS);

  const cleanStrengths = payload.aiStrengths
    .map((s) => s.trim().slice(0, 580))
    .filter(Boolean)
    .slice(0, VALIDATION_LIMITS.AI_STRENGTHS_MAX_ITEMS);

  const demoUrl = payload.demoUrl.trim().slice(0, VALIDATION_LIMITS.URL_MAX);
  const hasDemo = /^https?:\/\/.+/.test(demoUrl);
  // Only showcase if not rejected and demo URL is provided
  const isShowcased = Boolean(
    hasDemo && payload.projectTitle.trim().length >= 3 && payload.status !== "rejected"
  );

  const candidateName = (user.displayName || user.email?.split("@")[0] || "Builder").slice(
    0,
    VALIDATION_LIMITS.DISPLAY_NAME_MAX
  );

  const basePayload = {
    id,
    authorId: user.uid,
    ideaId: payload.ideaId.slice(0, VALIDATION_LIMITS.ID_MAX),
    candidateName,
    projectTitle: payload.projectTitle.trim().slice(0, VALIDATION_LIMITS.SUBMISSION_TITLE_MAX),
    description: payload.description.trim().slice(0, VALIDATION_LIMITS.DESCRIPTION_MAX),
    techStack: cleanTech,
    githubUrl: payload.githubUrl.trim().slice(0, VALIDATION_LIMITS.GITHUB_URL_MAX),
    zipFileName: payload.zipFileName.trim().slice(0, VALIDATION_LIMITS.ZIP_NAME_MAX),
    driveFileId: payload.driveFileId.trim().slice(0, VALIDATION_LIMITS.DRIVE_ID_MAX),
    driveFileUrl: payload.driveFileUrl.trim().slice(0, VALIDATION_LIMITS.URL_MAX),
    serverZipId: payload.serverZipId.trim().slice(0, VALIDATION_LIMITS.ID_MAX),
    zipUploadStatus: payload.zipUploadStatus,
    codeSnippet: payload.codeSnippet.slice(0, VALIDATION_LIMITS.CODE_SNIPPET_MAX),
    demoUrl,
    videoUrl: payload.videoUrl.trim().slice(0, VALIDATION_LIMITS.URL_MAX),
    hostedPlatform: payload.hostedPlatform.trim().slice(0, VALIDATION_LIMITS.HOSTED_PLATFORM_MAX),
    showcaseSlug: slug,
    targetAudience: payload.targetAudience.trim().slice(0, VALIDATION_LIMITS.AUDIENCE_MAX),
    marketDifferentiators: payload.marketDifferentiators
      .trim()
      .slice(0, VALIDATION_LIMITS.DIFFERENTIATORS_MAX),
    aiAuditStatus: payload.aiAuditStatus,
    aiFeedbackSummary: payload.aiFeedbackSummary.slice(0, VALIDATION_LIMITS.AI_FEEDBACK_MAX),
    aiIssues: cleanIssues,
    aiStrengths: cleanStrengths,
    aiMarketFitNote: payload.aiMarketFitNote.slice(0, VALIDATION_LIMITS.AI_MARKET_FIT_MAX),
    status: payload.status,
    certificateId: payload.certificateId.slice(0, VALIDATION_LIMITS.CERTIFICATE_ID_MAX),
    isShowcased,
  };

  const path = `submissions/${id}`;
  try {
    if (!isUpdate) {
      await setDoc(doc(db, "submissions", id), {
        ...basePayload,
        rank: 0,
        adminNotes: "",
        lastMailedAt: "",
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, "submissions", id), {
        ideaId: basePayload.ideaId,
        candidateName: basePayload.candidateName,
        projectTitle: basePayload.projectTitle,
        description: basePayload.description,
        techStack: basePayload.techStack,
        githubUrl: basePayload.githubUrl,
        zipFileName: basePayload.zipFileName,
        driveFileId: basePayload.driveFileId,
        driveFileUrl: basePayload.driveFileUrl,
        serverZipId: basePayload.serverZipId,
        zipUploadStatus: basePayload.zipUploadStatus,
        codeSnippet: basePayload.codeSnippet,
        demoUrl: basePayload.demoUrl,
        videoUrl: basePayload.videoUrl,
        hostedPlatform: basePayload.hostedPlatform,
        showcaseSlug: basePayload.showcaseSlug,
        targetAudience: basePayload.targetAudience,
        marketDifferentiators: basePayload.marketDifferentiators,
        aiAuditStatus: basePayload.aiAuditStatus,
        aiFeedbackSummary: basePayload.aiFeedbackSummary,
        aiIssues: basePayload.aiIssues,
        aiStrengths: basePayload.aiStrengths,
        aiMarketFitNote: basePayload.aiMarketFitNote,
        status: basePayload.status,
        certificateId: basePayload.certificateId,
        isShowcased: basePayload.isShowcased,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, isUpdate ? OperationType.UPDATE : OperationType.CREATE, path);
  }

  if (user.email) {
    const metaPath = `submissions/${id}/private/meta`;
    try {
      await setDoc(doc(db, "submissions", id, "private", "meta"), {
        submissionId: id,
        authorId: user.uid,
        candidateEmail: user.email.slice(0, 254),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, metaPath);
    }
  }

  // Sync to server store for Admin Console
  try {
    const headers = await getFirebaseBearerHeaders();
    await fetch("/api/sync-submission", {
      method: "POST",
      headers,
      body: JSON.stringify({
        submission: {
          ...basePayload,
          rank: payload.existing?.rank ?? 0,
          adminNotes: payload.existing?.adminNotes ?? "",
          lastMailedAt: payload.existing?.lastMailedAt ?? "",
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
      }),
    });
  } catch {
    // non-fatal sync
  }

  const savedSnap = await getDoc(doc(db, "submissions", id));
  return savedSnap.data() as AgentSubmission;
}

export async function fetchShowcasedProjectBySlugOrId(slugOrId: string): Promise<AgentSubmission | null> {
  try {
    const byId = await getDoc(doc(db, "submissions", slugOrId));
    if (byId.exists() && byId.data().isShowcased === true) {
      return byId.data() as AgentSubmission;
    }
    const q = query(collection(db, "submissions"), where("isShowcased", "==", true));
    const snap = await getDocs(q);
    const match = snap.docs
      .map((d) => d.data() as AgentSubmission)
      .find((item) => item.showcaseSlug === slugOrId || item.id === slugOrId);
    if (match) return match;
  } catch {
    // fallback to server showcase endpoint
  }

  const serverItems = await fetchServerShowcaseSubmissions();
  return serverItems.find((item) => item.showcaseSlug === slugOrId || item.id === slugOrId) || null;
}

export async function runAgentCodeAudit(input: {
  projectTitle: string;
  description: string;
  githubUrl: string;
  serverZipId: string;
  codeSnippet: string;
  techStack: string[];
  demoUrl: string;
  videoUrl: string;
  hostedPlatform: string;
  targetAudience: string;
  marketDifferentiators: string;
}): Promise<SubmissionAuditResponse> {
  const headers = await getFirebaseBearerHeaders();
  const res = await fetch("/api/analyze-submission", {
    method: "POST",
    headers,
    body: JSON.stringify(input),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || "Code and repository audit failed.");
  }
  return data as SubmissionAuditResponse;
}

export async function runPortfolioIdeasAnalysis(
  ideas: AgentIdea[],
  submissions: AgentSubmission[],
  overrideBearerToken?: string
): Promise<PortfolioAnalysisResponse> {
  const headers: Record<string, string> = overrideBearerToken
    ? {
        "Content-Type": "application/json",
        Authorization: `Bearer ${overrideBearerToken}`,
      }
    : await getFirebaseBearerHeaders();

  const res = await fetch("/api/analyze-ideas", {
    method: "POST",
    headers,
    body: JSON.stringify({ ideas, submissions }),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || "Ideas portfolio analysis failed.");
  }
  return data as PortfolioAnalysisResponse;
}

// --- Admin Portal Server API Helpers ---
export async function adminLoginRequest(
  email: string,
  password: string
): Promise<{ token: string; email: string; role: "admin" }> {
  const res = await fetch("/api/admin/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || "Administrator login failed.");
  }
  return data;
}

export async function fetchAdminOverview(adminToken: string): Promise<{
  ideaStandards: IdeaStandardSettings;
  ideas: AgentIdea[];
  submissions: AgentSubmission[];
  mailDispatches: MailDispatch[];
  zips: StoredZipMeta[];
  driveFolderId: string;
  driveFolderUrl: string;
}> {
  const res = await fetch("/api/admin/overview", {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || "Could not load admin overview.");
  }
  return data;
}

export async function saveAdminStandards(
  adminToken: string,
  standards: {
    complexityLevel: ComplexityLevel;
    minimumArchitectureDepth: string;
    requireGithubOrZip: boolean;
    requireRecording: boolean;
  }
): Promise<IdeaStandardSettings> {
  const res = await fetch("/api/admin/standards", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${adminToken}`,
    },
    body: JSON.stringify(standards),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || "Failed to save complexity standards.");
  }
  return data as IdeaStandardSettings;
}

export async function adminReviewSubmissionServer(
  adminToken: string,
  submissionId: string,
  updates: {
    rank: number;
    status: SubmissionStatus;
    adminNotes: string;
    certificateId: string;
    isShowcased: boolean;
  }
): Promise<AgentSubmission> {
  const res = await fetch(`/api/admin/submissions/${encodeURIComponent(submissionId)}/review`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${adminToken}`,
    },
    body: JSON.stringify(updates),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || "Could not update submission review.");
  }
  return data.submission as AgentSubmission;
}

export async function adminPushZipToDrive(
  adminToken: string,
  serverZipId: string
): Promise<{ driveFileId: string; driveFileUrl: string; driveFolderUrl: string }> {
  const driveToken = getDriveAccessToken();
  if (!driveToken) {
    throw new Error("Connect your Google Drive account first so the app can push ZIPs to your folder.");
  }
  const res = await fetch(`/api/admin/push-zip-to-drive/${encodeURIComponent(serverZipId)}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${adminToken}`,
      "X-Drive-Token": driveToken,
    },
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || "Failed to push ZIP to Google Drive.");
  }
  return data;
}

export async function sendRankEmailRequest(
  adminToken: string,
  input: {
    submissionId: string;
    recipientEmail: string;
    candidateName: string;
    projectTitle: string;
    rank: number;
    adminNotes: string;
    showcaseUrl: string;
    certificateId: string;
  }
): Promise<{
  deliveryMethod: "smtp" | "mailto_client";
  subject: string;
  body: string;
  mailtoUrl: string;
  message: string;
  dispatchRecord?: MailDispatch;
}> {
  const res = await fetch("/api/send-rank-email", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${adminToken}`,
    },
    body: JSON.stringify(input),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || "Failed to prepare or send rank notification.");
  }
  return data;
}

// --- Career Portfolio & Company Recruitment Helpers ---
export async function fetchCareerProfiles(
  companyToken?: string | null
): Promise<{ profiles: CareerProfile[]; contactUnlocked: boolean }> {
  const headers: Record<string, string> = {};
  if (companyToken) {
    headers.Authorization = `Bearer ${companyToken}`;
  }
  const res = await fetch("/api/career/profiles", { headers });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || "Failed to load career showcase profiles.");
  }
  return data as { profiles: CareerProfile[]; contactUnlocked: boolean };
}

export async function fetchMyCareerProfile(): Promise<CareerProfile> {
  const headers = await getFirebaseBearerHeaders();
  const res = await fetch("/api/career/my-profile", { headers });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || "Could not load your career profile.");
  }
  return data.profile as CareerProfile;
}

export async function saveMyCareerProfile(input: {
  displayName: string;
  headline: string;
  location: string;
  availability: CareerProfile["availability"];
  skills: string[];
  bio: string;
  linkedinUrl: string;
  githubProfileUrl: string;
  phone: string;
  email: string;
}): Promise<CareerProfile> {
  const headers = await getFirebaseBearerHeaders();
  const res = await fetch("/api/career/profile", {
    method: "POST",
    headers,
    body: JSON.stringify(input),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || "Could not save your career profile.");
  }
  return data.profile as CareerProfile;
}

export async function fetchMyCompanyInquiries(): Promise<CompanyInquiry[]> {
  const headers = await getFirebaseBearerHeaders();
  const res = await fetch("/api/career/inquiries/my", { headers });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || "Could not load company outreach messages.");
  }
  return (data.inquiries || []) as CompanyInquiry[];
}

export async function registerCompanyAccount(input: {
  companyName: string;
  contactName: string;
  email: string;
  password: string;
  website: string;
  industry: string;
  companySize: string;
}): Promise<{ token: string; company: CompanyAccount }> {
  const res = await fetch("/api/company/register", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || "Company registration failed.");
  }
  return data as { token: string; company: CompanyAccount };
}

export async function loginCompanyAccount(
  email: string,
  password: string
): Promise<{ token: string; company: CompanyAccount }> {
  const res = await fetch("/api/company/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || "Company login failed.");
  }
  return data as { token: string; company: CompanyAccount };
}

export async function fetchCompanySentInquiries(companyToken: string): Promise<CompanyInquiry[]> {
  const res = await fetch("/api/company/inquiries", {
    headers: { Authorization: `Bearer ${companyToken}` },
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || "Failed to load sent company inquiries.");
  }
  return (data.inquiries || []) as CompanyInquiry[];
}

export async function contactCandidateAsCompany(
  companyToken: string,
  input: {
    candidateUid: string;
    projectTitle: string;
    roleTitle: string;
    message: string;
    attachResume?: boolean;
  }
): Promise<{ inquiry: CompanyInquiry; message: string }> {
  const res = await fetch("/api/company/contact-candidate", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${companyToken}`,
    },
    body: JSON.stringify(input),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || "Could not send message to candidate.");
  }
  return data as { inquiry: CompanyInquiry; message: string };
}

export async function uploadCandidateResume(file: File): Promise<{
  hasResume: boolean;
  resumeFileName: string;
  resumeSizeBytes: number;
  resumeUploadedAt: string;
  message: string;
}> {
  const token = await auth.currentUser?.getIdToken();
  if (!token) {
    throw new Error("Please sign in as a Candidate before uploading your resume.");
  }
  const buf = await file.arrayBuffer();
  const res = await fetch("/api/career/resume", {
    method: "POST",
    headers: {
      "Content-Type": file.type || "application/octet-stream",
      Authorization: `Bearer ${token}`,
      "X-Filename": file.name,
    },
    body: buf,
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || "Resume upload failed.");
  }
  return data;
}

export async function downloadCandidateResume(
  candidateUid: string,
  fallbackFileName: string,
  companyToken?: string | null
): Promise<void> {
  let token = companyToken || "";
  if (!token && auth.currentUser) {
    token = (await auth.currentUser.getIdToken()) || "";
  }
  if (!token) {
    throw new Error("Please log in as a Company or HR member to download candidate resumes.");
  }

  const res = await fetch(`/api/career/resume/${encodeURIComponent(candidateUid)}/download`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) {
    let errText = "Could not download candidate resume.";
    try {
      const errJson = (await res.json()) as { error?: string };
      if (errJson.error) errText = errJson.error;
    } catch {
      // ignore non-json error
    }
    throw new Error(errText);
  }
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = fallbackFileName || "candidate_resume.pdf";
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export interface CompanyDashboardPayload {
  hrMembers: CompanyHrMember[];
  jobs: Array<JobOpening & { matchedCandidates: CandidateQualificationMatch[] }>;
  applications: JobApplication[];
  referrals: CandidateReferral[];
  customQualification: {
    qualifiedCount: number;
    matches: CandidateQualificationMatch[];
  } | null;
  stats: {
    totalOpenings: number;
    openOpenings: number;
    uniqueQualifiedCandidates: number;
    totalApplications: number;
    totalReferrals: number;
    totalCandidatesInPool: number;
  };
}

export async function fetchCompanyDashboard(
  companyToken: string,
  opts?: { q?: string; customJd?: string; customSkills?: string }
): Promise<CompanyDashboardPayload> {
  const params = new URLSearchParams();
  if (opts?.q?.trim()) params.set("q", opts.q.trim());
  if (opts?.customJd?.trim()) params.set("customJd", opts.customJd.trim());
  if (opts?.customSkills?.trim()) params.set("customSkills", opts.customSkills.trim());
  const qs = params.toString();
  const res = await fetch(`/api/company/dashboard${qs ? `?${qs}` : ""}`, {
    headers: { Authorization: `Bearer ${companyToken}` },
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || "Failed to load company HR dashboard.");
  }
  return data as CompanyDashboardPayload;
}

export async function addCompanyHrMember(
  companyToken: string,
  input: { name: string; email: string; roleTitle: string; password: string }
): Promise<CompanyHrMember> {
  const res = await fetch("/api/company/hr", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${companyToken}`,
    },
    body: JSON.stringify(input),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || "Could not add HR person.");
  }
  return data.hrMember as CompanyHrMember;
}

export async function removeCompanyHrMember(companyToken: string, hrId: string): Promise<void> {
  const res = await fetch(`/api/company/hr/${encodeURIComponent(hrId)}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${companyToken}` },
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || "Could not remove HR person.");
  }
}

export async function createCompanyJobOpening(
  companyToken: string,
  input: {
    title: string;
    department: string;
    location: string;
    employmentType: JobOpening["employmentType"];
    description: string;
    requiredSkills: string[];
    minProjectsCount: number;
    requireCertifiedProject: boolean;
    requireResume: boolean;
  }
): Promise<JobOpening> {
  const res = await fetch("/api/company/jobs", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${companyToken}`,
    },
    body: JSON.stringify(input),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || "Could not create job opening.");
  }
  return data.job as JobOpening;
}

export async function toggleCompanyJobStatus(
  companyToken: string,
  jobId: string,
  status: "open" | "closed"
): Promise<JobOpening> {
  const res = await fetch(`/api/company/jobs/${encodeURIComponent(jobId)}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${companyToken}`,
    },
    body: JSON.stringify({ status }),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || "Could not update job opening status.");
  }
  return data.job as JobOpening;
}

export async function updateJobApplicationStatus(
  companyToken: string,
  appId: string,
  status: JobApplication["status"]
): Promise<JobApplication> {
  const res = await fetch(`/api/company/applications/${encodeURIComponent(appId)}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${companyToken}`,
    },
    body: JSON.stringify({ status }),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || "Could not update application status.");
  }
  return data.application as JobApplication;
}

export async function fetchPublicJobs(filters?: {
  q?: string;
  location?: string;
  type?: string;
}): Promise<JobOpening[]> {
  const params = new URLSearchParams();
  if (filters?.q?.trim()) params.set("q", filters.q.trim());
  if (filters?.location?.trim()) params.set("location", filters.location.trim());
  if (filters?.type && filters.type !== "all") params.set("type", filters.type);

  const headers: Record<string, string> = {};
  if (auth.currentUser) {
    const token = await auth.currentUser.getIdToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  const qs = params.toString();
  const res = await fetch(`/api/jobs${qs ? `?${qs}` : ""}`, { headers });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || "Failed to load open jobs.");
  }
  return (data.jobs || []) as JobOpening[];
}

export async function applyForJobOpening(
  jobId: string,
  input: {
    interestNote: string;
    featuredIdeaIds: string[];
    featuredSubmissionIds: string[];
  }
): Promise<{ application: JobApplication; message: string }> {
  const headers = await getFirebaseBearerHeaders();
  const res = await fetch(`/api/jobs/${encodeURIComponent(jobId)}/apply`, {
    method: "POST",
    headers,
    body: JSON.stringify(input),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || "Could not submit job interest.");
  }
  return data as { application: JobApplication; message: string };
}

export async function fetchMyJobApplications(): Promise<JobApplication[]> {
  const headers = await getFirebaseBearerHeaders();
  const res = await fetch("/api/career/applications/my", { headers });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || "Could not load your job applications.");
  }
  return (data.applications || []) as JobApplication[];
}

export async function uploadFriendReferralResume(file: File): Promise<{
  stagedResumeId: string;
  resumeFileName: string;
  resumeMimeType: string;
  resumeSizeBytes: number;
  message: string;
}> {
  const token = await auth.currentUser?.getIdToken();
  if (!token) {
    throw new Error("Please sign in as a Candidate before uploading your friend's resume.");
  }
  const buf = await file.arrayBuffer();
  const res = await fetch("/api/career/referrals/resume", {
    method: "POST",
    headers: {
      "Content-Type": file.type || "application/octet-stream",
      Authorization: `Bearer ${token}`,
      "X-Filename": file.name,
    },
    body: buf,
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || "Friend resume upload failed.");
  }
  return data;
}

export async function createFriendReferral(input: {
  friendName: string;
  friendEmail: string;
  friendPhone: string;
  friendLinkedinUrl: string;
  skills: string[];
  relationshipNote: string;
  jobId: string;
  stagedResumeId: string;
}): Promise<{ referral: CandidateReferral; message: string }> {
  const headers = await getFirebaseBearerHeaders();
  const res = await fetch("/api/career/referrals", {
    method: "POST",
    headers,
    body: JSON.stringify(input),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || "Could not submit friend referral.");
  }
  return data as { referral: CandidateReferral; message: string };
}

export async function fetchMyReferrals(): Promise<CandidateReferral[]> {
  const headers = await getFirebaseBearerHeaders();
  const res = await fetch("/api/career/referrals/my", { headers });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || "Could not load your friend referrals.");
  }
  return (data.referrals || []) as CandidateReferral[];
}

export async function downloadReferralResume(
  referralId: string,
  fallbackFileName: string,
  companyToken?: string | null
): Promise<void> {
  let token = companyToken || "";
  if (!token && auth.currentUser) {
    token = (await auth.currentUser.getIdToken()) || "";
  }
  if (!token) {
    throw new Error("Please sign in to download this referred friend's resume.");
  }

  const res = await fetch(
    `/api/career/referrals/${encodeURIComponent(referralId)}/resume/download`,
    {
      headers: { Authorization: `Bearer ${token}` },
    }
  );
  if (!res.ok) {
    let errText = "Could not download referred friend's resume.";
    try {
      const errJson = (await res.json()) as { error?: string };
      if (errJson.error) errText = errJson.error;
    } catch {
      // ignore non-json error
    }
    throw new Error(errText);
  }
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = fallbackFileName || "friend_resume.pdf";
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export async function updateCompanyReferralStatus(
  companyToken: string,
  referralId: string,
  updates: { status: ReferralStatus; hrNotes: string }
): Promise<{ referral: CandidateReferral; message: string }> {
  const res = await fetch(`/api/company/referrals/${encodeURIComponent(referralId)}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${companyToken}`,
    },
    body: JSON.stringify(updates),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || "Could not update referral progress.");
  }
  return data as { referral: CandidateReferral; message: string };
}

export async function uploadCandidateResumeAsCompany(
  companyToken: string,
  candidateUid: string,
  file: File
): Promise<{
  hasResume: boolean;
  resumeFileName: string;
  resumeSizeBytes: number;
  resumeUploadedAt: string;
  message: string;
}> {
  const buf = await file.arrayBuffer();
  const res = await fetch(`/api/company/candidates/${encodeURIComponent(candidateUid)}/resume`, {
    method: "POST",
    headers: {
      "Content-Type": file.type || "application/octet-stream",
      Authorization: `Bearer ${companyToken}`,
      "X-Filename": file.name,
    },
    body: buf,
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || "Failed to upload resume for candidate.");
  }
  return data;
}

export async function shareJobViaEmail(
  companyToken: string,
  jobId: string,
  input: {
    candidateUid?: string;
    recipientEmail?: string;
    recipientName?: string;
    personalNote?: string;
    shareUrl?: string;
    attachCandidateResume?: boolean;
  }
): Promise<{
  deliveryMethod: "smtp" | "portal_inbox";
  mailtoUrl: string;
  recipientEmail: string;
  message: string;
}> {
  const res = await fetch(`/api/company/jobs/${encodeURIComponent(jobId)}/share-email`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${companyToken}`,
    },
    body: JSON.stringify(input),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || "Could not email job opening.");
  }
  return data;
}
