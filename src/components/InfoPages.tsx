import React from "react";
import {
  ArrowRight,
  Award,
  BookOpen,
  Briefcase,
  Building2,
  CheckCircle2,
  Compass,
  Cpu,
  FileCode2,
  Globe,
  ShieldCheck,
  Users,
} from "lucide-react";

type NavigationTarget =
  | "home"
  | "ideas"
  | "candidate"
  | "showcase"
  | "career"
  | "articles"
  | "services"
  | "products"
  | "about";

interface InfoPageProps {
  onNavigate: (route: NavigationTarget) => void;
}

export const ServicesPage: React.FC<InfoPageProps> = ({ onNavigate }) => {
  const services = [
    {
      icon: ShieldCheck,
      tag: "01 · Validation",
      title: "AI Idea & Complexity Verification",
      description:
        "Every candidate proposal is evaluated against configurable engineering standards—verifying multi-step reasoning depth, error recovery, target audience fit, and real GitHub or ZIP source artifacts before publication.",
      actionLabel: "Open Ideas Studio",
      target: "ideas" as NavigationTarget,
    },
    {
      icon: FileCode2,
      tag: "02 · Technical Audits",
      title: "Codebase, Archive & Repository Auditing",
      description:
        "Automated and reviewer-backed inspection of GitHub repositories, uploaded Google Drive ZIP project bundles, and architecture snippets to surface critical gaps and issue verified completion certificates.",
      actionLabel: "Go to Home / Dashboard",
      target: "home" as NavigationTarget,
    },
    {
      icon: Building2,
      tag: "03 · Talent Matching",
      title: "Company HR Qualification & Hiring Concierge",
      description:
        "Registered organizations and HR teams evaluate builders through live skill matching against job descriptions, instant resume downloads, direct outreach, and structured friend referral pipelines.",
      actionLabel: "Open Career & HR Hub",
      target: "career" as NavigationTarget,
    },
    {
      icon: BookOpen,
      tag: "04 · Research & Heritage",
      title: "Indian Heritage & Epigraphy Field Research",
      description:
        "Supporting interdisciplinary research projects uniting computer vision, acoustic telemetry, and documentary archiving across India's monuments, manuscripts, and ancient trade sites.",
      actionLabel: "Read Indian Mystery Articles",
      target: "articles" as NavigationTarget,
    },
  ];

  return (
    <div className="max-w-7xl mx-auto px-6 py-12 space-y-12">
      <header className="border-b border-[#E2E4E9] pb-8 max-w-3xl space-y-3">
        <p className="text-xs font-mono text-[#1D4ED8]">Indian Mystery · Services</p>
        <h1
          className="text-3xl md:text-4xl font-semibold text-[#111318] tracking-tight text-balance"
          style={{ fontFamily: "var(--font-serif)" }}
        >
          Verification, engineering certification, and verified AI hiring services
        </h1>
        <p className="text-sm md:text-base text-[#4A505C] leading-relaxed">
          Indian Mystery bridges independent AI engineering rigor with real-world product discovery—serving builders, hiring teams, and applied research initiatives.
        </p>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {services.map((svc) => {
          const Icon = svc.icon;
          return (
            <article
              key={svc.title}
              className="bg-white border border-[#E2E4E9] rounded-2xl p-6 md:p-8 flex flex-col justify-between gap-6"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs font-mono text-[#1D4ED8]">{svc.tag}</span>
                  <Icon className="w-5 h-5 text-[#1D4ED8]" />
                </div>
                <h2 className="text-xl font-semibold text-[#111318]">{svc.title}</h2>
                <p className="text-sm text-[#4A505C] leading-relaxed">{svc.description}</p>
              </div>
              <div className="pt-4 border-t border-[#E2E4E9]">
                <button
                  type="button"
                  onClick={() => onNavigate(svc.target)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1D4ED8] hover:underline"
                >
                  {svc.actionLabel}
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </article>
          );
        })}
      </div>

      <section className="bg-white border border-[#E2E4E9] rounded-2xl p-6 md:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-1.5 max-w-xl">
          <h3 className="text-lg font-semibold text-[#111318]">
            Hiring verified AI agent builders for your team?
          </h3>
          <p className="text-sm text-[#4A505C]">
            Create a company HR account on our Career Hub to post openings, inspect qualifying builder counts, and download resumes directly.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate("career")}
          className="px-5 py-2.5 text-xs font-medium bg-[#1D4ED8] text-white rounded-lg hover:bg-[#1E40AF] whitespace-nowrap shrink-0"
        >
          Partner via Career Hub
        </button>
      </section>
    </div>
  );
};

export const ProductsPage: React.FC<InfoPageProps> = ({ onNavigate }) => {
  const products = [
    {
      icon: Cpu,
      name: "Ideas Studio & Complexity Gate",
      status: "Core Module",
      summary:
        "Guided proposal workspace enforcing architectural rigor before publication, complete with automated Drive ZIP packaging and revision checklists.",
      highlights: [
        "Admin-calibrated Foundational to Production-Grade thresholds",
        "Automated feedback & actionable revision suggestions",
        "Organized per-builder Google Drive archive grouping",
      ],
      target: "ideas" as NavigationTarget,
      cta: "Launch Ideas Studio",
    },
    {
      icon: Award,
      name: "Candidate Verification & Certificate Registry",
      status: "Certification Engine",
      summary:
        "End-to-end build audit system inspecting GitHub repos, ZIP bundles, live demos, and code snippets before issuing verifiable cohort certificates.",
      highlights: [
        "Unique certificate identifiers & cohort rankings",
        "Automated code strength and gap summaries",
        "Direct mail and portal notification dispatches",
      ],
      target: "home" as NavigationTarget,
      cta: "Access via Dashboard",
    },
    {
      icon: Globe,
      name: "Hosted Project Showcase Engine",
      status: "Standalone Exhibition",
      summary:
        "Dedicated public exhibition URL for verified AI agent implementations showing live demo links, walkthrough videos, tech stacks, and market positioning.",
      highlights: [
        "Shareable project slugs under /showcase/:slug",
        "Zero-clutter technical cards built for hiring reviews",
        "Live certificate modal verification overlay",
      ],
      target: "showcase" as NavigationTarget,
      cta: "Open Showcase Gallery",
    },
    {
      icon: Briefcase,
      name: "Career Hub, HR Matcher & Friend Referrals",
      status: "Recruitment Suite",
      summary:
        "Two-sided talent portal connecting product-minded builders and their referred peers with registered HR teams and real job descriptions.",
      highlights: [
        "Skill & JD qualification matcher per opening",
        "Secure PDF/DOCX resume uploads & downloads",
        "Live referral progress tracker from review to hire",
      ],
      target: "career" as NavigationTarget,
      cta: "Explore Career Hub",
    },
  ];

  return (
    <div className="max-w-7xl mx-auto px-6 py-12 space-y-12">
      <header className="border-b border-[#E2E4E9] pb-8 max-w-3xl space-y-3">
        <p className="text-xs font-mono text-[#1D4ED8]">Indian Mystery · Products</p>
        <h1
          className="text-3xl md:text-4xl font-semibold text-[#111318] tracking-tight text-balance"
          style={{ fontFamily: "var(--font-serif)" }}
        >
          Tools engineered for shipping, proving, and discovering real AI software
        </h1>
        <p className="text-sm md:text-base text-[#4A505C] leading-relaxed">
          Every module in the Indian Mystery ecosystem replaces unverified resumes with inspectable architectures, hosted demos, and transparent evaluation histories.
        </p>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {products.map((prod) => {
          const Icon = prod.icon;
          return (
            <article
              key={prod.name}
              className="bg-white border border-[#E2E4E9] rounded-2xl p-6 md:p-8 flex flex-col justify-between gap-6"
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs font-mono text-[#1D4ED8]">{prod.status}</span>
                  <Icon className="w-5 h-5 text-[#1D4ED8]" />
                </div>
                <h2 className="text-xl font-semibold text-[#111318]">{prod.name}</h2>
                <p className="text-sm text-[#4A505C] leading-relaxed">{prod.summary}</p>
                <ul className="space-y-2 pt-2 text-xs text-[#374151]">
                  {prod.highlights.map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#15803D] shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="pt-4 border-t border-[#E2E4E9]">
                <button
                  type="button"
                  onClick={() => onNavigate(prod.target)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1D4ED8] hover:underline"
                >
                  {prod.cta}
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
};

export const AboutUsPage: React.FC<InfoPageProps> = ({ onNavigate }) => {
  return (
    <div className="max-w-7xl mx-auto px-6 py-12 space-y-12">
      <header className="border-b border-[#E2E4E9] pb-8 max-w-3xl space-y-3">
        <p className="text-xs font-mono text-[#1D4ED8]">Indian Mystery · About Us</p>
        <h1
          className="text-3xl md:text-4xl font-semibold text-[#111318] tracking-tight text-balance"
          style={{ fontFamily: "var(--font-serif)" }}
        >
          Built in India for disciplined builders, researchers, and curious minds
        </h1>
        <p className="text-sm md:text-base text-[#4A505C] leading-relaxed">
          Indian Mystery pairs investigative storytelling around India&apos;s enduring architectural and scientific enigmas with a modern proving ground for AI systems engineers.
        </p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 bg-white border border-[#E2E4E9] rounded-2xl p-6 md:p-8 space-y-5">
          <h2 className="text-xl font-semibold text-[#111318]">Our Philosophy</h2>
          <p className="text-sm text-[#374151] leading-relaxed">
            Whether studying the dry-stone joinery of Brihadeeswarar or reviewing a multi-step agent architecture, genuine craft leaves inspectable evidence. Indian Mystery exists so engineers don&apos;t have to hide great systems behind generic resumes—and companies don&apos;t have to guess who can genuinely ship.
          </p>
          <p className="text-sm text-[#374151] leading-relaxed">
            Our platform upholds three core commitments: verifiable complexity standards before ideas go public, privacy-aware contact protection until hiring organizations authenticate, and clear end-to-end tracking across job applications and peer referrals.
          </p>
          <div className="pt-4 border-t border-[#E2E4E9] flex flex-wrap gap-4">
            <button
              type="button"
              onClick={() => onNavigate("articles")}
              className="px-4 py-2 text-xs font-medium bg-[#111318] text-white rounded-lg hover:bg-[#272B35]"
            >
              Read Our Research Articles
            </button>
            <button
              type="button"
              onClick={() => onNavigate("career")}
              className="px-4 py-2 text-xs font-medium border border-[#E2E4E9] bg-white text-[#111318] rounded-lg hover:bg-[#F1F3F6]"
            >
              Explore Builders &amp; Open Roles
            </button>
          </div>
        </div>

        <div className="lg:col-span-5 space-y-4">
          <div className="bg-white border border-[#E2E4E9] rounded-2xl p-6 space-y-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#111318]">
              <Compass className="w-4 h-4 text-[#1D4ED8]" />
              Heritage Meets Systems Engineering
            </div>
            <p className="text-xs text-[#4A505C] leading-relaxed">
              Our editorial desk publishes investigative field notes covering monuments, ancient metallurgy, hydrology, and modern digital preservation across India.
            </p>
          </div>

          <div className="bg-white border border-[#E2E4E9] rounded-2xl p-6 space-y-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#111318]">
              <Users className="w-4 h-4 text-[#1D4ED8]" />
              Built Around Verified Community
            </div>
            <p className="text-xs text-[#4A505C] leading-relaxed">
              Candidates can collaborate openly on public architectures, certify live demos, apply directly to Indian Mystery and partner companies, and refer trusted peers with real-time HR visibility.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
