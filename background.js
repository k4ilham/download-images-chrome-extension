function sanitize(str) {
  return str.replace(/[<>:"/\\|?*\x00-\x1F]/g, "_").trim().replace(/\s+/g, "_");
}
function getExtensionFromUrl(u) {
  try {
    const pathname = new URL(u).pathname;
    const last = pathname.split("/").pop() || "";
    const dot = last.lastIndexOf(".");
    const ext = dot !== -1 ? last.slice(dot + 1).toLowerCase() : "";
    if (ext) return ext;
  } catch (e) {}
  if (u.startsWith("data:image/")) {
    const m = u.match(/^data:image\/([a-zA-Z0-9+.-]+);/);
    if (m) return m[1] === "jpeg" ? "jpg" : m[1];
  }
  return "jpg";
}
function buildFilename(u, i) {
  let ext = getExtensionFromUrl(u);
  let name = "";
  try {
    const url = new URL(u);
    const last = url.pathname.split("/").pop() || "";
    name = last ? last.replace(/\.[^.]+$/, "") : "";
    if (!name) name = "image_" + i;
  } catch (e) {
    name = "image_" + i;
  }
  name = sanitize(name);
  ext = sanitize(ext);
  return "images/" + name + "." + ext;
}
chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg && msg.type === "downloadImages") {
    const urls = Array.from(new Set((msg.urls || []).filter(Boolean)));
    let index = 1;
    (async () => {
      for (const url of urls) {
        try {
          const filename = buildFilename(url, index);
          await chrome.downloads.download({ url, filename, saveAs: false, conflictAction: "uniquify" });
          index++;
        } catch (e) {}
      }
      sendResponse({ ok: true, count: urls.length });
    })();
    return true;
  }
});