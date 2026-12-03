import React, { useEffect, useState } from "react";
import { onAuthStateChanged, signOut, User } from "firebase/auth";
import { ArrowRight, ArrowUpRight, Award, ExternalLink, FileCode2, Globe, Mail } from "lucide-react";
import { auth, clearDriveAccessToken, googleSignInWithDrive } from "./firebase";
import {
  AgentIdea,
  AgentSubmission,
  CompanyAccount,
  IdeaStandardSettings,
} from "./types";
import {
  fetchIdeaStandards,
  fetchMyServerSubmissions,
  fetchPublicServerIdeas,
  fetchServerShowcaseSubmissions,
  fetchShowcasedProjectBySlugOrId,
  getShowcaseBaseUrl,
  subscribePublicIdeas,
  subscribeShowcasedProjects,
  subscribeUserIdeas,
  subscribeUserSubmissions,
  syncUserProfile,
} from "./services/portalService";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { IdeasStudio } from "./components/IdeasStudio";
import { CandidatePortal } from "./components/CandidatePortal";
import { AdminPortal } from "./components/AdminPortal";
import { ShowcaseSite } from "./components/ShowcaseSite";
import { CareerPortal } from "./components/CareerPortal";
import { ArticlesPage } from "./components/ArticlesPage";
import { AboutUsPage, ProductsPage, ServicesPage } from "./components/InfoPages";
import { CertificateModal } from "./components/CertificateModal";

type ActiveRoute =
  | "home"
  | "ideas"
  | "candidate"
  | "admin"
  | "showcase"
  | "career"
  | "articles"
  | "services"
  | "products"
  | "about";

function parseLocationRoute(): {
  route: ActiveRoute;
  showcaseSlug: string | null;
  candidateUid: string | null;
  articleSlug: string | null;
} {
  const pathname = window.location.pathname.replace(/\/+$/, "") || "/";
  if (pathname === "/showcase") {
    return { route: "showcase", showcaseSlug: null, candidateUid: null, articleSlug: null };
  }
  if (pathname.startsWith("/showcase/")) {
    const slug = decodeURIComponent(pathname.slice("/showcase/".length));
    return { route: "showcase", showcaseSlug: slug || null, candidateUid: null, articleSlug: null };
  }
  if (pathname === "/career") {
    return { route: "career", showcaseSlug: null, candidateUid: null, articleSlug: null };
  }
  if (pathname.startsWith("/career/")) {
    const uid = decodeURIComponent(pathname.slice("/career/".length));
    return { route: "career", showcaseSlug: null, candidateUid: uid || null, articleSlug: null };
  }
  if (pathname === "/articles") {
    return { route: "articles", showcaseSlug: null, candidateUid: null, articleSlug: null };
  }
  if (pathname.startsWith("/articles/")) {
    const slug = decodeURIComponent(pathname.slice("/articles/".length));
    return { route: "articles", showcaseSlug: null, candidateUid: null, articleSlug: slug || null };
  }
  if (pathname === "/services") {
    return { route: "services", showcaseSlug: null, candidateUid: null, articleSlug: null };
  }
  if (pathname === "/products") {
    return { route: "products", showcaseSlug: null, candidateUid: null, articleSlug: null };
  }
  if (pathname === "/about" || pathname === "/about-us") {
    return { route: "about", showcaseSlug: null, candidateUid: null, articleSlug: null };
  }
  if (pathname === "/ideas") {
    return { route: "ideas", showcaseSlug: null, candidateUid: null, articleSlug: null };
  }
  if (pathname === "/portal") {
    return { route: "candidate", showcaseSlug: null, candidateUid: null, articleSlug: null };
  }
  if (pathname === "/admin") {
    return { route: "admin", showcaseSlug: null, candidateUid: null, articleSlug: null };
  }
  return { route: "home", showcaseSlug: null, candidateUid: null, articleSlug: null };
}

function IndianMysteryContent() {
  const initial = parseLocationRoute();
  const [route, setRoute] = useState<ActiveRoute>(initial.route);
  const [showcaseSlug, setShowcaseSlug] = useState<string | null>(initial.showcaseSlug);
  const [careerCandidateUid, setCareerCandidateUid] = useState<string | null>(initial.candidateUid);
  const [articleSlug, setArticleSlug] = useState<string | null>(initial.articleSlug);

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState("");

  // Separate in-memory Admin & Company session tokens (never persisted to localStorage)
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [adminEmail, setAdminEmail] = useState<string | null>(null);
  const [companyToken, setCompanyToken] = useState<string | null>(null);
  const [companyAccount, setCompanyAccount] = useState<CompanyAccount | null>(null);

  const [standards, setStandards] = useState<IdeaStandardSettings | null>(null);
  const [publicIdeas, setPublicIdeas] = useState<AgentIdea[]>([]);
  const [serverPublicIdeas, setServerPublicIdeas] = useState<AgentIdea[]>([]);
  const [userIdeas, setUserIdeas] = useState<AgentIdea[]>([]);
  const [mySubmissions, setMySubmissions] = useState<AgentSubmission[]>([]);
  const [myServerSubmissions, setMyServerSubmissions] = useState<AgentSubmission[]>([]);
  const [showcasedProjects, setShowcasedProjects] = useState<AgentSubmission[]>([]);
  const [serverShowcaseProjects, setServerShowcaseProjects] = useState<AgentSubmission[]>([]);
  const [directShowcaseProject, setDirectShowcaseProject] = useState<AgentSubmission | null>(null);

  const [preselectedIdea, setPreselectedIdea] = useState<AgentIdea | null>(null);
  const [certificateSubmission, setCertificateSubmission] = useState<AgentSubmission | null>(null);
  const [heroImgBroken, setHeroImgBroken] = useState(false);

  const navigate = (nextRoute: ActiveRoute, nextSubParam: string | null = null) => {
    let nextPath = "/";
    let nextSlug: string | null = null;
    let nextUid: string | null = null;
    let nextArtSlug: string | null = null;

    if (nextRoute === "ideas") nextPath = "/ideas";
    if (nextRoute === "candidate") nextPath = "/portal";
    if (nextRoute === "admin") nextPath = "/admin";
    if (nextRoute === "services") nextPath = "/services";
    if (nextRoute === "products") nextPath = "/products";
    if (nextRoute === "about") nextPath = "/about-us";
    if (nextRoute === "showcase") {
      nextSlug = nextSubParam;
      nextPath = nextSlug ? `/showcase/${encodeURIComponent(nextSlug)}` : "/showcase";
    }
    if (nextRoute === "career") {
      nextUid = nextSubParam;
      nextPath = nextUid ? `/career/${encodeURIComponent(nextUid)}` : "/career";
    }
    if (nextRoute === "articles") {
      nextArtSlug = nextSubParam;
      nextPath = nextArtSlug ? `/articles/${encodeURIComponent(nextArtSlug)}` : "/articles";
    }

    if (window.location.pathname !== nextPath) {
      window.history.pushState({}, "", nextPath);
    }
    setRoute(nextRoute);
    setShowcaseSlug(nextSlug);
    setCareerCandidateUid(nextUid);
    setArticleSlug(nextArtSlug);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  useEffect(() => {
    const onPopState = () => {
      const parsed = parseLocationRoute();
      setRoute(parsed.route);
      setShowcaseSlug(parsed.showcaseSlug);
      setCareerCandidateUid(parsed.candidateUid);
      setArticleSlug(parsed.articleSlug);
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  // Candidate Firebase Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        try {
          await syncUserProfile(currentUser);
        } catch (err) {
          setAuthError(err instanceof Error ? err.message : "Failed to initialize profile.");
        }
      }
      setAuthReady(true);
    });
    return () => unsub();
  }, []);

  // Load Idea Complexity Standards & public Firestore + Server showcase data
  useEffect(() => {
    void fetchIdeaStandards()
      .then(setStandards)
      .catch(() => {
        // non-fatal
      });
    void fetchServerShowcaseSubmissions().then(setServerShowcaseProjects);
    void fetchPublicServerIdeas().then(setServerPublicIdeas);

    const unsubIdeas = subscribePublicIdeas(setPublicIdeas);
    const unsubShowcase = subscribeShowcasedProjects(setShowcasedProjects);
    return () => {
      unsubIdeas();
      unsubShowcase();
    };
  }, []);

  // Cold-load direct showcase slug lookup
  useEffect(() => {
    if (route === "showcase" && showcaseSlug) {
      void fetchShowcasedProjectBySlugOrId(showcaseSlug).then((proj) => {
        setDirectShowcaseProject(proj);
      });
    } else {
      setDirectShowcaseProject(null);
    }
  }, [route, showcaseSlug]);

  // Authenticated candidate ideas + submissions listeners
  useEffect(() => {
    if (!authReady || !user) {
      setUserIdeas([]);
      setMySubmissions([]);
      setMyServerSubmissions([]);
      return;
    }
    void fetchMyServerSubmissions().then(setMyServerSubmissions);
    const uIdeas = subscribeUserIdeas(user.uid, setUserIdeas);
    const uSubs = subscribeUserSubmissions(user.uid, setMySubmissions);
    return () => {
      uIdeas();
      uSubs();
    };
  }, [authReady, user]);

  const handleSignInCandidate = async (targetRoute?: ActiveRoute) => {
    setAuthError("");
    try {
      await googleSignInWithDrive();
      if (targetRoute) {
        navigate(targetRoute);
      }
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : "Sign-in was cancelled or failed.");
    }
  };

  const handleSignOutCandidate = async () => {
    clearDriveAccessToken();
    await signOut(auth);
    if (route === "candidate") {
      navigate("home");
    }
  };

  // Merge Firestore and Server public AI ideas
  const mergedPublicIdeas = React.useMemo(() => {
    const byId = new Map<string, AgentIdea>();
    for (const idea of serverPublicIdeas) {
      if (idea.isPublic !== false && idea.status !== "rejected" && idea.status !== "archived") {
        byId.set(idea.id, idea);
      }
    }
    for (const idea of publicIdeas) {
      byId.set(idea.id, idea);
    }
    return Array.from(byId.values());
  }, [publicIdeas, serverPublicIdeas]);

  // Merge Firestore and Server showcase projects (prefer server admin overrides if present)
  const mergedShowcaseProjects = React.useMemo(() => {
    const byId = new Map<string, AgentSubmission>();
    for (const p of showcasedProjects) byId.set(p.id, p);
    for (const sp of serverShowcaseProjects) {
      const existing = byId.get(sp.id);
      byId.set(sp.id, existing ? { ...existing, ...sp } : sp);
    }
    if (directShowcaseProject) {
      byId.set(directShowcaseProject.id, directShowcaseProject);
    }
    return Array.from(byId.values());
  }, [showcasedProjects, serverShowcaseProjects, directShowcaseProject]);

  // Merge candidate submissions with server admin rank/notes/status updates
  const mergedMySubmissions = React.useMemo(() => {
    const byId = new Map<string, AgentSubmission>();
    for (const s of mySubmissions) byId.set(s.id, s);
    for (const ss of myServerSubmissions) {
      const existing = byId.get(ss.id);
      byId.set(ss.id, existing ? { ...existing, ...ss } : ss);
    }
    return Array.from(byId.values());
  }, [mySubmissions, myServerSubmissions]);

  const activeRole: "admin" | "company" | "candidate" | "guest" = adminToken
    ? "admin"
    : user && !companyToken
    ? "candidate"
    : companyToken
    ? "company"
    : "guest";

  const navLinks: Array<{ id: ActiveRoute; label: string }> = React.useMemo(() => {
    if (activeRole === "admin") {
      return [
        { id: "home", label: "Home / Dashboard" },
        { id: "ideas", label: "Ideas" },
        { id: "articles", label: "Articles" },
        { id: "candidate", label: "Candidate" },
        { id: "showcase", label: "Showcase" },
        { id: "career", label: "Career" },
        { id: "admin", label: "Admin" },
      ];
    }
    if (activeRole === "company") {
      return [
        { id: "home", label: "Home / Dashboard" },
        { id: "career", label: "Career & HR Hub" },
        { id: "articles", label: "Articles" },
        { id: "showcase", label: "Showcase" },
      ];
    }
    // Candidates and default visitors do NOT see standalone Candidate or Showcase links;
    // they open Candidate Workspace and Hosted Showcase from inside Home / Dashboard.
    return [
      { id: "home", label: "Home / Dashboard" },
      { id: "ideas", label: "Ideas" },
      { id: "articles", label: "Articles" },
      { id: "career", label: "Career" },
    ];
  }, [activeRole]);

  // Standalone Hosted Showcase Website Mode (/showcase and /showcase/:slug)
  if (route === "showcase") {
    return (
      <>
        <ShowcaseSite
          projects={mergedShowcaseProjects}
          publishedIdeas={mergedPublicIdeas}
          selectedSlug={showcaseSlug}
          onSelectProject={(slug) => navigate("showcase", slug)}
          onReturnToPortal={() => navigate("home")}
          onOpenCertificate={(sub) => setCertificateSubmission(sub)}
          onBuildIdea={(idea) => {
            setPreselectedIdea(idea);
            navigate("candidate");
          }}
          onViewCandidateProfile={(uid) => navigate("career", uid)}
        />
        {certificateSubmission && (
          <CertificateModal
            submission={certificateSubmission}
            onClose={() => setCertificateSubmission(null)}
          />
        )}
      </>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F9FA] text-[#111318]">
      {/* Role-Based Top Navigation Bar (Hides Candidate & Showcase links from candidates and guests) */}
      <header className="sticky top-0 z-40 bg-[#F8F9FA]/95 backdrop-blur-xs border-b border-[#E2E4E9]">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => navigate("home")}
            className="text-lg font-bold tracking-tight text-[#111318] whitespace-nowrap shrink-0"
            style={{ fontFamily: "var(--font-display)" }}
          >
            Indian Mystery
          </button>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-[#4A505C]">
            {navLinks.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => navigate(item.id)}
                className={`hover:text-[#111318] transition-colors whitespace-nowrap shrink-0 ${
                  route === item.id ? "text-[#111318] underline underline-offset-4" : ""
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          <div className="shrink-0">
            {user ? (
              <button
                type="button"
                onClick={() => void handleSignOutCandidate()}
                className="px-4 py-2 text-xs font-medium bg-[#111318] text-white rounded-lg hover:bg-[#272B35] transition-colors whitespace-nowrap shrink-0"
              >
                Sign Out
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void handleSignInCandidate("home")}
                className="px-4 py-2 text-xs font-medium bg-[#1D4ED8] text-white rounded-lg hover:bg-[#1E40AF] transition-colors whitespace-nowrap shrink-0"
              >
                Candidate Login
              </button>
            )}
          </div>
        </div>

        {/* Role-Filtered Mobile Nav Row */}
        <div className="flex md:hidden items-center gap-4 px-6 pb-3 overflow-x-auto text-xs font-medium text-[#4A505C]">
          {navLinks.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => navigate(item.id)}
              className={`whitespace-nowrap shrink-0 ${
                route === item.id ? "text-[#111318] font-semibold" : ""
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </header>

      {authError && (
        <div className="max-w-7xl mx-auto w-full px-6 pt-4">
          <div className="bg-[#FEF2F2] border border-[#FECACA] text-[#B91C1C] text-xs px-4 py-3 rounded-lg">
            {authError}
          </div>
        </div>
      )}

      <main className="flex-1">
        {route === "home" && (
          <div className="max-w-7xl mx-auto px-6 py-12 md:py-16 space-y-16">
            {/* Split-Screen Editorial Hero */}
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
              <div className="lg:col-span-6 flex flex-col justify-between py-2 space-y-8">
                <div className="space-y-5">
                  <p className="text-xs font-mono text-[#1D4ED8]">
                    Indian Mystery · Digital Portfolio &amp; AI Builder Sanctuary
                  </p>
                  <h1
                    className="text-4xl md:text-5xl lg:text-[3.5rem] font-semibold text-[#111318] leading-[1.08] tracking-tight text-balance"
                    style={{ fontFamily: "var(--font-serif)" }}
                  >
                    Where creative AI concepts become verified, hosted works
                  </h1>
                  <p className="text-base text-[#4A505C] leading-relaxed max-w-xl">
                    Propose original AI agent ideas with clear target audiences and market differentiators, attach GitHub or Google Drive project ZIP bundles, pass complexity verification, earn certification, and connect with hiring companies.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-4">
                  <button
                    type="button"
                    onClick={() => navigate("candidate")}
                    className="inline-flex items-center gap-2 px-5 py-3 text-sm font-medium bg-[#1D4ED8] text-white rounded-lg hover:bg-[#1E40AF] transition-colors whitespace-nowrap"
                  >
                    Candidate Portal
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate("career")}
                    className="inline-flex items-center gap-2 px-5 py-3 text-sm font-medium border border-[#E2E4E9] bg-white text-[#111318] rounded-lg hover:bg-[#F1F3F6] transition-colors whitespace-nowrap"
                  >
                    Career &amp; Companies
                    <ArrowUpRight className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="lg:col-span-6 rounded-2xl overflow-hidden border border-[#E2E4E9] bg-white min-h-[340px]">
                {!heroImgBroken ? (
                  <img
                    src="/src/assets/images/hero_indian_mystery_1796305661833.jpg"
                    alt="Indian Mystery contemporary architectural gallery space"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgBroken(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-[#EEF2FF] to-[#E2E4E9] flex items-center justify-center p-10">
                    <p className="font-serif text-2xl text-[#111318]">Indian Mystery Portfolio</p>
                  </div>
                )}
              </div>
            </section>

            {/* Full-Width 4-Column Metric Strip */}
            <section className="grid grid-cols-2 lg:grid-cols-4 gap-4 border-y border-[#E2E4E9] py-8">
              <div>
                <p className="text-xs text-[#6B7280]">Published AI Ideas</p>
                <p className="text-3xl font-semibold text-[#111318] mt-1 tabular-nums">
                  {mergedPublicIdeas.length}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#6B7280]">Hosted Showcase Demos</p>
                <p className="text-3xl font-semibold text-[#111318] mt-1 tabular-nums">
                  {mergedShowcaseProjects.length}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#6B7280]">Certified Agents</p>
                <p className="text-3xl font-semibold text-[#111318] mt-1 tabular-nums">
                  {mergedShowcaseProjects.filter((p) => p.status === "certified").length}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#6B7280]">Dedicated Showcase Host</p>
                <p className="text-sm font-mono text-[#1D4ED8] mt-2 truncate">
                  {getShowcaseBaseUrl()}
                </p>
              </div>
            </section>

            {/* Role-Aware Home / Dashboard Quick Launchpad */}
            <section className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
                <div>
                  <p className="text-xs font-mono text-[#1D4ED8]">
                    Home / Dashboard · Role Workspace
                  </p>
                  <h2 className="text-xl md:text-2xl font-semibold text-[#111318] tracking-tight mt-0.5">
                    {activeRole === "company"
                      ? "Company & HR Recruitment Workspace"
                      : activeRole === "admin"
                      ? "Administrator & Platform Workspace"
                      : user
                      ? `Welcome back, ${user.displayName || user.email?.split("@")[0] || "Builder"}`
                      : "Candidate & Career Hub Workspace"}
                  </h2>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {(activeRole === "candidate" || activeRole === "guest" || activeRole === "admin") && (
                  <button
                    type="button"
                    onClick={() => navigate("candidate")}
                    className="text-left bg-white border border-[#E2E4E9] hover:border-[#1D4ED8] rounded-xl p-5 space-y-2 transition-colors"
                  >
                    <p className="text-xs font-mono text-[#1D4ED8]">Candidate Workspace</p>
                    <p className="text-base font-semibold text-[#111318]">
                      Build &amp; Certify Submissions →
                    </p>
                    <p className="text-xs text-[#4A505C] leading-relaxed">
                      Submit GitHub repos or ZIPs to Google Drive, run AI code audits, and earn certificates.
                    </p>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => navigate("showcase")}
                  className="text-left bg-white border border-[#E2E4E9] hover:border-[#1D4ED8] rounded-xl p-5 space-y-2 transition-colors"
                >
                  <p className="text-xs font-mono text-[#1D4ED8]">Hosted Showcase Gallery</p>
                  <p className="text-base font-semibold text-[#111318]">
                    View Showcase ({mergedShowcaseProjects.length + mergedPublicIdeas.length}) →
                  </p>
                  <p className="text-xs text-[#4A505C] leading-relaxed">
                    Inspect all published AI ideas, hosted demos, walkthrough videos, and showcase URLs.
                  </p>
                </button>

                {(activeRole === "candidate" || activeRole === "guest" || activeRole === "admin") && (
                  <button
                    type="button"
                    onClick={() => navigate("ideas")}
                    className="text-left bg-white border border-[#E2E4E9] hover:border-[#1D4ED8] rounded-xl p-5 space-y-2 transition-colors"
                  >
                    <p className="text-xs font-mono text-[#1D4ED8]">Ideas Studio</p>
                    <p className="text-base font-semibold text-[#111318]">
                      Explore &amp; Submit Ideas ({mergedPublicIdeas.length}) →
                    </p>
                    <p className="text-xs text-[#4A505C] leading-relaxed">
                      Browse published AI architectures and validate new product-minded agent concepts.
                    </p>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => navigate("career")}
                  className="text-left bg-white border border-[#E2E4E9] hover:border-[#1D4ED8] rounded-xl p-5 space-y-2 transition-colors"
                >
                  <p className="text-xs font-mono text-[#1D4ED8]">
                    {activeRole === "company" ? "Company HR Hub" : "Career, Jobs & Referrals"}
                  </p>
                  <p className="text-base font-semibold text-[#111318]">
                    {activeRole === "company"
                      ? "Manage Openings & Applicants →"
                      : "Resume, Jobs & Refer Friends →"}
                  </p>
                  <p className="text-xs text-[#4A505C] leading-relaxed">
                    {activeRole === "company"
                      ? "Review candidate portfolios, download resumes, filter requirements, and inspect referrals."
                      : "Upload your resume, apply to open HR roles, and refer friends with live progress tracking."}
                  </p>
                </button>
              </div>
            </section>

            {/* 01. Architecture of the Portal */}
            <section className="space-y-8">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                <div>
                  <p className="text-xs font-mono text-[#1D4ED8] mb-2">01. End-to-End Workflow</p>
                  <h2 className="text-2xl md:text-3xl font-semibold text-[#111318] tracking-tight">
                    From initial AI concept to verified showcase &amp; career outreach
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => navigate("ideas")}
                  className="text-xs font-medium text-[#1D4ED8] hover:underline whitespace-nowrap"
                >
                  Browse Ideas Studio →
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <div className="bg-white border border-[#E2E4E9] rounded-xl p-6 space-y-3">
                  <FileCode2 className="w-5 h-5 text-[#1D4ED8]" />
                  <h3 className="text-base font-semibold text-[#111318]">
                    Ideas, ZIP &amp; Complexity Gate
                  </h3>
                  <p className="text-sm text-[#4A505C] leading-relaxed">
                    Submit product-like ideas with GitHub or Google Drive project ZIPs, validated against complexity standards with actionable revision feedback.
                  </p>
                </div>

                <div className="bg-white border border-[#E2E4E9] rounded-xl p-6 space-y-3">
                  <Award className="w-5 h-5 text-[#1D4ED8]" />
                  <h3 className="text-base font-semibold text-[#111318]">
                    Code Audit &amp; Certification
                  </h3>
                  <p className="text-sm text-[#4A505C] leading-relaxed">
                    Our AI reviewer inspects GitHub repositories, ZIP bundles, and code snippets to issue verified completion certificates.
                  </p>
                </div>

                <div className="bg-white border border-[#E2E4E9] rounded-xl p-6 space-y-3">
                  <Globe className="w-5 h-5 text-[#1D4ED8]" />
                  <h3 className="text-base font-semibold text-[#111318]">
                    Separately Hosted Showcase
                  </h3>
                  <p className="text-sm text-[#4A505C] leading-relaxed">
                    Every verified submission with a Demo URL publishes to a dedicated showcase URL displaying tech stack, video, and host details.
                  </p>
                </div>

                <div className="bg-white border border-[#E2E4E9] rounded-xl p-6 space-y-3">
                  <Mail className="w-5 h-5 text-[#1D4ED8]" />
                  <h3 className="text-base font-semibold text-[#111318]">
                    Career Portfolio &amp; Companies
                  </h3>
                  <p className="text-sm text-[#4A505C] leading-relaxed">
                    Registered companies log in on the Career Showcase to unlock complete builder contact profiles and reach out directly.
                  </p>
                </div>
              </div>
            </section>

            {/* 02. Live Portfolio Showcase Preview */}
            <section className="space-y-8">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#E2E4E9] pb-5">
                <div>
                  <p className="text-xs font-mono text-[#1D4ED8] mb-2">
                    02. Live Exhibition Highlights
                  </p>
                  <h2 className="text-2xl md:text-3xl font-semibold text-[#111318] tracking-tight">
                    Published AI ideas &amp; hosted agent demos
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => navigate("showcase")}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#111318] hover:text-[#1D4ED8] whitespace-nowrap"
                >
                  Open Full Showcase ({mergedShowcaseProjects.length + mergedPublicIdeas.length})
                  <ExternalLink className="w-3.5 h-3.5" />
                </button>
              </div>

              {mergedShowcaseProjects.length === 0 && mergedPublicIdeas.length === 0 ? (
                <div className="bg-white border border-[#E2E4E9] rounded-xl p-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
                  <div className="space-y-1.5 max-w-xl">
                    <h3 className="text-lg font-semibold text-[#111318]">
                      No live demos or ideas published to the Showcase yet
                    </h3>
                    <p className="text-sm text-[#4A505C]">
                      Sign in to the Candidate Portal, publish an idea or submit your GitHub repository or ZIP bundle and Demo URL, and host your work in the Showcase directory.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate("candidate")}
                    className="px-5 py-2.5 text-xs font-medium bg-[#111318] text-white rounded-lg hover:bg-[#272B35] whitespace-nowrap shrink-0"
                  >
                    Submit First Agent
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {mergedShowcaseProjects.slice(0, 6).map((proj) => (
                    <article
                      key={proj.id}
                      onClick={() => navigate("showcase", proj.showcaseSlug || proj.id)}
                      className="cursor-pointer bg-white border border-[#E2E4E9] hover:border-[#1D4ED8]/50 rounded-xl p-6 flex flex-col justify-between gap-5 transition-colors"
                    >
                      <div className="space-y-3">
                        <p className="text-xs text-[#6B7280] truncate">
                          {proj.candidateName}
                          {proj.rank > 0 ? ` · Rank #${proj.rank}` : ""}
                          {proj.hostedPlatform ? ` · ${proj.hostedPlatform}` : ""}
                        </p>
                        <h3 className="text-lg font-semibold text-[#111318]">
                          {proj.projectTitle}
                        </h3>
                        <p className="text-sm text-[#4A505C] line-clamp-3 leading-relaxed">
                          {proj.description}
                        </p>
                      </div>
                      <div className="pt-4 border-t border-[#E2E4E9] flex items-center justify-between text-xs">
                        <span className="text-[#6B7280] truncate">
                          {proj.techStack.slice(0, 3).join(" · ")}
                        </span>
                        <span className="font-medium text-[#1D4ED8] whitespace-nowrap shrink-0">
                          Inspect →
                        </span>
                      </div>
                    </article>
                  ))}
                  {mergedShowcaseProjects.length < 6 &&
                    mergedPublicIdeas
                      .slice(0, 6 - mergedShowcaseProjects.length)
                      .map((idea) => (
                        <article
                          key={idea.id}
                          onClick={() => navigate("showcase", idea.id)}
                          className="cursor-pointer bg-white border border-[#E2E4E9] hover:border-[#1D4ED8]/50 rounded-xl p-6 flex flex-col justify-between gap-5 transition-colors"
                        >
                          <div className="space-y-3">
                            <p className="text-xs text-[#6B7280] truncate">
                              {idea.authorName} · {idea.category} · {idea.targetComplexityLevel}
                            </p>
                            <h3 className="text-lg font-semibold text-[#111318]">
                              {idea.title}
                            </h3>
                            <p className="text-sm text-[#4A505C] line-clamp-3 leading-relaxed">
                              {idea.problemStatement}
                            </p>
                          </div>
                          <div className="pt-4 border-t border-[#E2E4E9] flex items-center justify-between text-xs">
                            <span className="text-[#6B7280] truncate">
                              Published Idea · {idea.status}
                            </span>
                            <span className="font-medium text-[#1D4ED8] whitespace-nowrap shrink-0">
                              View in Showcase →
                            </span>
                          </div>
                        </article>
                      ))}
                </div>
              )}
            </section>
          </div>
        )}

        {route === "ideas" && (
          <IdeasStudio
            user={user}
            standards={standards}
            ideas={mergedPublicIdeas}
            userIdeas={userIdeas}
            submissions={mergedShowcaseProjects}
            onSignInCandidate={() => handleSignInCandidate("ideas")}
            onBuildIdea={(idea) => {
              setPreselectedIdea(idea);
              navigate("candidate");
            }}
          />
        )}

        {route === "candidate" && (
          <CandidatePortal
            user={user}
            standards={standards}
            ideas={mergedPublicIdeas}
            mySubmissions={mergedMySubmissions}
            preselectedIdea={preselectedIdea}
            onClearPreselectedIdea={() => setPreselectedIdea(null)}
            onSignInCandidate={() => handleSignInCandidate("candidate")}
            onOpenCertificate={(sub) => setCertificateSubmission(sub)}
            onOpenShowcaseProject={(slug) => navigate("showcase", slug)}
            onOpenCareerPage={() => navigate("career")}
          />
        )}

        {route === "career" && (
          <CareerPortal
            user={user}
            selectedCandidateUid={careerCandidateUid}
            companyToken={companyToken}
            companyAccount={companyAccount}
            onSelectCandidate={(uid) => navigate("career", uid)}
            onCompanyAuthenticated={(tok, cmp) => {
              setCompanyToken(tok);
              setCompanyAccount(cmp);
            }}
            onCompanyLogout={() => {
              setCompanyToken(null);
              setCompanyAccount(null);
            }}
            onSignInCandidate={() => handleSignInCandidate("career")}
            onOpenShowcaseProject={(slug) => navigate("showcase", slug)}
          />
        )}

        {route === "articles" && (
          <ArticlesPage
            selectedSlug={articleSlug}
            onSelectArticle={(slug) => navigate("articles", slug)}
          />
        )}

        {route === "services" && <ServicesPage onNavigate={(r) => navigate(r)} />}

        {route === "products" && <ProductsPage onNavigate={(r) => navigate(r)} />}

        {route === "about" && <AboutUsPage onNavigate={(r) => navigate(r)} />}

        {route === "admin" && (
          <AdminPortal
            adminToken={adminToken}
            adminEmail={adminEmail}
            onAdminAuthenticated={(tok, email) => {
              setAdminToken(tok);
              setAdminEmail(email);
            }}
            onAdminLogout={() => {
              setAdminToken(null);
              setAdminEmail(null);
            }}
            onStandardsUpdated={(updated) => setStandards(updated)}
            onOpenShowcaseProject={(slug) => navigate("showcase", slug)}
          />
        )}
      </main>

      <footer className="border-t border-[#E2E4E9] bg-white">
        <div className="max-w-7xl mx-auto px-6 py-8 flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-[#6B7280]">
          <p className="font-medium text-[#111318]">
            Indian Mystery · Digital Portfolio &amp; AI Agent Certification Registry
          </p>
          <nav
            aria-label="Footer navigation"
            className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs font-medium text-[#4A505C]"
          >
            {(
              [
                ["home", "Home"],
                ["services", "Services"],
                ["products", "Products"],
                ["showcase", "Showcase"],
                ["career", "Career"],
                ["about", "About Us"],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => navigate(id)}
                className={`hover:text-[#111318] transition-colors whitespace-nowrap ${
                  route === id ? "text-[#1D4ED8] underline underline-offset-4" : ""
                }`}
              >
                {label}
              </button>
            ))}
          </nav>
        </div>
      </footer>

      {certificateSubmission && (
        <CertificateModal
          submission={certificateSubmission}
          onClose={() => setCertificateSubmission(null)}
        />
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <IndianMysteryContent />
    </ErrorBoundary>
  );
}
