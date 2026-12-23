// Good Dogs: the panel changes this page's own type, text size, paper colours and motion. Nothing leaves the browser.
(() => {
  const root = document.documentElement, roles = { bg: "--paper", surface: "--field", text: "--ink", muted: "--deep", accent: "--deep", onAccent: "--paper", line: "--ink" }
  window.APPEARANCE_CONFIG = {
    storageKey: "good-dogs-appearance", roles, modes: { light: {}, dark: {} }, tokens: [...Object.values(roles), "--display", "--read", "--base", "--round"],
    map: { "--tw-font-heading": ["--display"], "--tw-font-body": ["--read"], "--tw-radius-button": ["--round"], "--tw-font-size": ["--base"] },
    groups: ["colours", "fonts", "type", "radius", "spacing", "motion", "language"],
    fonts: [{ id: "mitr", label: "Mitr", stack: 'Mitr, "Arial Rounded MT Bold", sans-serif' }, { id: "anuphan", label: "Anuphan", stack: 'Anuphan, "Helvetica Neue", sans-serif' }],
    languages: [{ code: "en", label: "English" }, { code: "th", label: "ไทย" }]
  }
  const label = () => document.querySelector(".twb-launcher")?.setAttribute("aria-label", root.lang === "th" ? "ปรับหน้าตา" : "Customize appearance")
  addEventListener("load", () => setTimeout(label, 500)); document.addEventListener("appearance:change", label)
})()
