
'use strict';

const $ = id => document.getElementById(id);

const MARKERS_KEY = 'barshek-markers-v2';
const DRAWINGS_KEY = 'barshek-drawings-v2';

function load(key) {
  try {
    const value = JSON.parse(localStorage.getItem(key) || '[]');
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}

let markers = load(MARKERS_KEY);
let drawings = load(DRAWINGS_KEY);
let selectedColor = '#ff4081';
let brushSize = 8;
let erasing = false;

function saveData() {
  try {
    localStorage.setItem(MARKERS_KEY, JSON.stringify(markers));
    localStorage.setItem(DRAWINGS_KEY, JSON.stringify(drawings));
    return true;
  } catch {
    alert('Недостаточно места для сохранения. Удали несколько старых рисунков.');
    return false;
  }
}

function esc(value) {
  return String(value).replace(/[&<>"']/g, c => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  })[c]);
}

// Вкладки
document.querySelectorAll('.tab').forEach(button => {
  button.addEventListener('click', () => {
    document.querySelectorAll('.tab').forEach(tab => {
      tab.classList.toggle('active', tab === button);
    });

    ['draw', 'collection', 'saved'].forEach(id => {
      $(id).hidden = id !== button.dataset.tab;
    });
  });
});

// ===================================
// РИСОВАЛКА
// ===================================

const canvas = $('drawing-canvas');
const ctx = canvas.getContext('2d');

let drawing = false;
let history = [];
let historyIndex = -1;

function paintWhite() {
  ctx.save();
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.restore();
}

function saveHistory() {
  if (historyIndex < history.length - 1) {
    history = history.slice(0, historyIndex + 1);
  }

  history.push(ctx.getImageData(0, 0, canvas.width, canvas.height));

  if (history.length > 30) history.shift();

  historyIndex = history.length - 1;
}

function restoreHistory() {
  if (historyIndex < 0) return;
  ctx.putImageData(history[historyIndex], 0, 0);
}

paintWhite();
saveHistory();

function getPoint(event) {
  const rect = canvas.getBoundingClientRect();

  return {
    x: (event.clientX - rect.left) * canvas.width / rect.width,
    y: (event.clientY - rect.top) * canvas.height / rect.height
  };
}

function startDraw(event) {
  event.preventDefault();

  drawing = true;
  canvas.setPointerCapture(event.pointerId);

  saveHistory();

  const p = getPoint(event);

  ctx.beginPath();
  ctx.moveTo(p.x, p.y);
  ctx.lineTo(p.x + 0.1, p.y + 0.1);

  ctx.lineWidth = brushSize;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = erasing ? '#ffffff' : selectedColor;
  ctx.stroke();
}

function moveDraw(event) {
  if (!drawing) return;

  event.preventDefault();

  const p = getPoint(event);

  ctx.lineTo(p.x, p.y);
  ctx.lineWidth = brushSize;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = erasing ? '#ffffff' : selectedColor;
  ctx.stroke();
}

function stopDraw() {
  if (!drawing) return;

  drawing = false;
  ctx.beginPath();
}

canvas.addEventListener('pointerdown', startDraw);
canvas.addEventListener('pointermove', moveDraw);
canvas.addEventListener('pointerup', stopDraw);
canvas.addEventListener('pointercancel', stopDraw);
canvas.addEventListener('lostpointercapture', stopDraw);

// Цвет кисти
$('draw-color').addEventListener('input', event => {
  selectedColor = event.target.value;
  erasing = false;
  $('eraser').textContent = '🧽 Ластик';
});

// Размер кисти
$('brush-size').addEventListener('input', event => {
  brushSize = Number(event.target.value);
  $('brush-value').textContent = brushSize + ' px';
});

// Ластик
$('eraser').addEventListener('click', () => {
  erasing = !erasing;
  $('eraser').textContent = erasing ? '✏️ Кисть' : '🧽 Ластик';
});

// Отмена
$('undo').addEventListener('click', () => {
  if (historyIndex <= 0) return;

  historyIndex--;
  restoreHistory();
});

// Очистка
$('clear-canvas').addEventListener('click', () => {
  if (!confirm('Очистить весь рисунок?')) return;

  saveHistory();
  paintWhite();

  history[historyIndex] = ctx.getImageData(
    0, 0, canvas.width, canvas.height
  );
});

// Скачать рисунок
$('download-drawing').addEventListener('click', () => {
  const link = document.createElement('a');
  link.download = 'barashek-risunok.png';
  link.href = canvas.toDataURL('image/png');
  link.click();
});

// Сохранить рисунок
$('save-drawing').addEventListener('click', () => {
  try {
    const image = canvas.toDataURL('image/jpeg', 0.75);

    drawings.unshift({
      id: Date.now(),
      image,
      date: Date.now()
    });

    if (saveData()) {
      renderDrawings();
      alert('Рисунок сохранён! ❤️');
    }
  } catch {
    alert('Не удалось сохранить рисунок.');
  }
});

// ===================================
// ПАЛИТРА — РОВНО 1024 ЦВЕТА
// ===================================

function hslToHex(h, s, l) {
  s /= 100;
  l /= 100;

  const k = n => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);

  const f = n => {
    const value = l - a * Math.max(
      -1,
      Math.min(k(n) - 3, Math.min(9 - k(n), 1))
    );

    return Math.round(255 * value)
      .toString(16)
      .padStart(2, '0');
  };

  return '#' + f(0) + f(8) + f(4);
}

const palette = $('color-palette');
const colors = [];

for (let h = 0; h < 360; h += 22.5) {
  for (let s = 30; s <= 100; s += 10) {
    for (let l = 20; l <= 90; l += 10) {
      colors.push(hslToHex(h, s, l));
    }
  }
}

function renderPalette(query = '') {
  const q = query.trim().toLowerCase();

  const filtered = colors.filter(hex => hex.includes(q));

  $('palette-count').textContent =
    `Показано ${filtered.length} из ${colors.length} цветов`;

  palette.innerHTML = filtered.map(hex => `
    <button
      class="palette-color"
      type="button"
      style="background:${hex}"
      title="${hex}"
      aria-label="Выбрать цвет ${hex}"
      data-color="${hex}">
    </button>
  `).join('');
}

palette.addEventListener('click', event => {
  const button = event.target.closest('[data-color]');
  if (!button) return;

  selectedColor = button.dataset.color;
  $('draw-color').value = selectedColor;
  erasing = false;
  $('eraser').textContent = '🧽 Ластик';
});

$('palette-search').addEventListener('input', event => {
  renderPalette(event.target.value);
});

// ===================================
// КОЛЛЕКЦИЯ МАРКЕРОВ
// ===================================

const collection = $('collection');

const markerSearch = document.createElement('input');
markerSearch.type = 'search';
markerSearch.placeholder = '🔎 Поиск маркера по бренду или коду...';
markerSearch.id = 'marker-search';

$('marker-list').before(markerSearch);

$('add-marker').addEventListener('click', () => {
  const brand = $('brand').value.trim();
  const name = $('marker-name').value.trim();
  const color = $('marker-color').value;

  if (!brand || !name) {
    alert('Выбери бренд и укажи код маркера.');
    return;
  }

  markers.unshift({
    id: Date.now() + Math.random(),
    brand,
    name,
    color
  });

  if (saveData()) {
    $('marker-name').value = '';
    renderMarkers();
  }
});

function renderMarkers(query = '') {
  const q = query.trim().toLowerCase();

  const filtered = markers.filter(marker =>
    marker.brand.toLowerCase().includes(q) ||
    marker.name.toLowerCase().includes(q) ||
    marker.color.toLowerCase().includes(q)
  );

  $('marker-list').innerHTML = filtered.length
    ? filtered.map(marker => `
      <div class="marker">
        <span class="dot" style="background:${esc(marker.color)}"></span>
        <div class="marker-info">
          <strong>${esc(marker.name)}</strong>
          <small>${esc(marker.brand)} · ${esc(marker.color)}</small>
        </div>
        <button class="remove" data-remove="${marker.id}">
          Удалить
        </button>
      </div>
    `).join('')
    : '<p class="muted">Маркеры не найдены.</p>';
}

markerSearch.addEventListener('input', event => {
  renderMarkers(event.target.value);
});

$('marker-list').addEventListener('click', event => {
  const button = event.target.closest('[data-remove]');
  if (!button) return;

  markers = markers.filter(
    marker => String(marker.id) !== button.dataset.remove
  );

  saveData();
  renderMarkers(markerSearch.value);
});

// ===================================
// СОХРАНЁННЫЕ РИСУНКИ
// ===================================

function renderDrawings() {
  $('saved-list').innerHTML = drawings.length
    ? drawings.map(drawing => `
      <div class="marker">
        <img
          src="${drawing.image}"
          alt="Мой рисунок"
          style="width:90px;height:75px;object-fit:cover;border-radius:9px">
        <div class="marker-info">
          <strong>Мой рисунок</strong>
          <small>${new Date(drawing.date).toLocaleDateString('ru-RU')}</small>
        </div>
        <button class="remove" data-drawing="${drawing.id}">
          Удалить
        </button>
      </div>
    `).join('')
    : '<p class="muted">Пока рисунков нет. Нарисуй что-нибудь красивое! ❤️</p>';
}

$('saved-list').addEventListener('click', event => {
  const button = event.target.closest('[data-drawing]');
  if (!button) return;

  drawings = drawings.filter(
    drawing => String(drawing.id) !== button.dataset.drawing
  );

  saveData();
  renderDrawings();
});

// Запуск
renderPalette();
renderMarkers();
renderDrawings();
