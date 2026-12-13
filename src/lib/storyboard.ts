import { getTemplate, type FrameworkTemplate, type TemplateId } from "./templates";

export type SceneKind = "hook" | "framework" | "takeaway";

export type StoryboardScene = {
  id: string;
  label: string;
  kind: SceneKind;
  template: FrameworkTemplate;
};

function sentencesFromScript(script: string) {
  return script
    .split(/\n\s*\n/)
    .flatMap((paragraph) => paragraph.trim().split(/(?<=[!?])\s+|(?<=\.)\s+(?=[A-Z“"'$])/u))
    .map((sentence) => sentence.trim())
    .filter(Boolean);
}

function classify(text: string): TemplateId {
  const normalized = text.toLowerCase();
  if (/(emergency|rainy day|safety net|months of expenses|monthly expenses)/.test(normalized)) return "emergency";
  if (/(compound|invest|interest|portfolio|return|contribut)/.test(normalized)) return "compound";
  if (/(budget|50\s*\/\s*30\s*\/\s*20|needs|wants|take.home|paycheck)/.test(normalized)) return "budget";
  if (/(snowball|avalanche|debt|credit card|payoff)/.test(normalized)) return "debt";
  if (/(net worth|assets|liabilities|milestone)/.test(normalized)) return "net-worth";
  return "paycheck";
}

function extractAmounts(text: string) {
  return [...text.matchAll(/(?:[$€£]\s*)(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?/g)]
    .map((match) => match[0].replace(/\s/g, ""));
}

function sentencePreview(text: string, maximum = 100) {
  const clean = text.replace(/\s+/g, " ").trim();
  return clean.length <= maximum ? clean : `${clean.slice(0, maximum - 1).trimEnd()}…`;
}

function createFrameworkTemplate(text: string): FrameworkTemplate {
  const id = classify(text);
  const template = getTemplate(id);
  const amounts = extractAmounts(text);
  const percentages = [...text.matchAll(/(\d+(?:\.\d+)?)\s*%/g)].map((match) => `${match[1]}%`);
  const headline: Record<TemplateId, string> = {
    budget: "Build a budget that fits",
    emergency: "Grow your safety net",
    debt: "Choose a debt payoff path",
    compound: "See what time can build",
    paycheck: "Give every dollar a job",
    "net-worth": "Mark your money milestones",
  };
  template.title = headline[id];
  template.subtitle = sentencePreview(text);

  if (id === "budget" && percentages.length >= 3) {
    template.values = percentages.slice(0, 3);
  } else if (id === "paycheck" && percentages.length > 0) {
    template.values = template.values.map((value, index) => percentages[index] ?? value);
  } else if (id === "emergency" && amounts.length > 0) {
    const expenseMatch = text.match(/monthly expenses?(?: are|:)?\s*((?:[$€£]\s*)?(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?)/i);
    if (expenseMatch?.[1]) template.baseAmount = expenseMatch[1];
    const savingMatch = text.match(/(?:save|saving|contribut(?:e|ing))\s*((?:[$€£]\s*)?(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?)/i);
    if (savingMatch?.[1]) template.monthlyPayment = savingMatch[1];
    template.values[0] = amounts[0];
  } else if (id === "compound") {
    const monthlyAmount = text.match(/((?:[$€£]\s*)?(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?)\s*(?:a month|per month|each month|monthly)/i);
    if (monthlyAmount?.[1]) template.values[0] = monthlyAmount[1];
    else if (amounts[0]) template.values[0] = amounts[0];
    if (percentages[0]) template.values[1] = percentages[0];
    const years = [...text.matchAll(/(\d+)\s*(?:years?|yrs?)\b/gi)];
    if (years.length) template.values[2] = `${years[years.length - 1][1]} years`;
  } else if (id === "debt" && amounts.length > 0) {
    template.baseAmount = amounts[0];
    if (percentages[0]) template.values[1] = percentages[0];
  } else if (id === "net-worth" && amounts.length > 0) {
    template.values = template.values.map((value, index) => amounts[index] ?? value);
  }

  if ((id === "budget" || id === "paycheck") && amounts[0]) template.baseAmount = amounts[0];
  return template;
}

function splitIntoGroups(sentences: string[], count: number) {
  const groups: string[] = [];
  for (let index = 0; index < count; index += 1) {
    const start = Math.floor(index * sentences.length / count);
    const end = Math.floor((index + 1) * sentences.length / count);
    groups.push(sentences.slice(start, end).join(" "));
  }
  return groups;
}

export function createStoryboard(script: string): StoryboardScene[] {
  const sentences = sentencesFromScript(script);
  if (!sentences.length) throw new Error("Add a script before generating a storyboard.");

  const hookText = sentences[0];
  const takeawayText = sentences.length > 1 ? sentences[sentences.length - 1] : sentences[0];
  const bodySentences = sentences.slice(1, -1);
  const bodyCount = Math.max(2, Math.min(6, Math.ceil(Math.max(bodySentences.length, 1) / 2)));
  let bodyGroups = splitIntoGroups(bodySentences, bodyCount).filter(Boolean);
  if (bodyGroups.length < 2) {
    bodyGroups = [
      bodyGroups[0] ?? hookText,
      bodySentences.length ? bodyGroups[0] ?? hookText : "Choose one realistic next step and review it as life changes.",
    ];
  }
  const sceneSpecs: { kind: SceneKind; label: string; text: string }[] = [
    { kind: "hook", label: "Hook", text: hookText },
    ...bodyGroups.map((text, index) => {
      const template = createFrameworkTemplate(text);
      return { kind: "framework" as const, label: `${template.category} ${index + 1}`, text };
    }),
    { kind: "takeaway", label: "Key takeaway", text: takeawayText },
  ];

  return sceneSpecs.slice(0, 8).map((scene, index) => {
    const template = createFrameworkTemplate(scene.text);
    if (scene.kind !== "framework") {
      template.title = sentencePreview(scene.text, 58);
      template.subtitle = scene.kind === "hook"
        ? "A strong opening gives the idea a clear reason to keep watching."
        : "One clear next step is easier to remember and act on.";
    }
    return {
      id: `scene-${Date.now()}-${index}-${Math.random().toString(36).slice(2, 7)}`,
      label: scene.label,
      kind: scene.kind,
      template,
    };
  });
}
