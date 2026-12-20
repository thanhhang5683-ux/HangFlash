const STORAGE_KEY = "hangflash_v2_state";
let pendingIconBlob = null;

const DEFAULT_STATE = {
  appName: "HangFlash",
  mode: "dual", // dual | ko | en
  radius: 16,
  border: 1,
  pad: 14,
  showIpa: true,
  xp: 0,
  iconDataUrl: "./icon-512.png",
  cards: [
    { id: 1, ko: "안녕하세요", en: "Hello", vi: "Xin chào", ipa: "annyeonghaseyo", fav: false },
    { id: 2, ko: "학생", en: "Student", vi: "Sinh viên", ipa: "haksaeng", fav: false },
    { id: 3, ko: "감사합니다", en: "Thank you", vi: "Cảm ơn", ipa: "gamsahamnida", fav: false }
  ]
};

const $ = (id) => document.getElementById(id);

function loadState() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    return {
      ...DEFAULT_STATE,
      ...raw,
      cards: Array.isArray(raw.cards) && raw.cards.length ? raw.cards : DEFAULT_STATE.cards
    };
  } catch {
    return structuredClone(DEFAULT_STATE);
  }
}

let state = loadState();

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function applyTheme() {
  document.title = state.appName;
  $("headerTitle").textContent = state.appName;
  $("inpAppName").value = state.appName;
  document.body.dataset.mode = state.mode;
  document.body.dataset.noIpa = state.showIpa ? "0" : "1";

  document.documentElement.style.setProperty("--radius", state.radius + "px");
  document.documentElement.style.setProperty("--border-w", state.border + "px");
  document.documentElement.style.setProperty("--pad", state.pad + "px");

  $("rngRadius").value = state.radius;
  $("lblRadius").textContent = state.radius;
  $("rngBorder").value = state.border;
  $("lblBorder").textContent = state.border;
  $("rngPad").value = state.pad;
  $("lblPad").textContent = state.pad;
  $("chkIpa").checked = state.showIpa;

  if (state.iconDataUrl) {
    $("headerLogo").src = state.iconDataUrl;
    $("headerLogo").style.display = "";
    $("previewIcon").src = state.iconDataUrl;
    $("previewIcon").style.display = "";
  }

  document.querySelectorAll(".mode-btn").forEach((b) => {
    b.classList.toggle("active", b.dataset.setMode === state.mode);
  });
}

function cardTemplate(c, allowDelete = false) {
  return `
    <article class="card">
      <div>
        <div class="lang-ko">${c.ko || ""}</div>
        <div class="lang-en">${c.en || ""}</div>
        <div class="lang-vi">${c.vi || ""}</div>
        <div class="ipa">[${c.ipa || ""}]</div>
      </div>
      <div class="actions">
        <button class="icon-btn ${c.fav ? "active" : ""}" onclick="toggleFav(${c.id})">♥</button>
        ${allowDelete ? `<button class="icon-btn" onclick="deleteCard(${c.id})">✕</button>` : ""}
      </div>
    </article>
  `;
}

function render() {
  applyTheme();
  $("xpCount").textContent = state.xp;
  const favs = state.cards.filter((c) => c.fav);
  $("favCount").textContent = favs.length;

  $("cardList").innerHTML = state.cards.map((c) => cardTemplate(c, false)).join("");
  $("favPanel").innerHTML = favs.length
    ? favs.map((c) => cardTemplate(c, true)).join("")
    : `<div class="box">Chưa có thẻ nào được thả tim.</div>`;
}

window.toggleFav = (id) => {
  const item = state.cards.find((c) => c.id === id);
  if (!item) return;
  item.fav = !item.fav;
  if (item.fav) state.xp += 5;
  saveState();
  render();
};

window.deleteCard = (id) => {
  state.cards = state.cards.filter((c) => c.id !== id);
  saveState();
  render();
};

document.querySelectorAll(".mode-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    state.mode = btn.dataset.setMode;
    saveState();
    render();
  });
});

$("navLearn").onclick = () => {
  $("viewLearn").classList.remove("hidden");
  $("viewHeart").classList.add("hidden");
  $("navLearn").classList.add("active");
  $("navHeart").classList.remove("active");
};

$("navHeart").onclick = () => {
  $("viewHeart").classList.remove("hidden");
  $("viewLearn").classList.add("hidden");
  $("navHeart").classList.add("active");
  $("navLearn").classList.remove("active");
};

$("subFavBtn").onclick = () => {
  $("favPanel").classList.remove("hidden");
  $("editPanel").classList.add("hidden");
  $("subFavBtn").classList.add("active");
  $("subEditBtn").classList.remove("active");
};

$("subEditBtn").onclick = () => {
  $("editPanel").classList.remove("hidden");
  $("favPanel").classList.add("hidden");
  $("subEditBtn").classList.add("active");
  $("subFavBtn").classList.remove("active");
};

$("inpAppName").oninput = () => {
  state.appName = $("inpAppName").value.trim() || "HangFlash";
  saveState();
  applyTheme();
};

$("rngRadius").oninput = () => { state.radius = +$("rngRadius").value; saveState(); applyTheme(); };
$("rngBorder").oninput = () => { state.border = +$("rngBorder").value; saveState(); applyTheme(); };
$("rngPad").oninput = () => { state.pad = +$("rngPad").value; saveState(); applyTheme(); };
$("chkIpa").onchange = () => { state.showIpa = $("chkIpa").checked; saveState(); applyTheme(); };

$("inpIconFile").onchange = async (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  const img = new Image();
  img.src = URL.createObjectURL(file);
  await img.decode();

  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  const side = Math.min(img.width, img.height);
  ctx.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, 512, 512);

  state.iconDataUrl = canvas.toDataURL("image/png");
  pendingIconBlob = await new Promise((res) => canvas.toBlob(res, "image/png"));
  saveState();
  applyTheme();
};

function downloadBlob(blob, name) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

$("btnExportBrand").onclick = () => {
  const manifest = {
    name: state.appName,
    short_name: state.appName,
    start_url: "./",
    display: "standalone",
    background_color: "#f6f7f5",
    theme_color: "#4f606c",
    icons: [{ src: "./icon-512.png", sizes: "512x512", type: "image/png", purpose: "any maskable" }]
  };
  downloadBlob(new Blob([JSON.stringify(manifest, null, 2)], { type: "application/json" }), "manifest.json");
  if (pendingIconBlob) downloadBlob(pendingIconBlob, "icon-512.png");
};

$("btnAddCard").onclick = () => {
  const ko = $("newKo").value.trim();
  const en = $("newEn").value.trim();
  const vi = $("newVi").value.trim();
  const ipa = $("newIpa").value.trim();
  if (!ko && !en) return;
  state.cards.unshift({ id: Date.now(), ko, en, vi, ipa, fav: false });
  $("newKo").value = $("newEn").value = $("newVi").value = $("newIpa").value = "";
  saveState();
  render();
};

$("btnExportJson").onclick = () => {
  downloadBlob(new Blob([JSON.stringify(state, null, 2)], { type: "application/json" }), "hangflash-backup.json");
};

$("inpImportJson").onchange = async (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  try {
    const parsed = JSON.parse(await file.text());
    state = { ...DEFAULT_STATE, ...parsed };
    saveState();
    render();
    alert("Đã nhập JSON thành công.");
  } catch {
    alert("File JSON không hợp lệ.");
  }
};

$("btnReset").onclick = () => {
  state = structuredClone(DEFAULT_STATE);
  saveState();
  render();
};

render();