
(function(){
// ---- Les formats ------------------------------------------------------------------------------------------------
const nF = (v, d = 0) => v == null || !isFinite(v) ? "–" : (d ? Number(v).toFixed(d) : String(Math.round(v))).replace(".", EN ? "." : ",");
const sg = (v, d = 0) => v == null ? "–" : (v > 0 ? "+" : v < 0 ? "−" : "") + nF(Math.abs(v), d);
const pct = (v, d = 1) => v == null ? "–" : nF(v * 100, d) + (EN ? "%" : " %");
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const ech = (t) => String(t ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const POS = (p) => p === "G" ? "G" : p === "D" ? "D" : "F";
const nomPos = (p) => p === "G" ? L("Gardien", "Goalie") : p === "D" ? L("Déf.", "D") : L("Avant", "F");
async function lire(f){ try { return await (await fetch(urlSai(f) + "?v=" + (D?.date || Date.now()))).json(); } catch (e){ return null; } }
const listeDe = (x) => !x ? [] : Array.isArray(x) ? x : Object.values(x);

// ---- L'état du Classeur ----------------------------------------------------------------------------------------
const CL = { cfg: null, lignes: [], tri: null, asc: false, lent: 0, eq: "", pos: "", m: {}, q: "", n: 60, cle: null };
window.CL_ = CL;

// Les colonnes d'une lentille ; la 1re lentille par défaut
function colsVues(){ const c = CL.cfg, l = c.lentilles?.[CL.lent]; return l ? c.cols.filter(k => l[2].includes(k.k)) : c.cols; }
function triCol(){ return CL.cfg.cols.find(k => k.k === CL.tri) || colsVues()[0]; }

function filtrer(){
  const c = CL.cfg, q = nrm(CL.q);
  let L2 = CL.lignes.filter(x => (!CL.eq || x.eq === CL.eq || (x.eqs || []).includes(CL.eq))
    && (!CL.pos || (CL.pos === "S" ? POS(x.pos) !== "G" : POS(x.pos) === CL.pos))
    && (q.length < 2 || nrm(x.n).includes(q))
    && (c.menus || []).every(m => !CL.m[m.k] || m.test(x, CL.m[m.k])));
  const k = triCol(), dir = CL.asc ? 1 : -1;
  L2 = L2.slice().sort((a, b) => { const va = k.v(a), vb = k.v(b);
    if (va == null && vb == null) return 0; if (va == null) return 1; if (vb == null) return -1;
    return (typeof va === "string" ? va.localeCompare(vb) : va - vb) * dir; });
  return L2;
}

// La phrase « Tu regardes : … » (le résumé des filtres, en mots)
function phrase(n){
  const c = CL.cfg, k = triCol();
  const qui = CL.pos ? ({ S: L("les patineurs", "skaters"), F: L("les attaquants", "forwards"), D: L("les défenseurs", "defensemen"), G: L("les gardiens", "goalies") }[CL.pos]) : L(c.quoi[0], c.quoi[1]);
  const ou = typeof c.ou === "function" ? c.ou() : CL.eq ? `${L("de", "from")} ${nomEq(CL.eq)}` : L(c.ou?.[0] ?? "de la ligue", c.ou?.[1] ?? "around the league");
  const extra = (c.menus || []).filter(m => CL.m[m.k]).map(m => { const o = m.opts.find(o => o[0] === CL.m[m.k]); return o ? L(o[1], o[2]).toLowerCase() : ""; }).filter(Boolean);
  const q = CL.q.trim().length >= 2 ? ` · « ${ech(CL.q.trim())} »` : "";
  return `${L("Tu regardes :", "You're looking at:")} <b>${qui} ${ou}</b>${extra.length ? ", " + extra.join(", ") : ""}${q}, ${c.fem ? L("triées par", "sorted by") : L("triés par", "sorted by")} <b>${L(k.fr, k.en)}</b> `
    + `(${CL.asc ? L("du plus bas", "lowest first") : L("du plus haut", "highest first")}) · ${n} ${n > 1 ? L(c.nom[1], c.nom[3]) : L(c.nom[0], c.nom[2])}.`;
}

function rendre(){
  if (CL.cle) return rendreSec();
  const c = CL.cfg, el = document.getElementById("cl"); if (!el || !c) return;
  const L2 = filtrer(), cols = colsVues(), k = triCol();
  const eqs = [...new Set(CL.lignes.flatMap(x => [x.eq, ...(x.eqs || [])]).filter(Boolean))].sort((a, b) => nomEq(a).localeCompare(nomEq(b)));
  const pos = c.positions || [];
  const menu = (id, lbl, opts, v) => `<label class="${v ? "on" : ""}">${lbl}<select data-cl="${id}">${opts.map(o => `<option value="${o[0]}"${o[0] === v ? " selected" : ""}>${ech(L(o[1], o[2]))}</option>`).join("")}</select></label>`;
  const menus = [
    c.periode ? c.periode() : "",
    c.sansEq ? "" : menu("eq", L("Équipe", "Team"), [["", "Toutes", "All"], ...eqs.map(t => [t, nomEq(t), nomEq(t)])], CL.eq),
    pos.length ? menu("pos", "Position", [["", "Toutes", "All"], ...(pos.includes("G") ? [["S", "Patineurs", "Skaters"]] : []), ...pos.map(p => [p, ...({ F: ["Attaquants", "Forwards"], D: ["Défenseurs", "Defensemen"], G: ["Gardiens", "Goalies"] }[p])])], CL.pos) : "",
    ...(c.menus || []).map(m => menu("m:" + m.k, L(m.fr, m.en), [["", ...m.tous], ...m.opts], CL.m[m.k] || "")),
    menu("tri", L("Trier par", "Sort by"), c.cols.filter(x => !x.fixe).map(x => [x.k, x.fr, x.en]), k.k)
  ].join("");
  const tete = cols.map(x => `<th data-tri="${x.k}"${x.k === k.k ? ` aria-sort="${CL.asc ? "ascending" : "descending"}"` : ""}>${L(x.fr, x.en)}${x.k === k.k ? (CL.asc ? " ▲" : " ▼") : ""}</th>`).join("");
  const corps = L2.slice(0, CL.n).map((x, i) => `<tr data-i="${CL.lignes.indexOf(x)}">${cols.map((col, j) => `<td>${j === 0 ? `<span class="rg">${i + 1}</span>` : ""}${col.h ? col.h(x) : (col.v(x) == null ? "–" : col.v(x))}</td>`).join("")}</tr>`).join("");
  // Le Stretch Report (Mitch, 12 déc. 2026 : « dans les filtres, juste la vue pis la période… garde juste le report ») :
  // ses menus, puis le rapport ; pas de recherche, de colonnes, de tri ni de tableau
  if (c.rapSeul){ el.querySelector(".cl-zone").innerHTML = `<div class="cl-menus">${c.periode()}</div>${c.avant ? c.avant() : ""}`; return; }
  el.querySelector(".cl-zone").innerHTML = `<div class="cl-menus">${menus}</div>
    <input class="cl-q" type="search" placeholder="${L(c.cherche?.[0] || "Chercher un joueur", c.cherche?.[1] || "Search a player")}" value="${ech(CL.q)}" aria-label="${L("Chercher", "Search")}">
    <p class="cl-tu">${phrase(L2.length)}</p>
    ${c.lentilles ? `<div class="cl-lent" role="group" aria-label="${L("Colonnes", "Columns")}">${c.lentilles.map((l, i) => `<button type="button" data-lent="${i}" aria-pressed="${i === CL.lent}">${L(l[0], l[1])}</button>`).join("")}</div>` : ""}
    ${c.avant ? c.avant() : ""}
    <div class="cl-tab"><table><thead><tr>${tete}</tr></thead><tbody>${corps || `<tr><td colspan="${cols.length}">${L("Personne avec ces filtres.", "Nobody with these filters.")}</td></tr>`}</tbody></table></div>
    ${L2.length > CL.n ? `<button type="button" class="cl-plus" data-plus="1">${L("Voir", "Show")} ${Math.min(60, L2.length - CL.n)} ${L("de plus", "more")} (${CL.n} ${L("sur", "of")} ${L2.length})</button>` : ""}
    <p class="cl-aide">${L("Touche le titre d'une colonne pour trier · glisse le tableau de côté pour les autres colonnes · touche une ligne pour la fiche.", "Tap a column title to sort · swipe the table sideways for more columns · tap a row for the profile.")}${c.note ? " " + L(c.note[0], c.note[1]) : ""}</p>`;
}

async function ouvrir(cle, opts = {}){
  if (CL.cle) remettre();
  CL.dern = { cle, opts };           // retenu pour revenir au même tableau après un rechargement (PLACE)
  if (CL_SEC[cle]) return ouvrirSec(cle);
  const A = CLA[cle]; if (!A) return;
  let el = document.getElementById("cl");
  if (!el){
    el = document.createElement("div"); el.id = "cl"; el.className = "cl"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true");
    document.body.appendChild(el);
  }
  el.innerHTML = `<div class="cl-in"><div class="cl-bar"><div class="t"><small>…</small><h2>${L("Chargement…", "Loading…")}</h2></div>
    <button type="button" data-clpt="1" aria-label="${L("Partager", "Share")}">${L("Partager", "Share")}</button><button type="button" data-clx="1" aria-label="${L("Fermer", "Close")}">✕</button></div><div class="cl-zone"></div></div>`;
  el.hidden = false; document.documentElement.classList.add("cl-ouvert");
  const cfg = await A(opts);
  if (!cfg || (!cfg.lignes?.length && !cfg.videOk)){ el.querySelector(".cl-zone").innerHTML = `<div class="card"><div class="vide">${L("Ce tableau arrive au prochain calcul.", "This table arrives with the next update.")}</div></div>`; el.querySelector("h2").textContent = ""; return; }
  Object.assign(CL, { cfg, lignes: cfg.lignes, tri: opts.tri || cfg.tri, asc: !!cfg.asc, lent: 0, eq: cfg.sansEq ? "" : opts.eq || "", pos: opts.pos ?? (cfg.positions?.includes("G") && cfg.lignes.some(x => x.pos !== "G") ? "S" : ""), m: {}, q: "", n: 60 });
  el.querySelector(".cl-bar small").textContent = cfg.cat; el.querySelector(".cl-bar h2").textContent = cfg.titre;
  rendre(); el.scrollTop = 0;
}
function fermer(){
  remettre(); CL.dern = null;
  const el = document.getElementById("cl"); if (el){ el.hidden = true; el.innerHTML = ""; } document.documentElement.classList.remove("cl-ouvert");
  // Le lien d'une séquence (#sequence/...) s'en va avec elle : l'adresse d'avant revient
  if (typeof SQ !== "undefined" && SQ.prev != null){ const h = /^#sequence\//.test(SQ.prev) ? "" : SQ.prev; SQ.prev = null; try { remplacerH(h); } catch (e) {} }
}
// ---- Partager un tableau (Mitch, 4 déc. 2026 : « le share du report card, on voit fuck all dessus ») : avant, c'était
// une capture de TOUT le tableau ouvert (menus, 60 lignes, rapport...) : une image 15 fois plus haute que large, que les
// téléphones réduisent jusqu'à ne plus rien lire. Maintenant, des images qu'on lit :
//   - un tableau : le titre, la phrase « Tu regardes », les 15 premières lignes (sans les menus ni l'aide) ;
//   - les séquences de matchs : 1) la séquence (titre, ruban, tuiles, courbe) ; 2) le rapport, s'il est sorti.
// On capture une COPIE posée hors de l'écran dans le tableau (les mêmes styles), pour ne rien faire bouger à l'écran.
async function clCopieCapture(src, enlever, titre, largeur, lien, sys){
  const k = src.cloneNode(true), W = Math.max(src.getBoundingClientRect().width, largeur || 0);
  k.querySelectorAll(enlever).forEach(n => n.remove());
  k.removeAttribute("id"); k.querySelectorAll("[id]").forEach(n => n.removeAttribute("id"));
  k.style.cssText += `;position:absolute;left:-12000px;top:0;width:${W}px;max-width:none;margin:0`;
  k.querySelectorAll(".sg-tab").forEach(t => { t.style.overflow = "visible"; });
  src.parentNode.appendChild(k);
  try { return await ptCapture({ el: k, titre, lien, sys, jpeg: true, style: { position: "static", left: "auto", top: "auto" } }); }
  finally { k.remove(); }
}
// Le téléphone refuse le partage si l'image a pris plus de ~5 s à se faire (le « toucher » est expiré) : le bouton
// devient alors « Image prête : touche ici pour l'envoyer », comme dans le menu Partager (Mitch, 4 déc. 2026 : « le
// bouton share du report marche pu » ; le rapport a grossi avec ses 4 grilles)
async function clPartager(btn){
  const el = document.getElementById("cl"), cin = el?.querySelector(".cl-in"); if (!cin) return;
  if (btn?.dataset.pret && PT_PRET){
    const r = await ptEnvoyerFichier(PT_PRET.f, PT_PRET.titre, PT_PRET.lien);
    if (r !== "encore"){ PT_PRET = null; delete btn.dataset.pret; btn.textContent = btn.dataset.t0 || btn.textContent; }
    return;
  }
  const titre = CL.cfg?.titre || "PuckProb", seq = !CL.cle && CL.dern?.cle === "seq";
  // Le Stretch Report (Mitch, 11 déc. 2026 : « 3 ou 4 images pour qu'on voie tout » + « le lien, c'est le rapport en
  // plein écran avec une adresse ») : rapport ouvert, jusqu'à 4 images (le rapport coupé entre ses sections, ~1250 px
  // chacune) + le lien qui ouvre ce rapport-là seul (sqLienPartage). Rapport fermé : juste le lien du tableau.
  if (seq){
    // (les joueurs comparés : une fiche par joueur + la fiche côte à côte, toujours affichées ; Mitch, 12 déc. 2026)
    const fiches = [...document.querySelectorAll("#rb-rap .rb-fiche")], fiche = fiches[0];
    const nomsJ = SQ.mode === "j" ? SQ.ids.map(id => (SQ.noms?.[id] || "").split(" ").slice(-1)[0]).filter(Boolean).join(" vs ") : "";
    const u = sqLienPartage(!!fiche), deE = SQ.mode === "eq" ? nomEq(SQ.eq) : SQ.mode === "eqs" ? SQ.eqs.map(nomEq).join(" vs ") : SQ.mode === "ligue" ? L("Toute la ligue", "Whole league") : nomsJ;
    const quand = fiche && SQ.dd?.[0] ? `${dCourt(SQ.dd[0])} → ${dCourt(SQ.dd[1])}` : "";
    const t = ["PB Stretch Report", deE, quand].filter(Boolean).join(" · ");
    sqLien();
    if (!fiche){
      if (navigator.share) navigator.share({ title: t, text: t, url: u }).catch(() => {});
      else navigator.clipboard?.writeText(u).then(() => toastPt(L("Lien copié", "Link copied"))).catch(() => {});
      return;
    }
    const b = btn || el.querySelector("[data-clpt]"), t0 = b?.textContent; let pret = false;
    if (b){ b.disabled = true; b.textContent = L("Images…", "Images…"); }
    const box = document.createElement("div"); box.className = "rb-rap pt-sys"; box.style.cssText = "padding:0;border:0;background:#0B1220;box-shadow:none";
    try {
      // les morceaux : on remplit jusqu'à ~1250 px, on coupe entre deux sections ; 4 images au plus par fiche, 8 en tout
      // (le partage des téléphones refuse au-delà de 10 fichiers)
      const MAX = 1250, morceaux = [];
      fiches.forEach(fi => {
        let cur = [], h = 0, fini = false, nb = 0;
        [...fi.children].forEach(c => {
          if (fini || c.matches(".rb-tout")) return;
          const hh = c.getBoundingClientRect().height;
          if (cur.length && h + hh > MAX){ if (nb === 3){ fini = true; return; } morceaux.push([fi, cur]); nb++; cur = []; h = 0; }
          cur.push(c); h += hh;
        });
        if (cur.length) morceaux.push([fi, cur]);
      });
      morceaux.splice(8);
      const n = morceaux.length, fs = [], parent = fiche.closest(".cl-in, #cl");
      for (let i = 0; i < n; i++){
        const [fi, mc] = morceaux[i], k = fi.cloneNode(false);
        if (i && !mc[0].matches("header, .rb-vs")) k.insertAdjacentHTML("beforeend", `<div class="pt-suite">${deE ? deE + " · " : ""}PB Stretch Report · ${i + 1}/${n}</div>`);
        mc.forEach(c => k.appendChild(c.cloneNode(true)));
        // les tableaux qui défilent de côté (matchs, gardiens) : coupés dans une image ; ils restent dans le lien
        k.querySelectorAll("table").forEach(tb => { const w = tb.parentElement; (w && w.children.length === 1 && w !== k ? w : tb).remove(); });
        // les logos de la LNH (autre site, illisibles pour l'image) -> la copie du site (/logos/)
        if (PUBLIC) k.querySelectorAll('img[src*="assets.nhle.com/logos/nhl/svg/"]').forEach(im => { const m = /\/([A-Z]{2,3})_(light|dark)\.svg/.exec(im.src); if (m) im.src = `/logos/${m[1]}_${m[2]}.svg`; });
        box.replaceChildren(k); parent?.appendChild(box);
        const f = await clCopieCapture(box, ".rb-ctl, .rb-tout", n > 1 ? `${t} (${i + 1}-${n})` : t, 0, u, true);
        if (f) fs.push(f);
      }
      pret = (await ptEnvoyerFichier(fs, t, u)) === "encore";
    } catch (ex) {}
    finally {
      box.remove();
      if (b){ b.disabled = false; if (pret){ b.dataset.pret = "1"; b.dataset.t0 = t0; b.textContent = L("Images prêtes : touche ici pour les envoyer", "Images ready: tap here to send them"); } else b.textContent = t0; }
    }
    return;
  }
  const b = btn || el.querySelector("[data-clpt]"), t0 = b?.textContent; let pret = false;
  if (b){ b.disabled = true; b.textContent = L("Image…", "Image…"); }
  try {
    const base = ".cl-bar button, .cl-filtres, .cl-menus, .cl-q, .cl-lent, .cl-plus, .cl-aide, .cl-btn, [data-rbrap], [data-rbpt], .rb-rap";
    const fs = [await clCopieCapture(cin, seq ? base + ", .cl-tab" : base + ", tbody tr:nth-child(n+16)", titre)];
    const rap = seq && document.getElementById("rb-rap");
    // Le rapport en plusieurs images lisibles (Mitch, 5 déc. 2026 : « c'est flou les images envoyées ») : d'un bloc, il
    // faisait jusqu'à 1800 x 7000 pixels et les applis de messages l'écrasaient. Le texte d'abord, puis une image par
    // grille (patineurs, gardiens, coach, équipe), chacune avec le titre du rapport en haut.
    if (rap){
      const tr = (SQ.titre || "").trim() || titre;
      // (le texte un peu plus large que l'écran du téléphone : les lignes « Carrier (MTL) · −38 % → 16 % » entrent)
      // Chrome refuse plus de 10 fichiers d'un coup (Mitch, 5 déc. 2026 : « share marche pas » : 13 images, refusé à
      // chaque toucher) : les sections de texte groupées par paquets le moins hauts possible (10 images en tout au plus), les grilles par 40 lignes
      // (le moins haut possible : une image très haute, les applis de messages la réduisent et elle devient floue)
      const grilles = [...rap.querySelectorAll(".sg-bloc")].map(bl => { const n = bl.querySelectorAll("tbody tr").length, parts = Math.max(1, Math.ceil(n / 40)); return { bl, n, parts, taille: Math.ceil(n / parts) }; });
      const nGr = grilles.reduce((s_, x) => s_ + x.parts, 0), hs = [...rap.querySelectorAll(".rb-sec")].map(bl => [bl, bl.getBoundingClientRect().height]);
      const grouper = (seuil) => { const G_ = []; let g = [], h = 0; for (const [bl, hb] of hs){ if (g.length && h + hb > seuil){ G_.push(g); g = []; h = 0; } g.push(bl); h += hb; } if (g.length) G_.push(g); return G_; };
      let seuil = 1500, groupes = grouper(seuil); while (1 + groupes.length + nGr > 10 && seuil < 6000){ seuil += 300; groupes = grouper(seuil); }
      const nTot = 1 + groupes.length + nGr;
      const avance = () => { if (b) b.textContent = L(`Image ${fs.length + 1}/${nTot}…`, `Image ${fs.length + 1}/${nTot}…`); };
      const boite = () => { const box = rap.cloneNode(false); box.removeAttribute("id"); const ti = rap.querySelector(".rb-titre"); if (ti) box.appendChild(ti.cloneNode(true)); return box; };
      for (const g of groupes){
        avance();
        const box = boite(); g.forEach(bl => box.appendChild(bl.cloneNode(true))); rap.parentNode.appendChild(box);
        const wt = Math.min(1100, Math.max(560, ...g.flatMap(bl => [...bl.querySelectorAll("table")].map(tb => tb.scrollWidth + 40))));
        try { fs.push(await clCopieCapture(box, "[data-rbpt]", tr, wt)); } finally { box.remove(); }
      }
      for (const { bl, parts, taille } of grilles){
        const t = bl.querySelector(".sg-tab table"), w = Math.min(1400, (t?.scrollWidth || 0) + 40);   // toute la grille, sans couper de colonnes
        for (let q = 0; q < parts; q++){
          avance();
          const box = boite();
          const c = bl.cloneNode(true); [...c.querySelectorAll("tbody tr")].forEach((r, i) => { if (i < q * taille || i >= (q + 1) * taille) r.remove(); });
          box.appendChild(c); rap.parentNode.appendChild(box);
          try { fs.push(await clCopieCapture(box, "[data-rbpt]", tr, w)); } finally { box.remove(); }
        }
      }
      if (fs.length > 10) fs.splice(10);
    }
    // deux images : des noms différents (certains téléphones refusent deux fichiers du même nom)
    for (let i = 1; i < fs.length; i++) fs[i] = new File([fs[i]], fs[i].name.replace(/\.(png|jpg)$/, `-${i}.$1`), { type: fs[i].type });
    pret = (await ptEnvoyerFichier(fs, seq ? `${L("Séquence", "Stretch")} · ${nomEq(SQ.eq)}` : titre)) === "encore";
  } catch (ex) {}
  finally {
    if (b){ b.disabled = false; if (pret){ b.dataset.pret = "1"; b.dataset.t0 = t0; b.textContent = L("Image prête : touche ici pour l'envoyer", "Image ready: tap here to send it"); } else b.textContent = t0; }
  }
}
window.clPartager = clPartager;
window.clOuvrir = ouvrir; window.clFermer = fermer; window.clRendre = rendre;
window.clRendreSec = () => rendreSec();

document.addEventListener("click", async (e) => {
  const el = document.getElementById("cl"); if (!el || el.hidden || !el.contains(e.target)) return;
  const t = e.target;
  if (t.closest("[data-clx]")) return fermer();
  if (t.closest("[data-clpt]")){ await clPartager(t.closest("[data-clpt]")); return; }
  const th = t.closest("th[data-tri]");
  if (th){ const k = th.dataset.tri; if (CL.tri === k || (!CL.tri && triCol().k === k)) CL.asc = !CL.asc; else { CL.tri = k; CL.asc = !!CL.cfg.cols.find(x => x.k === k)?.asc; } CL.n = 60; return rendre(); }
  const b = t.closest("[data-lent]"); if (b){ CL.lent = +b.dataset.lent; const cs = colsVues(); if (!cs.some(x => x.k === triCol().k)) { CL.tri = cs[1]?.k || cs[0].k; CL.asc = !!(cs[1] || cs[0]).asc; } return rendre(); }
  if (t.closest("[data-plus]")){ CL.n += 60; return rendre(); }
  const r = t.closest("tbody tr[data-i]");
  if (r && CL.cfg?.ouvrir){ const x = CL.lignes[+r.dataset.i]; if (x){ if (!CL.cfg.garder) fermer(); CL.cfg.ouvrir(x); } }
});
document.addEventListener("change", (e) => {
  const s = e.target.closest?.("#cl select[data-cl]"); if (!s) return;
  const k = s.dataset.cl;
  if (k === "eq") CL.eq = s.value; else if (k === "pos") CL.pos = s.value;
  else if (k === "tri"){ CL.tri = s.value; CL.asc = !!CL.cfg.cols.find(x => x.k === s.value)?.asc; const L_ = CL.cfg.lentilles; if (L_ && !L_[CL.lent][2].includes(s.value)) CL.lent = L_.length - 1; }
  else if (k === "sqved"){ if (s.value && !(SQ.veds ||= []).includes(s.value)) SQ.veds.push(s.value); const y = document.getElementById("cl")?.scrollTop; rendre(); const el_ = document.getElementById("cl"); if (el_ && y != null) el_.scrollTop = y; return; }
  else if (k.startsWith("m:")) CL.m[k.slice(2)] = s.value;
  else if (CL.cfg?.surMenu) CL.cfg.surMenu(k, s.value);
  CL.n = 60; rendre();
});
document.addEventListener("input", (e) => { if (e.target.matches?.("#cl .cl-q")){ CL.q = e.target.value; const p = e.target.selectionStart; rendre(); const i = document.querySelector("#cl .cl-q"); if (i){ i.focus(); try { i.setSelectionRange(p, p); } catch (_){} } } });
document.addEventListener("input", (e) => {
  if (!e.target.matches?.("#cl .rb-tin")) return;
  SQ.titre = e.target.value;
  const b = document.querySelector("#cl .rb-titre"); if (b) b.textContent = SQ.titre.trim() || b.dataset.auto;
});
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && document.getElementById("cl") && !document.getElementById("cl").hidden) fermer(); });

// ---- Le tableau complet d'une stat : la MÊME barre de filtres que sa page leaders ---------------------------------
// (Mitch, 4 déc. 2026 : « le see full table, c'est même pas les mêmes filtres que les leaders ; j'aime comment les
// filtres sont placés, je ferais la même chose pour In House pis Stats DB ; faut pouvoir voir les mêmes choses »).
// À l'ouverture, la barre « Filtres » de la section (.ctrls, avec son tiroir) est DÉPLACÉE dans le tableau ; à la
// fermeture, elle retourne à sa place. Un seul jeu de filtres pour les deux vues : ce qui est choisi dans le tableau
// reste choisi dans la page, et l'inverse. La page se redessine à chaque choix et redépose ses lignes (clReg) ; le
// tableau se redessine avec elles.
const CL_SEC = { hof: "p-hof", pwr: "p-pwr", forme: "p-forme", dna: "p-dna", sal: "p-salaires", enf: "p-enf", prj: "p-prj", gcr: "p-gcr", dev: "p-dev",
  duo: "p-duo", arb: "p-arb", coach: "p-coach", pbs: "p-whatif", tout: "p-tout" };
function cadre(){
  let el = document.getElementById("cl");
  if (!el){
    el = document.createElement("div"); el.id = "cl"; el.className = "cl"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true");
    document.body.appendChild(el);
  }
  el.innerHTML = `<div class="cl-in"><div class="cl-bar"><div class="t"><small>…</small><h2>${L("Chargement…", "Loading…")}</h2></div>
    <button type="button" data-clpt="1" aria-label="${L("Partager", "Share")}">${L("Partager", "Share")}</button><button type="button" data-clx="1" aria-label="${L("Fermer", "Close")}">✕</button></div>
    <div class="cl-filtres"></div><div class="cl-zone"></div></div>`;
  el.hidden = false; document.documentElement.classList.add("cl-ouvert");
  return el;
}
// P.B Stats DB : les lignes viennent du moteur de la loupe (pbxVue) ; quand la page montre une autre vue (les records,
// une équipe...), on le fait rouler quand même, sans dessiner, pour que le tableau ait ses joueurs
function pbsLignes(){ if (typeof pbxVue === "function") pbxVue(document.createElement("div"), nrm($("#wi-q")?.value || ""), WI_JETON, true); }
window.clPbsLignes = pbsLignes;
async function ouvrirSec(cle){
  const el = cadre(), sec = document.getElementById(CL_SEC[cle]), ct = sec?.querySelector(":scope > .ctrls");
  Object.assign(CL, { cle, cfg: null, mode: null, lignes: [], tri: null, asc: false, lent: 0, n: 60, ct: null, ph: null });
  if (ct){ CL.ph = document.createComment("filtres"); ct.before(CL.ph); el.querySelector(".cl-filtres").appendChild(ct); CL.ct = ct; }
  el.scrollTop = 0;
  if (cle === "tout") await toutOnglet();
  else if (cle === "pbs") pbsLignes();
  rendreSec();
}
function remettre(){
  if (CL.ct){ const sh = CL.ct.querySelector(".c3-sh"); if (sh) sh.hidden = true; CL.ct.classList.remove("c3-ouvert"); }
  if (CL.ct && CL.ph?.parentNode) CL.ph.replaceWith(CL.ct);
  CL.ct = null; CL.ph = null; CL.cle = null;
}
// Le tri des lignes (colonne touchée, sinon le tri de la page)
function trier(L0){
  const k = triCol(), dir = CL.asc ? 1 : -1;
  return L0.slice().sort((a, b) => { const va = k.v(a), vb = k.v(b);
    if (va == null && vb == null) return 0; if (va == null) return 1; if (vb == null) return -1;
    return (typeof va === "string" ? va.localeCompare(vb) : va - vb) * dir; });
}
// « Tu regardes : … » : ce que la page affiche, ses filtres (le résumé de la barre), le tri, combien
function phraseSec(n){
  const c = CL.cfg, k = triCol(), sh = CL.ct?.querySelector(".c3-sh");
  const parts = sh && window.c3Resume ? window.c3Resume(sh, /^px-xs/) : [];      // (le choix des colonnes de P.B Stats DB n'est pas un filtre)
  return `${L("Tu regardes :", "You're looking at:")} <b>${L(c.quoi[0], c.quoi[1])}</b>${parts.length ? " · " + ech(parts.join(" · ")) : ""}, ${c.fem ? L("triées par", "sorted by") : L("triés par", "sorted by")} <b>${L(k.fr, k.en)}</b> `
    + `(${CL.asc ? L("du plus bas", "lowest first") : L("du plus haut", "highest first")}) · ${n} ${n > 1 ? L(c.nom[1], c.nom[3]) : L(c.nom[0], c.nom[2])}.`;
}
function rendreSec(){
  const el = document.getElementById("cl"); if (!el || el.hidden || !CL.cle) return;
  const zone = el.querySelector(".cl-zone"), R = CLF[CL.cle];
  if (!R){ zone.innerHTML = `<div class="card"><div class="vide">${L("Chargement…", "Loading…")}</div></div>`; return; }
  const c = CLA[CL.cle](R.mode, R.extra);
  if (!c){ zone.innerHTML = `<div class="card"><div class="vide">${L("Ce tableau arrive au prochain calcul.", "This table arrives with the next update.")}</div></div>`; return; }
  // Une autre vue choisie dans la page (Équipes, Gardiens, Contrats...) : ses colonnes et son tri de départ
  const sig = R.mode + "|" + (R.extra?.k || "") + "|" + (R.extra?.tri?.k || "");
  CL.cfg = c;
  // (la 1re vue de colonnes qui montre la colonne du tri : le tri de la page se voit dans le tableau)
  if (CL.mode !== sig){ CL.mode = sig; CL.tri = c.tri; CL.asc = !!c.asc; CL.n = 60; CL.lent = Math.max(0, (c.lentilles || []).findIndex(l => l[2].includes(c.tri)));
    // le tri d'avant un rechargement (PLACE), s'il existe dans cette vue
    const v = CL.voulu; CL.voulu = null;
    if (v && c.cols.some(x => x.k === v.tri)) Object.assign(CL, { tri: v.tri, asc: !!v.asc, lent: c.lentilles?.[v.lent] ? v.lent : CL.lent, n: Math.max(60, v.n || 60) }); }
  if (!c.cols.some(x => x.k === CL.tri)){ CL.tri = c.tri; CL.asc = !!c.asc; }
  if (c.lentilles && CL.lent >= c.lentilles.length) CL.lent = 0;
  CL.lignes = R.rows;
  el.querySelector(".cl-bar small").textContent = c.cat; el.querySelector(".cl-bar h2").textContent = c.titre;
  const L2 = trier(R.rows), cols = colsVues(), k = triCol();
  const tete = cols.map(x => `<th data-tri="${x.k}"${x.k === k.k ? ` aria-sort="${CL.asc ? "ascending" : "descending"}"` : ""}>${L(x.fr, x.en)}${x.k === k.k ? (CL.asc ? " ▲" : " ▼") : ""}</th>`).join("");
  const corps = L2.slice(0, CL.n).map((x, i) => `<tr data-i="${CL.lignes.indexOf(x)}">${cols.map((col, j) => `<td>${j === 0 ? `<span class="rg">${i + 1}</span>` : ""}${col.h ? col.h(x) : (col.v(x) == null ? "–" : col.v(x))}</td>`).join("")}</tr>`).join("");
  zone.innerHTML = `<p class="cl-tu">${phraseSec(L2.length)}</p>
    ${c.lentilles?.length > 1 ? `<div class="cl-lent" role="group" aria-label="${L("Colonnes", "Columns")}">${c.lentilles.map((l, i) => `<button type="button" data-lent="${i}" aria-pressed="${i === CL.lent}">${L(l[0], l[1])}</button>`).join("")}</div>` : ""}
    <div class="cl-tab"><table><thead><tr>${tete}</tr></thead><tbody>${corps || `<tr><td colspan="${cols.length}">${L("Personne avec ces filtres.", "Nobody with these filters.")}</td></tr>`}</tbody></table></div>
    ${L2.length > CL.n ? `<button type="button" class="cl-plus" data-plus="1">${L("Voir", "Show")} ${Math.min(60, L2.length - CL.n)} ${L("de plus", "more")} (${CL.n} ${L("sur", "of")} ${L2.length})</button>` : ""}
    <p class="cl-aide">${L("Les filtres sont les mêmes que dans la page de la stat. Touche le titre d'une colonne pour trier · glisse le tableau de côté pour les autres colonnes · touche une ligne pour la fiche.", "The filters are the same as on the stat's page. Tap a column title to sort · swipe the table sideways for more columns · tap a row for the profile.")}${c.note ? " " + L(c.note[0], c.note[1]) : ""}</p>`;
}
// La page a redéposé ses lignes (un filtre a changé) : le tableau suit
let CL_T = 0;
document.addEventListener("clreg", (e) => { if (CL.cle && e.detail === CL.cle){ cancelAnimationFrame(CL_T); CL_T = requestAnimationFrame(rendreSec); } });
// Le compte dans la barre « Filtres » quand elle est dans le tableau : les lignes du tableau (pas celles affichées dans la page)
window.c3Combien = (secId) => { if (!CL.cle || CL_SEC[CL.cle] !== secId || !CLF[CL.cle] || !CL.cfg) return null; const n = CLF[CL.cle].rows.length, c = CL.cfg; return n + " " + (n > 1 ? L(c.nom[1], c.nom[3]) : L(c.nom[0], c.nom[2])); };

// ---- Les colonnes qu'on réutilise -----------------------------------------------------------------------------
const C_NOM = { k: "n", fr: "Joueur", en: "Player", fixe: true, asc: true, v: (x) => x.n, h: (x) => `${ech(x.n)}<small class="cl-s">${x.eq || ""}${x.pos ? " · " + (x.pos === "G" ? "G" : x.pos) : ""}</small>` };
const C_PJ = { k: "pj", fr: "PJ", en: "GP", v: (x) => x.pj };
const ouvrirJ = (x) => ouvrirJoueur(x.id);
const colPB = (k, fr, en, f) => ({ k, fr, en, v: f, h: (x) => f(x) == null ? "–" : pbN(f(x)) });
const colM = (k, fr, en, f) => ({ k, fr, en, v: f, h: (x) => f(x) == null ? "–" : mD(f(x)) });

// ---- Les adaptateurs : une stat -> ses colonnes, selon la vue choisie dans SA page leaders -------------------------
// (Mitch, 4 déc. 2026 : « le see full table, c'est même pas les mêmes filtres que les leaders... faut pouvoir voir les
// mêmes choses ») : les LIGNES viennent de la page leaders (CLF[clé], déposées par clReg : tout ce qui passe ses filtres,
// sans sa limite d'affichage) ; l'adaptateur donne seulement les colonnes, les vues de colonnes (lentilles), le tri de
// départ (celui de la page) et les mots, selon le mode (la vue choisie dans la page : Équipes, Gardiens, Contrats...).
const CLA = {};
window.CLA_ = CLA;
const nomE = (x) => nomEq(x.t || x.k);
const C_EQ = { k: "n", fr: "Équipe", en: "Team", fixe: true, asc: true, v: (x) => nomE(x), h: (x) => `${ech(nomE(x))}<small>${x.t || x.k}</small>` };
const C_COACH = { k: "n", fr: "Coach", en: "Coach", fixe: true, asc: true, v: (x) => x.n, h: (x) => `${ech(x.n)}<small>${x.eq || ""}</small>` };
const C_DR = (fr = "Hier", en = "Yesterday") => ({ k: "dr", fr, en, v: (x) => x.dr, h: (x) => x.dr == null ? "–" : `<span class="${x.dr > 0 ? "bon" : x.dr < 0 ? "mauv" : ""}">${x.dr > 0 ? "▲" : x.dr < 0 ? "▼" : "="}${x.dr ? Math.abs(x.dr) : ""}</span>` });
const J_ = ["joueur", "joueurs", "player", "players"], E_ = ["équipe", "équipes", "team", "teams"], G_ = ["gardien", "gardiens", "goalie", "goalies"];
const ouvrirE = (x) => ouvrirEquipe(x.t || x.k);
const ouvrirIdk = (x) => ouvrirJoueur(x.id ?? x.k);

// Tous nos chiffres maison, un joueur par ligne : sa propre barre de filtres standard (section p-tout, plus bas)
CLA.tout = () => ({ cat: "PB In House Stats", titre: L("Tous nos chiffres maison", "All our in-house numbers"), quoi: ["tous les joueurs", "every player"], nom: J_, tri: "dom", ouvrir: ouvrirJ,
  cols: [C_NOM, C_PJ, { k: "pts", fr: "PTS", en: "PTS", v: (x) => x.pts },
    colPB("dom", "Dominance", "Dominance", (x) => x.dom), colPB("heat", "Heat", "Heat", (x) => x.heat), { k: "dna", fr: "ADN", en: "DNA", v: (x) => x.dna, h: (x) => x.dna == null ? "–" : nF(x.dna, 1) },
    colM("val", "Valeur", "Value", (x) => x.val), colM("vrai", "Contrat", "Contract", (x) => x.vrai),
    { k: "diff", fr: "Écart", en: "Gap", v: (x) => x.diff, h: (x) => x.diff == null ? "–" : `<span class="${x.diff >= 0 ? "bon" : "mauv"}">${x.diff >= 0 ? "+" : "−"}${mD(Math.abs(x.diff))}</span>` },
    colPB("intim", "Intimidation", "Intimidation", (x) => x.intim), colPB("dev", "Dev", "Dev", (x) => x.dev), { k: "ppts", fr: "PTS projetés", en: "Proj. PTS", v: (x) => x.ppts },
    colPB("hof", "HOF Probs", "HOF Probs", (x) => x.hof)],
  lentilles: [["Vue d'ensemble", "Overview", ["n", "dom", "heat", "dna", "val"]], ["Forme", "Form", ["n", "pj", "pts", "heat", "dom", "ppts"]],
    ["Valeur", "Value", ["n", "val", "vrai", "diff", "dom"]], ["Tout", "All", ["n", "pj", "pts", "dom", "heat", "dna", "val", "vrai", "diff", "intim", "dev", "ppts", "hof"]]] });
// Les lignes de « Tous nos chiffres » (chargées une fois), filtrées par sa barre
let TOUT0 = null;
async function toutBase(){
  if (TOUT0) return TOUT0;
  const [P, F, Dn, Sa, Ph, Pr, Dv, Hf] = await Promise.all(["power.json", "forme.json", "dna.json", "salaires.json", "physique.json", "projections.json", "dev.json", "hof.json"].map(lire));
  const J = {};
  const prendre = (id, n, eq, pos) => (J[id] ||= { id: String(id), n, eq, pos });
  listeDe(P?.joueurs).forEach(x => Object.assign(prendre(x.id, x.n, x.eq, x.pos), { dom: x.pc, domrg: x.rg, pj: x.pj, pts: x.c?.pts }));
  listeDe(P?.gardiens).forEach(x => Object.assign(prendre(x.id, x.n, x.eq, "G"), { dom: x.pc, domrg: x.rg, pj: x.pj }));
  Object.entries(F?.joueurs || {}).forEach(([id, x]) => Object.assign(prendre(id, x.n, x.eq, x.pos), { heat: x.pc }));
  listeDe(Dn?.joueurs).forEach(x => Object.assign(prendre(x.id, x.n, x.eq, x.pos), { dna: x.dna }));
  listeDe(Sa?.joueurs).forEach(x => Object.assign(prendre(x.id, x.n, x.eq, x.t === "g" ? "G" : x.pos), { val: x.s, vrai: x.vrai, diff: x.vrai ? x.diff : null }));
  listeDe(Ph?.joueurs).forEach(x => Object.assign(prendre(x.id, x.n, x.eq, x.pos), { intim: x.pc }));
  listeDe(Pr?.joueurs).forEach(x => Object.assign(prendre(x.id, x.n, x.eq, x.pos), { ppts: x.proj?.pts, pts: J[x.id]?.pts ?? x.c?.pts, pj: J[x.id]?.pj ?? x.pj }));
  Object.entries(Dv?.j || {}).forEach(([id, x]) => Object.assign(prendre(id, x.n, x.eq, x.pos), { dev: x.pg }));
  (Hf?.joueurs || []).filter(x => x.statut === "actif").forEach(x => Object.assign(prendre(x.id, x.n, x.eq, x.pos), { hof: hofSc(x) }));
  return (TOUT0 = Object.values(J).filter(x => x.n && (x.dom != null || x.heat != null || x.val != null)));
}
async function toutOnglet(){
  const T = await toutBase(), pos = S.tout_pos || "", feq = S.fe_tout || "", q = nrm($("#tout-q")?.value || "");
  $("#tout-q").placeholder = L("Chercher un joueur", "Search a player");
  $("#f-tout-pos").innerHTML = `<span class="lbl">${L("Position", "Position")}</span>` + [["", "Tous", "All"], ["F", "Attaquants", "Forwards"], ["D", "Défenseurs", "Defensemen"], ["G", "Gardiens", "Goalies"]]
    .map(([k, fr, en]) => `<button class="chip" data-toutp="${k}" aria-pressed="${pos === k}">${L(fr, en)}</button>`).join("");
  $("#fe-tout").innerHTML = filtreEqHTML("fe_tout", [...new Set(T.map(x => x.eq))].filter(Boolean).sort());
  xgMaj("tout");
  clReg("tout", T.filter(x => (!pos || POS(x.pos) === pos) && (!feq || x.eq === feq) && (q.length < 2 || nrm(x.n).includes(q)) && xgOk("tout", x, x.pos === "G"))
    .sort((a, b) => (b.dom ?? -1e9) - (a.dom ?? -1e9)), pos);
}
window.toutOnglet = toutOnglet;
document.addEventListener("click", (e) => { const b = e.target.closest?.("[data-toutp]"); if (b){ S.tout_pos = b.dataset.toutp; toutOnglet(); } });
document.addEventListener("input", (e) => { if (e.target.id === "tout-q") toutOnglet(); });

// PB Dominance Rating : ses 5 vues (équipes, joueurs, gardiens, recrues, PBxG)
CLA.pwr = (mode) => {
  if (mode === "eq") return { cat: "PB In House Stats", titre: "PB Dominance Rating", quoi: ["les équipes", "the teams"], nom: E_, fem: true, tri: "pc", ouvrir: ouvrirE,
    cols: [C_EQ, C_PJ, colPB("pc", "Dominance", "Dominance", (x) => x.pc), C_DR("Semaine", "Week"), { k: "pts", fr: "PTS", en: "PTS", v: (x) => x.pts },
      { k: "fiche", fr: "Fiche", en: "Record", v: (x) => x.fiche?.[0], h: (x) => x.fiche ? x.fiche.join("-") : "–" }, { k: "bp", fr: "BP", en: "GF", v: (x) => x.bp }, { k: "bc", fr: "BC", en: "GA", asc: true, v: (x) => x.bc },
      { k: "diff", fr: "Diff.", en: "Diff.", v: (x) => x.bp - x.bc, h: (x) => sg(x.bp - x.bc) }, { k: "proj", fr: "PTS projetés", en: "Proj. PTS", v: (x) => x.proj == null ? null : Math.round(x.proj) },
      { k: "cup", fr: "Coupe", en: "Cup", v: (x) => x.p_coupe, h: (x) => x.p_coupe == null ? "–" : nF(x.p_coupe, 1) + (EN ? "%" : " %") }],
    lentilles: [["Classement", "Ranking", ["n", "pc", "dr", "pts", "proj"]], ["Buts", "Goals", ["n", "pj", "fiche", "bp", "bc", "diff"]], ["Tout", "All", ["n", "pj", "pc", "dr", "fiche", "pts", "bp", "bc", "diff", "proj", "cup"]]] };
  if (mode === "x") return { cat: "PB In House Stats", titre: "PBxG", quoi: ["les équipes", "the teams"], nom: E_, fem: true, tri: "d", ouvrir: ouvrirE,
    cols: [C_EQ, C_PJ, { k: "d", fr: "Diff. PBxG", en: "PBxG diff.", v: (x) => x.d, h: (x) => sg(x.d, 1) }, { k: "xp", fr: "PBxG pour", en: "PBxG for", v: (x) => x.xp, h: (x) => nF(x.xp, 1) },
      { k: "xc", fr: "PBxG contre", en: "PBxG against", asc: true, v: (x) => x.xc, h: (x) => nF(x.xc, 1) }, { k: "bp", fr: "BP", en: "GF", v: (x) => x.bp }, { k: "bc", fr: "BC", en: "GA", asc: true, v: (x) => x.bc },
      { k: "fin", fr: "Finition", en: "Finishing", v: (x) => x.bp - x.xp, h: (x) => sg(x.bp - x.xp, 1) }, { k: "gar", fr: "Gardiens", en: "Goalies", v: (x) => x.xc - x.bc, h: (x) => sg(x.xc - x.bc, 1) }],
    lentilles: [["PBxG", "PBxG", ["n", "d", "xp", "xc"]], ["Tout", "All", ["n", "pj", "d", "xp", "xc", "bp", "bc", "fin", "gar"]]] };
  if (mode === "g") return { cat: "PB In House Stats", titre: "PB Dominance Rating", quoi: ["les gardiens", "the goalies"], nom: G_, tri: "pc", ouvrir: ouvrirJ,
    cols: [{ ...C_NOM, fr: "Gardien", en: "Goalie" }, C_PJ, colPB("pc", "Dominance", "Dominance", (x) => x.pc), C_DR("Semaine", "Week"), { k: "v", fr: "Vict.", en: "Wins", v: (x) => x.v },
      { k: "sv", fr: "% arr.", en: "SV%", v: (x) => x.sv, h: (x) => x.sv == null ? "–" : sv3(x.sv) }, { k: "sv5", fr: "% arr. forme", en: "SV% form", v: (x) => x.sv5, h: (x) => x.sv5 == null ? "–" : sv3(x.sv5) },
      { k: "mba", fr: "Moy.", en: "GAA", asc: true, v: (x) => x.mba, h: (x) => x.mba == null ? "–" : nF(x.mba, 2) }, { k: "gcr", fr: "PBGC", en: "PBGC", v: (x) => x.gcr }],
    lentilles: [["Classement", "Ranking", ["n", "pc", "dr", "v", "sv"]], ["Tout", "All", ["n", "pj", "pc", "dr", "v", "sv", "sv5", "mba", "gcr"]]] };
  return { cat: "PB In House Stats", titre: "PB Dominance Rating", quoi: mode === "r" ? ["les recrues", "the rookies"] : ["les patineurs", "the skaters"], nom: mode === "r" ? ["recrue", "recrues", "rookie", "rookies"] : J_, fem: mode === "r", tri: "pc", ouvrir: ouvrirJ,
    cols: [C_NOM, C_PJ, colPB("pc", "Dominance", "Dominance", (x) => x.pc), C_DR("Semaine", "Week"),
      { k: "pts", fr: "PTS", en: "PTS", v: (x) => x.c?.pts }, { k: "b", fr: "B", en: "G", v: (x) => x.c?.b }, { k: "a", fr: "A", en: "A", v: (x) => x.c?.a },
      { k: "f5", fr: "PTS forme", en: "PTS form", v: (x) => x.forme ? x.forme[0] + x.forme[1] : null },
      { k: "proj", fr: "Projeté", en: "Projected", v: (x) => x.proj == null ? null : Math.round(x.proj) }],
    lentilles: [["Classement", "Ranking", ["n", "pc", "dr", "pts", "proj"]], ["Production", "Scoring", ["n", "pj", "b", "a", "pts", "f5", "pc"]], ["Tout", "All", ["n", "pj", "pc", "dr", "b", "a", "pts", "f5", "proj"]]] };
};

// PB Heat % (les plus chauds ou les plus froids)
CLA.forme = (mode) => { const [sens, pos] = String(mode).split(":");
  if (pos === "G") return { cat: "PB In House Stats", titre: "PB Heat %", quoi: ["les gardiens", "the goalies"], nom: G_, tri: "pc", asc: sens === "froid", ouvrir: ouvrirJ,
    note: ["« 10 dern. » : ses 10 derniers matchs joués ; « saison » : toute sa saison.", "\"Last 10\": his last 10 games played; \"season\": his whole season."],
    cols: [C_NOM, C_PJ, colPB("pc", "Heat", "Heat", (x) => x.pc), C_DR(),
      { k: "sv10", fr: "% arr. 10 dern.", en: "Sv% last 10", v: (x) => x.sv?.[0], h: (x) => pct3(x.sv?.[0]) }, { k: "svs", fr: "% arr. saison", en: "Sv% season", v: (x) => x.sv?.[1], h: (x) => pct3(x.sv?.[1]) },
      { k: "gs10", fr: "Sauvés/60 10 dern.", en: "GSAx/60 last 10", v: (x) => x.gsax?.[0], h: (x) => nF(x.gsax?.[0], 2) }, { k: "gss", fr: "Sauvés/60 saison", en: "GSAx/60 season", v: (x) => x.gsax?.[1], h: (x) => nF(x.gsax?.[1], 2) },
      { k: "st", fr: "Départs 10 dern.", en: "Starts last 10", v: (x) => x.st?.[0], h: (x) => x.st ? x.st[0] + " %" : "–" }],
    lentilles: [["Forme", "Form", ["n", "pc", "dr", "sv10", "svs"]], ["Arrêts", "Saves", ["n", "pc", "gs10", "gss", "st"]], ["Tout", "All", ["n", "pj", "pc", "dr", "sv10", "svs", "gs10", "gss", "st"]]] };
  return { cat: "PB In House Stats", titre: "PB Heat %", quoi: pos === "F" ? ["les avants", "the forwards"] : pos === "D" ? ["les défenseurs", "the defensemen"] : ["les joueurs", "the players"], nom: J_, tri: "pc", asc: sens === "froid", ouvrir: ouvrirJ,
  note: ["« 10 dern. » : ses 10 derniers matchs ; « saison » : toute sa saison.", "\"Last 10\": his last 10 games; \"season\": his whole season."],
  cols: [C_NOM, C_PJ, colPB("pc", "Heat", "Heat", (x) => x.pc), C_DR(),
    { k: "p10", fr: "PTS/PJ 10 dern.", en: "PTS/GP last 10", v: (x) => x.pts?.[0], h: (x) => nF(x.pts?.[0], 2) }, { k: "ps", fr: "PTS/PJ saison", en: "PTS/GP season", v: (x) => x.pts?.[1], h: (x) => nF(x.pts?.[1], 2) },
    { k: "x10", fr: "PBxG 10 dern.", en: "PBxG last 10", v: (x) => x.ixg?.[0], h: (x) => nF(x.ixg?.[0], 2) }, { k: "t10", fr: "Tirs 10 dern.", en: "Shots last 10", v: (x) => x.sog?.[0], h: (x) => nF(x.sog?.[0], 1) },
    { k: "toi", fr: "Min. 10 dern.", en: "TOI last 10", v: (x) => x.toi?.[0], h: (x) => nF(x.toi?.[0], 1) }],
  lentilles: [["Forme", "Form", ["n", "pc", "dr", "p10", "ps"]], ["Attaque", "Offense", ["n", "pc", "p10", "x10", "t10"]], ["Tout", "All", ["n", "pj", "pc", "dr", "p10", "ps", "x10", "t10", "toi"]]] }; };

// PB Player DNA (la stat choisie dans le menu de la page devient une colonne, triée)
CLA.dna = (mode, extra) => {
  const M = [["m0", "Attaque", "Offense"], ["m1", "Défense", "Defense"], ["m2", "Impact", "Impact"]];
  const st = extra ? [{ k: "st", fr: extra.fr, en: extra.fr, v: extra.v, h: (x) => extra.h ? extra.h(x) : extra.v(x) == null ? "–" : cent(extra.v(x)) }] : [];
  return { cat: "PB In House Stats", titre: "PB Player DNA", quoi: mode === "G" ? ["les gardiens", "the goalies"] : mode === "D" ? ["les défenseurs", "the defensemen"] : mode === "T" ? ["tous les joueurs", "all players"] : ["les attaquants", "the forwards"],
    nom: mode === "G" ? G_ : J_, tri: extra ? "st" : "dna", ouvrir: ouvrirJ,
    cols: [C_NOM, C_PJ, ...st, { k: "dna", fr: "ADN", en: "DNA", v: (x) => x.dna, h: (x) => x.dna == null ? "–" : cent(x.dna, 1) },
      ...M.map(([k, fr, en], i) => ({ k, fr, en, v: (x) => x.m?.[i], h: (x) => x.m?.[i] == null ? "–" : cent(x.m[i]) }))],
    lentilles: [["Vue d'ensemble", "Overview", ["n", ...(extra ? ["st"] : []), "dna", "m0", "m1", "m2"]], ["Tout", "All", ["n", "pj", ...(extra ? ["st"] : []), "dna", "m0", "m1", "m2"]]] };
};

// PB Market Value (la vue : top, attaquants, défenseurs, gardiens, contrats, équipes)
CLA.sal = (mode) => {
  if (mode === "eq") return { cat: "PB In House Stats", titre: "PB Market Value", quoi: ["les équipes", "the teams"], nom: E_, fem: true, tri: "masse", ouvrir: ouvrirE,
    cols: [C_EQ, colM("masse", "Masse ajustée", "Adjusted payroll", (x) => x.masse), { k: "ecart", fr: "vs plafond", en: "vs cap", v: (x) => x.ecart, h: (x) => `<span class="${x.ecart >= 0 ? "bon" : "mauv"}">${x.ecart >= 0 ? "+" : "−"}${mD(Math.abs(x.ecart))}</span>` },
      { k: "dm", fr: "Depuis hier", en: "Since yesterday", v: (x) => x.dm, h: (x) => x.dm == null ? "–" : `${x.dm >= 0 ? "+" : "−"}${mD(Math.abs(x.dm))}` }],
    lentilles: [["Tout", "All", ["n", "masse", "ecart", "dm"]]] };
  const tri = { affaire: ["diff", false], trop: ["diff", true], rend: ["rend", false] }[mode] || ["s", false];
  return { cat: "PB In House Stats", titre: "PB Market Value", quoi: mode === "gar" ? ["les gardiens", "the goalies"] : mode === "def" ? ["les défenseurs", "the defensemen"] : mode === "att" ? ["les attaquants", "the forwards"] : ["les joueurs", "the players"],
    nom: mode === "gar" ? G_ : J_, tri: tri[0], asc: tri[1], ouvrir: (x) => ouvrirJoueur(String(x.id).replace(/[jg]$/, "")),
    cols: [C_NOM, C_PJ, colM("s", "Valeur", "Value", (x) => x.s), colM("vrai", "Contrat", "Contract", (x) => x.vrai),
      { k: "diff", fr: "Écart", en: "Gap", v: (x) => x.vrai ? x.diff : null, h: (x) => !x.vrai ? "–" : `<span class="${x.diff >= 0 ? "bon" : "mauv"}">${x.diff >= 0 ? "+" : "−"}${mD(Math.abs(x.diff))}</span>` },
      { k: "rend", fr: "Rendement", en: "Return", v: (x) => x.vrai ? x.rend : null, h: (x) => x.vrai && x.rend != null ? Math.round(x.rend * 100) + (EN ? "%" : " %") : "–" },
      { k: "pts", fr: "PTS", en: "PTS", v: (x) => x.t === "g" ? null : (x.b || 0) + (x.a || 0) }, { k: "toi", fr: "Min./PJ", en: "TOI/GP", v: (x) => x.toi, h: (x) => nF(x.toi, 1) },
      { k: "ds", fr: "Depuis hier", en: "Since yesterday", v: (x) => x.ds, h: (x) => x.ds == null ? "–" : `<span class="${x.ds > 0 ? "bon" : x.ds < 0 ? "mauv" : ""}">${x.ds >= 0 ? "+" : "−"}${mD(Math.abs(x.ds))}</span>` }],
    lentilles: [["Valeur", "Value", ["n", "s", "ds", "pts"]], ["Contrat", "Contract", ["n", "s", "vrai", "diff", "rend"]], ["Tout", "All", ["n", "pj", "pts", "toi", "s", "ds", "vrai", "diff", "rend"]]] };
};

// PB Intimidation % (le classement choisi : le % au complet, ou un de ses morceaux)
CLA.enf = (mode) => {
  const mor = Object.keys(ENF_MODES).filter(k => k !== "score");
  const cM = mor.map(k => colPB("m_" + k, ENF_MODES[k][0], ENF_MODES[k][1], (x) => x.pcs?.[k]));
  return { cat: "PB In House Stats", titre: "PB Intimidation %", quoi: ["les joueurs", "the players"], nom: J_, tri: mode === "score" ? "pc" : "m_" + mode, ouvrir: ouvrirJ,
    cols: [C_NOM, C_PJ, colPB("pc", "Intimidation", "Intimidation", (x) => x.pc), ...cM, { k: "comb", fr: "Combats (nombre)", en: "Fights (count)", v: (x) => x.comb },
      { k: "pen", fr: "Pénalités (nombre)", en: "Penalties (count)", v: (x) => x.pen }, { k: "fr60", fr: "Mises en échec/60", en: "Hits/60", v: (x) => x.fr60, h: (x) => nF(x.fr60, 1) },
      { k: "b60", fr: "Bloqués/60", en: "Blocks/60", v: (x) => x.blocs60, h: (x) => nF(x.blocs60, 1) }, { k: "poids", fr: "Poids (lb)", en: "Weight (lb)", v: (x) => x.poids },
      { k: "toi", fr: "Min./PJ", en: "TOI/GP", v: (x) => x.toi, h: (x) => nF(x.toi, 1) }],
    lentilles: [["Intimidation", "Intimidation", ["n", "pc", ...(mode !== "score" ? ["m_" + mode] : []), "comb", "fr60", "pen"]], ["Les morceaux", "The parts", ["n", "pc", ...cM.map(c => c.k)]],
      ["Physique", "Physical", ["n", "fr60", "b60", "poids", "pc"]], ["Tout", "All", ["n", "pj", "pc", ...cM.map(c => c.k), "comb", "pen", "fr60", "b60", "poids", "toi"]]] };
};

// PB Season Projections (la stat choisie ; les gardiens : victoires, % d'arrêts, moyenne)
CLA.prj = (mode) => {
  if (mode.startsWith("g:")){ const m = mode.slice(2), st = [["v", "Vict.", "Wins", false], ["sv", "% arr.", "SV%", false], ["mba", "Moy.", "GAA", true]];
    const fmt = (k, v) => v == null ? "–" : k === "sv" ? sv3(v) : k === "mba" ? nF(v, 2) : nF(v);
    return { cat: "PB In House Stats", titre: "PB Season Projections", quoi: ["les gardiens", "the goalies"], nom: G_, tri: "p" + m, asc: m === "mba", ouvrir: ouvrirJ,
      cols: [{ ...C_NOM, fr: "Gardien", en: "Goalie" }, { k: "pj", fr: "PJ", en: "GP", v: (x) => x.c?.pj ?? x.pj }, ...st.map(([k, fr, en, a]) => ({ k, fr, en, asc: a, v: (x) => x.c?.[k], h: (x) => fmt(k, x.c?.[k]) })),
        ...st.map(([k, fr, en, a]) => ({ k: "p" + k, fr: fr + " proj.", en: "Proj. " + en, asc: a, v: (x) => x.proj?.[k], h: (x) => fmt(k, x.proj?.[k]) }))],
      lentilles: [["Tout", "All", ["n", "pj", "v", "sv", "mba", "pv", "psv", "pmba"]]] }; }
  const st = [["b", "B", "G"], ["a", "A", "A"], ["pts", "PTS", "PTS"], ["pim", "PIM", "PIM"], ["pm", "+/-", "+/-"]];
  return { cat: "PB In House Stats", titre: "PB Season Projections", quoi: ["les joueurs", "the players"], nom: J_, tri: st.some(z => z[0] === mode) ? "p" + mode : "ppts", ouvrir: ouvrirJ,
    note: ["« proj. » : où il finira la saison selon nous.", "\"Proj.\": where we think he'll finish the season."],
    cols: [C_NOM, C_PJ, ...st.map(([k, fr, en]) => ({ k, fr, en, v: (x) => x.c?.[k] })), ...st.map(([k, fr, en]) => ({ k: "p" + k, fr: fr + " proj.", en: "Proj. " + en, v: (x) => x.proj?.[k] }))],
    lentilles: [["Points", "Points", ["n", "pj", "pts", "ppts", "pb", "pa"]], ["Aujourd'hui", "Today", ["n", "pj", "b", "a", "pts", "pim", "pm"]], ["Fin de saison", "Season end", ["n", "pb", "pa", "ppts", "ppim", "ppm"]],
      ["Tout", "All", ["n", "pj", "b", "a", "pts", "pim", "pm", "pb", "pa", "ppts", "ppim", "ppm"]]] };
};

// PB Goalie Confidence % (le tri choisi : PBGC ou un de ses trois morceaux)
CLA.gcr = (mode) => ({ cat: "PB In House Stats", titre: "PB Goalie Confidence %", quoi: ["les gardiens", "the goalies"], nom: G_, ouvrir: ouvrirJ,
  tri: { gsax: "gsax", conf: "cconf", coach: "ccoach" }[mode] || "pc",
  cols: [{ ...C_NOM, fr: "Gardien", en: "Goalie" }, C_PJ, colPB("pc", "Confiance", "Confidence", (x) => x.pc), { k: "sv", fr: "% arr.", en: "SV%", v: (x) => x.sv, h: (x) => sv3(x.sv) },
    { k: "xsv", fr: "% arr. attendu", en: "Exp. SV%", v: (x) => x.xsv, h: (x) => sv3(x.xsv) }, { k: "gsax", fr: "Buts sauvés", en: "GSAx", v: (x) => x.gsax, h: (x) => sg(x.gsax, 1) },
    colPB("cconf", "Équipe devant", "Team in front", (x) => x.pcs?.conf), colPB("ccoach", "Coach", "Coach", (x) => x.pcs?.coach),
    { k: "fiche", fr: "Fiche", en: "Record", v: (x) => x.fiche?.[0], h: (x) => x.fiche ? x.fiche.join("-") : "–" }],
  lentilles: [["Confiance", "Confidence", ["n", "pc", "cconf", "ccoach", "gsax"]], ["Arrêts", "Saves", ["n", "pj", "sv", "xsv", "gsax", "fiche"]], ["Tout", "All", ["n", "pj", "pc", "sv", "xsv", "gsax", "cconf", "ccoach", "fiche"]]] });

// PB Dev % (joueurs, coachs ou équipes ; classés par le global, l'offense ou le temps de glace)
// PB HOF Probs (la vue : actifs, en attente, tous)
CLA.hof = (mode) => ({ cat: "PB In House Stats", titre: "PB HOF Probs", quoi: mode === "actif" ? ["les actifs de 35 ans et plus", "active players 35 and over"] : mode === "attente" ? ["les retraités en attente", "retired players waiting"] : ["les candidats", "the candidates"],
  nom: J_, tri: "p", ouvrir: (x) => ouvrirJoueur(x.id),
  cols: [C_NOM, { k: "p", fr: "HOF Probs", en: "HOF Probs", v: (x) => x.sc ?? x.p * 100, h: (x) => hofPb(x) },
    { k: "st", fr: "Statut", en: "Status", asc: true, v: (x) => x.statut, h: (x) => x.statut === "actif" ? L("Actif", "Active") : L("En attente", "Waiting") },
    { k: "age", fr: "Âge", en: "Age", v: (x) => x.age }, { k: "pj", fr: "PJ", en: "GP", v: (x) => x.c?.pj },
    { k: "pts", fr: "PTS / V", en: "PTS / W", v: (x) => x.pos === "G" ? x.c?.v : x.c?.p },
    { k: "tr", fr: "Trophées", en: "Awards", v: (x) => Object.entries(x.tr || {}).filter(([k]) => k !== "coupe").reduce((a, [, n]) => a + n, 0) },
    { k: "cup", fr: "Coupes", en: "Cups", v: (x) => x.tr?.coupe || 0 }],
  lentilles: [["Vue d'ensemble", "Overview", ["n", "p", "st", "age", "pts"]], ["Tout", "All", ["n", "p", "st", "age", "pj", "pts", "tr", "cup"]]] });
CLA.dev = (mode) => {
  const [v, t] = mode.split(":"), tri = "p" + (t || "g");
  const parts = [colPB("pg", "Dev", "Dev", (x) => x.pg), colPB("po", "Offense", "Offense", (x) => x.po), colPB("pd", "Temps de glace", "Ice time", (x) => x.pd)];
  const prod = [{ k: "pts", fr: "PTS", en: "PTS", v: (x) => x.pts, h: (x) => nF(x.pts) }, { k: "att", fr: "PTS attendus", en: "Exp. PTS", v: (x) => x.att, h: (x) => nF(x.att) },
    { k: "toi", fr: "Min./PJ", en: "TOI/GP", v: (x) => x.toi, h: (x) => nF(x.toi, 1) }, { k: "toia", fr: "Min. attendues", en: "Exp. TOI", v: (x) => x.toi_att, h: (x) => nF(x.toi_att, 1) }];
  if (v === "c" || v === "e") return { cat: "PB In House Stats", titre: "PB Dev %", quoi: v === "c" ? ["les coachs", "the coaches"] : ["les équipes", "the teams"], nom: v === "c" ? ["coach", "coachs", "coach", "coaches"] : E_, fem: v === "e",
    tri, ouvrir: v === "c" ? (x) => ouvrirCoach(x.id) : ouvrirE,
    cols: [v === "c" ? C_COACH : C_EQ, ...parts, { k: "nr", fr: "Recrues", en: "Rookies", v: (x) => x.nr }, C_PJ, ...prod],
    lentilles: [["Développement", "Development", ["n", "pg", "po", "pd", "nr"]], ["Tout", "All", ["n", "pg", "po", "pd", "nr", "pj", "pts", "att", "toi", "toia"]]] };
  return { cat: "PB In House Stats", titre: "PB Dev %", quoi: ["les jeunes", "the youngsters"], nom: ["jeune", "jeunes", "youngster", "youngsters"], tri, ouvrir: (x) => ouvrirJoueur(x.k),
    cols: [C_NOM, C_PJ, ...parts, { k: "ra", fr: "Rang repêché", en: "Draft slot", asc: true, v: (x) => x.ra }, ...prod],
    lentilles: [["Développement", "Development", ["n", "pg", "po", "pd", "ra"]], ["Production", "Scoring", ["n", "pj", "pts", "att", "toi", "toia"]], ["Tout", "All", ["n", "pj", "pg", "po", "pd", "ra", "pts", "att", "toi", "toia"]]] };
};

// PB Chemistry % (duos, paires, trios, ou une unité : 5 c. 5, avantage numérique, 4 c. 4, prolongation)
const nomsDuo = (x) => (x.j || []).map(j => String(j[1] || "").split(" ").slice(-1)[0]).join(" + ");
CLA.duo = (mode) => {
  const C_DUO = { k: "n", fr: mode.startsWith("u:") ? "Unité" : mode === "trios" ? "Trio" : "Duo", en: mode.startsWith("u:") ? "Unit" : mode === "trios" ? "Line" : "Duo", fixe: true, asc: true, v: nomsDuo, h: (x) => `${ech(nomsDuo(x))}<small>${x.eq || ""}</small>` };
  const ouvrirD = (x) => x.j?.[0]?.[0] && ouvrirJoueur(x.j[0][0], "duo");
  const com = [{ k: "min", fr: "Minutes", en: "Minutes", v: (x) => x.min, h: (x) => nF(x.min) }, { k: "bp", fr: "Buts", en: "Goals", v: (x) => x.gf - x.ga, h: (x) => `${x.gf}-${x.ga}` },
    { k: "xg", fr: "PBxG", en: "PBxG", v: (x) => x.xf - x.xa, h: (x) => `${nF(x.xf, 1)}-${nF(x.xa, 1)}` }];
  const nomU = mode.startsWith("u:") ? ["unité", "unités", "unit", "units"] : mode === "trios" ? ["trio", "trios", "line", "lines"] : mode === "paires" ? ["paire", "paires", "pair", "pairs"] : ["duo", "duos", "duo", "duos"];
  if (mode.startsWith("u:")){ const taux = mode.endsWith(":taux");
    return { cat: "PB In House Stats", titre: "PB Chemistry %", quoi: ["les unités", "the units"], nom: nomU, fem: true, tri: "note", ouvrir: ouvrirD, cherche: ["Chercher un joueur", "Search a player"],
      cols: [C_DUO, { k: "note", fr: "Note", en: "Score", v: (x) => x.note, h: (x) => taux ? nF(x.note, 1) : pct(x.note) }, { k: "brut", fr: taux ? "Brut / 60" : "Part brute", en: taux ? "Raw / 60" : "Raw share", v: (x) => x.brut, h: (x) => taux ? nF(x.brut, 1) : pct(x.brut) }, ...com],
      lentilles: [["Tout", "All", ["n", "note", "brut", "min", "bp", "xg"]]] }; }
  return { cat: "PB In House Stats", titre: "PB Chemistry %", quoi: [mode === "trios" ? "les trios" : mode === "paires" ? "les paires de défenseurs" : "les duos", mode === "trios" ? "the lines" : mode === "paires" ? "the D pairs" : "the duos"], nom: nomU, fem: mode === "paires",
    tri: "pc", ouvrir: ouvrirD, cherche: ["Chercher un joueur", "Search a player"],
    cols: [C_DUO, colPB("pc", "Chimie", "Chemistry", (x) => x.pc), ...com, { k: "pe", fr: "% PBxG", en: "PBxG%", v: (x) => x.pe, h: (x) => pct(x.pe) }, colPB("dom", "Dominent", "Dominate", (x) => x.pcs?.dom)],
    lentilles: [["Chimie", "Chemistry", ["n", "pc", "min", "pe"]], ["Tout", "All", ["n", "pc", "dom", "min", "bp", "xg", "pe"]]] };
};

// PB Ref Bias % (le tri choisi dans la page)
CLA.arb = (mode) => ({ cat: "PB In House Stats", titre: "PB Ref Bias %", quoi: ["les joueurs", "the players"], nom: J_, ouvrir: ouvrirJ,
  tri: { ob: "ob", pr: "pr" }[mode] || "pc", asc: mode === "bas",
  cols: [C_NOM, C_PJ, colPB("pc", "Ref Bias", "Ref Bias", (x) => x.pc), { k: "ob", fr: "Pén. obtenues", en: "Pen. drawn", v: (x) => x.ob, h: (x) => nF(x.ob, 1) },
    { k: "oba", fr: "Obtenues attendues", en: "Exp. drawn", v: (x) => x.ob_att, h: (x) => nF(x.ob_att, 1) }, { k: "pr", fr: "Pén. prises", en: "Pen. taken", v: (x) => x.pr, h: (x) => nF(x.pr, 1) },
    { k: "pra", fr: "Prises attendues", en: "Exp. taken", v: (x) => x.pr_att, h: (x) => nF(x.pr_att, 1) }, { k: "min", fr: "Minutes", en: "Minutes", v: (x) => x.min }],
  lentilles: [["Ref Bias", "Ref Bias", ["n", "pc", "ob", "pr"]], ["Tout", "All", ["n", "pj", "pc", "ob", "oba", "pr", "pra", "min"]]] });

// PB Coach Boost % (ou PB Coach Dev %, la vue choisie dans la page)
CLA.coach = (mode) => {
  const colB = (k, fr, en) => ({ k, fr, en, v: (x) => x[k], h: (x) => x[k] == null ? "–" : `<span class="${x[k] >= 0 ? "bon" : "mauv"}">${cbB(x[k])}</span>` });
  if (mode === "dev") return { cat: "PB In House Stats", titre: "PB Coach Dev %", quoi: ["les coachs", "the coaches"], nom: ["coach", "coachs", "coach", "coaches"], tri: "dpc", ouvrir: (x) => ouvrirCoach(x.id),
    cols: [C_COACH, colPB("dpc", "Coach Dev", "Coach Dev", (x) => x.dev?.pc), { k: "dn", fr: "Recrues", en: "Rookies", v: (x) => x.dev?.n }, { k: "dpj", fr: "Matchs avec lui", en: "Games with him", v: (x) => x.dev?.pj },
      { k: "dpts", fr: "PTS", en: "PTS", v: (x) => x.dev?.pts, h: (x) => nF(x.dev?.pts) }, { k: "datt", fr: "PTS attendus", en: "Exp. PTS", v: (x) => x.dev?.att, h: (x) => nF(x.dev?.att) }],
    lentilles: [["Tout", "All", ["n", "dpc", "dn", "dpj", "dpts", "datt"]]] };
  return { cat: "PB In House Stats", titre: "PB Coach Boost %", quoi: ["les coachs", "the coaches"], nom: ["coach", "coachs", "coach", "coaches"], tri: "pc", ouvrir: (x) => ouvrirCoach(x.id),
    cols: [C_COACH, colPB("pc", "Boost", "Boost", (x) => x.pc), C_DR(), colB("b", "Buts / saison", "Goals / season"), colB("jeu", "Contrôle du jeu", "Game control"), colB("res", "Résultats", "Results"),
      { k: "nsai", fr: "Saisons", en: "Seasons", v: (x) => x.nsai }, { k: "pj", fr: "Matchs", en: "Games", v: (x) => x.pj }],
    lentilles: [["Boost", "Boost", ["n", "pc", "b", "jeu", "res"]], ["Tout", "All", ["n", "pc", "dr", "b", "jeu", "res", "nsai", "pj"]]] };
};

// P.B Stats DB : les joueurs que la loupe trouve avec ses filtres (époque, équipes, position, âge, PJ, réel ou PB Era...),
// toutes les stats de la loupe en colonnes ; les vues de colonnes = ta sélection de la loupe, puis ses préréglages
CLA.pbs = (mode, X) => {
  if (!X?.catL) return null;
  const t = X.t, basBon = ["bpg", "ba", "age", "rev", "bcf"];
  const colS = (c) => ({ k: "s_" + c.k, fr: c.fr || c.k, en: c.en || c.k, asc: basBon.includes(c.k), v: (x) => X.val(x, c), h: (x) => { const v = X.val(x, c); return v == null ? "–" : pbxF(c, v); } });
  const per = (x) => x.s ? pbxNomS(x.s) : x.de && x.a ? (x.de === x.a ? pbxNomS(x.de) : `${x.de.slice(0, 4)}-${String(+x.a.slice(0, 4) + 1).slice(2)}`) : "";
  const nomC = { k: "n", fr: t === "g" ? "Gardien" : "Joueur", en: t === "g" ? "Goalie" : "Player", fixe: true, asc: true, v: (x) => x.n,
    h: (x) => `${ech(x.n)}<small class="cl-s">${x.eq || ""}${x.pos && t !== "g" ? " · " + x.pos : ""}${per(x) ? " · " + per(x) : ""}</small>` };
  const stats = X.catL.filter(c => c.k !== "pj"), ks = new Set(stats.map(c => "s_" + c.k));
  const age = { k: "s_age", fr: "Âge", en: "Age", asc: true, v: (x) => x.v?.age, h: (x) => x.v?.age ?? "–" };
  // (PB Era · 82 PJ : ses matchs ramenés à 82 par saison, comme ses stats ; les vrais matchs juste à côté)
  const pj8 = (x) => Math.round(x.v?.pj ?? x.pj);
  const PJ = X.mode === "8" ? ["pj", "pjr"] : ["pj"];
  const vue = (L0) => ["n", ...PJ, ...L0.filter(k => k && k !== "pj").map(k => "s_" + k).filter(k => ks.has(k))];
  const sel = typeof pbxXs === "function" ? pbxXs(t) : [];
  return { cat: "P.B Stats DB", titre: t === "g" ? L("Les gardiens", "Goalies") : L("Les patineurs", "Skaters"), quoi: t === "g" ? ["les gardiens", "the goalies"] : ["les patineurs", "the skaters"],
    nom: X.lig === "rec" ? ["saison", "saisons", "season", "seasons"] : t === "g" ? G_ : J_, fem: X.lig === "rec", ouvrir: (x) => ouvrirJoueur(x.id),
    tri: X.tri?.k === "pj" ? "pj" : "s_" + (X.tri?.k || "p"), asc: !!X.asc,
    cols: [nomC, X.mode === "8" ? { k: "pj", fr: "PJ PB Era", en: "PB Era GP", v: pj8, h: (x) => nW(pj8(x)) } : { k: "pj", fr: "PJ", en: "GP", v: (x) => x.pj, h: (x) => nW(Math.round(x.pj)) },
      ...(X.mode === "8" ? [{ k: "pjr", fr: "PJ réels", en: "Real GP", v: (x) => x.pj, h: (x) => nW(Math.round(x.pj)) }] : []), ...stats.map(colS), ...(X.ageOk ? [age] : [])],
    lentilles: [...(sel.filter(Boolean).length ? [["Ta sélection", "Your picks", vue(sel)]] : []), ...(PBX_PRE[t] || []).map(p => [p[1], p[2], vue(p[3].split(","))]),
      ["Tout", "All", ["n", ...PJ, ...stats.map(c => "s_" + c.k), ...(X.ageOk ? ["s_age"] : [])]]] };
};


// ---- Le ruban de matchs (src/sequences.py -> /sequences/<ÉQ>.json) ---------------------------------------------
// Mitch, 3-4 déc. 2026 : « choisir le stretch de games d'une équipe dans nos stats pour comprendre ce qui s'est passé,
// au pire ça génère un rapport, par joueur ou par équipe » ; puis « pense à tout tout de suite, genre multiple teams
// pis toute, qu'on le fasse pas en 80 versions ». La version complète, d'un coup :
//   - 3 vues : Une équipe (ses joueurs), Toute la ligue (les 32 équipes sur la même période), Joueurs comparés ;
//   - la période : toute la saison, les 5 / 10 / 20 derniers matchs, des dates (du … au …) ou deux matchs touchés sur le
//     ruban ; une 2e équipe à comparer sur les mêmes dates ;
//   - les splits : domicile, étranger, contre des équipes en position de séries ou non, 2e soir d'un back-to-back,
//     contre un adversaire, avec un gardien partant ;
//   - le ruban d'un joueur (ses points match par match) ;
//   - les unités spéciales (AN %, DN %), nos stats PB qui bougent match par match (Heat, Dominance, Intimidation,
//     Goalie Confidence) avant / après, les buts sauvés des gardiens selon le PBxG ;
//   - chaque chiffre de l'équipe comparé à sa moyenne de la saison (flèches) ; une courbe match par match ;
//   - un lien exact (#sequence/...) qui rouvre la même séquence.
// Les stats PB (ph : un point par match joué, src/pbpct.py et src/forme.py ; le dernier = après son dernier match) :
// « avant » = après le match d'avant le 1er de la séquence, « après » = après le dernier. On compte depuis la fin.
const SQ = { mode: "eq", eq: "", eqs: [], eq2: "", jr: "", per: "10", d0: "", d1: "", sp: "", clic: null, rap: false, ids: [], T: {}, pw: null, pwe: null, fo: null, ph: null, gc: null, prev: null };
const SEQ_URL = () => new URL(EN ? "./" : "../", document.baseURI).href + "sequences/";
const dCourt = (j) => j ? new Date(j + "T12:00").toLocaleDateString(EN ? "en-US" : "fr-CA", { day: "numeric", month: "short" }) : "";
const jPlus = (j, n) => { const d = new Date(j + "T12:00"); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
// La valeur d'une courbe par jour au matin du jour j (la dernière valeur = le matin du calcul ; on recule de « pas »
// jours par point, à partir de la fin)
const jN = (s) => new Date(s + "T12:00").getTime() / 864e5;
function hJour(src, x, j){
  if (!src || !x?.h?.length || !j) return null;
  const pas = src.n > 1 && src.debut ? (jN(src.maj) - jN(src.debut)) / (src.n - 1) : 1;
  const i = x.h.length - 1 - Math.max(0, Math.round((jN(src.maj) - jN(j)) / (pas || 1)));
  return i >= 0 ? x.h[i] : null;
}
// PB HOF Probs : [jour, valeur], la dernière valeur connue au matin de j
const hDate = (h, j) => { let v = null; for (const [d_, x] of h || []) { if (d_ <= j) v = x; else break; } return v; };
function phApres(ph, recul){ if (!ph?.length || recul < 0) return null; const i = ph.length - 1 - recul; return i >= 0 ? ph[i] : null; }
async function sqEquipe(t){
  if (!t) return null;
  if (!SQ.T[t]) SQ.T[t] = await fetch(SEQ_URL() + t + ".json?v=" + (D?.date || Date.now())).then(r => r.ok ? r.json() : null).catch(() => null);
  return SQ.T[t];
}
async function sqToutes(){ await Promise.all(Object.keys(SQ.idx?.equipes || {}).map(sqEquipe)); }
async function sqPB(){
  if (SQ.pw) return;
  const [P, F, Ph, G, Dn, Sa, Pr, Dv, Hf, Co] = await Promise.all([lire("power.json"), lire("forme.json"), lire("physique.json"), lire("gcr.json"),
    lire("dna.json"), lire("salaires.json"), lire("projections.json"), lire("dev.json"), lire("hof.json"), lire("coach.json")]);
  SQ.co = (Co?.par_saison?.[Co.saison]?.coachs || []);
  SQ.trxAll = (await chargerTrx())?.items || [];
  SQ.trx = SQ.trxAll.filter(x => x.g === "echange");
  SQ.pw = Object.fromEntries(listeDe(P?.joueurs).concat(listeDe(P?.gardiens)).map(x => [String(x.id), { eq: x.eq, ph: x.ph }]));
  // Les courbes par jour (src/courbes.py : h_jours points également espacés de h_debut au matin du calcul) et leurs
  // repères ; PB Dev % (un point par soir) et PB HOF Probs ([jour, valeur]) à part
  const parJ = (src, liste, val, cle = (x) => String(x.id)) => src ? { debut: src.h_debut, maj: src.maj, n: src.h_jours,
    j: Object.fromEntries(listeDe(src[liste]).filter(x => x.h?.length).map(x => [cle(x), { eq: x.eq, h: x.h.map(val) }])) } : null;
  SQ.dn = parJ(Dn, "joueurs", (v) => v);
  SQ.sa = parJ(Sa, "joueurs", (v) => v, (x) => String(x.id) + (x.t || "j"));
  SQ.pr = parJ(Pr, "joueurs", (v) => Array.isArray(v) ? v[2] : v);
  SQ.dv = Dv ? { maj: Dv.maj, j: Object.fromEntries(Object.entries(Dv.j || {}).map(([id, x]) => [id, { eq: x.eq, h: x.hg || [] }])) } : null;
  SQ.hf = Hf ? Object.fromEntries((Hf.joueurs || []).map(x => [String(x.id), { eq: x.eq, h: x.h || [] }])) : null;
  SQ.pwe = Object.fromEntries(listeDe(P?.equipes).map(x => [x.t, x.ph]));
  SQ.fo = Object.fromEntries(Object.entries(F?.joueurs || {}).map(([id, x]) => [id, { eq: x.eq, ph: x.ph }]));
  SQ.ph = Object.fromEntries(listeDe(Ph?.joueurs).map(x => [String(x.id), { eq: x.eq, ph: x.ph }]));
  SQ.gc = Object.fromEntries(listeDe(G?.gardiens).map(x => [String(x.id), { eq: x.eq, ph: x.ph }]));
}
// Les équipes en position de séries ce matin (nos chances de séries de 50 % et plus) : pour le split « contre des
// équipes de séries »
const enSeries = (t) => ((D?.coupe?.equipes || []).find(e => e.t === t)?.p_series ?? 0) >= 0.5;
// Les matchs retenus d'une équipe : la période, puis le split -> Set d'indices dans d.m
// Joueurs comparés, « les N derniers matchs » : les N derniers matchs DE CE JOUEUR (ses matchs joués ; un gardien :
// ses départs), pas ceux de son équipe (Mitch, 12 déc. 2026 : « cole hutson last 10 games », c'est les siens).
// Les autres périodes (saison, dates) : les matchs de l'équipe sur la période, comme avant.
function sqSelJ(d, id){
  const k = { "5": 5, "10": 10, "20": 20 }[SQ.per], M = d?.m || [];
  if (!k) return sqSel(d);
  const j = d?.j?.[id], ix = j ? (j[3] || []).map(g => g[0]) : M.map((m, i) => String(m[11]) === String(id) ? i : -1).filter(i => i >= 0);
  return new Set(ix.sort((a, b) => a - b).slice(-k));
}
function sqSel(d){
  const M = d?.m || [], n = M.length, S_ = new Set();
  if (!n) return S_;
  let a = 0, b = n - 1;
  const k = { "5": 5, "10": 10, "20": 20 }[SQ.per];
  if (k) a = Math.max(0, n - k);
  for (let i = a; i <= b; i++){
    const m = M[i];
    if ((SQ.per === "dates" || SQ.per === "ruban") && ((SQ.d0 && m[1] < SQ.d0) || (SQ.d1 && m[1] > SQ.d1))) continue;
    const sp = SQ.sp;
    if (sp === "dom" && !m[3]) continue;
    if (sp === "ext" && m[3]) continue;
    if (sp === "series" && !enSeries(m[2])) continue;
    if (sp === "hors" && enSeries(m[2])) continue;
    if (sp === "b2b" && !(i > 0 && M[i - 1][1] === jPlus(m[1], -1))) continue;
    if (sp.startsWith("adv:") && m[2] !== sp.slice(4)) continue;
    if (sp.startsWith("gard:") && m[11] !== sp.slice(5)) continue;
    S_.add(i);
  }
  return S_;
}
// Les totaux d'une équipe sur des matchs choisis (+ sa moyenne de la saison, pour les flèches)
function sqTot(t, d, sel){
  const M = d?.m || [], nm = M.length, eph = SQ.pwe?.[t];
  const z = () => ({ n: 0, v: 0, d: 0, p: 0, bp: 0, bc: 0, tp: 0, tc: 0, xp: 0, xc: 0, nx: 0, ppg: 0, ppo: 0, pkg: 0, pko: 0, nu: 0 });
  const add = (o, m) => { o.n++; o[m[6] === "V" ? "v" : m[6] === "P" ? "p" : "d"]++; o.bp += m[4]; o.bc += m[5]; o.tp += m[7]; o.tc += m[8];
    if (m[9] != null && m[10] != null){ o.xp += m[9]; o.xc += m[10]; o.nx++; }
    if (m[12] != null){ o.ppg += m[12]; o.ppo += m[13]; o.pkg += m[14]; o.pko += m[15]; o.nu++; } };
  const o = z(), s = z();
  M.forEach((m, i) => { add(s, m); if (sel.has(i)) add(o, m); });
  const idx = [...sel].sort((a, b) => a - b), i0 = idx[0], i1 = idx[idx.length - 1];
  o.dav = i0 > 0 ? phApres(eph, nm - i0) : null; o.dap = i1 != null ? phApres(eph, nm - 1 - i1) : null;
  o.dd = o.dav != null && o.dap != null ? o.dap - o.dav : null;
  o.d0 = M[i0]?.[1]; o.d1 = M[i1]?.[1]; o.apres = M[i1 + 1]?.[1] || D?.date;
  o.pts = 2 * o.v + o.p; o.ptsp = o.n ? o.pts / (2 * o.n) : null;
  o.tirsp = o.tp ? o.bp / o.tp : null; o.arr = o.tc ? 1 - o.bc / o.tc : null; o.xpc = o.nx ? o.xp / (o.xp + o.xc) : null;
  o.anp = o.ppo ? o.ppg / o.ppo : null; o.dnp = o.pko ? 1 - o.pkg / o.pko : null;
  s.tirsp = s.tp ? s.bp / s.tp : null; s.arr = s.tc ? 1 - s.bc / s.tc : null; s.anp = s.ppo ? s.ppg / s.ppo : null; s.dnp = s.pko ? 1 - s.pkg / s.pko : null;
  o.saison = s;
  return o;
}
// Les joueurs d'une équipe sur des matchs choisis (patineurs et gardiens), avec nos stats PB avant / après
function sqJoueurs(t, d, sel, seulement){
  const out = [];
  if (!d) return out;
  const M = d.m;
  for (const [id, [n, pos, no, G]] of Object.entries(d.j || {})){
    if (seulement && !seulement.includes(id)) continue;
    const r = { id, n, pos, no, eq: t, pj: 0, b: 0, a: 0, tirs: 0, toi: 0, mee: 0, pim: 0, bloq: 0, bpp: 0, ixg: 0, spj: 0, spts: 0, sb: 0, stirs: 0, sixg: 0, stoi: 0, pg: [] };
    const ks = [];
    G.forEach((g, k) => {
      r.spj++; r.spts += g[1] + g[2]; r.sb += g[1]; r.stirs += g[3]; r.sixg += g[9] || 0; r.stoi += g[4] || 0;
      if (!sel.has(g[0])) return;
      ks.push(k); r.pj++; r.b += g[1]; r.a += g[2]; r.tirs += g[3]; r.toi += g[4]; r.mee += g[5]; r.pim += g[6]; r.bloq += g[7]; r.bpp += g[8]; r.ixg += g[9] || 0;
      r.pg.push([g[0], g[1] + g[2], g[9] || 0]);
    });
    if (!r.pj) continue;
    r.pts = r.b + r.a; r.ppj = r.pts / r.pj; r.sppj = r.spj ? r.spts / r.spj : null; r.toipj = r.toi / r.pj; r.stoipj = r.spj ? r.stoi / r.spj : null;
    r.tirsp = r.tirs ? r.b / r.tirs : null; r.ecart = r.sppj != null ? r.ppj - r.sppj : null;
    const k0 = ks[0], k1 = ks[ks.length - 1], nG = G.length;
    const lit = (src, a, b2) => { const x = src?.[id]; if (!x || x.eq !== t) return; r[a] = k0 > 0 ? phApres(x.ph, nG - k0) : null; r[b2] = phApres(x.ph, nG - 1 - k1); };
    lit(SQ.pw, "dav", "dap"); lit(SQ.fo, "hav", "hap"); lit(SQ.ph, "iav", "iap");
    for (const k of ["d", "h", "i"]) r["d" + k] = r[k + "av"] != null && r[k + "ap"] != null ? r[k + "ap"] - r[k + "av"] : null;
    sqParJour(r, id, "j", M, ks.length ? G[ks[0]][0] : null, ks.length ? G[ks[ks.length - 1]][0] : null);
    out.push(r);
  }
  // Les gardiens : leurs départs (buts et tirs de l'équipe adverse ; buts sauvés = PBxG contre - buts accordés)
  for (const [id, [n, no]] of Object.entries(d.g || {})){
    if (seulement && !seulement.includes(id)) continue;
    const r = { id, n, pos: "G", no, eq: t, pj: 0, v: 0, bc: 0, tc: 0, xc: 0, nx: 0 };
    const deps = M.map((m, i) => [m, i]).filter(([m]) => m[11] === id), ks = [];
    deps.forEach(([m, i], k) => { if (!sel.has(i)) return; ks.push(k); r.pj++; r.v += m[6] === "V" ? 1 : 0; r.bc += m[5]; r.tc += m[8]; if (m[10] != null){ r.xc += m[10]; r.nx++; } });
    if (!r.pj) continue;
    r.sv = r.tc ? 1 - r.bc / r.tc : null; r.mba = r.bc / r.pj; r.gsax = r.nx ? r.xc - r.bc : null;
    const x = SQ.gc?.[id], k0 = ks[0], k1 = ks[ks.length - 1], nG = deps.length;
    if (x && x.eq === t){ r.gav = k0 > 0 ? phApres(x.ph, nG - k0) : null; r.gap = phApres(x.ph, nG - 1 - k1); r.dg = r.gav != null && r.gap != null ? r.gap - r.gav : null; }
    // PB Heat % et PB Dominance Rating des gardiens (un point par match joué)
    const lg = (src, a, b2, dk) => { const y = src?.[id]; if (!y || y.eq !== t || !ks.length) return; r[a] = k0 > 0 ? phApres(y.ph, nG - k0) : null; r[b2] = phApres(y.ph, nG - 1 - k1); r[dk] = r[a] != null && r[b2] != null ? r[b2] - r[a] : null; };
    lg(SQ.fo, "hav", "hap", "dh"); lg(SQ.pw, "dav", "dap", "dd");
    sqParJour(r, id, "g", M, ks.length ? deps[ks[0]][1] : null, ks.length ? deps[ks[ks.length - 1]][1] : null);
    out.push(r);
  }
  return out;
}
// Les lignes du tableau selon la vue
function sqLignes(){
  if (SQ.mode === "ligue"){
    return Object.keys(SQ.idx?.equipes || {}).map(t => { const d = SQ.T[t]; if (!d) return null; const o = sqTot(t, d, sqSel(d));
      return o.n ? { ...o, nm: o.n, id: t, n: nomEq(t), eq: t, pos: "" } : null; }).filter(Boolean);
  }
  if (SQ.mode === "eqs"){
    return SQ.eqs.map(t => { const d = SQ.T[t]; if (!d) return null; const o = sqTot(t, d, sqSel(d)); return o.n ? { ...o, nm: o.n, id: t, n: nomEq(t), eq: t, pos: "" } : null; }).filter(Boolean);
  }
  if (SQ.mode === "j"){
    return SQ.ids.flatMap(id => { const t = SQ.pw?.[id]?.eq || SQ.fo?.[id]?.eq || SQ.jeq?.[id]; const d = SQ.T[t]; return d ? sqJoueurs(t, d, sqSelJ(d, id), [id]) : []; });
  }
  const d = SQ.T[SQ.eq]; return d ? sqJoueurs(SQ.eq, d, sqSel(d)) : [];
}

// ---- L'affichage : les menus, le ruban, les tuiles, la courbe, le rapport ---------------------------------------
const fl = (v, s, mieux = 1) => v == null || s == null || !isFinite(v) || !isFinite(s) || Math.abs(v - s) < 1e-9 ? "" : ((v - s) * mieux > 0 ? ' <i class="bon">▲</i>' : ' <i class="mauv">▼</i>');
function sqTuiles(o){
  const s = o.saison, pm = (a, b) => b ? a / b : null;
  const T = [
    [`${o.v}-${o.d}-${o.p}`, L("fiche", "record"), `${pct(o.ptsp, 0)} ${L("des points", "of points")}`],
    [`${o.bp}-${o.bc}`, L("buts", "goals"), `${nF(pm(o.bp, o.n), 1)}${fl(pm(o.bp, o.n), pm(s.bp, s.n))} · ${nF(pm(o.bc, o.n), 1)}${fl(pm(o.bc, o.n), pm(s.bc, s.n), -1)} ${L("/ match", "/ game")}`],
    [`${o.tp}-${o.tc}`, L("tirs", "shots"), `${nF(pm(o.tp, o.n), 1)}${fl(pm(o.tp, o.n), pm(s.tp, s.n))} · ${nF(pm(o.tc, o.n), 1)}${fl(pm(o.tc, o.n), pm(s.tc, s.n), -1)} ${L("/ match", "/ game")}`],
    [o.nx ? `${nF(o.xp, 1)}-${nF(o.xc, 1)}` : "–", "PBxG", o.nx ? `${pct(o.xpc, 0)}${fl(o.xpc, s.nx ? s.xp / (s.xp + s.xc) : null)} ${L("du PBxG", "of PBxG")}` : ""],
    [pct(o.tirsp), L("% de tirs", "shooting %"), `${L("saison", "season")} ${pct(s.tirsp)}${fl(o.tirsp, s.tirsp)}`],
    [o.arr == null ? "–" : sv3(o.arr), L("% d'arrêts", "save %"), `${L("saison", "season")} ${s.arr == null ? "–" : sv3(s.arr)}${fl(o.arr, s.arr)}`],
    [o.ppo ? `${o.ppg}/${o.ppo}` : "–", L("avantage num.", "power play"), o.ppo ? `${pct(o.anp, 0)} · ${L("saison", "season")} ${pct(s.anp, 0)}${fl(o.anp, s.anp)}` : ""],
    [o.pko ? `${o.pko - o.pkg}/${o.pko}` : "–", L("désavantage num.", "penalty kill"), o.pko ? `${pct(o.dnp, 0)} · ${L("saison", "season")} ${pct(s.dnp, 0)}${fl(o.dnp, s.dnp)}` : ""],
    [o.dap != null ? `${o.dav != null ? o.dav + "→" : ""}${o.dap} %` : "–", "PB Dominance", o.dd != null ? `${sg(o.dd)} ${L("pendant la séquence", "over the stretch")}` : ""]];
  return `<div class="rb-t">${T.map(([v, l, s_]) => `<div><b>${v}</b><span>${l}</span>${s_ ? `<small>${s_}</small>` : ""}</div>`).join("")}</div>`;
}
// La comparaison de 2 équipes sur les mêmes matchs choisis : une colonne chacune
function sqDuel(a, oa, b, ob){
  const L_ = [[L("Fiche", "Record"), (o) => `${o.v}-${o.d}-${o.p}`, (o) => o.ptsp], [L("Buts pour / match", "Goals for / game"), (o) => nF(o.bp / o.n, 2), (o) => o.bp / o.n],
    [L("Buts contre / match", "Goals against / game"), (o) => nF(o.bc / o.n, 2), (o) => -o.bc / o.n], [L("Tirs pour / match", "Shots for / game"), (o) => nF(o.tp / o.n, 1), (o) => o.tp / o.n],
    [L("% du PBxG", "PBxG share"), (o) => pct(o.xpc), (o) => o.xpc], [L("% de tirs", "Shooting %"), (o) => pct(o.tirsp), (o) => o.tirsp], [L("% d'arrêts", "Save %"), (o) => o.arr == null ? "–" : sv3(o.arr), (o) => o.arr],
    [L("Avantage num.", "Power play"), (o) => pct(o.anp, 0), (o) => o.anp], [L("Désavantage num.", "Penalty kill"), (o) => pct(o.dnp, 0), (o) => o.dnp], ["PB Dominance", (o) => o.dap == null ? "–" : o.dap + (EN ? "%" : " %"), (o) => o.dap]];
  const c = (v1, v2) => v1 == null || v2 == null || v1 === v2 ? ["", ""] : v1 > v2 ? ["bon", ""] : ["", "bon"];
  return `<div class="cl-tab"><table><thead><tr><th></th><th>${a}</th><th>${b}</th></tr></thead><tbody>${L_.map(([nom, f, v]) => { const k = c(v(oa), v(ob));
    return `<tr><td>${nom}</td><td class="${k[0]}">${f(oa)}</td><td class="${k[1]}">${f(ob)}</td></tr>`; }).join("")}</tbody></table></div>`;
}
// La courbe qui parle (Mitch, 5 déc. 2026 : « personne va comprendre ça... fais-le parler plus que ça »).
// Deux étages : en haut, chaque match en papillon (buts pour vers le haut, contre vers le bas, le trait = le PBxG),
// avec les matchs qui disent quelque chose déjà annotés ; en bas, le fil cumulatif réel vs PBxG, qui montre d'un coup
// d'œil si la séquence vient du jeu ou de la finition/des gardiens. Une phrase au-dessus résume avant même de lire le dessin.
// Les échanges qui touchent l'équipe (ou le joueur) pendant la séquence : avant quel match ils tombent (k), pour la ligne pointillée
function sqTrxK(dates, eq, jid){
  return (SQ.trx || []).filter(x => x.d > dates[0] && x.d <= dates[dates.length - 1]
      && (jid ? Object.values(x.recoit || {}).flat().some(p => String(p.id || "") === String(jid)) || (SQ.noms?.[jid] && JSON.stringify(x.desc || "").includes(SQ.noms[jid])) : (x.eqs || []).includes(eq)))
    .map(x => { const r = (x.recoit?.[eq] || [])[0]?.n || (String(x.desc?.[eq] || "").match(/Acquired (?:[A-Z]{1,2} )?[A-Z][\w'.-]+ ([A-Z][\w'.-]+)/) || [])[1] || "";
      return { k: dates.findIndex(j => j >= x.d), x, qui: jid ? "" : String(r).split(" ").slice(-1)[0] }; }).filter(o => o.k > 0).slice(0, 3);
}
// Le fil cumulatif commun aux deux versions : réel (plein) vs PBxG (pointillé), l'écart rempli vert/rouge
function sqFil(reel, att, X, y0, h, lab){ // X(k) doit laisser ~60 px à droite pour les étiquettes
  const cr = [], ca = []; reel.reduce((s, v, k) => (cr[k] = s + v), 0); att.reduce((s, v, k) => (ca[k] = s + v), 0);
  const lo = Math.min(0, ...cr, ...ca), hi = Math.max(1, ...cr, ...ca), Y = (v) => y0 + (1 - (v - lo) / (hi - lo || 1)) * h;
  const f = (v) => v.toFixed(1);
  // L'écart, segment par segment : vert quand le réel passe au-dessus du PBxG, rouge en dessous
  const zones = cr.slice(1).map((_, j) => { const k = j + 1, s = (cr[k] - ca[k]) + (cr[j] - ca[j]);
    return `<path d="M${f(X(j))},${f(Y(cr[j]))}L${f(X(k))},${f(Y(cr[k]))}L${f(X(k))},${f(Y(ca[k]))}L${f(X(j))},${f(Y(ca[j]))}Z" fill="${s >= 0 ? "var(--good)" : "var(--bad)"}" opacity=".2"/>`; }).join("");
  const ln = (c) => c.map((v, k) => `${k ? "L" : "M"}${f(X(k))},${f(Y(v))}`).join(""), n = cr.length - 1;
  const zero = lo < 0 ? `<line x1="${f(X(0))}" x2="${f(X(n))}" y1="${f(Y(0))}" y2="${f(Y(0))}" stroke="currentColor" opacity=".25"/>` : "";
  // Les deux valeurs finales au bout des lignes, écartées si elles se chevauchent
  let yr = Y(cr[n]), ya = Y(ca[n]); if (Math.abs(yr - ya) < 11){ const m = (yr + ya) / 2, s = yr <= ya ? -1 : 1; yr = m + s * 5.5; ya = m - s * 5.5; }
  return `${zones}${zero}<path d="${ln(ca)}" fill="none" stroke="var(--ice)" stroke-width="2" stroke-dasharray="4 3"/>
    <path d="${ln(cr)}" fill="none" stroke="currentColor" stroke-width="2.4"/><circle cx="${f(X(n))}" cy="${f(Y(cr[n]))}" r="3" fill="currentColor"/>
    <text x="${f(X(n) + 7)}" y="${f(yr + 3.5)}" font-size="10" font-weight="800" fill="currentColor">${lab[0](cr[n])}</text>
    <text x="${f(X(n) + 7)}" y="${f(ya + 3.5)}" font-size="10" font-weight="700" fill="var(--ice)">${lab[1](ca[n])}</text>`;
}
function sqCourbe(d, sel, jr){
  const M = d.m, I = [...sel].sort((a, b) => a - b); if (I.length < 2) return "";
  const W = 360, g0 = jr ? 26 : 32, d0 = 10, f = (v) => v.toFixed(1), sg = (v, k = 1) => (v > 0 ? "+" : v < 0 ? "−" : "") + nF(Math.abs(v), k);
  const cadre = (H, aria, corps) => `<svg viewBox="0 0 ${W} ${H}" class="rb-svg" role="img" aria-label="${aria}" font-family="var(--f-body)">${corps}</svg>`;
  const titre = (y, t) => `<text x="${g0 - 16}" y="${y}" font-size="10.5" font-weight="800" fill="currentColor" letter-spacing=".04em">${t}</text>`;
  const trait = (k, X, y1, y2) => `<line x1="${f(X(k) - (X(1) - X(0)) / 2)}" x2="${f(X(k) - (X(1) - X(0)) / 2)}" y1="${y1}" y2="${y2}" stroke="#E9A20F" stroke-width="1.6" stroke-dasharray="3 3"/>`;
  if (jr){
    const G = (d.j[jr]?.[3] || []).filter(g => sel.has(g[0])); if (G.length < 2) return "";
    const n = G.length, cw = (W - g0 - d0) / n, X = (k) => g0 + cw * (k + .5), bw = Math.min(16, cw * .66);
    const pts = G.map(g => g[1] + g[2]), B = G.reduce((s, g) => s + g[1], 0), A = G.reduce((s, g) => s + g[2], 0), XG = G.reduce((s, g) => s + (g[9] || 0), 0);
    const mx = Math.max(2, ...pts, ...G.map(g => g[9] || 0)), yT = 44, hT = 112, Y = (v) => yT + (1 - v / mx) * hT, yB = yT + hT;
    // La plus longue série de matchs avec un point, et la plus longue disette (3 matchs et plus) : les deux bandes de fond
    const serie = (ok) => { let b = [0, -1], c = -1; pts.forEach((p, k) => { if (ok(p)){ if (c < 0) c = k; if (k - c > b[1] - b[0]) b = [c, k]; } else c = -1; }); return b; };
    const sP = serie(p => p > 0), sZ = serie(p => p === 0), lP = sP[1] - sP[0] + 1, lZ = sZ[1] - sZ[0] + 1;
    const bande = (s, c, t, haut) => `<rect x="${f(X(s[0]) - cw / 2)}" y="${yT - 30}" width="${f(cw * (s[1] - s[0] + 1))}" height="${hT + 30}" fill="${c}" opacity=".1" rx="4"/>
      <text x="${f(Math.min(W - d0 - 50, Math.max(g0 + 50, (X(s[0]) + X(s[1])) / 2)))}" y="${yT - 18}" text-anchor="middle" font-size="9" font-weight="800" fill="${c}">${t}</text>`;
    const meil = pts.indexOf(Math.max(...pts)), trx = sqTrxK(G.map(g => M[g[0]][1]), null, jr);
    const yL = yB + 4, yI = yL + (n <= 16 ? 36 : 28), hI = 34, yF = yI + hI + 34, hF = 72, H = yF + hF + 12;
    // Le temps de glace, match par match (Mitch, 5 déc. 2026 : « temps de glace des joueurs aussi »), avec sa moyenne de la saison en pointillé
    const tg = G.map(g => g[4] || 0), tgS = (d.j[jr][3] || []).filter(g => g[4]), tgM = tgS.length ? tgS.reduce((s, g) => s + g[4], 0) / tgS.length : null;
    const tgO = sqAilleurs(jr, SQ.eq)[0], tgR = tgO ? tgO.toi : tgM;
    const tgX = Math.max(1, ...tg, tgR || 0) * 1.08, YI = (v) => yI + hI - v / tgX * hI, tgP = tg.reduce((s, v) => s + v, 0) / n;
    const corps = `${lP >= 3 ? bande(sP, "var(--good)", L(`${lP} matchs de suite avec un point`, `${lP}-game point streak`)) : ""}
      ${lZ >= 3 ? bande(sZ, "var(--bad)", L(`${lZ} matchs sans point`, `${lZ} games without a point`)) : ""}
      <line x1="${g0 - 4}" x2="${W - d0}" y1="${yB}" y2="${yB}" stroke="currentColor" opacity=".35"/>
      ${G.map((g, k) => { const yb = Y(g[1]), ya = Y(g[1] + g[2]), yx = Y(g[9] || 0), x = X(k);
        return `${g[1] ? `<rect x="${f(x - bw / 2)}" y="${f(yb)}" width="${f(bw)}" height="${f(yB - yb)}" fill="var(--or,#FFB81C)" rx="1.5"/>` : ""}
          ${g[2] ? `<rect x="${f(x - bw / 2)}" y="${f(ya)}" width="${f(bw)}" height="${f(yb - ya - (g[1] ? 1 : 0))}" fill="#FFDB8A" rx="1.5"/>` : ""}
          <line x1="${f(x - bw / 2 - 2)}" x2="${f(x + bw / 2 + 2)}" y1="${f(yx)}" y2="${f(yx)}" stroke="var(--ice)" stroke-width="2.4" stroke-linecap="round"/>
          ${n <= 16 ? `<text x="${f(x)}" y="${yL + 10}" text-anchor="middle" font-size="${n <= 10 ? 9 : 7.5}" fill="currentColor" opacity=".7">${M[g[0]][2]}</text>` : ""}`; }).join("")}
      ${pts[meil] >= 2 ? `<text x="${f(X(meil))}" y="${f(Y(pts[meil]) - 4)}" text-anchor="middle" font-size="9.5" font-weight="800" fill="currentColor">${pts[meil]} pts</text>` : ""}
      ${trx.map(o => `${trait(o.k, X, yT - 30, yB)}<text x="${f(X(o.k) - cw / 2 + 3)}" y="${yT - 20}" font-size="8.5" font-weight="800" fill="#D98E04">${L("échangé", "traded")}</text>`).join("")}
      ${n > 16 ? `<text x="${g0}" y="${yL + 10}" font-size="9" fill="currentColor" opacity=".6">${dCourt(M[G[0][0]][1])}</text><text x="${W - d0}" y="${yL + 10}" text-anchor="end" font-size="9" fill="currentColor" opacity=".6">${dCourt(M[G[n - 1][0]][1])}</text>` : ""}
      ${titre(yI - 8, L("TEMPS DE GLACE", "ICE TIME"))}
      <text x="${W - d0}" y="${yI - 8}" text-anchor="end" font-size="9.5" font-weight="700" fill="currentColor" opacity=".75">${sqMin(tgP)}${tgO ? ` ${L("par match · avec", "per game · with")} ${tgO.eq} ${sqMin(tgO.toi)}` : tgM ? ` ${L("par match · saison", "per game · season")} ${sqMin(tgM)}` : ""}</text>
      ${tg.map((v, k) => `<rect x="${f(X(k) - bw / 2)}" y="${f(YI(v))}" width="${f(bw)}" height="${f(yI + hI - YI(v))}" fill="var(--ice)" opacity="${tgR && v >= tgR ? .85 : .45}" rx="1.5"/>
        ${n <= 12 && v ? `<text x="${f(X(k))}" y="${f(YI(v) - 2.5)}" text-anchor="middle" font-size="8" font-weight="700" fill="currentColor" opacity=".8">${Math.round(v)}</text>` : ""}`).join("")}
      ${tgR ? `<line x1="${g0 - 4}" x2="${W - d0}" y1="${f(YI(tgR))}" y2="${f(YI(tgR))}" stroke="${tgO ? "#D98E04" : "currentColor"}" stroke-dasharray="3 3" opacity="${tgO ? .9 : .5}"/>` : ""}
      <line x1="${g0 - 4}" x2="${W - d0}" y1="${yI + hI}" y2="${yI + hI}" stroke="currentColor" opacity=".3"/>
      ${titre(yF - 10, L("SES BUTS CUMULÉS vs SON PBxG CUMULÉ", "HIS GOALS vs HIS PBxG, RUNNING TOTAL"))}
      ${sqFil(G.map(g => g[1]), G.map(g => g[9] || 0), (k) => g0 + k * (W - g0 - d0 - 62) / (n - 1), yF, hF, [(v) => `${v} ${L(v > 1 ? "buts" : "but", v === 1 ? "goal" : "goals")}`, (v) => `${nF(v, 1)} PBxG`])}`;
    const ec = B - XG, nP = pts.reduce((s, p) => s + p, 0), tête = `${nP} ${nP > 1 ? L("points en", "points in") : L("point en", nP ? "point in" : "points in")} ${n} ${L("matchs", "games")} (${B} ${L("B", "G")}, ${A} ${L("A", "A")})`, nB = `${B} ${L(B > 1 ? "buts" : "but", B === 1 ? "goal" : "goals")}`;
    const sous = Math.abs(ec) < 1.5 ? L(`${nB} sur ${nF(XG, 1)} PBxG : il marque à peu près ce que ses chances valent.`, `${nB} on ${nF(XG, 1)} PBxG: he's scoring about what his chances are worth.`)
      : ec > 0 ? L(`${nB} sur ${nF(XG, 1)} PBxG : ${sg(ec)} au-dessus de ses chances, il est en feu devant le filet.`, `${nB} on ${nF(XG, 1)} PBxG: ${sg(ec)} above his chances, he's on fire around the net.`)
      : L(`${nB} sur ${nF(XG, 1)} PBxG : ${sg(ec)} sous ses chances, les rondelles finissent par rentrer quand les chances sont là.`, `${nB} on ${nF(XG, 1)} PBxG: ${sg(ec)} under his chances, pucks tend to go in when the chances are there.`);
    return `<div class="rb-cv"><p class="rb-ct"><b>${tête}</b>${sous}</p>
      ${cadre(H, L("Ses points et son PBxG, match par match", "His points and PBxG, game by game"), corps)}
      <p class="rb-cl"><i style="--c:var(--or,#FFB81C)"></i>${L("buts", "goals")} <i style="--c:#FFDB8A"></i>${L("passes", "assists")} <i class="t" style="--c:var(--ice)"></i>${L("PBxG du match (buts que ses chances valaient)", "game PBxG (goals his chances were worth)")}<br><i style="--c:var(--ice)"></i>${tgO ? L(`minutes jouées (foncé = plus que sa moyenne avec ${tgO.eq}, en pointillé orange)`, `minutes played (dark = above his ${tgO.eq} average, orange dashed line)`) : L("minutes jouées (foncé = plus que sa moyenne de la saison, en pointillé)", "minutes played (dark = above his season average, dashed)")}</p></div>`;
  }
  // L'équipe : papillon par match
  const n = I.length, cw = (W - g0 - d0) / n, X = (k) => g0 + cw * (k + .5), bw = Math.min(16, cw * .62), m = I.map(i => M[i]);
  const mx = Math.max(4, ...m.map(r => Math.max(r[4], r[5], r[9] || 0, r[10] || 0))), yT = 34, hD = 70, y0 = yT + hD, Yh = (v) => y0 - v / mx * hD, Yb = (v) => y0 + v / mx * hD;
  const yL = y0 + hD + 6, yF = yL + (n <= 16 ? 72 : 50), hF = 72, H = yF + hF + 12;
  const coul = { V: "var(--good)", D: "var(--bad)", P: "var(--muted)" };
  // Les matchs où le résultat contredit le jeu : gagnés en se faisant dominer, perdus en dominant
  const vol = m.map(r => r[6] === "V" && (r[10] || 0) - (r[9] || 0) >= .5), mal = m.map(r => r[6] !== "V" && (r[9] || 0) - (r[10] || 0) >= .5);
  const ec = m.map(r => r[4] - r[5]), kB = ec.indexOf(Math.max(...ec)), kP = ec.indexOf(Math.min(...ec));
  const etoile = (x, y) => `<path d="M${f(x)},${f(y - 4.5)}l1.3,2.8 3.1,.3 -2.3,2.1 .7,3 -2.8,-1.6 -2.8,1.6 .7,-3 -2.3,-2.1 3.1,-.3z" fill="var(--or,#FFB81C)"/>`;
  const losange = (x, y) => `<path d="M${f(x)},${f(y - 4)}l4,4 -4,4 -4,-4z" fill="none" stroke="var(--ice)" stroke-width="1.8"/>`;
  const trx = sqTrxK(m.map(r => r[1]), SQ.eq, null);
  const bulle = (k, haut) => { const r = m[k], x = Math.min(W - d0 - (haut ? 30 : 62), Math.max(g0 + (haut ? 30 : 62), X(k))), y = haut ? Math.max(yT - 6, Yh(Math.max(r[4], r[9] || 0)) - 13) : yL + 22;
    return `<text x="${f(x)}" y="${f(y)}" text-anchor="middle" font-size="9" font-weight="800" fill="${haut ? "var(--good)" : "var(--bad)"}">${r[4]}-${r[5]} ${r[3] ? L("vs", "vs") : "@"} ${r[2]}</text>`; };
  const rot = (y, c, t) => `<text x="12" y="${y}" transform="rotate(-90 12 ${y})" text-anchor="middle" font-size="8.5" font-weight="800" fill="${c}" letter-spacing=".05em">${t}</text>`;
  const corps = `${rot(y0 - hD / 2, "var(--good)", L("POUR ▲", "FOR ▲"))}${rot(y0 + hD / 2, "var(--bad)", L("▼ CONTRE", "▼ AGAINST"))}
    ${m.map((r, k) => { const x = X(k);
      return `<rect x="${f(x - cw / 2 + .5)}" y="${yT + 4}" width="${f(cw - 1)}" height="${2 * hD - 8}" fill="${coul[r[6]] || "var(--muted)"}" opacity=".07" rx="3"/>
        ${r[4] ? `<rect x="${f(x - bw / 2)}" y="${f(Yh(r[4]))}" width="${f(bw)}" height="${f(y0 - Yh(r[4]) - 1)}" fill="var(--good)" rx="1.5"/>` : ""}
        ${r[5] ? `<rect x="${f(x - bw / 2)}" y="${y0 + 1}" width="${f(bw)}" height="${f(Yb(r[5]) - y0 - 1)}" fill="var(--bad)" rx="1.5"/>` : ""}
        <line x1="${f(x - bw / 2 - 2)}" x2="${f(x + bw / 2 + 2)}" y1="${f(Yh(r[9] || 0))}" y2="${f(Yh(r[9] || 0))}" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>
        <line x1="${f(x - bw / 2 - 2)}" x2="${f(x + bw / 2 + 2)}" y1="${f(Yb(r[10] || 0))}" y2="${f(Yb(r[10] || 0))}" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>
        ${vol[k] ? etoile(x, Yh(Math.max(r[4], r[9] || 0)) - 5) : ""}${mal[k] ? losange(x, Yb(Math.max(r[5], r[10] || 0)) + 5) : ""}
        ${n <= 16 ? `<circle cx="${f(x)}" cy="${yL + 7}" r="${n <= 10 ? 7 : 5.5}" fill="${coul[r[6]] || "var(--muted)"}"/>
          <text x="${f(x)}" y="${yL + 10}" text-anchor="middle" font-size="${n <= 10 ? 8.5 : 7}" font-weight="800" fill="#fff">${r[6] === "V" ? L("V", "W") : r[6] === "D" ? L("D", "L") : L("P", "OT")}</text>
          <text x="${f(x)}" y="${yL + 26}" text-anchor="middle" font-size="${n <= 10 ? 8.5 : 7}" fill="currentColor" opacity=".7">${r[3] ? "" : "@"}${r[2]}</text>
          <text x="${f(x)}" y="${yL + 38}" text-anchor="middle" font-size="${n <= 10 ? 9 : 7.5}" font-weight="${k === kB || k === kP ? 900 : 700}" fill="${k === kB && ec[k] >= 2 ? "var(--good)" : k === kP && ec[k] <= -2 ? "var(--bad)" : "currentColor"}">${r[4]}-${r[5]}</text>` : `<rect x="${f(x - cw / 2 + .5)}" y="${yL + 3}" width="${f(cw - 1)}" height="6" fill="${coul[r[6]] || "var(--muted)"}" rx="1"/>`}`; }).join("")}
    <line x1="${g0 - 4}" x2="${W - d0}" y1="${y0}" y2="${y0}" stroke="currentColor" opacity=".45"/>
    ${n > 16 ? (ec[kB] >= 2 ? bulle(kB, true) : "") + (ec[kP] <= -2 && kP !== kB ? bulle(kP, false) : "") : ""}
    ${trx.map(o => `${trait(o.k, X, yT - 12, yL)}<text x="${f(Math.min(W - d0 - 60, X(o.k) - cw / 2 + 3))}" y="${yT - 4}" font-size="8.5" font-weight="800" fill="#D98E04">${L("échange", "trade")}${o.qui ? " · " + ech(o.qui) : ""}</text>`).join("")}
    ${n > 16 ? `<text x="${g0}" y="${yL + 22}" font-size="9" fill="currentColor" opacity=".6">${dCourt(m[0][1])}</text><text x="${W - d0}" y="${yL + 22}" text-anchor="end" font-size="9" fill="currentColor" opacity=".6">${dCourt(m[n - 1][1])}</text>` : ""}
    ${titre(yF - 10, L("DIFFÉRENTIEL CUMULÉ : RÉEL vs PBxG", "RUNNING DIFFERENTIAL: ACTUAL vs PBxG"))}
    ${sqFil(ec, m.map(r => (r[9] || 0) - (r[10] || 0)), (k) => g0 + k * (W - g0 - d0 - 62) / (n - 1), yF, hF, [(v) => `${sg(v, 0)} ${L("réel", "actual")}`, (v) => `${sg(v)} PBxG`])}`;
  // La phrase qui résume : le jeu (PBxG), la finition (buts vs PBxG pour) et les gardiens (PBxG contre vs buts contre)
  const S = (j) => m.reduce((s, r) => s + (r[j] || 0), 0), bp = S(4), bc = S(5), xp = S(9), xc = S(10), fin = bp - xp, gar = xc - bc;
  const v = m.filter(r => r[6] === "V").length, dd = m.filter(r => r[6] === "D").length, p = n - v - dd, nv = vol.filter(Boolean).length, nm = mal.filter(Boolean).length;
  const jeu = xp - xc >= 1 ? L(`Ils ont mené le jeu (PBxG ${nF(xp, 1)} à ${nF(xc, 1)})`, `They drove play (PBxG ${nF(xp, 1)} to ${nF(xc, 1)})`)
    : xc - xp >= 1 ? L(`Ils se sont fait dominer (PBxG ${nF(xp, 1)} à ${nF(xc, 1)})`, `They got outplayed (PBxG ${nF(xp, 1)} to ${nF(xc, 1)})`)
    : L(`Le jeu était égal (PBxG ${nF(xp, 1)} à ${nF(xc, 1)})`, `Play was even (PBxG ${nF(xp, 1)} to ${nF(xc, 1)})`);
  const bouts = [Math.abs(fin) >= 2 ? (fin > 0 ? L(`l'attaque a marqué ${sg(fin)} de plus que ses chances`, `the offence scored ${sg(fin)} over its chances`) : L(`l'attaque a raté ${nF(-fin, 1)} buts sur ses chances`, `the offence left ${nF(-fin, 1)} goals on the table`)) : "",
    Math.abs(gar) >= 2 ? (gar > 0 ? L(`les gardiens ont sauvé ${nF(gar, 1)} buts de plus que prévu`, `the goalies saved ${nF(gar, 1)} goals above expected`) : L(`les gardiens en ont laissé passer ${nF(-gar, 1)} de trop`, `the goalies let in ${nF(-gar, 1)} too many`)) : ""].filter(Boolean);
  const sous = `${jeu}${bouts.length ? `${L(" ; ", "; ")}${bouts.join(L(" et ", " and "))}` : L(", et les résultats ont suivi le jeu", ", and results followed play")}.`
    + (nv || nm ? ` ${[nv ? L(`${nv} victoire${nv > 1 ? "s" : ""} en se faisant dominer`, `${nv} win${nv > 1 ? "s" : ""} while outplayed`) : "", nm ? L(`${nm} défaite${nm > 1 ? "s" : ""} en dominant`, `${nm} loss${nm > 1 ? "es" : ""} while dominating`) : ""].filter(Boolean).join(", ")}.` : "");
  return `<div class="rb-cv"><p class="rb-ct"><b>${v}-${dd}-${p} · ${bp}-${bc} ${L("au total", "overall")}</b>${sous}</p>
    ${cadre(H, L("Buts et PBxG, pour et contre, match par match", "Goals and PBxG, for and against, game by game"), corps)}
    <p class="rb-cl"><i style="--c:var(--good)"></i>${L("buts pour", "goals for")} <i style="--c:var(--bad)"></i>${L("buts contre", "goals against")} <i class="t" style="--c:var(--ink)"></i>${L("PBxG (buts que les chances valaient)", "PBxG (goals the chances were worth)")}<br>
      <svg width="11" height="11" viewBox="-5.5 -5.5 11 11"><path d="M0,-4.5l1.3,2.8 3.1,.3 -2.3,2.1 .7,3 -2.8,-1.6 -2.8,1.6 .7,-3 -2.3,-2.1 3.1,-.3z" fill="var(--or,#FFB81C)"/></svg> ${L("gagné en se faisant dominer", "won while outplayed")}
      <svg width="11" height="11" viewBox="-5.5 -5.5 11 11"><path d="M0,-4l4,4 -4,4 -4,-4z" fill="none" stroke="var(--ice)" stroke-width="1.8"/></svg> ${L("perdu en dominant", "lost while dominating")}<br>
      ${L("En bas : la ligne pleine au-dessus du pointillé = plus de victoires au tableau que le jeu en méritait (vert), en dessous = moins (rouge).", "Bottom: solid line above the dashed one = a better goal differential than play earned (green), below = worse (red).")}</p></div>`;
}
// La courbe de l'équipe dans le rapport (la même qu'au-dessus du bouton) : sur ses propres matchs choisis
function sqCourbeEq(eq){ const d = SQ.T[eq]; if (!d?.m?.length) return ""; const sel = sqSel(d); if (sel.size < 2) return "";
  const e0 = SQ.eq; SQ.eq = eq; try { return sqCourbe(d, sel, ""); } finally { SQ.eq = e0; } }
function sqRuban(){
  if (SQ.mode !== "eq") return SQ.mode === "ligue" ? sqLigueHaut() : SQ.mode === "eqs" ? sqEqsHaut() : sqJHaut();
  const d = SQ.T[SQ.eq], M = d?.m || [];
  if (!M.length) return `<div class="vide">${L("Les matchs de cette équipe arrivent au prochain calcul.", "This team's games arrive with the next update.")}</div>`;
  const o = sqTot(SQ.eq, d, sqSel(d));
  if (!o.n) return `<div class="vide">${L("Aucun match sur cette période.", "No game in this period.")}</div>`;
  SQ.rap = true;
  return sqRapport(o, sqSeries(SQ.eq, o.d0), sqSeries(SQ.eq, o.apres));
}
// ---- Les équipes comparées (Mitch, 12 déc. 2026 : « je peux pas comparer 2 équipes, je veux que ce soit comme les
// joueurs comparés ») : jusqu'à 4 équipes, chacune sur ses matchs de la période ; le vis-à-vis (logos sur leurs
// couleurs), le face-à-face en barres, puis une fiche courte par équipe (ses matchs, ses meneurs, son rapport complet)
function sqEqsGroupes(X){
  const V = (f) => X.map(f), n0 = (v) => nF(v, 0), n2 = (v) => nF(v, 2), n1 = (v) => nF(v, 1), pc = (v) => pct(v, 1);
  return [
    { t: L("Résultats", "Results"), lignes: [{ lb: L("% des points", "Points %"), v: V(o => o.ptsp), f: pc, sens: 1 }, { lb: L("Victoires", "Wins"), v: V(o => o.v), f: n0, sens: 1 },
      { lb: L("Buts pour par match", "Goals for per game"), v: V(o => o.n ? o.bp / o.n : null), f: n2, sens: 1 },
      { lb: L("Buts contre par match", "Goals against per game"), v: V(o => o.n ? o.bc / o.n : null), f: n2, sens: -1 },
      { lb: L("Différentiel", "Goal differential"), v: V(o => o.bp - o.bc), f: (v) => sg(v), sens: 1 }] },
    { t: L("Le jeu", "Play"), lignes: [{ lb: L("Tirs pour par match", "Shots for per game"), v: V(o => o.n ? o.tp / o.n : null), f: n1, sens: 1 },
      { lb: L("Tirs contre par match", "Shots against per game"), v: V(o => o.n ? o.tc / o.n : null), f: n1, sens: -1 },
      { lb: L("% de tirs", "Shooting %"), v: V(o => o.tirsp), f: pc, sens: 1 }, { lb: L("% d'arrêts", "Save %"), v: V(o => o.arr), f: (v) => sv3(v), sens: 1 },
      { lb: L("Part des PBxG", "PBxG share"), v: V(o => o.xpc), f: pc, sens: 1 }] },
    { t: L("Unités spéciales", "Special teams"), lignes: [{ lb: L("Avantage numérique", "Power play"), v: V(o => o.anp), f: pc, sens: 1 },
      { lb: L("Désavantage numérique", "Penalty kill"), v: V(o => o.dnp), f: pc, sens: 1 }] },
    { t: L("Nos stats PB", "Our PB stats"), lignes: [{ lb: "PB Dominance Rating", v: V(o => o.dap), f: (v) => `${nF(v, 0)}${EN ? "%" : " %"}`, sens: 1 },
      { lb: L("Δ PB Dominance sur la période", "Δ PB Dominance over the period"), v: V(o => o.dd), f: (v) => sg(v), sens: 1 },
      { lb: L("Chances de séries", "Playoff odds"), v: V(o => o.series != null ? o.series * 100 : null), f: (v) => `${nF(v, 0)}${EN ? "%" : " %"}`, sens: 1 }] }];
}
function sqEqsHaut(){
  const E_ = Object.keys(SQ.idx?.equipes || {}).sort((a, b) => nomEq(a).localeCompare(nomEq(b)));
  const choix = `<div class="rb-pick"><p>${L("Jusqu'à 4 équipes, chacune sur ses matchs à elle pendant la même période.", "Up to 4 teams, each over its own games in the same period.")}</p>
    <div style="display:flex;flex-wrap:wrap;gap:6px">${SQ.eqs.map(t => `<button type="button" class="ln" data-rbex="${t}" style="border:1px solid var(--line);background:var(--or,#FFB81C);color:#0A2342;border-radius:999px;padding:5px 10px;font:700 13px var(--f-body);cursor:pointer">${ech(nomEq(t))} ✕</button>`).join("")}</div>
    ${SQ.eqs.length < 4 ? `<div class="cl-menus"><label class="on">${L("Ajouter une équipe", "Add a team")}<select data-cl="sqeadd"><option value="">${L("Choisir…", "Pick…")}</option>${E_.filter(t => !SQ.eqs.includes(t)).map(t => `<option value="${t}">${ech(nomEq(t))}</option>`).join("")}</select></label></div>` : ""}</div>`;
  const sec = (t_, c_, em) => c_ ? `<section class="fen-s"><h3>${t_}${em ? ` <em>${em}</em>` : ""}</h3>${c_}</section>` : "";
  let dmin = null, dmax = null;
  const O = SQ.eqs.map(t => { const d = SQ.T[t]; if (!d?.m?.length) return null; const sel = sqSel(d), o = sqTot(t, d, sel); if (!o.n) return null;
    o.t = t; o.sel = sel; o.d_ = d; o.series = sqSeries(t, o.apres); if (o.d0 && (!dmin || o.d0 < dmin)) dmin = o.d0; if (o.d1 && (!dmax || o.d1 > dmax)) dmax = o.d1; return o; }).filter(Boolean);
  SQ.dd = dmin && dmax ? [dmin, dmax] : null;
  if (!O.length) return choix;
  const C = cbCouleurs(O.map(o => o.t));
  // le vis-à-vis et le face-à-face
  let cote = "";
  if (O.length > 1){
    const vs = `<div class="rb-vs rb-vse" style="--n:${O.length}">${O.map(o => `<div class="rb-vs-j" style="${eqV(o.t)}">
        <img class="rb-vs-lg" src="${LOGO_URL(o.t, false)}" alt="" onerror="this.remove()">
        <b>${ech(nomEq(o.t))}<span>${ech(SURNOM[o.t] || o.t)}</span></b><i>${o.v}-${o.d}-${o.p} · ${pct(o.ptsp, 0)}</i></div>`).join("")}
      ${O.length === 2 ? `<em class="rb-vs-x">VS</em>` : ""}</div>`;
    const top = O.slice().sort((a, b) => b.ptsp - a.ptsp || (b.bp - b.bc) - (a.bp - a.bc))[0];
    cote = `<div class="wi-carte fen fen-eq rb-fiche rb-fvs">${vs}
      <div class="rb-vs-t"><small>PB Stretch Report</small><span>${dmin ? dCourt(dmin) : ""} → ${dmax ? dCourt(dmax) : ""}</span>
      <span>${L("La meilleure séquence : ", "Best stretch: ")}<b>${ech(nomEq(top.t))}</b>, ${top.v}-${top.d}-${top.p} (${pct(top.ptsp, 0)})</span></div>
      ${sec(L("Face à face", "Head to head"), cbBarres(O.map((o, i) => ({ nom: nomEq(o.t), court: o.t, c: C[i] })), sqEqsGroupes(O)))}</div>`;
  }
  // une fiche courte par équipe
  const fiches = O.map(o => {
    const M = o.d_.m, I = [...o.sel].sort((a, b) => a - b), J = sqJoueurs(o.t, o.d_, o.sel).filter(x => x.pos !== "G").sort((a, b) => b.pts - a.pts || b.b - a.b).slice(0, 3);
    const forme = `<div class="fen-forme">${I.map(i => { const m = M[i]; const cl = m[6] === "V" ? "v" : m[6] === "P" ? "dp" : "d";
      return `<i class="${cl}" title="${dCourt(m[1])} · ${m[3] ? "vs" : "@"} ${m[2]}">${m[6] === "V" ? L("V", "W") : m[6] === "P" ? L("DP", "OTL") : L("D", "L")}<small>${m[4]}-${m[5]}</small><small>${m[3] ? "" : "@"}${m[2]}</small></i>`; }).join("")}</div>`;
    const meneurs = J.length ? `<div class="rb-men">${J.map(x => `<div><b>${ech(x.n)}</b><span>${x.pts} pts · ${x.b} ${L("B", "G")}, ${x.a} A</span></div>`).join("")}</div>` : "";
    return `<div class="wi-carte fen fen-eq rb-fiche" style="${eqV(o.t)}"><header class="a-logo"><div class="wi-hd"><div><b><small>PB Stretch Report</small><span class="rb-titre">${ech(nomEq(o.t))}</span></b>
      <span>${o.d0 ? dCourt(o.d0) : ""} → ${o.d1 ? dCourt(o.d1) : ""} · <b>${o.n} ${L("matchs", "games")}</b></span>
      <span><b>${o.v}-${o.d}-${o.p}</b> · ${o.bp} ${L("buts pour", "goals for")}, ${o.bc} ${L("contre", "against")}</span></div></div>
      <img class="fen-logo" src="${LOGO_URL(o.t, false)}" alt="" onerror="this.remove()"></header>
      <div class="wi-bio eq4"><div><small>${L("% pts", "Pts%")}</small><b>${pct(o.ptsp, 0)}</b></div><div><small>${L("Buts pour/m.", "GF/game")}</small><b>${nF(o.bp / o.n, 2)}</b></div>
        <div><small>${L("Buts contre/m.", "GA/game")}</small><b>${nF(o.bc / o.n, 2)}</b></div><div><small>${L("Diff.", "Diff.")}</small><b>${sg(o.bp - o.bc)}</b></div></div>
      ${sec(L(`Ses ${o.n} matchs`, `Its ${o.n} games`), forme)}
      ${sec(L("Ses meneurs", "Its leaders"), meneurs, L("sur la période", "over the period"))}
      <button type="button" class="rb-tout" data-rbeq="${o.t}" style="color:#F5B91E;margin:6px 16px 14px;width:calc(100% - 32px)">${L("Le rapport complet de l'équipe", "The team's full report")} ›</button></div>`;
  }).join("");
  const solo = SQ.solo ? `<button type="button" class="rb-tout" data-rbtout>${L("Voir tout le Stretch Report", "See the full Stretch Report")} ›</button>` : "";
  return `${choix}<div class="rb-rap${SQ.solo ? " rb-solo" : ""}" id="rb-rap">${cote}${fiches}${solo}</div>`;
}
// La vue Ligue au style des rapports (Mitch, 12 déc. 2026 : « garde juste le report avec le new style ») : les 32
// équipes classées sur la même période, les plus chaudes et les plus froides ; toucher une équipe ouvre son rapport
function sqLigueHaut(){
  const L_ = sqLignes(); if (!L_.length) return "";
  const t = L_.slice().sort((a, b) => b.ptsp - a.ptsp || (b.bp - b.bc) - (a.bp - a.bc)), haut = t[0], bas = t[t.length - 1];
  const mv = L_.filter(x => x.dd != null).sort((a, b) => b.dd - a.dd);
  let dmin = null, dmax = null;
  Object.values(SQ.T).forEach(d => { if (!d?.m) return; sqSel(d).forEach(i => { const j_ = d.m[i]?.[1]; if (!j_) return; if (!dmin || j_ < dmin) dmin = j_; if (!dmax || j_ > dmax) dmax = j_; }); });
  SQ.dd = dmin && dmax ? [dmin, dmax] : null;
  const sec = (t_, c_, em) => c_ ? `<section class="fen-s"><h3>${t_}${em ? ` <em>${em}</em>` : ""}</h3>${c_}</section>` : "";
  const fi = (x) => `${x.v}-${x.d}-${x.p}`, df = (x) => sg(x.bp - x.bc);
  const bref = [L(`La plus chaude : <b>${nomEq(haut.eq)}</b>, ${fi(haut)} (${df(haut)}).`, `Hottest: <b>${nomEq(haut.eq)}</b>, ${fi(haut)} (${df(haut)}).`),
    L(`La plus froide : <b>${nomEq(bas.eq)}</b>, ${fi(bas)} (${df(bas)}).`, `Coldest: <b>${nomEq(bas.eq)}</b>, ${fi(bas)} (${df(bas)}).`)];
  if (mv.length && mv[0].dd > 0) bref.push(L(`Le plus gros bond en PB Dominance : <b>${nomEq(mv[0].eq)}</b>, ${mv[0].dav} → ${mv[0].dap} %.`, `Biggest jump in PB Dominance: <b>${nomEq(mv[0].eq)}</b>, ${mv[0].dav} → ${mv[0].dap}%.`));
  const z = mv[mv.length - 1]; if (z && z.dd < 0) bref.push(L(`La plus grosse chute : <b>${nomEq(z.eq)}</b>, ${z.dav} → ${z.dap} %.`, `Biggest drop: <b>${nomEq(z.eq)}</b>, ${z.dav} → ${z.dap}%.`));
  const rangs = `<div class="rb-lg">${t.map((x, i) => `<button type="button" data-rbeq="${x.eq}" style="${eqV(x.eq)}"><span class="rg">${i + 1}</span>
      <img src="${LOGO_URL(x.eq, false)}" alt="" onerror="this.style.visibility='hidden'"><b>${nomEq(x.eq)}<small>${x.nm} ${L("matchs", "games")} · ${df(x)}</small></b>
      <i>${fi(x)}<small>${pct(x.ptsp, 0)}</small></i>${x.dd != null ? `<em class="${x.dd > 0 ? "bon" : x.dd < 0 ? "mauv" : ""}">${x.dd > 0 ? "▲" : x.dd < 0 ? "▼" : "·"}</em>` : "<em></em>"}</button>`).join("")}</div>`;
  // Toutes les stats d'équipe (Mitch, 12 déc. 2026 : « ajoute des stats d'équipe… un gros tableau de stats ») : une
  // colonne par stat, on touche l'entête pour trier (le nom reste collé à gauche quand on glisse)
  const n2 = (v) => v == null ? "–" : nF(v, 2), n1 = (v) => v == null ? "–" : nF(v, 1), pc = (v) => v == null ? "–" : pct(v, 1);
  const COLS = [["nm", L("PJ", "GP"), x => x.nm, (v) => v, 0], ["fiche", L("Fiche", "Record"), x => x.ptsp, (v, x) => `${x.v}-${x.d}-${x.p}`, 0],
    ["ptsp", L("% pts", "Pts%"), x => x.ptsp, pc, 0], ["bpm", L("BP/m", "GF/G"), x => x.nm ? x.bp / x.nm : null, n2, 0],
    ["bcm", L("BC/m", "GA/G"), x => x.nm ? x.bc / x.nm : null, n2, 1], ["dif", "Diff.", x => x.bp - x.bc, (v) => sg(v), 0],
    ["tpm", L("Tirs/m", "SF/G"), x => x.nm ? x.tp / x.nm : null, n1, 0], ["tcm", L("Tirs c./m", "SA/G"), x => x.nm ? x.tc / x.nm : null, n1, 1],
    ["tirsp", L("% tirs", "Sh%"), x => x.tirsp, pc, 0], ["arr", L("% arr.", "Sv%"), x => x.arr, (v) => v == null ? "–" : sv3(v), 0],
    ["xpc", L("% PBxG", "PBxG%"), x => x.xpc, pc, 0], ["anp", L("AN %", "PP%"), x => x.anp, pc, 0], ["dnp", L("DN %", "PK%"), x => x.dnp, pc, 0],
    ["dap", "Dominance", x => x.dap, (v) => v == null ? "–" : `${nF(v, 0)}${EN ? "%" : " %"}`, 0], ["dd", "Δ Dom.", x => x.dd, (v) => sg(v), 0],
    ["ser", L("Séries", "Playoffs"), x => sqSeries(x.eq, x.apres), (v) => v == null ? "–" : `${Math.round(v * 100)}${EN ? "%" : " %"}`, 0]];
  const tri = SQ.lgTri || { k: "ptsp", asc: false }, cT = COLS.find(c => c[0] === tri.k) || COLS[2];
  const tt = L_.slice().sort((a, b) => { const u = cT[2](a), v = cT[2](b); if (u == null) return 1; if (v == null) return -1; return tri.asc ? u - v : v - u; });
  const grand = `<div class="rb-gt"><table><thead><tr><th>${L("Équipe", "Team")}</th>${COLS.map(c => `<th data-lgtri="${c[0]}" data-asc="${c[4]}" class="${c[0] === cT[0] ? "on" : ""}">${c[1]}${c[0] === cT[0] ? (tri.asc ? " ▲" : " ▼") : ""}</th>`).join("")}</tr></thead>
    <tbody>${tt.map((x, i) => `<tr><td data-rbeq="${x.eq}"><span>${i + 1}</span><img src="${LOGO_URL(x.eq, false)}" alt="" onerror="this.style.visibility='hidden'">${x.eq}</td>${COLS.map(c => `<td class="${c[0] === cT[0] ? "on" : ""}">${c[3](c[2](x), x)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
  const solo = SQ.solo ? `<button type="button" class="rb-tout" data-rbtout>${L("Voir tout le Stretch Report", "See the full Stretch Report")} ›</button>` : "";
  return `<div class="rb-rap${SQ.solo ? " rb-solo" : ""}" id="rb-rap"><div class="wi-carte fen fen-eq rb-fiche rb-flg">
    <header class="a-logo"><div class="wi-hd"><div><b><small>PB Stretch Report</small><span class="rb-titre">${L("Toute la ligue", "Whole league")}</span></b>
      <span>${dmin ? dCourt(dmin) : ""} → ${dmax ? dCourt(dmax) : ""} · <b>${L("32 équipes", "32 teams")}</b></span></div></div></header>
    ${sec(L("En bref", "At a glance"), `<div class="fen-bref">${bref.join(" ")}</div>`)}
    ${sec(L("Le classement de la période", "Standings over the period"), rangs, L("fiche · % pts · PB Dominance", "record · pts% · PB Dominance"))}
    ${sec(L("Toutes les stats", "All the stats"), grand, L("touche une colonne pour trier", "tap a column to sort"))}</div>${solo}</div>`;
}
// Les échanges récents, avec leurs joueurs qu'on suit (Mitch, 5 déc. 2026 : « choisir des joueurs qui ont fait partie
// d'une transaction et les comparer à part du reste ») : chacun sur ses matchs depuis l'échange
function sqTrades(){
  const noms = SQ.noms || {}, parNom = {};
  Object.entries(noms).forEach(([id, n]) => { parNom[n] = id; });
  return (SQ.trx || []).map(x => {
    const ids = [...new Set(Object.values(x.recoit || {}).flat().map(p => String(p.id || parNom[p.n] || "")).filter(id => id && (SQ.pw?.[id] || SQ.fo?.[id])))];
    return { d: x.d, eqs: x.eqs || [], ids };
  }).filter(x => x.ids.length).slice(0, 40);
}
function sqJHaut(){
  const tous = Object.entries(SQ.pw || {}).map(([id, x]) => [id, x]).concat(Object.entries(SQ.fo || {}).filter(([id]) => !SQ.pw?.[id]));
  const noms = SQ.noms || {};
  const opts = tous.filter(([id]) => noms[id] && !SQ.ids.includes(id)).sort((a, b) => noms[a[0]].localeCompare(noms[b[0]]));
  return `<div class="rb-pick"><p>${L("Jusqu'à 4 joueurs, chacun sur ses matchs à lui pendant la même période.", "Up to 4 players, each over his own games in the same period.")}</p>
    <div style="display:flex;flex-wrap:wrap;gap:6px">${SQ.ids.map(id => `<button type="button" class="ln" data-rbjx="${id}" style="border:1px solid var(--line);background:var(--or,#FFB81C);color:#0A2342;border-radius:999px;padding:5px 10px;font:700 13px var(--f-body)">${ech(noms[id] || id)} ✕</button>`).join("")}</div>
    <div class="cl-menus">${SQ.ids.length < 4 ? `<label class="on">${L("Ajouter un joueur", "Add a player")}<select data-cl="sqjadd"><option value="">${L("Choisir…", "Pick…")}</option>${opts.map(([id, x]) => `<option value="${id}">${ech(noms[id])} (${x.eq})</option>`).join("")}</select></label>` : ""}
      <label class="on">${L("Ou un échange", "Or a trade")}<select data-cl="sqtrx"><option value="">${L("Choisir un échange…", "Pick a trade…")}</option>${sqTrades().map((x, i) => `<option value="${i}">${dCourt(x.d)} · ${x.eqs.join(" ↔ ")} · ${x.ids.map(id => ech(String(noms[id] || id).split(" ").slice(-1)[0])).join(", ")}</option>`).join("")}</select></label></div>
    ${SQ.trxd ? `<p class="aide" style="margin:0">${L(`Depuis l'échange du ${dCourt(SQ.trxd)} : chacun sur ses matchs à lui.`, `Since the ${dCourt(SQ.trxd)} trade: each one over his own games.`)}</p>` : ""}</div>
    ${sqJHistoire()}`;
}
// L'histoire d'un joueur (ou de 2 à 4 côte à côte) sur la séquence (Mitch, 6 déc. 2026 : « fais joueur et équipe ») :
// une phrase qui compare, puis le graphique qui parle de chacun (points match par match, séquences, buts vs PBxG,
// temps de glace, échange marqué), le même que dans la vue Équipe.
// Les joueurs comparés au style de la fiche, comme le rapport d'une équipe (Mitch, 12 déc. 2026 : « le report de
// joueurs, c'est pas la même affaire pantoute… fais-moi ça drette là ») : une fiche par joueur (l'entête aux couleurs
// de son club, ses tuiles, En bref, ses matchs un par un, sa courbe) et, à 2 joueurs et plus, une fiche « côte à côte ».
// Même partage (images + lien propre) et même page seule par lien que le rapport d'une équipe.
// ---- La comparaison en barres (Mitch, 12 déc. 2026 : « ajoute des stats comparées, mets ça plus visuel… pas assez de
// comparaison ») : chaque stat, la valeur de chacun et une barre à sa couleur ; le meilleur en plein, les autres pâlis.
// En haut : combien de catégories chacun gagne. À deux : face à face (les barres partent du centre) ; à 3 ou 4 : une
// barre chacun. Servi aux joueurs comparés et aux équipes comparées.
const SURNOM = { ANA: "Ducks", BOS: "Bruins", BUF: "Sabres", CGY: "Flames", CAR: "Hurricanes", CHI: "Blackhawks", COL: "Avalanche",
  CBJ: "Blue Jackets", DAL: "Stars", DET: "Red Wings", EDM: "Oilers", FLA: "Panthers", LAK: "Kings", MIN: "Wild", MTL: "Canadiens",
  NSH: "Predators", NJD: "Devils", NYI: "Islanders", NYR: "Rangers", OTT: "Senators", PHI: "Flyers", PIT: "Penguins", SJS: "Sharks",
  SEA: "Kraken", STL: "Blues", TBL: "Lightning", TOR: "Maple Leafs", UTA: "Mammoth", VAN: "Canucks", VGK: "Golden Knights",
  WSH: "Capitals", WPG: "Jets" };
// Une couleur par joueur ou équipe, lisible sur le bleu de la page et différente des autres (deux Canadiens : la 2e
// prend une couleur de rechange)
function cbCouleurs(eqs){
  const rgb = (x) => [1, 3, 5].map(i => parseInt(x.slice(i, i + 2), 16));
  const lum = (x) => rgb(x).map(v => v / 255).map(v => v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
  const dist = (x, y) => { const p = rgb(x), q = rgb(y); return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); };
  const pris = [], rech = ["#FFB81C", "#4FC3F7", "#F06292", "#81C784"];
  const ok = (c) => /^#[0-9a-f]{6}$/i.test(c) && !/^#f{6}$/i.test(c) && (lum(c) + 0.05) / 0.0666 >= 1.9 && pris.every(p => dist(p, c) > 110);
  return eqs.map((t, i) => { const c = [coul(t), ...(PALETTES[t] || [])].find(ok) || rech.find(ok) || rech[i % 4]; pris.push(c); return c; });
}
// items : [{ nom, c }] ; groupes : [{ t, lignes: [{ lb, v: [valeurs], f: format, sens: 1 (plus = mieux) | -1 | 0 }] }]
function cbBarres(items, groupes){
  const n = items.length, gagne = items.map(() => 0);
  const corps = groupes.map(g => {
    const lignes = g.lignes.filter(l => l.v.filter(v => v != null && isFinite(v)).length >= 2).map(l => {
      const ok = l.v.map(v => v != null && isFinite(v)), mx = Math.max(...l.v.filter((v, i) => ok[i]).map(Math.abs)) || 1;
      let best = -1;
      if (l.sens){ const vals = l.v.map((v, i) => ok[i] ? v * l.sens : -Infinity), top = Math.max(...vals);
        if (vals.filter(v => v === top).length === 1){ best = vals.indexOf(top); gagne[best]++; } }
      // (des valeurs négatives, un différentiel : la barre part du plus bas, sinon −6 aurait l'air pire que −16)
      const vv = l.v.filter((v, i) => ok[i]), mn = Math.min(...vv), mxv = Math.max(...vv), neg = mn < 0;
      const w = (i) => !ok[i] ? 0 : neg ? 10 + 90 * (l.v[i] - mn) / ((mxv - mn) || 1) : Math.max(4, Math.abs(l.v[i]) / mx * 100), tx = (i) => ok[i] ? l.f(l.v[i]) : "–";
      const cl = (i) => best < 0 ? "" : i === best ? "cb-1" : "cb-0";
      if (n === 2) return `<div class="cb-l"><i class="${cl(0)}">${tx(0)}</i><span>${l.lb}</span><i class="${cl(1)}">${tx(1)}</i>
        <div class="cb-tr"><div><s class="${cl(0)}" style="width:${w(0)}%;background:${items[0].c}"></s></div><div><s class="${cl(1)}" style="width:${w(1)}%;background:${items[1].c}"></s></div></div></div>`;
      return `<div class="cb-m"><span>${l.lb}</span>${items.map((it, i) => `<div class="cb-r ${cl(i)}"><b>${it.court || it.nom}</b><div class="cb-h"><s style="width:${w(i)}%;background:${it.c}"></s></div><i>${tx(i)}</i></div>`).join("")}</div>`;
    }).join("");
    return lignes ? `<h4 class="cb-g">${g.t}</h4>${lignes}` : "";
  }).join("");
  const score = `<div class="cb-sc" style="--n:${n}">${items.map((it, i) => `<div><b style="color:${it.c}">${gagne[i]}</b><span>${ech(it.court || it.nom)}</span></div>`).join("")}
    <small>${L("catégories gagnées", "categories won")}</small></div>`;
  return `<div class="cb">${score}${corps}</div>`;
}
// Un gardien dans les joueurs comparés (Mitch, 12 déc. 2026 : les pages « 10 derniers matchs » des gardiens) : ses
// départs sur la période, tirés des matchs de son équipe (la colonne « gardien partant » du ruban), et sa saison
function sqGLigne(id, t, d, sel){
  const M = d?.m || [], k = String(id);
  const tot = (L_) => { const o = { pj: 0, v: 0, d: 0, p: 0, ga: 0, sa: 0, xc: 0, nx: 0 };
    L_.forEach(m => { o.pj++; o[m[6] === "V" ? "v" : m[6] === "P" ? "p" : "d"]++; o.ga += m[5]; o.sa += m[8] || 0; if (m[10] != null){ o.xc += m[10]; o.nx++; } });
    o.sv = o.sa ? (o.sa - o.ga) / o.sa : null; o.gsax = o.nx === o.pj && o.pj ? o.xc - o.ga : null; o.gapj = o.pj ? o.ga / o.pj : null; return o; };
  const tous = M.filter(m => String(m[11]) === k), x = tot(M.filter((m, i) => sel.has(i) && String(m[11]) === k)), s_ = tot(tous);
  if (!x.pj) return null;
  return { ...x, id: k, eq: t, pos: "G", n: (d.g?.[k] || [SQ.noms?.[k] || k])[0], ssv: s_.sv, sgapj: s_.gapj, spj: s_.pj,
    jeux: M.map((m, i) => ({ m, i })).filter(z => sel.has(z.i) && String(z.m[11]) === k) };
}
function sqJHistoire(){
  if (!SQ.ids.length) return "";
  const R = sqLignes().filter(x => x.pj), f2 = (v) => v == null ? "–" : nF(v, 2), pc_ = (v) => v == null ? "–" : `${v < 0 ? "−" : ""}${Math.abs(Math.round(v))}${EN ? "%" : " %"}`;
  const sec = (t_, c_, em) => c_ ? `<section class="fen-s"><h3>${t_}${em ? ` <em>${em}</em>` : ""}</h3>${c_}</section>` : "";
  let dmin = null, dmax = null; const GD = [];
  const fiches = SQ.ids.map(id => {
    const t = SQ.pw?.[id]?.eq || SQ.fo?.[id]?.eq || SQ.jeq?.[id], d = SQ.T[t];
    const gd = d?.g?.[id] ? sqGLigne(id, t, d, sqSelJ(d, id)) : null;
    if (!d?.j?.[id] && !gd) return "";
    const r0 = R.find(r => String(r.id) === String(id)), x = gd ? { ...(r0 || {}), ...gd } : r0; if (!x) return "";
    if (gd) GD.push(x);
    const sel = sqSelJ(d, id), M = d.m || [], G = gd ? [] : d.j[id][3] || [];
    const jeux = gd ? gd.jeux.map(z => ({ m: z.m, g: null })) : G.filter(g => sel.has(g[0])).map(g => ({ m: M[g[0]], g }));
    const d0 = jeux[0]?.m?.[1], d1 = jeux[jeux.length - 1]?.m?.[1];
    if (d0 && (!dmin || d0 < dmin)) dmin = d0; if (d1 && (!dmax || d1 > dmax)) dmax = d1;
    const nom = ech(x.n), g_ = x.pos === "G";
    const puces = [];
    if (x.hav != null && x.hap != null) puces.push(`<i style="background:${x.hap >= x.hav ? "#D9462F" : "#3F7FD6"}">${x.hap >= x.hav ? "▲" : "▼"} PB Heat ${pc_(x.hav)} → ${pc_(x.hap)}</i>`);
    if (g_ && x.sv != null && x.ssv != null) puces.push(`<i>${sv3(x.sv)} · ${L("saison", "season")} ${sv3(x.ssv)}</i>`);
    if (!g_ && x.sppj != null) puces.push(`<i>${f2(x.ppj)} pts/${L("match", "game")} · ${L("saison", "season")} ${f2(x.sppj)}</i>`);
    const tete = `<header class="a-logo"><div class="wi-hd"><div><b><small>PB Stretch Report</small><span class="rb-titre">${nom}</span></b>
      <span>${d0 ? dCourt(d0) : ""} → ${d1 ? dCourt(d1) : ""} · <b>${x.pj} ${g_ ? L(x.pj > 1 ? "départs" : "départ", x.pj === 1 ? "start" : "starts") : L("matchs", "games")}</b></span>
      ${g_ ? `<span><b>${x.v}-${x.d}-${x.p}</b> · ${x.sv != null ? sv3(x.sv) : "–"} ${L("d'arrêts", "save %")} · ${x.sa - x.ga}/${x.sa}</span>`
           : `<span><b>${x.pts} pts</b> · ${x.b} ${L("B", "G")}, ${x.a} A · ${x.tirs} ${L("tirs", "shots")}</span>`}
      ${puces.length ? `<span class="fen-chips">${puces.join("")}</span>` : ""}</div></div>
      <img class="fen-logo" src="${LOGO_URL(t, false)}" alt="" onerror="this.remove()"></header>`;
    const tu = g_
      ? `<div class="wi-bio eq4"><div><small>${L("Départs", "Starts")}</small><b>${x.pj}</b></div><div><small>${L("Victoires", "Wins")}</small><b>${x.v}</b></div><div><small>${L("% arr.", "Sv%")}</small><b>${x.sv != null ? sv3(x.sv) : "–"}</b></div><div><small>${L("Buts contre/m.", "GA/game")}</small><b>${x.gapj != null ? nF(x.gapj, 2) : "–"}</b></div></div>`
      : `<div class="wi-bio eq4"><div><small>Points</small><b>${x.pts}</b></div><div><small>${L("Pts/match", "Pts/game")}</small><b>${f2(x.ppj)}</b></div><div><small>${L("Tirs", "Shots")}</small><b>${x.tirs}</b></div><div><small>${L("Glace/match", "TOI/game")}</small><b>${x.toipj ? sqMin(x.toipj) : "–"}</b></div></div>`;
    // En bref : la séquence contre sa propre saison
    const b_ = [];
    if (g_){
      b_.push(L(`${nom} : <b>${x.v}-${x.d}-${x.p} en ${x.pj} départ${x.pj > 1 ? "s" : ""}</b>, ${x.sv != null ? sv3(x.sv) : "–"} d'arrêts`, `${nom}: <b>${x.v}-${x.d}-${x.p} in ${x.pj} start${x.pj !== 1 ? "s" : ""}</b>, ${x.sv != null ? sv3(x.sv) : "–"} save %`)
        + (x.ssv != null ? L(`, contre ${sv3(x.ssv)} sur la saison.`, `, vs ${sv3(x.ssv)} over the season.`) : "."));
      b_.push(L(`${x.ga} buts accordés sur ${x.sa} tirs (${nF(x.gapj, 2)} par match).`, `${x.ga} goals allowed on ${x.sa} shots (${nF(x.gapj, 2)} a game).`));
      if (x.gsax != null) b_.push(x.gsax >= 0 ? L(`Il a arrêté ${nF(x.gsax, 1)} but${x.gsax >= 2 ? "s" : ""} de plus que ce que valaient les tirs reçus (PBxG).`, `He stopped ${nF(x.gsax, 1)} goal${x.gsax >= 2 ? "s" : ""} more than the shots he faced were worth (PBxG).`)
        : L(`Il a accordé ${nF(-x.gsax, 1)} but${-x.gsax >= 2 ? "s" : ""} de plus que ce que valaient les tirs reçus (PBxG).`, `He allowed ${nF(-x.gsax, 1)} goal${-x.gsax >= 2 ? "s" : ""} more than the shots he faced were worth (PBxG).`));
    }
    else {
      b_.push(L(`${nom} : <b>${x.pts} pts en ${x.pj} matchs</b> (${f2(x.ppj)} par match)`, `${nom}: <b>${x.pts} pts in ${x.pj} games</b> (${f2(x.ppj)} a game)`)
        + (x.sppj != null ? L(`, contre ${f2(x.sppj)} sur la saison.`, `, vs ${f2(x.sppj)} over the season.`) : "."));
      b_.push(L(`${x.b} but${x.b > 1 ? "s" : ""} sur ${x.tirs} tirs${x.tirsp != null ? ` (${pc_(x.tirsp * 100)})` : ""}`, `${x.b} goal${x.b !== 1 ? "s" : ""} on ${x.tirs} shots${x.tirsp != null ? ` (${pc_(x.tirsp * 100)})` : ""}`)
        + (x.toipj && x.stoipj ? L(`, ${sqMin(x.toipj)} de glace par match (saison ${sqMin(x.stoipj)}).`, `, ${sqMin(x.toipj)} of ice time a game (season ${sqMin(x.stoipj)}).`) : "."));
    }
    if (x.hav != null && x.hap != null) b_.push(L(`Son PB Heat est passé de ${pc_(x.hav)} à ${pc_(x.hap)}.`, `His PB Heat went from ${pc_(x.hav)} to ${pc_(x.hap)}.`));
    // ses matchs un par un : ses points (vert = au moins 1 point), le score de son équipe, l'adversaire
    const forme = `<div class="fen-forme">${jeux.map(({ m, g }) => { if (!m) return "";
      const pts = g ? g[1] + g[2] : 0, cl = g_ ? (m[6] === "V" ? "v" : m[6] === "P" ? "dp" : "d") : pts ? "v" : "dp";
      const haut = g_ ? (m[6] === "V" ? L("V", "W") : m[6] === "P" ? L("DP", "OTL") : L("D", "L")) : String(pts);
      const bas = g_ ? `${(m[8] || 0) - m[5]}/${m[8] || 0}` : pts ? `${g[1]}${L("B", "G")} ${g[2]}A` : "·";
      return `<i class="${cl}" title="${dCourt(m[1])} · ${m[3] ? "vs" : "@"} ${m[2]} · ${m[4]}-${m[5]}">${haut}<small>${bas}</small><small>${m[2]}</small></i>`; }).join("")}</div>`;
    const e0 = SQ.eq; SQ.eq = t; let courbe = "";
    try { courbe = gd ? "" : sqCourbe(d, sel, id); } finally { SQ.eq = e0; }
    return `<div class="wi-carte fen fen-eq rb-fiche" style="${eqV(t)}">${tete}${tu}
      ${sec(L("En bref", "At a glance"), `<div class="fen-bref">${b_.join(" ")}</div>`)}
      ${sec(g_ ? L(`Ses ${jeux.length} départs`, `His ${jeux.length} starts`) : L(`Ses ${jeux.length} matchs`, `His ${jeux.length} games`), forme, g_ ? L("arrêts / tirs", "saves / shots") : L("points par match", "points per game"))}
      ${sec(L("Match par match", "Game by game"), courbe)}</div>`;
  }).filter(Boolean);
  SQ.dd = dmin && dmax ? [dmin, dmax] : null;              // les dates exactes, pour le lien partagé
  // à 2 joueurs et plus : la fiche « côte à côte » en premier (le vis-à-vis prend tout le monde, patineurs et gardiens ;
  // les tableaux se font entre patineurs et entre gardiens, les chiffres ne se comparent pas d'un poste à l'autre)
  let cote = "";
  const P_ = R.filter(x => x.pos !== "G" && SQ.ids.map(String).includes(String(x.id)));
  const ordre = (x) => SQ.ids.map(String).indexOf(String(x.id)), T_ = [...P_, ...GD].sort((a, b) => ordre(a) - ordre(b));
  if (T_.length > 1){
    const meilleur = P_.length ? P_.slice().sort((a, b) => b.ppj - a.ppj)[0] : null;
    const mgard = GD.length ? GD.slice().sort((a, b) => (b.sv ?? -1) - (a.sv ?? -1))[0] : null;
    // le vis-à-vis (Mitch, 12 déc. 2026 : « les pics proches, genre un vis-à-vis ») : chaque joueur sur les couleurs de
    // son club, sa photo devant son logo, « VS » au milieu ; la photo absente (image partagée) : le logo reste
    const nf = T_.map(x => x.n.split(" ").slice(-1)[0]);
    const ligneVs = (x) => x.pos === "G" ? `${x.v}-${x.d}-${x.p} · ${x.sv != null ? sv3(x.sv) : "–"}` : `${x.pts} pts · ${f2(x.ppj)}/${L("match", "game")}`;
    const vs = `<div class="rb-vs" style="--n:${T_.length}">${T_.map((x, i) => `<div class="rb-vs-j" style="${eqV(x.eq)}">
        <img class="rb-vs-l" src="${LOGO_URL(x.eq, false)}" alt="" onerror="this.remove()">
        <img class="rb-vs-f" src="https://assets.nhle.com/mugs/nhl/${saisonCour()}/${x.eq}/${x.id}.png" alt="" onerror="this.remove()">
        <b>${ech(x.n.split(" ").slice(0, -1).join(" "))}<span>${ech(nf[i])}</span></b><i>${ligneVs(x)}</i></div>`).join("")}
      ${T_.length === 2 ? `<em class="rb-vs-x">VS</em>` : ""}</div>`;
    const rythme = [meilleur && P_.length > 1 ? `${L("Le meilleur rythme : ", "Best pace: ")}<b>${ech(meilleur.n)}</b>, ${f2(meilleur.ppj)} pts/${L("match", "game")}` : "",
      mgard && GD.length > 1 ? `${L("Le meilleur % d'arrêts : ", "Best save %: ")}<b>${ech(mgard.n)}</b>, ${mgard.sv != null ? sv3(mgard.sv) : "–"}` : ""].filter(Boolean);
    const CJ = cbCouleurs(T_.map(x => x.eq)), cJ = (x) => CJ[T_.indexOf(x)];
    const it = (X) => X.map((x, i) => ({ nom: x.n, court: x.n.split(" ").slice(-1)[0] === (X[1 - i]?.n || "").split(" ").slice(-1)[0] ? x.n[0] + ". " + x.n.split(" ").slice(-1)[0] : x.n.split(" ").slice(-1)[0], c: cJ(x) }));
    const n0 = (v) => nF(v, 0), n1 = (v) => nF(v, 1), V = (X, f) => X.map(f);
    const gJ = (X) => [
      { t: "Production", lignes: [{ lb: "Points", v: V(X, x => x.pts), f: n0, sens: 1 }, { lb: L("Buts", "Goals"), v: V(X, x => x.b), f: n0, sens: 1 },
        { lb: L("Passes", "Assists"), v: V(X, x => x.a), f: n0, sens: 1 }, { lb: L("Points par match", "Points per game"), v: V(X, x => x.ppj), f: f2, sens: 1 },
        { lb: L("Buts en avantage numérique", "Power-play goals"), v: V(X, x => x.bpp), f: n0, sens: 1 }] },
      { t: L("Le tir", "Shooting"), lignes: [{ lb: L("Tirs", "Shots"), v: V(X, x => x.tirs), f: n0, sens: 1 }, { lb: L("Tirs par match", "Shots per game"), v: V(X, x => x.pj ? x.tirs / x.pj : null), f: f2, sens: 1 },
        { lb: L("% de tirs", "Shooting %"), v: V(X, x => x.tirsp != null ? x.tirsp * 100 : null), f: (v) => pc_(v), sens: 1 },
        { lb: L("PBxG (buts attendus)", "PBxG (expected goals)"), v: V(X, x => x.ixg), f: f2, sens: 1 },
        { lb: L("Buts au-dessus des PBxG", "Goals above PBxG"), v: V(X, x => x.ixg != null ? x.b - x.ixg : null), f: (v) => sg(v, 1), sens: 1 }] },
      { t: L("Utilisation", "Usage"), lignes: [{ lb: L("Temps de glace par match", "Ice time per game"), v: V(X, x => x.toipj), f: sqMin, sens: 1 },
        { lb: L("Matchs", "Games"), v: V(X, x => x.pj), f: n0, sens: 0 }] },
      { t: L("Le jeu physique", "Physical"), lignes: [{ lb: L("Mises en échec", "Hits"), v: V(X, x => x.mee), f: n0, sens: 1 },
        { lb: L("Tirs bloqués", "Blocked shots"), v: V(X, x => x.bloq), f: n0, sens: 1 }, { lb: L("Minutes de pénalité", "Penalty minutes"), v: V(X, x => x.pim), f: n0, sens: 0 }] },
      { t: L("Nos stats PB", "Our PB stats"), lignes: [{ lb: "PB Heat", v: V(X, x => x.hap), f: pc_, sens: 1 }, { lb: L("Δ PB Heat sur la période", "Δ PB Heat over the period"), v: V(X, x => x.dh), f: (v) => sg(v), sens: 1 },
        { lb: "PB Dominance Rating", v: V(X, x => x.dap), f: pc_, sens: 1 }, { lb: "PB Intimidation", v: V(X, x => x.iap), f: pc_, sens: 1 }] },
      { t: L("Contre sa saison", "Vs his season"), lignes: [{ lb: L("Points par match, saison", "Points per game, season"), v: V(X, x => x.sppj), f: f2, sens: 1 },
        { lb: L("Écart avec sa saison", "Gap with his season"), v: V(X, x => x.ecart), f: (v) => sg(v, 2), sens: 1 }] }];
    const gG = (X) => [
      { t: L("Résultats", "Results"), lignes: [{ lb: L("Départs", "Starts"), v: V(X, x => x.pj), f: n0, sens: 0 }, { lb: L("Victoires", "Wins"), v: V(X, x => x.v), f: n0, sens: 1 },
        { lb: L("Buts contre par match", "Goals against per game"), v: V(X, x => x.gapj), f: f2, sens: -1 }] },
      { t: L("Devant le filet", "In net"), lignes: [{ lb: L("% d'arrêts", "Save %"), v: V(X, x => x.sv), f: (v) => sv3(v), sens: 1 },
        { lb: L("% d'arrêts, saison", "Save %, season"), v: V(X, x => x.ssv), f: (v) => sv3(v), sens: 1 },
        { lb: L("Tirs reçus par match", "Shots faced per game"), v: V(X, x => x.pj ? x.sa / x.pj : null), f: n1, sens: 0 },
        { lb: L("Buts sauvés vs PBxG", "Goals saved vs PBxG"), v: V(X, x => x.gsax), f: (v) => sg(v, 1), sens: 1 }] },
      { t: L("Nos stats PB", "Our PB stats"), lignes: [{ lb: "PB Heat", v: V(X, x => x.hap), f: pc_, sens: 1 }, { lb: L("PB Confiance", "PB Confidence"), v: V(X, x => x.gap), f: pc_, sens: 1 },
        { lb: "PB Dominance Rating", v: V(X, x => x.dap), f: pc_, sens: 1 }] }];
    const tabs = (P_.length > 1 ? cbBarres(it(P_), gJ(P_)) : "") + (P_.length > 1 && GD.length > 1 ? `<div style="height:16px"></div>` : "") + (GD.length > 1 ? cbBarres(it(GD), gG(GD)) : "");
    cote = `<div class="wi-carte fen fen-eq rb-fiche rb-fvs">${vs}
      <div class="rb-vs-t"><small>PB Stretch Report</small><span>${dmin ? dCourt(dmin) : ""} → ${dmax ? dCourt(dmax) : ""}</span>
      ${rythme.map(r => `<span>${r}</span>`).join("")}</div>
      ${tabs ? sec(L("Face à face", "Head to head"), tabs) : ""}</div>`;
  }
  const solo = SQ.solo ? `<button type="button" class="rb-tout" data-rbtout>${L("Voir tout le Stretch Report (filtres, autres joueurs)", "See the full Stretch Report (filters, other players)")} ›</button>` : "";
  return `<div class="rb-rap${SQ.solo ? " rb-solo" : ""}" id="rb-rap">${cote}${fiches.join("")}${solo}</div>`;
}
// Les chances de séries d'un matin donné (la courbe de la saison : une valeur par jour, la dernière = aujourd'hui)
function sqSeries(t, jour){
  const c = (D?.coupe?.equipes || []).find(x => x.t === t)?.courbes?.p_series;
  if (!c?.length || !D?.date || !jour) return null;
  const j = Math.round((new Date(D.date + "T12:00") - new Date(jour + "T12:00")) / 864e5), i = c.length - 1 - Math.max(0, j);
  return i >= 0 && i < c.length ? c[i] : null;
}
// Les stats à courbe par jour, avant (matin de son 1er match de la séquence) et après (matin d'après son dernier)
function sqParJour(r, id, t, M, i0, i1){
  if (i0 == null) return;
  const j0 = M[i0]?.[1], j1 = M[i1]?.[1]; if (!j0 || !j1) return;
  const j1b = jPlus(j1, 1);
  const pose = (k, av, ap) => { r[k + "av"] = av; r[k + "ap"] = ap; r["d" + k] = av != null && ap != null ? ap - av : null; };
  const dans = (src) => src?.j?.[id + (src === SQ.sa ? t : "")];
  if (t === "j"){
    const dn = dans(SQ.dn); if (dn) pose("n", hJour(SQ.dn, dn, j0), hJour(SQ.dn, dn, j1b));
    const pr = dans(SQ.pr); if (pr) pose("p", hJour(SQ.pr, pr, j0), hJour(SQ.pr, pr, j1b));
    const dv = SQ.dv?.j?.[id]; if (dv) pose("v", hJour({ maj: SQ.dv.maj, n: 0 }, dv, j0), hJour({ maj: SQ.dv.maj, n: 0 }, dv, j1b));
  }
  const sa = dans(SQ.sa); if (sa) pose("m", hJour(SQ.sa, sa, j0), hJour(SQ.sa, sa, j1b));
  const hf = SQ.hf?.[id]; if (hf?.h?.length) pose("f", hDate(hf.h, j0), hDate(hf.h, j1b));
}
// PB's Biggest Gainers & Fallers de la séquence (Mitch, 4 déc. 2026 : « une grille, tous les joueurs d'un axe, toutes
// les In House stats de l'autre, chaque case = son gain ou sa chute sur la période choisie ») : le tri par colonne
// (touche son titre : les plus gros gains d'abord, re-touche : les plus grosses chutes)
const SQ_GR = {
  j: [["dh", "PB Heat %", "PBHI", "pc"], ["dd", "PB Dominance", "PBDR", "pc"], ["di", "PB Intimidation", "PBIR", "pc"], ["dn", "PB Player DNA", "PBDNA", "cent"],
      ["dm", "PB Market Value", "PBMV", "m"], ["dp", "PB Season Proj.", "PBSP", "pts"], ["dv", "PB Dev %", "PBDV", "pc"], ["df", "PB HOF Probs", "PBHF", "prob"]],
  g: [["dh", "PB Heat %", "PBHI", "pc"], ["dg", "PB Goalie Conf.", "PBGC", "pc"], ["dd", "PB Dominance", "PBDR", "pc"], ["dm", "PB Market Value", "PBMV", "m"], ["df", "PB HOF Probs", "PBHF", "prob"]],
  // l'équipe : nos probs et stats PB avant/après, puis la séquence contre sa saison (par match, en %)
  e: [["dd", "PB Dominance", "PBDR", "pc"], ["ds", L("Séries", "Playoffs"), "PB SIM", "prob"], ["dc", L("Coupe", "Cup"), "PB SIM", "prob"], ["dq", L("Rang projeté", "Proj. rank"), "PB SIM", "rang", 1],
      ["dpp", L("% des pts", "Pts %"), L("vs saison", "vs season"), "pctp"], ["dbp", L("Buts pour", "Goals for"), L("/match", "/game"), "pm"], ["dbc", L("Buts contre", "Goals against"), L("/match", "/game"), "pm", 1],
      ["dxg", "PBxG %", L("vs saison", "vs season"), "pctp"], ["dtr", L("% tirs", "Sh%"), L("vs saison", "vs season"), "pctp"], ["dar", L("% arrêts", "Sv%"), L("vs saison", "vs season"), "pctp"],
      ["dan", L("Av. num.", "PP%"), L("vs saison", "vs season"), "pctp"], ["ddn", L("Dés. num.", "PK%"), L("vs saison", "vs season"), "pctp"]],
  // le coach : les 2 morceaux de son PB Coach Boost (le contrôle du jeu, les résultats) sur la séquence contre sa saison
  c: [["dpp", L("% des pts", "Pts %"), L("vs saison", "vs season"), "pctp"], ["dxg", L("Contrôle du jeu", "Game control"), L("PBxG %, vs saison", "PBxG %, vs season"), "pctp"],
      ["dres", L("Résultats", "Results"), L("(B − PBxG)/match", "(G − PBxG)/game"), "pm"]] };
// La ligne de l'équipe et celle de son coach : la séquence (t) contre sa saison (t.saison), nos probs avant/après
function sqEqLignes(t, s0, s1, eq = SQ.eq){
  const s = t.saison;
  const fr = (a, b) => a != null && b != null ? a - b : null, pm = (o, k) => o.n ? o[k] / o.n : null;
  const cs = (D?.coupe?.equipes || []).find(x => x.t === eq) || {};
  const auJour = (c, jour) => { if (!c?.length || !D?.date || !jour) return null; const j = Math.round((new Date(D.date + "T12:00") - new Date(jour + "T12:00")) / 864e5), i = c.length - 1 - Math.max(0, j); return i >= 0 && i < c.length ? c[i] : null; };
  const c0 = auJour(cs.courbe, t.d0), c1 = auJour(cs.courbe, t.apres), q0 = auJour(cs.hc, t.d0), q1 = auJour(cs.hc, t.apres);
  const sxp = s.nx ? s.xp / (s.xp + s.xc) : null, txp = t.xpc;
  const res = (o) => o.nx ? ((o.bp - o.bc) - (o.xp - o.xc)) / o.n : null;
  const spp = s.n ? (2 * s.v + s.p) / (2 * s.n) : null;
  const e = { id: eq, n: nomEq(eq), dd: t.dd, ds: fr(s1, s0), dc: fr(c1, c0), dq: fr(q1, q0),
    dpp: fr(t.ptsp, spp), dbp: fr(pm(t, "bp"), pm(s, "bp")), dbc: fr(pm(t, "bc"), pm(s, "bc")),
    dxg: fr(txp, sxp), dtr: fr(t.tirsp, s.tirsp), dar: fr(t.arr, s.arr), dan: fr(t.anp, s.anp), ddn: fr(t.dnp, s.dnp),
    // avant -> après de chaque case (nos probs : le matin d'avant, celui d'après ; le reste : sa saison, la séquence)
    dav: t.dav, dap: t.dap, sav: s0, sap: s1, cav: c0, cap: c1, qav: q0, qap: q1, ppav: spp, ppap: t.ptsp, bpav: pm(s, "bp"), bpap: pm(t, "bp"),
    bcav: pm(s, "bc"), bcap: pm(t, "bc"), xgav: sxp, xgap: txp, trav: s.tirsp, trap: t.tirsp, arav: s.arr, arap: t.arr, anav: s.anp, anap: t.anp, dnav: s.dnp, dnap: t.dnp };
  const co = (SQ.co || []).filter(x => x.eq === eq).map(x => ({ id: "c:" + x.id, n: x.n, coach: x.id, dpp: e.dpp, dxg: e.dxg, dres: fr(res(t), res(s)),
    ppav: e.ppav, ppap: e.ppap, xgav: e.xgav, xgap: e.xgap, resav: res(s), resap: res(t) }));
  return { e, co };
}
function sqGrCase(v, u, inv){
  if (v == null) return `<td class="sg-0">–</td>`;
  if (u === "pctp" || u === "pm" || u === "rang"){  // une fraction en points de % (0,05 -> +5,0) ; un par-match (+0,45) ; un rang (+1,5)
    const z = u === "pctp" ? v * 100 : v, bon = inv ? z < 0 : z > 0;
    const tx = `${z > 0 ? "+" : z < 0 ? "−" : ""}${Math.abs(z).toFixed(u === "pm" ? 2 : 1).replace(".", EN ? "." : ",")}`;
    const fort = u === "pm" ? Math.abs(z) >= 0.5 : u === "rang" ? Math.abs(z) >= 2 : Math.abs(z) >= 5;
    return `<td class="${z === 0 ? "sg-0" : bon ? "sg-up" : "sg-dn"}${fort ? " sg-f" : ""}">${tx}</td>`;
  }
  // (PB Market Value : la courbe est en dizaines de milliers de $ ; 1978 = 19,78 M$)
  const z = u === "m" ? v / 100 : u === "prob" ? v * 100 : v;
  const tx = u === "m" ? `${z > 0 ? "+" : z < 0 ? "−" : ""}${EN ? "$" + Math.abs(z).toFixed(2) + "M" : Math.abs(z).toFixed(2).replace(".", ",") + " M$"}`
    : u === "cent" ? `${z > 0 ? "+" : z < 0 ? "−" : ""}${Math.abs(z).toFixed(1).replace(".", EN ? "." : ",")}`
    : u === "pts" ? `${z > 0 ? "+" : z < 0 ? "−" : ""}${Math.abs(Math.round(z))} pts`
    : u === "prob" ? `${z > 0 ? "+" : z < 0 ? "−" : ""}${Math.abs(z).toFixed(1).replace(".", EN ? "." : ",")}`
    : `${z > 0 ? "+" : z < 0 ? "−" : ""}${Math.abs(Math.round(z))}`;
  const fort = u === "m" ? Math.abs(z) >= 0.25 : u === "pts" ? Math.abs(z) >= 3 : u === "prob" ? Math.abs(z) >= 2 : Math.abs(z) >= 10;
  return `<td class="${z > 0 ? "sg-up" : z < 0 ? "sg-dn" : "sg-0"}${fort ? " sg-f" : ""}">${tx}</td>`;
}
// Les valeurs avant/après d'une case (Mitch, 5 déc. 2026 : « ajoute dans la grille les avant après »)
function sqVal(v, u){
  if (v == null) return "–";
  const d = (n, k) => n.toFixed(k).replace(".", EN ? "." : ",");
  return sqVal0(v, u, d).replace(/^-/, "−");
}
function sqVal0(v, u, d){
  return u === "pc" ? `${Math.round(v)}${EN ? "%" : " %"}` : u === "cent" ? d(v, 1) : u === "m" ? (EN ? "$" + d(v / 100, 1) + "M" : d(v / 100, 1) + " M$")
    : u === "pts" ? `${Math.round(v)}` : u === "prob" ? `${d(v * 100, 1)}${EN ? "%" : " %"}` : u === "pctp" ? `${d(v * 100, 1)}${EN ? "%" : " %"}` : u === "pm" ? d(v, 2) : u === "rang" ? d(v, 1) : String(v);
}
// (maquette A choisie : l'écart en gros, l'avant → après en petit dessous ; partout pareil, vedettes comprises.
// La clé : la colonne « dh » -> x.hav / x.hap ; pour l'équipe et le coach, « avant » = sa saison, « après » = la séquence)
function sqGrCase2(x, c, u, inv){
  const k = c.slice(1), av = x[k + "av"], ap = x[k + "ap"], td = sqGrCase(x[c], u, inv);
  return av == null && ap == null ? td : td.replace(/<\/td>$/, `<small class="sg-aa">${sqVal(av, u)} → ${sqVal(ap, u)}</small></td>`);
}
function sqVedette(x, t){
  const g = x.pos === "G";
  const cols = SQ_GR[g ? "g" : "j"].filter(([c]) => x[c] != null);
  const lig = g ? L(`${x.pj} départ${x.pj > 1 ? "s" : ""}, ${x.v} victoire${x.v > 1 ? "s" : ""}, ${x.sv == null ? "–" : sv3(x.sv)} d'arrêts${x.gsax != null ? `, ${x.gsax >= 0 ? "+" : "−"}${nF(Math.abs(x.gsax), 1)} buts sauvés vs PBxG` : ""}`,
                  `${x.pj} start${x.pj > 1 ? "s" : ""}, ${x.v} win${x.v > 1 ? "s" : ""}, ${x.sv == null ? "–" : sv3(x.sv)} save %${x.gsax != null ? `, ${x.gsax >= 0 ? "+" : "−"}${nF(Math.abs(x.gsax), 1)} goals saved vs PBxG` : ""}`)
    : L(`${x.pts} pt${x.pts > 1 ? "s" : ""} (${x.b} B, ${x.a} A) en ${x.pj} match${x.pj > 1 ? "s" : ""}${x.sppj != null ? `, ${nF(x.ppj, 2)} par match contre ${nF(x.sppj, 2)} sur la saison` : ""} · ${x.tirs} tirs · ${nF(x.ixg, 1)} PBxG`,
        `${x.pts} pt${x.pts > 1 ? "s" : ""} (${x.b} G, ${x.a} A) in ${x.pj} game${x.pj > 1 ? "s" : ""}${x.sppj != null ? `, ${nF(x.ppj, 2)} per game vs ${nF(x.sppj, 2)} on the season` : ""} · ${x.tirs} shots · ${nF(x.ixg, 1)} PBxG`);
  return `<div class="rb-ved"><div class="rb-ved-h"><span class="wi-rond" style="${eqV(t.t || SQ.eq)}">${plaqueIn(x.no, x.n, g ? "G" : x.pos)}</span><div><small>${L("En vedette", "Featured")}</small><b>${String(x.n).replace(/</g, "&lt;")}</b></div></div>
    <p>${lig}</p>${cols.length ? `<div class="rb-ved-c">${cols.map(([c, nom, ab, u]) => `<span><small>${ab}</small><table><tr>${sqGrCase2(x, c, u)}</tr></table></span>`).join("")}</div>` : ""}</div>`;
}
function sqGrille(P, Gd, EL){
  const bloc = (rows, cols, titre, k) => {
    cols = cols.filter(([c]) => rows.some(x => x[c] != null));
    if (!rows.length || !cols.length) return "";
    const tri = SQ["gt" + k] && cols.some(c => c[0] === SQ["gt" + k]) ? SQ["gt" + k] : cols[0][0], asc = !!SQ["ga" + k];
    const V = SQ.veds || [];
    const R = rows.slice().sort((a, b) => { const ia = V.indexOf(a.id), ib = V.indexOf(b.id);          // les joueurs en vedette : en haut, dans l'ordre choisi
      if (ia >= 0 || ib >= 0) return (ia < 0 ? 1e9 : ia) - (ib < 0 ? 1e9 : ib);
      const va = a[tri], vb = b[tri]; if (va == null && vb == null) return 0; if (va == null) return 1; if (vb == null) return -1; return asc ? va - vb : vb - va; });
    // (sg-bloc : un bloc par grille, pour que le partage en fasse une image chacune)
    return `<div class="sg-bloc"><div class="dna-g">${titre}</div>
      <div class="sg-tab"><table><thead><tr><th>${k === "e" ? L("Équipe", "Team") : k === "c" ? "Coach" : k === "g" ? L("Gardien", "Goalie") : L("Joueur", "Player")}</th>${cols.map(([c, nom, ab]) => `<th data-sqg="${k}:${c}"${c === tri ? ` class="on"` : ""}>${nom}<small>${ab}</small>${c === tri ? (asc ? " ▼" : " ▲") : ""}</th>`).join("")}</tr></thead>
      <tbody>${R.map(x => `<tr${k === "e" || k === "c" ? (x.coach ? ` data-coach="${x.coach}"` : "") : ` data-rbj="${x.id}"`}${(SQ.veds || []).includes(x.id) ? ' class="sg-ved"' : ""}><td>${String(x.n).replace(/</g, "&lt;")}</td>${cols.map(([c, , , u, inv]) => sqGrCase2(x, c, u, inv)).join("")}</tr>`).join("")}</tbody></table></div></div>`;
  };
  return bloc(P, SQ_GR.j, L("PB's Biggest Gainers & Fallers · les patineurs", "PB's Biggest Gainers & Fallers · skaters"), "j")
    + bloc(Gd, SQ_GR.g, L("PB's Biggest Gainers & Fallers · les gardiens", "PB's Biggest Gainers & Fallers · goalies"), "g")
    + (EL ? bloc(EL.co, SQ_GR.c, L("PB's Biggest Gainers & Fallers · le coach", "PB's Biggest Gainers & Fallers · the coach"), "c")
        + bloc(Array.isArray(EL.e) ? EL.e : [EL.e], SQ_GR.e, L("PB's Biggest Gainers & Fallers · l'équipe", "PB's Biggest Gainers & Fallers · the team"), "e") : "")
    + `<p class="aide rb-aide-g" style="margin:0">${L("Chaque case : son gain ▲ ou sa chute ▼ sur la séquence choisie, du matin de son 1er match au matin d'après son dernier ; en petit, avant → après (pour l'équipe et le coach : sa saison → la séquence). Touche le titre d'une colonne pour trier (re-touche : les plus grosses chutes d'abord).",
      "Each cell: his gain ▲ or fall ▼ over the chosen stretch, from the morning of his first game to the morning after his last; in small, before → after (for the team and the coach: its season → the stretch). Tap a column title to sort (tap again: the biggest falls first).")}</p>`;
}
// Une équipe du rapport : son texte, qui produit, qui est froid, ses joueurs, ses lignes équipe/coach
// L'histoire de la séquence (Mitch, 5 déc. 2026 : « le report, scripte-le pour qu'il raconte une histoire tout seul ;
// je veux voir clairement le stretch de games sélectionné seulement » ; « blindé : le plus de stats possible » ; « Slaf en
// a mis 2 mais ça veut pas tout dire, il a été critiqué » ; « va chercher les nouvelles entre les matchs : l'échange de
// Larkin »). Tout vient SEULEMENT des matchs choisis (la saison sert de repère en petit) :
//   le titre, les matchs en pastilles, le récit (le fil, ce qui s'est passé entre les matchs, le tournant, pourquoi —
//   les facteurs comptés en buts —, les visages — les points ET le jeu : PB Heat, PB Dominance, le temps de glace —,
//   devant le filet, la facture), puis le bilan en tuiles, match par match, les meneurs, les gardiens.
const sqMin = (m) => m == null ? "–" : `${Math.floor(m)}:${String(Math.round((m - Math.floor(m)) * 60)).padStart(2, "0")}`;
const sqRondes = { first: 1, second: 2, third: 3, fourth: 4, fifth: 5, sixth: 6, seventh: 7 };
function sqTrxTxt(x, eq){
  const d = (x.desc || {})[eq] || Object.values(x.desc || {})[0] || "";
  const choix = (t) => t.replace(/(\d{4}) (first|second|third|fourth|fifth|sixth|seventh)-round (pick|selection)/gi, (_, a, r) => L(`un choix de ${sqRondes[r.toLowerCase()]}${sqRondes[r.toLowerCase()] === 1 ? "re" : "e"} ronde ${a}`, `a ${a} round-${sqRondes[r.toLowerCase()]} pick`))
    .replace(/\b(?:[CGDF]|LW|RW|LD|RD)\s+(?=[A-Z])/g, "").replace(/\s+and\s+(?:a\s+)?/g, ", ").replace(/,\s*,/g, ",");
  if (x.g === "echange"){
    const m = d.match(/Acquired (.+?) (?:in a trade )?(?:from|with) ([A-Z][\w. ]+?) (?:in exchange for|for):? (.+?)\.?$/);
    const autre = (x.eqs || []).find(e => e !== eq);
    if (m) return L(`échange avec ${nomEq(autre || "")} : arrivent ${choix(m[1])} ; partent ${choix(m[3])}`, `trade with ${nomEq(autre || "")}: in, ${choix(m[1])}; out, ${choix(m[3])}`);
  }
  const pos = (t) => t.replace(/\b(?:[CGDF]|LW|RW|LD|RD)\s+(?=[A-Z])/g, "");
  if (x.res) return pos(EN ? x.res.en : x.res.fr);
  if (EN) return pos(d);
  // les tournures courantes des avis de la LNH, en français (le reste reste tel quel)
  const fr = pos(d).replace(/\.$/, "")
    .replace(/^Activated (.+?)(?: from (?:the )?injured reserve)?$/, "réactive $1 (retour au jeu)")
    .replace(/^Placed (.+?) on (?:the )?(?:long-term )?injured reserve(?:.*)$/, "place $1 sur la liste des blessés")
    .replace(/^Reinstated (.+?) from (?:the )?(?:non-roster )?injured(?: reserve| list)?(?: and (?:re)?assigned (?:him|them) to (.+))?$/, (_, a, b2) => `réintègre ${a} (retour de blessure)${b2 ? ", cédé à " + b2.replace("(AHL)", "(LAH)") : ""}`)
    .replace(/^Recalled (.+?) from (.+)$/, (_, a, b2) => `rappelle ${a} de ${b2.replace("(AHL)", "(LAH)")}`)
    .replace(/^(?:Assigned|Reassigned) (.+?) to (.+)$/, (_, a, b2) => `cède ${a} à ${b2.replace("(AHL)", "(LAH)")}`)
    .replace(/^Loaned (.+?) to (.+)$/, (_, a, b2) => `prête ${a} à ${b2.replace("(AHL)", "(LAH)")}`)
    .replace(/^Signed (.+?) to (?:a )?(.+)$/, "met sous contrat $1 ($2)");
  return fr.replace(/ and /g, " et ");
}
function sqHistoire(eq, t, P, top, froid, s0, s1, CEN){
  const d = SQ.T[eq], M = d?.m || [], idx = [...sqSel(d)].sort((a, b) => a - b), G = idx.map(i => M[i]).filter(Boolean), s = t.saison;
  const nomE = nomEq(eq), n = G.length, ph = [];
  const vs = (m) => `${m[3] ? L("contre", "vs") : L("à", "at")} ${nomEq(m[2])}`, sc = (m) => `${m[4]}-${m[5]}${m[6] === "P" ? L(" (prol.)", " (OT)") : ""}`;
  const quand = (m) => dCourt(m[1]), gagne = (m) => m[6] === "V";
  const nm = (x) => ech(x.n.split(" · ")[0]);
  const pp = t.ptsp ?? 0;
  s.ptsp = s.n ? (2 * s.v + s.p) / (2 * s.n) : null; s.xpc = s.nx ? s.xp / (s.xp + s.xc) : null;
  // le titre : l'histoire en une ligne
  const titre = t.v === n && n > 1 ? L(`${nomE} : parfait, ${n} en ${n}`, `${nomE}: perfect, ${n} for ${n}`)
    : t.v === 0 ? L(`${nomE} : ${n} match${n > 1 ? "s" : ""}, aucune victoire`, `${nomE}: ${n} game${n > 1 ? "s" : ""}, no win`)
    : pp >= 0.7 ? L(`${nomE} en feu : ${t.v} victoires en ${n}`, `${nomE} on fire: ${t.v} wins in ${n}`)
    : pp <= 0.35 ? L(`${nomE} s'enlise : ${t.v} victoire${t.v > 1 ? "s" : ""} en ${n}`, `${nomE} sinking: ${t.v} win${t.v > 1 ? "s" : ""} in ${n}`)
    : L(`${nomE} en dents de scie : ${t.v}-${t.d}-${t.p}`, `${nomE} up and down: ${t.v}-${t.d}-${t.p}`);
  const strip = `<div class="rb-mx">${G.map(m => `<span class="rb-m ${m[6]}"><small>${quand(m)}</small><b>${m[3] ? "" : "@"}${m[2]}</b><i>${m[4]}-${m[5]}${m[6] === "P" ? L(" Pr", " OT") : ""}</i></span>`).join("")}</div>`;
  // Les nouvelles hors glace : de la veille du 1er match au dernier match (échanges, blessés, rappels)
  const veille = G[0] ? new Date(new Date(G[0][1] + "T12:00").getTime() - 864e5).toISOString().slice(0, 10) : "";
  const EV = (SQ.trxAll || []).filter(x => (x.eqs || []).includes(eq) && G.length && x.d >= veille && x.d <= G[n - 1][1]).sort((a, b) => a.d < b.d ? -1 : 1);
  // Le fil
  const seg = [];
  G.forEach(m => { const w = gagne(m); if (seg.length && seg[seg.length - 1].w === w) seg[seg.length - 1].m.push(m); else seg.push({ w, m: [m] }); });
  const segTxt = (sg) => {
    const nb = sg.m.length, bp = sg.m.reduce((a, m) => a + m[4], 0), bc = sg.m.reduce((a, m) => a + m[5], 0);
    if (nb === 1){ const m = sg.m[0]; return sg.w ? L(`une victoire de ${sc(m)} ${vs(m)} (${quand(m)})`, `a ${sc(m)} win ${vs(m)} (${quand(m)})`) : L(`une défaite de ${sc(m)} ${vs(m)} (${quand(m)})`, `a ${sc(m)} loss ${vs(m)} (${quand(m)})`); }
    return sg.w ? L(`${nb} victoires de suite (${bp} buts pour, ${bc} contre)`, `${nb} straight wins (${bp} goals for, ${bc} against)`)
      : L(`${nb} matchs sans victoire (${bp} buts pour, ${bc} contre)`, `${nb} games without a win (${bp} goals for, ${bc} against)`);
  };
  if (n){
    const morceaux = seg.map(segTxt);
    const dom = G.filter(m => m[3]), ext = G.filter(m => !m[3]), fi = (L_) => `${L_.filter(gagne).length}-${L_.filter(m => m[6] === "D").length}-${L_.filter(m => m[6] === "P").length}`;
    ph.push(`<b>${L("Le fil.", "The story.")}</b> ` + (morceaux.length === 1 ? L(`Du ${quand(G[0])} au ${quand(G[n - 1])} : ${morceaux[0]}.`, `From ${quand(G[0])} to ${quand(G[n - 1])}: ${morceaux[0]}.`)
      : L(`Ça part par ${morceaux[0]}, ${morceaux.slice(1, -1).map(x => "puis " + x).join(", ")}${morceaux.length > 2 ? ", " : ""}et ça finit par ${morceaux[morceaux.length - 1]}.`,
          `It starts with ${morceaux[0]}, ${morceaux.slice(1, -1).map(x => "then " + x).join(", ")}${morceaux.length > 2 ? ", " : ""}and it ends with ${morceaux[morceaux.length - 1]}.`))
      + " " + (morceaux.length === 1 ? L(`Fiche : ${t.v}-${t.d}-${t.p}.`, `Record: ${t.v}-${t.d}-${t.p}.`) : L(`Au total : ${t.v}-${t.d}-${t.p}, ${t.bp} buts pour, ${t.bc} contre.`, `In all: ${t.v}-${t.d}-${t.p}, ${t.bp} goals for, ${t.bc} against.`))
      + (dom.length && ext.length ? " " + L(`À domicile : ${fi(dom)} ; sur la route : ${fi(ext)}.`, `At home: ${fi(dom)}; on the road: ${fi(ext)}.`) : ""));
  }
  // Entre les matchs : les échanges d'abord ; et la fiche depuis
  const ech_ = EV.filter(x => x.g === "echange");
  if (ech_.length){
    const x = ech_[0], apres = G.filter(m => m[1] > x.d);
    ph.push(`<b>${L("Entre les matchs.", "Between games.")}</b> ` + L(`Le ${dCourt(x.d)}, ${sqTrxTxt(x, eq)}.`, `On ${dCourt(x.d)}, ${sqTrxTxt(x, eq)}.`)
      + (apres.length && apres.length < n ? " " + L(`Depuis : ${apres.filter(gagne).length}-${apres.filter(m => m[6] === "D").length}-${apres.filter(m => m[6] === "P").length}, ${apres.reduce((a, m) => a + m[4], 0)} buts pour, ${apres.reduce((a, m) => a + m[5], 0)} contre.`,
        `Since: ${apres.filter(gagne).length}-${apres.filter(m => m[6] === "D").length}-${apres.filter(m => m[6] === "P").length}, ${apres.reduce((a, m) => a + m[4], 0)} goals for, ${apres.reduce((a, m) => a + m[5], 0)} against.`) : ""));
  }
  // Le tournant
  if (n >= 3){
    const bon = pp >= 0.5, m = G.slice().sort((a, b) => bon ? (b[4] - b[5]) - (a[4] - a[5]) : (a[4] - a[5]) - (b[4] - b[5]))[0];
    if (m && (bon ? m[4] > m[5] : m[4] < m[5])) ph.push(`<b>${L("Le tournant.", "The turning point.")}</b> ` + (bon
      ? L(`Le ${quand(m)}, ${sc(m)} ${vs(m)}${m[7] ? `, ${m[7]} tirs contre ${m[8]}` : ""} : son meilleur match de la séquence.`, `On ${quand(m)}, ${sc(m)} ${vs(m)}${m[7] ? `, ${m[7]} shots to ${m[8]}` : ""}: its best game of the stretch.`)
      : L(`Le ${quand(m)}, ${sc(m)} ${vs(m)}${m[7] ? `, ${m[7]} tirs contre ${m[8]}` : ""} : le pire soir de la séquence.`, `On ${quand(m)}, ${sc(m)} ${vs(m)}${m[7] ? `, ${m[7]} shots to ${m[8]}` : ""}: the worst night of the stretch.`)));
  }
  // Pourquoi : chaque facteur en buts, les plus gros d'abord
  const F = [];
  if (t.nx) F.push({ v: t.xp - t.xc, txt: (v) => v >= 0 ? L(`il a contrôlé le jeu : ${nF(t.xp, 1)} buts attendus (PBxG) pour, ${nF(t.xc, 1)} contre`, `it controlled play: ${nF(t.xp, 1)} expected goals (PBxG) for, ${nF(t.xc, 1)} against`)
      : L(`il s'est fait dominer : ${nF(t.xp, 1)} buts attendus (PBxG) pour, ${nF(t.xc, 1)} contre`, `it got outplayed: ${nF(t.xp, 1)} expected goals (PBxG) for, ${nF(t.xc, 1)} against`) });
  if (t.nx) F.push({ v: t.bp - t.xp, txt: (v) => v >= 0 ? L(`l'attaque a été opportuniste (${t.bp} buts sur ${nF(t.xp, 1)} attendus)`, `the offense was opportunistic (${t.bp} goals on ${nF(t.xp, 1)} expected)`)
      : L(`l'attaque a manqué de finition (${t.bp} buts sur ${nF(t.xp, 1)} attendus)`, `the offense couldn't finish (${t.bp} goals on ${nF(t.xp, 1)} expected)`) });
  if (t.nx) F.push({ v: t.xc - t.bc, txt: (v) => v >= 0 ? L(`ses gardiens ont volé des buts (${t.bc} accordés sur ${nF(t.xc, 1)} attendus)`, `its goalies stole goals (${t.bc} allowed on ${nF(t.xc, 1)} expected)`)
      : L(`ses gardiens ont coulé (${t.bc} accordés sur ${nF(t.xc, 1)} attendus)`, `its goalies sank it (${t.bc} allowed on ${nF(t.xc, 1)} expected)`) });
  if (t.ppo || t.pko) F.push({ v: t.ppg - t.pkg, txt: (v) => v >= 0 ? L(`les unités spéciales ont aidé (${t.ppg} en ${t.ppo} avantages, ${t.pkg} accordé${t.pkg > 1 ? "s" : ""} en ${t.pko} désavantages)`, `special teams helped (${t.ppg} on ${t.ppo} power plays, ${t.pkg} allowed on ${t.pko} kills)`)
      : L(`les unités spéciales ont nui (${t.ppg} en ${t.ppo} avantages, ${t.pkg} accordé${t.pkg > 1 ? "s" : ""} en ${t.pko} désavantages)`, `special teams hurt (${t.ppg} on ${t.ppo} power plays, ${t.pkg} allowed on ${t.pko} kills)`) });
  const Fs = F.filter(f => Math.abs(f.v) >= 0.8).sort((a, b) => Math.abs(b.v) - Math.abs(a.v)).slice(0, 3);
  if (Fs.length) ph.push(`<b>${L("Pourquoi.", "Why.")}</b>` + Fs.map(f => `<span class="rb-li">${f.txt(f.v).replace(/^./, c => c.toUpperCase())}.</span>`).join(""));
  // Les visages : les points ET le jeu (PB Heat, PB Dominance, le temps de glace), un gars une fois
  const reg = P.filter(x => x.pj >= Math.max(2, Math.ceil(n / 2))), vu = new Set(), vis = [];
  const dit = (x, txt) => { if (x && !vu.has(x.id) && txt){ vu.add(x.id); vis.push(txt); } };
  const hTxt = (x) => x.hav != null && x.hap != null ? L(`son PB Heat ${x.dh >= 0 ? "est passé" : "a plongé"} de ${Math.round(x.hav)} % à ${Math.round(x.hap)} %`, `his PB Heat ${x.dh >= 0 ? "went" : "dropped"} from ${Math.round(x.hav)}% to ${Math.round(x.hap)}%`) : "";
  const dTxt = (x) => x.dav != null && x.dap != null && Math.abs(x.dd) >= 15 ? L(`son PB Dominance de ${Math.round(x.dav)} % à ${Math.round(x.dap)} %`, `his PB Dominance from ${Math.round(x.dav)}% to ${Math.round(x.dap)}%`) : "";
  const tTxt = (x) => x.stoipj != null && Math.abs(x.toipj - x.stoipj) >= 1.25 ? L(`son temps de glace ${x.toipj > x.stoipj ? "a monté" : "a baissé"} (${sqMin(x.stoipj)} → ${sqMin(x.toipj)} par match)`, `his ice time ${x.toipj > x.stoipj ? "went up" : "went down"} (${sqMin(x.stoipj)} → ${sqMin(x.toipj)} a game)`) : "";
  const et = (...a) => a.filter(Boolean).join(L(" et ", " and "));
  const cn = (x) => CEN?.out?.[x.id]?.c, moyC = (x) => { const c = cn(x); if (!c) return null; const v = SQ_DNA.map(([k]) => c[k]).filter(z => z != null); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; };
  const forts = (x, k = 3) => { const c = cn(x); return c ? SQ_DNA.filter(([kk]) => c[kk] != null).sort((a, b) => c[b[0]] - c[a[0]]).slice(0, k).map(([kk, , , fr, en]) => L(`${c[kk]}e en ${fr}`, `${c[kk]}th in ${en}`)).join(", ") : ""; };
  const faibles = (x, k = 2) => { const c = cn(x); return c ? SQ_DNA.filter(([kk]) => c[kk] != null).sort((a, b) => c[a[0]] - c[b[0]]).slice(0, k).map(([kk, , , fr, en]) => L(`${c[kk]}e en ${fr}`, `${c[kk]}th in ${en}`)).join(", ") : ""; };
  // 1) les points qui mentent : il produit, mais son jeu s'est effondré
  reg.filter(x => x.pts >= 2 && ((x.dh ?? 0) <= -25 || (x.dd ?? 0) <= -25)).sort((a, b) => (a.dh ?? 0) + (a.dd ?? 0) - (b.dh ?? 0) - (b.dd ?? 0)).slice(0, 1)
    .forEach(x => dit(x, L(`${nm(x)} a fait ${x.b} B, ${x.a} A, mais ${et(hTxt(x), dTxt(x), tTxt(x))}${faibles(x) ? ` (${faibles(x)} dans la ligue)` : ""} : les points cachent un jeu qui a reculé`, `${nm(x)} had ${x.b} G, ${x.a} A, but ${et(hTxt(x), dTxt(x), tTxt(x))}${faibles(x) ? ` (${faibles(x)} in the league)` : ""}: the points hide play that slipped`)));
  // 2) le meilleur pour vrai : le plus haut centile moyen contre la ligue (sinon : des points et un jeu qui tient)
  if (CEN) reg.filter(x => moyC(x) != null).sort((a, b) => moyC(b) - moyC(a)).slice(0, 1)
    .forEach(x => dit(x, L(`${nm(x)} a été le plus présent contre la ligue : ${forts(x)} (centiles, mêmes dates)${x.b === 0 && x.tirs >= n ? `, mais 0 but en ${x.tirs} tirs` : ""}`, `${nm(x)} stood out the most against the league: ${forts(x)} (percentiles, same dates)${x.b === 0 && x.tirs >= n ? `, but 0 goals on ${x.tirs} shots` : ""}`)));
  else reg.filter(x => x.pts >= 1 && (x.dh ?? 0) > -10).sort((a, b) => b.pts - a.pts || (b.dh ?? 0) - (a.dh ?? 0)).slice(0, 1)
    .forEach(x => dit(x, L(`${nm(x)} a été le plus solide (${x.b} B, ${x.a} A${x.hap != null ? `, PB Heat ${Math.round(x.hav ?? x.hap)} % → ${Math.round(x.hap)} %` : ""})`, `${nm(x)} was the steadiest (${x.b} G, ${x.a} A${x.hap != null ? `, PB Heat ${Math.round(x.hav ?? x.hap)}% → ${Math.round(x.hap)}%` : ""})`)));
  // 3) celui qui a le plus monté
  reg.filter(x => (x.dh ?? 0) >= 25).sort((a, b) => b.dh - a.dh).slice(0, 1).forEach(x => dit(x, L(`${nm(x)} a le plus monté : ${hTxt(x)}`, `${nm(x)} rose the most: ${hTxt(x)}`)));
  // 4) des tirs sans récompense
  P.filter(x => x.b === 0 && x.tirs >= 2 * n && x.pj >= n - 1).sort((a, b) => b.tirs - a.tirs).slice(0, 1)
    .forEach(x => dit(x, L(`${nm(x)} a tiré ${x.tirs} fois sans marquer (${nF(x.ixg, 1)} buts attendus)`, `${nm(x)} fired ${x.tirs} shots without scoring (${nF(x.ixg, 1)} expected goals)`)));
  // 5) l'éteint : le gros producteur de la saison qui a disparu
  froid.slice(0, 2).forEach(x => dit(x, L(`${nm(x)} s'est éteint : ${x.pts} pt${x.pts > 1 ? "s" : ""} en ${x.pj} (${nF(x.sppj, 2)} par match sur la saison)${hTxt(x) ? ", " + hTxt(x) : ""}`, `${nm(x)} went quiet: ${x.pts} pt${x.pts !== 1 ? "s" : ""} in ${x.pj} (${nF(x.sppj, 2)} a game over the season)${hTxt(x) ? ", " + hTxt(x) : ""}`)));
  // 6) la confiance du coach : le plus gros changement de temps de glace
  reg.filter(x => x.stoipj != null && Math.abs(x.toipj - x.stoipj) >= 1.5).sort((a, b) => Math.abs(b.toipj - b.stoipj) - Math.abs(a.toipj - a.stoipj)).slice(0, 1)
    .forEach(x => dit(x, L(`${nm(x)} : ${tTxt(x)}`, `${nm(x)}: ${tTxt(x)}`)));
  // (une ligne par joueur : ça se lit d'un coup d'œil)
  if (vis.length) ph.push(`<b>${L("Les visages.", "The faces.")}</b>` + vis.map(v => `<span class="rb-li">${v.replace(/^./, c => c.toUpperCase())}.</span>`).join(""));
  // Devant le filet
  const gs = {};
  G.forEach(m => { if (!m[11]) return; const g = gs[m[11]] ||= { n: 0, v: 0, d: 0, p: 0, ga: 0, sa: 0, xc: 0, nx: 0 }; g.n++; g[m[6] === "V" ? "v" : m[6] === "P" ? "p" : "d"]++; g.ga += m[5]; g.sa += m[8] || 0; if (m[10] != null){ g.xc += m[10]; g.nx++; } });
  const GL = Object.entries(gs).sort((a, b) => b[1].n - a[1].n).map(([id, g]) => ({ id, nom: ech((d.g?.[id] || [id])[0]), ...g, sv: g.sa ? (g.sa - g.ga) / g.sa : null }));
  if (GL.length) ph.push(`<b>${L("Devant le filet.", "In net.")}</b> ` + GL.map(g => L(`${g.nom} : ${g.n} départ${g.n > 1 ? "s" : ""}, ${g.v}-${g.d}-${g.p}${g.sv != null ? `, ${sv3(g.sv)}` : ""}${g.nx ? `, ${sg(g.xc - g.ga, 1)} but${Math.abs(g.xc - g.ga) >= 2 ? "s" : ""} vs le PBxG` : ""}`,
    `${g.nom}: ${g.n} start${g.n !== 1 ? "s" : ""}, ${g.v}-${g.d}-${g.p}${g.sv != null ? `, ${sv3(g.sv)}` : ""}${g.nx ? `, ${sg(g.xc - g.ga, 1)} goals vs PBxG` : ""}`)).join(" ; ") + ".");
  // La facture
  if (s0 != null && s1 != null) ph.push(`<b>${L("La facture.", "The bill.")}</b> ` + L(`Ses chances de séries : ${pcTxt(s0)} avant, ${pcTxt(s1)} après.`, `Its playoff chances: ${pcTxt(s0)} before, ${pcTxt(s1)} after.`));
  // ---- Le bilan en tuiles (la séquence en gros, la saison en petit, vert/rouge = mieux/pire que sa saison)
  const tu = (lab, v, sv, mieux) => `<div class="rb-t"><small>${lab}</small><b>${v}</b><i class="${mieux == null ? "" : mieux ? "bon" : "mauvais"}">${L("saison", "season")} ${sv}</i></div>`;
  const pg = (a, b2) => b2 ? a / b2 : null, cmp = (a, b2, inv) => a == null || b2 == null || Math.abs(a - b2) < 1e-9 ? null : inv ? a < b2 : a > b2;
  const p3 = (x) => x == null ? "–" : nF(x * 100, 1) + (EN ? "%" : " %");
  const pdo = (x) => x.tirsp != null && x.arr != null ? nF((x.tirsp + x.arr) * 1000, 0) : "–";
  const board = `<div class="rb-tu">${[
    tu(L("Fiche", "Record"), `${t.v}-${t.d}-${t.p}`, `${s.v}-${s.d}-${s.p}`, null),
    tu(L("% des points", "Points %"), p3(t.ptsp), p3(s.ptsp), cmp(t.ptsp, s.ptsp)),
    tu(L("Buts pour / match", "Goals for / game"), nF(pg(t.bp, t.n), 2), nF(pg(s.bp, s.n), 2), cmp(pg(t.bp, t.n), pg(s.bp, s.n))),
    tu(L("Buts contre / match", "Goals against / game"), nF(pg(t.bc, t.n), 2), nF(pg(s.bc, s.n), 2), cmp(pg(t.bc, t.n), pg(s.bc, s.n), true)),
    tu(L("Différentiel", "Goal diff."), sg(t.bp - t.bc, 0), sg(s.bp - s.bc, 0), cmp(pg(t.bp - t.bc, t.n), pg(s.bp - s.bc, s.n))),
    tu(L("Tirs pour / match", "Shots for / game"), nF(pg(t.tp, t.n), 1), nF(pg(s.tp, s.n), 1), cmp(pg(t.tp, t.n), pg(s.tp, s.n))),
    tu(L("Tirs contre / match", "Shots against / game"), nF(pg(t.tc, t.n), 1), nF(pg(s.tc, s.n), 1), cmp(pg(t.tc, t.n), pg(s.tc, s.n), true)),
    tu(L("% de tir", "Shooting %"), p3(t.tirsp), p3(s.tirsp), cmp(t.tirsp, s.tirsp)),
    tu(L("% d'arrêts", "Save %"), t.arr == null ? "–" : sv3(t.arr), s.arr == null ? "–" : sv3(s.arr), cmp(t.arr, s.arr)),
    tu("PDO", pdo(t), pdo(s), cmp(t.tirsp + t.arr, s.tirsp + s.arr)),
    tu(L("PBxG pour / contre", "PBxG for / against"), t.nx ? `${nF(t.xp, 1)} / ${nF(t.xc, 1)}` : "–", s.nx ? `${nF(s.xp / s.nx * t.n, 1)} / ${nF(s.xc / s.nx * t.n, 1)}*` : "–", null),
    tu(L("% des PBxG", "PBxG share"), p3(t.xpc), p3(s.xpc), cmp(t.xpc, s.xpc)),
    tu(L("Avantage numérique", "Power play"), t.ppo ? `${t.ppg}/${t.ppo} · ${p3(t.anp)}` : "–", p3(s.anp), cmp(t.anp, s.anp)),
    tu(L("Désavantage", "Penalty kill"), t.pko ? `${t.pko - t.pkg}/${t.pko} · ${p3(t.dnp)}` : "–", p3(s.dnp), cmp(t.dnp, s.dnp)),
  ].join("")}</div><p class="aide" style="margin:0">${L("* au même nombre de matchs, à son rythme de la saison.", "* over the same number of games, at its season pace.")}</p>`;
  // ---- Match par match
  const etoile = (i) => { let b = null; for (const [id, [nj, , , Gj]] of Object.entries(d.j || {})){ const g = Gj.find(z => z[0] === i); if (g){ const pt = g[1] + g[2]; if (pt && (!b || pt > b.pt || (pt === b.pt && g[1] > b.b))) b = { n: nj, pt, b: g[1], a: g[2] }; } } return b; };
  const matchs = `<div class="rb-tab"><table><thead><tr><th>${L("Date", "Date")}</th><th>${L("Adv.", "Opp.")}</th><th>${L("Score", "Score")}</th><th>${L("Tirs", "Shots")}</th><th>PBxG</th><th>AN</th><th>${L("Gardien", "Goalie")}</th><th>${L("Le meilleur", "Top player")}</th></tr></thead><tbody>${idx.map(i => { const m = M[i]; if (!m) return ""; const e = etoile(i);
      return `<tr class="${m[6]}"><td>${quand(m)}</td><td>${m[3] ? "" : "@"}${m[2]}</td><td><b>${m[4]}-${m[5]}</b>${m[6] === "P" ? L(" Pr", " OT") : ""}</td><td>${m[7]}-${m[8]}</td><td>${m[9] != null ? `${nF(m[9], 1)}-${nF(m[10], 1)}` : "–"}</td><td>${m[13] != null ? `${m[12]}/${m[13]}` : "–"}</td><td>${m[11] ? ech(String((d.g?.[m[11]] || [m[11]])[0]).split(" ").slice(-1)[0]) : "–"}</td><td>${e ? `${ech(String(e.n).split(" ").slice(-1)[0])} ${e.b}+${e.a}` : "–"}</td></tr>`; }).join("")}</tbody></table></div>`;
  // ---- Les nouvelles de la séquence (au complet)
  const nouvelles = EV.length ? `<div class="rb-ev">${EV.map(x => `<p><b>${dCourt(x.d)}</b> · ${sqTrxTxt(x, eq)}</p>`).join("")}</div>` : "";
  return { titre, strip, ph, board, matchs, nouvelles, GL };
}
// La DNA de la séquence (Mitch, 5 déc. 2026 : « sors les centiles des gars durant la séquence, impressionne-moi ») :
// chaque joueur contre TOUS les joueurs de la ligue de sa position (attaquants / défenseurs) sur les MÊMES dates
// (au moins la moitié des matchs) : par match, ses points, buts, passes, tirs, buts attendus (PBxG), temps de glace,
// mises en échec, tirs bloqués ; et son % de tir. Le centile : la part de la ligue qu'il dépasse.
const sqToutesLa = () => Object.keys(SQ.idx?.equipes || {}).every(t => SQ.T[t]);
const SQ_DNA = [["pts", "PTS", "PTS", "points", "points"], ["b", "B", "G", "buts", "goals"], ["a", "A", "A", "passes", "assists"], ["tirs", "TIRS", "SOG", "tirs", "shots"],
  ["ixg", "PBxG", "PBxG", "buts attendus", "expected goals"], ["toi", "TG", "TOI", "temps de glace", "ice time"], ["mee", "MÉ", "HIT", "mises en échec", "hits"],
  ["bloq", "TB", "BLK", "tirs bloqués", "blocked shots"], ["shp", "% TIR", "SH%", "% de tir", "shooting %"]];
function sqCentiles(d0, d1, n){
  if (!sqToutesLa()) return null;
  const min = Math.max(2, Math.ceil(n / 2)), pool = { F: [], D: [] }, par = {};
  for (const t of Object.keys(SQ.idx.equipes)){
    const d = SQ.T[t]; if (!d) continue;
    const dans = new Set((d.m || []).map((m, i) => m[1] >= d0 && m[1] <= d1 ? i : -1).filter(i => i >= 0));
    for (const [id, [nj, pos, , Gj]] of Object.entries(d.j || {})){
      const r = { pj: 0, pts: 0, b: 0, a: 0, tirs: 0, ixg: 0, toi: 0, mee: 0, bloq: 0 };
      Gj.forEach(g => { if (!dans.has(g[0])) return; r.pj++; r.b += g[1]; r.a += g[2]; r.pts += g[1] + g[2]; r.tirs += g[3]; r.toi += g[4] || 0; r.mee += g[5] || 0; r.bloq += g[7] || 0; r.ixg += g[9] || 0; });
      if (r.pj < min) continue;
      const v = { pts: r.pts / r.pj, b: r.b / r.pj, a: r.a / r.pj, tirs: r.tirs / r.pj, ixg: r.ixg / r.pj, toi: r.toi / r.pj, mee: r.mee / r.pj, bloq: r.bloq / r.pj, shp: r.tirs >= 5 ? r.b / r.tirs : null };
      const g = pos === "D" ? "D" : "F"; pool[g].push(v); par[id] = { g, v };
    }
  }
  const cent = (g, k, x) => { const L_ = pool[g].map(v => v[k]).filter(z => z != null); if (x == null || !L_.length) return null; let a = 0, e = 0; L_.forEach(z => { if (z < x) a++; else if (z === x) e++; }); return Math.round(100 * (a + e / 2) / L_.length); };
  const out = {};
  for (const [id, { g, v }] of Object.entries(par)){ out[id] = { g, c: Object.fromEntries(SQ_DNA.map(([k]) => [k, cent(g, k, v[k])])) }; }
  return { out, nF_: pool.F.length, nD: pool.D.length, min };
}
function sqDnaHTML(P, nm, t, duo){
  if (!sqToutesLa()) return `<p class="aide" style="margin:0">${L("Les centiles de la ligue se chargent…", "League percentiles loading…")}</p>`;
  const C = sqCentiles(t.d0, t.d1, t.n); if (!C) return "";
  const rows = P.map(x => ({ x, c: C.out[x.id]?.c })).filter(r => r.c);
  rows.forEach(r => { const v = SQ_DNA.map(([k]) => r.c[k]).filter(z => z != null); r.moy = v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length) : null; });
  rows.sort((a, b) => (b.moy ?? -1) - (a.moy ?? -1));
  const pill = (v) => v == null ? `<td class="rb-c">–</td>` : `<td class="rb-c"><span style="--c:${v >= 80 ? "#1F9D55" : v >= 60 ? "#7CC36E" : v >= 40 ? "#9AA5B1" : v >= 20 ? "#F0A04B" : "#D64545"}">${v}</span></td>`;
  const best = rows[0], worst = rows[rows.length - 1];
  const tete = best && worst && best !== worst ? `<p style="margin:0">${L(`Contre toute la ligue sur les mêmes dates (${C.nF_} attaquants, ${C.nD} défenseurs) : ${nm(best.x)} est le plus haut (${best.moy}e centile en moyenne), ${nm(worst.x)} le plus bas (${worst.moy}e).`,
    `Against the whole league over the same dates (${C.nF_} forwards, ${C.nD} defensemen): ${nm(best.x)} ranks highest (${best.moy}th percentile on average), ${nm(worst.x)} lowest (${worst.moy}th).`)}</p>` : "";
  return `${tete}<div class="rb-tab"><table class="rb-dna"><thead><tr><th>${L("Joueur", "Player")}</th><th>${L("MOY.", "AVG")}</th>${SQ_DNA.map(([, fr, en]) => `<th>${L(fr, en)}</th>`).join("")}</tr></thead><tbody>${rows.map(r => `<tr><td>${nm(r.x)} <small>${r.x.pos === "D" ? "D" : "A"}</small></td>${pill(r.moy)}${SQ_DNA.map(([k]) => pill(r.c[k])).join("")}</tr>`).join("")}</tbody></table></div>
    <p class="aide" style="margin:0">${L(`Centile : la part des joueurs de sa position qu'il dépasse, par match, sur les mêmes dates (au moins ${C.min} matchs). % de tir : 5 tirs et plus.`, `Percentile: the share of players at his position he beats, per game, over the same dates (at least ${C.min} games). Sh%: 5+ shots.`)}</p>`;
}
// Les meneurs de la séquence : le top 3 de chaque stat (les joueurs des deux équipes en duel)
function sqMeneurs(P, nm, n){
  const reg = P.filter(x => x.pj >= Math.max(1, Math.ceil(n / 2)));
  const C = [[L("Points", "Points"), x => x.pts, v => v], [L("Buts", "Goals"), x => x.b, v => v], [L("Passes", "Assists"), x => x.a, v => v],
    [L("Tirs", "Shots"), x => x.tirs, v => v], [L("Buts attendus (PBxG)", "Expected goals (PBxG)"), x => x.ixg, v => nF(v, 1)],
    [L("Temps de glace / match", "Ice time / game"), x => x.toipj, v => sqMin(v), reg], [L("Mises en échec", "Hits"), x => x.mee, v => v],
    [L("Tirs bloqués", "Blocked shots"), x => x.bloq, v => v], [L("Buts en avantage", "Power-play goals"), x => x.bpp, v => v],
    ["PB Heat % ▲", x => x.dh, v => sg(v), reg], ["PB Heat % ▼", x => x.dh == null ? null : -x.dh, v => sg(-v), reg]];
  return `<div class="rb-ld">${C.map(([lab, f, fmt, base]) => {
    const T3 = (base || P).filter(x => f(x) != null && f(x) > 0).sort((a, b) => f(b) - f(a)).slice(0, 3);
    return T3.length ? `<div class="rb-t"><small>${lab}</small>${T3.map((x, k) => `<span class="rb-ldl"><em>${k + 1}</em>${nm(x)} <b>${fmt(f(x))}</b></span>`).join("")}</div>` : "";
  }).join("")}</div>`;
}
// Ses matchs avec les autres équipes (les fichiers déjà chargés) : une séquence pendant un échange, le joueur échangé se
// compare à lui-même dans son ancienne (ou nouvelle) équipe, pas à ses quelques matchs ici (Mitch, 5 déc. 2026 :
// « faudrait voir la diff entre Dach MTL et Dach DET, pas entre Dach MTL et Dach MTL »)
function sqAilleurs(id, eq){
  return Object.entries(SQ.T || {}).filter(([e, d]) => e !== eq && d?.j?.[id]).map(([e, d]) => {
    const G = (d.j[id][3] || []).filter(g => g[4]); if (!G.length) return null;
    return { eq: e, pj: G.length, toi: G.reduce((s, g) => s + g[4], 0) / G.length, d0: d.m[G[0][0]]?.[1] || "" };
  }).filter(Boolean).sort((a, b) => b.pj - a.pj);
}
// Le temps de glace (Mitch, 5 déc. 2026 : « temps de glace des joueurs aussi ») : qui le coach envoie sur la glace pendant
// la séquence vs sa moyenne de la saison. La phrase nomme qui gagne et qui perd le plus de minutes ; le tableau, tout le monde.
function sqGlace(P, nm, n){
  const R = P.filter(x => x.pj && x.toipj).sort((a, b) => b.toipj - a.toipj); if (!R.length) return "";
  // l'échangé : son autre équipe, et dans quel ordre (avant / après) selon la date de son premier match là-bas
  const TR = {}; R.forEach(x => { const o = sqAilleurs(x.id, x.eq)[0]; if (!o) return; const ici = SQ.T[x.eq]?.m?.[x.pg[0]?.[0]]?.[1] || "";
    TR[x.id] = { o, avant: o.d0 < ici }; });
  const ecT = (x) => { const t = TR[x.id]; return t.avant ? x.toipj - t.o.toi : t.o.toi - x.toipj; };
  const ec = (x) => TR[x.id] ? ecT(x) : x.stoipj == null || x.spj <= x.pj ? null : x.toipj - x.stoipj, reg = R.filter(x => x.pj >= Math.max(1, Math.ceil(n / 2)) && ec(x) != null);
  const regI = reg.filter(x => !TR[x.id]), up = regI.slice().sort((a, b) => ec(b) - ec(a))[0], dn = regI.slice().sort((a, b) => ec(a) - ec(b))[0];
  const m = (v) => Math.abs(v) < 1 / 120 ? "0:00" : `${v >= 0 ? "+" : "−"}${sqMin(Math.abs(v))}`;
  const ph = [up && ec(up) >= 1 ? L(`${nm(up)} gagne le plus de terrain (${m(ec(up))} par match, ${sqMin(up.stoipj)} → ${sqMin(up.toipj)})`, `${nm(up)} gains the most (${m(ec(up))} per game, ${sqMin(up.stoipj)} → ${sqMin(up.toipj)})`) : "",
    dn && ec(dn) <= -1 ? L(`${nm(dn)} en perd le plus (${m(ec(dn))}, ${sqMin(dn.stoipj)} → ${sqMin(dn.toipj)})`, `${nm(dn)} loses the most (${m(ec(dn))}, ${sqMin(dn.stoipj)} → ${sqMin(dn.toipj)})`) : ""].filter(Boolean);
  const mx = R[0].toipj, ech_ = R.filter(x => TR[x.id]).map(x => { const t = TR[x.id], a = t.avant ? [t.o.eq, t.o.toi] : [x.eq, x.toipj], b = t.avant ? [x.eq, x.toipj] : [t.o.eq, t.o.toi];
    return L(`${nm(x)} passe de ${sqMin(a[1])} (${a[0]}) à ${sqMin(b[1])} (${b[0]})`, `${nm(x)} goes from ${sqMin(a[1])} (${a[0]}) to ${sqMin(b[1])} (${b[0]})`); });
  return `<p style="margin:0">${L(`${nm(R[0])} est le plus utilisé (${sqMin(R[0].toipj)} par match)`, `${nm(R[0])} is used the most (${sqMin(R[0].toipj)} per game)`)}${ph.length ? L(" ; ", "; ") + ph.join(L(" ; ", "; ")) : ""}.</p>
    ${ech_.length ? `<p style="margin:0"><b>${L("L'échange", "The trade")}</b> : ${ech_.join(L(" ; ", "; "))}.</p>` : ""}
    <div class="rb-tab"><table class="rb-tg"><thead><tr><th>${L("Joueur", "Player")}</th><th>${L("PJ", "GP")}</th><th>${L("Séquence", "Stretch")}</th><th>${L("Comparé à", "Compared to")}</th><th>${L("Écart", "Diff.")}</th></tr></thead><tbody>${R.map(x => { const e = ec(x), t = TR[x.id];
      return `<tr><td>${nm(x)} <small>${x.pos === "D" ? "D" : "A"}</small></td><td>${x.pj}</td><td><span class="rb-tgb" style="--w:${Math.round(x.toipj / mx * 100)}"></span>${sqMin(x.toipj)}</td><td>${t ? (t.avant ? `${t.o.eq} ${sqMin(t.o.toi)} →` : `→ ${t.o.eq} ${sqMin(t.o.toi)}`) : e == null ? "–" : sqMin(x.stoipj)}</td><td class="${e == null || Math.abs(e) < .5 ? "" : e > 0 ? "bon" : "mal"}">${e == null ? "–" : m(e)}</td></tr>`; }).join("")}</tbody></table></div>`;
}
// Devant le filet : chaque partant, ses matchs de la séquence (sa fiche, % d'arrêts, buts sauvés vs le PBxG) + PB Goalie Confidence
function sqGardiens(A, Gd, duo){
  const lignes = A.flatMap(a => a.GL.map(g => ({ ...g, eq: a.eq })));
  return `<div class="rb-tab"><table><thead><tr><th>${L("Gardien", "Goalie")}</th><th>${L("Dép.", "GS")}</th><th>${L("Fiche", "Record")}</th><th>${L("% arr.", "Sv%")}</th><th>${L("Moy.", "GAA")}</th><th>${L("vs PBxG", "vs PBxG")}</th><th>PB Goalie Conf.</th></tr></thead><tbody>${lignes.map(g => {
    const c = Gd.find(z => String(z.id) === String(g.id));
    return `<tr><td>${g.nom}${duo ? ` · ${g.eq}` : ""}</td><td>${g.n}</td><td>${g.v}-${g.d}-${g.p}</td><td>${g.sv != null ? sv3(g.sv) : "–"}</td><td>${nF(g.ga / g.n, 2)}</td><td>${g.nx ? sg(g.xc - g.ga, 1) : "–"}</td><td>${c?.gap != null ? `${c.gav != null ? pbN(c.gav) + " → " : ""}${pbN(c.gap)}` : "–"}</td></tr>`;
  }).join("")}</tbody></table></div>`;
}
function sqRapEq(eq, t, s0, s1){
  const d = SQ.T[eq], J = sqJoueurs(eq, d, sqSel(d)), P = J.filter(x => x.pos !== "G"), Gd = J.filter(x => x.pos === "G"), s = t.saison;
  const top = P.slice().sort((a, b) => b.pts - a.pts || b.b - a.b).filter(x => x.pts > 0).slice(0, 4);
  const min = Math.max(2, Math.ceil(t.n / 2));
  const froid = P.filter(x => x.pj >= min && x.sppj >= 0.5 && x.ppj < x.sppj * 0.6 && !top.some(y => y.id === x.id)).sort((a, b) => (b.sppj - b.ppj) - (a.sppj - a.ppj)).slice(0, 3);
  const H = sqHistoire(eq, t, P, top, froid, s0, s1, sqCentiles(t.d0, t.d1, t.n));
  return { eq, t, s0, s1, P, Gd, ...H, top, froid, EL: sqEqLignes(t, s0, s1, eq) };
}
// Le rapport (Mitch, 5 déc. 2026 : « j'aimerais qu'on puisse comparer 2 équipes ») : avec « Comparer à », les deux
// équipes sur les mêmes dates : le texte de chacune, qui produit et qui est froid de chaque bord, et des grilles
// communes (les joueurs des deux, l'équipe et le coach avec une ligne chacun) pour les trier ensemble.
function sqRapport(t, s0, s1){
  SQ.dd = [t.d0, t.d1];                                // les dates exactes, pour le lien partagé (sqLienPartage)
  const A = [sqRapEq(SQ.eq, t, s0, s1)];
  if (SQ.eq2 && SQ.T[SQ.eq2]){ const d2 = SQ.T[SQ.eq2], t2 = sqTot(SQ.eq2, d2, sqSel(d2)); if (t2.n) A.push(sqRapEq(SQ.eq2, t2, sqSeries(SQ.eq2, t2.d0), sqSeries(SQ.eq2, t2.apres))); }
  const duo = A.length > 1, EQ_DE = {};
  const tag = (x, eq) => { EQ_DE[x.id] = eq; return duo ? Object.assign({}, x, { n: `${x.n} · ${eq}` }) : x; };
  A.forEach(a => { a.P = a.P.map(x => tag(x, a.eq)); a.Gd = a.Gd.map(x => tag(x, a.eq)); });
  const P = A.flatMap(a => a.P), Gd = A.flatMap(a => a.Gd);
  const nf = (x) => x.n.split(" · ")[0], der = (x) => nf(x).split(" ").slice(-1)[0];
  const doubles = new Set(); { const vu = {}; [...P, ...Gd].forEach(x => { const k = der(x); if (vu[k] && vu[k] !== x.id) doubles.add(k); vu[k] = x.id; }); }
  const nm = (x) => ech(doubles.has(der(x)) ? `${nf(x)[0]}. ${der(x)}` : der(x)) + (duo ? ` (${EQ_DE[x.id]})` : "");
  const ln = (x, s_) => `<button type="button" class="rb-ln" data-rbj="${x.id}">${nm(x)} · ${s_}</button>`;
  const flp = (x, k) => `<span style="display:block">${nm(x)} · ${pbN(x[k + "av"])} → ${pbN(x[k + "ap"])}</span>`;
  const mvt = (k, dk) => { const H = P.filter(x => x[dk] != null); return [H.slice().sort((a, b) => b[dk] - a[dk]).filter(x => x[dk] > 0).slice(0, 3), H.slice().sort((a, b) => a[dk] - b[dk]).filter(x => x[dk] < 0).slice(0, 3)].map(L2 => L2.map(x => flp(x, k)).join("") || "–"); };
  const [hU, hD] = mvt("h", "dh"), [dU, dD] = mvt("d", "dd"), [iU, iD] = mvt("i", "di");
  // (Mitch, 4 déc. 2026 : « on sélectionne un joueur en plus, en vedette, pis c'est dans le report ; choisir le titre,
  // genre "Slaf ??? Es-tu sérieux toé là ???", pis c'est le titre sur l'image »). Les 2 choix ne sont pas dans l'image.
  const titreAuto = `${duo ? `${L("Rapport", "Report")} · ${A.map(a => nomEq(a.eq)).join(" vs ")}` : A[0].titre} · ${dCourt(t.d0)} → ${dCourt(t.d1)}${SQ.sp ? " · " + sqSpNom(SQ.sp) : ""}`;
  const choixV = [...P, ...Gd].slice().sort((a, b) => a.n.localeCompare(b.n));
  // plusieurs joueurs en vedette (Mitch : « pouvoir en highlighter plusieurs ») : ajoutés un par un, ✕ pour l'enlever
  SQ.veds = (SQ.veds || []).filter(id => choixV.some(x => x.id === id));
  const veds = SQ.veds.map(id => choixV.find(x => x.id === id));
  const deA = (x) => A.find(a => a.eq === EQ_DE[x.id]) || A[0];
  const EL = { e: A.map(a => a.EL.e), co: A.flatMap(a => a.EL.co) };
  // ---- Le rapport au style de la fiche d'équipe (Mitch, 11 déc. 2026 : « que le style des reports ressemble plus
  // aux pages de profils » ; « une seule page, faut que ce soit share friendly ») : l'entête aux couleurs de l'équipe,
  // 4 tuiles, « En bref », puis chaque partie en section de fiche (titre jaune, carte blanche, rangées avec plaque).
  // Une seule page de haut en bas, pas d'onglets : elle se partage d'un bloc.
  const ttl = (h) => { const m = /^<b>([^<]+)<\/b>\s*/.exec(h || ""); return m ? [m[1].replace(/[.:]\s*$/, ""), h.slice(m[0].length)] : ["", h]; };
  const parts = (a) => { const o = {}; a.ph.forEach(h => { const [k, c] = ttl(h); o[k] = c; }); return o; };
  const K = { fil: L("Le fil", "The story"), entre: L("Entre les matchs", "Between games"), tour: L("Le tournant", "The turning point"), pq: L("Pourquoi", "Why"),
    vis: L("Les visages", "The faces"), fac: L("La facture", "The bill") };
  const pa = A.map(parts);
  const sec = (t_, c_, em) => c_ ? `<section class="fen-s"><h3>${t_}${em ? ` <em>${em}</em>` : ""}</h3>${c_}</section>` : "";
  const parEq = (f) => A.map((a, k) => { const c_ = f(a, k); return c_ ? (duo ? `<h4 class="rb-h">${nomEq(a.eq)}</h4>` : "") + c_ : ""; }).join("");
  const bref = (c_) => c_ ? `<div class="fen-bref">${c_}</div>` : "";
  const nomL = (x) => ech(nf(x));
  const lj = (x, eq, sous, v, lib) => eqLigneJ(x.id, nomL(x), x.no, eq, x.pos || "", sous, v, lib);
  const R_ = { V: ["V", "W", "v"], D: ["D", "L", "d"], P: ["DP", "OTL", "dp"] };
  const forme = (a) => { const d_ = SQ.T[a.eq], M_ = d_?.m || [], I_ = [...sqSel(d_)].sort((x, y) => x - y);
    return `<div class="fen-forme">${I_.map(i => M_[i]).filter(Boolean).map(m => { const r_ = R_[m[6]] || R_.D;
      return `<i class="${r_[2]}" title="${dCourt(m[1])} · ${m[3] ? "vs" : "@"} ${m[2]}">${L(r_[0], r_[1])}<small>${m[4]}-${m[5]}</small><small>${m[2]}</small></i>`; }).join("")}</div>`; };
  const tuiles = (a) => { const t_ = a.t;
    return `<div class="wi-bio eq4"><div><small>${L("Fiche", "Record")}</small><b>${t_.v}-${t_.d}-${t_.p}</b></div><div><small>${L("Buts", "Goals")}</small><b>${t_.bp}-${t_.bc}</b></div>`
      + (t_.nx ? `<div><small>${L("% des PBxG", "PBxG %")}</small><b>${Math.round(100 * t_.xp / ((t_.xp + t_.xc) || 1))}${EN ? "%" : " %"}</b></div>` : `<div><small>${L("Tirs", "Shots")}</small><b>${t_.tp}-${t_.tc}</b></div>`)
      + (a.s1 != null ? `<div><small>${L("Séries", "Playoffs")}</small><b><span class="pbp">${Math.round(a.s1 * 100)}<i>%</i></span></b></div>`
        : `<div><small>${L("% des pts", "Pts %")}</small><b>${Math.round((t_.ptsp ?? 0) * 100)}${EN ? "%" : " %"}</b></div>`) + `</div>`; };
  const eq0 = A[0].eq, nomE0 = nomEq(eq0);
  const grosAuto = duo ? A.map(a => nomEq(a.eq)).join(" vs ") : (A[0].titre.startsWith(nomE0) ? A[0].titre.slice(nomE0.length).replace(/^\s*:?\s*/, "") : A[0].titre).replace(/^./, c => c.toUpperCase());
  const t0 = A[0].t, pp0 = t0.ptsp ?? 0, sp0 = t0.saison?.ptsp;
  const puce = duo ? "" : pp0 >= 0.7 ? `<i style="background:#D9462F">▲ ${L("En feu", "On fire")} · ${t0.v}-${t0.d}-${t0.p}</i>` : pp0 <= 0.35 ? `<i style="background:#3F7FD6">▼ ${L("Froid", "Cold")} · ${t0.v}-${t0.d}-${t0.p}</i>` : "";
  const puceS = duo ? "" : A[0].s0 != null && A[0].s1 != null ? `<i>${L("Séries", "Playoffs")} ${pcTxt(A[0].s0)} → ${pcTxt(A[0].s1)}</i>` : "";
  const tete = `<header class="a-logo"><div class="wi-hd"><div><b><small>${duo ? "" : nomE0 + " · "}PB Stretch Report</small><span class="rb-titre" data-auto="${grosAuto.replace(/"/g, "&quot;")}">${(SQ.titre || "").trim() ? String(SQ.titre).replace(/</g, "&lt;") : grosAuto}</span></b>
      <span>${dCourt(t.d0)} → ${dCourt(t.d1)} · <b>${t.n} ${L("matchs", "games")}</b>${SQ.sp ? " · " + sqSpNom(SQ.sp) : ""}</span>
      ${duo ? "" : `<span><b>${t0.v}-${t0.d}-${t0.p}</b> · ${t0.bp} ${L("buts pour", "goals for")}, ${t0.bc} ${L("contre", "against")}</span>`}
      ${duo || sp0 == null ? "" : `<span>${Math.round(pp0 * 100)}${EN ? "%" : " %"} ${L("des points", "of the points")} (${L("saison", "season")} ${Math.round(sp0 * 100)}${EN ? "%" : " %"})</span>`}
      ${puce || puceS ? `<span class="fen-chips">${puce}${puceS}</span>` : ""}</div></div>
      ${duo ? "" : `<img class="fen-logo" src="${LOGO_URL(eq0, false)}" alt="" onerror="this.remove()">`}</header>`;
  const enBref = parEq((a, k) => bref([pa[k][K.fil], pa[k][K.fac]].filter(Boolean).join(" ")));
  const gardiens = parEq((a) => a.GL.length ? `<div class="fen-ljs">${a.GL.map(g => { const c_ = a.Gd.find(z => String(z.id) === String(g.id)) || { id: g.id, n: g.nom, pos: "G" };
    return lj(c_, a.eq, `${g.n} ${L(`départ${g.n > 1 ? "s" : ""}`, `start${g.n !== 1 ? "s" : ""}`)} · ${g.v}-${g.d}-${g.p}${g.nx ? ` · ${sg(g.xc - g.ga, 1)} vs PBxG` : ""}`, g.sv != null ? sv3(g.sv) : "–", L("% arr.", "sv%")); }).join("")}</div>` : "");
  // Ouvert par un lien partagé (« …/r ») : la page montre juste le rapport (Mitch, 11 déc. 2026 : « hide le reste pis
  // montre juste ce qu'il y a dans le pop-up ») ; « Voir tout le Stretch Report » ramène le tableau et les filtres
  const solo = SQ.solo ? `<button type="button" class="rb-tout" data-rbtout>${L("Voir tout le Stretch Report (autres équipes, autres périodes)", "See the full Stretch Report (other teams, other periods)")} ›</button>` : "";
  return `<div class="rb-rap${SQ.solo ? " rb-solo" : ""}" id="rb-rap">
    <div class="wi-carte fen fen-eq rb-fiche" style="${eqV(eq0)}">${tete}
    ${duo ? A.map(a => `<h4 class="rb-h">${nomEq(a.eq)}</h4>${tuiles(a)}`).join("") : tuiles(A[0])}
    ${veds.length ? `<section class="fen-s">${veds.map(x => sqVedette(x, { t: deA(x).eq })).join("")}</section>` : ""}
    ${sec(L("En bref", "At a glance"), enBref)}
    ${sec(duo ? L("Les matchs", "The games") : L(`Les ${t.n} matchs`, `The ${t.n} games`), parEq(forme), duo ? "" : `${t0.v}-${t0.d}-${t0.p}`)}
    ${sec(K.pq, parEq((a, k) => bref(pa[k][K.pq])))}
    ${sec(K.tour, parEq((a, k) => bref(pa[k][K.tour])))}
    ${sec(K.entre, parEq((a, k) => bref(pa[k][K.entre])))}
    ${sec(K.vis, parEq((a, k) => bref(pa[k][K.vis])))}
    ${sec(L("Qui produit", "Who produces"), parEq((a) => a.top.length ? `<div class="fen-ljs">${a.top.map(x => lj(x, a.eq, `${x.b} ${L("B", "G")} · ${x.a} A · ${x.tirs} ${L("tirs", "shots")}`, x.pts, "pts")).join("")}</div>` : ""))}
    ${sec(L("Qui est froid", "Who's cold"), parEq((a) => a.froid.length ? `<div class="fen-ljs">${a.froid.map(x => lj(x, a.eq, `${x.pts} pt${x.pts > 1 ? "s" : ""} ${L("en", "in")} ${x.pj} · ${L("saison", "season")} ${nF(x.sppj, 2)}/${L("match", "game")}`, x.pts, "pts")).join("")}</div>` : ""))}
    ${A.some(a => a.GL.length) ? sec(L("Devant le filet", "In net"), gardiens + sqGardiens(A, Gd, duo)) : ""}
    ${sec(L("Le bilan en chiffres", "The stretch in numbers"), parEq((a) => a.board))}
    ${sec(L("Match par match", "Game by game"), parEq((a) => sqCourbeEq(a.eq) + a.matchs))}
    ${A.some(a => a.nouvelles) ? sec(L("Pendant la séquence", "During the stretch"), parEq((a) => a.nouvelles)) : ""}
    ${sec(L("La DNA de la séquence", "The stretch DNA"), sqDnaHTML(P, nm, t, duo), L("centiles vs la ligue", "percentiles vs the league"))}
    ${sec(L("Les meneurs de la séquence", "The stretch leaders"), sqMeneurs(P, nm, t.n))}
    ${sec(L("Le temps de glace", "Ice time"), sqGlace(P, nm, t.n))}
    ${sec(L("Nos stats PB sur la séquence", "Our PB stats over the stretch"), `${A.filter(a => a.t.dap != null).map(a => `<p>${L("PB Dominance Rating de l'équipe", "Team PB Dominance Rating")}${duo ? ` · ${nomEq(a.eq)}` : ""} : ${a.t.dav != null ? pbN(a.t.dav) + " → " : ""}${pbN(a.t.dap)}.</p>`).join("")}
    <div class="rb-2"><div><h4 style="color:var(--good)">PB Heat % ▲</h4>${hU}</div><div><h4 style="color:var(--bad)">PB Heat % ▼</h4>${hD}</div>
      <div><h4 style="color:var(--good)">PB Dominance ▲</h4>${dU}</div><div><h4 style="color:var(--bad)">PB Dominance ▼</h4>${dD}</div>
      <div><h4 style="color:var(--good)">PB Intimidation ▲</h4>${iU}</div><div><h4 style="color:var(--bad)">PB Intimidation ▼</h4>${iD}</div></div>`)}
    <section class="fen-s">${sqGrille(P, Gd, EL)}</section></div>${solo}</div>`;
}
const sqSpNom = (sp) => sp === "dom" ? L("à domicile", "at home") : sp === "ext" ? L("à l'étranger", "on the road") : sp === "series" ? L("contre des équipes de séries", "vs playoff teams")
  : sp === "hors" ? L("contre des équipes hors séries", "vs non-playoff teams") : sp === "b2b" ? L("2e soir d'un back-to-back", "2nd night of a back-to-back")
  : sp.startsWith("adv:") ? `${L("contre", "vs")} ${nomEq(sp.slice(4))}` : sp.startsWith("gard:") ? `${L("avec", "with")} ${(SQ.noms || {})[sp.slice(5)] || ""}` : "";

// Le lien exact (#sequence/...) : la même séquence quand on le partage. replaceState : pas de « hashchange » (le
// routeur de l'app ne bouge pas) ; l'ancien hash revient à la fermeture.
function sqLien(){
  if (SQ.solo) return;                                 // le rapport seul garde son adresse propre
  const p = SQ.mode === "j" ? ["j", SQ.ids.join(",") || "-"] : SQ.mode === "eqs" ? ["eqs", SQ.eqs.join(",") || "-"] : SQ.mode === "ligue" ? ["ligue", "-"] : ["eq", SQ.eq];
  const per = SQ.per === "ruban" || SQ.per === "dates" ? `${SQ.d0 || "-"}_${SQ.d1 || "-"}` : SQ.per;
  const h = `#sequence/${p[0]}/${p[1]}/${per}${SQ.sp ? "/" + SQ.sp.replace(":", "-") : "/-"}${SQ.eq2 ? "/" + SQ.eq2 : ""}${SQ.rap ? "/r" : ""}`;
  if (SQ.prev == null) SQ.prev = hashV();
  // le chemin de la page en plus (Mitch, 6 déc. 2026 : son lien ouvrait puckprob.ca/#sequence/... , une page vide) :
  // avec <base href="../">, « #sequence/... » tout seul pointait la racine du site
  try { remplacerH(h); } catch (e) {}
}
// Le lien du rapport à partager (Mitch, 11 déc. 2026 : « le mieux ») : les dates exactes de la séquence (pas « les 10
// derniers », qui bougent à chaque match : la personne voit exactement le rapport de l'image, même dans un mois) et
// « /r » : il s'ouvre direct sur le rapport. L'adresse de la page ne change pas (pas de replaceState ici).
function sqLienPartage(rap){
  // Sur le site public, le rapport d'une équipe a une adresse propre (Mitch, 11 déc. 2026 : « le rapport en plein écran
  // avec une adresse ») : /stretch-report/?team=MTL&from=2026-11-21&to=2026-12-10 (FR : equipe / du / au)
  if (rap && rtT() && SQ.mode === "eq" && SQ.dd?.[0] && SQ.dd?.[1]){
    const base_ = /puckprob\.ca$/.test(location.host) ? location.origin : PT_PROD;
    return `${base_}${rtBase()}stretch-report/?${EN ? "team" : "equipe"}=${SQ.eq}&${EN ? "from" : "du"}=${SQ.dd[0]}&${EN ? "to" : "au"}=${SQ.dd[1]}`
      + (SQ.eq2 ? `&vs=${SQ.eq2}` : "") + (SQ.sp ? `&sp=${encodeURIComponent(SQ.sp)}` : "");
  }
  // les équipes comparées : /stretch-report/?teams=MTL,DET&from=…&to=… (FR : equipes / du / au)
  if (rap && rtT() && SQ.mode === "eqs" && SQ.eqs.length && SQ.dd?.[0] && SQ.dd?.[1]){
    const base_ = /puckprob\.ca$/.test(location.host) ? location.origin : PT_PROD;
    return `${base_}${rtBase()}stretch-report/?${EN ? "teams" : "equipes"}=${SQ.eqs.join(",")}&${EN ? "from" : "du"}=${SQ.dd[0]}&${EN ? "to" : "au"}=${SQ.dd[1]}`;
  }
  // les joueurs comparés : /stretch-report/?players=8484166,8485443&from=…&to=… (FR : joueurs / du / au)
  if (rap && rtT() && SQ.mode === "j" && SQ.ids.length && SQ.dd?.[0] && SQ.dd?.[1]){
    const base_ = /puckprob\.ca$/.test(location.host) ? location.origin : PT_PROD;
    return `${base_}${rtBase()}stretch-report/?${EN ? "players" : "joueurs"}=${SQ.ids.join(",")}&${EN ? "from" : "du"}=${SQ.dd[0]}&${EN ? "to" : "au"}=${SQ.dd[1]}`;
  }
  const p = SQ.mode === "j" ? ["j", SQ.ids.join(",") || "-"] : SQ.mode === "eqs" ? ["eqs", SQ.eqs.join(",") || "-"] : SQ.mode === "ligue" ? ["ligue", "-"] : ["eq", SQ.eq];
  const per = rap && SQ.dd?.[0] && SQ.dd?.[1] ? `${SQ.dd[0]}_${SQ.dd[1]}` : SQ.per === "ruban" || SQ.per === "dates" ? `${SQ.d0 || "-"}_${SQ.d1 || "-"}` : SQ.per;
  const h = `#sequence/${p[0]}/${p[1]}/${per}${SQ.sp ? "/" + SQ.sp.replace(":", "-") : "/-"}${SQ.eq2 ? "/" + SQ.eq2 : ""}${rap ? "/r" : ""}`;
  const base = /puckprob\.ca$/.test(location.host) ? location.origin : PT_PROD;
  return base + adrPour(h);
}
function sqLireLien(h){
  const m = /^#sequence\/(eqs|eq|ligue|j)\/([^/]+)\/([^/]+)(?:\/([^/]+))?(?:\/([A-Z]{3}))?(\/r)?$/.exec(h || ""); if (!m) return null;
  const o = { mode: m[1], per: m[3], sp: m[4] && m[4] !== "-" ? m[4].replace("-", ":") : "", eq2: m[5] || "", rap: !!m[6] };
  if (m[1] === "eq") o.eq = m[2]; if (m[1] === "eqs") o.eqs = m[2] === "-" ? [] : m[2].split(","); if (m[1] === "j") o.ids = m[2] === "-" ? [] : m[2].split(",");
  if (/_/.test(o.per)){ const [a, b] = o.per.split("_"); o.d0 = a === "-" ? "" : a; o.d1 = b === "-" ? "" : b; o.per = "dates"; }
  return o;
}

// ---- Les colonnes et la configuration du Classeur -----------------------------------------------------------------
const cD = (k, fr, en, f) => ({ k, fr, en, v: f, h: (x) => f(x) == null ? "–" : `<span class="${f(x) > 0 ? "bon" : f(x) < 0 ? "mauv" : ""}">${sg(f(x))}</span>` });
const COLS_J = [C_NOM, C_PJ, { k: "b", fr: "B", en: "G", v: (x) => x.b }, { k: "a", fr: "A", en: "A", v: (x) => x.a }, { k: "pts", fr: "PTS", en: "PTS", v: (x) => x.pts },
  { k: "ppj", fr: "PTS/PJ", en: "PTS/GP", v: (x) => x.ppj, h: (x) => x.ppj == null ? "–" : nF(x.ppj, 2) + fl(x.ppj, x.sppj) }, { k: "sppj", fr: "PTS/PJ saison", en: "PTS/GP season", v: (x) => x.sppj, h: (x) => x.sppj == null ? "–" : nF(x.sppj, 2) },
  { k: "tirs", fr: "Tirs", en: "Shots", v: (x) => x.tirs }, { k: "tirsp", fr: "% tirs", en: "Sh%", v: (x) => x.tirsp, h: (x) => pct(x.tirsp) },
  { k: "ixg", fr: "PBxG", en: "PBxG", v: (x) => x.pos === "G" ? null : x.ixg, h: (x) => x.pos === "G" ? "–" : nF(x.ixg, 2) },
  { k: "bpp", fr: "Buts AN", en: "PPG", v: (x) => x.bpp }, { k: "toipj", fr: "Min./PJ", en: "TOI/GP", v: (x) => x.toipj, h: (x) => x.toipj == null ? "–" : nF(x.toipj, 1) },
  { k: "mee", fr: "Mises en échec", en: "Hits", v: (x) => x.mee }, { k: "bloq", fr: "Bloqués", en: "Blocks", v: (x) => x.bloq }, { k: "pim", fr: "PIM", en: "PIM", v: (x) => x.pim },
  { k: "v", fr: "Vict.", en: "Wins", v: (x) => x.v }, { k: "sv", fr: "% arr.", en: "SV%", v: (x) => x.sv, h: (x) => x.sv == null ? "–" : sv3(x.sv) },
  { k: "mba", fr: "Moy.", en: "GAA", asc: true, v: (x) => x.mba, h: (x) => x.mba == null ? "–" : nF(x.mba, 2) }, { k: "gsax", fr: "Buts sauvés", en: "GSAx", v: (x) => x.gsax, h: (x) => x.gsax == null ? "–" : sg(x.gsax, 1) },
  colPB("hav", "Heat avant", "Heat before", (x) => x.hav), colPB("hap", "Heat après", "Heat after", (x) => x.hap), cD("dh", "Δ Heat", "Δ Heat", (x) => x.dh),
  colPB("dav", "Dominance avant", "Dominance before", (x) => x.dav), colPB("dap", "Dominance après", "Dominance after", (x) => x.dap), cD("dd", "Δ Dominance", "Δ Dominance", (x) => x.dd),
  colPB("iav", "Intimidation avant", "Intimidation before", (x) => x.iav), colPB("iap", "Intimidation après", "Intimidation after", (x) => x.iap), cD("di", "Δ Intimidation", "Δ Intimidation", (x) => x.di),
  colPB("gav", "Confiance avant", "Confidence before", (x) => x.gav), colPB("gap", "Confiance après", "Confidence after", (x) => x.gap), cD("dg", "Δ Confiance", "Δ Confidence", (x) => x.dg)];
const LENT_J = [["Base", "Basic", ["n", "pj", "b", "a", "pts", "tirs"]], ["Nos stats PB", "Our PB stats", ["n", "pts", "hav", "hap", "dh", "dav", "dap", "dd"]],
  ["Offensive", "Offense", ["n", "pts", "ppj", "sppj", "tirs", "tirsp", "ixg", "bpp"]], ["Physique", "Physical", ["n", "pj", "mee", "bloq", "pim", "toipj", "iav", "iap", "di"]],
  ["Gardiens", "Goalies", ["n", "pj", "v", "sv", "mba", "gsax", "gav", "gap", "dg"]],
  ["Tout", "All", ["n", "pj", "b", "a", "pts", "ppj", "sppj", "tirs", "tirsp", "ixg", "bpp", "toipj", "mee", "bloq", "pim", "hav", "hap", "dh", "dav", "dap", "dd", "iav", "iap", "di"]]];
const COLS_E = [{ k: "n", fr: "Équipe", en: "Team", fixe: true, asc: true, v: (x) => x.n, h: (x) => `${ech(x.n)}<small class="cl-s">${x.eq}</small>` },
  { k: "nm", fr: "PJ", en: "GP", v: (x) => x.nm }, { k: "fiche", fr: "Fiche", en: "Record", v: (x) => x.ptsp, h: (x) => `${x.v}-${x.d}-${x.p}` }, { k: "ptsp", fr: "% pts", en: "Pts%", v: (x) => x.ptsp, h: (x) => pct(x.ptsp, 0) },
  { k: "bp", fr: "BP", en: "GF", v: (x) => x.bp }, { k: "bc", fr: "BC", en: "GA", asc: true, v: (x) => x.bc }, { k: "dif", fr: "Diff.", en: "Diff.", v: (x) => x.bp - x.bc, h: (x) => sg(x.bp - x.bc) },
  { k: "xpc", fr: "% PBxG", en: "PBxG%", v: (x) => x.xpc, h: (x) => pct(x.xpc) }, { k: "tirsp", fr: "% tirs", en: "Sh%", v: (x) => x.tirsp, h: (x) => pct(x.tirsp) },
  { k: "arr", fr: "% arr.", en: "SV%", v: (x) => x.arr, h: (x) => x.arr == null ? "–" : sv3(x.arr) }, { k: "anp", fr: "AN %", en: "PP%", v: (x) => x.anp, h: (x) => pct(x.anp, 0) },
  { k: "dnp", fr: "DN %", en: "PK%", v: (x) => x.dnp, h: (x) => pct(x.dnp, 0) },
  colPB("dav", "Dominance avant", "Dominance before", (x) => x.dav), colPB("dap", "Dominance après", "Dominance after", (x) => x.dap), cD("dd", "Δ Dominance", "Δ Dominance", (x) => x.dd)];
const LENT_E = [["Résultats", "Results", ["n", "nm", "fiche", "ptsp", "bp", "bc", "dif"]], ["Le jeu", "Play", ["n", "ptsp", "xpc", "tirsp", "arr"]], ["Unités spéciales", "Special teams", ["n", "ptsp", "anp", "dnp"]],
  ["Nos stats PB", "Our PB stats", ["n", "ptsp", "dav", "dap", "dd"]], ["Tout", "All", ["n", "nm", "fiche", "ptsp", "bp", "bc", "dif", "xpc", "tirsp", "arr", "anp", "dnp", "dav", "dap", "dd"]]];
function sqConfig(cfg){
  const e = SQ.mode === "ligue";
  Object.assign(cfg, { cols: e ? COLS_E : COLS_J, lentilles: e ? LENT_E : LENT_J, positions: e ? [] : ["F", "D", "G"], quoi: e ? ["les équipes", "the teams"] : ["les joueurs", "the players"],
    nom: e ? ["équipe", "équipes", "team", "teams"] : ["joueur", "joueurs", "player", "players"], cherche: e ? ["Chercher une équipe", "Search a team"] : ["Chercher un joueur", "Search a player"],
    ouvrir: e ? (x) => { SQ.mode = "eq"; SQ.eq = x.eq; sqRafraichir(cfg, true); } : (x) => ouvrirJoueur(x.id) });
  // (une ligne de la vue Ligue s'ouvre sur l'équipe ; celles des joueurs, sur la fiche)
  cfg.garder = e; cfg.fem = e;
}
async function sqRafraichir(cfg, refaire){
  if (SQ.mode === "eq"){ await sqEquipe(SQ.eq); if (SQ.eq2) await sqEquipe(SQ.eq2); }
  if (SQ.mode === "ligue") await sqToutes();
  if (SQ.mode === "j") await Promise.all(SQ.ids.map(id => sqEquipe(SQ.pw?.[id]?.eq || SQ.fo?.[id]?.eq || SQ.jeq?.[id])));
  if (SQ.mode === "eqs") await Promise.all(SQ.eqs.map(sqEquipe));
  sqConfig(cfg);
  CL.lignes = cfg.lignes = sqLignes();
  if (refaire){ CL.lent = 0; CL.tri = SQ.mode === "ligue" ? "ptsp" : "pts"; CL.asc = false; CL.pos = SQ.mode === "ligue" ? "" : "S"; CL.n = 60; }
  sqLien(); rendre();
}
CLA.seq = async (o = {}) => {
  SQ.idx = await fetch(SEQ_URL() + "index.json?v=" + (D?.date || Date.now())).then(r => r.ok ? r.json() : null).catch(() => null);
  if (!SQ.idx?.equipes) return null;
  await sqPB();
  const Pj = await lire("projections.json");
  SQ.noms = {}; SQ.jeq = {};
  listeDe(Pj?.joueurs).forEach(x => { SQ.noms[String(x.id)] = x.n; SQ.jeq[String(x.id)] = x.eq; });
  listeDe(Pj?.gardiens).forEach(x => { SQ.noms[String(x.id)] = x.n; SQ.jeq[String(x.id)] = x.eq; });
  const club = (() => { try { const c = localStorage.getItem("pp_club") || ""; return /^[A-Z]{3}$/.test(c) ? c : ""; } catch (e){ return ""; } })();
  const E = SQ.idx.equipes;
  Object.assign(SQ, { mode: o.mode || "eq", eq: o.eq && E[o.eq] ? o.eq : E[club] ? club : E.MTL ? "MTL" : Object.keys(E)[0], eq2: "", jr: "",
    per: o.per || "10", d0: o.d0 || "", d1: o.d1 || "", sp: "", clic: null, rap: true, solo: !!o.rap, ids: (o.ids || []).filter(id => SQ.noms[id]), eqs: (o.eqs || []).filter(t => E[t]).slice(0, 4), prev: null, veds: [], titre: "" });
  // Le lien partagé du rapport (« …/r ») : il s'ouvre direct sur le rapport (Mitch, 11 déc. 2026 : la personne de Reddit
  // tombe dessus sans rien toucher)
  if (o.rap) SQ.prev = "#stretch-report";            // en fermant le rapport seul : la section Stretch Report
  if (o.rap) (async () => { if (!sqToutesLa()) await sqToutes(); if (!SQ.rap) return; rendre();
    for (let i = 0; i < 50 && !document.getElementById("rb-rap"); i++) await new Promise(ok => setTimeout(ok, 100));
    // (page seule : le rapport est tout ce qui reste ; on part du haut, sinon l'entête collante cache le haut du rapport)
    if (SQ.solo){ const c_ = document.getElementById("cl"); if (c_) c_.scrollTop = 0; } else document.getElementById("rb-rap")?.scrollIntoView({ block: "start" }); })();
  const eqs = Object.keys(E).sort((a, b) => nomEq(a).localeCompare(nomEq(b)));
  const cfg = { cat: "Tools", titre: "PB Stretch Report", tri: "pts", sansEq: true, videOk: true, rapSeul: true,
    note: ["Saison en cours, saison régulière. Un joueur échangé : ses matchs avec cette équipe. « En position de séries » : nos chances de séries de 50 % et plus ce matin.",
      "Current regular season. A traded player: his games with this team. \"Playoff teams\": our playoff chances of 50% or more this morning."],
    ou: () => {
      const per = SQ.per === "saison" ? L("toute la saison", "the whole season") : { "5": L("les 5 derniers matchs", "the last 5 games"), "10": L("les 10 derniers matchs", "the last 10 games"), "20": L("les 20 derniers matchs", "the last 20 games") }[SQ.per]
        || `${L("du", "from")} ${dCourt(SQ.d0) || "…"} ${L("au", "to")} ${dCourt(SQ.d1) || "…"}`;
      const qui = SQ.mode === "ligue" ? L("de la ligue", "around the league") : SQ.mode === "j" ? L("choisis", "picked") : `${L("de", "from")} ${nomEq(SQ.eq)}${SQ.eq2 ? ` (${L("comparé à", "vs")} ${nomEq(SQ.eq2)})` : ""}`;
      return `${qui}, ${per}${SQ.sp ? ", " + sqSpNom(SQ.sp) : ""}`;
    },
    periode: () => {
      const sel = (id, lbl, opts, v, on) => `<label class="${on ? "on" : ""}">${lbl}<select data-cl="${id}">${opts.map(o_ => `<option value="${o_[0]}"${o_[0] === v ? " selected" : ""}>${ech(L(o_[1], o_[2]))}</option>`).join("")}</select></label>`;
      const d = SQ.T[SQ.eq], M = d?.m || [];
      // Les dates possibles : les jours de match de la saison (de l'équipe en vue Équipe, de toute la ligue sinon)
      const jours = [...new Set((SQ.mode === "eq" ? M : Object.values(SQ.T).flatMap(x => x?.m || [])).map(m => m[1]))].sort();
      const out = [sel("sqmode", L("Vue", "View"), [["eq", "Une équipe", "One team"], ["eqs", "Équipes comparées", "Teams compared"], ["ligue", "Toute la ligue", "Whole league"], ["j", "Joueurs comparés", "Players compared"]], SQ.mode, true)];
      if (SQ.mode === "eq") out.push(sel("sqeq", L("Équipe", "Team"), eqs.map(t => [t, nomEq(t), nomEq(t)]), SQ.eq, true));
      out.push(sel("sqper", L("Période", "Period"), [["saison", "Toute la saison", "Whole season"], ["5", "5 derniers matchs", "Last 5 games"], ["10", "10 derniers matchs", "Last 10 games"], ["20", "20 derniers matchs", "Last 20 games"],
        ["dates", "Des dates", "Dates"]], SQ.per === "ruban" ? "dates" : SQ.per, SQ.per !== "saison"));
      if (SQ.per === "dates" || SQ.per === "ruban"){
        out.push(sel("sqd0", L("Du", "From"), [["", "Le début", "The start"], ...jours.map(j => [j, dCourt(j), dCourt(j)])], SQ.d0, !!SQ.d0));
        out.push(sel("sqd1", L("Au", "To"), [["", "Aujourd'hui", "Today"], ...jours.map(j => [j, dCourt(j), dCourt(j)])], SQ.d1, !!SQ.d1));
      }
      return out.join("");
    },
    avant: sqRuban,
    surMenu: async (k, v) => {
      if (k === "sqmode"){ SQ.mode = v; if (v === "eqs" && !SQ.eqs.length) SQ.eqs = [SQ.eq]; if (v !== "eq" && SQ.per === "ruban") SQ.per = "dates"; return sqRafraichir(cfg, true); }
      if (k === "sqeq"){ SQ.eq = v; SQ.jr = ""; if (SQ.sp.startsWith("adv:") || SQ.sp.startsWith("gard:")) SQ.sp = ""; return sqRafraichir(cfg); }
      if (k === "sqeq2"){ SQ.eq2 = v; return sqRafraichir(cfg); }
      if (k === "sqjr"){ SQ.jr = v; return sqRafraichir(cfg); }
      if (k === "sqper"){ SQ.per = v; SQ.clic = null; if (v !== "dates" && v !== "ruban"){ SQ.d0 = SQ.d1 = ""; } return sqRafraichir(cfg); }
      if (k === "sqd0"){ SQ.d0 = v; return sqRafraichir(cfg); }
      if (k === "sqd1"){ SQ.d1 = v; return sqRafraichir(cfg); }
      if (k === "sqsp"){ SQ.sp = v; return sqRafraichir(cfg); }
      if (k === "sqeadd" && v){ SQ.eqs = [...SQ.eqs, v].slice(0, 4); return sqRafraichir(cfg); }
      if (k === "sqjadd" && v){ SQ.ids = [...SQ.ids, v].slice(0, 4); SQ.trxd = ""; return sqRafraichir(cfg); }
      if (k === "sqtrx" && v !== ""){ const x = sqTrades()[+v]; if (x){ SQ.ids = x.ids.slice(0, 4); SQ.per = "dates"; SQ.d0 = x.d; SQ.d1 = ""; SQ.clic = null; SQ.trxd = x.d; CL.pos = ""; } return sqRafraichir(cfg); }   // (les gardiens de l'échange aussi)
    } };
  sqConfig(cfg);
  if (SQ.mode === "eq"){ await sqEquipe(SQ.eq); if (SQ.eq2) await sqEquipe(SQ.eq2); }
  if (SQ.mode === "ligue") await sqToutes();
  if (SQ.mode === "j") await Promise.all(SQ.ids.map(id => sqEquipe(SQ.pw?.[id]?.eq || SQ.fo?.[id]?.eq || SQ.jeq?.[id])));
  if (SQ.mode === "eqs") await Promise.all(SQ.eqs.map(sqEquipe));
  cfg.lignes = sqLignes();
  if (cfg.lignes.length === 0 && SQ.mode === "j") cfg.lignes = [];
  cfg.tri = SQ.mode === "ligue" ? "ptsp" : "pts";
  setTimeout(sqLien, 0);
  return cfg;
};
document.addEventListener("click", async (e) => {
  const g = e.target.closest?.("#cl [data-rb]");
  if (g){
    const i = +g.dataset.rb, M = SQ.T[SQ.eq]?.m || [];
    if (SQ.per !== "ruban" || SQ.clic == null){ SQ.per = "ruban"; SQ.d0 = SQ.d1 = M[i][1]; SQ.clic = i; }
    else { const a = Math.min(SQ.clic, i), b = Math.max(SQ.clic, i); SQ.d0 = M[a][1]; SQ.d1 = M[b][1]; SQ.clic = null; }
    SQ.sc = document.getElementById("rb-g")?.scrollLeft;
    CL.lignes = CL.cfg.lignes = sqLignes(); sqLien(); rendre();
    return;
  }
  const vx = e.target.closest?.("#cl [data-rbvx]");
  if (vx){ SQ.veds = (SQ.veds || []).filter(id => id !== vx.dataset.rbvx); const y = document.getElementById("cl")?.scrollTop; rendre(); const el_ = document.getElementById("cl"); if (el_ && y != null) el_.scrollTop = y; return; }
  const sg = e.target.closest?.("#cl [data-sqg]");
  if (sg){ const [k, c] = sg.dataset.sqg.split(":"); if (SQ["gt" + k] === c) SQ["ga" + k] = !SQ["ga" + k]; else { SQ["gt" + k] = c; SQ["ga" + k] = false; }
    const y = document.getElementById("cl")?.scrollTop; rendre(); const el_ = document.getElementById("cl"); if (el_ && y != null) el_.scrollTop = y; return; }
  if (e.target.closest?.("#cl [data-rbtout]")){ SQ.solo = false; rendre(); const c_ = document.getElementById("cl"); if (c_) c_.scrollTop = 0; return; }
  if (e.target.closest?.("#cl [data-rbrap]")){ SQ.rap = !SQ.rap; rendre(); if (SQ.rap) document.getElementById("rb-rap")?.scrollIntoView({ block: "start", behavior: "smooth" });
    // les 32 équipes pour les centiles de la séquence (~180 ko en tout), puis on redessine
    if (SQ.rap && !sqToutesLa()) sqToutes().then(() => { if (SQ.rap) rendre(); });
    return; }
  if (e.target.closest?.("#cl [data-rbpt]")){
    await window.clPartager(e.target.closest("#cl [data-rbpt]"));       // la séquence + le rapport, en deux images qu'on lit
    return;
  }
  const q_ = e.target.closest?.("#cl [data-rbeq]"); if (q_){ SQ.mode = "eq"; SQ.eq = q_.dataset.rbeq; SQ.solo = false; const c_ = document.getElementById("cl"); if (c_) c_.scrollTop = 0; return sqRafraichir(CL.cfg); }
  const ex = e.target.closest?.("#cl [data-rbex]"); if (ex){ SQ.eqs = SQ.eqs.filter(t => t !== ex.dataset.rbex); return sqRafraichir(CL.cfg); }
  const lt = e.target.closest?.("#cl [data-lgtri]"); if (lt){ const k_ = lt.dataset.lgtri; SQ.lgTri = SQ.lgTri?.k === k_ ? { k: k_, asc: !SQ.lgTri.asc } : { k: k_, asc: !!+lt.dataset.asc }; return sqRafraichir(CL.cfg); }
  const x = e.target.closest?.("#cl [data-rbjx]"); if (x){ SQ.ids = SQ.ids.filter(id => id !== x.dataset.rbjx); if (!SQ.ids.length) SQ.trxd = ""; return sqRafraichir(CL.cfg); }
  const j = e.target.closest?.("#cl [data-rbj]"); if (j){ fermer(); ouvrirJoueur(j.dataset.rbj); }
});
// Le ruban s'ouvre au bout (les matchs les plus récents), ou là où on était
new MutationObserver(() => { const r = document.getElementById("rb-g"); if (r && !r.dataset.vu){ r.dataset.vu = 1; if (SQ.sc != null){ r.scrollLeft = SQ.sc; SQ.sc = null; return; } const b = r.querySelector(".in"); const l = [...r.querySelectorAll(".in")].pop(); if (l) r.scrollLeft = l.offsetLeft - r.clientWidth + 60; } })
  .observe(document.body, { childList: true, subtree: true });
// Un lien #sequence/... (partagé) : la séquence s'ouvre telle quelle
function sqOuvrirLien(){ const o = sqLireLien(hashV()); if (o) ouvrir("seq", o); }
window.addEventListener("hashchange", sqOuvrirLien);
setTimeout(sqOuvrirLien, 1200);

// ---- Le bouton « Voir le tableau complet » : le même, au même endroit, dans chaque section In House ---------------
const SEC_CL = { "p-hof": "hof", "p-pwr": "pwr", "p-forme": "forme", "p-dna": "dna", "p-salaires": "sal", "p-enf": "enf", "p-prj": "prj", "p-gcr": "gcr", "p-dev": "dev", "p-duo": "duo", "p-arb": "arb", "p-coach": "coach" };
function boutons(){
  // P.B Stats DB : sous son titre, comme les In House (le tableau de la saison, puis les séquences de matchs)
  const w = document.getElementById("p-whatif"), tw = w && !w.hidden ? w.querySelector("#whatif .cp-tete") : null;
  if (tw && !tw.nextElementSibling?.classList?.contains("cl-entree")){
    w.querySelectorAll(".cl-entree").forEach(e => e.remove());
    const d = document.createElement("div"); d.className = "cl-entree";
    d.innerHTML = `<button type="button" class="cl-btn" data-clo="pbs">${L("Voir le tableau complet", "See the full table")} →</button>`;
    tw.after(d);
  }
  for (const [sec, cle] of Object.entries(SEC_CL)){
    const p = document.getElementById(sec); if (!p || p.hidden) continue;
    const t = p.querySelector(".cp-tete"); if (!t || t.nextElementSibling?.classList?.contains("cl-entree")) continue;
    p.querySelectorAll(".cl-entree").forEach(e => e.remove());
    const d = document.createElement("div"); d.className = "cl-entree";
    d.innerHTML = `<button type="button" class="cl-btn" data-clo="${cle}">${L("Voir le tableau complet", "See the full table")} →</button>`
      + `<button type="button" class="cl-btn sec" data-clo="tout">${L("Tous nos chiffres maison, ensemble", "All our in-house numbers, together")}</button>`;
    t.after(d);
  }
}
document.addEventListener("click", (e) => { const q = e.target.closest?.("[data-clseq]"); if (q) ouvrir("seq", { eq: q.dataset.clseq }); });
document.addEventListener("click", (e) => {
  const b = e.target.closest?.("[data-clo]"); if (!b) return;
  // Le tableau prend la barre de filtres de la section (la même : rien à refaire)
  ouvrir(b.dataset.clo);
});
new MutationObserver(() => { clearTimeout(boutons.t); boutons.t = setTimeout(boutons, 60); }).observe(document.querySelector("main") || document.body, { childList: true, subtree: true });
})();
