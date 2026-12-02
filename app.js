
const $ = id => document.getElementById(id);

const KEY = 'barshek-markers-v1';
const SAVED = 'barshek-pages-v1';

let markers = JSON.parse(localStorage.getItem(KEY) || '[]');
let saved = JSON.parse(localStorage.getItem(SAVED) || '[]');
let currentPhoto = '';

function esc(s) {
  return String(s).replace(/[&<>"']/g, c => ({
    '&':'&amp;', '<':'&lt;', '>':'&gt;',
    '"':'&quot;', "'":'&#39;'
  }[c]));
}

function persist() {
  localStorage.setItem(KEY, JSON.stringify(markers));
  localStorage.setItem(SAVED, JSON.stringify(saved));
}

// Вкладки
document.querySelectorAll('.tab').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.tab').forEach(b =>
      b.classList.toggle('active', b === btn)
    );
    ['draw', 'match', 'collection', 'saved'].forEach(id => {
      $(id).hidden = id !== btn.dataset.tab;
    });
  });
});

// Фотографии
$('photo').addEventListener('change', e => {
  const file = e.target.files[0];
  if (!file) return;

  if (!file.type.startsWith('image/')) {
    alert('Выбери изображение.');
    return;
  }

  const reader = new FileReader();
  reader.onload = () => {
    currentPhoto = reader.result;
    $('preview').src = currentPhoto;
    $('preview-wrap').hidden = false;
  };
  reader.readAsDataURL(file);
});

$('remove-photo').addEventListener('click', () => {
  currentPhoto = '';
  $('photo').value = '';
  $('preview').src = '';
  $('preview-wrap').hidden = true;
});

$('preview-wrap').insertAdjacentHTML(
  'beforeend',
  '<button id="save-page" class="small" type="button">Сохранить страницу</button>'
);

$('save-page').addEventListener('click', () => {
  if (!currentPhoto) return;
  saved.unshift({
    image: currentPhoto,
    name: 'Страница раскраски',
    date: Date.now()
  });
  persist();
  renderSaved();
  alert('Страница сохранена!');
});

// Маркеры
$('add-marker').addEventListener('click', () => {
  const brand = $('brand').value.trim();
  const name = $('marker-name').value.trim();
  const color = $('marker-color').value;

  if (!brand || !name) {
    alert('Укажи бренд и код маркера.');
    return;
  }

  markers.push({ id: Date.now(), brand, name, color });
  persist();
  renderMarkers();
  $('brand').value = '';
  $('marker-name').value = '';
});

function hexRgb(hex) {
  return [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
}

$('find-color').addEventListener('click', () => {
  const code = $('color-code').value.trim().toLowerCase();

  if (!code) {
    $('match-result').textContent = 'Введи код цвета.';
    return;
  }

  const found = markers.filter(m =>
    m.name.toLowerCase() === code
  );

  if (found.length) {
    $('match-result').innerHTML =
      '<strong>Точное совпадение:</strong><br>' +
      found.map(m =>
        `<span class="swatch" style="background:${m.color}"></span>
        ${esc(m.brand)} — ${esc(m.name)}`
      ).join('<br>');
  } else {
    $('match-result').textContent =
      'Совпадений нет. Добавь маркер в свою коллекцию.';
  }
});

function renderMarkers() {
  $('marker-list').innerHTML = markers.length
    ? markers.map(m => `
      <div class="marker">
        <span class="dot" style="background:${m.color}"></span>
        <div class="marker-info">
          <strong>${esc(m.name)}</strong>
          <small>${esc(m.brand)}</small>
        </div>
        <button class="remove" data-remove="${m.id}">Удалить</button>
      </div>
    `).join('')
    : '<p class="muted">Коллекция пока пуста.</p>';

  document.querySelectorAll('[data-remove]').forEach(b => {
    b.addEventListener('click', () => {
      markers = markers.filter(m => m.id !== Number(b.dataset.remove));
      persist();
      renderMarkers();
    });
  });
}

function renderSaved() {
  $('saved-list').innerHTML = saved.length
    ? saved.map((p, i) => `
      <div class="marker">
        <img src="${p.image}" alt=""
          style="width:54px;height:54px;object-fit:cover;border-radius:8px">
        <div class="marker-info">
          <strong>${esc(p.name)}</strong>
          <small>${new Date(p.date).toLocaleDateString('ru-RU')}</small>
        </div>
        <button class="remove" data-page="${i}">Удалить</button>
      </div>
    `).join('')
    : '<p class="muted">Пока ничего не сохранено.</p>';

  document.querySelectorAll('[data-page]').forEach(b => {
    b.addEventListener('click', () => {
      saved.splice(Number(b.dataset.page), 1);
      persist();
      renderSaved();
    });
  });
}

// ===================================
// РИСОВАЛКА И ПАЛИТРА 1024 ЦВЕТА
// ===================================

const canvas = $('drawing-canvas');
const ctx = canvas.getContext('2d');

let drawing = false;
let erasing = false;
let brush = 8;
let color = '#ff4081';
let history = [];

ctx.fillStyle = '#ffffff';
ctx.fillRect(0, 0, canvas.width, canvas.height);

function saveHistory() {
  history.push(ctx.getImageData(0, 0, canvas.width, canvas.height));
  if (history.length > 30) history.shift();
}

saveHistory();

function point(e) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (e.clientX - rect.left) * canvas.width / rect.width,
    y: (e.clientY - rect.top) * canvas.height / rect.height
  };
}

function startDraw(e) {
  e.preventDefault();
  drawing = true;
  canvas.setPointerCapture(e.pointerId);
  saveHistory();

  const p = point(e);
  ctx.beginPath();
  ctx.moveTo(p.x, p.y);
  ctx.lineTo(p.x + 0.01, p.y + 0.01);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.lineWidth = brush;
  ctx.strokeStyle = erasing ? '#ffffff' : color;
  ctx.stroke();
}

function moveDraw(e) {
  if (!drawing) return;
  e.preventDefault();

  const p = point(e);
  ctx.lineTo(p.x, p.y);
  ctx.strokeStyle = erasing ? '#ffffff' : color;
  ctx.lineWidth = brush;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke();
}

function stopDraw() {
  drawing = false;
  ctx.beginPath();
}

canvas.addEventListener('pointerdown', startDraw);
canvas.addEventListener('pointermove', moveDraw);
canvas.addEventListener('pointerup', stopDraw);
canvas.addEventListener('pointercancel', stopDraw);
canvas.addEventListener('lostpointercapture', stopDraw);

// Размер кисти
$('brush-size').addEventListener('input', e => {
  brush = Number(e.target.value);
  $('brush-value').textContent = brush + ' px';
});

// Выбор цвета
$('draw-color').addEventListener('input', e => {
  color = e.target.value;
  erasing = false;
});

// Ластик
$('eraser').addEventListener('click', () => {
  erasing = !erasing;
  $('eraser').textContent = erasing ? '✏️ Кисть' : '🧽 Ластик';
});

// Отмена
$('undo').addEventListener('click', () => {
  if (history.length <= 1) return;
  history.pop();
  ctx.putImageData(history[history.length - 1], 0, 0);
});

// Очистка
$('clear-canvas').addEventListener('click', () => {
  if (!confirm('Очистить весь рисунок?')) return;
  saveHistory();
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  history = [ctx.getImageData(0, 0, canvas.width, canvas.height)];
});

// Скачивание
$('download-drawing').addEventListener('click', () => {
  const link = document.createElement('a');
  link.download = 'barashek-risunok.png';
  link.href = canvas.toDataURL('image/png');
  link.click();
});

// Генерация палитры
const palette = $('color-palette');
const colors = [];

for (let h = 0; h < 360; h += 15) {
  for (let s = 35; s <= 100; s += 15) {
    for (let l = 20; l <= 90; l += 10) {
      if (colors.length < 1024) {
        colors.push({
          hex: hslToHex(h, s, l),
          h, s, l
        });
      }
    }
  }
}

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
      .toString(16).padStart(2, '0');
  };

  return '#' + f(0) + f(8) + f(4);
}

function renderPalette(query = '') {
  const q = query.trim().toLowerCase();

  const filtered = colors.filter(c =>
    c.hex.toLowerCase().includes(q)
  );

  $('palette-count').textContent =
    `Показано ${filtered.length} из ${colors.length} цветов`;

  palette.innerHTML = filtered.map(c => `
    <button class="palette-color"
      style="background:${c.hex}"
      title="${c.hex}"
      aria-label="Выбрать цвет ${c.hex}"
      data-color="${c.hex}">
    </button>
  `).join('');

  palette.querySelectorAll('[data-color]').forEach(btn => {
    btn.addEventListener('click', () => {
      color = btn.dataset.color;
      erasing = false;
      $('draw-color').value = color;
      $('eraser').textContent = '🧽 Ластик';
    });
  });
}

$('palette-search').addEventListener('input', e => {
  renderPalette(e.target.value);
});

renderPalette();
renderMarkers();
renderSaved();

// Service worker
if ('serviceWorker' in navigator &&
    location.protocol.startsWith('http')) {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}
