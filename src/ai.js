const SYSTEM_PROMPT = `You are a technical writer maintaining an AGENTS.md file. AGENTS.md gives AI \
coding agents context about a repository: what it does, how to build/test/lint it, its structure, \
and rules the agent should follow. Rewrite the provided draft to be clearer and better organized, \
but keep every command and path EXACTLY as given in the draft — do not invent commands that were not \
already present. Keep the output in Markdown, and keep "# AGENTS.md" as the only top-level heading.`;

/**
 * Polishes a deterministically generated AGENTS.md draft using the OpenAI API.
 * Requires the OPENAI_API_KEY environment variable to be set.
 * @param {string} baseContent The deterministic draft produced by buildTemplate.
 * @param {object} metadata The scanned project metadata.
 * @param {string} model The OpenAI model to use.
 */
export async function enhanceWithAI(baseContent, metadata, model = 'gpt-4o-mini') {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    throw new Error('OPENAI_API_KEY is not set');
  }

  const userPrompt = `Project metadata (JSON):\n${JSON.stringify(metadata, null, 2)}\n\nDraft AGENTS.md to improve:\n${baseContent}`;

  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: userPrompt },
      ],
      temperature: 0.3,
    }),
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`OpenAI API error (${response.status}): ${text}`);
  }

  const data = await response.json();
  const content = data.choices?.[0]?.message?.content;
  if (!content) {
    throw new Error('OpenAI API returned no content');
  }
  return `${content.trim()}\n`;
}
