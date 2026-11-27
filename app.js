const fileInput = document.getElementById('fileInput');
const uploadZone = document.getElementById('uploadZone');
const workspace = document.getElementById('workspace');
const gallery = document.getElementById('gallery');
const photoCount = document.getElementById('photoCount');
const downloadAllButton = document.getElementById('downloadAllButton');
const addMoreButton = document.getElementById('addMoreButton');

const state = { photos: [] };
const MAX_PHOTOS = 20;

function addFiles(files) {
  const images = [...files].filter(file => ['image/jpeg', 'image/png', 'image/webp'].includes(file.type));
  const remaining = MAX_PHOTOS - state.photos.length;
  if (images.length > remaining) {
    alert(`You can edit up to ${MAX_PHOTOS} photos at once. ${remaining} more can be added.`);
  }

  images.slice(0, Math.max(0, remaining)).forEach(file => {
    const photo = {
      file,
      url: URL.createObjectURL(file),
      brightness: 115,
      contrast: 105,
      warmth: 4,
      ready: false,
      originalView: false
    };
    state.photos.push(photo);
    createCard(photo);
  });

  updateCount();
  workspace.hidden = state.photos.length === 0;
  downloadAllButton.disabled = state.photos.length === 0;
  fileInput.value = '';
}

function createCard(photo) {
  const card = document.createElement('article');
  card.className = 'photo-card';
  card.innerHTML = `
    <div class="preview">
      <img class="photo-preview" alt="Photo preview" />
      <span class="auto-badge">✦ Auto light</span>
      <button class="compare-button" type="button">Show original</button>
    </div>
    <div class="card-foot">
      <span class="file-name"></span>
      <div class="card-actions">
        <button class="icon-button reset" type="button" title="Apply auto lighting again" aria-label="Apply auto lighting again">✦</button>
        <button class="icon-button download" type="button" title="Download enhanced photo" aria-label="Download enhanced photo">
          <svg viewBox="0 0 24 24"><path d="M12 3v12m0 0 5-5m-5 5-5-5M5 21h14"/></svg>
        </button>
        <button class="icon-button remove" type="button" title="Remove photo" aria-label="Remove photo">
          <svg viewBox="0 0 24 24"><path d="M4 7h16M9 7V4h6v3m3 0-1 13H7L6 7m4 4v5m4-5v5"/></svg>
        </button>
      </div>
    </div>
    <div class="photo-controls">
      <label>Brightness <output data-value="brightness"></output></label>
      <input data-setting="brightness" type="range" min="75" max="170" value="115" aria-label="Brightness" />
      <label>Contrast <output data-value="contrast"></output></label>
      <input data-setting="contrast" type="range" min="75" max="145" value="105" aria-label="Contrast" />
      <label>Warmth <output data-value="warmth"></output></label>
      <input data-setting="warmth" type="range" min="-20" max="20" value="4" aria-label="Warmth" />
    </div>`;

  const preview = card.querySelector('.photo-preview');
  const name = card.querySelector('.file-name');
  name.textContent = photo.file.name;
  name.title = photo.file.name;
  preview.src = photo.url;
  preview.alt = `Enhanced preview of ${photo.file.name}`;
  photo.card = card;
  photo.preview = preview;
  photo.badge = card.querySelector('.auto-badge');

  card.querySelectorAll('[data-setting]').forEach(input => {
    const setting = input.dataset.setting;
    input.addEventListener('input', () => {
      photo[setting] = Number(input.value);
      photo.badge.hidden = true;
      updatePreview(photo);
      updateOutput(card, setting);
    });
    updateOutput(card, setting);
  });

  card.querySelector('.compare-button').addEventListener('click', event => {
    photo.originalView = !photo.originalView;
    event.currentTarget.textContent = photo.originalView ? 'Show enhanced' : 'Show original';
    updatePreview(photo);
  });
  card.querySelector('.reset').addEventListener('click', () => autoEnhance(photo));
  card.querySelector('.download').addEventListener('click', () => downloadOne(photo));
  card.querySelector('.remove').addEventListener('click', () => removePhoto(photo));
  gallery.appendChild(card);

  loadImage(photo.url).then(image => autoEnhance(photo, image)).catch(() => {
    photo.badge.textContent = 'Could not load';
    photo.badge.hidden = false;
  });
}

function updateOutput(card, setting) {
  const value = card.querySelector(`[data-setting="${setting}"]`).value;
  card.querySelector(`[data-value="${setting}"]`).textContent = setting === 'warmth' ? value : `${value}%`;
}

function updatePreview(photo) {
  if (photo.originalView) {
    photo.preview.style.filter = 'none';
    return;
  }
  const warmth = photo.warmth;
  photo.preview.style.filter = `brightness(${photo.brightness}%) contrast(${photo.contrast}%) saturate(108%) sepia(${Math.max(0, warmth) * 0.35}%) hue-rotate(${Math.min(0, warmth) * 1.2}deg)`;
}

async function autoEnhance(photo, loadedImage) {
  const image = loadedImage || await loadImage(photo.url);
  const sample = document.createElement('canvas');
  const maxSampleSize = 160;
  const scale = Math.min(1, maxSampleSize / Math.max(image.naturalWidth, image.naturalHeight));
  sample.width = Math.max(1, Math.round(image.naturalWidth * scale));
  sample.height = Math.max(1, Math.round(image.naturalHeight * scale));
  const ctx = sample.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(image, 0, 0, sample.width, sample.height);
  const pixels = ctx.getImageData(0, 0, sample.width, sample.height).data;
  let total = 0;
  let min = 255;
  let max = 0;
  let count = 0;
  for (let i = 0; i < pixels.length; i += 4) {
    const luminance = 0.2126 * pixels[i] + 0.7152 * pixels[i + 1] + 0.0722 * pixels[i + 2];
    total += luminance;
    min = Math.min(min, luminance);
    max = Math.max(max, luminance);
    count++;
  }

  const average = total / Math.max(1, count);
  const range = max - min;
  // Estimate gentle per-photo exposure and contrast corrections from its own pixels.
  photo.brightness = Math.round(clamp(142 / Math.max(1, average) * 100, 85, 155));
  photo.contrast = Math.round(clamp(105 + (120 - range) * 0.12, 90, 118));
  photo.warmth = 4;
  photo.originalView = false;
  photo.ready = true;
  photo.badge.textContent = '✦ Auto light applied';
  photo.badge.hidden = false;
  syncControls(photo);
  updatePreview(photo);
}

function syncControls(photo) {
  for (const setting of ['brightness', 'contrast', 'warmth']) {
    const input = photo.card.querySelector(`[data-setting="${setting}"]`);
    input.value = photo[setting];
    updateOutput(photo.card, setting);
  }
}

function clamp(value, min, max) { return Math.max(min, Math.min(max, value)); }

function loadImage(url) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = url;
  });
}

async function renderEnhanced(photo) {
  const image = await loadImage(photo.url);
  const canvas = document.createElement('canvas');
  canvas.width = image.naturalWidth;
  canvas.height = image.naturalHeight;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.filter = `brightness(${photo.brightness}%) contrast(${photo.contrast}%) saturate(108%)`;
  ctx.drawImage(image, 0, 0);
  ctx.filter = 'none';

  if (photo.warmth !== 0) {
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const amount = photo.warmth * 0.55;
    for (let i = 0; i < imageData.data.length; i += 4) {
      imageData.data[i] = clamp(imageData.data[i] + amount, 0, 255);
      imageData.data[i + 2] = clamp(imageData.data[i + 2] - amount * 0.55, 0, 255);
    }
    ctx.putImageData(imageData, 0, 0);
  }

  return new Promise((resolve, reject) => {
    canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('Could not export this photo.')), 'image/jpeg', 0.94);
  });
}

async function downloadOne(photo) {
  try {
    const blob = await renderEnhanced(photo);
    triggerDownload(URL.createObjectURL(blob), makeName(photo.file.name));
  } catch (error) {
    alert(`Could not download ${photo.file.name}. Try a smaller image or another format.`);
  }
}

async function downloadAll() {
  if (!state.photos.length) return;
  downloadAllButton.disabled = true;
  try {
    const zip = new JSZip();
    let completed = 0;
    for (const photo of state.photos) {
      downloadAllButton.textContent = `Preparing ${++completed}/${state.photos.length}…`;
      zip.file(makeName(photo.file.name), await renderEnhanced(photo));
    }
    const archive = await zip.generateAsync({ type: 'blob' });
    triggerDownload(URL.createObjectURL(archive), 'photo-lighting-up.zip');
  } catch (error) {
    alert('Could not prepare the downloads. Please try fewer or smaller photos.');
  } finally {
    downloadAllButton.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12m0 0 5-5m-5 5-5-5M5 21h14"/></svg>Download all`;
    downloadAllButton.disabled = state.photos.length === 0;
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

function removePhoto(photo) {
  URL.revokeObjectURL(photo.url);
  state.photos = state.photos.filter(item => item !== photo);
  photo.card.remove();
  updateCount();
  downloadAllButton.disabled = state.photos.length === 0;
  workspace.hidden = state.photos.length === 0;
}

function updateCount() {
  photoCount.textContent = `${state.photos.length} photo${state.photos.length === 1 ? '' : 's'}`;
}

fileInput.addEventListener('change', event => addFiles(event.target.files));
addMoreButton.addEventListener('click', () => fileInput.click());
downloadAllButton.addEventListener('click', downloadAll);

['dragenter', 'dragover'].forEach(type => {
  uploadZone.addEventListener(type, event => {
    event.preventDefault();
    uploadZone.classList.add('dragging');
  });
});
['dragleave', 'drop'].forEach(type => {
  uploadZone.addEventListener(type, () => uploadZone.classList.remove('dragging'));
});
uploadZone.addEventListener('drop', event => {
  event.preventDefault();
  addFiles(event.dataTransfer.files);
});
