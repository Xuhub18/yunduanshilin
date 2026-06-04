const scenes = window.LION_SCENES;

const opening = document.querySelector("#opening");
const skipOpening = document.querySelector("#skipOpening");
const stage = document.querySelector("#stage");
const sceneStrip = document.querySelector("#sceneStrip");
const detailCard = document.querySelector("#detailCard");
const cardKicker = document.querySelector("#cardKicker");
const cardTitle = document.querySelector("#cardTitle");
const cardSubtitle = document.querySelector("#cardSubtitle");
const cardDescription = document.querySelector("#cardDescription");
const cardImage = document.querySelector("#cardImage");
const closeCard = document.querySelector("#closeCard");
const prevScene = document.querySelector("#prevScene");
const nextScene = document.querySelector("#nextScene");
const prevImage = document.querySelector("#prevImage");
const nextImage = document.querySelector("#nextImage");
const openImage = document.querySelector("#openImage");
const lightbox = document.querySelector("#lightbox");
const lightboxImage = document.querySelector("#lightboxImage");
const lightboxCaption = document.querySelector("#lightboxCaption");
const closeLightbox = document.querySelector("#closeLightbox");
const lightboxPrev = document.querySelector("#lightboxPrev");
const lightboxNext = document.querySelector("#lightboxNext");
const readButton = document.querySelector(".read-button");
const tourViewer = document.querySelector("#tourViewer");
const closeTour = document.querySelector("#closeTour");
const tourImage = document.querySelector("#tourImage");
const tourTitle = document.querySelector("#tourTitle");
const tourCaption = document.querySelector("#tourCaption");
const tourProgress = document.querySelector("#tourProgress");
const tourAudio = document.querySelector("#tourAudio");
const tourPrev = document.querySelector("#tourPrev");
const tourNext = document.querySelector("#tourNext");
const bgmAudio = document.querySelector("#bgmAudio");
const inkView = document.querySelector("#inkView");
const sceneBeacon = document.querySelector("#sceneBeacon");
const sceneHotspots = document.querySelector("#sceneHotspots");

let activeIndex = 1;
let imageIndex = 0;
let audioContext;
let toneWavUrls = {};
let tourIndex = 0;
let tourTimer;
let bgmIndex = 0;
let bgmStarted = false;
let lightboxRequestId = 0;
const bgmTracks = [
  "BGM/荞麦皮枕头 - 清夏.mp3",
];
const pentatonicNotes = [
  { name: "宫", frequency: 261.63 },
  { name: "商", frequency: 293.66 },
  { name: "角", frequency: 329.63 },
  { name: "徵", frequency: 392.0 },
  { name: "羽", frequency: 440.0 },
];
const imagePreloadCache = new Map();

function hideSceneBeacon() {
  sceneBeacon.classList.remove("active");
}

function setBgmTrack(index) {
  bgmIndex = (index + bgmTracks.length) % bgmTracks.length;
  bgmAudio.src = encodeURI(bgmTracks[bgmIndex]);
  bgmAudio.volume = 0.4;
  bgmAudio.loop = true;
}

function playBgm() {
  if (!bgmTracks.length || !bgmAudio) return;
  bgmStarted = true;
  bgmAudio.volume = 0.4;
  if (!bgmAudio.src) {
    setBgmTrack(bgmIndex);
  }
  bgmAudio.play().catch(() => {});
}

function playNextBgmTrack() {
  if (!bgmStarted || !bgmTracks.length) return;
  setBgmTrack(bgmIndex + 1);
  bgmAudio.play().catch(() => {
    window.setTimeout(playNextBgmTrack, 250);
  });
}

function showSceneBeacon(scene) {
  sceneBeacon.style.setProperty("--x", `${scene.x}%`);
  sceneBeacon.style.setProperty("--y", `${scene.y}%`);
  sceneBeacon.classList.add("active");
}

function preloadImage(src) {
  if (!src) return Promise.resolve();
  if (imagePreloadCache.has(src)) return imagePreloadCache.get(src);

  const image = new Image();
  image.decoding = "async";
  image.loading = "eager";
  const loading = new Promise((resolve) => {
    image.onload = () => resolve(image);
    image.onerror = () => resolve(image);
    image.src = src;
  }).then(() => (image.decode ? image.decode().catch(() => image) : image));

  imagePreloadCache.set(src, loading);
  return loading;
}

function preloadNearbyImages() {
  const gallery = scenes[activeIndex].gallery;
  if (!gallery.length) return;
  [-1, 0, 1].forEach((offset) => {
    const index = (imageIndex + offset + gallery.length) % gallery.length;
    preloadImage(gallery[index]);
  });
}

function updateLightboxImage() {
  const scene = scenes[activeIndex];
  const image = scene.gallery[imageIndex] || "";
  const requestId = ++lightboxRequestId;
  const caption = `${scene.name} · ${imageIndex + 1} / ${scene.gallery.length}`;
  const alt = `${scene.name}图片 ${imageIndex + 1}`;
  lightbox.classList.add("is-loading");
  preloadImage(image).finally(() => {
    if (requestId !== lightboxRequestId) return;
    lightboxImage.src = image;
    lightboxImage.alt = alt;
    lightboxCaption.textContent = caption;
    lightbox.classList.remove("is-loading");
    preloadNearbyImages();
  });
}

function playPentatonicSound(index) {
  const note = pentatonicNotes[index % pentatonicNotes.length];
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) {
    playPentatonicFallback(note);
    return;
  }
  audioContext ||= new AudioContextClass();
  if (audioContext.state === "suspended") {
    audioContext.resume();
  }

  const now = audioContext.currentTime;
  const main = audioContext.createOscillator();
  const fifth = audioContext.createOscillator();
  const low = audioContext.createOscillator();
  const gain = audioContext.createGain();
  const filter = audioContext.createBiquadFilter();

  main.type = "sine";
  fifth.type = "triangle";
  low.type = "sine";
  main.frequency.setValueAtTime(note.frequency, now);
  fifth.frequency.setValueAtTime(note.frequency * 1.5, now);
  low.frequency.setValueAtTime(note.frequency / 2, now);

  filter.type = "lowpass";
  filter.frequency.setValueAtTime(1800, now);
  filter.Q.setValueAtTime(0.5, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.16, now + 0.035);
  gain.gain.exponentialRampToValueAtTime(0.055, now + 0.28);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.05);

  main.connect(filter);
  fifth.connect(filter);
  low.connect(filter);
  filter.connect(gain);
  gain.connect(audioContext.destination);

  main.start(now);
  fifth.start(now);
  low.start(now);
  main.stop(now + 1.08);
  fifth.stop(now + 0.78);
  low.stop(now + 1.08);
}

function playPentatonicFallback(note) {
  if (!window.Audio) return;
  toneWavUrls[note.name] ||= createToneWavUrl(note.frequency);
  const audio = new Audio(toneWavUrls[note.name]);
  audio.volume = 0.32;
  audio.play().catch(() => {});
}

function createToneWavUrl(frequency) {
  const sampleRate = 22050;
  const duration = 0.9;
  const sampleCount = Math.floor(sampleRate * duration);
  const bytesPerSample = 2;
  const blockAlign = bytesPerSample;
  const buffer = new ArrayBuffer(44 + sampleCount * bytesPerSample);
  const view = new DataView(buffer);

  function writeString(offset, value) {
    for (let i = 0; i < value.length; i += 1) {
      view.setUint8(offset + i, value.charCodeAt(i));
    }
  }

  writeString(0, "RIFF");
  view.setUint32(4, 36 + sampleCount * bytesPerSample, true);
  writeString(8, "WAVE");
  writeString(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * blockAlign, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, 16, true);
  writeString(36, "data");
  view.setUint32(40, sampleCount * bytesPerSample, true);

  for (let i = 0; i < sampleCount; i += 1) {
    const t = i / sampleCount;
    const time = i / sampleRate;
    const envelope = Math.min(1, t * 22) * Math.pow(1 - t, 1.8);
    const shimmer = Math.sin(2 * Math.PI * frequency * 1.5 * time) * 0.18;
    const body = Math.sin(2 * Math.PI * frequency * time) * 0.72;
    const low = Math.sin(2 * Math.PI * (frequency / 2) * time) * 0.22;
    const sample = Math.max(-1, Math.min(1, (body + shimmer + low) * envelope));
    view.setInt16(44 + i * bytesPerSample, sample * 32767, true);
  }

  let binary = "";
  const bytes = new Uint8Array(buffer);
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return `data:audio/wav;base64,${btoa(binary)}`;
}

function enterGarden() {
  opening.classList.add("hidden");
  playBgm();
  window.scrollTo({ top: 0, behavior: "auto" });
}

function renderStrip() {
  sceneStrip.innerHTML = scenes
    .map(
      (scene, index) => `
        <button class="strip-item ${index === activeIndex ? "active" : ""}" data-index="${index}" type="button">
          <span class="strip-index">${String(index + 1).padStart(2, "0")}</span>
          <span class="strip-name">${scene.name}</span>
          <span class="strip-sub">${scene.subtitle}</span>
        </button>
      `,
    )
    .join("");
}

function renderHotspots() {
  sceneHotspots.innerHTML = scenes
    .map(
      (scene, index) => `
        <button
          class="scene-hotspot ${index === activeIndex ? "active" : ""}"
          data-index="${index}"
          type="button"
          aria-label="${scene.name}"
          style="--x: ${scene.x}%; --y: ${scene.y}%"
        ></button>
      `,
    )
    .join("");
}

function updateCard(open = true) {
  const scene = scenes[activeIndex];
  const image = scene.gallery[imageIndex] || "";
  const sceneNumber = String(activeIndex + 1).padStart(2, "0");
  cardTitle.textContent = scene.name;
  cardSubtitle.textContent = scene.subtitle;
  cardDescription.textContent = scene.description;
  cardKicker.textContent = `SCENE ${sceneNumber}`;
  cardImage.src = image;
  cardImage.alt = `${scene.name}图片 ${imageIndex + 1}`;
  if (lightbox.classList.contains("open")) {
    updateLightboxImage();
  } else {
    lightboxImage.src = image;
    lightboxImage.alt = cardImage.alt;
    lightboxCaption.textContent = `${scene.name} · ${imageIndex + 1} / ${scene.gallery.length}`;
  }
  if (open) {
    detailCard.classList.add("open");
    showSceneBeacon(scene);
  }
  renderStrip();
  renderHotspots();
  preloadNearbyImages();
}

function selectScene(index) {
  activeIndex = (index + scenes.length) % scenes.length;
  imageIndex = 0;
  updateCard(true);
}

function activateScene(index) {
  playPentatonicSound(index);
  selectScene(index);
}

function shiftImage(delta) {
  const gallery = scenes[activeIndex].gallery;
  imageIndex = (imageIndex + delta + gallery.length) % gallery.length;
  updateCard();
}

function updateTourImage() {
  const scene = scenes[activeIndex];
  const gallery = scene.gallery;
  const src = gallery[tourIndex] || gallery[0] || "";
  tourViewer.classList.add("is-changing");
  window.setTimeout(() => {
    tourImage.src = src;
    tourImage.alt = `${scene.name}巡游图片 ${tourIndex + 1}`;
    tourTitle.textContent = scene.name;
    tourCaption.textContent = `${scene.subtitle} · ${tourIndex + 1} / ${gallery.length}`;
    tourProgress.style.width = `${((tourIndex + 1) / gallery.length) * 100}%`;
    tourViewer.classList.remove("is-changing");
  }, 180);
}

function updateTourAudio() {
  const scene = scenes[activeIndex];
  const audioSrc = scene.audio || scene.narrationAudio || "";
  tourAudio.pause();
  if (!audioSrc) {
    tourAudio.removeAttribute("src");
    return;
  }
  tourAudio.src = audioSrc;
  tourAudio.currentTime = 0;
  tourAudio.play().catch(() => {});
}

function startTour() {
  const scene = scenes[activeIndex];
  if (!scene.gallery.length) return;
  tourIndex = imageIndex;
  tourViewer.classList.add("open");
  tourViewer.setAttribute("aria-hidden", "false");
  updateTourImage();
  updateTourAudio();
  window.clearInterval(tourTimer);
  tourTimer = window.setInterval(() => {
    tourIndex = (tourIndex + 1) % scene.gallery.length;
    updateTourImage();
  }, 3600);
}

function stopTour() {
  tourViewer.classList.remove("open");
  tourViewer.setAttribute("aria-hidden", "true");
  window.clearInterval(tourTimer);
  tourAudio.pause();
}

function shiftTour(delta) {
  const gallery = scenes[activeIndex].gallery;
  tourIndex = (tourIndex + delta + gallery.length) % gallery.length;
  updateTourImage();
  window.clearInterval(tourTimer);
  tourTimer = window.setInterval(() => {
    tourIndex = (tourIndex + 1) % gallery.length;
    updateTourImage();
  }, 3600);
}

sceneStrip.addEventListener("click", (event) => {
  const button = event.target.closest(".strip-item");
  if (!button) return;
  const index = Number(button.dataset.index);
  activateScene(index);
});

sceneHotspots.addEventListener("click", (event) => {
  const button = event.target.closest(".scene-hotspot");
  if (!button) return;
  event.stopPropagation();
  activateScene(Number(button.dataset.index));
});

stage.addEventListener("pointermove", (event) => {
  const rect = stage.getBoundingClientRect();
  const x = (event.clientX - rect.left) / rect.width - 0.5;
  const y = (event.clientY - rect.top) / rect.height - 0.5;
  stage.style.setProperty("--parallax-x", `${x * 18}px`);
  stage.style.setProperty("--parallax-y", `${y * 12}px`);
});

stage.addEventListener("click", () => {
  detailCard.classList.remove("open");
});

document.addEventListener("pointerdown", (event) => {
  if (!detailCard.classList.contains("open")) return;
  if (event.target.closest(".detail-card, .scene-strip, .lightbox")) return;
  detailCard.classList.remove("open");
}, true);

skipOpening.addEventListener("click", enterGarden);
closeCard.addEventListener("pointerdown", (event) => {
  event.stopPropagation();
});
closeCard.addEventListener("click", (event) => {
  event.stopPropagation();
  detailCard.classList.remove("open");
});
prevScene.addEventListener("click", () => selectScene(activeIndex - 1));
nextScene.addEventListener("click", () => selectScene(activeIndex + 1));
prevImage.addEventListener("click", () => shiftImage(-1));
nextImage.addEventListener("click", () => shiftImage(1));
openImage.addEventListener("click", () => {
  lightbox.classList.add("open");
  lightbox.setAttribute("aria-hidden", "false");
  updateLightboxImage();
});
closeLightbox.addEventListener("click", () => {
  lightbox.classList.remove("open");
  lightbox.setAttribute("aria-hidden", "true");
});
lightbox.addEventListener("click", (event) => {
  if (event.target === lightbox) {
    lightbox.classList.remove("open");
    lightbox.setAttribute("aria-hidden", "true");
  }
});
lightboxPrev.addEventListener("click", () => shiftImage(-1));
lightboxNext.addEventListener("click", () => shiftImage(1));
readButton.addEventListener("click", startTour);
closeTour.addEventListener("click", stopTour);
tourPrev.addEventListener("click", () => shiftTour(-1));
tourNext.addEventListener("click", () => shiftTour(1));
bgmAudio.addEventListener("ended", playNextBgmTrack);
bgmAudio.addEventListener("error", playNextBgmTrack);
document.addEventListener("pointerdown", () => {
  if (bgmStarted && bgmAudio.paused) {
    playBgm();
  }
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    lightbox.classList.remove("open");
    lightbox.setAttribute("aria-hidden", "true");
    stopTour();
    detailCard.classList.remove("open");
  }
  if (event.key === "ArrowLeft") selectScene(activeIndex - 1);
  if (event.key === "ArrowRight") selectScene(activeIndex + 1);
});

renderStrip();
renderHotspots();
updateCard(false);
