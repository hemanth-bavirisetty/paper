const tempSlider = document.getElementById("tempSlider");
const textureSlider = document.getElementById("textureSlider");

const modeClassic = document.getElementById("modeClassic");
const modePaper = document.getElementById("modePaper");
const modeBW = document.getElementById("modeBW");

// Optional: add a checkbox in UI with id="enabledToggle"
const enabledToggle = document.getElementById("enabledToggle"); // may be null

function getMode() {
  if (modeClassic.checked) return "classic";
  if (modeBW.checked) return "bw";
  return "paper";
}

function setTextureFill(val) {
  textureSlider.style.backgroundSize = `${val}% 100%`;
}

function updateSettings() {
  const settings = {
    enabled: enabledToggle ? enabledToggle.checked : true,
    mode: getMode(),
    temperature: Number(tempSlider.value),
    texture: Number(textureSlider.value),
  };

  chrome.storage.sync.set(settings);

  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    if (!tabs?.[0]?.id) return;
    chrome.tabs.sendMessage(tabs[0].id, { action: "updateSettings", settings });
  });

  setTextureFill(settings.texture);
}

// Load current settings when popup opens
chrome.storage.sync.get(["enabled", "mode", "temperature", "texture"], (data) => {
  if (enabledToggle) enabledToggle.checked = data.enabled ?? true;

  tempSlider.value = data.temperature ?? 50;
  textureSlider.value = data.texture ?? 50;

  const mode = data.mode ?? "paper";
  modeClassic.checked = mode === "classic";
  modePaper.checked = mode === "paper";
  modeBW.checked = mode === "bw";

  setTextureFill(Number(textureSlider.value));
});

// Events
tempSlider.addEventListener("input", updateSettings);
textureSlider.addEventListener("input", updateSettings);
modeClassic.addEventListener("change", updateSettings);
modePaper.addEventListener("change", updateSettings);
modeBW.addEventListener("change", updateSettings);
if (enabledToggle) enabledToggle.addEventListener("change", updateSettings);
