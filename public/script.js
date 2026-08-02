const card1 = document.getElementById('card1');
const card2 = document.getElementById('card2');
const card3 = document.getElementById('card3');

const yesBtn = document.getElementById('yesBtn');
const noBtn = document.getElementById('noBtn');
const buttons = document.querySelector('.buttons');
const result = document.getElementById('result');

let yesSize = 1;
let dodgeCount = 0;

function moveNoButton() {
  dodgeCount++;
  yesSize = Math.min(yesSize + 0.15, 2.2);
  yesBtn.style.fontSize = yesSize + 'rem';
  yesBtn.style.padding = (14 + dodgeCount * 3) + 'px ' + (32 + dodgeCount * 4) + 'px';

  const rect = buttons.getBoundingClientRect();
  const btnRect = noBtn.getBoundingClientRect();
  const maxX = rect.width - btnRect.width;
  const maxY = 220;
  const randX = (Math.random() - 0.5) * maxX;
  const randY = (Math.random() - 0.5) * maxY;

  noBtn.style.position = 'relative';
  noBtn.style.left = randX + 'px';
  noBtn.style.top = randY + 'px';

  const dodgeMessages = [
  "Tara na",
  "Ayaw mo tlga?",
  "Dali na ",
  "Payag kana, payag na nga ako",
  "Plsss",
  "Sge na plss",
  "Pindutin mo na yung green, Animal ka",
  "Bastusan tlga oh",
  "Ang tigas mo naman eh",
  "Isang beses lang naman e",
  "Di ka pa ba napapagod?",
  "Sayang oras mo dyan sa No",
  "Pindutin mo na yang yes hindut ka",
  "Ilang beses mo pa ba pipilitin?",
  "Baka magsisi ka pa dyan",
  "Grabe ka, ang harsh mo",
  "Wag ka na mag-drama",
  "Sige, susuko na ako... joke lang, pindutin mo na",
  "Napagod na yung No, sumuko na siya",
  "Pindutin mona ung green ba",

];
  if (dodgeCount <= dodgeMessages.length) {
    result.textContent = dodgeMessages[dodgeCount - 1];
    result.classList.add('show');
  }
}

noBtn.addEventListener('mouseover', moveNoButton);
noBtn.addEventListener('click', moveNoButton);
noBtn.addEventListener('touchstart', (e) => { e.preventDefault(); moveNoButton(); });

// ---- Step 1 -> Step 2 ----
yesBtn.addEventListener('click', () => {
  card1.style.display = 'none';
  card2.classList.add('show');
  requestAnimationFrame(() => card2.classList.add('reveal'));

  const today = new Date().toISOString().split('T')[0];
  dateInput.min = today;
  if (!dateInput.value) dateInput.value = today;

  // Map needs to initialize after the container is visible
  setTimeout(initMap, 100);
});

// ---- Leaflet map picker ----
const nameInput = document.getElementById('nameInput');
const emailInput = document.getElementById('emailInput');
const dateInput = document.getElementById('dateInput');
const timeInput = document.getElementById('timeInput');
const activityInput = document.getElementById('activityInput');
const placeInput = document.getElementById('placeInput');
const formError = document.getElementById('formError');
const confirmBtn = document.getElementById('confirmBtn');
const mapHint = document.getElementById('mapHint');

let map, marker;
let selectedLat = null;
let selectedLng = null;
let mapInitialized = false;

function initMap() {
  if (mapInitialized) {
    map.invalidateSize();
    return;
  }
  mapInitialized = true;

  // Default view: Metro Manila
  map = L.map('map').setView([14.6091, 121.0223], 12);

  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '&copy; OpenStreetMap contributors',
    maxZoom: 19,
  }).addTo(map);

  map.on('click', (e) => {
    selectedLat = e.latlng.lat;
    selectedLng = e.latlng.lng;
    placeSuggestions.classList.remove('show');

    if (marker) {
      marker.setLatLng(e.latlng);
    } else {
      marker = L.marker(e.latlng).addTo(map);
    }
    mapHint.textContent = `Pin dropped at ${selectedLat.toFixed(4)}, ${selectedLng.toFixed(4)}`;
  });
}

// Drops/moves the pin and pans the map to a chosen location
function dropPinAt(lat, lng, label) {
  selectedLat = lat;
  selectedLng = lng;

  if (!mapInitialized) initMap();
  map.invalidateSize();
  map.setView([lat, lng], 16);

  const latlng = L.latLng(lat, lng);
  if (marker) {
    marker.setLatLng(latlng);
  } else {
    marker = L.marker(latlng).addTo(map);
  }
  mapHint.textContent = label
    ? `Pinned: ${label}`
    : `Pin dropped at ${lat.toFixed(4)}, ${lng.toFixed(4)}`;
}

// ---- Place search / autocomplete (OpenStreetMap Nominatim) ----
const placeSuggestions = document.getElementById('placeSuggestions');
let placeSearchTimer = null;
let placeSearchController = null;
let activeSuggestionIndex = -1;

function closeSuggestions() {
  placeSuggestions.innerHTML = '';
  placeSuggestions.classList.remove('show');
  activeSuggestionIndex = -1;
}

function renderSuggestions(items) {
  placeSuggestions.innerHTML = '';

  if (!items.length) {
    const empty = document.createElement('div');
    empty.className = 'suggestion-empty';
    empty.textContent = 'No matches found';
    placeSuggestions.appendChild(empty);
    placeSuggestions.classList.add('show');
    return;
  }

  items.forEach((item) => {
    const el = document.createElement('div');
    el.className = 'suggestion-item';
    el.textContent = item.display_name;
    el.addEventListener('mousedown', (e) => {
      // mousedown fires before input blur, so selection isn't lost
      e.preventDefault();
      selectSuggestion(item);
    });
    placeSuggestions.appendChild(el);
  });

  placeSuggestions.classList.add('show');
}

function selectSuggestion(item) {
  const shortLabel = item.display_name.split(',')[0];
  placeInput.value = shortLabel;
  closeSuggestions();
  dropPinAt(parseFloat(item.lat), parseFloat(item.lon), item.display_name);
}

async function searchPlaces(query) {
  if (placeSearchController) placeSearchController.abort();
  placeSearchController = new AbortController();

  placeSuggestions.innerHTML = '<div class="suggestion-loading">Searching…</div>';
  placeSuggestions.classList.add('show');

  try {
    const url = `https://nominatim.openstreetmap.org/search?format=json&addressdetails=0&limit=6&countrycodes=ph&q=${encodeURIComponent(query)}`;
    const res = await fetch(url, {
      signal: placeSearchController.signal,
      headers: { 'Accept-Language': 'en' },
    });
    const data = await res.json();
    renderSuggestions(data);
  } catch (err) {
    if (err.name !== 'AbortError') {
      closeSuggestions();
    }
  }
}

placeInput.addEventListener('input', () => {
  const query = placeInput.value.trim();
  clearTimeout(placeSearchTimer);

  if (query.length < 3) {
    closeSuggestions();
    return;
  }

  placeSearchTimer = setTimeout(() => searchPlaces(query), 400);
});

placeInput.addEventListener('keydown', (e) => {
  const items = placeSuggestions.querySelectorAll('.suggestion-item');
  if (!items.length || !placeSuggestions.classList.contains('show')) return;

  if (e.key === 'ArrowDown') {
    e.preventDefault();
    activeSuggestionIndex = Math.min(activeSuggestionIndex + 1, items.length - 1);
  } else if (e.key === 'ArrowUp') {
    e.preventDefault();
    activeSuggestionIndex = Math.max(activeSuggestionIndex - 1, 0);
  } else if (e.key === 'Enter') {
    if (activeSuggestionIndex >= 0) {
      e.preventDefault();
      items[activeSuggestionIndex].dispatchEvent(new Event('mousedown'));
    }
    return;
  } else if (e.key === 'Escape') {
    closeSuggestions();
    return;
  } else {
    return;
  }

  items.forEach((el, i) => el.classList.toggle('active', i === activeSuggestionIndex));
});

placeInput.addEventListener('blur', () => {
  setTimeout(closeSuggestions, 150);
});

// ---- Email validation ----
function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

// ---- Step 2 -> Step 3: submit to backend ----
function formatDate(dateStr) {
  if (!dateStr) return '-';
  const d = new Date(dateStr + 'T00:00:00');
  return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
}

function formatTime(timeStr) {
  if (!timeStr) return '-';
  const [h, m] = timeStr.split(':');
  const hour = parseInt(h, 10);
  const ampm = hour >= 12 ? 'PM' : 'AM';
  const h12 = hour % 12 === 0 ? 12 : hour % 12;
  return `${h12}:${m} ${ampm}`;
}

confirmBtn.addEventListener('click', async () => {
  const name = nameInput.value.trim();
  const email = emailInput.value.trim();

  if (!name || !email || !dateInput.value || !timeInput.value) {
    formError.textContent = 'Please fill in your name, Gmail, date, and time 💛';
    formError.classList.add('show');
    return;
  }

  if (!isValidEmail(email)) {
    formError.textContent = 'That doesn\'t look like a valid email 💛';
    formError.classList.add('show');
    return;
  }

  formError.classList.remove('show');
  confirmBtn.disabled = true;
  confirmBtn.textContent = 'Sending...';

  try {
    const res = await fetch('/api/submit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name,
        email,
        date: dateInput.value,
        time: timeInput.value,
        activity: activityInput.value || 'Surprise me!',
        place: placeInput.value,
        lat: selectedLat,
        lng: selectedLng,
      }),
    });

    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData.message || 'Something went wrong.');
    }

    document.getElementById('sumName').textContent = name;
    document.getElementById('sumEmail').textContent = email;
    document.getElementById('sumDate').textContent = formatDate(dateInput.value);
    document.getElementById('sumTime').textContent = formatTime(timeInput.value);
    document.getElementById('sumActivity').textContent = activityInput.value || 'Surprise me!';
    document.getElementById('sumPlace').textContent = placeInput.value || 'TBD';

    card2.classList.remove('reveal');
    setTimeout(() => {
      card2.classList.remove('show');
      card3.classList.add('show');
      requestAnimationFrame(() => card3.classList.add('reveal'));
      spawnConfetti();
    }, 350);
  } catch (err) {
    formError.textContent = err.message;
    formError.classList.add('show');
  } finally {
    confirmBtn.disabled = false;
    confirmBtn.textContent = 'Send Invite';
  }
});

// ---- Back button: reset form to send another activity ----
const backBtn = document.getElementById('backBtn');

function resetForm() {
  nameInput.value = '';
  emailInput.value = '';
  timeInput.value = '';
  activityInput.value = '';
  placeInput.value = '';
  closeSuggestions();

  const today = new Date().toISOString().split('T')[0];
  dateInput.min = today;
  dateInput.value = today;

  selectedLat = null;
  selectedLng = null;
  if (marker && map) {
    map.removeLayer(marker);
    marker = null;
  }
  mapHint.textContent = 'Tap anywhere on the map to drop a pin';
  formError.classList.remove('show');
}

backBtn.addEventListener('click', () => {
  resetForm();

  card3.classList.remove('reveal');
  setTimeout(() => {
    card3.classList.remove('show');
    card2.classList.add('show');
    requestAnimationFrame(() => card2.classList.add('reveal'));
    setTimeout(() => { if (map) map.invalidateSize(); }, 100);
  }, 350);
});

function spawnConfetti() {
  const emojis = ["🎉","✨","💛","🌸","🎈"];
  for (let i = 0; i < 24; i++) {
    const el = document.createElement("div");
    el.className = "floating";
    el.textContent = emojis[Math.floor(Math.random() * emojis.length)];
    el.style.left = Math.random() * 100 + "vw";
    el.style.fontSize = (1 + Math.random() * 0.8) + "rem";
    el.style.animationDuration = (5 + Math.random() * 5) + "s";
    el.style.animationDelay = (Math.random() * 2) + "s";
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 11000);
  }
}
