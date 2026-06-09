import { useState, useRef } from "react";

// ============================================
// COLORS (CSS variables basically)
// ============================================
const ACCENT = "#6C63FF";   // Purple
const ACCENT2 = "#00D4AA";  // Green
const BG = "#0D0D1A";       // Dark background
const CARD = "#13131F";     // Card background
const BORDER = "#1E1E35";   // Border color

// ============================================
// ROLE OPTIONS - jo buttons dikhenge
// ============================================
const ROLES = [
  "Software Engineer",
  "Data Scientist",
  "ML Engineer",
  "DevOps Engineer",
  "Frontend Dev",
  "Backend Dev",
  "Full Stack Dev",
  "Cybersecurity",
  "Product Manager",
];

// ============================================
// PHASE COLORS - har phase ka alag color
// ============================================
const phaseColors = [
  { bg: "#6C63FF20", color: "#6C63FF" },
  { bg: "#00D4AA20", color: "#00D4AA" },
  { bg: "#FF8C4220", color: "#FF8C42" },
  { bg: "#FF6B9D20", color: "#FF6B9D" },
];

// ============================================
// AI KA JAWAB PHASES MEIN TODNA
// ============================================
function parseRoadmap(text) {
  const phases = [];
  const lines = text.split("\n").filter(Boolean);
  let currentPhase = null;

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;

    const isPhaseHeader =
      /^(phase|step|stage|##|###|\d+\.)\s/i.test(trimmed) ||
      /^[*\-]\s*(phase|step|month|week)/i.test(trimmed);

    if (isPhaseHeader) {
      if (currentPhase) phases.push(currentPhase);
      currentPhase = {
        title: trimmed.replace(/^[#*\-\d.]+\s*/, "").replace(/\*\*/g, ""),
        items: [],
      };
    } else if (currentPhase) {
      const cleaned = trimmed.replace(/^[*\-•➤▸→]+\s*/, "").replace(/\*\*/g, "");
      if (cleaned.length > 3) currentPhase.items.push(cleaned);
    }
  }
  if (currentPhase) phases.push(currentPhase);
  return phases.length >= 2 ? phases : null;
}

// ============================================
// MAIN APP COMPONENT
// ============================================
export default function App() {

  // ------------------------------------------
  // STATE VARIABLES
  // Yeh variables screen ko control karte hain
  // Jab yeh change hote hain → screen update hoti hai
  // ------------------------------------------

  const [file, setFile] = useState(null);        // Kaunsi file select hui?
  const [fileText, setFileText] = useState("");   // File ka content (text/base64)
  const [role, setRole] = useState("");           // User ne kaunsa role choose kiya?
  const [loading, setLoading] = useState(false);  // AI soch raha hai? true/false
  const [result, setResult] = useState(null);     // AI ka jawab store hoga yahan
  const [error, setError] = useState("");         // Koi error aayi? yahan store hogi
  const [dragging, setDragging] = useState(false);// User file drag kar raha hai?

  const fileRef = useRef(); // Hidden file input ko control karne ke liye

  // ------------------------------------------
  // STATE 1 → STATE 2
  // Jab user file select kare
  // ------------------------------------------
  const handleFile = async (f) => {
    if (!f) return;

    setFile(f); // File yaad rakho

    if (f.type === "text/plain") {
      // TXT file → seedha text padhlo
      const text = await f.text();
      setFileText(text);
    } else {
      // PDF file → base64 mein convert karo (AI isko samjhega)
      const base64 = await new Promise((res) => {
        const reader = new FileReader();
        reader.onload = () => res(reader.result.split(",")[1]);
        reader.readAsDataURL(f);
      });
      setFileText(base64);
    }
    // Ab STATE 2 active hai → file ka naam dikhega screen pe
  };

  // ------------------------------------------
  // DRAG & DROP handle karna
  // (handleFile ko hi call karta hai)
  // ------------------------------------------
  const handleDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    const f = e.dataTransfer.files[0];
    if (f) handleFile(f);
  };

  // ------------------------------------------
  // STATE 2 → STATE 3 → STATE 4
  // Jab Generate button click ho
  // ------------------------------------------
  const analyze = async () => {
    if (!file || !role) return;

    // STATE 3 shuru karo - loading screen dikhao
    setLoading(true);
    setResult(null);
    setError("");

    try {
      // AI ko bhejne ka message banao
      let messages;

      if (file.type === "application/pdf") {
        // PDF file ke liye
        messages = [{
          role: "user",
          content: [
            {
              type: "document",
              source: { type: "base64", media_type: "application/pdf", data: fileText },
            },
            {
              type: "text",
              text: `You are an expert career counselor. Analyze this resume and create a detailed personalized career roadmap to become a ${role}.

Structure your response with clear phases:
Phase 1 - Foundation (Month 1-2):
Phase 2 - Core Skills (Month 3-4):
Phase 3 - Projects & Practice (Month 5-6):
Phase 4 - Job Ready (Month 7-8):

For each phase list 4-5 specific actionable steps based on their resume. Be practical and motivating.`
            }
          ]
        }];
      } else {
        // TXT file ke liye
        messages = [{
          role: "user",
          content: `You are an expert career counselor. Here is someone's resume:\n\n${fileText}\n\nCreate a detailed personalized career roadmap to become a ${role}.

Structure your response with clear phases:
Phase 1 - Foundation (Month 1-2):
Phase 2 - Core Skills (Month 3-4):
Phase 3 - Projects & Practice (Month 5-6):
Phase 4 - Job Ready (Month 7-8):

For each phase list 4-5 specific actionable steps. Be practical and motivating.`
        }];
      }

      // AI API ko call karo
      const response = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 1000,
          messages,
        }),
      });

      const data = await response.json();
      const text = data.content?.map((c) => c.text || "").join("\n") || "";
      if (!text) throw new Error("No response");

      setResult(text); // AI ka jawab save karo
      // STATE 4 shuru hoga → roadmap dikhega

    } catch (e) {
      setError("Kuch galat hua. Dobara try karo.");
    } finally {
      setLoading(false); // Loading band karo
    }
  };

  // AI ke jawab ko phases mein todo
  const phases = result ? parseRoadmap(result) : null;

  // ------------------------------------------
  // SCREEN KYA DIKHAYEGA - decide karna
  // ------------------------------------------

  // STATE 1: Koi file nahi, koi result nahi → upload box dikhao
  // STATE 2: File select hui → file name + role buttons dikhao
  // STATE 3: loading === true → spinner dikhao
  // STATE 4: result hai → roadmap dikhao

  return (
    <div style={{ minHeight: "100vh", background: BG, color: "#E8E8F0", fontFamily: "'Inter', sans-serif" }}>

      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        * { box-sizing: border-box; margin: 0; padding: 0; }
        button:hover:not(:disabled) { opacity: 0.85; }
      `}</style>

      {/* ---- HEADER ---- */}
      <div style={{ borderBottom: `1px solid ${BORDER}`, padding: "18px 32px", display: "flex", alignItems: "center", gap: "10px", background: CARD }}>
        <span style={{ fontSize: "22px" }}>🧭</span>
        <span style={{ fontSize: "20px", fontWeight: "800", background: `linear-gradient(90deg, ${ACCENT}, ${ACCENT2})`, WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
          AI Career Navigator
        </span>
      </div>

      <div style={{ maxWidth: "820px", margin: "0 auto", padding: "48px 24px" }}>

        {/* ---- HERO TEXT ---- */}
        <div style={{ textAlign: "center", marginBottom: "48px" }}>
          <div style={{ fontSize: "38px", fontWeight: "800", lineHeight: 1.15, marginBottom: "14px", letterSpacing: "-1px" }}>
            Your resume.{" "}
            <span style={{ background: `linear-gradient(90deg, ${ACCENT}, ${ACCENT2})`, WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
              Your roadmap.
            </span>
          </div>
          <div style={{ color: "#8888A8", fontSize: "16px", maxWidth: "480px", margin: "0 auto", lineHeight: 1.6 }}>
            Upload your resume, pick your dream role — get a personalized AI-powered career plan.
          </div>
        </div>

        {/* ============================== */}
        {/* STATE 1 & 2 — UPLOAD BOX      */}
        {/* ============================== */}
        <div style={{ background: CARD, border: `1px solid ${BORDER}`, borderRadius: "16px", padding: "32px", marginBottom: "24px" }}>
          <div style={{ fontSize: "13px", color: "#8888A8", textTransform: "uppercase", letterSpacing: "0.8px", fontWeight: "600", marginBottom: "10px" }}>
            Step 1 — Upload Resume
          </div>

          {/* Upload Zone - click ya drag karo */}
          <div
            onClick={() => fileRef.current.click()}
            onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
            onDragLeave={() => setDragging(false)}
            onDrop={handleDrop}
            style={{
              border: `2px dashed ${dragging ? ACCENT : BORDER}`,
              background: dragging ? `${ACCENT}10` : "transparent",
              borderRadius: "12px",
              padding: "40px 24px",
              textAlign: "center",
              cursor: "pointer",
              transition: "all 0.2s",
            }}
          >
            <div style={{ fontSize: "40px", marginBottom: "12px" }}>📄</div>
            <div style={{ fontWeight: "600", fontSize: "15px" }}>Drop your resume here</div>
            <div style={{ color: "#8888A8", fontSize: "14px", marginTop: "8px" }}>PDF or TXT · Click to browse</div>

            {/* STATE 2: File selected hone pe naam dikhao */}
            {file && (
              <div style={{ display: "inline-flex", alignItems: "center", gap: "8px", background: `${ACCENT}20`, border: `1px solid ${ACCENT}40`, borderRadius: "8px", padding: "8px 14px", fontSize: "14px", color: ACCENT, marginTop: "12px" }}>
                ✅ {file.name}
              </div>
            )}
          </div>

          {/* Hidden file input */}
          <input ref={fileRef} type="file" accept=".pdf,.txt" style={{ display: "none" }} onChange={(e) => handleFile(e.target.files[0])} />
        </div>

        {/* ============================== */}
        {/* STATE 2 — ROLE SELECTION       */}
        {/* ============================== */}
        <div style={{ background: CARD, border: `1px solid ${BORDER}`, borderRadius: "16px", padding: "32px", marginBottom: "24px" }}>
          <div style={{ fontSize: "13px", color: "#8888A8", textTransform: "uppercase", letterSpacing: "0.8px", fontWeight: "600", marginBottom: "10px" }}>
            Step 2 — Target Role
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(140px, 1fr))", gap: "10px" }}>
            {ROLES.map((r) => (
              <button
                key={r}
                onClick={() => setRole(r)}
                style={{
                  padding: "10px 14px",
                  borderRadius: "10px",
                  border: `1px solid ${role === r ? ACCENT : BORDER}`,
                  background: role === r ? `${ACCENT}20` : "transparent",
                  color: role === r ? ACCENT : "#C0C0D8",
                  cursor: "pointer",
                  fontSize: "13px",
                  fontWeight: "500",
                  transition: "all 0.15s",
                }}
              >
                {r}
              </button>
            ))}
          </div>
        </div>

        {/* GENERATE BUTTON */}
        {/* Disabled jab tak file aur role dono na ho */}
        <button
          onClick={analyze}
          disabled={!file || !role || loading}
          style={{
            width: "100%",
            padding: "14px",
            borderRadius: "12px",
            border: "none",
            background: `linear-gradient(135deg, ${ACCENT}, ${ACCENT2})`,
            color: "#fff",
            fontSize: "16px",
            fontWeight: "700",
            cursor: (!file || !role || loading) ? "not-allowed" : "pointer",
            opacity: (!file || !role || loading) ? 0.4 : 1,
            marginTop: "8px",
            transition: "opacity 0.2s",
          }}
        >
          {loading ? "Analyzing..." : "✨ Generate My Career Roadmap"}
        </button>

        {/* ============================== */}
        {/* STATE 3 — LOADING SPINNER      */}
        {/* ============================== */}
        {loading && (
          <div style={{ background: CARD, border: `1px solid ${BORDER}`, borderRadius: "16px", padding: "32px", marginTop: "24px" }}>
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "16px", padding: "20px", color: "#8888A8", fontSize: "14px" }}>
              <div style={{ width: "36px", height: "36px", border: `3px solid ${BORDER}`, borderTop: `3px solid ${ACCENT}`, borderRadius: "50%", animation: "spin 0.8s linear infinite" }} />
              <span>AI is reading your resume and building your roadmap...</span>
            </div>
          </div>
        )}

        {/* ERROR */}
        {error && (
          <div style={{ background: CARD, border: `1px solid ${BORDER}`, borderRadius: "16px", padding: "32px", marginTop: "24px" }}>
            <div style={{ background: "#FF444420", border: "1px solid #FF444440", borderRadius: "10px", padding: "14px 18px", color: "#FF8888", fontSize: "14px" }}>
              ⚠️ {error}
            </div>
          </div>
        )}

        {/* ============================== */}
        {/* STATE 4 — ROADMAP RESULT       */}
        {/* ============================== */}
        {result && !loading && (
          <div style={{ background: CARD, border: `1px solid ${BORDER}`, borderRadius: "16px", padding: "32px", marginTop: "24px" }}>

            <div style={{ fontSize: "13px", color: "#8888A8", textTransform: "uppercase", letterSpacing: "0.8px", fontWeight: "600", marginBottom: "16px", paddingBottom: "10px", borderBottom: `1px solid ${BORDER}` }}>
              🗺️ Your Personalized Roadmap → {role}
            </div>

            {/* Phases dikhao */}
            {phases ? (
              phases.map((phase, i) => {
                const c = phaseColors[i % phaseColors.length];
                return (
                  <div key={i} style={{ marginBottom: "24px" }}>
                    {/* Phase header */}
                    <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "12px" }}>
                      <span style={{ padding: "4px 12px", borderRadius: "20px", fontSize: "12px", fontWeight: "700", background: c.bg, color: c.color }}>
                        Phase {i + 1}
                      </span>
                      <span style={{ fontSize: "16px", fontWeight: "700" }}>{phase.title}</span>
                    </div>
                    {/* Phase items */}
                    <div style={{ display: "flex", flexDirection: "column", gap: "8px", paddingLeft: "8px" }}>
                      {phase.items.map((item, j) => (
                        <div key={j} style={{ display: "flex", gap: "10px", alignItems: "flex-start", fontSize: "14px", color: "#C0C0D8", lineHeight: 1.5 }}>
                          <div style={{ width: "6px", height: "6px", borderRadius: "50%", background: c.color, marginTop: "7px", flexShrink: 0 }} />
                          <span>{item}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })
            ) : (
              // Agar phases parse na ho sake → plain text dikhao
              <div style={{ fontSize: "14px", lineHeight: 1.8, color: "#C0C0D8", whiteSpace: "pre-wrap" }}>
                {result}
              </div>
            )}
          </div>
        )}

      </div>
    </div>
  );
}s