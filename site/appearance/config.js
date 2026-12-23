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
  // On a phone the symbol is away while the page moves, and comes back where no line and no control is under it.
  const phone = matchMedia("(max-width: 720px)"), hit = (a, b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top
  let rest = 0
  function aside() {
    const button = document.querySelector("button.twb-launcher"), host = document.querySelector("#page"); label()
    if (!button || !host) return
    button.style.translate = ""; button.style.opacity = ""
    if (!phone.matches || button.hidden) return
    const at = button.getBoundingClientRect(), zone = { left: at.left, right: at.right, top: at.top - 260, bottom: at.bottom }, taken = [], walk = document.createTreeWalker(host, NodeFilter.SHOW_TEXT), range = document.createRange()
    for (let node; (node = walk.nextNode());) {
      if (!node.data.trim() || !hit(node.parentElement.getBoundingClientRect(), zone)) continue
      range.selectNodeContents(node)
      for (const line of range.getClientRects()) if (hit(line, zone)) taken.push([line, 0])
    }
    for (const el of host.querySelectorAll("a[href],button,input,summary")) { const box = el.getBoundingClientRect(); if (hit(box, zone)) taken.push([box, 0]) }
    const free = (up) => taken.every(([box, inset]) => !hit({ left: at.left + inset, right: at.right - inset, top: at.top + inset - up, bottom: at.bottom - inset - up }, box))
    let up = 0
    while (up <= 240 && !free(up)) up += 6
    button.style.translate = up && up <= 240 ? `0 ${-up}px` : ""
    button.style.opacity = up <= 240 ? "" : "0"
  }
  const soon = (ms) => { clearTimeout(rest); rest = setTimeout(aside, ms) }
  addEventListener("scroll", () => { const b = phone.matches && document.querySelector("button.twb-launcher"); if (b) b.style.opacity = "0"; soon(260) }, { capture: true, passive: true })
  addEventListener("resize", () => soon(200)); addEventListener("load", () => soon(500))
})()
