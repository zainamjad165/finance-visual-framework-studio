import { getTemplate, type FrameworkTemplate, type TemplateId } from "./templates";

export type ParseResult = {
  template: FrameworkTemplate;
  source: "mock" | "live";
};

export async function parseFinanceScript(script: string): Promise<ParseResult> {
  const apiKey = process.env.AI_API_KEY;
  if (!apiKey) return { template: parseWithRules(script), source: "mock" };

  const baseUrl = process.env.AI_BASE_URL ?? "https://api.openai.com/v1";
  const model = process.env.AI_MODEL ?? "gpt-4o-mini";
  const response = await fetch(`${baseUrl.replace(/\/$/, "")}/chat/completions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      temperature: 0.2,
      messages: [
        {
          role: "system",
          content:
            "Convert a personal-finance creator script into one visual framework. Return JSON with templateId (one of budget, emergency, debt, compound, paycheck, net-worth), title (max 60 chars), subtitle (max 100 chars), labels (2 to 6 short strings), values (same count, short strings), and optionally baseAmount (the script's take-home/paycheck amount). For compound growth, values should represent monthly contribution, annual return percentage, and years. Extract supplied figures faithfully. Never invent guaranteed investment returns, financial advice, or unsupported numbers. Use only a sample/template figure when the script provides no figure for that field.",
        },
        { role: "user", content: script },
      ],
      response_format: { type: "json_object" },
    }),
  });

  if (!response.ok) {
    throw new Error(`AI provider returned ${response.status}. Check your AI settings and try again.`);
  }
  const payload: unknown = await response.json();
  const content = getMessageContent(payload);
  const parsed: unknown = JSON.parse(content);
  const template = validateFramework(parsed);
  return { template, source: "live" };
}

function parseWithRules(script: string): FrameworkTemplate {
  const normalized = script.toLowerCase();
  let id: TemplateId = "budget";
  if (/(emergency|rainy day|safety net|months of expenses)/.test(normalized)) id = "emergency";
  else if (/(budget|50\s*\/\s*30\s*\/\s*20)/.test(normalized)) id = "budget";
  else if (/(snowball|avalanche|debt|credit card|payoff)/.test(normalized)) id = "debt";
  else if (/(net worth|assets|liabilities|milestone)/.test(normalized)) id = "net-worth";
  else if (/(compound|invest|interest|portfolio|return)/.test(normalized)) id = "compound";
  else if (/(paycheck|payday|take-home|take home|every dollar)/.test(normalized)) id = "paycheck";

  const template = getTemplate(id);
  const percentages = [...script.matchAll(/(\d+(?:\.\d+)?)\s*%/g)].map((match) => `${match[1]}%`);
  const amounts = [...script.matchAll(/(?:[$€£]\s*)(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?/g)]
    .map((match) => match[0].replace(/\s/g, ""));

  if (id === "budget" && percentages.length >= 3) {
    template.values = percentages.slice(0, 3);
  } else if (id === "paycheck" && percentages.length >= 2) {
    template.values = Array.from({ length: 4 }, (_, index) => percentages[index] ?? template.values[index]);
  } else if (id === "emergency" && amounts.length > 0) {
    const milestoneIndexes = [0, 1, 2, 4, 5, 3];
    amounts.slice(0, milestoneIndexes.length).forEach((amount, index) => {
      template.values[milestoneIndexes[index]] = amount;
    });
  } else if (id === "compound") {
    if (amounts[0]) template.values[0] = amounts[0];
    if (percentages[0]) template.values[1] = percentages[0];
    const years = [...script.matchAll(/(\d+)\s*(?:years?|yrs?)\b/gi)];
    const finalHorizon = years[years.length - 1];
    if (finalHorizon) template.values[2] = `${finalHorizon[1]} years`;
  } else if (id === "debt" && percentages.length > 0) {
    template.values[1] = percentages[0];
  } else if (id === "net-worth" && amounts.length > 0) {
    template.values = template.values.map((value, index) => amounts[index] ?? value);
  }

  if ((id === "budget" || id === "paycheck") && amounts[0]) {
    template.baseAmount = amounts[0];
  }

  const firstSentence = script.trim().split(/(?<=[.!?])\s+/)[0];
  if (firstSentence) template.subtitle = firstSentence.slice(0, 100);
  return template;
}

function validateFramework(value: unknown): FrameworkTemplate {
  if (typeof value !== "object" || value === null || !("templateId" in value)) {
    throw new Error("The AI provider returned an invalid finance framework.");
  }
  const record = value as Record<string, unknown>;
  const ids: TemplateId[] = ["budget", "emergency", "debt", "compound", "paycheck", "net-worth"];
  const id = typeof record.templateId === "string" && ids.includes(record.templateId as TemplateId)
    ? (record.templateId as TemplateId)
    : null;
  const labels = record.labels;
  const values = record.values;
  if (
    !id ||
    typeof record.title !== "string" ||
    typeof record.subtitle !== "string" ||
    !Array.isArray(labels) ||
    !Array.isArray(values) ||
    labels.length < 2 ||
    labels.length > 6 ||
    labels.length !== values.length ||
    !labels.every((item) => typeof item === "string") ||
    !values.every((item) => typeof item === "string")
  ) {
    throw new Error("The AI provider returned an invalid finance framework.");
  }

  const template = getTemplate(id);
  return {
    ...template,
    title: record.title.slice(0, 60),
    subtitle: record.subtitle.slice(0, 100),
    labels: labels.map((item) => item.slice(0, 34)),
    values: values.map((item) => item.slice(0, 24)),
    baseAmount: typeof record.baseAmount === "string" ? record.baseAmount.slice(0, 24) : template.baseAmount,
  };
}

function getMessageContent(payload: unknown): string {
  if (
    typeof payload === "object" &&
    payload !== null &&
    "choices" in payload &&
    Array.isArray(payload.choices) &&
    payload.choices.length > 0
  ) {
    const choice: unknown = payload.choices[0];
    if (
      typeof choice === "object" &&
      choice !== null &&
      "message" in choice &&
      typeof choice.message === "object" &&
      choice.message !== null &&
      "content" in choice.message &&
      typeof choice.message.content === "string"
    ) {
      return choice.message.content;
    }
  }
  throw new Error("The AI provider returned an unexpected response.");
}
