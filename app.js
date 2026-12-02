
"use strict";

/* =================================
   БАРАШЕК РИСУЕТ 3.0
   ================================= */

const $ = (id) => document.getElementById(id);

const STORAGE_MARKERS = "barshek-markers-v3";
const STORAGE_PALETTES = "barshek-palettes-v3";
const STORAGE_DRAWINGS = "barshek-drawings-v3";

function readStorage(key, fallback = []) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}

function writeStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    alert("Не удалось сохранить. Возможно, память браузера заполнена.");
    return false;
  }
}

let markers = readStorage(STORAGE_MARKERS);
let palettes = readStorage(STORAGE_PALETTES);
let drawings = readStorage(STORAGE_DRAWINGS);

function validHex(hex) {
  return /^#[0-9a-f]{6}$/i.test(hex);
}

function hexToRgb(hex) {
  const value = hex.replace("#", "");
  return {
    r: parseInt(value.slice(0, 2), 16),
    g: parseInt(value.slice(2, 4), 16),
    b: parseInt(value.slice(4, 6), 16)
  };
}

function rgbToHex(r, g, b) {
  return "#" + [r, g, b]
    .map(x => Math.round(x).toString(16).padStart(2, "0"))
    .join("");
}

function hslToHex(h, s, l) {
  h = ((h % 360) + 360) % 360;
  s /= 100;
  l /= 100;

  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs((h / 60) % 2 - 1));
  const m = l - c / 2;

  let r = 0, g = 0, b = 0;

  if (h < 60) [r, g, b] = [c, x, 0];
  else if (h < 120) [r, g, b] = [x, c, 0];
  else if (h < 180) [r, g, b] = [0, c, x];
  else if (h < 240) [r, g, b] = [0, x, c];
  else if (h < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];

  return rgbToHex((r + m) * 255, (g + m) * 255, (b + m) * 255);
}

function colorDistance(a, b) {
  const x = hexToRgb(a);
  const y = hexToRgb(b);

  return Math.sqrt(
    (x.r - y.r) ** 2 +
    (x.g - y.g) ** 2 +
    (x.b - y.b) ** 2
  );
}

function closestMarkers(color, limit = 3) {
  return [...markers]
    .filter(m => validHex(m.color))
    .map(m => ({ ...m, distance: colorDistance(color, m.color) }))
    .sort((a, b) => a.distance - b.distance)
    .slice(0, limit);
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[char]);
}

function notify(message) {
  alert(message);
}

/* =================================
   ПЕРЕКЛЮЧЕНИЕ РАЗДЕЛОВ
   ================================= */

document.querySelectorAll(".tab").forEach(button => {
  button.addEventListener("click", () => {
    const name = button.dataset.tab;

    document.querySelectorAll(".tab").forEach(tab => {
      tab.classList.toggle("active", tab === button);
    });

    document.querySelectorAll(".page").forEach(page => {
      page.hidden = page.id !== name;
    });

    if (name === "catalog") renderCatalog();
    if (name === "saved") renderSaved();
  });
});

/* =================================
   КАТАЛОГ МАРКЕРОВ
   ================================= */

function renderCatalog() {
  const list = $("catalog-list");
  const query = $("catalog-search").value.trim().toLowerCase();

  const filtered = markers.filter(marker => {
    return [
      marker.brand,
      marker.name,
      marker.color
    ].join(" ").toLowerCase().includes(query);
  });

  if (!filtered.length) {
    list.innerHTML = "<p>Маркеров пока нет. Добавь первый! 🖍️</p>";
    return;
  }

  list.innerHTML = filtered.map(marker => `
    <div class="marker-card">
      <span class="color-swatch"
        style="background:${marker.color}"></span>
      <div style="flex:1;min-width:0">
        <strong>${escapeHTML(marker.brand)}</strong>
        <div>${escapeHTML(marker.name)}</div>
        <small>${marker.color.toUpperCase()}</small>
      </div>
      <button data-remove-marker="${escapeHTML(marker.id)}">
        Удалить
      </button>
    </div>
  `).join("");
}

$("add-marker").addEventListener("click", () => {
  const brand = $("marker-brand").value;
  const name = $("marker-code").value.trim();
  const color = $("marker-hex").value;

  if (!name) {
    notify("Напиши номер или название маркера.");
    return;
  }

  markers.push({
    id: Date.now().toString() + Math.random().toString(16).slice(2),
    brand,
    name,
    color
  });

  if (!writeStorage(STORAGE_MARKERS, markers)) {
    markers.pop();
    return;
  }

  $("marker-code").value = "";
  renderCatalog();
  notify("Маркер добавлен! 💗");
});

$("catalog-search").addEventListener("input", renderCatalog);

$("catalog-list").addEventListener("click", event => {
  const button = event.target.closest("[data-remove-marker]");
  if (!button) return;

  const id = button.dataset.removeMarker;
  markers = markers.filter(marker => marker.id !== id);
  writeStorage(STORAGE_MARKERS, markers);
  renderCatalog();
});

/* =================================
   ПОДБОР ПОХОЖИХ ЦВЕТОВ
   ================================= */

$("target-color").addEventListener("input", () => {
  $("target-hex").value = $("target-color").value.toUpperCase();
});

$("target-hex").addEventListener("input", () => {
  const value = $("target-hex").value.trim();
  if (validHex(value)) $("target-color").value = value;
});

$("search-similar").addEventListener("click", () => {
  const color = $("target-color").value;
  const results = $("similar-results");

  if (!markers.length) {
    results.innerHTML = "<p>Сначала добавь маркеры в каталог.</p>";
    return;
  }

  const matches = closestMarkers(color, markers.length);

  results.innerHTML = `
    <h3>Твой цвет: ${color.toUpperCase()}</h3>
    ${matches.map(marker => `
      <div class="marker-card">
        <span class="color-swatch"
          style="background:${marker.color}"></span>
        <div>
          <strong>${escapeHTML(marker.brand)} ${escapeHTML(marker.name)}</strong>
          <div>${marker.color.toUpperCase()}</div>
          <small>Разница оттенков: ${Math.round(marker.distance)}</small>
        </div>
      </div>
    `).join("")}
  `;
});

/* =================================
   СОЧЕТАНИЯ ЦВЕТОВ
   ================================= */

function getHarmony(type, base) {
  const rgb = hexToRgb(base);
  const max = Math.max(rgb.r, rgb.g, rgb.b) / 255;
  const min = Math.min(rgb.r, rgb.g, rgb.b) / 255;
  const delta = max - min;

  let h = 0;
  if (delta) {
    if (max === rgb.r / 255) h = 60 * (((rgb.g - rgb.b) / 255 / delta) % 6);
    else if (max === rgb.g / 255) h = 60 * ((rgb.b - rgb.r) / 255 / delta + 2);
    else h = 60 * ((rgb.r - rgb.g) / 255 / delta + 4);
  }

  if (h < 0) h += 360;

  const l = (max + min) / 2;
  const s = delta ? delta / (1 - Math.abs(2 * l - 1)) : 0;

  const H = h;
  const S = s * 100;
  const L = l * 100;

  if (type === "pastel") {
    return [0, 45, 90, 160, 210].map((offset, i) =>
      hslToHex(H + offset, 45, 78 + (i % 2) * 8)
    );
  }

  if (type === "analog") {
    return [-60, -30, 0, 30, 60].map(offset =>
      hslToHex(H + offset, S * 100 / 100, L * 100 / 100)
    );
  }

  if (type === "contrast") {
    return [0, 180, 160, 200, 30].map(offset =>
      hslToHex(H + offset, Math.max(45, S), L)
    );
  }

  if (type === "triad") {
    return [0, 120, 240, 30, 210].map(offset =>
      hslToHex(H + offset, Math.max(45, S), L)
    );
  }

  return [base];
}

function renderHarmony(type) {
  const base = $("harmony-base").value;
  const colors = getHarmony(type, base);

  $("harmony-list").innerHTML = colors.map(color => `
    <div class="color-card">
      <span class="color-swatch" style="background:${color}"></span>
      <strong>${color.toUpperCase()}</strong>
      <button data-copy-color="${color}">Копировать</button>
    </div>
  `).join("");
}

document.querySelectorAll("[data-harmony]").forEach(button => {
  button.addEventListener("click", () => {
    renderHarmony(button.dataset.harmony);
  });
});

$("harmony-base").addEventListener("input", () => {
  renderHarmony("pastel");
});

/* =================================
   РАСКРАСКА ПО НОМЕРАМ
   ================================= */

let currentNumberPalette = [];
let numberImageUrl = "";

$("number-image").addEventListener("change", event => {
  const file = event.target.files[0];
  if (!file) return;

  if (!file.type.startsWith("image/")) {
    notify("Выбери файл изображения.");
    return;
  }

  if (numberImageUrl) URL.revokeObjectURL(numberImageUrl);
  numberImageUrl = URL.createObjectURL(file);

  $("number-preview").innerHTML = `
    <img src="${numberImageUrl}" alt="Твоя раскраска">
  `;
});

function makeNumberColors(count, style) {
  const colors = [];

  const settings = {
    pastel: { s: 48, l: 78 },
    bright: { s: 90, l: 52 },
    natural: { s: 48, l: 48 },
    dark: { s: 65, l: 30 },
    random: { s: 85, l: 55 }
  }[style] || { s: 60, l: 60 };

  const startHue = Math.floor(Math.random() * 360);

  for (let i = 0; i < count; i++) {
    const hue = style === "random"
      ? Math.floor(Math.random() * 360)
      : startHue + i * (360 / Math.max(count, 1));

    const light = style === "pastel"
      ? Math.min(88, settings.l + (i % 3) * 4)
      : style === "dark"
        ? Math.max(20, settings.l + (i % 3) * 5)
        : settings.l;

    colors.push(hslToHex(hue, settings.s, light));
  }

  return colors;
}

function renderNumberPalette() {
  const container = $("number-palette");

  if (!currentNumberPalette.length) {
    container.innerHTML = "";
    return;
  }

  container.innerHTML = currentNumberPalette.map((item, index) => {
    const matches = closestMarkers(item.color, 1);
    const match = matches[0];

    return `
      <div class="color-card">
        <div style="flex:1;min-width:0">
          <strong>Номер ${escapeHTML(item.number)}</strong>
          <div>${item.color.toUpperCase()}</div>
          <small>
            ${match
              ? "Ближайший маркер: " +
                escapeHTML(match.brand) + " " + escapeHTML(match.name)
              : "Маркера такого оттенка пока нет в твоём каталоге"}
          </small>
        </div>
        <input type="color"
          data-number-color="${index}"
          value="${item.color}"
          aria-label="Изменить цвет номера ${escapeHTML(item.number)}">
      </div>
    `;
  }).join("");
}

$("make-palette").addEventListener("click", () => {
  const numbers = [...new Set(
    $("number-list").value
      .split(/[,;\s]+/)
      .map(x => x.trim())
      .filter(x => /^\d+$/.test(x))
  )];

  if (!numbers.length) {
    notify("Введи номера участков, например: 1, 2, 3, 4, 5.");
    return;
  }

  if (numbers.length > 100) {
    notify("Пока можно подобрать цвета максимум для 100 номеров.");
    return;
  }

  const style = $("number-style").value;
  const colors = makeNumberColors(numbers.length, style);

  currentNumberPalette = numbers.map((number, i) => ({
    number,
    color: colors[i]
  }));

  renderNumberPalette();
});

$("number-palette").addEventListener("input", event => {
  const input = event.target.closest("[data-number-color]");
  if (!input) return;

  const index = Number(input.dataset.numberColor);
  if (!currentNumberPalette[index]) return;

  currentNumberPalette[index].color = input.value;
  renderNumberPalette();
});

$("save-palette").addEventListener("click", () => {
  if (!currentNumberPalette.length) {
    notify("Сначала создай палитру.");
    return;
  }

  const name = prompt("Как назвать палитру?", "Моя раскраска");
  if (name === null) return;

  palettes.push({
    id: Date.now().toString(),
    name: name.trim() || "Моя палитра",
    items: currentNumberPalette.map(item => ({ ...item })),
    date: new Date().toLocaleDateString("ru-RU")
  });

  if (writeStorage(STORAGE_PALETTES, palettes)) {
    notify("Палитра сохранена! 💗");
  }
});

/* =================================
   РИСОВАЛКА
   ================================= */

const canvas = $("canvas");
const ctx = canvas.getContext("2d");

ctx.fillStyle = "#ffffff";
ctx.fillRect(0, 0, canvas.width, canvas.height);

let drawing = false;
let erasing = false;
let lastPoint = null;
let history = [];

function rememberCanvas() {
  if (history.length >= 30) history.shift();
  history.push(ctx.getImageData(0, 0, canvas.width, canvas.height));
}

function restoreCanvas() {
  if (!history.length) {
    notify("Пока нечего отменять.");
    return;
  }

  ctx.putImageData(history.pop(), 0, 0);
}

function canvasPoint(event) {
  const rect = canvas.getBoundingClientRect();

  return {
    x: (event.clientX - rect.left) * canvas.width / rect.width,
    y: (event.clientY - rect.top) * canvas.height / rect.height
  };
}

function startDrawing(event) {
  if (event.pointerType === "mouse" && event.button !== 0) return;

  event.preventDefault();
  rememberCanvas();
  drawing = true;
  lastPoint = canvasPoint(event);

  try {
    canvas.setPointerCapture(event.pointerId);
  } catch {}

  ctx.beginPath();
  ctx.arc(
    lastPoint.x,
    lastPoint.y,
    Math.max(1, Number($("brush-size").value) / 2),
    0,
    Math.PI * 2
  );
  ctx.fillStyle = erasing ? "#ffffff" : $("brush-color").value;
  ctx.fill();
}

function drawMove(event) {
  if (!drawing || !lastPoint) return;
  event.preventDefault();

  const point = canvasPoint(event);

  ctx.beginPath();
  ctx.moveTo(lastPoint.x, lastPoint.y);
  ctx.lineTo(point.x, point.y);
  ctx.lineWidth = Number($("brush-size").value);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.strokeStyle = erasing ? "#ffffff" : $("brush-color").value;
  ctx.stroke();

  lastPoint = point;
}

function stopDrawing() {
  drawing = false;
  lastPoint = null;
}

canvas.addEventListener("pointerdown", startDrawing);
canvas.addEventListener("pointermove", drawMove);
canvas.addEventListener("pointerup", stopDrawing);
canvas.addEventListener("pointercancel", stopDrawing);
canvas.addEventListener("lostpointercapture", stopDrawing);

$("brush-size").addEventListener("input", () => {
  $("brush-label").textContent = $("brush-size").value;
});

$("eraser").addEventListener("click", () => {
  erasing = !erasing;
  $("eraser").textContent = erasing ? "Кисть" : "Ластик";
});

$("undo").addEventListener("click", restoreCanvas);

$("clear").addEventListener("click", () => {
  if (!confirm("Очистить весь рисунок?")) return;

  rememberCanvas();
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
});

$("download").addEventListener("click", () => {
  const link = document.createElement("a");
  link.download = "barashek-risunok.png";
  link.href = canvas.toDataURL("image/png");
  link.click();
});

$("save-drawing").addEventListener("click", () => {
  const name = prompt("Название рисунка:", "Мой рисунок");
  if (name === null) return;

  drawings.push({
    id: Date.now().toString(),
    name: name.trim() || "Мой рисунок",
    image: canvas.toDataURL("image/jpeg", 0.85),
    date: new Date().toLocaleDateString("ru-RU")
  });

  if (writeStorage(STORAGE_DRAWINGS, drawings)) {
    notify("Рисунок сохранён! 💗");
  }
});

/* =================================
   ПАЛИТРА ИЗ 1024 ЦВЕТОВ
   ================================= */

const allColors = [];

for (let h = 0; h < 16; h++) {
  for (let s = 0; s < 8; s++) {
    for (let l = 0; l < 8; l++) {
      allColors.push(
        hslToHex(
          h * 22.5,
          25 + s * 10,
          15 + l * 10
        )
      );
    }
  }
}

function renderColorGrid() {
  const query = $("palette-search").value.trim().toLowerCase();

  const filtered = allColors.filter(color =>
    color.toLowerCase().includes(query)
  );

  $("palette-count").textContent =
    `Оттенков показано: ${filtered.length} из ${allColors.length}`;

  $("color-grid").innerHTML = filtered.map(color => `
    <button class="palette-color"
      style="background:${color}"
      data-palette-color="${color}"
      title="${color}"
      aria-label="Выбрать ${color}">
    </button>
  `).join("");
}

$("palette-search").addEventListener("input", renderColorGrid);

$("color-grid").addEventListener("click", event => {
  const button = event.target.closest("[data-palette-color]");
  if (!button) return;

  $("brush-color").value = button.dataset.paletteColor;
  erasing = false;
  $("eraser").textContent = "Ластик";
});

/* =================================
   СОХРАНЁННЫЕ РАБОТЫ
   ================================= */

function renderSaved() {
  const list = $("saved-list");

  const paletteHTML = palettes.map(palette => `
    <div class="saved-card">
      <div style="flex:1">
        <strong>${escapeHTML(palette.name)}</strong>
        <div>${escapeHTML(palette.date)}</div>
        <small>${palette.items.length} цветов</small>
        <div class="button-group">
          <button data-open-palette="${escapeHTML(palette.id)}">
            Открыть палитру
          </button>
          <button data-delete-palette="${escapeHTML(palette.id)}">
            Удалить
          </button>
        </div>
      </div>
    </div>
  `).join("");

  const drawingHTML = drawings.map(drawing => `
    <div class="saved-card">
      <img src="${drawing.image}" alt="Рисунок">
      <div style="flex:1;min-width:0">
        <strong>${escapeHTML(drawing.name)}</strong>
        <div>${escapeHTML(drawing.date)}</div>
        <button data-open-drawing="${escapeHTML(drawing.id)}">
          Открыть
        </button>
        <button data-delete-drawing="${escapeHTML(drawing.id)}">
          Удалить
        </button>
      </div>
    </div>
  `).join("");

  list.innerHTML = `
    <h3>🎨 Палитры</h3>
    ${paletteHTML || "<p>Сохранённых палитр пока нет.</p>"}
    <h3>✏️ Рисунки</h3>
    ${drawingHTML || "<p>Сохранённых рисунков пока нет.</p>"}
  `;
}

$("saved-list").addEventListener("click", event => {
  const openPalette = event.target.closest("[data-open-palette]");
  const deletePalette = event.target.closest("[data-delete-palette]");
  const openDrawing = event.target.closest("[data-open-drawing]");
  const deleteDrawing = event.target.closest("[data-delete-drawing]");

  if (openPalette) {
    const palette = palettes.find(p => p.id === openPalette.dataset.openPalette);
    if (!palette) return;

    currentNumberPalette = palette.items.map(item => ({ ...item }));

    document.querySelector('[data-tab="numbers"]').click();
    renderNumberPalette();
  }

  if (deletePalette) {
    palettes = palettes.filter(p => p.id !== deletePalette.dataset.deletePalette);
    writeStorage(STORAGE_PALETTES, palettes);
    renderSaved();
  }

  if (openDrawing) {
    const drawing = drawings.find(d => d.id === openDrawing.dataset.openDrawing);
    if (!drawing) return;

    const img = new Image();
    img.onload = () => {
      rememberCanvas();
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      document.querySelector('[data-tab="drawing"]').click();
    };
    img.src = drawing.image;
  }

  if (deleteDrawing) {
    drawings = drawings.filter(d => d.id !== deleteDrawing.dataset.deleteDrawing);
    writeStorage(STORAGE_DRAWINGS, drawings);
    renderSaved();
  }
});

/* =================================
   КОПИРОВАНИЕ ЦВЕТОВ
   ================================= */

document.addEventListener("click", async event => {
  const button = event.target.closest("[data-copy-color]");
  if (!button) return;

  const color = button.dataset.copyColor;

  try {
    await navigator.clipboard.writeText(color);
    notify("Цвет скопирован: " + color);
  } catch {
    notify("Цвет: " + color);
  }
});

/* =================================
   ЗАПУСК
   ================================= */

renderCatalog();
renderColorGrid();
renderHarmony("pastel");
renderSaved();

console.log("Барашек рисует 3.0 готов! 🐑");
