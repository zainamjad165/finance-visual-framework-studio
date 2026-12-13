"use client";

import type { ReactNode, RefObject } from "react";
import type { DiagramRatio, FrameworkTemplate } from "@/lib/templates";

type Props = {
  template: FrameworkTemplate;
  accent: string;
  paper: string;
  currency: string;
  ratio: DiagramRatio;
  svgRef: RefObject<SVGSVGElement | null>;
};

const ink = "#26362f";
const muted = "#829087";

function SvgText({
  x,
  y,
  children,
  size = 18,
  fill = ink,
  weight = 400,
  anchor = "start",
  letterSpacing,
}: {
  x: number;
  y: number;
  children: ReactNode;
  size?: number;
  fill?: string;
  weight?: number;
  anchor?: "start" | "middle" | "end";
  letterSpacing?: number;
}) {
  return (
    <text
      x={x}
      y={y}
      fill={fill}
      fontFamily="Arial, Helvetica, sans-serif"
      fontSize={size}
      fontWeight={weight}
      textAnchor={anchor}
      dominantBaseline="middle"
      letterSpacing={letterSpacing}
    >
      {children}
    </text>
  );
}

function safeNumber(value: string) {
  const parsed = Number(value.replace(/[^0-9.]/g, ""));
  return Number.isFinite(parsed) ? parsed : 0;
}

function money(value: number, currency: string) {
  return `${currency}${Math.round(value).toLocaleString("en-US")}`;
}

function displayValue(value: string, currency: string) {
  return value.replace(/^[$€£¥](?=\s*[\d.,])/, currency);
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

function growthPath(principal: number, rate: number, years: number, x: number, y: number, width: number, height: number) {
  const values = Array.from({ length: 11 }, (_, index) =>
    principal * (1 + rate / 100) ** (years * index / 10),
  );
  const max = Math.max(...values, 1);
  return values.map((value, index) => {
    const pointX = x + index / (values.length - 1) * width;
    const pointY = y + height - value / max * height;
    return `${index === 0 ? "M" : "L"} ${pointX.toFixed(1)} ${pointY.toFixed(1)}`;
  }).join(" ");
}

export function FinanceDiagram({ template, accent, paper, currency, ratio, svgRef }: Props) {
  const isPortrait = ratio === "portrait";
  const width = isPortrait ? 480 : 1200;
  const height = isPortrait ? 854 : 675;
  const pale = mixColor(accent, paper, 0.88);
  const warm = mixColor(accent, "#dfa75b", 0.5);
  const blue = mixColor(accent, "#85a7b5", 0.55);
  const compoundPrincipal = safeNumber(template.values[0] ?? "10000");
  const compoundRate = safeNumber(template.values[1] ?? "8");
  const compoundYears = safeNumber(template.values[2] ?? "20");
  const takeHome = safeNumber(template.baseAmount ?? "$5,000") || 5000;
  const futureValue = compoundPrincipal * (1 + compoundRate / 100) ** compoundYears;
  const graphPath = growthPath(compoundPrincipal, compoundRate, compoundYears, 110, 550, 630, 195);
  const lines = titleLines(template.title, isPortrait ? 29 : 46);
  const accentText = mixColor(accent, "#183d2c", 0.36);

  function renderHeader() {
    const top = isPortrait ? 53 : 64;
    const titleY = isPortrait ? 144 : 154;
    const titleSize = isPortrait ? 25 : lines.length > 1 ? 36 : 43;
    const subtitleY = titleY + (lines.length > 1 ? (isPortrait ? 67 : 49) : (isPortrait ? 43 : 43));
    return (
      <>
        <circle cx={isPortrait ? 52 : 76} cy={top} r={13} fill={accent} />
        <path d={`M ${isPortrait ? 46 : 70} ${top + 1} q 6 -12 13 -7 q -5 1 -8 10`} fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
        <SvgText x={isPortrait ? 75 : 99} y={top} size={11} fill={muted} weight={700} letterSpacing={1.4}>MONEY, MADE VISUAL</SvgText>
        <rect x={isPortrait ? 342 : 1010} y={top - 14} width={isPortrait ? 88 : 114} height={27} rx={13.5} fill={pale} />
        <SvgText x={isPortrait ? 386 : 1067} y={top} size={9} fill={accentText} weight={700} anchor="middle" letterSpacing={0.8}>{template.category}</SvgText>
        {lines.map((line, index) => (
          <SvgText key={`${index}-${line}`} x={isPortrait ? 48 : 75} y={titleY + index * (isPortrait ? 34 : 43)} size={textSize(line, titleSize, width - (isPortrait ? 86 : 150))} weight={700}>
            {line}
          </SvgText>
        ))}
        <SvgText x={isPortrait ? 50 : 77} y={subtitleY} size={isPortrait ? 11 : 15} fill={muted}>
          {template.subtitle.slice(0, isPortrait ? 58 : 104)}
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
            const segmentWidth = 1050 * (percentages[index] ?? 0) / total;
            const start = x;
            x += segmentWidth;
            return (
              <g key={index}>
                <rect x={start} y={275} width={segmentWidth - 5} height={112} rx={12} fill={colors[index]} />
                <SvgText x={start + segmentWidth / 2 - 2} y={319} size={33} fill="#fff" weight={700} anchor="middle">{value}</SvgText>
                <SvgText x={start + segmentWidth / 2 - 2} y={359} size={13} fill="#ffffffdf" anchor="middle">{template.labels[index] ?? "Category"}</SvgText>
              </g>
            );
          })}
          {template.labels.slice(0, 3).map((label, index) => {
            const percent = percentages[index] ?? 0;
            const monthlyAmount = takeHome * percent / 100;
            const xCard = 75 + index * 352;
            return (
              <g key={label}>
                <rect x={xCard} y={425} width={330} height={115} rx={12} fill={pale} />
                <SvgText x={xCard + 22} y={454} size={11} fill={muted} weight={700}>{label.toUpperCase()}</SvgText>
                <SvgText x={xCard + 22} y={495} size={25} fill={ink} weight={700}>{money(monthlyAmount, currency)}</SvgText>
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
          {template.labels.slice(0, 6).map((label, index) => {
            const x = 75 + index * 177;
            return (
              <g key={`${label}-${index}`}>
                <rect x={x} y={284} width={160} height={185} rx={12} fill={index === 5 ? pale : "#fff"} stroke={index === 5 ? accent : "#e9eeea"} strokeWidth={index === 5 ? 2 : 1} />
                <circle cx={x + 25} cy={315} r={12} fill={index === 5 ? accent : pale} />
                <SvgText x={x + 25} y={315} size={10} fill={index === 5 ? "#fff" : accentText} weight={700} anchor="middle">{String(index + 1).padStart(2, "0")}</SvgText>
                <SvgText x={x + 16} y={355} size={textSize(label, 12, 127)} fill={muted} weight={600}>{label}</SvgText>
                <SvgText x={x + 16} y={399} size={textSize(template.values[index] ?? "", 24, 127)} fill={ink} weight={700}>{displayValue(template.values[index] ?? "", currency)}</SvgText>
                <rect x={x + 16} y={436} width={128} height={5} rx={3} fill="#edf0ed" />
                <rect x={x + 16} y={436} width={128 * (index + 1) / 6} height={5} rx={3} fill={accent} />
              </g>
            );
          })}
          <rect x={75} y={505} width={1050} height={57} rx={10} fill={pale} />
          <SvgText x={100} y={534} size={13} fill={accentText} weight={600}>Start with what you can. A first $1,000 can help with many surprise expenses.</SvgText>
        </>
      );
    }
    if (template.id === "debt") {
      const cards = [
        { x: 75, label: template.labels[0] ?? "Snowball", caption: "PAY THE SMALLEST BALANCE FIRST", color: pale, amount: displayValue(template.values[0] ?? "$2,400", currency), detail: "Build momentum with each payoff.", note: "Small wins can help you stay on track." },
        { x: 615, label: template.labels[1] ?? "Avalanche", caption: "TARGET THE HIGHEST INTEREST", color: "#f7f3e8", amount: displayValue(template.values[1] ?? "19.9%", currency), detail: "Prioritize the highest-rate balance.", note: "May reduce interest paid over time." },
      ];
      return cards.map((card) => (
        <g key={card.label}>
          <rect x={card.x} y={282} width={510} height={248} rx={15} fill={card.color} />
          <SvgText x={card.x + 27} y={317} size={11} fill={accentText} weight={700} letterSpacing={1}>{card.label.toUpperCase()}</SvgText>
          <SvgText x={card.x + 27} y={361} size={13} fill={muted} weight={600}>{card.caption}</SvgText>
          <SvgText x={card.x + 27} y={414} size={37} fill={ink} weight={700}>{card.amount}</SvgText>
          <SvgText x={card.x + 27} y={457} size={12} fill={ink} weight={600}>{card.detail}</SvgText>
          <SvgText x={card.x + 27} y={495} size={11} fill={muted}>{card.note}</SvgText>
        </g>
      ));
    }
    if (template.id === "compound") {
      return (
        <>
          <rect x={75} y={265} width={730} height={315} rx={14} fill="#fff" stroke="#e9eeea" />
          <SvgText x={102} y={296} size={10} fill={muted} weight={700} letterSpacing={1}>ILLUSTRATIVE GROWTH OVER TIME</SvgText>
          {[0, 1, 2, 3].map((index) => <line key={index} x1={108} x2={770} y1={350 + index * 58} y2={350 + index * 58} stroke="#edf0ed" />)}
          <path d={graphPath} fill="none" stroke={accent} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" />
          <circle cx={740} cy={355} r={7} fill={accent} stroke="#fff" strokeWidth={4} />
          <SvgText x={108} y={555} size={10} fill={muted}>YEAR 0</SvgText>
          <SvgText x={770} y={555} size={10} fill={muted} anchor="end">YEAR {compoundYears || 20}</SvgText>
          <rect x={835} y={265} width={290} height={315} rx={14} fill={pale} />
          <SvgText x={865} y={313} size={10} fill={accentText} weight={700} letterSpacing={1}>POTENTIAL VALUE</SvgText>
          <SvgText x={865} y={374} size={31} fill={ink} weight={700}>{money(futureValue, currency)}</SvgText>
          <SvgText x={865} y={411} size={12} fill={muted}>from {displayValue(template.values[0] ?? "$10,000", currency)}</SvgText>
          <line x1={865} x2={1094} y1={449} y2={449} stroke={mixColor(accent, paper, 0.65)} />
          <SvgText x={865} y={481} size={11} fill={muted}>ASSUMED ANNUAL RETURN</SvgText>
          <SvgText x={865} y={518} size={23} fill={ink} weight={700}>{template.values[1] ?? "8%"}</SvgText>
        </>
      );
    }
    if (template.id === "paycheck") {
      return (
        <>
          <SvgText x={77} y={247} size={10} fill={muted} weight={700} letterSpacing={1}>A SAMPLE MONTHLY TAKE-HOME: {money(takeHome, currency)}</SvgText>
          {template.labels.slice(0, 4).map((label, index) => {
            const x = 75 + index * 265;
            const colors = [accent, warm, blue, mixColor(accent, "#d8b8b2", 0.45)];
            const amount = takeHome * safeNumber(template.values[index] ?? "0") / 100;
            return (
              <g key={label}>
                <rect x={x} y={282} width={245} height={208} rx={13} fill={index === 0 ? pale : "#fff"} stroke="#e9eeea" />
                <rect x={x} y={282} width={245} height={7} rx={3} fill={colors[index]} />
                <SvgText x={x + 20} y={328} size={textSize(label, 14, 202)} fill={muted} weight={600}>{label}</SvgText>
                <SvgText x={x + 20} y={384} size={31} fill={ink} weight={700}>{template.values[index] ?? "0%"}</SvgText>
                <SvgText x={x + 20} y={430} size={15} fill={accentText} weight={600}>{money(amount, currency)}</SvgText>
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
        {template.labels.slice(0, 4).map((label, index) => {
          const x = 155 + index * 298;
          return (
            <g key={label}>
              <circle cx={x} cy={390} r={25} fill={index === 3 ? accent : pale} />
              <circle cx={x} cy={390} r={8} fill={index === 3 ? "#fff" : accent} />
              <SvgText x={x} y={449} size={textSize(template.values[index] ?? "", 22, 185)} fill={ink} weight={700} anchor="middle">{displayValue(template.values[index] ?? "", currency)}</SvgText>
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
      return template.labels.slice(0, 3).map((label, index) => {
        const y = 282 + index * 153;
        const monthly = takeHome * safeNumber(template.values[index] ?? "0") / 100;
        return (
          <g key={label}>
            <rect x={cardX} y={y} width={cardWidth} height={132} rx={14} fill={index === 0 ? pale : "#fff"} stroke="#e9eeea" />
            <rect x={cardX} y={y} width={8} height={132} rx={4} fill={colors[index]} />
            <SvgText x={cardX + 28} y={y + 35} size={12} fill={muted} weight={700}>{label.toUpperCase()}</SvgText>
            <SvgText x={cardX + 28} y={y + 79} size={30} fill={ink} weight={700}>{template.values[index] ?? "0%"}</SvgText>
            <SvgText x={cardX + 340} y={y + 80} size={17} fill={accentText} weight={600} anchor="end">{money(monthly, currency)}</SvgText>
          </g>
        );
      });
    }
    if (template.id === "emergency") {
      return template.labels.slice(0, 6).map((label, index) => {
        const y = 271 + index * 82;
        return (
          <g key={label}>
            <rect x={cardX} y={y} width={cardWidth} height={67} rx={11} fill={index === 5 ? pale : "#fff"} stroke="#e9eeea" />
            <circle cx={cardX + 24} cy={y + 24} r={12} fill={index === 5 ? accent : pale} />
            <SvgText x={cardX + 24} y={y + 24} size={9} fill={index === 5 ? "#fff" : accentText} weight={700} anchor="middle">{String(index + 1).padStart(2, "0")}</SvgText>
            <SvgText x={cardX + 49} y={y + 25} size={textSize(label, 12, 180)} fill={muted} weight={600}>{label}</SvgText>
            <SvgText x={cardX + 49} y={y + 48} size={15} fill={ink} weight={700}>{displayValue(template.values[index] ?? "", currency)}</SvgText>
            <rect x={cardX + 246} y={y + 43} width={105} height={5} rx={3} fill="#edf0ed" />
            <rect x={cardX + 246} y={y + 43} width={105 * (index + 1) / 6} height={5} rx={3} fill={accent} />
          </g>
        );
      });
    }
    if (template.id === "debt") {
      return [
        { y: 292, label: template.labels[0] ?? "Snowball", amount: displayValue(template.values[0] ?? "$2,400", currency), detail: "Build momentum with each payoff.", color: pale, caption: "SMALLEST BALANCE FIRST" },
        { y: 537, label: template.labels[1] ?? "Avalanche", amount: displayValue(template.values[1] ?? "19.9%", currency), detail: "Prioritize the highest rate.", color: "#f7f3e8", caption: "HIGHEST INTEREST FIRST" },
      ].map((item) => (
        <g key={item.label}>
          <rect x={cardX} y={item.y} width={cardWidth} height={212} rx={15} fill={item.color} />
          <SvgText x={cardX + 23} y={item.y + 35} size={11} fill={accentText} weight={700} letterSpacing={1}>{item.label.toUpperCase()}</SvgText>
          <SvgText x={cardX + 23} y={item.y + 75} size={10} fill={muted} weight={600}>{item.caption}</SvgText>
          <SvgText x={cardX + 23} y={item.y + 125} size={31} fill={ink} weight={700}>{item.amount}</SvgText>
          <SvgText x={cardX + 23} y={item.y + 163} size={12} fill={ink} weight={600}>{item.detail}</SvgText>
          <SvgText x={cardX + 23} y={item.y + 189} size={10} fill={muted}>A strategy to explore with your budget</SvgText>
        </g>
      ));
    }
    if (template.id === "compound") {
      return (
        <>
          <rect x={cardX} y={275} width={cardWidth} height={110} rx={14} fill={pale} />
          <SvgText x={cardX + 20} y={307} size={10} fill={accentText} weight={700} letterSpacing={1}>POTENTIAL VALUE</SvgText>
          <SvgText x={cardX + 20} y={349} size={30} fill={ink} weight={700}>{money(futureValue, currency)}</SvgText>
          <rect x={cardX} y={405} width={cardWidth} height={258} rx={14} fill="#fff" stroke="#e9eeea" />
          {[0, 1, 2, 3].map((index) => <line key={index} x1={cardX + 25} x2={cardX + 350} y1={462 + index * 46} y2={462 + index * 46} stroke="#edf0ed" />)}
          <path d={growthPath(compoundPrincipal, compoundRate, compoundYears, cardX + 28, 470, 315, 165)} fill="none" stroke={accent} strokeWidth={4} strokeLinecap="round" />
          <rect x={cardX} y={682} width={cardWidth} height={116} rx={14} fill="#fff" stroke="#e9eeea" />
          <SvgText x={cardX + 20} y={716} size={10} fill={muted} weight={700}>STARTING AMOUNT</SvgText>
          <SvgText x={cardX + 20} y={757} size={21} fill={ink} weight={700}>{displayValue(template.values[0] ?? "$10,000", currency)}</SvgText>
          <SvgText x={cardX + 225} y={716} size={10} fill={muted} weight={700}>ANNUAL RETURN</SvgText>
          <SvgText x={cardX + 225} y={757} size={21} fill={ink} weight={700}>{template.values[1] ?? "8%"}</SvgText>
        </>
      );
    }
    if (template.id === "paycheck") {
      return template.labels.slice(0, 4).map((label, index) => {
        const y = 282 + index * 132;
        const amount = takeHome * safeNumber(template.values[index] ?? "0") / 100;
        const colors = [accent, warm, blue, mixColor(accent, "#d8b8b2", 0.45)];
        return (
          <g key={label}>
            <rect x={cardX} y={y} width={cardWidth} height={112} rx={12} fill={index === 0 ? pale : "#fff"} stroke="#e9eeea" />
            <rect x={cardX} y={y} width={7} height={112} rx={4} fill={colors[index]} />
            <SvgText x={cardX + 24} y={y + 30} size={textSize(label, 13, 190)} fill={muted} weight={700}>{label.toUpperCase()}</SvgText>
            <SvgText x={cardX + 24} y={y + 72} size={26} fill={ink} weight={700}>{template.values[index] ?? "0%"}</SvgText>
            <SvgText x={cardX + 351} y={y + 72} size={15} fill={accentText} weight={600} anchor="end">{money(amount, currency)}</SvgText>
          </g>
        );
      });
    }
    return template.labels.slice(0, 4).map((label, index) => {
      const y = 292 + index * 129;
      return (
        <g key={label}>
          <rect x={cardX} y={y} width={cardWidth} height={108} rx={13} fill={index === 3 ? pale : "#fff"} stroke="#e9eeea" />
          <circle cx={cardX + 38} cy={y + 54} r={18} fill={index === 3 ? accent : pale} />
          <SvgText x={cardX + 38} y={y + 54} size={12} fill={index === 3 ? "#fff" : accentText} weight={700} anchor="middle">{index + 1}</SvgText>
          <SvgText x={cardX + 72} y={y + 40} size={12} fill={muted} weight={600}>{label}</SvgText>
          <SvgText x={cardX + 72} y={y + 72} size={20} fill={ink} weight={700}>{template.values[index] ?? ""}</SvgText>
        </g>
      );
    });
  }

  return (
    <svg
      ref={svgRef}
      className="diagram-svg"
      xmlns="http://www.w3.org/2000/svg"
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={template.title}
    >
      <rect width={width} height={height} fill={paper} />
      <circle cx={isPortrait ? 447 : 1152} cy={isPortrait ? 815 : 620} r={isPortrait ? 112 : 84} fill={pale} opacity=".42" />
      {renderHeader()}
      {isPortrait ? renderPortraitBody() : renderLandscapeBody()}
      <SvgText x={isPortrait ? 50 : 76} y={isPortrait ? 827 : 633} size={9} fill={muted}>EDUCATIONAL EXAMPLE · YOUR NUMBERS MAY VARY</SvgText>
      <SvgText x={isPortrait ? 430 : 1122} y={isPortrait ? 827 : 633} size={9} fill={accentText} weight={700} anchor="end">MINTFRAME</SvgText>
    </svg>
  );
}
