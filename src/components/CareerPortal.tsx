import React, { useEffect, useMemo, useState } from "react";
import { User } from "firebase/auth";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Briefcase,
  Building2,
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  FileText,
  Filter,
  Inbox,
  Lock,
  LogOut,
  Mail,
  MapPin,
  Plus,
  Search,
  Send,
  Share2,
  ShieldCheck,
  Trash2,
  Upload,
  UserCheck,
  UserPlus,
  Users,
} from "lucide-react";
import {
  CandidateReferral,
  CareerProfile,
  CompanyAccount,
  CompanyInquiry,
  JobApplication,
  JobOpening,
  ReferralStatus,
} from "../types";
import {
  addCompanyHrMember,
  applyForJobOpening,
  CompanyDashboardPayload,
  contactCandidateAsCompany,
  createCompanyJobOpening,
  createFriendReferral,
  downloadCandidateResume,
  downloadReferralResume,
  fetchCareerProfiles,
  fetchCompanyDashboard,
  fetchCompanySentInquiries,
  fetchMyCareerProfile,
  fetchMyCompanyInquiries,
  fetchMyJobApplications,
  fetchMyReferrals,
  fetchPublicJobs,
  loginCompanyAccount,
  registerCompanyAccount,
  removeCompanyHrMember,
  saveMyCareerProfile,
  shareJobViaEmail,
  toggleCompanyJobStatus,
  updateCompanyReferralStatus,
  updateJobApplicationStatus,
  uploadCandidateResume,
  uploadCandidateResumeAsCompany,
  uploadFriendReferralResume,
} from "../services/portalService";

interface CareerPortalProps {
  user: User | null;
  selectedCandidateUid: string | null;
  companyToken: string | null;
  companyAccount: CompanyAccount | null;
  onSelectCandidate: (uid: string | null) => void;
  onCompanyAuthenticated: (token: string, company: CompanyAccount) => void;
  onCompanyLogout: () => void;
  onSignInCandidate: () => Promise<void>;
  onOpenShowcaseProject: (slugOrId: string) => void;
}

const AVAILABILITY_LABELS: Record<CareerProfile["availability"], string> = {
  open_to_work: "Open to Full-Time Roles",
  freelance: "Available for Consulting / Contracts",
  cofounder: "Open to Founding / Product Partnerships",
  not_looking: "Showcasing Work Only",
};

const EMPLOYMENT_LABELS: Record<JobOpening["employmentType"], string> = {
  full_time: "Full-Time",
  contract: "Contract / Advisory",
  internship: "Internship / Fellowship",
  cofounder: "Co-Founder / Founding Engineer",
};

const APPLICATION_STATUS_LABELS: Record<JobApplication["status"], string> = {
  expressed_interest: "Expressed Interest",
  reviewed: "Reviewed",
  shortlisted: "Shortlisted",
  interviewing: "Interviewing",
};

const REFERRAL_STATUS_LABELS: Record<ReferralStatus, string> = {
  submitted: "Submitted",
  under_review: "Under HR Review",
  shortlisted: "Shortlisted",
  interviewing: "Interviewing",
  hired: "Hired",
  rejected: "Rejected",
};

const REFERRAL_STATUS_TEXT_CLASS: Record<ReferralStatus, string> = {
  submitted: "text-[#4A505C]",
  under_review: "text-[#1D4ED8]",
  shortlisted: "text-[#15803D]",
  interviewing: "text-[#B45309]",
  hired: "text-[#15803D] font-semibold",
  rejected: "text-[#B91C1C]",
};

const REFERRAL_STAGE_ORDER: ReferralStatus[] = [
  "submitted",
  "under_review",
  "shortlisted",
  "interviewing",
  "hired",
];

function formatBytes(bytes?: number): string {
  if (!bytes || bytes <= 0) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export const CareerPortal: React.FC<CareerPortalProps> = ({
  user,
  selectedCandidateUid,
  companyToken,
  companyAccount,
  onSelectCandidate,
  onCompanyAuthenticated,
  onCompanyLogout,
  onSignInCandidate,
  onOpenShowcaseProject,
}) => {
  const initialJobParam =
    typeof window !== "undefined" ? new URLSearchParams(window.location.search).get("job") : null;
  const [sharedJobParamId, setSharedJobParamId] = useState<string | null>(initialJobParam);
  const [activeHubTab, setActiveHubTab] = useState<
    "talent" | "jobs" | "referrals" | "hr_dashboard"
  >(initialJobParam ? "jobs" : "talent");

  // Directory & Filtering state
  const [profiles, setProfiles] = useState<CareerProfile[]>([]);
  const [contactUnlocked, setContactUnlocked] = useState(false);
  const [loadingProfiles, setLoadingProfiles] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [skillFilter, setSkillFilter] = useState("");
  const [locationFilter, setLocationFilter] = useState("");
  const [availabilityFilter, setAvailabilityFilter] = useState<string>("all");
  const [resumeOnlyFilter, setResumeOnlyFilter] = useState(false);
  const [certifiedOnlyFilter, setCertifiedOnlyFilter] = useState(false);
  const [matchJobIdFilter, setMatchJobIdFilter] = useState("");
  const [downloadingResumeUid, setDownloadingResumeUid] = useState<string | null>(null);
  const [resumeActionError, setResumeActionError] = useState("");

  // Company Auth modal/drawer state
  const [showCompanyAuth, setShowCompanyAuth] = useState(false);
  const [companyAuthMode, setCompanyAuthMode] = useState<"register" | "login">("register");
  const [cmpName, setCmpName] = useState("");
  const [cmpContactName, setCmpContactName] = useState("");
  const [cmpEmail, setCmpEmail] = useState("");
  const [cmpPassword, setCmpPassword] = useState("");
  const [cmpWebsite, setCmpWebsite] = useState("");
  const [cmpIndustry, setCmpIndustry] = useState("");
  const [cmpSize, setCmpSize] = useState("11-50");
  const [cmpAuthError, setCmpAuthError] = useState("");
  const [cmpAuthLoading, setCmpAuthLoading] = useState(false);

  // Company Contact Candidate state
  const [contactRoleTitle, setContactRoleTitle] = useState("");
  const [contactProjectTitle, setContactProjectTitle] = useState("");
  const [contactMessage, setContactMessage] = useState("");
  const [sendingContact, setSendingContact] = useState(false);
  const [contactFeedback, setContactFeedback] = useState<{
    type: "ok" | "err";
    text: string;
    mailtoUrl?: string;
  } | null>(null);
  const [sentCompanyInquiries, setSentCompanyInquiries] = useState<CompanyInquiry[]>([]);

  // Candidate Career Profile Editor, Resume Upload & Inbox/Applications
  const [showCandidateEditor, setShowCandidateEditor] = useState(false);
  const [candDisplayName, setCandDisplayName] = useState("");
  const [candHeadline, setCandHeadline] = useState("");
  const [candLocation, setCandLocation] = useState("");
  const [candAvailability, setCandAvailability] =
    useState<CareerProfile["availability"]>("open_to_work");
  const [candSkillsText, setCandSkillsText] = useState("");
  const [candBio, setCandBio] = useState("");
  const [candLinkedin, setCandLinkedin] = useState("");
  const [candGithub, setCandGithub] = useState("");
  const [candPhone, setCandPhone] = useState("");
  const [candEmail, setCandEmail] = useState("");
  const [candResumeName, setCandResumeName] = useState("");
  const [candResumeSize, setCandResumeSize] = useState<number | undefined>(undefined);
  const [candResumeUploadedAt, setCandResumeUploadedAt] = useState("");
  const [uploadingResume, setUploadingResume] = useState(false);
  const [resumeUploadMsg, setResumeUploadMsg] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileSaveMsg, setProfileSaveMsg] = useState("");
  const [myCareerIdeas, setMyCareerIdeas] = useState<CareerProfile["ideas"]>([]);
  const [myCareerSubmissions, setMyCareerSubmissions] = useState<CareerProfile["submissions"]>([]);
  const [candidateInbox, setCandidateInbox] = useState<CompanyInquiry[]>([]);
  const [myApplications, setMyApplications] = useState<JobApplication[]>([]);

  // Public Job Board & Candidate Interest Application
  const [jobsList, setJobsList] = useState<JobOpening[]>([]);
  const [loadingJobs, setLoadingJobs] = useState(false);
  const [jobSearchQ, setJobSearchQ] = useState("");
  const [jobLocationQ, setJobLocationQ] = useState("");
  const [jobTypeFilter, setJobTypeFilter] = useState("all");
  const [applyingJob, setApplyingJob] = useState<JobOpening | null>(null);
  const [interestNote, setInterestNote] = useState("");
  const [selectedIdeaIds, setSelectedIdeaIds] = useState<string[]>([]);
  const [selectedSubIds, setSelectedSubIds] = useState<string[]>([]);
  const [submittingApplication, setSubmittingApplication] = useState(false);
  const [jobApplyFeedback, setJobApplyFeedback] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  // Company HR Dashboard state
  const [hrSubTab, setHrSubTab] = useState<"openings" | "applications" | "referrals" | "team">(
    "openings"
  );
  const [dashboard, setDashboard] = useState<CompanyDashboardPayload | null>(null);
  const [loadingDashboard, setLoadingDashboard] = useState(false);
  const [hrJobSearchQ, setHrJobSearchQ] = useState("");
  const [customJdText, setCustomJdText] = useState("");
  const [customJdSkills, setCustomJdSkills] = useState("");
  const [expandedJobId, setExpandedJobId] = useState<string | null>(null);

  // Create Job Opening Form
  const [showCreateJobForm, setShowCreateJobForm] = useState(false);
  const [newJobTitle, setNewJobTitle] = useState("");
  const [newJobDept, setNewJobDept] = useState("AI Agents & Systems");
  const [newJobLocation, setNewJobLocation] = useState("Bengaluru / Remote");
  const [newJobType, setNewJobType] = useState<JobOpening["employmentType"]>("full_time");
  const [newJobDesc, setNewJobDesc] = useState("");
  const [newJobSkills, setNewJobSkills] = useState("");
  const [newJobMinProjects, setNewJobMinProjects] = useState(0);
  const [newJobRequireCertified, setNewJobRequireCertified] = useState(false);
  const [newJobRequireResume, setNewJobRequireResume] = useState(false);
  const [creatingJob, setCreatingJob] = useState(false);
  const [hrActionFeedback, setHrActionFeedback] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  // Add HR Team Member Form
  const [hrName, setHrName] = useState("");
  const [hrEmail, setHrEmail] = useState("");
  const [hrRoleTitle, setHrRoleTitle] = useState("Technical Recruiter");
  const [hrPassword, setHrPassword] = useState("");
  const [addingHr, setAddingHr] = useState(false);

  // Friend Referrals & Reference Progress Tracking state
  const [myReferrals, setMyReferrals] = useState<CandidateReferral[]>([]);
  const [friendName, setFriendName] = useState("");
  const [friendEmail, setFriendEmail] = useState("");
  const [friendPhone, setFriendPhone] = useState("");
  const [friendLinkedin, setFriendLinkedin] = useState("");
  const [friendSkillsText, setFriendSkillsText] = useState("");
  const [friendNote, setFriendNote] = useState("");
  const [friendJobId, setFriendJobId] = useState("");
  const [stagedResumeId, setStagedResumeId] = useState("");
  const [stagedResumeName, setStagedResumeName] = useState("");
  const [stagedResumeSize, setStagedResumeSize] = useState<number | undefined>(undefined);
  const [uploadingFriendResume, setUploadingFriendResume] = useState(false);
  const [submittingReferral, setSubmittingReferral] = useState(false);
  const [referralFeedback, setReferralFeedback] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);
  const [downloadingReferralId, setDownloadingReferralId] = useState<string | null>(null);
  const [expandedHistoryRefId, setExpandedHistoryRefId] = useState<string | null>(null);

  // Company HR Referral Review drafts
  const [referralStatusFilter, setReferralStatusFilter] = useState<string>("all");
  const [referralNoteDrafts, setReferralNoteDrafts] = useState<Record<string, string>>({});
  const [referralStatusDrafts, setReferralStatusDrafts] = useState<Record<string, ReferralStatus>>(
    {}
  );
  const [updatingReferralId, setUpdatingReferralId] = useState<string | null>(null);

  // HR Job Sharing & Candidate Resume Upload + Email state
  const [sharingJobId, setSharingJobId] = useState<string | null>(null);
  const [copiedJobLinkId, setCopiedJobLinkId] = useState<string | null>(null);
  const [copiedJobPostId, setCopiedJobPostId] = useState<string | null>(null);
  const [shareTargetUid, setShareTargetUid] = useState<string>("");
  const [shareRecipientEmail, setShareRecipientEmail] = useState<string>("");
  const [shareRecipientName, setShareRecipientName] = useState<string>("");
  const [sharePersonalNote, setSharePersonalNote] = useState<string>("");
  const [shareAttachResume, setShareAttachResume] = useState<boolean>(false);
  const [uploadingShareResume, setUploadingShareResume] = useState<boolean>(false);
  const [sendingShareEmail, setSendingShareEmail] = useState<boolean>(false);
  const [shareEmailFeedback, setShareEmailFeedback] = useState<{
    type: "ok" | "err";
    text: string;
    mailtoUrl?: string;
  } | null>(null);

  const [uploadingCandidateResumeAsHr, setUploadingCandidateResumeAsHr] = useState(false);
  const [hrCandidateResumeFeedback, setHrCandidateResumeFeedback] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);
  const [attachResumeOnContact, setAttachResumeOnContact] = useState(true);

  const loadDirectory = async (token?: string | null) => {
    setLoadingProfiles(true);
    try {
      const res = await fetchCareerProfiles(token);
      setProfiles(res.profiles);
      setContactUnlocked(res.contactUnlocked);
    } catch {
      setProfiles([]);
    } finally {
      setLoadingProfiles(false);
    }
  };

  const loadJobsBoard = async () => {
    setLoadingJobs(true);
    try {
      const list = await fetchPublicJobs({
        q: jobSearchQ,
        location: jobLocationQ,
        type: jobTypeFilter,
      });
      setJobsList(list);
    } catch {
      setJobsList([]);
    } finally {
      setLoadingJobs(false);
    }
  };

  const loadHrDashboard = async (
    token: string,
    opts?: { q?: string; customJd?: string; customSkills?: string }
  ) => {
    setLoadingDashboard(true);
    try {
      const payload = await fetchCompanyDashboard(token, opts);
      setDashboard(payload);
    } catch {
      setDashboard(null);
    } finally {
      setLoadingDashboard(false);
    }
  };

  useEffect(() => {
    void loadDirectory(companyToken);
    if (companyToken) {
      void fetchCompanySentInquiries(companyToken)
        .then(setSentCompanyInquiries)
        .catch(() => setSentCompanyInquiries([]));
      void loadHrDashboard(companyToken, {
        q: hrJobSearchQ,
        customJd: customJdText,
        customSkills: customJdSkills,
      });
    } else {
      setSentCompanyInquiries([]);
      setDashboard(null);
      if (activeHubTab === "hr_dashboard") {
        setActiveHubTab("talent");
      }
    }
  }, [companyToken]);

  useEffect(() => {
    void loadJobsBoard();
  }, [user]);

  useEffect(() => {
    if (user) {
      void fetchMyCareerProfile()
        .then((p) => {
          setCandDisplayName(p.displayName || user.displayName || "");
          setCandHeadline(p.headline || "");
          setCandLocation(p.location || "");
          setCandAvailability(p.availability || "open_to_work");
          setCandSkillsText((p.skills || []).join(", "));
          setCandBio(p.bio || "");
          setCandLinkedin(p.linkedinUrl || "");
          setCandGithub(p.githubProfileUrl || "");
          setCandPhone(p.phone || "");
          setCandEmail(p.email || user.email || "");
          setCandResumeName(p.resumeFileName || "");
          setCandResumeSize(p.resumeSizeBytes);
          setCandResumeUploadedAt(p.resumeUploadedAt || "");
          setMyCareerIdeas(p.ideas || []);
          setMyCareerSubmissions(p.submissions || []);
        })
        .catch(() => {
          // ignore
        });
      void fetchMyCompanyInquiries()
        .then(setCandidateInbox)
        .catch(() => setCandidateInbox([]));
      void fetchMyJobApplications()
        .then(setMyApplications)
        .catch(() => setMyApplications([]));
      void fetchMyReferrals()
        .then(setMyReferrals)
        .catch(() => setMyReferrals([]));
    } else {
      setCandidateInbox([]);
      setMyApplications([]);
      setMyReferrals([]);
      setMyCareerIdeas([]);
      setMyCareerSubmissions([]);
    }
  }, [user]);

  const selectedProfile = useMemo(() => {
    if (!selectedCandidateUid) return null;
    const fromDirectory = profiles.find((p) => p.uid === selectedCandidateUid);
    if (fromDirectory) return fromDirectory;
    const fromApps = dashboard?.applications.find(
      (a) => a.candidateUid === selectedCandidateUid
    )?.candidateProfile;
    return fromApps || null;
  }, [profiles, selectedCandidateUid, dashboard]);

  const selectedCandidateApplications = useMemo(() => {
    if (!selectedProfile || !dashboard?.applications) return [];
    return dashboard.applications.filter((a) => a.candidateUid === selectedProfile.uid);
  }, [selectedProfile, dashboard]);

  const selectedMatchJob = useMemo(() => {
    if (!matchJobIdFilter || !dashboard?.jobs) return null;
    return dashboard.jobs.find((j) => j.id === matchJobIdFilter) || null;
  }, [matchJobIdFilter, dashboard]);

  const filteredProfiles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const reqSkills = skillFilter
      .split(",")
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);
    const locQ = locationFilter.trim().toLowerCase();

    return profiles.filter((p) => {
      if (availabilityFilter !== "all" && p.availability !== availabilityFilter) {
        return false;
      }
      if (resumeOnlyFilter && !p.hasResume) {
        return false;
      }
      if (certifiedOnlyFilter && !p.submissions.some((s) => s.status === "certified")) {
        return false;
      }
      if (locQ && !p.location.toLowerCase().includes(locQ)) {
        return false;
      }
      if (selectedMatchJob) {
        const match = selectedMatchJob.matchedCandidates.find((m) => m.profile.uid === p.uid);
        if (!match) return false;
      }
      const corpus = [
        p.displayName,
        p.headline,
        p.bio,
        p.location,
        ...p.skills,
        ...p.ideas.flatMap((i) => [i.title, i.category, i.problemStatement, i.agentArchitecture]),
        ...p.submissions.flatMap((s) => [s.projectTitle, s.description, ...s.techStack]),
      ]
        .join(" ")
        .toLowerCase();

      if (reqSkills.length > 0 && !reqSkills.every((sk) => corpus.includes(sk))) {
        return false;
      }
      if (q && !corpus.includes(q)) {
        return false;
      }
      return true;
    });
  }, [
    profiles,
    searchQuery,
    skillFilter,
    locationFilter,
    availabilityFilter,
    resumeOnlyFilter,
    certifiedOnlyFilter,
    selectedMatchJob,
  ]);

  const handleCompanyAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setCmpAuthError("");
    setCmpAuthLoading(true);
    try {
      if (companyAuthMode === "register") {
        const res = await registerCompanyAccount({
          companyName: cmpName.trim(),
          contactName: cmpContactName.trim(),
          email: cmpEmail.trim(),
          password: cmpPassword,
          website: cmpWebsite.trim(),
          industry: cmpIndustry.trim(),
          companySize: cmpSize,
        });
        setCmpPassword("");
        setShowCompanyAuth(false);
        onCompanyAuthenticated(res.token, res.company);
        setActiveHubTab("hr_dashboard");
      } else {
        const res = await loginCompanyAccount(cmpEmail.trim(), cmpPassword);
        setCmpPassword("");
        setShowCompanyAuth(false);
        onCompanyAuthenticated(res.token, res.company);
        setActiveHubTab("hr_dashboard");
      }
    } catch (err) {
      setCmpAuthError(err instanceof Error ? err.message : "Authentication failed.");
    } finally {
      setCmpAuthLoading(false);
    }
  };

  const handleResumeFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingResume(true);
    setResumeUploadMsg("");
    setProfileSaveMsg("");
    try {
      const res = await uploadCandidateResume(file);
      setCandResumeName(res.resumeFileName);
      setCandResumeSize(res.resumeSizeBytes);
      setCandResumeUploadedAt(res.resumeUploadedAt);
      setResumeUploadMsg(res.message);
      await loadDirectory(companyToken);
    } catch (err) {
      setResumeUploadMsg(err instanceof Error ? err.message : "Could not upload resume.");
    } finally {
      setUploadingResume(false);
      e.target.value = "";
    }
  };

  const handleDownloadResume = async (uid: string, fileName?: string) => {
    setDownloadingResumeUid(uid);
    setResumeActionError("");
    try {
      await downloadCandidateResume(uid, fileName || "candidate_resume.pdf", companyToken);
    } catch (err) {
      setResumeActionError(err instanceof Error ? err.message : "Could not download resume.");
    } finally {
      setDownloadingResumeUid(null);
    }
  };

  const handleSaveCandidateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    setProfileSaveMsg("");
    try {
      await saveMyCareerProfile({
        displayName: candDisplayName,
        headline: candHeadline,
        location: candLocation,
        availability: candAvailability,
        skills: candSkillsText
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        bio: candBio,
        linkedinUrl: candLinkedin,
        githubProfileUrl: candGithub,
        phone: candPhone,
        email: candEmail,
      });
      setProfileSaveMsg("Career portfolio profile updated.");
      await loadDirectory(companyToken);
    } catch (err) {
      setProfileSaveMsg(err instanceof Error ? err.message : "Could not save career profile.");
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSendCompanyContact = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!companyToken || !selectedProfile) return;
    setSendingContact(true);
    setContactFeedback(null);
    try {
      const res = await contactCandidateAsCompany(companyToken, {
        candidateUid: selectedProfile.uid,
        projectTitle:
          contactProjectTitle ||
          selectedProfile.submissions[0]?.projectTitle ||
          selectedProfile.ideas[0]?.title ||
          "",
        roleTitle: contactRoleTitle || "AI Engineer / Product Builder",
        message: contactMessage,
        attachResume: attachResumeOnContact && selectedProfile.hasResume,
      });
      setContactFeedback({
        type: "ok",
        text: res.message,
        mailtoUrl: res.inquiry.mailtoUrl,
      });
      setContactMessage("");
      const updatedInq = await fetchCompanySentInquiries(companyToken);
      setSentCompanyInquiries(updatedInq);
    } catch (err) {
      setContactFeedback({
        type: "err",
        text: err instanceof Error ? err.message : "Failed to send outreach message.",
      });
    } finally {
      setSendingContact(false);
    }
  };

  const handleHrUploadCandidateResume = async (
    targetUid: string,
    file: File,
    source: "profile" | "share"
  ) => {
    if (!companyToken || !targetUid) return;
    if (source === "profile") {
      setUploadingCandidateResumeAsHr(true);
      setHrCandidateResumeFeedback(null);
    } else {
      setUploadingShareResume(true);
      setShareEmailFeedback(null);
    }
    try {
      const res = await uploadCandidateResumeAsCompany(companyToken, targetUid, file);
      await loadDirectory(companyToken);
      await loadHrDashboard(companyToken, {
        q: hrJobSearchQ,
        customJd: customJdText,
        customSkills: customJdSkills,
      });
      if (source === "profile") {
        setHrCandidateResumeFeedback({ type: "ok", text: res.message });
        setAttachResumeOnContact(true);
      } else {
        setShareAttachResume(true);
        setShareEmailFeedback({ type: "ok", text: res.message });
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Could not upload candidate resume.";
      if (source === "profile") {
        setHrCandidateResumeFeedback({ type: "err", text: msg });
      } else {
        setShareEmailFeedback({ type: "err", text: msg });
      }
    } finally {
      if (source === "profile") {
        setUploadingCandidateResumeAsHr(false);
      } else {
        setUploadingShareResume(false);
      }
    }
  };

  const handleCreateJobSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!companyToken) return;
    setCreatingJob(true);
    setHrActionFeedback(null);
    try {
      await createCompanyJobOpening(companyToken, {
        title: newJobTitle.trim(),
        department: newJobDept.trim(),
        location: newJobLocation.trim(),
        employmentType: newJobType,
        description: newJobDesc.trim(),
        requiredSkills: newJobSkills
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        minProjectsCount: newJobMinProjects,
        requireCertifiedProject: newJobRequireCertified,
        requireResume: newJobRequireResume,
      });
      setNewJobTitle("");
      setNewJobDesc("");
      setNewJobSkills("");
      setNewJobMinProjects(0);
      setNewJobRequireCertified(false);
      setNewJobRequireResume(false);
      setShowCreateJobForm(false);
      setHrActionFeedback({
        type: "ok",
        text: "Job opening created and candidate qualification count calculated.",
      });
      await loadHrDashboard(companyToken, {
        q: hrJobSearchQ,
        customJd: customJdText,
        customSkills: customJdSkills,
      });
      await loadJobsBoard();
    } catch (err) {
      setHrActionFeedback({
        type: "err",
        text: err instanceof Error ? err.message : "Could not create job opening.",
      });
    } finally {
      setCreatingJob(false);
    }
  };

  const handleAddHrMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!companyToken) return;
    setAddingHr(true);
    setHrActionFeedback(null);
    try {
      const added = await addCompanyHrMember(companyToken, {
        name: hrName.trim(),
        email: hrEmail.trim(),
        roleTitle: hrRoleTitle.trim(),
        password: hrPassword,
      });
      setHrName("");
      setHrEmail("");
      setHrPassword("");
      setHrActionFeedback({
        type: "ok",
        text: `Added ${added.name} (${added.email}) to your company HR team. They can now sign in with Company Login to view candidate profiles, resumes, and openings.`,
      });
      await loadHrDashboard(companyToken, {
        q: hrJobSearchQ,
        customJd: customJdText,
        customSkills: customJdSkills,
      });
    } catch (err) {
      setHrActionFeedback({
        type: "err",
        text: err instanceof Error ? err.message : "Failed to add HR person.",
      });
    } finally {
      setAddingHr(false);
    }
  };

  const handleRemoveHrMember = async (hrId: string) => {
    if (!companyToken) return;
    setHrActionFeedback(null);
    try {
      await removeCompanyHrMember(companyToken, hrId);
      await loadHrDashboard(companyToken, {
        q: hrJobSearchQ,
        customJd: customJdText,
        customSkills: customJdSkills,
      });
    } catch (err) {
      setHrActionFeedback({
        type: "err",
        text: err instanceof Error ? err.message : "Failed to remove HR person.",
      });
    }
  };

  const handleToggleJobStatus = async (job: JobOpening) => {
    if (!companyToken) return;
    const next = job.status === "open" ? "closed" : "open";
    try {
      await toggleCompanyJobStatus(companyToken, job.id, next);
      await loadHrDashboard(companyToken, {
        q: hrJobSearchQ,
        customJd: customJdText,
        customSkills: customJdSkills,
      });
      await loadJobsBoard();
    } catch {
      // ignore
    }
  };

  const handleApplicationStatusChange = async (appId: string, status: JobApplication["status"]) => {
    if (!companyToken) return;
    try {
      await updateJobApplicationStatus(companyToken, appId, status);
      await loadHrDashboard(companyToken, {
        q: hrJobSearchQ,
        customJd: customJdText,
        customSkills: customJdSkills,
      });
    } catch {
      // ignore
    }
  };

  const getJobShareUrl = (jobId: string): string => {
    if (typeof window !== "undefined") {
      return `${window.location.origin}/career?job=${encodeURIComponent(jobId)}`;
    }
    return `/career?job=${encodeURIComponent(jobId)}`;
  };

  const handleCopyJobLink = async (job: JobOpening) => {
    try {
      await navigator.clipboard.writeText(getJobShareUrl(job.id));
      setCopiedJobLinkId(job.id);
      setTimeout(() => setCopiedJobLinkId((prev) => (prev === job.id ? null : prev)), 2200);
    } catch {
      // ignore clipboard restrictions
    }
  };

  const handleCopyJobPost = async (job: JobOpening) => {
    const shareUrl = getJobShareUrl(job.id);
    const summary = [
      `${job.companyName} is hiring: ${job.title}`,
      `Department: ${job.department} | Type: ${EMPLOYMENT_LABELS[job.employmentType]} | Location: ${job.location}`,
      `Hiring HR: ${job.createdByHrName}`,
      job.requiredSkills.length > 0 ? `Skills: ${job.requiredSkills.join(", ")}` : "",
      job.description,
      `Apply or refer a friend: ${shareUrl}`,
    ]
      .filter(Boolean)
      .join("\n");
    try {
      await navigator.clipboard.writeText(summary);
      setCopiedJobPostId(job.id);
      setTimeout(() => setCopiedJobPostId((prev) => (prev === job.id ? null : prev)), 2200);
    } catch {
      // ignore clipboard restrictions
    }
  };

  const handleToggleShareDrawer = (job: JobOpening) => {
    if (sharingJobId === job.id) {
      setSharingJobId(null);
      return;
    }
    setSharingJobId(job.id);
    setShareTargetUid("");
    setShareRecipientEmail("");
    setShareRecipientName("");
    setSharePersonalNote("");
    setShareAttachResume(false);
    setShareEmailFeedback(null);
  };

  const handleSelectShareCandidate = (uid: string) => {
    setShareTargetUid(uid);
    const match = profiles.find((p) => p.uid === uid);
    if (match) {
      setShareRecipientEmail(match.email || "");
      setShareRecipientName(match.displayName || "");
      setShareAttachResume(Boolean(match.hasResume));
    } else {
      setShareAttachResume(false);
    }
  };

  const handleSendShareJobEmail = async (e: React.FormEvent, job: JobOpening) => {
    e.preventDefault();
    if (!companyToken) return;
    setSendingShareEmail(true);
    setShareEmailFeedback(null);
    try {
      const res = await shareJobViaEmail(companyToken, job.id, {
        candidateUid: shareTargetUid || undefined,
        recipientEmail: shareRecipientEmail.trim(),
        recipientName: shareRecipientName.trim(),
        personalNote: sharePersonalNote.trim(),
        shareUrl: getJobShareUrl(job.id),
        attachCandidateResume: shareAttachResume,
      });
      setShareEmailFeedback({
        type: "ok",
        text: res.message,
        mailtoUrl: res.mailtoUrl,
      });
      setSharePersonalNote("");
      const updatedInq = await fetchCompanySentInquiries(companyToken);
      setSentCompanyInquiries(updatedInq);
    } catch (err) {
      setShareEmailFeedback({
        type: "err",
        text: err instanceof Error ? err.message : "Could not share job by email.",
      });
    } finally {
      setSendingShareEmail(false);
    }
  };

  const handleOpenApplyModal = async (job: JobOpening) => {
    if (!user) {
      await onSignInCandidate();
      return;
    }
    setApplyingJob(job);
    setInterestNote("");
    setSelectedIdeaIds(myCareerIdeas.slice(0, 2).map((i) => i.id));
    setSelectedSubIds(myCareerSubmissions.slice(0, 2).map((s) => s.id));
    setJobApplyFeedback(null);
  };

  const handleSubmitJobApplication = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!applyingJob) return;
    setSubmittingApplication(true);
    setJobApplyFeedback(null);
    try {
      const res = await applyForJobOpening(applyingJob.id, {
        interestNote,
        featuredIdeaIds: selectedIdeaIds,
        featuredSubmissionIds: selectedSubIds,
      });
      setJobApplyFeedback({ type: "ok", text: res.message });
      setApplyingJob(null);
      await loadJobsBoard();
      const myApps = await fetchMyJobApplications();
      setMyApplications(myApps);
    } catch (err) {
      setJobApplyFeedback({
        type: "err",
        text: err instanceof Error ? err.message : "Failed to submit interest.",
      });
    } finally {
      setSubmittingApplication(false);
    }
  };

  const handleFriendResumeSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingFriendResume(true);
    setReferralFeedback(null);
    try {
      const res = await uploadFriendReferralResume(file);
      setStagedResumeId(res.stagedResumeId);
      setStagedResumeName(res.resumeFileName);
      setStagedResumeSize(res.resumeSizeBytes);
      setReferralFeedback({ type: "ok", text: res.message });
    } catch (err) {
      setReferralFeedback({
        type: "err",
        text: err instanceof Error ? err.message : "Could not upload friend's resume.",
      });
    } finally {
      setUploadingFriendResume(false);
      e.target.value = "";
    }
  };

  const handleSubmitFriendReferral = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      await onSignInCandidate();
      return;
    }
    setSubmittingReferral(true);
    setReferralFeedback(null);
    try {
      const res = await createFriendReferral({
        friendName: friendName.trim(),
        friendEmail: friendEmail.trim(),
        friendPhone: friendPhone.trim(),
        friendLinkedinUrl: friendLinkedin.trim(),
        skills: friendSkillsText
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        relationshipNote: friendNote.trim(),
        jobId: friendJobId,
        stagedResumeId,
      });
      setMyReferrals((prev) => [res.referral, ...prev]);
      setFriendName("");
      setFriendEmail("");
      setFriendPhone("");
      setFriendLinkedin("");
      setFriendSkillsText("");
      setFriendNote("");
      setFriendJobId("");
      setStagedResumeId("");
      setStagedResumeName("");
      setStagedResumeSize(undefined);
      setExpandedHistoryRefId(res.referral.id);
      setReferralFeedback({ type: "ok", text: res.message });
    } catch (err) {
      setReferralFeedback({
        type: "err",
        text: err instanceof Error ? err.message : "Failed to submit friend referral.",
      });
    } finally {
      setSubmittingReferral(false);
    }
  };

  const handleDownloadReferralResume = async (referralId: string, fileName?: string) => {
    setDownloadingReferralId(referralId);
    setReferralFeedback(null);
    setHrActionFeedback(null);
    try {
      await downloadReferralResume(referralId, fileName || "friend_resume.pdf", companyToken);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Could not download referral resume.";
      setReferralFeedback({ type: "err", text: msg });
      setHrActionFeedback({ type: "err", text: msg });
    } finally {
      setDownloadingReferralId(null);
    }
  };

  const handleQuickReferForJob = async (job: JobOpening) => {
    if (!user) {
      await onSignInCandidate();
      return;
    }
    setFriendJobId(job.id);
    setReferralFeedback(null);
    setActiveHubTab("referrals");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleUpdateReferralProgress = async (ref: CandidateReferral) => {
    if (!companyToken) return;
    const nextStatus = referralStatusDrafts[ref.id] || ref.status;
    const nextNote =
      referralNoteDrafts[ref.id] !== undefined ? referralNoteDrafts[ref.id] : ref.hrNotes;
    setUpdatingReferralId(ref.id);
    setHrActionFeedback(null);
    try {
      const res = await updateCompanyReferralStatus(companyToken, ref.id, {
        status: nextStatus,
        hrNotes: nextNote,
      });
      setHrActionFeedback({ type: "ok", text: res.message });
      await loadHrDashboard(companyToken, {
        q: hrJobSearchQ,
        customJd: customJdText,
        customSkills: customJdSkills,
      });
    } catch (err) {
      setHrActionFeedback({
        type: "err",
        text: err instanceof Error ? err.message : "Failed to update referral progress.",
      });
    } finally {
      setUpdatingReferralId(null);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-6 py-12 space-y-8">
      {/* Header Row */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 border-b border-[#E2E4E9] pb-8">
        <div className="max-w-2xl">
          <p className="text-xs font-mono text-[#1D4ED8] mb-2">
            Indian Mystery · Career Talent Showcase &amp; Company HR Hiring Hub
          </p>
          <h1 className="text-3xl md:text-4xl font-semibold text-[#111318] tracking-tight text-balance">
            Product-minded AI builders, resumes &amp; live hiring roles
          </h1>
          <p className="text-sm md:text-base text-[#4A505C] mt-3 leading-relaxed">
            Candidates upload resumes, showcase AI ideas, and apply directly to open roles. Companies and their HR teams filter candidates by requirements, download resumes, inspect qualifying counts per job description, and review applicant ideas.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          {user ? (
            <button
              type="button"
              onClick={() => setShowCandidateEditor((prev) => !prev)}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-medium border border-[#E2E4E9] bg-white text-[#111318] rounded-lg hover:bg-[#F1F3F6] whitespace-nowrap"
            >
              <UserCheck className="w-3.5 h-3.5 text-[#1D4ED8]" />
              {showCandidateEditor
                ? "Close My Career Profile"
                : `My Career Profile & Resume (${candidateInbox.length})`}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void onSignInCandidate()}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-medium border border-[#E2E4E9] bg-white text-[#111318] rounded-lg hover:bg-[#F1F3F6] whitespace-nowrap"
            >
              Candidate Sign In
            </button>
          )}

          {companyAccount ? (
            <div className="inline-flex items-center gap-3 px-4 py-2 text-xs bg-[#111318] text-white rounded-lg">
              <Building2 className="w-3.5 h-3.5 text-[#60A5FA]" />
              <span className="font-medium whitespace-nowrap">
                {companyAccount.companyName}
                {companyAccount.hrPerson ? ` · ${companyAccount.hrPerson.name}` : ""}
              </span>
              <button
                type="button"
                onClick={onCompanyLogout}
                title="Sign out company"
                className="text-[#9CA3AF] hover:text-white"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => {
                setShowCompanyAuth((prev) => !prev);
                setCmpAuthError("");
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium bg-[#1D4ED8] text-white rounded-lg hover:bg-[#1E40AF] whitespace-nowrap"
            >
              <Building2 className="w-3.5 h-3.5" />
              {showCompanyAuth ? "Close Company Access" : "Company / HR Login & Register"}
            </button>
          )}
        </div>
      </div>

      {/* Company Status Banner */}
      {companyAccount && (
        <div className="bg-[#F0FDF4] border border-[#BBF7D0] rounded-xl p-4 flex flex-wrap items-center justify-between gap-3 text-xs text-[#15803D]">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span>
              Signed in as <span className="font-semibold">{companyAccount.companyName}</span> (
              {companyAccount.hrPerson
                ? `HR: ${companyAccount.hrPerson.name} · ${companyAccount.hrPerson.roleTitle}`
                : companyAccount.contactName}
              ). Candidate contact details, resume downloads, and HR hiring dashboard are active.
            </span>
          </div>
          <span className="font-mono tabular-nums">
            Outreach sent: {sentCompanyInquiries.length} · Applications:{" "}
            {dashboard?.stats.totalApplications ?? 0}
          </span>
        </div>
      )}

      {/* Hub Mode Segmented Switch */}
      {!selectedProfile && (
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="inline-flex items-center gap-1 p-1 bg-[#F1F3F6] rounded-lg">
            <button
              type="button"
              onClick={() => setActiveHubTab("talent")}
              className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                activeHubTab === "talent"
                  ? "bg-white text-[#111318] shadow-xs"
                  : "text-[#4A505C] hover:text-[#111318]"
              }`}
            >
              Candidate Directory ({profiles.length})
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveHubTab("jobs");
                void loadJobsBoard();
              }}
              className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                activeHubTab === "jobs"
                  ? "bg-white text-[#111318] shadow-xs"
                  : "text-[#4A505C] hover:text-[#111318]"
              }`}
            >
              Job Openings &amp; Apply ({jobsList.length})
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveHubTab("referrals");
                if (user) {
                  void fetchMyReferrals()
                    .then(setMyReferrals)
                    .catch(() => setMyReferrals([]));
                }
              }}
              className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                activeHubTab === "referrals"
                  ? "bg-white text-[#111318] shadow-xs"
                  : "text-[#4A505C] hover:text-[#111318]"
              }`}
            >
              Refer a Friend &amp; Track ({myReferrals.length})
            </button>
            {companyAccount && (
              <button
                type="button"
                onClick={() => setActiveHubTab("hr_dashboard")}
                className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  activeHubTab === "hr_dashboard"
                    ? "bg-white text-[#111318] shadow-xs"
                    : "text-[#4A505C] hover:text-[#111318]"
                }`}
              >
                Company HR Dashboard
              </button>
            )}
          </div>
        </div>
      )}

      {/* Company Register / Login Drawer */}
      {showCompanyAuth && !companyAccount && (
        <section className="bg-white border border-[#E2E4E9] rounded-2xl p-6 md:p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E2E4E9] pb-4">
            <div>
              <h2 className="text-xl font-semibold text-[#111318]">
                {companyAuthMode === "register"
                  ? "Register Your Company Account"
                  : "Company or HR Person Sign In"}
              </h2>
              <p className="text-xs text-[#6B7280] mt-1">
                Companies and added HR team members can filter candidates, download resumes, manage job openings, inspect qualification counts, and view applicant ideas.
              </p>
            </div>
            <div className="flex items-center gap-1 p-1 bg-[#F1F3F6] rounded-lg">
              <button
                type="button"
                onClick={() => {
                  setCompanyAuthMode("register");
                  setCmpAuthError("");
                }}
                className={`px-3 py-1.5 text-xs font-medium rounded-md ${
                  companyAuthMode === "register"
                    ? "bg-white text-[#111318] shadow-xs"
                    : "text-[#4A505C]"
                }`}
              >
                Register Company
              </button>
              <button
                type="button"
                onClick={() => {
                  setCompanyAuthMode("login");
                  setCmpAuthError("");
                }}
                className={`px-3 py-1.5 text-xs font-medium rounded-md ${
                  companyAuthMode === "login"
                    ? "bg-white text-[#111318] shadow-xs"
                    : "text-[#4A505C]"
                }`}
              >
                Company / HR Login
              </button>
            </div>
          </div>

          {cmpAuthError && (
            <div className="bg-[#FEF2F2] border border-[#FECACA] text-[#B91C1C] text-xs px-4 py-3 rounded-lg">
              {cmpAuthError}
            </div>
          )}

          <form onSubmit={handleCompanyAuthSubmit} className="space-y-4">
            {companyAuthMode === "register" ? (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#374151] mb-1">
                    Company Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={cmpName}
                    onChange={(e) => setCmpName(e.target.value)}
                    placeholder="e.g., Deccan Labs AI"
                    className="w-full px-3.5 py-2 text-sm border border-[#E2E4E9] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#374151] mb-1">
                    Hiring Contact Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={cmpContactName}
                    onChange={(e) => setCmpContactName(e.target.value)}
                    placeholder="e.g., Ananya Rao"
                    className="w-full px-3.5 py-2 text-sm border border-[#E2E4E9] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#374151] mb-1">
                    Work Email *
                  </label>
                  <input
                    type="email"
                    required
                    value={cmpEmail}
                    onChange={(e) => setCmpEmail(e.target.value)}
                    placeholder="talent@company.com"
                    className="w-full px-3.5 py-2 text-sm border border-[#E2E4E9] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#374151] mb-1">
                    Password (min 6 chars) *
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={cmpPassword}
                    onChange={(e) => setCmpPassword(e.target.value)}
                    placeholder="Create a secure password"
                    className="w-full px-3.5 py-2 text-sm border border-[#E2E4E9] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#374151] mb-1">
                    Company Website
                  </label>
                  <input
                    type="url"
                    value={cmpWebsite}
                    onChange={(e) => setCmpWebsite(e.target.value)}
                    placeholder="https://company.com"
                    className="w-full px-3.5 py-2 text-sm border border-[#E2E4E9] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#374151] mb-1">
                    Industry &amp; Size
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={cmpIndustry}
                      onChange={(e) => setCmpIndustry(e.target.value)}
                      placeholder="AI / SaaS"
                      className="w-full px-3 py-2 text-sm border border-[#E2E4E9] rounded-lg"
                    />
                    <select
                      value={cmpSize}
                      onChange={(e) => setCmpSize(e.target.value)}
                      className="w-full px-2.5 py-2 text-sm border border-[#E2E4E9] rounded-lg bg-white"
                    >
                      <option value="1-10">1-10</option>
                      <option value="11-50">11-50</option>
                      <option value="51-200">51-200</option>
                      <option value="201+">201+</option>
                    </select>
                  </div>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#374151] mb-1">
                    Company or HR Work Email *
                  </label>
                  <input
                    type="email"
                    required
                    value={cmpEmail}
                    onChange={(e) => setCmpEmail(e.target.value)}
                    placeholder="hr@company.com"
                    className="w-full px-3.5 py-2 text-sm border border-[#E2E4E9] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#374151] mb-1">
                    Password *
                  </label>
                  <input
                    type="password"
                    required
                    value={cmpPassword}
                    onChange={(e) => setCmpPassword(e.target.value)}
                    placeholder="Enter company or HR password"
                    className="w-full px-3.5 py-2 text-sm border border-[#E2E4E9] rounded-lg"
                  />
                </div>
              </div>
            )}

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowCompanyAuth(false)}
                className="px-4 py-2 text-xs font-medium text-[#4A505C] hover:text-[#111318]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={cmpAuthLoading}
                className="px-5 py-2.5 text-xs font-medium bg-[#1D4ED8] text-white rounded-lg hover:bg-[#1E40AF] disabled:opacity-50"
              >
                {cmpAuthLoading
                  ? "Submitting..."
                  : companyAuthMode === "register"
                  ? "Register & Open HR Hub"
                  : "Sign In to Company / HR Hub"}
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Candidate's Own Career Profile Editor, Resume Upload & Applications/Inbox */}
      {user && showCandidateEditor && (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <form
            onSubmit={handleSaveCandidateProfile}
            className="lg:col-span-7 bg-white border border-[#E2E4E9] rounded-2xl p-6 space-y-5"
          >
            <div className="border-b border-[#E2E4E9] pb-3">
              <h2 className="text-lg font-semibold text-[#111318]">
                Manage My Career Profile &amp; Resume
              </h2>
              <p className="text-xs text-[#6B7280] mt-0.5">
                Upload your resume (PDF/DOC/DOCX) and maintain your skills. Registered companies and HR teams can download your resume and view your AI ideas when evaluating candidates.
              </p>
            </div>

            {profileSaveMsg && (
              <div className="bg-[#F0FDF4] border border-[#BBF7D0] text-[#15803D] text-xs px-3.5 py-2.5 rounded-lg">
                {profileSaveMsg}
              </div>
            )}

            {/* Resume Upload Box */}
            <div className="bg-[#F8F9FA] border border-[#E2E4E9] rounded-xl p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-[#111318]">
                    Candidate Resume (PDF, DOC, or DOCX · Max 8 MB)
                  </p>
                  <p className="text-xs text-[#6B7280] mt-0.5">
                    {candResumeName
                      ? `Current resume: ${candResumeName} (${formatBytes(candResumeSize)})`
                      : "No resume uploaded yet."}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {candResumeName && (
                    <button
                      type="button"
                      onClick={() => void handleDownloadResume(user.uid, candResumeName)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-white border border-[#E2E4E9] text-[#111318] rounded-lg hover:bg-[#F1F3F6]"
                    >
                      <Download className="w-3.5 h-3.5 text-[#1D4ED8]" />
                      Download
                    </button>
                  )}
                  <label className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-[#1D4ED8] text-white rounded-lg hover:bg-[#1E40AF] cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    {uploadingResume
                      ? "Uploading..."
                      : candResumeName
                      ? "Replace Resume"
                      : "Upload Resume"}
                    <input
                      type="file"
                      accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                      disabled={uploadingResume}
                      onChange={handleResumeFileSelect}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>
              {resumeUploadMsg && (
                <p className="text-xs text-[#15803D] font-medium">{resumeUploadMsg}</p>
              )}
              {candResumeUploadedAt && (
                <p className="text-[11px] font-mono text-[#6B7280]">
                  Last updated: {new Date(candResumeUploadedAt).toLocaleString()}
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#374151] mb-1">Display Name</label>
                <input
                  type="text"
                  required
                  value={candDisplayName}
                  onChange={(e) => setCandDisplayName(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#E2E4E9] rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#374151] mb-1">Role Headline</label>
                <input
                  type="text"
                  value={candHeadline}
                  onChange={(e) => setCandHeadline(e.target.value)}
                  placeholder="AI Systems Architect & Product Builder"
                  className="w-full px-3 py-2 text-sm border border-[#E2E4E9] rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#374151] mb-1">Location</label>
                <input
                  type="text"
                  value={candLocation}
                  onChange={(e) => setCandLocation(e.target.value)}
                  placeholder="Bengaluru / Remote"
                  className="w-full px-3 py-2 text-sm border border-[#E2E4E9] rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#374151] mb-1">Availability</label>
                <select
                  value={candAvailability}
                  onChange={(e) =>
                    setCandAvailability(e.target.value as CareerProfile["availability"])
                  }
                  className="w-full px-3 py-2 text-sm border border-[#E2E4E9] rounded-lg bg-white"
                >
                  <option value="open_to_work">Open to Full-Time Roles</option>
                  <option value="freelance">Available for Consulting / Contracts</option>
                  <option value="cofounder">Open to Founding / Product Partnerships</option>
                  <option value="not_looking">Showcasing Work Only</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#374151] mb-1">
                Core Skills (comma separated)
              </label>
              <input
                type="text"
                value={candSkillsText}
                onChange={(e) => setCandSkillsText(e.target.value)}
                placeholder="TypeScript, Python, Gemini API, Multi-Agent Systems, React"
                className="w-full px-3 py-2 text-sm border border-[#E2E4E9] rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#374151] mb-1">
                Portfolio Bio &amp; Product Philosophy
              </label>
              <textarea
                rows={3}
                value={candBio}
                onChange={(e) => setCandBio(e.target.value)}
                placeholder="Summarize the AI products you build and the problems you love solving."
                className="w-full px-3 py-2 text-sm border border-[#E2E4E9] rounded-lg"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#374151] mb-1">
                  Contact Email (Company Visible)
                </label>
                <input
                  type="email"
                  value={candEmail}
                  onChange={(e) => setCandEmail(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono border border-[#E2E4E9] rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#374151] mb-1">
                  Phone / WhatsApp (Optional, Company Visible)
                </label>
                <input
                  type="text"
                  value={candPhone}
                  onChange={(e) => setCandPhone(e.target.value)}
                  placeholder="+91 ..."
                  className="w-full px-3 py-2 text-sm font-mono border border-[#E2E4E9] rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#374151] mb-1">
                  LinkedIn URL (Company Visible)
                </label>
                <input
                  type="url"
                  value={candLinkedin}
                  onChange={(e) => setCandLinkedin(e.target.value)}
                  placeholder="https://linkedin.com/in/..."
                  className="w-full px-3 py-2 text-sm font-mono border border-[#E2E4E9] rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#374151] mb-1">
                  GitHub Profile URL
                </label>
                <input
                  type="url"
                  value={candGithub}
                  onChange={(e) => setCandGithub(e.target.value)}
                  placeholder="https://github.com/..."
                  className="w-full px-3 py-2 text-sm font-mono border border-[#E2E4E9] rounded-lg"
                />
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                disabled={savingProfile}
                className="px-5 py-2 text-xs font-medium bg-[#111318] text-white rounded-lg hover:bg-[#272B35] disabled:opacity-50"
              >
                {savingProfile ? "Saving..." : "Save Career Profile"}
              </button>
            </div>
          </form>

          {/* Right Column: Company Outreach Inbox & My Job Applications */}
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-white border border-[#E2E4E9] rounded-2xl p-6 space-y-4">
              <div className="flex items-center gap-2 border-b border-[#E2E4E9] pb-3">
                <Inbox className="w-4 h-4 text-[#1D4ED8]" />
                <h2 className="text-base font-semibold text-[#111318]">
                  Company Outreach Inbox ({candidateInbox.length})
                </h2>
              </div>

              {candidateInbox.length === 0 ? (
                <p className="text-xs text-[#6B7280] leading-relaxed">
                  No companies have messaged you yet. Publish strong AI ideas, projects, and upload your resume to rank higher in HR searches.
                </p>
              ) : (
                <div className="divide-y divide-[#E2E4E9]">
                  {candidateInbox.map((msg) => (
                    <div key={msg.id} className="py-3.5 first:pt-0 last:pb-0 space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-semibold text-[#111318]">{msg.companyName}</span>
                        <span className="text-[#6B7280] font-mono">
                          {new Date(msg.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                      <p className="text-xs text-[#1D4ED8] font-medium">
                        {msg.roleTitle}
                        {msg.projectTitle ? ` · Re: ${msg.projectTitle}` : ""}
                      </p>
                      <p className="text-xs text-[#374151] leading-relaxed">{msg.message}</p>
                      <p className="text-xs text-[#6B7280] font-mono">
                        HR Contact: {msg.companyContactName} ({msg.companyEmail})
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-white border border-[#E2E4E9] rounded-2xl p-6 space-y-4">
              <div className="flex items-center gap-2 border-b border-[#E2E4E9] pb-3">
                <Briefcase className="w-4 h-4 text-[#1D4ED8]" />
                <h2 className="text-base font-semibold text-[#111318]">
                  My Job Interest Applications ({myApplications.length})
                </h2>
              </div>
              {myApplications.length === 0 ? (
                <p className="text-xs text-[#6B7280]">
                  Browse the Job Openings tab to express interest in open AI builder roles.
                </p>
              ) : (
                <div className="divide-y divide-[#E2E4E9]">
                  {myApplications.map((app) => (
                    <div key={app.id} className="py-3 first:pt-0 last:pb-0 space-y-1 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-[#111318]">{app.jobTitle}</span>
                        <span className="font-mono text-[#1D4ED8]">
                          {APPLICATION_STATUS_LABELS[app.status]}
                        </span>
                      </div>
                      <p className="text-[#4A505C]">{app.companyName}</p>
                      <p className="text-[#6B7280] line-clamp-2">{app.interestNote}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-white border border-[#E2E4E9] rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between gap-2 border-b border-[#E2E4E9] pb-3">
                <div className="flex items-center gap-2">
                  <UserPlus className="w-4 h-4 text-[#1D4ED8]" />
                  <h2 className="text-base font-semibold text-[#111318]">
                    Friend Referrals ({myReferrals.length})
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setShowCandidateEditor(false);
                    setActiveHubTab("referrals");
                  }}
                  className="text-xs font-medium text-[#1D4ED8] hover:underline"
                >
                  Refer / Track →
                </button>
              </div>
              {myReferrals.length === 0 ? (
                <p className="text-xs text-[#6B7280]">
                  Refer talented friends by uploading their resume and tracking every HR stage.
                </p>
              ) : (
                <div className="divide-y divide-[#E2E4E9]">
                  {myReferrals.slice(0, 4).map((ref) => (
                    <div key={ref.id} className="py-2.5 first:pt-0 last:pb-0 space-y-1 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-[#111318]">{ref.friendName}</span>
                        <span className={`font-mono ${REFERRAL_STATUS_TEXT_CLASS[ref.status]}`}>
                          {REFERRAL_STATUS_LABELS[ref.status]}
                        </span>
                      </div>
                      <p className="text-[#4A505C] truncate">
                        {ref.jobTitle} · {ref.companyName}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* Selected Candidate Showcase Detail View (Full Profile, Resume Download, Expressed Interest, Projects & Ideas) */}
      {selectedProfile ? (
        <div className="space-y-8">
          <button
            type="button"
            onClick={() => {
              setContactFeedback(null);
              setResumeActionError("");
              onSelectCandidate(null);
            }}
            className="inline-flex items-center gap-2 text-xs font-medium text-[#4A505C] hover:text-[#111318]"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Career Hub
          </button>

          {/* If this Company HR received a job application from this candidate, show it prominently */}
          {contactUnlocked && selectedCandidateApplications.length > 0 && (
            <section className="bg-[#F8FAFC] border border-[#CBD5E1] rounded-2xl p-5 space-y-3">
              <p className="text-xs font-mono text-[#1D4ED8]">
                Candidate Job Interest &amp; Application Record ({selectedCandidateApplications.length})
              </p>
              <div className="space-y-3">
                {selectedCandidateApplications.map((app) => (
                  <div
                    key={app.id}
                    className="flex flex-col md:flex-row md:items-center justify-between gap-3 pt-2 first:pt-0 border-t first:border-t-0 border-[#E2E4E9]"
                  >
                    <div className="space-y-1">
                      <p className="text-sm font-semibold text-[#111318]">
                        Applied for: {app.jobTitle} · Status:{" "}
                        <span className="text-[#1D4ED8]">
                          {APPLICATION_STATUS_LABELS[app.status]}
                        </span>
                      </p>
                      <p className="text-xs text-[#374151] leading-relaxed">
                        &ldquo;{app.interestNote}&rdquo;
                      </p>
                    </div>
                    <select
                      value={app.status}
                      onChange={(e) =>
                        void handleApplicationStatusChange(
                          app.id,
                          e.target.value as JobApplication["status"]
                        )
                      }
                      className="px-3 py-1.5 text-xs border border-[#E2E4E9] rounded-lg bg-white shrink-0"
                    >
                      <option value="expressed_interest">Expressed Interest</option>
                      <option value="reviewed">Reviewed</option>
                      <option value="shortlisted">Shortlisted</option>
                      <option value="interviewing">Interviewing</option>
                    </select>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Candidate Portfolio Header & Resume / Contact Panel */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-7 bg-white border border-[#E2E4E9] rounded-2xl p-6 md:p-8 space-y-5">
              <div className="space-y-2 border-b border-[#E2E4E9] pb-5">
                <p className="text-xs font-mono text-[#1D4ED8]">
                  {AVAILABILITY_LABELS[selectedProfile.availability]}
                  {selectedProfile.location ? ` · ${selectedProfile.location}` : ""}
                </p>
                <h2 className="text-3xl font-semibold text-[#111318] tracking-tight">
                  {selectedProfile.displayName}
                </h2>
                <p className="text-base text-[#4A505C]">{selectedProfile.headline}</p>
              </div>

              {selectedProfile.bio && (
                <p className="text-sm text-[#374151] leading-relaxed">{selectedProfile.bio}</p>
              )}

              {selectedProfile.skills.length > 0 && (
                <div className="space-y-1.5">
                  <p className="text-xs font-mono text-[#6B7280]">Technical Capabilities</p>
                  <p className="text-sm text-[#111318]">{selectedProfile.skills.join(" · ")}</p>
                </div>
              )}

              {/* Resume Availability, Download & Company HR Upload Row */}
              <div className="bg-[#F8F9FA] border border-[#E2E4E9] rounded-xl p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 text-xs">
                    <FileText className="w-4 h-4 text-[#1D4ED8] shrink-0" />
                    <div>
                      <p className="font-semibold text-[#111318]">
                        {selectedProfile.hasResume
                          ? selectedProfile.resumeFileName || "Candidate Resume"
                          : "No Resume Uploaded"}
                      </p>
                      <p className="text-[#6B7280]">
                        {selectedProfile.hasResume
                          ? `${formatBytes(selectedProfile.resumeSizeBytes)} · ${
                              contactUnlocked
                                ? "Ready for download & email attachment"
                                : "Company login required to download"
                            }`
                          : contactUnlocked
                          ? "No resume yet — upload one below to attach and email."
                          : "Candidate has not uploaded a PDF/DOCX resume yet."}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {selectedProfile.hasResume &&
                      (contactUnlocked || (user && user.uid === selectedProfile.uid)) && (
                        <button
                          type="button"
                          disabled={downloadingResumeUid === selectedProfile.uid}
                          onClick={() =>
                            void handleDownloadResume(
                              selectedProfile.uid,
                              selectedProfile.resumeFileName
                            )
                          }
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-[#1D4ED8] text-white rounded-lg hover:bg-[#1E40AF] disabled:opacity-50"
                        >
                          <Download className="w-3.5 h-3.5" />
                          {downloadingResumeUid === selectedProfile.uid
                            ? "Downloading..."
                            : "Download Resume"}
                        </button>
                      )}

                    {contactUnlocked && (
                      <label className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-white border border-[#E2E4E9] text-[#111318] rounded-lg hover:bg-[#F1F3F6] cursor-pointer">
                        <Upload className="w-3.5 h-3.5 text-[#1D4ED8]" />
                        {uploadingCandidateResumeAsHr
                          ? "Uploading..."
                          : selectedProfile.hasResume
                          ? "Upload / Replace Resume"
                          : "Upload Resume for Candidate"}
                        <input
                          type="file"
                          accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                          disabled={uploadingCandidateResumeAsHr}
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) {
                              void handleHrUploadCandidateResume(selectedProfile.uid, f, "profile");
                            }
                            e.target.value = "";
                          }}
                          className="hidden"
                        />
                      </label>
                    )}
                  </div>
                </div>

                {hrCandidateResumeFeedback && (
                  <p
                    className={`text-xs ${
                      hrCandidateResumeFeedback.type === "ok"
                        ? "text-[#15803D]"
                        : "text-[#B91C1C]"
                    }`}
                  >
                    {hrCandidateResumeFeedback.text}
                  </p>
                )}
              </div>

              {resumeActionError && (
                <p className="text-xs text-[#B91C1C]">{resumeActionError}</p>
              )}

              <div className="flex flex-wrap items-center gap-4 pt-2 text-xs">
                {selectedProfile.githubProfileUrl && (
                  <a
                    href={selectedProfile.githubProfileUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[#1D4ED8] hover:underline font-medium"
                  >
                    GitHub Profile <ExternalLink className="w-3 h-3" />
                  </a>
                )}
                {selectedProfile.location && (
                  <span className="inline-flex items-center gap-1 text-[#6B7280]">
                    <MapPin className="w-3.5 h-3.5" />
                    {selectedProfile.location}
                  </span>
                )}
              </div>
            </div>

            {/* Company Contact & Complete Details Panel */}
            <div className="lg:col-span-5 bg-white border border-[#E2E4E9] rounded-2xl p-6 space-y-5">
              {!contactUnlocked ? (
                <div className="space-y-4">
                  <div className="flex items-center gap-2 text-sm font-semibold text-[#111318]">
                    <Lock className="w-4 h-4 text-[#1D4ED8]" />
                    Complete Candidate Details, Resume &amp; Contact
                  </div>
                  <p className="text-xs text-[#4A505C] leading-relaxed">
                    Direct candidate email, phone, LinkedIn profile, resume download, and outreach messaging are unlocked for registered companies and HR team members. Register or log in as a company to access complete details and contact {selectedProfile.displayName}.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setShowCompanyAuth(true);
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-medium bg-[#1D4ED8] text-white rounded-lg hover:bg-[#1E40AF]"
                  >
                    <Building2 className="w-3.5 h-3.5" />
                    Register / Log In as Company
                  </button>
                </div>
              ) : (
                <div className="space-y-5">
                  <div className="border-b border-[#E2E4E9] pb-3 space-y-1">
                    <p className="text-xs font-mono text-[#15803D]">
                      Company HR Verified · Complete Details Unlocked
                    </p>
                    <h3 className="text-base font-semibold text-[#111318]">
                      Contact {selectedProfile.displayName}
                    </h3>
                  </div>

                  <div className="bg-[#F8F9FA] border border-[#E2E4E9] rounded-lg p-3.5 space-y-1.5 text-xs">
                    <div>
                      <span className="font-medium text-[#111318]">Email: </span>
                      <span className="font-mono text-[#374151]">
                        {selectedProfile.email || "Available via Portal Inbox"}
                      </span>
                    </div>
                    {selectedProfile.phone && (
                      <div>
                        <span className="font-medium text-[#111318]">Phone: </span>
                        <span className="font-mono text-[#374151]">{selectedProfile.phone}</span>
                      </div>
                    )}
                    {selectedProfile.linkedinUrl && (
                      <div>
                        <span className="font-medium text-[#111318]">LinkedIn: </span>
                        <a
                          href={selectedProfile.linkedinUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[#1D4ED8] hover:underline break-all"
                        >
                          {selectedProfile.linkedinUrl}
                        </a>
                      </div>
                    )}
                  </div>

                  {contactFeedback && (
                    <div
                      className={`text-xs px-3.5 py-2.5 rounded-lg border ${
                        contactFeedback.type === "ok"
                          ? "bg-[#F0FDF4] border-[#BBF7D0] text-[#15803D]"
                          : "bg-[#FEF2F2] border-[#FECACA] text-[#B91C1C]"
                      }`}
                    >
                      <p>{contactFeedback.text}</p>
                      {contactFeedback.mailtoUrl && (
                        <a
                          href={contactFeedback.mailtoUrl}
                          className="inline-flex items-center gap-1 mt-1.5 font-medium underline"
                        >
                          Open Direct Email Draft <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  )}

                  <form onSubmit={handleSendCompanyContact} className="space-y-3">
                    <div>
                      <label className="block text-xs font-medium text-[#374151] mb-1">
                        Role / Job Opening to Share
                      </label>
                      <input
                        type="text"
                        list="hr-company-jobs-datalist"
                        value={contactRoleTitle}
                        onChange={(e) => setContactRoleTitle(e.target.value)}
                        placeholder="e.g., Founding AI Agent Engineer or pick a role"
                        className="w-full px-3 py-2 text-xs border border-[#E2E4E9] rounded-lg"
                      />
                      {dashboard?.jobs && dashboard.jobs.length > 0 && (
                        <datalist id="hr-company-jobs-datalist">
                          {dashboard.jobs.map((j) => (
                            <option key={j.id} value={j.title} />
                          ))}
                        </datalist>
                      )}
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#374151] mb-1">
                        Referenced Project / Idea
                      </label>
                      <input
                        type="text"
                        value={contactProjectTitle}
                        onChange={(e) => setContactProjectTitle(e.target.value)}
                        placeholder={
                          selectedProfile.submissions[0]?.projectTitle ||
                          selectedProfile.ideas[0]?.title ||
                          "Optional project title"
                        }
                        className="w-full px-3 py-2 text-xs border border-[#E2E4E9] rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#374151] mb-1">
                        Email Message to Candidate *
                      </label>
                      <textarea
                        rows={4}
                        required
                        value={contactMessage}
                        onChange={(e) => setContactMessage(e.target.value)}
                        placeholder="Share team details, role scope, uploaded resume notes, or interview next steps..."
                        className="w-full px-3 py-2 text-xs border border-[#E2E4E9] rounded-lg"
                      />
                    </div>

                    {selectedProfile.hasResume && (
                      <label className="inline-flex items-center gap-2 text-xs text-[#374151] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={attachResumeOnContact}
                          onChange={(e) => setAttachResumeOnContact(e.target.checked)}
                          className="rounded border-[#D1D5DB]"
                        />
                        <span>
                          Attach / share uploaded resume ({selectedProfile.resumeFileName})
                        </span>
                      </label>
                    )}

                    <button
                      type="submit"
                      disabled={sendingContact}
                      className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-medium bg-[#111318] text-white rounded-lg hover:bg-[#272B35] disabled:opacity-50"
                    >
                      <Send className="w-3.5 h-3.5" />
                      {sendingContact ? "Sending Email..." : "Send Email & Inbox Message"}
                    </button>
                  </form>
                </div>
              )}
            </div>
          </div>

          {/* Candidate's Implemented Showcase Projects */}
          <section className="space-y-5">
            <h3 className="text-xl font-semibold text-[#111318] border-b border-[#E2E4E9] pb-3">
              Implemented Projects &amp; Showcase Works ({selectedProfile.submissions.length})
            </h3>
            {selectedProfile.submissions.length === 0 ? (
              <p className="text-sm text-[#6B7280]">
                No full implementation submissions recorded yet; see their product-like ideas below.
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {selectedProfile.submissions.map((sub) => (
                  <article
                    key={sub.id}
                    className="bg-white border border-[#E2E4E9] rounded-xl p-6 space-y-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-xs font-mono text-[#1D4ED8]">
                          {sub.status === "certified" ? "Certified Agent" : sub.status}
                          {sub.rank > 0 ? ` · Cohort Rank #${sub.rank}` : ""}
                          {sub.hostedPlatform ? ` · Hosted on ${sub.hostedPlatform}` : ""}
                        </p>
                        <h4 className="text-lg font-semibold text-[#111318] mt-1">
                          {sub.projectTitle}
                        </h4>
                      </div>
                      {sub.certificateId && <Award className="w-4 h-4 text-[#15803D] shrink-0" />}
                    </div>

                    <p className="text-sm text-[#4A505C] leading-relaxed">{sub.description}</p>

                    <div className="space-y-1.5 text-xs text-[#374151] pt-2 border-t border-[#F1F3F6]">
                      <div>
                        <span className="font-medium text-[#111318]">Tech Stack: </span>
                        {sub.techStack.join(" · ") || "AI Agent Stack"}
                      </div>
                      {sub.targetAudience && (
                        <div>
                          <span className="font-medium text-[#111318]">Target Audience: </span>
                          {sub.targetAudience}
                        </div>
                      )}
                      {sub.marketDifferentiators && (
                        <div>
                          <span className="font-medium text-[#111318]">Market Differentiators: </span>
                          {sub.marketDifferentiators}
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-[#E2E4E9] text-xs">
                      {sub.isShowcased && (
                        <button
                          type="button"
                          onClick={() => onOpenShowcaseProject(sub.showcaseSlug || sub.id)}
                          className="font-medium text-[#1D4ED8] hover:underline"
                        >
                          Open Full Showcase Page →
                        </button>
                      )}
                      {sub.demoUrl && (
                        <a
                          href={sub.demoUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[#111318] hover:underline"
                        >
                          Live Demo <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                      {sub.videoUrl && (
                        <a
                          href={sub.videoUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[#111318] hover:underline"
                        >
                          Video <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                      {sub.githubUrl && (
                        <a
                          href={sub.githubUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[#111318] hover:underline"
                        >
                          GitHub <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>

          {/* Candidate's Product-Like AI Ideas */}
          <section className="space-y-5">
            <h3 className="text-xl font-semibold text-[#111318] border-b border-[#E2E4E9] pb-3">
              Product-Like AI Ideas Proposed ({selectedProfile.ideas.length})
            </h3>
            {selectedProfile.ideas.length === 0 ? (
              <p className="text-sm text-[#6B7280]">No product idea briefs attached.</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {selectedProfile.ideas.map((idea) => (
                  <article
                    key={idea.id}
                    className="bg-white border border-[#E2E4E9] rounded-xl p-6 space-y-3"
                  >
                    <p className="text-xs font-mono text-[#6B7280]">
                      {idea.category} · Complexity: {idea.targetComplexityLevel || "Intermediate"}
                    </p>
                    <h4 className="text-lg font-semibold text-[#111318]">{idea.title}</h4>
                    <p className="text-sm text-[#4A505C] leading-relaxed">{idea.problemStatement}</p>
                    <div className="text-xs text-[#374151] space-y-1.5 pt-2 border-t border-[#F1F3F6]">
                      <div>
                        <span className="font-medium text-[#111318]">Architecture: </span>
                        {idea.agentArchitecture}
                      </div>
                      <div>
                        <span className="font-medium text-[#111318]">Target Audience: </span>
                        {idea.targetAudience}
                      </div>
                      <div>
                        <span className="font-medium text-[#111318]">Market Differentiators: </span>
                        {idea.marketDifferentiators}
                      </div>
                    </div>
                    {(idea.githubUrl || idea.recordingUrl) && (
                      <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-[#E2E4E9] text-xs">
                        {idea.githubUrl && (
                          <a
                            href={idea.githubUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[#1D4ED8] hover:underline"
                          >
                            GitHub Repo <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                        {idea.recordingUrl && (
                          <a
                            href={idea.recordingUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[#111318] hover:underline"
                          >
                            Walkthrough Recording <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                    )}
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>
      ) : activeHubTab === "hr_dashboard" && companyAccount ? (
        /* Company HR Hiring & Qualification Dashboard */
        <div className="space-y-8">
          {/* KPI Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
            <div className="bg-white border border-[#E2E4E9] rounded-xl p-5">
              <p className="text-xs text-[#6B7280]">Open Job Roles</p>
              <p className="text-2xl font-semibold text-[#111318] font-mono tabular-nums mt-1">
                {dashboard?.stats.openOpenings ?? 0} / {dashboard?.stats.totalOpenings ?? 0}
              </p>
            </div>
            <div className="bg-white border border-[#E2E4E9] rounded-xl p-5">
              <p className="text-xs text-[#6B7280]">Qualifying Candidates</p>
              <p className="text-2xl font-semibold text-[#1D4ED8] font-mono tabular-nums mt-1">
                {dashboard?.stats.uniqueQualifiedCandidates ?? 0}
              </p>
            </div>
            <div className="bg-white border border-[#E2E4E9] rounded-xl p-5">
              <p className="text-xs text-[#6B7280]">Candidate Applications</p>
              <p className="text-2xl font-semibold text-[#15803D] font-mono tabular-nums mt-1">
                {dashboard?.stats.totalApplications ?? 0}
              </p>
            </div>
            <div className="bg-white border border-[#E2E4E9] rounded-xl p-5">
              <p className="text-xs text-[#6B7280]">Friend Referrals</p>
              <p className="text-2xl font-semibold text-[#1D4ED8] font-mono tabular-nums mt-1">
                {dashboard?.stats.totalReferrals ?? dashboard?.referrals?.length ?? 0}
              </p>
            </div>
            <div className="bg-white border border-[#E2E4E9] rounded-xl p-5">
              <p className="text-xs text-[#6B7280]">HR Team Members</p>
              <p className="text-2xl font-semibold text-[#111318] font-mono tabular-nums mt-1">
                {(dashboard?.hrMembers.length ?? 0) + 1}
              </p>
            </div>
          </div>

          {hrActionFeedback && (
            <div
              className={`text-xs px-4 py-3 rounded-lg border ${
                hrActionFeedback.type === "ok"
                  ? "bg-[#F0FDF4] border-[#BBF7D0] text-[#15803D]"
                  : "bg-[#FEF2F2] border-[#FECACA] text-[#B91C1C]"
              }`}
            >
              {hrActionFeedback.text}
            </div>
          )}

          {/* HR Dashboard Sub-Tabs */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E2E4E9] pb-3">
            <div className="flex flex-wrap items-center gap-1 p-1 bg-[#F1F3F6] rounded-lg">
              <button
                type="button"
                onClick={() => setHrSubTab("openings")}
                className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap ${
                  hrSubTab === "openings" ? "bg-white text-[#111318] shadow-xs" : "text-[#4A505C]"
                }`}
              >
                Job Openings &amp; Qualification ({dashboard?.jobs.length ?? 0})
              </button>
              <button
                type="button"
                onClick={() => setHrSubTab("applications")}
                className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap ${
                  hrSubTab === "applications"
                    ? "bg-white text-[#111318] shadow-xs"
                    : "text-[#4A505C]"
                }`}
              >
                Candidate Applications ({dashboard?.applications.length ?? 0})
              </button>
              <button
                type="button"
                onClick={() => setHrSubTab("referrals")}
                className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap ${
                  hrSubTab === "referrals"
                    ? "bg-white text-[#111318] shadow-xs"
                    : "text-[#4A505C]"
                }`}
              >
                Friend Referrals ({dashboard?.referrals?.length ?? 0})
              </button>
              <button
                type="button"
                onClick={() => setHrSubTab("team")}
                className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap ${
                  hrSubTab === "team" ? "bg-white text-[#111318] shadow-xs" : "text-[#4A505C]"
                }`}
              >
                HR Team Members ({dashboard?.hrMembers.length ?? 0})
              </button>
            </div>

            {hrSubTab === "openings" && (
              <button
                type="button"
                onClick={() => setShowCreateJobForm((prev) => !prev)}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-[#1D4ED8] text-white rounded-lg hover:bg-[#1E40AF] whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                {showCreateJobForm ? "Close Job Form" : "Create Job Opening"}
              </button>
            )}
          </div>

          {hrSubTab === "openings" && (
            <div className="space-y-6">
              {/* Create Job Opening Form */}
              {showCreateJobForm && (
                <form
                  onSubmit={handleCreateJobSubmit}
                  className="bg-white border border-[#E2E4E9] rounded-2xl p-6 space-y-4"
                >
                  <h3 className="text-base font-semibold text-[#111318]">
                    Post a New Job Description / Opening
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <div className="md:col-span-2">
                      <label className="block text-xs font-medium text-[#374151] mb-1">
                        Role Title *
                      </label>
                      <input
                        type="text"
                        required
                        value={newJobTitle}
                        onChange={(e) => setNewJobTitle(e.target.value)}
                        placeholder="e.g., Senior AI Agent Architect"
                        className="w-full px-3 py-2 text-sm border border-[#E2E4E9] rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#374151] mb-1">
                        Department
                      </label>
                      <input
                        type="text"
                        value={newJobDept}
                        onChange={(e) => setNewJobDept(e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-[#E2E4E9] rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#374151] mb-1">
                        Employment Type
                      </label>
                      <select
                        value={newJobType}
                        onChange={(e) =>
                          setNewJobType(e.target.value as JobOpening["employmentType"])
                        }
                        className="w-full px-3 py-2 text-sm border border-[#E2E4E9] rounded-lg bg-white"
                      >
                        <option value="full_time">Full-Time</option>
                        <option value="contract">Contract / Advisory</option>
                        <option value="internship">Internship</option>
                        <option value="cofounder">Co-Founder</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-[#374151] mb-1">
                        Location
                      </label>
                      <input
                        type="text"
                        value={newJobLocation}
                        onChange={(e) => setNewJobLocation(e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-[#E2E4E9] rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#374151] mb-1">
                        Required Skills (comma separated)
                      </label>
                      <input
                        type="text"
                        value={newJobSkills}
                        onChange={(e) => setNewJobSkills(e.target.value)}
                        placeholder="Python, TypeScript, Gemini API, React"
                        className="w-full px-3 py-2 text-sm border border-[#E2E4E9] rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#374151] mb-1">
                        Min Implemented Projects
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={20}
                        value={newJobMinProjects}
                        onChange={(e) => setNewJobMinProjects(Number(e.target.value))}
                        className="w-full px-3 py-2 text-sm font-mono border border-[#E2E4E9] rounded-lg"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#374151] mb-1">
                      Job Description &amp; Responsibilities *
                    </label>
                    <textarea
                      rows={3}
                      required
                      value={newJobDesc}
                      onChange={(e) => setNewJobDesc(e.target.value)}
                      placeholder="Describe the agent systems, architecture expectations, and product goals..."
                      className="w-full px-3 py-2 text-sm border border-[#E2E4E9] rounded-lg"
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-[#E2E4E9]">
                    <div className="flex flex-wrap items-center gap-5 text-xs text-[#374151]">
                      <label className="inline-flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={newJobRequireCertified}
                          onChange={(e) => setNewJobRequireCertified(e.target.checked)}
                          className="rounded border-[#D1D5DB]"
                        />
                        Require Certified Showcase Project
                      </label>
                      <label className="inline-flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={newJobRequireResume}
                          onChange={(e) => setNewJobRequireResume(e.target.checked)}
                          className="rounded border-[#D1D5DB]"
                        />
                        Require Uploaded Resume
                      </label>
                    </div>
                    <button
                      type="submit"
                      disabled={creatingJob}
                      className="px-5 py-2 text-xs font-medium bg-[#111318] text-white rounded-lg hover:bg-[#272B35] disabled:opacity-50"
                    >
                      {creatingJob ? "Publishing..." : "Publish Opening & Count Qualifiers"}
                    </button>
                  </div>
                </form>
              )}

              {/* Search Your Openings & Custom Job Description Qualifier */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                <div className="lg:col-span-5 bg-white border border-[#E2E4E9] rounded-xl p-5 space-y-3">
                  <h3 className="text-sm font-semibold text-[#111318]">
                    Search Candidate Qualification by Job Description
                  </h3>
                  <p className="text-xs text-[#6B7280]">
                    Enter skills or paste a job description to see immediately how many builders qualify across the portal.
                  </p>
                  <input
                    type="text"
                    value={customJdSkills}
                    onChange={(e) => setCustomJdSkills(e.target.value)}
                    placeholder="Required skills: Python, LangGraph, React"
                    className="w-full px-3 py-2 text-xs border border-[#E2E4E9] rounded-lg"
                  />
                  <textarea
                    rows={2}
                    value={customJdText}
                    onChange={(e) => setCustomJdText(e.target.value)}
                    placeholder="Or paste role description keywords..."
                    className="w-full px-3 py-2 text-xs border border-[#E2E4E9] rounded-lg"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      companyToken &&
                      void loadHrDashboard(companyToken, {
                        q: hrJobSearchQ,
                        customJd: customJdText,
                        customSkills: customJdSkills,
                      })
                    }
                    className="w-full px-4 py-2 text-xs font-medium bg-[#111318] text-white rounded-lg hover:bg-[#272B35]"
                  >
                    Check Qualifying Candidates
                  </button>

                  {dashboard?.customQualification && (
                    <div className="pt-3 border-t border-[#E2E4E9] space-y-2">
                      <p className="text-xs font-mono text-[#1D4ED8] font-medium">
                        {dashboard.customQualification.qualifiedCount} Qualifying Candidates Found
                      </p>
                      <div className="space-y-2 max-h-60 overflow-y-auto">
                        {dashboard.customQualification.matches.map((m) => (
                          <div
                            key={m.profile.uid}
                            className="flex items-center justify-between gap-2 text-xs py-1.5 border-b border-[#F1F3F6]"
                          >
                            <div>
                              <button
                                type="button"
                                onClick={() => onSelectCandidate(m.profile.uid)}
                                className="font-semibold text-[#111318] hover:text-[#1D4ED8] hover:underline text-left"
                              >
                                {m.profile.displayName}
                              </button>
                              <p className="text-[11px] text-[#6B7280]">
                                Matched: {m.matchedSkills.join(", ") || "Relevant background"}
                              </p>
                            </div>
                            {m.profile.hasResume && (
                              <button
                                type="button"
                                onClick={() =>
                                  void handleDownloadResume(
                                    m.profile.uid,
                                    m.profile.resumeFileName
                                  )
                                }
                                className="text-[#1D4ED8] hover:underline shrink-0"
                              >
                                Resume
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Posted Openings List with Qualified Count & Expandable Candidate Drawer */}
                <div className="lg:col-span-7 space-y-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="relative flex-1 min-w-[220px]">
                      <Search className="w-4 h-4 text-[#6B7280] absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={hrJobSearchQ}
                        onChange={(e) => setHrJobSearchQ(e.target.value)}
                        placeholder="Search your openings by title, skill, or description..."
                        className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-[#E2E4E9] rounded-lg"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        companyToken &&
                        void loadHrDashboard(companyToken, {
                          q: hrJobSearchQ,
                          customJd: customJdText,
                          customSkills: customJdSkills,
                        })
                      }
                      className="px-4 py-2 text-xs font-medium border border-[#E2E4E9] bg-white text-[#111318] rounded-lg hover:bg-[#F1F3F6]"
                    >
                      Search Openings
                    </button>
                  </div>

                  {loadingDashboard ? (
                    <div className="bg-white border border-[#E2E4E9] rounded-xl p-8 text-center text-xs text-[#6B7280]">
                      Calculating candidate qualifications...
                    </div>
                  ) : !dashboard || dashboard.jobs.length === 0 ? (
                    <div className="bg-white border border-[#E2E4E9] rounded-xl p-8 text-center space-y-2">
                      <p className="text-sm font-semibold text-[#111318]">
                        No job openings created yet
                      </p>
                      <p className="text-xs text-[#6B7280]">
                        Create a job opening above to automatically count how many candidates qualify and accept interest applications.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {dashboard.jobs.map((job) => {
                        const isExpanded = expandedJobId === job.id;
                        const isSharing = sharingJobId === job.id;
                        const jobShareUrl = getJobShareUrl(job.id);
                        const selectedShareProfile = shareTargetUid
                          ? profiles.find((p) => p.uid === shareTargetUid) || null
                          : null;
                        return (
                          <div
                            key={job.id}
                            className="bg-white border border-[#E2E4E9] rounded-xl p-5 space-y-3"
                          >
                            <div className="flex flex-wrap items-start justify-between gap-3">
                              <div>
                                <p className="text-xs font-mono text-[#6B7280]">
                                  {job.department} · {EMPLOYMENT_LABELS[job.employmentType]} ·{" "}
                                  {job.location} ·{" "}
                                  <span
                                    className={
                                      job.status === "open" ? "text-[#15803D]" : "text-[#DC2626]"
                                    }
                                  >
                                    {job.status === "open" ? "Open" : "Closed"}
                                  </span>
                                </p>
                                <h4 className="text-base font-semibold text-[#111318] mt-0.5">
                                  {job.title}
                                </h4>
                                <p className="text-[11px] text-[#6B7280] mt-0.5">
                                  Owner HR: {job.createdByHrName}
                                </p>
                              </div>
                              <div className="flex flex-wrap items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => handleToggleShareDrawer(job)}
                                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
                                    isSharing
                                      ? "bg-[#1D4ED8] border-[#1D4ED8] text-white"
                                      : "bg-white border-[#E2E4E9] text-[#111318] hover:border-[#1D4ED8] hover:text-[#1D4ED8]"
                                  }`}
                                >
                                  <Share2 className="w-3.5 h-3.5" />
                                  {isSharing ? "Close Share" : "Share Job"}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => void handleToggleJobStatus(job)}
                                  className="px-3 py-1.5 text-xs border border-[#E2E4E9] rounded-lg text-[#4A505C] hover:text-[#111318]"
                                >
                                  {job.status === "open" ? "Close Role" : "Reopen Role"}
                                </button>
                              </div>
                            </div>

                            <p className="text-xs text-[#4A505C] leading-relaxed">
                              {job.description}
                            </p>

                            {job.requiredSkills.length > 0 && (
                              <p className="text-xs text-[#374151]">
                                <span className="font-medium text-[#111318]">Required: </span>
                                {job.requiredSkills.join(" · ")}
                              </p>
                            )}

                            {/* Inline HR Share Job & Email Candidate Drawer */}
                            {isSharing && (
                              <div className="bg-[#F8FAFC] border border-[#CBD5E1] rounded-xl p-4 space-y-4">
                                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E4E9] pb-2.5">
                                  <p className="text-xs font-semibold text-[#111318]">
                                    Share &ldquo;{job.title}&rdquo; Link or Email Directly
                                  </p>
                                  <div className="flex flex-wrap items-center gap-2">
                                    <button
                                      type="button"
                                      onClick={() => void handleCopyJobLink(job)}
                                      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium bg-white border border-[#E2E4E9] rounded-md text-[#111318] hover:bg-[#F1F3F6]"
                                    >
                                      {copiedJobLinkId === job.id ? (
                                        <Check className="w-3 h-3 text-[#15803D]" />
                                      ) : (
                                        <Copy className="w-3 h-3 text-[#1D4ED8]" />
                                      )}
                                      {copiedJobLinkId === job.id ? "Link Copied" : "Copy Job Link"}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => void handleCopyJobPost(job)}
                                      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium bg-white border border-[#E2E4E9] rounded-md text-[#111318] hover:bg-[#F1F3F6]"
                                    >
                                      {copiedJobPostId === job.id ? (
                                        <Check className="w-3 h-3 text-[#15803D]" />
                                      ) : (
                                        <Copy className="w-3 h-3 text-[#4A505C]" />
                                      )}
                                      {copiedJobPostId === job.id ? "Post Copied" : "Copy Post"}
                                    </button>
                                  </div>
                                </div>

                                <div className="flex flex-wrap items-center gap-2 text-xs">
                                  <input
                                    type="text"
                                    readOnly
                                    value={jobShareUrl}
                                    className="flex-1 min-w-[200px] px-2.5 py-1.5 font-mono text-[11px] bg-white border border-[#E2E4E9] rounded-md text-[#374151]"
                                  />
                                  <a
                                    href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(
                                      jobShareUrl
                                    )}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="px-2.5 py-1.5 bg-white border border-[#E2E4E9] rounded-md text-[#111318] hover:border-[#1D4ED8]"
                                  >
                                    LinkedIn
                                  </a>
                                  <a
                                    href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(
                                      `${job.companyName} is hiring: ${job.title} (${job.location})`
                                    )}&url=${encodeURIComponent(jobShareUrl)}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="px-2.5 py-1.5 bg-white border border-[#E2E4E9] rounded-md text-[#111318] hover:border-[#1D4ED8]"
                                  >
                                    Share on X
                                  </a>
                                  <a
                                    href={`https://wa.me/?text=${encodeURIComponent(
                                      `${job.companyName} is hiring: ${job.title} (${job.location}) — ${jobShareUrl}`
                                    )}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="px-2.5 py-1.5 bg-white border border-[#E2E4E9] rounded-md text-[#111318] hover:border-[#1D4ED8]"
                                  >
                                    WhatsApp
                                  </a>
                                </div>

                                <form
                                  onSubmit={(e) => void handleSendShareJobEmail(e, job)}
                                  className="pt-3 border-t border-[#E2E4E9] space-y-3"
                                >
                                  <p className="text-xs font-medium text-[#111318]">
                                    Email Role Directly to a Candidate (with optional Resume Upload)
                                  </p>

                                  {shareEmailFeedback && (
                                    <div
                                      className={`text-xs px-3 py-2 rounded-md border ${
                                        shareEmailFeedback.type === "ok"
                                          ? "bg-[#F0FDF4] border-[#BBF7D0] text-[#15803D]"
                                          : "bg-[#FEF2F2] border-[#FECACA] text-[#B91C1C]"
                                      }`}
                                    >
                                      <p>{shareEmailFeedback.text}</p>
                                      {shareEmailFeedback.mailtoUrl && (
                                        <a
                                          href={shareEmailFeedback.mailtoUrl}
                                          className="inline-flex items-center gap-1 mt-1 font-medium underline"
                                        >
                                          Open Direct Email Draft <ExternalLink className="w-3 h-3" />
                                        </a>
                                      )}
                                    </div>
                                  )}

                                  <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                                    <div>
                                      <label className="block text-[11px] font-medium text-[#4A505C] mb-1">
                                        Select Portal Candidate (optional)
                                      </label>
                                      <select
                                        value={shareTargetUid}
                                        onChange={(e) => handleSelectShareCandidate(e.target.value)}
                                        className="w-full px-2.5 py-1.5 text-xs bg-white border border-[#E2E4E9] rounded-md"
                                      >
                                        <option value="">-- Enter custom email --</option>
                                        {profiles.map((p) => (
                                          <option key={p.uid} value={p.uid}>
                                            {p.displayName} {p.hasResume ? "(Resume Ready)" : ""}
                                          </option>
                                        ))}
                                      </select>
                                    </div>
                                    <div>
                                      <label className="block text-[11px] font-medium text-[#4A505C] mb-1">
                                        Recipient Email *
                                      </label>
                                      <input
                                        type="email"
                                        required
                                        value={shareRecipientEmail}
                                        onChange={(e) => setShareRecipientEmail(e.target.value)}
                                        placeholder="candidate@example.com"
                                        className="w-full px-2.5 py-1.5 text-xs bg-white border border-[#E2E4E9] rounded-md"
                                      />
                                    </div>
                                    <div>
                                      <label className="block text-[11px] font-medium text-[#4A505C] mb-1">
                                        Recipient Name
                                      </label>
                                      <input
                                        type="text"
                                        value={shareRecipientName}
                                        onChange={(e) => setShareRecipientName(e.target.value)}
                                        placeholder="Candidate name"
                                        className="w-full px-2.5 py-1.5 text-xs bg-white border border-[#E2E4E9] rounded-md"
                                      />
                                    </div>
                                  </div>

                                  {selectedShareProfile && (
                                    <div className="bg-white border border-[#E2E4E9] rounded-md p-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                                      <label className="inline-flex items-center gap-2 cursor-pointer">
                                        <input
                                          type="checkbox"
                                          checked={shareAttachResume}
                                          disabled={!selectedShareProfile.hasResume}
                                          onChange={(e) => setShareAttachResume(e.target.checked)}
                                          className="rounded border-[#D1D5DB]"
                                        />
                                        <span className="text-[#374151]">
                                          {selectedShareProfile.hasResume
                                            ? `Include candidate resume (${selectedShareProfile.resumeFileName})`
                                            : `No resume stored yet for ${selectedShareProfile.displayName}`}
                                        </span>
                                      </label>
                                      <label className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium border border-[#E2E4E9] rounded text-[#1D4ED8] hover:bg-[#F8FAFC] cursor-pointer">
                                        <Upload className="w-3 h-3" />
                                        {uploadingShareResume
                                          ? "Uploading..."
                                          : selectedShareProfile.hasResume
                                          ? "Replace Resume"
                                          : "Upload Resume for Candidate"}
                                        <input
                                          type="file"
                                          accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                                          disabled={uploadingShareResume}
                                          onChange={(e) => {
                                            const f = e.target.files?.[0];
                                            if (f) {
                                              void handleHrUploadCandidateResume(
                                                selectedShareProfile.uid,
                                                f,
                                                "share"
                                              );
                                            }
                                            e.target.value = "";
                                          }}
                                          className="hidden"
                                        />
                                      </label>
                                    </div>
                                  )}

                                  <div className="flex flex-wrap items-center gap-2">
                                    <input
                                      type="text"
                                      value={sharePersonalNote}
                                      onChange={(e) => setSharePersonalNote(e.target.value)}
                                      placeholder="Optional personal note to include in the email..."
                                      className="flex-1 min-w-[200px] px-2.5 py-1.5 text-xs bg-white border border-[#E2E4E9] rounded-md"
                                    />
                                    <button
                                      type="submit"
                                      disabled={sendingShareEmail}
                                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium bg-[#1D4ED8] text-white rounded-md hover:bg-[#1E40AF] disabled:opacity-50 whitespace-nowrap"
                                    >
                                      <Mail className="w-3.5 h-3.5" />
                                      {sendingShareEmail ? "Sending..." : "Email Job"}
                                    </button>
                                  </div>
                                </form>
                              </div>
                            )}

                            <div className="pt-3 border-t border-[#E2E4E9] flex flex-wrap items-center justify-between gap-3 text-xs">
                              <span className="font-mono tabular-nums text-[#1D4ED8] font-medium">
                                {job.qualifiedCount ?? 0} Qualified Candidates ·{" "}
                                {job.applicantCount ?? 0} Applications
                              </span>
                              <button
                                type="button"
                                onClick={() => setExpandedJobId(isExpanded ? null : job.id)}
                                className="font-medium text-[#111318] hover:text-[#1D4ED8]"
                              >
                                {isExpanded
                                  ? "Hide Qualifying Candidates"
                                  : "View Qualifying Candidates →"}
                              </button>
                            </div>

                            {isExpanded && (
                              <div className="pt-3 border-t border-[#E2E4E9] space-y-2.5">
                                {job.matchedCandidates.length === 0 ? (
                                  <p className="text-xs text-[#6B7280]">
                                    No candidates match all criteria for this role yet.
                                  </p>
                                ) : (
                                  job.matchedCandidates.map((m) => (
                                    <div
                                      key={m.profile.uid}
                                      className="bg-[#F8F9FA] border border-[#E2E4E9] rounded-lg p-3 flex flex-wrap items-center justify-between gap-3 text-xs"
                                    >
                                      <div className="space-y-0.5">
                                        <p className="font-semibold text-[#111318]">
                                          {m.profile.displayName}
                                          {m.hasApplied ? " · Applied" : ""}
                                        </p>
                                        <p className="text-[#4A505C]">
                                          {m.profile.submissions.length} projects ·{" "}
                                          {m.profile.ideas.length} ideas
                                          {m.matchedSkills.length > 0
                                            ? ` · Matched: ${m.matchedSkills.join(", ")}`
                                            : ""}
                                        </p>
                                      </div>
                                      <div className="flex flex-wrap items-center gap-2">
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setSharingJobId(job.id);
                                            handleSelectShareCandidate(m.profile.uid);
                                          }}
                                          className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-white border border-[#E2E4E9] rounded-md text-[#111318] hover:border-[#1D4ED8]"
                                        >
                                          <Mail className="w-3 h-3 text-[#1D4ED8]" />
                                          Email Role
                                        </button>
                                        {m.profile.hasResume && (
                                          <button
                                            type="button"
                                            onClick={() =>
                                              void handleDownloadResume(
                                                m.profile.uid,
                                                m.profile.resumeFileName
                                              )
                                            }
                                            className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-white border border-[#E2E4E9] rounded-md text-[#111318] hover:bg-[#F1F3F6]"
                                          >
                                            <Download className="w-3 h-3 text-[#1D4ED8]" />
                                            Resume
                                          </button>
                                        )}
                                        <button
                                          type="button"
                                          onClick={() => onSelectCandidate(m.profile.uid)}
                                          className="px-3 py-1.5 bg-[#1D4ED8] text-white rounded-md hover:bg-[#1E40AF]"
                                        >
                                          Inspect Profile &amp; Ideas
                                        </button>
                                      </div>
                                    </div>
                                  ))
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {hrSubTab === "applications" && (
            <section className="bg-white border border-[#E2E4E9] rounded-xl p-6 space-y-4">
              <div>
                <h3 className="text-base font-semibold text-[#111318]">
                  Candidate Interest &amp; Job Applications ({dashboard?.applications.length ?? 0})
                </h3>
                <p className="text-xs text-[#6B7280] mt-0.5">
                  Review each applicant&apos;s interest message, AI ideas, implemented showcase projects, and download their resume directly.
                </p>
              </div>

              {!dashboard || dashboard.applications.length === 0 ? (
                <p className="text-xs text-[#6B7280] py-6">
                  No candidates have applied to your openings yet.
                </p>
              ) : (
                <div className="divide-y divide-[#E2E4E9]">
                  {dashboard.applications.map((app) => {
                    const prof = app.candidateProfile;
                    return (
                      <div
                        key={app.id}
                        className="py-4 first:pt-0 last:pb-0 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                      >
                        <div className="space-y-1.5 max-w-2xl">
                          <p className="text-xs font-mono text-[#1D4ED8]">
                            Applied for: {app.jobTitle} ·{" "}
                            {new Date(app.createdAt).toLocaleDateString()}
                          </p>
                          <h4 className="text-base font-semibold text-[#111318]">
                            {app.candidateName}
                            {prof?.headline ? ` — ${prof.headline}` : ""}
                          </h4>
                          <p className="text-xs text-[#374151] leading-relaxed">
                            &ldquo;{app.interestNote}&rdquo;
                          </p>
                          {prof && (
                            <p className="text-xs text-[#6B7280]">
                              Portfolio: {prof.ideas.length} AI ideas · {prof.submissions.length}{" "}
                              projects
                              {prof.ideas.length > 0
                                ? ` · Top Idea: ${prof.ideas[0].title}`
                                : ""}
                            </p>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <select
                            value={app.status}
                            onChange={(e) =>
                              void handleApplicationStatusChange(
                                app.id,
                                e.target.value as JobApplication["status"]
                              )
                            }
                            className="px-3 py-1.5 text-xs border border-[#E2E4E9] rounded-lg bg-white"
                          >
                            <option value="expressed_interest">Expressed Interest</option>
                            <option value="reviewed">Reviewed</option>
                            <option value="shortlisted">Shortlisted</option>
                            <option value="interviewing">Interviewing</option>
                          </select>

                          {prof?.hasResume && (
                            <button
                              type="button"
                              onClick={() =>
                                void handleDownloadResume(prof.uid, prof.resumeFileName)
                              }
                              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium border border-[#E2E4E9] bg-white text-[#111318] rounded-lg hover:bg-[#F1F3F6]"
                            >
                              <Download className="w-3.5 h-3.5 text-[#1D4ED8]" />
                              Download Resume
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => onSelectCandidate(app.candidateUid)}
                            className="px-3.5 py-1.5 text-xs font-medium bg-[#111318] text-white rounded-lg hover:bg-[#272B35]"
                          >
                            View Profile &amp; Ideas
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {hrSubTab === "referrals" && (
            <section className="bg-white border border-[#E2E4E9] rounded-xl p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E2E4E9] pb-4">
                <div>
                  <h3 className="text-base font-semibold text-[#111318]">
                    Incoming Friend Referrals ({dashboard?.referrals?.length ?? 0})
                  </h3>
                  <p className="text-xs text-[#6B7280] mt-0.5">
                    Review referred candidates, download their attached resumes, inspect the referrer&apos;s portfolio, and update HR progress (Reviewed, Shortlisted, Interviewing, Hired, or Rejected).
                  </p>
                </div>

                <select
                  value={referralStatusFilter}
                  onChange={(e) => setReferralStatusFilter(e.target.value)}
                  className="px-3 py-1.5 text-xs border border-[#E2E4E9] rounded-lg bg-white"
                >
                  <option value="all">All Referral Stages</option>
                  <option value="submitted">Submitted</option>
                  <option value="under_review">Under HR Review</option>
                  <option value="shortlisted">Shortlisted</option>
                  <option value="interviewing">Interviewing</option>
                  <option value="hired">Hired</option>
                  <option value="rejected">Rejected</option>
                </select>
              </div>

              {!dashboard || !dashboard.referrals || dashboard.referrals.length === 0 ? (
                <p className="text-xs text-[#6B7280] py-6">
                  No friend referrals have been submitted to your roles or the general talent pool yet.
                </p>
              ) : (
                <div className="divide-y divide-[#E2E4E9]">
                  {dashboard.referrals
                    .filter((r) => referralStatusFilter === "all" || r.status === referralStatusFilter)
                    .map((ref) => {
                      const draftStatus = referralStatusDrafts[ref.id] || ref.status;
                      const draftNote =
                        referralNoteDrafts[ref.id] !== undefined
                          ? referralNoteDrafts[ref.id]
                          : ref.hrNotes;
                      return (
                        <div key={ref.id} className="py-5 first:pt-0 last:pb-0 space-y-4">
                          <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                            <div className="space-y-1.5 max-w-2xl">
                              <p className="text-xs font-mono text-[#1D4ED8]">
                                {ref.jobTitle} · {ref.companyName} · Referred{" "}
                                {new Date(ref.createdAt).toLocaleDateString()}
                              </p>
                              <h4 className="text-base font-semibold text-[#111318]">
                                {ref.friendName}{" "}
                                <span className={`text-xs font-mono ml-2 ${REFERRAL_STATUS_TEXT_CLASS[ref.status]}`}>
                                  [{REFERRAL_STATUS_LABELS[ref.status]}]
                                </span>
                              </h4>
                              <p className="text-xs font-mono text-[#4A505C]">
                                {ref.friendEmail}
                                {ref.friendPhone ? ` · ${ref.friendPhone}` : ""}
                              </p>
                              {ref.skills.length > 0 && (
                                <p className="text-xs text-[#374151]">
                                  <span className="font-medium text-[#111318]">Skills: </span>
                                  {ref.skills.join(" · ")}
                                </p>
                              )}
                              <p className="text-xs text-[#374151] leading-relaxed bg-[#F8F9FA] border border-[#E2E4E9] rounded-lg p-3">
                                <span className="font-medium text-[#111318]">Referrer Note: </span>
                                &ldquo;{ref.relationshipNote}&rdquo;
                              </p>
                              <div className="flex flex-wrap items-center gap-4 text-xs pt-1">
                                <button
                                  type="button"
                                  onClick={() => onSelectCandidate(ref.referrerUid)}
                                  className="text-[#1D4ED8] hover:underline font-medium"
                                >
                                  Referred by: {ref.referrerName} (View Referrer Profile) →
                                </button>
                                {ref.friendLinkedinUrl && (
                                  <a
                                    href={ref.friendLinkedinUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 text-[#111318] hover:text-[#1D4ED8]"
                                  >
                                    Friend LinkedIn <ExternalLink className="w-3 h-3" />
                                  </a>
                                )}
                              </div>
                            </div>

                            <div className="w-full lg:w-80 space-y-2.5 bg-[#F8F9FA] border border-[#E2E4E9] rounded-xl p-4 shrink-0">
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-semibold text-[#111318]">
                                  Update HR Progress
                                </span>
                                {ref.hasResume && (
                                  <button
                                    type="button"
                                    disabled={downloadingReferralId === ref.id}
                                    onClick={() =>
                                      void handleDownloadReferralResume(ref.id, ref.resumeFileName)
                                    }
                                    className="inline-flex items-center gap-1 text-xs font-medium text-[#1D4ED8] hover:underline disabled:opacity-50"
                                  >
                                    <Download className="w-3.5 h-3.5" />
                                    {downloadingReferralId === ref.id
                                      ? "Downloading..."
                                      : "Resume"}
                                  </button>
                                )}
                              </div>

                              <select
                                value={draftStatus}
                                onChange={(e) =>
                                  setReferralStatusDrafts((prev) => ({
                                    ...prev,
                                    [ref.id]: e.target.value as ReferralStatus,
                                  }))
                                }
                                className="w-full px-3 py-1.5 text-xs border border-[#E2E4E9] rounded-lg bg-white"
                              >
                                <option value="submitted">Submitted</option>
                                <option value="under_review">Under HR Review</option>
                                <option value="shortlisted">Shortlisted</option>
                                <option value="interviewing">Interviewing</option>
                                <option value="hired">Hired</option>
                                <option value="rejected">Rejected</option>
                              </select>

                              <textarea
                                rows={2}
                                value={draftNote}
                                onChange={(e) =>
                                  setReferralNoteDrafts((prev) => ({
                                    ...prev,
                                    [ref.id]: e.target.value,
                                  }))
                                }
                                placeholder="HR feedback or next-step note visible to the referring candidate..."
                                className="w-full px-3 py-1.5 text-xs border border-[#E2E4E9] rounded-lg bg-white"
                              />

                              <button
                                type="button"
                                disabled={updatingReferralId === ref.id}
                                onClick={() => void handleUpdateReferralProgress(ref)}
                                className="w-full px-3.5 py-2 text-xs font-medium bg-[#111318] text-white rounded-lg hover:bg-[#272B35] disabled:opacity-50"
                              >
                                {updatingReferralId === ref.id
                                  ? "Saving Progress..."
                                  : "Save Review & Notify Referrer"}
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                </div>
              )}
            </section>
          )}

          {hrSubTab === "team" && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <form
                onSubmit={handleAddHrMember}
                className="lg:col-span-5 bg-white border border-[#E2E4E9] rounded-xl p-6 space-y-4"
              >
                <div className="flex items-center gap-2 border-b border-[#E2E4E9] pb-3">
                  <UserPlus className="w-4 h-4 text-[#1D4ED8]" />
                  <h3 className="text-base font-semibold text-[#111318]">Add HR Person</h3>
                </div>
                <p className="text-xs text-[#6B7280]">
                  Added HR recruiters can sign in via Company / HR Login to manage job openings, inspect candidate profiles and AI ideas, and download resumes.
                </p>
                <div>
                  <label className="block text-xs font-medium text-[#374151] mb-1">
                    HR Person Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={hrName}
                    onChange={(e) => setHrName(e.target.value)}
                    placeholder="e.g., Meera Nair"
                    className="w-full px-3 py-2 text-sm border border-[#E2E4E9] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#374151] mb-1">
                    HR Work Email *
                  </label>
                  <input
                    type="email"
                    required
                    value={hrEmail}
                    onChange={(e) => setHrEmail(e.target.value)}
                    placeholder="meera.hr@company.com"
                    className="w-full px-3 py-2 text-sm border border-[#E2E4E9] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#374151] mb-1">
                    HR Role / Title
                  </label>
                  <input
                    type="text"
                    value={hrRoleTitle}
                    onChange={(e) => setHrRoleTitle(e.target.value)}
                    placeholder="Technical Recruiter"
                    className="w-full px-3 py-2 text-sm border border-[#E2E4E9] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#374151] mb-1">
                    Login Password (min 6 chars) *
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={hrPassword}
                    onChange={(e) => setHrPassword(e.target.value)}
                    placeholder="Set HR login password"
                    className="w-full px-3 py-2 text-sm border border-[#E2E4E9] rounded-lg"
                  />
                </div>
                <button
                  type="submit"
                  disabled={addingHr}
                  className="w-full px-4 py-2.5 text-xs font-medium bg-[#1D4ED8] text-white rounded-lg hover:bg-[#1E40AF] disabled:opacity-50"
                >
                  {addingHr ? "Adding HR Person..." : "Add HR Team Member"}
                </button>
              </form>

              <div className="lg:col-span-7 bg-white border border-[#E2E4E9] rounded-xl p-6 space-y-4">
                <div className="flex items-center gap-2 border-b border-[#E2E4E9] pb-3">
                  <Users className="w-4 h-4 text-[#1D4ED8]" />
                  <h3 className="text-base font-semibold text-[#111318]">
                    Company HR Directory ({(dashboard?.hrMembers.length ?? 0) + 1})
                  </h3>
                </div>

                <div className="divide-y divide-[#E2E4E9] text-xs">
                  <div className="py-3 flex items-center justify-between gap-3">
                    <div>
                      <p className="font-semibold text-[#111318]">
                        {companyAccount.contactName} (Primary Company Account)
                      </p>
                      <p className="font-mono text-[#6B7280]">{companyAccount.email}</p>
                    </div>
                    <span className="font-mono text-[#15803D]">Owner</span>
                  </div>

                  {dashboard?.hrMembers.map((member) => (
                    <div
                      key={member.id}
                      className="py-3 flex items-center justify-between gap-3"
                    >
                      <div>
                        <p className="font-semibold text-[#111318]">
                          {member.name} · {member.roleTitle}
                        </p>
                        <p className="font-mono text-[#6B7280]">{member.email}</p>
                      </div>
                      {companyAccount.hrPerson?.id !== member.id && (
                        <button
                          type="button"
                          onClick={() => void handleRemoveHrMember(member.id)}
                          className="inline-flex items-center gap-1 text-[#DC2626] hover:underline"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Remove
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      ) : activeHubTab === "jobs" ? (
        /* Candidate & Public Job Openings Board + Express Interest */
        <div className="space-y-6">
          {jobApplyFeedback && (
            <div
              className={`text-xs px-4 py-3 rounded-lg border ${
                jobApplyFeedback.type === "ok"
                  ? "bg-[#F0FDF4] border-[#BBF7D0] text-[#15803D]"
                  : "bg-[#FEF2F2] border-[#FECACA] text-[#B91C1C]"
              }`}
            >
              {jobApplyFeedback.text}
            </div>
          )}

          {/* Job Search Bar */}
          <div className="bg-white border border-[#E2E4E9] rounded-xl p-4 grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
            <div className="md:col-span-5 relative">
              <Search className="w-4 h-4 text-[#6B7280] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={jobSearchQ}
                onChange={(e) => setJobSearchQ(e.target.value)}
                placeholder="Search jobs by title, skill, or company..."
                className="w-full pl-9 pr-3 py-2 text-xs border border-[#E2E4E9] rounded-lg"
              />
            </div>
            <div className="md:col-span-3">
              <input
                type="text"
                value={jobLocationQ}
                onChange={(e) => setJobLocationQ(e.target.value)}
                placeholder="Filter location (e.g., Remote)"
                className="w-full px-3 py-2 text-xs border border-[#E2E4E9] rounded-lg"
              />
            </div>
            <div className="md:col-span-2">
              <select
                value={jobTypeFilter}
                onChange={(e) => setJobTypeFilter(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-[#E2E4E9] rounded-lg bg-white"
              >
                <option value="all">All Role Types</option>
                <option value="full_time">Full-Time</option>
                <option value="contract">Contract</option>
                <option value="internship">Internship</option>
                <option value="cofounder">Co-Founder</option>
              </select>
            </div>
            <div className="md:col-span-2">
              <button
                type="button"
                onClick={() => void loadJobsBoard()}
                className="w-full px-4 py-2 text-xs font-medium bg-[#111318] text-white rounded-lg hover:bg-[#272B35]"
              >
                Search Jobs
              </button>
            </div>
          </div>

          {/* Express Interest Application Drawer */}
          {applyingJob && (
            <form
              onSubmit={handleSubmitJobApplication}
              className="bg-white border border-[#1D4ED8]/40 rounded-2xl p-6 space-y-4"
            >
              <div className="flex items-start justify-between gap-3 border-b border-[#E2E4E9] pb-3">
                <div>
                  <p className="text-xs font-mono text-[#1D4ED8]">
                    Express Interest · {applyingJob.companyName}
                  </p>
                  <h3 className="text-lg font-semibold text-[#111318] mt-0.5">
                    Apply for {applyingJob.title}
                  </h3>
                  <p className="text-xs text-[#6B7280]">
                    Your Career Profile, Resume ({candResumeName || "not uploaded yet"}), and AI Ideas will be shared with {applyingJob.createdByHrName}.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setApplyingJob(null)}
                  className="text-xs text-[#6B7280] hover:text-[#111318]"
                >
                  Cancel
                </button>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#374151] mb-1">
                  Why are you interested in this role? *
                </label>
                <textarea
                  rows={3}
                  required
                  value={interestNote}
                  onChange={(e) => setInterestNote(e.target.value)}
                  placeholder="Highlight your relevant AI agent implementations, ideas, and how they connect to this role..."
                  className="w-full px-3 py-2 text-sm border border-[#E2E4E9] rounded-lg"
                />
              </div>

              {myCareerIdeas.length > 0 && (
                <div className="space-y-1.5">
                  <p className="text-xs font-medium text-[#374151]">
                    Highlight Your AI Ideas for HR Review
                  </p>
                  <div className="flex flex-wrap gap-3 text-xs">
                    {myCareerIdeas.map((idea) => (
                      <label key={idea.id} className="inline-flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={selectedIdeaIds.includes(idea.id)}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setSelectedIdeaIds((prev) => [...prev, idea.id]);
                            } else {
                              setSelectedIdeaIds((prev) => prev.filter((id) => id !== idea.id));
                            }
                          }}
                        />
                        <span>{idea.title}</span>
                      </label>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="submit"
                  disabled={submittingApplication}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 text-xs font-medium bg-[#1D4ED8] text-white rounded-lg hover:bg-[#1E40AF] disabled:opacity-50"
                >
                  <Send className="w-3.5 h-3.5" />
                  {submittingApplication ? "Submitting..." : "Express Interest & Share Profile"}
                </button>
              </div>
            </form>
          )}

          {sharedJobParamId && (() => {
            const spotlight = jobsList.find((j) => j.id === sharedJobParamId);
            if (!spotlight) return null;
            return (
              <div className="bg-[#F8FAFC] border border-[#1D4ED8]/40 rounded-2xl p-6 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-mono text-[#1D4ED8]">
                      Shared Job Opening · {spotlight.companyName} · {spotlight.location}
                    </p>
                    <h3 className="text-xl font-semibold text-[#111318] mt-1">
                      {spotlight.title}
                    </h3>
                    <p className="text-xs text-[#6B7280] mt-0.5">
                      Hiring HR: {spotlight.createdByHrName} · {spotlight.department} ·{" "}
                      {EMPLOYMENT_LABELS[spotlight.employmentType]}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setSharedJobParamId(null);
                      if (typeof window !== "undefined") {
                        window.history.replaceState({}, "", "/career");
                      }
                    }}
                    className="text-xs text-[#6B7280] hover:text-[#111318]"
                  >
                    Dismiss Highlight
                  </button>
                </div>
                <p className="text-sm text-[#374151] leading-relaxed">{spotlight.description}</p>
                <div className="flex flex-wrap items-center gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => void handleOpenApplyModal(spotlight)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-[#1D4ED8] text-white rounded-lg hover:bg-[#1E40AF]"
                  >
                    Express Interest &amp; Apply
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleQuickReferForJob(spotlight)}
                    className="px-3 py-2 text-xs font-medium bg-white border border-[#E2E4E9] text-[#111318] rounded-lg hover:bg-[#F1F3F6]"
                  >
                    Refer Friend
                  </button>
                </div>
              </div>
            );
          })()}

          {loadingJobs ? (
            <div className="bg-white border border-[#E2E4E9] rounded-xl p-12 text-center text-sm text-[#6B7280]">
              Loading open AI builder positions...
            </div>
          ) : jobsList.length === 0 ? (
            <div className="bg-white border border-[#E2E4E9] rounded-xl p-12 text-center space-y-3">
              <Briefcase className="w-6 h-6 text-[#1D4ED8] mx-auto" />
              <h2 className="text-lg font-semibold text-[#111318]">No Matching Job Openings Yet</h2>
              <p className="text-sm text-[#4A505C] max-w-md mx-auto">
                Registered companies and HR teams post AI builder roles here. Try adjusting your search filters or check back as new roles go live.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {jobsList.map((job) => (
                <article
                  key={job.id}
                  className="bg-white border border-[#E2E4E9] rounded-xl p-6 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3">
                    <p className="text-xs font-mono text-[#1D4ED8]">
                      {job.companyName} · {EMPLOYMENT_LABELS[job.employmentType]} · {job.location}
                    </p>
                    <div>
                      <h3 className="text-lg font-semibold text-[#111318]">{job.title}</h3>
                      <p className="text-xs text-[#6B7280] mt-0.5">
                        Hiring HR: {job.createdByHrName} · {job.department}
                      </p>
                    </div>
                    <p className="text-sm text-[#4A505C] leading-relaxed">{job.description}</p>
                    {job.requiredSkills.length > 0 && (
                      <p className="text-xs text-[#111318]">
                        <span className="font-medium">Skills: </span>
                        {job.requiredSkills.join(" · ")}
                      </p>
                    )}
                    <p className="text-xs font-mono text-[#6B7280]">
                      {job.minProjectsCount > 0 ? `Min ${job.minProjectsCount} projects · ` : ""}
                      {job.requireCertifiedProject ? "Certified Showcase preferred · " : ""}
                      {job.requireResume ? "Resume required" : "Portfolio review"}
                    </p>
                  </div>

                  <div className="pt-4 border-t border-[#E2E4E9] flex flex-wrap items-center justify-between gap-3 text-xs">
                    <span className="text-[#6B7280] font-mono tabular-nums">
                      {job.applicantCount ?? 0} interested
                    </span>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => void handleCopyJobLink(job)}
                        className="inline-flex items-center gap-1 px-2.5 py-2 font-medium border border-[#E2E4E9] text-[#111318] rounded-lg hover:bg-[#F1F3F6]"
                      >
                        {copiedJobLinkId === job.id ? (
                          <Check className="w-3 h-3 text-[#15803D]" />
                        ) : (
                          <Share2 className="w-3 h-3 text-[#1D4ED8]" />
                        )}
                        {copiedJobLinkId === job.id ? "Copied Link" : "Share"}
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleQuickReferForJob(job)}
                        className="px-3 py-2 font-medium border border-[#E2E4E9] text-[#111318] rounded-lg hover:bg-[#F1F3F6]"
                      >
                        Refer Friend
                      </button>
                      {job.alreadyApplied ? (
                        <span className="inline-flex items-center gap-1 font-medium text-[#15803D]">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Interest Submitted ({job.applicationStatus || "expressed"})
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => void handleOpenApplyModal(job)}
                          className="inline-flex items-center gap-1.5 px-4 py-2 font-medium bg-[#1D4ED8] text-white rounded-lg hover:bg-[#1E40AF]"
                        >
                          Express Interest &amp; Apply
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      ) : activeHubTab === "referrals" ? (
        /* Candidate Refer a Friend & Track Reference Progress */
        <div className="space-y-8">
          {!user ? (
            <div className="bg-white border border-[#E2E4E9] rounded-2xl p-10 text-center space-y-4">
              <UserPlus className="w-7 h-7 text-[#1D4ED8] mx-auto" />
              <h2 className="text-xl font-semibold text-[#111318]">
                Refer Friends &amp; Track HR Review Progress
              </h2>
              <p className="text-sm text-[#4A505C] max-w-lg mx-auto">
                Sign in with your candidate Google account to submit references, upload your friend&apos;s PDF/DOCX resume, and track live HR status updates from review to shortlist or offer.
              </p>
              <button
                type="button"
                onClick={() => void onSignInCandidate()}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-medium bg-[#1D4ED8] text-white rounded-lg hover:bg-[#1E40AF]"
              >
                Sign In to Refer a Friend
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* Left Form: Refer Friend & Upload Resume */}
              <form
                onSubmit={handleSubmitFriendReferral}
                className="lg:col-span-5 bg-white border border-[#E2E4E9] rounded-2xl p-6 space-y-4"
              >
                <div className="border-b border-[#E2E4E9] pb-3">
                  <p className="text-xs font-mono text-[#1D4ED8]">Candidate Referral Desk</p>
                  <h2 className="text-lg font-semibold text-[#111318] mt-0.5">
                    Refer a Friend &amp; Upload Resume
                  </h2>
                  <p className="text-xs text-[#6B7280] mt-1">
                    Submit your friend for a specific open role or into the open AI builder pool, and track when HR reviews, shortlists, interviews, or hires them.
                  </p>
                </div>

                {referralFeedback && (
                  <div
                    className={`text-xs px-3.5 py-2.5 rounded-lg border ${
                      referralFeedback.type === "ok"
                        ? "bg-[#F0FDF4] border-[#BBF7D0] text-[#15803D]"
                        : "bg-[#FEF2F2] border-[#FECACA] text-[#B91C1C]"
                    }`}
                  >
                    {referralFeedback.text}
                  </div>
                )}

                <div>
                  <label className="block text-xs font-medium text-[#374151] mb-1">
                    Target Open Role (Optional)
                  </label>
                  <select
                    value={friendJobId}
                    onChange={(e) => setFriendJobId(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-[#E2E4E9] rounded-lg bg-white"
                  >
                    <option value="">General AI Talent Pool (Visible to All Companies)</option>
                    {jobsList.map((job) => (
                      <option key={job.id} value={job.id}>
                        {job.title} — {job.companyName} ({job.createdByHrName})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[#374151] mb-1">
                      Friend Full Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={friendName}
                      onChange={(e) => setFriendName(e.target.value)}
                      placeholder="e.g., Rohan Kulkarni"
                      className="w-full px-3 py-2 text-sm border border-[#E2E4E9] rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#374151] mb-1">
                      Friend Email *
                    </label>
                    <input
                      type="email"
                      required
                      value={friendEmail}
                      onChange={(e) => setFriendEmail(e.target.value)}
                      placeholder="rohan@example.com"
                      className="w-full px-3 py-2 text-sm font-mono border border-[#E2E4E9] rounded-lg"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[#374151] mb-1">
                      Phone (Optional)
                    </label>
                    <input
                      type="text"
                      value={friendPhone}
                      onChange={(e) => setFriendPhone(e.target.value)}
                      placeholder="+91 98..."
                      className="w-full px-3 py-2 text-sm font-mono border border-[#E2E4E9] rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#374151] mb-1">
                      LinkedIn URL (Optional)
                    </label>
                    <input
                      type="url"
                      value={friendLinkedin}
                      onChange={(e) => setFriendLinkedin(e.target.value)}
                      placeholder="https://linkedin.com/in/..."
                      className="w-full px-3 py-2 text-sm font-mono border border-[#E2E4E9] rounded-lg"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#374151] mb-1">
                    Key Skills (comma separated)
                  </label>
                  <input
                    type="text"
                    value={friendSkillsText}
                    onChange={(e) => setFriendSkillsText(e.target.value)}
                    placeholder="Python, LangGraph, FastAPI, React"
                    className="w-full px-3 py-2 text-sm border border-[#E2E4E9] rounded-lg"
                  />
                </div>

                {/* Upload Friend's Resume */}
                <div className="bg-[#F8F9FA] border border-[#E2E4E9] rounded-xl p-3.5 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-xs">
                      <p className="font-semibold text-[#111318]">
                        Friend&apos;s Resume (PDF, DOC, DOCX · Max 8 MB)
                      </p>
                      <p className="text-[#6B7280] mt-0.5">
                        {stagedResumeName
                          ? `Attached: ${stagedResumeName} (${formatBytes(stagedResumeSize)})`
                          : "Optional — attach their resume for faster HR shortlisting."}
                      </p>
                    </div>
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white border border-[#E2E4E9] text-[#111318] rounded-lg hover:bg-[#F1F3F6] cursor-pointer">
                      <Upload className="w-3.5 h-3.5 text-[#1D4ED8]" />
                      {uploadingFriendResume
                        ? "Uploading..."
                        : stagedResumeName
                        ? "Replace"
                        : "Upload Resume"}
                      <input
                        type="file"
                        accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                        disabled={uploadingFriendResume}
                        onChange={handleFriendResumeSelect}
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#374151] mb-1">
                    How You Know Them &amp; Why You Recommend Them *
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={friendNote}
                    onChange={(e) => setFriendNote(e.target.value)}
                    placeholder="Describe projects you shipped together, technical strengths, and why HR should interview them..."
                    className="w-full px-3 py-2 text-sm border border-[#E2E4E9] rounded-lg"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submittingReferral || uploadingFriendResume}
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 text-xs font-medium bg-[#1D4ED8] text-white rounded-lg hover:bg-[#1E40AF] disabled:opacity-50"
                >
                  <Send className="w-3.5 h-3.5" />
                  {submittingReferral ? "Submitting Referral..." : "Submit Friend Referral"}
                </button>
              </form>

              {/* Right Column: Live Referral Progress Tracker */}
              <div className="lg:col-span-7 space-y-4">
                <div className="bg-white border border-[#E2E4E9] rounded-2xl p-6 space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E4E9] pb-3">
                    <div>
                      <h2 className="text-lg font-semibold text-[#111318]">
                        Tracked Friend References ({myReferrals.length})
                      </h2>
                      <p className="text-xs text-[#6B7280]">
                        Live status milestones, HR reviewer feedback notes, and complete update history.
                      </p>
                    </div>
                  </div>

                  {myReferrals.length === 0 ? (
                    <div className="py-10 text-center space-y-2">
                      <p className="text-sm font-medium text-[#111318]">
                        No friend referrals submitted yet
                      </p>
                      <p className="text-xs text-[#6B7280] max-w-md mx-auto">
                        Use the form on the left to refer a peer or upload their resume. Every HR review, shortlist, interview, or decision appears here in real time.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {myReferrals.map((ref) => {
                        const activeIdx = REFERRAL_STAGE_ORDER.indexOf(ref.status);
                        const isHistoryOpen = expandedHistoryRefId === ref.id;
                        return (
                          <article
                            key={ref.id}
                            className="border border-[#E2E4E9] rounded-xl p-5 space-y-4"
                          >
                            <div className="flex flex-wrap items-start justify-between gap-3">
                              <div>
                                <p className="text-xs font-mono text-[#1D4ED8]">
                                  {ref.jobTitle} · {ref.companyName}
                                </p>
                                <h3 className="text-base font-semibold text-[#111318] mt-0.5">
                                  {ref.friendName}
                                </h3>
                                <p className="text-xs font-mono text-[#6B7280]">
                                  {ref.friendEmail}
                                  {ref.friendPhone ? ` · ${ref.friendPhone}` : ""}
                                </p>
                              </div>

                              <div className="text-right space-y-1">
                                <span
                                  className={`text-xs font-mono font-semibold ${REFERRAL_STATUS_TEXT_CLASS[ref.status]}`}
                                >
                                  Status: {REFERRAL_STATUS_LABELS[ref.status]}
                                </span>
                                <p className="text-[11px] font-mono text-[#6B7280] tabular-nums">
                                  Updated {new Date(ref.updatedAt).toLocaleDateString()}
                                </p>
                              </div>
                            </div>

                            {/* Stage Progress Stepper */}
                            {ref.status === "rejected" ? (
                              <div className="bg-[#FEF2F2] border border-[#FECACA] rounded-lg px-3.5 py-2.5 text-xs text-[#B91C1C]">
                                Application Closed / Not Selected
                                {ref.reviewedByHrName
                                  ? ` by ${ref.reviewedByHrName}${
                                      ref.reviewedByCompanyName
                                        ? ` (${ref.reviewedByCompanyName})`
                                        : ""
                                    }`
                                  : ""}
                              </div>
                            ) : (
                              <div className="grid grid-cols-5 gap-1.5 text-[11px] font-mono">
                                {REFERRAL_STAGE_ORDER.map((stage, idx) => {
                                  const reached = activeIdx >= idx;
                                  return (
                                    <div
                                      key={stage}
                                      className={`px-2 py-1.5 rounded-md border text-center truncate ${
                                        reached
                                          ? "bg-[#EFF6FF] border-[#93C5FD] text-[#1D4ED8] font-medium"
                                          : "bg-[#F8F9FA] border-[#E2E4E9] text-[#9CA3AF]"
                                      }`}
                                    >
                                      {REFERRAL_STATUS_LABELS[stage]}
                                    </div>
                                  );
                                })}
                              </div>
                            )}

                            {ref.hrNotes && (
                              <div className="bg-[#F8F9FA] border border-[#E2E4E9] rounded-lg p-3 text-xs text-[#374151]">
                                <span className="font-semibold text-[#111318]">
                                  HR Feedback
                                  {ref.reviewedByHrName ? ` (${ref.reviewedByHrName})` : ""}:{" "}
                                </span>
                                {ref.hrNotes}
                              </div>
                            )}

                            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#F1F3F6] text-xs">
                              <div className="flex flex-wrap items-center gap-3 text-[#6B7280]">
                                {ref.hasResume && (
                                  <button
                                    type="button"
                                    disabled={downloadingReferralId === ref.id}
                                    onClick={() =>
                                      void handleDownloadReferralResume(ref.id, ref.resumeFileName)
                                    }
                                    className="inline-flex items-center gap-1 text-[#1D4ED8] hover:underline font-medium"
                                  >
                                    <Download className="w-3.5 h-3.5" />
                                    {downloadingReferralId === ref.id
                                      ? "Downloading..."
                                      : ref.resumeFileName || "Friend Resume"}
                                  </button>
                                )}
                                {ref.skills.length > 0 && (
                                  <span>Skills: {ref.skills.join(" · ")}</span>
                                )}
                              </div>

                              <button
                                type="button"
                                onClick={() =>
                                  setExpandedHistoryRefId(isHistoryOpen ? null : ref.id)
                                }
                                className="font-medium text-[#111318] hover:text-[#1D4ED8]"
                              >
                                {isHistoryOpen
                                  ? "Hide Progress Timeline"
                                  : `Progress Timeline (${ref.statusHistory.length})`}
                              </button>
                            </div>

                            {isHistoryOpen && ref.statusHistory.length > 0 && (
                              <div className="pt-3 border-t border-[#E2E4E9] space-y-2 text-xs">
                                {ref.statusHistory.map((item, idx) => (
                                  <div
                                    key={`${ref.id}_hist_${idx}`}
                                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 bg-[#F8F9FA] rounded-lg px-3 py-2"
                                  >
                                    <div>
                                      <span
                                        className={`font-mono font-medium mr-2 ${REFERRAL_STATUS_TEXT_CLASS[item.status]}`}
                                      >
                                        {REFERRAL_STATUS_LABELS[item.status]}
                                      </span>
                                      <span className="text-[#374151]">{item.note}</span>
                                    </div>
                                    <span className="text-[11px] font-mono text-[#6B7280] shrink-0">
                                      {item.updatedBy}
                                      {item.companyName ? ` (${item.companyName})` : ""} ·{" "}
                                      {new Date(item.updatedAt).toLocaleString()}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            )}
                          </article>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      ) : (
        /* Career Talent Directory View (/career) with Requirement Filtering */
        <div className="space-y-6">
          {/* Multi-criteria Requirement Filter Bar */}
          <div className="bg-white border border-[#E2E4E9] rounded-xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#4A505C]">
              <span className="inline-flex items-center gap-1.5 font-medium text-[#111318]">
                <Filter className="w-3.5 h-3.5 text-[#1D4ED8]" />
                Filter Candidates by Requirements
              </span>
              <span className="font-mono tabular-nums text-[#6B7280]">
                {filteredProfiles.length} of {profiles.length} Builders Match
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="relative">
                <Search className="w-4 h-4 text-[#6B7280] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Keyword, name, idea, or project..."
                  className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-[#E2E4E9] rounded-lg focus:outline-none focus:border-[#1D4ED8]"
                />
              </div>
              <input
                type="text"
                value={skillFilter}
                onChange={(e) => setSkillFilter(e.target.value)}
                placeholder="Required skills (e.g. Python, React)"
                className="w-full px-3 py-2 text-xs bg-white border border-[#E2E4E9] rounded-lg focus:outline-none focus:border-[#1D4ED8]"
              />
              <input
                type="text"
                value={locationFilter}
                onChange={(e) => setLocationFilter(e.target.value)}
                placeholder="Location (e.g. Bengaluru, Remote)"
                className="w-full px-3 py-2 text-xs bg-white border border-[#E2E4E9] rounded-lg focus:outline-none focus:border-[#1D4ED8]"
              />
              <select
                value={availabilityFilter}
                onChange={(e) => setAvailabilityFilter(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-white border border-[#E2E4E9] rounded-lg"
              >
                <option value="all">All Availability</option>
                <option value="open_to_work">Open to Full-Time Roles</option>
                <option value="freelance">Consulting / Contracts</option>
                <option value="cofounder">Co-Founder / Partnerships</option>
              </select>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs text-[#374151]">
              <div className="flex flex-wrap items-center gap-5">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={resumeOnlyFilter}
                    onChange={(e) => setResumeOnlyFilter(e.target.checked)}
                    className="rounded border-[#D1D5DB]"
                  />
                  Resume Uploaded Only
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={certifiedOnlyFilter}
                    onChange={(e) => setCertifiedOnlyFilter(e.target.checked)}
                    className="rounded border-[#D1D5DB]"
                  />
                  Certified Agent Project Only
                </label>
                {dashboard && dashboard.jobs.length > 0 && (
                  <select
                    value={matchJobIdFilter}
                    onChange={(e) => setMatchJobIdFilter(e.target.value)}
                    className="px-2.5 py-1.5 text-xs border border-[#E2E4E9] rounded-lg bg-white"
                  >
                    <option value="">Match Against All Candidates</option>
                    {dashboard.jobs.map((j) => (
                      <option key={j.id} value={j.id}>
                        Qualifies for: {j.title} ({j.qualifiedCount ?? 0})
                      </option>
                    ))}
                  </select>
                )}
              </div>

              {(searchQuery ||
                skillFilter ||
                locationFilter ||
                availabilityFilter !== "all" ||
                resumeOnlyFilter ||
                certifiedOnlyFilter ||
                matchJobIdFilter) && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("");
                    setSkillFilter("");
                    setLocationFilter("");
                    setAvailabilityFilter("all");
                    setResumeOnlyFilter(false);
                    setCertifiedOnlyFilter(false);
                    setMatchJobIdFilter("");
                  }}
                  className="text-xs text-[#1D4ED8] hover:underline font-medium"
                >
                  Clear Filters
                </button>
              )}
            </div>
          </div>

          {resumeActionError && (
            <div className="bg-[#FEF2F2] border border-[#FECACA] text-[#B91C1C] text-xs px-4 py-3 rounded-lg">
              {resumeActionError}
            </div>
          )}

          {loadingProfiles ? (
            <div className="bg-white border border-[#E2E4E9] rounded-xl p-12 text-center text-sm text-[#6B7280]">
              Loading Career Showcase portfolios...
            </div>
          ) : filteredProfiles.length === 0 ? (
            <div className="bg-white border border-[#E2E4E9] rounded-xl p-12 text-center space-y-3">
              <Briefcase className="w-6 h-6 text-[#1D4ED8] mx-auto" />
              <h2 className="text-lg font-semibold text-[#111318]">
                No Candidate Career Portfolios Match Filters
              </h2>
              <p className="text-sm text-[#4A505C] max-w-md mx-auto">
                Adjust your skill, resume, or availability filters, or check back once builders publish AI ideas and showcase projects.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredProfiles.map((profile) => {
                const topProject = profile.submissions[0];
                const topIdea = profile.ideas[0];
                return (
                  <article
                    key={profile.uid}
                    className="bg-white border border-[#E2E4E9] hover:border-[#1D4ED8]/60 rounded-xl p-6 flex flex-col justify-between gap-5 transition-colors"
                  >
                    <div
                      onClick={() => onSelectCandidate(profile.uid)}
                      className="space-y-3 cursor-pointer"
                    >
                      <p className="text-xs font-mono text-[#1D4ED8] truncate">
                        {AVAILABILITY_LABELS[profile.availability]}
                        {profile.location ? ` · ${profile.location}` : ""}
                      </p>
                      <div>
                        <h3 className="text-lg font-semibold text-[#111318]">
                          {profile.displayName}
                        </h3>
                        <p className="text-xs text-[#4A505C] mt-0.5">{profile.headline}</p>
                      </div>

                      {profile.skills.length > 0 && (
                        <p className="text-xs text-[#6B7280] line-clamp-2">
                          {profile.skills.slice(0, 6).join(" · ")}
                        </p>
                      )}

                      {(topProject || topIdea) && (
                        <div className="bg-[#F8F9FA] border border-[#E2E4E9] rounded-lg p-3 space-y-1 text-xs">
                          <p className="font-medium text-[#111318] truncate">
                            Featured: {topProject ? topProject.projectTitle : topIdea?.title}
                          </p>
                          <p className="text-[#4A505C] line-clamp-2">
                            {topProject ? topProject.description : topIdea?.problemStatement}
                          </p>
                        </div>
                      )}
                    </div>

                    <div className="pt-4 border-t border-[#E2E4E9] flex items-center justify-between gap-2 text-xs">
                      <span className="text-[#6B7280] tabular-nums">
                        {profile.submissions.length} projects · {profile.ideas.length} ideas
                        {profile.hasResume ? " · Resume" : ""}
                      </span>
                      <div className="flex items-center gap-3">
                        {contactUnlocked && profile.hasResume && (
                          <button
                            type="button"
                            disabled={downloadingResumeUid === profile.uid}
                            onClick={(e) => {
                              e.stopPropagation();
                              void handleDownloadResume(profile.uid, profile.resumeFileName);
                            }}
                            className="inline-flex items-center gap-1 font-medium text-[#111318] hover:text-[#1D4ED8]"
                          >
                            <Download className="w-3.5 h-3.5" />
                            Resume
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onSelectCandidate(profile.uid)}
                          className="inline-flex items-center gap-1 font-medium text-[#1D4ED8] hover:underline"
                        >
                          {contactUnlocked ? (
                            <>
                              <Mail className="w-3.5 h-3.5" />
                              View &amp; Contact
                            </>
                          ) : (
                            <>
                              View Portfolio
                              <ArrowRight className="w-3.5 h-3.5" />
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
