const fileInput = document.getElementById('fileInput');
const uploadZone = document.getElementById('uploadZone');
const workspace = document.getElementById('workspace');
const gallery = document.getElementById('gallery');
const photoCount = document.getElementById('photoCount');
const downloadAllButton = document.getElementById('downloadAllButton');
const addMoreButton = document.getElementById('addMoreButton');
const canvas = document.getElementById('processingCanvas');

const state = { photos: [] };

function addFiles(files) {
  const images = [...files].filter(file => file.type.startsWith('image/'));
  const remaining = 20 - state.photos.length;

  images.slice(0, remaining).forEach(file => {
    const url = URL.createObjectURL(file);
    const photo = { file, url, enhancedUrl: null };
    state.photos.push(photo);

    const card = document.createElement('article');
    card.className = 'photo-card';
    card.dataset.index = state.photos.length - 1;
    card.innerHTML = `
      <div class="preview"><img src="${url}" alt="Preview of ${escapeHtml(file.name)}"></div>
      <div class="card-foot">
        <span class="file-name" title="${escapeHtml(file.name)}">${escapeHtml(file.name)}</span>
        <div class="card-actions">
          <button class="icon-button remove" type="button" title="Remove photo" aria-label="Remove photo">
            <svg viewBox="0 0 24 24"><path d="M4 7h16M9 7V4h6v3m3 0-1 13H7L6 7m4 4v5m4-5v5"/></svg>
          </button>
          <button class="icon-button download" type="button" title="Download photo" aria-label="Download photo">
            <svg viewBox="0 0 24 24"><path d="M12 3v12m0 0 5-5m-5 5-5-5M5 21h14"/></svg>
          </button>
        </div>
      </div>`;

    card.querySelector('.remove').addEventListener('click', () => removePhoto(photo, card));
    card.querySelector('.download').addEventListener('click', () => downloadOne(photo));
    gallery.appendChild(card);
  });

  updateCount();
  workspace.hidden = false;
  downloadAllButton.disabled = state.photos.length === 0;
}

function updateCount() {
  photoCount.textContent = `${state.photos.length} photo${state.photos.length === 1 ? '' : 's'}`;
}

function removePhoto(photo, card) {
  URL.revokeObjectURL(photo.url);
  if (photo.enhancedUrl) URL.revokeObjectURL(photo.enhancedUrl);
  const index = state.photos.indexOf(photo);
  if (index > -1) state.photos.splice(index, 1);
  card.remove();
  updateCount();
  downloadAllButton.disabled = state.photos.length === 0;
  if (!state.photos.length) workspace.hidden = true;
}

function escapeHtml(value) {
  return value.replace(/[&<>'"]/g, character => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', "'":'&#39;', '"':'&quot;' }[character]));
}

async function enhancePhoto(photo) {
  const image = await loadImage(photo.url);
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const maxSize = 2400;
  const scale = Math.min(1, maxSize / Math.max(image.naturalWidth, image.naturalHeight));
  canvas.width = Math.round(image.naturalWidth * scale);
  canvas.height = Math.round(image.naturalHeight * scale);

  const brightness = Number(document.getElementById('brightness').value);
  const contrast = Number(document.getElementById('contrast').value);
  const warmth = Number(document.getElementById('warmth').value);
  ctx.filter = `brightness(${brightness}%) contrast(${contrast}%) saturate(108%)`;
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
  ctx.filter = 'none';

  if (warmth !== 0) {
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const amount = warmth * 0.55;
    for (let i = 0; i < imageData.data.length; i += 4) {
      imageData.data[i] = clamp(imageData.data[i] + amount);
      imageData.data[i + 2] = clamp(imageData.data[i + 2] - amount * 0.55);
    }
    ctx.putImageData(imageData, 0, 0);
  }

  const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.92));
  if (photo.enhancedUrl) URL.revokeObjectURL(photo.enhancedUrl);
  photo.enhancedUrl = URL.createObjectURL(blob);
  return { blob, photo };
}

function clamp(value) { return Math.max(0, Math.min(255, value)); }

function loadImage(url) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = url;
  });
}

async function downloadOne(photo) {
  const { blob } = await enhancePhoto(photo);
  triggerDownload(URL.createObjectURL(blob), makeName(photo.file.name));
}

async function downloadAll() {
  if (!state.photos.length) return;
  downloadAllButton.disabled = true;
  downloadAllButton.textContent = 'Preparing…';
  try {
    const zip = new JSZip();
    for (const photo of state.photos) {
      const { blob } = await enhancePhoto(photo);
      zip.file(makeName(photo.file.name), blob);
    }
    const archive = await zip.generateAsync({ type: 'blob' });
    triggerDownload(URL.createObjectURL(archive), 'photo-lighting-up.zip');
  } finally {
    downloadAllButton.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12m0 0 5-5m-5 5-5-5M5 21h14"/></svg>Download all`;
    downloadAllButton.disabled = false;
  }
}

function makeName(name) {
  const dot = name.lastIndexOf('.');
  const base = dot > 0 ? name.slice(0, dot) : name;
  return `light-up-${base}.jpg`;
}

function triggerDownload(url, name) {
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

fileInput.addEventListener('change', event => addFiles(event.target.files));
addMoreButton.addEventListener('click', () => fileInput.click());
downloadAllButton.addEventListener('click', downloadAll);

['dragenter', 'dragover'].forEach(type => {
  uploadZone.addEventListener(type, event => { event.preventEvent; uploadZone.classList.add('dragging'); });
});
['dragleave', 'drop'].forEach(type => {
  uploadZone.addEventListener(type, () => uploadZone.classList.remove('dragging'));
});
uploadZone.addEventListener('drop', event => {
  event.preventDefault();
  addFiles(event.dataTransfer.files);
});

const sliders = ['brightness', 'contrast', 'warmth'];
sliders.forEach(id => {
  const slider = document.getElementById(id);
  const output = document.getElementById(`${id}Value`);
  slider.addEventListener('input', () => {
    output.textContent = id === 'warmth' ? slider.value : `${slider.value}%`;
  });
});
