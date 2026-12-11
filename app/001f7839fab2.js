
(function(){
  var EN = /^en/i.test(document.documentElement.lang || "");
  // Section : les rangées qui restent visibles en pastilles (dans l'ordre). Tout le reste de .ctrls va dans le panneau 🔍.
  // Plus de boutons au-dessus des listes (Mitch, 20 nov. 2026 : « qu'il n'y ait plus de boutons et que ça soit tout
  // dans le filtre ») : chaque section n'a plus que sa loupe ; seul le toggle Réel / PB Era de PB Stats reste dehors.
  var GARDE = { "p-joueurs": [], "p-coupe": [], "p-whatif": ["f-wir", "f-wityp"], "p-salaires": [], "p-enf": [], "p-prj": [], "p-duo": [], "p-gcr": [], "p-arb": [],
    "p-coach": [], "p-tout": [], "p-rum": [], "p-wire": [], "p-forme": [], "p-dev": [], "p-trx": [], "p-cls": [], "p-fa": [], "p-palm": [], "p-hof": [], "p-gmd": [], "p-dna": [], "p-pwr": [], "p-matchs": [], "p-bets": ["f-bets"] };
  // Le nom de chaque rangée dans le panneau (celles qui n'ont pas déjà leur étiquette)
  var LBL = { "f-marche": ["Marché", "Market"], "f-troph": ["Afficher", "Show"], "f-sal": ["Afficher", "Show"], "f-enf": ["Afficher", "Show"], "f-prj": ["Afficher", "Show"],
    "f-duo": ["Afficher", "Show"], "f-palm": ["Trophées", "Trophies"], "f-palm-eq": ["Équipes", "Teams"], "palm-sai": ["Saisons", "Seasons"], "f-hof": ["Afficher", "Show"], "f-cls": ["Vue", "View"], "f-dev-v": ["Vue", "View"], "f-dev-t": ["Classer par", "Rank by"], "f-dev-pos": ["Position", "Position"], "f-dev-rep": ["Repêchage", "Draft"], "f-dev-deb": ["Débuts", "Debut"], "f-fa": ["Contrat", "Contract"], "f-dna": ["Afficher", "Show"], "f-dna-pos": ["Position", "Position"], "f-dna-st": ["Stat", "Stat"], "f-trx": ["Type", "Type"], "f-pwr": ["Afficher", "Show"] };
  // Un menu dans une partie cachée du panneau (une option qui n'agit pas dans cette vue, les cases de stats de P.B Stats
  // DB) : pas un filtre, pas dans le résumé (Mitch, 4 déc. 2026 : le résumé listait « 25 · 100 · Matchs · Buts… »)
  function cache(sh, x){
    var h = x.parentElement && x.parentElement.closest("[hidden]"); if (h && h !== sh && sh.contains(h)) return true;
    if (x.closest("#px-xs, #px-xsp")) return true;      // le choix des colonnes, pas un filtre
    // Le menu d'un − / + (l'âge, les matchs) quand sa rangée est à « Tous » : la valeur attend, elle ne filtre pas
    var r = x.closest(".row"), c0 = r && r.querySelector(":scope > button.chip[aria-pressed]");
    return !!(x.classList.contains("c3-n") && c0 && c0.getAttribute("aria-pressed") === "true");
  }
  function contenu(sh){ return !!sh.querySelector("input,select,button.chip,.peq,[id^='fe-']:not(:empty)"); }
  // Combien de filtres actifs dans le panneau : texte cherché, équipe choisie, menu changé, pastille autre que la 1re
  function compte(sh){
    var n = 0;
    sh.querySelectorAll("input[type=search]").forEach(function(i){ if (i.value.trim()) n++; });
    sh.querySelectorAll(".peq[aria-pressed='true']").forEach(function(){ n++; });
    sh.querySelectorAll("select:not(.c3-m)").forEach(function(x){ if (x.selectedIndex > 0 && !x.closest(".px-eqcache") && !cache(sh, x)) n++; });
    sh.querySelectorAll(".row").forEach(function(r){
      if (r.hidden || r.classList.contains("px-eqcache")) return;
      // Une rangée qui donne son propre résumé (data-resume) compte seulement quand ce résumé n'est pas vide
      if (r.hasAttribute("data-resume")){ if (r.getAttribute("data-resume")) n++; return; }
      var c = [].filter.call(r.children, function(e){ return e.matches && e.matches("button.chip[aria-pressed]"); });
      if (c.length > 1 && c[0].getAttribute("aria-pressed") !== "true" && c.some(function(e){ return e.getAttribute("aria-pressed") === "true"; })) n++;
    });
    return n;
  }
  // Ce qui est choisi dans le panneau, en mots (Mitch, 14 nov. 2026 : « je veux voir ce qui a été sélectionné ») :
  // la recherche, l'équipe, les menus, chaque rangée de pastilles qui n'est pas sur son 1er choix. Une rangée peut
  // donner son propre résumé (data-resume, ex. l'âge de PB Stats : « Âge ≤ 21 »).
  function resume(sh, sauf){
    var out = [];
    sh.querySelectorAll("input[type=search]").forEach(function(i){ if (i.value.trim()) out.push("« " + i.value.trim() + " »"); });
    sh.querySelectorAll(".peq[aria-pressed='true']").forEach(function(b){ out.push(b.getAttribute("data-t") || b.textContent.trim()); });
    sh.querySelectorAll("select:not(.c3-m)").forEach(function(x){ if (x.selectedIndex > 0 && !x.closest(".px-eqcache") && !cache(sh, x)) out.push(x.options[x.selectedIndex].text); });
    sh.querySelectorAll(".row").forEach(function(r){
      if (r.hidden || r.classList.contains("px-eqcache")) return;   // une option cachée dans cette vue n'agit pas
      if (sauf && sauf.test(r.id || "")) return;
      if (r.hasAttribute("data-resume")){ if (r.getAttribute("data-resume")) out.push(r.getAttribute("data-resume")); return; }
      var c = [].filter.call(r.children, function(e){ return e.matches && e.matches("button.chip[aria-pressed]"); });
      if (c.length < 2 || c[0].getAttribute("aria-pressed") === "true") return;
      var on = c.filter(function(e){ return e.getAttribute("aria-pressed") === "true"; })[0]; if (!on) return;
      var l = r.querySelector(".lbl"), lt = l && l.textContent.trim() ? l.textContent.trim() : r.getAttribute("data-lbl") || "";
      // Le texte du bouton sans l'emblème (son dessin contient des lettres : « CS », « H »…)
      var t = on.cloneNode(true); t.querySelectorAll(".tr-emb, svg").forEach(function(e){ e.remove(); });
      out.push((lt ? lt + " : " : "") + t.textContent.trim());
    });
    return out;
  }
  function ech(t){ return String(t).replace(/[&<>"]/g, function(c){ return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  window.c3Resume = resume;            // le tableau complet en fait sa phrase « Tu regardes : … »
  var tous = [];
  // Combien la liste affiche, au début du résumé (Mitch, 21 nov. 2026 : « ajoute le nombre de joueurs affichés dans
  // tous les filtres ») : les rangées visibles de la section, nommées selon ce qu'elles sont.
  var LIGNES = {
    "p-joueurs": [".j[data-pid]", "j"], "p-coupe": [".cp, .tr[data-pid], .cl2-r", "auto"], "p-whatif": [".wi-l", "j"], "p-salaires": [".wi-l", "j"],
    "p-enf": [".wi-l", "j"], "p-prj": [".wi-l", "j"], "p-duo": [".wi-l", "duo"], "p-gcr": [".wi-l", "j"], "p-arb": [".wi-l", "j"],
    "p-fa": [".wi-l", "j"], "p-dna": [".wi-l", "j"], "p-forme": [".wi-l", "j"], "p-dev": [".wi-l", "j"], "p-coach": [".wi-l", "c"], "p-pwr": [".wi-l", "auto"],
    "p-cls": ["tbody tr[data-eqf]", "e"], "p-rum": ["a.card.rum", "r"], "p-trx": [".card.trx", "t"], "p-matchs": ["button.mc", "m"] };
  var NOMS = { se: ["saison d'équipe", "saisons d'équipe", "team season", "team seasons"], j: ["joueur", "joueurs", "player", "players"], e: ["équipe", "équipes", "team", "teams"], c: ["coach", "coachs", "coach", "coaches"],
    duo: ["duo", "duos", "duo", "duos"], r: ["nouvelle", "nouvelles", "story", "stories"], t: ["transaction", "transactions", "transaction", "transactions"],
    m: ["match", "matchs", "game", "games"] };
  function combien(o){
    // Dans un tableau complet : le nombre de lignes du tableau (toutes celles qui passent les filtres)
    if (o.sh.closest(".cl") && window.c3Combien){ var z = window.c3Combien(o.sec.id); if (z) return z; }
    var L = LIGNES[o.sec.id]; if (!L) return "";
    var rs = [].filter.call(o.sec.querySelectorAll(L[0]), function(e){ return e.offsetParent !== null && !e.closest(".c3-sh"); });
    if (!rs.length) return "";
    var k = rs[0].classList.contains("an-l") ? (rs[0].hasAttribute("data-anj") ? "j" : "e") : rs[0].classList.contains("eqs-l") ? "se" : L[1] === "auto" ? (rs[0].hasAttribute("data-pid") ? "j" : "e") : L[1], n = NOMS[k];
    return rs.length + " " + (EN ? n[rs.length > 1 ? 3 : 2] : n[rs.length > 1 ? 1 : 0]);
  }
  // Des menus déroulants partout dans les filtres (Mitch, 26 nov. 2026 : « des listes déroulantes plutôt que des
  // boutons, c'est plus vite ») : chaque rangée de pastilles à UN seul choix devient un menu. Les pastilles restent
  // dans la page, cachées : le menu touche la pastille choisie, donc chaque section garde son propre code tel quel (et
  // le résumé « Filtres » continue de les lire). Restent en pastilles : les rangées à plusieurs choix à la fois
  // (positions, nationalités) et celles avec un − / + (l'âge, les matchs).
  function txtChip(b){ var t = b.cloneNode(true); t.querySelectorAll(".tr-emb, svg").forEach(function(e){ e.remove(); }); return t.textContent.trim(); }
  function menus(sh){
    sh.querySelectorAll(".row").forEach(function(r){
      var c = [].filter.call(r.children, function(e){ return e.matches && e.matches("button.chip"); });
      var multi = r.id === "px-pos" || r.id === "px-nat" || r.querySelector("[data-px='px_pos'],[data-px='px_nat'],[data-xg$=':pos'],[data-xg$=':nat'],input");
      var ok = c.length >= 2 && !multi && c.every(function(b){ return b.hasAttribute("aria-pressed"); })
        && c.filter(function(b){ return b.getAttribute("aria-pressed") === "true"; }).length <= 1;
      // Seulement le menu que CE code a fait (c3-auto) : une section qui pose ses propres menus dans une rangée (la stat
      // de PB Player DNA) les garde (28 nov. 2026 : ils se faisaient effacer, le filtre montrait « Stat » sans menu)
      var m = r.querySelector(":scope > select.c3-m.c3-auto");
      if (!ok){ if (m) m.remove(); r.classList.remove("c3-mr"); return; }
      var sig = c.map(function(b){ return txtChip(b) + (b.getAttribute("aria-pressed") === "true" ? "*" : "") + (b.disabled ? "!" : ""); }).join("|");
      if (m && m._sig === sig) return;
      if (!m){ m = document.createElement("select"); m.className = "c3-m c3-auto"; c[0].before(m);
        m.addEventListener("change", function(){ var b = m._c[m.selectedIndex]; if (b) b.click(); }); }
      var l = r.querySelector(".lbl"); m.setAttribute("aria-label", (l && l.textContent.trim()) || r.getAttribute("data-lbl") || "");
      m._sig = sig; m._c = c;
      m.innerHTML = c.map(function(b){ return "<option" + (b.getAttribute("aria-pressed") === "true" ? " selected" : "") + (b.disabled ? " disabled" : "") + ">" + ech(txtChip(b)) + "</option>"; }).join("");
      if (!c.some(function(b){ return b.getAttribute("aria-pressed") === "true"; })) m.selectedIndex = -1;
      r.classList.add("c3-mr");
    });
    // Les − / + (l'âge, les matchs, les années) : un menu des valeurs possibles. Le choix est posé sur le bouton − puis
    // touché : le code de la section reçoit exactement ce qu'un − ou un + lui aurait envoyé.
    sh.querySelectorAll(".wi-ag").forEach(function(w){
      var bs = w.querySelectorAll(".wi-agb"), v = w.querySelector("b"); if (bs.length < 2 || !v) return;
      var b0 = bs[0], att = b0.hasAttribute("data-wiage") ? "data-wiage" : "data-pv", val0 = b0.getAttribute(att) || "";
      var pre = val0.split(":")[0], k = b0.getAttribute("data-px") || (att === "data-wiage" ? "age" : "");
      var cur = v.textContent.trim(), L = [];
      if (k === "age") for (var a = 18; a <= 45; a++) L.push([pre + ":" + a, String(a), String(a) === cur]);
      else if (k === "px_pj") [1, 5, 10, 20, 30, 41, 50, 60, 70, 82, 100, 150, 200, 250, 300, 400, 500, 600, 700, 800, 1000, 1200, 1500]
        .forEach(function(n){ L.push([pre + ":" + n, String(n), String(n) === cur]); });
      else if (k === "px_epn") for (var y = new Date().getFullYear(); y >= 1917; y--){ var t = y + "-" + String(y + 1).slice(2); L.push([pre + ":" + y, t, t === cur]); }
      else return;
      if (!L.some(function(x){ return x[2]; })) L.unshift([null, cur, true]);       // une valeur hors liste : gardée telle quelle
      var m = w.nextElementSibling && w.nextElementSibling.matches("select.c3-n") ? w.nextElementSibling : null;
      var sig = k + "|" + pre + "|" + cur;
      if (m && m._sig === sig) return;
      if (!m){ m = document.createElement("select"); m.className = "c3-n"; w.after(m);
        m.addEventListener("change", function(){ var x = m._L[m.selectedIndex]; if (!x || x[0] == null) return; m._b.setAttribute(m._att, x[0]); m._b.click(); }); }
      m._sig = sig; m._L = L; m._b = b0; m._att = att;
      m.setAttribute("aria-label", k === "age" ? (EN ? "Age" : "Âge") : k === "px_pj" ? (EN ? "Games" : "Matchs") : (EN ? "Season" : "Saison"));
      m.innerHTML = L.map(function(x){ return "<option" + (x[2] ? " selected" : "") + ">" + ech(x[1]) + "</option>"; }).join("");
      w.classList.add("c3-cache");
    });
  }
  function maj(){
    tous.forEach(function(o){ menus(o.sh); });
    tous.forEach(function(o){
      var a = contenu(o.sh);
      if (o.b.hidden !== !a) o.b.hidden = !a;
      var n = a ? compte(o.sh) : 0, bb = o.b.querySelector("b");
      // Écrit seulement quand ça change : réécrire le même chiffre est quand même une mutation, l'observateur plus bas
      // relançait maj toutes les 60 ms sans arrêt (la page ramait sur la tablette, les pastilles ne répondaient plus)
      if (bb.textContent !== String(n || "")) bb.textContent = n || "";
      if (bb.hidden !== !n) bb.hidden = !n;
      if (o.sec.hidden && !o.sh.closest(".cl")) return;  // une section fermée : rien à recompter (sauf dans un tableau complet)
      // Réécrit seulement quand ça change (sinon l'observateur plus bas relancerait maj sans arrêt)
      var t = a ? resume(o.sh) : [], nb = a ? combien(o) : "";
      if (nb) t.unshift(nb);
      var h = t.length ? "<b>" + (EN ? "Filters" : "Filtres") + "</b> " + t.map(ech).join(" · ") : "";
      if (o.s && o.s._h !== h){ o.s._h = h; o.s.innerHTML = h; o.s.hidden = !h; }
    });
  }
  function ouvrir(o){
    var v = document.createElement("div"); v.className = "c3-v";
    // La rangée de menus est collée en haut (docs/carte.css) : collée, elle forme sa propre couche (z-index 5), et le
    // tiroir des filtres, qui vit dedans, passerait SOUS le voile sombre (posé dans la section, z-index 60) : on ne
    // pouvait plus toucher une équipe. Tant que le tiroir est ouvert, la rangée monte au-dessus du voile.
    var ct = o.sh.parentElement; if (ct) ct.classList.add("c3-ouvert");
    var fermer = function(){ v.remove(); o.sh.hidden = true; if (ct) ct.classList.remove("c3-ouvert"); document.removeEventListener("keydown", esc); maj(); };
    var esc = function(e){ if (e.key === "Escape") fermer(); };
    v.addEventListener("click", fermer);
    o.sh.querySelector(".c3-ok").onclick = fermer;
    o.sh.querySelector(".c3-x").onclick = function(){
      // Tout effacer : vider la recherche, désélectionner l'équipe, remettre menus et pastilles au 1er choix
      o.sh.querySelectorAll("input[type=search]").forEach(function(i){ if (i.value){ i.value = ""; i.dispatchEvent(new Event("input", { bubbles: true })); } });
      o.sh.querySelectorAll(".peq[aria-pressed='true']").forEach(function(b){ b.click(); });
      o.sh.querySelectorAll("select").forEach(function(x){ if (x.selectedIndex > 0){ x.selectedIndex = 0; x.dispatchEvent(new Event("change", { bubbles: true })); } });
      o.sh.querySelectorAll(".row").forEach(function(r){
        // Une rangée dont le choix par défaut n'est pas le 1er bouton (ex. la stat de PB Stats : Points) le dit dans data-raz
        var rz = r.getAttribute("data-raz");
        if (rz){ var x = r.querySelector('[data-pv="' + rz + '"],[data-v="' + rz + '"]'); if (x && x.getAttribute("aria-pressed") !== "true") x.click(); return; }
        var c = [].filter.call(r.children, function(e){ return e.matches && e.matches("button.chip[aria-pressed]"); });
        if (c.length > 1 && c[0].getAttribute("aria-pressed") !== "true") c[0].click();
      });
      setTimeout(maj, 50);
    };
    document.addEventListener("keydown", esc);
    (o.sh.closest(".cl") || o.sec).appendChild(v); o.sh.hidden = false;
  }
  function poser(){
    Object.keys(GARDE).forEach(function(id){
      var sec = document.getElementById(id), ct = sec && sec.querySelector(":scope > .ctrls");
      if (!ct || ct.classList.contains("c3")) return;
      ct.classList.add("c3");
      var garde = GARDE[id].map(function(k){ return document.getElementById(k); }).filter(Boolean);
      var sh = document.createElement("div"); sh.className = "c3-sh"; sh.hidden = true; sh.setAttribute("role", "dialog");
      sh.setAttribute("aria-label", EN ? "Filters" : "Filtres");
      sh.innerHTML = '<div class="c3-t"><span>' + (EN ? "Filter" : "Filtrer") + '</span><span><button type="button" class="c3-x">' + (EN ? "Clear" : "Effacer") +
        '</button><button type="button" class="c3-ok">OK</button></span></div>';
      // Le reste de .ctrls dans le panneau : la recherche d'abord, puis les équipes, puis le reste
      var reste = [].filter.call(ct.children, function(e){ return garde.indexOf(e) < 0; });
      // La recherche, puis ce que la section affiche (ses rangées et la saison), puis les équipes, puis le bassin de joueurs
      var rang = function(e){ return e.querySelector && e.querySelector("input[type=search]") ? 0 : /^(f-|sai-|px-|wi)/.test(e.id) ? 1 : /^fe-/.test(e.id) ? 2 : /^xg-/.test(e.id) ? 3 : 1; };
      reste.forEach(function(e){ if (LBL[e.id]) e.setAttribute("data-lbl", EN ? LBL[e.id][1] : LBL[e.id][0]); });
      reste.sort(function(a, b){ return rang(a) - rang(b); }).forEach(function(e){ sh.appendChild(e); });
      var b = document.createElement("button"); b.type = "button"; b.className = "c3-b";
      b.setAttribute("aria-label", EN ? "Search and filters" : "Recherche et filtres");
      b.innerHTML = "🔍<b hidden></b>";
      // Le résumé des filtres choisis : à droite de la dernière rangée de pastilles visible (sous elle sur un téléphone
      // étroit) ; le toucher ouvre le panneau
      var s = document.createElement("button"); s.type = "button"; s.className = "c3-s"; s.hidden = true;
      if (garde.length){
        var l = document.createElement("div"); l.className = "c3-l";
        ct.insertBefore(l, garde[0]); l.appendChild(garde[0]); l.appendChild(b);
        garde.slice(1).forEach(function(r){ r.classList.add("c3-p"); });
        if (garde.length > 1){
          var der = garde[garde.length - 1], w = document.createElement("div"); w.className = "c3-w";
          ct.insertBefore(w, der); w.appendChild(der); w.appendChild(s);
        } else ct.insertBefore(s, l.nextSibling);
      } else {
        b.classList.add("seul"); b.insertAdjacentHTML("beforeend", "<span>" + (EN ? "Filter" : "Filtrer") + "</span>");
        // Le résumé des filtres à gauche du bouton, sur la même ligne
        var l2 = document.createElement("div"); l2.className = "c3-l"; l2.appendChild(s); l2.appendChild(b); ct.insertBefore(l2, ct.firstChild);
      }
      ct.appendChild(sh);
      var o = { sec: sec, sh: sh, b: b, s: s }; tous.push(o);
      b.addEventListener("click", function(){ ouvrir(o); });
      s.addEventListener("click", function(){ ouvrir(o); });
    });
    maj();
    ["click", "input", "change"].forEach(function(t){ document.addEventListener(t, function(){ setTimeout(maj, 0); }, true); });
    if (window.MutationObserver) new MutationObserver(function(){ clearTimeout(poser.t); poser.t = setTimeout(maj, 60); })
      .observe(document.querySelector("main") || document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["aria-pressed"] });
  }
  document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", function(){ setTimeout(poser, 0); }) : setTimeout(poser, 0);
})();
