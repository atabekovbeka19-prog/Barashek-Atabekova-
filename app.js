
const $ = id => document.getElementById(id);

const STORAGE_MARKERS = "barshek-markers-v2";
const STORAGE_DRAWINGS = "barshek-drawings-v2";

function load(key, fallback = []) {
  try {
    return JSON.parse(localStorage.getItem(key)) || fallback;
  } catch {
    return fallback;
  }
}

function save(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

let markers = load(STORAGE_MARKERS);
let drawings = load(STORAGE_DRAWINGS);

// Вкладки
document.querySelectorAll(".tab").forEach(button => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".tab").forEach(tab => {
      tab.classList.remove("active");
    });
    document.querySelectorAll(".panel").forEach(panel => {
      panel.hidden = true;
    });

    button.classList.add("active");
    const panel = $(button.dataset.tab);
    if (panel) panel.hidden = false;
  });
});

// Цвета
function validHex(value) {
  return /^#[0-9a-fA-F]{6}$/.test(value);
}

function rgb(hex) {
  return {
    r: parseInt(hex.slice(1, 3), 16),
    g: parseInt(hex.slice(3, 5), 16),
    b: parseInt(hex.slice(5, 7), 16)
  };
}

function colorDistance(a, b) {
  const x = rgb(a);
  const y = rgb(b);
  return Math.sqrt(
    (x.r - y.r) ** 2 +
    (x.g - y.g) ** 2 +
    (x.b - y.b) ** 2
  );
}

function showColor(hex, title, subtitle = "") {
  const div = document.createElement("div");
  div.className = "color-result";

  const dot = document.createElement("span");
  dot.className = "dot";
  dot.style.background = hex;

  const info = document.createElement("div");
  info.className = "marker-info";

  const name = document.createElement("strong");
  name.textContent = title;

  const detail = document.createElement("small");
  detail.textContent = subtitle || hex.toUpperCase();

  info.append(name, detail,);

  const copy = document.createElement("button");
  copy.textContent = "Копировать HEX";
  copy.addEventListener("click", () => copyText(hex.toUpperCase()));

  div.append(dot, info, copy);
  return div;
}

function copyText(text) {
  if (navigator.clipboard && window.isSecureContext) {
    navigator.clipboard.writeText(text).then(() => alert("Скопировано! 💗"));
  } else {
    const input = document.createElement("textarea");
    input.value = text;
    document.body.append(input);
    input.select();
    document.execCommand("copy");
    input.remove();
    alert("Скопировано! 💗");
  }
}

// Подбор похожих маркеров
function findMatches() {
  const color = $("match-color").value;
  const results = $("match-results");
  results.replaceChildren();

  const sorted = markers
    .filter(marker => validHex(marker.color))
    .map(marker => ({
      marker,
      distance: colorDistance(color, marker.color)
    }))
    .sort((a, b) => a.distance - b.distance)
    .slice(0, 20);

  if (!sorted.length) {
    results.textContent =
      "Пока нет маркеров в базе. Добавь свои маркеры во вкладке «Маркеры» 💗";
    return;
  }

  sorted.forEach(item => {
    results.append(showColor(
      item.marker.color,
      item.marker.name,
      item.marker.brand + " · " + item.marker.color.toUpperCase()
    ));
  });
}

$("find-match").addEventListener("click", findMatches);

$("match-color").addEventListener("input", event => {
  $("match-hex").value = event.target.value.toUpperCase();
});

$("match-hex").addEventListener("change", event => {
  const value = event.target.value.trim();
  if (validHex(value)) {
    $("match-color").value = value;
  }
});

// Каталог маркеров
function renderMarkers() {
  const list = $("marker-list");
  const query = $("marker-search").value.toLowerCase().trim();
  list.replaceChildren();

  const filtered = markers.filter(marker =>
    [marker.brand, marker.name, marker.color]
      .join(" ")
      .toLowerCase()
      .includes(query)
  );

  if (!filtered.length) {
    list.textContent = "Ничего не найдено.";
    return;
  }

  filtered.forEach(marker => {
    const row = document.createElement("div");
    row.className = "marker";

    const dot = document.createElement("span");
    dot.className = "dot";
    dot.style.background = marker.color;

    const info = document.createElement("div");
    info.className = "marker-info";

    const name = document.createElement("strong");
    name.textContent = marker.name;

    const detail = document.createElement("small");
    detail.textContent = marker.brand + " · " + marker.color.toUpperCase();

    info.append(name, detail);

    const remove = document.createElement("button");
    remove.className = "remove";
    remove.textContent = "Удалить";
    remove.addEventListener("click", () => {
      markers = markers.filter(item => item.id !== marker.id);
      save(STORAGE_MARKERS, markers);
      renderMarkers();
    });

    row.append(dot, info, remove);
    list.append(row);
  });
}

$("marker-search").addEventListener("input", renderMarkers);

$("add-marker").addEventListener("click", () => {
  const brand = $("brand").value;
  const name = $("marker-name").value.trim();
  const color = $("marker-color").value;

  if (!name) {
    alert("Напиши номер или название маркера.");
    return;
  }

  markers.push({
    id: Date.now().toString(),
    brand,
    name,
    color
  });

  save(STORAGE_MARKERS, markers);
  $("marker-name").value = "";
  renderMarkers();

  alert("Маркер добавлен! 🖍️");
});

// Фото и выбор цвета
const photoInput = $("photo-input");
const photoCanvas = $("photo-canvas");
const photoContext = photoCanvas.getContext("2d", {
  willReadFrequently: true
});

let photoLoaded = false;
let selectedPhotoColor = null;

photoInput.addEventListener("change", event => {
  const file = event.target.files[0];
  if (!file) return;

  if (!file.type.startsWith("image/")) {
    alert("Выбери изображение.");
    return;
  }

  const image = new Image();
  const url = URL.createObjectURL(file);

  image.onload = () => {
    const scale = Math.min(
      1,
      1200 / image.width,
      900 / image.height
    );

    photoCanvas.width = Math.round(image.width * scale);
    photoCanvas.height = Math.round(image.height * scale);

    photoContext.drawImage(
      image,
      0,
      0,
      photoCanvas.width,
      photoCanvas.height
    );

    photoLoaded = true;
    URL.revokeObjectURL(url);
  };

  image.onerror = () => {
    alert("Не удалось открыть фотографию.");
    URL.revokeObjectURL(url);
  };

  image.src = url;
});

photoCanvas.addEventListener("click", event => {
  if (!photoLoaded) return;

  const rect = photoCanvas.getBoundingClientRect();
  const x = Math.floor(
    (event.clientX - rect.left) * photoCanvas.width / rect.width
  );
  const y = Math.floor(
    (event.clientY - rect.top) * photoCanvas.height / rect.height
  );

  const pixel = photoContext.getImageData(x, y, 1, 1).data;

  selectedPhotoColor = "#" +
    [pixel[0], pixel[1], pixel[2]]
      .map(value => value.toString(16).padStart(2, "0"))
      .join("");

  $("photo-swatch").style.background = selectedPhotoColor;
  $("photo-hex").textContent = selectedPhotoColor.toUpperCase();
  $("copy-photo-color").disabled = false;
});

$("copy-photo-color").addEventListener("click", () => {
  if (selectedPhotoColor) copyText(selectedPhotoColor);
});

// Цветовые сочетания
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

  return "#" + [r, g, b].map(v =>
    Math.round((v + m) * 255)
      .toString(16)
      .padStart(2, "0")
  ).join("");
}

function hexToHsl(hex) {
  const { r, g, b } = rgb(hex);
  const R = r / 255, G = g / 255, B = b / 255;
  const max = Math.max(R, G, B);
  const min = Math.min(R, G, B);
  const delta = max - min;

  let h = 0;
  if (delta) {
    if (max === R) h = 60 * (((G - B) / delta) % 6);
    else if (max === G) h = 60 * ((B - R) / delta + 2);
    else h = 60 * ((R - G) / delta + 4);
  }

  const l = (max + min) / 2;
  const s = delta ? delta / (1 - Math.abs(2 * l - 1)) : 0;

  return [h, s * 100, l * 100];
}

function renderHarmony(type) {
  const base = $("harmony-color").value;
  const [h, s, l] = hexToHsl(base);

  let colors = [];

  if (type === "complement") {
    colors = [h, h + 180];
  } else if (type === "analogous") {
    colors = [h - 30, h, h + 30];
  } else if (type === "triad") {
    colors = [h, h + 120, h + 240];
  } else {
    colors = [l - 25, l - 10, l, l + 10, l + 25]
      .map(lightness => hslToHex(h, s, Math.max(5, Math.min(95, lightness))));
  }

  if (type !== "mono") {
    colors = colors.map(hue => hslToHex(hue, s, l));
  }

  const results = $("harmony-results");
  results.replaceChildren();

  colors.forEach(color => {
    results.append(showColor(color, color.toUpperCase(), "Цвет сочетания"));
  });
}

document.querySelectorAll("[data-harmony]").forEach(button => {
  button.addEventListener("click", () => {
    renderHarmony(button.dataset.harmony);
  });
});

$("harmony-color").addEventListener("input", () => {
  renderHarmony("analogous");
});

// Рисовалка
const canvas = $("drawing-canvas");
const ctx = canvas.getContext("2d");

ctx.fillStyle = "#ffffff";
ctx.fillRect(0, 0, canvas.width, canvas.height);

let drawing = false;
let erasing = false;
let brushSize = 5;
let history = [];

function rememberCanvas() {
  history.push(ctx.getImageData(0, 0, canvas.width, canvas.height));
  if (history.length > 30) history.shift();
}

function point(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * canvas.width / rect.width,
    y: (event.clientY - rect.top) * canvas.height / rect.height
  };
}

canvas.addEventListener("pointerdown", event => {
  event.preventDefault();
  drawing = true;
  rememberCanvas();

  const p = point(event);
  ctx.beginPath();
  ctx.moveTo(p.x, p.y);
  ctx.lineTo(p.x + 0.1, p.y + 0.1);
  ctx.strokeStyle = erasing ? "#ffffff" : $("draw-color").value;
  ctx.lineWidth = brushSize;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.stroke();

  canvas.setPointerCapture(event.pointerId);
});

canvas.addEventListener("pointermove", event => {
  if (!drawing) return;
  event.preventDefault();

  const p = point(event);
  ctx.lineTo(p.x, p.y);
  ctx.stroke();
});

function stopDrawing() {
  drawing = false;
  ctx.beginPath();
}

canvas.addEventListener("pointerup", stopDrawing);
canvas.addEventListener("pointercancel", stopDrawing);
canvas.addEventListener("lostpointercapture", stopDrawing);

$("brush-size").addEventListener("input", event => {
  brushSize = Number(event.target.value);
  $("brush-value").textContent = brushSize;
});

$("eraser").addEventListener("click", () => {
  erasing = !erasing;
  $("eraser").textContent = erasing ? "Кисть" : "Ластик";
});

$("draw-color").addEventListener("input", () => {
  erasing = false;
  $("eraser").textContent = "Ластик";
});

$("undo").addEventListener("click", () => {
  const previous = history.pop();
  if (previous) ctx.putImageData(previous, 0, 0);
});

$("clear-canvas").addEventListener("click", () => {
  if (!confirm("Очистить весь рисунок?")) return;
  rememberCanvas();
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
});

$("download-drawing").addEventListener("click", () => {
  const link = document.createElement("a");
  link.download = "barashek-risunok.png";
  link.href = canvas.toDataURL("image/png");
  link.click();
});

function renderDrawings() {
  const list = $("saved-list");
  list.replaceChildren();

  if (!drawings.length) {
    list.textContent = "Здесь пока нет сохранённых рисунков.";
    return;
  }

  drawings.forEach((drawing, index) => {
    const item = document.createElement("div");
    item.className = "saved-item";

    const image = document.createElement("img");
    image.src = drawing.image;
    image.alt = drawing.name;
    image.style.width = "110px";
    image.style.borderRadius = "10px";

    const name = document.createElement("strong");
    name.textContent = drawing.name;

    const open = document.createElement("button");
    open.textContent = "Открыть";
    open.addEventListener("click", () => {
      const img = new Image();
      img.onload = () => {
        rememberCanvas();
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

        document.querySelector('[data-tab="draw"]').click();
      };
      img.src = drawing.image;
    });

    const remove = document.createElement("button");
    remove.className = "remove";
    remove.textContent = "Удалить";
    remove.addEventListener("click", () => {
      drawings.splice(index, 1);
      save(STORAGE_DRAWINGS, drawings);
      renderDrawings();
    });

    item.append(image, name, open, remove);
    list.append(item);
  });
}

$("save-drawing").addEventListener("click", () => {
  const name = prompt("Как назовём рисунок?", "Мой рисунок");
  if (!name) return;

  drawings.unshift({
    name,
    image: canvas.toDataURL("image/png"),
    date: new Date().toISOString()
  });

  try {
    save(STORAGE_DRAWINGS, drawings);
    renderDrawings();
    alert("Рисунок сохранён! 💗");
  } catch {
    drawings.shift();
    alert("Не хватило места для сохранения. Скачай рисунок на устройство.");
  }
});

// Палитра из 1024 оттенков
const palette = [];
for (let h = 0; h < 360; h += 22.5) {
  for (let s = 35; s <= 100; s += 9.285714) {
    for (let l = 25; l <= 80; l += 7.857143) {
      palette.push(hslToHex(h, Math.round(s), Math.round(l)));
    }
  }
}

function renderPalette() {
  const query = $("palette-search").value.trim().toLowerCase();
  const colors = palette.filter(color => color.includes(query));
  const container = $("color-palette");
  container.replaceChildren();

  $("palette-count").textContent =
    "Показано оттенков: " + colors.length + " из " + palette.length;

  colors.forEach(color => {
    const button = document.createElement("button");
    button.className = "palette-color";
    button.style.background = color;
    button.title = color.toUpperCase();

    button.addEventListener("click", () => {
      $("draw-color").value = color;
      $("match-color").value = color;
      $("match-hex").value = color.toUpperCase();
      erasing = false;
      $("eraser").textContent = "Ластик";
    });

    container.append(button);
  });
}

$("palette-search").addEventListener("input", renderPalette);

// Запуск
renderMarkers();
renderDrawings();
renderPalette();
renderHarmony("analogous");
