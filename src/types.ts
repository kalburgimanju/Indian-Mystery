export type UserRole = "candidate" | "admin";

export type IdeaStatus = "open" | "in_build" | "submitted" | "rejected" | "archived";

export type AuditStatus = "pending" | "verified" | "needs_revision" | "critical_issues";

export type SubmissionStatus = "draft" | "analyzed" | "certified" | "rejected";

export type ComplexityLevel = "foundational" | "intermediate" | "advanced" | "production_grade";

export type ZipUploadStatus = "none" | "uploaded_to_drive" | "staged_for_drive";

export interface UserProfile {
  uid: string;
  displayName: string;
  photoURL?: string;
  role: UserRole;
  bio?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface IdeaStandardSettings {
  id: string;
  complexityLevel: ComplexityLevel;
  minimumArchitectureDepth: string;
  requireGithubOrZip: boolean;
  requireRecording: boolean;
  updatedByUid: string;
  updatedAt?: unknown;
  driveFolderId?: string;
  driveFolderUrl?: string;
}

export interface AgentIdea {
  id: string;
  authorId: string;
  authorName: string;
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
  isPublic: boolean;
  status: IdeaStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AgentSubmission {
  id: string;
  authorId: string;
  ideaId: string;
  candidateName: string;
  candidateEmail?: string;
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
  showcaseSlug: string;
  targetAudience: string;
  marketDifferentiators: string;
  aiAuditStatus: AuditStatus;
  aiFeedbackSummary: string;
  aiIssues: string[];
  aiStrengths: string[];
  aiMarketFitNote: string;
  status: SubmissionStatus;
  rank: number;
  adminNotes: string;
  certificateId: string;
  isShowcased: boolean;
  lastMailedAt: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface MailDispatch {
  id: string;
  submissionId: string;
  recipientEmail: string;
  candidateName: string;
  projectTitle: string;
  rank: number;
  subject: string;
  bodyPreview: string;
  deliveryMethod: "smtp" | "mailto_client";
  sentByUid: string;
  createdAt?: unknown;
}

export interface StoredZipMeta {
  serverZipId: string;
  fileName: string;
  authorId: string;
  authorName: string;
  sizeBytes: number;
  driveFileId: string;
  driveFileUrl: string;
  driveSubfolderId?: string;
  driveSubfolderName?: string;
  driveSubfolderUrl?: string;
  zipUploadStatus: "uploaded_to_drive" | "staged_for_drive";
  filesList: string[];
  createdAt: string;
}

export interface ZipUploadResponse {
  serverZipId: string;
  zipFileName: string;
  sizeBytes: number;
  filesList?: string[];
  driveFileId: string;
  driveFileUrl: string;
  driveSubfolderId?: string;
  driveSubfolderName?: string;
  driveSubfolderUrl?: string;
  zipUploadStatus: "uploaded_to_drive" | "staged_for_drive";
  driveFolderUrl: string;
  message: string;
}

export interface IdeaValidationResponse {
  meetsStandard: boolean;
  targetComplexityLevel: ComplexityLevel;
  evaluatedComplexity: string;
  verdictSummary: string;
  suggestions: string[];
}

export interface SubmissionAuditResponse {
  auditStatus: "verified" | "needs_revision" | "critical_issues";
  summary: string;
  issuesFound: string[];
  strengths: string[];
  marketFitAnalysis: string;
  certificateEligible: boolean;
  repoMeta?: {
    accessible: boolean;
    filesInspected: string[];
    fetchError: string | null;
  };
}

export interface PortfolioAnalysisResponse {
  themesSummary: string;
  audienceSegments: string[];
  differentiatorPatterns: string[];
  strategicRecommendations: string[];
}

export interface CareerProfile {
  uid: string;
  displayName: string;
  headline: string;
  location: string;
  availability: "open_to_work" | "freelance" | "cofounder" | "not_looking";
  skills: string[];
  bio: string;
  linkedinUrl: string;
  githubProfileUrl: string;
  phone?: string;
  email?: string;
  hasResume?: boolean;
  resumeFileName?: string;
  resumeSizeBytes?: number;
  resumeUploadedAt?: string;
  contactUnlocked: boolean;
  ideas: AgentIdea[];
  submissions: AgentSubmission[];
  updatedAt?: string;
}

export interface CompanyHrMember {
  id: string;
  companyId: string;
  name: string;
  email: string;
  roleTitle: string;
  createdAt: string;
}

export interface CompanyAccount {
  id: string;
  companyName: string;
  contactName: string;
  email: string;
  website: string;
  industry: string;
  companySize: string;
  hrPerson?: {
    id: string;
    name: string;
    email: string;
    roleTitle: string;
  };
  createdAt: string;
}

export interface JobOpening {
  id: string;
  companyId: string;
  companyName: string;
  createdByHrName: string;
  createdByHrEmail: string;
  title: string;
  department: string;
  location: string;
  employmentType: "full_time" | "contract" | "internship" | "cofounder";
  description: string;
  requiredSkills: string[];
  minProjectsCount: number;
  requireCertifiedProject: boolean;
  requireResume: boolean;
  status: "open" | "closed";
  qualifiedCount?: number;
  applicantCount?: number;
  alreadyApplied?: boolean;
  applicationStatus?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CandidateQualificationMatch {
  profile: CareerProfile;
  qualified: boolean;
  matchedSkills: string[];
  missingSkills: string[];
  meetsProjectCount: boolean;
  meetsCertifiedCheck: boolean;
  meetsResumeCheck: boolean;
  hasApplied: boolean;
}

export interface JobApplication {
  id: string;
  jobId: string;
  jobTitle: string;
  companyId: string;
  companyName: string;
  candidateUid: string;
  candidateName: string;
  candidateEmail?: string;
  interestNote: string;
  featuredIdeaIds: string[];
  featuredSubmissionIds: string[];
  status: "expressed_interest" | "shortlisted" | "interviewing" | "reviewed";
  candidateProfile?: CareerProfile;
  createdAt: string;
  updatedAt: string;
}

export type ReferralStatus =
  | "submitted"
  | "under_review"
  | "shortlisted"
  | "interviewing"
  | "hired"
  | "rejected";

export interface ReferralStatusHistoryItem {
  status: ReferralStatus;
  note: string;
  updatedBy: string;
  companyName?: string;
  updatedAt: string;
}

export interface CandidateReferral {
  id: string;
  referrerUid: string;
  referrerName: string;
  referrerEmail: string;
  friendName: string;
  friendEmail: string;
  friendPhone: string;
  friendLinkedinUrl: string;
  skills: string[];
  relationshipNote: string;
  jobId: string;
  jobTitle: string;
  companyId: string;
  companyName: string;
  hasResume: boolean;
  resumeFileName?: string;
  resumeSizeBytes?: number;
  status: ReferralStatus;
  hrNotes: string;
  reviewedByHrName?: string;
  reviewedByCompanyName?: string;
  statusHistory: ReferralStatusHistoryItem[];
  createdAt: string;
  updatedAt: string;
}

export interface CompanyInquiry {
  id: string;
  companyId: string;
  companyName: string;
  companyContactName: string;
  companyEmail: string;
  candidateUid: string;
  candidateName: string;
  candidateEmail?: string;
  projectTitle: string;
  roleTitle: string;
  message: string;
  deliveryMethod: "smtp" | "portal_inbox";
  mailtoUrl?: string;
  createdAt: string;
}

export const TARGET_DRIVE_FOLDER_ID = "1eqX1WBncqIyonPLZxNj-xxiWhK8rC-EC";
export const TARGET_DRIVE_FOLDER_URL =
  "https://drive.google.com/drive/folders/1eqX1WBncqIyonPLZxNj-xxiWhK8rC-EC?usp=sharing";

// Validation boundaries synced verbatim with firebase-blueprint.json & firestore.rules
export const VALIDATION_LIMITS = {
  ID_MAX: 128,
  ID_PATTERN: /^[a-zA-Z0-9_-]+$/,
  DISPLAY_NAME_MAX: 120,
  BIO_MAX: 500,
  IDEA_TITLE_MIN: 3,
  IDEA_TITLE_MAX: 160,
  CATEGORY_MAX: 80,
  PROBLEM_MAX: 2500,
  ARCHITECTURE_MAX: 3000,
  AUDIENCE_MAX: 1000,
  DIFFERENTIATORS_MAX: 1500,
  SUBMISSION_TITLE_MIN: 3,
  SUBMISSION_TITLE_MAX: 160,
  DESCRIPTION_MAX: 4000,
  TECH_STACK_MAX_ITEMS: 15,
  GITHUB_URL_MAX: 500,
  GITHUB_PATTERN: /^https:\/\/github\.com\/[a-zA-Z0-9_.-]+\/[a-zA-Z0-9_.-]+(\/.*)?$/,
  CODE_SNIPPET_MAX: 20000,
  URL_MAX: 500,
  ZIP_NAME_MAX: 200,
  DRIVE_ID_MAX: 160,
  HOSTED_PLATFORM_MAX: 160,
  SLUG_MAX: 140,
  SLUG_PATTERN: /^[a-zA-Z0-9_-]+$/,
  AI_FEEDBACK_MAX: 4000,
  AI_ISSUES_MAX_ITEMS: 20,
  AI_STRENGTHS_MAX_ITEMS: 15,
  AI_MARKET_FIT_MAX: 2000,
  ADMIN_NOTES_MAX: 2000,
  CERTIFICATE_ID_MAX: 120,
} as const;
