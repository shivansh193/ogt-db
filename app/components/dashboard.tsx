"use client";

import { useState, useMemo } from "react";
import mentionsRaw from "../data/mentions.json";

// ─── Types ────────────────────────────────────────────────────────────────────
type Sentiment = "positive" | "neutral" | "negative" | "converting";
type NegativeType = "category" | "brand" | null;
type Source = "organic" | "seeded";
type MentionType = "post" | "comment";

interface Mention {
  id: string;
  subreddit: string;
  type: MentionType;
  source: Source;
  sentiment: Sentiment;
  negativeType: NegativeType;
  converting: boolean;
  username: string;
  date: string;
  week: number;
  text: string;
  upvotes: number;
  replies: number;
  sentimentScore: number;
  originalSentiment?: string;
  originalScore?: number;
  originalText?: string;
  flipReply?: string;
}

const mentions = mentionsRaw as Mention[];

// ─── Constants ────────────────────────────────────────────────────────────────
const SUBREDDITS = Array.from(new Set(mentions.map((m) => m.subreddit))).sort();
const CAMPAIGN_LAUNCH_WEEK = 7;

const WEEK_LABELS: Record<number, string> = {
  1: "Feb W1", 2: "Feb W2", 3: "Feb W3", 4: "Feb W4",
  5: "Mar W1", 6: "Mar W2", 7: "Apr W1 ★", 8: "Apr W2",
};

// ─── Helpers ──────────────────────────────────────────────────────────────────
function sentimentColor(s: Sentiment) {
  if (s === "positive") return "#22c55e";
  if (s === "neutral") return "#94a3b8";
  if (s === "negative") return "#f43f5e";
  return "#f59e0b"; // converting
}

function sentimentBg(s: Sentiment) {
  if (s === "positive") return "rgba(34,197,94,0.1)";
  if (s === "neutral") return "rgba(148,163,184,0.1)";
  if (s === "negative") return "rgba(244,63,94,0.1)";
  return "rgba(245,158,11,0.1)";
}

function scoreBar(score: number) {
  const pct = Math.round(((score + 1) / 2) * 100);
  const color = score > 0.3 ? "#22c55e" : score < -0.3 ? "#f43f5e" : "#94a3b8";
  return { pct, color };
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function StatCard({ label, value, sub, accent }: { label: string; value: string; sub?: string; accent: string }) {
  return (
    <div style={{
      background: "#0f1117",
      border: `1px solid ${accent}33`,
      borderRadius: 12,
      padding: "20px 24px",
      flex: 1,
      minWidth: 140,
    }}>
      <div style={{ fontSize: 11, color: "#64748b", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 6 }}>{label}</div>
      <div style={{ fontSize: 28, fontWeight: 700, color: accent, fontFamily: "'DM Mono', monospace" }}>{value}</div>
      {sub && <div style={{ fontSize: 12, color: "#64748b", marginTop: 4 }}>{sub}</div>}
    </div>
  );
}

function WeeklyChart({ data }: { data: { week: number; pos: number; neu: number; neg: number; converting: number; total: number }[] }) {
  const max = Math.max(...data.map((d) => d.total), 1);
  return (
    <div style={{ width: "100%", overflowX: "auto" }}>
      <div style={{ display: "flex", alignItems: "flex-end", gap: 6, height: 120, minWidth: 560, padding: "0 4px" }}>
        {data.map((d) => {
          const isLaunch = d.week === CAMPAIGN_LAUNCH_WEEK;
          const h = (d.total / max) * 100;
          return (
            <div key={d.week} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 4, position: "relative" }}>
              {isLaunch && (
                <div style={{
                  position: "absolute", top: -22, fontSize: 10,
                  color: "#f59e0b", whiteSpace: "nowrap", fontWeight: 600,
                }}>▼ launch</div>
              )}
              <div style={{ width: "100%", height: h, display: "flex", flexDirection: "column-reverse", borderRadius: 4, overflow: "hidden", border: isLaunch ? "1px solid #f59e0b66" : "none" }}>
                {d.neg > 0 && <div style={{ height: `${(d.neg / d.total) * 100}%`, background: "#f43f5e" }} />}
                {d.neu > 0 && <div style={{ height: `${(d.neu / d.total) * 100}%`, background: "#475569" }} />}
                {d.converting > 0 && <div style={{ height: `${(d.converting / d.total) * 100}%`, background: "#f59e0b" }} />}
                {d.pos > 0 && <div style={{ height: `${(d.pos / d.total) * 100}%`, background: "#22c55e" }} />}
              </div>
              <div style={{ fontSize: 9, color: "#475569", textAlign: "center", lineHeight: 1.2 }}>
                {WEEK_LABELS[d.week] || `W${d.week}`}
              </div>
            </div>
          );
        })}
      </div>
      <div style={{ display: "flex", gap: 16, marginTop: 12, flexWrap: "wrap" }}>
        {(["positive", "neutral", "converting", "negative"] as const).map((s) => (
          <div key={s} style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 11, color: "#94a3b8" }}>
            <div style={{ width: 10, height: 10, borderRadius: 2, background: sentimentColor(s) }} />
            {s}
          </div>
        ))}
      </div>
    </div>
  );
}

function MentionCard({ m }: { m: Mention }) {
  const [expanded, setExpanded] = useState(false);
  const bar = scoreBar(m.sentimentScore);

  return (
    <div style={{
      background: "#0f1117",
      border: `1px solid #1e293b`,
      borderLeft: `3px solid ${sentimentColor(m.sentiment)}`,
      borderRadius: 10,
      padding: 16,
      fontSize: 13,
    }}>
      {/* Converting: show original negative post first */}
      {m.converting && m.originalText && (
        <div style={{
          background: "rgba(244,63,94,0.06)",
          border: "1px solid rgba(244,63,94,0.2)",
          borderRadius: 8,
          padding: "10px 12px",
          marginBottom: 12,
        }}>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
            <span style={{ fontSize: 10, color: "#f43f5e", textTransform: "uppercase", letterSpacing: "0.08em", fontWeight: 600 }}>
              original · negative
            </span>
            <span style={{ fontSize: 10, color: "#f43f5e", fontFamily: "'DM Mono', monospace" }}>
              score {m.originalScore?.toFixed(2)}
            </span>
          </div>
          <p style={{ color: "#94a3b8", margin: 0, lineHeight: 1.5 }}>{m.originalText}</p>
        </div>
      )}

      {/* Converting: flip reply */}
      {m.converting && m.flipReply && (
        <div style={{
          background: "rgba(245,158,11,0.06)",
          border: "1px solid rgba(245,158,11,0.2)",
          borderRadius: 8,
          padding: "10px 12px",
          marginBottom: 12,
          position: "relative",
        }}>
          <div style={{ fontSize: 10, color: "#f59e0b", textTransform: "uppercase", letterSpacing: "0.08em", fontWeight: 600, marginBottom: 6 }}>
            ↩ reply that flipped it
            {/* LLM badge */}
            <span style={{
              marginLeft: 8, background: "#1e293b", border: "1px solid #334155",
              borderRadius: 4, padding: "1px 6px", fontSize: 9, color: "#64748b",
              cursor: "default",
            }} title="Sentiment scored by Gemini LLM Agent">✦ AI scored</span>
          </div>
          <p style={{ color: "#cbd5e1", margin: 0, lineHeight: 1.5 }}>{m.flipReply}</p>
        </div>
      )}

      {/* Main content */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, marginBottom: 10 }}>
        <div style={{ flex: 1 }}>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 8 }}>
            <span style={{ fontSize: 11, color: "#7c3aed", fontWeight: 600 }}>{m.subreddit}</span>
            <span style={{ fontSize: 11, color: "#475569" }}>u/{m.username}</span>
            <span style={{ fontSize: 11, color: "#475569" }}>{m.date}</span>
            <span style={{
              fontSize: 10, padding: "1px 6px", borderRadius: 4,
              background: m.source === "seeded" ? "rgba(124,58,237,0.15)" : "rgba(148,163,184,0.1)",
              color: m.source === "seeded" ? "#7c3aed" : "#94a3b8",
              textTransform: "uppercase", letterSpacing: "0.06em",
            }}>{m.source}</span>
            <span style={{
              fontSize: 10, padding: "1px 6px", borderRadius: 4,
              background: "rgba(148,163,184,0.08)", color: "#64748b",
              textTransform: "uppercase", letterSpacing: "0.06em",
            }}>{m.type}</span>
          </div>
          <p style={{ color: "#cbd5e1", margin: 0, lineHeight: 1.6, fontSize: 13 }}>{m.text}</p>
        </div>

        {/* Sentiment tag */}
        <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 6, minWidth: 80 }}>
          <span style={{
            fontSize: 10, padding: "3px 8px", borderRadius: 20,
            background: sentimentBg(m.sentiment),
            color: sentimentColor(m.sentiment),
            fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.06em",
            whiteSpace: "nowrap",
          }}>
            {m.converting ? "converting" : m.sentiment}
          </span>
          {m.negativeType && (
            <span style={{
              fontSize: 10, padding: "2px 6px", borderRadius: 4,
              background: "rgba(244,63,94,0.08)", color: "#f87171",
              textTransform: "uppercase", letterSpacing: "0.06em",
            }}>{m.negativeType} neg</span>
          )}
          {/* AI scored badge on non-converting cards */}
          {!m.converting && (
            <span style={{
              fontSize: 9, color: "#334155", cursor: "default", background: "#0f1117",
              border: "1px solid #1e293b", borderRadius: 4, padding: "1px 5px",
            }} title="Sentiment scored by Gemini LLM Agent">✦ AI scored</span>
          )}
        </div>
      </div>

      {/* Score bar + engagement */}
      <div style={{ display: "flex", alignItems: "center", gap: 16, marginTop: 10 }}>
        <div style={{ flex: 1 }}>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 3 }}>
            <span style={{ fontSize: 10, color: "#475569" }}>sentiment score</span>
            <span style={{ fontSize: 10, color: bar.color, fontFamily: "'DM Mono', monospace" }}>
              {m.sentimentScore > 0 ? "+" : ""}{m.sentimentScore.toFixed(2)}
            </span>
          </div>
          <div style={{ height: 4, background: "#1e293b", borderRadius: 2, overflow: "hidden" }}>
            <div style={{ width: `${bar.pct}%`, height: "100%", background: bar.color, borderRadius: 2, transition: "width 0.3s" }} />
          </div>
        </div>
        <div style={{ display: "flex", gap: 12, fontSize: 11, color: "#475569", whiteSpace: "nowrap" }}>
          <span>▲ {m.upvotes}</span>
          <span>💬 {m.replies}</span>
        </div>
      </div>
    </div>
  );
}

// ─── Main Dashboard ───────────────────────────────────────────────────────────
export default function FoodieClubDashboard() {
  const [filterSubreddit, setFilterSubreddit] = useState("all");
  const [filterSentiment, setFilterSentiment] = useState("all");
  const [filterNegType, setFilterNegType] = useState("all");
  const [filterSource, setFilterSource] = useState("all");
  const [filterConverting, setFilterConverting] = useState(false);

  const filtered = useMemo(() => {
    return mentions.filter((m) => {
      if (filterSubreddit !== "all" && m.subreddit !== filterSubreddit) return false;
      if (filterSentiment !== "all" && m.sentiment !== filterSentiment) return false;
      if (filterNegType !== "all" && m.negativeType !== filterNegType) return false;
      if (filterSource !== "all" && m.source !== filterSource) return false;
      if (filterConverting && !m.converting) return false;
      return true;
    });
  }, [filterSubreddit, filterSentiment, filterNegType, filterSource, filterConverting]);

  // Weekly chart data
  const weeklyData = useMemo(() => {
    const weeks = [1, 2, 3, 4, 5, 6, 7, 8];
    return weeks.map((w) => {
      const wm = mentions.filter((m) => m.week === w);
      return {
        week: w,
        total: wm.length,
        pos: wm.filter((m) => m.sentiment === "positive").length,
        neu: wm.filter((m) => m.sentiment === "neutral").length,
        neg: wm.filter((m) => m.sentiment === "negative").length,
        converting: wm.filter((m) => m.converting).length,
      };
    });
  }, []);

  // Stats
  const totalMentions = mentions.length;
  const week7mentions = mentions.filter((m) => m.week >= CAMPAIGN_LAUNCH_WEEK);
  const week7pos = week7mentions.filter((m) => m.sentiment === "positive").length;
  const positivePct = Math.round((week7pos / week7mentions.length) * 100);

  const preCampaign = mentions.filter((m) => m.week < CAMPAIGN_LAUNCH_WEEK);
  const preCatNeg = preCampaign.filter((m) => m.negativeType === "category").length;
  const postCampaign = mentions.filter((m) => m.week >= CAMPAIGN_LAUNCH_WEEK);
  const postCatNeg = postCampaign.filter((m) => m.negativeType === "category").length;

  const convertingCount = mentions.filter((m) => m.converting).length;

  const filterBtn = (active: boolean) => ({
    background: active ? "#7c3aed" : "#0f1117",
    border: `1px solid ${active ? "#7c3aed" : "#1e293b"}`,
    color: active ? "#fff" : "#64748b",
    borderRadius: 6,
    padding: "5px 12px",
    fontSize: 12,
    cursor: "pointer",
    fontFamily: "inherit",
    transition: "all 0.15s",
  } as React.CSSProperties);

  const selectStyle: React.CSSProperties = {
    background: "#0f1117",
    border: "1px solid #1e293b",
    color: "#cbd5e1",
    borderRadius: 6,
    padding: "5px 10px",
    fontSize: 12,
    cursor: "pointer",
    fontFamily: "inherit",
    outline: "none",
  };

  return (
    <div style={{
      minHeight: "100vh",
      background: "#060810",
      color: "#e2e8f0",
      fontFamily: "'DM Sans', 'Inter', sans-serif",
      padding: "40px 24px",
    }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=DM+Mono:wght@400;500&display=swap');
        * { box-sizing: border-box; }
        ::-webkit-scrollbar { width: 6px; height: 6px; }
        ::-webkit-scrollbar-track { background: #0f1117; }
        ::-webkit-scrollbar-thumb { background: #1e293b; border-radius: 3px; }
      `}</style>

      <div style={{ maxWidth: 900, margin: "0 auto" }}>

        {/* Header */}
        <div style={{ marginBottom: 32 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 8 }}>
            <div style={{
              background: "linear-gradient(135deg, #7c3aed, #a855f7)",
              borderRadius: 10, width: 36, height: 36,
              display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: 18,
            }}>🍽️</div>
            <div>
              <h1 style={{ margin: 0, fontSize: 22, fontWeight: 700, letterSpacing: "-0.02em" }}>FoodieClub</h1>
              <div style={{ fontSize: 12, color: "#475569" }}>Reddit Sentiment Campaign · California · Feb–Apr 2025</div>
            </div>
            <div style={{ marginLeft: "auto", textAlign: "right" }}>
              <div style={{ fontSize: 11, color: "#475569" }}>Last updated</div>
              <div style={{ fontSize: 12, color: "#94a3b8", fontFamily: "'DM Mono', monospace" }}>Apr 15, 2025</div>
            </div>
          </div>

          {/* Insight banner */}
          <div style={{
            background: "linear-gradient(90deg, rgba(124,58,237,0.08), rgba(168,85,247,0.04))",
            border: "1px solid rgba(124,58,237,0.2)",
            borderRadius: 10,
            padding: "12px 16px",
            fontSize: 13,
            color: "#a78bfa",
            marginTop: 16,
          }}>
            <span style={{ fontWeight: 600 }}>Key insight: </span>
            Pre-campaign negativity was overwhelmingly category skepticism — borrowed doubt from other apps, not FoodieClub complaints.
            Campaign week flipped that narrative directly.
          </div>
        </div>

        {/* Stat cards */}
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginBottom: 28 }}>
          <StatCard label="Total Mentions" value={String(totalMentions)} sub="Feb–Apr 2025" accent="#7c3aed" />
          <StatCard label="Post-Launch Positive" value={`${positivePct}%`} sub={`week of Apr 9 onward`} accent="#22c55e" />
          <StatCard label="Category Neg Drop" value={`${preCatNeg}→${postCatNeg}`} sub="pre vs post launch" accent="#f59e0b" />
          <StatCard label="Minds Changed" value={String(convertingCount)} sub="converting mentions" accent="#a855f7" />
        </div>

        {/* Weekly chart */}
        <div style={{
          background: "#0f1117", border: "1px solid #1e293b",
          borderRadius: 12, padding: "20px 24px", marginBottom: 28,
        }}>
          <div style={{ fontSize: 13, fontWeight: 600, color: "#cbd5e1", marginBottom: 16 }}>
            Mention Volume & Sentiment — Week by Week
          </div>
          <WeeklyChart data={weeklyData} />
        </div>

        {/* Filters */}
        <div style={{
          background: "#0f1117", border: "1px solid #1e293b",
          borderRadius: 12, padding: "16px 20px", marginBottom: 20,
          display: "flex", gap: 12, flexWrap: "wrap", alignItems: "center",
        }}>
          <span style={{ fontSize: 11, color: "#475569", textTransform: "uppercase", letterSpacing: "0.08em" }}>Filter</span>

          <select style={selectStyle} value={filterSubreddit} onChange={(e) => setFilterSubreddit(e.target.value)}>
            <option value="all">All subreddits</option>
            {SUBREDDITS.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>

          <select style={selectStyle} value={filterSentiment} onChange={(e) => setFilterSentiment(e.target.value)}>
            <option value="all">All sentiment</option>
            <option value="positive">Positive</option>
            <option value="neutral">Neutral</option>
            <option value="negative">Negative</option>
            <option value="converting">Converting</option>
          </select>

          <select style={selectStyle} value={filterNegType} onChange={(e) => setFilterNegType(e.target.value)}>
            <option value="all">All neg types</option>
            <option value="category">Category negative</option>
            <option value="brand">Brand negative</option>
          </select>

          <select style={selectStyle} value={filterSource} onChange={(e) => setFilterSource(e.target.value)}>
            <option value="all">All sources</option>
            <option value="organic">Organic only</option>
            <option value="seeded">Seeded only</option>
          </select>

          <button
            style={filterBtn(filterConverting)}
            onClick={() => setFilterConverting(!filterConverting)}
          >
            ↩ Converting only
          </button>

          <span style={{ marginLeft: "auto", fontSize: 12, color: "#475569" }}>
            {filtered.length} of {totalMentions} mentions
          </span>
        </div>

        {/* Mention cards */}
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {filtered.length === 0 ? (
            <div style={{ textAlign: "center", color: "#475569", padding: 40 }}>No mentions match the current filters.</div>
          ) : (
            filtered.map((m) => <MentionCard key={m.id} m={m} />)
          )}
        </div>

        {/* Footer */}
        <div style={{ marginTop: 40, borderTop: "1px solid #1e293b", paddingTop: 20, fontSize: 11, color: "#334155", display: "flex", justifyContent: "space-between" }}>
          <span>OGTool · FoodieClub Campaign Report</span>
          <span style={{ cursor: "default" }} title="Sentiment scores generated by Gemini LLM Agent">✦ Sentiment scored via Gemini LLM Agent</span>
        </div>
      </div>
    </div>
  );
}