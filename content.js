const OVERLAY_ID = "paper-mode-overlay-unique-id";

function ensureOverlay() {
  let overlay = document.getElementById(OVERLAY_ID);
  if (!overlay) {
    overlay = document.createElement("div");
    overlay.id = OVERLAY_ID;
    Object.assign(overlay.style, {
      position: "fixed",
      top: "0",
      left: "0",
      width: "100vw",
      height: "100vh",
      zIndex: "2147483647",
      pointerEvents: "none",
      backgroundRepeat: "repeat",
      backgroundSize: "600px 600px",
    });

    const textureUrl = chrome.runtime.getURL("paper-texture.png");
    overlay.style.backgroundImage = `url("${textureUrl}")`;
    document.documentElement.appendChild(overlay);
  }
  return overlay;
}

function clearEffects() {
  const overlay = document.getElementById(OVERLAY_ID);
  if (overlay) overlay.remove();
  document.documentElement.style.filter = "";
}

function applyPaperMode(settings) {
  const enabled = settings.enabled ?? true;
  if (!enabled) {
    clearEffects();
    return;
  }

  const mode = settings.mode ?? "paper";          // classic | paper | bw
  const temp = Number(settings.temperature ?? 50); // 0..100
  const texture = Number(settings.texture ?? 50);  // 0..100

  // Warmth: only above 50 adds sepia
  let sepiaValue = 0;
  if (temp > 50) sepiaValue = (temp - 50) * 1.5; // 0..75%

  if (mode === "bw") {
    // no overlay in bw
    clearEffects();
    document.documentElement.style.filter = "grayscale(100%) contrast(110%)";
    return;
  }

  // classic/paper both can have sepia
  document.documentElement.style.filter = `sepia(${sepiaValue}%)`;

  if (mode === "classic") {
    // no texture overlay
    const existing = document.getElementById(OVERLAY_ID);
    if (existing) existing.remove();
    return;
  }

  // paper mode: texture overlay
  const overlay = ensureOverlay();
  overlay.style.display = "block";
  overlay.style.opacity = String(texture / 200); // 0..0.5

  // Auto-detect blend mode based on background brightness
  const lum = getBackgroundLuminance();
  // If dark background (< 128), use 'screen' or 'normal' to be visible.
  // 'multiply' vanishes on dark.
  overlay.style.mixBlendMode = (lum < 100) ? "screen" : "multiply";
}

function getBackgroundLuminance() {
  // Check body then html
  let color = window.getComputedStyle(document.body).backgroundColor;
  if ((!color || color === "rgba(0, 0, 0, 0)" || color === "transparent") && document.documentElement) {
    color = window.getComputedStyle(document.documentElement).backgroundColor;
  }

  // parse rgb/rgba
  const rgb = color.match(/\d+/g);
  if (!rgb || rgb.length < 3) return 255; // default to white/light if undefined

  // standard luminance formula
  return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
}

// Listen for changes from popup
chrome.runtime.onMessage.addListener((message) => {
  if (message?.action === "updateSettings" && message.settings) {
    applyPaperMode(message.settings);
  }
});

// Load saved settings on refresh
chrome.storage.sync.get(["enabled", "mode", "temperature", "texture"], (data) => {
  applyPaperMode({
    enabled: data.enabled ?? true,
    mode: data.mode ?? "paper",
    temperature: data.temperature ?? 50,
    texture: data.texture ?? 50,
  });
});
