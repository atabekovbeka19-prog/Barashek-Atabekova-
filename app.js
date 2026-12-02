
const $ = id => document.getElementById(id);

const storage = {
  get(key, fallback = []) {
    try {
      return JSON.parse(localStorage.getItem(key)) ?? fallback;
    } catch {
      return fallback;
    }
  },
  set(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      alert("Память телефона заполнена. Удали старые сохранённые работы.");
    }
  }
};

// Вкладки
document.querySelectorAll(".tab").forEach(button => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".tab").forEach(b => b.classList.remove("active"));
    document.querySelectorAll(".page").forEach(p => p.classList.remove("active"));
    button.classList.add("active");
    $(button.dataset.tab).classList.add("active");
  });
});

// Раскраска по номерам
let sourceImage = null;
let resultCanvas = null;
let palette = [];

$("number-image").addEventListener("change", event => {
  const file = event.target.files[0];
  if (!file) return;

  const image = new Image();
  image.onload = () => {
    sourceImage = image;
    const preview = $("number-preview");
    preview.innerHTML = "";
    const img = document.createElement("img");
    img.src = image.src;
    preview.appendChild(img);
  };
  image.src = URL.createObjectURL(file);
});

function distance(a, b) {
  return Math.sqrt(
    (a[0] - b[0]) ** 2 +
    (a[1] - b[1]) ** 2 +
    (a[2] - b[2]) ** 2
  );
}

$("make-palette").addEventListener("click", () => {
  if (!sourceImage) {
    alert("Сначала загрузи фотографию 🐑");
    return;
  }

  const maxColors = Number($("number-style").value);
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d", { willReadFrequently: true });

  const scale = Math.min(1, 450 / Math.max(sourceImage.width, sourceImage.height));
  canvas.width = Math.max(1, Math.round(sourceImage.width * scale));
  canvas.height = Math.max(1, Math.round(sourceImage.height * scale));
  ctx.drawImage(sourceImage, 0, 0, canvas.width, canvas.height);

  const original = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const pixels = original.data;
  const buckets = new Map();

  for (let i = 0; i < pixels.length; i += 4) {
    const r = Math.round(pixels[i] / 32) * 32;
    const g = Math.round(pixels[i + 1] / 32) * 32;
    const b = Math.round(pixels[i + 2] / 32) * 32;
    const key = `${r},${g},${b}`;

    if (!buckets.has(key)) buckets.set(key, { color: [r, g, b], count: 0 });
    buckets.get(key).count++;
  }

  const colors = [...buckets.values()]
    .sort((a, b) => b.count - a.count)
    .slice(0, maxColors)
    .map(item => item.color);

  palette = colors.map((rgb, index) => ({
    number: index + 1,
    rgb,
    hex: "#" + rgb.map(v => Math.max(0, Math.min(255, v))
      .toString(16).padStart(2, "0")).join("")
  }));

  const labels = new Uint8Array(canvas.width * canvas.height);

  for (let p = 0; p < labels.length; p++) {
    const i = p * 4;
    const rgb = [pixels[i], pixels[i + 1], pixels[i + 2]];
    let best = 0;
    let bestDistance = Infinity;

    colors.forEach((color, index) => {
      const d = distance(rgb, color);
      if (d < bestDistance) {
        bestDistance = d;
        best = index;
      }
    });

    labels[p] = best + 1;
  }

  const output = ctx.createImageData(canvas.width, canvas.height);

  for (let p = 0; p < labels.length; p++) {
    const color = colors[labels[p] - 1];
    const i = p * 4;
    output.data[i] = color[0];
    output.data[i + 1] = color[1];
    output.data[i + 2] = color[2];
    output.data[i + 3] = 255;
  }

  ctx.putImageData(output, 0, 0);

  // Контуры между областями
  const result = ctx.getImageData(0, 0, canvas.width, canvas.height);
  for (let y = 1; y < canvas.height - 1; y++) {
    for (let x = 1; x < canvas.width - 1; x++) {
      const p = y * canvas.width + x;
      if (
        labels[p] !== labels[p - 1] ||
        labels[p] !== labels[p + 1] ||
        labels[p] !== labels[p - canvas.width] ||
        labels[p] !== labels[p + canvas.width]
      ) {
        const i = p * 4;
        result.data[i] = 45;
        result.data[i + 1] = 40;
        result.data[i + 2] = 45;
      }
    }
  }

  ctx.putImageData(result, 0, 0);
  resultCanvas = canvas;

  const preview = $("number-preview");
  preview.innerHTML = "";
  canvas.style.width = "100%";
  preview.appendChild(canvas);

  $("number-list").innerHTML = palette.map(item => `
    <div class="number-color">
      <strong>${item.number}</strong>
      <span style="background:${item.hex};width:30px;height:30px;border-radius:7px;border:1px solid #aaa"></span>
      ${item.hex}
    </div>
  `).join("");

  $("number-palette").hidden = false;
});

$("save-palette").addEventListener("click", () => {
  if (!resultCanvas) return alert("Сначала создай раскраску!");

  const link = document.createElement("a");
  link.download = "barashek-coloring.png";
  link.href = resultCanvas.toDataURL("image/png");
  link.click();
});

// Каталог маркеров
let markers = storage.get("barashek-markers");

function renderMarkers() {
  const query = $("catalog-search").value.toLowerCase();
  $("catalog-list").innerHTML = markers
    .filter(m => `${m.brand} ${m.code}`.toLowerCase().includes(query))
    .map((m, i) => `
      <div class="color-card">
        <div style="height:35px;background:${m.hex};border-radius:8px"></div>
        <strong>${m.brand}</strong><br>${m.code}<br>${m.hex}
        <button data-delete-marker="${i}">Удалить</button>
      </div>
    `).join("");
}

$("add-marker").addEventListener("click", () => {
  const brand = $("marker-brand").value.trim();
  const code = $("marker-code").value.trim();
  const hex = $("marker-hex").value;
  if (!brand || !code) return alert("Введи марку и номер маркера.");

  markers.push({ brand, code, hex });
  storage.set("barashek-markers", markers);
  $("marker-brand").value = "";
  $("marker-code").value = "";
  renderMarkers();
});

$("catalog-search").addEventListener("input", renderMarkers);

$("catalog-list").addEventListener("click", event => {
  const index = event.target.dataset.deleteMarker;
  if (index === undefined) return;
  markers.splice(Number(index), 1);
  storage.set("barashek-markers", markers);
  renderMarkers();
});

function colorRGB(hex) {
  return [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
}

$("search-similar").addEventListener("click", () => {
  const target = colorRGB($("target-color").value);
  $("target-hex").textContent = $("target-color").value;

  const matches = markers.map(m => ({
    ...m,
    score: distance(target, colorRGB(m.hex))
  })).sort((a, b) => a.score - b.score).slice(0, 12);

  $("similar-results").innerHTML = matches.length
    ? matches.map(m => `
      <div class="color-card">
        <div style="height:35px;background:${m.hex};border-radius:8px"></div>
        ${m.brand} ${m.code}<br>${m.hex}
      </div>`).join("")
    : "<p>Добавь маркеры в каталог, чтобы найти похожие цвета.</p>";
});

$("target-color").addEventListener("input", () => {
  $("target-hex").textContent = $("target-color").value;
});

// Цветовые сочетания
function hslToHex(h, s = 70, l = 60) {
  h = ((h % 360) + 360) % 360;
  s /= 100;
  l /= 100;
  const a = s * Math.min(l, 1 - l);
  const f = n => {
    const k = (n + h / 30) % 12;
    const c = l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
    return Math.round(255 * c).toString(16).padStart(2, "0");
  };
  return `#${f(0)}${f(8)}${f(4)}`;
}

function hexHue(hex) {
  const [r, g, b] = colorRGB(hex).map(v => v / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  if (!d) return 0;
  let h;
  if (max === r) h = ((g - b) / d) % 6;
  else if (max === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  return h * 60;
}

document.querySelectorAll("[data-harmony]").forEach(button => {
  button.addEventListener("click", () => {
    const base = $("harmony-base").value;
    const hue = hexHue(base);
    const type = button.dataset.harmony;
    const offsets = {
      complement: [0, 180],
      analogous: [-30, 0, 30],
      triadic: [0, 120, 240],
      tetradic: [0, 90, 180, 270]
    };
    const colors = offsets[type].map(offset => hslToHex(hue + offset));
    $("harmony-list").innerHTML = colors.map(color => `
      <div class="color-card">
        <div style="height:65px;background:${color};border-radius:8px"></div>
        ${color}
      </div>
    `).join("");
  });
});

// Рисование
const canvas = $("canvas");
const ctx = canvas.getContext("2d");
ctx.fillStyle = "white";
ctx.fillRect(0, 0, canvas.width, canvas.height);

let drawing = false;
let erasing = false;
let history = [];

function saveHistory() {
  history.push(ctx.getImageData(0, 0, canvas.width, canvas.height));
  if (history.length > 15) history.shift();
}

function point(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * canvas.width / rect.width,
    y: (event.clientY - rect.top) * canvas.height / rect.height
  };
}

canvas.addEventListener("pointerdown", event => {
  drawing = true;
  saveHistory();
  const p = point(event);
  ctx.beginPath();
  ctx.moveTo(p.x, p.y);
  canvas.setPointerCapture(event.pointerId);
});

canvas.addEventListener("pointermove", event => {
  if (!drawing) return;
  const p = point(event);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.lineWidth = Number($("brush-size").value);
  ctx.strokeStyle = erasing ? "white" : $("brush-color").value;
  ctx.lineTo(p.x, p.y);
  ctx.stroke();
});

function stopDrawing() {
  drawing = false;
  ctx.closePath();
}

canvas.addEventListener("pointerup", stopDrawing);
canvas.addEventListener("pointercancel", stopDrawing);

$("brush-size").addEventListener("input", () => {
  $("brush-label").textContent = $("brush-size").value;
});

$("eraser").addEventListener("click", () => {
  erasing = !erasing;
  $("eraser").textContent = erasing ? "Кисть" : "Ластик";
});

$("undo").addEventListener("click", () => {
  const previous = history.pop();
  if (previous) ctx.putImageData(previous, 0, 0);
});

$("clear").addEventListener("click", () => {
  if (!confirm("Очистить рисунок?")) return;
  saveHistory();
  ctx.fillStyle = "white";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
});

$("download").addEventListener("click", () => {
  const link = document.createElement("a");
  link.download = "barashek-drawing.png";
  link.href = canvas.toDataURL("image/png");
  link.click();
});

$("save-drawing").addEventListener("click", () => {
  const saved = storage.get("barashek-saved");
  saved.push({
    name: "Рисунок " + new Date().toLocaleString(),
    image: canvas.toDataURL("image/jpeg", 0.65)
  });
  storage.set("barashek-saved", saved);
  renderSaved();
  alert("Рисунок сохранён! 💗");
});

// Палитра для рисования
const colors = [];
for (let r = 0; r <= 255; r += 51) {
  for (let g = 0; g <= 255; g += 51) {
    for (let b = 0; b <= 255; b += 51) {
      colors.push("#" + [r, g, b].map(v => v.toString(16).padStart(2, "0")).join(""));
    }
  }
}

function renderColorGrid() {
  const query = $("palette-search").value.toLowerCase();
  const filtered = colors.filter(color => color.includes(query));
  $("palette-count").textContent = `${filtered.length} цветов`;

  $("color-grid").innerHTML = filtered.map(color => `
    <button title="${color}" style="background:${color}" data-color="${color}"></button>
  `).join("");
}

$("palette-search").addEventListener("input", renderColorGrid);
$("color-grid").addEventListener("click", event => {
  const color = event.target.dataset.color;
  if (!color) return;
  $("brush-color").value = color;
  erasing = false;
  $("eraser").textContent = "Ластик";
});

function renderSaved() {
  const saved = storage.get("barashek-saved");
  $("saved-list").innerHTML = saved.map((item, index) => `
    <div class="saved-card">
      <img src="${item.image}" alt="" style="width:100%;border-radius:8px">
      <p>${item.name}</p>
      <button data-delete-saved="${index}">Удалить</button>
    </div>
  `).join("");
}

$("saved-list").addEventListener("click", event => {
  const index = event.target.dataset.deleteSaved;
  if (index === undefined) return;
  const saved = storage.get("barashek-saved");
  saved.splice(Number(index), 1);
  storage.set("barashek-saved", saved);
  renderSaved();
});

renderMarkers();
renderColorGrid();
renderSaved();
