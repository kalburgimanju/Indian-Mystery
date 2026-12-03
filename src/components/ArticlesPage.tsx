import React, { useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, BookOpen, Calendar, Clock, MapPin, Search } from "lucide-react";
import {
  ArticleCategory,
  INDIAN_MYSTERY_ARTICLES,
  MysteryArticle,
} from "../data/indianMysteryArticles";

interface ArticlesPageProps {
  selectedSlug: string | null;
  onSelectArticle: (slug: string | null) => void;
}

const ARTICLE_CATEGORIES: Array<"All" | ArticleCategory> = [
  "All",
  "Architecture & Temples",
  "Lost Civilizations",
  "Manuscripts & Scripts",
  "Natural Anomalies",
  "Maritime & Trade",
  "Astronomical Heritage",
];

export const ArticlesPage: React.FC<ArticlesPageProps> = ({
  selectedSlug,
  onSelectArticle,
}) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<"All" | ArticleCategory>("All");

  const activeArticle: MysteryArticle | null = useMemo(() => {
    if (!selectedSlug) return null;
    return INDIAN_MYSTERY_ARTICLES.find((a) => a.slug === selectedSlug) || null;
  }, [selectedSlug]);

  const filteredArticles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return INDIAN_MYSTERY_ARTICLES.filter((art) => {
      if (selectedCategory !== "All" && art.category !== selectedCategory) return false;
      if (!q) return true;
      return (
        art.title.toLowerCase().includes(q) ||
        art.subtitle.toLowerCase().includes(q) ||
        art.region.toLowerCase().includes(q) ||
        art.summary.toLowerCase().includes(q) ||
        art.category.toLowerCase().includes(q)
      );
    });
  }, [searchQuery, selectedCategory]);

  if (activeArticle) {
    const currentIndex = INDIAN_MYSTERY_ARTICLES.findIndex((a) => a.slug === activeArticle.slug);
    const prevArticle = currentIndex > 0 ? INDIAN_MYSTERY_ARTICLES[currentIndex - 1] : null;
    const nextArticle =
      currentIndex >= 0 && currentIndex < INDIAN_MYSTERY_ARTICLES.length - 1
        ? INDIAN_MYSTERY_ARTICLES[currentIndex + 1]
        : null;

    return (
      <article className="max-w-4xl mx-auto px-6 py-12 space-y-8">
        <button
          type="button"
          onClick={() => onSelectArticle(null)}
          className="inline-flex items-center gap-2 text-xs font-medium text-[#4A505C] hover:text-[#111318]"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to All Indian Mystery Articles ({INDIAN_MYSTERY_ARTICLES.length})
        </button>

        <header className="space-y-4 border-b border-[#E2E4E9] pb-8">
          <p className="text-xs font-mono text-[#1D4ED8]">
            {activeArticle.category} · {activeArticle.era}
          </p>
          <h1
            className="text-3xl md:text-4xl font-semibold text-[#111318] tracking-tight leading-tight text-balance"
            style={{ fontFamily: "var(--font-serif)" }}
          >
            {activeArticle.title}
          </h1>
          <p className="text-base md:text-lg text-[#4A505C] leading-relaxed">
            {activeArticle.subtitle}
          </p>

          <div className="flex flex-wrap items-center gap-5 pt-2 text-xs text-[#6B7280] font-mono">
            <span>By {activeArticle.author}</span>
            <span className="inline-flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5" />
              {activeArticle.region}
            </span>
            <span className="inline-flex items-center gap-1 tabular-nums">
              <Calendar className="w-3.5 h-3.5" />
              {activeArticle.publishedAt}
            </span>
            <span className="inline-flex items-center gap-1 tabular-nums">
              <Clock className="w-3.5 h-3.5" />
              {activeArticle.readTimeMinutes} min read
            </span>
          </div>
        </header>

        <div className="bg-white border border-[#E2E4E9] rounded-2xl p-6 md:p-10 space-y-6">
          <p className="text-base font-medium text-[#111318] leading-relaxed border-b border-[#F1F3F6] pb-5">
            {activeArticle.summary}
          </p>

          <div className="space-y-5 text-base text-[#374151] leading-relaxed">
            {activeArticle.sections.map((paragraph, idx) => (
              <p key={idx}>{paragraph}</p>
            ))}
          </div>

          <div className="bg-[#F8F9FA] border border-[#E2E4E9] rounded-xl p-5 space-y-3 mt-6">
            <p className="text-xs font-mono text-[#1D4ED8] font-medium">
              Field Notes &amp; Archaeological Evidence
            </p>
            <ul className="space-y-2 text-sm text-[#374151] list-disc pl-5">
              {activeArticle.fieldNotes.map((note, idx) => (
                <li key={idx}>{note}</li>
              ))}
            </ul>
          </div>
        </div>

        <nav className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-[#E2E4E9]">
          {prevArticle ? (
            <button
              type="button"
              onClick={() => onSelectArticle(prevArticle.slug)}
              className="text-left bg-white border border-[#E2E4E9] hover:border-[#1D4ED8]/60 rounded-xl p-4 space-y-1 transition-colors"
            >
              <span className="text-[11px] font-mono text-[#6B7280]">← Previous Post</span>
              <p className="text-sm font-semibold text-[#111318] line-clamp-1">
                {prevArticle.title}
              </p>
            </button>
          ) : (
            <div />
          )}

          {nextArticle && (
            <button
              type="button"
              onClick={() => onSelectArticle(nextArticle.slug)}
              className="text-right bg-white border border-[#E2E4E9] hover:border-[#1D4ED8]/60 rounded-xl p-4 space-y-1 transition-colors"
            >
              <span className="text-[11px] font-mono text-[#6B7280]">Next Post →</span>
              <p className="text-sm font-semibold text-[#111318] line-clamp-1">
                {nextArticle.title}
              </p>
            </button>
          )}
        </nav>
      </article>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-6 py-12 space-y-8">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 border-b border-[#E2E4E9] pb-8">
        <div className="max-w-2xl">
          <p className="text-xs font-mono text-[#1D4ED8] mb-2">
            Indian Mystery · Research Journal &amp; Heritage Field Dispatches
          </p>
          <h1
            className="text-3xl md:text-4xl font-semibold text-[#111318] tracking-tight text-balance"
            style={{ fontFamily: "var(--font-serif)" }}
          >
            Stories across India&apos;s architectural, scientific, and civilizational enigmas
          </h1>
          <p className="text-sm md:text-base text-[#4A505C] mt-3 leading-relaxed">
            Explore twenty curated long-form dispatches investigating monolithic temple engineering, lost maritime ports, prehistoric scripts, natural anomalies, and AI-assisted epigraphy.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs font-mono text-[#6B7280] shrink-0">
          <BookOpen className="w-4 h-4 text-[#1D4ED8]" />
          <span className="tabular-nums">{INDIAN_MYSTERY_ARTICLES.length} Published Articles</span>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-white border border-[#E2E4E9] rounded-xl p-4 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-[#6B7280] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search articles by monument, region, era, or topic..."
              className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-[#E2E4E9] rounded-lg focus:outline-none focus:border-[#1D4ED8]"
            />
          </div>
          <span className="text-xs font-mono text-[#6B7280] tabular-nums">
            Showing {filteredArticles.length} of {INDIAN_MYSTERY_ARTICLES.length} posts
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-1">
          {ARTICLE_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
                selectedCategory === cat
                  ? "bg-[#111318] border-[#111318] text-white"
                  : "bg-[#F8F9FA] border-[#E2E4E9] text-[#4A505C] hover:text-[#111318]"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {filteredArticles.length === 0 ? (
        <div className="bg-white border border-[#E2E4E9] rounded-xl p-12 text-center space-y-2">
          <h2 className="text-base font-semibold text-[#111318]">
            No Articles Match Your Filter
          </h2>
          <p className="text-xs text-[#6B7280]">
            Try clearing your search query or switching to All categories.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredArticles.map((article, idx) => (
            <article
              key={article.id}
              onClick={() => onSelectArticle(article.slug)}
              className="cursor-pointer bg-white border border-[#E2E4E9] hover:border-[#1D4ED8]/60 rounded-xl p-6 flex flex-col justify-between gap-5 transition-colors"
            >
              <div className="space-y-3">
                <p className="text-xs font-mono text-[#1D4ED8] truncate">
                  {String(idx + 1).padStart(2, "0")} · {article.category}
                </p>
                <h2 className="text-lg font-semibold text-[#111318] leading-snug">
                  {article.title}
                </h2>
                <p className="text-xs font-mono text-[#6B7280]">
                  {article.region} · {article.era}
                </p>
                <p className="text-sm text-[#4A505C] leading-relaxed line-clamp-3">
                  {article.summary}
                </p>
              </div>

              <div className="pt-4 border-t border-[#E2E4E9] flex items-center justify-between gap-2 text-xs">
                <span className="text-[#6B7280] font-mono tabular-nums">
                  {article.readTimeMinutes} min read · {article.publishedAt}
                </span>
                <span className="inline-flex items-center gap-1 font-medium text-[#1D4ED8] shrink-0">
                  Read Post
                  <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};
