export type TemplateId = "budget" | "emergency" | "debt" | "compound" | "paycheck" | "net-worth";
export type DiagramRatio = "landscape" | "portrait";

export type FrameworkTemplate = {
  id: TemplateId;
  title: string;
  subtitle: string;
  category: string;
  description: string;
  labels: string[];
  values: string[];
  baseAmount?: string;
};

export const templates: FrameworkTemplate[] = [
  {
    id: "budget",
    title: "The 50 / 30 / 20 Budget",
    subtitle: "A simple starting point for every paycheck.",
    category: "BUDGETING",
    description: "A balanced way to divide your take-home pay.",
    labels: ["Needs", "Wants", "Savings & debt"],
    values: ["50%", "30%", "20%"],
    baseAmount: "$5,000",
  },
  {
    id: "emergency",
    title: "Build your safety net",
    subtitle: "Small steps today. More breathing room tomorrow.",
    category: "SAVING",
    description: "A six-step path to a more confident emergency fund.",
    labels: ["Starter cushion", "One month", "Three months", "Halfway there", "Six months", "Keep growing"],
    values: ["$1,000", "$4,000", "$12,000", "$16,000", "$24,000", "$30,000"],
  },
  {
    id: "debt",
    title: "Snowball or avalanche?",
    subtitle: "Two popular ways to make a debt payoff plan.",
    category: "DEBT",
    description: "Compare two common payoff strategies side by side.",
    labels: ["Snowball", "Avalanche"],
    values: ["$2,400", "19.9%"],
  },
  {
    id: "compound",
    title: "Time is your superpower",
    subtitle: "What steady investing can look like over time.",
    category: "INVESTING",
    description: "See how regular growth can build on itself.",
    labels: ["Starting amount", "Annual return", "Time invested"],
    values: ["$10,000", "8%", "20 years"],
  },
  {
    id: "paycheck",
    title: "Give every dollar a job",
    subtitle: "A sample plan for your monthly take-home pay.",
    category: "PAYCHECK PLAN",
    description: "A sample flow from payday to the things that matter.",
    labels: ["Essentials", "Savings", "Debt payoff", "Flex money"],
    values: ["50%", "20%", "20%", "10%"],
    baseAmount: "$5,000",
  },
  {
    id: "net-worth",
    title: "Your net worth, in milestones",
    subtitle: "Progress is built one season at a time.",
    category: "MONEY MILESTONES",
    description: "A visual way to celebrate each step of your journey.",
    labels: ["First $1k", "Debt-free", "$50k", "$100k"],
    values: ["$1,000", "$0", "$50,000", "$100,000"],
  },
];

export const sampleScripts = {
  budget:
    "If you bring home $5,000 each month, try the 50/30/20 budget. Put 50% or $2,500 toward needs, 30% or $1,500 toward wants, and 20% or $1,000 toward savings and debt. Adjust the percentages to fit your real life.",
  emergency:
    "Start your emergency fund with a $1,000 starter cushion. Then build toward one month of expenses, around $4,000, three months at $12,000, and eventually six months or $24,000. Even small automatic transfers count.",
  compound:
    "Imagine investing $10,000 and earning an average 8% annual return. After 10 years it could grow to around $21,600; after 20 years, around $46,600. Returns vary and are never guaranteed, but time can make a difference.",
} as const;

export function getTemplate(id: TemplateId): FrameworkTemplate {
  const template = templates.find((item) => item.id === id);
  if (!template) throw new Error(`Unknown finance template: ${id}`);
  return { ...template, labels: [...template.labels], values: [...template.values] };
}

export function getTemplateId(value: unknown): TemplateId | null {
  if (typeof value !== "string") return null;
  return templates.some((template) => template.id === value) ? (value as TemplateId) : null;
}
