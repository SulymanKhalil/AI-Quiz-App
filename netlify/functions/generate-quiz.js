export const handler = async (event) => {
  if (event.httpMethod !== "POST") {
    return { statusCode: 405, body: "Method Not Allowed" };
  }

  try {
    const { topic, difficulties } = JSON.parse(event.body);

    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": process.env.ANTHROPIC_API_KEY,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: "claude-sonnet-4-20250514",
        max_tokens: 2500,
        messages: [{
          role: "user",
          content: `Generate a quiz with exactly 10 questions about: "${topic}".
Only use these difficulty levels: ${difficulties.join(", ")}.
Spread the 10 questions as evenly as possible across the selected difficulties.
Return ONLY a valid JSON array (no markdown, no preamble, no code fences) like:
[
  {
    "question": "...",
    "options": ["...", "...", "...", "..."],
    "correct_answer": "A",
    "difficulty": "Easy",
    "explanation": "..."
  }
]
Rules:
- correct_answer must be "A", "B", "C", or "D" matching index in options
- difficulty must be one of the selected levels only: ${difficulties.join(", ")}
- options must have exactly 4 items
- explanation: 1-2 clear sentences
- Return ONLY the raw JSON array, nothing else`
        }]
      }),
    });

    if (!response.ok) {
      const err = await response.text();
      console.error("Anthropic error:", err);
      return { statusCode: 500, body: JSON.stringify({ error: "Anthropic API failed", details: err }) };
    }

    const data = await response.json();
    const raw = data.content?.map(b => b.text || "").join("") || "";
    const clean = raw.replace(/```json|```/g, "").trim();
    const quiz = JSON.parse(clean);

    return {
      statusCode: 200,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ quiz }),
    };

  } catch (err) {
    console.error("Function error:", err.message);
    return {
      statusCode: 500,
      body: JSON.stringify({ error: err.message }),
    };
  }
};