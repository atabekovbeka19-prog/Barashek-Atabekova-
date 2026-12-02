
document.addEventListener("DOMContentLoaded", () => {
  const $ = id => document.getElementById(id);

  // Переключение вкладок
  document.querySelectorAll(".tab").forEach(tab => {
    tab.addEventListener("click", () => {
      document.querySelectorAll(".tab").forEach(t => t.classList.remove("active"));
      document.querySelectorAll(".page").forEach(p => p.classList.remove("active"));
      tab.classList.add("active");
      $(tab.dataset.page).classList.add("active");
    });
  });

  // Создание раскраски из фотографии
  let sourceImage = null;
  let resultCanvas = null;
  let palette = [];

  $("number-image").addEventListener("change", event => {
    const file = event.target.files[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      alert("Выбери изображение.");
      return;
    }

    const image = new Image();
    image.onload = () => {
      sourceImage = image;
      $("number-preview").innerHTML = "";
      const preview = document.createElement("img");
      preview.src = image.src;
      preview.alt = "Загруженная фотография";
      $("number-preview").appendChild(preview);
    };
    image.onerror = () => alert("Не удалось открыть фотографию.");
    image.src = URL.createObjectURL(file);
  });

  $("make-palette").addEventListener("click", () => {
    if (!sourceImage) {
      alert("Сначала загрузи фотографию.");
      return;
    }

    const count = Number($("number-style").value) || 8;
    const scale = Math.min(1, 700 / sourceImage.width, 500 / sourceImage.height);
    const width = Math.max(1, Math.round(sourceImage.width * scale));
    const height = Math.max(1, Math.round(sourceImage.height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    ctx.drawImage(sourceImage, 0, 0, width, height);

    const imageData = ctx.getImageData(0, 0, width, height);
    const data = imageData.data;
    const buckets = new Map();

    for (let i = 0; i < data.length; i += 4) {
      const r = Math.round(data[i] / 32) * 32;
      const g = Math.round(data[i + 1] / 32) * 32;
      const b = Math.round(data[i + 2] / 32) * 32;
      const key = [r, g, b].join(",");
      buckets.set(key, (buckets.get(key) || 0) + 1);
    }

    const sorted = [...buckets.entries()].sort((a, b) => b[1] - a[1]);
    palette = sorted.slice(0, count).map(([key]) => {
      const [r, g, b] = key.split(",").map(Number);
      return { r, g, b, hex: rgbHex(r, g, b) };
    });

    if (!palette.length) return;

    for (let i = 0; i < data.length; i += 4) {
      let best = palette[0];
      let distance = Infinity;

      for (const color of palette) {
        const d =
          (data[i] - color.r) ** 2 +
          (data[i + 1] - color.g) ** 2 +
          (data[i + 2] - color.b) ** 2;

        if (d < distance) {
          distance = d;
          best = color;
        }
      }

      data[i] = best.r;
      data[i + 1] = best.g;
      data[i + 2] = best.b;
    }

    ctx.putImageData(imageData, 0, 0);

    // Упрощённые контуры между цветными участками
    const pixels = ctx.getImageData(0, 0, width, height);
    const original = pixels.data;
    const output = new Uint8ClampedArray(original);

    for (let y = 1; y < height - 1; y++) {
      for (let x = 1; x < width - 1; x++) {
        const i = (y * width + x) * 4;
        const right = i + 4;
        const down = i + width * 4;

        const changedRight =
          original[i] !== original[right] ||
          original[i + 1] !== original[right + 1] ||
          original[i + 2] !== original[right + 2];

        const changedDown =
          original[i] !== original[down] ||
          original[i + 1] !== original[down + 1] ||
          original[i + 2] !== original[down + 2];

        if (changedRight || changedDown) {
          output[i] = 55;
          output[i + 1] = 45;
          output[i + 2] = 55;
        }
      }
    }

    pixels.data.set(output);
    ctx.putImageData(pixels, 0, 0);

    resultCanvas = canvas;
    $("number-preview").innerHTML = "";
    $("number-preview").appendChild(canvas);

    $("number-palette").innerHTML = "";
    $("number-list").innerHTML = "";

    palette.forEach((color, index) => {
      const swatch = document.createElement("div");
      swatch.className = "number-color";

      const circle = document.createElement("span");
      circle.style.cssText =
        `display:inline-block;width:28px;height:28px;border-radius:50%;background:${color.hex}`;

      const label = document.createElement("span");
      label.textContent = `${index + 1}. ${color.hex}`;

      swatch.append(circle, label);
      $("number-list").appendChild(swatch);
    });

    $("number-palette").textContent =
      `Получено цветов: ${palette.length}`;
  });

  $("save-palette").addEventListener("click", () => {
    if (!resultCanvas) {
      alert("Сначала создай раскраску.");
      return;
    }

    downloadCanvas(resultCanvas, "barashek-raskraska.png");
  });

  function rgbHex(r, g, b) {
    return "#" + [r, g, b]
      .map(v => Math.max(0, Math.min(255, v)).toString(16).padStart(2, "0"))
      .join("");
  }

  function downloadCanvas(canvas, filename) {
    const link = document.createElement("a");
    link.download = filename;
    link.href = canvas.toDataURL("image/png");
    link.click();
  }

  // Каталог маркеров
  let markers = JSON.parse(localStorage.getItem("barashek-markers") || "[]");

  function renderMarkers() {
    $("catalog-list").innerHTML = "";

    markers.forEach((marker, index) => {
      const card = document.createElement("div");
      card.className = "color-card";

      const swatch = document.createElement("span");
      swatch.style.cssText =
        `display:inline-block;width:25px;height:25px;border-radius:50%;background:${marker.color};vertical-align:middle;margin-right:8px`;

      const name = document.createElement("span");
      name.textContent = marker.name + " " + marker.color;

      const remove = document.createElement("button");
      remove.textContent = "Удалить";
      remove.addEventListener("click", () => {
        markers.splice(index, 1);
        saveMarkers();
      });

      card.append(swatch, name, remove);
      $("catalog-list").appendChild(card);
    });
  }

  function saveMarkers() {
    localStorage.setItem("barashek-markers", JSON.stringify(markers));
    renderMarkers();
  }

  $("add-marker").addEventListener("click", () => {
    const name = $("marker-name").value.trim();
    const color = $("marker-color").value;

    if (!name) {
      alert("Напиши название маркера.");
      return;
    }

    markers.push({ name, color });
    $("marker-name").value = "";
    saveMarkers();
  });

  renderMarkers();

  // Подбор похожих цветов
  const colorGrid = [];
  for (let r = 0; r <= 255; r += 51) {
    for (let g = 0; g <= 255; g += 51) {
      for (let b = 0; b <= 255; b += 51) {
        colorGrid.push({ r, g, b, hex: rgbHex(r, g, b) });
      }
    }
  }

  $("search-similar").addEventListener("click", () => {
    const hex = $("picker-color").value;
    const target = hex.match(/[a-f\d]{2}/gi).map(v => parseInt(v, 16));

    const similar = colorGrid
      .map(c => ({
        ...c,
        distance:
          (c.r - target[0]) ** 2 +
          (c.g - target[1]) ** 2 +
          (c.b - target[2]) ** 2
      }))
      .sort((a, b) => a.distance - b.distance)
      .slice(0, 12);

    $("similar-results").innerHTML = "";

    similar.forEach(c => {
      const card = document.createElement("div");
      card.className = "color-card";
      card.textContent = c.hex;
      card.style.borderLeft = `24px solid ${c.hex}`;
      $("similar-results").appendChild(card);
    });
  });

  // Сочетания цветов
  $("harmony-list").innerHTML = "";

  document.querySelectorAll("[data-harmony]").forEach(button => {
    button.addEventListener("click", () => {
      const hex = $("harmony-color").value;
      const rgb = hex.match(/[a-f\d]{2}/gi).map(v => parseInt(v, 16));
      const [h, s, l] = rgbToHsl(...rgb);

      let hues;
      if (button.dataset.harmony === "complement") {
        hues = [h, h + 180];
      } else if (button.dataset.harmony === "analogous") {
        hues = [h - 30, h, h + 30];
      } else {
        hues = [h, h + 120, h + 240];
      }

      $("harmony-list").innerHTML = "";

      hues.forEach(angle => {
        const color = hslToHex((angle + 360) % 360, s, l);
        const card = document.createElement("div");
        card.className = "color-card";
        card.textContent = color;
        card.style.borderTop = `35px solid ${color}`;
        $("harmony-list").appendChild(card);
      });
    });
  });

  function rgbToHsl(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    let h = 0, s = 0;
    const l = (max + min) / 2;

    if (max !== min) {
      const d = max - min;
      s = l > .5 ? d / (2 - max - min) : d / (max + min);

      switch (max) {
        case r: h = (g - b) / d + (g < b ? 6 : 0); break;
        case g: h = (b - r) / d + 2; break;
        default: h = (r - g) / d + 4;
      }
      h *= 60;
    }
    return [h, s, l];
  }

  function hslToHex(h, s, l) {
    const a = s * Math.min(l, 1 - l);
    const f = n => {
      const k = (n + h / 30) % 12;
      const c = l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
      return Math.round(255 * c);
    };
    return rgbHex(f(0), f(8), f(4));
  }

  // Рисование
  const canvas = $("canvas");
  const ctx = canvas.getContext("2d");
  let drawing = false;
  let erasing = false;
  let history = [];

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  function remember() {
    history.push(ctx.getImageData(0, 0, canvas.width, canvas.height));
    if (history.length > 20) history.shift();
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
    remember();
    drawing = true;
    const p = point(event);
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    canvas.setPointerCapture(event.pointerId);
  });

  canvas.addEventListener("pointermove", event => {
    if (!drawing) return;
    const p = point(event);
    ctx.lineWidth = Number($("brush-size").value);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = erasing ? "#ffffff" : $("brush-color").value;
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

  $("eraser").addEventListener("click", () => {
    erasing = !erasing;
    $("eraser").textContent = erasing ? "Кисть" : "Ластик";
  });

  $("undo").addEventListener("click", () => {
    if (!history.length) return;
    ctx.putImageData(history.pop(), 0, 0);
  });

  $("clear-canvas").addEventListener("click", () => {
    remember();
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  });

  $("download-drawing").addEventListener("click", () => {
    downloadCanvas(canvas, "barashek-risunok.png");
  });

  // Сохранённые рисунки
  function renderSaved() {
    $("saved-list").innerHTML = "";
    const saved = JSON.parse(localStorage.getItem("barashek-saved") || "[]");

    saved.forEach((item, index) => {
      const card = document.createElement("div");
      card.className = "saved-card";

      const img = document.createElement("img");
      img.src = item;
      img.alt = "Мой рисунок";
      img.style.width = "100%";

      const remove = document.createElement("button");
      remove.textContent = "Удалить";
      remove.addEventListener("click", () => {
        saved.splice(index, 1);
        localStorage.setItem("barashek-saved", JSON.stringify(saved));
        renderSaved();
      });

      card.append(img, remove);
      $("saved-list").appendChild(card);
    });
  }

  $("save-drawing").addEventListener("click", () => {
    try {
      const saved = JSON.parse(localStorage.getItem("barashek-saved") || "[]");
      saved.unshift(canvas.toDataURL("image/png"));
      if (saved.length > 10) saved.pop();
      localStorage.setItem("barashek-saved", JSON.stringify(saved));
      renderSaved();
      alert("Рисунок сохранён! 💗");
    } catch (error) {
      alert("Не удалось сохранить. Возможно, память браузера заполнена.");
    }
  });

  renderSaved();
});
