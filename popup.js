const previewBtn = document.getElementById("preview");
const downloadBtn = document.getElementById("startDownload");
const selectAll = document.getElementById("selectAll");
const grid = document.getElementById("grid");
const status = document.getElementById("status");
let currentUrls = [];

async function scanUrls() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  const results = await chrome.scripting.executeScript({
    target: { tabId: tab.id },
    func: () => {
      const set = new Set();
      const imgs = Array.from(document.images);
      imgs.forEach(img => {
        const src = img.currentSrc || img.src;
        if (src) set.add(src);
        const srcset = img.srcset || "";
        if (srcset) {
          const parts = srcset.split(",").map(s => s.trim().split(/\s+/)[0]).filter(Boolean);
          parts.forEach(u => set.add(u));
        }
      });
      const all = Array.from(document.querySelectorAll("*"));
      all.forEach(el => {
        const style = getComputedStyle(el);
        const bi = style.backgroundImage || "";
        const matches = bi.match(/url\((?:'|"|)(.*?)(?:'|"|)\)/g) || [];
        matches.forEach(m => {
          const u = m.replace(/^url\((?:'|"|)(.*?)(?:'|"|)\)$/, "$1");
          if (u) set.add(u);
        });
      });
      const urls = Array.from(set).map(u => {
        try {
          const a = document.createElement("a");
          a.href = u;
          return a.href;
        } catch (e) {
          return u;
        }
      });
      return urls;
    }
  });
  const urls = results.flatMap(r => r.result).filter(Boolean);
  return Array.from(new Set(urls));
}

function renderGrid(urls) {
  grid.innerHTML = "";
  urls.forEach(u => {
    const item = document.createElement("label");
    item.style.display = "grid";
    item.style.gridTemplateRows = "auto 1fr auto";
    item.style.border = "1px solid #ddd";
    item.style.borderRadius = "6px";
    item.style.padding = "6px";
    item.style.gap = "6px";
    const chk = document.createElement("input");
    chk.type = "checkbox";
    chk.checked = selectAll.checked;
    chk.dataset.url = u;
    const img = document.createElement("img");
    img.src = u;
    img.style.width = "100%";
    img.style.height = "80px";
    img.style.objectFit = "cover";
    const cap = document.createElement("div");
    const n = (() => { try { const p = new URL(u).pathname.split("/").pop() || ""; return p || u; } catch (e) { return u; } })();
    cap.textContent = n;
    cap.style.fontSize = "10px";
    cap.style.wordBreak = "break-all";
    item.appendChild(chk);
    item.appendChild(img);
    item.appendChild(cap);
    grid.appendChild(item);
  });
}

previewBtn.addEventListener("click", async () => {
  status.textContent = "Memindai gambar...";
  currentUrls = await scanUrls();
  status.textContent = "Menemukan " + currentUrls.length + " gambar";
  renderGrid(currentUrls);
  downloadBtn.disabled = currentUrls.length === 0;
});

selectAll.addEventListener("change", () => {
  const boxes = grid.querySelectorAll('input[type="checkbox"]');
  boxes.forEach(b => { b.checked = selectAll.checked; });
});

downloadBtn.addEventListener("click", async () => {
  const boxes = Array.from(grid.querySelectorAll('input[type="checkbox"]'));
  const selected = boxes.filter(b => b.checked).map(b => b.dataset.url).filter(Boolean);
  if (selected.length === 0) {
    status.textContent = "Tidak ada gambar dipilih";
    return;
  }
  status.textContent = "Mengunduh " + selected.length + " gambar";
  await chrome.runtime.sendMessage({ type: "downloadImages", urls: selected });
  status.textContent = "Permintaan unduh dikirim";
});