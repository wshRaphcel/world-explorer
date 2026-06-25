// =========================
// VARIABLES GLOBALES
// =========================

let currentCountry = null;
let visitedCountries = new Set();
let translations = {};
let currentLang = "fr";

const VISITED_KEY = "world_explorer_visited";

// Elements HTML
const countryNameEl = document.getElementById("country-name");
const countryCapitalEl = document.getElementById("country-capital");
const countryCurrencyEl = document.getElementById("country-currency");
const countryFlagImg = document.getElementById("country-flag-img");
const countryFunFactEl = document.getElementById("country-funfact");
const countryHistoryEl = document.getElementById("country-history");
const badgeVisitedEl = document.getElementById("badge-visited");
const toggleVisitedBtn = document.getElementById("toggle-visited-btn");
const playMusicBtn = document.getElementById("play-music-btn");
const audioEl = document.getElementById("country-audio");


// =========================
// CHARGEMENT DES LANGUES
// =========================

async function loadLanguage(lang) {
  const res = await fetch(`lang/${lang}.json`);
  translations = await res.json();
  currentLang = lang;
  updateLabels();
}

function updateLabels() {
  document.getElementById("label-capital").textContent = translations.capital;
  document.getElementById("label-currency").textContent = translations.currency;
  document.getElementById("label-funfact").textContent = translations.funfact;
  document.getElementById("label-history").textContent = translations.history;
  document.getElementById("label-music").textContent = translations.music;
}


// =========================
// PAYS VISITÉS
// =========================

function loadVisited() {
  const raw = localStorage.getItem(VISITED_KEY);
  if (raw) visitedCountries = new Set(JSON.parse(raw));
}

function saveVisited() {
  localStorage.setItem(VISITED_KEY, JSON.stringify([...visitedCountries]));
}


// =========================
// SÉLECTION D’UN PAYS
// =========================

window.selectCountry = function (code) {
  const country = COUNTRIES.find(c => c.code === code);
  if (!country) return;

  currentCountry = country;

  countryNameEl.textContent = country.name;
  countryCapitalEl.textContent = country.capital;
  countryCurrencyEl.textContent = country.currency;
  countryFlagImg.src = country.flag;
  countryFunFactEl.textContent = country.funFact;
  countryHistoryEl.textContent = country.history;

  // Badge visité
  if (visitedCountries.has(code)) {
    badgeVisitedEl.classList.remove("hidden");
    toggleVisitedBtn.textContent = translations.removeVisited;
  } else {
    badgeVisitedEl.classList.add("hidden");
    toggleVisitedBtn.textContent = translations.markVisited;
  }

  // Musique
  if (country.musicUrl) {
    audioEl.src = country.musicUrl;
    playMusicBtn.disabled = false;
    playMusicBtn.textContent = "▶️ " + country.musicTitle;
  } else {
    playMusicBtn.disabled = true;
  }

  toggleVisitedBtn.disabled = false;
};


// =========================
// BOUTONS
// =========================

toggleVisitedBtn.addEventListener("click", () => {
  if (!currentCountry) return;

  const code = currentCountry.code;

  if (visitedCountries.has(code)) {
    visitedCountries.delete(code);
  } else {
    visitedCountries.add(code);
  }

  saveVisited();
  selectCountry(code);
});

playMusicBtn.addEventListener("click", () => {
  if (audioEl.paused) {
    audioEl.play();
    playMusicBtn.textContent = "⏸️ Pause";
  } else {
    audioEl.pause();
    playMusicBtn.textContent = "▶️ " + currentCountry.musicTitle;
  }
});

document.getElementById("lang-switcher").addEventListener("change", (e) => {
  loadLanguage(e.target.value);
});


// =========================
// INIT
// =========================

loadVisited();
loadLanguage("fr");
