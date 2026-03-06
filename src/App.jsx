import { useState, useEffect, useRef } from "react";

const DIFFICULTY_COLORS = {
  Easy: { bg: "#d4f5e2", text: "#1a6b3a", border: "#6fcf97" },
  Medium: { bg: "#fff3cd", text: "#7a5200", border: "#f6c23e" },
  Hard: { bg: "#fde8e8", text: "#7a1a1a", border: "#e57373" },
  Expert: { bg: "#ede9fe", text: "#3b0764", border: "#a855f7" },
};

// Time per difficulty in seconds
const DIFFICULTY_TIME = { Easy: 20, Medium: 30, Hard: 45, Expert: 60 };

const OPTION_LABELS = ["A", "B", "C", "D"];
const ALL_DIFFICULTIES = ["Easy", "Medium", "Hard", "Expert"];

const globalStyles = `
  @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@700;900&display=swap');
  html, body { margin: 0; padding: 0; }
  *, *::before, *::after { box-sizing: border-box; }

  @keyframes bounce {
    0%, 80%, 100% { transform: scale(0.6); opacity: 0.4; }
    40% { transform: scale(1); opacity: 1; }
  }
  @keyframes fadeSlideIn {
    from { opacity: 0; transform: translateY(16px); }
    to   { opacity: 1; transform: translateY(0); }
  }
  @keyframes pop {
    0%   { transform: scale(0.95); }
    50%  { transform: scale(1.03); }
    100% { transform: scale(1); }
  }
  @keyframes shimmer {
    0%   { background-position: -200% 0; }
    100% { background-position:  200% 0; }
  }
  @keyframes timerShrink {
    from { width: 100%; }
    to   { width: 0%; }
  }
  @keyframes timerPulse {
    0%, 100% { opacity: 1; }
    50%       { opacity: 0.5; }
  }

  .quiz-input {
    flex: 1; min-width: 0; width: 100%;
    padding: 12px 16px;
    background: rgba(255,255,255,0.07);
    border: 1.5px solid rgba(196,181,253,0.25);
    border-radius: 12px; color: #fff; font-size: 15px;
    outline: none; transition: border 0.2s;
  }
  .quiz-input::placeholder { color: rgba(196,181,253,0.45); }
  .quiz-input:focus { border-color: #a855f7; }

  .gen-btn {
    padding: 12px 22px; border: none; border-radius: 12px;
    color: #fff; font-size: 15px; font-weight: 700;
    white-space: nowrap; transition: all 0.2s; flex-shrink: 0;
  }
  .gen-btn.active {
    background: linear-gradient(135deg, #a855f7, #7c3aed);
    cursor: pointer; box-shadow: 0 4px 16px #a855f750;
  }
  .gen-btn.disabled {
    background: rgba(168,85,247,0.3);
    cursor: not-allowed; box-shadow: none; opacity: 0.7;
  }

  .options-grid {
    display: grid; grid-template-columns: 1fr 1fr;
    gap: 10px; margin-bottom: 16px;
  }
  .opt-btn {
    display: flex; align-items: flex-start; gap: 10px;
    border-radius: 12px; padding: 10px 14px;
    text-align: left; transition: all 0.18s; width: 100%;
    border-width: 1.5px; border-style: solid;
  }
  .opt-btn.idle   { background:#f9f5ff; border-color:#e9d5ff; cursor:pointer; }
  .opt-btn.idle:hover { background:#ede9fe; }
  .opt-btn.correct { background:#d4f5e2; border-color:#6fcf97; cursor:default; animation:pop 0.3s ease; }
  .opt-btn.wrong   { background:#fde8e8; border-color:#e57373; cursor:default; animation:pop 0.3s ease; }
  .opt-btn.faded   { background:#f5f5f5; border-color:#e0e0e0; cursor:default; }

  .diff-filter-btn {
    font-size: 10px; font-weight: 700; letter-spacing: 1.2px;
    text-transform: uppercase; border-radius: 20px;
    padding: 4px 12px; cursor: pointer;
    transition: all 0.18s; border-width: 1.5px; border-style: solid;
    user-select: none;
  }
  .diff-filter-btn.off {
    background: rgba(255,255,255,0.05) !important;
    color: rgba(196,181,253,0.4) !important;
    border-color: rgba(196,181,253,0.15) !important;
  }

  @media (max-width: 500px) {
    .options-grid { grid-template-columns: 1fr; }
    .input-row    { flex-direction: column; }
    .gen-btn      { width: 100%; }
  }
`;

function LoadingDots() {
  return (
    <div
      style={{
        display: "flex",
        gap: 8,
        alignItems: "center",
        justifyContent: "center",
        padding: "40px 0",
      }}
    >
      {[0, 1, 2].map((i) => (
        <div
          key={i}
          style={{
            width: 12,
            height: 12,
            borderRadius: "50%",
            background: "#c084fc",
            animation: `bounce 1.2s ease-in-out ${i * 0.2}s infinite`,
          }}
        />
      ))}
    </div>
  );
}

// ---------- Progress Bar ----------
function ProgressBar({ answered, total }) {
  const pct = total > 0 ? Math.round((answered / total) * 100) : 0;
  return (
    <div style={{ marginBottom: 0, flex: 1 }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 6,
        }}
      >
        <span
          style={{
            fontSize: 11,
            fontWeight: 700,
            color: "#c4b5fd",
            letterSpacing: 1,
            textTransform: "uppercase",
          }}
        >
          Progress
        </span>
        <span style={{ fontSize: 12, fontWeight: 700, color: "#e9d5ff" }}>
          {answered} / {total}
        </span>
      </div>
      <div
        style={{
          width: "100%",
          height: 8,
          borderRadius: 99,
          background: "rgba(255,255,255,0.1)",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            height: "100%",
            borderRadius: 99,
            width: `${pct}%`,
            background: "linear-gradient(90deg,#a855f7,#7c3aed)",
            transition: "width 0.4s cubic-bezier(0.4,0,0.2,1)",
            boxShadow: pct > 0 ? "0 0 8px #a855f780" : "none",
          }}
        />
      </div>
    </div>
  );
}

// ---------- Global Quiz Timer ----------
function GlobalTimer({ totalSeconds, onExpire, submitted }) {
  const [timeLeft, setTimeLeft] = useState(totalSeconds);
  const intervalRef = useRef(null);

  useEffect(() => {
    setTimeLeft(totalSeconds);
  }, [totalSeconds]);

  useEffect(() => {
    if (submitted) {
      clearInterval(intervalRef.current);
      return;
    }
    intervalRef.current = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(intervalRef.current);
          onExpire();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(intervalRef.current);
  }, [submitted, totalSeconds]);

  const pct = (timeLeft / totalSeconds) * 100;
  const isUrgent = timeLeft <= 10;
  const isWarning = timeLeft <= Math.floor(totalSeconds * 0.3);
  const mins = Math.floor(timeLeft / 60);
  const secs = timeLeft % 60;
  const display =
    mins > 0 ? `${mins}:${String(secs).padStart(2, "0")}` : `${secs}s`;
  const ringColor = submitted
    ? "#a855f7"
    : isUrgent
      ? "#e57373"
      : isWarning
        ? "#f6c23e"
        : "#6fcf97";
  const size = 56,
    r = 22;
  const circ = 2 * Math.PI * r;
  const dash = circ * (pct / 100);

  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 10,
        background: "rgba(255,255,255,0.07)",
        border: `1.5px solid ${isUrgent && !submitted ? "rgba(229,115,115,0.5)" : "rgba(196,181,253,0.2)"}`,
        borderRadius: 14,
        padding: "8px 14px 8px 8px",
        animation:
          isUrgent && !submitted ? "timerPulse 0.7s ease infinite" : "none",
        transition: "border-color 0.4s",
      }}
    >
      {/* Circular ring */}
      <div
        style={{
          position: "relative",
          width: size,
          height: size,
          flexShrink: 0,
        }}
      >
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          style={{ transform: "rotate(-90deg)" }}
        >
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke="rgba(255,255,255,0.08)"
            strokeWidth="3.5"
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke={ringColor}
            strokeWidth="3.5"
            strokeDasharray={`${dash} ${circ}`}
            strokeLinecap="round"
            style={{
              transition: "stroke-dasharray 1s linear, stroke 0.4s ease",
            }}
          />
        </svg>
        <span
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 12,
            fontWeight: 800,
            color: submitted
              ? "#c4b5fd"
              : isUrgent
                ? "#e57373"
                : isWarning
                  ? "#f6c23e"
                  : "#fff",
            fontVariantNumeric: "tabular-nums",
          }}
        >
          {submitted ? "✓" : display}
        </span>
      </div>
      {/* Label */}
      <div>
        <div
          style={{
            fontSize: 10,
            fontWeight: 700,
            letterSpacing: 1,
            textTransform: "uppercase",
            color: "rgba(196,181,253,0.6)",
            marginBottom: 1,
          }}
        >
          Time Left
        </div>
        <div
          style={{
            fontSize: 15,
            fontWeight: 800,
            fontVariantNumeric: "tabular-nums",
            color: submitted
              ? "#c4b5fd"
              : isUrgent
                ? "#e57373"
                : isWarning
                  ? "#f6c23e"
                  : "#e9d5ff",
          }}
        >
          {submitted ? "Done!" : display}
        </div>
      </div>
    </div>
  );
}

// ---------- Quiz Card ----------
function QuizCard({ q, index, userAnswer, onAnswer }) {
  const diff = DIFFICULTY_COLORS[q.difficulty] || DIFFICULTY_COLORS.Medium;
  const isAnswered = userAnswer !== undefined;
  return (
    <div
      style={{
        background: "#fff",
        borderRadius: 18,
        boxShadow: "0 4px 32px #a855f710, 0 1px 4px #0001",
        padding:
          "clamp(14px,4vw,26px) clamp(14px,4vw,30px) clamp(12px,3vw,22px)",
        marginBottom: 18,
        animation: `fadeSlideIn 0.4s ease ${Math.min(index * 0.05, 0.45)}s both`,
        border: "1.5px solid #f3e8ff",
      }}
    >
      {/* Header */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 10,
          marginBottom: 12,
        }}
      >
        <div
          style={{
            width: 30,
            height: 30,
            borderRadius: "50%",
            flexShrink: 0,
            background: "linear-gradient(135deg,#a855f7,#7c3aed)",
            color: "#fff",
            fontWeight: 800,
            fontSize: 14,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontFamily: "'Playfair Display',Georgia,serif",
          }}
        >
          {index + 1}
        </div>
        <span
          style={{
            fontSize: 10,
            fontWeight: 700,
            letterSpacing: 1.5,
            textTransform: "uppercase",
            background: diff.bg,
            color: diff.text,
            border: `1.5px solid ${diff.border}`,
            borderRadius: 20,
            padding: "2px 11px",
          }}
        >
          {q.difficulty}
        </span>
      </div>

      {/* Question */}
      <p
        style={{
          fontSize: "clamp(13.5px,2.2vw,16px)",
          fontWeight: 600,
          color: "#1e1b2e",
          margin: "0 0 14px",
          lineHeight: 1.55,
          fontFamily: "'Playfair Display',Georgia,serif",
        }}
      >
        {q.question}
      </p>

      {/* Options */}
      <div className="options-grid">
        {q.options.map((opt, oi) => {
          const label = OPTION_LABELS[oi];
          const isCorrect = label === q.correct_answer;
          const isSelected = userAnswer === label;
          let cls = "opt-btn idle",
            labelBg = "#a855f7",
            textColor = "#4c1d95";
          if (isAnswered) {
            if (isCorrect) {
              cls = "opt-btn correct";
              labelBg = "#6fcf97";
              textColor = "#1a6b3a";
            } else if (isSelected) {
              cls = "opt-btn wrong";
              labelBg = "#e57373";
              textColor = "#7a1a1a";
            } else {
              cls = "opt-btn faded";
              labelBg = "#ccc";
              textColor = "#aaa";
            }
          }
          return (
            <button
              key={label}
              className={cls}
              onClick={() => !isAnswered && onAnswer(label)}
            >
              <span
                style={{
                  width: 22,
                  height: 22,
                  borderRadius: "50%",
                  flexShrink: 0,
                  background: labelBg,
                  color: "#fff",
                  fontWeight: 800,
                  fontSize: 11,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  marginTop: 1,
                }}
              >
                {label}
              </span>
              <span
                style={{
                  fontSize: "clamp(12px,1.8vw,13.5px)",
                  fontWeight: 500,
                  color: textColor,
                  lineHeight: 1.4,
                }}
              >
                {opt}
              </span>
            </button>
          );
        })}
      </div>

      {/* Explanation */}
      {isAnswered && (
        <div
          style={{
            background: "#faf5ff",
            border: "1.5px solid #d8b4fe",
            borderRadius: 10,
            padding: "11px 15px",
            animation: "fadeSlideIn 0.3s ease",
            marginTop: 2,
          }}
        >
          <span
            style={{
              fontSize: 11,
              fontWeight: 700,
              color: "#7c3aed",
              marginRight: 6,
            }}
          >
            ✦ Explanation
          </span>
          <span
            style={{
              fontSize: "clamp(11.5px,1.8vw,13px)",
              color: "#4c1d95",
              lineHeight: 1.6,
            }}
          >
            {q.explanation}
          </span>
        </div>
      )}
    </div>
  );
}

// ---------- Score Badge ----------
function ScoreBadge({ score, total }) {
  const pct = Math.round((score / total) * 100);
  const [emoji, label] =
    pct === 100
      ? ["🏆", "Perfect Score!"]
      : pct >= 80
        ? ["🌟", "Excellent!"]
        : pct >= 60
          ? ["✨", "Good Job!"]
          : ["📚", "Keep Studying!"];
  return (
    <div
      style={{
        background: "linear-gradient(135deg,#7c3aed,#a855f7)",
        borderRadius: 18,
        padding: "clamp(14px,4vw,22px) clamp(18px,5vw,40px)",
        color: "#fff",
        textAlign: "center",
        marginBottom: 26,
        animation: "pop 0.4s ease",
        boxShadow: "0 8px 32px #a855f740",
      }}
    >
      <div style={{ fontSize: "clamp(28px,7vw,40px)", marginBottom: 4 }}>
        {emoji}
      </div>
      <div
        style={{
          fontSize: "clamp(22px,6vw,32px)",
          fontWeight: 900,
          fontFamily: "'Playfair Display',Georgia,serif",
        }}
      >
        {score} / {total}
      </div>
      <div
        style={{
          fontSize: "clamp(12px,2vw,14px)",
          opacity: 0.9,
          marginTop: 3,
          fontWeight: 600,
        }}
      >
        {label} · {pct}% correct
      </div>
    </div>
  );
}

// ---------- Main ----------
export default function QuizGenerator() {
  const [topic, setTopic] = useState("");
  const [quiz, setQuiz] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [answers, setAnswers] = useState({});
  const [submitted, setSubmitted] = useState(false);
  // Difficulty filter — all on by default; applied on next Generate, not mid-quiz
  const [activeDiffs, setActiveDiffs] = useState(new Set(ALL_DIFFICULTIES));

  const displayQuiz = quiz;
  const answeredCount = Object.keys(answers).length;
  const totalCount = displayQuiz ? displayQuiz.length : 0;
  const allAnswered = displayQuiz && answeredCount === totalCount;
  const score = displayQuiz
    ? displayQuiz.filter((q, i) => answers[i] === q.correct_answer).length
    : 0;

  const isGenDisabled = loading || !topic.trim();

  // Total time = sum of all question time limits
  const totalQuizTime = displayQuiz
    ? displayQuiz.reduce(
        (sum, q) => sum + (DIFFICULTY_TIME[q.difficulty] || 30),
        0,
      )
    : 0;

  function handleTimerExpire() {
    // Auto-submit when global timer runs out
    setSubmitted(true);
  }

  function toggleDiff(d) {
    setActiveDiffs((prev) => {
      const next = new Set(prev);
      if (next.has(d)) {
        if (next.size === 1) return prev; // keep at least one active
        next.delete(d);
      } else {
        next.add(d);
      }
      return next;
    });
    // filter applies on next Generate — no mid-quiz reset
  }

  async function generateQuiz() {
    if (isGenDisabled) return;
    setLoading(true);
    setError("");
    setQuiz(null);
    setAnswers({});
    setSubmitted(false);

    try {
      const res = await fetch("/api/generate-quiz", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topic,
          difficulties: [...activeDiffs],
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "API error");
      const parsed = data.quiz;
      if (!Array.isArray(parsed) || parsed.length === 0)
        throw new Error("Invalid data");
      setQuiz(parsed);
    } catch {
      setError("Failed to generate quiz. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  function reset() {
    setQuiz(null);
    setAnswers({});
    setSubmitted(false);
    setTopic("");
    setActiveDiffs(new Set(ALL_DIFFICULTIES));
  }

  return (
    <div
      style={{
        minHeight: "100vh",
        background:
          "linear-gradient(135deg,#1e1b2e 0%,#2d1b69 50%,#1a0a3d 100%)",
        padding: "clamp(20px,5vw,48px) clamp(12px,4vw,24px)",
        fontFamily: "'Segoe UI',system-ui,sans-serif",
        margin: 0,
        overflowX: "hidden",
        overflowY: quiz ? "auto" : "hidden",
      }}
    >
      <style>{globalStyles}</style>
      <div style={{ maxWidth: 700, margin: "0 auto" }}>
        {/* Header */}
        <div
          style={{ textAlign: "center", marginBottom: "clamp(20px,5vw,38px)" }}
        >
          <div
            style={{
              display: "inline-block",
              background:
                "linear-gradient(90deg,#c084fc,#a855f7,#7c3aed,#c084fc)",
              backgroundSize: "200% auto",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
              animation: "shimmer 3s linear infinite",
              fontSize: "clamp(26px,7vw,42px)",
              fontWeight: 900,
              letterSpacing: -1,
              fontFamily: "'Playfair Display',Georgia,serif",
              lineHeight: 1.15,
            }}
          >
            Quiz Generator
          </div>
          <p
            style={{
              color: "#c4b5fd",
              fontSize: "clamp(12px,2vw,15px)",
              marginTop: 8,
              opacity: 0.8,
            }}
          >
            Powered by Claude · 10 questions · 4 difficulty levels
          </p>
        </div>

        {/* Input card */}
        <div
          style={{
            background: "rgba(255,255,255,0.05)",
            backdropFilter: "blur(12px)",
            border: "1.5px solid rgba(196,181,253,0.2)",
            borderRadius: 20,
            padding: "clamp(14px,4vw,24px) clamp(14px,4vw,26px)",
            marginBottom: 24,
          }}
        >
          <label
            style={{
              display: "block",
              color: "#e9d5ff",
              fontSize: 12,
              fontWeight: 700,
              marginBottom: 10,
              letterSpacing: 1,
            }}
          >
            TOPIC
          </label>
          <div className="input-row" style={{ display: "flex", gap: 10 }}>
            <input
              className="quiz-input"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && generateQuiz()}
              placeholder="e.g. Ancient Rome, Quantum Physics, Jazz..."
            />
            <button
              className={`gen-btn ${isGenDisabled ? "disabled" : "active"}`}
              onClick={generateQuiz}
              disabled={isGenDisabled}
            >
              {loading ? "Generating…" : "Generate ✦"}
            </button>
          </div>

          {/* Difficulty filter */}
          <div style={{ marginTop: 14 }}>
            <div
              style={{
                fontSize: 11,
                fontWeight: 700,
                color: "rgba(196,181,253,0.6)",
                letterSpacing: 1,
                textTransform: "uppercase",
                marginBottom: 8,
              }}
            >
              Difficulty Filter
            </div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              {ALL_DIFFICULTIES.map((d) => {
                const c = DIFFICULTY_COLORS[d];
                const isOn = activeDiffs.has(d);
                return (
                  <button
                    key={d}
                    className={`diff-filter-btn ${isOn ? "" : "off"}`}
                    onClick={() => toggleDiff(d)}
                    style={
                      isOn
                        ? {
                            background: c.bg,
                            color: c.text,
                            borderColor: c.border,
                          }
                        : {}
                    }
                  >
                    {d}
                  </button>
                );
              })}
              <span
                style={{
                  fontSize: 11,
                  color: "rgba(196,181,253,0.4)",
                  alignSelf: "center",
                  marginLeft: 2,
                }}
              >
                (toggle to show/hide)
              </span>
            </div>
          </div>
        </div>

        {/* Error */}
        {error && (
          <div
            style={{
              background: "#fde8e8",
              color: "#7a1a1a",
              borderRadius: 12,
              padding: "12px 18px",
              marginBottom: 18,
              fontSize: 14,
            }}
          >
            ⚠ {error}
          </div>
        )}

        {/* Loading */}
        {loading && (
          <div style={{ textAlign: "center" }}>
            <div style={{ color: "#c4b5fd", fontSize: 14, marginBottom: 4 }}>
              Crafting your quiz…
            </div>
            <LoadingDots />
          </div>
        )}

        {/* Quiz */}
        {displayQuiz && !loading && (
          <div>
            {/* Progress bar + global timer row */}
            {!submitted && (
              <>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 12,
                    marginBottom: 16,
                    flexWrap: "wrap",
                  }}
                >
                  <div style={{ flex: 1, minWidth: 180 }}>
                    <ProgressBar answered={answeredCount} total={totalCount} />
                  </div>
                  <GlobalTimer
                    key={totalQuizTime}
                    totalSeconds={totalQuizTime}
                    onExpire={handleTimerExpire}
                    submitted={submitted}
                  />
                </div>
              </>
            )}

            {submitted && <ScoreBadge score={score} total={totalCount} />}

            {displayQuiz.map((q, i) => (
              <QuizCard
                key={`${q.question}-${i}`}
                q={q}
                index={i}
                userAnswer={answers[i]}
                onAnswer={(label) =>
                  !submitted && setAnswers((prev) => ({ ...prev, [i]: label }))
                }
              />
            ))}

            <div
              style={{
                display: "flex",
                gap: 12,
                marginTop: 6,
                marginBottom: 32,
              }}
            >
              {!submitted ? (
                <button
                  onClick={() => allAnswered && setSubmitted(true)}
                  disabled={!allAnswered}
                  style={{
                    flex: 1,
                    padding: "clamp(12px,3vw,15px)",
                    background: allAnswered
                      ? "linear-gradient(135deg,#a855f7,#7c3aed)"
                      : "rgba(168,85,247,0.2)",
                    border: "none",
                    borderRadius: 14,
                    color: "#fff",
                    fontSize: "clamp(13px,2vw,15px)",
                    fontWeight: 700,
                    cursor: allAnswered ? "pointer" : "not-allowed",
                    boxShadow: allAnswered ? "0 4px 20px #a855f750" : "none",
                    transition: "all 0.2s",
                  }}
                >
                  {allAnswered
                    ? "Submit Quiz ✦"
                    : `Answer all questions (${answeredCount} / ${totalCount})`}
                </button>
              ) : (
                <button
                  onClick={reset}
                  style={{
                    flex: 1,
                    padding: "clamp(12px,3vw,15px)",
                    background: "rgba(255,255,255,0.08)",
                    border: "1.5px solid rgba(196,181,253,0.3)",
                    borderRadius: 14,
                    color: "#e9d5ff",
                    fontSize: "clamp(13px,2vw,15px)",
                    fontWeight: 700,
                    cursor: "pointer",
                    transition: "all 0.2s",
                  }}
                >
                  ↺ New Quiz
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
