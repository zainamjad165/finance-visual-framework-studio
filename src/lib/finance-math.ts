import type { FrameworkTemplate } from "./templates";

export function parseFinanceAmount(value: string) {
  const parsed = Number(value.replace(/[^\d.-]/g, ""));
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
}

export function formatMoney(value: number, currency: string) {
  const rounded = Math.round(value * 100) / 100;
  const number = rounded.toLocaleString("en-US", {
    minimumFractionDigits: Number.isInteger(rounded) ? 0 : 2,
    maximumFractionDigits: 2,
  });
  return /^[A-Z]{3}$/.test(currency) ? `${currency} ${number}` : `${currency}${number}`;
}

export function formatAnimatedValue(target: number, currency: string | undefined, suffix: string, progress: number) {
  const value = target * progress;
  if (currency) return formatMoney(value, currency);
  const decimals = Number.isInteger(target) ? 0 : 2;
  return `${Number(value.toFixed(decimals))}${suffix}`;
}

export function compoundProjection(monthlyContribution: number, annualRate: number, years: number) {
  const safeYears = Math.max(0, Math.min(80, Math.floor(years)));
  const monthlyRate = Math.max(0, annualRate) / 1200;
  const yearPoints = Array.from({ length: safeYears + 1 }, (_, year) => {
    const months = year * 12;
    const principal = monthlyContribution * months;
    const value = monthlyRate === 0 || months === 0
      ? principal
      : monthlyContribution * ((Math.pow(1 + monthlyRate, months) - 1) / monthlyRate);
    return { year, principal, value, interest: Math.max(0, value - principal) };
  });
  return yearPoints;
}

export function monthsToPayoff(balance: number, monthlyPayment: number, annualRate = 0) {
  if (balance <= 0) return 0;
  const monthlyRate = Math.max(0, annualRate) / 1200;
  if (monthlyPayment <= balance * monthlyRate) return null;

  let remaining = balance;
  for (let month = 1; month <= 1200; month += 1) {
    remaining = Math.max(0, remaining * (1 + monthlyRate) - monthlyPayment);
    if (remaining === 0) return month;
  }
  return null;
}

export function updateMathValues(template: FrameworkTemplate): FrameworkTemplate {
  const updated = { ...template, labels: [...template.labels], values: [...template.values] };
  if (template.id === "emergency") {
    const monthlyExpenses = parseFinanceAmount(template.baseAmount ?? "");
    if (monthlyExpenses > 0) {
      updated.values = [1000, monthlyExpenses, monthlyExpenses * 3, monthlyExpenses * 4, monthlyExpenses * 6, monthlyExpenses * 12]
        .map((value) => formatMoney(value, "$"));
    }
  }
  return updated;
}
