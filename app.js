// 🐑 БАРАШЕК РИСУЕТ
// Переключение вкладок
document.querySelectorAll("[data-tab]").forEach(button => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".tab").forEach(tab =>
      tab.classList.remove("active")
    );
    document.getElementById(button.dataset.tab)
      .classList.add("active");
  });
});
// 🎨 Раскраска по фотографии
let originalImage = null;
const upload = document.getElementById("number-image");
const preview = document.getElementById("number-preview");
const paletteBox = document.getElementById("number-palette");
const listBox = document.getElementById("number-list");
upload.addEventListener("change", event => {
  const file = event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    originalImage = new Image();
    originalImage.onload = () => {
      preview.innerHTML = "";
      preview.appendChild(originalImage);
      originalImage.style.maxWidth = "100%";
    };
    originalImage.src = reader.result;
  };
  reader.readAsDataURL(file);
});
document.getElementById("make-palette")
  .addEventListener("click", () => {
    if (!originalImage) {
      alert("Сначала выбери фотографию!");
      return;
    }
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    const scale = Math.min(
      1,
      500 / originalImage.width,
      500 / originalImage.height
    );
    canvas.width = Math.max(1, Math.round(originalImage.width * scale));
    canvas.height = Math.max(1, Math.round(originalImage.height * scale));
    ctx.drawImage(originalImage, 0, 0, canvas.width, canvas.height);
    const imageData = ctx.getImageData(
      0, 0, canvas.width, canvas.height
    );
    const colors = new Map();
    for (let i = 0; i < imageData.data.length; i += 4) {
      const r = Math.round(imageData.data[i] / 64) * 64;
      const g = Math.round(imageData.data[i + 1] / 64) * 64;
      const b = Math.round(imageData.data[i + 2] / 64) * 64;
      const color = [
        Math.min(255, r),
        Math.min(255, g),
        Math.min(255, b)
      ];
      const key = color.join(",");
      colors.set(key, (colors.get(key) || 0) + 1);
    }
    const sorted = [...colors.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 12);
    paletteBox.innerHTML = "";
    listBox.innerHTML = "";
    sorted.forEach(([key], index) => {
      const color = `rgb(${key})`;
      const item = document.createElement("div");
      item.style.background = color;
      item.style.width = "45px";
      item.style.height = "45px";
      item.style.borderRadius = "12px";
      item.title = `Цвет ${index + 1}`;
      paletteBox.appendChild(item);
      const label = document.createElement("p");
      label.textContent = `${index + 1}. ${color}`;
      listBox.appendChild(label);
    });
    const result = document.createElement("canvas");
    result.width = canvas.width;
    result.height = canvas.height;
    const resultCtx = result.getContext("2d");
    resultCtx.drawImage(canvas, 0, 0);
    preview.innerHTML = "";
    preview.appendChild(result);
    result.id = "generated-picture";
    result.style.maxWidth = "100%";
  });
// Скачать результат
document.getElementById("save-palette")
  .addEventListener("click", () => {
    const canvas = document.getElementById("generated-picture");
    if (!canvas) {
      alert("Сначала создай палитру!");
      return;
    }
    const link = document.createElement("a");
    link.download = "barashek-raskraska.png";
    link.href = canvas.toDataURL("image/png");
    link.click();
  });
// 🌈 Каталог цветов
const catalog = document.getElementById("catalog-list");
function addColor(name, color) {
  const item = document.createElement("div");
  item.textContent = name;
  item.style.background = color;
  item.style.padding = "15px";
  item.style.borderRadius = "12px";
  item.style.color = "#573c63";
  catalog.appendChild(item);
}
document.getElementById("add-marker")
  .addEventListener("click", () => {
    const name = document.getElementById("marker-name").value.trim();
    const color = document.getElementById("marker-color").value;
    if (!name) {
      alert("Напиши название цвета!");
      return;
    }
    addColor(name, color);
    document.getElementById("marker-name").value = "";
  });
// 🖌️ Рисование
const drawingCanvas = document.getElementById("canvas");
const drawingCtx = drawingCanvas.getContext("2d");
let drawing = false;
let erasing = false;
let undoStack = [];
drawingCtx.lineCap = "round";
drawingCtx.lineJoin = "round";
function saveUndo() {
  undoStack.push(drawingCanvas.toDataURL());
  if (undoStack.length > 20) {
    undoStack.shift();
  }
}
drawingCanvas.addEventListener("pointerdown", event => {
  drawing = true;
  saveUndo();
  drawingCanvas.setPointerCapture(event.pointerId);
  const rect = drawingCanvas.getBoundingClientRect();
  drawingCtx.beginPath();
  drawingCtx.moveTo(
    (event.clientX - rect.left) * drawingCanvas.width / rect.width,
    (event.clientY - rect.top) * drawingCanvas.height / rect.height
  );
});
drawingCanvas.addEventListener("pointermove", event => {
  if (!drawing) return;
  const rect = drawingCanvas.getBoundingClientRect();
  drawingCtx.lineWidth =
    Number(document.getElementById("brush-size").value);
  drawingCtx.strokeStyle = erasing
    ? "#ffffff"
    : document.getElementById("brush-color").value;
  drawingCtx.lineTo(
    (event.clientX - rect.left) * drawingCanvas.width / rect.width,
    (event.clientY - rect.top) * drawingCanvas.height / rect.height
  );
  drawingCtx.stroke();
});
function stopDrawing() {
  drawing = false;
  drawingCtx.beginPath();
}
drawingCanvas.addEventListener("pointerup", stopDrawing);
drawingCanvas.addEventListener("pointercancel", stopDrawing);
document.getElementById("eraser").onclick = () => {
  erasing = !erasing;
  document.getElementById("eraser").textContent =
    erasing ? "Рисовать" : "Ластик";
};
document.getElementById("undo").onclick = () => {
  const previous = undoStack.pop();
  if (!previous) return;
  const image = new Image();
  image.onload = () => {
    drawingCtx.clearRect(0, 0, drawingCanvas.width, drawingCanvas.height);
    drawingCtx.drawImage(image, 0, 0);
  };
  image.src = previous;
};
document.getElementById("clear-canvas").onclick = () => {
  if (confirm("Очистить рисунок?")) {
    saveUndo();
    drawingCtx.clearRect(0, 0, drawingCanvas.width, drawingCanvas.height);
  }
};
document.getElementById("download-drawing").onclick = () => {
  const link = document.createElement("a");
  link.download = "barashek-risunok.png";
  link.href = drawingCanvas.toDataURL();
  link.click();
};
// 💖 Сохранённые рисунки
const savedList = document.getElementById("saved-list");
function loadSaved() {
  savedList.innerHTML = "";
  let saved = [];
  try {
    saved = JSON.parse(localStorage.getItem("barashek-drawings") || "[]");
  } catch {
    saved = [];
  }
  saved.forEach(src => {
    const img = document.createElement("img");
    img.src = src;
    img.style.width = "120px";
    img.style.borderRadius = "12px";
    savedList.appendChild(img);
  });
}
document.getElementById("save-drawing").onclick = () => {
  const src = drawingCanvas.toDataURL();
  try {
    const saved = JSON.parse(
      localStorage.getItem("barashek-drawings") || "[]"
    );
    saved.unshift(src);
    localStorage.setItem(
      "barashek-drawings",
      JSON.stringify(saved.slice(0, 10))
    );
    loadSaved();
    alert("Рисунок сохранён! 💗");
  } catch {
    alert("Не удалось сохранить рисунок. Возможно, закончилось место.");
  }
};
loadSaved();
// 🐑 Барашек-помощник
const chatInput = document.getElementById("chat-input");
const chatMessages = document.getElementById("chat-messages");
function addMessage(text, type) {
  const message = document.createElement("p");
  message.className = type;
  message.textContent = text;
  chatMessages.appendChild(message);
  chatMessages.scrollTop = chatMessages.scrollHeight;
}
function sheepAnswer(question) {
  const q = question.toLowerCase();
  if (q.includes("привет")) {
    return "Привет, мой творческий друг! 🐑💗";
  }
  if (q.includes("цвет")) {
    return "Попробуй розовый, сиреневый и нежно-голубой! Они прекрасно сочетаются 🌈";
  }
  if (q.includes("рис")) {
    return "Давай нарисуем радугу, котика или волшебный замок! 🎨";
  }
  if (q.includes("помощ")) {
    return "Я помогу! Загрузи фотографию во вкладке «Раскраска» или открой «Рисование» 🖌️";
  }
  if (q.includes("спасибо")) {
    return "Всегда пожалуйста! Ты настоящий художник! 💕";
  }
  if (q.includes("иде")) {
    return "Есть идея: нарисуй милого барашка под радугой! 🐑🌈";
  }
  return "Как интересно! 💗 Я пока учусь отвечать на вопросы. Спроси меня про цвета, рисунки или раскраски!";
}
function sendMessage() {
  const question = chatInput.value.trim();
  if (!question) return;
  addMessage(question, "user-message");
  chatInput.value = "";
  setTimeout(() => {
    addMessage(sheepAnswer(question), "bot-message");
  }, 400);
}
document.getElementById("chat-send")
  .addEventListener("click", sendMessage);
chatInput.addEventListener("keydown", event => {
  if (event.key === "Enter") sendMessage();
});
console.log("🐑 Барашек рисует запущен!");