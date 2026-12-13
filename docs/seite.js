// Heads for Gold – Spielseite. Bilder wechseln, Version und Neuigkeiten live aus den GitHub-Releases.
const REPO = "wobix08/heads-for-gold";
const NEUIGKEITEN_AB = [0, 1, 9, 85];   // ältere Releases nicht unter „Neuigkeiten“ zeigen

// Medien aus dem echten Spiel (werkzeuge/seite_hochladen.py schreibt bilder/spiel/liste.js):
// { datei, text } für Bilder in bilder/spiel/, { video, bild, klein, text } für den Kampf-Schnellschnitt.
const BILDER = window.SEITE_BILDER || [];
const bildPfad = b => b.bild || "bilder/spiel/" + b.datei;
const kleinPfad = b => b.klein || "bilder/spiel/klein_" + b.datei;

let nr = 0;
let selbst = true;   // blättert von selbst, bis jemand eingreift
let uhr = null;
const gross = document.getElementById("gross");
const film = document.getElementById("film");
const streifen = document.getElementById("streifen");
const ton = document.getElementById("ton");
const tonKnopf = document.getElementById("ton_knopf");
const tonRegler = document.getElementById("ton_regler");
const spielKnopf = document.getElementById("spiel_knopf");
const buehne = document.querySelector(".buehne");
const fortschritt = document.getElementById("fortschritt");
const START_LAUTSTAERKE = 0.25;   // User 13.12.2026
// Browser spielen Videos nur stumm von selbst ab: Ton kommt mit dem ersten Klick auf Knopf oder Regler.
film.volume = START_LAUTSTAERKE;
function tonZeigen() {
  const an = !film.muted && film.volume > 0;
  tonKnopf.textContent = an ? (film.volume < 0.5 ? "🔉" : "🔊") : "🔇";
  tonKnopf.setAttribute("aria-label", an ? "Ton aus" : "Ton an");
  document.getElementById("ton_wert").textContent = Math.round(film.volume * 100) + " %";
}
tonKnopf.onclick = () => {
  film.muted = !film.muted;
  if (!film.muted) {
    weiter();
    if (film.volume === 0) { film.volume = START_LAUTSTAERKE; tonRegler.value = START_LAUTSTAERKE * 100; }
    film.play().catch(() => {});
  }
  tonZeigen();
};
tonRegler.oninput = () => {
  film.volume = tonRegler.value / 100;
  film.muted = film.volume === 0;
  weiter();
  tonZeigen();
};
tonZeigen();

// Pause und Fortschritt
const mmss = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
function spielZeigen() {
  buehne.classList.toggle("angehalten", film.paused && !film.hidden);
  spielKnopf.textContent = film.paused ? "▶" : "⏸";
  spielKnopf.setAttribute("aria-label", film.paused ? "Abspielen" : "Pause");
}
function umschalten() {
  weiter();
  if (film.paused) film.play().catch(() => {}); else film.pause();
}
spielKnopf.onclick = umschalten;
film.addEventListener("play", spielZeigen);
film.addEventListener("pause", spielZeigen);
film.addEventListener("timeupdate", () => {
  const d = film.duration || 0;
  document.getElementById("gelaufen").style.width = d ? (film.currentTime / d * 100) + "%" : "0";
  document.getElementById("zeit").textContent = `${mmss(film.currentTime)} / ${mmss(d)}`;
});
// Auf den Balken klicken oder ziehen springt an die Stelle
let ziehen = false;
function springen(e) {
  const r = fortschritt.getBoundingClientRect();
  const x = Math.min(Math.max((e.clientX - r.left) / r.width, 0), 1);
  if (film.duration) film.currentTime = x * film.duration;
}
fortschritt.addEventListener("pointerdown", e => { ziehen = true; weiter(); fortschritt.setPointerCapture(e.pointerId); springen(e); });
fortschritt.addEventListener("pointermove", e => { if (ziehen) springen(e); });
fortschritt.addEventListener("pointerup", () => { ziehen = false; });
fortschritt.addEventListener("keydown", e => {
  if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
    e.stopPropagation(); e.preventDefault(); weiter();
    film.currentTime = Math.max(0, film.currentTime + (e.key === "ArrowRight" ? 2 : -2));
  }
});
// Klick aufs Video: Pause/weiter (Wischen bleibt Bildwechsel)
film.addEventListener("click", () => { if (gewischt) { gewischt = false; return; } umschalten(); });
// Bedienen der Leiste ist kein Wischen
["pointerdown", "pointerup"].forEach(ev => ton.addEventListener(ev, e => e.stopPropagation()));

function zeigen(i) {
  if (!BILDER.length) return;
  nr = (i + BILDER.length) % BILDER.length;
  const b = BILDER[nr];
  document.getElementById("zaehler").textContent = `${nr + 1} / ${BILDER.length}`;
  document.getElementById("bildtext").textContent = b.text;
  clearTimeout(uhr);
  ton.hidden = !b.video;
  if (b.video) {
    gross.hidden = true;
    film.hidden = false;
    if (!film.src.endsWith(b.video)) { film.src = b.video; film.poster = bildPfad(b); }
    film.currentTime = 0;
    film.play().catch(() => {});
  } else {
    film.pause();
    film.hidden = true;
    buehne.classList.remove("angehalten");
    gross.hidden = false;
    gross.style.opacity = 0;
    setTimeout(() => { gross.src = bildPfad(b); gross.alt = b.text; gross.style.opacity = 1; }, 120);
    if (selbst) uhr = setTimeout(() => zeigen(nr + 1), 6000);
  }
  [...streifen.children].forEach((k, j) => k.classList.toggle("an", j === nr));
  // Nur den Streifen verschieben, nie die Seite (scrollIntoView würde beim Weiterblättern die Seite hochziehen).
  const k = streifen.children[nr];
  if (k) streifen.scrollTo({ left: k.offsetLeft - streifen.offsetLeft - (streifen.clientWidth - k.clientWidth) / 2, behavior: "smooth" });
}
function weiter() { selbst = false; clearTimeout(uhr); }
film.addEventListener("ended", () => { if (selbst) zeigen(nr + 1); else film.play(); });

BILDER.forEach((b, i) => {
  const rahmen = document.createElement("div");
  rahmen.className = "klein" + (b.video ? " ist-film" : "");
  const img = document.createElement("img");
  img.src = kleinPfad(b);
  img.alt = b.text;
  img.title = b.text;
  img.loading = "lazy";
  rahmen.appendChild(img);
  rahmen.onclick = () => { weiter(); zeigen(i); };
  streifen.appendChild(rahmen);
});
document.getElementById("vor").onclick = () => { weiter(); zeigen(nr + 1); };
document.getElementById("zurueck").onclick = () => { weiter(); zeigen(nr - 1); };

// Wischen auf dem Handy (und mit gedrückter Maus).
let wischX = null;
let gewischt = false;
buehne.addEventListener("pointerdown", e => { wischX = e.clientX; gewischt = false; });
buehne.addEventListener("pointerup", e => {
  if (wischX === null) return;
  const dx = e.clientX - wischX;
  wischX = null;
  if (Math.abs(dx) > 40) { gewischt = true; weiter(); zeigen(nr + (dx < 0 ? 1 : -1)); }
});

const lupe = document.getElementById("lupe");
const lupeZeigen = () => { lupe.querySelector("img").src = bildPfad(BILDER[nr]); };
gross.onclick = () => {
  if (gewischt) { gewischt = false; return; }
  weiter(); lupeZeigen(); lupe.hidden = false;
};
lupe.onclick = () => { lupe.hidden = true; };
document.addEventListener("keydown", e => {
  if (e.key === "Escape") lupe.hidden = true;
  if (e.key === " " && BILDER[nr] && BILDER[nr].video && !film.hidden) { e.preventDefault(); umschalten(); return; }
  const schritt = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
  if (!schritt) return;
  weiter(); zeigen(nr + schritt);
  if (!lupe.hidden) { if (BILDER[nr].video) lupe.hidden = true; else lupeZeigen(); }
});
zeigen(0);

// Releases: Version, Datum, Download der neuesten Zip, Neuigkeiten.
function datum(s) {
  return new Date(s).toLocaleDateString("de-DE", { day: "numeric", month: "long", year: "numeric" });
}
function absaetze(text) {
  const div = document.createElement("div");
  (text || "").split(/\n\s*\n/).filter(t => t.trim()).forEach(t => {
    const p = document.createElement("p");
    p.textContent = t.replace(/^#+\s*/gm, "").trim();
    div.appendChild(p);
  });
  return div;
}

fetch(`https://api.github.com/repos/${REPO}/releases?per_page=30`)
  .then(r => r.ok ? r.json() : Promise.reject(r.status))
  .then(liste => {
    liste = liste.filter(r => !r.draft && !r.prerelease);
    if (!liste.length) throw "leer";
    const neu = liste[0];
    document.getElementById("version").textContent = neu.tag_name.replace(/^v/, "");
    document.getElementById("datum").textContent = datum(neu.published_at);
    const mitZip = liste.find(r => r.assets.some(a => a.name.endsWith(".zip")));
    if (mitZip) {
      const zip = mitZip.assets.find(a => a.name.endsWith(".zip"));
      const knopf = document.getElementById("laden");
      knopf.href = zip.browser_download_url;
      knopf.title = `${zip.name} · ${Math.round(zip.size / 1e6)} MB`;
    }
    const ziel = document.getElementById("meldungen");
    ziel.innerHTML = "";
    // Neuigkeiten erst ab 0.1.9.85 (User 13.12.2026); ältere Releases bleiben nur für den Download (Grundpaket, Zip)
    const nr = t => t.replace(/^v/, "").split(".").map(Number);
    const ab = (t, g) => { const a = nr(t); for (let i = 0; i < g.length; i++) if ((a[i] || 0) !== g[i]) return (a[i] || 0) > g[i]; return true; };
    liste.filter(r => ab(r.tag_name, NEUIGKEITEN_AB)).slice(0, 8).forEach(r => {
      const m = document.createElement("article");
      m.className = "meldung";
      const h = document.createElement("h3");
      h.textContent = r.name || r.tag_name;
      const w = document.createElement("div");
      w.className = "wann";
      w.textContent = datum(r.published_at);
      m.append(h, w, absaetze(r.body));
      ziel.appendChild(m);
    });
  })
  .catch(() => {
    document.getElementById("meldungen").innerHTML =
      `<p class="leise">Neuigkeiten gerade nicht abrufbar. <a href="https://github.com/${REPO}/releases">Alle Versionen auf GitHub</a></p>`;
  });
