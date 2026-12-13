export type FontPairing = "modern-sans" | "editorial-serif" | "tabular-mono";

export type BrandKit = {
  id: string;
  name: string;
  primary: string;
  secondary: string;
  accent: string;
  background: string;
  font: FontPairing;
  currency: string;
  handle: string;
  showWatermark: boolean;
};

export const currencyOptions = ["$", "€", "£", "PKR", "INR", "AED", "CAD"];

export const brandPresets: BrandKit[] = [
  {
    id: "midnight-wealth",
    name: "Midnight Wealth",
    primary: "#F5F1E8",
    secondary: "#A8B2AF",
    accent: "#D8B66A",
    background: "#18231F",
    font: "modern-sans",
    currency: "$",
    handle: "",
    showWatermark: false,
  },
  {
    id: "clean-editorial-light",
    name: "Clean Editorial Light",
    primary: "#24362D",
    secondary: "#7A887F",
    accent: "#47765A",
    background: "#FBFCFA",
    font: "editorial-serif",
    currency: "$",
    handle: "",
    showWatermark: false,
  },
  {
    id: "emerald-mint",
    name: "Emerald Mint",
    primary: "#173B2F",
    secondary: "#668477",
    accent: "#2C9874",
    background: "#EAF5EF",
    font: "modern-sans",
    currency: "$",
    handle: "",
    showWatermark: false,
  },
  {
    id: "warm-paper",
    name: "Warm Paper",
    primary: "#46382D",
    secondary: "#8C7968",
    accent: "#B8764D",
    background: "#F6EFE4",
    font: "editorial-serif",
    currency: "$",
    handle: "",
    showWatermark: false,
  },
];

export const fontPairingOptions: { value: FontPairing; label: string; family: string }[] = [
  { value: "modern-sans", label: "Modern Sans", family: "Arial, Helvetica, sans-serif" },
  { value: "editorial-serif", label: "Editorial Serif", family: 'Georgia, "Times New Roman", serif' },
  { value: "tabular-mono", label: "Tabular Mono", family: '"Courier New", monospace' },
];

export function isBrandKit(value: unknown): value is BrandKit {
  if (typeof value !== "object" || value === null) return false;
  const kit = value as Partial<BrandKit>;
  return typeof kit.id === "string" &&
    typeof kit.name === "string" &&
    [kit.primary, kit.secondary, kit.accent, kit.background].every(
      (color) => typeof color === "string" && /^#[\da-f]{6}$/i.test(color),
    ) &&
    (kit.font === "modern-sans" || kit.font === "editorial-serif" || kit.font === "tabular-mono") &&
    typeof kit.currency === "string" &&
    typeof kit.handle === "string" &&
    typeof kit.showWatermark === "boolean";
}
