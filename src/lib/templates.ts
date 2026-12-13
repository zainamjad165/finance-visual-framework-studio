export type TemplateId = "budget" | "emergency" | "debt" | "compound" | "paycheck" | "net-worth";
export type DiagramRatio = "landscape" | "portrait" | "carousel";

export type FrameworkTemplate = {
  id: TemplateId;
  title: string;
  subtitle: string;
  category: string;
  description: string;
  labels: string[];
  values: string[];
  baseAmount?: string;
  monthlyPayment?: string;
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
    baseAmount: "$4,000",
    monthlyPayment: "$400",
  },
  {
    id: "debt",
    title: "Snowball or avalanche?",
    subtitle: "Two popular ways to make a debt payoff plan.",
    category: "DEBT",
    description: "Compare two common payoff strategies side by side.",
    labels: ["Snowball", "Avalanche"],
    values: ["$2,400", "19.9%"],
    baseAmount: "$10,000",
    monthlyPayment: "$500",
  },
  {
    id: "compound",
    title: "Time is your superpower",
    subtitle: "A monthly habit can grow with time.",
    category: "INVESTING",
    description: "Explore a monthly contribution and illustrative growth.",
    labels: ["Monthly contribution", "Annual return", "Time invested"],
    values: ["$250", "8%", "20 years"],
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
    "Imagine contributing $250 every month and earning an illustrative 8% annual return. After 20 years, the account could grow significantly through compounding. The total depends on the return actually earned, which is never guaranteed.",
  longform:
    "What would you do with your next paycheck if every dollar already had a job? A simple plan can make the month feel less stressful without asking you to be perfect.\n\nStart with your take-home pay. If you bring home $5,000, a 50/30/20 split sets aside $2,500 for needs, $1,500 for wants, and $1,000 for savings or debt. Treat those percentages as a starting point, not a rule you have to force onto your life.\n\nBefore investing, build a small emergency cushion. If your monthly expenses are $4,000, one month of essentials is a useful first milestone. Over time, many people aim for three to six months of expenses, adjusted for their situation. Saving $400 each month gets you to a six-month cushion in about 60 months, before interest.\n\nOnce your budget is stable, consistency can matter more than trying to time the market. For illustration, investing $250 a month for 20 years at an assumed 8% annual return could grow through compounding. That example is not a forecast—returns vary, and investments can lose value.\n\nThe takeaway: choose one realistic next step, automate it if you can, and revisit your plan when life changes. Small decisions repeated over time can make your financial picture easier to understand.",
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
