"use client";

import {
  ArrowDown,
  ArrowDownToLine,
  ArrowRight,
  ArrowUp,
  ChevronDown,
  Clapperboard,
  Copy,
  FileImage,
  FileText,
  Film,
  LayoutTemplate,
  LoaderCircle,
  LockKeyhole,
  MessageSquareText,
  Palette,
  Play,
  Plus,
  Sparkles,
  Trash2,
  WandSparkles,
  X,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import type { FormEvent } from "react";
import { FinanceDiagram } from "@/app/components/diagram";
import {
  brandPresets,
  currencyOptions,
  fontPairingOptions,
  isBrandKit,
  type BrandKit,
} from "@/lib/brand";
import {
  compoundProjection,
  formatAnimatedValue,
  formatMoney,
  monthsToPayoff,
  parseFinanceAmount,
  updateMathValues,
} from "@/lib/finance-math";
import {
  getTemplate,
  getTemplateId,
  sampleScripts,
  templates,
  type DiagramRatio,
  type FrameworkTemplate,
  type TemplateId,
} from "@/lib/templates";
import {
  createStoryboard,
  type SceneKind,
  type StoryboardScene,
} from "@/lib/storyboard";

const sampleOptions: { id: keyof typeof sampleScripts; label: string }[] = [
  { id: "longform", label: "60-second story · multi-scene" },
  { id: "budget", label: "50 / 30 / 20 budget" },
  { id: "emergency", label: "Emergency fund" },
  { id: "compound", label: "Compound growth" },
];

const accentPresets = ["#4f8065", "#b5734f", "#547c9e", "#6e6694"];
const DRAFT_KEY = "mintframe-storyboard-draft-v2";
const BRAND_KITS_KEY = "mintframe-brand-kits-v1";
const PLAN_KEY = "fvs-gumroad-license-v1";
const FREE_EXPORTS_KEY = "fvs-free-exports-v1";
const TRIAL_KEY = "fvs-pro-trial-v1";
const FREE_EXPORT_LIMIT = 3;
const checkoutUrl = process.env.NEXT_PUBLIC_CHECKOUT_URL || "https://zainamjad3.gumroad.com/l/fxfvog";
type ParseSource = "mock" | "template" | "storyboard";

async function verifyGumroadLicense(licenseKey: string) {
  const response = await fetch("/api/verify-license", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ licenseKey }),
  });
  const result: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    const message = typeof result === "object" && result !== null && "error" in result &&
      typeof result.error === "string"
      ? result.error
      : "Gumroad could not verify this license. Please try again.";
    throw new Error(message);
  }

  return typeof result === "object" && result !== null && "valid" in result && result.valid === true;
}

function currentMonthKey() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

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

function createScene(template: FrameworkTemplate, id = `scene-${Date.now()}`, kind: SceneKind = "framework"): StoryboardScene {
  return {
    id,
    label: kind === "framework" ? template.category : kind === "hook" ? "Hook" : "Key takeaway",
    kind,
    template: {
      ...template,
      labels: [...template.labels],
      values: [...template.values],
    },
  };
}

function isFrameworkTemplate(value: unknown): value is FrameworkTemplate {
  if (typeof value !== "object" || value === null) return false;
  const template = value as Partial<FrameworkTemplate>;
  return getTemplateId(template.id) !== null &&
    typeof template.title === "string" &&
    typeof template.subtitle === "string" &&
    typeof template.category === "string" &&
    typeof template.description === "string" &&
    Array.isArray(template.labels) &&
    template.labels.every((item) => typeof item === "string") &&
    Array.isArray(template.values) &&
    template.values.every((item) => typeof item === "string") &&
    (template.baseAmount === undefined || typeof template.baseAmount === "string") &&
    (template.monthlyPayment === undefined || typeof template.monthlyPayment === "string");
}

function isStoryboardScene(value: unknown): value is StoryboardScene {
  if (typeof value !== "object" || value === null) return false;
  const scene = value as Partial<StoryboardScene>;
  return typeof scene.id === "string" &&
    typeof scene.label === "string" &&
    (scene.kind === "hook" || scene.kind === "framework" || scene.kind === "takeaway") &&
    isFrameworkTemplate(scene.template);
}

function getCanvasSize(ratio: DiagramRatio) {
  if (ratio === "portrait") return { width: 480, height: 854 };
  if (ratio === "carousel") return { width: 640, height: 800 };
  return { width: 1200, height: 675 };
}

function fontFamilyFor(brand: BrandKit) {
  return fontPairingOptions.find((option) => option.value === brand.font)?.family ?? "Arial, Helvetica, sans-serif";
}

function createSvgBlob(
  source: SVGSVGElement,
  ratio: DiagramRatio,
  transparent: boolean,
  progress = 1,
  includeWatermark = false,
) {
  const { width, height } = getCanvasSize(ratio);
  const clone = source.cloneNode(true) as SVGSVGElement;
  clone.removeAttribute("class");
  clone.removeAttribute("role");
  clone.removeAttribute("aria-label");
  clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  clone.setAttribute("width", String(width));
  clone.setAttribute("height", String(height));

  if (transparent) clone.querySelector('[data-background="true"]')?.remove();

  if (includeWatermark) {
    const watermark = document.createElementNS("http://www.w3.org/2000/svg", "text");
    watermark.setAttribute("x", String(width - (width < 600 ? 16 : 24)));
    watermark.setAttribute("y", String(height - (height < 700 ? 14 : 20)));
    watermark.setAttribute("text-anchor", "end");
    watermark.setAttribute("fill", "#26332c");
    watermark.setAttribute("fill-opacity", ".48");
    watermark.setAttribute("font-family", "Arial, Helvetica, sans-serif");
    watermark.setAttribute("font-size", String(width < 600 ? 9 : 11));
    watermark.setAttribute("font-weight", "600");
    watermark.setAttribute("letter-spacing", ".35");
    watermark.textContent = "Made with Finance Visual Studio";
    clone.appendChild(watermark);
  }

  for (const bar of clone.querySelectorAll<SVGRectElement>('[data-animated="bar"]')) {
    const fullWidth = Number(bar.dataset.fullWidth ?? bar.getAttribute("width") ?? 0);
    bar.setAttribute("width", String(Math.max(0, fullWidth * progress)));
  }
  for (const text of clone.querySelectorAll<SVGTextElement>("[data-count-to]")) {
    const target = Number(text.dataset.countTo);
    const currency = text.dataset.countCurrency;
    const suffix = text.dataset.countSuffix ?? "";
    if (Number.isFinite(target)) {
      text.textContent = formatAnimatedValue(target, currency, suffix, progress);
    }
  }
  for (const path of clone.querySelectorAll<SVGPathElement>('[data-animated="path"]')) {
    try {
      const sourcePath = source.querySelector<SVGPathElement>('[data-animated="path"]');
      const length = sourcePath?.getTotalLength() ?? 0;
      if (length > 0) {
        path.setAttribute("stroke-dasharray", String(length));
        path.setAttribute("stroke-dashoffset", String(length * (1 - progress)));
      }
    } catch {
      path.setAttribute("opacity", String(progress));
    }
  }

  const markup = new XMLSerializer().serializeToString(clone);
  return new Blob([`<?xml version="1.0" encoding="UTF-8"?>\n${markup}`], {
    type: "image/svg+xml;charset=utf-8",
  });
}

async function createPngBlob(svgBlob: Blob, ratio: DiagramRatio, scale = 2) {
  const { width, height } = getCanvasSize(ratio);
  const url = URL.createObjectURL(svgBlob);
  try {
    const image = new Image();
    await new Promise<void>((resolve, reject) => {
      image.onload = () => resolve();
      image.onerror = () => reject(new Error("Could not render the diagram as a PNG."));
      image.src = url;
    });
    const canvas = document.createElement("canvas");
    canvas.width = width * scale;
    canvas.height = height * scale;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("PNG export is not supported in this browser.");
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    return await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error("Could not create the PNG file.")), "image/png");
    });
  } finally {
    URL.revokeObjectURL(url);
  }
}

function buildAnimatedFrame(
  context: CanvasRenderingContext2D,
  image: HTMLImageElement,
  source: SVGSVGElement,
  progress: number,
  width: number,
  height: number,
  fontFamily: string,
) {
  context.clearRect(0, 0, width, height);
  context.drawImage(image, 0, 0, width, height);

  for (const rect of source.querySelectorAll<SVGRectElement>('[data-animated="bar"]')) {
    const x = Number(rect.getAttribute("x") ?? 0);
    const y = Number(rect.getAttribute("y") ?? 0);
    const fullWidth = Number(rect.dataset.fullWidth ?? rect.getAttribute("width") ?? 0);
    const rectHeight = Number(rect.getAttribute("height") ?? 0);
    context.fillStyle = rect.getAttribute("fill") ?? "#4f8065";
    context.fillRect(x, y, fullWidth * progress, rectHeight);
  }

  for (const text of source.querySelectorAll<SVGTextElement>("[data-count-to]")) {
    const target = Number(text.dataset.countTo);
    if (!Number.isFinite(target)) continue;
    const currency = text.dataset.countCurrency;
    const suffix = text.dataset.countSuffix ?? "";
    const value = formatAnimatedValue(target, currency, suffix, progress);
    context.fillStyle = text.getAttribute("fill") ?? "#26362f";
    context.font = `${text.getAttribute("font-weight") ?? "400"} ${text.getAttribute("font-size") ?? "18"}px ${fontFamily}`;
    context.textBaseline = "middle";
    context.textAlign = text.getAttribute("text-anchor") === "middle"
      ? "center"
      : text.getAttribute("text-anchor") === "end"
        ? "right"
        : "left";
    context.fillText(value, Number(text.getAttribute("x") ?? 0), Number(text.getAttribute("y") ?? 0));
  }

  for (const path of source.querySelectorAll<SVGPathElement>('[data-animated="path"]')) {
    const points = [...(path.getAttribute("d") ?? "").matchAll(/[ML]\s*(-?[\d.]+)\s+(-?[\d.]+)/g)]
      .map((match) => ({ x: Number(match[1]), y: Number(match[2]) }));
    if (points.length < 2) continue;
    const visibleSegments = Math.max(0, (points.length - 1) * progress);
    context.beginPath();
    context.moveTo(points[0].x, points[0].y);
    for (let index = 1; index < points.length; index += 1) {
      const segmentProgress = Math.min(1, Math.max(0, visibleSegments - (index - 1)));
      if (segmentProgress <= 0) break;
      const point = points[index];
      const previous = points[index - 1];
      context.lineTo(previous.x + (point.x - previous.x) * segmentProgress, previous.y + (point.y - previous.y) * segmentProgress);
      if (segmentProgress < 1) break;
    }
    context.strokeStyle = path.getAttribute("stroke") ?? "#4f8065";
    context.lineWidth = Number(path.getAttribute("stroke-width") ?? 4);
    context.lineCap = "round";
    context.lineJoin = "round";
    context.stroke();
  }
}

export function Studio() {
  const svgRef = useRef<SVGSVGElement>(null);
  const exportSvgRefs = useRef<Record<string, SVGSVGElement | null>>({});
  const animationFrame = useRef<number | null>(null);
  const [scenes, setScenes] = useState<StoryboardScene[]>([createScene(getTemplate("budget"), "starter-scene")]);
  const [activeSceneId, setActiveSceneId] = useState("starter-scene");
  const [script, setScript] = useState<string>(sampleScripts.longform);
  const [brand, setBrand] = useState<BrandKit>(brandPresets[1]);
  const [brandKits, setBrandKits] = useState<BrandKit[]>(brandPresets);
  const [brandKitName, setBrandKitName] = useState("");
  const [isBrandDrawerOpen, setIsBrandDrawerOpen] = useState(false);
  const [ratio, setRatio] = useState<DiagramRatio>("landscape");
  const [transparentBackground, setTransparentBackground] = useState(false);
  const [animationProgress, setAnimationProgress] = useState(1);
  const [isAnimating, setIsAnimating] = useState(false);
  const [isParsing, setIsParsing] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [parseSource, setParseSource] = useState<ParseSource>("template");
  const [isHydrated, setIsHydrated] = useState(false);
  const [storageWarning, setStorageWarning] = useState("");
  const [isPro, setIsPro] = useState(false);
  const [savedLicenseKey, setSavedLicenseKey] = useState("");
  const [isVerifyingLicense, setIsVerifyingLicense] = useState(false);
  const [trialUntil, setTrialUntil] = useState(0);
  const [isTrialActive, setIsTrialActive] = useState(false);
  const [trialUsed, setTrialUsed] = useState(false);
  const [removeWatermark, setRemoveWatermark] = useState(false);
  const [currentMonth, setCurrentMonth] = useState("");
  const [freeExports, setFreeExports] = useState({ month: "", used: 0 });
  const [isUpgradeModalOpen, setIsUpgradeModalOpen] = useState(false);
  const [upgradeFeature, setUpgradeFeature] = useState("");
  const [licenseKey, setLicenseKey] = useState("");
  const [licenseError, setLicenseError] = useState("");
  const [toast, setToast] = useState("");
  const [isBannerVisible, setIsBannerVisible] = useState(true);

  const activeScene = scenes.find((scene) => scene.id === activeSceneId) ?? scenes[0];
  const template = activeScene?.template ?? getTemplate("budget");
  const activeTemplate = useMemo(
    () => templates.find((item) => item.id === template.id),
    [template.id],
  );
  const selectedSample = sampleOptions.find(({ id }) => sampleScripts[id] === script)?.id ?? "";
  const canvasSize = getCanvasSize(ratio);
  const isProUnlocked = isPro || isTrialActive;
  const effectiveFreeExportUsed = freeExports.month === currentMonth ? freeExports.used : 0;
  const remainingFreeExports = Math.max(0, FREE_EXPORT_LIMIT - effectiveFreeExportUsed);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const storedDraft = window.localStorage.getItem(DRAFT_KEY);
        if (storedDraft) {
          const draft: unknown = JSON.parse(storedDraft);
          if (
            typeof draft === "object" &&
            draft !== null &&
            "scenes" in draft &&
            Array.isArray(draft.scenes) &&
            draft.scenes.length > 0 &&
            draft.scenes.length <= 8 &&
            draft.scenes.every(isStoryboardScene) &&
            "activeSceneId" in draft &&
            typeof draft.activeSceneId === "string" &&
            "script" in draft &&
            typeof draft.script === "string" &&
            "ratio" in draft &&
            (draft.ratio === "landscape" || draft.ratio === "portrait" || draft.ratio === "carousel") &&
            "brand" in draft &&
            isBrandKit(draft.brand) &&
            "transparentBackground" in draft &&
            typeof draft.transparentBackground === "boolean"
          ) {
            setScenes(draft.scenes);
            setActiveSceneId(draft.scenes.some((scene) => scene.id === draft.activeSceneId)
              ? draft.activeSceneId
              : draft.scenes[0].id);
            setScript(draft.script.slice(0, 10000));
            setRatio(draft.ratio);
            setBrand(draft.brand);
            setTransparentBackground(draft.transparentBackground);
            setParseSource("storyboard");
          }
        }

        const storedKits = window.localStorage.getItem(BRAND_KITS_KEY);
        if (storedKits) {
          const parsed: unknown = JSON.parse(storedKits);
          if (Array.isArray(parsed) && parsed.every(isBrandKit)) setBrandKits(parsed);
        }

        const storedPlan = window.localStorage.getItem(PLAN_KEY);
        if (storedPlan) {
          const parsed: unknown = JSON.parse(storedPlan);
          if (typeof parsed === "object" && parsed !== null && "licenseKey" in parsed &&
              typeof parsed.licenseKey === "string" && parsed.licenseKey.trim().length > 0) {
            setSavedLicenseKey(parsed.licenseKey.trim());
          }
        }

        const storedTrial = window.localStorage.getItem(TRIAL_KEY);
        if (storedTrial) {
          const parsed: unknown = JSON.parse(storedTrial);
          if (typeof parsed === "object" && parsed !== null && "until" in parsed && "used" in parsed &&
              typeof parsed.until === "number" && typeof parsed.used === "boolean") {
            setTrialUntil(parsed.until);
            setTrialUsed(parsed.used);
            setIsTrialActive(parsed.until > Date.now());
          }
        }

        const storedUsage = window.localStorage.getItem(FREE_EXPORTS_KEY);
        const month = currentMonthKey();
        setCurrentMonth(month);
        if (storedUsage) {
          const parsed: unknown = JSON.parse(storedUsage);
          if (typeof parsed === "object" && parsed !== null && "month" in parsed && "used" in parsed &&
              parsed.month === month && typeof parsed.used === "number") {
            setFreeExports({ month, used: Math.min(FREE_EXPORT_LIMIT, Math.max(0, parsed.used)) });
          } else {
            setFreeExports({ month, used: 0 });
          }
        }
      } catch {
        setStorageWarning("Local storage is unavailable; this session may not persist after refresh.");
      } finally {
        setIsHydrated(true);
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!isHydrated || !savedLicenseKey) return;
    let cancelled = false;

    void (async () => {
      try {
        const valid = await verifyGumroadLicense(savedLicenseKey);
        if (cancelled) return;
        if (valid) {
          setIsPro(true);
          setRemoveWatermark(true);
        } else {
          window.localStorage.removeItem(PLAN_KEY);
          setSavedLicenseKey("");
          setIsPro(false);
          setRemoveWatermark(false);
          setNotice("The saved Gumroad license was not accepted. Enter the key from your receipt to unlock Pro.");
        }
      } catch {
        if (!cancelled) {
          setNotice("Could not recheck your saved Gumroad license. Open Upgrade to Pro and try again.");
        }
      }
    })();

    return () => { cancelled = true; };
  }, [isHydrated, savedLicenseKey]);

  useEffect(() => {
    if (!isHydrated) return;
    try {
      window.localStorage.setItem(DRAFT_KEY, JSON.stringify({
        scenes,
        activeSceneId,
        script,
        ratio,
        brand,
        transparentBackground,
      }));
    } catch {
      window.setTimeout(() => setStorageWarning("Draft storage is full or unavailable. Download your slides to keep a copy."), 0);
    }
  }, [isHydrated, scenes, activeSceneId, script, ratio, brand, transparentBackground]);

  useEffect(() => {
    if (!isHydrated) return;
    try {
      window.localStorage.setItem(BRAND_KITS_KEY, JSON.stringify(brandKits));
    } catch {
      window.setTimeout(() => setStorageWarning("Brand-kit storage is full or unavailable."), 0);
    }
  }, [brandKits, isHydrated]);

  useEffect(() => {
    if (trialUntil <= Date.now()) return;
    const timer = window.setTimeout(() => {
      setTrialUntil(0);
      setIsTrialActive(false);
    }, Math.max(0, trialUntil - Date.now()));
    return () => window.clearTimeout(timer);
  }, [trialUntil]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(""), 3200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => () => {
    if (animationFrame.current !== null) cancelAnimationFrame(animationFrame.current);
  }, []);

  function openUpgradeModal(feature = "") {
    setUpgradeFeature(feature);
    setLicenseError("");
    setIsUpgradeModalOpen(true);
  }

  async function activateLicense() {
    const key = licenseKey.trim();
    if (!key) {
      setLicenseError("Enter the license key from your Gumroad receipt.");
      return;
    }
    setIsVerifyingLicense(true);
    setLicenseError("");
    try {
      const valid = await verifyGumroadLicense(key);
      if (!valid) {
        setLicenseError("That key was not found for this Gumroad product. Check your receipt and try again.");
        return;
      }
      try {
        window.localStorage.setItem(PLAN_KEY, JSON.stringify({ licenseKey: key }));
      } catch {
        setLicenseError("Local storage is unavailable, so this device could not save the license.");
        return;
      }
      setIsPro(true);
      setRemoveWatermark(true);
      setLicenseKey("");
      setLicenseError("");
      setIsUpgradeModalOpen(false);
      setToast("Gumroad license verified. Pro is unlocked in this browser.");
    } catch (caught) {
      setLicenseError(caught instanceof Error ? caught.message : "Gumroad could not verify this license. Try again.");
    } finally {
      setIsVerifyingLicense(false);
    }
  }

  function startTrial() {
    if (trialUsed) {
      setLicenseError("The 5-minute Pro preview has already been used on this device.");
      return;
    }
    const until = Date.now() + 5 * 60 * 1000;
    try {
      window.localStorage.setItem(TRIAL_KEY, JSON.stringify({ used: true, until }));
    } catch {
      setLicenseError("Local storage is unavailable, so the Pro preview could not start.");
      return;
    }
    setTrialUsed(true);
    setTrialUntil(until);
    setIsTrialActive(true);
    setRemoveWatermark(true);
    setLicenseError("");
    setIsUpgradeModalOpen(false);
    setToast("Pro preview active for 5 minutes.");
  }

  function recordFreeExport() {
    const month = currentMonthKey();
    const next = {
      month,
      used: freeExports.month === month ? Math.min(FREE_EXPORT_LIMIT, freeExports.used + 1) : 1,
    };
    setFreeExports(next);
    try {
      window.localStorage.setItem(FREE_EXPORTS_KEY, JSON.stringify(next));
    } catch {
      setStorageWarning("Free export credits could not be saved on this device.");
    }
  }

  function updateActiveTemplate(update: (current: FrameworkTemplate) => FrameworkTemplate) {
    setScenes((currentScenes) => currentScenes.map((scene) => scene.id === activeSceneId
      ? { ...scene, template: updateMathValues(update(scene.template)) }
      : scene));
  }

  function resetActiveScene() {
    const reset = updateMathValues(getTemplate(template.id));
    setScenes((currentScenes) => currentScenes.map((scene) => scene.id === activeSceneId
      ? { ...scene, label: reset.category, kind: "framework", template: reset }
      : scene));
    setNotice("Active scene reset to its template. Your other storyboard scenes are unchanged.");
  }

  function updateTemplate<K extends "title" | "subtitle">(key: K, value: string) {
    updateActiveTemplate((current) => ({ ...current, [key]: value }));
  }

  function updateItem(index: number, key: "labels" | "values", value: string) {
    updateActiveTemplate((current) => ({
      ...current,
      [key]: current[key].map((item, itemIndex) => itemIndex === index ? value : item),
    }));
  }

  function loadTemplate(id: TemplateId) {
    const nextScene = createScene(updateMathValues(getTemplate(id)));
    setScenes([nextScene]);
    setActiveSceneId(nextScene.id);
    setError("");
    setNotice("");
    setParseSource("template");
  }

  function loadSampleScript(id: keyof typeof sampleScripts) {
    setScript(sampleScripts[id]);
    setError("");
    setNotice(`${sampleOptions.find((item) => item.id === id)?.label} sample loaded. Generate a storyboard to split it into scenes.`);
    setParseSource("template");
  }

  function generateFramework(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (script.trim().length < 10) {
      setError("Add at least 10 characters so the splitter has a useful story to work with.");
      return;
    }
    setIsParsing(true);
    setError("");
    setNotice("");
    try {
      const nextScenes = createStoryboard(script.trim()).map((scene) => ({
        ...scene,
        template: updateMathValues(scene.template),
      }));
      setScenes(nextScenes);
      setActiveSceneId(nextScenes[0].id);
      setParseSource("mock");
      setNotice(`Storyboard ready: ${nextScenes.length} ordered, editable scenes. Your draft is saved locally.`);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not create a storyboard.");
    } finally {
      setIsParsing(false);
    }
  }

  function moveScene(sceneId: string, direction: -1 | 1) {
    setScenes((currentScenes) => {
      const index = currentScenes.findIndex((scene) => scene.id === sceneId);
      const target = index + direction;
      if (index < 0 || target < 0 || target >= currentScenes.length) return currentScenes;
      const reordered = [...currentScenes];
      [reordered[index], reordered[target]] = [reordered[target], reordered[index]];
      return reordered;
    });
  }

  function deleteScene(sceneId: string) {
    if (scenes.length <= 1) {
      setError("Keep at least one scene in your storyboard.");
      return;
    }
    const index = scenes.findIndex((scene) => scene.id === sceneId);
    const nextScenes = scenes.filter((scene) => scene.id !== sceneId);
    setScenes(nextScenes);
    if (sceneId === activeSceneId) setActiveSceneId(nextScenes[Math.max(0, index - 1)].id);
    setError("");
  }

  function addScene() {
    if (scenes.length >= 8) {
      setNotice("A storyboard can contain up to 8 scenes.");
      return;
    }
    const nextScene = createScene(template, `scene-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`);
    nextScene.label = "New scene";
    setScenes((currentScenes) => {
      const index = currentScenes.findIndex((scene) => scene.id === activeSceneId);
      const nextScenes = [...currentScenes];
      nextScenes.splice(index + 1, 0, nextScene);
      return nextScenes;
    });
    setActiveSceneId(nextScene.id);
    setNotice("New scene added. Edit its title, labels, and figures in the canvas.");
  }

  function applyBrandKit(kit: BrandKit) {
    setBrand(kit);
    setNotice(`${kit.name} applied to every storyboard scene.`);
  }

  function saveBrandKit() {
    if (!isProUnlocked) {
      openUpgradeModal("Custom Brand Kits");
      return;
    }
    const name = brandKitName.trim();
    if (!name) {
      setError("Give this brand kit a name before saving.");
      return;
    }
    const kit = {
      ...brand,
      id: `kit-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      name: name.slice(0, 36),
    };
    setBrandKits((current) => [...current, kit]);
    setBrand(kit);
    setBrandKitName("");
    setError("");
    setNotice(`Brand kit “${kit.name}” saved in this browser.`);
  }

  function deleteBrandKit(kitId: string) {
    if (brandPresets.some((kit) => kit.id === kitId)) return;
    setBrandKits((current) => current.filter((kit) => kit.id !== kitId));
    if (brand.id === kitId) setBrand((current) => ({ ...current, id: "custom-current", name: "Current custom kit" }));
    setNotice("Saved brand kit removed from this browser.");
  }

  function playAnimation() {
    if (animationFrame.current !== null) cancelAnimationFrame(animationFrame.current);
    setAnimationProgress(0);
    setIsAnimating(true);
    const startedAt = performance.now();
    const animate = (now: number) => {
      const progress = Math.min(1, (now - startedAt) / 2500);
      setAnimationProgress(progress);
      if (progress < 1) {
        animationFrame.current = requestAnimationFrame(animate);
      } else {
        setIsAnimating(false);
        animationFrame.current = null;
      }
    };
    animationFrame.current = requestAnimationFrame(animate);
  }

  async function exportDiagram(format: "svg" | "png") {
    if (format === "png" && !isProUnlocked && effectiveFreeExportUsed >= FREE_EXPORT_LIMIT) {
      openUpgradeModal("Free monthly PNG exports");
      return;
    }
    const source = svgRef.current;
    if (!source) {
      setError("The diagram is not ready to export yet.");
      return;
    }
    setIsExporting(true);
    setError("");
    setNotice("");
    try {
      const svgBlob = createSvgBlob(
        source,
        ratio,
        transparentBackground,
        1,
        format === "png" && !removeWatermark,
      );
      const baseName = safeFileName(template.title);
      if (format === "svg") {
        downloadFile(svgBlob, `${baseName}.svg`);
        setNotice(`SVG exported${transparentBackground ? " with a transparent background" : ""}.`);
      } else {
        const pngBlob = await createPngBlob(svgBlob, ratio);
        downloadFile(pngBlob, `${baseName}-2x.png`);
        if (!isProUnlocked) recordFreeExport();
        setNotice(`2× PNG exported${transparentBackground ? " with alpha transparency" : ""}.`);
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Export failed. Try again.");
    } finally {
      setIsExporting(false);
    }
  }

  async function exportAllSlides() {
    if (!isProUnlocked) {
      openUpgradeModal("Batch ZIP download");
      return;
    }
    setIsExporting(true);
    setError("");
    setNotice("");
    try {
      const { default: JSZip } = await import("jszip");
      const zip = new JSZip();
      for (const [index, scene] of scenes.entries()) {
        const source = exportSvgRefs.current[scene.id];
        if (!source) throw new Error(`Scene ${index + 1} is not ready to export.`);
        const svgBlob = createSvgBlob(source, ratio, transparentBackground);
        const fileBase = `${String(index + 1).padStart(2, "0")}-${safeFileName(scene.template.title)}`;
        zip.file(`${fileBase}.svg`, svgBlob);
        const pngSvgBlob = createSvgBlob(source, ratio, transparentBackground, 1, !removeWatermark);
        zip.file(`${fileBase}-2x.png`, await createPngBlob(pngSvgBlob, ratio));
      }
      zip.file("storyboard.txt", scenes.map((scene, index) =>
        `${String(index + 1).padStart(2, "0")}. ${scene.label} — ${scene.template.title}\n${scene.template.subtitle}`,
      ).join("\n\n"));
      const archive = await zip.generateAsync({ type: "blob", compression: "DEFLATE", compressionOptions: { level: 6 } });
      downloadFile(archive, `${safeFileName(template.title)}-storyboard.zip`);
      setNotice(`${scenes.length} scenes exported as SVG and 2× PNG files in one ZIP.`);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not create the storyboard ZIP.");
    } finally {
      setIsExporting(false);
    }
  }

  async function exportAnimatedVideo() {
    if (!isProUnlocked) {
      openUpgradeModal("Animated WebM export");
      return;
    }
    const source = svgRef.current;
    if (!source) {
      setError("The active diagram is not ready to animate.");
      return;
    }
    if (typeof MediaRecorder === "undefined" || typeof HTMLCanvasElement.prototype.captureStream !== "function") {
      setError("This browser does not support canvas video recording. Try a current version of Chrome, Edge, or Firefox.");
      return;
    }

    setIsExporting(true);
    setError("");
    setNotice("");
    let recorder: MediaRecorder | null = null;
    let stream: MediaStream | null = null;
    let svgUrl: string | null = null;
    try {
      const size = getCanvasSize(ratio);
      const canvas = document.createElement("canvas");
      canvas.width = size.width;
      canvas.height = size.height;
      const context = canvas.getContext("2d");
      if (!context) throw new Error("Canvas video export is not available in this browser.");

      const clone = source.cloneNode(true) as SVGSVGElement;
      clone.removeAttribute("class");
      clone.removeAttribute("role");
      clone.removeAttribute("aria-label");
      clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
      clone.setAttribute("width", String(size.width));
      clone.setAttribute("height", String(size.height));

      for (const bar of clone.querySelectorAll<SVGRectElement>('[data-animated="bar"]')) bar.setAttribute("width", "0");
      for (const text of clone.querySelectorAll<SVGTextElement>("[data-count-to]")) text.textContent = "";
      for (const path of clone.querySelectorAll<SVGPathElement>('[data-animated="path"]')) path.setAttribute("stroke", "none");

      const imageUrl = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(clone)], { type: "image/svg+xml;charset=utf-8" }));
      svgUrl = imageUrl;
      const image = new Image();
      await new Promise<void>((resolve, reject) => {
        image.onload = () => resolve();
        image.onerror = () => reject(new Error("Could not prepare the animated diagram."));
        image.src = imageUrl;
      });

      const supportedTypes = ["video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm"];
      const mimeType = supportedTypes.find((type) => MediaRecorder.isTypeSupported(type));
      stream = canvas.captureStream(24);
      recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
      const chunks: Blob[] = [];
      const complete = new Promise<Blob>((resolve, reject) => {
        if (!recorder) {
          reject(new Error("Could not start the video recorder."));
          return;
        }
        recorder.addEventListener("dataavailable", (event) => {
          if (event.data.size) chunks.push(event.data);
        });
        recorder.addEventListener("stop", () => {
          const video = new Blob(chunks, { type: recorder?.mimeType || "video/webm" });
          if (video.size) resolve(video);
          else reject(new Error("The browser produced an empty video."));
        }, { once: true });
        recorder.addEventListener("error", () => reject(new Error("Video recording failed in this browser.")), { once: true });
      });
      recorder.start(100);

      const frameCount = 60;
      for (let index = 0; index < frameCount; index += 1) {
        const progress = index / (frameCount - 1);
        buildAnimatedFrame(context, image, source, progress, size.width, size.height, fontFamilyFor(brand));
        await new Promise<void>((resolve) => window.setTimeout(resolve, 1000 / 24));
      }
      await new Promise<void>((resolve) => window.setTimeout(resolve, 150));
      recorder.stop();
      const videoBlob = await complete;
      downloadFile(videoBlob, `${safeFileName(template.title)}-animation.webm`);
      setNotice("2.5-second animated WebM exported from your browser.");
    } catch (caught) {
      if (recorder?.state === "recording") recorder.stop();
      setError(caught instanceof Error ? caught.message : "Could not export the animated video.");
    } finally {
      if (svgUrl) URL.revokeObjectURL(svgUrl);
      stream?.getTracks().forEach((track) => track.stop());
      setIsExporting(false);
    }
  }

  function setBrandColor(key: "primary" | "secondary" | "accent" | "background", value: string) {
    setBrand((current) => ({ ...current, [key]: value }));
  }

  function scrollToVault() {
    document.getElementById("framework-vault")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  return (
    <div className="studio-app">
      <aside className="studio-sidebar">
        <a className="studio-brand" href="#" aria-label="Mintframe home">
          <span className="brand-symbol"><Clapperboard size={19} /></span>
          <span>mintframe<span className="brand-dot">.</span></span>
        </a>
        <div className="workspace-switch" aria-label="Workspace: My creator studio"><span className="workspace-avatar">M</span><span><strong>My creator studio</strong><small>Personal workspace</small></span></div>
        <div className="sidebar-label">WORKSPACE</div>
        <div className="side-nav-item selected" aria-current="page"><Palette size={17} /> Visual studio</div>
        <button className="side-nav-item" onClick={scrollToVault}><LayoutTemplate size={17} /> Template vault <span className="template-count">06</span></button>
        <div className="sidebar-divider" />
        <div className="vault-heading"><span className="sidebar-label">QUICK START</span><button aria-label="Browse template vault" onClick={scrollToVault}><Plus size={15} /></button></div>
        <div className="sidebar-templates" id="quick-start-templates">
          {templates.map((item) => (
            <button key={item.id} className={`template-nav ${template.id === item.id ? "active" : ""}`} onClick={() => loadTemplate(item.id)}>
              <span className={`template-mini mini-${item.id}`}><span /></span>
              <span className="template-nav-copy"><strong>{item.title}</strong><small>{item.category}</small></span>
              {template.id === item.id && <span className="template-selected-dot" />}
            </button>
          ))}
        </div>
        <div className="sidebar-bottom">
          <div className="upgrade-card"><span className="upgrade-icon"><Sparkles size={16} /></span><strong>Made for scroll-stopping stories.</strong><p>Clear visuals make good money ideas easier to remember.</p><span className="upgrade-tag">FREE CREATOR WORKSPACE</span></div>
        </div>
      </aside>

      <main className="studio-main">
        <header className="studio-topbar">
          <div className="topbar-crumb"><span>Creator studio</span><span className="crumb-slash">/</span><strong>Visual framework</strong></div>
          <div className="topbar-tools">
            <span className="save-status"><span className={`save-dot${storageWarning ? " warning" : ""}`} />{storageWarning || "Draft saved in this browser"}</span>
            <span className={`plan-credit-badge${isProUnlocked ? " pro" : ""}`}>
              {isProUnlocked ? (isPro ? "Lifetime Pro · Unlimited" : "Pro trial · 5 min") : `Free: ${remainingFreeExports}/${FREE_EXPORT_LIMIT} exports left`}
            </span>
            <button className="upgrade-trigger" onClick={() => openUpgradeModal(isProUnlocked ? (isPro ? "Lifetime Pro" : "Pro trial") : "")}>
              <Sparkles size={14} /> {isPro ? "Lifetime Pro" : isTrialActive ? "Pro trial" : "Upgrade to Pro"}
            </button>
            <button className="brand-kit-trigger" onClick={() => setIsBrandDrawerOpen(true)}><Palette size={15} /> Brand kits</button>
          </div>
        </header>

        {isBannerVisible && (
          <div className="conversion-banner" role="region" aria-label="Lifetime Pro offer">
            <span><Sparkles size={14} /> Turn Finance Scripts Into Ready-to-Edit YouTube & Shorts Diagrams in 30 Seconds — Free to try, $19 Lifetime Pro.</span>
            <button aria-label="Dismiss offer banner" onClick={() => setIsBannerVisible(false)}><X size={15} /></button>
          </div>
        )}

        <div className="studio-content">
          <div className="studio-heading">
            <div><span className="studio-eyebrow">YOUR IDEAS, MADE VISUAL</span><h1>Script to visual, in a few clicks.</h1><p>Turn the whole story into an editable, publish-ready storyboard.</p></div>
            <div className="heading-badge"><LockKeyhole size={13} /> Private workspace</div>
          </div>

          <form className="script-composer" onSubmit={generateFramework}>
            <div className="composer-heading">
              <div className="composer-label"><span className="composer-icon"><MessageSquareText size={17} /></span><span><strong>Start with your script</strong><small>Split a Short or longer YouTube script into 4–8 visual scenes</small></span></div>
              <label className="sample-picker"><span>TRY A SAMPLE</span><select aria-label="Choose a sample script" value={selectedSample} onChange={(event) => { if (event.target.value) loadSampleScript(event.target.value as keyof typeof sampleScripts); }}><option value="">Choose sample…</option>{sampleOptions.map((sample) => <option key={sample.id} value={sample.id}>{sample.label}</option>)}</select><ChevronDown size={13} /></label>
            </div>
            <textarea aria-label="Finance script" value={script} onChange={(event) => { setScript(event.target.value); setError(""); setNotice(""); setParseSource("template"); }} maxLength={10000} placeholder="Paste a YouTube script, newsletter, or a few bullet points about your money idea…" />
            <div className="composer-footer"><span>{script.length.toLocaleString()} / 10,000 characters · Local splitter builds scenes in seconds</span><button className="generate-button" type="submit" disabled={isParsing || script.trim().length < 10}>{isParsing ? <LoaderCircle size={16} className="spin" /> : <WandSparkles size={16} />}{isParsing ? "Making your storyboard…" : "Generate storyboard"}<ArrowRight size={15} /></button></div>
            {error && <p className="message-error" role="alert">{error}</p>}
            {notice && <p className="message-success" role="status">{notice}</p>}
          </form>

          <section className="storyboard-panel" aria-label="Storyboard scenes">
            <div className="storyboard-heading">
              <div><span className="studio-eyebrow">YOUR STORY, IN SEQUENCE</span><h2>Storyboard <span>{scenes.length} scenes · autosaved</span></h2></div>
              <div className="storyboard-actions"><button className="storyboard-add" onClick={addScene} disabled={scenes.length >= 8}><Plus size={14} /> Add scene</button><button className="storyboard-download" onClick={exportAllSlides} disabled={isExporting}><ArrowDownToLine size={14} /> Download All Slides (.ZIP)</button></div>
            </div>
            <div className="scene-strip" role="list">
              {scenes.map((scene, index) => (
                <article className={`scene-card${scene.id === activeSceneId ? " active" : ""}`} key={scene.id} role="listitem">
                  <button className="scene-select" onClick={() => { setActiveSceneId(scene.id); setError(""); }}>
                    <span className="scene-number">{String(index + 1).padStart(2, "0")}</span>
                    <span className="scene-copy"><strong>{scene.label}</strong><small>{scene.template.title}</small></span>
                  </button>
                  <div className="scene-actions">
                    <button aria-label={`Move scene ${index + 1} up`} disabled={index === 0} onClick={() => moveScene(scene.id, -1)}><ArrowUp size={13} /></button>
                    <button aria-label={`Move scene ${index + 1} down`} disabled={index === scenes.length - 1} onClick={() => moveScene(scene.id, 1)}><ArrowDown size={13} /></button>
                    <button aria-label={`Delete scene ${index + 1}`} disabled={scenes.length === 1} onClick={() => deleteScene(scene.id)}><Trash2 size={13} /></button>
                  </div>
                </article>
              ))}
            </div>
          </section>

          <div className="editor-toolbar">
            <div className="editor-title"><span className="document-icon"><FileText size={16} /></span><span><strong>{template.title}</strong><small>{activeTemplate?.description} · <span className={parseSource === "mock" ? "live-source" : ""}>{parseSource === "mock" ? "Local storyboard parser" : parseSource === "storyboard" ? "Saved storyboard" : "Template"}</span></small></span></div>
            <div className="export-actions">
              <button className="export-button secondary" onClick={playAnimation} disabled={isExporting}><Play size={14} /> Play Animation</button>
              <label className="transparent-toggle"><input type="checkbox" checked={transparentBackground} onChange={(event) => {
                if (!isProUnlocked) {
                  openUpgradeModal("Transparent PNG");
                  return;
                }
                setTransparentBackground(event.target.checked);
              }} /><span className="toggle-track" /><span>Transparent background</span></label>
              <button className="export-button secondary watermark-button" onClick={() => {
                if (!isProUnlocked) {
                  openUpgradeModal("Remove Watermark");
                  return;
                }
                setRemoveWatermark((current) => !current);
              }}><X size={14} /> {removeWatermark ? "Watermark removed" : "Remove watermark"}</button>
              <button className="export-button secondary" onClick={() => exportDiagram("svg")} disabled={isExporting}><FileText size={14} /> SVG</button>
              <button className="export-button secondary" onClick={exportAnimatedVideo} disabled={isExporting}><Film size={14} /> WebM</button>
              <button className="export-button primary" onClick={() => exportDiagram("png")} disabled={isExporting}>{isExporting ? <LoaderCircle size={14} className="spin" /> : <FileImage size={14} />} PNG</button>
            </div>
          </div>

          <div className="editor-layout">
            <section className="canvas-workspace" aria-label="Diagram preview">
              <div className="canvas-topline">
                <span><span className="canvas-live-dot" /> LIVE PREVIEW · SCENE {String(Math.max(0, scenes.findIndex((scene) => scene.id === activeSceneId) + 1)).padStart(2, "0")}</span>
                <div className="canvas-format-control" aria-label="Choose canvas format">
                  <button className={ratio === "landscape" ? "active" : ""} onClick={() => setRatio("landscape")}>16:9 <span>YouTube Slide</span></button>
                  <button className={ratio === "portrait" ? "active" : ""} onClick={() => setRatio("portrait")}>9:16 <span>Shorts / Reels</span></button>
                  <button className={ratio === "carousel" ? "active" : ""} onClick={() => setRatio("carousel")}>4:5 <span>Carousel</span></button>
                </div>
              </div>
              <div className={`canvas-frame ${ratio}`} style={{ aspectRatio: `${canvasSize.width} / ${canvasSize.height}` }}>
                <FinanceDiagram
                  template={template}
                  accent={brand.accent}
                  paper={brand.background}
                  currency={brand.currency}
                  ratio={ratio}
                  primary={brand.primary}
                  secondary={brand.secondary}
                  font={brand.font}
                  watermark={brand.handle}
                  showWatermark={brand.showWatermark}
                  sceneKind={activeScene?.kind}
                  animationProgress={animationProgress}
                  isAnimating={isAnimating}
                  svgRef={svgRef}
                />
              </div>
              <div className="canvas-caption"><span><Sparkles size={13} /> {isAnimating ? "Motion preview · 2.5 seconds" : "Preview updates as you edit"}</span><button onClick={() => exportDiagram("png")} disabled={isExporting}><FileImage size={14} /> Save PNG</button></div>
            </section>

            <aside className="inspector-panel">
              <div className="inspector-heading"><div><span className="studio-eyebrow">MAKE IT YOURS</span><h2>Customize</h2></div><button className="reset-button" onClick={resetActiveScene}>Reset scene</button></div>
              <div className="inspector-section"><label className="control-label" htmlFor="diagram-title">Title</label><input id="diagram-title" className="text-control" value={template.title} maxLength={60} onChange={(event) => updateTemplate("title", event.target.value)} /><label className="control-label subtitle-label" htmlFor="diagram-subtitle">Subtitle</label><input id="diagram-subtitle" className="text-control" value={template.subtitle} maxLength={120} onChange={(event) => updateTemplate("subtitle", event.target.value)} /></div>
              <div className="inspector-section"><div className="control-heading"><span className="control-label">Brand colors</span><button className="inline-brand-link" onClick={() => setIsBrandDrawerOpen(true)}>Edit kit</button></div><div className="color-control-row"><div className="color-field"><label htmlFor="accent-color">Accent</label><input id="accent-color" type="color" value={brand.accent} onChange={(event) => setBrandColor("accent", event.target.value)} /><span>{brand.accent.toUpperCase()}</span></div><div className="color-field"><label htmlFor="paper-color">Background</label><input id="paper-color" type="color" value={brand.background} onChange={(event) => setBrandColor("background", event.target.value)} /><span>{brand.background.toUpperCase()}</span></div></div><div className="color-swatches">{accentPresets.map((color) => <button key={color} className={brand.accent === color ? "swatch selected" : "swatch"} style={{ backgroundColor: color }} onClick={() => setBrandColor("accent", color)} aria-label={`Set accent color ${color}`} />)}</div></div>
              <div className="inspector-section"><div className="control-heading"><span className="control-label">Currency symbol</span></div><div className="currency-options">{currencyOptions.map((item) => <button key={item} className={brand.currency === item ? "currency-option active" : "currency-option"} onClick={() => setBrand((current) => ({ ...current, currency: item }))} aria-label={`Set currency ${item}`}>{item}</button>)}</div><p className="math-hint currency-hint">Changes currency labels only; it does not convert figures. Adjust amounts and free-text labels for your audience.</p></div>
              {(template.id === "budget" || template.id === "paycheck") && (
                <div className="inspector-section math-controls">
                  <label className="control-label" htmlFor="take-home-amount">Monthly take-home</label>
                  <input id="take-home-amount" className="text-control" inputMode="decimal" value={template.baseAmount ?? "$5,000"} onChange={(event) => updateActiveTemplate((current) => ({ ...current, baseAmount: event.target.value }))} />
                  <p className="math-hint">Category amounts recalculate from each percentage below.</p>
                </div>
              )}
              {template.id === "emergency" && (
                <div className="inspector-section math-controls">
                  <label className="control-label" htmlFor="monthly-expenses">Monthly expenses</label>
                  <input id="monthly-expenses" className="text-control" inputMode="decimal" value={template.baseAmount ?? "$4,000"} onChange={(event) => updateActiveTemplate((current) => ({ ...current, baseAmount: event.target.value }))} />
                  <label className="control-label subtitle-label" htmlFor="monthly-savings">Monthly savings</label>
                  <input id="monthly-savings" className="text-control" inputMode="decimal" value={template.monthlyPayment ?? "$400"} onChange={(event) => updateActiveTemplate((current) => ({ ...current, monthlyPayment: event.target.value }))} />
                  <p className="math-hint">Milestone amounts and time-to-goal update instantly.</p>
                </div>
              )}
              {template.id === "debt" && (
                <div className="inspector-section math-controls">
                  <label className="control-label" htmlFor="debt-balance">Debt balance</label>
                  <input id="debt-balance" className="text-control" inputMode="decimal" value={template.baseAmount ?? "$10,000"} onChange={(event) => updateActiveTemplate((current) => ({ ...current, baseAmount: event.target.value }))} />
                  <label className="control-label subtitle-label" htmlFor="debt-payment">Monthly payment</label>
                  <input id="debt-payment" className="text-control" inputMode="decimal" value={template.monthlyPayment ?? "$500"} onChange={(event) => updateActiveTemplate((current) => ({ ...current, monthlyPayment: event.target.value }))} />
                  <p className="math-hint">Payoff estimate uses the APR in the labels & numbers section.</p>
                </div>
              )}
              {template.id === "compound" && (
                <div className="inspector-section math-controls">
                  {(() => {
                    const projection = compoundProjection(
                      parseFinanceAmount(template.values[0] ?? "$250"),
                      parseFinanceAmount(template.values[1] ?? "8%"),
                      parseFinanceAmount(template.values[2] ?? "20 years"),
                    ).at(-1);
                    return (
                      <>
                        <strong className="math-result">{projection ? formatMoney(projection.value, brand.currency) : "—"} <span>illustrative future value</span></strong>
                        <p className="math-hint">Year-by-year compounding, principal, and interest update as the 3 inputs change below.</p>
                      </>
                    );
                  })()}
                </div>
              )}
              {template.id === "debt" && (
                <div className="inspector-section payoff-result">
                  {(() => {
                    const months = monthsToPayoff(
                      parseFinanceAmount(template.baseAmount ?? ""),
                      parseFinanceAmount(template.monthlyPayment ?? ""),
                      parseFinanceAmount(template.values[1] ?? "0"),
                    );
                    return <p>{months === null ? "Payment does not cover the entered interest estimate." : `Estimated payoff: ${months} months at the current APR.`}</p>;
                  })()}
                </div>
              )}
              <div className="inspector-section values-section"><div className="control-heading"><span className="control-label">Labels & numbers</span><span className="field-count">{template.values.length} fields</span></div><div className="value-list">{template.labels.map((label, index) => <div className="value-row" key={`${index}-${label}`}><label className="sr-only" htmlFor={`label-${index}`}>Label {index + 1}</label><input id={`label-${index}`} className="label-control" value={label} maxLength={34} onChange={(event) => updateItem(index, "labels", event.target.value)} />{template.id === "emergency" ? <span className="calculated-value">{template.values[index] ?? ""}</span> : <><label className="sr-only" htmlFor={`value-${index}`}>Number {index + 1}</label><input id={`value-${index}`} className="number-control" value={template.values[index] ?? ""} maxLength={24} onChange={(event) => updateItem(index, "values", event.target.value)} /></>}</div>)}</div></div>
              <div className="inspector-tip"><span><Sparkles size={14} /></span><p>Keep labels short so your framework stays easy to scan on a phone.</p></div>
            </aside>
          </div>

          <section className="vault-section" id="framework-vault"><div className="vault-section-heading"><div><span className="studio-eyebrow">START WITH A PROVEN STORY</span><h2>Framework vault <span>6 ready-to-edit templates</span></h2></div><button onClick={scrollToVault}>Browse all <ArrowRight size={14} /></button></div><div className="vault-grid">{templates.map((item) => <button key={item.id} className={`vault-card ${template.id === item.id ? "active" : ""}`} onClick={() => loadTemplate(item.id)}><span className={`vault-preview preview-${item.id}`}><span /><i /><b /></span><span className="vault-card-info"><strong>{item.title}</strong><small>{item.category}</small></span><span className="vault-open"><Copy size={14} /></span></button>)}</div></section>
          <footer className="studio-footer"><span><span className="save-dot" /> Private by default · Drafts stay on this device</span><span>Educational visuals only · Not financial advice</span></footer>
        </div>
      </main>

      <div className="export-render-bank" aria-hidden="true">
        {scenes.map((scene) => (
          <div className="export-render-scene" key={scene.id} style={{ width: canvasSize.width }}>
            <FinanceDiagram
              template={scene.template}
              accent={brand.accent}
              paper={brand.background}
              currency={brand.currency}
              ratio={ratio}
              primary={brand.primary}
              secondary={brand.secondary}
              font={brand.font}
              watermark={brand.handle}
              showWatermark={brand.showWatermark}
              sceneKind={scene.kind}
              svgRef={(element) => { exportSvgRefs.current[scene.id] = element; }}
            />
          </div>
        ))}
      </div>

      {toast && <div className="success-toast" role="status">{toast}</div>}

      {isUpgradeModalOpen && (
        <div className="upgrade-modal-backdrop" role="presentation" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setIsUpgradeModalOpen(false);
        }}>
          <section className="upgrade-modal" role="dialog" aria-modal="true" aria-labelledby="upgrade-modal-title">
            <div className="upgrade-modal-heading">
              <div><span className="studio-eyebrow">CREATE WITHOUT LIMITS</span><h2 id="upgrade-modal-title">{isPro ? "Lifetime Pro active" : "Upgrade to Pro"}</h2><p>{isPro ? "Lifetime Pro is active on this device. All creator exports are unlocked." : isTrialActive ? "Your Pro preview is active. Upgrade for permanent, unlimited access." : upgradeFeature ? `${upgradeFeature} is included with Lifetime Pro.` : "Unlock every creator export on this device."}</p></div>
              <button aria-label="Close upgrade modal" onClick={() => setIsUpgradeModalOpen(false)}><X size={18} /></button>
            </div>
            {isPro ? (
              <div className="pro-active-panel" role="status">
                <strong>Lifetime Pro unlocked</strong>
                <p>Unlimited PNG, SVG, WebM, and storyboard ZIP exports are available in this browser, along with custom brand kits and watermark-free designs.</p>
              </div>
            ) : (
              <>
                <div className="plan-comparison">
                  <article className="plan-card">
                    <span>FREE</span>
                    <h3>$0</h3>
                    <p>3 standard PNG exports per month</p>
                    <ul><li>Single-slide PNG</li><li>Finance Visual Studio watermark</li><li>Monthly export reset</li></ul>
                  </article>
                  <article className="plan-card pro">
                    <span>LIFETIME PRO</span>
                    <h3>$19 <small>one-time</small></h3>
                    <p>Unlimited creator exports</p>
                    <ul><li>Batch ZIP + transparent PNG</li><li>Animated WebM exports</li><li>Custom Brand Kits + watermark removal</li></ul>
                  </article>
                </div>
                <a className="checkout-cta" href={checkoutUrl} target="_blank" rel="noopener noreferrer">Get Lifetime Pro Access — $19 <ArrowRight size={15} /></a>
                <div className="license-section">
                  <label htmlFor="license-key">Already purchased? Enter your Gumroad license key</label>
                  <div><input id="license-key" aria-label="Gumroad license key" value={licenseKey} maxLength={256} placeholder="Paste the key from your Gumroad receipt" onChange={(event) => setLicenseKey(event.target.value)} /><button onClick={activateLicense} disabled={isVerifyingLicense}>{isVerifyingLicense ? "Checking…" : "Unlock Pro"}</button></div>
                  {licenseError && <p role="alert">{licenseError}</p>}
                </div>
                <button className="trial-button" onClick={startTrial} disabled={trialUsed}>
                  <Clapperboard size={15} /> {trialUsed ? "Preview Pro already used" : "Preview Pro (5 Mins)"}
                </button>
              </>
            )}
            <small className="upgrade-privacy">Gumroad checks your license. Pro stays unlocked in this browser.</small>
          </section>
        </div>
      )}

      {isBrandDrawerOpen && (
        <div className="brand-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setIsBrandDrawerOpen(false); }}>
          <section className="brand-drawer" role="dialog" aria-modal="true" aria-labelledby="brand-drawer-title">
            <div className="brand-drawer-heading"><div><span className="studio-eyebrow">ONE BRAND, EVERY SCENE</span><h2 id="brand-drawer-title">Brand kits</h2><p>Save channel looks on this device and apply them to the whole storyboard.</p></div><button aria-label="Close brand kits" onClick={() => setIsBrandDrawerOpen(false)}><X size={18} /></button></div>
            <div className="brand-preset-grid">{brandKits.map((kit) => <div className="brand-preset-item" key={kit.id}><button className={`brand-preset${brand.id === kit.id ? " active" : ""}`} onClick={() => applyBrandKit(kit)}><span className="brand-palette-preview"><i style={{ backgroundColor: kit.primary }} /><i style={{ backgroundColor: kit.secondary }} /><i style={{ backgroundColor: kit.accent }} /><i style={{ backgroundColor: kit.background }} /></span><strong>{kit.name}</strong><small>{kit.font.replace("-", " ")} · {kit.currency}</small></button>{!brandPresets.some((preset) => preset.id === kit.id) && <button className="brand-delete" aria-label={`Delete ${kit.name}`} onClick={() => deleteBrandKit(kit.id)}><Trash2 size={12} /></button>}</div>)}</div>
            <div className="brand-fields">
              <label className="control-label" htmlFor="brand-kit-name">Save as a new kit</label>
              <div className="brand-save-row"><input id="brand-kit-name" className="text-control" value={brandKitName} maxLength={36} placeholder="e.g. ClearPath Money" onChange={(event) => setBrandKitName(event.target.value)} /><button className="export-button primary" onClick={saveBrandKit}><Plus size={14} /> Save kit</button></div>
              <div className="brand-color-grid">
                {([
                  ["primary", "Primary"],
                  ["secondary", "Secondary"],
                  ["accent", "Accent"],
                  ["background", "Background"],
                ] as const).map(([key, label]) => (
                  <label className="brand-color-field" key={key} htmlFor={`brand-${key}`}><span>{label}</span><input id={`brand-${key}`} type="color" value={brand[key]} onChange={(event) => setBrandColor(key, event.target.value)} /><small>{brand[key].toUpperCase()}</small></label>
                ))}
              </div>
              <label className="control-label" htmlFor="brand-font">Font pairing</label>
              <select id="brand-font" className="text-control" value={brand.font} onChange={(event) => { const selectedFont = fontPairingOptions.find((option) => option.value === event.target.value); if (selectedFont) setBrand((current) => ({ ...current, font: selectedFont.value })); }}>{fontPairingOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select>
              <label className="control-label subtitle-label" htmlFor="brand-currency">Default currency</label>
              <select id="brand-currency" className="text-control" value={brand.currency} onChange={(event) => setBrand((current) => ({ ...current, currency: event.target.value }))}>{currencyOptions.map((item) => <option key={item} value={item}>{item}</option>)}</select>
              <label className="control-label subtitle-label" htmlFor="brand-handle">Watermark handle</label>
              <input id="brand-handle" className="text-control" maxLength={32} placeholder="@ClearPathMoney" value={brand.handle} onChange={(event) => setBrand((current) => ({ ...current, handle: event.target.value }))} />
              <label className="watermark-option"><input type="checkbox" checked={brand.showWatermark} onChange={(event) => setBrand((current) => ({ ...current, showWatermark: event.target.checked }))} /><span>Show subtle watermark on every scene</span></label>
            </div>
            {error && <p className="message-error" role="alert">{error}</p>}
            <div className="brand-drawer-footer"><button className="export-button secondary" onClick={() => setIsBrandDrawerOpen(false)}>Done</button><span>Changes update every slide and save automatically.</span></div>
          </section>
        </div>
      )}
    </div>
  );
}
