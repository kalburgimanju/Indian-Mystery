import "dotenv/config";
import crypto from "crypto";
import express, { NextFunction, Request, Response } from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, ThinkingLevel, Type } from "@google/genai";
import nodemailer from "nodemailer";
import AdmZip from "adm-zip";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;
const TARGET_DRIVE_FOLDER_ID = "1eqX1WBncqIyonPLZxNj-xxiWhK8rC-EC";
const TARGET_DRIVE_FOLDER_URL = `https://drive.google.com/drive/folders/${TARGET_DRIVE_FOLDER_ID}?usp=sharing`;

// Salted scrypt verifier for admin@admin.com default credentials (overridable via ADMIN_EMAIL / ADMIN_PASSWORD env)
const DEFAULT_ADMIN_EMAIL = "admin@admin.com";
const DEFAULT_ADMIN_SCRYPT =
  "ed25e008be2c482a18c57c70d57efa40:617ba63414f0b4a3ea5eb6070e41a149eeb9c7ebb88f1035bbc57cd7a5cfce3214f307d5ffd17f549e1fcf1c4a33b371c175e4d8111835d0abed708473bae556";
const BOOTSTRAPPED_FIREBASE_ADMIN_EMAIL = "manjunathkhubli85@gmail.com";

const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString("hex");

const DATA_DIR = path.resolve(__dirname, ".data");
const ZIPS_DIR = path.resolve(DATA_DIR, "zips");
const RESUMES_DIR = path.resolve(DATA_DIR, "resumes");
const REFERRAL_RESUMES_DIR = path.resolve(DATA_DIR, "referral_resumes");
const STORE_PATH = path.resolve(DATA_DIR, "portal_store.json");

fs.mkdirSync(ZIPS_DIR, { recursive: true });
fs.mkdirSync(RESUMES_DIR, { recursive: true });
fs.mkdirSync(REFERRAL_RESUMES_DIR, { recursive: true });

// Load Firebase public config for Identity Toolkit token verification
const firebaseConfigPath = path.resolve(__dirname, "firebase-applet-config.json");
let firebaseApiKey = "";
if (fs.existsSync(firebaseConfigPath)) {
  try {
    const raw = JSON.parse(fs.readFileSync(firebaseConfigPath, "utf-8"));
    firebaseApiKey = typeof raw.apiKey === "string" ? raw.apiKey : "";
  } catch {
    firebaseApiKey = "";
  }
}

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

interface IdeaStandardSettings {
  id: string;
  complexityLevel: "foundational" | "intermediate" | "advanced" | "production_grade";
  minimumArchitectureDepth: string;
  requireGithubOrZip: boolean;
  requireRecording: boolean;
  updatedByUid: string;
  updatedAt: string;
}

interface StoredUserDriveFolder {
  folderId: string;
  folderName: string;
  folderUrl: string;
}

interface StoredZipMeta {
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

interface StoredCareerProfile {
  uid: string;
  displayName: string;
  headline: string;
  location: string;
  availability: "open_to_work" | "freelance" | "cofounder" | "not_looking";
  skills: string[];
  bio: string;
  linkedinUrl: string;
  githubProfileUrl: string;
  phone: string;
  email: string;
  resumeFileName?: string;
  resumeStoredName?: string;
  resumeMimeType?: string;
  resumeSizeBytes?: number;
  resumeUploadedAt?: string;
  updatedAt: string;
}

interface StoredCompanyHrMember {
  id: string;
  companyId: string;
  name: string;
  email: string;
  roleTitle: string;
  passwordHash: string;
  createdAt: string;
}

interface StoredJobOpening {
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
  createdAt: string;
  updatedAt: string;
}

interface StoredJobApplication {
  id: string;
  jobId: string;
  jobTitle: string;
  companyId: string;
  companyName: string;
  candidateUid: string;
  candidateName: string;
  candidateEmail: string;
  interestNote: string;
  featuredIdeaIds: string[];
  featuredSubmissionIds: string[];
  status: "expressed_interest" | "shortlisted" | "interviewing" | "reviewed";
  createdAt: string;
  updatedAt: string;
}

interface StoredCompanyAccount {
  id: string;
  companyName: string;
  contactName: string;
  email: string;
  passwordHash: string;
  website: string;
  industry: string;
  companySize: string;
  createdAt: string;
}

interface StoredCompanyInquiry {
  id: string;
  companyId: string;
  companyName: string;
  companyContactName: string;
  companyEmail: string;
  candidateUid: string;
  candidateName: string;
  candidateEmail: string;
  projectTitle: string;
  roleTitle: string;
  message: string;
  deliveryMethod: "smtp" | "portal_inbox";
  createdAt: string;
}

type ReferralStatus =
  | "submitted"
  | "under_review"
  | "shortlisted"
  | "interviewing"
  | "hired"
  | "rejected";

interface ReferralStatusHistoryItem {
  status: ReferralStatus;
  note: string;
  updatedBy: string;
  companyName?: string;
  updatedAt: string;
}

interface StoredStagedReferralResume {
  id: string;
  uploaderUid: string;
  fileName: string;
  storedName: string;
  mimeType: string;
  sizeBytes: number;
  uploadedAt: string;
}

interface StoredCandidateReferral {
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
  resumeStoredName?: string;
  resumeMimeType?: string;
  resumeSizeBytes?: number;
  status: ReferralStatus;
  hrNotes: string;
  reviewedByHrName?: string;
  reviewedByCompanyId?: string;
  reviewedByCompanyName?: string;
  statusHistory: ReferralStatusHistoryItem[];
  createdAt: string;
  updatedAt: string;
}

interface PortalStore {
  ideaStandards: IdeaStandardSettings;
  ideas: Record<string, Record<string, unknown>>;
  submissions: Record<string, Record<string, unknown>>;
  mailDispatches: Array<Record<string, unknown>>;
  zips: Record<string, StoredZipMeta>;
  userDriveFolders: Record<string, StoredUserDriveFolder>;
  careerProfiles: Record<string, StoredCareerProfile>;
  companies: Record<string, StoredCompanyAccount>;
  companyHrMembers: Record<string, StoredCompanyHrMember>;
  jobOpenings: Record<string, StoredJobOpening>;
  jobApplications: Record<string, StoredJobApplication>;
  referrals: Record<string, StoredCandidateReferral>;
  stagedReferralResumes: Record<string, StoredStagedReferralResume>;
  companyInquiries: StoredCompanyInquiry[];
}

const DEFAULT_STORE: PortalStore = {
  ideaStandards: {
    id: "idea_standards",
    complexityLevel: "intermediate",
    minimumArchitectureDepth:
      "Must define an explicit multi-step AI agent reasoning or tool-use workflow, error recovery strategy, clear target audience, market differentiators, and a real GitHub repository or project ZIP implementation.",
    requireGithubOrZip: true,
    requireRecording: false,
    updatedByUid: "admin_default",
    updatedAt: new Date().toISOString(),
  },
  ideas: {},
  submissions: {},
  mailDispatches: [],
  zips: {},
  userDriveFolders: {},
  careerProfiles: {},
  companies: {},
  companyHrMembers: {},
  jobOpenings: {},
  jobApplications: {},
  referrals: {},
  stagedReferralResumes: {},
  companyInquiries: [],
};

function loadStore(): PortalStore {
  try {
    if (fs.existsSync(STORE_PATH)) {
      const parsed = JSON.parse(fs.readFileSync(STORE_PATH, "utf-8")) as Partial<PortalStore>;
      return {
        ideaStandards: parsed.ideaStandards || DEFAULT_STORE.ideaStandards,
        ideas: parsed.ideas || {},
        submissions: parsed.submissions || {},
        mailDispatches: Array.isArray(parsed.mailDispatches) ? parsed.mailDispatches : [],
        zips: parsed.zips || {},
        userDriveFolders: parsed.userDriveFolders || {},
        careerProfiles: parsed.careerProfiles || {},
        companies: parsed.companies || {},
        companyHrMembers: parsed.companyHrMembers || {},
        jobOpenings: parsed.jobOpenings || {},
        jobApplications: parsed.jobApplications || {},
        referrals: parsed.referrals || {},
        stagedReferralResumes: parsed.stagedReferralResumes || {},
        companyInquiries: Array.isArray(parsed.companyInquiries) ? parsed.companyInquiries : [],
      };
    }
  } catch {
    // fallback to default store
  }
  return structuredClone(DEFAULT_STORE);
}

let store: PortalStore = loadStore();

function saveStore() {
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(STORE_PATH, JSON.stringify(store, null, 2), "utf-8");
  } catch (err) {
    console.error("Failed to persist portal store:", err);
  }
}

interface VerifiedCaller {
  uid: string;
  email: string;
  emailVerified: boolean;
  displayName: string;
  isAdmin: boolean;
}

interface AuthenticatedRequest extends Request {
  caller?: VerifiedCaller;
}

function hashPasswordScrypt(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

function verifyPasswordScrypt(password: string, storedSaltHash: string): boolean {
  const [salt, expectedHex] = storedSaltHash.split(":");
  if (!salt || !expectedHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const expectedBuf = Buffer.from(expectedHex, "hex");
  if (derived.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(derived, expectedBuf);
}

function signAdminSessionToken(email: string): string {
  const payload = Buffer.from(
    JSON.stringify({
      sub: "admin_board",
      email,
      role: "admin",
      exp: Date.now() + 1000 * 60 * 60 * 12,
    })
  ).toString("base64url");
  const sig = crypto.createHmac("sha256", SESSION_SECRET).update(payload).digest("base64url");
  return `im_adm_${payload}.${sig}`;
}

function verifyAdminSessionToken(token: string): { email: string } | null {
  if (!token.startsWith("im_adm_")) return null;
  const raw = token.slice("im_adm_".length);
  const parts = raw.split(".");
  if (parts.length !== 2) return null;
  const [payloadB64, sigB64] = parts;
  const expectedSig = crypto
    .createHmac("sha256", SESSION_SECRET)
    .update(payloadB64)
    .digest("base64url");
  const sigBuf = Buffer.from(sigB64);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(payloadB64, "base64url").toString("utf-8")) as {
      email?: string;
      role?: string;
      exp?: number;
    };
    if (parsed.role !== "admin" || !parsed.email || !parsed.exp || Date.now() > parsed.exp) {
      return null;
    }
    return { email: parsed.email };
  } catch {
    return null;
  }
}

function signCompanySessionToken(
  company: StoredCompanyAccount,
  hrMember?: StoredCompanyHrMember
): string {
  const payload = Buffer.from(
    JSON.stringify({
      sub: company.id,
      email: hrMember ? hrMember.email : company.email,
      hrMemberId: hrMember ? hrMember.id : undefined,
      companyName: company.companyName,
      role: "company",
      exp: Date.now() + 1000 * 60 * 60 * 24,
    })
  ).toString("base64url");
  const sig = crypto.createHmac("sha256", SESSION_SECRET).update(payload).digest("base64url");
  return `im_cmp_${payload}.${sig}`;
}

function verifyCompanySessionToken(token: string): {
  company: StoredCompanyAccount;
  hrMember?: StoredCompanyHrMember;
} | null {
  if (!token.startsWith("im_cmp_")) return null;
  const raw = token.slice("im_cmp_".length);
  const parts = raw.split(".");
  if (parts.length !== 2) return null;
  const [payloadB64, sigB64] = parts;
  const expectedSig = crypto
    .createHmac("sha256", SESSION_SECRET)
    .update(payloadB64)
    .digest("base64url");
  const sigBuf = Buffer.from(sigB64);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(payloadB64, "base64url").toString("utf-8")) as {
      sub?: string;
      hrMemberId?: string;
      role?: string;
      exp?: number;
    };
    if (parsed.role !== "company" || !parsed.sub || !parsed.exp || Date.now() > parsed.exp) {
      return null;
    }
    const company = store.companies[parsed.sub];
    if (!company) return null;
    const hrMember = parsed.hrMemberId ? store.companyHrMembers[parsed.hrMemberId] : undefined;
    if (parsed.hrMemberId && (!hrMember || hrMember.companyId !== company.id)) {
      return null;
    }
    return { company, hrMember };
  } catch {
    return null;
  }
}

interface CompanyRequest extends Request {
  company?: StoredCompanyAccount;
  hrMember?: StoredCompanyHrMember;
}

function verifyCompanyBearerToken(req: CompanyRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    res.status(401).json({ error: "Company sign in required." });
    return;
  }
  const session = verifyCompanySessionToken(authHeader.slice(7).trim());
  if (!session) {
    res.status(401).json({ error: "Company session expired or invalid. Please sign in again." });
    return;
  }
  req.company = session.company;
  req.hrMember = session.hrMember;
  next();
}

function ensureCandidateCareerEntry(uid: string, displayName: string, email: string) {
  if (!uid) return;
  const existing = store.careerProfiles[uid];
  if (!existing) {
    store.careerProfiles[uid] = {
      uid,
      displayName: displayName || "Builder",
      headline: "AI Agent Engineer & Product Builder",
      location: "",
      availability: "open_to_work",
      skills: [],
      bio: "",
      linkedinUrl: "",
      githubProfileUrl: "",
      phone: "",
      email: email || "",
      updatedAt: new Date().toISOString(),
    };
  } else {
    if (displayName && !existing.displayName) existing.displayName = displayName;
    if (email && !existing.email) existing.email = email;
  }
}

async function verifyFirebaseIdToken(idToken: string): Promise<VerifiedCaller | null> {
  if (!idToken || idToken.length > 8192 || !firebaseApiKey) {
    return null;
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 7000);
  try {
    const verifyRes = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(firebaseApiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idToken }),
        signal: controller.signal,
      }
    );
    if (!verifyRes.ok) return null;

    const payload = (await verifyRes.json()) as {
      users?: Array<{
        localId?: string;
        email?: string;
        emailVerified?: boolean;
        displayName?: string;
      }>;
    };

    const user = payload.users?.[0];
    if (!user?.localId || !user.email || !user.emailVerified) {
      return null;
    }

    return {
      uid: user.localId,
      email: user.email,
      emailVerified: Boolean(user.emailVerified),
      displayName: user.displayName || user.email.split("@")[0],
      isAdmin: user.email.toLowerCase() === BOOTSTRAPPED_FIREBASE_ADMIN_EMAIL.toLowerCase(),
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function verifyFirebaseBearerToken(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    res.status(401).json({ error: "Sign in required to perform this action." });
    return;
  }

  const token = authHeader.slice(7).trim();
  const adminSess = verifyAdminSessionToken(token);
  if (adminSess) {
    req.caller = {
      uid: "admin_board",
      email: adminSess.email,
      emailVerified: true,
      displayName: "Indian Mystery Admin",
      isAdmin: true,
    };
    next();
    return;
  }

  const fbCaller = await verifyFirebaseIdToken(token);
  if (!fbCaller) {
    res.status(401).json({ error: "Authentication session expired or invalid. Please sign in again." });
    return;
  }
  req.caller = fbCaller;
  next();
}

async function verifyAdminBearerToken(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    res.status(401).json({ error: "Administrator sign in required." });
    return;
  }
  const token = authHeader.slice(7).trim();
  const adminSess = verifyAdminSessionToken(token);
  if (adminSess) {
    req.caller = {
      uid: "admin_board",
      email: adminSess.email,
      emailVerified: true,
      displayName: "Indian Mystery Admin",
      isAdmin: true,
    };
    next();
    return;
  }

  const fbCaller = await verifyFirebaseIdToken(token);
  if (fbCaller?.isAdmin) {
    req.caller = fbCaller;
    next();
    return;
  }

  res.status(403).json({ error: "Administrator privileges required." });
}

function buildUserFolderName(displayName: string, uid: string): string {
  const safeName = String(displayName || "Candidate")
    .trim()
    .replace(/[^a-zA-Z0-9_-]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 48) || "Candidate";
  const safeUid = String(uid || "user")
    .trim()
    .replace(/[^a-zA-Z0-9_-]+/g, "")
    .slice(0, 64) || "user";
  return `${safeName}_${safeUid}`;
}

function resolveConfinedZipPath(serverZipId: string, subfolderName?: string): string | null {
  if (!/^[a-zA-Z0-9_-]{4,100}$/.test(serverZipId)) {
    return null;
  }
  if (subfolderName) {
    if (!/^[a-zA-Z0-9_-]{2,120}$/.test(subfolderName)) {
      return null;
    }
    const subDir = path.resolve(ZIPS_DIR, subfolderName);
    if (!subDir.startsWith(ZIPS_DIR + path.sep)) {
      return null;
    }
    fs.mkdirSync(subDir, { recursive: true });
    const resolved = path.resolve(subDir, `${serverZipId}.zip`);
    if (!resolved.startsWith(subDir + path.sep)) {
      return null;
    }
    return resolved;
  }
  const resolved = path.resolve(ZIPS_DIR, `${serverZipId}.zip`);
  if (!resolved.startsWith(ZIPS_DIR + path.sep)) {
    return null;
  }
  return resolved;
}

function locateExistingZipPath(serverZipId: string): string | null {
  const meta = store.zips[serverZipId];
  if (meta?.driveSubfolderName) {
    const grouped = resolveConfinedZipPath(serverZipId, meta.driveSubfolderName);
    if (grouped && fs.existsSync(grouped)) return grouped;
  }
  const legacy = resolveConfinedZipPath(serverZipId);
  if (legacy && fs.existsSync(legacy)) return legacy;
  return null;
}

function inspectZipArchiveBuffer(zipBuffer: Buffer): {
  valid: boolean;
  filesList: string[];
  codeSummary: string;
  error?: string;
} {
  if (zipBuffer.length < 22 || zipBuffer[0] !== 0x50 || zipBuffer[1] !== 0x4b) {
    return { valid: false, filesList: [], codeSummary: "", error: "Uploaded file is not a valid ZIP archive." };
  }
  try {
    const zip = new AdmZip(zipBuffer);
    const entries = zip.getEntries();
    const filesList: string[] = [];
    const snippets: string[] = [];
    let totalChars = 0;

    for (const entry of entries) {
      if (entry.isDirectory) continue;
      const entryName = entry.entryName;
      if (
        entryName.includes("node_modules/") ||
        entryName.includes(".git/") ||
        entryName.includes("__pycache__/") ||
        entryName.includes("dist/")
      ) {
        continue;
      }
      filesList.push(entryName);

      if (
        totalChars < 9000 &&
        /\.(ts|tsx|js|jsx|py|md|json|yaml|yml|toml|txt|html|css|go|rs)$/i.test(entryName) &&
        entry.header.size < 200_000
      ) {
        try {
          const text = entry.getData().toString("utf-8").slice(0, 2200);
          snippets.push(`\n--- ZIP Entry: ${entryName} ---\n${text}`);
          totalChars += text.length;
        } catch {
          // ignore unreadable entry
        }
      }
    }

    return {
      valid: true,
      filesList: filesList.slice(0, 60),
      codeSummary:
        `ZIP Entries (${filesList.length} files): ${filesList.slice(0, 35).join(", ")}\n` +
        snippets.join("\n"),
    };
  } catch (err) {
    return {
      valid: false,
      filesList: [],
      codeSummary: "",
      error: err instanceof Error ? err.message : "Could not parse ZIP archive.",
    };
  }
}

async function findOrCreateUserDriveSubfolder(
  driveAccessToken: string,
  parentFolderId: string,
  authorUid: string,
  authorName: string
): Promise<{ ok: boolean; folderId?: string; folderName: string; folderUrl?: string; error?: string }> {
  const folderName = buildUserFolderName(authorName, authorUid);

  const cached = store.userDriveFolders[authorUid];
  if (cached && cached.folderName === folderName && cached.folderId) {
    try {
      const checkResp = await fetch(
        `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(cached.folderId)}?supportsAllDrives=true&fields=id,trashed,webViewLink`,
        { headers: { Authorization: `Bearer ${driveAccessToken}` } }
      );
      if (checkResp.ok) {
        const checkData = (await checkResp.json()) as { id?: string; trashed?: boolean; webViewLink?: string };
        if (checkData.id && !checkData.trashed) {
          return {
            ok: true,
            folderId: cached.folderId,
            folderName,
            folderUrl: checkData.webViewLink || cached.folderUrl,
          };
        }
      }
    } catch {
      // fall through to lookup/create
    }
  }

  const escapedName = folderName.replace(/\\/g, "\\\\").replace(/'/g, "\\'");
  const q = `mimeType = 'application/vnd.google-apps.folder' and trashed = false and '${parentFolderId}' in parents and name = '${escapedName}'`;

  try {
    const searchResp = await fetch(
      `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(q)}&supportsAllDrives=true&includeItemsFromAllDrives=true&fields=files(id,name,webViewLink)`,
      {
        headers: { Authorization: `Bearer ${driveAccessToken}` },
      }
    );
    if (searchResp.ok) {
      const searchData = (await searchResp.json()) as {
        files?: Array<{ id?: string; name?: string; webViewLink?: string }>;
      };
      const existing = searchData.files?.[0];
      if (existing?.id) {
        const folderUrl = existing.webViewLink || `https://drive.google.com/drive/folders/${existing.id}`;
        store.userDriveFolders[authorUid] = { folderId: existing.id, folderName, folderUrl };
        saveStore();
        return { ok: true, folderId: existing.id, folderName, folderUrl };
      }
    }

    const createResp = await fetch(
      "https://www.googleapis.com/drive/v3/files?supportsAllDrives=true&fields=id,name,webViewLink",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${driveAccessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: folderName,
          mimeType: "application/vnd.google-apps.folder",
          parents: [parentFolderId],
        }),
      }
    );
    const created = (await createResp.json()) as {
      id?: string;
      webViewLink?: string;
      error?: { message?: string };
    };
    if (!createResp.ok || !created.id) {
      return {
        ok: false,
        folderName,
        error: created.error?.message || `Could not create user Drive folder (HTTP ${createResp.status}).`,
      };
    }

    const folderUrl = created.webViewLink || `https://drive.google.com/drive/folders/${created.id}`;
    store.userDriveFolders[authorUid] = { folderId: created.id, folderName, folderUrl };
    saveStore();
    return { ok: true, folderId: created.id, folderName, folderUrl };
  } catch (err) {
    return {
      ok: false,
      folderName,
      error: err instanceof Error ? err.message : "Failed to prepare user Drive folder.",
    };
  }
}

async function uploadZipBufferToDriveFolder(
  zipBuffer: Buffer,
  fileName: string,
  driveAccessToken: string,
  folderId: string = TARGET_DRIVE_FOLDER_ID
): Promise<{ ok: boolean; fileId?: string; webViewLink?: string; error?: string }> {
  const boundary = `im_boundary_${crypto.randomBytes(12).toString("hex")}`;
  const metadata = JSON.stringify({
    name: fileName,
    parents: [folderId],
    mimeType: "application/zip",
  });

  const headPart = Buffer.from(
    `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${metadata}\r\n--${boundary}\r\nContent-Type: application/zip\r\n\r\n`,
    "utf-8"
  );
  const tailPart = Buffer.from(`\r\n--${boundary}--`, "utf-8");
  const body = Buffer.concat([headPart, zipBuffer, tailPart]);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 20000);
  try {
    const resp = await fetch(
      "https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&supportsAllDrives=true&fields=id,name,webViewLink",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${driveAccessToken}`,
          "Content-Type": `multipart/related; boundary=${boundary}`,
        },
        body,
        signal: controller.signal,
      }
    );
    const data = (await resp.json()) as {
      id?: string;
      webViewLink?: string;
      error?: { message?: string };
    };
    if (!resp.ok || !data.id) {
      return {
        ok: false,
        error: data.error?.message || `Google Drive upload failed (HTTP ${resp.status}).`,
      };
    }
    return {
      ok: true,
      fileId: data.id,
      webViewLink: data.webViewLink || `https://drive.google.com/file/d/${data.id}/view`,
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Google Drive upload request failed.",
    };
  } finally {
    clearTimeout(timer);
  }
}

interface GithubRepoContext {
  accessible: boolean;
  owner: string;
  repo: string;
  summaryText: string;
  filesInspected: string[];
  fetchError?: string;
}

function parseSafeGithubRepo(rawUrl: string): { owner: string; repo: string } | null {
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== "https:" || parsed.hostname.toLowerCase() !== "github.com") {
      return null;
    }
    const segments = parsed.pathname.split("/").filter(Boolean);
    if (segments.length < 2) {
      return null;
    }
    const owner = segments[0];
    const repo = segments[1].replace(/\.git$/i, "");
    const safeSegment = /^[a-zA-Z0-9_.-]+$/;
    if (!safeSegment.test(owner) || !safeSegment.test(repo) || owner.includes("..") || repo.includes("..")) {
      return null;
    }
    return { owner, repo };
  } catch {
    return null;
  }
}

async function fetchJsonWithTimeout<T>(url: string, timeoutMs = 6000): Promise<{ ok: boolean; status: number; data?: T }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const resp = await fetch(url, {
      headers: {
        Accept: "application/vnd.github+json",
        "User-Agent": "Indian-Mystery-Agent-Reviewer",
      },
      signal: controller.signal,
    });
    if (!resp.ok) {
      return { ok: false, status: resp.status };
    }
    const data = (await resp.json()) as T;
    return { ok: true, status: resp.status, data };
  } catch {
    return { ok: false, status: 0 };
  } finally {
    clearTimeout(timer);
  }
}

async function fetchTextWithTimeout(url: string, maxChars = 3000, timeoutMs = 5000): Promise<string | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const resp = await fetch(url, {
      headers: { "User-Agent": "Indian-Mystery-Agent-Reviewer" },
      signal: controller.signal,
    });
    if (!resp.ok) return null;
    const text = await resp.text();
    return text.slice(0, maxChars);
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function inspectGithubRepository(githubUrl: string): Promise<GithubRepoContext> {
  const parsed = parseSafeGithubRepo(githubUrl);
  if (!parsed) {
    return {
      accessible: false,
      owner: "",
      repo: "",
      summaryText: "No valid GitHub URL provided.",
      filesInspected: [],
      fetchError: "Invalid or absent GitHub repository URL.",
    };
  }

  const { owner, repo } = parsed;
  const repoResp = await fetchJsonWithTimeout<{
    name?: string;
    description?: string;
    language?: string;
    default_branch?: string;
    size?: number;
  }>(`https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`);

  if (!repoResp.ok || !repoResp.data) {
    return {
      accessible: false,
      owner,
      repo,
      summaryText: `Could not retrieve public repository ${owner}/${repo} (HTTP ${repoResp.status || "network error"}).`,
      filesInspected: [],
      fetchError: `GitHub returned status ${repoResp.status || "unreachable"}.`,
    };
  }

  const meta = repoResp.data;
  const defaultBranch = meta.default_branch || "main";
  const parts: string[] = [
    `Repository: ${owner}/${repo}`,
    `Primary Language: ${meta.language || "Unspecified"}`,
    `Description: ${meta.description || "None"}`,
    `Repo Size (KB): ${meta.size ?? 0}`,
  ];
  const filesInspected: string[] = [];

  const contentsResp = await fetchJsonWithTimeout<
    Array<{ name: string; path: string; type: string; download_url?: string | null }>
  >(`https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents`);

  if (contentsResp.ok && Array.isArray(contentsResp.data)) {
    const rootNames = contentsResp.data.slice(0, 35).map((item) => `${item.name}${item.type === "dir" ? "/" : ""}`);
    parts.push(`Root Structure: ${rootNames.join(", ")}`);

    const priorityNames = new Set([
      "README.md",
      "readme.md",
      "package.json",
      "requirements.txt",
      "pyproject.toml",
      "server.ts",
      "server.js",
      "main.py",
      "app.py",
      "agent.py",
      "index.ts",
      "index.js",
    ]);

    const candidateFiles = contentsResp.data
      .filter((item) => item.type === "file" && item.download_url && (priorityNames.has(item.name) || /\.(ts|tsx|py|js|jsx|go|rs)$/.test(item.name)))
      .slice(0, 5);

    for (const file of candidateFiles) {
      if (!file.download_url || !file.download_url.startsWith("https://raw.githubusercontent.com/")) {
        continue;
      }
      const snippet = await fetchTextWithTimeout(file.download_url, 2400);
      if (snippet) {
        filesInspected.push(file.path);
        parts.push(`\n--- File: ${file.path} ---\n${snippet}`);
      }
    }

    const hasSrc = contentsResp.data.some((item) => item.type === "dir" && item.name === "src");
    if (hasSrc && filesInspected.length < 6) {
      const srcResp = await fetchJsonWithTimeout<
        Array<{ name: string; path: string; type: string; download_url?: string | null }>
      >(`https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents/src`);

      if (srcResp.ok && Array.isArray(srcResp.data)) {
        parts.push(`src/ contents: ${srcResp.data.slice(0, 20).map((f) => f.name).join(", ")}`);
        const srcFiles = srcResp.data
          .filter((item) => item.type === "file" && item.download_url && /\.(ts|tsx|py|js|jsx)$/.test(item.name))
          .slice(0, 2);
        for (const sf of srcFiles) {
          if (!sf.download_url || !sf.download_url.startsWith("https://raw.githubusercontent.com/")) continue;
          const snippet = await fetchTextWithTimeout(sf.download_url, 2000);
          if (snippet) {
            filesInspected.push(sf.path);
            parts.push(`\n--- File: ${sf.path} ---\n${snippet}`);
          }
        }
      }
    }
  } else {
    const readme = await fetchTextWithTimeout(
      `https://raw.githubusercontent.com/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/${encodeURIComponent(defaultBranch)}/README.md`,
      2500
    );
    if (readme) {
      filesInspected.push("README.md");
      parts.push(`\n--- File: README.md ---\n${readme}`);
    }
  }

  return {
    accessible: true,
    owner,
    repo,
    summaryText: parts.join("\n"),
    filesInspected,
  };
}

function getZipContextFromStore(serverZipId?: string): string {
  if (!serverZipId) return "";
  const zipPath = locateExistingZipPath(serverZipId);
  if (!zipPath) return "";
  try {
    const buf = fs.readFileSync(zipPath);
    const inspected = inspectZipArchiveBuffer(buf);
    return inspected.valid ? inspected.codeSummary : "";
  } catch {
    return "";
  }
}

function validateExternalHttpUrl(rawUrl: string): boolean {
  if (!rawUrl) return true;
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

async function startServer() {
  const app = express();

  // Raw ZIP upload route (placed before express.json limit checks)
  app.post(
    "/api/upload-zip",
    verifyFirebaseBearerToken,
    express.raw({ type: ["application/zip", "application/x-zip-compressed", "application/octet-stream"], limit: "16mb" }),
    async (req: AuthenticatedRequest, res) => {
      const buf = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
      if (buf.length === 0) {
        res.status(400).json({ error: "ZIP file payload is empty." });
        return;
      }
      if (buf.length > 15 * 1024 * 1024) {
        res.status(400).json({ error: "ZIP file exceeds the 15 MB limit." });
        return;
      }

      const rawName = String(req.headers["x-filename"] || "project.zip");
      const safeFileName = rawName.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 140) || "project.zip";
      const inspected = inspectZipArchiveBuffer(buf);
      if (!inspected.valid) {
        res.status(400).json({ error: inspected.error || "Invalid ZIP archive." });
        return;
      }

      const authorId = req.caller?.uid || "unknown";
      const authorName = req.caller?.displayName || "Candidate";
      const userFolderName = buildUserFolderName(authorName, authorId);

      const serverZipId = `zip_${Date.now()}_${crypto.randomBytes(4).toString("hex")}`;
      const zipPath = resolveConfinedZipPath(serverZipId, userFolderName);
      if (!zipPath) {
        res.status(500).json({ error: "Could not allocate secure ZIP path." });
        return;
      }
      fs.writeFileSync(zipPath, buf);

      let driveFileId = "";
      let driveFileUrl = "";
      let driveSubfolderId = store.userDriveFolders[authorId]?.folderId || "";
      let driveSubfolderUrl = store.userDriveFolders[authorId]?.folderUrl || "";
      let zipUploadStatus: "uploaded_to_drive" | "staged_for_drive" = "staged_for_drive";
      let driveNote = `Grouped under folder "${userFolderName}" and staged for Google Drive sync.`;

      const driveToken = String(req.headers["x-drive-token"] || "").trim();
      if (driveToken) {
        const subfolder = await findOrCreateUserDriveSubfolder(
          driveToken,
          TARGET_DRIVE_FOLDER_ID,
          authorId,
          authorName
        );
        if (subfolder.ok && subfolder.folderId) {
          driveSubfolderId = subfolder.folderId;
          driveSubfolderUrl = subfolder.folderUrl || "";
        }
        const destinationFolderId = subfolder.ok && subfolder.folderId ? subfolder.folderId : TARGET_DRIVE_FOLDER_ID;
        const driveUpload = await uploadZipBufferToDriveFolder(
          buf,
          `${serverZipId}_${safeFileName}`,
          driveToken,
          destinationFolderId
        );
        if (driveUpload.ok && driveUpload.fileId) {
          driveFileId = driveUpload.fileId;
          driveFileUrl = driveUpload.webViewLink || "";
          zipUploadStatus = "uploaded_to_drive";
          driveNote = subfolder.ok
            ? `Uploaded to Google Drive folder "${userFolderName}".`
            : "Uploaded directly to the target Google Drive folder.";
        } else {
          driveNote = `Grouped in "${userFolderName}" (staged for Admin Drive push: ${driveUpload.error || "Drive folder requires owner permission"}).`;
        }
      }

      store.zips[serverZipId] = {
        serverZipId,
        fileName: safeFileName,
        authorId,
        authorName,
        sizeBytes: buf.length,
        driveFileId,
        driveFileUrl,
        driveSubfolderId,
        driveSubfolderName: userFolderName,
        driveSubfolderUrl,
        zipUploadStatus,
        filesList: inspected.filesList,
        createdAt: new Date().toISOString(),
      };
      saveStore();

      res.json({
        serverZipId,
        zipFileName: safeFileName,
        sizeBytes: buf.length,
        filesList: inspected.filesList,
        driveFileId,
        driveFileUrl,
        driveSubfolderId,
        driveSubfolderName: userFolderName,
        driveSubfolderUrl,
        zipUploadStatus,
        driveFolderUrl: driveSubfolderUrl || TARGET_DRIVE_FOLDER_URL,
        message: driveNote,
      });
    }
  );

  // Raw Resume Upload Route (PDF / DOC / DOCX, max 8 MB)
  app.post(
    "/api/career/resume",
    verifyFirebaseBearerToken,
    express.raw({
      type: [
        "application/pdf",
        "application/msword",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "application/octet-stream",
      ],
      limit: "9mb",
    }),
    (req: AuthenticatedRequest, res) => {
      const uid = req.caller?.uid || "";
      if (!uid) {
        res.status(401).json({ error: "Candidate authentication required." });
        return;
      }
      const buf = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
      if (buf.length === 0) {
        res.status(400).json({ error: "Resume file is empty." });
        return;
      }
      if (buf.length > 8 * 1024 * 1024) {
        res.status(400).json({ error: "Resume file exceeds the 8 MB limit." });
        return;
      }

      const rawName = String(req.headers["x-filename"] || "resume.pdf");
      const safeOriginalName = rawName.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 140) || "resume.pdf";
      const extMatch = safeOriginalName.toLowerCase().match(/\.(pdf|docx|doc)$/);
      if (!extMatch) {
        res.status(400).json({ error: "Resume must be a .pdf, .doc, or .docx file." });
        return;
      }
      const ext = extMatch[1];

      // Magic-byte validation matching extension
      const isPdfMagic = buf.length >= 4 && buf.subarray(0, 4).toString("ascii") === "%PDF";
      const isDocxMagic = buf.length >= 4 && buf[0] === 0x50 && buf[1] === 0x4b;
      const isDocMagic =
        buf.length >= 4 && buf[0] === 0xd0 && buf[1] === 0xcf && buf[2] === 0x11 && buf[3] === 0xe0;

      if (
        (ext === "pdf" && !isPdfMagic) ||
        (ext === "docx" && !isDocxMagic) ||
        (ext === "doc" && !isDocMagic)
      ) {
        res.status(400).json({ error: `Uploaded file content does not match .${ext} format.` });
        return;
      }

      const safeUid = uid.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 64) || "user";
      const storedName = `resume_${safeUid}_${Date.now()}.${ext}`;
      const resolvedPath = path.resolve(RESUMES_DIR, storedName);
      if (!resolvedPath.startsWith(RESUMES_DIR + path.sep)) {
        res.status(500).json({ error: "Could not allocate secure resume path." });
        return;
      }

      ensureCandidateCareerEntry(uid, req.caller?.displayName || "Builder", req.caller?.email || "");
      const prevStored = store.careerProfiles[uid]?.resumeStoredName;
      if (prevStored) {
        const oldPath = path.resolve(RESUMES_DIR, prevStored);
        if (oldPath.startsWith(RESUMES_DIR + path.sep) && fs.existsSync(oldPath)) {
          try {
            fs.unlinkSync(oldPath);
          } catch {
            // non-fatal cleanup
          }
        }
      }

      fs.writeFileSync(resolvedPath, buf);
      const mimeType =
        ext === "pdf"
          ? "application/pdf"
          : ext === "docx"
          ? "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
          : "application/msword";
      const uploadedAt = new Date().toISOString();

      store.careerProfiles[uid] = {
        ...store.careerProfiles[uid],
        resumeFileName: safeOriginalName,
        resumeStoredName: storedName,
        resumeMimeType: mimeType,
        resumeSizeBytes: buf.length,
        resumeUploadedAt: uploadedAt,
        updatedAt: uploadedAt,
      };
      saveStore();

      res.json({
        hasResume: true,
        resumeFileName: safeOriginalName,
        resumeSizeBytes: buf.length,
        resumeUploadedAt: uploadedAt,
        message: `Uploaded resume (${safeOriginalName}) to your Career Portfolio.`,
      });
    }
  );

  // Raw Friend Referral Resume Upload Route (PDF / DOC / DOCX, max 8 MB)
  app.post(
    "/api/career/referrals/resume",
    verifyFirebaseBearerToken,
    express.raw({
      type: [
        "application/pdf",
        "application/msword",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "application/octet-stream",
      ],
      limit: "9mb",
    }),
    (req: AuthenticatedRequest, res) => {
      const uid = req.caller?.uid || "";
      if (!uid) {
        res.status(401).json({ error: "Candidate sign in required to upload a friend's resume." });
        return;
      }
      const buf = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
      if (buf.length === 0) {
        res.status(400).json({ error: "Uploaded resume file is empty." });
        return;
      }
      if (buf.length > 8 * 1024 * 1024) {
        res.status(400).json({ error: "Friend resume file exceeds the 8 MB limit." });
        return;
      }

      const rawName = String(req.headers["x-filename"] || "friend_resume.pdf");
      const safeOriginalName =
        rawName.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 140) || "friend_resume.pdf";
      const extMatch = safeOriginalName.toLowerCase().match(/\.(pdf|docx|doc)$/);
      if (!extMatch) {
        res.status(400).json({ error: "Friend resume must be a .pdf, .doc, or .docx file." });
        return;
      }
      const ext = extMatch[1];

      const isPdfMagic = buf.length >= 4 && buf.subarray(0, 4).toString("ascii") === "%PDF";
      const isDocxMagic = buf.length >= 4 && buf[0] === 0x50 && buf[1] === 0x4b;
      const isDocMagic =
        buf.length >= 4 && buf[0] === 0xd0 && buf[1] === 0xcf && buf[2] === 0x11 && buf[3] === 0xe0;

      if (
        (ext === "pdf" && !isPdfMagic) ||
        (ext === "docx" && !isDocxMagic) ||
        (ext === "doc" && !isDocMagic)
      ) {
        res.status(400).json({ error: `Uploaded file content does not match .${ext} format.` });
        return;
      }

      const stagedId = `refres_${Date.now()}_${crypto.randomBytes(5).toString("hex")}`;
      const safeUid = uid.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 40) || "user";
      const storedName = `ref_${safeUid}_${stagedId}.${ext}`;
      const resolvedPath = path.resolve(REFERRAL_RESUMES_DIR, storedName);
      if (!resolvedPath.startsWith(REFERRAL_RESUMES_DIR + path.sep)) {
        res.status(500).json({ error: "Could not allocate secure referral resume path." });
        return;
      }

      fs.writeFileSync(resolvedPath, buf);
      const mimeType =
        ext === "pdf"
          ? "application/pdf"
          : ext === "docx"
          ? "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
          : "application/msword";
      const uploadedAt = new Date().toISOString();

      store.stagedReferralResumes[stagedId] = {
        id: stagedId,
        uploaderUid: uid,
        fileName: safeOriginalName,
        storedName,
        mimeType,
        sizeBytes: buf.length,
        uploadedAt,
      };
      saveStore();

      res.status(201).json({
        stagedResumeId: stagedId,
        resumeFileName: safeOriginalName,
        resumeMimeType: mimeType,
        resumeSizeBytes: buf.length,
        message: `Attached ${safeOriginalName} for your friend referral.`,
      });
    }
  );

  // Company / HR Upload Resume for a Candidate (PDF / DOC / DOCX, max 8 MB)
  app.post(
    "/api/company/candidates/:uid/resume",
    verifyCompanyBearerToken,
    express.raw({
      type: [
        "application/pdf",
        "application/msword",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "application/octet-stream",
      ],
      limit: "9mb",
    }),
    (req: CompanyRequest, res) => {
      const targetUid = String(req.params.uid || "").trim();
      if (!targetUid || !/^[a-zA-Z0-9_-]{2,80}$/.test(targetUid)) {
        res.status(400).json({ error: "Invalid candidate identifier." });
        return;
      }

      const buf = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
      if (buf.length === 0) {
        res.status(400).json({ error: "Resume file is empty." });
        return;
      }
      if (buf.length > 8 * 1024 * 1024) {
        res.status(400).json({ error: "Resume file exceeds the 8 MB limit." });
        return;
      }

      const rawName = String(req.headers["x-filename"] || "candidate_resume.pdf");
      const safeOriginalName =
        rawName.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 140) || "candidate_resume.pdf";
      const extMatch = safeOriginalName.toLowerCase().match(/\.(pdf|docx|doc)$/);
      if (!extMatch) {
        res.status(400).json({ error: "Resume must be a .pdf, .doc, or .docx file." });
        return;
      }
      const ext = extMatch[1];

      const isPdfMagic = buf.length >= 4 && buf.subarray(0, 4).toString("ascii") === "%PDF";
      const isDocxMagic = buf.length >= 4 && buf[0] === 0x50 && buf[1] === 0x4b;
      const isDocMagic =
        buf.length >= 4 && buf[0] === 0xd0 && buf[1] === 0xcf && buf[2] === 0x11 && buf[3] === 0xe0;

      if (
        (ext === "pdf" && !isPdfMagic) ||
        (ext === "docx" && !isDocxMagic) ||
        (ext === "doc" && !isDocMagic)
      ) {
        res.status(400).json({ error: `Uploaded file content does not match .${ext} format.` });
        return;
      }

      const safeUid = targetUid.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 64) || "candidate";
      const storedName = `resume_${safeUid}_${Date.now()}.${ext}`;
      const resolvedPath = path.resolve(RESUMES_DIR, storedName);
      if (!resolvedPath.startsWith(RESUMES_DIR + path.sep)) {
        res.status(500).json({ error: "Could not allocate secure resume path." });
        return;
      }

      const existingProfile = store.careerProfiles[targetUid];
      const existingSubs = Object.values(store.submissions).filter(
        (s) => String(s.authorId || "") === targetUid
      );
      const existingIdeas = Object.values(store.ideas).filter(
        (i) => String(i.authorId || "") === targetUid
      );
      const fallbackName =
        existingProfile?.displayName ||
        String(existingSubs[0]?.candidateName || existingIdeas[0]?.authorName || "Builder");
      const fallbackEmail =
        existingProfile?.email ||
        String(existingSubs[0]?.candidateEmail || existingIdeas[0]?.authorEmail || "");

      ensureCandidateCareerEntry(targetUid, fallbackName, fallbackEmail);

      const prevStored = store.careerProfiles[targetUid]?.resumeStoredName;
      if (prevStored) {
        const oldPath = path.resolve(RESUMES_DIR, prevStored);
        if (oldPath.startsWith(RESUMES_DIR + path.sep) && fs.existsSync(oldPath)) {
          try {
            fs.unlinkSync(oldPath);
          } catch {
            // non-fatal cleanup
          }
        }
      }

      fs.writeFileSync(resolvedPath, buf);
      const mimeType =
        ext === "pdf"
          ? "application/pdf"
          : ext === "docx"
          ? "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
          : "application/msword";
      const uploadedAt = new Date().toISOString();

      store.careerProfiles[targetUid] = {
        ...store.careerProfiles[targetUid],
        resumeFileName: safeOriginalName,
        resumeStoredName: storedName,
        resumeMimeType: mimeType,
        resumeSizeBytes: buf.length,
        resumeUploadedAt: uploadedAt,
        updatedAt: uploadedAt,
      };
      saveStore();

      res.status(201).json({
        hasResume: true,
        resumeFileName: safeOriginalName,
        resumeSizeBytes: buf.length,
        resumeUploadedAt: uploadedAt,
        message: `Uploaded resume (${safeOriginalName}) for ${fallbackName} (${req.hrMember?.name || req.company?.contactName || "HR"}).`,
      });
    }
  );

  app.use(express.json({ limit: "2mb" }));

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true, service: "indian-mystery-portal" });
  });

  // Public standards & showcase sync endpoints
  app.get("/api/standards", (_req, res) => {
    res.json({
      ...store.ideaStandards,
      driveFolderId: TARGET_DRIVE_FOLDER_ID,
      driveFolderUrl: TARGET_DRIVE_FOLDER_URL,
    });
  });

  app.get("/api/public/showcase", (_req, res) => {
    const items = Object.values(store.submissions).filter((s) => s.isShowcased === true);
    res.json({ submissions: items });
  });

  app.get("/api/ideas/visible", async (req, res) => {
    let callerUid: string | null = null;
    const authHeader = req.headers.authorization;
    if (authHeader?.startsWith("Bearer ")) {
      const fb = await verifyFirebaseIdToken(authHeader.slice(7).trim());
      callerUid = fb?.uid || null;
    }
    const items = Object.values(store.ideas).filter(
      (idea) => idea.isPublic === true || (callerUid && idea.authorId === callerUid)
    );
    res.json({ ideas: items });
  });

  app.get("/api/submissions/my", verifyFirebaseBearerToken, (req: AuthenticatedRequest, res) => {
    const uid = req.caller?.uid;
    const items = Object.values(store.submissions).filter((sub) => sub.authorId === uid);
    res.json({ submissions: items });
  });

  // Candidate sync endpoints (keep server mirror aligned with Firestore + Admin portal)
  app.post("/api/sync-idea", verifyFirebaseBearerToken, (req: AuthenticatedRequest, res) => {
    const idea = req.body?.idea as Record<string, unknown> | undefined;
    if (!idea || typeof idea.id !== "string" || !/^[a-zA-Z0-9_-]+$/.test(idea.id)) {
      res.status(400).json({ error: "Invalid idea payload." });
      return;
    }
    if (!req.caller?.isAdmin && idea.authorId !== req.caller?.uid) {
      res.status(403).json({ error: "Cannot modify another user's idea." });
      return;
    }
    store.ideas[idea.id] = {
      ...idea,
      authorEmail: req.caller?.email || "",
      syncedAt: new Date().toISOString(),
    };
    ensureCandidateCareerEntry(
      String(idea.authorId || req.caller?.uid || ""),
      String(idea.authorName || req.caller?.displayName || "Builder"),
      req.caller?.email || ""
    );
    saveStore();
    res.json({ ok: true });
  });

  app.post("/api/sync-submission", verifyFirebaseBearerToken, (req: AuthenticatedRequest, res) => {
    const sub = req.body?.submission as Record<string, unknown> | undefined;
    if (!sub || typeof sub.id !== "string" || !/^[a-zA-Z0-9_-]+$/.test(sub.id)) {
      res.status(400).json({ error: "Invalid submission payload." });
      return;
    }
    if (!req.caller?.isAdmin && sub.authorId !== req.caller?.uid) {
      res.status(403).json({ error: "Cannot modify another user's submission." });
      return;
    }
    const existing = store.submissions[sub.id];
    store.submissions[sub.id] = {
      ...sub,
      rank: existing && !req.caller?.isAdmin ? existing.rank ?? sub.rank : sub.rank,
      adminNotes: existing && !req.caller?.isAdmin ? existing.adminNotes ?? sub.adminNotes : sub.adminNotes,
      candidateEmail: req.caller?.email || existing?.candidateEmail || "",
      syncedAt: new Date().toISOString(),
    };
    ensureCandidateCareerEntry(
      String(sub.authorId || req.caller?.uid || ""),
      String(sub.candidateName || req.caller?.displayName || "Builder"),
      req.caller?.email || String(existing?.candidateEmail || "")
    );
    saveStore();
    res.json({ ok: true });
  });

  // Generate & package a project ZIP from idea/code and push to Google Drive
  app.post("/api/generate-zip", verifyFirebaseBearerToken, async (req: AuthenticatedRequest, res) => {
    const {
      title = "indian-mystery-project",
      description = "",
      architecture = "",
      codeSnippet = "",
      githubUrl = "",
      targetAudience = "",
      marketDifferentiators = "",
    } = req.body ?? {};

    const zip = new AdmZip();
    const safeSlug = String(title)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 50) || "agent-project";

    const readme = [
      `# ${String(title)}`,
      "",
      `Generated by Indian Mystery Portal for ${req.caller?.displayName || "Builder"}`,
      "",
      `## Description\n${String(description)}`,
      "",
      `## Agent Architecture\n${String(architecture)}`,
      "",
      `## Target Audience\n${String(targetAudience)}`,
      "",
      `## Market Differentiators\n${String(marketDifferentiators)}`,
      githubUrl ? `\n## GitHub Repository\n${String(githubUrl)}` : "",
    ].join("\n");

    zip.addFile("README.md", Buffer.from(readme, "utf-8"));
    zip.addFile(
      "indian_mystery_spec.json",
      Buffer.from(
        JSON.stringify(
          {
            title,
            description,
            architecture,
            targetAudience,
            marketDifferentiators,
            githubUrl,
            generatedAt: new Date().toISOString(),
          },
          null,
          2
        ),
        "utf-8"
      )
    );
    if (String(codeSnippet).trim()) {
      zip.addFile("agent_implementation.txt", Buffer.from(String(codeSnippet), "utf-8"));
    }

    const buf = zip.toBuffer();
    const authorId = req.caller?.uid || "unknown";
    const authorName = req.caller?.displayName || "Builder";
    const userFolderName = buildUserFolderName(authorName, authorId);
    const serverZipId = `zip_${Date.now()}_${crypto.randomBytes(4).toString("hex")}`;
    const zipFileName = `${safeSlug}.zip`;
    const zipPath = resolveConfinedZipPath(serverZipId, userFolderName);
    if (!zipPath) {
      res.status(500).json({ error: "Could not allocate ZIP storage path." });
      return;
    }
    fs.writeFileSync(zipPath, buf);

    let driveFileId = "";
    let driveFileUrl = "";
    let driveSubfolderId = store.userDriveFolders[authorId]?.folderId || "";
    let driveSubfolderUrl = store.userDriveFolders[authorId]?.folderUrl || "";
    let zipUploadStatus: "uploaded_to_drive" | "staged_for_drive" = "staged_for_drive";
    let message = `Generated ZIP grouped under "${userFolderName}" and staged for Google Drive sync.`;

    const driveToken = String(req.headers["x-drive-token"] || "").trim();
    if (driveToken) {
      const subfolder = await findOrCreateUserDriveSubfolder(
        driveToken,
        TARGET_DRIVE_FOLDER_ID,
        authorId,
        authorName
      );
      if (subfolder.ok && subfolder.folderId) {
        driveSubfolderId = subfolder.folderId;
        driveSubfolderUrl = subfolder.folderUrl || "";
      }
      const destinationFolderId = subfolder.ok && subfolder.folderId ? subfolder.folderId : TARGET_DRIVE_FOLDER_ID;
      const upload = await uploadZipBufferToDriveFolder(
        buf,
        `${serverZipId}_${zipFileName}`,
        driveToken,
        destinationFolderId
      );
      if (upload.ok && upload.fileId) {
        driveFileId = upload.fileId;
        driveFileUrl = upload.webViewLink || "";
        zipUploadStatus = "uploaded_to_drive";
        message = subfolder.ok
          ? `Generated ZIP and pushed to Google Drive folder "${userFolderName}".`
          : "Generated ZIP archive and pushed directly to Google Drive folder.";
      } else {
        message = `Generated ZIP in "${userFolderName}" (staged for Admin Drive push: ${upload.error || "folder access required"}).`;
      }
    }

    store.zips[serverZipId] = {
      serverZipId,
      fileName: zipFileName,
      authorId,
      authorName,
      sizeBytes: buf.length,
      driveFileId,
      driveFileUrl,
      driveSubfolderId,
      driveSubfolderName: userFolderName,
      driveSubfolderUrl,
      zipUploadStatus,
      filesList: ["README.md", "indian_mystery_spec.json", ...(String(codeSnippet).trim() ? ["agent_implementation.txt"] : [])],
      createdAt: new Date().toISOString(),
    };
    saveStore();

    res.json({
      serverZipId,
      zipFileName,
      sizeBytes: buf.length,
      driveFileId,
      driveFileUrl,
      driveSubfolderId,
      driveSubfolderName: userFolderName,
      driveSubfolderUrl,
      zipUploadStatus,
      driveFolderUrl: driveSubfolderUrl || TARGET_DRIVE_FOLDER_URL,
      message,
    });
  });

  // Download staged ZIP (owner or admin)
  app.get("/api/zips/:serverZipId/download", verifyFirebaseBearerToken, (req: AuthenticatedRequest, res) => {
    const serverZipId = String(req.params.serverZipId || "");
    const meta = store.zips[serverZipId];
    if (!meta) {
      res.status(404).json({ error: "ZIP archive not found." });
      return;
    }
    if (!req.caller?.isAdmin && meta.authorId !== req.caller?.uid) {
      res.status(403).json({ error: "Access denied for this ZIP archive." });
      return;
    }
    const zipPath = locateExistingZipPath(serverZipId);
    if (!zipPath) {
      res.status(404).json({ error: "ZIP file missing on disk." });
      return;
    }
    res.download(zipPath, meta.fileName);
  });

  // Dedicated Admin Credential Login (admin@admin.com)
  app.post("/api/admin/login", (req, res) => {
    const { email = "", password = "" } = req.body ?? {};
    const expectedEmail = (process.env.ADMIN_EMAIL || DEFAULT_ADMIN_EMAIL).trim().toLowerCase();
    const submittedEmail = String(email).trim().toLowerCase();
    const submittedPass = String(password);

    if (submittedEmail !== expectedEmail) {
      res.status(401).json({ error: "Invalid administrator email or password." });
      return;
    }

    let passwordMatches = false;
    if (process.env.ADMIN_PASSWORD) {
      const a = Buffer.from(submittedPass);
      const b = Buffer.from(process.env.ADMIN_PASSWORD);
      passwordMatches = a.length === b.length && crypto.timingSafeEqual(a, b);
    } else {
      passwordMatches = verifyPasswordScrypt(submittedPass, DEFAULT_ADMIN_SCRYPT);
    }

    if (!passwordMatches) {
      res.status(401).json({ error: "Invalid administrator email or password." });
      return;
    }

    const token = signAdminSessionToken(expectedEmail);
    res.json({
      token,
      email: expectedEmail,
      role: "admin",
    });
  });

  // Admin Console Routes
  app.get("/api/admin/overview", verifyAdminBearerToken, (_req, res) => {
    res.json({
      ideaStandards: store.ideaStandards,
      ideas: Object.values(store.ideas),
      submissions: Object.values(store.submissions),
      mailDispatches: store.mailDispatches,
      zips: Object.values(store.zips),
      driveFolderId: TARGET_DRIVE_FOLDER_ID,
      driveFolderUrl: TARGET_DRIVE_FOLDER_URL,
    });
  });

  app.post("/api/admin/standards", verifyAdminBearerToken, (req: AuthenticatedRequest, res) => {
    const {
      complexityLevel = "intermediate",
      minimumArchitectureDepth = "",
      requireGithubOrZip = true,
      requireRecording = false,
    } = req.body ?? {};

    const allowedLevels = new Set(["foundational", "intermediate", "advanced", "production_grade"]);
    if (!allowedLevels.has(String(complexityLevel))) {
      res.status(400).json({ error: "Invalid complexity level." });
      return;
    }
    if (String(minimumArchitectureDepth).trim().length < 5) {
      res.status(400).json({ error: "Complexity criteria description must be at least 5 characters." });
      return;
    }

    store.ideaStandards = {
      id: "idea_standards",
      complexityLevel: complexityLevel as IdeaStandardSettings["complexityLevel"],
      minimumArchitectureDepth: String(minimumArchitectureDepth).trim().slice(0, 2000),
      requireGithubOrZip: Boolean(requireGithubOrZip),
      requireRecording: Boolean(requireRecording),
      updatedByUid: req.caller?.uid || "admin_board",
      updatedAt: new Date().toISOString(),
    };
    saveStore();
    res.json(store.ideaStandards);
  });

  app.post("/api/admin/submissions/:id/review", verifyAdminBearerToken, (req, res) => {
    const id = String(req.params.id || "");
    const existing = store.submissions[id];
    if (!existing) {
      res.status(404).json({ error: "Submission not found in server registry." });
      return;
    }
    const { rank = 0, status = "analyzed", adminNotes = "", certificateId = "", isShowcased = false } =
      req.body ?? {};
    store.submissions[id] = {
      ...existing,
      rank: Math.max(0, Math.min(9999, Number(rank) || 0)),
      status: String(status),
      adminNotes: String(adminNotes).slice(0, 2000),
      certificateId: String(certificateId).slice(0, 120),
      isShowcased: Boolean(isShowcased),
      updatedAt: new Date().toISOString(),
    };
    saveStore();
    res.json({ ok: true, submission: store.submissions[id] });
  });

  app.post("/api/admin/push-zip-to-drive/:serverZipId", verifyAdminBearerToken, async (req, res) => {
    const serverZipId = String(req.params.serverZipId || "");
    const driveToken = String(req.headers["x-drive-token"] || "").trim();
    if (!driveToken) {
      res.status(400).json({ error: "Connect Google Drive first to push ZIP files into your folder." });
      return;
    }

    const zipMeta = store.zips[serverZipId];
    const zipPath = locateExistingZipPath(serverZipId);
    if (!zipMeta || !zipPath) {
      res.status(404).json({ error: "Staged ZIP file not found." });
      return;
    }

    const subfolder = await findOrCreateUserDriveSubfolder(
      driveToken,
      TARGET_DRIVE_FOLDER_ID,
      zipMeta.authorId,
      zipMeta.authorName
    );
    const destinationFolderId = subfolder.ok && subfolder.folderId ? subfolder.folderId : TARGET_DRIVE_FOLDER_ID;

    const buf = fs.readFileSync(zipPath);
    const upload = await uploadZipBufferToDriveFolder(
      buf,
      `${serverZipId}_${zipMeta.fileName}`,
      driveToken,
      destinationFolderId
    );
    if (!upload.ok || !upload.fileId) {
      res.status(502).json({ error: upload.error || "Google Drive upload failed." });
      return;
    }

    zipMeta.driveFileId = upload.fileId;
    zipMeta.driveFileUrl = upload.webViewLink || "";
    zipMeta.driveSubfolderName = subfolder.folderName;
    if (subfolder.ok && subfolder.folderId) {
      zipMeta.driveSubfolderId = subfolder.folderId;
      zipMeta.driveSubfolderUrl = subfolder.folderUrl || "";
    }
    zipMeta.zipUploadStatus = "uploaded_to_drive";

    // Propagate Drive link to matching ideas & submissions
    for (const idea of Object.values(store.ideas)) {
      if (idea.serverZipId === serverZipId) {
        idea.driveFileId = zipMeta.driveFileId;
        idea.driveFileUrl = zipMeta.driveFileUrl;
        idea.zipUploadStatus = "uploaded_to_drive";
      }
    }
    for (const sub of Object.values(store.submissions)) {
      if (sub.serverZipId === serverZipId) {
        sub.driveFileId = zipMeta.driveFileId;
        sub.driveFileUrl = zipMeta.driveFileUrl;
        sub.zipUploadStatus = "uploaded_to_drive";
      }
    }
    saveStore();

    res.json({
      ok: true,
      serverZipId,
      driveFileId: zipMeta.driveFileId,
      driveFileUrl: zipMeta.driveFileUrl,
      driveSubfolderId: zipMeta.driveSubfolderId || "",
      driveSubfolderName: zipMeta.driveSubfolderName,
      driveSubfolderUrl: zipMeta.driveSubfolderUrl || "",
      driveFolderUrl: zipMeta.driveSubfolderUrl || TARGET_DRIVE_FOLDER_URL,
    });
  });

  // Validate Candidate Idea against Admin Complexity Standard
  app.post("/api/validate-idea", verifyFirebaseBearerToken, async (req: AuthenticatedRequest, res) => {
    if (!process.env.GEMINI_API_KEY) {
      res.status(500).json({ error: "Gemini API key is not configured on the server." });
      return;
    }

    const {
      title = "",
      category = "",
      problemStatement = "",
      agentArchitecture = "",
      targetAudience = "",
      marketDifferentiators = "",
      githubUrl = "",
      serverZipId = "",
      recordingUrl = "",
    } = req.body ?? {};

    const standards = store.ideaStandards;
    const preflightFailures: string[] = [];

    if (standards.requireGithubOrZip && !String(githubUrl).trim() && !String(serverZipId).trim()) {
      preflightFailures.push(
        "Admin standard requires attaching either a valid GitHub repository URL or a project ZIP file."
      );
    }
    if (standards.requireRecording && !String(recordingUrl).trim()) {
      preflightFailures.push(
        "Admin standard requires attaching a walkthrough recording URL before this idea can be published."
      );
    }

    const repoContext = String(githubUrl).trim() ? await inspectGithubRepository(String(githubUrl)) : null;
    const zipSummary = getZipContextFromStore(String(serverZipId));

    const prompt = `You are the Idea Complexity Gatekeeper for "Indian Mystery".

The Administrator has configured the following mandatory Idea Complexity Standard:
- Required Complexity Level: ${standards.complexityLevel}
- Minimum Architecture & Quality Rubric: ${standards.minimumArchitectureDepth}
- Require GitHub Link or Project ZIP: ${standards.requireGithubOrZip}
- Require Walkthrough Recording: ${standards.requireRecording}

Candidate Submitted Idea:
- Title: ${String(title).slice(0, 160)}
- Category: ${String(category).slice(0, 80)}
- Problem Statement: ${String(problemStatement).slice(0, 2500)}
- Proposed Agent Architecture: ${String(agentArchitecture).slice(0, 3000)}
- Target Audience: ${String(targetAudience).slice(0, 1000)}
- Market Differentiators: ${String(marketDifferentiators).slice(0, 1500)}
- GitHub URL: ${String(githubUrl || "Not provided")}
- Project ZIP Attached: ${zipSummary ? "Yes" : "No"}
- Walkthrough Recording URL: ${String(recordingUrl || "Not provided")}

${repoContext ? `GitHub Inspection:\n${repoContext.summaryText}\n` : ""}
${zipSummary ? `Uploaded ZIP Archive Inspection:\n${zipSummary}\n` : ""}
${preflightFailures.length > 0 ? `Preflight Requirement Gaps:\n${preflightFailures.join("\n")}\n` : ""}

Evaluate strictly whether this idea (and its attached GitHub/ZIP/recording) satisfies the Admin's "${standards.complexityLevel}" complexity standard and rubric.
- If ANY preflight requirement gap exists, or if the architecture/problem/code is too shallow, generic, or missing the technical depth expected for "${standards.complexityLevel}", you MUST set meetsStandard = false.
- Provide specific, constructive suggestions in "suggestions" telling the candidate exactly what to strengthen, fix, or re-upload (project ZIP, GitHub code, or recording) so it passes on resubmission.`;

    try {
      const response = await ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents: prompt,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.MEDIUM },
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              meetsStandard: { type: Type.BOOLEAN },
              evaluatedComplexity: { type: Type.STRING },
              verdictSummary: { type: Type.STRING },
              suggestions: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
            },
            required: ["meetsStandard", "evaluatedComplexity", "verdictSummary", "suggestions"],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? "{}").trim()) as {
        meetsStandard?: boolean;
        evaluatedComplexity?: string;
        verdictSummary?: string;
        suggestions?: string[];
      };

      const meetsStandard = preflightFailures.length === 0 && Boolean(parsed.meetsStandard);
      const suggestions = [
        ...preflightFailures,
        ...(Array.isArray(parsed.suggestions) ? parsed.suggestions.map((s) => String(s).slice(0, 580)) : []),
      ].slice(0, 15);

      res.json({
        meetsStandard,
        targetComplexityLevel: standards.complexityLevel,
        evaluatedComplexity: String(parsed.evaluatedComplexity || standards.complexityLevel).slice(0, 80),
        verdictSummary: String(parsed.verdictSummary || "").slice(0, 2800),
        suggestions,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to validate idea complexity.";
      res.status(502).json({ error: message });
    }
  });

  // AI Agent & Portal Code / GitHub / ZIP Analyzer
  app.post("/api/analyze-submission", verifyFirebaseBearerToken, async (req: AuthenticatedRequest, res) => {
    if (!process.env.GEMINI_API_KEY) {
      res.status(500).json({ error: "Gemini API key is not configured on the server." });
      return;
    }

    const {
      projectTitle = "",
      description = "",
      githubUrl = "",
      serverZipId = "",
      codeSnippet = "",
      techStack = [],
      demoUrl = "",
      videoUrl = "",
      hostedPlatform = "",
      targetAudience = "",
      marketDifferentiators = "",
    } = req.body ?? {};

    if (typeof projectTitle !== "string" || projectTitle.trim().length < 3) {
      res.status(400).json({ error: "Project title is required (at least 3 characters)." });
      return;
    }

    const hasGithub = typeof githubUrl === "string" && githubUrl.trim().length > 0;
    if (hasGithub && !parseSafeGithubRepo(githubUrl)) {
      res.status(400).json({ error: "GitHub URL must be formatted as https://github.com/owner/repo." });
      return;
    }

    if (!hasGithub && !String(serverZipId).trim() && !String(codeSnippet).trim()) {
      res.status(400).json({
        error: "Provide a GitHub repository URL, upload a project ZIP file, or paste your source code.",
      });
      return;
    }

    if (!validateExternalHttpUrl(String(demoUrl)) || !validateExternalHttpUrl(String(videoUrl))) {
      res.status(400).json({ error: "Demo URL and Video URL must use http:// or https://." });
      return;
    }

    const repoContext = hasGithub ? await inspectGithubRepository(githubUrl) : null;
    const zipSummary = getZipContextFromStore(String(serverZipId));
    const standards = store.ideaStandards;

    const recordingMissing = standards.requireRecording && !String(videoUrl).trim();

    const prompt = `You are the Principal AI Agent & Portal Code Reviewer for "Indian Mystery".

Analyze the candidate's submitted AI agent / portal implementation thoroughly against both engineering best practices AND the Admin Complexity Standard:
- Required Complexity Level: ${standards.complexityLevel}
- Complexity Rubric: ${standards.minimumArchitectureDepth}
- Require Walkthrough Recording: ${standards.requireRecording}

Candidate Project Details:
- Project Title: ${String(projectTitle).slice(0, 160)}
- Description: ${String(description).slice(0, 3000)}
- Tech Stack: ${Array.isArray(techStack) ? techStack.slice(0, 15).join(", ") : ""}
- GitHub URL: ${String(githubUrl || "Not provided").slice(0, 500)}
- Project ZIP Uploaded: ${zipSummary ? "Yes" : "No"}
- Demo URL: ${String(demoUrl || "Not provided yet").slice(0, 500)}
- Recording / Video URL: ${String(videoUrl || "Not provided yet").slice(0, 500)}
- Hosted Platform: ${String(hostedPlatform || "Not specified").slice(0, 160)}
- Target Audience: ${String(targetAudience || "Not specified").slice(0, 1000)}
- Market Differentiators: ${String(marketDifferentiators || "Not specified").slice(0, 1500)}

${repoContext ? `GitHub Repository Inspection:\nAccessible: ${repoContext.accessible}\nFiles Inspected: ${repoContext.filesInspected.join(", ") || "None"}\n${repoContext.summaryText}\n` : ""}
${zipSummary ? `Uploaded ZIP Archive Inspection:\n${zipSummary}\n` : ""}
Candidate Provided Code Snippet:
${String(codeSnippet || "No inline code snippet provided.").slice(0, 15000)}

Evaluation Rules:
1. Inspect the GitHub repo AND/OR uploaded ZIP project files AND inline code for bugs, security leaks, broken agent logic, missing error handling, or portal issues.
2. Verify whether the implementation meets the Admin's "${standards.complexityLevel}" complexity standard (${standards.minimumArchitectureDepth}).
3. If the recording is required (${standards.requireRecording}) and missing, or if neither GitHub nor ZIP code could be read, or if code/complexity fails the standard, mark auditStatus as "critical_issues" or "needs_revision" and list every actionable fix in issuesFound so the candidate can revise and re-upload their ZIP and recording.
4. Only mark auditStatus as "verified" and certificateEligible as true when the implementation satisfies the complexity standard without critical defects.`;

    try {
      const response = await ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents: prompt,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.MEDIUM },
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              auditStatus: { type: Type.STRING },
              summary: { type: Type.STRING },
              issuesFound: { type: Type.ARRAY, items: { type: Type.STRING } },
              strengths: { type: Type.ARRAY, items: { type: Type.STRING } },
              marketFitAnalysis: { type: Type.STRING },
              certificateEligible: { type: Type.BOOLEAN },
            },
            required: [
              "auditStatus",
              "summary",
              "issuesFound",
              "strengths",
              "marketFitAnalysis",
              "certificateEligible",
            ],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? "{}").trim()) as {
        auditStatus?: string;
        summary?: string;
        issuesFound?: string[];
        strengths?: string[];
        marketFitAnalysis?: string;
        certificateEligible?: boolean;
      };

      const allowedStatuses = new Set(["verified", "needs_revision", "critical_issues"]);
      let auditStatus = allowedStatuses.has(parsed.auditStatus || "")
        ? (parsed.auditStatus as "verified" | "needs_revision" | "critical_issues")
        : "needs_revision";

      const issuesFound = Array.isArray(parsed.issuesFound)
        ? parsed.issuesFound.slice(0, 20).map((s) => String(s).slice(0, 580))
        : [];

      if (recordingMissing) {
        auditStatus = "needs_revision";
        issuesFound.unshift(
          "Walkthrough recording URL is required by the Admin standard. Please upload/attach your recording and resubmit."
        );
      }

      const certificateEligible = Boolean(parsed.certificateEligible && auditStatus === "verified" && !recordingMissing);

      res.json({
        auditStatus,
        summary: (parsed.summary || "Audit completed.").slice(0, 3800),
        issuesFound: issuesFound.slice(0, 20),
        strengths: Array.isArray(parsed.strengths)
          ? parsed.strengths.slice(0, 15).map((s) => String(s).slice(0, 580))
          : [],
        marketFitAnalysis: (parsed.marketFitAnalysis || "").slice(0, 1900),
        certificateEligible,
        repoMeta: {
          accessible: Boolean(repoContext?.accessible || zipSummary),
          filesInspected: repoContext?.filesInspected.length
            ? repoContext.filesInspected
            : store.zips[String(serverZipId)]?.filesList.slice(0, 8) || [],
          fetchError: repoContext?.fetchError || null,
        },
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to run AI agent audit.";
      res.status(502).json({ error: message });
    }
  });

  // Portfolio-wide Ideas, Submissions, Market Differentiators & Target Audience Analysis
  app.post("/api/analyze-ideas", verifyFirebaseBearerToken, async (req: AuthenticatedRequest, res) => {
    if (!process.env.GEMINI_API_KEY) {
      res.status(500).json({ error: "Gemini API key is not configured on the server." });
      return;
    }

    const { ideas = [], submissions = [] } = req.body ?? {};
    const sanitizedIdeas = (Array.isArray(ideas) ? ideas : []).slice(0, 40).map((item: Record<string, unknown>) => ({
      title: String(item.title || "").slice(0, 120),
      category: String(item.category || "").slice(0, 60),
      problemStatement: String(item.problemStatement || "").slice(0, 300),
      targetAudience: String(item.targetAudience || "").slice(0, 240),
      marketDifferentiators: String(item.marketDifferentiators || "").slice(0, 300),
      status: String(item.status || ""),
    }));

    const sanitizedSubs = (Array.isArray(submissions) ? submissions : []).slice(0, 40).map((item: Record<string, unknown>) => ({
      projectTitle: String(item.projectTitle || "").slice(0, 120),
      techStack: Array.isArray(item.techStack) ? item.techStack.slice(0, 10) : [],
      targetAudience: String(item.targetAudience || "").slice(0, 240),
      marketDifferentiators: String(item.marketDifferentiators || "").slice(0, 300),
      hostedPlatform: String(item.hostedPlatform || "").slice(0, 80),
      aiAuditStatus: String(item.aiAuditStatus || ""),
    }));

    const prompt = `Analyze the portfolio of AI agent ideas and candidate submissions on "Indian Mystery".

Submitted Ideas (${sanitizedIdeas.length}):
${JSON.stringify(sanitizedIdeas, null, 2)}

Submitted Implementations (${sanitizedSubs.length}):
${JSON.stringify(sanitizedSubs, null, 2)}

Synthesize clearly:
1. themesSummary: What kinds of AI agent ideas and products candidates are creating.
2. audienceSegments: Who the primary target audiences are across these products.
3. differentiatorPatterns: What the sharpest market differentiators are across the cohort.
4. strategicRecommendations: Concrete gaps, opportunities, and next areas builders should explore.`;

    try {
      const response = await ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents: prompt,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              themesSummary: { type: Type.STRING },
              audienceSegments: { type: Type.ARRAY, items: { type: Type.STRING } },
              differentiatorPatterns: { type: Type.ARRAY, items: { type: Type.STRING } },
              strategicRecommendations: { type: Type.ARRAY, items: { type: Type.STRING } },
            },
            required: [
              "themesSummary",
              "audienceSegments",
              "differentiatorPatterns",
              "strategicRecommendations",
            ],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? "{}").trim());
      res.json(parsed);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to analyze ideas portfolio.";
      res.status(502).json({ error: message });
    }
  });

  // Admin Rank Email Dispatch
  app.post("/api/send-rank-email", verifyAdminBearerToken, async (req: AuthenticatedRequest, res) => {
    const {
      submissionId = "",
      recipientEmail = "",
      candidateName = "",
      projectTitle = "",
      rank = 0,
      adminNotes = "",
      showcaseUrl = "",
      certificateId = "",
    } = req.body ?? {};

    const cleanEmail = String(recipientEmail).trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      res.status(400).json({ error: "A valid candidate email address is required." });
      return;
    }

    const numericRank = Number(rank);
    if (!Number.isInteger(numericRank) || numericRank < 1 || numericRank > 9999) {
      res.status(400).json({ error: "Please assign a valid numeric rank (1 or higher) before mailing." });
      return;
    }

    const subject = `Indian Mystery Cohort Rank #${numericRank} — ${String(projectTitle).slice(0, 120)}`;
    const lines = [
      `Hello ${String(candidateName || "Builder").slice(0, 120)},`,
      "",
      `Your AI agent submission "${String(projectTitle).slice(0, 160)}" on Indian Mystery has been reviewed and ranked.`,
      "",
      `Official Rank: #${numericRank}`,
      certificateId ? `Certificate ID: ${String(certificateId).slice(0, 120)}` : "",
      showcaseUrl ? `Hosted Showcase URL: ${String(showcaseUrl).slice(0, 400)}` : "",
      adminNotes ? `\nReviewer Notes:\n${String(adminNotes).slice(0, 1500)}` : "",
      "",
      "Congratulations on building and shipping with Indian Mystery.",
      "— Indian Mystery Review Board",
    ].filter((line, idx, arr) => !(line === "" && arr[idx - 1] === ""));

    const body = lines.join("\n");
    const mailtoUrl = `mailto:${encodeURIComponent(cleanEmail)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

    let deliveryMethod: "smtp" | "mailto_client" = "mailto_client";
    let message = "Rank email prepared. Launch your mail client or copy the message to deliver.";

    if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
      try {
        const transporter = nodemailer.createTransport({
          host: process.env.SMTP_HOST,
          port: Number(process.env.SMTP_PORT || 587),
          secure: Number(process.env.SMTP_PORT || 587) === 465,
          auth: {
            user: process.env.SMTP_USER,
            pass: process.env.SMTP_PASS,
          },
        });

        await transporter.sendMail({
          from: process.env.SMTP_FROM || process.env.SMTP_USER,
          to: cleanEmail,
          subject,
          text: body,
        });

        deliveryMethod = "smtp";
        message = `Rank #${numericRank} notification sent via SMTP to ${cleanEmail}.`;
      } catch (err) {
        const smtpError = err instanceof Error ? err.message : "SMTP delivery failed.";
        res.status(502).json({
          error: `SMTP send failed: ${smtpError}`,
          mailtoUrl,
          subject,
          body,
        });
        return;
      }
    }

    const dispatchRecord = {
      id: `mail_${Date.now()}_${crypto.randomBytes(3).toString("hex")}`,
      submissionId: String(submissionId),
      recipientEmail: cleanEmail,
      candidateName: String(candidateName).slice(0, 120),
      projectTitle: String(projectTitle).slice(0, 160),
      rank: numericRank,
      subject,
      bodyPreview: body,
      deliveryMethod,
      sentByUid: req.caller?.uid || "admin_board",
      createdAt: new Date().toISOString(),
    };
    store.mailDispatches.unshift(dispatchRecord);
    if (submissionId && store.submissions[String(submissionId)]) {
      store.submissions[String(submissionId)].lastMailedAt = dispatchRecord.createdAt;
    }
    saveStore();

    res.json({
      deliveryMethod,
      subject,
      body,
      mailtoUrl,
      message,
      dispatchRecord,
    });
  });

  // --- Career Portfolio, Resume Download, Company HR & Job Matching Endpoints ---
  function buildCandidateProfilePayload(uid: string, contactUnlocked: boolean) {
    const storedProfile = store.careerProfiles[uid];
    const candidateIdeas = Object.values(store.ideas).filter(
      (i) => String(i.authorId || "") === uid && i.status !== "rejected" && i.status !== "archived"
    );
    const candidateSubs = Object.values(store.submissions).filter(
      (s) => String(s.authorId || "") === uid && s.status !== "rejected"
    );

    const hasResume = Boolean(
      storedProfile?.resumeStoredName &&
        fs.existsSync(path.resolve(RESUMES_DIR, storedProfile.resumeStoredName))
    );

    const inferredName =
      storedProfile?.displayName ||
      String(candidateSubs[0]?.candidateName || candidateIdeas[0]?.authorName || "Builder");
    const inferredEmail =
      storedProfile?.email ||
      String(candidateSubs[0]?.candidateEmail || candidateIdeas[0]?.authorEmail || "");
    const derivedSkills = Array.from(
      new Set([
        ...(storedProfile?.skills || []),
        ...candidateSubs.flatMap((s) => (Array.isArray(s.techStack) ? s.techStack.map(String) : [])),
      ])
    ).slice(0, 20);

    return {
      uid,
      displayName: inferredName,
      headline: storedProfile?.headline || "AI Agent Engineer & Product Builder",
      location: storedProfile?.location || "",
      availability: storedProfile?.availability || "open_to_work",
      skills: derivedSkills,
      bio: storedProfile?.bio || "",
      linkedinUrl: contactUnlocked ? storedProfile?.linkedinUrl || "" : "",
      githubProfileUrl: storedProfile?.githubProfileUrl || "",
      phone: contactUnlocked ? storedProfile?.phone || "" : undefined,
      email: contactUnlocked ? inferredEmail : undefined,
      hasResume,
      resumeFileName: hasResume ? storedProfile?.resumeFileName || "resume.pdf" : undefined,
      resumeSizeBytes: hasResume ? storedProfile?.resumeSizeBytes : undefined,
      resumeUploadedAt: hasResume ? storedProfile?.resumeUploadedAt : undefined,
      contactUnlocked,
      ideas: candidateIdeas.map((i): Record<string, unknown> => ({
        ...i,
        authorEmail: undefined,
      })),
      submissions: candidateSubs.map((s): Record<string, unknown> => ({
        ...s,
        candidateEmail: undefined,
      })),
      updatedAt: storedProfile?.updatedAt || new Date().toISOString(),
    };
  }

  function listAllActiveCandidateProfiles(contactUnlocked: boolean) {
    const candidateUids = new Set<string>();
    for (const uid of Object.keys(store.careerProfiles)) {
      candidateUids.add(uid);
    }
    for (const idea of Object.values(store.ideas)) {
      const uid = String(idea.authorId || "");
      if (uid && idea.status !== "rejected" && idea.status !== "archived") {
        candidateUids.add(uid);
      }
    }
    for (const sub of Object.values(store.submissions)) {
      const uid = String(sub.authorId || "");
      if (uid && sub.status !== "rejected") {
        candidateUids.add(uid);
      }
    }

    return Array.from(candidateUids)
      .map((uid) => {
        const payload = buildCandidateProfilePayload(uid, contactUnlocked);
        if (
          payload.ideas.length === 0 &&
          payload.submissions.length === 0 &&
          !payload.bio &&
          !payload.hasResume
        ) {
          return null;
        }
        return payload;
      })
      .filter((p): p is NonNullable<typeof p> => Boolean(p));
  }

  function evaluateCandidateQualification(
    profile: ReturnType<typeof buildCandidateProfilePayload>,
    criteria: {
      requiredSkills: string[];
      descriptionText?: string;
      minProjectsCount: number;
      requireCertifiedProject: boolean;
      requireResume: boolean;
      jobId?: string;
    }
  ) {
    const corpus = [
      profile.headline,
      profile.bio,
      profile.location,
      ...profile.skills,
      ...profile.submissions.flatMap((s) => [
        String(s.projectTitle || ""),
        String(s.description || ""),
        ...(Array.isArray(s.techStack) ? s.techStack.map(String) : []),
      ]),
      ...profile.ideas.flatMap((i) => [
        String(i.title || ""),
        String(i.category || ""),
        String(i.problemStatement || ""),
        String(i.agentArchitecture || ""),
      ]),
    ]
      .join(" ")
      .toLowerCase();

    const matchedSkills: string[] = [];
    const missingSkills: string[] = [];
    for (const skill of criteria.requiredSkills) {
      const token = skill.trim().toLowerCase();
      if (!token) continue;
      if (corpus.includes(token)) {
        matchedSkills.push(skill);
      } else {
        missingSkills.push(skill);
      }
    }

    const meetsProjectCount = profile.submissions.length >= (criteria.minProjectsCount || 0);
    const meetsCertifiedCheck =
      !criteria.requireCertifiedProject ||
      profile.submissions.some((s) => String(s.status || "") === "certified");
    const meetsResumeCheck = !criteria.requireResume || Boolean(profile.hasResume);

    let matchesCustomKeywords = true;
    if (criteria.requiredSkills.length === 0 && criteria.descriptionText?.trim()) {
      const stopWords = new Set([
        "with", "that", "this", "from", "have", "your", "team", "will", "work", "experience",
        "building", "build", "looking", "role", "need", "skills", "must", "good", "strong",
      ]);
      const words = criteria.descriptionText
        .toLowerCase()
        .split(/[^a-z0-9+#.-]+/)
        .filter((w) => w.length >= 3 && !stopWords.has(w))
        .slice(0, 12);
      if (words.length > 0) {
        const hits = words.filter((w) => corpus.includes(w));
        hits.forEach((h) => matchedSkills.push(h));
        matchesCustomKeywords = hits.length >= Math.min(2, words.length);
      }
    }

    const meetsSkillThreshold =
      criteria.requiredSkills.length === 0
        ? matchesCustomKeywords
        : matchedSkills.length >= Math.max(1, Math.ceil(criteria.requiredSkills.length * 0.5));

    const hasApplied = criteria.jobId
      ? Object.values(store.jobApplications).some(
          (a) => a.jobId === criteria.jobId && a.candidateUid === profile.uid
        )
      : false;

    const qualified =
      meetsProjectCount && meetsCertifiedCheck && meetsResumeCheck && meetsSkillThreshold;

    return {
      profile,
      qualified,
      matchedSkills: Array.from(new Set(matchedSkills)),
      missingSkills,
      meetsProjectCount,
      meetsCertifiedCheck,
      meetsResumeCheck,
      hasApplied,
    };
  }

  app.get("/api/career/profiles", (req, res) => {
    const authHeader = req.headers.authorization;
    let companyCaller: { company: StoredCompanyAccount; hrMember?: StoredCompanyHrMember } | null = null;
    let isAdminCaller = false;
    if (authHeader?.startsWith("Bearer ")) {
      const tok = authHeader.slice(7).trim();
      companyCaller = verifyCompanySessionToken(tok);
      isAdminCaller = Boolean(verifyAdminSessionToken(tok));
    }
    const contactUnlocked = Boolean(companyCaller || isAdminCaller);
    const profiles = listAllActiveCandidateProfiles(contactUnlocked);
    res.json({ profiles, contactUnlocked });
  });

  app.get("/api/career/resume/:uid/download", async (req, res) => {
    const targetUid = String(req.params.uid || "").trim();
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      res.status(401).json({ error: "Company login or candidate sign in required to download resumes." });
      return;
    }
    const token = authHeader.slice(7).trim();
    const companySess = verifyCompanySessionToken(token);
    const adminSess = verifyAdminSessionToken(token);
    const fbCaller = !companySess && !adminSess ? await verifyFirebaseIdToken(token) : null;

    if (!companySess && !adminSess && (!fbCaller || fbCaller.uid !== targetUid)) {
      res.status(403).json({ error: "Sign in as a registered Company / HR member to download candidate resumes." });
      return;
    }

    const storedProfile = store.careerProfiles[targetUid];
    if (!storedProfile?.resumeStoredName) {
      res.status(404).json({ error: "This candidate has not uploaded a resume yet." });
      return;
    }
    const resolvedPath = path.resolve(RESUMES_DIR, storedProfile.resumeStoredName);
    if (!resolvedPath.startsWith(RESUMES_DIR + path.sep) || !fs.existsSync(resolvedPath)) {
      res.status(404).json({ error: "Resume file not found on server." });
      return;
    }

    res.download(resolvedPath, storedProfile.resumeFileName || "candidate_resume.pdf");
  });

  app.get("/api/career/my-profile", verifyFirebaseBearerToken, (req: AuthenticatedRequest, res) => {
    const uid = req.caller?.uid || "";
    ensureCandidateCareerEntry(uid, req.caller?.displayName || "Builder", req.caller?.email || "");
    const payload = buildCandidateProfilePayload(uid, true);
    res.json({
      profile: {
        ...payload,
        ideas: Object.values(store.ideas).filter((i) => String(i.authorId || "") === uid),
        submissions: Object.values(store.submissions).filter((s) => String(s.authorId || "") === uid),
      },
    });
  });

  app.post("/api/career/profile", verifyFirebaseBearerToken, (req: AuthenticatedRequest, res) => {
    const uid = req.caller?.uid || "";
    if (!uid) {
      res.status(401).json({ error: "Candidate authentication required." });
      return;
    }
    const {
      displayName = req.caller?.displayName || "Builder",
      headline = "AI Agent Engineer & Product Builder",
      location = "",
      availability = "open_to_work",
      skills = [],
      bio = "",
      linkedinUrl = "",
      githubProfileUrl = "",
      phone = "",
      email = req.caller?.email || "",
    } = req.body ?? {};

    if (!validateExternalHttpUrl(String(linkedinUrl)) || !validateExternalHttpUrl(String(githubProfileUrl))) {
      res.status(400).json({ error: "LinkedIn and GitHub URLs must start with http:// or https://." });
      return;
    }

    const allowedAvailability = new Set(["open_to_work", "freelance", "cofounder", "not_looking"]);
    const safeAvailability = allowedAvailability.has(String(availability))
      ? (String(availability) as StoredCareerProfile["availability"])
      : "open_to_work";

    const cleanSkills = (Array.isArray(skills) ? skills : String(skills).split(","))
      .map((s) => String(s).trim().slice(0, 50))
      .filter(Boolean)
      .slice(0, 18);

    const existing = store.careerProfiles[uid];
    const updated: StoredCareerProfile = {
      ...existing,
      uid,
      displayName: String(displayName).trim().slice(0, 120) || "Builder",
      headline: String(headline).trim().slice(0, 160) || "AI Agent Engineer & Product Builder",
      location: String(location).trim().slice(0, 120),
      availability: safeAvailability,
      skills: cleanSkills,
      bio: String(bio).trim().slice(0, 1500),
      linkedinUrl: String(linkedinUrl).trim().slice(0, 500),
      githubProfileUrl: String(githubProfileUrl).trim().slice(0, 500),
      phone: String(phone).trim().slice(0, 40),
      email: String(email || req.caller?.email || "").trim().slice(0, 254),
      updatedAt: new Date().toISOString(),
    };
    store.careerProfiles[uid] = updated;
    saveStore();
    res.json({ profile: buildCandidateProfilePayload(uid, true) });
  });

  app.get("/api/career/inquiries/my", verifyFirebaseBearerToken, (req: AuthenticatedRequest, res) => {
    const uid = req.caller?.uid || "";
    const inquiries = store.companyInquiries.filter((inq) => inq.candidateUid === uid);
    res.json({ inquiries });
  });

  app.get("/api/career/applications/my", verifyFirebaseBearerToken, (req: AuthenticatedRequest, res) => {
    const uid = req.caller?.uid || "";
    const applications = Object.values(store.jobApplications)
      .filter((appItem) => appItem.candidateUid === uid)
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
    res.json({ applications });
  });

  // --- Friend Referrals & Reference Progress Tracking ---
  const sanitizeReferralForClient = (ref: StoredCandidateReferral) => {
    const { resumeStoredName: _rsn, resumeMimeType: _rmt, ...publicRef } = ref;
    return publicRef;
  };

  app.get("/api/career/referrals/my", verifyFirebaseBearerToken, (req: AuthenticatedRequest, res) => {
    const uid = req.caller?.uid || "";
    const referrals = Object.values(store.referrals)
      .filter((r) => r.referrerUid === uid)
      .sort((a, b) => Date.parse(b.updatedAt || b.createdAt) - Date.parse(a.updatedAt || a.createdAt))
      .map(sanitizeReferralForClient);
    res.json({ referrals });
  });

  app.post("/api/career/referrals", verifyFirebaseBearerToken, (req: AuthenticatedRequest, res) => {
    const uid = req.caller?.uid || "";
    if (!uid) {
      res.status(401).json({ error: "Candidate authentication required." });
      return;
    }

    const {
      friendName = "",
      friendEmail = "",
      friendPhone = "",
      friendLinkedinUrl = "",
      skills = [],
      relationshipNote = "",
      jobId = "",
      stagedResumeId = "",
    } = req.body ?? {};

    const cleanFriendName = String(friendName).trim().slice(0, 120);
    const cleanFriendEmail = String(friendEmail).trim().toLowerCase().slice(0, 254);
    const cleanFriendPhone = String(friendPhone).trim().slice(0, 40);
    const cleanLinkedin = String(friendLinkedinUrl).trim().slice(0, 500);
    const cleanNote = String(relationshipNote).trim().slice(0, 2000);
    const cleanJobId = String(jobId).trim().slice(0, 120);
    const cleanStagedId = String(stagedResumeId).trim().slice(0, 120);

    if (cleanFriendName.length < 2) {
      res.status(400).json({ error: "Friend's full name must be at least 2 characters." });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanFriendEmail)) {
      res.status(400).json({ error: "Please enter a valid email address for your friend." });
      return;
    }
    if (!validateExternalHttpUrl(cleanLinkedin)) {
      res.status(400).json({ error: "Friend LinkedIn URL must start with http:// or https://." });
      return;
    }
    if (cleanNote.length < 10) {
      res.status(400).json({
        error: "Please include an endorsement / reference note of at least 10 characters.",
      });
      return;
    }

    let resolvedJobTitle = "General AI Talent Pool Referral";
    let resolvedCompanyId = "";
    let resolvedCompanyName = "All Hiring Companies";
    if (cleanJobId) {
      const targetJob = store.jobOpenings[cleanJobId];
      if (!targetJob || targetJob.status !== "open") {
        res.status(404).json({ error: "Selected job opening was not found or is closed." });
        return;
      }
      resolvedJobTitle = targetJob.title;
      resolvedCompanyId = targetJob.companyId;
      resolvedCompanyName = targetJob.companyName;
    }

    let stagedResume: StoredStagedReferralResume | undefined;
    if (cleanStagedId) {
      const found = store.stagedReferralResumes[cleanStagedId];
      if (!found || found.uploaderUid !== uid) {
        res.status(403).json({ error: "Uploaded resume reference is invalid or belongs to another user." });
        return;
      }
      stagedResume = found;
    }

    const cleanSkills = (Array.isArray(skills) ? skills : String(skills).split(","))
      .map((s) => String(s).trim().slice(0, 50))
      .filter(Boolean)
      .slice(0, 18);

    const referrerName =
      store.careerProfiles[uid]?.displayName || req.caller?.displayName || "Builder";
    const referrerEmail = store.careerProfiles[uid]?.email || req.caller?.email || "";
    ensureCandidateCareerEntry(uid, referrerName, referrerEmail);

    const now = new Date().toISOString();
    const id = `ref_${Date.now()}_${crypto.randomBytes(4).toString("hex")}`;
    const referral: StoredCandidateReferral = {
      id,
      referrerUid: uid,
      referrerName,
      referrerEmail,
      friendName: cleanFriendName,
      friendEmail: cleanFriendEmail,
      friendPhone: cleanFriendPhone,
      friendLinkedinUrl: cleanLinkedin,
      skills: cleanSkills,
      relationshipNote: cleanNote,
      jobId: cleanJobId,
      jobTitle: resolvedJobTitle,
      companyId: resolvedCompanyId,
      companyName: resolvedCompanyName,
      hasResume: Boolean(stagedResume),
      resumeFileName: stagedResume?.fileName,
      resumeStoredName: stagedResume?.storedName,
      resumeMimeType: stagedResume?.mimeType,
      resumeSizeBytes: stagedResume?.sizeBytes,
      status: "submitted",
      hrNotes: "",
      statusHistory: [
        {
          status: "submitted",
          note: `Referred by ${referrerName}${
            cleanJobId ? ` for "${resolvedJobTitle}"` : " into the open talent pool"
          }.`,
          updatedBy: referrerName,
          updatedAt: now,
        },
      ],
      createdAt: now,
      updatedAt: now,
    };

    store.referrals[id] = referral;
    if (stagedResume) {
      delete store.stagedReferralResumes[stagedResume.id];
    }
    saveStore();

    res.status(201).json({
      referral: sanitizeReferralForClient(referral),
      message: `Submitted referral for ${cleanFriendName}. You can track every HR review milestone below.`,
    });
  });

  app.get("/api/career/referrals/:referralId/resume/download", async (req, res) => {
    const referralId = String(req.params.referralId || "").trim();
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      res.status(401).json({ error: "Company HR login or referrer sign in required to download." });
      return;
    }
    const token = authHeader.slice(7).trim();
    const companySess = verifyCompanySessionToken(token);
    const adminSess = verifyAdminSessionToken(token);
    const fbCaller = !companySess && !adminSess ? await verifyFirebaseIdToken(token) : null;

    const referral = store.referrals[referralId];
    if (!referral) {
      res.status(404).json({ error: "Referral record not found." });
      return;
    }

    const companyAuthorized =
      companySess && (!referral.companyId || referral.companyId === companySess.company.id);
    const referrerAuthorized = Boolean(fbCaller && referral.referrerUid === fbCaller.uid);

    if (!companyAuthorized && !adminSess && !referrerAuthorized) {
      res.status(403).json({
        error: "You do not have permission to download this referred candidate's resume.",
      });
      return;
    }

    if (!referral.hasResume || !referral.resumeStoredName) {
      res.status(404).json({ error: "No resume file was attached to this referral." });
      return;
    }

    const resolvedPath = path.resolve(REFERRAL_RESUMES_DIR, referral.resumeStoredName);
    if (!resolvedPath.startsWith(REFERRAL_RESUMES_DIR + path.sep) || !fs.existsSync(resolvedPath)) {
      res.status(404).json({ error: "Referred resume file not found on server." });
      return;
    }

    res.download(resolvedPath, referral.resumeFileName || "friend_resume.pdf");
  });

  app.post("/api/company/register", (req, res) => {
    const {
      companyName = "",
      contactName = "",
      email = "",
      password = "",
      website = "",
      industry = "",
      companySize = "",
    } = req.body ?? {};

    const cleanEmail = String(email).trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      res.status(400).json({ error: "Please provide a valid company work email address." });
      return;
    }
    if (String(companyName).trim().length < 2) {
      res.status(400).json({ error: "Company name must be at least 2 characters." });
      return;
    }
    if (String(contactName).trim().length < 2) {
      res.status(400).json({ error: "Recruiter / contact person name is required." });
      return;
    }
    if (String(password).length < 6) {
      res.status(400).json({ error: "Company password must be at least 6 characters." });
      return;
    }
    if (!validateExternalHttpUrl(String(website))) {
      res.status(400).json({ error: "Company website URL must start with http:// or https://." });
      return;
    }

    const existing =
      Object.values(store.companies).find((c) => c.email === cleanEmail) ||
      Object.values(store.companyHrMembers).find((h) => h.email === cleanEmail);
    if (existing) {
      res.status(409).json({ error: "A company or HR account with this email already exists. Please log in." });
      return;
    }

    const id = `cmp_${Date.now()}_${crypto.randomBytes(4).toString("hex")}`;
    const company: StoredCompanyAccount = {
      id,
      companyName: String(companyName).trim().slice(0, 140),
      contactName: String(contactName).trim().slice(0, 120),
      email: cleanEmail,
      passwordHash: hashPasswordScrypt(String(password)),
      website: String(website).trim().slice(0, 400),
      industry: String(industry).trim().slice(0, 100),
      companySize: String(companySize).trim().slice(0, 60),
      createdAt: new Date().toISOString(),
    };
    store.companies[id] = company;
    saveStore();

    const token = signCompanySessionToken(company);
    res.status(201).json({
      token,
      company: {
        id: company.id,
        companyName: company.companyName,
        contactName: company.contactName,
        email: company.email,
        website: company.website,
        industry: company.industry,
        companySize: company.companySize,
        createdAt: company.createdAt,
      },
    });
  });

  app.post("/api/company/login", (req, res) => {
    const { email = "", password = "" } = req.body ?? {};
    const cleanEmail = String(email).trim().toLowerCase();
    const company = Object.values(store.companies).find((c) => c.email === cleanEmail);
    if (company && verifyPasswordScrypt(String(password), company.passwordHash)) {
      const token = signCompanySessionToken(company);
      res.json({
        token,
        company: {
          id: company.id,
          companyName: company.companyName,
          contactName: company.contactName,
          email: company.email,
          website: company.website,
          industry: company.industry,
          companySize: company.companySize,
          createdAt: company.createdAt,
        },
      });
      return;
    }

    const hrMember = Object.values(store.companyHrMembers).find((h) => h.email === cleanEmail);
    if (hrMember && verifyPasswordScrypt(String(password), hrMember.passwordHash)) {
      const parentCompany = store.companies[hrMember.companyId];
      if (parentCompany) {
        const token = signCompanySessionToken(parentCompany, hrMember);
        res.json({
          token,
          company: {
            id: parentCompany.id,
            companyName: parentCompany.companyName,
            contactName: hrMember.name,
            email: parentCompany.email,
            website: parentCompany.website,
            industry: parentCompany.industry,
            companySize: parentCompany.companySize,
            hrPerson: {
              id: hrMember.id,
              name: hrMember.name,
              email: hrMember.email,
              roleTitle: hrMember.roleTitle,
            },
            createdAt: parentCompany.createdAt,
          },
        });
        return;
      }
    }

    res.status(401).json({ error: "Invalid company or HR email/password." });
  });

  // Add & manage HR Team Members inside a Company
  app.get("/api/company/hr", verifyCompanyBearerToken, (req: CompanyRequest, res) => {
    const companyId = req.company!.id;
    const hrMembers = Object.values(store.companyHrMembers)
      .filter((h) => h.companyId === companyId)
      .map(({ passwordHash: _ph, ...safe }) => safe);
    res.json({ hrMembers });
  });

  app.post("/api/company/hr", verifyCompanyBearerToken, (req: CompanyRequest, res) => {
    const company = req.company!;
    const { name = "", email = "", roleTitle = "HR & Technical Recruiter", password = "" } = req.body ?? {};
    const cleanEmail = String(email).trim().toLowerCase();
    if (String(name).trim().length < 2) {
      res.status(400).json({ error: "HR person name must be at least 2 characters." });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      res.status(400).json({ error: "Please provide a valid work email for the HR person." });
      return;
    }
    if (String(password).length < 6) {
      res.status(400).json({ error: "HR login password must be at least 6 characters." });
      return;
    }

    const duplicate =
      Object.values(store.companies).find((c) => c.email === cleanEmail) ||
      Object.values(store.companyHrMembers).find((h) => h.email === cleanEmail);
    if (duplicate) {
      res.status(409).json({ error: "An account or HR person with this email already exists." });
      return;
    }

    const id = `hr_${Date.now()}_${crypto.randomBytes(4).toString("hex")}`;
    const member: StoredCompanyHrMember = {
      id,
      companyId: company.id,
      name: String(name).trim().slice(0, 120),
      email: cleanEmail,
      roleTitle: String(roleTitle).trim().slice(0, 120) || "HR & Technical Recruiter",
      passwordHash: hashPasswordScrypt(String(password)),
      createdAt: new Date().toISOString(),
    };
    store.companyHrMembers[id] = member;
    saveStore();

    const { passwordHash: _ph, ...safeMember } = member;
    res.status(201).json({ hrMember: safeMember });
  });

  app.delete("/api/company/hr/:hrId", verifyCompanyBearerToken, (req: CompanyRequest, res) => {
    const hrId = String(req.params.hrId || "");
    const member = store.companyHrMembers[hrId];
    if (!member || member.companyId !== req.company!.id) {
      res.status(404).json({ error: "HR team member not found." });
      return;
    }
    if (req.hrMember?.id === hrId) {
      res.status(400).json({ error: "You cannot remove your currently signed-in HR profile." });
      return;
    }
    delete store.companyHrMembers[hrId];
    saveStore();
    res.json({ ok: true });
  });

  // Company HR Dashboard: Openings, Candidate Qualification Counts, HR Team & Applications
  app.get("/api/company/dashboard", verifyCompanyBearerToken, (req: CompanyRequest, res) => {
    const company = req.company!;
    const q = String(req.query.q || "").trim().toLowerCase();
    const customJd = String(req.query.customJd || "").trim();
    const customSkillsRaw = String(req.query.customSkills || "").trim();

    const allProfiles = listAllActiveCandidateProfiles(true);
    const hrMembers = Object.values(store.companyHrMembers)
      .filter((h) => h.companyId === company.id)
      .map(({ passwordHash: _ph, ...safe }) => safe);

    const companyJobsAll = Object.values(store.jobOpenings)
      .filter((j) => j.companyId === company.id)
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));

    const filteredJobs = companyJobsAll.filter((j) => {
      if (!q) return true;
      return (
        j.title.toLowerCase().includes(q) ||
        j.description.toLowerCase().includes(q) ||
        j.location.toLowerCase().includes(q) ||
        j.department.toLowerCase().includes(q) ||
        j.requiredSkills.some((s) => s.toLowerCase().includes(q))
      );
    });

    const jobsWithMatches = filteredJobs.map((job) => {
      const evaluations = allProfiles.map((p) =>
        evaluateCandidateQualification(p, {
          requiredSkills: job.requiredSkills,
          descriptionText: job.description,
          minProjectsCount: job.minProjectsCount,
          requireCertifiedProject: job.requireCertifiedProject,
          requireResume: job.requireResume,
          jobId: job.id,
        })
      );
      const qualifiedMatches = evaluations.filter((m) => m.qualified);
      const applicantCount = Object.values(store.jobApplications).filter(
        (a) => a.jobId === job.id
      ).length;

      return {
        ...job,
        qualifiedCount: qualifiedMatches.length,
        applicantCount,
        matchedCandidates: qualifiedMatches,
      };
    });

    let customQualification: {
      qualifiedCount: number;
      matches: ReturnType<typeof evaluateCandidateQualification>[];
    } | null = null;
    if (customJd || customSkillsRaw) {
      const parsedSkills = customSkillsRaw
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      const customMatches = allProfiles
        .map((p) =>
          evaluateCandidateQualification(p, {
            requiredSkills: parsedSkills,
            descriptionText: customJd,
            minProjectsCount: 0,
            requireCertifiedProject: false,
            requireResume: false,
          })
        )
        .filter((m) => m.qualified);
      customQualification = {
        qualifiedCount: customMatches.length,
        matches: customMatches,
      };
    }

    const applications = Object.values(store.jobApplications)
      .filter((a) => a.companyId === company.id)
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
      .map((appItem) => ({
        ...appItem,
        candidateProfile: buildCandidateProfilePayload(appItem.candidateUid, true),
      }));

    const qualifiedCandidateUidSet = new Set<string>();
    for (const j of jobsWithMatches) {
      for (const m of j.matchedCandidates) {
        qualifiedCandidateUidSet.add(m.profile.uid);
      }
    }

    const companyReferrals = Object.values(store.referrals)
      .filter((r) => !r.companyId || r.companyId === company.id)
      .sort((a, b) => Date.parse(b.updatedAt || b.createdAt) - Date.parse(a.updatedAt || a.createdAt))
      .map(({ resumeStoredName: _rsn, resumeMimeType: _rmt, ...publicRef }) => publicRef);

    res.json({
      hrMembers,
      jobs: jobsWithMatches,
      applications,
      referrals: companyReferrals,
      customQualification,
      stats: {
        totalOpenings: companyJobsAll.length,
        openOpenings: companyJobsAll.filter((j) => j.status === "open").length,
        uniqueQualifiedCandidates: qualifiedCandidateUidSet.size,
        totalApplications: applications.length,
        totalReferrals: companyReferrals.length,
        totalCandidatesInPool: allProfiles.length,
      },
    });
  });

  app.post("/api/company/jobs", verifyCompanyBearerToken, (req: CompanyRequest, res) => {
    const company = req.company!;
    const creatorName = req.hrMember?.name || company.contactName;
    const creatorEmail = req.hrMember?.email || company.email;
    const {
      title = "",
      department = "AI Engineering",
      location = "Remote / Hybrid",
      employmentType = "full_time",
      description = "",
      requiredSkills = [],
      minProjectsCount = 0,
      requireCertifiedProject = false,
      requireResume = false,
    } = req.body ?? {};

    if (String(title).trim().length < 3) {
      res.status(400).json({ error: "Job title must be at least 3 characters." });
      return;
    }
    if (String(description).trim().length < 15) {
      res.status(400).json({ error: "Job description must be at least 15 characters." });
      return;
    }

    const allowedTypes = new Set(["full_time", "contract", "internship", "cofounder"]);
    const safeType = allowedTypes.has(String(employmentType))
      ? (String(employmentType) as StoredJobOpening["employmentType"])
      : "full_time";

    const cleanSkills = (Array.isArray(requiredSkills) ? requiredSkills : String(requiredSkills).split(","))
      .map((s) => String(s).trim().slice(0, 50))
      .filter(Boolean)
      .slice(0, 20);

    const now = new Date().toISOString();
    const id = `job_${Date.now()}_${crypto.randomBytes(4).toString("hex")}`;
    const job: StoredJobOpening = {
      id,
      companyId: company.id,
      companyName: company.companyName,
      createdByHrName: creatorName,
      createdByHrEmail: creatorEmail,
      title: String(title).trim().slice(0, 140),
      department: String(department).trim().slice(0, 100) || "AI Engineering",
      location: String(location).trim().slice(0, 120) || "Remote / Hybrid",
      employmentType: safeType,
      description: String(description).trim().slice(0, 4000),
      requiredSkills: cleanSkills,
      minProjectsCount: Math.max(0, Math.min(20, Number(minProjectsCount) || 0)),
      requireCertifiedProject: Boolean(requireCertifiedProject),
      requireResume: Boolean(requireResume),
      status: "open",
      createdAt: now,
      updatedAt: now,
    };

    store.jobOpenings[id] = job;
    saveStore();
    res.status(201).json({ job });
  });

  app.patch("/api/company/jobs/:jobId", verifyCompanyBearerToken, (req: CompanyRequest, res) => {
    const jobId = String(req.params.jobId || "");
    const existing = store.jobOpenings[jobId];
    if (!existing || existing.companyId !== req.company!.id) {
      res.status(404).json({ error: "Job opening not found." });
      return;
    }
    const { status } = req.body ?? {};
    if (status === "open" || status === "closed") {
      existing.status = status;
    }
    existing.updatedAt = new Date().toISOString();
    saveStore();
    res.json({ job: existing });
  });

  app.patch("/api/company/applications/:appId", verifyCompanyBearerToken, (req: CompanyRequest, res) => {
    const appId = String(req.params.appId || "");
    const existing = store.jobApplications[appId];
    if (!existing || existing.companyId !== req.company!.id) {
      res.status(404).json({ error: "Application not found." });
      return;
    }
    const allowed = new Set(["expressed_interest", "shortlisted", "interviewing", "reviewed"]);
    const nextStatus = String(req.body?.status || "");
    if (!allowed.has(nextStatus)) {
      res.status(400).json({ error: "Invalid application status." });
      return;
    }
    existing.status = nextStatus as StoredJobApplication["status"];
    existing.updatedAt = new Date().toISOString();
    saveStore();
    res.json({ application: existing });
  });

  app.patch("/api/company/referrals/:referralId", verifyCompanyBearerToken, (req: CompanyRequest, res) => {
    const company = req.company!;
    const referralId = String(req.params.referralId || "").trim();
    const existing = store.referrals[referralId];
    if (!existing || (existing.companyId && existing.companyId !== company.id)) {
      res.status(404).json({ error: "Referral record not found for your company." });
      return;
    }

    const allowedStatuses = new Set<ReferralStatus>([
      "submitted",
      "under_review",
      "shortlisted",
      "interviewing",
      "hired",
      "rejected",
    ]);
    const nextStatus = String(req.body?.status || "") as ReferralStatus;
    if (!allowedStatuses.has(nextStatus)) {
      res.status(400).json({ error: "Invalid referral review status." });
      return;
    }

    const hrNotes = String(req.body?.hrNotes ?? "").trim().slice(0, 1500);
    const reviewerName = req.hrMember?.name || company.contactName;
    const now = new Date().toISOString();

    existing.status = nextStatus;
    existing.hrNotes = hrNotes;
    existing.reviewedByHrName = reviewerName;
    existing.reviewedByCompanyId = company.id;
    existing.reviewedByCompanyName = company.companyName;
    existing.updatedAt = now;
    existing.statusHistory = [
      ...(Array.isArray(existing.statusHistory) ? existing.statusHistory : []),
      {
        status: nextStatus,
        note:
          hrNotes ||
          `Marked as ${nextStatus.replace("_", " ")} by ${reviewerName} (${company.companyName}).`,
        updatedBy: reviewerName,
        companyName: company.companyName,
        updatedAt: now,
      },
    ];

    saveStore();
    const { resumeStoredName: _rsn, resumeMimeType: _rmt, ...publicRef } = existing;
    res.json({
      referral: publicRef,
      message: `Updated ${existing.friendName}'s referral status to ${nextStatus.replace("_", " ")}.`,
    });
  });

  // Public & Candidate Job Board Search
  app.get("/api/jobs", async (req, res) => {
    const q = String(req.query.q || "").trim().toLowerCase();
    const locationFilter = String(req.query.location || "").trim().toLowerCase();
    const typeFilter = String(req.query.type || "").trim();

    let callerUid: string | null = null;
    const authHeader = req.headers.authorization;
    if (authHeader?.startsWith("Bearer ")) {
      const fb = await verifyFirebaseIdToken(authHeader.slice(7).trim());
      if (fb) callerUid = fb.uid;
    }

    const jobs = Object.values(store.jobOpenings)
      .filter((j) => j.status === "open")
      .filter((j) => {
        if (typeFilter && typeFilter !== "all" && j.employmentType !== typeFilter) return false;
        if (locationFilter && !j.location.toLowerCase().includes(locationFilter)) return false;
        if (!q) return true;
        return (
          j.title.toLowerCase().includes(q) ||
          j.companyName.toLowerCase().includes(q) ||
          j.description.toLowerCase().includes(q) ||
          j.department.toLowerCase().includes(q) ||
          j.requiredSkills.some((s) => s.toLowerCase().includes(q))
        );
      })
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
      .map((job) => {
        const applicantCount = Object.values(store.jobApplications).filter(
          (a) => a.jobId === job.id
        ).length;
        const myApp = callerUid
          ? Object.values(store.jobApplications).find(
              (a) => a.jobId === job.id && a.candidateUid === callerUid
            )
          : undefined;
        return {
          ...job,
          applicantCount,
          alreadyApplied: Boolean(myApp),
          applicationStatus: myApp?.status,
        };
      });

    res.json({ jobs });
  });

  // Candidate Applies / Expresses Interest in a Job Opening
  app.post("/api/jobs/:jobId/apply", verifyFirebaseBearerToken, (req: AuthenticatedRequest, res) => {
    const jobId = String(req.params.jobId || "");
    const job = store.jobOpenings[jobId];
    if (!job || job.status !== "open") {
      res.status(404).json({ error: "This job opening is not currently accepting applications." });
      return;
    }

    const uid = req.caller?.uid || "";
    const candidateName = req.caller?.displayName || "Builder";
    const candidateEmail = req.caller?.email || "";
    ensureCandidateCareerEntry(uid, candidateName, candidateEmail);

    const { interestNote = "", featuredIdeaIds = [], featuredSubmissionIds = [] } = req.body ?? {};
    const cleanNote = String(interestNote).trim().slice(0, 2000);
    if (cleanNote.length < 10) {
      res.status(400).json({ error: "Please include an interest statement of at least 10 characters." });
      return;
    }

    const existing = Object.values(store.jobApplications).find(
      (a) => a.jobId === jobId && a.candidateUid === uid
    );

    const now = new Date().toISOString();
    const id = existing?.id || `app_${Date.now()}_${crypto.randomBytes(4).toString("hex")}`;
    const application: StoredJobApplication = {
      id,
      jobId: job.id,
      jobTitle: job.title,
      companyId: job.companyId,
      companyName: job.companyName,
      candidateUid: uid,
      candidateName: store.careerProfiles[uid]?.displayName || candidateName,
      candidateEmail: store.careerProfiles[uid]?.email || candidateEmail,
      interestNote: cleanNote,
      featuredIdeaIds: Array.isArray(featuredIdeaIds)
        ? featuredIdeaIds.map(String).slice(0, 10)
        : [],
      featuredSubmissionIds: Array.isArray(featuredSubmissionIds)
        ? featuredSubmissionIds.map(String).slice(0, 10)
        : [],
      status: existing?.status || "expressed_interest",
      createdAt: existing?.createdAt || now,
      updatedAt: now,
    };

    store.jobApplications[id] = application;
    saveStore();
    res.status(existing ? 200 : 201).json({
      application,
      message: `Your profile, resume, and AI ideas have been shared with ${job.companyName} (${job.createdByHrName}) for "${job.title}".`,
    });
  });

  app.get("/api/company/inquiries", verifyCompanyBearerToken, (req: CompanyRequest, res) => {
    const list = store.companyInquiries.filter((inq) => inq.companyId === req.company?.id);
    res.json({ inquiries: list });
  });

  app.post("/api/company/jobs/:jobId/share-email", verifyCompanyBearerToken, async (req: CompanyRequest, res) => {
    const company = req.company!;
    const activeSenderName = req.hrMember?.name || company.contactName;
    const activeSenderEmail = req.hrMember?.email || company.email;
    const jobId = String(req.params.jobId || "").trim();
    const job = store.jobOpenings[jobId];
    if (!job || job.companyId !== company.id) {
      res.status(404).json({ error: "Job opening not found for your company." });
      return;
    }

    const {
      candidateUid = "",
      recipientEmail = "",
      recipientName = "",
      personalNote = "",
      shareUrl = "",
      attachCandidateResume = false,
    } = req.body ?? {};

    const cleanUid = String(candidateUid).trim();
    const matchedProfile = cleanUid ? store.careerProfiles[cleanUid] : undefined;
    const targetEmail = String(recipientEmail || matchedProfile?.email || "").trim().slice(0, 180);
    const targetName =
      String(recipientName || matchedProfile?.displayName || "").trim().slice(0, 120) ||
      (targetEmail ? targetEmail.split("@")[0] : "Candidate");

    if (!targetEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(targetEmail)) {
      res.status(400).json({ error: "Please provide a valid recipient email address." });
      return;
    }

    const cleanNote = String(personalNote).trim().slice(0, 2000);
    const cleanShareUrl = String(shareUrl).trim().slice(0, 500);
    const fullEmailBody = [
      `Hello ${targetName},`,
      "",
      `${activeSenderName} from ${company.companyName} (${activeSenderEmail}) shared an open role with you on Indian Mystery:`,
      "",
      `Role: ${job.title}`,
      `Department: ${job.department}`,
      `Location: ${job.location}`,
      `Required Skills: ${job.requiredSkills.join(", ") || "AI Systems & Engineering"}`,
      "",
      `Role Overview:`,
      job.description,
      cleanNote ? `\nPersonal Note from ${activeSenderName}:\n${cleanNote}` : "",
      cleanShareUrl ? `\nView & Express Interest:\n${cleanShareUrl}` : "",
      attachCandidateResume && matchedProfile?.resumeStoredName && matchedProfile?.resumeFileName
        ? `\nAttached Resume Reference: ${matchedProfile.resumeFileName}`
        : "",
      "",
      `Reply directly to ${activeSenderEmail}.`,
    ]
      .filter((line) => line !== undefined)
      .join("\n");

    let deliveryMethod: "smtp" | "portal_inbox" = "portal_inbox";
    let resumePathToAttach: string | null = null;
    if (attachCandidateResume && matchedProfile?.resumeStoredName) {
      const candidatePath = path.resolve(RESUMES_DIR, matchedProfile.resumeStoredName);
      if (candidatePath.startsWith(RESUMES_DIR + path.sep) && fs.existsSync(candidatePath)) {
        resumePathToAttach = candidatePath;
      }
    }

    if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
      try {
        const transporter = nodemailer.createTransport({
          host: process.env.SMTP_HOST,
          port: Number(process.env.SMTP_PORT || 587),
          secure: Number(process.env.SMTP_PORT || 587) === 465,
          auth: {
            user: process.env.SMTP_USER,
            pass: process.env.SMTP_PASS,
          },
        });
        await transporter.sendMail({
          from: process.env.SMTP_FROM || process.env.SMTP_USER,
          to: targetEmail,
          replyTo: activeSenderEmail,
          subject: `${company.companyName} Shared Role: ${job.title}`,
          text: fullEmailBody,
          attachments:
            resumePathToAttach && matchedProfile?.resumeFileName
              ? [{ filename: matchedProfile.resumeFileName, path: resumePathToAttach }]
              : undefined,
        });
        deliveryMethod = "smtp";
      } catch {
        deliveryMethod = "portal_inbox";
      }
    }

    // If recipient matches a candidate profile in the portal, log it in their Career Inbox too
    const resolvedCandidateProfile =
      matchedProfile ||
      Object.values(store.careerProfiles).find(
        (p) => String(p.email || "").toLowerCase() === targetEmail.toLowerCase()
      );

    if (resolvedCandidateProfile) {
      const inquiry: StoredCompanyInquiry = {
        id: `inq_${Date.now()}_${crypto.randomBytes(3).toString("hex")}`,
        companyId: company.id,
        companyName: company.companyName,
        companyContactName: activeSenderName,
        companyEmail: activeSenderEmail,
        candidateUid: resolvedCandidateProfile.uid,
        candidateName: resolvedCandidateProfile.displayName,
        candidateEmail: targetEmail,
        projectTitle: job.title,
        roleTitle: `Shared Job Opening: ${job.title}`,
        message: cleanNote
          ? `${cleanNote}${cleanShareUrl ? `\n\nApply Link: ${cleanShareUrl}` : ""}`
          : `We shared the "${job.title}" opening with you.${cleanShareUrl ? ` View & apply: ${cleanShareUrl}` : ""}`,
        deliveryMethod,
        createdAt: new Date().toISOString(),
      };
      store.companyInquiries.unshift(inquiry);
      saveStore();
    }

    const mailtoUrl = `mailto:${encodeURIComponent(targetEmail)}?subject=${encodeURIComponent(
      `${company.companyName} — ${job.title}`
    )}&body=${encodeURIComponent(fullEmailBody)}`;

    res.status(201).json({
      deliveryMethod,
      mailtoUrl,
      recipientEmail: targetEmail,
      message:
        deliveryMethod === "smtp"
          ? `Shared "${job.title}" via email to ${targetEmail}${resolvedCandidateProfile ? " and saved to their Career Inbox" : ""}.`
          : resolvedCandidateProfile
          ? `Shared "${job.title}" to ${resolvedCandidateProfile.displayName}'s Career Inbox. Use the email draft button if you also want to send from your mail client.`
          : `Prepared email share for ${targetEmail}. Click "Open Direct Email Draft" to send from your mail app.`,
    });
  });

  app.post("/api/company/contact-candidate", verifyCompanyBearerToken, async (req: CompanyRequest, res) => {
    const company = req.company!;
    const activeSenderName = req.hrMember?.name || company.contactName;
    const activeSenderEmail = req.hrMember?.email || company.email;
    const {
      candidateUid = "",
      projectTitle = "",
      roleTitle = "",
      message = "",
      attachResume = false,
    } = req.body ?? {};

    const cleanUid = String(candidateUid).trim();
    if (!cleanUid) {
      res.status(400).json({ error: "Candidate ID is required." });
      return;
    }
    if (String(message).trim().length < 10) {
      res.status(400).json({ error: "Please write an outreach message of at least 10 characters." });
      return;
    }

    const storedProfile = store.careerProfiles[cleanUid];
    const candidateSubs = Object.values(store.submissions).filter((s) => String(s.authorId || "") === cleanUid);
    const candidateIdeas = Object.values(store.ideas).filter((i) => String(i.authorId || "") === cleanUid);
    const candidateName =
      storedProfile?.displayName ||
      String(candidateSubs[0]?.candidateName || candidateIdeas[0]?.authorName || "Builder");
    const candidateEmail =
      storedProfile?.email ||
      String(candidateSubs[0]?.candidateEmail || candidateIdeas[0]?.authorEmail || "");

    const cleanRole = String(roleTitle).trim().slice(0, 140) || "AI Engineer / Product Opportunity";
    const cleanProject = String(projectTitle).trim().slice(0, 160);
    const cleanMsg = String(message).trim().slice(0, 3000);

    let resumePathToAttach: string | null = null;
    if (attachResume && storedProfile?.resumeStoredName) {
      const resolvedResumePath = path.resolve(RESUMES_DIR, storedProfile.resumeStoredName);
      if (resolvedResumePath.startsWith(RESUMES_DIR + path.sep) && fs.existsSync(resolvedResumePath)) {
        resumePathToAttach = resolvedResumePath;
      }
    }

    const emailBodyText = `Hello ${candidateName},\n\n${activeSenderName} from ${company.companyName} (${activeSenderEmail}) viewed your Indian Mystery Career Showcase and sent this message:\n\nRole / Focus: ${cleanRole}\n${cleanProject ? `Project Referenced: ${cleanProject}\n` : ""}${attachResume && storedProfile?.resumeFileName ? `Resume Referenced: ${storedProfile.resumeFileName}\n` : ""}\nMessage:\n${cleanMsg}\n\nReply directly to ${activeSenderEmail}.`;

    let deliveryMethod: "smtp" | "portal_inbox" = "portal_inbox";
    if (candidateEmail && process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
      try {
        const transporter = nodemailer.createTransport({
          host: process.env.SMTP_HOST,
          port: Number(process.env.SMTP_PORT || 587),
          secure: Number(process.env.SMTP_PORT || 587) === 465,
          auth: {
            user: process.env.SMTP_USER,
            pass: process.env.SMTP_PASS,
          },
        });
        await transporter.sendMail({
          from: process.env.SMTP_FROM || process.env.SMTP_USER,
          to: candidateEmail,
          replyTo: activeSenderEmail,
          subject: `${company.companyName} would like to connect regarding ${cleanProject || cleanRole}`,
          text: emailBodyText,
          attachments:
            resumePathToAttach && storedProfile?.resumeFileName
              ? [{ filename: storedProfile.resumeFileName, path: resumePathToAttach }]
              : undefined,
        });
        deliveryMethod = "smtp";
      } catch {
        deliveryMethod = "portal_inbox";
      }
    }

    const inquiry: StoredCompanyInquiry = {
      id: `inq_${Date.now()}_${crypto.randomBytes(3).toString("hex")}`,
      companyId: company.id,
      companyName: company.companyName,
      companyContactName: activeSenderName,
      companyEmail: activeSenderEmail,
      candidateUid: cleanUid,
      candidateName,
      candidateEmail,
      projectTitle: cleanProject,
      roleTitle: cleanRole,
      message:
        attachResume && storedProfile?.resumeFileName
          ? `${cleanMsg}\n\n[Resume Attached/Updated: ${storedProfile.resumeFileName}]`
          : cleanMsg,
      deliveryMethod,
      createdAt: new Date().toISOString(),
    };
    store.companyInquiries.unshift(inquiry);
    saveStore();

    const mailtoUrl = candidateEmail
      ? `mailto:${encodeURIComponent(candidateEmail)}?subject=${encodeURIComponent(
          `${company.companyName} — ${cleanRole}${cleanProject ? ` (${cleanProject})` : ""}`
        )}&body=${encodeURIComponent(emailBodyText)}`
      : "";

    res.status(201).json({
      inquiry: { ...inquiry, mailtoUrl },
      message:
        deliveryMethod === "smtp"
          ? `Message delivered via email and saved to ${candidateName}'s Career Inbox.`
          : `Message delivered to ${candidateName}'s Indian Mystery Career Inbox.`,
    });
  });

  // Vite dev middleware or static dist serving
  const isProd = process.env.NODE_ENV === "production";
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    app.use(express.static(distDir));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distDir, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Indian Mystery server listening on http://localhost:${PORT}`);
  });
}

startServer();
