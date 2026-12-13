"use client";

import {
  ArrowDownToLine,
  ArrowRight,
  ChevronDown,
  CircleHelp,
  Clapperboard,
  Copy,
  FileImage,
  FileText,
  LayoutTemplate,
  LoaderCircle,
  LockKeyhole,
  MessageSquareText,
  Palette,
  Plus,
  Sparkles,
  WandSparkles,
} from "lucide-react";
import { useMemo, useRef, useState } from "react";
import type { FormEvent } from "react";
import { FinanceDiagram } from "@/app/components/diagram";
import {
  getTemplate,
  sampleScripts,
  templates,
  type DiagramRatio,
  type FrameworkTemplate,
  type TemplateId,
} from "@/lib/templates";

const sampleOptions: { id: keyof typeof sampleScripts; label: string }[] = [
  { id: "budget", label: "50 / 30 / 20 budget" },
  { id: "emergency", label: "Emergency fund" },
  { id: "compound", label: "Compound growth" },
];

const accentPresets = ["#4f8065", "#b5734f", "#547c9e", "#6e6694"];
const paperPresets = ["#f5f2e9", "#f7f0e7", "#edf3f5", "#f0eff7"];

function safeFileName(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 55) || "finance-framework";
}

function downloadFile(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1200);
}

export function Studio() {
  const svgRef = useRef<SVGSVGElement>(null);
  const [template, setTemplate] = useState<FrameworkTemplate>(() => getTemplate("budget"));
  const [script, setScript] = useState<string>(sampleScripts.budget);
  const [accent, setAccent] = useState(accentPresets[0]);
  const [paper, setPaper] = useState(paperPresets[0]);
  const [ratio, setRatio] = useState<DiagramRatio>("landscape");
  const [currency, setCurrency] = useState("$");
  const [isParsing, setIsParsing] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [parseSource, setParseSource] = useState<"mock" | "live" | "template" | null>("template");

  const activeTemplate = useMemo(
    () => templates.find((item) => item.id === template.id),
    [template.id],
  );
  const selectedSample = sampleOptions.find(({ id }) => sampleScripts[id] === script)?.id ?? "";
  const canvasWidth = ratio === "landscape" ? 1200 : 480;
  const canvasHeight = ratio === "landscape" ? 675 : 854;

  function loadTemplate(id: TemplateId) {
    setTemplate(getTemplate(id));
    setError("");
    setNotice("");
    setParseSource("template");
  }

  function updateTemplate<K extends "title" | "subtitle">(key: K, value: string) {
    setTemplate((current) => ({ ...current, [key]: value }));
  }

  function updateItem(index: number, key: "labels" | "values", value: string) {
    setTemplate((current) => ({
      ...current,
      [key]: current[key].map((item, itemIndex) => itemIndex === index ? value : item),
    }));
  }

  function loadSampleScript(id: keyof typeof sampleScripts) {
    setScript(sampleScripts[id]);
    setError("");
    setNotice(`${sampleOptions.find((item) => item.id === id)?.label} sample loaded. Generate a framework to parse it.`);
    setParseSource(null);
  }

  async function generateFramework(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (script.trim().length < 10) {
      setError("Add at least 10 characters so the parser has something to work with.");
      return;
    }
    setIsParsing(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/parse-script", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ script: script.trim() }),
      });
      const result: { template?: FrameworkTemplate; source?: "mock" | "live"; error?: string } = await response.json();
      if (!response.ok || !result.template) throw new Error(result.error ?? "Could not create a framework.");
      setTemplate(result.template);
      setParseSource(result.source ?? "mock");
      setNotice("Script turned into an editable visual framework.");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not create a framework.");
    } finally {
      setIsParsing(false);
    }
  }

  async function exportDiagram(format: "svg" | "png") {
    const source = svgRef.current;
    if (!source) {
      setError("The diagram is not ready to export yet.");
      return;
    }
    setIsExporting(true);
    setError("");
    setNotice("");
    const baseName = safeFileName(template.title);
    try {
      const clone = source.cloneNode(true) as SVGSVGElement;
      clone.removeAttribute("class");
      clone.removeAttribute("role");
      clone.removeAttribute("aria-label");
      clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
      clone.setAttribute("width", String(canvasWidth));
      clone.setAttribute("height", String(canvasHeight));
      const markup = new XMLSerializer().serializeToString(clone);
      const svgBlob = new Blob([`<?xml version="1.0" encoding="UTF-8"?>\n${markup}`], {
        type: "image/svg+xml;charset=utf-8",
      });

      if (format === "svg") {
        downloadFile(svgBlob, `${baseName}.svg`);
      } else {
        const svgUrl = URL.createObjectURL(svgBlob);
        try {
          const image = new Image();
          await new Promise<void>((resolve, reject) => {
            image.onload = () => resolve();
            image.onerror = () => reject(new Error("Could not render the diagram as an image."));
            image.src = svgUrl;
          });
          const scale = 2;
          const canvas = document.createElement("canvas");
          canvas.width = canvasWidth * scale;
          canvas.height = canvasHeight * scale;
          const context = canvas.getContext("2d");
          if (!context) throw new Error("PNG export is not supported in this browser.");
          context.drawImage(image, 0, 0, canvas.width, canvas.height);
          const pngBlob = await new Promise<Blob>((resolve, reject) => {
            canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error("Could not create the PNG file.")), "image/png");
          });
          downloadFile(pngBlob, `${baseName}-2x.png`);
        } finally {
          URL.revokeObjectURL(svgUrl);
        }
      }
      setNotice(`${format.toUpperCase()} exported at ${canvasWidth * (format === "png" ? 2 : 1)} × ${canvasHeight * (format === "png" ? 2 : 1)}.`);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Export failed. Try again.");
    } finally {
      setIsExporting(false);
    }
  }

  return (
    <div className="studio-app">
      <aside className="studio-sidebar">
        <a className="studio-brand" href="#" aria-label="Mintframe home">
          <span className="brand-symbol"><Clapperboard size={19} /></span>
          <span>mintframe<span className="brand-dot">.</span></span>
        </a>
        <div className="workspace-switch"><span className="workspace-avatar">M</span><span><strong>My creator studio</strong><small>Personal workspace</small></span><ChevronDown size={15} /></div>
        <div className="sidebar-label">WORKSPACE</div>
        <button className="side-nav-item selected"><Palette size={17} /> Visual studio</button>
        <button className="side-nav-item" onClick={() => document.getElementById("framework-vault")?.scrollIntoView({ behavior: "smooth" })}><LayoutTemplate size={17} /> Template vault <span className="template-count">06</span></button>
        <div className="sidebar-divider" />
        <div className="vault-heading"><span className="sidebar-label">QUICK START</span><button aria-label="Browse templates" onClick={() => document.getElementById("template-vault")?.scrollIntoView({ behavior: "smooth" })}><Plus size={15} /></button></div>
        <div className="sidebar-templates" id="template-vault">
          {templates.map((item, index) => (
            <button key={item.id} className={`template-nav ${template.id === item.id ? "active" : ""}`} onClick={() => loadTemplate(item.id)}>
              <span className={`template-mini mini-${item.id}`}><span /></span>
              <span className="template-nav-copy"><strong>{item.title}</strong><small>{item.category}</small></span>
              {template.id === item.id && <span className="template-selected-dot" />}
              {index === 0 && <span className="sr-only">Selected</span>}
            </button>
          ))}
        </div>
        <div className="sidebar-bottom">
          <div className="upgrade-card"><span className="upgrade-icon"><Sparkles size={16} /></span><strong>Made for scroll-stopping stories.</strong><p>Clear visuals make good money ideas easier to remember.</p><span className="upgrade-tag">FREE CREATOR WORKSPACE</span></div>
          <div className="sidebar-profile"><span className="profile-picture">JC</span><span><strong>Jamie Chen</strong><small>Finance creator</small></span><ChevronDown size={15} /></div>
        </div>
      </aside>

      <main className="studio-main">
        <header className="studio-topbar">
          <div className="topbar-crumb"><span>Creator studio</span><span className="crumb-slash">/</span><strong>Visual framework</strong></div>
          <div className="topbar-tools"><span className="save-status"><span className="save-dot" /> Live preview synced</span><button className="avatar-small" aria-label="Jamie Chen profile">JC</button></div>
        </header>
        <div className="studio-content">
          <div className="studio-heading">
            <div><span className="studio-eyebrow">YOUR IDEAS, MADE VISUAL</span><h1>Script to visual, in a few clicks.</h1><p>Paste a money script, pick a framework, and create something worth saving.</p></div>
            <div className="heading-badge"><LockKeyhole size={13} /> Private workspace</div>
          </div>

          <form className="script-composer" onSubmit={generateFramework}>
            <div className="composer-heading">
              <div className="composer-label"><span className="composer-icon"><MessageSquareText size={17} /></span><span><strong>Start with your script</strong><small>Turn the important idea into a visual framework</small></span></div>
              <label className="sample-picker"><span>TRY A SAMPLE</span><select aria-label="Choose a sample script" value={selectedSample} onChange={(event) => { if (event.target.value) loadSampleScript(event.target.value as keyof typeof sampleScripts); }}><option value="">Choose sample…</option>{sampleOptions.map((sample) => <option key={sample.id} value={sample.id}>{sample.label}</option>)}</select><ChevronDown size={13} /></label>
            </div>
            <textarea aria-label="Finance script" value={script} onChange={(event) => { setScript(event.target.value); setError(""); setNotice(""); setParseSource(null); }} maxLength={10000} placeholder="Paste a YouTube script, newsletter, or a few bullet points about your money idea…" />
            <div className="composer-footer"><span>{script.length.toLocaleString()} / 10,000 characters · Local demo parser unless AI is configured</span><button className="generate-button" type="submit" disabled={isParsing || script.trim().length < 10}>{isParsing ? <LoaderCircle size={16} className="spin" /> : <WandSparkles size={16} />}{isParsing ? "Making your framework…" : "Generate framework"}<ArrowRight size={15} /></button></div>
            {error && <p className="message-error" role="alert">{error}</p>}
            {notice && <p className="message-success" role="status">{notice}</p>}
          </form>

          <div className="editor-toolbar">
            <div className="editor-title"><span className="document-icon"><FileText size={16} /></span><span><strong>{template.title}</strong><small>{activeTemplate?.description} · <span className={parseSource === "live" ? "live-source" : ""}>{parseSource === "live" ? "AI draft" : parseSource === "mock" ? "Demo parser" : "Template"}</span></small></span></div>
            <div className="export-actions"><button className="export-button secondary" onClick={() => exportDiagram("svg")} disabled={isExporting}><FileText size={15} /> Export SVG</button><button className="export-button primary" onClick={() => exportDiagram("png")} disabled={isExporting}>{isExporting ? <LoaderCircle size={15} className="spin" /> : <ArrowDownToLine size={15} />} Export PNG</button></div>
          </div>

          <div className="editor-layout">
            <section className="canvas-workspace" aria-label="Diagram preview">
              <div className="canvas-topline"><span><span className="canvas-live-dot" /> LIVE PREVIEW</span><span>{ratio === "landscape" ? "16:9 · YouTube" : "9:16 · Shorts / Reels"}</span></div>
              <div className={`canvas-frame ${ratio}`} style={{ aspectRatio: `${canvasWidth} / ${canvasHeight}` }}>
                <FinanceDiagram template={template} accent={accent} paper={paper} currency={currency} ratio={ratio} svgRef={svgRef} />
              </div>
              <div className="canvas-caption"><span><Sparkles size={13} /> Preview updates as you edit</span><button onClick={() => exportDiagram("png")} disabled={isExporting}><FileImage size={14} /> Save image</button></div>
            </section>

            <aside className="inspector-panel">
              <div className="inspector-heading"><div><span className="studio-eyebrow">MAKE IT YOURS</span><h2>Customize</h2></div><button className="reset-button" onClick={() => { setTemplate(getTemplate(template.id)); setAccent(accentPresets[0]); setPaper(paperPresets[0]); setRatio("landscape"); setCurrency("$"); setNotice("Template styling reset."); }}>Reset</button></div>
              <div className="inspector-section"><label className="control-label" htmlFor="diagram-title">Title</label><input id="diagram-title" className="text-control" value={template.title} maxLength={60} onChange={(event) => updateTemplate("title", event.target.value)} /><label className="control-label subtitle-label" htmlFor="diagram-subtitle">Subtitle</label><input id="diagram-subtitle" className="text-control" value={template.subtitle} maxLength={100} onChange={(event) => updateTemplate("subtitle", event.target.value)} /></div>
              <div className="inspector-section"><div className="control-heading"><span className="control-label">Aspect ratio</span><CircleHelp size={13} /></div><div className="ratio-options"><button className={ratio === "landscape" ? "ratio-option active" : "ratio-option"} onClick={() => setRatio("landscape")}><span className="ratio-shape landscape-shape" />16:9</button><button className={ratio === "portrait" ? "ratio-option active" : "ratio-option"} onClick={() => setRatio("portrait")}><span className="ratio-shape portrait-shape" />9:16</button></div></div>
              <div className="inspector-section"><span className="control-label">Color palette</span><div className="color-control-row"><div className="color-field"><label htmlFor="accent-color">Accent</label><input id="accent-color" type="color" value={accent} onChange={(event) => setAccent(event.target.value)} /><span>{accent.toUpperCase()}</span></div><div className="color-field"><label htmlFor="paper-color">Canvas</label><input id="paper-color" type="color" value={paper} onChange={(event) => setPaper(event.target.value)} /><span>{paper.toUpperCase()}</span></div></div><div className="color-swatches">{accentPresets.map((color) => <button key={color} className={accent === color ? "swatch selected" : "swatch"} style={{ backgroundColor: color }} onClick={() => setAccent(color)} aria-label={`Set accent color ${color}`} />)}</div></div>
              <div className="inspector-section"><div className="control-heading"><span className="control-label">Currency symbol</span></div><div className="currency-options">{["$", "€", "£", "¥"].map((item) => <button key={item} className={currency === item ? "currency-option active" : "currency-option"} onClick={() => setCurrency(item)} aria-label={`Set currency ${item}`}>{item}</button>)}<input aria-label="Custom currency symbol" className="custom-currency" maxLength={3} value={["$", "€", "£", "¥"].includes(currency) ? "" : currency} placeholder="Other" onChange={(event) => setCurrency(event.target.value || "$")} /></div></div>
              {(template.id === "budget" || template.id === "paycheck") && <div className="inspector-section"><label className="control-label" htmlFor="take-home-amount">Monthly take-home</label><input id="take-home-amount" className="text-control" value={template.baseAmount ?? "$5,000"} maxLength={24} onChange={(event) => setTemplate((current) => ({ ...current, baseAmount: event.target.value }))} /></div>}
              <div className="inspector-section values-section"><div className="control-heading"><span className="control-label">Labels & numbers</span><span className="field-count">{template.values.length} fields</span></div><div className="value-list">{template.labels.map((label, index) => <div className="value-row" key={`${index}-${label}`}><label className="sr-only" htmlFor={`label-${index}`}>Label {index + 1}</label><input id={`label-${index}`} className="label-control" value={label} maxLength={34} onChange={(event) => updateItem(index, "labels", event.target.value)} /><label className="sr-only" htmlFor={`value-${index}`}>Number {index + 1}</label><input id={`value-${index}`} className="number-control" value={template.values[index] ?? ""} maxLength={24} onChange={(event) => updateItem(index, "values", event.target.value)} /></div>)}</div></div>
              <div className="inspector-tip"><span><Sparkles size={14} /></span><p>Keep labels short so your framework stays easy to scan on a phone.</p></div>
            </aside>
          </div>

          <section className="vault-section" id="framework-vault"><div className="vault-section-heading"><div><span className="studio-eyebrow">START WITH A PROVEN STORY</span><h2>Framework vault <span>6 ready-to-edit templates</span></h2></div><button onClick={() => document.getElementById("template-vault")?.scrollIntoView({ behavior: "smooth" })}>Browse all <ArrowRight size={14} /></button></div><div className="vault-grid">{templates.map((item) => <button key={item.id} className={`vault-card ${template.id === item.id ? "active" : ""}`} onClick={() => loadTemplate(item.id)}><span className={`vault-preview preview-${item.id}`}><span /><i /><b /></span><span className="vault-card-info"><strong>{item.title}</strong><small>{item.category}</small></span><span className="vault-open"><Copy size={14} /></span></button>)}</div></section>
          <footer className="studio-footer"><span><span className="save-dot" /> Private by default · No account data connected</span><span>Educational visuals only · Not financial advice</span></footer>
        </div>
      </main>
    </div>
  );
}
