// Heads for Gold – Spielseite. Bilder wechseln, Version und Neuigkeiten live aus den GitHub-Releases.
const REPO = "wobix08/heads-for-gold";

// Bilder aus dem echten Spiel (werkzeuge/seite_bilder.py legt sie in bilder/spiel/ ab).
const BILDER = window.SEITE_BILDER || [];

let nr = 0;
const gross = document.getElementById("gross");
const streifen = document.getElementById("streifen");

function zeigen(i) {
  if (!BILDER.length) return;
  nr = (i + BILDER.length) % BILDER.length;
  gross.style.opacity = 0;
  setTimeout(() => {
    gross.src = "bilder/spiel/" + BILDER[nr].datei;
    gross.alt = BILDER[nr].text;
    gross.style.opacity = 1;
  }, 120);
  [...streifen.children].forEach((b, k) => b.classList.toggle("an", k === nr));
  // Nur den Streifen verschieben, nie die Seite (scrollIntoView würde beim Weiterblättern die Seite hochziehen).
  const k = streifen.children[nr];
  if (k) streifen.scrollTo({ left: k.offsetLeft - streifen.offsetLeft - (streifen.clientWidth - k.clientWidth) / 2, behavior: "smooth" });
}

BILDER.forEach((b, i) => {
  const img = document.createElement("img");
  img.src = "bilder/spiel/klein_" + b.datei;
  img.alt = b.text;
  img.title = b.text;
  img.loading = "lazy";
  img.onclick = () => { zeigen(i); weiter(); };
  streifen.appendChild(img);
});
document.getElementById("vor").onclick = () => { zeigen(nr + 1); weiter(); };
document.getElementById("zurueck").onclick = () => { zeigen(nr - 1); weiter(); };

// Von selbst weiterblättern, bis jemand selbst klickt.
let uhr = setInterval(() => zeigen(nr + 1), 6000);
function weiter() { clearInterval(uhr); uhr = null; }

const lupe = document.getElementById("lupe");
gross.onclick = () => { lupe.querySelector("img").src = gross.src; lupe.hidden = false; weiter(); };
lupe.onclick = () => { lupe.hidden = true; };
document.addEventListener("keydown", e => {
  if (e.key === "Escape") lupe.hidden = true;
  if (e.key === "ArrowRight") { zeigen(nr + 1); weiter(); if (!lupe.hidden) lupe.querySelector("img").src = gross.src.replace(/[^/]+$/, BILDER[nr].datei); }
  if (e.key === "ArrowLeft") { zeigen(nr - 1); weiter(); if (!lupe.hidden) lupe.querySelector("img").src = gross.src.replace(/[^/]+$/, BILDER[nr].datei); }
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
    liste.slice(0, 8).forEach(r => {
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
