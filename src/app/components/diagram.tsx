"use client";

import type { ReactNode, Ref } from "react";
import type { DiagramRatio, FrameworkTemplate } from "@/lib/templates";
import type { FontPairing } from "@/lib/brand";
import type { SceneKind } from "@/lib/storyboard";
import { formatAnimatedValue, monthsToPayoff, parseFinanceAmount } from "@/lib/finance-math";

type Props = {
  template: FrameworkTemplate;
  accent: string;
  paper: string;
  currency: string;
  ratio: DiagramRatio;
  primary: string;
  secondary: string;
  font: FontPairing;
  watermark: string;
  showWatermark: boolean;
  sceneKind?: SceneKind;
  animationProgress?: number;
  isAnimating?: boolean;
  svgRef: Ref<SVGSVGElement>;
};

function SvgText({
  x,
  y,
  children,
  size = 18,
  fill = "#26362f",
  weight = 400,
  anchor = "start",
  letterSpacing,
  countTo,
  countCurrency,
  countSuffix = "",
  progress = 1,
}: {
  x: number;
  y: number;
  children: ReactNode;
  size?: number;
  fill?: string;
  weight?: number;
  anchor?: "start" | "middle" | "end";
  letterSpacing?: number;
  countTo?: number;
  countCurrency?: string;
  countSuffix?: string;
  progress?: number;
}) {
  const animatedValue = countTo === undefined
    ? children
    : formatAnimatedValue(countTo, countCurrency, countSuffix, progress);
  return (
    <text
      x={x}
      y={y}
      fill={fill}
      fontSize={size}
      fontWeight={weight}
      textAnchor={anchor}
      dominantBaseline="middle"
      letterSpacing={letterSpacing}
      data-count-to={countTo}
      data-count-currency={countCurrency}
      data-count-suffix={countSuffix || undefined}
    >
      {animatedValue}
    </text>
  );
}

function safeNumber(value: string) {
  const parsed = Number(value.replace(/[^0-9.]/g, ""));
  return Number.isFinite(parsed) ? parsed : 0;
}

function money(value: number, currency: string) {
  const rounded = Math.round(value * 100) / 100;
  const formatted = rounded.toLocaleString("en-US", {
    minimumFractionDigits: Number.isInteger(rounded) ? 0 : 2,
    maximumFractionDigits: 2,
  });
  return /^[A-Z]{3}$/.test(currency) ? `${currency} ${formatted}` : `${currency}${formatted}`;
}

function displayValue(value: string, currency: string) {
  return value.replace(/^(?:[$€£¥]|PKR|INR|AED|CAD)(?=\s*[\d.,])/i, currencyLabel(currency));
}

function currencyLabel(currency: string) {
  return /^[A-Z]{3}$/.test(currency) ? `${currency} ` : currency;
}

function displayLabel(value: string, currency: string) {
  return value.replace(
    /(^|[^A-Za-z0-9])(?:[$€£¥]|PKR|INR|AED|CAD)\s*(?=[\d.,])/gi,
    (_match, prefix: string) => `${prefix}${currencyLabel(currency)}`,
  );
}

function countProps(value: string, currency: string) {
  return value.includes("%")
    ? { countTo: safeNumber(value), countSuffix: "%" }
    : { countTo: safeNumber(value), countCurrency: currency };
}

function mixColor(hex: string, tint: string, amount: number) {
  const normalize = (color: string) => color.match(/^#[\da-f]{6}$/i) ? color : "#42785f";
  const from = normalize(hex).slice(1);
  const to = normalize(tint).slice(1);
  const channels = [0, 2, 4].map((index) => {
    const a = parseInt(from.slice(index, index + 2), 16);
    const b = parseInt(to.slice(index, index + 2), 16);
    return Math.round(a + (b - a) * amount).toString(16).padStart(2, "0");
  });
  return `#${channels.join("")}`;
}

function textSize(value: string, max: number, width: number) {
  return Math.min(max, Math.max(12, width / (value.length * 0.58)));
}

function titleLines(title: string, maxLength: number) {
  if (title.length <= maxLength) return [title];
  const words = title.split(/\s+/);
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (next.length > maxLength && line) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  return lines.slice(0, 2);
}

function compoundValue(monthlyContribution: number, rate: number, months: number) {
  const monthlyRate = Math.max(0, rate) / 1200;
  return monthlyRate === 0
    ? monthlyContribution * months
    : monthlyContribution * ((Math.pow(1 + monthlyRate, months) - 1) / monthlyRate);
}

function growthPath(monthlyContribution: number, rate: number, years: number, x: number, y: number, width: number, height: number) {
  const safeYears = Math.max(1, Math.min(80, Math.floor(years)));
  const values = Array.from({ length: safeYears + 1 }, (_, year) =>
    compoundValue(monthlyContribution, rate, year * 12),
  );
  const max = Math.max(...values, 1);
  return values.map((value, index) => {
    const pointX = x + index / (values.length - 1) * width;
    const pointY = y + height - value / max * height;
    return `${index === 0 ? "M" : "L"} ${pointX.toFixed(1)} ${pointY.toFixed(1)}`;
  }).join(" ");
}

export function FinanceDiagram({
  template,
  accent,
  paper,
  currency,
  ratio,
  primary,
  secondary,
  font,
  watermark,
  showWatermark,
  sceneKind = "framework",
  animationProgress = 1,
  isAnimating = false,
  svgRef,
}: Props) {
  const isPortrait = ratio === "portrait";
  const isCarousel = ratio === "carousel";
  const isStacked = isPortrait || isCarousel;
  const width = isCarousel ? 640 : isPortrait ? 480 : 1200;
  const height = isCarousel ? 800 : isPortrait ? 854 : 675;
  const ink = primary;
  const muted = secondary;
  const pale = mixColor(accent, paper, 0.88);
  const warm = mixColor(accent, "#dfa75b", 0.5);
  const blue = mixColor(accent, "#85a7b5", 0.55);
  const compoundContribution = safeNumber(template.values[0] ?? "250");
  const compoundRate = safeNumber(template.values[1] ?? "8");
  const compoundYears = safeNumber(template.values[2] ?? "20");
  const takeHome = safeNumber(template.baseAmount ?? "$5,000");
  const monthlyExpenses = parseFinanceAmount(template.baseAmount ?? "$4,000");
  const monthlySaving = parseFinanceAmount(template.monthlyPayment ?? "$400");
  const emergencyMonths = monthlyExpenses > 0 && monthlySaving > 0
    ? Math.ceil((monthlyExpenses * 6) / monthlySaving)
    : null;
  const debtBalance = parseFinanceAmount(template.baseAmount ?? "$10,000");
  const debtPayment = parseFinanceAmount(template.monthlyPayment ?? "$500");
  const debtMonths = monthsToPayoff(debtBalance, debtPayment, safeNumber(template.values[1] ?? "0"));
  const compoundFutureValue = compoundValue(compoundContribution, compoundRate, Math.floor(compoundYears * 12));
  const compoundPrincipal = compoundContribution * Math.floor(compoundYears * 12);
  const compoundInterest = Math.max(0, compoundFutureValue - compoundPrincipal);
  const graphPath = growthPath(compoundContribution, compoundRate, compoundYears, 110, 550, 630, 195);
  const lines = titleLines(template.title, isPortrait ? 36 : 100);
  const accentText = mixColor(accent, primary, 0.34);
  const fontFamily = font === "editorial-serif"
    ? 'Georgia, "Times New Roman", serif'
    : font === "tabular-mono"
      ? '"Courier New", monospace'
      : "Arial, Helvetica, sans-serif";
  const displayLabels = template.labels.map((label) => displayLabel(label, currency));

  function renderHeader() {
    const top = isStacked ? 53 : 64;
    const left = isPortrait ? 48 : isCarousel ? 62 : 75;
    const titleY = isStacked ? 144 : 154;
    const titleSize = isPortrait ? 25 : isCarousel ? 34 : lines.length > 1 ? 36 : 43;
    const titleLineHeight = isPortrait ? 34 : 43;
    const subtitleY = titleY + titleLineHeight * lines.length + (isStacked ? 8 : 10);
    const logoX = isPortrait ? 52 : isCarousel ? 66 : 76;
    const logoTextX = isPortrait ? 75 : isCarousel ? 89 : 99;
    const badgeX = isPortrait ? 342 : isCarousel ? 500 : 1010;
    const badgeWidth = isPortrait ? 88 : isCarousel ? 92 : 114;
    return (
      <>
        <circle cx={logoX} cy={top} r={13} fill={accent} />
        <path d={`M ${logoX - 6} ${top + 1} q 6 -12 13 -7 q -5 1 -8 10`} fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
        <SvgText x={logoTextX} y={top} size={11} fill={muted} weight={700} letterSpacing={1.4}>MONEY, MADE VISUAL</SvgText>
        <rect x={badgeX} y={top - 14} width={badgeWidth} height={27} rx={13.5} fill={pale} />
        <SvgText x={badgeX + badgeWidth / 2} y={top} size={isCarousel ? 8 : 9} fill={accentText} weight={700} anchor="middle" letterSpacing={0.8}>{template.category}</SvgText>
        {lines.map((line, index) => (
          <SvgText key={`${index}-${line}`} x={left} y={titleY + index * (isPortrait ? 34 : 43)} size={textSize(line, titleSize, width - (isPortrait ? 86 : isCarousel ? 124 : 150))} weight={700}>
            {line}
          </SvgText>
        ))}
        <SvgText x={isPortrait ? 50 : isCarousel ? 64 : 77} y={subtitleY} size={isPortrait ? 11 : isCarousel ? 12 : 15} fill={muted}>
          {template.subtitle.slice(0, isPortrait ? 58 : isCarousel ? 78 : 104)}
        </SvgText>
      </>
    );
  }

  function renderLandscapeBody() {
    if (template.id === "budget") {
      const percentages = template.values.map(safeNumber);
      const total = percentages.reduce((sum, item) => sum + item, 0) || 100;
      const colors = [accent, warm, blue];
      let x = 75;
      return (
        <>
          <SvgText x={77} y={247} size={10} fill={muted} weight={700} letterSpacing={1}>A SIMPLE STARTING POINT</SvgText>
          {template.values.slice(0, 3).map((value, index) => {
            const segmentWidth = Math.max(0, 1050 * (percentages[index] ?? 0) / total);
            const visibleWidth = Math.max(0, segmentWidth - 5);
            const start = x;
            x += segmentWidth;
            return (
              <g key={index}>
                <rect x={start} y={275} width={visibleWidth} height={112} rx={12} fill={colors[index]} data-animated="bar" data-full-width={visibleWidth} />
                <SvgText x={start + segmentWidth / 2 - 2} y={319} size={33} fill="#fff" weight={700} anchor="middle" {...countProps(value, currency)} progress={animationProgress}>{value}</SvgText>
                <SvgText x={start + segmentWidth / 2 - 2} y={359} size={13} fill="#ffffffdf" anchor="middle">{displayLabels[index] ?? "Category"}</SvgText>
              </g>
            );
          })}
          {displayLabels.slice(0, 3).map((label, index) => {
            const percent = percentages[index] ?? 0;
            const monthlyAmount = takeHome * percent / 100;
            const xCard = 75 + index * 352;
            return (
              <g key={label}>
                <rect x={xCard} y={425} width={330} height={115} rx={12} fill={pale} />
                <SvgText x={xCard + 22} y={454} size={11} fill={muted} weight={700}>{label.toUpperCase()}</SvgText>
                <SvgText x={xCard + 22} y={495} size={25} fill={ink} weight={700} countTo={monthlyAmount} countCurrency={currency} progress={animationProgress}>{money(monthlyAmount, currency)}</SvgText>
                <SvgText x={xCard + 22} y={520} size={10} fill={muted}>on a {money(takeHome, currency)} take-home</SvgText>
              </g>
            );
          })}
        </>
      );
    }
    if (template.id === "emergency") {
      return (
        <>
          <SvgText x={77} y={247} size={10} fill={muted} weight={700} letterSpacing={1}>A SIX-STEP SAVINGS LADDER</SvgText>
          {displayLabels.slice(0, 6).map((label, index) => {
            const x = 75 + index * 177;
            return (
              <g key={`${label}-${index}`}>
                <rect x={x} y={284} width={160} height={185} rx={12} fill={index === 5 ? pale : "#fff"} stroke={index === 5 ? accent : "#e9eeea"} strokeWidth={index === 5 ? 2 : 1} />
                <circle cx={x + 25} cy={315} r={12} fill={index === 5 ? accent : pale} />
                <SvgText x={x + 25} y={315} size={10} fill={index === 5 ? "#fff" : accentText} weight={700} anchor="middle">{String(index + 1).padStart(2, "0")}</SvgText>
                <SvgText x={x + 16} y={355} size={textSize(label, 12, 127)} fill={muted} weight={600}>{label}</SvgText>
                <SvgText x={x + 16} y={399} size={textSize(template.values[index] ?? "", 24, 127)} fill={ink} weight={700} {...countProps(template.values[index] ?? "0", currency)} progress={animationProgress}>{displayValue(template.values[index] ?? "", currency)}</SvgText>
                <rect x={x + 16} y={436} width={128} height={5} rx={3} fill="#edf0ed" />
                <rect x={x + 16} y={436} width={128 * (index + 1) / 6} height={5} rx={3} fill={accent} data-animated="bar" data-full-width={128 * (index + 1) / 6} />
              </g>
            );
          })}
          <rect x={75} y={505} width={1050} height={57} rx={10} fill={pale} />
          <SvgText x={100} y={526} size={11} fill={accentText} weight={600}>Monthly expenses: {money(safeNumber(template.baseAmount ?? "$4,000"), currency)} · Monthly savings: {money(safeNumber(template.monthlyPayment ?? "$400"), currency)}</SvgText>
          <SvgText x={100} y={547} size={10} fill={muted}>{emergencyMonths === null ? "Enter monthly expenses and savings to estimate time to goal." : `At this pace, a six-month fund takes about ${emergencyMonths} months before interest.`}</SvgText>
        </>
      );
    }
    if (template.id === "debt") {
      const cards = [
        { x: 75, label: displayLabels[0] ?? "Snowball", caption: "PAY THE SMALLEST BALANCE FIRST", color: pale, amount: displayValue(template.values[0] ?? "$2,400", currency), detail: "Build momentum with each payoff.", note: "Small wins can help you stay on track." },
        { x: 615, label: displayLabels[1] ?? "Avalanche", caption: "TARGET THE HIGHEST INTEREST", color: "#f7f3e8", amount: displayValue(template.values[1] ?? "19.9%", currency), detail: "Prioritize the highest-rate balance.", note: "May reduce interest paid over time." },
      ];
      return (
        <>
          {cards.map((card) => (
            <g key={card.label}>
              <rect x={card.x} y={282} width={510} height={248} rx={15} fill={card.color} />
              <SvgText x={card.x + 27} y={317} size={11} fill={accentText} weight={700} letterSpacing={1}>{card.label.toUpperCase()}</SvgText>
              <SvgText x={card.x + 27} y={361} size={13} fill={muted} weight={600}>{card.caption}</SvgText>
              <SvgText x={card.x + 27} y={414} size={37} fill={ink} weight={700} {...countProps(card.amount, currency)} progress={animationProgress}>{card.amount}</SvgText>
              <SvgText x={card.x + 27} y={457} size={12} fill={ink} weight={600}>{card.detail}</SvgText>
              <SvgText x={card.x + 27} y={495} size={11} fill={muted}>{card.note}</SvgText>
            </g>
          ))}
          <rect x={75} y={544} width={1050} height={48} rx={10} fill={pale} />
          <SvgText x={98} y={568} size={12} fill={accentText} weight={600}>
            {debtMonths === null
              ? "This payment would not cover the current interest estimate. Increase it or ask a qualified adviser to review your plan."
              : `At ${money(debtPayment, currency)} per month, ${money(debtBalance, currency)} may take about ${debtMonths} months to repay at ${template.values[1] ?? "0%"} APR.`}
          </SvgText>
        </>
      );
    }
    if (template.id === "compound") {
      return (
        <>
          <rect x={75} y={265} width={730} height={315} rx={14} fill="#fff" stroke="#e9eeea" />
          <SvgText x={102} y={296} size={10} fill={muted} weight={700} letterSpacing={1}>ILLUSTRATIVE GROWTH OVER TIME</SvgText>
          {[0, 1, 2, 3].map((index) => <line key={index} x1={108} x2={770} y1={350 + index * 58} y2={350 + index * 58} stroke="#edf0ed" />)}
          <path d={graphPath} fill="none" stroke={accent} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" data-animated="path" />
          <circle cx={740} cy={355} r={7} fill={accent} stroke="#fff" strokeWidth={4} />
          <SvgText x={108} y={555} size={10} fill={muted}>YEAR 0</SvgText>
          <SvgText x={770} y={555} size={10} fill={muted} anchor="end">YEAR {compoundYears || 20}</SvgText>
          <rect x={835} y={265} width={290} height={315} rx={14} fill={pale} />
          <SvgText x={865} y={296} size={10} fill={accentText} weight={700} letterSpacing={1}>PROJECTED VALUE</SvgText>
          <SvgText x={865} y={331} size={27} fill={ink} weight={700} countTo={compoundFutureValue} countCurrency={currency} progress={animationProgress}>{money(compoundFutureValue, currency)}</SvgText>
          <line x1={865} x2={1094} y1={357} y2={357} stroke={mixColor(accent, paper, 0.65)} />
          <SvgText x={865} y={382} size={9} fill={muted}>TOTAL CONTRIBUTED</SvgText>
          <SvgText x={865} y={405} size={18} fill={ink} weight={700} countTo={compoundPrincipal} countCurrency={currency} progress={animationProgress}>{money(compoundPrincipal, currency)}</SvgText>
          <SvgText x={865} y={438} size={9} fill={muted}>ESTIMATED INTEREST</SvgText>
          <SvgText x={865} y={462} size={18} fill={ink} weight={700} countTo={compoundInterest} countCurrency={currency} progress={animationProgress}>{money(compoundInterest, currency)}</SvgText>
          <SvgText x={865} y={500} size={9} fill={muted}>MONTHLY CONTRIBUTION · {template.values[1] ?? "8%"} ASSUMED RETURN</SvgText>
          <SvgText x={865} y={534} size={20} fill={ink} weight={700}>{money(compoundContribution, currency)}</SvgText>
        </>
      );
    }
    if (template.id === "paycheck") {
      return (
        <>
          <SvgText x={77} y={247} size={10} fill={muted} weight={700} letterSpacing={1}>A SAMPLE MONTHLY TAKE-HOME: {money(takeHome, currency)}</SvgText>
          {displayLabels.slice(0, 4).map((label, index) => {
            const x = 75 + index * 265;
            const colors = [accent, warm, blue, mixColor(accent, "#d8b8b2", 0.45)];
            const amount = takeHome * safeNumber(template.values[index] ?? "0") / 100;
            return (
              <g key={label}>
                <rect x={x} y={282} width={245} height={208} rx={13} fill={index === 0 ? pale : "#fff"} stroke="#e9eeea" />
                <rect x={x} y={282} width={245} height={7} rx={3} fill={colors[index]} data-animated="bar" data-full-width="245" />
                <SvgText x={x + 20} y={328} size={textSize(label, 14, 202)} fill={muted} weight={600}>{label}</SvgText>
                <SvgText x={x + 20} y={384} size={31} fill={ink} weight={700} {...countProps(template.values[index] ?? "0%", currency)} progress={animationProgress}>{template.values[index] ?? "0%"}</SvgText>
                <SvgText x={x + 20} y={430} size={15} fill={accentText} weight={600} countTo={amount} countCurrency={currency} progress={animationProgress}>{money(amount, currency)}</SvgText>
                <SvgText x={x + 20} y={463} size={10} fill={muted}>to {label.toLowerCase()}</SvgText>
              </g>
            );
          })}
        </>
      );
    }
    return (
      <>
        <SvgText x={77} y={247} size={10} fill={muted} weight={700} letterSpacing={1}>A JOURNEY WORTH CELEBRATING</SvgText>
        <line x1={142} x2={1057} y1={390} y2={390} stroke={mixColor(accent, paper, 0.52)} strokeWidth={4} />
        {displayLabels.slice(0, 4).map((label, index) => {
          const x = 155 + index * 298;
          return (
            <g key={label}>
              <circle cx={x} cy={390} r={25} fill={index === 3 ? accent : pale} />
              <circle cx={x} cy={390} r={8} fill={index === 3 ? "#fff" : accent} />
              <SvgText x={x} y={449} size={textSize(template.values[index] ?? "", 22, 185)} fill={ink} weight={700} anchor="middle" {...countProps(template.values[index] ?? "0", currency)} progress={animationProgress}>{displayValue(template.values[index] ?? "", currency)}</SvgText>
              <SvgText x={x} y={483} size={textSize(label, 12, 185)} fill={muted} anchor="middle">{label}</SvgText>
            </g>
          );
        })}
        <rect x={75} y={536} width={1050} height={47} rx={10} fill={pale} />
        <SvgText x={600} y={560} size={12} fill={accentText} anchor="middle">Your net worth is one number. Your progress is the whole story.</SvgText>
      </>
    );
  }

  function renderPortraitBody() {
    const cardX = 52;
    const cardWidth = 376;
    if (template.id === "budget") {
      const colors = [accent, warm, blue];
      return displayLabels.slice(0, 3).map((label, index) => {
        const y = 282 + index * 153;
        const monthly = takeHome * safeNumber(template.values[index] ?? "0") / 100;
        return (
          <g key={label}>
            <rect x={cardX} y={y} width={cardWidth} height={132} rx={14} fill={index === 0 ? pale : "#fff"} stroke="#e9eeea" />
            <rect x={cardX} y={y} width={8} height={132} rx={4} fill={colors[index]} data-animated="bar" data-full-width="8" />
            <SvgText x={cardX + 28} y={y + 35} size={12} fill={muted} weight={700}>{label.toUpperCase()}</SvgText>
            <SvgText x={cardX + 28} y={y + 79} size={30} fill={ink} weight={700} {...countProps(template.values[index] ?? "0%", currency)} progress={animationProgress}>{template.values[index] ?? "0%"}</SvgText>
            <SvgText x={cardX + 340} y={y + 80} size={17} fill={accentText} weight={600} anchor="end" countTo={monthly} countCurrency={currency} progress={animationProgress}>{money(monthly, currency)}</SvgText>
          </g>
        );
      });
    }
    if (template.id === "emergency") {
      return displayLabels.slice(0, 6).map((label, index) => {
        const y = 271 + index * 82;
        return (
          <g key={label}>
            <rect x={cardX} y={y} width={cardWidth} height={67} rx={11} fill={index === 5 ? pale : "#fff"} stroke="#e9eeea" />
            <circle cx={cardX + 24} cy={y + 24} r={12} fill={index === 5 ? accent : pale} />
            <SvgText x={cardX + 24} y={y + 24} size={9} fill={index === 5 ? "#fff" : accentText} weight={700} anchor="middle">{String(index + 1).padStart(2, "0")}</SvgText>
            <SvgText x={cardX + 49} y={y + 25} size={textSize(label, 12, 180)} fill={muted} weight={600}>{label}</SvgText>
            <SvgText x={cardX + 49} y={y + 48} size={15} fill={ink} weight={700} {...countProps(template.values[index] ?? "0", currency)} progress={animationProgress}>{displayValue(template.values[index] ?? "", currency)}</SvgText>
            <rect x={cardX + 246} y={y + 43} width={105} height={5} rx={3} fill="#edf0ed" />
            <rect x={cardX + 246} y={y + 43} width={105 * (index + 1) / 6} height={5} rx={3} fill={accent} data-animated="bar" data-full-width={105 * (index + 1) / 6} />
          </g>
        );
      });
    }
    if (template.id === "debt") {
      return [
        { y: 292, label: displayLabels[0] ?? "Snowball", amount: displayValue(template.values[0] ?? "$2,400", currency), detail: "Build momentum with each payoff.", color: pale, caption: "SMALLEST BALANCE FIRST" },
        { y: 537, label: displayLabels[1] ?? "Avalanche", amount: displayValue(template.values[1] ?? "19.9%", currency), detail: "Prioritize the highest rate.", color: "#f7f3e8", caption: "HIGHEST INTEREST FIRST" },
      ].map((item) => (
        <g key={item.label}>
          <rect x={cardX} y={item.y} width={cardWidth} height={212} rx={15} fill={item.color} />
          <SvgText x={cardX + 23} y={item.y + 35} size={11} fill={accentText} weight={700} letterSpacing={1}>{item.label.toUpperCase()}</SvgText>
          <SvgText x={cardX + 23} y={item.y + 75} size={10} fill={muted} weight={600}>{item.caption}</SvgText>
          <SvgText x={cardX + 23} y={item.y + 125} size={31} fill={ink} weight={700} {...countProps(item.amount, currency)} progress={animationProgress}>{item.amount}</SvgText>
          <SvgText x={cardX + 23} y={item.y + 163} size={12} fill={ink} weight={600}>{item.detail}</SvgText>
          <SvgText x={cardX + 23} y={item.y + 189} size={10} fill={muted}>A strategy to explore with your budget</SvgText>
        </g>
      ));
    }
    if (template.id === "compound") {
      return (
        <>
          <rect x={cardX} y={275} width={cardWidth} height={110} rx={14} fill={pale} />
          <SvgText x={cardX + 20} y={307} size={10} fill={accentText} weight={700} letterSpacing={1}>PROJECTED VALUE · ILLUSTRATIVE</SvgText>
          <SvgText x={cardX + 20} y={349} size={30} fill={ink} weight={700} countTo={compoundFutureValue} countCurrency={currency} progress={animationProgress}>{money(compoundFutureValue, currency)}</SvgText>
          <rect x={cardX} y={405} width={cardWidth} height={258} rx={14} fill="#fff" stroke="#e9eeea" />
          {[0, 1, 2, 3].map((index) => <line key={index} x1={cardX + 25} x2={cardX + 350} y1={462 + index * 46} y2={462 + index * 46} stroke="#edf0ed" />)}
          <path d={growthPath(compoundContribution, compoundRate, compoundYears, cardX + 28, 470, 315, 165)} fill="none" stroke={accent} strokeWidth={4} strokeLinecap="round" data-animated="path" />
          <rect x={cardX} y={682} width={cardWidth} height={116} rx={14} fill="#fff" stroke="#e9eeea" />
          <SvgText x={cardX + 20} y={706} size={9} fill={muted} weight={700}>CONTRIBUTED</SvgText>
          <SvgText x={cardX + 20} y={729} size={17} fill={ink} weight={700} countTo={compoundPrincipal} countCurrency={currency} progress={animationProgress}>{money(compoundPrincipal, currency)}</SvgText>
          <SvgText x={cardX + 225} y={706} size={9} fill={muted} weight={700}>EST. INTEREST</SvgText>
          <SvgText x={cardX + 225} y={729} size={17} fill={ink} weight={700} countTo={compoundInterest} countCurrency={currency} progress={animationProgress}>{money(compoundInterest, currency)}</SvgText>
          <SvgText x={cardX + 20} y={758} size={9} fill={muted} weight={700}>MONTHLY</SvgText>
          <SvgText x={cardX + 20} y={779} size={15} fill={ink} weight={700}>{money(compoundContribution, currency)}</SvgText>
          <SvgText x={cardX + 225} y={758} size={9} fill={muted} weight={700}>ASSUMED RETURN</SvgText>
          <SvgText x={cardX + 225} y={779} size={15} fill={ink} weight={700}>{template.values[1] ?? "8%"}</SvgText>
        </>
      );
    }
    if (template.id === "paycheck") {
      return displayLabels.slice(0, 4).map((label, index) => {
        const y = 282 + index * 132;
        const amount = takeHome * safeNumber(template.values[index] ?? "0") / 100;
        const colors = [accent, warm, blue, mixColor(accent, "#d8b8b2", 0.45)];
        return (
          <g key={label}>
            <rect x={cardX} y={y} width={cardWidth} height={112} rx={12} fill={index === 0 ? pale : "#fff"} stroke="#e9eeea" />
            <rect x={cardX} y={y} width={7} height={112} rx={4} fill={colors[index]} data-animated="bar" data-full-width="7" />
            <SvgText x={cardX + 24} y={y + 30} size={textSize(label, 13, 190)} fill={muted} weight={700}>{label.toUpperCase()}</SvgText>
            <SvgText x={cardX + 24} y={y + 72} size={26} fill={ink} weight={700} {...countProps(template.values[index] ?? "0%", currency)} progress={animationProgress}>{template.values[index] ?? "0%"}</SvgText>
            <SvgText x={cardX + 351} y={y + 72} size={15} fill={accentText} weight={600} anchor="end" countTo={amount} countCurrency={currency} progress={animationProgress}>{money(amount, currency)}</SvgText>
          </g>
        );
      });
    }
    return displayLabels.slice(0, 4).map((label, index) => {
      const y = 292 + index * 129;
      return (
        <g key={label}>
          <rect x={cardX} y={y} width={cardWidth} height={108} rx={13} fill={index === 3 ? pale : "#fff"} stroke="#e9eeea" />
          <circle cx={cardX + 38} cy={y + 54} r={18} fill={index === 3 ? accent : pale} />
          <SvgText x={cardX + 38} y={y + 54} size={12} fill={index === 3 ? "#fff" : accentText} weight={700} anchor="middle">{index + 1}</SvgText>
          <SvgText x={cardX + 72} y={y + 40} size={12} fill={muted} weight={600}>{label}</SvgText>
          <SvgText x={cardX + 72} y={y + 72} size={20} fill={ink} weight={700} {...countProps(template.values[index] ?? "0", currency)} progress={animationProgress}>{displayValue(template.values[index] ?? "", currency)}</SvgText>
        </g>
      );
    });
  }

  function renderCarouselBody() {
    const left = 44;
    const cardWidth = 266;
    const right = left + cardWidth + 20;
    if (template.id === "budget") {
      const colors = [accent, warm, blue];
      return displayLabels.slice(0, 3).map((label, index) => {
        const y = 282 + index * 149;
        const percentage = safeNumber(template.values[index] ?? "0");
        const amount = takeHome * percentage / 100;
        return (
          <g key={label}>
            <rect x={left} y={y} width={552} height={132} rx={13} fill={index === 0 ? pale : "#fff"} stroke="#e9eeea" />
            <rect x={left} y={y} width={8} height={132} rx={4} fill={colors[index]} />
            <SvgText x={left + 26} y={y + 31} size={11} fill={muted} weight={700}>{label.toUpperCase()}</SvgText>
            <SvgText x={left + 26} y={y + 72} size={27} fill={ink} weight={700} countTo={percentage} countSuffix="%" progress={animationProgress}>{template.values[index] ?? "0%"}</SvgText>
            <SvgText x={left + 520} y={y + 72} size={19} fill={accentText} weight={700} anchor="end" countTo={amount} countCurrency={currency} progress={animationProgress}>{money(amount, currency)}</SvgText>
            <rect x={left + 26} y={y + 108} width={500} height={5} rx={3} fill="#edf0ed" />
            <rect x={left + 26} y={y + 108} width={500 * Math.max(0, Math.min(1, percentage / 100))} height={5} rx={3} fill={colors[index]} data-animated="bar" data-full-width={500 * Math.max(0, Math.min(1, percentage / 100))} />
          </g>
        );
      });
    }
    if (template.id === "emergency") {
      return (
        <>
          {displayLabels.slice(0, 6).map((label, index) => {
            const x = index % 2 === 0 ? left : right;
            const y = 278 + Math.floor(index / 2) * 124;
            const amount = index === 0 ? 1000 : monthlyExpenses * [0, 1, 3, 4, 6, 12][index];
            const months = monthlySaving > 0 ? Math.ceil(amount / monthlySaving) : null;
            return (
              <g key={label}>
                <rect x={x} y={y} width={cardWidth} height={110} rx={12} fill={index === 5 ? pale : "#fff"} stroke={index === 5 ? accent : "#e9eeea"} />
                <circle cx={x + 23} cy={y + 26} r={12} fill={index === 5 ? accent : pale} />
                <SvgText x={x + 23} y={y + 26} size={9} fill={index === 5 ? "#fff" : accentText} weight={700} anchor="middle">{String(index + 1).padStart(2, "0")}</SvgText>
                <SvgText x={x + 43} y={y + 26} size={textSize(label, 11, 198)} fill={muted} weight={600}>{label}</SvgText>
                <SvgText x={x + 18} y={y + 64} size={19} fill={ink} weight={700} countTo={amount} countCurrency={currency} progress={animationProgress}>{money(amount, currency)}</SvgText>
                <SvgText x={x + 18} y={y + 91} size={9} fill={muted}>{months === null ? "Set a monthly savings amount" : `About ${months} months at your current pace`}</SvgText>
              </g>
            );
          })}
          <SvgText x={left} y={666} size={10} fill={accentText} weight={600}>
            Based on {money(monthlyExpenses, currency)} monthly expenses and {money(monthlySaving, currency)} monthly savings.
          </SvgText>
        </>
      );
    }
    if (template.id === "debt") {
      return (
        <>
          {[0, 1].map((index) => {
            const x = index === 0 ? left : right;
            const months = monthsToPayoff(debtBalance, debtPayment, safeNumber(template.values[1] ?? "0"));
            return (
              <g key={index}>
                <rect x={x} y={305} width={cardWidth} height={310} rx={15} fill={index === 0 ? pale : "#fff"} stroke="#e9eeea" />
                <SvgText x={x + 22} y={341} size={11} fill={accentText} weight={700} letterSpacing={1}>{(displayLabels[index] ?? (index === 0 ? "Snowball" : "Avalanche")).toUpperCase()}</SvgText>
                <SvgText x={x + 22} y={383} size={10} fill={muted} weight={600}>{index === 0 ? "SMALLEST BALANCE FIRST" : "HIGHEST INTEREST FIRST"}</SvgText>
                <SvgText x={x + 22} y={438} size={26} fill={ink} weight={700} {...countProps(template.values[index] ?? "0", currency)} progress={animationProgress}>{displayValue(template.values[index] ?? "", currency)}</SvgText>
                <line x1={x + 22} x2={x + cardWidth - 22} y1={466} y2={466} stroke="#e4e9e4" />
                <SvgText x={x + 22} y={496} size={10} fill={muted}>BALANCE EXAMPLE</SvgText>
                <SvgText x={x + 22} y={522} size={18} fill={ink} weight={700}>{money(debtBalance, currency)}</SvgText>
                <SvgText x={x + 22} y={562} size={10} fill={muted}>AT {money(debtPayment, currency)} / MONTH</SvgText>
                <SvgText x={x + 22} y={587} size={14} fill={accentText} weight={700}>{months === null ? "Payment too low for interest" : `About ${months} months`}</SvgText>
              </g>
            );
          })}
          <SvgText x={left} y={658} size={10} fill={muted}>Illustrative payoff estimate uses the entered APR; actual results depend on fees and payment timing.</SvgText>
        </>
      );
    }
    if (template.id === "compound") {
      return (
        <>
          <rect x={left} y={282} width={552} height={257} rx={14} fill="#fff" stroke="#e9eeea" />
          {[0, 1, 2, 3].map((index) => <line key={index} x1={left + 20} x2={left + 532} y1={335 + index * 48} y2={335 + index * 48} stroke="#edf0ed" />)}
          <path d={growthPath(compoundContribution, compoundRate, compoundYears, left + 24, 327, 500, 177)} fill="none" stroke={accent} strokeWidth={4} strokeLinecap="round" data-animated="path" />
          <SvgText x={left + 22} y={520} size={9} fill={muted}>YEAR 0</SvgText>
          <SvgText x={left + 530} y={520} size={9} fill={muted} anchor="end">YEAR {compoundYears}</SvgText>
          {[{ x: left, label: "Projected value", value: compoundFutureValue }, { x: right, label: "Total contributed", value: compoundPrincipal }].map((item) => (
            <g key={item.label}>
              <rect x={item.x} y={558} width={cardWidth} height={78} rx={12} fill={pale} />
              <SvgText x={item.x + 17} y={582} size={9} fill={muted} weight={700}>{item.label.toUpperCase()}</SvgText>
              <SvgText x={item.x + 17} y={610} size={22} fill={ink} weight={700} countTo={item.value} countCurrency={currency} progress={animationProgress}>{money(item.value, currency)}</SvgText>
            </g>
          ))}
          <SvgText x={left} y={671} size={10} fill={accentText} weight={600}>Estimated interest: {money(compoundInterest, currency)} · Assumed annual return: {compoundRate}% (not guaranteed)</SvgText>
        </>
      );
    }
    const isPaycheck = template.id === "paycheck";
    return displayLabels.slice(0, 4).map((label, index) => {
      const x = index % 2 === 0 ? left : right;
      const y = 286 + Math.floor(index / 2) * 183;
      const percentage = safeNumber(template.values[index] ?? "0");
      const amount = takeHome * percentage / 100;
      return (
        <g key={`${label}-${index}`}>
          <rect x={x} y={y} width={cardWidth} height={162} rx={13} fill={index === 0 ? pale : "#fff"} stroke="#e9eeea" />
          <circle cx={x + 28} cy={y + 29} r={13} fill={index === 3 ? accent : mixColor(accent, paper, 0.6)} />
          <SvgText x={x + 28} y={y + 29} size={9} fill={index === 3 ? "#fff" : accentText} weight={700} anchor="middle">{index + 1}</SvgText>
          <SvgText x={x + 18} y={y + 65} size={textSize(label, 13, 226)} fill={muted} weight={600}>{label}</SvgText>
          <SvgText x={x + 18} y={y + 108} size={22} fill={ink} weight={700} {...(isPaycheck ? { countTo: percentage, countSuffix: "%" } : countProps(template.values[index] ?? "0", currency))} progress={animationProgress}>{isPaycheck ? `${percentage}%` : displayValue(template.values[index] ?? "", currency)}</SvgText>
          {isPaycheck && <SvgText x={x + 18} y={y + 140} size={13} fill={accentText} weight={600} countTo={amount} countCurrency={currency} progress={animationProgress}>{money(amount, currency)}</SvgText>}
        </g>
      );
    });
  }

  function renderEditorialCard() {
    const label = sceneKind === "hook" ? "THE HOOK" : "KEY TAKEAWAY";
    const title = titleLines(template.title, isPortrait ? 36 : isCarousel ? 34 : 43);
    const left = isPortrait ? 48 : isCarousel ? 58 : 90;
    const maxWidth = width - left * 2;
    const titleSize = isPortrait ? 28 : isCarousel ? 32 : 48;
    const bodyY = isPortrait ? 420 : isCarousel ? 390 : 424;
    const bodyHeight = isPortrait ? 150 : isCarousel ? 160 : 142;
    return (
      <>
        <circle cx={left + 12} cy={64} r={13} fill={accent} />
        <SvgText x={left + 37} y={64} size={11} fill={muted} weight={700} letterSpacing={1.4}>MONEY, MADE VISUAL</SvgText>
        <rect x={width - left - 130} y={50} width={130} height={28} rx={14} fill={pale} />
        <SvgText x={width - left - 65} y={64} size={10} fill={accentText} weight={700} anchor="middle">{label}</SvgText>
        <SvgText x={left} y={isPortrait ? 190 : isCarousel ? 176 : 205} size={11} fill={accentText} weight={700} letterSpacing={1}>SCENE {sceneKind === "hook" ? "01" : "LAST"} · {template.category}</SvgText>
        {title.map((line, index) => (
          <SvgText key={`${index}-${line}`} x={left} y={(isPortrait ? 264 : isCarousel ? 246 : 296) + index * (isPortrait ? 41 : 56)} size={textSize(line, titleSize, maxWidth)} fill={ink} weight={700}>
            {line}
          </SvgText>
        ))}
        <rect x={left} y={bodyY} width={maxWidth} height={bodyHeight} rx={18} fill={pale} />
        <SvgText x={left + 24} y={bodyY + 36} size={10} fill={accentText} weight={700} letterSpacing={1}>THE IDEA</SvgText>
        {titleLines(template.subtitle.slice(0, isPortrait ? 92 : isCarousel ? 104 : 132), isPortrait ? 39 : isCarousel ? 48 : 68).map((line, index, bodyLines) => (
          <SvgText
            key={`${index}-${line}`}
            x={left + 24}
            y={bodyY + bodyHeight / 2 + (index - (bodyLines.length - 1) / 2) * 21}
            size={textSize(line, isPortrait ? 15 : isCarousel ? 16 : 21, maxWidth - 48)}
            fill={ink}
            weight={600}
          >
            {line}
          </SvgText>
        ))}
        <SvgText x={left} y={bodyY + bodyHeight + 50} size={isPortrait ? 11 : 13} fill={muted}>
          {sceneKind === "hook" ? "Keep watching for a simple framework and a practical next step." : "Save this visual, then make the next move that fits your own situation."}
        </SvgText>
      </>
    );
  }

  return (
    <svg
      ref={svgRef}
      className={`diagram-svg${isAnimating ? " is-animating" : ""}`}
      xmlns="http://www.w3.org/2000/svg"
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={template.title}
    >
      <g fontFamily={fontFamily} style={{ fontVariantNumeric: font === "tabular-mono" ? "tabular-nums" : undefined }}>
        <rect width={width} height={height} fill={paper} data-background="true" />
        <circle cx={width - (isStacked ? 28 : 48)} cy={height - (isStacked ? 39 : 55)} r={isStacked ? 70 : 84} fill={pale} opacity=".42" />
        {sceneKind === "framework" ? (
          <>
            {renderHeader()}
            {isPortrait ? renderPortraitBody() : isCarousel ? renderCarouselBody() : renderLandscapeBody()}
          </>
        ) : renderEditorialCard()}
        <SvgText x={isPortrait ? 50 : isCarousel ? 48 : 76} y={height - (isStacked ? 27 : 42)} size={9} fill={muted}>ILLUSTRATIVE EXAMPLE</SvgText>
        {showWatermark && watermark.trim() && (
          <SvgText x={width - (isPortrait ? 50 : isCarousel ? 48 : 76)} y={height - (isStacked ? 27 : 42)} size={9} fill={accentText} weight={700} anchor="end">{watermark.trim().slice(0, 32)}</SvgText>
        )}
      </g>
    </svg>
  );
}
