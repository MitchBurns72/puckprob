
// ---- État de la page -----------------------------------------------------------
// Les cotes Mise-o-jeu que tu tapes restent sur ton appareil (localStorage) :
// la page est publique, tes mises ne regardent que toi.
let D = null;
// famille = TIRS / BUT / PASSE ; seuil = quel marché de tirs (tirs1 = 1+, tirs = 2+, ...)
// P.B Stats DB s'ouvre sur les leaders aux points de la saison en cours, en réel (Mitch, 4 déc. 2026) : wi "p" (le
// défaut), wiv "s" (Par saison : la dernière), wir "r" (Réel)
const S = { famille: "tirs", seuil: "tirs", match: "all", pos: "all", tri: "p", ver: null, smarche: "tirs", wiv: "s", wir: "r" };
// Le seuil choisi est retenu pour chaque famille (2+ tirs, 1+ but, 2+ passes...)
const SEUILS_UI = { tirs: [["tirs1", "1 tir"], ["tirs", "2 tirs"], ["tirs3", "3 tirs"], ["tirs4", "4 tirs"]],
                    buts: [["buts", "1 but"], ["buts2", "2 buts"], ["buts3", "3 buts"]],
                    passes: [["passes", "1 passe"], ["passes2", "2 passes"]],
                    pts: [["pts1", "1 point"], ["pts2", "2 points"]] };
const CHOIX = { tirs: "tirs", buts: "buts", passes: "passes", pts: "pts1" };
const marcheCourant = () => CHOIX[S.famille];
const SEUIL = { tirs1: 1, tirs: 2, tirs3: 3, tirs4: 4, buts: 1, buts2: 2, buts3: 3, passes: 1, passes2: 2, pts1: 1, pts2: 2 };
const STAT = { tirs1: "tirs", tirs: "tirs", tirs3: "tirs", tirs4: "tirs", buts: "buts", buts2: "buts", buts3: "buts",
               passes: "passes", passes2: "passes", pts1: "pts", pts2: "pts" };
const CHOIX_DEF = { ...CHOIX };
function dessinerSeuils(){
  const el = $("#f-seuil"), v0 = CHOIX[S.famille], d0 = CHOIX_DEF[S.famille];
  el.innerHTML = `<span class="lbl">Au moins</span>` + SEUILS_UI[S.famille].map(([v, t]) =>
    `<button class="chip" data-v="${v}" aria-pressed="${v === v0}">${t}</button>`).join("");
  // Le choix par défaut (2 tirs) n'est pas le 1er bouton : la loupe ne le compte pas comme un filtre, Effacer y revient
  el.dataset.raz = d0;
  el.dataset.resume = v0 !== d0 ? `${L("Au moins", "At least")} : ${(SEUILS_UI[S.famille].find(x => x[0] === v0) || [, ""])[1]}` : "";
}
const estTirs = (m) => STAT[m] === "tirs";
const L10 = { tirs: "l10_shots", buts: "l10_goals", passes: "l10_assists" };
const MOT_TIRS = ["tir", "tirs", "tirs att."];
const MOT_B = ["but", "buts", "buts att."], MOT_P = ["passe", "passes", "passes att."], MOT_PT = ["point", "points", "points att."];
const MOT = { tirs1: MOT_TIRS, tirs: MOT_TIRS, tirs3: MOT_TIRS, tirs4: MOT_TIRS, buts: MOT_B, buts2: MOT_B, buts3: MOT_B,
              passes: MOT_P, passes2: MOT_P, pts1: MOT_PT, pts2: MOT_PT };
const NOM_MARCHE = { tirs1: "Tirs 1+", tirs: "Tirs 2+", tirs3: "Tirs 3+", tirs4: "Tirs 4+", buts: "But", buts2: "2+ buts", buts3: "3+ buts",
                     passes: "Passe", passes2: "2+ passes", pts1: "1+ point", pts2: "2+ points",
                     victoire: "Victoire", total55: "+5.5 buts", total65: "+6.5 buts", "victoire (domicile)": "Victoire" };

const $ = (s) => document.querySelector(s);
// Version publique (puckprob.ca) : seulement des probabilités. Même page, drapeau sur <html>.
const PUBLIC = document.documentElement.dataset.public === "1";
// Version PREMIUM (prive.html, idée de Mitch) : copie conforme du site public + les cotes des bookmakers, la valeur
// vs la cote et l'onglet Bets. Même page, deux drapeaux : data-public="1" (le look) et data-prive="1" (les données
// complètes chiffrées). COTES = on montre les cotes (ta vieille version privée, ou la version premium).
const PREMIUM = PUBLIC && document.documentElement.dataset.prive === "1";
const COTES = !PUBLIC || PREMIUM;
// Version publique anglaise (puckprob.ca) : le texte affiché est traduit à la volée.
// Pourquoi à la volée : le code reste le même que ta version (en français) ; un seul dictionnaire
// (TR, plus quelques règles TR_RE pour le texte qui contient des chiffres) traduit tout ce qui
// apparaît à l'écran, même ce qui est redessiné en live.
const EN = PUBLIC && document.documentElement.lang === "en";
const LANG = EN ? "en-CA" : "fr-CA";
// Chemins des pages texte du site public, selon la langue (puckprob.ca = anglais, puckprob.ca/fr = français)
const CH = EN ? { j: "players/", t: "trophies/", c: "stanley-cup/", e: "teams/", b: "track-record/", a: "about/", n: "whats-new/" }
              : { j: "joueurs/", t: "trophees/", c: "coupe-stanley/", e: "equipes/", b: "bilan/", a: "a-propos/", n: "nouveautes/" };
const TR = {};      // rempli plus bas (bloc « Dictionnaire anglais »)
const TR_RE = [];
function trTexte(t){
  if (!EN || !t) return t;
  const k = t.trim();
  if (!k) return t;
  let r = TR[k];
  if (r == null){
    r = k;
    for (const [re, rep] of TR_RE) r = r.replace(re, rep);
    if (r === k) return t;
  }
  return t.replace(k, r);
}
function traduire(n){
  if (!EN || !n) return;
  if (n.nodeType === 3){ const v = trTexte(n.nodeValue); if (v !== n.nodeValue) n.nodeValue = v; return; }
  if (n.nodeType !== 1 || n.tagName === "SCRIPT" || n.tagName === "STYLE") return;
  for (const a of ["title", "aria-label", "placeholder", "alt"]){
    const v0 = n.getAttribute?.(a);
    if (v0){ const v = trTexte(v0); if (v !== v0) n.setAttribute(a, v); }
  }
  for (const c of n.childNodes) traduire(c);
}
if (EN) new MutationObserver(ms => ms.forEach(m => {
  if (m.type === "characterData") traduire(m.target); else m.addedNodes.forEach(traduire);
})).observe(document.documentElement, { childList: true, subtree: true, characterData: true });
// ---- Dictionnaire anglais (version publique en anglais seulement) ----
// Clé = texte exact affiché en français (sans les espaces autour) ; valeur = l'anglais.
// Le texte qui contient des chiffres ou des noms d'équipe passe par les règles TR_RE plus bas.
Object.assign(TR, {
  // Version premium anglaise : les ajouts (cotes, valeur, bets)
  "Valeur vs cote": "Value vs odds", "Copier mes bets": "Copy my bets", "Importer": "Import", "Importer ce texte": "Import this text",
  "Ajouter depuis une capture Mise-o-jeu": "Add from a Mise-o-jeu screenshot", "Marché US sans marge": "US market, no margin",
  // Onglets, filtres, boutons
  "Joueurs": "Players", "Matchs": "Games", "G.P. Joueurs": "G.P. Players", "G.P. Matchs": "G.P. Games", "Trophées": "PB Awards Projections", "Tirs": "Shots", "But": "Goal", "Passe": "Assist",
  "Points": "Points", "Au moins": "At least", "Tous": "All", "Avants": "Forwards", "Déf.": "Def.", "Trier": "Sort",
  "Probabilité": "Probability", "Coupe": "Cup", "Classement": "Standings", "Présidents": "Presidents", "Rocket": "Rocket",
  "Lindsay": "Lindsay", "Toute la ligue": "Whole league", "Est": "East", "Ouest": "West", "Séries": "Playoffs",
  "2e ronde": "2nd round", "Fin. conf.": "Conf. final", "Finale": "Final", "Chargement…": "Loading…",
  "Live : aucun match commencé pour l'instant.": "Live: no game has started yet.",
  "Données introuvables. La première exécution n'a peut-être pas encore roulé.": "Data not found. The first run may not have happened yet.",
  "Pourquoi ce %": "Why this %", "Avant": "Forward", "Déf": "Def.", "Gardien": "Goalie",
  // Fiche joueur
  "PJ": "GP", "B": "G", "A": "A", "Pts": "Pts", "tirs": "shots", "min/match": "min/game", "B,": "G,", "A,": "A,", "Pts,": "Pts,",
  "Projection fin de saison": "End-of-season projection", "Rétro": "Retro", "B2B": "B2B", "Absent dernier match": "Missed last game",
  "Décision tardive": "Game-time decision", "Avant l'alignement": "Before lineups", "Alignement confirmé": "Lineup confirmed", "Soir": "Tonight",
  "1er trio": "1st line", "2e trio": "2nd line", "3e trio": "3rd line", "4e trio": "4th line",
  "1re paire": "1st pair", "2e paire": "2nd pair", "3e paire": "3rd pair", "Pas dans l'alignement": "Not in the lineup",
  "aucune unité": "no unit", "PP1": "PP1", "PP2": "PP2", "absent": "out", "ce soir": "tonight",
  "Son rythme par match joué, sur les matchs qui restent à son équipe": "His per-game pace over his team's remaining games",
  // « Pourquoi ce % »
  "Tirs/60 :": "Shots/60:", "Par les cadrés :": "From shots on goal:", "Par les tentatives :": "From attempts:",
  "Poids des tentatives :": "Weight of attempts:", "Temps de glace prévu :": "Expected ice time:", "Adversaire :": "Opponent:",
  "Domicile :": "Home:", "Visiteur :": "Away:", "Deux soirs de suite :": "Back-to-back:", "Avantage numérique prévu :": "Expected power play:",
  "Pointage prévu :": "Expected score:", "Marqueur officiel de l'aréna :": "Arena scorekeeper:", "Son rôle :": "His role:",
  "Tirs attendus :": "Expected shots:", "% de ses tirs qui rentrent :": "% of his shots that go in:", "Buts attendus :": "Expected goals:",
  "Passes attendues :": "Expected assists:", "Points attendus :": "Expected points:", "PP projeté :": "Projected PP:",
  "(déjà dans les tirs attendus)": "(already in expected shots)", "= buts attendus + passes attendues": "= expected goals + expected assists",
  "vs la moyenne": "vs average",
  "On part de son rythme de tirs, puis chaque facteur fait monter (+) ou baisser (−) ses chances par rapport à un match ordinaire. Le total devient une probabilité.":
    "We start from his shot rate, then each factor pushes his chances up (+) or down (−) compared to an ordinary game. The total becomes a probability.",
  "Son rythme de tirs par 60 minutes, pondéré vers ses matchs récents et ramené vers la moyenne s'il a peu joué.":
    "His shots per 60 minutes, weighted toward recent games and pulled toward the average if he has played little.",
  "Ses tentatives ratées ou bloquées prédisent bien ses tirs futurs : on les mélange à ses tirs cadrés.":
    "His missed and blocked attempts predict his future shots well: we blend them with his shots on goal.",
  "Plus il joue, plus il a de chances de tirer.": "The more he plays, the more chances he has to shoot.",
  "Il tire plus quand il joue là.": "He shoots more when he plays there.", "Il tire moins quand il joue là.": "He shoots less when he plays there.",
  "Effet mesuré des matchs en deux soirs consécutifs.": "Measured effect of games on back-to-back nights.",
  "Fatigue d'un 2e match en deux soirs.": "Fatigue from a second game in two nights.",
  "Il tire plus que d'habitude contre eux (ramené vers la moyenne).": "He shoots more than usual against them (pulled toward the average).",
  "Il tire moins que d'habitude contre eux (ramené vers la moyenne).": "He shoots less than usual against them (pulled toward the average).",
  "En avantage numérique, on tire beaucoup plus : chaque minute compte double ou plus.": "On the power play, players shoot a lot more: each minute counts double or more.",
  "Son équipe risque de tirer de l'arrière : elle va pousser et tirer plus.": "His team may be trailing: it will push and shoot more.",
  "Son équipe devrait mener : elle va protéger son avance et tirer moins.": "His team should be leading: it will protect the lead and shoot less.",
  "Les marqueurs de cet aréna comptent plus de tirs que la moyenne.": "This arena's scorekeepers count more shots than average.",
  "Les marqueurs de cet aréna comptent moins de tirs que la moyenne.": "This arena's scorekeepers count fewer shots than average.",
  "Les joueurs de son trio et de sa position tirent plus : ça compte quand ses propres données sont minces.": "Players on his line and at his position shoot more: it matters when his own data is thin.",
  "Les joueurs de son trio et de sa position tirent moins : ça compte quand ses propres données sont minces.": "Players on his line and at his position shoot less: it matters when his own data is thin.",
  "Son taux de réussite, ramené vers la moyenne : une séquence chanceuse ou malchanceuse finit toujours par s'équilibrer.": "His shooting percentage, pulled toward the average: lucky or unlucky streaks always even out.",
  "Plus son équipe devrait marquer, plus il a de chances d'obtenir une passe.": "The more his team should score, the better his chances of an assist.",
  "Son équipe devrait marquer moins que d'habitude : moins de passes à distribuer.": "His team should score less than usual: fewer assists to go around.",
  "On additionne ses buts et ses passes attendus, puis on calcule les chances d'atteindre le seuil.": "We add his expected goals and assists, then compute the chance of reaching the threshold.",
  // Tendances (registre)
  "À domicile": "At home", "À l'étranger": "On the road", "Back-to-back": "Back-to-back", "Vs équipes physiques": "Vs physical teams",
  "Vs équipes pas physiques": "Vs non-physical teams", "Soirs avec beaucoup de PP": "Nights with lots of PP", "Soirs sans PP": "Nights without PP",
  "Finition (buts vs PBxG)": "Finishing (goals vs PBxG)", "Passeur (passes vs PBxG sur la glace)": "Playmaking (assists vs on-ice PBxG)",
  "Tout-ou-rien": "All-or-nothing", "Ce soir : tirs": "Tonight: shots", "buts": "goals", "passes": "assists",
  "Ses tendances à lui, mesurées sur ses propres matchs. Centre = comme un joueur moyen. +12 % = il fait 12 % mieux que prévu dans cette situation. Le trait montre son chiffre brut ; la barre pleine, celui qu'on utilise une fois ramené vers la moyenne. Fiabilité = à quel point on s'y fie : peu de matchs donne une barre pâle.":
    "His own tendencies, measured on his own games. Center = like an average player. +12% = he does 12% better than expected in that situation. The tick shows his raw number; the filled bar, the one we use after pulling it toward the average. Reliability = how much we trust it: few games gives a pale bar.",
  // Guides
  "Comment lire les joueurs": "How to read players", "Comment lire les matchs": "How to read games", "Comment lire les trophées": "How to read awards",
  "Le gros % = les chances que le joueur atteigne le seuil choisi ce soir (exemple : 2 tirs ou plus). C'est tout ce qu'on publie : des probabilités.":
    "The big % = the chance the player reaches the chosen threshold tonight (example: 2 or more shots). That's all we publish: probabilities.",
  "Derrière chaque %, nos propres modèles d'apprentissage automatique : des années de données de la ligue, la forme du joueur, son rôle, l'adversaire et l'alignement du soir (DailyFaceoff). Vous avez le résultat ; la recette reste dans la cuisine.":
    "Behind every %: our own machine-learning models, built on years of league data, the player's form, his role, the opponent and tonight's lineup (DailyFaceoff). You get the result; the recipe stays in the kitchen.",
  "Les modèles sont remis à l'épreuve chaque semaine sur les vrais résultats, et tout est vérifié dans le Bilan. Les petites barres = ses 10 derniers matchs (en couleur : seuil atteint).":
    "The models are put back to the test every week against real results, and everything is checked in Quality Control. The small bars = his last 10 games (colored: threshold reached).",
  "Une carte par match : les deux équipes dans leurs couleurs, la plus encadrée de blanc est la favorite. Touche une carte : « Alignement » montre les trios, les gardiens et le score prédit joueur par joueur ; « Probs » montre la victoire en 60 minutes, les totaux, la forme et les duels directs.":
    "One card per game: both teams in their colors, the one framed in white is the favorite. Tap a card: \"Roster\" shows the lines, the goalies and the player-by-player predicted score; \"Probs\" shows the 60-minute win, the totals, recent form and head-to-head.",
  "Victoire = chances de gagner, prolongation et tirs de barrage compris. Buts attendus = la moyenne de buts prévue pour chaque équipe ; les probs de +5,5 ou +6,5 buts en découlent.":
    "Win = chance of winning, overtime and shootout included. Expected goals = the average number of goals projected for each team; the over 5.5 and 6.5 goal probs follow from it.",
  "Le calcul combine la forme récente, l'attaque et la défensive des deux équipes, les gardiens et les matchs en deux soirs de suite. Avec l'alignement, chaque joueur est calculé un par un puis additionné.":
    "The calculation combines recent form, both teams' offense and defense, the goalies and back-to-backs. With the lineup, each player is computed one by one and then added up.",
  "On rejoue le reste de la saison 10 000 fois. Le % = la part des simulations où le joueur ou l'équipe gagne.":
    "We replay the rest of the season 10,000 times. The % = the share of simulations where the player or team wins.",
  "Pour les trophées votés (Hart, Norris, Vezina, Calder, Selke, Lady Byng, Ted-Lindsay, Jack Adams), on a appris ce que les votants récompensent à partir des gagnants des saisons passées. Exemple : au Selke, la réputation compte beaucoup. Sous chaque liste, on montre si ça aurait marché à pareille date les années d'avant.":
    "For voted awards (Hart, Norris, Vezina, Calder, Selke, Lady Byng, Ted Lindsay, Jack Adams), we learned what voters reward from past winners. Example: for the Selke, reputation matters a lot. Under each list, we show whether it would have worked on the same date in past years.",
  // Matchs
  "Victoire": "Win", "Nul": "Tie", "Total de buts": "Total goals", "Total projeté": "Projected total", "Score prédit": "Predicted score",
  "Tirs les plus probables": "Most likely shots", "Buts attendus": "Expected goals", "Alignements": "Lineups", "estimé": "estimated",
  "gardien pas encore annoncé": "goalie not announced yet", "Confirmé": "Confirmed", "Probable": "Likely", "Pas confirmé": "Not confirmed",
  "Blessés": "Injured", "Avantage numérique": "Power play", "Pas commencé": "Not started", "En cours": "In progress", "Final": "Final",
  "À venir": "Upcoming", "Équipes physiques": "Physical teams", " · égal après 60 min": " · tied after 60 min", "Nul après 60 min": "Tied after 60 min",
  "DailyFaceoff n'a pas encore d'alignement. Joueurs probables selon les derniers matchs.": "DailyFaceoff has no lineup yet. Likely players based on recent games.",
  "Mises en échec par match vs la moyenne de la ligue": "Hits per game vs league average",
  // Trophées
  "Coupe Stanley": "Stanley Cup", "Classement final": "Final standings", "Association de l'Est": "Eastern Conference",
  "Association de l'Ouest": "Western Conference", "Équipe": "Team", "Trophée des Présidents": "Presidents' Trophy", "Jennings": "Jennings",
  "Jack Adams": "Jack Adams", "Art Ross": "Art Ross", "Maurice-Richard": "Rocket Richard", "Ted-Lindsay": "Ted Lindsay",
  "Les gagnants, à pareille date": "The winners, on the same date", "Les champions, à pareille date": "The champions, on the same date",
  "Saison": "Season", "Gagnant": "Winner", "Son rang": "His rank", "Meneur": "Leader", "Premier": "Leader", "% donné": "% given",
  "Champion": "Champion", "Class.": "Stand.", "Favori": "Favorite", "victoires": "wins", "% arrêts": "save %", "moy.": "GAA",
  "pts/match": "pts/game", "Pas le même gagnant que le Hart ?": "Not the same winner as the Hart?",
  "chance que le Ted-Lindsay aille à un autre joueur que le gagnant du Hart": "chance the Ted Lindsay goes to someone other than the Hart winner",
  "saisons où c'est arrivé depuis 2009-10": "seasons where it happened since 2009-10", "Si ce n'est pas le gagnant du Hart, qui ?": "If it's not the Hart winner, who?",
  "Pourquoi ça diffère : les journalistes (Hart) récompensent la valeur pour l'équipe, les buts, et parfois un gardien. Les joueurs (Lindsay) prennent le meilleur producteur : chaque fois, leur gagnant était 1er en points ou en points par match.":
    "Why they differ: writers (Hart) reward value to the team, goals, and sometimes a goalie. Players (Lindsay) pick the best producer: every time, their winner was 1st in points or in points per game.",
  "Salaires": "Salaries", "Top 100 points": "Top 100 points", "Top 100 buts": "Top 100 goals", "Joueurs actuels": "Current players",
  "Chercher un joueur": "Search a player", "Palmarès": "Trophy history", "Chercher un joueur de l'histoire": "Search any player in history", "Chercher un gardien": "Search a goalie", "Chargement des carrières…": "Loading careers…", "Le What if arrive au prochain calcul.": "P.B Stats DB arrives with the next update.",
  "Aucun joueur trouvé.": "No player found.", "points réels": "real points", "points what if": "PB Era-Adjusted points", "rang réel": "real rank",
  "rang what if": "PB Era-Adjusted rank", "Réel": "Real", "Éq.": "Team", "Total": "Total", "Fermer": "Close",
  "projeté": "projected", "min de pénalité": "penalty minutes", "mises au jeu": "faceoffs", "son équipe gagne": "his team wins",
  "réputation :": "reputation:", "déjà gagné": "already won", "% de Coupe jour après jour": "Cup % day by day", "Classer par": "Sort by",
  "Gagnant à pareille date": "Winner on the same date",
  // Pied de page
  ". Site indépendant, non affilié à la LNH ni à ses équipes.": ". Independent site, not affiliated with the NHL or its teams.",
  "calcule des probabilités à partir des données publiques de la ligue, des statistiques avancées de": "computes probabilities from public league data, advanced stats from",
  "et des alignements de": "and lineups from",
  // Équipes (noms français -> anglais)
  "Caroline": "Carolina", "Détroit": "Detroit", "Floride": "Florida", "Philadelphie": "Philadelphia", "Montréal": "Montreal",
  // Attributs
  "Filtrer par match": "Filter by game", "Matchs de ce soir": "Tonight's games", "Version française": "Version française",
  "Écart en points de % depuis le calcul d'hier": "Change in % points since yesterday",
});

// Règles pour le texte qui contient des chiffres ou des équipes (l'ordre compte : du plus précis au plus général)
const T3 = "([A-Z]{3})", N = "([\\d.,  ]+)";
for (const [re, rep] of [
  [`^Tous les matchs \\((\\d+)\\)$`, "All games ($1)"],
  [`^Tirs (\\d)\\+$`, "$1+ shots"], [`^(\\d)\\+ buts$`, "$1+ goals"], [`^(\\d)\\+ passes$`, "$1+ assists"],
  [`^(\\d) tirs?$`, (m, n) => `${n} shot${n > 1 ? "s" : ""}`], [`^(\\d) buts?$`, (m, n) => `${n} goal${n > 1 ? "s" : ""}`],
  [`^(\\d) passes?$`, (m, n) => `${n} assist${n > 1 ? "s" : ""}`], [`^(\\d) points?$`, (m, n) => `${n} point${n > 1 ? "s" : ""}`],
  [`^${N} tirs att\\.$`, "$1 exp. shots"], [`^${N} buts att\\.$`, "$1 exp. goals"], [`^${N} passes att\\.$`, "$1 exp. assists"], [`^${N} points att\\.$`, "$1 exp. points"],
  [`^Projection fin de saison \\((\\d+) matchs possibles\\) :$`, "End-of-season projection ($1 possible games):"],
  [`^Calculé à (.+)$`, "Computed at $1"],
  [`^${T3} vs ${T3}$`, "$1 vs $2"], [`^${T3} @ ${T3}$`, "$1 @ $2"],
  [`^${T3} · Avant · (\\d+) matchs$`, "$1 · Forward · $2 games"], [`^${T3} · Déf\\. · (\\d+) matchs$`, "$1 · Def. · $2 games"],
  [`^${T3} · Gardien · (\\d+) matchs$`, "$1 · Goalie · $2 games"], [`^${T3} · (\\d+) matchs$`, "$1 · $2 games"],
  [`^Vs ${T3} \\((\\d+) m\\.\\) :$`, "Vs $1 ($2 g.):"], [`^Indiscipline ${T3} :$`, "$1 discipline:"], [`^Robustesse de ${T3} :$`, "$1 physicality:"],
  [`^Gardiens ${T3} :$`, "$1 goalies:"], [`^Buts attendus de ${T3} :$`, "$1 expected goals:"],
  [`^${T3} accorde plus de tirs que la moyenne\\.$`, "$1 allows more shots than average."],
  [`^${T3} accorde moins de tirs que la moyenne\\.$`, "$1 allows fewer shots than average."],
  [`^${T3} prend plus de pénalités : plus d'avantages numériques\\.$`, "$1 takes more penalties: more power plays."],
  [`^${T3} prend moins de pénalités : moins d'avantages numériques\\.$`, "$1 takes fewer penalties: fewer power plays."],
  [`^${T3} joue moins physique : plus d'espace\\.$`, "$1 plays less physical: more space."],
  [`^${T3} joue physique : moins d'espace pour tirer\\.$`, "$1 plays physical: less room to shoot."],
  [`^Le gardien de ${T3} accorde plus de buts que la moyenne\\.$`, "$1's goalie allows more goals than average."],
  [`^Le gardien de ${T3} est meilleur que la moyenne\\.$`, "$1's goalie is better than average."],
  [`^Avec cette moyenne de buts attendus, on calcule les chances d'en marquer (\\d+) ou plus\\.$`, "From these expected goals, we compute the chance of scoring $1 or more."],
  [`^\\(même calcul que « But », lu à (\\d+)\\+\\)$`, "(same calculation as “Goal”, read at $1+)"], [`^\\(lu à (\\d+)\\+\\)$`, "(read at $1+)"],
  [`^\\((\\d[\\d.]*) min PP = ([\\d.]+) min à 5 c\\. 5\\)$`, "($1 min PP = $2 min at 5-on-5)"],
  [`^/60 \\((\\d+) % cadrées\\)$`, "/60 ($1% on goal)"], [`^(\\d+) % cadrées\\)$`, "$1% on goal)"],
  [`^Ses tendances de (.+) \\((\\d+) matchs dans nos données\\)$`, "His tendencies: $1 ($2 games in our data)"],
  [`^Registre de (.+) \\((\\d+) matchs dans nos données\\)$`, "$1's tendencies ($2 games in our data)"],
  [`^fiabilité (\\d+) %$`, "reliability $1%"], [`^Brut (.+) · crédibilité (\\d+) %$`, "Raw $1 · credibility $2%"],
  [`^Robustesse ([+−-]\\d+) %$`, "Physicality $1%"],
  [`^(\\d+) derniers matchs$`, "last $1 games"], [`^${T3} (\\d+) derniers :$`, "$1 last $2:"],
  [`^Calculé joueur par joueur : (\\d+) joueurs de l'alignement\\.$`, "Computed player by player: $1 players in the lineup."],
  [`^Calculé joueur par joueur : (\\d+) joueurs de l'alignement, dont (\\d+) sans prédiction \\(moyenne de leur position\\)\\.$`, "Computed player by player: $1 players in the lineup, $2 without a prediction (position average)."],
  [`^Alignements · (.+)$`, "Lineups · $1"], [`^(.+) : estimé$`, "$1: estimated"],
  [`^Victoire en 60 min · (\\d+) issues$`, "Win in 60 min · $1 outcomes"], [`^Plus de (.+)$`, "Over $1"], [`^Plus (.+)$`, "Over $1"], [`^Moins (.+)$`, "Under $1"],
  [`^autres : (.+) · victoire ${T3} (\\d+) %$`, "others: $1 · $2 win $3%"], [`^Duels directs \\((\\d+)\\) :$`, "Head-to-head ($1):"],
  [`^, (\\d+) BP / (\\d+) BC$`, ", $1 GF / $2 GA"], [`^(\\d+) % du temps entre$`, "$1% of the time between"],
  [`^(\\d+) pts en (\\d+) matchs, projeté (\\d+)$`, "$1 pts in $2 games, projected $3"],
  [`^pts \\((\\d+) B, (\\d+) A\\)$`, "pts ($1 G, $2 A)"], [`^(\\d+)e ronde$`, "Round $1"], [`^1er$`, "1st"], [`^(\\d+)e$`, (m, d) => d + (/1[123]$/.test(d) ? "th" : ({ 1: "st", 2: "nd", 3: "rd" })[d.slice(-1)] || "th")],
  [`^Classer par (.+)$`, (m, x) => "Sort by " + (TR[x] || x)], [`^${T3} à ${T3}$`, "$1 at $2"], [`^(\\d+) buts accordés en (\\d+) matchs, projeté (\\d+)$`, "$1 goals against in $2 games, projected $3"],
  [`^(\\d+) % des points projetés, attendu (\\d+) % avant la saison$`, "$1% of projected points, expected $2% before the season"],
  [`^projeté (\\d+) pts$`, "projected $1 pts"], [`^projeté (\\d+) victoires$`, "projected $1 wins"], [`^projeté (\\d+) buts$`, "projected $1 goals"],
  [`^dans le top (\\d+) en (points|buts|victoires) à pareille date$`, (m, n, s) => `in the top ${n} in ${({ points: "points", buts: "goals", victoires: "wins" })[s]} on the same date`],
  [`^gagnants qui menaient déjà en (points|buts|victoires)$`, (m, s) => `winners who already led in ${({ points: "points", buts: "goals", victoires: "wins" })[s]}`],
  [`^chance moyenne que la simulation leur donnait ce jour-là$`, "average chance the simulation gave them that day"],
  [`^(\\d+)/(\\d+)$`, "$1/$2"],
  // Grandes phrases des trophées (avec chiffres)
  [`^([\\d,  ]+) fins de saison simulées à partir d'aujourd'hui \\((\\d+|undefined) matchs restants\\), puis les séries au vrai format\\. La force de chaque équipe \\(Elo\\) est recalculée match par match depuis 2008 \\(([\\d,  ]+) matchs\\), avec les réglages qui prédisaient le mieux chaque match avant qu'il soit joué\\.$`,
    "$1 season endings simulated from today ($2 games left), then the playoffs in the real format. Each team's strength (Elo) is recomputed game by game since 2008 ($3 games), with the settings that best predicted each game before it was played."],
  [`^Mis à jour le (.+?)\\. Réglages Elo : (.+)$`, (m, d, r) => `Updated ${d}. Elo settings: ${r.replace("vitesse", "speed").replace("avantage de la glace", "home ice")
      .replace("écart de buts", "goal margin").replace("retour vers la moyenne l'été", "summer regression to the mean").replace(/ %/g, "%")}`],
  [`^Les chances de chaque équipe de finir à chaque rang de son association, sur ([\\d,  ]+) fins de saison simulées\\. (.+)$`,
    "Each team's chance of finishing in each spot of its conference, over $1 simulated season endings. Teams are sorted by average rank (the small number under the name). The line after 8th is a guide: the playoffs go through the divisions; actual qualification is in the Playoffs column."],
  [`^Le plus de points en saison\\. ([\\d,  ]+) fins de saison simulées : (.+)$`, "Most points in the season. $1 simulated season endings: each player's pace (blended with his previous season), his remaining games and some randomness. Most points wins."],
  [`^Le Rocket : le plus de buts en saison\\. ([\\d,  ]+) fins de saison simulées : (.+)$`, "The Rocket: most goals in the season. $1 simulated season endings: each player's goal pace (blended with his previous season), his remaining games and some randomness. Most goals wins."],
  [`^Meilleur bilan de la saison régulière\\. Tiré des ([\\d,  ]+) fins de saison de la Coupe : (.+)$`, "Best regular-season record. Taken from the Cup's $1 season endings: the share of times the team finishes first overall."],
  [`^Les gardiens de l'équipe qui accorde le moins de buts\\. ([\\d,  ]+) fins de saison simulées : (.+)$`, "The goalies of the team that allows the fewest goals. $1 simulated season endings: each team's goals-against pace (pulled toward the average early in the season) over its remaining games."],
  [`^Entraîneur de l'année \\(vote\\) : on donne l'équipe, son coach est le candidat\\. C'est un vote\\. (.+)$`, "Coach of the year (vote): we rank the team; its coach is the candidate. It's a vote. What voters reward, learned from winners since 2009-10."],
  [`^(Joueur le plus utile à son équipe \\(vote des journalistes\\)|Meilleur joueur selon les joueurs \\(vote\\)|Meilleur défenseur \\(vote\\)|Meilleur gardien \\(vote\\)|Meilleure recrue \\(vote\\)|Meilleur attaquant défensif \\(vote\\)|Esprit sportif et talent \\(vote\\))\\. C'est un vote : on ne le simule pas, on apprend ce que les votants récompensent\\. Score appris sur les gagnants depuis 2009-10 \\((\\d+|\\?) saisons\\) : (.*?)\\. Puis ([\\d,  ]+) fins de saison simulées\\.(.*)$`,
    (m, d, n, w, sims, fin) => `${({ "Joueur le plus utile à son équipe (vote des journalistes)": "Most valuable player to his team (writers' vote)", "Meilleur joueur selon les joueurs (vote)": "Best player according to the players (vote)", "Meilleur défenseur (vote)": "Best defenseman (vote)", "Meilleur gardien (vote)": "Best goaltender (vote)", "Meilleure recrue (vote)": "Best rookie (vote)", "Meilleur attaquant défensif (vote)": "Best defensive forward (vote)", "Esprit sportif et talent (vote)": "Sportsmanship and skill (vote)" })[d]}. It's a vote: we don't simulate it, we learn what voters reward. Score learned from winners since 2009-10 (${n} seasons): ${trPoids(w)}. Then ${sims} simulated season endings.${fin ? " Goalies aren't in the list: 2 of the last 17 Hart winners (Price 2015, Hellebuyck 2025) couldn't be predicted by this score." : ""}`],
  [`^Chaque saison depuis (\\d{4}-\\d{2}), au même jour de saison qu'aujourd'hui, avec seulement ce qui était connu ce jour-là\\.$`, "Every season since $1, on the same day of the season as today, using only what was known that day."],
]) TR_RE.push([new RegExp(re), rep]);
// Les poids des votes (« 85 % points, 15 % succès de l'équipe »)
TR_RE.push([/ : estimé/g, ": estimated"]);
TR_RE.push([/^([A-Z]{3}) · (\d+) pts · (\d+) matchs$/, "$1 · $2 pts · $3 games"]);
// Trio / paire dans le bloc « du soir » (« 2e trio · PP1 », « 1re paire · aucune unité »)
TR_RE.push([/\b1er trio\b/g, "1st line"], [/\b2e trio\b/g, "2nd line"], [/\b3e trio\b/g, "3rd line"], [/\b4e trio\b/g, "4th line"],
           [/\b1re paire\b/g, "1st pair"], [/\b2e paire\b/g, "2nd pair"], [/\b3e paire\b/g, "3rd pair"], [/aucune unité/g, "no PP unit"]);
function trPoids(w){
  return w.replace(/ %/g, "%").replace("points par match", "points per game").replace("succès de l'équipe", "team success").replace("temps de glace", "ice time")
    .replace("peu de pénalités", "few penalties").replace("% d'arrêts", "save %").replace("victoires", "wins").replace("matchs joués", "games played")
    .replace("mises au jeu", "faceoffs").replace("réputation (Selke et places de finaliste des 6 dernières saisons)", "reputation (Selkes and finalist spots in the last 6 seasons)")
    .replace("équipe qui gagne", "winning team").replace("bonus défenseur", "defenseman bonus").replace("points", "points");
}

const pct = (x) => Math.round(x * 100);
// Une PROBABILITÉ (0 à 1) : le % jaune de PuckProb, seulement pour ça
const probH = (x, dec) => x == null ? "–" : `<span class="pbp">${dec ? (x * 100).toFixed(dec).replace(".", EN ? "." : ",") : Math.round(x * 100)}<i>%</i></span>`;
// Un RANG CENTILE (0 à 100, 100 = le plus de ce que la stat mesure) : « 92e » / « 92nd », jamais avec un %
const centSuf = (v) => { if (!EN) return Math.round(v) === 1 && v === Math.round(v) ? "er" : "e";
  const n = Math.round(v), d = n % 100; return v !== n ? "th" : d >= 11 && d <= 13 ? "th" : ["th", "st", "nd", "rd"][n % 10] || "th"; };
const centNb = (v, dec) => dec ? (Math.round(v * 10) / 10).toFixed(1).replace(".", EN ? "." : ",") : String(Math.round(v));
const cent = (v, dec) => v == null ? "–" : `<span class="cnt" style="--cc:${dnaCoul(v)}">${centNb(v, dec)}<sup>${centSuf(dec ? Math.round(v * 10) / 10 : v)}</sup></span>`;
const centT = (v, dec) => v == null ? "–" : centNb(v, dec) + centSuf(dec ? Math.round(v * 10) / 10 : v);
// Le rang centile tiré d'un rang officiel (n° 1 = 100) : la MÊME règle dans les listes In House et dans les fiches, pour
// que le même gars ait le même centile partout
const rgC = (rg, n, inv) => { if (!rg || !n) return null; const r = Math.min(n, Math.max(1, inv ? n - rg + 1 : rg)); return n > 1 ? Math.round(100 * (1 - (r - 1) / (n - 1))) : 100; };
const store = {
  get(k){ try { return localStorage.getItem(k); } catch(e){ return null; } },
  set(k,v){ try { v === "" ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch(e){} }
};
const cle = (...p) => ["cote", D.date, ...p].join(":");
function lireCote(k){
  const v = parseFloat((store.get(k) || "").replace(",", "."));
  return v > 1 ? v : null;
}

// Prédiction d'un joueur pour un marché. Les entrées du 17 octobre sont dans
// l'ancien format (tirs seulement : preds[v] = {p, lam}).
// Couleur principale de chaque équipe (bande et photo des joueurs, fond des matchs)
const COULEUR = { ANA: "#F47A38", BOS: "#FFB81C", BUF: "#003087", CGY: "#C8102E", CAR: "#CE1126", CHI: "#CF0A2C",
  COL: "#6F263D", CBJ: "#002654", DAL: "#006847", DET: "#CE1126", EDM: "#FF4C00", FLA: "#C8102E", LAK: "#A2AAAD",
  MIN: "#154734", MTL: "#AF1E2D", NSH: "#FFB81C", NJD: "#CE1126", NYI: "#00539B", NYR: "#0038A8", OTT: "#C52032",
  PHI: "#F74902", PIT: "#FCB514", SJS: "#006D75", SEA: "#68A2B9", STL: "#002F87", TBL: "#002868", TOR: "#00205B",
  UTA: "#6CACE4", VAN: "#00205B", VGK: "#B4975A", WSH: "#C8102E", WPG: "#004C97",
  // Anciennes équipes (What if) : couleurs principales approximatives
  MNS: "#007A33", HFD: "#00843D", PHX: "#8C2633", ARI: "#8C2633", WIN: "#002E62", QUE: "#0050A0", ATL: "#041E42",
  AFM: "#C8102E", NYA: "#1A3B8F", BRK: "#1A3B8F", CLR: "#003F87", CGS: "#00665E", OAK: "#00665E", CLE: "#C8102E",
  KCS: "#004B87", MMR: "#7A1F2B", SEN: "#B5121B", SLE: "#B5121B", PIR: "#333333", TSP: "#00843D", TAN: "#00205B",
  DCG: "#CE1126", DFL: "#CE1126", HAM: "#B8860B", QUA: "#F47A38", QBD: "#0050A0", MWN: "#C8102E" };
const coul = (t) => COULEUR[t] || "#6B7C8C";
// Les vraies couleurs des équipes (guides de marque de la LNH) et la règle des pastilles et des fiches (idée de Mitch) :
// fond = la couleur foncée de l'équipe (sa 1re ou 2e couleur si elle est foncée, sinon la plus foncée, souvent le noir),
// chiffre = la couleur suivante qui ressort assez (contraste 3:1), sinon le blanc ; contour = la 3e couleur, sinon le blanc ;
// fond des fiches = un crème de la couleur du chiffre. Même règle que src/couleurs.py (les pages du site) : garder pareil.
const PALETTES = { ANA: ["#F47A38", "#B9975B", "#C1C6C8", "#000000"], BOS: ["#FFB81C", "#000000", "#FFFFFF"], BUF: ["#003087", "#FFB81C", "#A2AAAD", "#C8102E"], CGY: ["#C8102E", "#F1BE48", "#111111", "#FFFFFF"], CAR: ["#CE1126", "#000000", "#A2AAAD", "#FFFFFF"], CHI: ["#CF0A2C", "#000000", "#FF671B", "#00833E", "#FFD100"], COL: ["#6F263D", "#236192", "#A2AAAD", "#000000"], CBJ: ["#002654", "#CE1126", "#A4A9AD", "#FFFFFF"], DAL: ["#006847", "#8F8F8C", "#111111", "#FFFFFF"], DET: ["#CE1126", "#FFFFFF"], EDM: ["#041E42", "#FF4C00", "#FFFFFF"], FLA: ["#041E42", "#C8102E", "#B9975B"], LAK: ["#111111", "#A2AAAD", "#FFFFFF"], MIN: ["#154734", "#A6192E", "#EAAA00", "#DDCBA4"], MTL: ["#AF1E2D", "#192168", "#FFFFFF"], NSH: ["#FFB81C", "#041E42", "#FFFFFF"], NJD: ["#CE1126", "#000000", "#FFFFFF"], NYI: ["#00539B", "#F47D30", "#FFFFFF"], NYR: ["#0038A8", "#CE1126", "#FFFFFF"], OTT: ["#C52032", "#000000", "#C2912C", "#FFFFFF"], PHI: ["#F74902", "#000000", "#FFFFFF"], PIT: ["#000000", "#FCB514", "#CFC493", "#FFFFFF"], SJS: ["#006D75", "#EA7200", "#000000", "#FFFFFF"], SEA: ["#001628", "#99D9D9", "#355464", "#68A2B9", "#E9072B"], STL: ["#002F87", "#FCB514", "#041E42", "#FFFFFF"], TBL: ["#002868", "#FFFFFF"], TOR: ["#00205B", "#FFFFFF"], UTA: ["#6CACE4", "#010101", "#FFFFFF"], VAN: ["#00205B", "#00843D", "#041C2C", "#FFFFFF"], VGK: ["#B4975A", "#333F42", "#C8102E", "#000000"], WSH: ["#041E42", "#C8102E", "#FFFFFF"], WPG: ["#041E42", "#004C97", "#AC162C", "#7B303E", "#8E9090"] };
// Anciennes équipes (PB Stats, Mitch 12 nov. 2026 : « la ville avec les 3 couleurs traditionnelles ») : approximatives
Object.assign(PALETTES, { MNS: ["#007A33", "#FFB81C", "#FFFFFF"], HFD: ["#00843D", "#0046AD", "#A2AAAD"], PHX: ["#8C2633", "#000000", "#E2D6B5"],
  ARI: ["#8C2633", "#000000", "#E2D6B5"], WIN: ["#002E62", "#C8102E", "#FFFFFF"], QUE: ["#0050A0", "#C8102E", "#FFFFFF"], ATL: ["#041E42", "#5C88DA", "#C8102E"],
  AFM: ["#C8102E", "#FFB81C", "#FFFFFF"], NYA: ["#1A3B8F", "#C8102E", "#FFFFFF"], BRK: ["#1A3B8F", "#C8102E", "#FFFFFF"], CLR: ["#003F87", "#C8102E", "#FFB81C"],
  CGS: ["#00665E", "#FFB81C", "#FFFFFF"], OAK: ["#00665E", "#FFB81C", "#FFFFFF"], CLE: ["#C8102E", "#000000", "#FFFFFF"], KCS: ["#004B87", "#C8102E", "#FFB81C"],
  MMR: ["#7A1F2B", "#FFFFFF", "#000000"], SEN: ["#B5121B", "#000000", "#FFFFFF"], SLE: ["#B5121B", "#000000", "#FFFFFF"], PIR: ["#000000", "#FFB81C", "#FFFFFF"],
  TSP: ["#00843D", "#FFFFFF", "#000000"], TAN: ["#00205B", "#FFFFFF", "#000000"], DCG: ["#CE1126", "#FFFFFF", "#000000"], DFL: ["#CE1126", "#FFFFFF", "#000000"],
  HAM: ["#B8860B", "#000000", "#FFFFFF"], QUA: ["#F47A38", "#000000", "#FFFFFF"], QBD: ["#0050A0", "#FFFFFF", "#C8102E"], MWN: ["#C8102E", "#FFFFFF", "#000000"] });
// La ville seulement (pas le nom de l'équipe), en français et en anglais ; les anciennes : la ville + leurs années
const VILLES = { ANA: ["Anaheim"], BOS: ["Boston"], BUF: ["Buffalo"], CGY: ["Calgary"], CAR: ["Caroline", "Carolina"], CHI: ["Chicago"], COL: ["Colorado"],
  CBJ: ["Columbus"], DAL: ["Dallas"], DET: ["Détroit", "Detroit"], EDM: ["Edmonton"], FLA: ["Floride", "Florida"], LAK: ["Los Angeles"], MIN: ["Minnesota"],
  MTL: ["Montréal", "Montreal"], NSH: ["Nashville"], NJD: ["New Jersey"], NYI: ["Long Island"], NYR: ["New York"], OTT: ["Ottawa"], PHI: ["Philadelphie", "Philadelphia"],
  PIT: ["Pittsburgh"], SJS: ["San Jose"], SEA: ["Seattle"], STL: ["St. Louis"], TBL: ["Tampa Bay"], TOR: ["Toronto"], UTA: ["Utah"], VAN: ["Vancouver"],
  VGK: ["Vegas"], WSH: ["Washington"], WPG: ["Winnipeg"],
  MNS: ["Minnesota", "Minnesota", "1967-93"], HFD: ["Hartford", "Hartford", "1979-97"], PHX: ["Phoenix", "Phoenix", "1996-2014"], ARI: ["Arizona", "Arizona", "2014-24"],
  WIN: ["Winnipeg", "Winnipeg", "1979-96"], QUE: ["Québec", "Quebec", "1979-95"], ATL: ["Atlanta", "Atlanta", "1999-2011"], AFM: ["Atlanta", "Atlanta", "1972-80"],
  NYA: ["New York", "New York", "1925-41"], BRK: ["Brooklyn", "Brooklyn", "1941-42"], CLR: ["Colorado", "Colorado", "1976-82"], CGS: ["Oakland", "Oakland", "1967-76"],
  OAK: ["Oakland", "Oakland", "1967-70"], CLE: ["Cleveland", "Cleveland", "1976-78"], KCS: ["Kansas City", "Kansas City", "1974-76"], MMR: ["Montréal", "Montreal", "1924-38"],
  SEN: ["Ottawa", "Ottawa", "1917-34"], SLE: ["St. Louis", "St. Louis", "1934-35"], PIR: ["Pittsburgh", "Pittsburgh", "1925-30"], TSP: ["Toronto", "Toronto", "1919-27"],
  TAN: ["Toronto", "Toronto", "1917-19"], DCG: ["Détroit", "Detroit", "1926-30"], DFL: ["Détroit", "Detroit", "1930-32"], HAM: ["Hamilton", "Hamilton", "1920-25"],
  QUA: ["Philadelphie", "Philadelphia", "1930-31"], QBD: ["Québec", "Quebec", "1919-20"], MWN: ["Montréal", "Montreal", "1917-18"] };
const ville = (t) => { const v = VILLES[t]; return v ? (EN ? v[1] || v[0] : v[0]) : t; };
const villeAns = (t) => VILLES[t]?.[2] || "";
// Le badge d'une ville : ses 3 couleurs en bandes (fond, chiffre, contour de la palette), puis le nom de la ville
const villeBadge = (t, ans = true) => { const P = PALETTES[t] || [coul(t), "#FFFFFF", "#0B1220"];
  return `<span class="vbd"><i style="background:linear-gradient(90deg,${P[0]} 0 34%,${P[1] || "#fff"} 34% 67%,${P[2] || P[0]} 67%)"></i>${ville(t)}${ans && villeAns(t) ? `<small>${villeAns(t)}</small>` : ""}</span>`; };
const PAL = {};
function palette(t){
  if (PAL[t]) return PAL[t];
  const lum = (h) => { const c = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(x => x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
  const chrom = (h) => { const c = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255); return Math.max(...c) > 0.08 && (Math.max(...c) - Math.min(...c)) / Math.max(...c) > 0.3; };
  const contr = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((u, v) => v - u); return (x + 0.05) / (y + 0.05); };
  const P = PALETTES[t];
  const pale_ = (h, a) => "#" + [1, 3, 5].map(i => Math.round(parseInt(h.slice(i, i + 2), 16) * (1 - a) + 255 * a).toString(16).padStart(2, "0")).join("");
  if (!P) return (PAL[t] = { f: coul(t), t: "#FFFFFF", c: "#FFFFFF", k: "#F4E7C5", v: "#DCE6F2", w: "#FFFFFF", d: coul(t), dt: "#FFFFFF", dl: "#0A2342", dlt: "#FFFFFF", pale: pale_(coul(t), 0.72) });
  const foncees = P.slice(0, 2).filter(c => chrom(c) && lum(c) < 0.13);
  const f = (foncees.length ? foncees : P).reduce((a, b) => lum(b) < lum(a) ? b : a);
  const reste = P.filter(c => c !== f);
  const tx = reste.find(c => contr(c, f) >= 3) || "#FFFFFF";
  const ct = reste.find(c => c !== tx && contr(c, f) >= 1.6) || "#FFFFFF";
  // Le crème des fiches : la couleur du chiffre (ou du contour, ou du fond) mélangée à 86 % de blanc
  const base = tx !== "#FFFFFF" ? tx : ct !== "#FFFFFF" ? ct : f;
  const k = "#" + [1, 3, 5].map(i => Math.round(parseInt(base.slice(i, i + 2), 16) * 0.14 + 255 * 0.86).toString(16).padStart(2, "0")).join("");
  // Néon : la couleur principale, éclaircie juste assez pour ressortir sur le fond foncé des fiches (#0B1220)
  let v = coul(t), m = 0;
  const pale = (h, a) => "#" + [1, 3, 5].map(i => Math.round(parseInt(h.slice(i, i + 2), 16) * (1 - a) + 255 * a).toString(16).padStart(2, "0")).join("");
  while (contr(v, "#0B1220") < 3.6 && m < 0.9){ m += 0.05; v = pale(coul(t), m); }
  // L'emblème « plat moderne » (Mitch, 13 nov. 2026, style D de la maquette) : un carré plat de la 1re couleur du club,
  // la languette de position de la 2e. Un club « noir » (PIT, LAK...) prend sa couleur vive en fond et le noir en
  // languette, comme Mon club : 13 emblèmes noirs sur fond marine, ça ne se lit pas. Le texte : blanc ou marine, le plus lisible.
  const noir = (h) => lum(h) < 0.012;
  let d = P[0], dl = P[1] || "#FFFFFF";
  if (noir(d) && P[1]){ d = P[1]; dl = P[0]; }
  if (contr(d, dl) < 1.3) dl = P.find(c => c !== d && contr(c, d) >= 1.3) || "#FFFFFF";
  const encre = (h) => contr(h, "#FFFFFF") >= contr(h, "#0A2342") ? "#FFFFFF" : "#0A2342";
  // Le pastel des cartes de joueurs quand un club (thème) est choisi (Mitch, 19 nov. 2026 : « pour le thème par défaut
  // c'est blanc ; je veux les couleurs pour les thèmes seulement, et pastel ») : la couleur la plus pâle du club parmi
  // ses couleurs (le blanc exclu : Dallas -> son gris argent), mélangée à 72 % de blanc. Le texte reste marine.
  const nonBlanc = P.filter(c => lum(c) < 0.85);
  const paleCarte = pale_(nonBlanc.length ? nonBlanc.reduce((a, b) => lum(b) > lum(a) ? b : a) : f, 0.72);
  return (PAL[t] = { f, t: tx, c: ct, k, v, w: ct !== tx ? ct : "#FFFFFF", d, dt: encre(d), dl, dlt: encre(dl), pale: paleCarte });
}
// Les variables CSS d'une équipe : --eq (sa couleur principale, pour les lignes), --pf / --pt / --pb (pastille), --pc (fiche)
// --ps : le contour du numéro = la 3e couleur, ou la couleur du fond si la 3e est la même que le chiffre (blanc sur blanc)
const eqV = (t) => { const p = palette(t), ps = String(p.c).toLowerCase() !== String(p.t).toLowerCase() ? p.c : p.f;
  return `--eq:${coul(t)};--pf:${p.f};--pt:${p.t};--pb:${p.c};--pc:${p.k};--pv:${p.v};--pw:${p.w};--ps:${ps};--df:${p.d};--dt:${p.dt};--dl:${p.dl};--dlt:${p.dlt};--pale:${p.pale}`; };
// Images à partager : la palette d'après la couleur principale (seulement quand elle est à une seule équipe)
let PAL_DE_COUL = null;
const palDeCoul = (c) => {
  if (!PAL_DE_COUL){ PAL_DE_COUL = {}; for (const [t, x] of Object.entries(COULEUR)) PAL_DE_COUL[x] = PAL_DE_COUL[x] === undefined ? t : null; }
  return PAL_DE_COUL[c] && PALETTES[PAL_DE_COUL[c]] ? palette(PAL_DE_COUL[c]) : null;
};
// Logos officiels : version « dark » sur fond sombre (contours pâles), « light » sinon
const sombre = () => { const th = document.documentElement.dataset.theme;
  return th === "dark" || (th !== "light" && matchMedia("(prefers-color-scheme: dark)").matches); };
// Les petits bonhommes (Mitch, 14 nov. 2026 : ses 3 dessins, joueur, gardien, coach, aux 2 couleurs de l'équipe, à droite
// des noms). 4 masques par dessin (docs/icones/) : le contour blanc, la couleur principale (--df), la 2e (--dl), le blanc.
// Les couleurs viennent de la rangée (style=eqV(équipe)) : aucune image par équipe à télécharger.
// Le nom + son bonhomme : le dernier mot reste collé au bonhomme (un nom sur 2 lignes ne laisse pas l'icône seule en dessous)
const nomP = (n, k) => { const s_ = String(n ?? ""), i = s_.lastIndexOf(" "); return i < 0 ? `<span class="pers-n">${s_}${persIco(k)}</span>` : `${s_.slice(0, i + 1)}<span class="pers-n">${s_.slice(i + 1)}${persIco(k)}</span>`; };
const persIco = (k) => `<span class="pers pers-${k === "g" ? "g" : k === "c" ? "c" : "j"}" aria-hidden="true"><i class="o"></i><i class="d"></i><i class="y"></i><i class="w"></i></span>`;
// Les vrais logos des équipes, partout, version publique comprise (Mitch, 19 nov. 2026 : « ajoute les logos des équipes
// sur les emblèmes ; I'll deal with it if there's a problem, everyone is doing it anyway »). Avant : la pastille maison
// dans la version publique. Un logo qui ne charge pas (une vieille équipe que la LNH n'a pas) : la pastille maison à sa
// place (plus bas, l'écouteur « error »), sauf les petits logos des emblèmes, qui s'enlèvent.
// Un club disparu : son logo daté de la ligue (pbstats/e.json « logos », src/pbstats_equipes.py), en version foncée
// au besoin (même nom de fichier, _dark au lieu de _light) ; les clubs d'aujourd'hui : leur logo actuel
const LOGO_URL = (t, fonce) => { let u = ""; try { u = EQS?.logos?.[t] || ""; } catch (_){ /* EQS pas encore déclaré */ }
  return u ? (fonce ? u.replace(/_light\.svg$/, "_dark.svg") : u) : `https://assets.nhle.com/logos/nhl/svg/${t}_${fonce ? "dark" : "light"}.svg`; };
const LOGO = (t) => LOGO_URL(t, sombre());
// Les logos d'un emblème de joueur (« les deux », Mitch 19 nov. 2026) : en filigrane derrière le numéro + en rond dans le coin
const plLogos = (t) => { t = String(t || "").split(",").pop(); return /^[A-Z]{2,3}$/.test(t) ? `<img class="pl-wm" src="${LOGO_URL(t, false)}" alt="" loading="lazy" onerror="this.remove()"><img class="pl-lg" src="${LOGO_URL(t, false)}" alt="" loading="lazy" onerror="this.remove()">` : ""; };
document.addEventListener("error", (e) => {
  const im = e.target;
  if (im?.tagName !== "IMG" || im.dataset.pas || im.classList.contains("pl-wm") || im.classList.contains("pl-lg") || im.classList.contains("eqlg")) return;
  const m = /assets\.nhle\.com\/logos\/nhl\/svg\/([A-Z]{2,3})_/.exec(im.src || "");
  if (!m) return;
  e.stopPropagation();                  // avant le onerror="this.remove()" de l'image : on la garde, avec la pastille
  im.dataset.pas = "1"; im.src = pastille(m[1]);
}, true);
// Pastille maison (version publique) : cercle à la couleur de l'équipe + abréviation, en SVG
function pastille(t){
  // L'emblème d'équipe « plat moderne » (style D) : carré plat de la 1re couleur, bande du bas de la 2e, l'abréviation
  // en condensé gras. (Une image : la police du site n'y entre pas, on prend la condensée du téléphone.)
  const p = palette(t);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><clipPath id="k"><rect width="100" height="100" rx="16"/></clipPath><g clip-path="url(#k)"><rect width="100" height="100" fill="${p.d}"/><rect y="84" width="100" height="16" fill="${p.dl}"/></g><text x="50" y="58" font-size="34" font-family="Roboto Condensed,sans-serif-condensed,Arial Narrow,Arial,sans-serif" font-weight="700" fill="${p.dt}" text-anchor="middle" dominant-baseline="middle">${t || ""}</text></svg>`;
  return "data:image/svg+xml," + encodeURIComponent(svg);
}
// Si une version « dark » manque, on retombe sur la « light »
document.addEventListener("error", (e) => {
  const im = e.target;
  if (im?.tagName === "IMG" && /_dark\.svg$/.test(im.src)) im.src = im.src.replace("_dark.svg", "_light.svg");
}, true);
// Version publique : un facteur ×1.05 devient « +5 % » (la marque de PuckProb, c'est le %)
function mult(x){
  if (x == null || isNaN(x)) return "–";
  if (!PUBLIC) return `×${x.toFixed(2)}`;
  const v = Math.round((x - 1) * 100);
  const u = EN ? "%" : " %";
  return v === 0 ? `±0${u}` : `${v > 0 ? "+" : "−"}${Math.abs(v)}${u}`;
}
// Explication en mots d'un facteur (version publique seulement) : monte, baisse ou neutre selon la valeur
function pourquoi(x, monte, baisse, neutre){
  if (!PUBLIC) return "";
  const t = x == null ? neutre : x > 1.005 ? monte : x < 0.995 ? baisse : (neutre || "");
  return t ? `<small class="fx-e">${t}</small>` : "";
}
const initiales = (nom) => (nom || "").split(/\s+/).filter(Boolean).map(w => w[0]).slice(0, 2).join("").toUpperCase();
// Plaque aux couleurs de l'équipe : numéro (ou initiales) + position. Remplace les photos dans la version publique.
const POS_C = (p) => ({ C: "C", L: L("AG", "LW"), LW: L("AG", "LW"), R: L("AD", "RW"), RW: L("AD", "RW"), D: "D", G: "G", F: L("AV", "F") })[String(p || "").toUpperCase()] || "";
// La position précise (idée de Mitch) : celle de l'alignement du soir (DailyFaceoff : LD/RD/LW/C/RW) et, pour les
// gardiens, leur rôle dans l'équipe (gcr.json « roles » : SGS partant seul, SGA/SGB/SGC partants qui se partagent le
// filet, BG backup, 3G, 4G). Pas dans l'alignement (ancien joueur, blessé...) : la position de base (F/D/G).
let ROLES_G = {};
let POS_CACHE = { cle: null, m: {} };
const POS_ALIGN = { ld: ["DG", "LD"], rd: ["DD", "RD"], lw: ["AG", "LW"], rw: ["AD", "RW"], c: ["C", "C"] };
function posDetail(nom, pos){
  const k = nrm(nom);
  if (!k) return "";
  if (String(pos || "").toUpperCase() === "G") return ROLES_G[k] || "";
  const a = alignDuSoir(), cle = (a?.maj || "") + (a ? Object.keys(a.equipes).length : 0);
  if (POS_CACHE.cle !== cle){
    const m = {};
    for (const t of Object.values(a?.equipes || {})) for (const [n, j] of Object.entries(t.joueurs || {})) if (POS_ALIGN[j.pos]) m[nrm(n)] = j.pos;
    POS_CACHE = { cle, m };
  }
  const x = POS_CACHE.m[k];
  return x ? POS_ALIGN[x][EN ? 1 : 0] : "";
}
// La position affichée (plaques et images à partager) : la vraie position du soir, sinon F/D/G
// Le rôle d'un gardien écrit au long (Mitch, 20 nov.) : SGS Starting Goalie, SGA/SGB/SGC Starting Goalie A/B/C,
// BG Backup Goalie, 3G/4G 3rd/4th Goalie (les acronymes viennent de gcr.roles)
function roleGLong(code){
  if (!code) return "";
  if (code === "SGS") return L("Gardien partant", "Starting Goalie");
  if (/^SG[A-E]$/.test(code)) return L("Gardien partant ", "Starting Goalie ") + code[2];
  if (code === "BG") return L("Gardien auxiliaire", "Backup Goalie");
  const m = /^(\d+)G$/.exec(code);
  return m ? (EN ? `${m[1]}${["th", "st", "nd", "rd"][m[1] % 10 > 3 || [11, 12, 13].includes(m[1] % 100) ? 0 : m[1] % 10]} Goalie` : `${m[1]}e gardien`) : code;
}
const posLab = (nom, pos) => posDetail(nom, pos) || POS_C(pos);
const plaqueIn = (no, nom, pos) => { const lab = posLab(nom, pos);
  return `<b>${no != null && no !== "" ? no : initiales(nom)}</b>${lab ? `<i>${lab}</i>` : ""}`; };
const rondNo = (no, nom, pos) => `<span class="plaque">${plaqueIn(no, nom, pos)}</span>`;
// Photo officielle NHL ; si elle ne charge pas, le numéro de chandail prend la place
function photo(j, rang){
  const num = j.no != null ? j.no : "";
  const img = j.photo && !PUBLIC ? `<img src="${j.photo}" alt="" loading="lazy" onerror="this.replaceWith(Object.assign(document.createElement('span'),{className:'num',textContent:'${num}'}))">` : PUBLIC ? rondNo(num, j.name, j.pos) : `<span class="num">${num}</span>`;
  return `<div class="photo"><div class="ph">${img}</div>${j.photo && !PUBLIC && num !== "" ? `<span class="no">${num}</span>` : ""}<span class="rk">${rang}</span></div>`;
}
function saisonHTML(j, m){
  const s = j.saison;
  if (!s || !s.pj) return "";
  const p = s.proj || {};
  return `<div class="saison"><span><b>${s.pj}</b> PJ</span><span><b>${s.b}</b> B</span><span><b>${s.a}</b> A</span><span><b>${s.pts}</b> Pts</span><span><b>${s.tirs}</b> tirs</span>${s.toi ? `<span><b>${s.toi.toFixed(1)}</b> min/match</span>` : ""}
    <span class="proj" title="Son rythme par match joué, sur les matchs qui restent à son équipe">Projection fin de saison (${s.max_pj} matchs possibles) : <b>${p.b}</b> B, <b>${p.a}</b> A, <b>${p.pts}</b> Pts, <b>${p.tirs}</b> tirs</span></div>`;
}

// ---- % du soir : le % de la version principale ajusté à l'alignement du soir ----------
// Trois ajustements, poids fixés d'avance (pas encore validés : c'est ce que le Suivi va dire) :
//  - temps de glace : moitié son TOI projeté, moitié le TOI typique de son trio/paire de ce soir
//  - avantage numérique : PP1 / PP2 / aucune unité vs le PP qu'on lui projetait
//    (une minute de PP vaut environ 2 minutes à 5 c. 5 pour les tirs, 2.5 pour les passes)
//  - gardien adverse annoncé (buts seulement) : son % d'arrêts vs la moyenne de ligue, à moitié
const TOI_TRIO = { f1: 19.0, f2: 16.5, f3: 14.0, f4: 11.0, d1: 23.0, d2: 20.0, d3: 17.0 };
const PP_UNITE = { pp1: 2.9, pp2: 1.3, aucune: 0.15 };
const SV_LIGUE = 0.903;
function nbAuMoins(lam, s, k = 15){
  // P(X >= s), binomiale négative de moyenne lam (même dispersion que v1)
  const q = lam / (lam + k);
  let p = Math.pow(1 - q, k), cumul = p;
  for (let n = 1; n < s; n++){ p *= (n - 1 + k) / n * q; cumul += p; }
  return Math.max(0, 1 - cumul);
}
function soirJoueur(j){
  const A = alignDuSoir(), al = A?.equipes?.[j.team];
  if (!al) return null;
  const nom = Object.keys(al.joueurs).find(n => nrm(n) === nrm(j.name));
  const slot = EV.find(g => (al.groupes[g] || []).some(n => nrm(n) === nrm(j.name)));
  if (!nom || !slot || al.joueurs[nom]?.inj) return { absent: true };
  const unite = (al.groupes.pp1 || []).some(n => nrm(n) === nrm(j.name)) ? "pp1" : (al.groupes.pp2 || []).some(n => nrm(n) === nrm(j.name)) ? "pp2" : "aucune";
  const vp = D.principale;
  const t = pred(j, vp, "tirs"), b = pred(j, vp, "buts"), a = pred(j, vp, "passes");
  if (!t) return null;
  // TOI et PP projetés : on les prend dans le détail de n'importe quelle version qui les a
  const det = Object.values(j.preds).map(pv => pv?.tirs?.detail).filter(Boolean);
  const toi = det.find(d => d.toi)?.toi, pp = det.find(d => d.pp != null)?.pp;
  if (!toi) return null;
  const toiSoir = 0.5 * toi + 0.5 * TOI_TRIO[slot];
  const fToi = toiSoir / toi;
  const dPP = pp != null ? PP_UNITE[unite] - pp : 0;
  const borne = (x) => Math.min(1.5, Math.max(0.6, x));
  const fT = borne(fToi * (1 + dPP / toiSoir)), fA = borne(fToi * (1 + 1.5 * dPP / toiSoir));
  const g = A.gardiens?.[j.opp];
  const sv = g?.sv ? parseFloat(g.sv) : null;
  const fG = sv ? Math.min(1.15, Math.max(0.85, Math.sqrt((1 - sv) / (1 - SV_LIGUE)))) : 1;
  const out = { slot, unite, fT, fA, fG, gardien: g?.nom, sv, toiSoir };
  for (const m of ["tirs1", "tirs", "tirs3", "tirs4"]) out[m] = nbAuMoins(t.lam * fT, SEUIL[m]);
  const auMoins = (lam, s) => { let p = Math.exp(-lam), c = 0; for (let n = 0; n < s; n++){ c += p; p *= lam / (n + 1); } return Math.max(0, 1 - c); };
  const lb = b ? b.lam * fT * fG : null, la = a ? a.lam * fA : null;
  if (lb != null){ out.buts = auMoins(lb, 1); out.buts2 = auMoins(lb, 2); out.buts3 = auMoins(lb, 3); }
  if (la != null){ out.passes = auMoins(la, 1); out.passes2 = auMoins(la, 2); }
  if (lb != null && la != null){ out.pts1 = auMoins(lb + la, 1); out.pts2 = auMoins(lb + la, 2); }
  return out;
}
// Alignement « confirmé » : publié aujourd'hui par un journaliste (pas le trio du dernier match)
function alignConfirme(team){
  const al = alignDuSoir()?.equipes?.[team];
  if (!al?.maj) return false;
  const jourLocal = new Date(al.maj).toLocaleDateString("en-CA", { timeZone: "America/Toronto" });
  return jourLocal === D.date && !/^last game/i.test(al.source || "");
}
function soirHTML(j, m){
  const s = soirJoueur(j);
  if (!s) return "";
  if (s.absent) return `<div class="soir absent">${L("Pas dans l'alignement de ce soir", "Not in tonight's lineup")}</div>`;
  const p = s[m];
  if (p == null) return "";
  const d = Math.round(p * 100) - pct(j.pr.p);
  const raisons = [NOM_GROUPE[s.slot], s.unite !== "aucune" ? s.unite.toUpperCase() : "pas de PP",
                   STAT[m] === "buts" && s.gardien ? `${s.gardien} ${s.sv ? s.sv.toFixed(3).replace(/^0/, "") : ""}` : ""].filter(Boolean);
  const conf = alignConfirme(j.team);
  return `<div class="soir ${d > 0 ? "haut" : d < 0 ? "bas" : ""}" title="Ajusté à l'alignement DailyFaceoff : temps de glace ${s.toiSoir.toFixed(1)} min, PP, gardien adverse">
    <em class="${conf ? "conf" : ""}">${conf ? "Alignement confirmé" : "Avant l'alignement"}</em>Soir <b>${pct(p)}%</b> <small>${d > 0 ? "+" : ""}${d}</small><span>${raisons.join(" · ")}</span></div>`;
}

function pred(j, v, m){
  const pv = j.preds[v];
  if (!pv) return null;
  if (pv[m]){
    // data.json allégé : tirs 1+/3+/4+ n'ont pas de λ, c'est celui des tirs 2+
    if (pv[m].lam == null && estTirs(m) && pv.tirs) pv[m].lam = pv.tirs.lam;
    return pv[m];
  }
  return (m === "tirs" && pv.p != null) ? pv : null;
}
function resultat(j, m){
  if (j.result == null) return null;
  if (typeof j.result === "number") return estTirs(m) ? j.result : null;
  if (STAT[m] === "pts") return j.result.buts != null && j.result.passes != null ? j.result.buts + j.result.passes : null;
  return j.result[STAT[m]] ?? null;
}

// Valeur espérée par 1 $ misé : p × cote − 1.
// Ex. p = 80 %, cote 1.45 -> +16 %. La cote 1.45 implique 69 %.
const ev = (p, c) => c ? p * c - 1 : null;
// Seuil +5 % : la marge du bookie et l'erreur du modèle mangent les petits edges.
const classeEV = (e) => e === null ? "" : e >= 0.05 ? "pos" : e >= 0 ? "mince" : "neg";
// MOJ vs US : sur tes bets où on a les deux cotes, la proba implicite de Mise-o-jeu est en
// moyenne 0.7 % plus haute que la médiane des books US (13 bets, 19-25 oct.). Le facteur se
// recalcule avec tes bets à mesure (au moins 5 bets avec les deux cotes).
let FACTEUR_MOJ = null;
function facteurMOJ(){
  if (FACTEUR_MOJ != null) return FACTEUR_MOJ;
  const paires = lireBets().filter(b => !b.supprime && b.us > 1 && b.cote > 1).map(b => (1 / b.cote) / (1 / b.us));
  FACTEUR_MOJ = paires.length >= 5 ? paires.reduce((a, b) => a + b, 0) / paires.length : 1.007;
  return FACTEUR_MOJ;
}
const mojEstimee = (us) => { const p = Math.min(0.99, (1 / us) * facteurMOJ()); return Math.round(100 / p) / 100; };
const badgeEV = (e, c, src) => e === null ? "" :
  `<span class="ev ${classeEV(e)}" title="Cote ${src}">${e >= 0 ? "+" : ""}${pct(e)} % <small>${src}</small></span>`;

function heure(iso){
  return new Date(iso).toLocaleTimeString(LANG, { hour: "2-digit", minute: "2-digit" });
}

// ---- Live ----------------------------------------------------------------------
// Deux sources, la meilleure gagne :
//  1. directement l'API NHL depuis ton navigateur (temps réel), si elle l'accepte
//  2. sinon docs/live.json, mis à jour par GitHub aux ~5 minutes pendant les matchs
let LIVE = null, directOK = true, minuterie = null, sourceLive = "";
const IDX = { tirs1: 0, tirs: 0, tirs3: 0, tirs4: 0, buts: 1, buts2: 1, buts3: 1, passes: 2, passes2: 2 };
// Stat live d'un joueur ([tirs, buts, passes]) pour un marché ; points = buts + passes
const valLive = (arr, m) => arr == null ? null : STAT[m] === "pts" ? arr[1] + arr[2] : arr[IDX[m]];
const FINIS = ["OFF", "FINAL"];

function etatMatch(box){
  // Même structure que src/live.py, pour traiter les deux sources pareil
  const pb = box.playerByGameStats || {}, joueurs = {}, buts = { awayTeam: 0, homeTeam: 0 };
  for (const cote of ["awayTeam", "homeTeam"])
    for (const grp of ["forwards", "defense"])
      for (const j of (pb[cote]?.[grp] || [])){
        joueurs[String(j.playerId)] = [j.sog ?? 0, j.goals ?? 0, j.assists ?? 0];
        buts[cote] += j.goals ?? 0;
      }
  return { state: box.gameState, period: box.periodDescriptor?.number, periodType: box.periodDescriptor?.periodType,
           clock: box.clock?.timeRemaining, intermission: !!box.clock?.inIntermission,
           hs: box.homeTeam?.score ?? buts.homeTeam, as: box.awayTeam?.score ?? buts.awayTeam, joueurs };
}

async function rafraichirLive(){
  let data = null;
  try {
    // Site public : live.json est écrit à la racine du site par le job live. L'app française vit dans fr/ce-soir/
    // avec <base href="../"> → un chemin relatif tombait sur /fr/live.json (404 : pas de pointages live en français).
    const r = await fetch((PUBLIC ? "/" : "") + "live.json?v=" + Date.now());
    if (r.ok) data = await r.json();
  } catch (e) {}
  if (data?.date) ARCH[data.date] = { ...(ARCH[data.date] || {}), games: { ...(ARCH[data.date]?.games || {}), ...data.games } };
  if (data && data.date !== D.date) data = null;
  sourceLive = data ? "via GitHub" : "";
  let maj = data ? new Date(data.maj) : null;

  // Essai direct NHL pour les matchs commencés et pas finis. Si le navigateur
  // bloque (CORS), on arrête d'essayer pour le reste de la visite.
  if (directOK && $("#live").getAttribute("aria-pressed") === "true"){
    const maintenant = Date.now();
    const cibles = D.matchs.filter(m => new Date(m.start).getTime() <= maintenant &&
      !FINIS.includes(data?.games?.[m.id]?.state));
    if (cibles.length){
      try {
        const res = await Promise.all(cibles.map(m =>
          fetch(`https://api-web.nhle.com/v1/gamecenter/${m.id}/boxscore`).then(r => r.json())));
        data = data || { date: D.date, games: {} };
        cibles.forEach((m, i) => { if (res[i].gameState) data.games[m.id] = { ...(data.games[m.id] || {}), ...etatMatch(res[i]) }; });
        sourceLive = "direct NHL"; maj = new Date();
      } catch (e) { directOK = false; }
    }
  }
  LIVE = data;
  const st = $("#livestat");
  if (LIVE && Object.keys(LIVE.games || {}).length){
    st.hidden = false;
    st.textContent = `Live ${sourceLive} · données de ${maj.toLocaleTimeString(LANG, { hour: "2-digit", minute: "2-digit" })}` +
      (sourceLive === "via GitHub" ? " (aux ~5 min)" : "");
  } else {
    st.hidden = $("#live").getAttribute("aria-pressed") !== "true";
    st.textContent = "Live : aucun match commencé pour l'instant.";
  }
  slate(); liste(); matchs();
  await chargerArchives();
  bets();
}

function periode(L){
  if (FINIS.includes(L.state)) return "final";
  const p = L.periodType === "OT" ? "Prol." : L.periodType === "SO" ? "Tirs de barrage" : `P${L.period ?? "?"}`;
  return L.intermission ? `Entracte après ${p}` : `${p}${L.clock ? " " + L.clock : ""}`;
}

// Statut d'un joueur pour un marché : classe de couleur + petit texte
function statut(j, m){
  const [un, plusieurs] = MOT[m];
  const mot = (n) => n > 1 ? plusieurs : un;
  if (j.played === false) return { cls: "", badge: `<span class="res">Scratché · annulé</span>` };
  const r = resultat(j, m);
  if (r !== null) return r >= SEUIL[m]
    ? { cls: "st-ok", badge: `<span class="lv ok">${r} ${mot(r)} · réussi</span>` }
    : { cls: "st-ko", badge: `<span class="lv ko">${r} ${mot(r)} · raté</span>` };
  const L = LIVE?.games?.[j.gameId];
  if (!L) return { cls: "", badge: "" };
  const val = valLive(L.joueurs?.[String(j.pid)], m);
  const fini = FINIS.includes(L.state);
  if (val == null) return { cls: "", badge: `<span class="res">${fini ? "N'a pas joué" : "Pas dans l'alignement"}</span>` };
  if (val >= SEUIL[m]) return { cls: "st-ok", badge: `<span class="lv ok">${val} ${mot(val)} · réussi</span>` };
  if (fini) return { cls: "st-ko", badge: `<span class="lv ko">${val} ${mot(val)} · raté</span>` };
  return { cls: "st-cours", badge: `<span class="lv cours">${val} ${mot(val)} · ${periode(L)}</span>` };
}

// ---- Joueurs -------------------------------------------------------------------
function construireFiltres(){
  const sel = $("#f-match");
  sel.innerHTML = `<option value="all">Tous les matchs (${D.matchs.length})</option>` +
    D.matchs.map(m => `<option value="${m.id}">${m.away} @ ${m.home} · ${heure(m.start)}</option>`).join("");
  sel.value = S.match;
  majChips();
}
// Chaque version de catégorie ne prédit que SON marché : on montre seulement les versions
// qui ont le marché affiché (Joueurs) ou des matchs (Matchs). La principale d'abord.
function versionsDispo(section){
  const m = marcheCourant();
  const a = (v) => section === "p-matchs" ? D.games.some(g => g.preds?.[v]?.p_home != null || g.preds?.[v]?.p_over)
                                           : D.joueurs.some(j => j.preds?.[v]?.[m] || (m === "tirs" && j.preds?.[v]?.p != null));
  return D.versions.filter(v => a(v.id)).sort((x, y) => (y.id === D.principale) - (x.id === D.principale));
}
function majChips(){
  document.querySelectorAll(".f-ver").forEach(el => {
    const section = el.closest("section")?.id;
    const vs = versionsDispo(section);
    const actif = vs.some(v => v.id === S.ver) ? S.ver : D.principale;
    el.innerHTML = vs.map(v =>
      `<button class="chip ${v.id === D.principale ? "princ" : ""}" data-v="${v.id}" aria-pressed="${v.id === actif}" title="${(v.desc || "").replace(/"/g, "")}">${v.id}${v.id === D.principale ? " · principale" : ""}</button>`).join("");
  });
}

// ---- Registre des joueurs (tendances propres) : barres visuelles, lecture seule ----
const REG_NOMS = { dom: "À domicile", ext: "À l'étranger", b2b: "Back-to-back", phys: "Vs équipes physiques",
  doux: "Vs équipes pas physiques", ppf: "Soirs avec beaucoup de PP", ppl: "Soirs sans PP",
  fin: "Finition (buts vs PBxG)", pas: "Passeur (passes vs PBxG sur la glace)", disp: "Tout-ou-rien" };
// Une barre : centre = comme la ligue (×1.00). Plein = ratio utilisé (après crédibilité),
// trait = ratio brut du joueur, transparence = crédibilité (peu de matchs = pâle).
function barreReg(nom, r, brut, cred, soir, echelle){
  const pos = (x) => 50 + Math.max(-50, Math.min(50, (x - 1) / echelle * 50));
  const a = pos(r), b = pos(brut);
  const f = a >= 50 ? `left:50%;width:${a - 50}%` : `left:${a}%;width:${50 - a}%`;
  return `<div class="rg-l ${soir ? "rg-on" : ""}">
    <span class="rg-n">${nom}${soir ? "<em>ce soir</em>" : ""}</span>
    <span class="rg-t" title="Brut ${mult(brut)} · crédibilité ${Math.round(cred * 100)} %">
      <i class="rg-f ${r >= 1 ? "up" : "dn"}" style="${f};opacity:${(0.3 + 0.7 * cred).toFixed(2)}"></i>
      <i class="rg-b" style="left:calc(${b}% - 1px)"></i></span>
    <span class="rg-v">${mult(r)}<small>${PUBLIC ? "fiabilité " : ""}${Math.round(cred * 100)} %</small></span></div>`;
}
function regHTML(j){
  const R = j.registre;
  if (!R || !R.t) return "";
  const s = R.soir || {};
  const app = { dom: s.dom, ext: s.dom === false, b2b: s.b2b, phys: s.phys, doux: s.phys === false,
                ppf: s.ppu === "pp1", ppl: s.ppu === "aucune", fin: true, pas: true, disp: true };
  const ordre = ["dom", "ext", "b2b", "phys", "doux", "ppf", "ppl", "fin", "pas", "disp"];
  const lignes = ordre.filter(k => R.t[k]).map(k => {
    const [r, b, c] = R.t[k];
    return barreReg(REG_NOMS[k], r, b, c, app[k], k === "disp" ? 1.0 : 0.4);
  }).join("");
  const mu = s.mult || {};
  const ms = (x) => x == null ? "–" : `<b class="${x >= 1 ? "pos" : "neg"}">${mult(x)}</b>`;
  return `<details class="reg"><summary>${PUBLIC ? "Ses tendances" : "Registre"} de ${j.name} (${R.n} matchs dans nos données)</summary>
    <div class="rg-s"><span>Ce soir : tirs ${ms(mu.tirs)}</span><span>buts ${ms(mu.buts)}</span><span>passes ${ms(mu.passes)}</span>
      ${s.ppu ? `<span>PP : ${s.ppu === "aucune" ? "aucune unité" : s.ppu.toUpperCase()}</span>` : ""}</div>
    <div class="rg">${lignes}</div>
    <p class="rg-leg">${PUBLIC ? "Ses tendances à lui, mesurées sur ses propres matchs. Centre = comme un joueur moyen. +12 % = il fait 12 % mieux que prévu dans cette situation. Le trait montre son chiffre brut ; la barre pleine, celui qu'on utilise une fois ramené vers la moyenne. Fiabilité = à quel point on s'y fie : peu de matchs donne une barre pâle." : "Centre = comme la ligue. Barre pleine = ratio utilisé (ramené vers la ligue selon ses données). Trait = son ratio brut. Le % = crédibilité (peu de matchs = barre pâle). Calculé par la sim, pas modifiable."}</p></details>`;
}

function liste(){
  majChips();
  const m = marcheCourant();
  const v = versionsDispo("p-joueurs").some(x => x.id === S.ver) ? S.ver : D.principale;
  let js = D.joueurs
    .filter(j => S.match === "all" || String(j.gameId) === S.match)
    .filter(j => S.pos === "all" || j.pos === S.pos)
    // Le robot des réseaux sociaux (S.avenir) : seulement les matchs pas encore commencés (le top 5 du soir à 17 h 45)
    .filter(j => !S.avenir || new Date((D.games || []).find(g => g.gameId === j.gameId)?.start || 0) > ppNow())
    .map(j => {
      const pr = pred(j, v, m);
      if (!pr) return null;
      const manuelle = lireCote(cle(j.pid, m));
      const auto = j.cotes?.[m]?.prix ?? null;
      // La cote Mise-o-jeu tapée à la main a priorité : c'est là que tu mises.
      const c = manuelle || auto;
      // Pas de cote MOJ tapée : MOJ estimée à partir de la cote US (tes vrais bets : MOJ ≈ US à ~1 % près)
      const estimee = !manuelle && auto ? mojEstimee(auto) : null;
      return { ...j, pr, manuelle, auto, estimee, e: ev(pr.p, manuelle || estimee || auto), src: manuelle ? "MOJ" : estimee ? "MOJ≈" : "US" };
    }).filter(Boolean);

  js.sort((a, b) => {
    if (S.tri === "ev") {
      if ((a.e === null) !== (b.e === null)) return a.e === null ? 1 : -1;
      if (a.e !== null) return b.e - a.e;
    }
    return b.pr.p - a.pr.p;
  });

  if (!js.length){
    $("#liste").innerHTML = `<div class="vide">Pas de joueurs pour ce filtre. ${m === "tirs" ? "Les prédictions arrivent vers 10 h les jours de match." : "Ce marché apparaît au prochain calcul."}</div>`;
    return;
  }

  const [un, plusieurs, att] = MOT[m];
  const bandeau = v !== D.principale ? `<div class="bandeau">Tu regardes <b>${v}</b>, une version en essai. La principale (la plus fiable à date) est <b>${D.principale}</b>.</div>` : "";
  ptReg("top", { lib: ptMarche(m), sous: ptDate(), avis: AVIS_PT(), top: js.slice(0, 5).map(j => ({ nom: j.name, no: j.no, pos: posLab(j.name, j.pos), coul: coul(j.team),
    gros: pct(j.pr.p) + "%", sous: `${j.team} ${j.home ? "vs" : "@"} ${j.opp}` })) });
  ptReg("top20", { titre: L("Top 20 ce soir", "Top 20 tonight"), lib: ptMarche(m), sous: ptDate(), avis: AVIS_PT(), fichier: "top20", texte: L("Top 20 ce soir : ", "Top 20 tonight: ") + ptMarche(m),
    liste: js.slice(0, 20).map((j, i) => ({ rg: i + 1, nom: j.name, no: j.no, pos: posLab(j.name, j.pos), coul: coul(j.team), gros: pct(j.pr.p) + "%", sous: `${j.team} ${j.home ? "vs" : "@"} ${j.opp}` })) });
  $("#liste").innerHTML = bandeau + ptHaut("top", "Partager le top 5", "Share the top 5").replace('</div>', ptHaut("top20", "Top 20", "Top 20").replace('<div class="pt-top">', "").replace("</div>", "") + "</div>") + js.map((j, i) => {
    const serie = STAT[m] === "pts" ? (j.l10_goals || []).map((b, i) => b + ((j.l10_assists || [])[i] || 0)) : (j[L10[STAT[m]]] || []);
    const hits = serie.filter(x => x >= SEUIL[m]).length;
    const echelle = estTirs(m) ? 4 : 8;
    const barres = serie.map(x => `<i class="${x >= SEUIL[m] ? "ok" : ""}" style="height:${Math.min(22, 4 + x * echelle)}px"></i>`).join("");
    // Le détail des tirs est le même pour 1+, 2+, 3+ et 4+ (même courbe)
    // Site public : on donne le résultat, pas la recette. Le détail public ne contient que toi/pp,
    // donc on ne construit même pas le bloc « Pourquoi ce % » (sinon det.rate60.toFixed plante toute la liste).
    const recette = !(PUBLIC && !PREMIUM);
    const det = !recette ? null : estTirs(m) ? (j.pr.detail || pred(j, v, "tirs")?.detail) : j.pr.detail;
    let fx = "";
    if (det && estTirs(m)) fx = `
        ${PUBLIC ? `<p class="fx-intro">On part de son rythme de tirs, puis chaque facteur fait monter (+) ou baisser (−) ses chances par rapport à un match ordinaire. Le total devient une probabilité.</p>` : ""}<span>Tirs/60 : <b>${det.rate60.toFixed(1)}</b>${pourquoi(null, "", "", "Son rythme de tirs par 60 minutes, pondéré vers ses matchs récents et ramené vers la moyenne s'il a peu joué.")}</span>${det.r_sog != null ? `
        <span>Par les cadrés : <b>${det.r_sog.toFixed(1)}</b>/60</span>
        <span>Par les tentatives : <b>${det.r_att.toFixed(1)}</b>/60 (${Math.round(det.ratio * 100)} % cadrées)</span>
        <span>Poids des tentatives : <b>${Math.round(det.w_att * 100)} %</b>${pourquoi(null, "", "", "Ses tentatives ratées ou bloquées prédisent bien ses tirs futurs : on les mélange à ses tirs cadrés.")}</span>` : ""}
        <span>Temps de glace prévu : <b>${det.toi.toFixed(1)} min</b>${pourquoi(null, "", "", "Plus il joue, plus il a de chances de tirer.")}</span>
        <span>Adversaire : <b>${mult(det.f_opp)}</b>${pourquoi(det.f_opp, `${j.opp} accorde plus de tirs que la moyenne.`, `${j.opp} accorde moins de tirs que la moyenne.`)}</span>
        <span>${j.home ? "Domicile" : "Visiteur"} : <b>${mult(det.f_lieu)}</b>${pourquoi(det.f_lieu, "Il tire plus quand il joue là.", "Il tire moins quand il joue là.")}</span>
        <span>Deux soirs de suite : <b>${mult(det.f_b2b)}</b>${pourquoi(det.f_b2b, "Effet mesuré des matchs en deux soirs consécutifs.", "Fatigue d'un 2e match en deux soirs.")}</span>
        <span>Vs ${j.opp} (${j.vs_gp} m.) : <b>${mult(det.f_vs)}</b>${pourquoi(det.f_vs, "Il tire plus que d'habitude contre eux (ramené vers la moyenne).", "Il tire moins que d'habitude contre eux (ramené vers la moyenne).")}</span>${det.pp != null ? `
        <span>Avantage numérique prévu : <b>${det.pp.toFixed(1)} min</b>${det.k_pp != null ? ` (1 min PP = ${(1 + det.k_pp).toFixed(1)} min à 5 c. 5)` : ""}${pourquoi(null, "", "", "En avantage numérique, on tire beaucoup plus : chaque minute compte double ou plus.")}</span>
        <span>Indiscipline ${j.opp} : <b>${mult(det.f_pen)}</b>${pourquoi(det.f_pen, `${j.opp} prend plus de pénalités : plus d'avantages numériques.`, `${j.opp} prend moins de pénalités : moins d'avantages numériques.`)}</span>
        <span>Pointage prévu : <b>${mult(det.f_score)}</b>${pourquoi(det.f_score, "Son équipe risque de tirer de l'arrière : elle va pousser et tirer plus.", "Son équipe devrait mener : elle va protéger son avance et tirer moins.")}</span>` : ""}${det.f_rink != null ? `
        <span>Marqueur officiel de l'aréna : <b>${mult(det.f_rink)}</b>${pourquoi(det.f_rink, "Les marqueurs de cet aréna comptent plus de tirs que la moyenne.", "Les marqueurs de cet aréna comptent moins de tirs que la moyenne.")}</span>` : ""}${det.f_role != null ? `
        <span>Son rôle : <b>${mult(det.f_role)}</b>${pourquoi(det.f_role, "Les joueurs de son trio et de sa position tirent plus : ça compte quand ses propres données sont minces.", "Les joueurs de son trio et de sa position tirent moins : ça compte quand ses propres données sont minces.")}</span>` : ""}${det.f_phys != null ? `
        <span>Robustesse de ${j.opp} : <b>${mult(det.f_phys)}</b>${pourquoi(det.f_phys, `${j.opp} joue moins physique : plus d'espace.`, `${j.opp} joue physique : moins d'espace pour tirer.`)}</span>` : ""}`;
    const detB = recette && STAT[m] === "buts" ? (pred(j, v, "buts")?.detail || det) : null;
    if (detB && m !== "buts" && pred(j, v, m)?.lam != null) fx = `<span>Buts attendus : <b>${pred(j, v, m).lam.toFixed(2)}</b> (même calcul que « But », lu à ${SEUIL[m]}+)${pourquoi(null, "", "", `Avec cette moyenne de buts attendus, on calcule les chances d'en marquer ${SEUIL[m]} ou plus.`)}</span>`;
    if (recette && STAT[m] === "passes" && m !== "passes" && pred(j, v, m)?.lam != null) fx = `<span>Passes attendues : <b>${pred(j, v, m).lam.toFixed(2)}</b> (lu à ${SEUIL[m]}+)</span>`;
    if (recette && STAT[m] === "pts" && pred(j, v, m)?.lam != null) fx = `<span>Points attendus : <b>${pred(j, v, m).lam.toFixed(2)}</b> = buts attendus + passes attendues${pourquoi(null, "", "", "On additionne ses buts et ses passes attendus, puis on calcule les chances d'atteindre le seuil.")}</span>`;
    if (det && m === "buts") fx = `
        ${pred(j, v, "tirs") ? `<span>Tirs attendus : <b>${pred(j, v, "tirs").lam.toFixed(1)}</b></span>` : ""}
        <span>% de ses tirs qui rentrent : <b>${(det.sh * 100).toFixed(1)} %</b>${pourquoi(null, "", "", "Son taux de réussite, ramené vers la moyenne : une séquence chanceuse ou malchanceuse finit toujours par s'équilibrer.")}</span>
        <span>Gardiens ${j.opp} : <b>${mult(det.f_gardien)}</b>${pourquoi(det.f_gardien, `Le gardien de ${j.opp} accorde plus de buts que la moyenne.`, `Le gardien de ${j.opp} est meilleur que la moyenne.`)}</span>${det.pp != null ? `
        <span>PP projeté : <b>${det.pp.toFixed(1)} min</b> (déjà dans les tirs attendus)</span>` : ""}`;
    if (det && m === "passes") fx = `
        <span>Buts attendus de ${j.team} : <b>${mult(det.f_equipe)}</b>${PUBLIC ? " vs la moyenne" : " la moyenne"}${pourquoi(det.f_equipe, "Plus son équipe devrait marquer, plus il a de chances d'obtenir une passe.", "Son équipe devrait marquer moins que d'habitude : moins de passes à distribuer.")}</span>${det.pp != null ? `
        <span>PP projeté : <b>${det.pp.toFixed(1)} min</b> (1 min PP = ${(1 + det.k_pp).toFixed(1)} min à 5 c. 5)</span>` : ""}`;
    // Versions qui mélangent avec le marché (v2.x) : le modèle seul vs les cotes US
    if (j.pr.p0 != null && COTES) fx += `
        <span class="mix">Modèle seul : <b>${pct(j.pr.p0)} %</b></span>${j.pr.mkt != null ? `
        <span class="mix">Marché US (sans marge) : <b>${pct(j.pr.mkt)} %</b></span>
        <span class="mix">Mélange : <b>${Math.round(j.pr.w * 100)} % modèle / ${Math.round((1 - j.pr.w) * 100)} % marché</b> → ${pct(j.pr.p)} %</span>` : ""}`;
    const src = j.pr.src ? ` → ${j.pr.src}` : "";
    if (PUBLIC && !PREMIUM) fx = "";      // site public : on donne le résultat, pas la recette (facteurs cachés)
    fx = fx ? `<details class="why"><summary>Pourquoi ce %${PUBLIC ? "" : ` (${v}${src})`}</summary><div class="fx">${fx}</div></details>` : "";

    const st = statut(j, m);
    const res = st.badge;

    const us = j.auto ? `<span class="us" title="Cote médiane des bookies US">US ${j.auto.toFixed(2)}${j.estimee ? ` · MOJ ≈ ${j.estimee.toFixed(2)}` : ""}</span>` : "";
    return `<div class="j ${st.cls}" data-c="${j.team}" data-pid="${j.pid ?? ""}" style="${eqV(j.team)};--logo:url(${LOGO(j.team)})">
      ${photo(j, i + 1)}
      <div style="min-width:0">
        <div class="nom">${PUBLIC && j.slug ? `<a class="fiche" href="${CH.j}${j.slug}/">${nomP(j.name, "j")}</a>` : nomP(j.name, "j")}</div>
        <div class="meta"><span class="tag">${j.team} ${j.home ? "vs" : "@"} ${j.opp}</span><span>${j.pos === "D" ? "Déf." : "Avant"}</span>
          ${j.b2b ? '<span class="tag">B2B</span>' : ""}${j.retro ? '<span class="tag" title="Prédit après la mise au jeu, avec seulement les données d\'avant le match">Rétro</span>' : ""}${j.incertain ? '<span class="tag warn">Absent dernier match</span>' : ""}${j.blesse ? `<span class="tag ${/^(out|suspension|injured reserve)/i.test(j.blesse.statut) ? "ko" : "warn"}" title="${(j.blesse.detail || "").replace(/"/g, "")}${j.blesse.retour ? " · retour prévu " + j.blesse.retour : ""}">Blessé (ESPN) : ${j.blesse.statut}</span>` : ""}</div>
      </div>
      <div><div class="pct">${probH(j.pr.p)}</div><div class="lam">${j.pr.lam.toFixed(estTirs(m) ? 1 : 2)} ${att}</div>
        <div class="jauge" aria-hidden="true"><i style="width:${Math.round(j.pr.p * 100)}%"></i></div>${soirHTML(j, m)}</div>
      ${saisonHTML(j, m)}
      <div class="sub">
        <span style="display:flex;align-items:flex-end">
          <span class="l10" aria-label="10 derniers matchs">${barres}</span>
          <span class="l10txt">${serie.length ? `${hits}/${serie.length}` : ""}</span>
        </span>
        <span class="cote">${btnPartage(ptReg("j" + j.pid + m, { nom: j.name, no: j.no, pos: posLab(j.name, j.pos), coul: coul(j.team), gros: pct(j.pr.p) + "%",
          lib: ptMarche(m) + L(" ce soir", " tonight"), sous: `${j.team} ${j.home ? "vs" : "@"} ${j.opp} · ${ptDate()}` }), "pt-mini")}${res}${!COTES ? "" : `${us}${badgeEV(j.e, null, j.src)}
          <input id="c-${j.pid}-${m}" data-k="${cle(j.pid, m)}" inputmode="decimal" placeholder="MOJ" aria-label="Cote Mise-o-jeu pour ${j.name}" value="${j.manuelle ?? ""}">
          ${offre({ type: "joueur", date: D.date, gameId: j.gameId, pid: j.pid, name: j.name, team: j.team, opp: j.opp,
                    home: j.home, marche: m, p: j.pr.p, cote: j.manuelle || j.estimee || j.auto, us: j.auto || null, version: v,
                    label: `${j.name} · ${NOM_MARCHE[m]}`, sous: `${j.team} ${j.home ? "vs" : "@"} ${j.opp}` }, "+ Bet")}`}
        </span>
      </div>
      ${fx}
      ${regHTML(j)}
    </div>`;
  }).join("");
}

// ---- Alignements DailyFaceoff + projections par joueur ------------------------------
// Les deux sources (calcul et job live aux 30 min) : on prend la plus récente.
const nrm = (s) => (s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
function alignDuSoir(){
  return [D.alignements, LIVE?.alignements].filter(a => a && a.equipes).sort((a, b) => (b.maj || "").localeCompare(a.maj || ""))[0] || null;
}
const NOM_GROUPE = { f1: "1er trio", f2: "2e trio", f3: "3e trio", f4: "4e trio", d1: "1re paire", d2: "2e paire", d3: "3e paire" };
const EV = ["f1", "f2", "f3", "f4", "d1", "d2", "d3"];

// Les joueurs d'une équipe ce soir : l'alignement DailyFaceoff s'il existe, sinon nos joueurs
// probables (ceux qui ont joué un des 2 derniers matchs). Chaque joueur reçoit les % de la
// version PRINCIPALE (pas celle choisie dans les puces).
function joueursEquipe(g, team, A){
  const nos = D.joueurs.filter(j => j.gameId === g.gameId && j.team === team);
  const parNom = Object.fromEntries(nos.map(j => [nrm(j.name), j]));
  const vp = D.principale;
  const pr = (j) => j ? { t: pred(j, vp, "tirs") || pred(j, S.ver, "tirs"), b: pred(j, vp, "buts") || pred(j, S.ver, "buts"), a: pred(j, vp, "passes") || pred(j, S.ver, "passes") } : null;
  const al = A?.equipes?.[team];
  if (!al){
    return { source: null, groupes: null, liste: nos.map(j => ({ nom: j.name, j, p: pr(j), pos: j.pos })) };
  }
  // Un nom écrit autrement par DailyFaceoff (Zack / Zachary, Matt / Matthew...) : même nom de famille dans l'équipe
  // (s'il est seul), sinon le même numéro. Avant : pas trouvé -> plaque grise et pas de %.
  const fam = (n) => nrm(n).split(" ").slice(-1)[0];
  const parFam = {}; nos.forEach(j => { (parFam[fam(j.name)] ||= []).push(j); });
  // Les « hors » (pas prévus au calcul : rappelés, retours de blessure) : prédits à part par le calcul (D.extras),
  // utilisés seulement quand l'alignement du soir les met dans la formation
  const hors = (D.extras || []).filter(j => j.gameId === g.gameId && j.team === team);
  const parNomH = Object.fromEntries(hors.map(j => [nrm(j.name), j]));
  const parFamH = {}; hors.forEach(j => { (parFamH[fam(j.name)] ||= []).push(j); });
  const trouver = (nom, x) => parNom[nrm(nom)] || (parFam[fam(nom)]?.length === 1 ? parFam[fam(nom)][0] : null)
    || (x.no != null ? nos.find(j => String(j.no) === String(x.no)) : null)
    || parNomH[nrm(nom)] || (parFamH[fam(nom)]?.length === 1 ? parFamH[fam(nom)][0] : null)
    || (x.no != null ? hors.find(j => String(j.no) === String(x.no)) : null) || null;
  const fiche = (nom) => {
    const x = al.joueurs[nom] || {}, j = trouver(nom, x);
    return { nom, j, p: pr(j), no: x.no ?? j?.no, face: j?.photo || x.face, inj: x.inj, gtd: x.gtd, pos: (x.pos === "ld" || x.pos === "rd") ? "D" : x.pos === "g" ? "G" : "F" };
  };
  const groupes = {};
  for (const [gr, noms] of Object.entries(al.groupes)) groupes[gr] = noms.map(fiche);
  const liste = EV.flatMap(gr => groupes[gr] || []);
  return { source: al, groupes, liste };
}

// Loi binomiale négative (moyenne m, variance v) : sert à la somme des tirs d'une équipe
function pmfNB(m, v, max){
  const out = [];
  if (v <= m * 1.0001){ let p = Math.exp(-m); out.push(p); for (let n = 1; n <= max; n++){ p *= m / n; out.push(p); } return out; }
  const r = m * m / (v - m), q = m / (m + r);
  let p = Math.pow(1 - q, r); out.push(p);
  for (let n = 1; n <= max; n++){ p *= (n - 1 + r) / n * q; out.push(p); }
  return out;
}
function poisson(m, max){ const o = [Math.exp(-m)]; for (let n = 1; n <= max; n++) o.push(o[n - 1] * m / n); return o; }
function intervalle(pmf, niv){
  // Plus petite plage centrée qui contient `niv` de la probabilité (bornes 10 % / 90 %)
  let c = 0, lo = 0, hi = pmf.length - 1;
  for (let i = 0; i < pmf.length; i++){ c += pmf[i]; if (c >= (1 - niv) / 2){ lo = i; break; } }
  c = 0;
  for (let i = 0; i < pmf.length; i++){ c += pmf[i]; if (c >= 1 - (1 - niv) / 2){ hi = i; break; } }
  return [lo, hi];
}

// Projection d'équipe à partir de ses joueurs :
//  tirs  = somme des tirs attendus de chaque joueur ; dispersion : chaque joueur varie
//          plus qu'un Poisson (variance λ + λ²/15, comme v1), donc la somme aussi.
//  buts  = somme des buts attendus de chaque joueur -> Poisson pour l'équipe.
//  score = la case la plus probable du tableau buts visiteur × buts domicile.
// Un joueur de l'alignement sans prédiction (rappelé des mineures) reçoit la moyenne de
// sa position dans son équipe. Limite : les joueurs sont traités comme indépendants (une
// soirée où toute l'équipe pousse n'est pas modélisée), donc les plages sont un peu étroites.
function projeter(liste){
  const avec = liste.filter(x => x.p?.t && x.pos !== "G");
  if (!avec.length) return null;
  const moy = (pos, k) => { const t = avec.filter(x => x.pos === pos); return t.length ? t.reduce((s, x) => s + (x.p[k]?.lam || 0), 0) / t.length : 0; };
  let T = 0, V = 0, B = 0, manquants = 0;
  for (const x of liste){
    if (x.pos === "G") continue;
    const lt = x.p?.t ? x.p.t.lam : (manquants++, moy(x.pos, "t"));
    const lb = x.p?.b ? x.p.b.lam : moy(x.pos, "b");
    T += lt; V += lt + lt * lt / 15; B += lb;
  }
  const pt = pmfNB(T, V, 90);
  const mode = pt.indexOf(Math.max(...pt));
  return { tirs: T, tirsMode: mode, tirsPlage: intervalle(pt, 0.8), buts: B, n: liste.filter(x => x.pos !== "G").length, manquants };
}
// Les scores FINAUX les plus probables. Calé sur 14 000 vrais matchs (saisons 2015-16 à 2024-25) et testé sur 2 saisons
// jamais vues (2023-24, 2024-25) : meilleur que l'ancien (Poisson + 30 % de filet désert) sur la justesse des % de chaque score.
//  1. Le total de buts attendu (modèle des totaux) et le % de victoire du modèle : on cherche la fin de 3e période qui donne
//     exactement ce total FINAL (le but de prolongation compris) et ce % de victoire.
//  2. Fin de 3e : Poisson pour chaque équipe, puis corrigé par écart de buts avec ce que la vraie LNH fait (SC_W, de -6 à +6) :
//     les égalités après 60 min arrivent ~30 % plus souvent que le hasard (on protège un point), les avances d'un but
//     tiennent rarement jusqu'au bout (filet désert : ça finit souvent par 2 ou 3).
//  3. Égalité : prolongation / fusillade, le gagnant a un but de plus (le local gagne à pVic %).
//  4. Le score affiché : le plus probable, un peu tiré vers ce qui est SPÉCIAL à ce match (P x (P / fréquence LNH)^SC_K).
//     Sans ça, c'est 3-2 presque tous les soirs : c'est vrai que c'est le score le plus fréquent de la LNH (14 %), mais
//     les 3 premiers scores d'un match sont souvent à 1 point de % l'un de l'autre. Testé : même taux de bons scores exacts.
const SC_W = [0.4781, 0.7046, 1.0105, 1.3739, 0.8138, 0.6046, 1.315, 0.662, 0.9446, 1.7338, 1.3759, 1.0777, 1.0738];
// Fréquence de chaque score final dans la LNH, 2015-16 à 2024-25 : SC_BASE[buts visiteur][buts local]
const SC_BASE = [[0.0,0.0101,0.0093,0.0191,0.0152,0.0066,0.0028,0.0015,0.0002,0.0001,0.0001],[0.007,0.0,0.0472,0.0334,0.0403,0.0203,0.0083,0.004,0.0011,0.0002,0.0003],[0.0081,0.0428,0.0,0.0716,0.0371,0.0416,0.0134,0.0043,0.0017,0.0006,0.0002],[0.015,0.0267,0.0671,0.0,0.0559,0.0199,0.0205,0.0051,0.0011,0.0007,0.0],[0.012,0.0376,0.0323,0.0524,0.0,0.0225,0.008,0.0052,0.0011,0.0003,0.0],[0.0039,0.0155,0.0299,0.0205,0.0237,0.0,0.0068,0.0016,0.0011,0.0002,0.0],[0.0019,0.0048,0.0091,0.0133,0.0057,0.0067,0.0,0.0013,0.0003,0.0,0.0],[0.0005,0.0017,0.0036,0.0036,0.0051,0.0012,0.0011,0.0,0.0004,0.0,0.0001],[0.0001,0.0004,0.0006,0.0011,0.0007,0.0008,0.0,0.0,0.0,0.0,0.0],[0.0,0.0001,0.0005,0.0,0.0002,0.0,0.0001,0.0,0.0001,0.0,0.0],[0.0,0.0001,0.0001,0.0,0.0001,0.0,0.0,0.0001,0.0,0.0,0.0]];
const SC_K = 0.4;
function scores(la, lh, pVic = null){
  const G = 13, T = la + lh, pv = pVic != null ? pVic : 0.54;
  const mat = (Tr, r) => {
    const pa = poisson(Tr * (1 - r), G - 1), ph = poisson(Tr * r, G - 1), F = [];
    for (let a = 0; a <= G; a++) F.push(new Array(G + 1).fill(0));
    let s = 0;
    const R = [];
    for (let a = 0; a < G; a++){ R.push([]); for (let h = 0; h < G; h++){ const p = pa[a] * ph[h] * SC_W[Math.max(-6, Math.min(6, h - a)) + 6]; R[a].push(p); s += p; } }
    for (let a = 0; a < G; a++) for (let h = 0; h < G; h++){
      const p = R[a][h] / s;
      if (a === h){ F[a][h + 1] += p * pv; F[a + 1][h] += p * (1 - pv); } else F[a][h] += p;
    }
    return F;
  };
  const vDom = (F) => { let v = 0; for (let a = 0; a <= G; a++) for (let h = a + 1; h <= G; h++) v += F[a][h]; return v; };
  const tot = (F) => { let t = 0; for (let a = 0; a <= G; a++) for (let h = 0; h <= G; h++) t += F[a][h] * (a + h); return t; };
  let Tr = Math.max(1, T - 0.23), r = T > 0 ? lh / T : 0.5, F = null;
  for (let it = 0; it < 4; it++){
    if (pVic != null){
      let lo = 0.2, hi = 0.8;
      for (let i = 0; i < 22; i++){ r = (lo + hi) / 2; if (vDom(mat(Tr, r)) < pv) lo = r; else hi = r; }
    }
    F = mat(Tr, r); Tr = Math.max(0.5, Tr + T - tot(F));
  }
  F = mat(Tr, r);
  const cases = [];
  for (let a = 0; a <= G; a++) for (let h = 0; h <= G; h++) if (F[a][h] > 0){
    const b = (SC_BASE[a] && SC_BASE[a][h]) || 0;
    cases.push({ a, h, p: F[a][h], k: F[a][h] * Math.pow(F[a][h] / (b + 1e-5), SC_K) });
  }
  cases.sort((x, y) => y.p - x.p);
  const choisi = cases.slice(0, 6).reduce((m, c) => c.k > m.k ? c : m, cases[0]);   // parmi les 6 plus probables : jamais un 8-7 farfelu
  const top = [choisi, ...cases.filter(c => c !== choisi)].slice(0, 3);
  return { top, victoireDom: vDom(F) };
}

const FERMES = new Set();   // alignements ouverts par défaut ; ceux que tu fermes restent fermés en live
function blocAlignement(g){
  const A = alignDuSoir();
  const eqA = joueursEquipe(g, g.away, A), eqH = joueursEquipe(g, g.home, A);
  const prA = projeter(eqA.liste), prH = projeter(eqH.liste);
  if (!prA || !prH) return "";
  const pm = g.preds?.[D.principale] || Object.values(g.preds || {})[0];
  const sc = scores(prA.buts, prH.buts, pm?.p_home ?? null);
  const meilleur = sc.top[0];
  // Sous chaque gardien : son GCR, et comment son équipe joue devant lui (mêmes patineurs vs l'autre gardien)
  const gcrNote = (t, nom) => {
    const r = gcrDe(t, nom); if (!r) return "";
    const conf = r.conf == null ? "" : r.conf >= 0.05 ? L(`l'équipe accorde ${n2g(r.conf)} PBxG/60 de moins devant lui`, `the team allows ${n2g(r.conf)} fewer PBxG/60 in front of him`)
      : r.conf <= -0.05 ? L(`l'équipe accorde ${n2g(-r.conf)} PBxG/60 de plus devant lui`, `the team allows ${n2g(-r.conf)} more PBxG/60 in front of him`) : L("l'équipe joue pareil devant lui", "the team plays the same in front of him");
    return `<button type="button" class="gcr-note gcr-j" data-id="${r.id}"><b>PBGC ${r.gcr}</b> · ${L("devant lui", "in front of him")} ${n2g(r.xga60_5)} PBxGA/60${conf ? " · " + conf : ""}</button>`;
  };
  const gard = (t) => {
    const x = A?.gardiens?.[t];
    if (!x) return `<div class="gard"><span class="gface vide"></span><span><b>${t}</b> ${L("gardien pas encore annoncé", "goalie not announced yet")}</span></div>`;
    const conf = /confirm/i.test(x.statut || "");
    return `<div class="gard"><span class="gface" style="${eqV(t)}">${PUBLIC ? rondNo(x.no ?? x.j?.no, x.nom, "G") : x.face ? `<img src="${x.face}" alt="" loading="lazy" onerror="this.remove()">` : ""}</span>
      <span><b>${x.nom}</b> <small>${t} · ${x.fiche || ""} · ${parseFloat(x.sv) > 0.5 ? L("arrêts ", "SV% ") + parseFloat(x.sv).toFixed(3).replace(/^0/, "") : ""}</small>${gcrNote(t, x.nom)}</span>
      <span class="statut ${conf ? "ok" : ""}">${conf ? "Confirmé" : x.statut === "Likely" ? "Probable" : (x.statut || "Pas confirmé")}</span></div>`;
  };
  const ligneJ = (x, t) => `<div class="aj ${x.inj ? "bless" : ""}">
      <span class="aface" style="${eqV(x.j?.team || t || "")}">${PUBLIC ? rondNo(x.no ?? x.j?.no, x.nom, x.j?.pos || x.pos) : x.face ? `<img src="${x.face}" alt="" loading="lazy" onerror="this.remove()">` : ""}</span>
      <span class="anom">${x.no != null ? `<small>#${x.no}</small> ` : ""}${x.nom}${x.gtd ? ' <span class="tag warn">Décision tardive</span>' : ""}</span>
      <span class="ap" title="But">${x.p?.b ? probH(x.p.b.p) : "–"}</span>
      <span class="ap" title="Passe">${x.p?.a ? probH(x.p.a.p) : "–"}</span>
      <span class="ap" title="Tirs 2+">${x.p?.t ? probH(x.p.t.p) : "–"}</span></div>`;
  const equipe = (t, eq) => {
    if (!eq.groupes) return `<div class="aeq"><h3>${t}</h3><p class="sh-info">DailyFaceoff n'a pas encore d'alignement. Joueurs probables selon les derniers matchs.</p>
      <div class="ahead"><span></span><span></span><span>But</span><span>Passe</span><span>Tirs 2+</span></div>${eq.liste.map(x => ligneJ(x, t)).join("")}</div>`;
    const G = eq.groupes;
    const pp = ["pp1", "pp2"].filter(k => G[k]).map(k => `<div class="pp"><b>${k.toUpperCase()}</b> ${G[k].map(x => x.nom.split(" ").slice(-1)[0]).join(", ")}</div>`).join("");
    const ir = G.ir?.length ? `<p class="sh-info">Blessés : ${G.ir.map(x => x.nom).join(", ")}</p>` : "";
    return `<div class="aeq"><h3><img class="logo" src="${LOGO(t)}" alt="" loading="lazy" onerror="this.remove()">${t}</h3>
      <div class="ahead"><span></span><span></span><span>But</span><span>Passe</span><span>Tirs 2+</span></div>
      ${EV.filter(k => G[k]).map(k => `<div class="agr">${NOM_GROUPE[k]}</div>${G[k].map(x => ligneJ(x, t)).join("")}`).join("")}
      ${pp}${ir}</div>`;
  };
  const src = (eq) => eq.source ? `${eq.source.source || "DailyFaceoff"}, ${new Date(eq.source.maj).toLocaleString(LANG, { weekday: "short", hour: "2-digit", minute: "2-digit" })}` : "estimé";
  const fourchette = (p) => `${p.tirsPlage[0]}-${p.tirsPlage[1]}`;
  return `<div class="projm">
      <div class="pgrid">
        <span></span><b class="pab">${g.away}</b><b class="pab">${g.home}</b>
        <span class="plbl">Tirs les plus probables</span><b class="pv">${prA.tirsMode}</b><b class="pv">${prH.tirsMode}</b>
        <span class="plbl sous">80 % du temps entre</span><span class="ps">${fourchette(prA)}</span><span class="ps">${fourchette(prH)}</span>
        <span class="plbl">Buts attendus</span><b class="pv petit">${prA.buts.toFixed(1)}</b><b class="pv petit">${prH.buts.toFixed(1)}</b>
      </div>
      <div class="pscore"><span class="plbl">Score prédit</span>
        <b>${g.away} ${meilleur.a} – ${meilleur.h} ${g.home}</b> <small>${pct(meilleur.p)} %</small>
        <span class="ps">autres : ${sc.top.slice(1).map(s => `${s.a}-${s.h} (${pct(s.p)} %)`).join(", ")} · victoire ${g.home} ${pct(sc.victoireDom)} %</span></div>
      <p class="aide">Calculé joueur par joueur${PUBLIC ? "" : ` avec ${D.principale}`} : ${prA.n + prH.n} joueurs de l'alignement${prA.manquants + prH.manquants ? `, dont ${prA.manquants + prH.manquants} sans prédiction (moyenne de leur position)` : ""}.</p>
    </div>
    <div class="gards">${gard(g.away)}${gard(g.home)}</div>
    <details class="aln" data-gid="${g.gameId}" ${FERMES.has(String(g.gameId)) ? "" : "open"}>
      <summary>Alignements · ${g.away} : ${src(eqA)} · ${g.home} : ${src(eqH)}</summary>
      ${equipe(g.away, eqA)}${equipe(g.home, eqH)}
    </details>`;
}

// Indice de robustesse : mises en échec par match vs la moyenne de la ligue
const robHTML = (x) => x == null ? "" : `<span class="xg" title="Mises en échec par match vs la moyenne de la ligue">Robustesse ${x >= 1 ? "+" : ""}${Math.round((x - 1) * 100)} %</span>`;

// ---- Matchs --------------------------------------------------------------------
function matchs(){
  const v = versionsDispo("p-matchs").some(x => x.id === S.ver) ? S.ver : D.principale;
  if (!D.games?.length){
    $("#matchs").innerHTML = `<div class="liste"><div class="vide">Les prédictions de matchs commencent au prochain calcul.</div></div>`;
    return;
  }
  // Les matchs en cartes carrées alignées (demande de Mitch, 11 nov. 2026) : les deux équipes dans leur couleur, le %
  // de victoire, les totaux, le score prédit. Toucher une carte : le popup, avec à droite « Alignement » et « Probs ».
  $("#matchs").innerHTML = `<div class="mg">${D.games.slice().sort((a, b) => a.start.localeCompare(b.start)).map(g => carteMatch(g, v)).join("")}</div>`;
  majPopMatch();
}
// Le détail d'un match (l'ancienne grande carte) : 60 min, totaux, forme, duels directs (et les cotes au premium).
// sans = "align" : sans le bloc d'alignement (il a son propre bouton dans le popup)
function detailMatch(g, v, sans){
    // La version « combo » (la principale) n'a que les probs : les buts attendus, le total et le nul en 60 min
    // viennent d'une version qui les a (sinon le clic sur un match plantait sur lam_away ; Mitch, 23 nov. 2026)
    if (!g.preds[v]) return "";
    const base = Object.values(g.preds).find(x => x && x.lam_home != null && x.lam_away != null && x.p_egal60 != null) || {};
    const p = { ...base, ...g.preds[v] };
    const ph = p.p_home, pa = 1 - ph;
    const c = g.cotes || {};
    // Cote utilisée pour la valeur : Mise-o-jeu tapée > médiane US
    const cH = lireCote(cle("m", g.gameId, "h")) || c.home || null;
    const cA = lireCote(cle("m", g.gameId, "a")) || c.away || null;
    const srcH = lireCote(cle("m", g.gameId, "h")) ? "MOJ" : "US";
    const srcA = lireCote(cle("m", g.gameId, "a")) ? "MOJ" : "US";
    const f = g.forme;
    let res = "", cls = "";
    const L = LIVE?.games?.[g.gameId];
    if (!g.result && L){
      cls = FINIS.includes(L.state) ? "" : "st-cours";
      res = `<span class="score-live">${g.away} ${L.as} – ${L.hs} ${g.home}</span> <span class="lv ${cls ? "cours" : ""}">${periode(L)}</span>`;
    }
    if (g.result){
      const h = g.result.home, a = g.result.away, bon = (h > a) === (ph >= 0.5);
      res = `<span class="res ${bon ? "ok" : "ko"}">Final ${g.away} ${a} – ${h} ${g.home} · ${bon ? "bon gagnant" : "raté"}</span>`;
    }
    // ---- Total de buts : plus/moins 5.5 et 6.5, chacun avec son champ de cote MOJ ----
    // Buts marqués jusqu'ici (final ou live) pour colorer : un plus devient acquis
    // dès que le total dépasse la ligne, un moins seulement à la fin du match.
    const butsNow = g.result ? g.result.home + g.result.away : (L ? L.hs + L.as : null);
    const finiTot = !!g.result || (L && FINIS.includes(L.state));
    const ligneTotal = (ligne) => {
      const po = p.p_over[ligne], pu = 1 - po;
      const k = ligne.replace(".", "");
      // SportsGameOdds donne les lignes 5.5 ET 6.5 (c.totaux) ; The Odds API, seulement la ligne principale
      const tl = c.totaux?.[ligne] || (c.ligne != null && String(c.ligne) === ligne ? { over: c.over, under: c.under } : null);
      const usOk = !!tl;
      const cote = (cote_k, auto) => lireCote(cle("m", g.gameId, cote_k)) || (usOk ? auto : null);
      const src = (cote_k) => lireCote(cle("m", g.gameId, cote_k)) ? "MOJ" : "US";
      const etat = (cote_k) => {
        if (butsNow == null) return "";
        const over = cote_k[0] === "o", depasse = butsNow > +ligne;
        if (over && depasse || !over && finiTot && !depasse) return `<span class="lv ok">réussi</span>`;
        if (over && finiTot || !over && depasse) return `<span class="lv ko">raté</span>`;
        return `<span class="lv cours">${butsNow} buts</span>`;
      };
      const rangee = (cote_k, nom, prob, auto) => `<div class="trow">
          <span class="who">${nom} ${ligne}</span><b>${probH(prob)}</b>
          <span class="badges">${!COTES ? "" : `${usOk && auto ? `<span class="us">US ${auto.toFixed(2)}</span>` : ""}${badgeEV(ev(prob, cote(cote_k, auto)), null, src(cote_k))}`}${etat(cote_k)}</span>
          ${!COTES ? "" : `<input id="m-${g.gameId}-${cote_k}" data-k="${cle("m", g.gameId, cote_k)}" inputmode="decimal" placeholder="MOJ"
                 aria-label="Cote Mise-o-jeu ${nom.toLowerCase()} de ${ligne} buts" value="${lireCote(cle("m", g.gameId, cote_k)) ?? ""}">
          ${offre({ type: "match", date: D.date, gameId: g.gameId, k: cote_k, p: prob, cote: cote(cote_k, auto), version: v,
                    label: `${g.away} @ ${g.home} · ${nom} ${ligne} buts`, sous: heure(g.start) }, "+")}`}</div>`;
      return rangee("o" + k, "Plus", po, tl?.over) + rangee("u" + k, "Moins", pu, tl?.under);
    };
    // ---- Victoire en 60 min (3 issues) ----
    // Le site public n'a que la version principale (les probs) : pas de buts attendus -> pas de bloc 60 min, pas de
    // « buts att. » ni de total projeté (avant : le clic sur un match plantait sur lam_away ; Mitch, 27 nov. 2026)
    const aLam = p.lam_home != null && p.lam_away != null;
    const r60 = aLam ? regl(p.lam_home, p.lam_away) : null;
    const ligne60 = (aLam ? [["a3", `${g.away}`, r60.a], ["x3", "Nul", r60.x], ["h3", `${g.home}`, r60.h]] : []).map(([k, nom, prob]) => {
      const moj = lireCote(cle("m", g.gameId, k)), us60 = c[k] || null;
      const cm = moj || us60;   // ta cote MOJ a priorité sur la cote US
      const L60 = L;
      let etat = "";
      if (L60 || g.result){
        const fin = !!g.result || FINIS.includes(L60.state);
        const pt = L60?.periodType, hs = g.result ? g.result.home : L60.hs, as_ = g.result ? g.result.away : L60.as;
        const prol = pt === "OT" || pt === "SO";
        const gagne = k === "x3" ? prol : (!prol && fin && (k === "h3" ? hs > as_ : as_ > hs));
        const perdu = k === "x3" ? (fin && !prol) : (prol || (fin && !gagne));
        etat = gagne ? `<span class="lv ok">réussi</span>` : perdu ? `<span class="lv ko">raté</span>` : "";
      }
      return `<div class="trow">
          <span class="who">${nom}</span><b>${probH(prob)}</b>
          <span class="badges">${!COTES ? "" : `${us60 ? `<span class="us">US ${us60.toFixed(2)}</span>` : ""}${badgeEV(ev(prob, cm), null, moj ? "MOJ" : "US")}`}${etat}</span>
          ${!COTES ? "" : `<input id="m-${g.gameId}-${k}" data-k="${cle("m", g.gameId, k)}" inputmode="decimal" placeholder="MOJ" aria-label="Cote Mise-o-jeu ${nom} en 60 minutes" value="${moj ?? ""}">
          ${offre({ type: "match", date: D.date, gameId: g.gameId, k, p: prob, cote: cm, version: v,
                    label: `${g.away} @ ${g.home} · ${k === "x3" ? "Nul après 60 min" : nom + " gagne en 60 min"}`, sous: `${heure(g.start)} · 3 issues, sans prolongation` }, "+")}`}</div>`;
    }).join("");
    const ligneTot = `${ligne60 ? `<span class="lbl" style="margin-top:4px">Victoire en 60 min · 3 issues</span>${ligne60}` : ""}
      <span class="lbl" style="margin-top:4px">Total de buts${c.ligne != null && COTES ? ` · ligne US ${c.ligne}` : ""}</span>
      ${ligneTotal("5.5")}${ligneTotal("6.5")}
      ${COTES && c.ligne != null && !["5.5", "6.5"].includes(String(c.ligne)) ? `<div class="mcote"><span class="us">US ${c.ligne} · plus ${c.over?.toFixed(2)} / moins ${c.under?.toFixed(2)}</span></div>` : ""}`;
    return `<div class="m ${cls}" style="--ca:${coul(g.away)};--ch:${coul(g.home)}">
      <div class="m-top"><span class="lbl">${heure(g.start)}${g.retro ? " · rétro" : ""}${g.b2b_away ? ` · ${g.away} B2B` : ""}${g.b2b_home ? ` · ${g.home} B2B` : ""}</span>${res}</div>
      <div class="duel">
        <div class="eq"><span class="ligne"><img class="logo" src="${LOGO(g.away)}" alt="" loading="lazy" onerror="this.remove()"><span class="ab">${g.away}</span></span><span class="wp ${pa > ph ? "fav" : ""}">${pct(pa)} %</span>${p.lam_away != null ? `<span class="xg">${p.lam_away.toFixed(1)} buts att.</span>` : ""}${robHTML(g.phys?.away)}</div>
        <span class="vs">@</span>
        <div class="eq d"><span class="ligne"><img class="logo" src="${LOGO(g.home)}" alt="" loading="lazy" onerror="this.remove()"><span class="ab">${g.home}</span></span><span class="wp ${ph >= pa ? "fav" : ""}">${pct(ph)} %</span>${p.lam_home != null ? `<span class="xg">${p.lam_home.toFixed(1)} buts att.</span>` : ""}${robHTML(g.phys?.home)}</div>
      </div>
      <div class="wbar" aria-hidden="true"><span class="a" style="width:${pct(pa)}%"></span><span class="h" style="width:${pct(ph)}%"></span></div>
      ${sans === "align" ? "" : blocAlignement(g)}
      <div class="kv3">
        ${p.total != null ? `<div><span class="lbl">Total projeté</span><b>${p.total.toFixed(1)}</b></div>` : ""}
        <div><span class="lbl">Plus de 5.5</span><b>${probH(p.p_over["5.5"])}</b></div>
        <div><span class="lbl">Plus de 6.5</span><b>${probH(p.p_over["6.5"])}</b></div>
      </div>
      <div class="mini">
        <span>${g.away} 10 derniers : <b>${f.away.v}-${f.away.n - f.away.v}</b>, ${f.away.gf} BP / ${f.away.ga} BC</span>
        <span>${g.home} 10 derniers : <b>${f.home.v}-${f.home.n - f.home.v}</b>, ${f.home.gf} BP / ${f.home.ga} BC</span>
        <span>Duels directs (${g.h2h.gp}) : <b>${g.away} ${g.h2h.gf_away} – ${g.h2h.gf_home} ${g.home}</b></span>
      </div>
      <div class="mcotes">
        ${!COTES ? ligneTot : `${c.p_home_marche ? `<div class="mcote"><span class="lbl">Marché US sans marge : ${g.away} ${pct(1 - c.p_home_marche)} % · ${g.home} ${pct(c.p_home_marche)} %</span></div>` : ""}
        <div class="mcote"><span class="who">${g.away}</span>${c.away ? `<span class="us">US ${c.away.toFixed(2)}</span>` : ""}${badgeEV(ev(pa, cA), null, srcA)}
          <input id="m-${g.gameId}-a" data-k="${cle("m", g.gameId, "a")}" inputmode="decimal" placeholder="MOJ" aria-label="Cote Mise-o-jeu ${g.away}" value="${lireCote(cle("m", g.gameId, "a")) ?? ""}">
          ${offre({ type: "match", date: D.date, gameId: g.gameId, k: "a", p: pa, cote: cA, version: v,
                    label: `${g.away} @ ${g.home} · ${g.away} gagne (prol. incluse)`, sous: `${heure(g.start)} · prolongation incluse` }, "+ Bet")}</div>
        <div class="mcote"><span class="who">${g.home}</span>${c.home ? `<span class="us">US ${c.home.toFixed(2)}</span>` : ""}${badgeEV(ev(ph, cH), null, srcH)}
          <input id="m-${g.gameId}-h" data-k="${cle("m", g.gameId, "h")}" inputmode="decimal" placeholder="MOJ" aria-label="Cote Mise-o-jeu ${g.home}" value="${lireCote(cle("m", g.gameId, "h")) ?? ""}">
          ${offre({ type: "match", date: D.date, gameId: g.gameId, k: "h", p: ph, cote: cH, version: v,
                    label: `${g.away} @ ${g.home} · ${g.home} gagne (prol. incluse)`, sous: `${heure(g.start)} · prolongation incluse` }, "+ Bet")}</div>
        ${ligneTot}`}
      </div>
    </div>`;
}
// ---- Les cartes des matchs et leur popup ---------------------------------------
function etatMatch(g){
  const L = LIVE?.games?.[g.gameId];
  if (g.result) return { txt: L2t(`Final ${g.result.away}-${g.result.home}`, `Final ${g.result.away}-${g.result.home}`), cls: "fin" };
  if (L) return FINIS.includes(L.state) ? { txt: `Final ${L.as}-${L.hs}`, cls: "fin" } : { txt: `${L.as}-${L.hs} · ${periode(L)}`, cls: "live" };
  return null;
}
const L2t = (fr, en) => EN ? en : fr;
function carteMatch(g, v){
  const p = g.preds?.[v];
  if (!p || p.p_home == null) return "";
  const ph = p.p_home, pa = 1 - ph, C = couleursDuel(g.away, g.home);
  const sc = p.lam_away != null && p.lam_home != null ? scores(p.lam_away, p.lam_home, ph).top[0] : null;
  const et = etatMatch(g);
  const hr = new Date(g.start).toLocaleTimeString(EN ? "en-CA" : "fr-CA", { hour: "numeric", minute: "2-digit", timeZone: "America/Toronto" });
  // Les emblèmes (20 nov. 2026) : le logo du club au-dessus de son %, et en filigrane dans le coin ; sans logo, comme avant
  const boite = (t, x, P, fav) => `<span class="mc-e${fav ? " fav" : ""}" style="--f:${P.f};--t:${P.t};--c:${P.c}"><img class="mc-wm" src="${LOGO_URL(t, false)}" alt="" loading="lazy" onerror="this.remove()"><img class="mc-lg" src="${LOGO_URL(t, false)}" alt="" loading="lazy" onerror="this.remove()"><b>${t}</b><big>${pct(x)}<small>%</small></big><i>${L2t("victoire", "win")}</i></span>`;
  const o55 = p.p_over?.["5.5"], o65 = p.p_over?.["6.5"];
  return `<button type="button" class="mc ${et?.cls || ""}" data-g="${g.gameId}" data-c="${g.home}" style="--fa:${C[0].f};--fh:${C[1].f}" aria-label="${g.away} @ ${g.home}">
    <span class="mc-h"><span>${hr}${g.b2b_away || g.b2b_home ? " · B2B" : ""}</span>${et ? `<em class="${et.cls}">${et.txt}</em>` : ""}</span>
    <span class="mc-t">${g.away} <small>@</small> ${g.home}</span>
    <span class="mc-duo">${boite(g.away, pa, C[0], pa > ph)}${boite(g.home, ph, C[1], ph >= pa)}</span>
    <span class="mc-bar"><span style="width:${pct(pa)}%;background:${C[0].f}"></span><span style="width:${pct(ph)}%;background:${C[1].f}"></span></span>
    <span class="mc-x">${o55 != null ? L2t(`Plus de 5,5 : <b>${pct(o55)} %</b>`, `Over 5.5: <b>${pct(o55)}%</b>`) : ""}${o65 != null ? L2t(` · 6,5 : <b>${pct(o65)} %</b>`, ` · 6.5: <b>${pct(o65)}%</b>`) : ""}</span>
    ${sc ? `<span class="mc-s">${L2t("Score prédit", "Predicted")} : <b>${g.away} ${sc.a}-${sc.h} ${g.home}</b></span>` : ""}
  </button>`;
}
// Le popup d'un match : l'en-tête aux deux couleurs, les deux boutons à droite (Alignement / Probs), le contenu dessous
let MPOP = null;              // { g: gameId, o: "probs" | "align" }
function popMatchHTML(){
  const g = (D.games || []).find(x => String(x.gameId) === String(MPOP?.g));
  if (!g) return "";
  const v = versionsDispo("p-matchs").some(x => x.id === S.ver) ? S.ver : D.principale;
  const C = couleursDuel(g.away, g.home), carte = carteMatch(g, v).replace('<button type="button" class="mc', '<div class="mc mc-pop').replace(/<\/button>\s*$/, "</div>");
  const o = MPOP.o;
  const LB = LIVE?.games?.[g.gameId] || LIVE?.games?.[String(g.gameId)];
  const corps = o === "box" && LB ? boxScore(g, LB)
    : o === "align" ? (blocAlignement(g) || `<p class="sh-info">${L2t("L'alignement arrive plus tard dans la journée.", "The lineup comes later in the day.")}</p>`)
    : mtPourquoi(g, v) + detailMatch(g, v, "align");
  return `<div class="wi-carte mpop" role="dialog" aria-modal="true" aria-label="${g.away} @ ${g.home}" style="--pf:${C[1].f};--pt:${C[1].t};--pb:${C[0].f};--eq:${C[1].f};--fa:${C[0].f};--fh:${C[1].f}">
    <header><div class="wi-hd"><div><b>${nomEq(g.away)} @ ${nomEq(g.home)}</b><span>${new Date(g.start).toLocaleDateString(EN ? "en-CA" : "fr-CA", { weekday: "long", day: "numeric", month: "long", timeZone: "America/Toronto" })}</span></div></div><button type="button" class="wi-x" aria-label="${L2t("Fermer", "Close")}">×</button></header>
    <div class="mpop-haut">${carte}<div class="mpop-ch">
      <button type="button" data-mo="align" aria-pressed="${o === "align"}"><i>${ICO_ALIGN}</i>${L2t("Alignement", "Roster")}</button>
      <button type="button" data-mo="probs" aria-pressed="${o === "probs"}"><i>${ICO_PROBS}</i>Probs</button>${LB ? `
      <button type="button" data-mo="box" aria-pressed="${o === "box"}"><i>${ICO_BOX}</i>Box score</button>` : ""}</div></div>
    <div class="mpop-corps">${corps}</div></div>`;
}
const ICO_ALIGN = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="8" cy="8" r="3"/><circle cx="16" cy="8" r="3"/><path d="M3 19c0-3 2.5-5 5-5s5 2 5 5M11 19c0-3 2.5-5 5-5s5 2 5 5"/></svg>';
const ICO_PROBS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19L19 5"/><circle cx="7" cy="7" r="2.5"/><circle cx="17" cy="17" r="2.5"/></svg>';
// Le box score (Mitch, 26 nov. 2026 : « box score des matchs en direct ») : live.json (src/live.py detail_box et
// buts_match, aux 5 min ; le bouton LIVE relit aux 30 s) : le sommaire des buts par période, les totaux des deux équipes,
// chaque patineur et chaque gardien. Le bouton « Box score » apparaît dès que le match est commencé ; un match commencé
// s'ouvre directement dessus.
const ICO_BOX = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M9 9v11M15 9v11"/></svg>';
function boxScore(g, LB){
  const B = LB.box || {}, E = B.eq || {}, per = (n) => n > 3 ? (n === 4 ? L2t("Prol.", "OT") : L2t("Tirs de barrage", "Shootout")) : `${n}${n === 1 ? L2t("re", "st") : n === 2 ? L2t("e", "nd") : L2t("e", "rd")}`;
  const etat = FINIS.includes(LB.state) ? L2t("Final", "Final") + (LB.period > 3 ? ` (${per(LB.period)})` : "")
    : LB.intermission ? L2t(`Entracte après la ${per(LB.period)}`, `End of ${per(LB.period)}`) : `${per(LB.period)} · ${LB.clock || ""}`;
  const FORCE = { AN: L2t("AN", "PP"), DN: L2t("DN", "SH"), FD: L2t("FD", "EN") };
  const parP = {};
  (LB.buts || []).forEach(b => (parP[b[0]] = parP[b[0]] || []).push(b));
  const buts = Object.keys(parP).length ? Object.keys(parP).sort((a, b) => a - b).map(p_ => `<div class="bx-p"><h4>${per(+p_)}</h4>${parP[p_].map(b =>
    `<div class="bx-b" style="--c:${coul(b[2])}"><span class="bx-t">${echapper(b[1] || "")}</span><b>${echapper(b[2] || "")}</b><span class="bx-n"><b>${echapper(b[3] || "?")}</b>${b[4]?.length ? ` <small>(${b[4].map(echapper).join(", ")})</small>` : ` <small>(${L2t("sans aide", "unassisted")})</small>`}</span>${b[5] ? `<i>${FORCE[b[5]] || b[5]}</i>` : ""}<span class="bx-sc">${b[6] ?? ""}-${b[7] ?? ""}</span></div>`).join("")}</div>`).join("")
    : `<p class="sh-info">${L2t("Pas encore de but.", "No goals yet.")}</p>`;
  const lig = [[1, L2t("Tirs", "Shots")], [2, L2t("Mises en échec", "Hits")], [3, L2t("Tirs bloqués", "Blocked")], [4, L2t("Minutes de pénalité", "PIM")], [5, L2t("Buts en avantage numérique", "Power-play goals")]];
  const eqs = E.a && E.h ? `<div class="bx-eq"><div class="bx-eh"><b style="--c:${coul(E.a[0])}">${E.a[0]}</b><span></span><b style="--c:${coul(E.h[0])}">${E.h[0]}</b></div>${lig.map(([i, n]) => {
    const a = +E.a[i] || 0, h = +E.h[i] || 0, t = a + h || 1;
    return `<div class="bx-l"><b>${a}</b><span>${n}<i><em style="width:${(a / t * 100).toFixed(0)}%;background:${coul(E.a[0])}"></em><em style="width:${(h / t * 100).toFixed(0)}%;background:${coul(E.h[0])}"></em></i></span><b>${h}</b></div>`; }).join("")}</div>` : "";
  const pj = (k) => {
    const J = (B.j || {})[k] || [], G = (B.g || {})[k] || [], t = (E[k] || [])[0] || (k === "a" ? g.away : g.home);
    if (!J.length) return "";
    return `<h3 class="bx-h" style="--c:${coul(t)}">${nomEq(t)}</h3><div class="bx-tab"><table><thead><tr><th>${L2t("Joueur", "Player")}</th><th>B</th><th>A</th><th>+/-</th><th>${L2t("T", "S")}</th><th>${L2t("MÉ", "H")}</th><th>${L2t("TB", "BS")}</th><th>${L2t("PUN", "PIM")}</th><th>${L2t("TG", "TOI")}</th></tr></thead><tbody>${J.map(r =>
      `<tr${r[3] + r[4] ? ' class="bx-pt"' : ""}><td><a href="#" data-pid="${+r[0]}">${echapper(r[1])}</a> <small>${echapper(r[2] || "")}</small></td><td>${r[3]}</td><td>${r[4]}</td><td>${r[5] > 0 ? "+" + r[5] : r[5]}</td><td>${r[6]}</td><td>${r[7]}</td><td>${r[8]}</td><td>${r[9]}</td><td>${echapper(r[10] || "")}</td></tr>`).join("")}</tbody></table></div>${G.length ? `<div class="bx-tab"><table><thead><tr><th>${L2t("Gardien", "Goalie")}</th><th>${L2t("Arrêts", "Saves")}</th><th>%</th><th>${L2t("BA", "GA")}</th><th>${L2t("TG", "TOI")}</th></tr></thead><tbody>${G.map(r =>
      `<tr><td><a href="#" data-pid="${+r[0]}">${echapper(r[1])}</a></td><td>${echapper(r[2] || "")}</td><td>${r[3] != null ? (+r[3]).toFixed(3).replace(/^0/, "") : "–"}</td><td>${r[4]}</td><td>${echapper(r[5] || "")}</td></tr>`).join("")}</tbody></table></div>` : ""}`;
  };
  return `<div class="bx"><div class="bx-sco"><b style="--c:${coul(g.away)}">${g.away} ${LB.as ?? 0}</b><span>${etat}</span><b style="--c:${coul(g.home)}">${LB.hs ?? 0} ${g.home}</b></div>
    <h3 class="bx-h">${L2t("Les buts", "Scoring")}</h3>${buts}${eqs}${pj("a")}${pj("h")}
    <p class="aide">${L2t("Mis à jour aux 5 minutes pendant le match (aux 30 secondes avec le bouton LIVE allumé).", "Updated every 5 minutes during the game (every 30 seconds with the LIVE button on).")}</p></div>`;
}
// Un joueur du box score : sa fiche (le popup du match se ferme, comme partout ailleurs)
document.addEventListener("click", (e) => {
  const a = e.target.closest?.(".bx a[data-pid]");
  if (!a) return;
  e.preventDefault();
  const m = $("#wi-modal"); if (m){ m.hidden = true; m.innerHTML = ""; }
  ouvrirJoueur(a.dataset.pid);
});
function ouvrirMatch(id, o){
  const lb_ = LIVE?.games?.[id] || LIVE?.games?.[String(id)];
  MPOP = { g: id, o: o || (lb_?.box ? "box" : null) || MPOP?.o || "probs" };
  const m = $("#wi-modal");
  m.innerHTML = popMatchHTML();
  m.hidden = false;
}
// Les données changent (live, cote tapée) : le popup ouvert suit, sauf si on est en train d'écrire dedans
function majPopMatch(){
  const m = $("#wi-modal");
  if (!MPOP || !m || m.hidden || !m.querySelector(".mpop")) return;
  if (m.contains(document.activeElement) && document.activeElement.tagName === "INPUT") return;
  const y = m.querySelector(".mpop")?.scrollTop || 0;
  m.innerHTML = popMatchHTML();
  m.querySelector(".mpop") && (m.querySelector(".mpop").scrollTop = y);
}
document.addEventListener("click", (e) => {
  const c = e.target.closest?.("#matchs .mc[data-g]");
  if (c){ ouvrirMatch(c.dataset.g); return; }
  const b = e.target.closest?.(".mpop [data-mo]");
  if (b && MPOP){ MPOP.o = b.dataset.mo; const m = $("#wi-modal"); m.innerHTML = popMatchHTML(); return; }
  if (e.target === $("#wi-modal") || e.target.closest?.(".mpop .wi-x")) MPOP = null;
});

// ---- Suivi ---------------------------------------------------------------------
function blocStats(v){
  const m = S.smarche;
  const st = D.stats;
  return (st.joueurs?.[m] || st.matchs?.[m] || {})[v] || { n: 0 };
}

// Marché du Suivi -> catégorie de l'algo
const CAT_DU_MARCHE = { tirs1: "tirs1", tirs: "tirs2", tirs3: "tirs3", tirs4: "tirs4", buts: "but", buts2: "but2", buts3: "but3",
                        passes: "passe", passes2: "passe2", pts1: "pts1", pts2: "pts2",
                        victoire: "vic", total55: "tot", total65: "tot" };
const NOMS_CAT = { tirs1: "Tirs 1+", tirs2: "Tirs 2+", tirs3: "Tirs 3+", tirs4: "Tirs 4+", but: "But", but2: "2+ buts", but3: "3+ buts",
                   passe: "Passe", passe2: "2+ passes", pts1: "1+ point", pts2: "2+ points",
                   vic: "Victoire", tot: "Totaux 5.5 / 6.5" };
function suivi(){
  const st = D.stats || {};
  const m = S.smarche, cat = CAT_DU_MARCHE[m];
  const P = D.principales || D.labo?.principales || {};
  const bloc = (id) => (st.joueurs?.[m] || st.matchs?.[m] || {})[id] || { n: 0 };
  // Toutes les versions qui ont des résultats dans CE marché, meilleure note d'abord
  const ids = [...new Set([...Object.keys(st.joueurs?.[m] || {}), ...Object.keys(st.matchs?.[m] || {})])].filter(id => bloc(id).n);
  ids.sort((a, b) => (b === P[cat]) - (a === P[cat]) || bloc(b).note - bloc(a).note);
  const desc = (id) => (D.versions.find(x => x.id === id) || {}).desc || "";
  const rap = (D.labo?.recalcul?.rapports || []).find(r => r.cat === cat);
  const entete = `<div class="card main">
      <h2>${NOMS_CAT[cat]}</h2>
      <p class="aide" style="margin:-6px 0 0">Recette en service : <b>${P[cat] || "v1"}</b>${rap ? ` · dernier recalcul (${D.labo.recalcul.date}) : ${rap.msg}` : ""}
        ${D.labo?.prochain_recalcul ? ` · prochain recalcul le ${D.labo.prochain_recalcul}` : ""}</p>
      <p class="aide" style="margin:0">Chaque catégorie a sa propre recette, notée seulement sur son marché. Une recette scannée est notée à partir de sa création (avant, elle a tout vu).</p>
      <p class="aide" style="margin:0">Profit simulé : 1 $ parié chaque fois que la version voyait au moins 5 % de valeur contre la cote US archivée. C'est bruyant : 100 paris, c'est ± 10 $ juste par chance. Le juge hebdo choisit sur le profit quand il y a au moins 80 paris (sans accepter des % plus de 0.5 % moins bons), sinon sur la qualité des %.</p>
    </div>`;
  const cartes = ids.map(id => {
    const s = bloc(id);
    const calib = s.calib.map(c => `<div class="cb">
        <span>${c.tranche} %</span>
        <span class="bar"><span class="r" style="width:${pct(c.reel)}%"></span><span class="p" style="left:${pct(c.predit)}%"></span></span>
        <span style="text-align:right">${pct(c.reel)} % <span style="color:var(--muted)">(${c.n})</span></span>
      </div>`).join("");
    const joueur = !!st.joueurs?.[m];
    const soirs = (s.soirs || []).slice().reverse().slice(0, 10).map(x =>
      `<tr><td>${x.date}</td><td>${x.hits}/${x.n}</td><td>${x.attendu.toFixed(1)}</td></tr>`).join("");
    const enService = id === P[cat];
    return `<div class="card ${enService ? "main" : ""}">
      <h2>${id}${enService ? ' <span class="lbl" style="color:var(--goal)">en service</span>' : ""}</h2>
      <p class="lbl" style="margin:-8px 0 0;text-transform:none;letter-spacing:0;font-weight:500">${desc(id)}</p>
      <div class="kv">
        <div><span class="lbl">Note</span><div class="note">${s.note.toFixed(1)}<small>/100</small></div></div>
        <div><span class="lbl">Bon côté</span><b>${pct(s.precision)} %</b></div>
        <div><span class="lbl">Prédictions</span><b>${s.n}</b></div>
      </div>
      <div class="mini"><span>Brier <b>${s.brier.toFixed(4)}</b></span><span>${s.mae_total != null ? `Erreur sur le total <b>${s.mae_total.toFixed(2)} buts</b>` : `Réel moyen <b>${pct(s.base)} %</b>`}</span></div>
      ${s.paris ? `<div class="mini"><span>Profit simulé <b class="${s.profit >= 0 ? "pos" : "neg"}">${s.profit >= 0 ? "+" : "−"}${Math.abs(s.profit).toFixed(2)} $</b></span><span>${s.paris} paris de 1 $ · ROI ${s.roi >= 0 ? "+" : ""}${(s.roi * 100).toFixed(1)} %</span></div>` : ""}
      <div class="calib"><span class="lbl">Calibration · prédit vs réel</span>${calib}
        <div class="legende"><span><i style="background:var(--ice)"></i>Réel</span><span><i style="background:var(--goal)"></i>Prédit</span><span>(n) = ${joueur ? "joueurs" : "matchs"}</span></div>
      </div>
      ${soirs ? `<details><summary class="lbl">${joueur ? "Top 10 par soir" : "Par soir"}</summary><div class="tbl"><table><thead><tr><th>Soir</th><th>Réussis</th><th>Attendus</th></tr></thead><tbody>${soirs}</tbody></table></div></details>` : ""}
    </div>`;
  }).join("") || `<div class="card"><div class="vide">Pas encore de résultats pour ${NOMS_CAT[cat]}.</div></div>`;
  $("#cards").innerHTML = recettes() + entete + cartes + (D.cotes_quota ? `<div class="quota">Cotes US : ${D.cotes_quota.source === "SportsGameOdds" ? `SportsGameOdds, ${D.cotes_quota.utilises ?? 0} matchs lus` : `${D.cotes_quota.restants ?? "?"} crédits restants ce mois-ci`}${D.cotes_quota.erreur ? ` · dernière erreur : ${D.cotes_quota.erreur}` : ""}</div>` : "");
}

// Vue d'ensemble : la recette en service de chaque catégorie et le dernier recalcul
function recettes(){
  const P = D.principales || D.labo?.principales;
  if (!P) return "";
  const raps = Object.fromEntries((D.labo?.recalcul?.rapports || []).map(r => [r.cat, r]));
  const lignes = Object.keys(NOMS_CAT).map(cat => {
    const r = raps[cat];
    return `<tr><td>${NOMS_CAT[cat]}</td><td><b>${P[cat] || "v1"}</b></td><td class="${(r?.gain_honnete ?? 0) > 0 ? "ok" : ""}">${r?.gain_honnete != null ? sg(r.gain_honnete) : "–"}</td></tr>`;
  }).join("");
  return `<div class="card"><h2>Recettes en service</h2>
    <div class="tbl"><table class="classement"><thead><tr><th>Catégorie</th><th>Version</th><th>Dernier scan*</th></tr></thead><tbody>${lignes}</tbody></table></div>
    <p class="aide" style="margin:0">* Meilleure recette trouvée au dernier recalcul, mesurée sur des soirs jamais vus pendant le scan. Elle remplace la version en service seulement si c'est positif.</p></div>`;
}


// Machine learning : données utilisées et dernier juge (soirs jamais vus vs recette en service)
function mlHTML(ml){
  if (!ml) return "";
  const pr = (b) => b && b.paris ? `${b.profit >= 0 ? "+" : "−"}${Math.abs(b.profit).toFixed(1)} $ (${b.paris})` : "–";
  const raps = Object.entries(ml.rapports || {}).map(([cat, r]) =>
    (r.pos ?? 99) < 20
      ? `<tr><td>${NOMS_CAT[cat] || cat}</td><td>trop rare pour juger (${r.pos} réussis)</td><td>${r.n}</td><td>${r.champion}</td></tr>`
      : `<tr><td>${NOMS_CAT[cat] || cat}</td><td class="${(r.gain ?? 0) > 0 ? "ok" : "ko"}">${sg(r.gain)}${r.profit?.paris ? `<br><span class="aide">profit ${pr(r.profit)} vs ${pr(r.profit_service)}</span>` : ""}</td><td>${r.n}</td><td>${r.champion}</td></tr>`).join("");
  const mix = Object.entries(ml.mix || {}).map(([cat, r]) =>
    `<tr><td>${NOMS_CAT[cat] || cat}</td><td class="${(r.gain ?? 0) > 0 ? "ok" : "ko"}">${sg(r.gain)}</td><td>${pr(r.profit)} vs ${pr(r.profit_service)}</td><td>${r.coef ? `cote ${r.coef.cote} · recette ${r.coef.recette} · ML ${r.coef.ml}` : ""}</td></tr>`).join("");
  const mixHTML = mix ? `<div><span class="lbl">Mélange cote + recette + ML</span>
    <p class="aide">Part de la cote du marché et ajoute ce que nos modèles savent de plus. Poids : si « cote » ≈ 1 et les autres ≈ 0, la cote a raison et nos modèles n'ajoutent rien ; un poids positif sur recette ou ML veut dire qu'ils voient des choses que la cote ne voit pas.</p>
    <div class="tbl"><table class="classement"><thead><tr><th>Catégorie</th><th>vs service</th><th>Profit simulé (paris)</th><th>Poids</th></tr></thead><tbody>${mix}</tbody></table></div></div>` : "";
  return mixHTML + `<div><span class="lbl">Machine learning</span>
    <p class="aide">Stats avancées (xGoals, tirs dangereux, etc.) : données de <a href="https://moneypuck.com" target="_blank" rel="noopener">MoneyPuck.com</a>${ml.mp ? ` · ${Object.entries(ml.mp).map(([s, m]) => `${s.slice(0, 4)}-${s.slice(6)} : ${m}`).join(" · ")}` : ""}.</p>
    <p class="aide">${(ml.n_lignes || 0).toLocaleString(LANG)} lignes joueur-match et ${(ml.n_matchs || 0).toLocaleString(LANG)} matchs (saison + saisons passées récoltées)${ml.msg ? ` · ${ml.msg}` : ""}. Le modèle prend une catégorie seulement s'il bat la recette en service sur des soirs qu'il n'a jamais vus.</p>
    ${raps ? `<div class="tbl"><table class="classement"><thead><tr><th>Catégorie</th><th>ML vs service</th><th>Prédictions</th><th>En service</th></tr></thead><tbody>${raps}</tbody></table></div>` : ""}</div>
    ${ratiosHTML(ml.ratios, ml.ratios_encours)}`;
}

// Chercheur de ratios : toutes les paires de données (a÷b, a×b, a−b) + recombinaisons
function ratiosHTML(r, enc){
  const encours = enc ? `<p class="aide">Nouvelle recherche en cours depuis le ${enc.debut} : ${(enc.testees || 0).toLocaleString(LANG)} expressions testées jusqu'ici, continue au prochain calcul.</p>` : "";
  if (!r) return `<div><span class="lbl">Chercheur de ratios</span>${encours || `<p class="aide">Pas encore lancé : il part quand il y a assez de soirs dans la saison.</p>`}</div>`;
  const lignes = Object.entries(r.cibles || {}).map(([c, x]) => {
    const nom = x.nom || NOMS_CAT[c] || c;
    const top = (x.top || []).slice(0, 3).map(([n, s]) => `${n} <span class="aide">${(s * 100).toFixed(2)} %</span>`).join("<br>")
      + ((x.choisies || []).length ? `<br><span class="aide">Gardées dans le modèle :</span> ${x.choisies.join(" · ")}` : "");
    const verdict = x.gain_vs_ml == null ? "–"
      : x.utile ? `<span class="ok">utilisés (${sg(x.gain_vs_ml)})</span>`
      : (x.pos_va ?? 99) < 20 ? "trop rare pour juger" : `<span class="ko">pas utilisés (${sg(x.gain_vs_ml)})</span>`;
    return `<tr><td>${nom}</td><td style="text-align:left">${top}</td><td>${verdict}</td></tr>`;
  }).join("");
  return `<div><span class="lbl">Chercheur de ratios</span>
    <p class="aide">${(r.testees || 0).toLocaleString(LANG)} expressions testées le ${r.date}${r.secondes != null ? ` en ${Math.round(r.secondes / 60)} min` : ""}${r.calculs > 1 ? ` sur ${r.calculs} calculs` : ""}. Le % = part de l'erreur restante du modèle que l'expression explique. Ajoutées une à une seulement si elles aident, puis gardées seulement si le modèle fait mieux avec, sur les soirs depuis le ${r.coupe} qu'il n'a jamais vus.</p>
    ${encours}
    <div class="tbl"><table class="classement"><thead><tr><th>Catégorie</th><th>Meilleures expressions trouvées</th><th>Verdict</th></tr></thead><tbody>${lignes}</tbody></table></div></div>`;
}

// Labo : la sim du registre (paramètres trouvés, carte de la sim, joueurs les plus marqués)
const REG_T = { dom: "Lieu (domicile / étranger)", b2b: "Back-to-back", phys: "Équipes physiques",
  pp: "Avantage numérique", fin: "Finition", pas: "Passeur", disp: "Tout-ou-rien" };
function registreHTML(R, actifs){
  if (!R || !R.params) return `<div><span class="lbl">Registre des joueurs</span><p class="aide">La première sim roule au prochain calcul (3 saisons + cette saison).</p></div>`;
  const P = R.params;
  const gmax = Math.max(1e-6, ...Object.values(P).map(p => Math.abs(p.gain || 0)));
  const lignes = Object.entries(P).map(([t, p]) => {
    const w = Math.round(Math.abs(p.gain || 0) / gmax * 100);
    // Carte de la sim : chaque case = une combinaison mémoire × force de rappel ; vert = aide
    const g = p.grille || [];
    const hls = [...new Set(g.map(x => x[0]))], ks = [...new Set(g.map(x => x[1]))];
    const gm = Math.max(1e-6, ...g.map(x => Math.abs(x[2])));
    const cases = hls.map(hl => `<span style="background:none;justify-content:flex-start">${hl ? hl + " m." : "carrière"}</span>` + ks.map(k => {
      const x = g.find(y => y[0] === hl && y[1] === k); if (!x) return "<span></span>";
      const o = Math.min(1, Math.abs(x[2]) / gm);
      const choisi = (p.hl || 0) === hl && p.k === k;
      return `<span title="mémoire ${hl || "carrière"} · k ${k} · ${(x[2] * 100).toFixed(3)} %" style="background:color-mix(in srgb, ${x[2] > 0 ? "var(--good)" : "var(--bad)"} ${Math.round(15 + 85 * o)}%, transparent);${choisi ? "box-shadow:inset 0 0 0 2px var(--ink)" : ""}">${choisi ? "✓" : ""}</span>`;
    }).join("")).join("");
    return `<div style="margin-top:10px">
      <div class="rg-l lab"><span class="rg-n"><b style="color:var(--ink)">${REG_T[t] || t}</b></span>
        <span class="rg-t zero"><i class="rg-f ${p.actif ? "up" : "dn"}" style="left:0;width:${w}%"></i></span>
        <span class="rg-v">${p.gain != null ? `${p.gain >= 0 ? "+" : ""}${(p.gain * 100).toFixed(2)} %` : "–"}<small>${p.actif ? "active" : "fermée"}</small></span></div>
      <p class="aide" style="margin:2px 0 0">${p.actif ? `Mémoire : ${p.hl ? `les ${p.hl} derniers matchs du joueur` : "toute sa carrière dans nos données"} · rappel vers la ligue k = ${p.k}` : "N'aide pas à prédire : ratio 1.00 pour tout le monde."} · ${(p.n || 0).toLocaleString(LANG)} matchs testés</p>
      ${g.length ? `<details><summary class="aide">Carte de la sim (vert = aide, rouge = nuit, ✓ = choisi)</summary><div class="rg-grid" style="grid-template-columns:62px repeat(${ks.length},1fr)"><span style="background:none"></span>${ks.map(k => `<span style="background:none">k ${k}</span>`).join("")}${cases}</div></details>` : ""}
    </div>`;
  }).join("");
  const raps = R.rapports || {};
  const ordreCat = Object.keys(NOMS_CAT);
  const act = Object.entries(raps).sort((a, b) => ordreCat.indexOf(a[0]) - ordreCat.indexOf(b[0])).map(([cat, r]) => `<tr><td>${NOMS_CAT[cat] || cat}</td><td class="${(r.gain ?? 0) > 0 ? "ok" : "ko"}">${sg(r.gain)}</td><td>${r.profit?.paris ? `${r.profit.profit >= 0 ? "+" : "−"}${Math.abs(r.profit.profit).toFixed(1)} $ vs ${r.profit_service.profit >= 0 ? "+" : "−"}${Math.abs(r.profit_service.profit).toFixed(1)} $` : "–"}</td><td>${(actifs || {})[cat] ? '<b class="pos">actif</b>' : "non"}</td></tr>`).join("");
  const top = R.top || {};
  const tops = ["fin", "disp", "dom", "phys", "b2b", "ppf"].filter(k => top[k] && (top[k].haut.length || top[k].bas.length)).map(k =>
    `<details><summary class="aide">${REG_NOMS[k]} : les plus marqués</summary><div class="rg">
      ${top[k].haut.map(([n, r, c, nm]) => barreReg(`${n} <small>(${nm} m.)</small>`, r, r, c, false, k === "disp" ? 1 : 0.4)).join("")}
      ${top[k].bas.map(([n, r, c, nm]) => barreReg(`${n} <small>(${nm} m.)</small>`, r, r, c, false, k === "disp" ? 1 : 0.4)).join("")}</div></details>`).join("");
  return `<div><span class="lbl">Registre des joueurs</span>
    <p class="aide">${(R.n_joueurs || 0).toLocaleString(LANG)} joueurs · ${(R.n_matchs || 0).toLocaleString(LANG)} matchs (3 saisons + cette saison) · sim du ${R.recherche || "–"} (refaite aux 4 semaines), nouveaux matchs ajoutés le ${R.maj || "–"}. Barre = combien la tendance améliore la prédiction des matchs suivants.</p>
    ${lignes}
    ${act ? `<div class="tbl" style="margin-top:10px"><table class="classement"><thead><tr><th>Catégorie</th><th>Registre vs recette seule</th><th>Profit simulé</th><th>Dans le combo</th></tr></thead><tbody>${act}</tbody></table></div><p class="aide">Jugé chaque semaine sur les soirs depuis le ${R.coupe} (jamais vus par la sim).</p>` : ""}
    ${tops}</div>`;
}

// ---- Labo : patterns + journal du recalcul hebdo ----------------------------------
const sg = (x, d = 2) => x == null ? "–" : `${x >= 0 ? "+" : ""}${(x * 100).toFixed(d)} %`;
function labo(){
  const L = D.labo;
  if (!L){ $("#labo").hidden = true; return; }
  const pats = (L.patterns || []).map(p => `<div class="pat">
      <span><b>${NOM_MARCHE[p.marche] || p.marche}</b> · ${p.segment}</span>
      <span class="lv ${p.sens === "surestimé" ? "ko" : "ok"}">${p.sens}</span>
      <small>Prédit ${pct(p.predit)} %, réel ${pct(p.reel)} % sur ${p.n} · ${Math.abs(p.z).toFixed(1)} écarts-types (trop gros pour être de la chance)</small>
    </div>`).join("") || `<p style="color:var(--muted);font-size:13px;margin:0">Aucun biais significatif détecté pour l'instant.</p>`;
  const journal = (L.journal || []).slice(0, 12).map(j => `<li><b>${j.date}</b> · ${j.msg}</li>`).join("") || `<li style="color:var(--muted)">Rien encore.</li>`;
  const dn = L.donnees || {};
  $("#labo").innerHTML = `
    <h2>Labo <span>recalcul hebdo</span></h2>
    <p style="margin:-6px 0 0;font-size:13px;color:var(--muted)">Données de la saison : ${dn.joueurs ?? 0} prédictions de joueurs et ${dn.matchs ?? 0} matchs gradés.
      Chaque semaine, chaque catégorie est rescannée avec toute la saison${L.dernier_recalcul ? ` (dernier : ${L.dernier_recalcul}, prochain : ${L.prochain_recalcul})` : ""}.</p>
    ${registreHTML(D.registre, L.registre_actif || D.registre_actif)}
    ${mlHTML(L.ml)}
    <div><span class="lbl">Patterns détectés · tirs 2+</span>${pats}</div>
    <div><span class="lbl">Journal</span><ul>${journal}</ul></div>`;
}


// Victoire en 60 min (pari « 3 issues », prolongation exclue) : mêmes deux Poisson
// que le modèle, sans donner l'égalité à personne. Exact pour toutes les versions.
function regl(lamH, lamA){
  const pmf = (l) => { const o = [Math.exp(-l)]; for (let n = 1; n <= 15; n++) o.push(o[n - 1] * l / n); return o; };
  const h = pmf(lamH), a = pmf(lamA);
  let wh = 0, eg = 0;
  for (let i = 0; i <= 15; i++) for (let j = 0; j <= 15; j++){
    if (i > j) wh += h[i] * a[j]; else if (i === j) eg += h[i] * a[j];
  }
  return { h: wh, x: eg, a: 1 - wh - eg };
}

// ---- Mes bets ------------------------------------------------------------------
// Gardés dans le navigateur de CET appareil (localStorage). Un bet réglé (match
// fini) fige son résultat : il n'a plus besoin des archives du serveur.
const CLE_BETS = "bets:v1";
let OFFRES = {}, nOffre = 0, ARCH = {}, offreCourante = null, typeBet = "test", filtreBets = "tous", aSupprimer = null;

function lireBets(){ try { return JSON.parse(store.get(CLE_BETS) || "[]"); } catch (e) { return []; } }
function ecrireBets(liste){ store.set(CLE_BETS, JSON.stringify(liste)); }
// Un bet supprimé reste dans la liste marqué « supprime » : sinon l'autre appareil
// (ou GitHub) le ferait réapparaître à la prochaine synchro.
const actifs = (liste) => liste.filter(b => !b.supprime);

// ---- Sauvegarde GitHub : data/bets.json dans le repo -----------------------------
// La page lit et écrit le fichier avec l'API GitHub, avec une clé limitée à ce repo
// (gardée seulement sur l'appareil). Chaque sauvegarde = un commit : historique complet.
const GH = {
  owner: location.hostname.endsWith(".github.io") ? location.hostname.split(".")[0] : "MitchBurns72",
  repo: location.pathname.split("/").filter(Boolean)[0] || "Tirs-nhl",
  chemin: "data/bets.json",
};
let ghEtat = { texte: "", ok: false }, synchroEnCours = null, minuterieSync = null;
const ghCle = () => store.get("gh:cle");
const b64enc = (t) => btoa(unescape(encodeURIComponent(t)));
const b64dec = (t) => decodeURIComponent(escape(atob(t.replace(/\n/g, ""))));
const ghEntetes = () => ({ Authorization: `Bearer ${ghCle()}`, Accept: "application/vnd.github+json" });
const ghUrl = () => `https://api.github.com/repos/${GH.owner}/${GH.repo}/contents/${GH.chemin}`;

async function ghLire(){
  const r = await fetch(`${ghUrl()}?ref=main&t=${Date.now()}`, { headers: ghEntetes(), cache: "no-store" });
  if (r.status === 404) return { liste: [], sha: null };
  if (r.status === 401) throw new Error("clé refusée ou expirée");
  if (!r.ok) throw new Error(`GitHub a répondu ${r.status}`);
  const j = await r.json();
  return { liste: JSON.parse(b64dec(j.content) || "[]"), sha: j.sha };
}
async function ghEcrire(liste, sha){
  const corps = { message: `Bets ${new Date().toISOString().slice(0, 16)}`, branch: "main",
                  content: b64enc(JSON.stringify(liste, null, 1)) };
  if (sha) corps.sha = sha;
  const r = await fetch(ghUrl(), { method: "PUT", headers: ghEntetes(), body: JSON.stringify(corps) });
  if (r.status === 409 || r.status === 422) return false;   // quelqu'un a écrit entre-temps : on relit
  if (r.status === 403 || r.status === 404) throw new Error("la clé n'a pas le droit d'écrire (permission Contents : Read and write)");
  if (!r.ok) throw new Error(`GitHub a répondu ${r.status}`);
  return true;
}
// Fusion par id : la version modifiée le plus récemment gagne
function fusion(a, b){
  const m = new Map();
  for (const x of [...a, ...b]){
    const y = m.get(x.id);
    const t = (z) => z.maj || z.cree || "";
    if (!y || t(x) > t(y) || (t(x) === t(y) && x.final && !y.final)) m.set(x.id, x);
  }
  return [...m.values()].sort((x, y) => (x.cree || "").localeCompare(y.cree || ""));
}
const empreinte = (l) => JSON.stringify(l.slice().sort((x, y) => x.id.localeCompare(y.id)));

function planifierSynchro(){
  if (!ghCle()) return;
  clearTimeout(minuterieSync);
  minuterieSync = setTimeout(synchroniser, 1500);
}
async function synchroniser(){
  if (!ghCle()) { afficherGh(); return; }
  if (synchroEnCours) return synchroEnCours;
  synchroEnCours = (async () => {
    try {
      let fini = false;
      for (let essai = 0; essai < 3 && !fini; essai++){
        const { liste: distants, sha } = await ghLire();
        const fus = fusion(lireBets(), distants);
        ecrireBets(fus);
        fini = empreinte(fus) === empreinte(distants) || await ghEcrire(fus, sha);
      }
      ghEtat = fini
        ? { ok: true, texte: `Active · ${actifs(lireBets()).length} bet${actifs(lireBets()).length > 1 ? "s" : ""} sauvegardé${actifs(lireBets()).length > 1 ? "s" : ""} dans le repo · synchro à ${new Date().toLocaleTimeString(LANG, { hour: "2-digit", minute: "2-digit" })}` }
        : { ok: false, texte: "Conflit répété avec GitHub, réessaie dans une minute." };
    } catch (e) {
      ghEtat = { ok: false, texte: `Erreur : ${e.message}. Tes bets restent sur cet appareil en attendant.` };
    }
    synchroEnCours = null;
    afficherGh();
    bets(true);
  })();
  return synchroEnCours;
}
function afficherGh(){
  const actif = !!ghCle();
  $("#gh-form").hidden = actif;
  $("#gh-sync").hidden = !actif; $("#gh-oublier").hidden = !actif;
  $("#gh-etat").className = actif && ghEtat.ok ? "pos" : actif ? "neg" : "";
  $("#gh-etat").textContent = actif
    ? (ghEtat.texte || "Synchro en cours…")
    : "Pas active : tes bets sont seulement sur cet appareil. Colle ta clé GitHub pour les sauvegarder dans le repo et les voir sur tous tes appareils.";
}

// Enregistre ce qu'il faut pour créer un bet et retourne le bouton qui l'ouvre
function offre(o, texte){
  // Identifiant stable : la liste se redessine aux 30 s en live sans empiler les offres
  const id = [o.type, o.gameId, o.pid ?? o.k, o.marche ?? ""].join("-");
  OFFRES[id] = o;
  return `<button class="addbet" data-offre="${id}" aria-label="Ajouter un bet : ${o.label}">${texte}</button>`;
}

async function chargerArchives(){
  // Soirs passés qui ont des bets pas encore réglés
  const dates = [...new Set(actifs(lireBets()).filter(b => !b.final && b.date !== D.date).map(b => b.date))];
  await Promise.all(dates.filter(d => !ARCH[d]?.complet).map(async d => {
    try {
      const r = await fetch(`${PUBLIC ? "/" : ""}live/${d}.json?v=${Date.now()}`);
      if (r.ok) ARCH[d] = await r.json();
    } catch (e) {}
  }));
}

function soir(date){
  return { ...(ARCH[date]?.games || {}), ...(date === D.date ? (LIVE?.games || {}) : {}) };
}

// Statut d'un bet : etat = avenir | cours | gagne | perdu | annule
// Un bet sur un marché que cette version de la page ne connaît pas encore ne doit JAMAIS
// bloquer les autres (c'est ce qui a gelé tes bets du 24 octobre).
function statutBet(b){
  try { return statutBet0(b); }
  catch (e) { return { etat: "avenir", texte: "Marché pas encore reconnu par la page" }; }
}
function statutBet0(b){
  if (b.final) return b.final;
  // Marché que la page ne peut pas suivre (ex. buts d'une seule période) : réglé à la main
  if (b.type === "manuel") return { etat: "avenir", texte: "Suivi à la main : touche Gagné ou Perdu quand c'est fini", manuel: true };
  // Combo (plusieurs choix) : chaque choix est suivi comme un bet normal ; un seul perdu = perdu
  if (b.type === "combo"){
    const sts = (b.jambes || []).map(j => statutBet0({ ...j, date: b.date, gameId: j.gameId || b.gameId }));
    const ok = sts.filter(s => s.etat === "gagne").length;
    const etat = sts.some(s => s.etat === "perdu") ? "perdu" : sts.length && ok === sts.length ? "gagne"
               : sts.some(s => s.etat === "cours" || s.etat === "gagne") ? "cours" : "avenir";
    const r = { etat, texte: `${ok}/${sts.length} réussis · ` + (b.jambes || []).map((j, i) => `${j.court || j.label || "?"} : ${sts[i].texte}`).join(" · ") };
    if (etat === "perdu" || etat === "gagne") r.fige = sts.every(s => s.fige) || etat === "perdu";
    return r;
  }
  const L = soir(b.date)[b.gameId];
  if (!L) return { etat: "avenir", texte: b.date < D.date ? "En attente du résultat" : "Pas commencé" };
  const fini = FINIS.includes(L.state);
  const quand = fini ? "final" : periode(L);
  let r;
  if (b.type === "joueur"){
    const val = valLive(L.joueurs?.[String(b.pid)], b.marche);
    const [un, plusieurs] = MOT[b.marche];
    if (val == null) r = fini ? { etat: "annule", texte: "N'a pas joué · remboursé" } : { etat: "cours", texte: `Pas encore dans l'alignement · ${quand}` };
    else if (val >= SEUIL[b.marche]) r = { etat: "gagne", texte: `${val} ${val > 1 ? plusieurs : un} · ${quand}` };
    else r = { etat: fini ? "perdu" : "cours", texte: `${val} ${val > 1 ? plusieurs : un} · ${quand}` };
  } else {
    const tot = L.hs + L.as, score = `${L.as} – ${L.hs} · ${quand}`;
    if (["h3", "a3", "x3"].includes(b.k)){
      // Égalité après 60 min = la partie va en prolongation (OT) ou en tirs de barrage (SO)
      const prol = L.periodType === "OT" || L.periodType === "SO";
      let etat;
      if (b.k === "x3") etat = prol ? "gagne" : fini ? "perdu" : "cours";
      else if (prol) etat = "perdu";
      else etat = fini ? ((b.k === "h3" ? L.hs > L.as : L.as > L.hs) ? "gagne" : "perdu") : "cours";
      r = { etat, texte: score + (prol ? " · égal après 60 min" : "") };
    } else if (b.k === "h" || b.k === "a"){
      const gagne = b.k === "h" ? L.hs > L.as : L.as > L.hs;
      r = { etat: fini ? (gagne ? "gagne" : "perdu") : "cours", texte: score };
    } else {
      const ligne = b.k.slice(1) === "55" ? 5.5 : 6.5, depasse = tot > ligne, plus = b.k[0] === "o";
      // Un plus est acquis dès que la ligne est dépassée ; un moins est perdu au même moment
      const etat = plus ? (depasse ? "gagne" : fini ? "perdu" : "cours") : (depasse ? "perdu" : fini ? "gagne" : "cours");
      r = { etat, texte: `${tot} buts · ${score}` };
    }
  }
  if (fini) r.fige = true;
  return r;
}

function gain(b, st){
  if (st.etat === "gagne") return b.mise * (b.cote - 1);
  if (st.etat === "perdu") return -b.mise;
  return 0;
}
const argent = (x) => `${x >= 0 ? "+" : "−"}${Math.abs(x).toFixed(2)} $`;

// Un bet importé d'une capture peut arriver sans le % de l'algo (p = null) :
// la page le complète elle-même avec SES prédictions du soir.
function completerP(b){
  if (b.p != null || b.date !== D.date || b.type === "manuel" || b.type === "combo") return false;
  const v = b.version || D.principale;
  if (b.type === "joueur"){
    const j = D.joueurs.find(x => x.pid === b.pid && x.gameId === b.gameId);
    const pr = j && pred(j, v, b.marche);
    if (!pr) return false;
    b.p = pr.p;
  } else {
    const g = D.games.find(x => x.gameId === b.gameId), pm = g?.preds?.[v];
    if (!pm) return false;
    const r = regl(pm.lam_home, pm.lam_away);
    const table = { h: pm.p_home, a: 1 - pm.p_home, o55: pm.p_over["5.5"], u55: 1 - pm.p_over["5.5"],
                    o65: pm.p_over["6.5"], u65: 1 - pm.p_over["6.5"], h3: r.h, a3: r.a, x3: r.x };
    if (table[b.k] == null) return false;
    b.p = table[b.k];
  }
  b.version = v;
  return true;
}

function bets(depuisSynchro){
  let liste = lireBets();
  // Figer les bets dont le match est fini
  let change = false;
  for (const b of actifs(liste)) if (completerP(b)){ b.maj = new Date().toISOString(); change = true; }
  for (const b of liste){
    if (!b.final){
      const st = statutBet(b);
      if (st.fige && !b.supprime){ b.final = { etat: st.etat, texte: st.texte }; b.maj = new Date().toISOString(); change = true; }
    }
  }
  if (change){ ecrireBets(liste); if (!depuisSynchro) planifierSynchro(); }

  const vus = actifs(liste).filter(b => filtreBets === "tous" || (filtreBets === "reel") === !!b.reel);
  const avecSt = vus.map(b => ({ b, st: statutBet(b) }));
  const regles = avecSt.filter(x => ["gagne", "perdu"].includes(x.st.etat) && x.b.final);
  const g = regles.filter(x => x.st.etat === "gagne").length;
  const misees = regles.reduce((t, x) => t + x.b.mise, 0);
  const profit = regles.reduce((t, x) => t + gain(x.b, x.st), 0);
  const avecP = regles.filter(x => x.b.p != null);
  const attendu = avecP.reduce((t, x) => t + x.b.p, 0);
  // Réussite NÉCESSAIRE pour finir à 0 : la moyenne des 1 ÷ cote. Pourquoi pas 1 ÷ (cote
  // moyenne) : avec un bet à 1.29 et un à 3.50, la cote moyenne (2.40) dit 42 %, alors
  // qu'il faut vraiment (77.5 % + 28.6 %) ÷ 2 = 53 %. Le 1 ÷ cote n'est pas une ligne droite.
  const necessaire = t => t.length ? t.reduce((a, x) => a + 1 / x.b.cote, 0) / t.length : null;
  const nec = necessaire(regles);
  const coteMoy = regles.length ? regles.reduce((a, x) => a + x.b.cote, 0) / regles.length : null;
  const ouverts = avecSt.filter(x => !x.b.final);
  const enJeu = ouverts.reduce((t, x) => t + x.b.mise, 0);

  // Par marché (réglés seulement)
  const parM = {};
  for (const x of regles){
    const nom = x.b.type === "joueur" ? NOM_MARCHE[x.b.marche]
      : x.b.type === "combo" ? "Combo même match"
      : x.b.type === "manuel" || !x.b.k ? "Autre (réglé à la main)"
      : ["h", "a"].includes(x.b.k) ? "Victoire (prol. incl.)"
      : ["h3", "a3", "x3"].includes(x.b.k) ? "Victoire 60 min"
      : `Total ${x.b.k[0] === "o" ? "plus" : "moins"} ${x.b.k.slice(1, 2)}.5`;
    const m = parM[nom] ||= { n: 0, g: 0, p: 0, profit: 0, mise: 0, nec: 0 };
    m.n++; m.g += x.st.etat === "gagne"; m.p += x.b.p ?? x.st.etat === "gagne"; m.profit += gain(x.b, x.st); m.mise += x.b.mise;
    m.nec += 1 / x.b.cote;
  }
  const lignesM = Object.entries(parM).sort((a, b) => b[1].n - a[1].n).map(([nom, m]) =>
    `<tr><td>${nom}</td><td>${m.n}</td><td class="${m.g / m.n >= m.nec / m.n ? "pos" : "neg"}">${pct(m.g / m.n)} %</td><td>${pct(m.nec / m.n)} %</td><td>${pct(m.p / m.n)} %</td><td class="${m.profit >= 0 ? "pos" : "neg"}">${argent(m.profit)}</td></tr>`).join("");

  // Tes choix classés par valeur (p × cote − 1) : est-ce que les bets où l'algo
  // voyait un edge sont vraiment ceux qui rapportent? C'est LE test de l'algo + de tes choix.
  const tranchesV = [["+10 % et plus", 0.10, 9], ["+5 à +10 %", 0.05, 0.10], ["0 à +5 %", 0, 0.05], ["Négative", -9, 0]];
  const lignesV = tranchesV.map(([nom, lo, hi]) => {
    const t = regles.filter(x => x.b.p != null && x.b.p * x.b.cote - 1 >= lo && x.b.p * x.b.cote - 1 < hi);
    if (!t.length) return "";
    const gg = t.filter(x => x.st.etat === "gagne").length, pr = t.reduce((a, x) => a + gain(x.b, x.st), 0);
    return `<tr><td>${nom}</td><td>${t.length}</td><td class="${gg / t.length >= necessaire(t) ? "pos" : "neg"}">${pct(gg / t.length)} %</td><td>${pct(necessaire(t))} %</td><td>${pct(t.reduce((a, x) => a + x.b.p, 0) / t.length)} %</td><td class="${pr >= 0 ? "pos" : "neg"}">${argent(pr)}</td></tr>`;
  }).join("");

  // ---- Plus de stats ----
  // Ordre chronologique des bets réglés (date du match, puis heure d'ajout)
  const chrono = regles.slice().sort((a, b) => (a.b.date + a.b.cree).localeCompare(b.b.date + b.b.cree));
  // Courbe du profit cumulé
  let cumul = 0;
  const points = [0, ...chrono.map(x => (cumul += gain(x.b, x.st)))];
  const courbe = (() => {
    if (points.length < 3) return "";
    const W = 320, H = 90, lo = Math.min(0, ...points), hi = Math.max(0, ...points), dy = hi - lo || 1;
    const X = i => (i / (points.length - 1) * W).toFixed(1), Y = v => (H - (v - lo) / dy * H).toFixed(1);
    const ligne = points.map((v, i) => `${X(i)},${Y(v)}`).join(" ");
    const fin = points[points.length - 1];
    return `<div class="courbe"><span class="lbl">Profit cumulé, bet par bet</span>
      <svg viewBox="0 -4 ${W} ${H + 8}" preserveAspectRatio="none" role="img" aria-label="Profit cumulé : ${argent(fin)}">
        <line x1="0" x2="${W}" y1="${Y(0)}" y2="${Y(0)}" class="zero"/>
        <polygon points="0,${Y(0)} ${ligne} ${W},${Y(0)}" class="aire ${fin >= 0 ? "pos" : "neg"}"/>
        <polyline points="${ligne}" class="trait ${fin >= 0 ? "pos" : "neg"}"/>
      </svg>
      <div class="mini"><span>Sommet : <b>${argent(Math.max(...points))}</b></span><span>Creux : <b>${argent(Math.min(...points))}</b></span><span>Maintenant : <b class="${fin >= 0 ? "pos" : "neg"}">${argent(fin)}</b></span></div></div>`;
  })();
  // Séquences
  let seqAct = 0, typeAct = null, meilleure = 0, pire = 0, run = 0, runT = null;
  for (const x of chrono){
    const w = x.st.etat === "gagne";
    if (w === runT) run++; else { run = 1; runT = w; }
    if (w) meilleure = Math.max(meilleure, run); else pire = Math.max(pire, run);
  }
  if (chrono.length){ seqAct = run; typeAct = runT; }
  const gros = chrono.reduce((best, x) => gain(x.b, x.st) > (best ? gain(best.b, best.st) : -1e9) ? x : best, null);
  const avecEdge = regles.filter(x => x.b.p != null);
  const edgeMoy = avecEdge.length ? avecEdge.reduce((a, x) => a + x.b.p * x.b.cote - 1, 0) / avecEdge.length : null;
  const avecUS = regles.filter(x => x.b.us > 1);
  const vsUS = avecUS.length ? avecUS.reduce((a, x) => a + x.b.cote / x.b.us - 1, 0) / avecUS.length : null;
  // Tableau générique : bets, réussite vs nécessaire, rendement
  const ligneGroupe = (nom, t) => {
    if (!t.length) return "";
    const gg = t.filter(x => x.st.etat === "gagne").length, mi = t.reduce((a, x) => a + x.b.mise, 0), pr = t.reduce((a, x) => a + gain(x.b, x.st), 0);
    return `<tr><td>${nom}</td><td>${t.length}</td><td class="${gg / t.length >= necessaire(t) ? "pos" : "neg"}">${pct(gg / t.length)} %</td><td>${pct(necessaire(t))} %</td><td class="${pr >= 0 ? "pos" : "neg"}">${mi ? (pr / mi * 100).toFixed(0) + " %" : "–"}</td><td class="${pr >= 0 ? "pos" : "neg"}">${argent(pr)}</td></tr>`;
  };
  const tete = (col) => `<thead><tr><th>${col}</th><th>Bets</th><th>Réussite</th><th>Faut</th><th>Rend.</th><th>Profit</th></tr></thead>`;
  const parCote = [["Moins de 1.50", 0, 1.5], ["1.50 à 1.99", 1.5, 2], ["2.00 à 2.99", 2, 3], ["3.00 et +", 3, 999]]
    .map(([nom, lo, hi]) => ligneGroupe(nom, regles.filter(x => x.b.cote >= lo && x.b.cote < hi))).join("");
  const versionsVues = [...new Set(regles.map(x => x.b.version || "?"))];
  const parVersion = versionsVues.length > 1 ? versionsVues.map(v => ligneGroupe(v, regles.filter(x => (x.b.version || "?") === v))).join("") : "";
  const testVsReel = filtreBets === "tous" && regles.some(x => x.b.reel) && regles.some(x => !x.b.reel)
    ? ligneGroupe("Vrais bets", regles.filter(x => x.b.reel)) + ligneGroupe("Tests", regles.filter(x => !x.b.reel)) : "";
  const plus = !regles.length ? "" : `
      ${courbe}
      <div class="kpis petits">
        <div><span class="lbl">Valeur moyenne</span><b class="${(edgeMoy ?? 0) >= 0 ? "pos" : "neg"}">${edgeMoy != null ? (edgeMoy >= 0 ? "+" : "") + pct(edgeMoy) + " %" : "–"}</b><small class="nec">selon l'algo, au moment du bet</small></div>
        <div><span class="lbl">Ta cote vs US</span><b class="${(vsUS ?? 0) >= 0 ? "pos" : "neg"}">${vsUS != null ? (vsUS >= 0 ? "+" : "") + (vsUS * 100).toFixed(1) + " %" : "–"}</b><small class="nec">${avecUS.length ? `sur ${avecUS.length} bets` : "nouveaux bets seulement"}</small></div>
        <div><span class="lbl">Séquence</span><b class="${typeAct ? "pos" : "neg"}">${seqAct ? (typeAct ? "G" : "P") + seqAct : "–"}</b><small class="nec">record : G${meilleure} · P${pire}</small></div>
      </div>
      ${gros && gain(gros.b, gros.st) > 0 ? `<p class="sh-info">Plus gros gain : <b>${argent(gain(gros.b, gros.st))}</b> avec ${gros.b.label} à ${gros.b.cote.toFixed(2)}.</p>` : ""}
      ${testVsReel ? `<div class="tbl"><span class="lbl">Vrais bets vs tests</span><table class="serre">${tete("Type")}<tbody>${testVsReel}</tbody></table></div>` : ""}
      <div class="tbl"><span class="lbl">Selon la cote</span><table class="serre">${tete("Cote")}<tbody>${parCote}</tbody></table></div>
      ${parVersion ? `<div class="tbl"><span class="lbl">Selon la version affichée quand t'as misé</span><table class="serre">${tete("Version")}<tbody>${parVersion}</tbody></table></div>` : ""}`;

  $("#bets-kpi").innerHTML = !vus.length
    ? `<h2>Mes bets</h2><p class="sh-info">Aucun bet ${filtreBets === "reel" ? "réel" : filtreBets === "test" ? "test" : ""} pour l'instant. Ajoute-en avec les boutons « + Bet » dans Joueurs et Matchs. Les tests servent à essayer l'algo sans argent : ils ont leurs propres stats.</p>`
    : `<h2>${filtreBets === "reel" ? "Vrais bets" : filtreBets === "test" ? "Bets tests" : "Tous mes bets"}</h2>
      <div class="kpis">
        <div><span class="lbl">Profit</span><b class="${profit >= 0 ? "pos" : "neg"}">${argent(profit)}</b></div>
        <div><span class="lbl">Rendement</span><b class="${profit >= 0 ? "pos" : "neg"}">${misees ? (profit / misees * 100).toFixed(1) + " %" : "–"}</b></div>
        <div><span class="lbl">Réussite</span><b class="${nec != null && g / regles.length >= nec ? "pos" : nec != null ? "neg" : ""}">${regles.length ? pct(g / regles.length) + " %" : "–"}</b><small class="nec">${nec != null ? `faut ${pct(nec)} %` : ""}</small></div>
      </div>
      <div class="mini">
        <span>Réglés : <b>${g}-${regles.length - g}</b></span>
        <span>Cote moyenne : <b>${coteMoy ? coteMoy.toFixed(2) : "–"}</b> · réussite nécessaire pour finir à 0 : <b>${nec != null ? pct(nec) + " %" : "–"}</b></span>
        <span>Misé : <b>${misees.toFixed(2)} $</b></span>
        <span>L'algo prévoyait : <b>${avecP.length ? pct(attendu / avecP.length) + " %" : "–"}</b> de réussite</span>
        <span>En cours : <b>${ouverts.length}</b> (${enJeu.toFixed(2)} $)</span>
      </div>
      ${lignesM ? `<div class="tbl"><table class="serre"><thead><tr><th>Marché</th><th>Bets</th><th>Réussite</th><th>Faut</th><th>Prévu</th><th>Profit</th></tr></thead><tbody>${lignesM}</tbody></table></div>` : ""}
      ${lignesV ? `<div class="tbl"><span class="lbl">Selon la valeur vue par l'algo au moment du bet</span><table class="serre"><thead><tr><th>Valeur</th><th>Bets</th><th>Réussite</th><th>Faut</th><th>Prévu</th><th>Profit</th></tr></thead><tbody>${lignesV}</tbody></table></div>` : ""}
      ${plus}`;

  const cls = { gagne: "st-ok", perdu: "st-ko", cours: "st-cours", avenir: "", annule: "" };
  const lv = { gagne: "ok", perdu: "ko", cours: "cours", avenir: "", annule: "" };
  const mot = { gagne: "Gagné", perdu: "Perdu", cours: "En cours", avenir: "À venir", annule: "Annulé" };
  const rang = (x) => ({ cours: 0, avenir: 1 }[x.st.etat] ?? 2);
  const tri = avecSt.slice().sort((a, b) => (!!a.b.final - !!b.b.final) || rang(a) - rang(b) || b.b.cree.localeCompare(a.b.cree));
  let html = "", section = null;
  for (const { b, st } of tri){
    const sec = b.final ? "Réglés" : "En cours et à venir";
    if (sec !== section){ html += `<div class="sep">${sec}</div>`; section = sec; }
    const potentiel = b.mise * (b.cote - 1);
    // Gagné ou perdu est déjà acquis en live (plus dépassé, moins dépassé) : on montre le vrai montant
    const montant = b.final || ["gagne", "perdu"].includes(st.etat) ? argent(gain(b, st)) : `+${potentiel.toFixed(2)} $`;
    html += `<div class="bet ${cls[st.etat]}">
      <span class="t">${b.label}</span>
      <span class="g ${st.etat === "perdu" ? "neg" : st.etat === "gagne" ? "pos" : ""}">${montant}</span>
      <div class="m2">
        <span class="tag ${b.reel ? "reel" : ""}">${b.reel ? "RÉEL" : "TEST"}</span>
        <span>${b.date} · ${b.sous}</span>
        <span>Cote ${b.cote.toFixed(2)} · mise ${b.mise.toFixed(2)} $ · algo ${b.p != null ? pct(b.p) + " %" : "?"}${b.p != null ? ` · valeur ${b.p * b.cote - 1 >= 0 ? "+" : ""}${pct(b.p * b.cote - 1)} %` : ""}</span>
        <span class="lv ${lv[st.etat]}">${mot[st.etat]} · ${st.texte}</span>
        ${st.manuel ? `<button class="suppr" data-regler="${b.id}|gagne">Gagné</button><button class="suppr" data-regler="${b.id}|perdu">Perdu</button>` : ""}
        <button class="suppr" data-suppr="${b.id}">${aSupprimer === b.id ? "Confirmer la suppression" : "Supprimer"}</button>
      </div>
    </div>`;
  }
  $("#bets-liste").innerHTML = html || `<div class="vide">Les bets que tu ajoutes apparaissent ici, avec leur statut en direct.</div>`;
  $("#t-bets").textContent = ouverts.length ? `Bets (${ouverts.length})` : "Bets";
}

// ---- Fiche d'ajout ----
function ouvrirFiche(o){
  offreCourante = o;
  $("#sh-titre").textContent = o.label;
  $("#sh-info").textContent = `${o.sous} · l'algo (${o.version}) donne ${pct(o.p)} %`;
  $("#sh-cote").value = o.cote ? o.cote.toFixed(2) : "";
  $("#sh-mise").value = store.get("bets:mise") || "10";
  typeBet = store.get("bets:type") || "test";
  document.querySelectorAll("#sh-type button").forEach(x => x.setAttribute("aria-pressed", x.dataset.v === typeBet));
  calcFiche();
  $("#sheet").hidden = false;
  $("#sh-cote").focus();
}
function nombre(id){ return parseFloat(($(id).value || "").replace(",", ".")); }
function calcFiche(){
  const c = nombre("#sh-cote"), m = nombre("#sh-mise"), p = offreCourante.p;
  if (!(c > 1) || !(m > 0)){ $("#sh-calc").textContent = "Entre une cote (plus grande que 1) et une mise."; $("#sh-ok").disabled = true; return; }
  const e = p * c - 1;
  $("#sh-calc").innerHTML = `Gain si réussi : <b>${(m * (c - 1)).toFixed(2)} $</b> · cote implicite ${pct(1 / c)} % · valeur selon l'algo : <b class="${e >= 0 ? "pos" : "neg"}">${e >= 0 ? "+" : ""}${pct(e)} %</b>`;
  $("#sh-ok").disabled = false;
}
function fermerFiche(){ $("#sheet").hidden = true; offreCourante = null; }
function ajouterBet(){
  const c = nombre("#sh-cote"), m = nombre("#sh-mise"), o = offreCourante;
  if (!(c > 1) || !(m > 0)) return;
  const liste = lireBets();
  const cree = new Date().toISOString();
  liste.push({ ...o, id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), cote: c, mise: m,
               reel: typeBet === "reel", cree, maj: cree });
  ecrireBets(liste);
  planifierSynchro();
  store.set("bets:mise", String(m)); store.set("bets:type", typeBet);
  fermerFiche();
  bets();
}

function brancherBets(){
  $("#gh-ok").addEventListener("click", () => {
    const cle = $("#gh-cle").value.trim();
    if (!cle) return;
    store.set("gh:cle", cle); $("#gh-cle").value = "";
    ghEtat = { ok: false, texte: "" }; afficherGh(); synchroniser();
  });
  $("#gh-sync").addEventListener("click", () => synchroniser());
  $("#gh-oublier").addEventListener("click", () => { store.set("gh:cle", ""); ghEtat = { ok: false, texte: "" }; afficherGh(); });
  afficherGh();
  synchroniser();
  // L'autre appareil a peut-être ajouté des bets : on relit aux 2 minutes
  setInterval(() => { if (ghCle() && !document.hidden) synchroniser(); }, 120000);
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-offre]");
    if (b){ ouvrirFiche(OFFRES[b.dataset.offre]); return; }
    if (e.target.closest("[data-close]")){ fermerFiche(); return; }
    const rg = e.target.closest("[data-regler]");
    if (rg){
      const [id, etat] = rg.dataset.regler.split("|");
      ecrireBets(lireBets().map(x => x.id === id ? { ...x, final: { etat, texte: "réglé à la main" }, maj: new Date().toISOString() } : x));
      planifierSynchro(); bets(); return;
    }
    const s = e.target.closest("[data-suppr]");
    if (s){
      if (aSupprimer === s.dataset.suppr){
        ecrireBets(lireBets().map(x => x.id === aSupprimer ? { id: x.id, cree: x.cree, supprime: true, maj: new Date().toISOString() } : x));
        aSupprimer = null; planifierSynchro();
      }
      else aSupprimer = s.dataset.suppr;
      bets();
    }
  });
  $("#sh-cote").addEventListener("input", calcFiche);
  $("#sh-mise").addEventListener("input", calcFiche);
  $("#sh-ok").addEventListener("click", ajouterBet);
  $("#sh-type").addEventListener("click", (e) => {
    const b = e.target.closest("button[data-v]"); if (!b) return;
    typeBet = b.dataset.v;
    document.querySelectorAll("#sh-type button").forEach(x => x.setAttribute("aria-pressed", x === b));
  });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !$("#sheet").hidden) fermerFiche(); });
  chips("#f-bets", "filtre", () => {});
  $("#f-bets").addEventListener("click", (e) => { const b = e.target.closest("button[data-v]"); if (b){ filtreBets = b.dataset.v; bets(); } });

  // Transfert entre appareils
  const msg = (t) => { $("#bets-msg").hidden = false; $("#bets-msg").textContent = t; };
  $("#bets-copier").addEventListener("click", async () => {
    const texte = JSON.stringify(lireBets());
    try { await navigator.clipboard.writeText(texte); msg(`${lireBets().length} bets copiés. Colle-les dans « Importer » sur l'autre appareil.`); }
    catch (e) { const t = $("#bets-texte"); t.hidden = false; t.value = texte; t.select(); msg("Copie automatique refusée : le texte est sélectionné, copie-le à la main."); }
  });
  // Copie des fichiers AVANT de vider le champ (sinon la liste est vide quand la lecture commence)
  $("#bets-capture").addEventListener("change", (e) => { const fs = [...e.target.files]; e.target.value = ""; if (fs.length) lireCaptureCoupon(fs); });
  $("#coupon-res").addEventListener("click", (e) => {
    if (e.target.id === "coupon-non"){ $("#coupon-res").hidden = true; return; }
    if (e.target.id !== "coupon-ok") return;
    const liste = lireBets(), deja = new Set(liste.filter(b => !b.supprime).map(b => b.id)), cree = new Date().toISOString();
    const nouveaux = couponLu.filter(b => b.ok && !deja.has(b.id)).map(({ ok, raison, ...b }) => ({ ...b, cree, maj: cree }));
    ecrireBets(liste.concat(nouveaux)); planifierSynchro();
    $("#coupon-res").innerHTML = `<b>${nouveaux.length} bet${nouveaux.length > 1 ? "s" : ""} ajouté${nouveaux.length > 1 ? "s" : ""}.</b>`;
    chargerArchives().then(bets);
  });
  $("#bets-importer").addEventListener("click", () => { $("#bets-texte").hidden = false; $("#bets-texte").value = ""; $("#bets-import-ok").hidden = false; $("#bets-texte").focus(); });
  $("#bets-importer-go").addEventListener("click", () => {
    try {
      const recus = JSON.parse($("#bets-texte").value);
      if (!Array.isArray(recus)) throw new Error();
      const liste = lireBets(), ids = new Set(liste.map(b => b.id));
      const nouveaux = recus.filter(b => b && b.id && b.label && b.cote > 1 && !ids.has(b.id)).map(b => ({ ...b, p: b.p ?? null }));
      // Un bet préparé par Claude peut en remplacer un autre (ex. un combo d'abord entré « à la main »)
      const rempl = new Set(nouveaux.map(b => b.remplace).filter(Boolean));
      const gardes = liste.map(x => rempl.has(x.id) && !x.supprime ? { id: x.id, cree: x.cree, supprime: true, maj: new Date().toISOString() } : x);
      ecrireBets(gardes.concat(nouveaux.map(b => ({ ...b, maj: new Date().toISOString() }))));
      planifierSynchro();
      msg(`${nouveaux.length} bets importés${recus.length - nouveaux.length ? `, ${recus.length - nouveaux.length} déjà présents ou invalides` : ""}.`);
      $("#bets-texte").hidden = true; $("#bets-import-ok").hidden = true;
      chargerArchives().then(bets);
    } catch (e) { msg("Ce texte n'est pas une liste de bets valide. Recopie-le au complet depuis l'autre appareil."); }
  });
}

// ---- Événements ----------------------------------------------------------------
function chips(sel, cleS, apres){
  document.querySelectorAll(sel).forEach(groupe => groupe.addEventListener("click", (ev) => {
    const b = ev.target.closest("button[data-v]");
    if (!b) return;
    S[cleS] = b.dataset.v;
    document.querySelectorAll(sel + " button").forEach(x => x.setAttribute("aria-pressed", x.dataset.v === S[cleS]));
    apres();
  }));
}

// Tableau des matchs du soir (en haut) : toucher un match filtre les joueurs de ce match
function slate(){
  const el = $("#slate"); if (!el) return;
  const ms = (D.matchs || []).slice().sort((a, b) => (a.start || "").localeCompare(b.start || ""));
  if (!ms.length){ el.hidden = true; return; }
  el.hidden = false;
  el.innerHTML = ms.map(m => {
    const L = LIVE?.games?.[m.id] || LIVE?.games?.[String(m.id)];
    const fini = L && FINIS.includes(L.state);
    const sc = (t, s, o) => L ? `<b class="${fini && s < o ? "perd" : ""}">${s}</b>` : "<b></b>";
    const hr = L ? (fini ? "Final" : `<span class="vif">${periode(L)}</span>`) : heure(m.start);
    return `<button class="sb ${fini ? "fini" : ""}" data-gid="${m.id}" aria-pressed="${S.match === String(m.id)}" aria-label="${m.away} à ${m.home}">
      <span class="eqs" style="--c:${coul(m.away)}"><span><img src="${LOGO(m.away)}" alt="" loading="lazy">${m.away}</span>${sc(m.away, L?.as, L?.hs)}</span>
      <span class="eqs" style="--c:${coul(m.home)}"><span><img src="${LOGO(m.home)}" alt="" loading="lazy">${m.home}</span>${sc(m.home, L?.hs, L?.as)}</span>
      <span class="hr"><span>${hr}</span></span></button>`;
  }).join("");
}

// ---- Coupon Mise-o-jeu : capture -> texte (OCR dans le navigateur) -> bets -------------
// <coupon>
const EQ_MOTS = { "Ducks": "ANA", "Bruins": "BOS", "Sabres": "BUF", "Flames": "CGY", "Hurricanes": "CAR", "Blackhawks": "CHI",
  "Avalanche": "COL", "Blue Jackets": "CBJ", "Stars": "DAL", "Red Wings": "DET", "Oilers": "EDM", "Panthers": "FLA",
  "Kings": "LAK", "Wild": "MIN", "Canadiens": "MTL", "Predators": "NSH", "Devils": "NJD", "Islanders": "NYI",
  "Rangers": "NYR", "Senators": "OTT", "Flyers": "PHI", "Penguins": "PIT", "Sharks": "SJS", "Kraken": "SEA",
  "Blues": "STL", "Lightning": "TBL", "Maple Leafs": "TOR", "Mammoth": "UTA", "Utah": "UTA", "Canucks": "VAN",
  "Golden Knights": "VGK", "Capitals": "WSH", "Jets": "WPG" };
const MARCHE_COUPON = { "shots on goal": ["tirs1", "tirs", "tirs3", "tirs4"], "points": ["pts1", "pts2"],
  "assists": ["passes", "passes2"], "goals": ["buts", "buts2", "buts3"] };
const nrmC = (s) => (s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
function equipesDans(l){
  // « Montreal Canadiens at Winnipeg Jets » -> [visiteur, local] dans l'ordre où ils apparaissent
  const hits = [];
  for (const [mot, t] of Object.entries(EQ_MOTS)){
    const i = l.indexOf(mot);
    if (i >= 0 && !hits.some(h => h.t === t)) hits.push({ i, t, n: mot.length });
  }
  // « Red Wings » contient « Wings », « Blue Jackets » contient « Jackets » : on garde les plus longs
  return hits.sort((a, b) => a.i - b.i).filter((h, k, arr) => !arr.some(o => o !== h && o.i <= h.i && o.i + o.n >= h.i + h.n && o.n > h.n)).map(h => h.t);
}
function lireCoupon(texte, ctx){
  const lignes = texte.split(/\n+/).map(l => l.trim()).filter(Boolean);
  const blocs = [];
  let b = null;
  for (const l of lignes){
    const m = l.match(/\$\s*(\d+[.,]\d{2})\s+(single bet|same game combo|parlay|double|treble|multiple|combo)/i);
    if (m){ b = { mise: parseFloat(m[1].replace(",", ".")), genre: /single/i.test(m[2]) ? "simple" : "combo", lignes: [l] }; blocs.push(b); continue; }
    if (b) b.lignes.push(l);
  }
  const out = [];
  for (const bl of blocs){
    const txt = bl.lignes.join("\n");
    if (/cashed\s*out/i.test(txt)) continue;                      // encaissé : on ne l'ajoute pas
    const ret = txt.match(/potential\s*return\s*:?\s*\$\s*(\d+[.,]\d{2})/i);
    let cote = ret && bl.mise ? Math.round(parseFloat(ret[1].replace(",", ".")) / bl.mise * 100) / 100 : null;
    if (!(cote > 1)){ const c = bl.lignes[0].match(/(\d{1,3}[.,]\d{2})(?!.*\d[.,]\d{2})/); cote = c ? parseFloat(c[1].replace(",", ".")) : null; }
    // Le match : la ligne « X at Y »
    let jeu = null;
    for (const l of bl.lignes){
      if (!/\bat\b/.test(l)) continue;
      const eqs = equipesDans(l);
      if (eqs.length >= 2){
        const [a, h] = eqs;
        const g = (ctx.matchs || []).find(m => m.home === h && m.away === a) || (ctx.games || []).find(m => m.home === h && m.away === a);
        jeu = { away: a, home: h, gameId: g ? (g.id || g.gameId) : null };
        break;
      }
    }
    const jambes = [];
    for (const l of bl.lignes.slice(1)){
      let m;
      if ((m = l.match(/(\d)\s*\+\s*\|\s*(.+?)\s+total\s+(shots on goal|points|assists|goals)/i))){
        const marches = MARCHE_COUPON[m[3].toLowerCase()], n = +m[1];
        jambes.push({ type: "joueur", nom: m[2].trim(), marche: marches[n - 1] || null, brut: l });
      } else if ((m = l.match(/(.+?)\s*\|\s*to score at least\s*(\d+)\s*goal/i))){
        jambes.push({ type: "joueur", nom: m[1].replace(/^[^A-Za-zÀ-ÿ]+/, "").trim(), marche: ["buts", "buts2", "buts3"][+m[2] - 1] || null, brut: l });
      } else if ((m = l.match(/(.+?)\s*\|\s*winner 2 way/i))){
        const t = equipesDans(m[1])[0];
        jambes.push({ type: "match", equipe: t, brut: l });
      } else if (/\|/.test(l) && /(over|under|period|total goals)/i.test(l)){
        const tot = l.match(/^(?:[^A-Za-z]*)(over|under)\s*(\d)[.,]5\s*\|.*\btotal goals\b/i);
        if (tot && !/period/i.test(l)) jambes.push({ type: "total", sens: tot[1].toLowerCase() === "over" ? "o" : "u", ligne: tot[2], brut: l });
        else jambes.push({ type: "autre", brut: l.replace(/^[^A-Za-z0-9]+/, "") });
      }
    }
    if (!jambes.length) continue;
    // Chaque choix -> un bet de la page (joueur, match, total) ou « à la main »
    const resoudre = (j) => {
      const g = jeu || {};
      if (j.type === "joueur"){
        const cands = (ctx.joueurs || []).filter(x => !g.gameId || x.gameId === g.gameId);
        const n = nrmC(j.nom), nom = n.split(" ").slice(-1)[0], ini = n[0];
        // Nom exact, sinon même nom de famille + même initiale (Matthew/Matt Boldy oui, Florian/Arber Xhekaj non)
        const p = cands.find(x => nrmC(x.name) === n) || (() => { const f = cands.filter(x => { const q = nrmC(x.name); return q.split(" ").slice(-1)[0] === nom && q[0] === ini; }); return f.length === 1 ? f[0] : null; })();
        if (!p || !j.marche) return { ok: false, label: j.brut, raison: !j.marche ? "marché pas suivi par la page" : "joueur pas trouvé dans les matchs de ce soir" };
        return { ok: true, type: "joueur", gameId: p.gameId, pid: p.pid, name: p.name, team: p.team, opp: p.opp, home: p.home, marche: j.marche,
                 us: p.cotes?.[j.marche]?.prix || null, label: `${p.name} · ${NOM_MARCHE[j.marche]}`, court: `${p.name.split(" ").slice(-1)[0]} ${NOM_MARCHE[j.marche]}`,
                 sous: `${p.team} ${p.home ? "vs" : "@"} ${p.opp}` };
      }
      if (!g.gameId) return { ok: false, label: j.brut, raison: "match pas trouvé dans les matchs de ce soir" };
      if (j.type === "match" && (j.equipe === g.home || j.equipe === g.away))
        return { ok: true, type: "match", gameId: g.gameId, k: j.equipe === g.home ? "h" : "a", label: `${g.away} @ ${g.home} · ${j.equipe} gagne (prol. incluse)`,
                 court: `${j.equipe} gagne`, sous: "prolongation incluse, paiement hâtif si 3 buts d'avance" };
      if (j.type === "total" && ["5", "6"].includes(j.ligne))
        return { ok: true, type: "match", gameId: g.gameId, k: `${j.sens}${j.ligne}5`, label: `${g.away} @ ${g.home} · ${j.sens === "o" ? "Plus" : "Moins"} ${j.ligne}.5 buts`,
                 court: `${j.sens === "o" ? "Plus" : "Moins"} ${j.ligne}.5`, sous: "total de buts" };
      return { ok: true, type: "manuel", gameId: g.gameId, label: `${g.away} @ ${g.home} · ${j.brut}`, court: j.brut, sous: "réglé à la main (marché pas suivi par la page)" };
    };
    const rs = jambes.map(resoudre);
    const base = { date: ctx.date, version: ctx.principale, p: null, cote, mise: bl.mise, reel: true };
    let bet;
    if (bl.genre === "simple" || rs.length === 1){
      const r = rs[0];
      bet = r.ok ? { ...base, ...r } : { ...base, ok: false, label: r.label, raison: r.raison };
      delete bet.court;
    } else {
      const ko = rs.find(r => !r.ok);
      bet = ko ? { ...base, ok: false, label: rs.map(r => r.court || r.label).join(" + "), raison: ko.raison }
               : { ...base, ok: true, type: "combo", gameId: rs[0].gameId, label: `Combo : ${rs.map(r => r.court).join(" + ")}`,
                   sous: `${rs.length} choix`, jambes: rs.map(({ ok, label, sous, court, ...j }) => ({ ...j, court })) };
      if (bet.ok && rs.some(r => r.type === "manuel")) bet = { ...bet, type: "manuel", jambes: undefined, sous: "combo avec un marché réglé à la main" };
    }
    if (bet.ok){
      const cle = [bet.date, bet.label, bet.mise, bet.cote].join("|");
      let hsh = 0; for (const ch of cle) hsh = (hsh * 31 + ch.charCodeAt(0)) >>> 0;
      bet.id = "cap" + hsh.toString(36);
    }
    out.push(bet);
  }
  return out;
}
// </coupon>
let couponLu = [];
async function lireCaptureCoupon(fichiers){
  const el = $("#coupon-res");
  el.hidden = false; el.textContent = "Lecture de la capture… (la 1re fois, le lecteur se télécharge : ~15 s)";
  try {
    const T = await chargerTesseract();
    let texte = "";
    for (const [i, f] of [...fichiers].entries()){
      el.textContent = `Lecture de la capture ${i + 1} sur ${fichiers.length}…`;
      texte += "\n" + (await T.recognize(f, "eng")).data.text;
    }
    couponLu = lireCoupon(texte, { joueurs: D.joueurs, matchs: D.matchs, games: D.games, date: D.date, principale: D.principale });
    const deja = new Set(lireBets().filter(b => !b.supprime).map(b => b.id));
    const bons = couponLu.filter(b => b.ok && !deja.has(b.id));
    el.innerHTML = (couponLu.length ? couponLu.map(b => `<div class="cb-l ${b.ok ? "" : "ko"}">
        <span>${b.ok ? (deja.has(b.id) ? "=" : "✓") : "✗"}</span>
        <span>${b.label}<small>${b.ok ? (deja.has(b.id) ? "déjà dans tes bets" : `${b.sous} · mise ${b.mise.toFixed(2)} $`) : b.raison}</small></span>
        <span class="cb-c">${b.cote ? b.cote.toFixed(2) : "?"}</span></div>`).join("")
      : `Aucun bet reconnu. Prends la capture dans « My Bets » de Mise-o-jeu, avec la mise et le « Potential Return » visibles.`) +
      (bons.length ? `<div class="row"><button class="btn-main" id="coupon-ok">Ajouter ${bons.length} bet${bons.length > 1 ? "s" : ""}</button><button class="suppr" id="coupon-non">Annuler</button></div>` : "");
  } catch (e) { el.textContent = "Impossible de lire la capture : " + e.message; }
}
let tesseractPret = null;
function chargerTesseract(){
  return tesseractPret ||= new Promise((ok, ko) => {
    const s = document.createElement("script");
    s.src = "https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js";
    s.onload = () => ok(window.Tesseract); s.onerror = () => { tesseractPret = null; ko(new Error("lecteur d'images pas chargé (connexion ?)")); };
    document.head.appendChild(s);
  });
}

// ---- Coupe Stanley : % de chaque équipe (Elo depuis 2008 + 10 000 simulations) ----
const NOMS_EQ = { ANA: "Anaheim", BOS: "Boston", BUF: "Buffalo", CGY: "Calgary", CAR: "Caroline", CHI: "Chicago",
  COL: "Colorado", CBJ: "Columbus", DAL: "Dallas", DET: "Détroit", EDM: "Edmonton", FLA: "Floride", LAK: "Los Angeles",
  MIN: "Minnesota", MTL: "Montréal", NSH: "Nashville", NJD: "New Jersey", NYI: "Long Island", NYR: "New York",
  OTT: "Ottawa", PHI: "Philadelphie", PIT: "Pittsburgh", SJS: "San Jose", SEA: "Seattle", STL: "St. Louis",
  TBL: "Tampa Bay", TOR: "Toronto", UTA: "Utah", VAN: "Vancouver", VGK: "Vegas", WSH: "Washington", WPG: "Winnipeg" };
const pc1 = (x) => x == null ? "–" : x >= 0.995 ? "99+" : x < 0.001 ? (EN ? "<0.1" : "<0,1") : (x * 100).toFixed(x < 0.1 ? 1 : 0).replace(".", EN ? "." : ",");
function courbe(vals){
  const v = (vals || []).filter(x => x != null);
  if (v.length < 2) return "";
  const mx = Math.max(...v, 0.01), n = v.length - 1;
  const d = v.map((x, i) => `${i ? "L" : "M"}${(i / n * 100).toFixed(1)},${(26 - x / mx * 24).toFixed(1)}`).join("");
  return `<svg viewBox="0 0 100 26" preserveAspectRatio="none" aria-hidden="true"><path d="${d}"/></svg>`;
}
// La même courbe, pour n'importe quelle valeur : du plus bas au plus haut des derniers jours (pas depuis 0 : un salaire
// de 2,0 M$ à 2,1 M$ doit se voir). inv : plus bas = mieux (un rang) -> la courbe monte quand ça s'améliore.
function spark(vals, inv = false, titre = null, fmt = null, pm = null){
  // Mitch, 13 nov. 2026 : « encadre les graphs, qu'on voie d'où il part et où il arrive ; les petits graphs partout de
  // la couleur de l'entête ». Encadré (docs/carte.css, .spk), un point au départ et à l'arrivée, et quand on sait écrire
  // la valeur (fmt), la valeur de départ à gauche et celle d'arrivée à droite. La couleur : celle de l'équipe de la rangée.
  // Les points : un trait de longueur 0 au bout rond (non mis à l'échelle), donc des ronds même si le graph est étiré.
  // Les matchs manqués (Mitch, 27 nov. 2026, maquette approuvée) : pm = src/absences.py, un nombre de plus que vals
  // (pm[i] = manqués juste avant le point i, le dernier = manqués depuis le dernier point). Chaque match manqué prend
  // une place sur l'axe : une bande rouge pâle, et le trait la traverse en pointillé rouge (au bout : il est absent
  // en ce moment, le trait continue à plat jusqu'au bord).
  const v = (vals || []).map(x => x == null ? null : +x);
  const ok = v.filter(x => x != null && !isNaN(x));
  if (ok.length < 2) return "";
  let lo = Math.min(...ok), hi = Math.max(...ok);
  if (hi - lo < 1e-9){ lo -= 1; hi += 1; }
  const Y = (x) => { const r = (x - lo) / (hi - lo); return (3 + (inv ? r : 1 - r) * 20).toFixed(1); };
  const m = Array.isArray(pm) && pm.length === v.length + 1 ? pm.map(x => Math.max(0, +x || 0)) : null;
  // La place de chaque point sur l'axe : son rang + les matchs manqués avant lui (pas ceux d'avant le 1er point)
  const pos = [];
  v.forEach((_, i) => pos.push(i ? pos[i - 1] + 1 + (m ? m[i] : 0) : 0));
  const fin = m ? m[v.length] : 0, tot = pos[v.length - 1] + fin || 1, u = 100 / tot;
  const XX = (q) => (q * u).toFixed(1);
  let d = "", ab = "", p0 = null, p1 = null, prec = null, nm = 0;
  // Une absence d'un bloc = une seule bande rouge, et le pointillé tout le long (Mitch, 10 déc. 2026 : « les matchs
  // manqués, sorte bizarre dans les petits graphs »). Une courbe jour par jour (trophées, src/absences.par_jours)
  // garde un point chaque matin, même les jours sans match de son équipe (pm = -1 : rien joué, rien manqué) : chaque
  // match manqué faisait sa petite bande, coupée par le point du lendemain = des rayures. Sur ces courbes-là, les
  // jours sans match pris entre deux matchs manqués font partie de l'absence. Sur une courbe d'un point par match
  // joué, un point entre deux absences est un match joué : les bandes restent séparées.
  const m0 = Array.isArray(pm) && m ? pm.map(x => +x || 0) : null, quot = !!m0 && m0.some(x => x < 0);
  const ab_ = v.map((_, i) => !!(m && i && m[i] > 0));
  if (quot){
    const fin_ = m[v.length] > 0;
    for (let i = 1; i < v.length; i++){
      if (ab_[i] || m0[i] >= 0) continue;
      let a_ = i - 1; while (a_ > 0 && !ab_[a_] && m0[a_] < 0) a_--;
      let b_ = i + 1; while (b_ < v.length && !ab_[b_] && m0[b_] < 0) b_++;
      if (a_ > 0 && ab_[a_] && (b_ < v.length ? ab_[b_] : fin_)) ab_[i] = "relie";
    }
  }
  const BB = [];
  let precAb = false;
  v.forEach((x, i) => {
    if (x == null || isNaN(x)) return;
    const X = XX(pos[i]), q = [X, Y(x), x], dedans = !!(prec && ab_[i]);
    if (dedans){
      nm += ab_[i] === "relie" ? 0 : m[i];
      const a0 = +prec[0] + u / 2, b0 = +X - u / 2;
      if (quot && precAb && BB.length) BB[BB.length - 1][1] = Math.max(BB[BB.length - 1][1], b0);
      else if (b0 > a0) BB.push([a0, b0]);
      ab += `M${prec[0]},${prec[1]}L${X},${q[1]}`;
      d += `M${X},${q[1]}`;
    } else d += `${d ? "L" : "M"}${X},${q[1]}`;
    precAb = dedans; p1 = q; prec = q; if (!p0) p0 = q;
  });
  if (fin && p1){
    nm += fin;
    if (quot && precAb && BB.length) BB[BB.length - 1][1] = 100; else BB.push([+p1[0] + u / 2, 100]);
    ab += `M${p1[0]},${p1[1]}L100,${p1[1]}`;
  }
  const bandes = BB.filter(([a, b]) => b > a).map(([a, b]) => `<rect class="spk-m" x="${a.toFixed(1)}" y="0" width="${(b - a).toFixed(1)}" height="26"/>`).join("");
  const pt = (q, c) => `<path class="${c}" d="M${q[0]},${q[1]}h0"/>`;
  const lab = (q, c) => fmt ? `<span class="${c}">${fmt(q[2])}</span>` : "";
  const t = (titre || L("Jour après jour", "Day by day")) + (nm ? ` · ${nm} ${L(nm > 1 ? "matchs manqués" : "match manqué", nm > 1 ? "missed games" : "missed game")}${fin ? L(` (absent depuis ${fin} match${fin > 1 ? "s" : ""})`, ` (out the last ${fin})`) : ""}` : "");
  return `<span class="spk${fmt ? " spk-v" : ""}" title="${t}">${lab(p0, "spk-a")}<svg viewBox="0 0 100 26" preserveAspectRatio="none" aria-hidden="true">${bandes}<path d="${d}"/>${ab ? `<path class="spk-ab" d="${ab}"/>` : ""}${pt(p0, "spk-0")}${pt(p1, "spk-1")}</svg>${lab(p1, "spk-b")}</span>`;
}
// Les formats des valeurs au bout des petits graphs
// Un poids entre parenthèses, seulement s'il est publié (Mitch, 20 nov. 2026 : les recettes restent à nous, le site
// public ne publie plus les poids ni les constantes des stats PB : src/site_public.py, PRIVE)
const pdsTxt = (v) => v == null ? "" : ` (${Math.round(v * 100)}${EN ? "%" : " %"})`;
const spkPc = (v) => (v < 0 ? "−" : "") + Math.abs(Math.round(v)) + "%";
const spkP1 = (v) => pc1(v) + "%";
function coupeHTML(){
  const C = D.coupe, el = $("#coupe");
  if (!C || !C.equipes){ el.innerHTML = `<div class="card"><div class="vide">Les % de la Coupe arrivent au prochain calcul (la première fois, il récolte toutes les saisons depuis 2008).</div></div>`; return; }
  const conf = S.conf || "all";
  // Catégorie choisie (toucher une étape) : elle devient le gros chiffre et le tri ; les autres en bas, dans l'ordre
  const ETAPES = [["p_series", "Séries"], ["p_r2", "2e ronde"], ["p_finale_conf", "Fin. conf."], ["p_finale", "Finale"], ["p_coupe", "Coupe"]];
  const k = S.ctri || "p_coupe", nomK = ETAPES.find(x => x[0] === k)[1];
  const eqs = C.equipes.filter(e => conf === "all" || e.conf === conf).slice().sort((a, b) => b[k] - a[k] || b.p_coupe - a.p_coupe);
  const mx = Math.max(...C.equipes.map(e => e[k]), 0.01);
  const MV = mvtListe(eqs, e => e.t, e => e[k], e => e.d?.[k]);
  const lignes = eqs.map((e, i) => `<div class="cp" data-c="${e.t}" style="${eqV(e.t)}">
      <span class="rgn">${i + 1}${mvtHTML(MV[e.t])}</span>
      <img class="lg" src="${LOGO(e.t)}" alt="" loading="lazy">
      <span class="nm">${NOMS_EQ[e.t] || e.t}<small>${e.pts} pts en ${e.pj} matchs, projeté ${Math.round(e.proj)}</small></span>
      <span class="pc">${probP1(e[k])}<span class="pck">${nomK}</span>${ecartPc(e.d?.[k])}</span>
      <span class="barre"><i style="width:${(e[k] / mx * 100).toFixed(1)}%"></i></span>
      <span class="etapes">
        ${ETAPES.filter(x => x[0] !== k).map(([c, n]) =>
          `<button class="et" data-ctri="${c}" title="Classer par ${n}"><b>${pc1(e[c])} %</b>${n}<i><span style="width:${(e[c] * 100).toFixed(1)}%"></span></i></button>`).join("")}
        <span class="et" title="${L(nomK + " jour après jour", nomK + " day by day")}">${courbe(k === "p_coupe" ? e.courbe : e.courbes?.[k])}</span>
      </span>${hierHTML(e.d?.[k], e.raison)}</div>`).join("");
  const T = (C.test || []).filter(x => x.p_coupe != null);
  let test = "";
  if (T.length){
    const moy = T.reduce((a, x) => a + x.p_coupe, 0) / T.length;
    const top8 = T.filter(x => x.rang_pts <= 8).length, top5s = T.filter(x => x.rang_sim <= 5).length;
    const rows = T.slice().reverse().map(x => `<tr><td>${x.saison.slice(0, 4)}-${x.saison.slice(6)}</td>
        <td><img class="lgp" src="${LOGO(x.champion)}" alt="">${x.champion}</td><td>${x.rang_pts}e</td><td>${x.rang_elo}e</td>
        <td><b>${pc1(x.p_coupe)} %</b> (${x.rang_sim}e)</td><td><img class="lgp" src="${LOGO(x.favori)}" alt="">${pc1(x.p_favori)} %</td></tr>`).join("");
    test = `<div class="card cp-test"><h2>Les champions, à pareille date</h2>
      <p class="aide">Pour chaque saison depuis 2013-14 (sauf la bulle de 2020 et la saison spéciale de 2021), la même simulation refaite au même jour de saison qu'aujourd'hui, avec seulement ce qui était connu à ce moment-là.</p>
      <div class="cp-resume"><div><b>${pc1(moy)} %</b><span>chance moyenne donnée au futur champion (au hasard : 3,1 %)</span></div>
        <div><b>${top8}/${T.length}</b><span>champions dans le top 8 du classement à pareille date</span></div>
        <div><b>${top5s}/${T.length}</b><span>dans le top 5 de la simulation</span></div></div>
      <div class="tbl"><table class="serre"><thead><tr><th>Saison</th><th>Champion</th><th>Class.</th><th>Elo</th><th>% donné</th><th>Favori</th></tr></thead><tbody>${rows}</tbody></table></div>
      <p class="aide">Class. et Elo = le rang du futur champion à pareille date. % donné = ce que la simulation lui donnait ce jour-là (son rang entre parenthèses). Favori = l'équipe qui avait le plus gros % ce jour-là.</p></div>`;
  }
  const P = C.params || {};
  const parConf = (c) => C.equipes.filter(e => e.conf === c).slice().sort((a, b) => b[k] - a[k] || b.p_coupe - a.p_coupe);
  const deux = k !== "p_series";
  const nomPt = EN ? ({ p_series: "Playoffs", p_r2: "Round 2", p_finale_conf: "Conf. final", p_finale: "Final", p_coupe: "Cup" })[k] : nomK;
  ptReg("coupe", { titre: L("Coupe Stanley", "Stanley Cup"), lib: L(`Chances de chaque équipe · ${nomK}`, `Every team's chances · ${nomPt}`), sous: ptDate(),
    fichier: "coupe-stanley", texte: L("Les chances de chaque équipe de gagner la Coupe Stanley", "Every team's Stanley Cup chances"),
    entetes: deux ? [L("SÉRIES", "PLAYOFFS"), nomPt.toUpperCase()] : [nomPt.toUpperCase()],
    cols: ["E", "W"].map(c => ({ titre: c === "E" ? L("Est", "East") : L("Ouest", "West"),
      lignes: parConf(c).map(e => ({ t: e.t, coul: coul(e.t), vals: deux ? [pcTxt(e.p_series), pcTxt(e[k])] : [pcTxt(e[k])] })) })) });
  ptReg("coupe5", { titre: L("Coupe Stanley", "Stanley Cup"), lib: L("Les favoris", "The favorites"), sous: ptDate(), fichier: "coupe-favoris",
    texte: L("Les favoris pour la Coupe Stanley", "The Stanley Cup favorites"),
    top: C.equipes.slice().sort((a, b) => b.p_coupe - a.p_coupe).slice(0, 5).map(e => ({ nom: NOMS_EQ[e.t] || e.t, no: e.t, pos: "", coul: coul(e.t),
      gros: pcTxt(e.p_coupe), sous: `${e.pts} pts · ${L("séries", "playoffs")} ${pcTxt(e.p_series)}` })) });
  const onglets = `<div class="row cp-tri" role="group" aria-label="Classer par">${ETAPES.map(([c, n]) =>
    `<button class="chip" data-ctri="${c}" aria-pressed="${c === k}">${n}</button>`).join("")}</div>`;
  el.innerHTML = `<div class="cp-tete cp-tr">${trTete("coupe")}<h2>Coupe Stanley</h2>
      <p>${C.n_sim.toLocaleString(LANG)} fins de saison simulées à partir d'aujourd'hui (${C.restants} matchs restants), puis les séries au vrai format. La force de chaque équipe (Elo) est recalculée match par match depuis 2008 (${(C.n_matchs || 0).toLocaleString(LANG)} matchs), avec les réglages qui prédisaient le mieux chaque match avant qu'il soit joué.</p></div>
    ${noteVeille(C.veille)}${onglets}${coupeGraphs(eqs, k, nomK)}${ptHaut("coupe", "Partager le classement complet", "Share the full ranking")}<div class="cp-liste">${lignes}</div>${PUBLIC ? `<a class="lien-plus" href="${CH.c}">${EN ? "Stanley Cup page" : "Page de la Coupe Stanley"}</a>` : ""}${test}
    <p class="aide" style="margin-top:10px">Mis à jour le ${C.date}. Réglages Elo : vitesse ${P.K}, avantage de la glace ${P.hfa}, écart de buts ${P.mov}, retour vers la moyenne l'été ${Math.round((P.reg || 0) * 100)} %.</p>`;
}

// ---- La Coupe en graphiques : une tarte par étape (celle choisie) + l'escalier de chaque équipe ---------------
// La tarte : la part de chaque équipe dans les places de l'étape (16 en séries, 8 en 2e ronde, 4, 2, 1 pour la Coupe) ;
// l'étiquette donne sa vraie chance. L'escalier : une barre par étape qui rapetisse, de « séries » jusqu'à « Coupe ».
const PLACES = { p_series: 16, p_r2: 8, p_finale_conf: 4, p_finale: 2, p_coupe: 1 };
function coupeGraphs(eqs, k, nomK){
  if (!eqs.length) return "";
  const conf = S.conf || "all", places = PLACES[k] / (conf === "all" ? 1 : 2);
  const top = eqs.slice(0, 8), reste = Math.max(0, places - top.reduce((a, e) => a + e[k], 0));
  const parts = top.map(e => [e.t, e[k] / places, coul(e.t), e[k]]).concat(reste > 0.001 ? [[L("Autres", "Others"), reste / places, "#9AA8B6", null]] : []);
  const R = 62, r = 36, cx = 80, cy = 80;
  let a0 = -Math.PI / 2;
  const arcs = parts.map(([t, f, c]) => {
    const a1 = a0 + f * 2 * Math.PI, gr = f > 0.5 ? 1 : 0, P = (a, rr) => `${(cx + rr * Math.cos(a)).toFixed(1)},${(cy + rr * Math.sin(a)).toFixed(1)}`;
    const d = f >= 0.999 ? `M${cx - R},${cy}A${R},${R} 0 1 1 ${cx + R},${cy}A${R},${R} 0 1 1 ${cx - R},${cy}Z` : `M${P(a0, R)}A${R},${R} 0 ${gr} 1 ${P(a1, R)}L${P(a1, r)}A${r},${r} 0 ${gr} 0 ${P(a0, r)}Z`;
    a0 = a1;
    return `<path d="${d}" fill="${c}" stroke="var(--card)" stroke-width="1.5"><title>${t}</title></path>`;
  }).join("");
  const leg = parts.map(([t, , c, p]) => `<span class="cg-l"><i style="background:${c}"></i>${t}${p != null ? ` <b>${pc1(p)}${EN ? "%" : " %"}</b>` : ""}</span>`).join("");
  const ETP = [["p_series", L("Séries", "Playoffs")], ["p_r2", L("2e ronde", "Round 2")], ["p_finale_conf", L("Fin. conf.", "Conf. final")], ["p_finale", L("Finale", "Final")], ["p_coupe", L("Coupe", "Cup")]];
  const escalier = eqs.slice(0, 12).map(e => `<div class="cg-e"><span class="cg-t" style="${eqV(e.t)}">${e.t}</span><span class="cg-b">${
    ETP.map(([kk]) => `<i style="width:${(e[kk] * 100).toFixed(1)}%;background:${coul(e.t)};opacity:${({ p_series: .28, p_r2: .42, p_finale_conf: .58, p_finale: .78, p_coupe: 1 })[kk]}"></i>`).join("")}</span><b>${pc1(e.p_coupe)}${EN ? "%" : " %"}</b></div>`).join("");
  return `<details class="card cg" ${S.cg ? "open" : ""} ontoggle="S.cg=this.open"><summary>${L("La Coupe en graphiques", "The Cup in charts")}</summary>
    <div class="cg-tarte"><svg viewBox="0 0 160 160" class="cg-svg" role="img" aria-label="${nomK}">${arcs}<text x="80" y="76" text-anchor="middle" font-size="11" fill="currentColor" opacity=".7">${L("chances", "chances")}</text><text x="80" y="92" text-anchor="middle" font-size="14" font-weight="800" fill="currentColor">${nomK}</text></svg><div class="cg-leg">${leg}</div></div>
    <p class="aide">${L("La tarte : l'étape choisie plus haut (touche Séries, 2e ronde, Finale...). Chaque morceau = la part de l'équipe dans les places de cette étape ; le % = sa vraie chance.", "The pie: the stage picked above (tap Playoffs, Round 2, Final...). Each slice = the team's share of that stage's spots; the % = its real chance.")}</p>
    <h3 class="cg-h">${L("L'escalier : de chaque étape jusqu'à la Coupe", "The staircase: every stage up to the Cup")}</h3>
    <div class="cg-esc">${escalier}</div>
    <p class="aide">${L("Chaque barre de couleur est une étape, de la plus pâle (séries) à la plus foncée (Coupe) ; plus elle est longue, plus c'est probable. Le % à droite : la Coupe.", "Each colored bar is a stage, from the palest (playoffs) to the darkest (Cup); the longer, the likelier. The % on the right: the Cup.")}</p>
  </details>`;
}

// ---- Trophées : Art Ross, Norris, Vezina, Calder ------------------------------------
const TROPH = {
  art: { nom: "Art Ross", desc: "le plus de points en saison", stat: "points" },
  rocket: { nom: "Maurice-Richard", desc: "le Rocket : le plus de buts en saison", stat: "buts" },
  hart: { nom: "Hart", desc: "joueur le plus utile à son équipe (vote des journalistes)", stat: "points" },
  lindsay: { nom: "Ted-Lindsay", desc: "meilleur joueur selon les joueurs (vote)", stat: "points" },
  norris: { nom: "Norris", desc: "meilleur défenseur (vote)", stat: "points" },
  vezina: { nom: "Vezina", desc: "meilleur gardien (vote)", stat: "victoires" },
  calder: { nom: "Calder", desc: "meilleure recrue (vote)", stat: "points" },
  selke: { nom: "Selke", desc: "meilleur attaquant défensif (vote)", stat: "points" },
  byng: { nom: "Lady Byng", desc: "esprit sportif et talent (vote)", stat: "points" } };
const TROPH_EQ = {
  presidents: { nom: "Trophée des Présidents", desc: "meilleur bilan de la saison régulière" },
  jennings: { nom: "Jennings", desc: "les gardiens de l'équipe qui accorde le moins de buts" },
  adams: { nom: "Jack Adams", desc: "entraîneur de l'année (vote) : on donne l'équipe, son coach est le candidat" },
  smythe: { nom: "Conn Smythe", desc: "joueur le plus utile en séries (vote)" } };
// Pour les images en anglais (les textes de l'onglet sont en français)
const TROPH_EN = { art: "most points in the regular season", rocket: "most goals in the regular season", hart: "most valuable player (media vote)",
  lindsay: "best player as voted by the players", norris: "best defenseman (vote)", vezina: "best goalie (vote)", calder: "best rookie (vote)",
  selke: "best defensive forward (vote)", byng: "sportsmanship and skill (vote)", presidents: "best regular-season record",
  jennings: "goalies of the team that allows the fewest goals", adams: "coach of the year (vote)", smythe: "playoff MVP (vote)" };
const pct3 = (x) => x == null ? "–" : x.toFixed(3).replace(/^0/, "");
function statTroph(t, x){
  if (t === "vezina") return `<span><b>${x.v}</b> victoires</span><span>% arrêts <b>${pct3(x.sv)}</b></span><span>moy. <b>${x.gaa != null ? x.gaa.toFixed(2) : "–"}</b></span><span>projeté <b>${Math.round(x.proj)}</b> victoires</span>`;
  if (t === "rocket") return `<span><b>${x.b}</b> buts</span><span>${x.pts} pts</span><span>projeté <b>${Math.round(x.proj)}</b> buts</span>`;
  const pts = `<span><b>${x.pts}</b> pts (${x.b} B, ${x.a} A)</span>`, pj = `<span>projeté <b>${Math.round(x.proj)}</b> pts</span>`;
  if (t === "selke") return `${pts}<span>mises au jeu <b>${x.fo != null ? Math.round(x.fo * 100) + " %" : "–"}</b></span><span>+/- <b>${x.pm > 0 ? "+" : ""}${x.pm ?? "–"}</b></span>${x.rep_g || x.rep_f ? `<span>réputation : <b>${[x.rep_g ? `${x.rep_g} Selke` : "", x.rep_f ? `finaliste ${x.rep_f} fois` : ""].filter(Boolean).join(", ")}</b> (6 dernières saisons)</span>` : x.deja ? "<span><b>déjà gagné</b> (3 dernières saisons)</span>" : ""}${x.eqp != null ? `<span>son équipe gagne <b>${Math.round(x.eqp * 100)} %</b></span>` : ""}${pj}`;
  if (t === "byng") return `${pts}<span><b>${x.pim ?? 0}</b> min de pénalité</span>${pj}`;
  if (t === "lindsay") return `${pts}<span><b>${x.pj ? (x.pts / x.pj).toFixed(2).replace(".", EN ? "." : ",") : "–"}</b> pts/match</span><span>son équipe gagne <b>${x.eqp != null ? Math.round(x.eqp * 100) + " %" : "–"}</b></span>${pj}`;
  if (t === "hart" || t === "lindsay") return `${pts}<span>son équipe gagne <b>${x.eqp != null ? Math.round(x.eqp * 100) + " %" : "–"}</b></span>${pj}`;
  return `${pts}${x.toi ? `<span><b>${x.toi.toFixed(1)}</b> min/match</span>` : ""}${pj}`;
}
function poidsTroph(t, P){
  const pc = (x) => Math.round(x * 100) + " %";
  if (t === "norris") return `${pc(P.w)} points, ${pc(1 - P.w)} temps de glace`;
  // Lindsay : points, points par match et équipe, chaque poids en part du total
  if (t === "lindsay" && P.v != null){ const L = [["points", P.w], ["points par match", P.v], ["succès de l'équipe", P.u]];
    const tot = L.reduce((a, [, w]) => a + (w || 0), 0) || 1;
    return L.filter(([, w]) => w).map(([n, w]) => `${Math.round(w / tot * 100)} % ${n}`).join(", "); }
  if (t === "hart" || t === "lindsay") return `${pc(P.w)} points, ${pc(1 - P.w)} succès de l'équipe`;
  if (t === "byng") return `${pc(P.w)} points, ${pc(1 - P.w)} peu de pénalités`;
  // Version publique : chaque poids en part du total (en %), plus parlant qu'un coefficient
  const parts = (L) => { const tot = L.reduce((a, [, w]) => a + (w || 0), 0) || 1;
    return L.filter(([, w]) => w).map(([n, w]) => `${Math.round(w / tot * 100)} % ${n}`).join(", "); };
  if (PUBLIC && t === "vezina") return parts([["% d'arrêts", P.a], ["victoires", P.b], ["matchs joués", P.c]]);
  if (PUBLIC && t === "selke") return parts([["points", P.a], ["mises au jeu", P.b], ["+/-", P.c], ["réputation (Selke et places de finaliste des 6 dernières saisons)", P.d], ["équipe qui gagne", P.e]]);
  if (t === "vezina") return `% d'arrêts ×${P.a}, victoires ×${P.b}, matchs joués ×${P.c}`;
  if (t === "selke") return `points ×${P.a}, mises au jeu ×${P.b}, +/- ×${P.c}, réputation (Selke et places de finaliste des 6 dernières saisons) ×${P.d}${P.e != null ? `, équipe qui gagne ×${P.e}` : ""}`;
  if (t === "calder") return `points${P.d ? `, bonus défenseur ${P.d}` : ""}`;
  return "";
}
// Le vrai candidat (demande de Mitch, 10 nov. 2026) : le coach pour le Jack Adams, les gardiens pour le Jennings
const trophEqQui = (t, x) => t === "adams" ? (x.coach || "") : t === "jennings" ? (x.g || []).join(", ") : "";
const trophEqNom = (t, x) => trophEqQui(t, x) || nomEq(x.t);
// Le Conn Smythe (src/smythe.py) : des joueurs, pas des équipes. Ses chances = celles que le gagnant sorte de son
// équipe (Coupe, ou finale perdue) x sa part dans l'équipe (son rythme de points, ou le gardien n°1)
function smytheHTML(Ls, P){
  const el = $("#coupe"), mx = Math.max(...Ls.map(x => x.p), 0.01), serie = P?.mode === "series", nV = vpN("troph-smythe", 15, Ls.length);
  const lignes = Ls.slice(0, nV).map((x, i) => { const q = fenQui(x.id) || {};
    return `<div class="cp" data-pid="${x.id}" style="${eqV(x.t)}">
      <span class="rgn">${i + 1}</span><span class="wi-rond" style="${eqV(x.t)}">${plaqueIn(q.no || "", x.n, x.pos)}</span>
      <span class="nm">${nomP(x.n, "j")}<small>${nomEq(x.t)} · ${L("son équipe", "his team")} ${pc1(x.pe)} % · ${L("sa part", "his share")} ${Math.round(x.ps * 100)} %${x.pos === "G" ? (x.dep != null ? ` · ${Math.round(x.dep)} ${L("départs en séries attendus", "expected playoff starts")}` : "") : x.pts != null ? ` · ${L("projeté", "projected")} ${Math.round(x.pts)} pts ${L("en séries", "in the playoffs")}${serie && x.live != null ? ` (${x.live} ${L("faits", "so far")})` : ""}` : ""}</small></span>
      <span class="pc">${probP1(x.p)}${spark(x.h, false, null, spkP1, x.hm)}</span>
      <span class="barre"><i style="width:${(x.p / mx * 100).toFixed(1)}%"></i></span></div>`; }).join("");
  const txt = L(`Ses chances viennent de celles de son équipe (gagner la Coupe ou se rendre en finale : ${P ? Math.round(P.q * 100) : 10} % des gagnants depuis 1965 venaient du finaliste perdant) et de ses points attendus en séries par rapport à ses coéquipiers : ce qu'il a déjà fait en séries, plus son rythme pour les matchs qui restent à son équipe (sa saison, sa carrière, et surtout sa carrière en séries). Plus les séries avancent, plus ce qu'il fait en vrai prend toute la place.`,
    `His chances come from his team's (winning the Cup or reaching the Final: ${P ? Math.round(P.q * 100) : 10}% of winners since 1965 came from the losing finalist) and from his expected playoff points next to his teammates': what he has already done in the playoffs, plus his pace for his team's remaining games (his season, his career, and above all his playoff career). The deeper the playoffs go, the more his real numbers take over.`);
  const test = P ? `<div class="card cp-test"><h2>${L("Testé sur le passé", "Tested on the past")}</h2><div class="cp-resume"><div><b>${P.top1}/${P.n}</b><span>${L("gagnants qui étaient le favori de leur équipe", "winners who were their team's favourite")}</span></div>
      <div><b>${Math.round(Math.exp(P.ll) * 100)} %</b><span>${L("chance moyenne donnée au vrai gagnant (une saison de côté)", "average chance given to the real winner (one season held out)")}</span></div><div><b>${Math.round(Math.exp(P.ll_unif) * 100)} %</b><span>${L("en donnant la même part à tout le monde", "giving everyone the same share")}</span></div></div></div>` : "";
  el.innerHTML = `<div class="cp-tete cp-tr">${trTete("smythe")}<h2>Conn Smythe</h2><p>${L("Joueur le plus utile en séries (vote).", "Playoff MVP (vote).")} ${txt}</p></div><div class="cp-liste">${lignes}</div>${vpBtn("troph-smythe", nV, Ls.length)}${test}`;
}
document.addEventListener("click", (e) => { const r = e.target.closest?.("#coupe .cp[data-pid]"); if (r) ouvrirJoueur(r.dataset.pid); });
function trophEqHTML(t){
  const el = $("#coupe"), I = TROPH_EQ[t], E = D.coupe?.trophees_equipe;
  const LT = E?.[t];      // (pas « L » : ça cachait la fonction L() des textes FR/EN)
  if (!LT || !LT.length){ el.innerHTML = `<div class="card"><div class="vide">${I.nom} : arrive au prochain calcul.</div></div>`; return; }
  if (t === "smythe") return smytheHTML(LT, E.smythe_params);
  const mx = Math.max(...LT.map(x => x.p), 0.01);
  const MV = mvtListe(LT, x => x.t, x => x.p, x => x.dp);
  const lignes = LT.map((x, i) => `<div class="cp" data-c="${x.t}" style="${eqV(x.t)}">
      <span class="rgn">${i + 1}${mvtHTML(MV[x.t])}</span><img class="lg" src="${LOGO(x.t)}" alt="" loading="lazy">
      <span class="nm">${trophEqNom(t, x)}<small>${trophEqQui(t, x) ? nomEq(x.t) + " · " : ""}${t === "jennings" ? `${x.bc} buts accordés en ${x.pj} matchs, projeté ${x.proj}`
        : t === "adams" ? `${Math.round(x.pct * 100)} % des points projetés, attendu ${Math.round(x.attendu * 100)} % avant la saison`
        : `projeté ${Math.round(x.proj)} pts`}</small></span>
      <span class="pc">${probP1(x.p)}${ecartPc(x.dp)}${spark(x.h, false, null, spkP1, x.hm)}</span>
      <span class="barre"><i style="width:${(x.p / mx * 100).toFixed(1)}%"></i></span>${hierHTML(x.dp, x.raison)}</div>`).join("");
  const T = (E.tests?.[t] || []).filter(x => x.gagnant);
  let test = "";
  if (T.length){
    const top1 = T.filter(x => x.rang_stat === 1).length, top3 = T.filter(x => x.rang_stat && x.rang_stat <= 3).length;
    const rows = T.slice().reverse().map(x => `<tr><td>${x.saison.slice(0, 4)}-${x.saison.slice(6)}</td><td><img class="lgp" src="${LOGO(x.gagnant)}" alt="">${x.gagnant}</td>
        <td>${x.rang_stat ? x.rang_stat + "e" : "–"}</td><td><img class="lgp" src="${LOGO(x.meneur)}" alt="">${x.meneur || "–"}</td>${x.p != null ? `<td><b>${pc1(x.p)} %</b></td>` : "<td>–</td>"}</tr>`).join("");
    test = `<div class="card cp-test"><h2>Les gagnants, à pareille date</h2>
      <div class="cp-resume"><div><b>${top1}/${T.length}</b><span>gagnants déjà premiers à pareille date</span></div>
        <div><b>${top3}/${T.length}</b><span>dans le top 3 à pareille date</span></div><div><b>${T.length}</b><span>saisons testées</span></div></div>
      <div class="tbl"><table class="serre"><thead><tr><th>Saison</th><th>Gagnant</th><th>Son rang</th><th>Premier</th><th>% donné</th></tr></thead><tbody>${rows}</tbody></table></div></div>`;
  }
  const P = E.adams_params;
  ptReg("trophEq", { titre: I.nom, lib: EN ? TROPH_EN[t] : I.desc, sous: ptDate(), fichier: "trophee-" + t, texte: EN ? `The favorites: ${I.nom}` : `Les favoris : ${I.nom}`,      // ici, LT = la liste
    top: LT.slice(0, 5).map(x => ({ nom: trophEqNom(t, x), no: x.t, pos: "", coul: coul(x.t), gros: pc1(x.p) + (EN ? "%" : " %"),
      sous: (t === "jennings" ? `${x.bc} ${EN ? "goals against" : "buts accordés"}` : `${Math.round(x.proj ?? 0)} pts ${EN ? "projected" : "projetés"}`)
        + (x.dp && Math.abs(x.dp) >= 0.001 ? ` · ${x.dp > 0 ? "+" : "−"}${pc1(Math.abs(x.dp))} ${EN ? "pt since yesterday" : "pt depuis hier"}` : "") })) });
  const nC = D.coupe.n_sim.toLocaleString(LANG);
  const comment = t === "presidents" ? L(`Le % de ${nC} fins de saison simulées où l'équipe finit première au classement général.`, `The % of ${nC} simulated season endings where the team finishes first overall.`)
    : t === "jennings" ? L(`Le % de ${nC} fins de saison simulées où ses gardiens accordent le moins de buts.`, `The % of ${nC} simulated season endings where its goalies allow the fewest goals.`)
    : L(`C'est un vote : le % de ${nC} fins de saison simulées où les votants le choisissent.`, `It's a vote: the % of ${nC} simulated season endings where the voters pick him.`);
  el.innerHTML = `<div class="cp-tete cp-tr">${trTete(t)}<h2>${I.nom}</h2><p>${I.desc[0].toUpperCase() + I.desc.slice(1)}. ${comment}</p></div>${noteVeille(E.veille)}${ptHaut("trophEq", "Partager le top 5", "Share the top 5")}<div class="cp-liste">${lignes}</div>${PUBLIC ? `<a class="lien-plus" href="${CH.t}${t}/">${EN ? "Full page" : `Page du ${I.nom}`}</a>` : ""}${test}`;
}
// « ▲ 2,3 » + la raison : l'écart vient seulement des matchs d'hier (l'algo est le même des deux côtés)
// Filtre par équipe (What if, Salaires, Enforcers) : une rangée de pastilles. S[cle] = l'équipe choisie ("" = toutes).
function filtreEqHTML(cle, equipes){
  const actif = S[cle] || "";
  // « Mon club » (club.js) : sa pastille en premier
  const mc = window.ppClub?.() || "";
  if (mc && equipes.includes(mc)) equipes = [mc, ...equipes.filter(t => t !== mc)];
  return `<div class="eq-filtre" role="group" aria-label="${L("Filtrer par équipe", "Filter by team")}">${equipes.map(t =>
    `<button type="button" class="peq" data-fe="${cle}" data-t="${t}" aria-pressed="${t === actif}" style="--c:${palette(t).f};--ct:${palette(t).t};--cb:${palette(t).c};--df:${palette(t).d};--dt:${palette(t).dt};--dl:${palette(t).dl}" title="${NOMS_EQ[t] || t}">${t}</button>`).join("")}</div>`;
}
document.addEventListener("click", (e) => {
  const b = e.target.closest?.(".peq"); if (!b) return;
  const cle = b.dataset.fe;
  // PB Stats : plusieurs équipes à la fois (la loupe au complet)
  if (cle === "px_eq"){ const L0 = pbxListe(S.px_eq), t = b.dataset.t; S.px_eq = (L0.includes(t) ? L0.filter(x => x !== t) : [...L0, t]).join(","); S.px_n = ""; whatif(); return; }
  S[cle] = S[cle] === b.dataset.t ? "" : b.dataset.t;
  ({ fe_hof: () => hofOnglet(), fe_rum: () => rumOnglet(), fe_trx: () => trxOnglet(), fe_fa: () => faOnglet(), fe_wi: () => whatif(), fe_sal: () => salaires(), fe_enf: () => enforcers(), fe_prj: () => projections(), fe_duo: () => duos(), fe_gcr: () => gcrOnglet(), fe_arb: () => arbOnglet(), fe_coach: () => coachOnglet(), fe_pwr: () => pwrOnglet(), fe_forme: () => formeOnglet(), fe_dev: () => devOnglet(), fe_dna: () => dnaOnglet(), fe_tout: () => window.toutOnglet?.() })[cle]?.();
  // Garder la pastille choisie visible dans la rangée (sans faire sauter la page)
  const choisie = document.querySelector(`.peq[data-fe="${cle}"][aria-pressed="true"]`);
  if (choisie) choisie.parentElement.scrollLeft = choisie.offsetLeft - choisie.parentElement.clientWidth / 2;
});
// Écart avec hier : « +3 » vert si c'est mieux, « −2 » rouge si c'est pire. sens = -1 quand plus bas = mieux.
function ecartHTML(v, fmt, sens = 1, seuil = 0){
  if (v == null || isNaN(v) || Math.abs(v) <= seuil) return "";
  return `<span class="ecart ${v * sens > 0 ? "up" : "down"}" title="${L("Depuis hier", "Since yesterday")}">${v > 0 ? "+" : "−"}${fmt(Math.abs(v))}</span>`;
}
// Places gagnées (▲2, vert) ou perdues (▼1, rouge) depuis hier ; dr > 0 = il monte
function mvtHTML(dr){
  if (!dr) return "";
  return `<span class="mvt ${dr > 0 ? "up" : "down"}" title="${L("Places depuis hier", "Places since yesterday")}">${dr > 0 ? "▲" : "▼"}${Math.abs(dr)}</span>`;
}
// Rangs d'hier recalculés dans la liste affichée : valeur d'hier = valeur - écart. {clé: places gagnées}
function mvtListe(L, cle, val, ecart, sens = 1){
  const hier = L.filter(x => ecart(x) != null).map(x => [cle(x), val(x) - ecart(x)]).sort((a, b) => sens * (b[1] - a[1]));
  if (!hier.length) return {};
  const rgH = Object.fromEntries(hier.map(([k], i) => [k, i + 1])), out = {};
  L.forEach((x, i) => { if (rgH[cle(x)]) out[cle(x)] = rgH[cle(x)] - (i + 1); });
  return out;
}
// Écart en points de % sous le gros %, version publique (la version privée a déjà « ▲ 2,3 » + la raison)
function ecartPc(dp){
  if (!PUBLIC || dp == null) return "";
  return ecartHTML(dp * 100, (v) => v.toFixed(1).replace(".", EN ? "." : ",") + (EN ? " pts" : " pt"), 1, 0.05).replace('class="ecart', 'class="ecart bloc');
}
function hierHTML(dp, raison){
  if (dp == null) return "";
  if (PUBLIC) return "";     // version publique : l'écart est sous le % (ecartPc), la raison sert au suivi privé
  const v = dp * 100, cls = v >= 0.2 ? "up" : v <= -0.2 ? "down" : "";
  const txt = Math.abs(v) < 0.05 ? "=" : `${v > 0 ? "▲" : "▼"} ${Math.abs(v).toFixed(1).replace(".", EN ? "." : ",")}`;
  return `<span class="hier"><span class="dp ${cls}" title="Écart en points de % depuis le calcul d'hier">${txt}</span>${raison || ""}</span>`;
}
function noteVeille(V){
  if (PUBLIC || !V) return "";
  return `<p class="aide">Écarts depuis le calcul du ${new Date(V.jour + "T12:00").toLocaleDateString(LANG, { day: "numeric", month: "long" })}, avec le même algo des deux côtés : ils viennent seulement des matchs joués depuis.</p>${V.recalcul ? `<p class="note-veille">L'algo a changé depuis hier : les % d'hier ont été recalculés avec l'algo d'aujourd'hui, pour que l'écart affiché vienne des matchs et non du changement.</p>` : ""}`;
}
// Ted-Lindsay vs Hart : % que les deux votes ne choisissent pas le même joueur, et si oui, à qui va le Lindsay.
// Calculé dans les mêmes fins de saison simulées (voir trophees.simuler) : les deux votes regardent la même saison.
function duoHTML(U){
  if (!U || !U.top?.length) return "";
  const H = U.hist || {}, mx = Math.max(...U.top.map(x => x.p), 0.01);
  const lignes = U.top.map((x, i) => `<div class="cp" data-c="${x.eq}" style="${eqV(x.eq)}">
      <span class="rgn">${i + 1}</span><img class="lg" src="${LOGO(x.eq)}" alt="" loading="lazy">
      <span class="nm">${nomP(x.nom, U.g ? "g" : "j")}<small>${x.eq} · ${x.pts} pts · ${x.pj} matchs</small></span>
      <span class="pc">${probP1(x.p)}</span>
      <span class="barre"><i style="width:${(x.p / mx * 100).toFixed(1)}%"></i></span></div>`).join("");
  const rows = (H.saisons || []).slice().reverse().map(x => `<tr><td>${x.s.slice(0, 4)}-${x.s.slice(6)}</td><td>${x.hart}</td><td>${x.lindsay}</td></tr>`).join("");
  return `<div class="card cp-test duo"><h2>Pas le même gagnant que le Hart ?</h2>
    <div class="cp-resume"><div><b>${pc1(U.p_diff)}${EN ? "%" : " %"}</b><span>chance que le Ted-Lindsay aille à un autre joueur que le gagnant du Hart</span></div>
      <div><b>${H.diff ?? "–"}/${H.n ?? "–"}</b><span>saisons où c'est arrivé depuis 2009-10</span></div></div>
    <p class="aide">Si ce n'est pas le gagnant du Hart, qui ?</p><div class="cp-liste">${lignes}</div>
    <p class="aide">Pourquoi ça diffère : les journalistes (Hart) récompensent la valeur pour l'équipe, les buts, et parfois un gardien. Les joueurs (Lindsay) prennent le meilleur producteur : chaque fois, leur gagnant était 1er en points ou en points par match.</p>
    ${rows ? `<div class="tbl"><table class="serre"><thead><tr><th>Saison</th><th>Hart</th><th>Ted-Lindsay</th></tr></thead><tbody>${rows}</tbody></table></div>` : ""}</div>`;
}
// Toute la rangée d'une course aux trophées ouvre la fenêtre du joueur (pas seulement son nom ; Mitch, 20 nov. 2026)
document.addEventListener("click", (e) => {
  const r = e.target.closest?.("#coupe .tr[data-pid]");
  if (!r || !r.dataset.pid || e.target.closest("a,button")) return;
  ouvrirJoueur(r.dataset.pid);
});
// « Voir plus » sous les listes courtes (Mitch, 22 nov. 2026 : « je suis pas capable de mettre plus de joueurs » dans
// les trophées et les power rankings) : chaque liste part à sa taille d'avant, le bouton double, jusqu'au bout de ce
// que le calcul publie. VP garde combien on montre, par liste (le trophée ou la vue des power rankings).
const VP = {}, VP_R = { troph: () => trophees(), pwr: () => pwrOnglet() };
const vpN = (k, base, total) => Math.min(total, Math.max(base, VP[k] || base));
const vpBtn = (k, n, total) => n < total ? `<button class="lien-plus" data-vp="${k}" data-vpn="${Math.min(total, n * 2)}">${L(`Voir plus : +${Math.min(n, total - n)}`, `Show more: +${Math.min(n, total - n)}`)}</button>` : "";
document.addEventListener("click", (e) => { const b = e.target.closest?.("[data-vp]"); if (!b) return; VP[b.dataset.vp] = +b.dataset.vpn; VP_R[b.dataset.vp.split("-")[0]]?.(); });
function trophHTML(t){
  const el = $("#coupe"), B = D.trophees?.trophees?.[t], I = TROPH[t];
  if (!B){ el.innerHTML = `<div class="card"><div class="vide">Le ${I.nom} arrive au prochain calcul.</div></div>`; return; }
  if (!B.dispo){ el.innerHTML = `<div class="card"><div class="vide">${B.msg}</div></div>`; return; }
  const mx = Math.max(...B.top.map(x => x.p), 0.01);
  const TOUT = B.top.concat(B.suite || []), nV = vpN("troph-" + t, 10, TOUT.length);
  const lignes = TOUT.slice(0, nV).map((x, i) => `<div class="tr" data-c="${x.eq}" data-pid="${x.id ?? ""}" style="${eqV(x.eq)}">
      <span class="rgn" style="font:italic 800 18px/1 var(--f-display);color:var(--muted);text-align:center">${i + 1}${x.rang_av ? mvtHTML(x.rang_av - (i + 1)) : ""}</span>
      <span class="ph">${PUBLIC ? rondNo(x.no, x.nom, x.pos) : `<img src="${x.photo}" alt="" loading="lazy" onerror="this.remove()">`}</span>
      <span class="nm" style="font:800 19px/1.05 var(--f-display);text-transform:uppercase">${PUBLIC && x.slug ? `<a class="fiche" href="${CH.j}${x.slug}/">${nomP(x.nom, x.pos === "G" || t === "vezina" ? "g" : "j")}</a>` : nomP(x.nom, x.pos === "G" || t === "vezina" ? "g" : "j")}<small style="display:block;font:500 12px var(--f-body);color:var(--muted);text-transform:none;margin-top:3px">${x.eq}${x.pos ? " · " + (x.pos === "D" ? "Déf." : x.pos === "G" ? "Gardien" : "Avant") : ""} · ${x.pj} matchs</small></span>
      <span class="pc" style="font:italic 800 30px/.9 var(--f-display);text-align:right">${probP1(x.p)}${ecartPc(x.dp)}${spark(x.h, false, null, spkP1, x.hm)}</span>
      <span class="barre"><i style="width:${(x.p / mx * 100).toFixed(1)}%"></i></span>
      <span class="stat">${statTroph(t, x)}</span>
      ${hierHTML(x.dp, x.raison)}
    </div>`).join("") + vpBtn("troph-" + t, nV, TOUT.length) + (B.champ ? `<p class="aide" style="margin:6px 4px 10px"><b>${pc1(B.champ)} %</b> ${L(
      "pour un joueur qui n'est pas encore dans la course (à pareille date, le futur gagnant est souvent hors de la liste).",
      "for a player who isn't in the race yet (at this point of the season, the future winner is often off the list).")}</p>` : "");
  const T = (B.test || []).filter(x => x.gagnant);
  let test = "";
  if (T.length){
    const top3 = T.filter(x => x.rang_stat && x.rang_stat <= 3).length, top1 = T.filter(x => x.rang_stat === 1).length;
    const moy = T.reduce((a, x) => a + (x.p || 0), 0) / T.length;
    const rows = T.slice().reverse().map(x => `<tr><td>${x.saison.slice(0, 4)}-${x.saison.slice(6)}</td><td>${x.gagnant}</td>
        <td>${x.rang_stat ? x.rang_stat + "e" : "hors top"}${x.stat != null ? ` (${Math.round(x.stat)})` : ""}</td><td>${x.meneur} (${Math.round(x.stat_meneur)})</td>
        <td><b>${pc1(x.p)} %</b></td></tr>`).join("");
    test = `<div class="card cp-test"><h2>Les gagnants, à pareille date</h2>
      <p class="aide">Chaque saison depuis 2010-11, au même jour de saison qu'aujourd'hui, avec seulement ce qui était connu ce jour-là.</p>
      <div class="cp-resume"><div><b>${top1}/${T.length}</b><span>gagnants qui menaient déjà en ${I.stat}</span></div>
        <div><b>${top3}/${T.length}</b><span>dans le top 3 en ${I.stat} à pareille date</span></div>
        <div><b>${pc1(moy)} %</b><span>chance moyenne que la simulation leur donnait ce jour-là</span></div></div>
      <div class="tbl"><table class="serre"><thead><tr><th>Saison</th><th>Gagnant</th><th>Son rang</th><th>Meneur</th><th>% donné</th></tr></thead><tbody>${rows}</tbody></table></div></div>`;
  }
  const P = B.params || {};
  // Le mouvement depuis hier sur les images publiées : places gagnées / perdues et l'écart de % (demande de Mitch)
  const mvT = (x, i) => { const p = [], av = x.rang_av, rg = i + 1;
    if (av && av !== rg) p.push(`${av > rg ? "▲" : "▼"}${Math.abs(av - rg)}`);
    if (x.dp && Math.abs(x.dp) >= 0.001) p.push(`${x.dp > 0 ? "+" : "−"}${pc1(Math.abs(x.dp))} ${L("pt depuis hier", "pt since yesterday")}`);
    return p.length ? " · " + p.join(" ") : ""; };
  ptReg("troph", { titre: (EN ? "" : "Trophée ") + I.nom + (EN ? " Trophy" : ""), lib: EN ? TROPH_EN[t] : I.desc, sous: ptDate(), fichier: "trophee-" + t,
    texte: L(`Les favoris du trophée ${I.nom}`, `The ${I.nom} Trophy favorites`),
    top: B.top.slice(0, 5).map(x => ({ nom: x.nom, no: x.no, pos: x.pos ? posLab(x.nom, x.pos) : "", coul: coul(x.eq), gros: pcTxt(x.p),
      sous: `${x.eq} · ${t === "vezina" ? `${x.v} ${L("victoires", "wins")}` : t === "rocket" ? `${x.b} ${L("buts", "goals")}` : `${x.pts} pts`}${mvT(x, B.top.indexOf(x))}` })) });
  ptReg("troph20", { ...PT.troph, fichier: "trophee-" + t + "-top20", top: null,
    liste: TOUT.slice(0, 20).map((x, i) => ({ rg: i + 1, nom: x.nom, no: x.no, pos: x.pos ? posLab(x.nom, x.pos) : "", coul: coul(x.eq), gros: pcTxt(x.p), sous: x.eq + mvT(x, i) })) });
  // Ce que veut dire le %, jamais la recette (Mitch, 4 déc. 2026 : rien sur nos calculs sur le site public)
  const nS = D.trophees.n_sim.toLocaleString(LANG);
  const comment = t === "art" || t === "rocket" ? L(`Le % de ${nS} fins de saison simulées où il finit avec le plus de ${t === "art" ? "points" : "buts"}.`, `The % of ${nS} simulated season endings where he finishes with the most ${t === "art" ? "points" : "goals"}.`)
    : L(`C'est un vote : le % de ${nS} fins de saison simulées où les votants le choisissent.`, `It's a vote: the % of ${nS} simulated season endings where the voters pick him.`);
  el.innerHTML = `<div class="cp-tete cp-tr">${trTete(t)}<h2>${I.nom}</h2><p>${I.desc[0].toUpperCase() + I.desc.slice(1)}. ${comment}</p></div>
    ${noteVeille(B.veille)}${ptHaut("troph", "Partager le top 5", "Share the top 5").replace("</div>", TOUT.length > 5 ? ptHaut("troph20", "Top 20", "Top 20").replace('<div class="pt-top">', "") : "</div>")}<div class="cp-liste">${lignes}</div>${t === "lindsay" ? duoHTML(B.duo) : ""}${PUBLIC ? `<a class="lien-plus" href="${CH.t}${t}/">${EN ? "Full page" : `Page du trophée ${I.nom}`}</a>` : ""}${test}`;
}
// ---- Ticker « À surveiller ce soir » (src/ticker.py) : seulement les matchs du soir, change chaque jour ----
const TK_TAG = { serie: ["Série", "Streak"], seche: ["Sécheresse", "Drought"], blesse: ["Absent", "Out"], jalon: ["Jalon", "Milestone"],
                 equipe: ["Équipe", "Team"], prob: ["Prob", "Prob"], mouvement: ["Ça bouge", "Mover"], news: ["News", "News"] };
// Un mouvement vient d'une section : son étiquette = le nom de la stat PB (ou le nom de la section)
const TK_SEC = { trophees: ["Trophée", "Trophy"], coupe: ["Coupe", "Cup"], classement: ["Classement", "Standings"], projections: ["Pace", "Pace"],
                 salaires: ["PBMV", "PBMV"], enforcers: ["PBIR", "PBIR"], whatif: ["Era-Adj.", "Era-Adj."] };
function ticker(){
  const T = D?.ticker || [];
  document.querySelector(".ticker")?.remove();
  if (!T.length) return;
  const L2 = (fr, en) => EN ? en : fr;
  // « Nom : le fait » : le nom en gras, le fait en dessous (sans « : », tout va dans le fait)
  const items = T.map(x => {
    const txt = EN ? x.en : x.fr, sep = EN ? ": " : " : ", i = txt.indexOf(sep);
    const qui = i > 0 ? txt.slice(0, i) : "", quoi = i > 0 ? txt.slice(i + sep.length) : txt;
    const lib = (x.tag === "mouvement" && TK_SEC[x.sec]) || TK_TAG[x.tag] || ["", ""];
    // Une nouvelle : la carte est un lien vers l'article (nouvel onglet)
    // (texte d'un site externe : échappé)
    const esc = (t) => String(t || "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
    const tg = x.lien ? "a" : "span", lien = x.lien ? ` href="${esc(x.lien)}" target="_blank" rel="noopener nofollow"` : "";
    const q2 = x.lien ? esc(qui) : qui, b2 = x.lien ? esc(quoi) : quoi;
    return `<${tg} class="tk-it" data-c="${x.eq || ""}" style="${eqV(x.eq)}"${lien}><span class="tk-tag ${x.tag} ${x.sec || ""}">${L2(...lib)}</span>${q2 ? `<b>${q2}</b>` : ""}<span class="tk-x">${b2}</span></${tg}>`;
  }).join("");
  const nm = D?.matchs?.length || 0;
  const html = `<div class="ticker" role="marquee" aria-label="${L2("À surveiller ce soir", "Tonight's storylines")}"><div class="tk-hd"><span class="tk-lbl">${L2("À surveiller ce soir", "Tonight's storylines")}</span>${nm ? `<span class="tk-n">${nm} ${L2(nm > 1 ? "matchs" : "match", nm > 1 ? "games" : "game")}</span>` : ""}</div>
    <div class="tk-vue"><div class="tk-piste" style="--tk-duree:${Math.max(30, T.length * 6)}s">${items}${items}</div></div></div>`;
  const apres = document.querySelector("nav.menu") || document.querySelector("header.bug");
  apres?.insertAdjacentHTML("afterend", html);
  // Toucher le ticker le met en pause (un 2e toucher le repart) : pratique pour lire sur un cell
  document.querySelector(".ticker")?.addEventListener("click", (e) => e.currentTarget.classList.toggle("pause"));
}

// ---- What if : référence de tous les temps (ère d'aujourd'hui, 82 matchs) --------------------------------
// Calcul dans src/whatif.py : chaque saison ramenée au niveau offensif des 20 dernières saisons (ratio buts et
// ratio passes séparés, par match-joueur), puis à 82 matchs. Gardiens : 62 matchs (25+ joués) ou 24.
let WI = null, WI_ch = false;
const L = (fr, en) => EN ? en : fr;
const rangFr = (r) => r == null ? "–" : EN ? r + (/1[123]$/.test(String(r)) ? "th" : ({ 1: "st", 2: "nd", 3: "rd" })[String(r).slice(-1)] || "th") : r === 1 ? "1er" : r + "e";
// Modes : clé du top, liste (j = patineurs, g = gardiens), stat affichée, index réel/what if, index des rangs
const WI_MODES = {
  p:   { j: "j", nom: ["Points", "Points"], k: 3, rg: 4, u: ["pts", "pts"] },
  b:   { j: "j", nom: ["Buts", "Goals"], k: 1, rg: 0, u: ["buts", "goals"] },
  a:   { j: "j", nom: ["Passes", "Assists"], k: 2, rg: 2, u: ["passes", "assists"] },
  pm:  { j: "j", nom: ["+/-", "+/-"], k: 4, rg: 6, u: ["+/-", "+/-"] },
  ppg: { j: "j", nom: ["Points par match", "Points per game"], rg: 8, u: ["pts/match", "pts/game"] },
  gv:  { j: "g", nom: ["Gardiens : victoires", "Goalies: wins"], rg: 0, u: ["victoires", "wins"] },
  gsv: { j: "g", nom: ["Gardiens : % arrêts", "Goalies: save %"], rg: 2, u: ["% arrêts", "save %"] },
  gbpg:{ j: "g", nom: ["Gardiens : moyenne", "Goalies: GAA"], rg: 4, u: ["moyenne", "GAA"] },
  act: { j: "j", nom: ["Joueurs actuels", "Current players"], k: 3, rg: 4, u: ["pts", "pts"] },
  // Les meilleures saisons de l'histoire (demande de Mitch, 10 nov. 2026) : le top des saisons de points, avec l'année,
  // et les joueurs d'aujourd'hui insérés au rythme de leur saison en cours (sur 82 matchs, après 10 matchs)
  sr:  { j: "j", saisons: true, nom: ["Records : saisons", "Records: seasons"], u: ["pts", "pts"] },
  sw:  { j: "j", saisons: true, nom: ["Records : saisons PB Era-Adjusted", "Records: PB Era-Adjusted seasons"], u: ["pts", "pts"] },
  // Les records des gardiens (demande de Mitch, 11 nov. 2026) : les saisons de victoires, réelles et what if
  gsr: { j: "g", saisons: true, nom: ["Records gardiens", "Goalie records"], u: ["victoires", "wins"] },
  gsw: { j: "g", saisons: true, nom: ["Records gardiens PB Era-Adjusted", "Goalie records PB Era-Adjusted"], u: ["victoires", "wins"] } };
const sv3 = (x) => x == null ? "–" : x.toFixed(3).replace(/^0/, "");
const ppg2 = (x) => x == null ? "–" : x.toFixed(2).replace(".", EN ? "." : ",");
const bpg2 = (x) => x == null ? "–" : x.toFixed(2).replace(".", EN ? "." : ",");
const nW = (v) => v == null ? "–" : Math.round(v).toLocaleString(LANG);
const pmW = (v) => v == null ? "–" : (v > 0 ? "+" : "") + Math.round(v).toLocaleString(LANG);
function wiValeur(m, x){
  // [valeur what if, valeur réelle, rang what if, rang réel]
  if (m === "ppg") return [ppg2(x.ppg?.[1]), ppg2(x.ppg?.[0]), x.rg[9], x.rg[8]];
  if (m === "gv") return [nW(x.w[1]), nW(x.r[1]), x.rg[1], x.rg[0]];
  if (m === "gsv") return [sv3(x.sv[1]), sv3(x.sv[0]), x.rg[3], x.rg[2]];
  if (m === "gbpg") return [bpg2(x.bpg[1]), bpg2(x.bpg[0]), x.rg[5], x.rg[4]];
  const M = WI_MODES[m], f = m === "pm" ? pmW : nW;
  return [f(x.w[M.k]), f(x.r[M.k]), x.rg[M.rg + 1], x.rg[M.rg]];
}
// Chaque affichage de PB Stats a son numéro : un affichage plus vieux qui finit de charger après un plus récent ne
// dessine plus rien (avant : des taps rapides dans la loupe laissaient la liste d'un vieux choix, « 0 joueurs » ou
// « Chargement » pour toujours ; trouvé par le robot qui clique au hasard, 20 nov. 2026)
let WI_JETON = 0;
async function whatif(){
  const jeton = ++WI_JETON;
  const el = $("#whatif");
  if (S.wteq){
    // En haut, à la place de Réel / PB Era et Saison / Séries / Total (des choix de joueurs) : le choix du type, pour
    // revenir aux patineurs ou aux gardiens sans ouvrir la loupe
    $("#f-wir").innerHTML = `<div class="wir-3" role="group" aria-label="${L("Patineurs, gardiens ou équipes", "Skaters, goalies or teams")}">${[["j", L("Patineurs", "Skaters")], ["g", L("Gardiens", "Goalies")], ["e", L("Équipes", "Teams")], ["a", "PB Analytics"]]
      .map(([k, n]) => `<button type="button" data-px="px_t" data-pv="${k}" aria-pressed="${k === (S.wteq === "a" ? "a" : "e")}">${n}</button>`).join("")}</div>`;
    $("#f-wityp").innerHTML = "";
    pbxTiroir(null); return S.wteq === "a" ? statsAnalytics(el, jeton) : statsEquipes(el, jeton);
  }
  if (!WT()){
    if (WI_ch) return;
    WI_ch = true;
    el.innerHTML = `<div class="card"><div class="vide">${L("Chargement des carrières…", "Loading careers…")}</div></div>`;
    // Le chargement est partagé avec la fenêtre joueur (chargerWI : une seule fois, les boutons du haut avec)
    const ok = await chargerWI(); WI_ch = false;
    if (!ok){ el.innerHTML = `<div class="card"><div class="vide">${L("P.B Stats DB arrive au prochain calcul.", "P.B Stats DB arrives with the next update.")}</div></div>`; return; }
  }
  let mode = S.wi || "p";
  if (mode === "sr" || mode === "sw") mode = S.wir === "r" ? "sr" : "sw";
  if (mode === "gsr" || mode === "gsw") mode = S.wir === "r" ? "gsr" : "gsw";
  const M = WI_MODES[mode], q = nrm($("#wi-q").value), feq = S.fe_wi || "";
  // PB Stats au complet : la vue (tous les temps, une équipe, une saison, une décennie)
  // Les records (une ligne = une saison) : « Par saison » n'a pas de sens, il disparaît ; Par équipe et Par décennie
  // filtrent les records (Mitch, 14 nov. 2026 : « by decade marche pas »)
  const vue = M.saisons && S.wiv === "s" ? "" : S.wiv || "";
  // Réel ou PB Era-Adjusted (Mitch, 12 nov. 2026) : ce qui est en gros, ce qui classe ; l'autre reste en petit. En
  // premier dans la rangée pour qu'on le voie sans glisser.
  // Séries ou total : pas d'étirement à 82 (un parcours en séries n'a pas de longueur normale), donc 2 choix seulement :
  // Réel ou PB Era (sur ses vrais matchs). « PB Era · PJ réels » (le moteur de la loupe) n'a plus de raison d'être là.
  if (WIT() && S.wir === "e") S.wir = "";
  const R_ = S.wir === "r";
  // 3 choix (Mitch, 19 nov. 2026) : Réel, PB Era à 82 matchs (comme avant), PB Era sur ses vrais matchs (l'ère seulement)
  // (Mitch, 4 déc. 2026 : « le 82 PJ à droite au complet »)
  const wirC = WIT() ? [["r", L("Réel", "Real")], ["", "PB Era"]] : [["r", L("Réel", "Real")], ["e", L("PB Era · PJ réels", "PB Era · real GP")], ["", "PB Era · 82 PJ"]];
  $("#f-wir").innerHTML = `<div class="wir-3" role="group" aria-label="${L("Réel ou PB Era-Adjusted", "Real or PB Era-Adjusted")}">${wirC
    .map(([k, n]) => `<button type="button" data-wir="${k}" aria-pressed="${(S.wir || "") === k}">${n}</button>`).join("")}</div>`;
  $("#f-wityp").innerHTML = wiTypSel();
  $("#f-wiv").innerHTML = [["", L("Tous les temps", "All-time")], ["eq", L("Par équipe", "By team")], ["s", L("Par saison", "By season")], ["d", L("Par décennie", "By decade")]]
    .filter(([k]) => !(M.saisons && k === "s")).map(([k, n]) => `<button class="chip" data-wiv="${k}" aria-pressed="${k === vue}">${n}</button>`).join("");
  wiTiroir(vue, M);
  await wiNais();
  if (jeton !== WI_JETON) return;
  // La loupe au complet (PBX) : ses rangées, puis le moteur s'il est demandé
  const [catX] = await Promise.all([pbxCat(), pbsMeta()]);
  if (jeton !== WI_JETON) return;
  pbxTiroir(catX);
  if (pbxActif()) return pbxVue(el, q, jeton);
  // Le tableau complet ouvert sur P.B Stats DB : ses joueurs avec ces filtres (le moteur de la loupe, sans dessiner)
  if (window.CL_?.cle === "pbs") window.clPbsLignes?.();
  // Les équipes de la loupe, AVANT les vues de PB Stats au complet (avant : elles n'étaient faites qu'en « tous les
  // temps », et l'équipe choisie n'agissait pas par saison, décennie ou équipe ; Mitch, 14 nov. 2026)
  $("#fe-wi").innerHTML = filtreEqHTML("fe_wi", [...new Set(Object.values(WT().j).filter(x => x.act).map(x => x.eq))].filter(Boolean).sort());
  if (vue && !M.saisons) return pbsVue(el, vue, mode);
  let lignes = [];
  Object.assign(COTE, { n: (M.j === "g" ? WT().n_gardiens : WT().n_joueurs) || 0, inv: false });
  const joueAvec = (x) => (x.eqs || []).some(([t]) => t === feq);
  let avant = "";
  WI_REC = { d: null };
  if (M.saisons){
    let feqR = feq;
    if (vue === "eq"){
      const t = S.fe_wi || S.wieq, meta = await pbsMeta();
      if (jeton !== WI_JETON) return;
      if (!t){
        const eqs = (meta?.equipes || [...new Set(Object.values(WT().j).flatMap(x => (x.eqs || []).map(e => e[0])))]);
        const grille = (L_) => `<div class="vb-g">${L_.map(x => `<button class="vb-t" data-wieq="${x}">${villeBadge(x)}</button>`).join("")}</div>`;
        const act = eqs.filter(x => !VILLES[x]?.[2]).sort((a, b) => ville(a).localeCompare(ville(b))), anc = eqs.filter(x => VILLES[x]?.[2] || !VILLES[x]).sort((a, b) => ville(a).localeCompare(ville(b)));
        el.innerHTML = `<div class="cp-tete"><h2>${L("Records par équipe", "Records by team")}</h2><p>${L("Choisis une ville : les plus grosses saisons jouées avec elle.", "Pick a city: the biggest seasons played with it.")}</p></div>`
          + `<div class="card"><h3 class="vb-h">${L("Aujourd'hui", "Today")}</h3>${grille(act)}<h3 class="vb-h">${L("Les anciennes", "Former teams")}</h3>${grille(anc)}</div>`;
        ptListeTab("p-whatif"); return;
      }
      feqR = t;
      avant = `<div class="vb-choisie">${villeBadge(t)}<button class="chip" data-wieq="">${L("Changer de ville", "Change city")}</button></div>`;
    } else if (vue === "d"){
      const decs = [...new Set(Object.values(WT()[M.j] || {}).flatMap(x => (x.s || []).map(r => Math.floor(+String(r[0]).slice(0, 4) / 10) * 10)))].sort((a, b) => a - b);
      const d = S.wid != null && decs.includes(Number(S.wid)) ? Number(S.wid) : decs[decs.length - 1];
      WI_REC.d = d;
      avant = `<div class="row vb-dec">${decs.map(x => `<button class="chip" data-wid="${x}" aria-pressed="${x === d}">${x}</button>`).join("")}</div>`;
    }
    lignes = wiSaisons(mode, q, feqR);
  } else if (feq && q.length < 2){
    // Une équipe choisie : tous ses joueurs (carrière), classés selon le mode affiché
    const m = mode === "act" ? "p" : mode, t = mode === "act" ? "j" : M.j;
    // Classés selon ce qu'il a fait AVEC cette équipe (ses saisons chez elle) ; % d'arrêts et moyenne : sa carrière
    const v = (x) => wiAvecEq(m, t, x, feq) ?? (S.wir === "r" ? wiValeurNum(m, x) : wiNum(m, x)[0]);
    const avec = Object.entries(WT()[t]).filter(([, x]) => joueAvec(x) && (mode !== "act" || x.act) && v(x) != null);
    // L'équipe + le reste de la loupe (position, âge, classer par) ensemble
    lignes = (wiFiltre() && t === "j" ? wiFT(avec, ([, x]) => x.pos === "W" ? "L" : x.pos, ([i]) => i, ([, x]) => v(x), ([, x]) => x.r?.[0], new Date())
      : avec.sort((a, b) => m === "gbpg" ? v(a[1]) - v(b[1]) : v(b[1]) - v(a[1]))).slice(0, pbxN()).map(([i, x]) => wiLigne(m, t, i, x, feq));
  } else if (q.length >= 2){
    const tous = [...Object.entries(WT().j).map(([i, x]) => ["j", i, x]), ...Object.entries(WT().g).map(([i, x]) => ["g", i, x])]
      .filter(([, , x]) => nrm(x.n).includes(q) && (!feq || joueAvec(x))).slice(0, 60);
    lignes = tous.map(([t, i, x]) => wiLigne(t === "g" ? "gv" : "p", t, i, x));
    // Et tous les autres joueurs de l'histoire (docs/pbstats/index.json, chargé à la 1re recherche)
    if (!feq){
      if (!PBT().idx){ pbsIndex().then(ix => { if (ix && nrm($("#wi-q").value) === q) whatif(); }); }
      else {
        const deja = new Set(tous.map(([t, i]) => t + i));
        const autres = [...PBT().idx.j.map(r => ["j", r]), ...PBT().idx.g.map(r => ["g", r])]
          .filter(([t, r]) => !deja.has(t + r[0]) && nrm(r[1]).includes(q)).slice(0, 80);
        lignes = lignes.concat(autres.map(([t, r]) => t === "j"
          ? pbsLigne("j", null, r[0], r[1], r[2], r[3], r[9], nW(r[6]), "pts", `${L("réel", "real")} ${nW(r[7])} · ${r[4]}-${String(r[5] + 1).slice(2)}`)
          : pbsLigne("g", null, r[0], r[1], "G", r[2], r[8], nW(r[5]), L("vict.", "wins"), `${L("réel", "real")} ${nW(r[6])} · ${r[3]}-${String(r[4] + 1).slice(2)}`)));
      }
    }
  } else if (wiFiltre() && M.j === "j" && q.length < 2){
    // Le tiroir (position, âge, classer par) sur tous les temps : les joueurs de whatif.json (les meilleurs de l'histoire
    // dans chaque catégorie et tous les actifs), filtrés et classés ; l'âge = aujourd'hui
    const m = mode === "act" ? "p" : mode, aj = new Date();
    const stat = (x) => S.wir === "r" ? wiValeurNum(m, x) : wiNum(m, x)[0];
    lignes = wiFT(Object.entries(WT().j).filter(([, x]) => mode !== "act" || x.act), ([, x]) => x.pos === "W" ? "L" : x.pos, ([i]) => i, ([, x]) => stat(x), ([, x]) => x.r?.[0], aj)
      .slice(0, pbxN()).map(([i, x]) => wiLigne(m, "j", i, x).replace("</small>", `${wiAgeTxt(i, aj)}</small>`));
  } else if (mode === "act"){
    const k_ = S.wir === "r" ? "r" : "w";
    lignes = Object.entries(WT().j).filter(([, x]) => x.act).sort((a, b) => b[1][k_][3] - a[1][k_][3]).slice(0, pbxN()).map(([i, x]) => wiLigne("p", "j", i, x));
  } else {
    if (S.wir === "r"){
      // Classé par le vrai rang de tous les temps (calculé sur TOUS les joueurs, dans src/whatif.py)
      const rr = (x) => wiValeur(mode, x)[3] ?? 1e9;
      lignes = Object.entries(WT()[M.j]).filter(([, x]) => wiValeur(mode, x)[3] != null).sort((a, b) => rr(a[1]) - rr(b[1])).slice(0, pbxN()).map(([i, x]) => wiLigne(mode, M.j, i, x));
    } else lignes = (WT().top[mode] || []).map(i => wiLigne(mode, M.j, i, WT()[M.j][i])).filter(Boolean);
  }
  const R = WT().regles || {}, B = WT().base || {}, per = B.de ? `${B.de.slice(0, 4)}-${B.de.slice(6)} ${L("à", "to")} ${B.a.slice(0, 4)}-${B.a.slice(6)}` : "";
  const tete = `<div class="cp-tete">${titrePB("P.B Stats DB", L("Ajustées à l'ère d'aujourd'hui", "Era-adjusted"))}<p>${L(
    `Et si tous les joueurs de l'histoire avaient joué dans la même ligue, aujourd'hui ? Dans les années 80, il se marquait beaucoup plus de buts qu'aujourd'hui : 100 points en 1983, c'était plus facile que 100 points en 1999. Ici, chaque saison est ramenée au niveau de buts d'aujourd'hui (la moyenne des ${R.n_base} dernières saisons, ${per}) et à ${R.matchs} matchs, pour comparer les époques d'égal à égal. Le rang à gauche : son rang de tous les temps une fois ajusté. Entre parenthèses : son vrai rang. Touche un joueur pour voir le dos de sa carte, saison par saison.`,
    `What if every player in history had played in the same league, today? In the 80s, many more goals were scored than today: 100 points in 1983 was easier than 100 points in 1999. Here, every season is brought to today's scoring level (the average of the last ${R.n_base} seasons, ${per}) and to ${R.matchs} games, to compare eras on equal footing. The rank on the left: his all-time rank once adjusted. In parentheses: his real rank. Tap a player to see the back of his card, season by season.`)}</p></div>${lireHTML(L("ses points (ou buts, passes...) de carrière une fois ramenés à l'ère d'aujourd'hui.", "his career points (or goals, assists...) once brought to today's era."), false)}`;
  const teteS = M.saisons && M.j === "g" ? `<div class="cp-tete"><h2>${L("Records des gardiens : les plus grosses saisons", "Goalie records: the biggest seasons")}</h2><p>${mode === "gsr"
    ? L("Les saisons de gardien avec le plus de victoires de l'histoire de la ligue, avec l'année. Les gardiens d'aujourd'hui y sont insérés au rythme de leur saison en cours (après 10 matchs), étiré sur une saison complète de gardien no 1. Sous le nom : ses victoires, son % d'arrêts et sa moyenne cette saison-là.",
        "The goalie seasons with the most wins in league history, with the year. Today's goalies are slotted in at their current season's pace (after 10 games), stretched over a full season for a no. 1 goalie. Under the name: his wins, save % and GAA that season.")
    : L("Les mêmes saisons, ramenées à l'ère d'aujourd'hui et à une saison complète de gardien no 1 : les victoires d'un gardien des années 80, quand les buts pleuvaient, sont rajustées, comme son % d'arrêts.",
        "The same seasons, brought to today's era and to a full season for a no. 1 goalie: the wins of an 80s goalie, when goals were raining, are adjusted, like his save %.")}</p></div>`
    : M.saisons ? `<div class="cp-tete"><h2>${L("Records : les plus grosses saisons", "Records: the biggest seasons")}</h2><p>${mode === "sr"
    ? L("Les meilleures saisons de points de l'histoire de la ligue, avec l'année. Les joueurs d'aujourd'hui y sont insérés au rythme de leur saison en cours, étiré sur 82 matchs (après 10 matchs) : on voit où ils s'en vont s'ils gardent le rythme.",
        "The best point seasons in league history, with the year. Today's players are slotted in at their current season's pace, stretched over 82 games (after 10 games): you see where they're headed if they keep it up.")
    : L("Les mêmes saisons, ramenées au niveau offensif d'aujourd'hui et à 82 matchs : une saison de 1985, quand les buts pleuvaient, perd des points ; une saison de 2000, quand c'était serré, en gagne.",
        "The same seasons, brought to today's scoring level and to 82 games: a 1985 season, when goals were raining, loses points; a 2000 season, when it was tight, gains some.")}</p></div>` : "";
  const pied = `<p class="aide">${L(`${nW(WT().n_joueurs)} patineurs et ${nW(WT().n_gardiens)} gardiens, ${WT().n_saisons} saisons de la ligue (données publiques de la ligue).`, `${nW(WT().n_joueurs)} skaters and ${nW(WT().n_gardiens)} goalies, ${WT().n_saisons} league seasons (public league data).`)}${WT().complet === false ? L(" Les vieilles saisons se chargent encore : le classement sera complet dans quelques calculs.", " Older seasons are still loading: the ranking will be complete within a few updates.") : ""}</p>`;
  el.innerHTML = wiTypBand() + (teteS || tete) + avant + (lignes.join("") || `<div class="card"><div class="vide">${L("Aucun joueur trouvé.", "No player found.")}</div></div>`) + (q.length < 2 ? pbxPlusAvant(lignes.length) : "") + pied;
  ptListeTab("p-whatif");
}
// ---- Par saison (src/machine.py ; Mitch, 12 nov. 2026) : nos stats refaites sur les saisons passées, À PAREILLE DATE --
// docs/saisons/index.json dit quelles sections existent pour quelle saison ; les fichiers vivent à la racine du site.
// Une seule saison choisie pour toutes les sections de stats (S.sai, "" = la saison en cours) ; jamais les pages du soir.
const SAI_SEC = { enf: ["physique.json", () => { ENF = null; ENF_ch = false; }, () => enforcers()],
  duo: ["duos.json", () => { DUO = null; DUO_ch = false; }, () => duos()], arb: ["arbitres.json", () => { ARB = null; ARB_p = null; }, () => arbOnglet()],
  prj: ["projections.json", () => { PRJ = null; PRJ_ch = false; }, () => projections()], sal: ["salaires.json", () => { SAL = null; SAL_ch = false; }, () => salaires()],
  pwr: ["power.json", () => { PWR = null; PWR_p = null; }, () => pwrOnglet()], gcr: ["gcr.json", null, () => gcrOnglet()],
  cup: ["coupe.json", () => cupReset(), () => trophees()],
  // (Mitch, 4 déc. 2026 : la même rangée Saison partout) : ces trois-là n'existent que pour la saison en cours ; une saison
  // passée choisie ailleurs le dit clairement au lieu de montrer la saison en cours sans prévenir
  forme: ["forme.json", null, () => formeOnglet()], dna: ["dna.json", null, () => dnaOnglet()], dev: ["dev.json", null, () => devOnglet()],
  hof: ["hof.json", null, () => hofOnglet()] };
// La Coupe et les trophées d'une saison passée (src/machine.py, coupe_passee / trophees_passes) : on remplace D.coupe et
// D.trophees le temps qu'on la regarde ; « En cours » remet les vrais.
let CUP0 = null;
const cupReset = () => { if (CUP0){ D.coupe = CUP0.c; D.trophees = CUP0.t; CUP0 = null; } };
async function cupSai(){
  CUP0 = { c: D.coupe, t: D.trophees };
  const base = saiDossier(), ok = saiX()?.ok || [];
  const get = (f) => ok.includes(f) ? fetch(base + f + "?v=" + (D?.date || "")).then(r => r.ok ? r.json() : null).catch(() => null) : Promise.resolve(null);
  const [c, t] = await Promise.all([get("coupe.json"), get("trophees.json")]);
  D.coupe = c; D.trophees = t;
  trophees();
}
let SAI = null;
// Une saison passée se regarde à pareille date (par défaut) ou au complet (S.saiC : jusqu'au dernier match de la saison
// régulière, docs/saisons/<saison>/complete/, src/machine.py completes()).
const saiX = () => { const x = S.sai && SAI?.saisons?.[S.sai]; return !x ? null : S.saiC && x.complete?.ok?.length ? { ...x.complete, estComplete: true } : x; };
const saiDossier = () => new URL(EN ? "./" : "../", document.baseURI).href + `saisons/${S.sai}/` + (saiX()?.estComplete ? "complete/" : "");
const urlSai = (f) => S.sai && saiX()?.ok?.includes(f) ? saiDossier() + f : f;
const nomSai = (s) => `${s.slice(0, 4)}-${s.slice(6)}`;
const dateSai = (d) => d ? new Date(d + "T12:00:00").toLocaleDateString(LANG, { day: "numeric", month: "short" }) : "–";
// L'index des saisons passées, chargé une seule fois ; les sections l'attendent avant de choisir leur fichier
let SAI_p = null;
// Une saison passée choisie, mais pas refaite pour cette section : seulement le message (pas la saison en cours dessous)
async function saiNon(k, el){
  if (!S.sai) return false;
  await saiAttendre();
  const x = saiX();
  if (x && !(x.ok || []).includes(SAI_SEC[k][0])){ el.innerHTML = saiBandeau(k); clReg(k, [], CLF[k]?.mode || ""); return true; }   // (le tableau complet : vide aussi)
  return false;
}
const saiAttendre = () => SAI ? Promise.resolve(SAI) : (SAI_p || (SAI_p = fetch(new URL(EN ? "./" : "../", document.baseURI).href + "saisons/index.json?v=" + (D?.date || Date.now()))
  .then(r => r.ok ? r.json() : null).catch(() => null).then(x => (SAI = x || { saisons: {} }))));
async function saiRangees(){
  await saiAttendre();
  const L_ = Object.entries(SAI.saisons || {}).sort((a, b) => b[0].localeCompare(a[0]));
  for (const [k, [f]] of Object.entries(SAI_SEC)){
    const el = $("#sai-" + k); if (!el) continue;
    if (!L_.length){ el.hidden = true; continue; }
    const cours = (D?.date || "").slice(0, 4);
    el.hidden = false;
    el.innerHTML = `<span class="lbl">${L("Saison", "Season")}</span><button class="chip" data-sai="" aria-pressed="${!S.sai}">${L("En cours", "Current")}</button>`
      + L_.map(([s, x]) => { const ok = (x.ok || []).includes(f);
        return `<button class="chip${ok ? "" : " sai-non"}" data-sai="${s}" aria-pressed="${S.sai === s}"${ok ? "" : ` title="${L("Pas encore calculé pour cette saison", "Not computed for this season yet")}"`}>${nomSai(s)} <small>${L("au", "on")} ${dateSai(x.jour)}</small></button>`; }).join("");
  }
}
// La bande sous les contrôles : « Tu regardes 2024-25, au 12 nov. »
// Le texte de la bande + les 2 boutons « À pareille date / Saison complète »
function saiTexte(x){
  return x.estComplete ? L(`Saison ${nomSai(S.sai)} au complet : tous les matchs jusqu'au dernier de la saison régulière (${dateSai(x.jour)}).`,
                        `The full ${nomSai(S.sai)} season: every game up to the last one of the regular season (${dateSai(x.jour)}).`)
    : L(`Saison ${nomSai(S.sai)}, telle qu'on l'aurait calculée le ${dateSai(x.jour)} : seulement les matchs joués jusque-là.`, `The ${nomSai(S.sai)} season, as we would have computed it on ${dateSai(x.jour)}: only the games played up to then.`);
}
function saiBoutons(k){
  // Un interrupteur, comme Réel / PB Era-Adjusted : « À pareille date » <-> « Saison complète »
  const x0 = SAI?.saisons?.[S.sai], c = x0?.complete?.ok?.length, on = !!(S.saiC && c);
  return `<div class="sai-c" data-k="${k}"><button class="wir-t${c ? "" : " sai-non"}" data-saic role="switch" aria-checked="${on}"`
    + ` aria-label="${L("À pareille date ou saison complète", "Same date or full season")}"${c ? "" : ` title="${L("La saison complète se calcule au prochain calcul", "The full season is computed at the next update")}"`}>`
    + `<span class="${on ? "" : "on"}">${L("Au", "On")} ${dateSai(x0.jour)}</span><i aria-hidden="true"><b></b></i><span class="${on ? "on" : ""}">${L("Saison complète", "Full season")}</span></button></div>`;
}
function saiBandeau(k){
  const x = saiX(), f = SAI_SEC[k]?.[0];
  if (!x) return "";
  return (x.ok || []).includes(f) ? `<div class="sai-band">${saiTexte(x)}${saiBoutons(k)}</div>`
    : k === "gcr" ? `<div class="card"><div class="vide">${L(`Pas possible pour ${nomSai(S.sai)} : le PBGC a besoin du jeu-par-jeu détaillé des gardiens, récolté seulement depuis cette saison. Reviens à « En cours ».`,
        `Not possible for ${nomSai(S.sai)}: PBGC needs detailed goalie play-by-play, collected only since this season. Go back to "Current".`)}</div></div>`
    : k === "forme" ? `<div class="card"><div class="vide">${L(`Pas possible pour ${nomSai(S.sai)} : PB Heat % a besoin des feuilles de match complètes, récoltées seulement depuis cette saison. Reviens à « En cours ».`,
        `Not possible for ${nomSai(S.sai)}: PB Heat % needs full game sheets, collected only since this season. Go back to "Current".`)}</div></div>`
    : k === "dna" ? `<div class="card"><div class="vide">${L(`Le classement PB Player DNA de ${nomSai(S.sai)} n'existe pas à pareille date. Sa saison au complet est dans la fiche de chaque joueur (onglet PB Player DNA). Reviens à « En cours ».`,
        `The ${nomSai(S.sai)} PB Player DNA ranking doesn't exist on this date. Each player's full season is on his page (PB Player DNA tab). Go back to "Current".`)}</div></div>`
    : k === "hof" ? `<div class="card"><div class="vide">${L(`Pas possible pour ${nomSai(S.sai)} : PB HOF Probs se lit seulement aujourd'hui (on sait maintenant qui a été élu depuis). Reviens à « En cours ».`,
        `Not possible for ${nomSai(S.sai)}: PB HOF Probs only reads today (we now know who got in since). Go back to "Current".`)}</div></div>`
    : k === "dev" ? `<div class="card"><div class="vide">${L(`Pas possible pour ${nomSai(S.sai)} : PB Dev % suit les 5 premières saisons de chaque carrière, il se lit seulement aujourd'hui. Reviens à « En cours ».`,
        `Not possible for ${nomSai(S.sai)}: PB Dev % follows each career's first 5 seasons, it only reads as of today. Go back to "Current".`)}</div></div>`
    : `<div class="card"><div class="vide">${L(`Cette section n'est pas encore refaite pour ${nomSai(S.sai)}. Reviens à « En cours ».`, `This section isn't rebuilt for ${nomSai(S.sai)} yet. Go back to "Current".`)}</div>${saiBoutons(k)}</div>`;
}
// Le bouton « À pareille date / Saison complète » : même chose qu'un changement de saison
document.addEventListener("click", (e) => {
  const b = e.target.closest?.(".sai-c [data-saic]"); if (!b || b.classList.contains("sai-non")) return;
  S.saiC = !S.saiC;
  const k = b.closest(".sai-c").dataset.k, sec = SAI_SEC[k], el = b.closest("section")?.querySelector(":scope > div:not(.ctrls):not([hidden])");
  for (const [, reset] of Object.values(SAI_SEC)) reset && reset();
  saiRangees();
  if (sec?.[2] && (saiX()?.ok || []).includes(sec[0])) sec[2]();
  else if (el) el.innerHTML = saiBandeau(k);
});
document.addEventListener("click", (e) => {
  const b = e.target.closest?.(".sai-r [data-sai]"); if (!b) return;
  const avant = S.sai || ""; S.sai = b.dataset.sai;
  if (avant === S.sai) return;
  // (avant de refaire les rangées : le bouton touché est remplacé)
  const k = b.closest(".sai-r").id.slice(4), sec = SAI_SEC[k], el = b.closest("section")?.querySelector(":scope > div:not(.ctrls):not([hidden])");
  for (const [, reset] of Object.values(SAI_SEC)) reset && reset();      // [fichier, remise à zéro, affichage]
  saiRangees();
  if (sec?.[2] && (!S.sai || (saiX()?.ok || []).includes(sec[0]))) sec[2]();
  else if (el) el.innerHTML = saiBandeau(k);
});
setTimeout(saiRangees, 0);
// ---- PB Player DNA et PB Analytics (src/pbdna.py -> pbstats/dna/<saison>.json ; Mitch, 27 nov. 2026 : maquette
// « les barres », nom « PB Player DNA », et « ses stats dans un onglet de StatsDB appelé PB Analytics, joueurs et
// équipes ») ---------------------------------------------------------------------------------------------------
// Des rangs centiles (0 à 100, 100 = le meilleur) parmi les joueurs de la même position, saison par saison depuis
// 2023-24. Le site ne montre que les rangs et les valeurs ; la recette de la note reste dans le calcul.
let DNA_IDX = null, DNA_IDX_p = null, DNA_IDS = null;
const DNAS = {};
const chargerDnaIdx = () => DNA_IDX_p || (DNA_IDX_p = pbsGet("dna/index.json", "").then(d => { DNA_IDX = d; DNA_IDS = new Set((d?.ids || []).map(String)); return d; }).catch(() => null));
// La note PB Player DNA a une décimale (Mitch, 28 nov. 2026 : « 11 joueurs de 98 à 100, ça dit pas grand-chose ») ;
// les autres rangs centiles restent entiers
const dnaF = (v) => v == null ? "–" : (Math.round(v * 10) / 10).toFixed(1).replace(".", EN ? "." : ",");
const pbD = (v) => cent(v, 1);           // PB Player DNA est un rang centile : « 99,5e », jamais de %
const dnaTop = (dna, quoi_fr, quoi_en) => dna == null ? "" : dna >= 50 ? L(`Top ${dnaF(Math.max(0.1, 100 - dna))} % des ${quoi_fr}`, `Top ${dnaF(Math.max(0.1, 100 - dna))}% of ${quoi_en}`)
  : L(`${dnaF(dna)}e rang centile des ${quoi_fr}`, `${dnaF(dna)}th percentile among ${quoi_en}`);
const chargerDna = (sa) => DNAS[sa] || (DNAS[sa] = pbsGet(`dna/${sa}.json`, "").catch(() => null));
const dnaCoul = (p) => p == null ? "#5B6B82" : p >= 75 ? "#2FBF71" : p >= 60 ? "#8FCB4F" : p >= 40 ? "#FFB81C" : p >= 25 ? "#F08A3C" : "#E5484D";
const dnaSai = (x) => `${x.slice(2, 4)}-${x.slice(6)}`;
function dnaVal(c, v){
  if (v == null) return "–";
  const n = (x, d) => x.toLocaleString(LANG, { minimumFractionDigits: d, maximumFractionDigits: d });
  const sg = (x, d) => (x > 0 ? "+" : x < 0 ? "−" : "") + n(Math.abs(x), d);
  return c.f === "p1" ? n(v * 100, 1) + (EN ? "%" : " %") : c.f === "pm2" ? sg(v, 2) : c.f === "pm1" ? sg(v, 1) : c.f === "d1" ? n(v, 1) : n(v, 2);
}
// Une barre : le nom (et la valeur), la barre colorée, la médiane (ligne blanche), le rang ; dessous, ses autres saisons
function dnaBarre(nom, val, p, autres){
  return `<div class="dna-br"><span>${nom}${val ? `<small>${val}</small>` : ""}</span><span class="dna-bar"><i style="width:${p ?? 0}%;background:${dnaCoul(p)}"></i><u></u></span><b style="color:${dnaCoul(p)}">${cent(p)}</b>${autres
    ? `<span></span><span class="dna-dots">${autres.map(([sa, v]) => `<span>${dnaSai(sa)} <b style="color:${dnaCoul(v)}">${cent(v)}</b></span>`).join("")}</span>` : ""}</div>`;
}
async function dnaJoueur(id, p){
  p.innerHTML = `<div class="vide">${L("Chargement…", "Loading…")}</div>`;
  const ix = await chargerDnaIdx();
  const SS = (ix?.saisons || []).slice();
  const D = {}; await Promise.all(SS.map(async sa => { D[sa] = await chargerDna(sa); }));
  if (FEN.x?.id !== id) return;
  // Un gardien : ses rangs parmi les gardiens (Mitch, 27 nov. 2026 : « dans leur profil aussi, les goalies »)
  if (SS.some(sa => D[sa]?.g?.[id]) && !SS.some(sa => D[sa]?.j?.[id])) return dnaGardien(id, p, ix, SS, D);
  const ses = SS.filter(sa => D[sa]?.j?.[id]);
  if (!ses.length){ p.innerHTML = `<section class="fen-s"><p class="aide">${L("Pas assez de matchs dans nos données depuis 2023-24.", "Not enough games in our data since 2023-24.")}</p></section>`; return; }
  const sa = ses.includes(FEN.dnaS) ? FEN.dnaS : ses[ses.length - 1];
  const d = D[sa], r = d.j[id], C = d.cat, I = {}; C.forEach((c, i) => I[c.k] = i);
  const pos = r[1], dna = r[6];
  const posN = pos === "D" ? L("défenseurs", "defensemen") : L("attaquants", "forwards");
  const v = (k) => r[4][I[k]], pc = (k) => r[5][I[k]], nomC = (k) => L(C[I[k]].fr, C[I[k]].en);
  const autres = (k) => ses.length > 1 ? ses.map(s_ => [s_, D[s_].j[id][5][I[k]]]) : null;
  // Les valeurs brutes des stats de glace (5 c. 5, avantage, désavantage) restent cachées : seul le rang se montre
  const SANS_BRUT = new Set(["att5", "def5", "an", "dn"]);
  const barre = (k, dots = true) => dnaBarre(nomC(k), SANS_BRUT.has(k) ? "" : dnaVal(C[I[k]], v(k)), pc(k), dots ? autres(k) : null);
  const top = dnaTop(dna, posN, posN);
  const sel = `<select class="c3-m dna-s">${ses.map(s_ => `<option value="${s_}"${s_ === sa ? " selected" : ""}>${L("Saison", "Season")} ${s_.slice(0, 4)}-${s_.slice(6)}${s_ === ix.courante ? L(" (en cours)", " (current)") : ""}</option>`).join("")}</select>`;
  const grp = (n, ks) => `<div class="dna-g">${n}</div>` + ks.map(k => barre(k)).join("");
  const G = d.groupes || {};
  const ctx = ["qoc", "qot"].map(k => `<div><small>${nomC(k)}</small><b style="color:${dnaCoul(pc(k))}">${pc(k) ?? "–"}</b></div>`).join("");
  const det = [["prod", ["a260", "t60", "tan60"]], ["sans", ["rec60", "tb60", "mee60", "rev60"]], ["disc", ["pp60", "pt60", "mj"]]]
    .map(([g, ks]) => `<div class="dna-g">${L(G[g][0], G[g][1])}</div>` + ks.map(k => barre(k, false)).join("")).join("");
  p.innerHTML = `<section class="fen-s"><h3>PB Player DNA <em>${L("saison", "season")} ${dnaSai(sa)} · ${r[3]} ${L("PJ", "GP")}</em></h3>${ses.length > 1 ? sel : ""}
      ${chiffresHTML()}<div class="dna-big"><b style="color:${dnaCoul(dna)}">${cent(dna, 1)}</b><span><strong>PB Player DNA</strong>${top}<br>${L("Rang centile : 100 = le meilleur, la ligne blanche = la médiane.", "Percentile rank: 100 = the best, the white line = the median.")}</span></div>
      ${grp(L(G.cinq[0], G.cinq[1]), ["att5", "def5"])}${grp(L(G.spec[0], G.spec[1]), ["an", "dn"])}${grp(L(G.prod[0], G.prod[1]), ["fin", "b60", "a160", "ch60"])}${grp(L(G.disc[0], G.disc[1]), ["disc"])}
      <div class="dna-g">${L(G.ctx[0], G.ctx[1])}</div><div class="dna-ctx">${ctx}</div>
      <p class="aide">${L("Contexte : la qualité des adversaires et des coéquipiers qu'il a eus à 5 contre 5 (100 = les plus forts).", "Context: the quality of the opponents and teammates he played with at 5-on-5 (100 = the strongest).")}</p></section>
    <section class="fen-s"><h3>${L("Le détail", "The details")} <em>${L("rang centile", "percentile")}</em></h3>${det}
      <p class="aide">${L("Toutes les stats de la ligue dans P.B Stats DB, PB Analytics.", "Every player in P.B Stats DB, PB Analytics.")}</p></section>`;
  p.querySelector(".dna-s")?.addEventListener("change", (e) => { FEN.dnaS = e.target.value; dnaJoueur(id, p); });
}

function dnaGardien(id, p, ix, SS, D){
  const ses = SS.filter(sa => D[sa]?.g?.[id]);
  const sa = ses.includes(FEN.dnaS) ? FEN.dnaS : ses[ses.length - 1];
  const d = D[sa], r = d.g[id], C = d.gcat, I = {}; C.forEach((c, i) => I[c.k] = i);
  const G = d.ggroupes || {}, dna = r[6];
  const v = (k) => r[4][I[k]], pc = (k) => r[5][I[k]], nomC = (k) => L(C[I[k]].fr, C[I[k]].en);
  const autres = (k) => ses.length > 1 ? ses.map(s_ => [s_, D[s_].g[id][5][I[k]]]) : null;
  // Les buts sauvés vs attendu sont tirés de notre PBxG : le rang seulement, comme les stats de glace des patineurs
  const SANS_BRUT = new Set(["gsax60", "gsax5", "gpk", "qxg"]);
  const barre = (k, dots = true) => dnaBarre(nomC(k), SANS_BRUT.has(k) ? "" : dnaVal(C[I[k]], v(k)), pc(k), dots ? autres(k) : null);
  const top = dnaTop(dna, "gardiens", "goalies");
  const sel = `<select class="c3-m dna-s">${ses.map(s_ => `<option value="${s_}"${s_ === sa ? " selected" : ""}>${L("Saison", "Season")} ${s_.slice(0, 4)}-${s_.slice(6)}${s_ === ix.courante ? L(" (en cours)", " (current)") : ""}</option>`).join("")}</select>`;
  const grp = (g, ks, dots = true) => `<div class="dna-g">${L(G[g][0], G[g][1])}</div>` + ks.map(k => barre(k, dots)).join("");
  const ctx = ["charge", "qxg"].map(k => `<div><small>${nomC(k)}</small><b style="color:#fff">${pc(k) ?? "–"}</b></div>`).join("");
  p.innerHTML = `<section class="fen-s"><h3>PB Player DNA <em>${L("saison", "season")} ${dnaSai(sa)} · ${r[3]} ${L("PJ", "GP")}</em></h3>${ses.length > 1 ? sel : ""}
      ${chiffresHTML()}<div class="dna-big"><b style="color:${dnaCoul(dna)}">${cent(dna, 1)}</b><span><strong>PB Player DNA</strong>${top}<br>${L("Rang centile : 100 = le meilleur, la ligne blanche = la médiane.", "Percentile rank: 100 = the best, the white line = the median.")}</span></div>
      ${grp("arr", ["gsax60", "gsax5", "gpk"])}${grp("dang", ["svd", "svm", "svl"])}${grp("const", ["qs", "reb"])}
      <div class="dna-g">${L(G.ctx[0], G.ctx[1])}</div><div class="dna-ctx">${ctx}</div>
      <p class="aide">${L("Contexte : combien de tirs il reçoit et leur danger moyen (100 = le plus). Pas bon ou mauvais en soi : ça dit la défense devant lui.",
        "Context: how many shots he faces and their average danger (100 = the most). Not good or bad by itself: it describes the defense in front of him.")}</p></section>`;
  p.querySelector(".dna-s")?.addEventListener("change", (e) => { FEN.dnaS = e.target.value; dnaJoueur(id, p); });
}

// La section In House « PB Player DNA » (docs/dna.json, src/pbdna.py inhouse ; la courbe : src/courbes.py « dna ») :
// les meilleurs, ou PB's Biggest Gainers / Biggest Fallers (les plus gros changements depuis hier), par position et
// par équipe, avec la courbe jour après jour comme les autres sections
let DNAJ = null, DNAJ_p = null;
const chargerDnaJ = () => DNAJ_p || (DNAJ_p = fetch(urlSai("dna.json") + "?v=" + (D?.date || Date.now())).then(r => r.ok ? r.json() : null).then(d => (DNAJ = d)).catch(() => null));
const DNA_RES = { F: [["ATT 5", "ATT 5"], ["DÉF 5", "DEF 5"], ["BUTS", "GOALS"]], D: [["ATT 5", "ATT 5"], ["DÉF 5", "DEF 5"], ["A1", "A1"]], G: [["SVA", "GSAX"], ["%DANG", "SV%HD"], ["DQ", "QS"]] };
const dnaEcart = (x) => x.h?.length > 1 && x.h[x.h.length - 2] != null ? x.dna - x.h[x.h.length - 2] : null;
async function dnaOnglet(){
  const el = $("#dna");
  if (await saiNon("dna", el)) return;
  if (!DNAJ){ el.innerHTML = `<div class="card"><div class="vide">${L("Chargement…", "Loading…")}</div></div>`; await chargerDnaJ(); }
  const v = S.dna_v || "top", pos = S.dna_pos || "F", feq = S.fe_dna || "";
  const tete = `<div class="cp-tete">${titrePB("PB Player DNA", v === "up" ? "PB's Biggest Gainers" : v === "down" ? "PB's Biggest Fallers" : L("Top 100", "Top 100"))}<p>${L(
    "Le profil complet de chaque joueur en une note : son rang parmi les joueurs de sa position (100 = le meilleur), à partir de tout ce qu'il fait sur la glace cette saison. Touche un joueur pour voir son profil au complet.",
    "Every player's full profile in one score: his rank among players at his position (100 = the best), from everything he does on the ice this season. Tap a player for his full profile.")}</p></div>`;
  if (!DNAJ?.joueurs){ el.innerHTML = tete + `<div class="card"><div class="vide">${L("Arrive au prochain calcul.", "Coming with the next update.")}</div></div>`; return; }
  $("#f-dna").innerHTML = [["top", ["Les meilleurs", "The best"]], ["up", ["Biggest Gainers", "Biggest Gainers"]], ["down", ["Biggest Fallers", "Biggest Fallers"]]]
    .map(([k, n]) => `<button class="chip big" data-dnav="${k}" aria-pressed="${v === k}">${L(...n)}</button>`).join("");
  // « Tous » (Mitch, 4 déc. 2026) : les 3 positions dans une liste. La note reste le rang dans sa position (un 95 chez
  // les D = un 95 chez les attaquants : le top 5 % à son poste) ; une stat précise se trie sur sa vraie valeur, toute la
  // ligue ensemble (les patineurs : les gardiens n'ont pas ces stats)
  const TT = pos === "T";
  $("#f-dna-pos").innerHTML = [["T", ["Tous", "All"]], ["F", ["Attaquants", "Forwards"]], ["D", ["Défenseurs", "Defensemen"]], ["G", ["Gardiens", "Goalies"]]]
    .map(([k, n]) => `<button class="chip" data-dnap="${k}" aria-pressed="${pos === k}">${L(...n)}</button>`).join("");
  // La stat affichée et triée (Mitch, 28 nov. 2026 : « un truc déroulant que je peux choisir la stat affichée et
  // trier ») : PB Player DNA, ou n'importe quel rang centile du profil (les mêmes que l'onglet PB Player DNA de la fiche,
  // tirés de la saison en cours de P.B Stats DB, PB Analytics)
  const ix = await chargerDnaIdx(), sa = ix?.courante || ix?.saisons?.[ix.saisons.length - 1];
  const dS = sa ? await chargerDna(sa) : null;
  const C = (pos === "G" ? dS?.gcat : dS?.cat) || [], I = {}; C.forEach((c, i) => I[c.k] = i);
  const R0 = (pos === "G" ? dS?.g : dS?.j) || {};
  const GR = (pos === "G" ? dS?.ggroupes : dS?.groupes) || {};
  const st = S.dna_st && I[S.dna_st] != null ? S.dna_st : "_dna";
  const ord = S.dna_ord === "asc" ? "asc" : "desc";
  const opts = [["_dna", "PB Player DNA"]].concat(Object.keys(GR).filter(g => C.some(c => c.grp === g)).flatMap(g =>
    C.filter(c => c.grp === g).map(c => [c.k, `${L(GR[g][0], GR[g][1])} · ${L(c.fr, c.en)}`])));
  $("#f-dna-st").innerHTML = `<select id="dna-st" class="c3-m">${opts.map(([k, t]) => `<option value="${k}"${k === st ? " selected" : ""}>${t}</option>`).join("")}</select>
    <select id="dna-ord" class="c3-m"><option value="desc"${ord === "desc" ? " selected" : ""}>${L("Du meilleur au pire", "Best to worst")}</option><option value="asc"${ord === "asc" ? " selected" : ""}>${L("Du pire au meilleur", "Worst to best")}</option></select>`;
  // Tous + une stat : le sens de la vraie valeur (plus = mieux ? les revirements, non) : lu sur les rangs eux-mêmes
  let sens = 1;
  if (TT && st !== "_dna"){ let c_ = 0; for (const r_ of Object.values(R0)){ const v_ = r_?.[4]?.[I[st]], p_ = r_?.[5]?.[I[st]]; if (v_ != null && p_ != null) c_ += v_ * (p_ - 50); } sens = c_ < 0 ? -1 : 1; }
  const rangPos = (x) => R0[String(x.id)]?.[5]?.[I[st]] ?? null;
  const vraie = (x) => { const v_ = R0[String(x.id)]?.[4]?.[I[st]]; return v_ == null ? null : sens * v_; };
  const pcS = (x) => st === "_dna" ? x.dna : TT ? (x.pos === "G" ? null : vraie(x)) : rangPos(x);
  const brut = (x) => { const r_ = R0[String(x.id)]; return st === "_dna" || !r_ ? "" : dnaVal(C[I[st]], r_[4][I[st]]); };
  const tous = Object.values(DNAJ.joueurs).filter(x => TT || x.pos === pos);
  // Un joueur échangé a « DET,MTL » : une pastille par équipe, et il sort sous ses deux équipes
  const eqs_ = (x) => String(x.eq || "").split(",").filter(Boolean);
  $("#fe-dna").innerHTML = filtreEqHTML("fe_dna", [...new Set(tous.flatMap(eqs_))].sort());
  const q = nrm($("#dna-q")?.value || ""); $("#dna-q").placeholder = L("Chercher un joueur", "Search a player"); xgMaj("dna");
  let J = tous.filter(x => (!feq || eqs_(x).includes(feq)) && (q.length < 2 || nrm(x.n).includes(q)) && xgOk("dna", x, x.pos === "G"));
  if (v === "top" || st !== "_dna") J = J.filter(x => pcS(x) != null).sort((a, b) => ord === "asc" ? pcS(a) - pcS(b) : pcS(b) - pcS(a));
  else J = J.filter(x => dnaEcart(x)).sort((a, b) => v === "up" ? dnaEcart(b) - dnaEcart(a) : dnaEcart(a) - dnaEcart(b));
  // La stat choisie dans le menu (autre que PB Player DNA) : sa colonne dans le tableau complet
  clReg("dna", J, pos, st === "_dna" ? null : { k: "st", fr: (opts.find(o => o[0] === st) || [])[1] || st, v: pcS, h: TT ? (x => brut(x) || "–") : null });
  J = J.slice(0, 100);
  // Les places gagnées depuis hier : sur le classement complet de la position (pas filtré par équipe)
  const mv = v === "top" && !feq && st === "_dna" && ord === "desc" ? mvtListe(J, x => x.id, x => x.dna, dnaEcart) : {};
  const no = (x) => (typeof fenPrj === "function" && fenPrj(x.id)?.no) || "";
  const R_ = (x) => DNA_RES[x.pos === "G" ? "G" : x.pos === "D" ? "D" : "F"];
  // (Mitch, 28 nov. 2026 : « les emblèmes, tout est différent des autres sections » : le même gabarit que PB Heat %,
  // les mini-barres centrées sur la médiane de sa position, le gros chiffre et son abréviation, « avant », la courbe)
  const mini = (x) => `<span class="fo-mini">${x.m.map((p_, i) => formeBarre(L(...R_(x)[i]), p_ == null ? 0 : (p_ - 50) / 25)).join("")}</span>`;
  const posTxt = (x) => x.pos === "G" ? L("Gardien", "Goalie") : x.pos === "D" ? L("Défenseur", "Defenseman") : L("Attaquant", "Forward");
  const av = (x) => { const e_ = dnaEcart(x); return e_ ? ` · ${L("avant", "was")} ${dnaF(x.dna - e_)}` : ""; };
  const spk = (x) => x.h?.length > 1 ? spark(x.h, false, L("Jour après jour depuis le début de la saison", "Day by day since the start of the season"), dnaF, x.hm) : "";
  const eqN = Object.entries(parEq(tous, x => eqs_(x)[eqs_(x).length - 1], x => x.dna)).map(([t, a]) => ({ t, v: topMoy(a, 3), txt: n1(topMoy(a, 3)) }));
  el.innerHTML = tete + lireHTML(L("son PB Player DNA : son rang parmi les joueurs de sa position (100 = le meilleur, 50 = la médiane).", "his PB Player DNA: his rank among players at his position (100 = the best, 50 = the median)."))
    + eqClassementHTML(eqN, L("la moyenne de ses 3 meilleurs", "average of its top 3")) + (J.length ? J.map((x, k) => `<div class="wi-l wi-r dna-l" data-pid="${x.id}" style="${eqV(x.eq)}"><span class="rg">${k + 1}${mvtHTML(mv[x.id])}</span><span class="wi-rond" style="${eqV(x.eq)}">${plaqueIn(no(x), x.n, x.pos)}</span>
      <span class="nm">${nomP(x.n, x.pos === "G" ? "g" : "j")}<small>${x.eq} · ${posTxt(x)} · ${x.pj} ${L("matchs", "games")}</small>${mini(x)}</span>
      ${st === "_dna" ? `<span class="v">${pbD(x.dna)}${AB("PBDNA")}<small>${L("PB Player DNA · rang centile", "PB Player DNA · percentile")}${av(x)}</small>${spk(x)}</span>`
        : TT ? `<span class="v">${brut(x) || "–"}${AB(L(...(AN_AB[st] || [st.toUpperCase()])))}<small>${L(C[I[st]].fr, C[I[st]].en)} · ${cent(rangPos(x))} ${L("à son poste", "at his position")} · DNA ${dnaF(x.dna)}</small></span>`
        : `<span class="v">${cent(pcS(x))}${AB(L(...(AN_AB[st] || [st.toUpperCase()])))}<small>${L(C[I[st]].fr, C[I[st]].en)}${brut(x) ? ` · ${brut(x)}` : ""} · DNA ${dnaF(x.dna)}</small></span>`}</div>`).join("")
    : `<div class="card"><div class="vide">${v === "top" ? L("Personne ici.", "Nobody here.") : L("Pas encore de changement depuis hier : la courbe commence aujourd'hui.", "No change since yesterday yet: the curve starts today.")}</div></div>`)
    + `<p class="aide">${L("Mis à jour le", "Updated")} ${dateCourte(DNAJ.maj)}. ${L("Tous les rangs, toutes les saisons : P.B Stats DB, PB Analytics.", "Every rank, every season: P.B Stats DB, PB Analytics.")}</p>`;
}
document.addEventListener("click", (e) => {
  const c = e.target.closest?.("#p-dna [data-dnav], #p-dna [data-dnap]");
  if (c){ if (c.dataset.dnav){ S.dna_v = c.dataset.dnav; if (S.dna_v !== "top") S.dna_st = "_dna"; } else { S.dna_pos = c.dataset.dnap; S.fe_dna = ""; } dnaOnglet(); return; }
  const r = e.target.closest?.("#dna .dna-l[data-pid]");
  if (r) ouvrirJoueur(r.dataset.pid, "dna");
});
document.addEventListener("change", (e) => {
  if (e.target.id === "dna-st"){ S.dna_st = e.target.value; if (S.dna_st !== "_dna") S.dna_v = "top"; dnaOnglet(); }
  else if (e.target.id === "dna-ord"){ S.dna_ord = e.target.value; dnaOnglet(); }
});

// StatsDB, PB Analytics : les mêmes rangs pour toute la ligue, joueurs ou équipes, triables (comme StatsDB Équipes)
// Les abréviations des cases (fr, en)
const AN_AB = { _dna: ["DNA"], att5: ["ATT 5"], def5: ["DÉF 5", "DEF 5"], an: ["AN", "PP"], dn: ["DN", "PK"], fin: ["FIN"], b60: ["B/60", "G/60"],
  a160: ["A1/60"], a260: ["A2/60"], ch60: ["CH/60"], t60: ["T/60", "S/60"], tan60: ["TAN/60", "PPS/60"], rec60: ["REC", "TK"], tb60: ["TB", "BLK"],
  mee60: ["MÉ", "HIT"], rev60: ["REV", "GV"], pp60: ["PPROV", "PD"], pt60: ["PPRISES", "PT"], disc: ["DISC"], mj: ["MJ", "FO"], qoc: ["ADV", "QOC"],
  qot: ["COÉQ", "QOT"], xgf5: ["XGF"], xga5: ["XGA"], xgp5: ["XG%"], chf60: ["CHF"], cha60: ["CHA"], xgan: ["AN", "PP"], xgdn: ["DN", "PK"],
  gard: ["GARD", "GOAL"], gsax60: ["SVA/60", "GSAX/60"], gsax5: ["SVA 5", "GSAX 5"], gpk: ["SVA DN", "GSAX PK"], svd: ["%DANG", "SV%HD"],
  svm: ["%MOY", "SV%MD"], svl: ["%FAIB", "SV%LD"], qs: ["DQ", "QS"], reb: ["REB"], charge: ["T/60", "SA/60"], qxg: ["DANGER"], rec: ["REC", "TK"], tb: ["TB", "BLK"], mee: ["MÉ", "HIT"], rev: ["REV", "GV"], ppm: ["PPROV", "PD"], ptm: ["PPRISES", "PT"] };
const AN_PREM = { j: ["_dna", "att5", "def5", "an", "dn", "fin", "b60", "a160", "ch60", "disc"], g: ["_dna", "gsax60", "gsax5", "gpk", "svd", "svm", "svl", "qs", "reb"], e: ["xgp5", "xgf5", "xga5", "chf60", "cha60", "xgan", "xgdn", "fin", "gard"] };
VP_R.an = () => whatif();
async function statsAnalytics(el, jeton){
  const ix = await chargerDnaIdx();
  if (jeton !== WI_JETON) return;
  if (!ix?.saisons?.length){ el.innerHTML = `<div class="card"><div class="vide">${L("PB Analytics arrive au prochain calcul.", "PB Analytics arrives with the next update.")}</div></div>`; return; }
  const sa = ix.saisons.includes(S.an_s) ? S.an_s : ix.courante || ix.saisons[ix.saisons.length - 1];
  const d = await chargerDna(sa);
  if (jeton !== WI_JETON || !d) return;
  const q = ["e", "g"].includes(S.an_q) ? S.an_q : "j", pos = S.an_p === "D" ? "D" : "F";
  const C = q === "e" ? d.ecat : q === "g" ? d.gcat : d.cat, I = {}; C.forEach((c, i) => I[c.k] = i);
  const G = (q === "g" ? d.ggroupes : d.groupes) || {};
  const grpOk = Object.keys(G).filter(g => C.some(c => c.grp === g));
  const grp = grpOk.includes(S.an_g) ? S.an_g : "";
  const ks = grp ? C.filter(c => c.grp === grp).map(c => c.k) : AN_PREM[q];
  const st = (S.an_st && (S.an_st === "_dna" ? q !== "e" : I[S.an_st] != null)) ? S.an_st : q !== "e" ? "_dna" : "xgp5";
  const ord = S.an_ord || "desc";
  const rows = q !== "e" ? Object.entries(q === "g" ? (d.g || {}) : d.j).filter(([, r]) => q === "g" || r[1] === pos).map(([id, r]) => ({ id, n: r[0], t: r[2], gp: r[3], v: r[4], p: r[5], dna: r[6] }))
    : Object.entries(d.e).map(([t, r]) => ({ id: t, n: `${villeNom(t)} ${eqSurnom(t)}`.trim(), t, gp: r[0], v: r[1], p: r[2] }));
  const pcR = (x, k) => k === "_dna" ? x.dna : x.p[I[k]];
  const L_ = rows.filter(x => pcR(x, st) != null).sort((a, b) => ord === "asc" ? pcR(a, st) - pcR(b, st) : pcR(b, st) - pcR(a, st)).concat(rows.filter(x => pcR(x, st) == null));
  const nV = vpN("an", 50, L_.length);
  const sel = (id_, opts, cur) => `<select id="${id_}" class="c3-m">${opts.map(([k, t]) => `<option value="${k}"${k === cur ? " selected" : ""}>${t}</option>`).join("")}</select>`;
  const ctl = `<div class="eqs-ctl">${sel("an-q", [["j", L("Patineurs", "Skaters")], ["g", L("Gardiens", "Goalies")], ["e", L("Équipes", "Teams")]], q)}
    ${sel("an-s", ix.saisons.slice().reverse().map(x => [x, `${x.slice(0, 4)}-${x.slice(6)}`]), sa)}
    ${q === "j" ? sel("an-p", [["F", L("Attaquants", "Forwards")], ["D", L("Défenseurs", "Defensemen")]], pos) : ""}
    ${sel("an-g", [["", q !== "e" ? "PB Player DNA" : L("L'essentiel", "The essentials")], ...grpOk.map(g => [g, L(G[g][0], G[g][1])])], grp)}</div>`;
  const nomK = (k) => k === "_dna" ? "PB Player DNA" : L(C[I[k]].fr, C[I[k]].en);
  const AB = (k) => { const x = AN_AB[k]; return x ? L(x[0], x[1] || x[0]) : k.toUpperCase(); };
  const cases = (x) => `<span class="pxs" style="--n:${Math.min(ks.length, 10)}">${ks.slice(0, 10).map(k => { const p_ = pcR(x, k);
    return `<span class="pxc${k === st ? " on" : ""}" data-anst="${k}" title="${nomK(k)}"><b style="color:${dnaCoul(p_)}">${k === "_dna" ? cent(p_, 1) : cent(p_)}</b><small>${AB(k)}</small></span>`; }).join("")}</span>`;
  const big = (x) => { const p_ = pcR(x, st); const raw = st === "_dna" ? "" : dnaVal(C[I[st]], x.v[I[st]]);
    return `<span class="v"><b style="color:${dnaCoul(p_)}">${st === "_dna" ? cent(p_, 1) : cent(p_)}</b><small>${raw ? raw + " · " : ""}${nomK(st)}</small></span>`; };
  const lignes = L_.slice(0, nV).map((x, i) => `<div class="wi-l wi-r eqs-l an-l" role="button" tabindex="0" data-c="${x.t}" ${q !== "e" ? `data-anj="${x.id}"` : `data-ane="${x.t}"`} style="${eqV(x.t)}">
      <span class="rg">${i + 1}</span><img class="lg" src="${LOGO(x.t)}" alt="" loading="lazy" onerror="this.style.visibility='hidden'">
      <span class="nm">${echapper(x.n)}<small>${x.t} · ${x.gp} ${L("PJ", "GP")}</small></span>${big(x)}<span class="pxz">${cases(x)}</span></div>`).join("") + vpBtn("an", nV, L_.length);
  el.innerHTML = `<div class="cp-tete">${titrePB("P.B Stats DB", `PB Analytics · ${nomK(st)}`)}<p>${L(
    `Rangs centiles de la saison ${sa.slice(0, 4)}-${sa.slice(6)} : 100 = le meilleur${q === "j" ? ` parmi les ${pos === "D" ? "défenseurs" : "attaquants"}` : q === "g" ? " parmi les gardiens" : " des 32 équipes"}. Touche une case pour classer sur cette stat, une 2e fois pour l'ordre inverse.${q !== "e" ? " Touche un joueur pour son PB Player DNA." : ""}`,
    `Percentile ranks for ${sa.slice(0, 4)}-${sa.slice(6)}: 100 = the best${q === "j" ? ` among ${pos === "D" ? "defensemen" : "forwards"}` : q === "g" ? " among goalies" : " of the 32 teams"}. Tap a box to rank on that stat, again to flip the order.${q !== "e" ? " Tap a player for his PB Player DNA." : ""}`)}</p></div>${ctl}`
    + (lignes || `<div class="card"><div class="vide">${L("Rien ici.", "Nothing here.")}</div></div>`);
}
document.addEventListener("change", (e) => {
  const t = e.target; if (!t?.id?.startsWith?.("an-")) return;
  const k = { "an-q": "an_q", "an-s": "an_s", "an-p": "an_p", "an-g": "an_g" }[t.id]; if (!k) return;
  S[k] = t.value; if (k === "an_q"){ S.an_st = ""; S.an_g = ""; } VP.an = 0; whatif();
});
document.addEventListener("click", (e) => {
  const c = e.target.closest?.("[data-anst]");
  if (c){ e.preventDefault(); e.stopPropagation(); const k = c.dataset.anst;
    if (k === S.an_st || (!S.an_st && k === "_dna")) S.an_ord = (S.an_ord || "desc") === "desc" ? "asc" : "desc"; else { S.an_st = k; S.an_ord = ""; }
    whatif(); return; }
  const r = e.target.closest?.("#whatif .an-l");
  if (!r) return;
  if (r.dataset.anj && typeof ouvrirJoueur === "function") ouvrirJoueur(r.dataset.anj, "dna");
  else if (r.dataset.ane && typeof ouvrirEquipe === "function") ouvrirEquipe(r.dataset.ane);
}, true);

// ---- StatsDB Équipes (src/pbstats_equipes.py -> pbstats/e.json ; Mitch, 27 nov. 2026 : « un choix Équipes à côté des
// joueurs et des gardiens », groupes « Tout », affichage « comme les joueurs ») -------------------------------------
// Chaque saison d'équipe depuis 1917-18 : une carte (rang, logo, nom, saison, la stat en gros) avec ses cases dessous :
// la 1re rangée = la base (fiche, buts), la 2e = le groupe choisi (par match, unités spéciales, physique, nos stats PB).
// Toucher une case classe la liste sur cette stat (une 2e fois : l'ordre s'inverse). Toucher une équipe de la saison en
// cours ouvre sa page sur ses tirs (la carte des tirs : leurs tirs et ceux contre eux).
let EQS = null, EQS_p = null;
VP_R.eqs = () => whatif();
const chargerEqs = () => EQS_p || (EQS_p = pbsGet("e.json", "").then(d => (EQS = d)).catch(() => null));
const EQS_BASE = ["pj", "v", "d", "dp", "nul", "pts", "ppct", "bp", "bc", "dif"];
const EQS_BAS = new Set(["d", "dp", "bc", "bcm", "tcm", "bdn", "rev", "xgc", "pwr"]);      // plus bas = mieux
function eqsF(c, v){
  if (v == null) return "–";
  const n = (x, d) => x.toLocaleString(LANG, { minimumFractionDigits: d, maximumFractionDigits: d });
  return c.f === "p1" ? n(v * 100, 1) + (EN ? "%" : " %") : c.f === "d2" ? n(v, 2) : c.f === "d1" ? n(v, 1)
    : c.f === "pm" ? (v > 0 ? "+" : v < 0 ? "−" : "") + n(Math.abs(v), 0) : c.f === "pm1" ? (v > 0 ? "+" : v < 0 ? "−" : "") + n(Math.abs(v), 1) : n(v, 0);
}
const EQS_AB = { pj: ["PJ", "GP"], v: ["V", "W"], d: ["D", "L"], dp: ["DP", "OTL"], nul: ["N", "T"], pts: ["PTS", "PTS"], ppct: ["%PTS", "PTS%"],
  bp: ["BP", "GF"], bc: ["BC", "GA"], dif: ["DIF", "DIFF"], bpm: ["BP/M", "GF/G"], bcm: ["BC/M", "GA/G"], tpm: ["T/M", "S/G"], tcm: ["TC/M", "SA/G"],
  tirp: ["%T", "SH%"], arr: ["%ARR", "SV%"], an: ["AN%", "PP%"], dn: ["DN%", "PK%"], ban: ["BAN", "PPG"], bdn: ["BDN", "PPGA"], mj: ["MJ%", "FO%"],
  mee: ["MÉ", "HIT"], tb: ["TB", "BLK"], rev: ["REV", "GV"], rec: ["REC", "TK"], xgp: ["XGP", "XGF"], xgc: ["XGC", "XGA"], xgd: ["XGD", "XGD"],
  fin: ["FIN", "FIN"], gard: ["GARD", "GOAL"], pwr: ["PWR", "PWR"] };
async function statsEquipes(el, jeton){
  if (!EQS){ el.innerHTML = `<div class="card"><div class="vide">${L("Chargement des équipes…", "Loading teams…")}</div></div>`; await chargerEqs(); }
  if (jeton !== WI_JETON) return;
  if (!EQS?.lignes?.length){ el.innerHTML = `<div class="card"><div class="vide">${L("Les saisons d'équipe arrivent au prochain calcul.", "Team seasons arrive with the next update.")}</div></div>`; return; }
  const C = {}; EQS.cat.forEach(c => C[c.k] = c);
  const sc = EQS.saison, saisons = [...new Set(EQS.lignes.map(l => l[1]))].sort().reverse();
  if (S.eqs_s == null) S.eqs_s = sc;
  const grp = S.eqs_g || (S.eqs_s === "" || S.eqs_s < "20232024" ? "match" : "pb");
  const st = C[S.eqs_st] ? S.eqs_st : "pts", c = C[st];
  const bas = EQS_BAS.has(st), ord = S.eqs_ord || (bas ? "asc" : "desc");
  const nomS = (x) => `${x.slice(0, 4)}-${x.slice(6)}`;
  const eqsT = [...new Set(EQS.lignes.map(l => l[0]).filter(Boolean))].sort();
  let L_ = EQS.lignes.filter(l => (!S.eqs_s || l[1] === S.eqs_s) && (!S.eqs_t || l[0] === S.eqs_t));
  const v = (l) => l[3 + c.i];
  L_ = L_.filter(l => v(l) != null).sort((a, b) => ord === "asc" ? v(a) - v(b) : v(b) - v(a)).concat(L_.filter(l => v(l) == null));
  const nV = vpN("eqs", 50, L_.length);
  const sel = (id, opts, cur) => `<select id="${id}" class="c3-m">${opts.map(([k, t]) => `<option value="${k}"${k === cur ? " selected" : ""}>${t}</option>`).join("")}</select>`;
  const G = EQS.groupes || {};
  const ctl = `<div class="eqs-ctl">${sel("eqs-s", [["", L("Tous les temps", "All-time")], ...saisons.map(x => [x, nomS(x)])], S.eqs_s)}
    ${sel("eqs-t", [["", L("Toutes les équipes", "All teams")], ...eqsT.map(t => [t, t])], S.eqs_t || "")}
    ${sel("eqs-g", Object.entries(G).filter(([k]) => k !== "base").map(([k, n]) => [k, L(n[0], n[1])]), grp)}</div>`;
  const ab = (k) => (EQS_AB[k] || [k, k])[EN ? 1 : 0];
  const cases = (l, ks) => { const cs = ks.filter(k => C[k]); if (!cs.length) return "";
    return `<span class="pxs" style="--n:${cs.length}">${cs.map(k => `<span class="pxc${k === st ? " on" : ""}" data-eqst="${k}" title="${L(C[k].fr, C[k].en)}"><b>${eqsF(C[k], l[1] < C[k].depuis ? null : l[3 + C[k].i])}</b><small>${ab(k)}</small></span>`).join("")}</span>`; };
  const ks2 = EQS.cat.filter(x => x.grp === grp).map(x => x.k).slice(0, 10);
  // Toucher une équipe ouvre sa page (Mitch, 27 nov. 2026 : « quand on clique sur un nom d'équipe ça nous amène à la
  // page, partout ») ; un club disparu (Nordiques, Whalers, Maroons…) a sa page profil (eqDispBatir). « ses tirs › »
  // ouvre directement la carte des tirs.
  const lignes = L_.slice(0, nV).map((l, i) => `<div class="wi-l wi-r eqs-l" role="button" tabindex="0" data-c="${l[0]}" data-eqt="${l[0]}" data-eqoo="apercu" data-eqso="${l[1] === sc ? l[0] : ""}" style="${eqV(l[0])}">
      <span class="rg">${i + 1}</span><img class="lg" src="${LOGO(l[0])}" alt="" loading="lazy" onerror="this.style.visibility='hidden'">
      <span class="nm">${echapper(l[2] || nomEq(l[0]))}<small>${nomS(l[1])}${l[1] === sc ? ` · <b class="eqs-tir">${L("ses tirs ›", "shot chart ›")}</b>` : ""}</small></span>
      <span class="v"><b>${eqsF(c, v(l))}</b><small>${L(c.fr, c.en)}</small></span>
      <span class="pxz">${cases(l, EQS_BASE)}${cases(l, ks2)}</span></div>`).join("") + vpBtn("eqs", nV, L_.length);
  const dep = c.depuis > "19171918" ? ` · <span class="st-dep">${L("comptée depuis", "counted since")} ${nomS(c.depuis)}</span>` : "";
  el.innerHTML = `<div class="cp-tete">${titrePB("P.B Stats DB", `${L("Équipes", "Teams")} · ${L(c.fr, c.en)}${dep}`)}<p>${L(
    `Chaque saison d'équipe depuis 1917-18 (saison régulière), ${S.eqs_s ? nomS(S.eqs_s) : L("tous les temps", "all-time")}. Touche une case pour classer sur cette stat, une 2e fois pour l'ordre inverse. PBxG : nos buts attendus, depuis 2023-24.`,
    `Every team season since 1917-18 (regular season), ${S.eqs_s ? nomS(S.eqs_s) : "all-time"}. Tap a box to rank on that stat, again to flip the order. PBxG: our expected goals, since 2023-24.`)}</p></div>${ctl}`
    + (lignes || `<div class="card"><div class="vide">${L("Aucune équipe ici.", "No team here.")}</div></div>`);
}
document.addEventListener("change", (e) => {
  const t = e.target; if (!t?.id?.startsWith?.("eqs-")) return;
  if (t.id === "eqs-s") S.eqs_s = t.value; else if (t.id === "eqs-t") S.eqs_t = t.value; else if (t.id === "eqs-g") S.eqs_g = t.value;
  VP.eqs = 0; whatif();
});
document.addEventListener("click", (e) => {
  const c = e.target.closest?.("[data-eqst]");
  if (c){ e.preventDefault(); e.stopPropagation(); const k = c.dataset.eqst;
    if (k === (S.eqs_st || "pts")){ const cour = S.eqs_ord || (EQS_BAS.has(k) ? "asc" : "desc"); S.eqs_ord = cour === "asc" ? "desc" : "asc"; }
    else { S.eqs_st = k; S.eqs_ord = ""; }
    whatif(); return; }
  const r = e.target.closest?.("#whatif .eqs-l[data-eqt]");
  if (!r || typeof ouvrirEquipe !== "function") return;
  if (e.target.closest(".eqs-tir") && r.dataset.eqso) ouvrirEquipe(r.dataset.eqso, "tirs");
  else ouvrirEquipe(r.dataset.eqt, r.dataset.eqoo || "apercu");
}, true);

// ---- PB Stats au complet (src/whatif.py, exporter ; Mitch, 12 nov. 2026) -------------------------------------
// Tous les joueurs de l'histoire, découpés en petits fichiers (docs/pbstats/) lus seulement quand on les regarde :
// la recherche (index), une équipe (eq/MTL.json), une saison (s/19811982.json), une décennie (d/1980.json), une fiche
// complète (p/<id % 64>.json, ajoutée à WT() pour réutiliser la carte habituelle). Publié une seule fois, à la racine.
const PBS = { idx: null, eq: {}, s: {}, d: {}, meta: null };
const PBS_URL = () => new URL(EN ? "./" : "../", document.baseURI).href + "pbstats/";
// ---- Saison / Séries / Total (Mitch, 26-27 nov. 2026 : « les stats de séries partout », « toggle saison, séries pis
// total ») : src/whatif.py series() publie docs/pbstats/po/ (les séries) et docs/pbstats/tot/ (saison + séries), au
// MÊME format que docs/pbstats/, chacun avec son whatif.json. S.wityp ("" | "po" | "tot") choisit le dossier : toute la
// page PB Stats (tous les temps, records, équipes, saisons, décennies, recherche), l'onglet Carrière de la fenêtre joueur
// et l'Histoire de la page d'équipe suivent. WI reste TOUJOURS la saison régulière (la fenêtre joueur s'en sert pour
// trouver un joueur) ; WT() = ce qu'on affiche. Le PB Era des séries = l'ère seulement, ses vrais matchs (pas de 82).
const WIX = {}, WIX_p = {};
const PBS_TYP = { po: null, tot: null };          // null = pas encore vérifié ; false = pas encore publié
const PBST = { "": PBS, po: { idx: null, eq: {}, s: {}, d: {}, meta: null }, tot: { idx: null, eq: {}, s: {}, d: {}, meta: null } };
const WIT = () => (S.wityp === "po" || S.wityp === "tot") && PBS_TYP[S.wityp] ? S.wityp : "";
const WT = () => WIT() ? WIX[WIT()] || null : WI;
const PBT = () => PBST[WIT()];
const WI_TYPES = () => [["", L("Saison régulière", "Regular season")], ["po", L("Séries", "Playoffs")], ["tot", L("Total", "Total")]];
// Les séries sont-elles publiées ? (meta.json de chaque dossier, une fois) : sinon l'option reste grisée
let PBS_TYP_p = null;
const wiTypDispo = () => PBS_TYP_p || (PBS_TYP_p = Promise.all(["po", "tot"].map(t => fetch(PBS_URL() + t + "/meta.json?v=" + (D?.date || Date.now()))
  .then(r => r.ok ? r.json() : null).catch(() => null).then(m => { PBS_TYP[t] = !!m?.saisons?.length; }))));
// Un interrupteur à 3 positions (Mitch, 27 nov. 2026 : « toggle saison, séries pis total »), dehors à côté de
// Réel / PB Era, comme lui : le même dans PB Stats, la Carrière d'un joueur et l'Histoire d'une équipe.
// Pas encore publié (la récolte des séries prend quelques calculs) : grisé, « bientôt ».
const wiTypSel = () => `<div class="wir-3 wi-typ" role="group" aria-label="${L("Saison régulière, séries ou total", "Regular season, playoffs or total")}">${WI_TYPES()
  .map(([k, n]) => `<button type="button" data-wityp="${k}" aria-pressed="${k === WIT()}"${k && !PBS_TYP[k] ? ` disabled title="${L("Bientôt : la récolte des séries est en cours", "Soon: playoff stats are being collected")}"` : ""}>${k === "" ? L("Saison", "Season") : n}</button>`).join("")}</div>`;
// La bande sous les contrôles quand on regarde les séries ou le total
const wiTypBand = () => !WIT() ? "" : `<div class="sai-band">${WIT() === "po"
  ? L("Séries éliminatoires seulement. PB Era : ramené à l'ère d'aujourd'hui, sur ses vrais matchs de séries.", "Playoffs only. PB Era: brought to today's era, over his real playoff games.")
  : L("Total : saison régulière + séries additionnées. PB Era : ramené à l'ère d'aujourd'hui, sur ses vrais matchs.", "Total: regular season + playoffs added up. PB Era: brought to today's era, over his real games.")}${WT()?.complet === false
  ? L(" Les vieilles séries se chargent encore : complet dans quelques calculs.", " Older playoffs are still loading: complete within a few updates.") : ""}</div>`;
// index, meta, s/, eq/, d/ : du dossier choisi ; p/ (les fiches) : seulement quand on le demande (pbsFiche)
const PBS_TYPE_RE = /^(index|meta)\.json$|^(s|eq|d|x)\//;
const pbsGet = async (ch, typ = PBS_TYPE_RE.test(ch) ? WIT() : "") => { const r = await fetch(PBS_URL() + (typ ? typ + "/" : "") + ch + "?v=" + ((typ ? WIX[typ] : WI)?.maj || "")); if (!r.ok) throw new Error(ch); return r.json(); };
// ---- Le tiroir de PB Stats (Mitch, 14 nov. 2026 : « PB Stats triable dans tous les sens, et par âge ; dans la loupe,
// toutes les catégories : équipe, position, saison, ère, âge ; et quoi on regarde ») : maquette approuvée. Dans le tiroir
// de la loupe : QUI (équipe, position, âge) et QUOI (classer par : la stat du haut, les matchs ou l'âge ; l'ordre).
// L'âge vient de docs/pbstats/naissances.json (src/whatif.py naissances()) : pendant la saison choisie (au 1er février),
// sinon aujourd'hui. Les filtres marchent dans toutes les vues de patineurs : tous les temps, par équipe, par saison,
// par décennie (les gardiens gardent leurs propres classements).
const WI_POS = () => [["", L("Tous", "All")], ["F", L("Avants", "Forwards")], ["C", "C"], ["L", L("AG", "LW")], ["R", L("AD", "RW")], ["D", "D"]];
// L'âge : un signe et un âge au choix (Mitch, 14 nov. 2026 : « choisir l'âge et les signes plus grand, plus petit ou égal »).
// S.wiage = "le:21" (signe:âge). L'ancien format en tranches ("-21", "22-25", "35-") reste lu.
const WI_OPS = [["lt", "<"], ["le", "≤"], ["eq", "="], ["ge", "≥"], ["gt", ">"]];
const WI_AGE_MIN = 18, WI_AGE_MAX = 45, WI_AGE_DEF = 25;
function wiAgeLu(v = S.wiage){
  if (!v) return null;
  if (v.includes(":")){ const [op, n] = v.split(":"); return WI_OPS.some(o => o[0] === op) && isFinite(+n) ? { op, n: +n } : null; }
  const [a0, a1] = v.split("-");
  if (a0 === "" && a1) return { op: "le", n: +a1 };
  if (a1 === "" && a0) return { op: "ge", n: +a0 };
  return a0 && a1 ? { op: "rg", a0: +a0, a1: +a1 } : null;
}
const wiAgeOk = (ag, a) => a != null && ({ lt: a < ag.n, le: a <= ag.n, eq: a === ag.n, ge: a >= ag.n, gt: a > ag.n }[ag.op] ?? (a >= ag.a0 && a <= ag.a1));
const wiAgeResume = (ag) => !ag ? "" : ag.op === "rg" ? `${ag.a0}-${ag.a1}` : `${WI_OPS.find(o => o[0] === ag.op)[1]} ${ag.n}`;
const WI_TRIS = () => [["", L("La stat choisie", "Chosen stat")], ["pj", L("Matchs", "Games")], ["age", L("Âge", "Age")]];
// Ce qui a du sens dans la vue en cours (Mitch, 14 nov. 2026 : « que les options qui font pas de sens disparaissent ») :
// l'âge seulement quand c'est l'âge d'une saison (par saison, records) ; pas de position ni de tri pour les gardiens ;
// pas de tri dans les records (classés par la saison). Posé par wiTiroir() ; ce qui est caché n'agit pas.
let WI_OK = { pos: true, age: true, tri: true };
let WI_REC = { d: null };            // la décennie choisie dans les records (Par décennie)
const wiFiltre = () => !!((WI_OK.pos && S.wipos) || (WI_OK.age && S.wiage) || (WI_OK.tri && S.witri));
const wiAsc = () => S.wiord ? S.wiord === "asc" : S.witri === "age";      // l'âge : le plus jeune d'abord, par défaut
function wiAge(id, ref){
  const n = PBS.nais?.j?.[id] || PBS.nais?.g?.[id]; if (!n) return null;
  const d = new Date(n + "T12:00:00"); return Math.floor((ref - d) / (365.25 * 864e5));
}
const wiRefSaison = (sz) => new Date(+String(sz).slice(4, 8), 1, 1);      // l'âge « pendant la saison » : au 1er février
const wiAgeTxt = (id, ref) => { const a = wiAge(id, ref); return a == null ? "" : ` · ${a} ${L("ans", "yrs")}`; };
async function wiNais(){ if (!PBS.nais && (S.wiage || S.witri === "age")) PBS.nais = await pbsGet("naissances.json").catch(() => ({ j: {}, g: {} })); return PBS.nais; }
// Filtre (position, âge) + tri (la stat, les matchs ou l'âge ; l'ordre) sur des rangées de patineurs.
// posF / idF / statF / pjF : comment lire la position, l'id, la stat et les matchs d'une rangée ; ref : la date de l'âge.
// Les dates de naissance pas encore là (le fichier n'existe pas encore) : on n'applique pas l'âge au lieu de tout vider
const wiSansAge = () => !!PBS.nais && !Object.keys(PBS.nais.j || {}).length;
function wiFT(rows, posF, idF, statF, pjF, ref){
  const sa = wiSansAge();
  const pos = WI_OK.pos ? S.wipos || "" : "", age = sa || !WI_OK.age ? "" : (S.wiage || "");
  const tri0 = WI_OK.tri ? S.witri || "" : "", tri = (sa || !WI_OK.age) && tri0 === "age" ? "" : tri0;
  const asc = WI_OK.tri ? wiAsc() : false;
  const A = (r) => wiAge(idF(r), ref);
  let L_ = rows.filter(r => { const p_ = posF(r) || ""; return !pos || (pos === "F" ? "CLRF".includes(p_) && p_ !== "" : p_ === pos); });
  const ag = age ? wiAgeLu(age) : null;
  if (ag) L_ = L_.filter(r => wiAgeOk(ag, A(r)));
  const k = tri === "pj" ? pjF : tri === "age" ? A : statF;
  return L_.filter(r => k(r) != null).sort((x, y) => (asc ? 1 : -1) * (k(x) - k(y)));
}
function wiTiroir(vue = S.wiv || "", M = {}){
  WI_OK = M.j === "g" ? { pos: false, age: false, tri: false }
    : M.saisons ? { pos: true, age: true, tri: false }
    : { pos: true, age: vue === "s", tri: true };
  const voir = (id, ok) => { const el = $("#" + id); if (el) el.hidden = !ok; };
  voir("f-wipos", WI_OK.pos); voir("f-wiage", WI_OK.age); voir("f-witri", WI_OK.tri); voir("f-wiord", WI_OK.tri);
  const rang = (id, lbl, cle, L_, v) => { const el = $("#" + id); if (el) el.innerHTML = `<span class="lbl">${lbl}</span>` + L_.map(([k, n]) => `<button class="chip" data-${cle}="${k}" aria-pressed="${k === (v || "")}">${n}</button>`).join(""); };
  rang("f-wipos", L("Position", "Position"), "wipos", WI_POS(), S.wipos);
  // L'âge : « Tous », les 5 signes, puis − l'âge + (le signe garde son âge ; changer l'âge garde le signe, ≤ si aucun)
  const elA = $("#f-wiage");
  if (elA){
    const ag = wiAgeLu(), n = ag && ag.op !== "rg" ? ag.n : WI_AGE_DEF, op = ag && ag.op !== "rg" ? ag.op : "le";
    const borne = (x) => Math.max(WI_AGE_MIN, Math.min(WI_AGE_MAX, x));
    elA.dataset.resume = ag ? `${L("Âge", "Age")} ${wiAgeResume(ag)}` : "";
    elA.innerHTML = `<span class="lbl">${L("Âge", "Age")}</span><button class="chip" data-wiage="" aria-pressed="${!ag}">${L("Tous", "All")}</button>`
      + WI_OPS.map(([k, t]) => `<button class="chip wi-op" data-wiage="${k}:${n}" aria-pressed="${!!ag && ag.op === k}" aria-label="${t} ${n}">${t}</button>`).join("")
      + `<span class="wi-ag"><button class="wi-agb" data-wiage="${op}:${borne(n - 1)}" aria-label="${L("Plus jeune", "Younger")}">−</button>`
      + `<b>${n}</b><small>${L("ans", "yrs")}</small><button class="wi-agb" data-wiage="${op}:${borne(n + 1)}" aria-label="${L("Plus vieux", "Older")}">+</button></span>`;
  }
  if (wiSansAge()){ const el = $("#f-wiage"); if (el) el.innerHTML = `<span class="lbl">${L("Âge", "Age")}</span><span class="aide" style="margin:0">${L("Les dates de naissance arrivent au prochain calcul.", "Birth dates arrive with the next update.")}</span>`; }
  rang("f-witri", L("Classer par", "Sort by"), "witri", WI_TRIS().filter(([k]) => k !== "age" || WI_OK.age), WI_OK.age || S.witri !== "age" ? S.witri : "");
  rang("f-wiord", L("Ordre", "Order"), "wiord", [["", L("Auto", "Auto")], ["desc", L("↓ Plus haut", "↓ Highest")], ["asc", L("↑ Plus bas", "↑ Lowest")]], S.wiord);
}
async function pbsIndex(){ if (!PBT().idx) PBT().idx = await pbsGet("index.json").catch(() => null); return PBT().idx; }
async function pbsMeta(){ if (!PBT().meta) PBT().meta = await pbsGet("meta.json").catch(() => null); return PBT().meta; }
// typ : "" = la saison régulière (WI, ce que la fenêtre joueur utilise pour trouver un joueur), "po" / "tot" = WIX[typ]
async function pbsFiche(t, id, typ = ""){
  const W_ = typ ? WIX[typ] : WI;
  if (!W_) return false;
  if (W_[t]?.[id]) return true;
  try { const d = await pbsGet(`p/${Number(id) % 64}.json`, typ); Object.assign(W_.j, d.j || {}); Object.assign(W_.g, d.g || {}); } catch (e) { return false; }
  return !!W_[t]?.[id];
}
// Une ligne légère (pas encore la fiche complète) : même look que les autres, la fiche se charge au toucher
function pbsLigne(t, rg, id, n, pos, eq, no, val, unite, sous, vb = "", xs = ""){
  const x = { n, pos: pos === "G" ? "" : pos, no, eqs: [[eq, 1]], eq, sv: pos === "G" ? 1 : undefined };
  const p = pos === "G" ? L("Gardien", "Goalie") : pos === "D" ? L("Déf.", "D") : L("Avant", "F");
  return `<button class="wi-l wi-r" data-t="${t}" data-id="${id}" data-c="${eq}" style="${eqV(eq)}"><span class="rg">${rg ?? "·"}</span>${wiRond(x, id)}
    <span class="nm">${nomP(n, t)}<small>${p} · ${vb || villeBadge(eq, false)}</small><span class="wi-st">${sous}</span></span>
    <span class="v">${val}${AB(unite)}</span>${xs ? `<span class="pxz">${xs}</span>` : ""}</button>`;
}
// Ce qu'on classe selon le mode du haut : les patineurs (points, buts, passes, +/-) ou les gardiens (victoires)
const pbsMode = (mode) => ["gv", "gsv", "gbpg", "gsr", "gsw"].includes(mode) ? "g" : ["b", "a", "pm"].includes(mode) ? mode : "p";
async function pbsVue(el, vue, mode){
  const m = pbsMode(mode), meta = await pbsMeta();
  // Réel ou PB Era-Adjusted : on échange la colonne qui classe et celle en petit
  const R_ = S.wir === "r", sw = (ix) => R_ ? [ix[1], ix[0]] : ix;
  if (!meta){ el.innerHTML = `<div class="card"><div class="vide">${L("L'historique complet arrive au prochain calcul de P.B Stats DB.", "The full history arrives with the next P.B Stats DB update.")}</div></div>`; return; }
  const u = m === "g" ? L("vict.", "wins") : { p: "pts", b: L("buts", "goals"), a: L("passes", "assists"), pm: "+/-" }[m];
  let tete = "", corps = "";
  const titre = (h, p) => `<div class="cp-tete">${titrePB("P.B Stats DB", h)}<p>${p}</p></div>`;
  // Gardiens : % d'arrêts et moyenne aussi par équipe, saison et décennie (avant : toujours classés par victoires).
  // Un minimum de matchs (sinon un gardien de 3 matchs à ,960 passe devant tout le monde) ; la moyenne : la plus basse en haut.
  const gq = m === "g" && (mode === "gsv" || mode === "gbpg") ? mode : null;
  const gqU = gq === "gsv" ? L("% arrêts", "save %") : L("moy.", "GAA");
  const gqListe = (rows, ix, min, ligne) => {
    const a = gq === "gsv" ? (R_ ? ix.sv : ix.wsv) : (R_ ? ix.gaa : ix.wgaa), b = gq === "gsv" ? (R_ ? ix.wsv : ix.sv) : (R_ ? ix.wgaa : ix.gaa);
    const f = gq === "gsv" ? sv3 : bpg2;
    const L_ = rows.filter(r => r[a] != null && r[ix.pj] >= min).sort((x, y) => gq === "gsv" ? y[a] - x[a] : x[a] - y[a]).slice(0, pbxN());
    return L_.length ? L_.map((r, k) => ligne(r, k, f(r[a]), f(r[b]))).join("")
      + `<p class="aide">${L(`Minimum ${min} matchs.`, `Minimum ${min} games.`)}</p>`
      : `<div class="card"><div class="vide">${L(`Pas encore de % d'arrêts ici : ils arrivent au prochain calcul de P.B Stats DB (ou les tirs n'étaient pas comptés à cette époque). Minimum ${min} matchs.`,
          `No save % here yet: it arrives with the next P.B Stats DB update (or shots weren't counted back then). Minimum ${min} games.`)}</div></div>`;
  };
  if (vue === "eq"){
    const t = S.fe_wi || S.wieq;            // l'équipe de la loupe choisit la ville aussi
    const actuelles = meta.equipes.filter(x => !VILLES[x]?.[2]).sort((a, b) => ville(a).localeCompare(ville(b)));
    const anciennes = meta.equipes.filter(x => VILLES[x]?.[2] || !VILLES[x]).sort((a, b) => ville(a).localeCompare(ville(b)));
    const grille = (L_) => `<div class="vb-g">${L_.map(x => `<button class="vb-t${x === t ? " on" : ""}" data-wieq="${x}">${villeBadge(x)}</button>`).join("")}</div>`;
    if (!t){
      el.innerHTML = titre(L("Par équipe", "By team"), L("Choisis une ville : tous ceux qui y ont joué, de 1917 à aujourd'hui, avec ce qu'ils ont fait LÀ (ajusté à l'ère d'aujourd'hui).", "Pick a city: everyone who played there, from 1917 to today, with what they did THERE (adjusted to today's era)."))
        + `<div class="card"><h3 class="vb-h">${L("Aujourd'hui", "Today")}</h3>${grille(actuelles)}<h3 class="vb-h">${L("Les anciennes", "Former teams")}</h3>${grille(anciennes)}</div>`;
      return;
    }
    if (!PBT().eq[t]) { el.innerHTML = `<div class="card"><div class="vide">${L("Chargement…", "Loading…")}</div></div>`; PBT().eq[t] = await pbsGet(`eq/${t}.json`).catch(() => ({ j: [], g: [] })); }
    const E = PBT().eq[t];
    tete = titre(`${ville(t)}${villeAns(t) ? " " + villeAns(t) : ""}`, L(`Tous ceux qui ont joué à ${ville(t)}, classés selon ce qu'ils ont fait avec cette équipe, ajusté à l'ère d'aujourd'hui (le réel en petit). Une saison partagée après un échange compte à moitié.`,
      `Everyone who played in ${ville(t)}, ranked by what they did with this team, adjusted to today's era (the real numbers in small). A season split by a trade counts half.`))
      + `<div class="vb-choisie">${villeBadge(t)}<button class="chip" data-wieq="">${L("Changer de ville", "Change city")}</button></div>`;
    const ans = (de, a) => `${de}-${String(a + 1).slice(2)}`;
    if (m === "g" && gq) corps = gqListe(E.g, { pj: 2, sv: 8, wsv: 9, gaa: 10, wgaa: 11 }, 82, (r, k, v, v2) => pbsLigne("g", k + 1, r[0], r[1], "G", t, r[7], v, gqU, `${R_ ? "PB" : L("réel", "real")} ${v2} · ${nW(r[2])} ${L("matchs", "games")} · ${ans(r[3], r[4])}`, villeBadge(t, false)));
    else if (m === "g") corps = [...E.g].sort((a, b) => b[R_ ? 6 : 5] - a[R_ ? 6 : 5]).slice(0, pbxN()).map((r, k) => pbsLigne("g", k + 1, r[0], r[1], "G", t, r[7], nW(r[R_ ? 6 : 5]), u, `${R_ ? "PB" : L("réel", "real")} ${nW(r[R_ ? 5 : 6])} · ${nW(r[2])} ${L("matchs", "games")} · ${ans(r[3], r[4])}`, villeBadge(t, false))).join("");
    else { const ix = sw({ p: [6, 7], b: [8, 10], a: [9, 11], pm: [6, 7] }[m]);
      const aj = new Date();
      corps = wiFT(E.j, r => r[2], r => r[0], r => r[ix[0]], r => r[3], aj).slice(0, pbxN()).map((r, k) => pbsLigne("j", k + 1, r[0], r[1], r[2], t, r[12], nW(r[ix[0]]), m === "pm" ? "pts" : u,
        `${R_ ? "PB" : L("réel", "real")} ${nW(r[ix[1]])} · ${nW(r[3])} ${L("matchs", "games")} · ${ans(r[4], r[5])}${wiAgeTxt(r[0], aj)}`, villeBadge(t, false))).join(""); }
  } else if (vue === "s"){
    const L_ = meta.saisons, sz = S.wis && L_.includes(S.wis) ? S.wis : L_[L_.length - 1];
    if (!PBT().s[sz]) { el.innerHTML = `<div class="card"><div class="vide">${L("Chargement…", "Loading…")}</div></div>`; PBT().s[sz] = await pbsGet(`s/${sz}.json`).catch(() => ({ j: [], g: [] })); }
    const X0 = PBT().s[sz], nomS = `${sz.slice(0, 4)}-${sz.slice(6)}`, fq = S.fe_wi || S.wiseq || "";
    const X = fq ? { j: X0.j.filter(r => r[3].split(",").includes(fq)), g: X0.g.filter(r => r[2].split(",").includes(fq)) } : X0;
    tete = titre(L(`La saison ${nomS}`, `The ${nomS} season`), L("Tous les joueurs de cette saison-là, ajustés à l'ère d'aujourd'hui et à 82 matchs (le réel en petit). Touche un joueur pour toute sa carrière.", "Every player that season, adjusted to today's era and 82 games (the real numbers in small). Tap a player for his whole career."))
      + `<div class="row vb-sel"><label class="lbl" for="wi-sz">${L("Saison", "Season")}</label><select id="wi-sz">${[...L_].reverse().map(x => `<option value="${x}"${x === sz ? " selected" : ""}>${x.slice(0, 4)}-${x.slice(6)}</option>`).join("")}</select></div>`
      + (fq ? `<div class="vb-choisie">${villeBadge(fq)} <span>${L(`l'alignement de ${nomS}`, `the ${nomS} roster`)}</span><button class="chip" data-wiseq="">${L("Toute la ligue", "Whole league")}</button></div>` : "");
    if (m === "g" && gq) corps = gqListe(X.g, { pj: 3, sv: 5, wsv: 8, gaa: 9, wgaa: 10 }, 20, (r, k, v, v2) => pbsLigne("g", k + 1, r[0], r[1], "G", r[2].split(",").pop(), r[11], v, gqU, `${R_ ? "PB" : L("réel", "real")} ${v2} · ${r[3]} ${L("matchs", "games")} · ${r[R_ ? 4 : 7]} ${L("V", "W")}`));
    else if (m === "g") corps = [...X.g].sort((a, b) => b[R_ ? 4 : 7] - a[R_ ? 4 : 7]).slice(0, pbxN()).map((r, k) => { const eq = r[2].split(",").pop(); return pbsLigne("g", k + 1, r[0], r[1], "G", eq, r[11], nW(r[R_ ? 4 : 7]), u, `${R_ ? "PB " + r[7] : L("réel", "real") + " " + r[4]} ${L("V", "W")} · ${r[3]} ${L("matchs", "games")} · ${sv3(r[5])}`); }).join("");
    else { const ix = sw({ p: [12, 7], b: [10, 5], a: [11, 6], pm: [13, 8] }[m]);
      const rf = wiRefSaison(sz);
      corps = wiFT(X.j, r => r[2], r => r[0], r => r[ix[0]], r => r[4], rf).slice(0, pbxN()).map((r, k) => { const eq = r[3].split(",").pop();
        return pbsLigne("j", k + 1, r[0], r[1], r[2], eq, r[14], m === "pm" ? pmW(r[ix[0]]) : nW(r[ix[0]]), u, `${R_ ? "PB" : L("réel", "real")} ${m === "pm" ? pmW(r[ix[1]]) : nW(r[ix[1]])} · ${r[4]} ${L("matchs", "games")}${wiAgeTxt(r[0], rf)}`); }).join(""); }
  } else {
    const L_ = meta.decennies, d = S.wid != null && L_.includes(Number(S.wid)) ? Number(S.wid) : L_[L_.length - 1];
    if (!PBT().d[d]) { el.innerHTML = `<div class="card"><div class="vide">${L("Chargement…", "Loading…")}</div></div>`; PBT().d[d] = await pbsGet(`d/${d}.json`).catch(() => ({ j: [], g: [] })); }
    const X0 = PBT().d[d], fd = S.fe_wi || "";
    const X = fd ? { j: X0.j.filter(r => String(r[3]).split(",").includes(fd)), g: X0.g.filter(r => String(r[2]).split(",").includes(fd)) } : X0;
    tete = titre(L(`Les années ${d}`, `The ${d}s`), L("Les meilleurs de la décennie, ajustés à l'ère d'aujourd'hui (le réel en petit) : seulement leurs saisons de ces 10 années-là.", "The best of the decade, adjusted to today's era (the real numbers in small): only their seasons from those 10 years."))
      + `<div class="row vb-dec">${L_.map(x => `<button class="chip" data-wid="${x}" aria-pressed="${x === d}">${x}</button>`).join("")}</div>`;
    if (m === "g" && gq) corps = gqListe(X.g, { pj: 3, sv: 7, wsv: 8, gaa: 9, wgaa: 10 }, 100, (r, k, v, v2) => pbsLigne("g", k + 1, r[0], r[1], "G", r[2], r[6], v, gqU, `${R_ ? "PB" : L("réel", "real")} ${v2} · ${nW(r[3])} ${L("matchs", "games")}`));
    else if (m === "g") corps = [...X.g].sort((a, b) => b[R_ ? 4 : 5] - a[R_ ? 4 : 5]).map((r, k) => pbsLigne("g", k + 1, r[0], r[1], "G", r[2], r[6], nW(r[R_ ? 4 : 5]), u, `${R_ ? "PB" : L("réel", "real")} ${nW(r[R_ ? 5 : 4])} · ${nW(r[3])} ${L("matchs", "games")}`)).join("");
    else { const ix = sw({ p: [10, 7], b: [8, 5], a: [9, 6], pm: [10, 7] }[m]);
      const aj = new Date();
      corps = wiFT(X.j, r => r[2], r => r[0], r => r[ix[0]], r => r[4], aj).map((r, k) => pbsLigne("j", k + 1, r[0], r[1], r[2], r[3], r[11], nW(r[ix[0]]), m === "pm" ? "pts" : u, `${R_ ? "PB" : L("réel", "real")} ${nW(r[ix[1]])} · ${nW(r[4])} ${L("matchs", "games")}${wiAgeTxt(r[0], aj)}`)).join(""); }
  }
  el.innerHTML = wiTypBand() + tete + (corps || `<div class="card"><div class="vide">${L("Aucun joueur.", "No player.")}</div></div>`) + pbxPlusAvant((corps.match(/class="wi-l /g) || []).length) + `<p class="aide">${L(`${nW(meta.n_j)} patineurs et ${nW(meta.n_g)} gardiens de l'histoire de la ligue (données publiques de la ligue).`, `${nW(meta.n_j)} skaters and ${nW(meta.n_g)} goalies in league history (public league data).`)}</p>`;
}
// ---- PB Stats : la loupe au complet (Mitch, 19 nov. 2026 : « imagine tout dans un Excel : les lignes, les joueurs ;
// les colonnes, toutes les stats... pis après t'as les filtres ; c'est là qu'on va se démarquer » ; maquette approuvée) ---
// Dans la loupe, dans l'ordre : le Finder (n'importe quel joueur de l'histoire), Patineurs ou Gardiens, 1 l'époque
// (tous les temps, une décennie, une saison, ou une expression sur les années), 2 le bassin (âge, position, nationalité,
// matchs, statut, plusieurs équipes), 3 la stat affichée (toutes les stats de la LNH, docs/pbstats/x/cat.json), 3b le tri
// (custom : n'importe quelle stat ; l'ordre), 4 les lignes (total sur l'époque, ou meilleures saisons = records).
// La page ne change pas : quand la loupe demande quelque chose que les vues d'avant savent faire (une stat de base,
// une époque simple), ce sont elles qui répondent, avec les mêmes boutons du haut synchronisés. Le reste, c'est ce
// moteur (PBX) : les fichiers docs/pbstats/x/<saison>.json (src/pbstats_plus.py), une ligne par joueur et par saison,
// ses vraies stats (R) et ses stats PB Era « PJ réels » (E). Le 3e choix du toggle (PB Era · 82 PJ) étire E à 82 matchs
// (patineurs, 10 PJ et plus) ou à une saison de gardien no 1 / auxiliaire (62 / 24, 5 PJ et plus), comme PB Stats.
// Les règles (Mitch, 19 nov. 2026, « recherche les autres trucs qui vont bloquer ») :
//   - l'âge (filtre, stat, tri) seulement avec une seule saison ou en records (sur plusieurs saisons, pas un seul âge) ;
//   - gardiens : pas de position, leurs propres stats ;
//   - records cachés avec une seule saison (ce serait la même liste) ;
//   - une stat que la LNH ne comptait pas pendant toute l'époque choisie disparaît ; en partie : « comptée depuis » ;
//   - les moyennes (pts/match, %...) : un minimum de matchs automatique (41 par saison pour un patineur, 25 pour un
//     gardien, × le nombre de saisons jusqu'à 10), qu'on change dans Matchs ;
//   - équipes choisies : seulement ce qu'il a fait avec elles (une saison partagée : sa part des matchs).
// Top 300, et « Voir plus » double la liste (partout dans PB Stats).
const PBX = { cat: null, s: {}, p: {}, car: {} };
// Saison régulière / Séries / Total : chaque choix a ses fichiers (docs/pbstats/[po/|tot/]x/) et son cache
const PBXT = { "": PBX, po: { cat: null, s: {}, p: {}, car: {} }, tot: { cat: null, s: {}, p: {}, car: {} } };
const PBXC = () => PBXT[WIT()];
const PBX_N0 = 300;
// « Voir plus » sous les listes des vues d'avant : le moteur prend le relais avec le double (une liste de 100, comme le
// top de tous les temps de whatif.json : il va chercher le top 300)
const pbxPlusAvant = (n) => n === 100 || n >= pbxN() ? `<button class="lien-plus pbx-plus" data-pxplus="${n >= pbxN() ? pbxN() * 2 : PBX_N0}">${L("Voir plus", "Show more")}</button>` : "";
const pbxN = () => Math.max(PBX_N0, +S.px_n || PBX_N0);
const pbxCat = async () => PBXC().cat || (PBXC().cat = await pbsGet("x/cat.json").catch(() => null));
const pbxSaison = (s) => PBXC().s[s] ? Promise.resolve(PBXC().s[s]) : (PBXC().p[s] ||= pbsGet(`x/${s}.json`).then(d => (PBXC().s[s] = d)).catch(() => (PBXC().s[s] = null)));
// Les stats que les vues d'avant savent faire (stat PBX -> mode du haut)
const PBX_LEG = { j: { p: "p", b: "b", a: "a", pm: "pm", ppm: "ppg" }, g: { v: "gv", sv: "gsv", bpg: "gbpg" } };
const PBX_DE_MODE = { p: "p", b: "b", a: "a", pm: "pm", ppg: "ppm", act: "p", sr: "p", sw: "p", gv: "v", gsv: "sv", gbpg: "bpg", gsr: "v", gsw: "v" };
const pbxT = () => S.px_t || (WI_MODES[S.wi || "p"]?.j === "g" ? "g" : "j");
const pbxStat = () => S.px_st || PBX_DE_MODE[S.wi || "p"] || (pbxT() === "g" ? "v" : "p");
const pbxLig = () => S.px_lig || (WI_MODES[S.wi || "p"]?.saisons ? "rec" : "tot");
const pbxListe = (v) => String(v || "").split(",").filter(Boolean);
// L'époque : "" (tous les temps), via les boutons du haut (Par saison / Par décennie), ou une expression S.px_ep :
// "ge:2005" (2005-06 et après), "le:1999", "eq:1993", "lt:", "gt:", "rg:1980-1989"
function pbxEpoque(saisons){
  const an = (s) => +String(s).slice(0, 4);
  if (S.px_ep){
    const [op, v] = S.px_ep.split(":");
    if (op === "rg"){ const [a, b] = v.split("-").map(Number); return saisons.filter(s => an(s) >= a && an(s) <= b); }
    const n = +v;
    return saisons.filter(s => ({ lt: an(s) < n, le: an(s) <= n, eq: an(s) === n, ge: an(s) >= n, gt: an(s) > n }[op]));
  }
  if (S.wiv === "s"){ const sz = S.wis && saisons.includes(S.wis) ? S.wis : saisons[saisons.length - 1]; return [sz]; }
  if (S.wiv === "d"){ const d = S.wid != null ? +S.wid : Math.floor(an(saisons[saisons.length - 1]) / 10) * 10; return saisons.filter(s => Math.floor(an(s) / 10) * 10 === d); }
  return saisons;
}
const pbxUneSaison = (cat) => pbxEpoque(cat.saisons).length === 1;
// ---- La saison en cours entre deux dates (Mitch, 4 déc. 2026 : « choisir des dates dans les filtres, seulement quand on
// sélectionne la présente saison ») : src/pbstats_jours.py fait chaque stat match par match (docs/pbstats/x/jours_<s>.json) ;
// ici on additionne les matchs entre les deux dates, puis on refait une « saison » au même format que x/<s>.json : le
// reste du moteur (PB Era, filtres, tri, tableau complet) ne voit pas la différence. Le PB Era : le rapport PB Era / réel
// de la saison du joueur, stat par stat (les recettes PB Era sont faites pour une saison entière).
const PBXJ = {};
const pbxJours = (s) => PBXJ[s] ||= pbsGet(`x/jours_${s}.json`).catch(() => null);
const pbxDatesOk = (cat) => { const e = cat ? pbxEpoque(cat.saisons) : []; return e.length === 1 && e[0] === cat.saisons[cat.saisons.length - 1]; };
const pbxDatesOn = (cat) => !!(S.px_d0 || S.px_d1) && pbxDatesOk(cat);
const pbxJourTxt = (d) => d ? new Date(d + "T12:00").toLocaleDateString(LANG, { day: "numeric", month: "short" }) : "";
async function pbxDatesX(s, t, X0){
  const J = await pbxJours(s); if (!J?.[t] || !X0) return X0;
  const jr = J.jours, d0 = S.px_d0 || jr[0], d1 = S.px_d1 || jr[jr.length - 1];
  const C = J[t].c, ci = Object.fromEntries(C.map((c, i) => [c, i])), cX = X0.c, base = {};
  for (const r of X0.r) base[String(r[0])] = r;
  const div = (a, b) => b ? a / b : null;
  const rows = [];
  for (const [id, L0] of Object.entries(J[t].r)){
    const tot = new Array(C.length).fill(0), parEq = new Map();
    for (const l of L0){
      const d = jr[l[0]]; if (d < d0 || d > d1) continue;
      for (let k = 2; k < l.length; k += 2) tot[l[k]] += l[k + 1];
      const e = J.eq[l[1]] || ""; parEq.set(e, (parEq.get(e) || 0) + 1);
    }
    const g = (c) => tot[ci[c]] || 0, pj = g("pj"), b0 = base[id];
    if (!pj || !b0) continue;
    const V = t === "j" ? {
      p: g("b") + g("a"), pav: g("bav") + g("aav"), pdn: g("bdn") + g("adn"), pfe: g("bfe") + g("afe"), tt: g("t") + g("tr") + g("tbl"),
      tg: div(g("tgs"), pj), tgfe: div(g("tgfes"), g("pjs")), tgav: div(g("tgavs"), g("pjs")), tgdn: div(g("tgdns"), g("pjs")), pres: div(g("pres"), pj),
      cor: div(g("cf"), g("cf") + g("ca")), fen: div(g("ff"), g("ff") + g("fa")), zo: div(g("oz"), g("oz") + g("nz") + g("dz")) } : {
      ar: g("ta") - g("ba"), sv: div(g("ta") - g("ba"), g("ta")), bpg: div(g("ba") * 3600, g("min")), gsaa: g("ta") * (J.lg_sv || 0.9) - g("ba"),
      svfe: div(g("taf") - g("baf"), g("taf")), svav: div(g("taav") - g("baav"), g("taav")), svdn: div(g("tadn") - g("badn"), g("tadn")), dqp: div(g("dq"), g("pt")) };
    const R = cX.map(c => c in V ? V[c] : (c in ci ? g(c) : null));
    const E = cX.map((c, i) => { const rs = b0[5]?.[i], es = b0[6]?.[i]; if (R[i] == null || es == null) return null; return rs ? R[i] * es / rs : R[i]; });
    const ts = [...parEq.keys()].filter(Boolean);
    rows.push([b0[0], b0[1], b0[2], ts.join(","), b0[4], R, E, ts.length > 1 ? [...parEq.entries()] : undefined]);
  }
  return { c: cX, r: rows };
}
const pbxNomS = (s) => `${String(s).slice(0, 4)}-${String(s).slice(6)}`;
// Le moteur prend la main dès que la loupe demande une chose que les vues d'avant ne font pas
function pbxActif(){
  const t = pbxT(), st = pbxStat();
  return !!(pbxXs(t).some(Boolean) || S.wir === "e" || S.px_ep || S.px_d0 || S.px_d1 || S.px_pos || S.px_nat || S.px_pj || S.px_eq || S.px_stat || S.px_tri || S.px_ord || S.px_n
    || (S.px_st && !PBX_LEG[t][S.px_st]) || (pbxLig() === "rec" && !["p", "v"].includes(st)) || (S.px_t && S.px_t !== (WI_MODES[S.wi || "p"]?.j === "g" ? "g" : "j")));
}
// Les stats additionnelles (Mitch, 26 nov. 2026 : « jusqu'à 20 stats dans l'ordre qu'on veut, 10 en haut, 10 en bas,
// des presets gardés dans le navigateur ; quand on clique sur une stat, la liste se refait sur elle ») : 20 cases par
// type (patineurs / gardiens), gardées dans le navigateur ; une case vide est permise (l'ordre des cases compte).
const PBX_AB = {
  j: { pj: ["PJ", "GP"], b: ["B", "G"], a: ["A", "A"], p: ["PTS", "PTS"], pm: ["+/-", "+/-"], ppm: ["PTS/M", "P/GP"], pun: ["PUN", "PIM"],
    pmin: ["MIN.", "MINOR"], pmaj: ["MAJ.", "MAJOR"], pinc: ["INC.", "MISC"], pobt: ["PROV.", "DRAWN"], bav: ["BAN", "PPG"], aav: ["AAN", "PPA"],
    pav: ["PAN", "PPP"], bdn: ["BDN", "SHG"], adn: ["ADN", "SHA"], pdn: ["PDN", "SHP"], bfe: ["BFE", "EVG"], pfe: ["PFE", "EVP"], bg: ["BG", "GWG"],
    bp: ["BP", "OTG"], bfd: ["BFD", "ENG"], b1: ["1ER B", "1ST G"], t: ["TIRS", "SOG"], tp: ["%T", "SH%"], tr: ["RATÉS", "MISS"], tt: ["TENT.", "ATT"],
    mee: ["MEE", "HIT"], tb: ["TB", "BLK"], rev: ["REV", "GV"], rec: ["RÉC", "TK"], mjg: ["MJG", "FOW"], mjt: ["MJ", "FO"], mjp: ["%MJ", "FO%"],
    tg: ["TG", "TOI"], tgfe: ["TG FE", "EV TOI"], tgav: ["TG AN", "PP TOI"], tgdn: ["TG DN", "SH TOI"], pres: ["PRÉS.", "SHIFTS"], p60: ["P/60", "P/60"],
    tbb: ["TDB B", "SO G"], tbt: ["TDB ESS.", "SO ATT"], tbp: ["TDB %", "SO %"], tbd: ["TDB DÉC.", "SO GWG"], bpf: ["BP FE", "EV GF"], bcf: ["BC FE", "EV GA"],
    cor: ["CF%", "CF%"], fen: ["FF%", "FF%"], zo: ["%ZO", "OZS%"] },
  g: { pj: ["PJ", "GP"], pt: ["DÉP.", "GS"], v: ["V", "W"], d: ["D", "L"], dp: ["DP", "OTL"], n: ["N", "T"], sv: ["%ARR", "SV%"], bpg: ["MOY", "GAA"],
    bl: ["BL", "SO"], ta: ["TIRS", "SA"], ar: ["ARR", "SV"], ba: ["BA", "GA"], gsaa: ["GSAA", "GSAA"], svfe: ["%ARR FE", "EV SV%"], svav: ["%ARR DN", "PK SV%"],
    svdn: ["%ARR AN", "PP SV%"], dq: ["DQ", "QS"], dqp: ["%DQ", "QS%"], tbs: ["TDB ARR", "SO SV"], tbr: ["TDB TIRS", "SO SA"], tbsv: ["TDB %", "SO SV%"],
    tbv: ["TDB V", "SO W"], gb: ["B", "G"], gp: ["PTS", "PTS"], gpun: ["PUN", "PIM"], min: ["MIN", "MIN"] } };
const PBX_PRE = {
  j: [["base", "La base", "Basics", "pj,b,a,p,pm,ppm,pun,t,tp,tg"], ["an", "Unités spéciales", "Special teams", "pav,bav,aav,tgav,pdn,bdn,tgdn,bg,bp,p60"],
    ["phys", "Physique", "Physical", "mee,tb,rev,rec,pun,pmin,pmaj,pobt,tg,pres"], ["poss", "Possession", "Possession", "cor,fen,zo,bpf,bcf,mjp,mjg,tg,tgfe,p60"],
    ["tout", "Le gros portrait", "The big picture", "pj,b,a,p,pm,ppm,pun,bav,pav,bg,t,tp,mee,tb,rev,rec,mjp,tg,p60,cor"]],
  g: [["base", "La base", "Basics", "pj,v,d,dp,sv,bpg,bl,gsaa,ta,ba"], ["sit", "Par situation", "By situation", "sv,svfe,svav,svdn,dq,dqp,gsaa,bl,min,pt"],
    ["tout", "Le gros portrait", "The big picture", "pj,pt,v,d,dp,sv,bpg,bl,gsaa,ta,ar,ba,svfe,svav,svdn,dq,dqp,tbsv,tbv,min"]] };
const pbxLS = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } };
// Par défaut (rien de gardé dans le navigateur) : le preset « La base » (Mitch, 26 nov. 2026 : « mets des stats par
// défaut ») ; « Vider » garde une liste vide, respectée ensuite
const pbxXs = (t = pbxT()) => { if (S["px_xs_" + t] == null){ const g_ = pbxLS("pp_pxxs_" + t); S["px_xs_" + t] = g_ != null ? g_ : PBX_PRE[t][0][3]; } return String(S["px_xs_" + t]).split(",").slice(0, 20); };
const pbxXsSet = (t, L0) => { const v = L0.slice(0, 20).join(",").replace(/,+$/, ""); S["px_xs_" + t] = v; pbxLS("pp_pxxs_" + t, v); };
const pbxPresets = () => { try { return JSON.parse(pbxLS("pp_pxpre") || "{}"); } catch (e) { return {}; } };
const pbxAb = (t, c) => (PBX_AB[t][c.k] ? L(...PBX_AB[t][c.k]) : (L(c.fr, c.en) || c.k).slice(0, 6));
// Les cases d'un joueur : 1-10 en haut, 11-20 en bas (les cases vides sautent)
function pbxCases(t, catK, x, val, stK){
  const xs = pbxXs(t); if (!xs.some(Boolean)) return "";
  const rang = (L0) => { const cs = L0.filter(k => catK[k]); if (!cs.length) return "";
    // Une stat que la LNH ne comptait pas encore à la fin de sa carrière (les mises en échec de Gretzky) : « – », pas 0
    const v_ = (k) => { const d_ = catK[k].depuis; return d_ && (x.a || x.s || "9999") < d_ ? null : val(x, catK[k]); };
    return `<span class="pxs" style="--n:${cs.length}">${cs.map(k => `<span class="pxc${k === stK ? " on" : ""}" data-pxs="${k}" title="${L(catK[k].fr, catK[k].en)}"><b>${pbxF(catK[k], v_(k))}</b><small>${pbxAb(t, catK[k])}</small></span>`).join("")}</span>`; };
  return rang(xs.slice(0, 10)) + rang(xs.slice(10, 20));
}
// Toucher une case : la liste se refait sur cette stat, affichée en gros (avant le clic du joueur, qui ouvre sa fiche)
document.addEventListener("click", (e) => {
  const c = e.target.closest?.("[data-pxs]"); if (!c) return;
  e.preventDefault(); e.stopPropagation();
  // La stat déjà affichée : l'ordre s'inverse (Mitch, 26 nov. 2026 : « quand on pèse une 2e fois, ça la ressort dans
  // l'autre sens ») ; une autre stat : elle s'affiche, dans son ordre normal
  const k = c.dataset.pxs;
  if (k === pbxStat() && !S.px_tri){
    const basBon = ["bpg", "ba", "age", "rev", "bcf"].includes(k);
    const cour = S.px_ord || (basBon ? "asc" : "desc");
    S.px_ord = cour === "asc" ? "desc" : "asc";
  } else { S.px_st = k; S.px_ord = ""; }
  S.px_tri = ""; S.px_n = "";
  whatif();
  $("#p-whatif")?.scrollIntoView({ block: "start" });
}, true);
// Le format d'une valeur selon la stat
function pbxF(c, v){
  if (v == null || Number.isNaN(v)) return "–";
  if (c.f === "p") return (v * 100).toFixed(1).replace(".", EN ? "." : ",") + " %";
  if (c.f === "p3") return sv3(v);
  if (c.f === "d") return v.toFixed(2).replace(".", EN ? "." : ",");
  if (c.f === "t"){ const m = Math.floor(v / 60), s_ = Math.round(v % 60); return `${m}:${String(s_).padStart(2, "0")}`; }
  return c.k === "pm" || c.k === "gsaa" ? pmW(v) : nW(v);
}
const pbxRate = (c) => c.f !== "n";                     // les moyennes et les % (pas étirées à 82, moyennées par match)
// Les stats calculées (jamais ajustées deux fois : à partir des composantes déjà ajustées)
const PBX_DER = {
  ppm: [["p", "pj"], (p, pj) => pj ? p / pj : null],
  tp: [["b", "t"], (b, t) => t ? b / t : null],
  mjp: [["mjg", "mjt"], (g, t) => t ? g / t : null],
  p60: [["p", "tgs"], (p, s) => s ? p * 3600 / s : null],
  tbp: [["tbb", "tbt"], (b, t) => t ? b / t : null],
  tbsv: [["tbs", "tbr"], (s, r) => r ? s / r : null],
  ar: [["ta", "sv"], (ta, sv) => ta != null && sv != null ? ta * sv : null],
  ba: [["ta", "sv"], (ta, sv) => ta != null && sv != null ? ta * (1 - sv) : null],
};
// Une ligne d'une saison -> {k: valeur} dans le mode choisi (r : réel ; e : PB Era PJ réels ; 8 : PB Era étiré)
function pbxLigne(cols, row, mode, t, catK){
  const R = row[5], E = row[6], o = {}, pj = R[cols.indexOf("pj")] || 0;
  let k = 1;
  if (mode === "8"){
    if (t === "j") k = pj >= 10 ? 82 / pj : 1;
    else { const cible = pj >= 25 ? 62 : 24; k = pj >= 5 ? cible / pj : 1; }
  }
  cols.forEach((c, x) => {
    let v = mode === "r" ? R[x] : (E[x] ?? (catK[c]?.rec === "egal" ? R[x] : null));
    if (v != null && mode === "8" && catK[c] && !pbxRate(catK[c])) v *= k;
    o[c] = v;
  });
  // Les composantes réelles des gardiens (arrêts, buts accordés) : en réel, les vraies valeurs de la LNH
  if (t === "g" && mode === "r"){ const ia = cols.indexOf("ar"), ib = cols.indexOf("ba"); if (ia >= 0) o._ar = R[ia]; if (ib >= 0) o._ba = R[ib]; }
  o.tgs = o.tg != null && pj ? o.tg * (mode === "8" ? pj * k : pj) : null;      // le temps de glace total (pour /60)
  o._pj = pj; o._k = k;
  return o;
}
// Additionner des saisons (le total sur l'époque). Les moyennes : pondérées par les matchs. part : la part de la saison
// gardée (une équipe choisie, une saison partagée après un échange)
function pbxAjouter(acc, o, catL, part){
  for (const c of catL){
    const v = o[c.k]; if (v == null) continue;
    if (pbxRate(c)){ const w = (o._pj || 0) * part; acc["w_" + c.k] = (acc["w_" + c.k] || 0) + w; acc[c.k] = (acc[c.k] || 0) + v * w; }
    else acc[c.k] = (acc[c.k] || 0) + v * part;
  }
  if (o.tgs != null) acc.tgs = (acc.tgs || 0) + o.tgs * part;
  for (const k of ["_ar", "_ba"]) if (o[k] != null) acc[k] = (acc[k] || 0) + o[k] * part;
  acc._pjr = (acc._pjr || 0) + (o._pj || 0) * part;
}
function pbxFinir(acc, catL, t, mode){
  for (const c of catL) if (pbxRate(c) && acc["w_" + c.k]) acc[c.k] = acc[c.k] / acc["w_" + c.k];
  for (const [k, [src, f]] of Object.entries(PBX_DER)){
    if (!catL.some(c => c.k === k)) continue;
    if (t === "g" && mode === "r" && (k === "ar" || k === "ba")){ acc[k] = acc["_" + k] ?? f(...src.map(s => acc[s])); continue; }
    const v = f(...src.map(s => acc[s]));
    if (v != null && !Number.isNaN(v)) acc[k] = v;
  }
  // % d'arrêts du total en réel : arrêts ÷ tirs (plus juste que la moyenne des %)
  if (t === "g" && mode === "r" && acc._ar != null && acc.ta) acc.sv = acc._ar / acc.ta;
  return acc;
}
// Le minimum de matchs automatique pour une moyenne
const pbxMin = (t, nS) => (t === "g" ? 25 : 41) * Math.min(Math.max(nS, 1), 10);
function pbxPjOk(pj){
  if (!S.px_pj) return true;
  const [op, v] = S.px_pj.split(":"), n = +v;
  return { lt: pj < n, le: pj <= n, eq: pj === n, ge: pj >= n, gt: pj > n }[op] ?? true;
}
// La vue du moteur
async function pbxVue(el, q, jeton = WI_JETON, seul = false){
  const vieux = () => jeton !== WI_JETON;
  const cat = await pbxCat();
  if (vieux()) return;
  if (!cat){ el.innerHTML = wiTypBand() + `<div class="card"><div class="vide">${WIT() ? L("Les stats complètes des séries se récoltent en ce moment : elles arrivent dans quelques calculs. En attendant, efface les filtres pour les buts, passes, points et gardiens.", "Full playoff stats are being collected: they arrive within a few updates. Meanwhile, clear the filters for goals, assists, points and goalies.") : L("Toutes les stats de P.B Stats DB arrivent au prochain calcul.", "All P.B Stats DB stats arrive with the next update.")}</div></div>`; return; }
  const t = pbxT(), catL = cat[t], catK = Object.fromEntries(catL.map(c => [c.k, c]));
  const saisons = pbxEpoque(cat.saisons), une = saisons.length === 1;
  const lig = une ? "tot" : pbxLig();
  const mode = S.wir === "r" ? "r" : S.wir === "e" ? "e" : "8";
  const ageOk = une || lig === "rec";
  // Une stat qui n'a pas de sens ici (l'âge sur plusieurs saisons, une stat que la LNH ne comptait pas encore à la fin de
  // l'époque choisie) : la stat de base à la place
  const finEp = saisons[saisons.length - 1] || "";
  const sensOk = (k) => k === "age" ? ageOk : !!catK[k] && (!catK[k].depuis || catK[k].depuis <= finEp || ["ppm", "tp", "mjp", "p60", "tbp", "tbsv", "ar", "ba"].includes(k));
  let stK = pbxStat(); if (!sensOk(stK)) stK = t === "g" ? "v" : "p";
  const triK = S.px_tri && sensOk(S.px_tri) ? S.px_tri : stK;
  const st = stK === "age" ? { k: "age", fr: "Âge", en: "Age", f: "n", u: L("ans", "yrs") } : catK[stK];
  const tri = triK === "age" ? { k: "age", f: "n" } : catK[triK];
  // Les équipes : celles de la loupe, ou la ville de « Par équipe »
  const eqs = pbxListe(S.px_eq).length ? pbxListe(S.px_eq) : (S.wiv === "eq" && S.wieq ? [S.wieq] : []);
  // Tous les temps sans équipe : les carrières toutes faites (x/car_<t>.json), un seul fichier au lieu de 109 saisons
  const carOk = saisons.length === cat.saisons.length && !eqs.length && lig === "tot" && !S.px_ep;
  if (carOk && !PBXC().car[t]){
    el.innerHTML = `<div class="card"><div class="vide">${L("Chargement des carrières…", "Loading careers…")}</div></div>`;
    PBXC().car[t] = await pbsGet(`x/car_${t}.json`).catch(() => null);
    if (vieux()) return;
  }
  const avecCar = carOk && PBXC().car[t];
  if (S.px_stat && !PBXC().s[cat.saisons[cat.saisons.length - 1]]){ await pbxSaison(cat.saisons[cat.saisons.length - 1]); if (vieux()) return; }
  // Chargement des saisons (toutes en même temps, 8 à la fois)
  const manq = avecCar ? [] : saisons.filter(s => PBXC().s[s] === undefined);
  if (manq.length){
    let n = 0;
    const msg = () => { if (!vieux()) el.innerHTML = `<div class="card"><div class="vide">${L(`Chargement des saisons… ${n}/${manq.length}`, `Loading seasons… ${n}/${manq.length}`)}</div></div>`; };
    msg();
    // Un choix plus récent pendant le chargement : on finit le lot en cours (les saisons restent en cache) puis on lâche
    for (let i = 0; i < manq.length; i += 8){ await Promise.all(manq.slice(i, i + 8).map(s => pbxSaison(s).then(() => { n++; }))); if (vieux()) return; msg(); }
  }
  await natCharger();
  if (vieux()) return;
  const pos = pbxListe(S.px_pos), nats = pbxListe(S.px_nat);
  const ag = ageOk && S.wiage ? wiAgeLu() : null;
  const actifs = S.px_stat ? new Set(((PBXC().s[cat.saisons[cat.saisons.length - 1]] || {})[t]?.r || []).map(r => String(r[0]))) : null;
  const posOk = (p_) => { p_ = p_ === "W" ? "L" : p_ || ""; return !pos.length || pos.includes(p_) || (pos.includes("F") && "CLR".includes(p_) && p_); };
  const natOk = (id) => !nats.length || nats.includes(natInfo(id)?.code || "?");
  const statOk = (id) => !actifs || (S.px_stat === "act" ? actifs.has(id) : !actifs.has(id));
  // Les lignes : une par saison (records) ou le total par joueur
  const out = new Map(), recs = [];
  if (avecCar){
    const C = PBXC().car[t], ix = mode === "r" ? 7 : mode === "e" ? 8 : 9;
    const obj = (a) => { const o = {}; C.c.forEach((c, x) => { if (a[x] != null) o[c] = a[x]; }); return o; };
    for (const r of C.r){
      const id = String(r[0]);
      if (q.length >= 2 && !nrm(r[1]).includes(q)) continue;
      if (t === "j" && !posOk(r[2])) continue;
      if (!natOk(id) || !statOk(id)) continue;
      const v = obj(r[ix]), vr = obj(r[7]);
      if (t === "g" && mode === "r"){ v._ar = v.ar; v._ba = v.ba; }
      vr._ar = vr.ar; vr._ba = vr.ba; vr._pjr = vr.pj;
      out.set(id, { id, n: r[1], pos: r[2], eq: r[3], no: r[4], de: r[5], a: r[6], v, vr, eqPJ: { [r[3]]: 1 } });
    }
  }
  const XD = pbxDatesOn(cat) ? await pbxDatesX(saisons[0], t, PBXC().s[saisons[0]]?.[t]) : null;
  if (vieux()) return;
  for (const s of (avecCar ? [] : saisons)){
    const X = XD || PBXC().s[s]?.[t]; if (!X) continue;
    const ref = wiRefSaison(s);
    for (const row of X.r){
      const id = String(row[0]);
      if (q.length >= 2 && !nrm(row[1]).includes(q)) continue;
      if (t === "j" && !posOk(row[2])) continue;
      if (!natOk(id) || !statOk(id)) continue;
      const ts = String(row[3] || "").split(",").filter(Boolean);
      let part = 1;
      if (eqs.length){
        const sp = row[7];                       // [[équipe, PJ], ...] une saison partagée (src/pbstats_plus.py)
        const avec = ts.filter(e_ => eqs.includes(e_)); if (!avec.length) continue;
        if (ts.length > 1){
          const pjT = sp ? sp.filter(([e_]) => eqs.includes(e_)).reduce((a, [, p_]) => a + p_, 0) : null;
          const pjS = sp ? sp.reduce((a, [, p_]) => a + p_, 0) : null;
          part = sp && pjS ? pjT / pjS : avec.length / ts.length;
        }
      }
      const o = pbxLigne(X.c, row, mode, t, catK);
      const oR = mode === "r" ? o : pbxLigne(X.c, row, "r", t, catK);
      if (lig === "rec"){
        const a_ = wiAge(id, ref);
        if (ag && !wiAgeOk(ag, a_)) continue;
        const acc = {}; pbxAjouter(acc, o, catL, part); pbxFinir(acc, catL, t, mode);
        const accR = {}; pbxAjouter(accR, oR, catL, part); pbxFinir(accR, catL, t, "r");
        acc.age = a_;
        recs.push({ id, n: row[1], pos: row[2], eq: ts[ts.length - 1] || "", no: row[4], s, v: acc, vr: accR, pj: oR._pj * part });
      } else {
        let x = out.get(id);
        if (!x){ x = { id, n: row[1], pos: row[2], eq: ts[ts.length - 1] || "", no: row[4], de: s, a: s, v: {}, vr: {}, eqPJ: {} }; out.set(id, x); }
        pbxAjouter(x.v, o, catL, part); pbxAjouter(x.vr, oR, catL, part);
        x.a = s; if (s < x.de) x.de = s; x.n = row[1]; if (row[4] != null) x.no = row[4];
        for (const e_ of ts) x.eqPJ[e_] = (x.eqPJ[e_] || 0) + (oR._pj || 0) / ts.length;
        if (une) x.age = wiAge(id, ref);
      }
    }
  }
  let L_ = lig === "rec" ? recs : [...out.values()].map(x => {
    pbxFinir(x.v, catL, t, mode); pbxFinir(x.vr, catL, t, "r");
    x.pj = x.vr._pjr || x.vr.pj || 0;
    x.eq = Object.entries(x.eqPJ).sort((a, b) => b[1] - a[1])[0]?.[0] || x.eq;
    x.v.age = x.age;
    return x;
  });
  if (ag && lig !== "rec") L_ = L_.filter(x => wiAgeOk(ag, x.age));
  // Le minimum de matchs : celui choisi (Matchs), sinon automatique pour une moyenne
  const nS = lig === "rec" ? 1 : saisons.length;
  // Une saison en cours (ou courte, comme 2012-13) : au plus la moitié des matchs du joueur qui en a le plus (Mitch,
  // 26 nov. 2026 : toucher PTS/M en 2026-27 ne montrait personne, le minimum de 41 matchs était trop haut en novembre)
  const pjMax = Math.max(0, ...L_.map(x => x.pj || 0));
  const minAuto = !S.px_pj && ((st && pbxRate(st)) || (tri && pbxRate(tri)) || (lig === "rec" && mode === "8")) ? Math.min(pbxMin(t, nS), Math.ceil(pjMax / 2)) : 0;
  L_ = L_.filter(x => pbxPjOk(Math.round(x.pj)) && x.pj >= minAuto);
  // Un ratio dont la LNH ne comptait pas encore le dénominateur au début de sa carrière (les tirs avant 1959-60...) :
  // pas de valeur (sinon ses buts d'avant comptent sur ses tirs d'après : 10 750 % de réussite)
  const PBX_DEN = { tp: "t", mjp: "mjt", p60: "tg", tbp: "tbt", tbsv: "tbr" };
  const val = (x, c) => { if (c.k === "age") return x.v.age;
    const d_ = PBX_DEN[c.k] && catK[PBX_DEN[c.k]]?.depuis; if (d_ && (x.de || x.s || "") < d_) return null; return x.v[c.k]; };
  L_ = L_.filter(x => val(x, tri) != null && val(x, st) != null);
  // L'ordre : choisi, sinon le plus haut d'abord (le plus bas pour la moyenne de buts accordés, les buts accordés et l'âge)
  const basBon = ["bpg", "ba", "age", "rev", "bcf"].includes(tri.k);
  const asc = S.px_ord ? S.px_ord === "asc" : basBon;
  L_.sort((x, y) => (asc ? 1 : -1) * (val(x, tri) - val(y, tri)) || (y.pj - x.pj));
  clReg("pbs", L_, `${t}|${mode}|${lig}`, { t, catL, catK, val, st, tri, asc, lig, ageOk, mode });
  if (seul) return;
  const N = pbxN(), total = L_.length;
  const unite = st.u || "";
  const lignes = L_.slice(0, N).map((x, k) => {
    const et = L("réel", "real");
    const pjTxt = mode === "8" && x.v?.pj != null ? `${nW(x.v.pj)} ${L("matchs PB Era", "PB Era games")} (${L("réels", "real")} ${nW(x.pj)})` : `${nW(x.pj)} ${L("matchs", "games")}`;
    const quand = lig === "rec" ? pbxNomS(x.s) : (x.de === x.a ? pbxNomS(x.de) : `${x.de.slice(0, 4)}-${String(+x.a.slice(0, 4) + 1).slice(2)}`);
    const sous = [st.k !== "age" && mode !== "r" ? `${et} ${pbxF(st, x.vr[st.k])}` : "",
      tri.k !== st.k ? `${tri.k === "age" ? L("âge", "age") : L(tri.fr, tri.en).toLowerCase()} ${pbxF(tri, val(x, tri))}` : "",
      pjTxt, quand, (x.v.age != null && ageOk) ? `${x.v.age} ${L("ans", "yrs")}` : ""].filter(Boolean).join(" · ");
    return pbsLigne(t, k + 1, x.id, x.n, t === "g" ? "G" : x.pos, x.eq, x.no, pbxF(st, val(x, st)), st.f === "n" ? unite : "", sous, "", pbxCases(t, catK, x, val, stK));
  }).join("");
  // L'en-tête : ce qui est cherché, en mots
  const ep = pbxDatesOn(cat) ? `${pbxNomS(saisons[0])}, ${L("du", "from")} ${pbxJourTxt(S.px_d0) || L("début", "start")} ${L("au", "to")} ${pbxJourTxt(S.px_d1) || L("aujourd'hui", "today")}`
    : S.px_ep ? (() => { const [op, v] = S.px_ep.split(":"); return op === "rg" ? `${v.split("-")[0]}-${String(+v.split("-")[1] + 1).slice(2)}` : `${WI_OPS.find(o => o[0] === op)?.[1] || ""} ${pbxNomS(v + String(+v + 1))}`; })()
    : une ? pbxNomS(saisons[0]) : S.wiv === "d" ? L(`les années ${Math.floor(+saisons[0].slice(0, 4) / 10) * 10}`, `the ${Math.floor(+saisons[0].slice(0, 4) / 10) * 10}s`) : L("tous les temps", "all-time");
  const modeTxt = mode === "r" ? L("réel", "real") : mode === "e" || WIT() ? "PB Era · " + L("PJ réels", "real GP") : "PB Era · 82 PJ";
  const depuis = st.depuis && saisons[0] < st.depuis ? L(` La ligue compte cette stat depuis ${pbxNomS(st.depuis)}.`, ` The league has counted this stat since ${pbxNomS(st.depuis)}.`) : "";
  const minTxt = minAuto ? L(` Minimum ${minAuto} matchs (change-le dans Matchs).`, ` Minimum ${minAuto} games (change it in Games).`) : "";
  // Depuis quand la LNH compte la stat affichée, à côté de son nom (Mitch, 26 nov. 2026) ; un ratio : depuis son
  // dénominateur (le % de réussite : depuis qu'on compte les tirs)
  const depSt = st.k === "age" ? null : (PBX_DEN[st.k] && catK[PBX_DEN[st.k]]?.depuis) || st.depuis;
  const nomSt = L(st.fr || "Âge", st.en || "Age") + (depSt ? ` <span class="st-dep">· ${L("comptée depuis", "counted since")} ${pbxNomS(depSt)}</span>` : "");
  const tete = `<div class="cp-tete">${titrePB("P.B Stats DB", nomSt)}<p>${L(`${t === "g" ? "Gardiens" : "Patineurs"}, ${ep}${lig === "rec" ? ", meilleures saisons" : ""}, ${modeTxt}. ${total.toLocaleString(LANG)} ${lig === "rec" ? "saisons" : "joueurs"}.`,
    `${t === "g" ? "Goalies" : "Skaters"}, ${ep}${lig === "rec" ? ", best seasons" : ""}, ${modeTxt}. ${total.toLocaleString(LANG)} ${lig === "rec" ? "seasons" : "players"}.`)}${depuis}${minTxt}</p></div>`;
  const plus = total > N ? `<button class="lien-plus pbx-plus" data-pxplus="${N * 2}">${L(`Voir plus : +${Math.min(N, total - N).toLocaleString(LANG)}`, `Show more: +${Math.min(N, total - N).toLocaleString(LANG)}`)}</button>` : "";
  const rec = st.rec ? `<p class="aide">${pbxRecette(st)}</p>` : "";
  // Personne : on dit ce qui filtre (le nom cherché en premier : c'est souvent lui) et on offre d'effacer
  const qv = ($("#wi-q")?.value || "").trim();
  const rien = `<div class="card"><div class="vide">${L("Aucun joueur avec ces filtres", "No player with these filters")}${qv ? L(` (recherche « ${echapper(qv)} »)`, ` (search “${echapper(qv)}”)`) : ""}.
    <button type="button" class="chip pbx-raz" style="margin-top:10px">${L("Effacer les filtres", "Clear filters")}</button></div></div>`;
  el.innerHTML = wiTypBand() + tete + (lignes || rien) + plus + rec;
  ptListeTab("p-whatif");
}
// La recette PB Era de la stat, en mots (sous la liste)
function pbxRecette(c){
  const R = {
    pb: L("PB Era : l'algo de P.B Stats DB (ère d'aujourd'hui, par match-joueur).", "PB Era: the P.B Stats DB algorithm (today's era, per player-game)."),
    rythme: L("PB Era : contre le rythme de la ligue de cette stat (par match-joueur), ramené à la moyenne des 20 dernières saisons.", "PB Era: against the league's rate of this stat (per player-game), brought to the average of the last 20 seasons."),
    arena: L("PB Era : rythme de la ligue + le biais du marqueur de son aréna (certains arénas comptent beaucoup plus que d'autres ; méthode des facteurs d'aréna, matchs à domicile vs à l'étranger).", "PB Era: league rate + his home rink's scorer bias (some rinks count far more than others; rink factors, home vs road games)."),
    decision: L("PB Era : sa part des décisions, ramenée à celle d'aujourd'hui (comme les victoires).", "PB Era: his share of decisions, brought to today's (like wins)."),
    nul: L("PB Era : 0, il n'y a plus de nuls aujourd'hui (déjà redistribués dans les victoires).", "PB Era: 0, there are no ties today (already redistributed into wins)."),
    situation: L("PB Era : contre le % d'arrêts de la ligue dans la même situation.", "PB Era: against the league's save % in the same situation."),
    gsaa: L("Buts sauvés vs la moyenne de la ligue de sa saison ; PB Era : ramené au volume de tirs d'aujourd'hui.", "Goals saved vs his season's league average; PB Era: brought to today's shot volume."),
    egal: L("Pas d'ajustement : cette stat se compare d'égal à égal d'une époque à l'autre.", "No adjustment: this stat compares evenly across eras."),
    derive: L("Calculée à partir des stats déjà ajustées (jamais ajustée deux fois).", "Computed from already-adjusted stats (never adjusted twice)."),
  };
  return R[c.rec] || "";
}
// Les rangées de la loupe (dans le panneau 🔍 de la section)
function pbxTiroir(cat){
  const t = pbxT(), lig = pbxLig();
  const ch = (k, v, txt, on, extra = "") => `<button class="chip${extra}" data-px="${k}" data-pv="${v}" aria-pressed="${!!on}">${txt}</button>`;
  const lbl = (x) => `<span class="lbl">${x}</span>`;
  const h = (n, x) => `<span class="px-n">${n}</span>${x}`;
  const set = (id, html, resume) => { const el = $("#" + id); if (!el) return; el.innerHTML = html; if (resume !== undefined) el.dataset.resume = resume; };
  const voir = (id, ok) => { const el = $("#" + id); if (el) el.hidden = !ok; };
  // Patineurs / gardiens
  set("px-t", ch("px_t", "j", L("Patineurs", "Skaters"), t === "j" && !S.wteq, " px-seg") + ch("px_t", "g", L("Gardiens", "Goalies"), t === "g" && !S.wteq, " px-seg")
    + ch("px_t", "e", L("Équipes", "Teams"), S.wteq === 1, " px-seg") + ch("px_t", "a", "PB Analytics", S.wteq === "a", " px-seg"),
    S.wteq === "a" ? "PB Analytics" : S.wteq ? L("Équipes", "Teams") : t === "g" ? L("Gardiens", "Goalies") : "");
  // Équipes : la vue a ses propres choix (saison, équipe, groupe de stats) ; le reste de la loupe (joueurs) se cache
  document.querySelectorAll('[id^="px-"], #f-wiage').forEach(el => { if (el.id !== "px-t" && !el.closest("#px-t")) el.classList.toggle("px-eqcache", !!S.wteq); });
  $("#wi-q")?.closest(".row")?.classList.toggle("px-eqcache", !!S.wteq);      // la recherche de joueurs aussi
  // 1 Époque
  const sais = cat?.saisons || [];
  const an0 = +String(sais[0] || "19171918").slice(0, 4), an1 = +String(sais[sais.length - 1] || "20262027").slice(0, 4);
  const [op, v] = (S.px_ep || "").split(":");
  const quoi = S.px_ep ? "ans" : S.wiv === "s" ? "s" : S.wiv === "d" ? "d" : "";
  $("#px-h1").innerHTML = h(1, L("Époque", "Era"));
  set("px-ep", ch("px_ep", "", L("Tous les temps", "All-time"), quoi === "") + ch("px_ep", "d", L("Décennie", "Decade"), quoi === "d")
    + ch("px_ep", "s", L("Une saison", "One season"), quoi === "s") + ch("px_ep", "ans", L("Années", "Years"), quoi === "ans"),
    quoi === "ans" ? "" : undefined);
  let ep2 = "";
  if (quoi === "d"){
    const decs = cat?.saisons ? [...new Set(sais.map(s => Math.floor(+s.slice(0, 4) / 10) * 10))] : [];
    const d = S.wid != null ? +S.wid : decs[decs.length - 1];
    ep2 = decs.map(x => `<button class="chip" data-wid="${x}" aria-pressed="${x === d}">${x}</button>`).join("");
  } else if (quoi === "s"){
    const sz = S.wis && sais.includes(S.wis) ? S.wis : sais[sais.length - 1];
    ep2 = `<select id="px-sz" aria-label="${L("Saison", "Season")}">${[...sais].reverse().map(x => `<option value="${x}"${x === sz ? " selected" : ""}>${pbxNomS(x)}</option>`).join("")}</select>`;
  } else if (quoi === "ans"){
    const pas = (cle, n, sens) => `<button class="wi-agb" data-px="px_epn" data-pv="${cle}:${Math.max(an0, Math.min(an1, n + sens))}" aria-label="${sens < 0 ? "−" : "+"}">${sens < 0 ? "−" : "+"}</button>`;
    if (op === "rg"){
      const [a, b] = v.split("-").map(Number);
      ep2 = ch("px_epop", "ge", "≥", false, " wi-op") + ch("px_epop", "rg", L("Entre", "Between"), true)
        + `<span class="wi-ag">${pas("a", a, -1)}<b>${pbxNomS(a + "" + (a + 1))}</b>${pas("a", a, 1)}</span><span class="px-et">${L("et", "and")}</span><span class="wi-ag">${pas("b", b, -1)}<b>${pbxNomS(b + "" + (b + 1))}</b>${pas("b", b, 1)}</span>`;
    } else {
      const n = +v;
      ep2 = WI_OPS.map(([k, x]) => ch("px_epop", k, x, op === k, " wi-op")).join("") + ch("px_epop", "rg", L("Entre", "Between"), false)
        + `<span class="wi-ag">${pas("n", n, -1)}<b>${pbxNomS(n + "" + (n + 1))}</b>${pas("n", n, 1)}</span>`;
    }
    const el = $("#px-ep"); if (el) el.dataset.resume = L("Années ", "Years ") + (op === "rg" ? `${v.split("-")[0]}-${+v.split("-")[1] + 1}` : `${WI_OPS.find(o => o[0] === op)?.[1]} ${pbxNomS(v + String(+v + 1))}`);
  }
  // La 2e rangée de l'époque (signes, années, décennies, saison) : son résumé est déjà dans la 1re
  set("px-ep2", ep2, ""); voir("px-ep2", !!ep2);
  const dOk = cat && pbxDatesOk(cat) && !S.wteq;
  if (!dOk){ S.px_d0 = ""; S.px_d1 = ""; }
  voir("px-dates", dOk);
  if (dOk){
    set("px-dates", lbl(L("Dates", "Dates")) + `<label class="px-d">${L("Du", "From")} <input type="date" id="px-d0" value="${S.px_d0 || ""}"></label><label class="px-d">${L("au", "to")} <input type="date" id="px-d1" value="${S.px_d1 || ""}"></label>`
      + (S.px_d0 || S.px_d1 ? `<button class="chip" data-pxd="raz">${L("Toute la saison", "Whole season")}</button>` : ""),
      S.px_d0 || S.px_d1 ? `${L("Du", "From")} ${pbxJourTxt(S.px_d0) || L("début", "start")} ${L("au", "to")} ${pbxJourTxt(S.px_d1) || L("aujourd'hui", "today")}` : "");
    // Les bornes : le 1er et le dernier soir de match de la saison
    pbxJours(sais[sais.length - 1]).then(X => { if (!X?.jours?.length) return; for (const id of ["px-d0", "px-d1"]){ const i = $("#" + id); if (i){ i.min = X.jours[0]; i.max = X.jours[X.jours.length - 1]; } } });
  }
  const elEp = $("#px-ep");
  if (elEp && quoi === "s") elEp.dataset.resume = L("Saison ", "Season ") + pbxNomS(S.wis && sais.includes(S.wis) ? S.wis : sais[sais.length - 1]);
  if (elEp && quoi === "d") elEp.dataset.resume = L("Les années ", "The ") + (S.wid != null ? S.wid : Math.floor(an1 / 10) * 10) + L("", "s");
  if (elEp && quoi === "") elEp.dataset.resume = "";
  const une = cat ? pbxUneSaison(cat) : S.wiv === "s";
  // 2 Bassin
  $("#px-h2").innerHTML = h(2, L("Bassin de joueurs", "Player pool"));
  voir("f-wiage", une || lig === "rec");                 // l'âge : une seule saison ou les records
  const pos = pbxListe(S.px_pos);
  set("px-pos", lbl(L("Position", "Position")) + ch("px_pos", "", L("Tous", "All"), !pos.length)
    + [["F", L("Avants", "Forwards")], ["C", "C"], ["L", L("AG", "LW")], ["R", L("AD", "RW")], ["D", "D"]].map(([k, x]) => ch("px_pos", k, x, pos.includes(k))).join(""),
    pos.length ? `${L("Position", "Position")} : ${pos.join(", ")}` : "");
  voir("px-pos", t === "j");
  const nats = pbxListe(S.px_nat);
  const top = ["CAN", "USA", "SWE", "FIN", "RUS", "CZE", "SVK", "GER", "SUI", "DEN", "LAT", "AUT", "NOR", "SLO", "BLR", "FRA", "GBR", "URS", "TCH", "KAZ", "UKR", "NED", "POL", "AUS", "JPN", "KOR", "ITA", "HUN", "EST", "LTU", "CRO", "BRA", "RSA", "NGR", "JAM", "VEN", "BAH", "TPE"];
  const vus = S.px_natx ? top : top.slice(0, 8);
  set("px-nat", lbl(L("Nationalité", "Nationality")) + ch("px_nat", "", L("Tous", "All"), !nats.length)
    + vus.map(k => ch("px_nat", k, k, nats.includes(k))).join("") + (S.px_natx ? "" : `<button class="chip" data-px="px_natx" data-pv="1">+</button>`),
    nats.length ? `${L("Nationalité", "Nationality")} : ${nats.join(", ")}` : "");
  const [pop, pv] = (S.px_pj || "").split(":"), pn = +pv || 100;
  set("px-pj", lbl(L("Matchs", "Games")) + ch("px_pj", "", L("Tous", "All"), !S.px_pj)
    + WI_OPS.filter(([k]) => ["ge", "le"].includes(k)).map(([k, x]) => ch("px_pj", `${k}:${pn}`, x, pop === k, " wi-op")).join("")
    + `<span class="wi-ag"><button class="wi-agb" data-px="px_pj" data-pv="${pop || "ge"}:${Math.max(1, pn - (pn > 100 ? 50 : 10))}">−</button><b>${pn}</b><button class="wi-agb" data-px="px_pj" data-pv="${pop || "ge"}:${pn + (pn >= 100 ? 50 : 10)}">+</button></span>`,
    S.px_pj ? `${L("PJ", "GP")} ${WI_OPS.find(o => o[0] === pop)?.[1]} ${pn}` : "");
  set("px-stat", lbl(L("Statut", "Status")) + ch("px_stat", "", L("Tous", "All"), !S.px_stat) + ch("px_stat", "act", L("Actifs", "Active"), S.px_stat === "act")
    + ch("px_stat", "ret", L("Retraités", "Retired"), S.px_stat === "ret"), S.px_stat ? (S.px_stat === "act" ? L("Actifs", "Active") : L("Retraités", "Retired")) : "");
  // Les équipes : plusieurs à la fois, toutes celles de l'histoire (les actuelles d'abord)
  const eqs = pbxListe(S.px_eq);
  const toutes = (PBT().meta?.equipes || []).slice();
  const act = toutes.filter(x => !VILLES[x]?.[2]).sort(), anc = toutes.filter(x => VILLES[x]?.[2] || !VILLES[x]).sort();
  const pq = (x) => `<button type="button" class="peq" data-fe="px_eq" data-t="${x}" aria-pressed="${eqs.includes(x)}" style="--c:${palette(x).f};--ct:${palette(x).t};--cb:${palette(x).c};--df:${palette(x).d};--dt:${palette(x).dt};--dl:${palette(x).dl}" title="${NOMS_EQ[x] || ville(x)}">${x}</button>`;
  const elE = $("#px-eqs");
  if (elE) elE.innerHTML = `<div class="px-sl">${L("Équipes", "Teams")} <small>${L("plusieurs à la fois", "several at once")}</small></div><div class="eq-filtre">${act.map(pq).join("")}</div>`
    + (anc.length ? `<details class="px-anc"${anc.some(x => eqs.includes(x)) ? " open" : ""}><summary>${L("Les anciennes", "Former teams")}</summary><div class="eq-filtre">${anc.map(pq).join("")}</div></details>` : "");
  // 3 La stat affichée : toutes celles du catalogue pour ce type, groupées ; celles que la LNH ne comptait pas pendant
  // toute l'époque choisie disparaissent
  $("#px-h3").innerHTML = h(3, L("Ce qu'on affiche", "What to show"));
  const catL = cat?.[t] || [];
  const ep = cat ? pbxEpoque(cat.saisons) : [];
  const dernier = ep[ep.length - 1] || "";
  const PBX_COMP = { ppm: ["p", "pj"], tp: ["b", "t"], mjp: ["mjg", "mjt"], p60: ["p", "tg"], tbp: ["tbb", "tbt"], tbsv: ["tbs", "tbr"] };
  const depC = (c) => PBX_COMP[c.k] ? PBX_COMP[c.k].map(k => catL.find(x => x.k === k)?.depuis).reduce((a, b) => !a || !b ? null : a > b ? a : b) : c.depuis;
  const dispo = (c) => { const d = depC(c); return !!d && d <= dernier; };
  const stK = pbxStat();
  const GRP = { base: ["La base", "Basics"], pun: ["Punitions", "Penalties"], an: ["Avantage numérique", "Power play"], dn: ["Désavantage numérique", "Shorthanded"],
    fe: ["Forces égales", "Even strength"], clutch: ["Buts qui comptent", "Clutch goals"], tirs: ["Tirs", "Shots"], phys: ["Jeu physique et rondelle", "Physical and puck play"],
    mj: ["Mises au jeu", "Faceoffs"], tg: ["Temps de glace", "Ice time"], tdb: ["Tirs de barrage", "Shootout"], glace: ["Sur la glace", "On ice"], poss: ["Possession", "Possession"],
    sit: ["% d'arrêts par situation", "Save % by situation"], avance: ["Avancées", "Advanced"], autre: ["Autres", "Other"] };
  const parG = {};
  for (const c of catL.filter(dispo)) (parG[c.grp || "autre"] ||= []).push(c);
  if (une || lig === "rec") (parG.base ||= []).push({ k: "age", fr: "Âge", en: "Age" });
  const cs = Object.entries(parG).map(([g, L0]) => `<span class="px-g">${L(...(GRP[g] || [g, g]))}</span>` + L0.map(c => ch("px_st", c.k, L(c.fr, c.en), stK === c.k)).join("")).join("");
  const elSt = $("#px-st"); if (elSt) elSt.dataset.raz = t === "g" ? "v" : "p";
  // Pas encore de catalogue (docs/pbstats/x/cat.json) : les stats d'avant (points, buts, passes...), pour que la loupe
  // fasse tout même sans PB Stats+ (les anciens boutons du haut sont partis, 20 nov. 2026)
  const leg = Object.entries(WI_MODES).filter(([k, M]) => k !== "sw" && k !== "gsw" && (M.j === "g") === (t === "g"))
    .map(([k, M]) => `<button type="button" class="chip px-leg" data-v="${k}" aria-pressed="${(S.wi || "p") === k}">${L(...M.nom).replace(/^(Gardiens|Goalies) : /, "")}</button>`).join("");
  set("px-st", cs || leg || `<span class="aide" style="margin:0">${L("Les stats complètes arrivent au prochain calcul.", "Full stats arrive with the next update.")}</span>`,
    S.px_st ? `${L("Stat", "Stat")} : ${L((catL.find(c => c.k === S.px_st) || { fr: "Âge", en: "Age" }).fr, (catL.find(c => c.k === S.px_st) || { en: "Age" }).en)}` : "");
  // 3b Trier par
  $("#px-h3b").innerHTML = h("3b", L("Trier par", "Sort by"));
  set("px-tri", ch("px_tri", "", L("Comme l'affichage", "Same as shown"), !S.px_tri) + ch("px_tri", "cus", "Custom", !!S.px_tri),
    S.px_tri ? `${L("Trier par", "Sort by")} : ${S.px_tri === "age" ? L("Âge", "Age") : L(catL.find(c => c.k === S.px_tri)?.fr || "", catL.find(c => c.k === S.px_tri)?.en || "")}` : "");
  const triS = S.px_tri && S.px_tri !== "cus" ? S.px_tri : "";
  set("px-tri2", S.px_tri ? `<select id="px-trisel" aria-label="${L("Trier par", "Sort by")}">${catL.filter(dispo).map(c => `<option value="${c.k}"${c.k === triS ? " selected" : ""}>${L(c.fr, c.en)}</option>`).join("")}${(une || lig === "rec") ? `<option value="age"${triS === "age" ? " selected" : ""}>${L("Âge", "Age")}</option>` : ""}</select>` : "");
  voir("px-tri2", !!S.px_tri);
  set("px-ord", lbl(L("Ordre", "Order")) + ch("px_ord", "", L("Auto", "Auto"), !S.px_ord) + ch("px_ord", "desc", L("↓ Plus haut", "↓ Highest"), S.px_ord === "desc") + ch("px_ord", "asc", L("↑ Plus bas", "↑ Lowest"), S.px_ord === "asc"),
    S.px_ord ? (S.px_ord === "asc" ? L("↑ Plus bas", "↑ Lowest") : L("↓ Plus haut", "↓ Highest")) : "");
  // 4 Les lignes
  $("#px-h4").innerHTML = h(4, L("Lignes", "Rows"));
  set("px-lig", ch("px_lig", "tot", L("Total sur l'époque", "Total over the era"), lig !== "rec") + ch("px_lig", "rec", L("Meilleures saisons (records)", "Best seasons (records)"), lig === "rec"));
  voir("px-lig", !une); voir("px-h4", !une);
  // 5 Stats additionnelles : les presets (les nôtres + ceux gardés dans ton navigateur) et les 20 cases en listes
  $("#px-h5").innerHTML = h(5, L("Stats additionnelles", "Additional stats"));
  const xs = pbxXs(t), P0 = pbxPresets(), perso = Object.keys(P0).filter(n => P0[n].t === t);
  const optS = (sel) => `<option value="">—</option>` + Object.entries(parG).map(([g, L0]) => `<optgroup label="${L(...(GRP[g] || [g, g]))}">${L0.filter(c => c.k !== "age").map(c => `<option value="${c.k}"${c.k === sel ? " selected" : ""}>${L(c.fr, c.en)}</option>`).join("")}</optgroup>`).join("");
  set("px-xsp", `<select id="px-xspre" aria-label="${L("Presets", "Presets")}"><option value="">${L("Presets…", "Presets…")}</option>`
    + `<optgroup label="PuckProb">${PBX_PRE[t].map(([k, fr, en]) => `<option value="pb:${k}">${L(fr, en)}</option>`).join("")}</optgroup>`
    + (perso.length ? `<optgroup label="${L("Les miens", "Mine")}">${perso.map(n => `<option value="u:${echapper(n)}">${echapper(n)}</option>`).join("")}</optgroup>` : "") + `</select>`
    + `<input id="px-xsnom" type="text" maxlength="24" placeholder="${L("Nom du preset", "Preset name")}" aria-label="${L("Nom du preset", "Preset name")}">`
    + `<button type="button" class="chip" data-pxxs="garder">${L("Enregistrer", "Save")}</button>`
    + (perso.length ? `<button type="button" class="chip" data-pxxs="oublier">${L("Effacer le preset", "Delete preset")}</button>` : "")
    + `<button type="button" class="chip" data-pxxs="vider">${L("Vider", "Clear")}</button>`,
    xs.some(Boolean) ? L(`${xs.filter(Boolean).length} stats additionnelles`, `${xs.filter(Boolean).length} additional stats`) : "");
  set("px-xs", `<div class="px-xsg">${Array.from({ length: 20 }, (_, i) => `<label><span>${i + 1}${i < 10 ? "↑" : "↓"}</span><select data-pxxi="${i}" aria-label="${L(`Case ${i + 1}`, `Slot ${i + 1}`)}">${optS(xs[i] || "")}</select></label>`).join("")}</div>`, "");
  // Les rangées d'avant : remplacées par celles-ci
  ["f-wipos", "f-witri", "f-wiord", "fe-wi"].forEach(id => voir(id, false));
  // Les boutons du haut suivent la loupe : une stat ou une époque qu'ils n'ont pas -> aucun allumé
  document.querySelectorAll("#f-wi .chip").forEach(x => x.setAttribute("aria-pressed", !S.px_st && !S.px_t && x.dataset.v === (S.wi || "p")));
  if (S.px_ep) document.querySelectorAll("#f-wiv .chip").forEach(x => x.setAttribute("aria-pressed", "false"));
}
// Les touchers de la loupe
document.addEventListener("click", (e) => {
  const b = e.target.closest?.("[data-px]");
  if (b){
    const k = b.dataset.px, v = b.dataset.pv || "";
    const t = pbxT();
    if (k === "px_t" && v === "e"){ S.wteq = 1; }
    else if (k === "px_t" && v === "a"){ S.wteq = "a"; }
    else if (k === "px_t"){
      S.wteq = 0;
      S.px_t = v; S.px_st = ""; S.px_tri = ""; S.wi = v === "g" ? (pbxLig() === "rec" ? "gsr" : "gv") : (pbxLig() === "rec" ? "sr" : "p");
      if (S.px_t === (WI_MODES[S.wi]?.j === "g" ? "g" : "j")) S.px_t = "";
    } else if (k === "px_ep"){
      if (v === "ans"){ S.px_ep = S.px_ep || `ge:${new Date().getFullYear() - 11}`; }
      else { S.px_ep = ""; S.wiv = v === "s" ? "s" : v === "d" ? "d" : ""; }
    } else if (k === "px_epop"){
      const [op, n] = (S.px_ep || "ge:2005").split(":");
      const a = op === "rg" ? +n.split("-")[0] : +n;
      S.px_ep = v === "rg" ? `rg:${a}-${Math.min(a + 9, new Date().getFullYear())}` : `${v}:${a}`;
    } else if (k === "px_epn"){
      const [cle, n] = v.split(":"), [op, x] = (S.px_ep || "ge:2005").split(":");
      if (op === "rg"){ let [a, b2] = x.split("-").map(Number); if (cle === "a") a = +n; else b2 = +n; if (a > b2) [a, b2] = [b2, a]; S.px_ep = `rg:${a}-${b2}`; }
      else S.px_ep = `${op}:${n}`;
    } else if (k === "px_pos" || k === "px_nat"){
      if (!v) S[k] = "";
      else { const L0 = pbxListe(S[k]); S[k] = (L0.includes(v) ? L0.filter(x => x !== v) : [...L0, v]).join(","); }
    } else if (k === "px_st"){
      const leg = PBX_LEG[t][v];
      if (leg && !S.px_t){
        S.px_st = "";
        S.wi = pbxLig() === "rec" && (v === "p" || v === "v") ? (v === "p" ? "sr" : "gsr") : leg;
      } else S.px_st = v;
    } else if (k === "px_tri"){
      S.px_tri = v === "cus" ? (S.px_tri || pbxStat()) : "";
    } else if (k === "px_lig"){
      const st = pbxStat();
      S.px_lig = "";
      if (v === "rec" && (st === "p" || st === "v") && !S.px_st) S.wi = st === "p" ? "sr" : "gsr";
      else if (v === "rec") S.px_lig = "rec";
      else if (WI_MODES[S.wi || "p"]?.saisons) S.wi = WI_MODES[S.wi].j === "g" ? "gv" : "p";
    } else S[k] = v;
    S.px_n = "";
    whatif(); return;
  }
  const m = e.target.closest?.("[data-pxplus]");
  if (m){ S.px_n = m.dataset.pxplus; whatif(); }
});
document.addEventListener("change", (e) => {
  if (e.target.id === "px-sz"){ S.wis = e.target.value; S.wiv = "s"; whatif(); }
  if (e.target.id === "px-trisel"){ S.px_tri = e.target.value; whatif(); }
  if (e.target.dataset?.pxxi != null){ const t = pbxT(), L0 = pbxXs(t); while (L0.length < 20) L0.push(""); L0[+e.target.dataset.pxxi] = e.target.value; pbxXsSet(t, L0); whatif(); }
  if (e.target.id === "px-xspre" && e.target.value){
    const t = pbxT(), [src, k] = [e.target.value.slice(0, e.target.value.indexOf(":")), e.target.value.slice(e.target.value.indexOf(":") + 1)];
    const v = src === "pb" ? (PBX_PRE[t].find(x => x[0] === k) || [])[3] : (pbxPresets()[k] || {}).v;
    if (v != null){ pbxXsSet(t, v.split(",")); if (src === "u") S.px_xsnom = k; whatif(); }
  }
});
document.addEventListener("click", (e) => {
  const b = e.target.closest?.("[data-pxxs]"); if (!b) return;
  const t = pbxT(), act = b.dataset.pxxs;
  if (act === "vider") pbxXsSet(t, []);
  if (act === "garder"){
    const nom = ($("#px-xsnom")?.value || "").trim() || L(`Preset ${Object.keys(pbxPresets()).length + 1}`, `Preset ${Object.keys(pbxPresets()).length + 1}`);
    const P0 = pbxPresets(); P0[nom] = { t, v: pbxXs(t).join(",") }; pbxLS("pp_pxpre", JSON.stringify(P0)); S.px_xsnom = nom;
  }
  if (act === "oublier"){
    // Le preset choisi dans la liste, sinon le dernier chargé ou enregistré
    const sel = $("#px-xspre")?.value || "", nom = sel.startsWith("u:") ? sel.slice(2) : S.px_xsnom;
    const P0 = pbxPresets(); if (nom && P0[nom]){ delete P0[nom]; pbxLS("pp_pxpre", JSON.stringify(P0)); S.px_xsnom = ""; }
  }
  whatif();
});
document.addEventListener("click", (e) => {
  const wr = e.target.closest?.("[data-wir]");
  if (wr){ S.wir = wr.dataset.wir; S.px_n = ""; whatif(); return; }
  for (const k of ["wipos", "wiage", "witri", "wiord"]){
    const b = e.target.closest?.(`[data-${k}]`);
    if (b){ S[k] = b.dataset[k]; whatif(); return; }
  }
  const v = e.target.closest?.("#f-wiv [data-wiv]");
  if (v){ S.wiv = v.dataset.wiv; S.px_ep = ""; S.px_n = ""; whatif(); return; }
  const q = e.target.closest?.("[data-wieq]");
  if (q && q.dataset.wiss){ S.wiv = "s"; S.wis = q.dataset.wiss; S.wiseq = q.dataset.wieq; $("#wi-modal").hidden = true; whatif(); $("#p-whatif").scrollIntoView({ block: "start" }); return; }
  if (q){ S.wiv = "eq"; S.wieq = q.dataset.wieq; if (!q.dataset.wieq) S.fe_wi = ""; $("#wi-modal").hidden = true; whatif(); $("#p-whatif").scrollIntoView({ block: "start" }); return; }
  const qs = e.target.closest?.("[data-wiseq]");
  if (qs){ S.wiseq = qs.dataset.wiseq; if (!qs.dataset.wiseq) S.fe_wi = ""; whatif(); return; }
  const d = e.target.closest?.("[data-wid]");
  if (d){ S.wid = d.dataset.wid; whatif(); return; }
  const z = e.target.closest?.("[data-wis]");
  if (z){ S.wiv = "s"; S.wis = z.dataset.wis; S.wiseq = ""; $("#wi-modal").hidden = true; whatif(); $("#p-whatif").scrollIntoView({ block: "start" }); }
});
document.addEventListener("change", (e) => { if (e.target.id === "wi-sz"){ S.wis = e.target.value; whatif(); } });
// Saison régulière / Séries / Total : un seul choix pour PB Stats, la Carrière d'un joueur et l'Histoire d'une équipe
document.addEventListener("click", (e) => {
  const sel = e.target.closest?.("[data-wityp]"); if (!sel || sel.disabled) return;
  if ((S.wityp || "") === sel.dataset.wityp) return;
  S.wityp = sel.dataset.wityp; S.px_n = "";
  const pane = sel.closest(".fen-pane");
  if (pane){ delete pane.dataset.ok; fenMontrer(pane.dataset.o); return; }
  whatif();
});
// Records : chaque saison de chaque patineur. sr = les vrais points (la saison en cours : son rythme sur 82 matchs),
// sw = les points what if (ère d'aujourd'hui et 82 matchs). Une ligne = une saison ; touche-la pour la carte du joueur.
function wiSaisons(mode, q, feq){
  if (mode === "gsr" || mode === "gsw") return wiSaisonsG(mode, q, feq);
  const cur = String(WT().saison || ""), tous = [];
  for (const [i, x] of Object.entries(WT().j)){
    if (q.length >= 2 && !nrm(x.n).includes(q)) continue;
    for (const r of x.s || []){
      const [s, eq, pj, b, a, p, , , , , wp] = r;
      if (feq && !String(eq).split(",").includes(feq)) continue;
      if (WI_REC.d != null && Math.floor(+String(s).slice(0, 4) / 10) * 10 !== WI_REC.d) continue;
      const enCours = s === cur;
      if (enCours && pj < 10) continue;
      const v = mode === "sr" ? (enCours ? Math.round(p / pj * 82) : p) : wp;
      if (v == null) continue;
      tous.push({ i, x, s, eq, pj, b, a, p, wp, v, enCours });
    }
  }
  // La loupe dans les records : la position et l'âge pendant CETTE saison-là (avant : rien n'agissait ici)
  const pos = WI_OK.pos ? S.wipos || "" : "", ag = WI_OK.age && !wiSansAge() ? wiAgeLu() : null;
  const posOk = (x) => { const p_ = x.pos === "W" ? "L" : x.pos || ""; return !pos || (pos === "F" ? p_ !== "" && "CLRF".includes(p_) : p_ === pos); };
  const garde = tous.filter(r => posOk(r.x) && (!ag || wiAgeOk(ag, wiAge(r.i, wiRefSaison(r.s)))));
  tous.length = 0; tous.push(...garde);
  tous.sort((u, w) => w.v - u.v);
  Object.assign(COTE, { n: tous.length, inv: false });
  const saisonTxt = (s) => `${s.slice(0, 4)}-${s.slice(6)}`;
  return tous.slice(0, pbxN()).map((r, k) => {
    const sous = r.enCours
      ? (mode === "sr" ? L("rythme sur 82", "82-game pace") : L("PB, rythme", "PB, pace"))
      : (mode === "sr" ? L("points réels", "real points") : L(`PB · réel ${r.p} pts`, `PB · real ${r.p} pts`));
    return `<button class="wi-l wi-r" data-t="j" data-id="${r.i}" data-c="${r.eq}" style="${eqV(r.eq)}"><span class="rg">${k + 1}</span>${wiRond(r.x, r.i)}
      <span class="nm">${nomP(r.x.n, "j")}<small>${saisonTxt(r.s)} · ${r.eq} · ${r.pj} ${L("matchs", "games")}${r.enCours ? ` · <b class="wi-cours">${L("EN COURS", "IN PROGRESS")}</b>` : ""}</small><span class="wi-st">${r.b} ${L("B", "G")} · ${r.a} A · ${r.p} PTS</span></span>
      <span class="v">${coteHTML(k + 1)}${r.v}<small>${sous}</small></span></button>`;
  });
}
// Records des gardiens : chaque saison de chaque gardien, classée aux victoires. gsr = les vraies (la saison en cours :
// son rythme sur le nombre de matchs d'un gardien no 1 du What if, après 10 matchs) ; gsw = les victoires what if.
// Une ligne de gardien : [saison, équipe, PJ, V, % arrêts, PJ what if, V what if, % what if, moyenne, moyenne what if]
function wiSaisonsG(mode, q, feq){
  const cur = String(WT().saison || ""), tous = [], n1 = (WT().regles?.g || [])[0] || 62;
  for (const [i, x] of Object.entries(WT().g || {})){
    if (q.length >= 2 && !nrm(x.n).includes(q)) continue;
    for (const r of x.s || []){
      const [s, eq, pj, v, sv, , vw, svw, mba] = r;
      if (feq && !String(eq).split(",").includes(feq)) continue;
      if (WI_REC.d != null && Math.floor(+String(s).slice(0, 4) / 10) * 10 !== WI_REC.d) continue;
      const enCours = s === cur;
      if (enCours && pj < 10) continue;
      const val = mode === "gsr" ? (enCours ? Math.round(v / pj * n1) : v) : (vw == null ? null : Math.round(vw));
      if (val == null || pj == null) continue;
      tous.push({ i, x, s, eq, pj, v, sv, svw, mba, val, enCours });
    }
  }
  tous.sort((u, w) => w.val - u.val || (w.sv || 0) - (u.sv || 0));
  Object.assign(COTE, { n: tous.length, inv: false });
  const saisonTxt = (s) => `${s.slice(0, 4)}-${s.slice(6)}`;
  return tous.slice(0, pbxN()).map((r, k) => {
    const sous = r.enCours ? (mode === "gsr" ? L(`rythme sur ${n1}`, `${n1}-game pace`) : L("PB, rythme", "PB, pace"))
      : (mode === "gsr" ? L("victoires", "wins") : L(`PB · réel ${r.v} V`, `PB · real ${r.v} W`));
    return `<button class="wi-l wi-r" data-t="g" data-id="${r.i}" data-c="${r.eq}" style="${eqV(r.eq)}"><span class="rg">${k + 1}</span>${wiRond(r.x, r.i)}
      <span class="nm">${nomP(r.x.n, "g")}<small>${saisonTxt(r.s)} · ${r.eq} · ${r.pj} ${L("matchs", "games")}${r.enCours ? ` · <b class="wi-cours">${L("EN COURS", "IN PROGRESS")}</b>` : ""}</small><span class="wi-st">${r.v} ${L("V", "W")} · ${sv3(mode === "gsw" ? r.svw : r.sv)} · ${r.mba != null ? bpg2(r.mba) + " " + L("moy.", "GAA") : "–"}</span></span>
      <span class="v">${coteHTML(k + 1)}${r.val}<small>${sous}</small></span></button>`;
  });
}
// Difficulté de l'ère : + = plus dur de produire qu'aujourd'hui (patineur : moins de buts ; gardien : plus de buts contre)
const wiEre = (t, x) => { if (!x?.ere) return null; const d = t === "g" ? 1 / x.ere - 1 : x.ere - 1, v = Math.abs(Math.round(d * 100));
  return v === 0 ? L("comme aujourd'hui", "same as today") : d > 0 ? L(`${v} % plus dure`, `${v}% harder`) : L(`${v} % plus facile`, `${v}% easier`); };
// Couleur d'un joueur : son équipe ACTUELLE s'il joue encore (Kreider = MTL, pas NYR où il a joué le plus) ;
// un retraité garde l'équipe où il a joué le plus de matchs.
const eqPrincipale = (x) => x.act === false ? (x.eqs?.[0]?.[0] || x.eq) : (x.eq || x.eqs?.[0]?.[0]);
const wiEqs = (x) => `<span class="wi-eqs">${(x.eqs || []).map(([t, n]) => `<i style="--c:${palette(t).f};--ct:${palette(t).t};--cb:${palette(t).c};--df:${palette(t).d};--dt:${palette(t).dt};--dl:${palette(t).dl}" title="${t} · ${n}"><img class="eqlg" src="${LOGO_URL(t, false)}" alt="" loading="lazy" onerror="this.remove()">${t}</i>`).join("")}</span>`;
// Au Temple de la renommée (Mitch, 21 nov. : « le carré avec le contour gras gris et HOF écrit en noir dans le gris,
// au milieu en haut ») : la plaque de PB Stats. PALM pas encore chargé : on le charge et on marque après coup.
const hofDe = (id) => !!PALM?.joueurs?.[String(id)]?.some(t => t[0] === "hof");
function hofMarquer(){ document.querySelectorAll(".wi-rond[data-hofid]:not(.hof)").forEach(e => { if (hofDe(e.dataset.hofid)) { e.classList.add("hof"); e.insertAdjacentHTML("beforeend", '<em class="hof-t">HOF</em>'); } }); }
const wiRond = (x, id) => { if (id != null && !PALM) palmCharger().then(hofMarquer);
  const h = id != null && hofDe(id);
  return `<span class="wi-rond${h ? " hof" : ""}"${id != null ? ` data-hofid="${id}"` : ""} style="${eqV(eqPrincipale(x))}">${plLogos(eqPrincipale(x))}${plaqueIn(x.no, x.n, x.pos || (x.sv ? "G" : ""))}${h ? '<em class="hof-t">HOF</em>' : ""}</span>`; };
function wiStats(t, x){
  const pj = (x.r?.[0] || 0).toLocaleString(LANG), pc = x.pct != null ? Math.round(x.pct * 100) + (EN ? "%" : " %") : "–";
  return L(`${pj} PJ · ${pc} des matchs possibles · ère ${wiEre(t, x) ?? "–"}`, `${pj} GP · ${pc} of possible games · era: ${wiEre(t, x) ?? "–"}`);
}
// Valeur what if (en nombre) et rang what if, pour comparer avec hier (x.h = valeurs d'hier, seulement si ça a bougé)
function wiValeurNum(m, x){
  if (m === "ppg") return x.ppg?.[0];
  if (m === "gv") return x.r[1];
  if (m === "gsv") return x.sv[0];
  if (m === "gbpg") return x.bpg[0];
  return x.r[WI_MODES[m].k];
}
function wiNum(m, x){
  if (m === "ppg") return [x.ppg?.[1], x.rg[9]];
  if (m === "gv") return [x.w[1], x.rg[1]];
  if (m === "gsv") return [x.sv[1], x.rg[3]];
  if (m === "gbpg") return [x.bpg[1], x.rg[5]];
  const M = WI_MODES[m]; return [x.w[M.k], x.rg[M.rg + 1]];
}
function wiHier(m, t, x){
  if (!x.h) return ["", ""];
  const hx = t === "g" ? { ...x, w: x.h[0], sv: [x.sv[0], x.h[1]], bpg: [x.bpg[0], x.h[2]], rg: x.h[3] }
                       : { ...x, w: x.h[0], ppg: [x.ppg?.[0], x.h[1]], rg: x.h[2] };
  const [v, r] = wiNum(m, x), [vh, rh] = wiNum(m, hx);
  const fmt = m === "ppg" ? ppg2 : m === "gsv" ? sv3 : m === "gbpg" ? bpg2 : (v) => Math.round(v).toLocaleString(LANG);
  const seuil = m === "ppg" || m === "gbpg" ? 0.005 : m === "gsv" ? 0.0005 : 0.5;
  return [v != null && vh != null ? ecartHTML(v - vh, fmt, m === "gbpg" ? -1 : 1, seuil) : "", r && rh ? mvtHTML(rh - r) : ""];
}
// Stats what if AVEC une équipe : la somme de ses saisons chez elle (une saison échangée compte pour les deux).
// Rangées patineur : [s, eqs, pj, b, a, pts, pm, wpj, wb, wa, wpts, wpm] ; gardien : [s, eqs, pj, v, sv, wpj, wv, ...]
function wiAvecEq(m, t, x, eq, reel = S.wir === "r"){
  const R = (x.s || []).filter(r => String(r[1]).split(",").includes(eq));
  if (!R.length) return null;
  const som = (k) => R.reduce((a, r) => a + (r[k] || 0), 0);
  // Saison d'un patineur : [s, éq, pj, b, a, pts, +/-, pj PB, b PB, a PB, pts PB, +/- PB] ; gardien : [s, éq, pj, v, sv, pj PB, v PB, ...]
  if (t === "g") return m === "gv" ? som(reel ? 3 : 6) : null;
  if (m === "ppg"){ const pj = som(2); return pj ? som(reel ? 5 : 10) / pj : null; }
  const k = (reel ? { p: 5, b: 3, a: 4, pm: 6 } : { p: 10, b: 8, a: 9, pm: 11 })[m];
  return k != null ? som(k) : null;
}
// La cote (format C, choisi par Mitch le 10 nov. 2026) : de A+ à D-, selon le rang dans la section (sur tous les
// joueurs classés). COTE.n = combien de classés dans la liste ouverte (le popup s'en sert), COTE.inv = la liste est
// classée du pire au meilleur (Arbitres : 1 = celui que les arbitres aiment le moins).
const ECHELLE_COTE = [[0.01, "A+"], [0.03, "A"], [0.07, "A-"], [0.13, "B+"], [0.22, "B"], [0.33, "B-"], [0.46, "C+"], [0.6, "C"], [0.74, "C-"], [0.86, "D+"], [0.94, "D"], [9, "D-"]];
const COTE = { n: 0, inv: false };
// Le tableau complet de chaque stat (Mitch, 4 déc. 2026 : « le see full table, c'est même pas les mêmes filtres que les
// leaders... faut pouvoir voir les mêmes choses ») : la page leaders y dépose TOUTES les lignes qui passent SES filtres
// (sans sa limite d'affichage), dans son ordre, avec son mode (la vue choisie) ; le tableau complet lit ça. Mêmes
// filtres, par construction : c'est la même barre « Filtres » qui sert aux deux.
const CLF = {};
function clReg(k, rows, mode = "", extra = null){
  CLF[k] = { rows: rows || [], mode: String(mode ?? ""), extra };
  document.dispatchEvent(new CustomEvent("clreg", { detail: k }));
}
function centChip(p, n){
  if (p == null) return "";
  return `<span class="cent" style="background:${dnaCoul(p)}" title="${L("Rang centile", "Percentile rank")}${n ? ` · ${L("parmi", "among")} ${n}` : ""}">${centNb(p)}<sup>${centSuf(p)}</sup></span>`;
}
function coteHTML(rg, n, inv){
  n = n || COTE.n; inv = inv ?? COTE.inv;
  if (!rg || !n) return "";
  // Borné : un rang plus grand que la liste (une fiche ouverte depuis une autre section) ne plante plus
  // Le rang centile (Mitch, 28 nov. 2026 : « le 99e remplace la lettre ») : 100 = le n° 1 du classement de la stat
  return centChip(rgC(rg, n, inv), n);
}
function wiLigne(mode, t, i, x, feq = ""){
  if (!x) return "";
  let [v, reel, rg, rgR] = wiValeur(mode, x);
  const M = WI_MODES[mode];
  let [dv, dr] = wiHier(mode, t, x);
  const REEL = S.wir === "r";
  if (REEL){ [v, reel, rg, rgR] = [reel, v, rgR, rg]; dv = ""; dr = ""; }
  // Filtre d'équipe : le gros chiffre = avec cette équipe ; la carrière en petit
  const ve = feq ? wiAvecEq(mode, t, x, feq) : null;
  let sousV = REEL ? `PB ${reel} (${rangFr(rgR)})` : `${L("réel", "real")} ${reel} (${rangFr(rgR)})`;
  if (ve != null){
    const fmt = mode === "ppg" ? ppg2 : mode === "pm" ? pmW : nW;
    sousV = `${L(...M.u)} ${L("avec", "with")} ${feq} · ${L("carrière", "career")} ${v}`;
    v = fmt(ve);
  }
  const pos = t === "g" ? L("Gardien", "Goalie") : x.pos === "D" ? L("Déf.", "D") : L("Avant", "F");
  const sous = [eqPrincipale(x), pos, x.act ? L("actif", "active") : "", `${x.s.length} ${L("saison", "season")}${x.s.length > 1 ? "s" : ""}`].filter(Boolean).join(" · ");
  return `<button class="wi-l wi-r" data-t="${t}" data-id="${i}" data-c="${eqPrincipale(x)}" style="${eqV(eqPrincipale(x))}"><span class="rg">${rg ?? "–"}${dr}</span>${wiRond(x, i)}
    <span class="nm">${nomP(x.n, t)}<small>${sous}</small>${wiEqs(x)}<span class="wi-st">${wiStats(t, x)}</span></span>
    <span class="v">${coteHTML(rg, t === "g" ? WT().n_gardiens : WT().n_joueurs, false)}${v}${AB(L(...M.u))}${dv}<small>${sousV}</small></span></button>`;
}
// Le total de carrière par équipe, sous le Total (Mitch, 14 nov. 2026) : une saison séparée (x.sp) compte ses vrais
// chiffres avec chaque équipe ; une saison partagée pas encore séparée compte à parts égales (marquée ≈). Rien si une
// seule équipe dans sa carrière.
function wiParEq(t, x){
  const T = new Map(), approx = new Set();
  const add = (e, v) => { const o = T.get(e) || v.map(() => 0); T.set(e, o.map((z, k) => z + v[k])); };
  for (const r of x.s){
    const [s, eq] = r, ts = String(eq).split(",").filter(Boolean), sp = x.sp?.[s];
    if (t === "j"){
      if (sp) sp.forEach(([e, pj, b, a, p, pm, wpj, wb, wa, wp, wpm]) => add(e, [pj, b, a, p, pm, wb, wa, wp, wpm]));
      else { const [, , pj, b, a, p, pm, , wb, wa, wp, wpm] = r, k = ts.length; if (k > 1) ts.forEach(e => approx.add(e));
        ts.forEach(e => add(e, [pj, b, a, p, pm || 0, wb, wa, wp, wpm || 0].map(v => v / k))); }
    } else {
      if (sp) sp.forEach(([e, pj, v, , , wpj, wv]) => add(e, [pj, v, wpj, wv]));
      else { const [, , pj, v, , wpj, wv] = r, k = ts.length; if (k > 1) ts.forEach(e => approx.add(e));
        ts.forEach(e => add(e, [pj, v, wpj, wv].map(z => z / k))); }
    }
  }
  if (T.size < 2) return "";
  const R = [...T.entries()].sort((a, b) => b[1][0] - a[1][0]), n = (v) => nW(Math.round(v));
  const tete = `<tr class="wi-pe-t"><td colspan="2">${L("Par équipe", "By team")}</td><td colspan="${t === "j" ? 9 : 8}"></td></tr>`;
  return tete + R.map(([e, v]) => `<tr class="wi-pe"><td></td><td><button class="wi-lien" data-wieq="${e}">${e}${approx.has(e) ? " ≈" : ""}</button></td>` + (t === "j"
    ? `<td>${n(v[0])}</td><td>${n(v[1])}</td><td>${n(v[2])}</td><td>${n(v[3])}</td><td>${pmW(Math.round(v[4]))}</td><td class="wi-w">${n(v[5])}</td><td class="wi-w">${n(v[6])}</td><td class="wi-w">${n(v[7])}</td><td class="wi-w">${pmW(Math.round(v[8]))}</td>`
    : `<td>${n(v[0])}</td><td>${n(v[1])}</td><td></td><td></td><td class="wi-w">${n(v[2])}</td><td class="wi-w">${n(v[3])}</td><td class="wi-w"></td><td class="wi-w"></td>`) + "</tr>").join("");
}
// PB Era avec ses vrais matchs (Mitch, 26 nov. 2026 : « dans les profils, au lieu de sur 82, mets le PB Era Real ») :
// une saison étirée à 82 se ramène à ses matchs joués (même rythme, ses vrais matchs). x.we / x.rge : les totaux et les
// rangs (src/whatif.py) ; avant le prochain calcul, les totaux se refont ici et les rangs attendent.
const wiEr = (v, pj, wpj) => v == null ? v : Math.round(wpj ? v * pj / wpj : v);
function wiWe(t, x){
  if (x.we) return x.we;
  if (t === "j"){ const o = [0, 0, 0, 0, 0]; for (const r of x.s){ o[0] += r[2]; [8, 9, 10, 11].forEach((k, j) => { o[j + 1] += wiEr(r[k] || 0, r[2], r[7]); }); } return o; }
  const o = [0, 0]; for (const r of x.s){ o[0] += r[2]; o[1] += wiEr(r[6] || 0, r[2], r[5]); } return o;
}
function wiCarte(t, id){
  const x = WT()?.[t]?.[id]; if (!x) return;
  const we = wiWe(t, x);
  const sz = (s) => `${s.slice(2, 4)}-${s.slice(6)}`, eqC = (e) => { const l = e.split(","); return l.length > 1 ? l.pop() + "*" : e; };
  const cours = (s) => s === WT().saison ? "†" : "";
  let tete, table, note;
  if (t === "j"){
    const C = [["b", 1, 0, L("Buts", "Goals")], ["a", 2, 2, L("Passes", "Assists")], ["p", 3, 4, L("Points", "Points")], ["pm", 4, 6, "+/-"]];
    tete = `<table class="wi-car"><thead><tr><th></th><th>${L("Réel", "Real")}</th><th>${L("Rang", "Rank")}</th><th class="wi-w">PB</th><th class="wi-w">${L("Rang", "Rank")}</th></tr></thead><tbody>${C.map(([, k, r, n]) => {
      const f = k === 4 ? pmW : nW; return `<tr><td>${n}</td><td>${f(x.r[k])}</td><td>${rangFr(x.rg[r])}</td><td class="wi-w">${f(we[k])}</td><td class="wi-w">${x.rge ? rangFr(x.rge[r / 2]) : "–"}</td></tr>`; }).join("")}
      <tr><td>${L("Pts/match", "Pts/game")}</td><td>${ppg2(x.ppg?.[0])}</td><td>${rangFr(x.rg[8])}</td><td class="wi-w">${ppg2(x.ppg?.[1])}</td><td class="wi-w">${rangFr(x.rg[9])}</td></tr></tbody></table>`;
    // Une saison partagée (échangé) : la ligne de la saison, puis une sous-ligne par équipe (x.sp, src/whatif.py
    // scissions ; Mitch, 14 nov. 2026)
    const sousJ = (s) => (x.sp?.[s] || []).map(([e, pj, b, a, p, pm, wpj, wb, wa, wp, wpm]) =>
      `<tr class="wi-sp"><td></td><td><button class="wi-lien" data-wieq="${e}" data-wiss="${s}">↳ ${e}</button></td><td>${pj}</td><td>${b}</td><td>${a}</td><td>${p}</td><td>${pmW(pm)}</td>
        <td class="wi-w">${wiEr(wb, pj, wpj)}</td><td class="wi-w">${wiEr(wa, pj, wpj)}</td><td class="wi-w">${wiEr(wp, pj, wpj)}</td><td class="wi-w">${pmW(wiEr(wpm, pj, wpj))}</td></tr>`).join("");
    const lignes = x.s.map(r => { const [s, eq, pj, b, a, p, pm, wpj, wb_, wa_, wp_, wpm_] = r;
      const wb = wiEr(wb_, pj, wpj), wa = wiEr(wa_, pj, wpj), wp = wiEr(wp_, pj, wpj), wpm = wiEr(wpm_, pj, wpj);
      return `<tr><td><button class="wi-lien" data-wis="${s}">${sz(s)}</button>${cours(s)}</td><td><button class="wi-lien" data-wieq="${eq.split(",").pop()}" data-wiss="${s}">${eqC(eq)}</button></td><td>${pj}</td><td>${b}</td><td>${a}</td><td>${p}</td><td>${pmW(pm)}</td>
        <td class="wi-w">${wb}</td><td class="wi-w">${wa}</td><td class="wi-w">${wp}</td><td class="wi-w">${pmW(wpm)}</td></tr>${sousJ(s)}`; }).join("");
    table = `<table><thead><tr><th></th><th></th><th class="g" colspan="5">${L("Réel", "Real")}</th><th class="g wi-w" colspan="4">PB Era · ${L("PJ réels", "real GP")}</th></tr>
      <tr><th>${L("Saison", "Season")}</th><th>${L("Éq.", "Team")}</th><th>${L("PJ", "GP")}</th><th>${L("B", "G")}</th><th>A</th><th>PTS</th><th>+/-</th><th class="wi-w">${L("B", "G")}</th><th class="wi-w">A</th><th class="wi-w">PTS</th><th class="wi-w">+/-</th></tr></thead>
      <tbody>${lignes}</tbody><tfoot><tr><td>Total</td><td></td><td>${nW(x.r[0])}</td><td>${nW(x.r[1])}</td><td>${nW(x.r[2])}</td><td>${nW(x.r[3])}</td><td>${pmW(x.r[4])}</td><td class="wi-w">${nW(we[1])}</td><td class="wi-w">${nW(we[2])}</td><td class="wi-w">${nW(we[3])}</td><td class="wi-w">${pmW(x.w[4])}</td></tr>${wiParEq("j", x)}</tfoot></table>`;
    note = L(`PB Era · PJ réels = ses stats ramenées à l'ère d'aujourd'hui, avec ses vrais matchs (sans les étirer à ${WT().regles?.matchs || 82} ; la version à ${WT().regles?.matchs || 82} reste dans P.B Stats DB).`,
             `PB Era · real GP = his stats brought to today's era, with his real games (not stretched to ${WT().regles?.matchs || 82}; the ${WT().regles?.matchs || 82}-game version stays in P.B Stats DB).`);
  } else {
    tete = `<table class="wi-car"><thead><tr><th></th><th>${L("Réel", "Real")}</th><th>${L("Rang", "Rank")}</th><th class="wi-w">PB</th><th class="wi-w">${L("Rang", "Rank")}</th></tr></thead><tbody>
      <tr><td>${L("Victoires", "Wins")}</td><td>${nW(x.r[1])}</td><td>${rangFr(x.rg[0])}</td><td class="wi-w">${nW(we[1])}</td><td class="wi-w">${x.rge ? rangFr(x.rge[0]) : "–"}</td></tr>
      <tr><td>${L("% arrêts", "Save %")}</td><td>${sv3(x.sv[0])}</td><td>${rangFr(x.rg[2])}</td><td class="wi-w">${sv3(x.sv[1])}</td><td class="wi-w">${rangFr(x.rg[3])}</td></tr>
      <tr><td>${L("Moyenne", "GAA")}</td><td>${bpg2(x.bpg[0])}</td><td>${rangFr(x.rg[4])}</td><td class="wi-w">${bpg2(x.bpg[1])}</td><td class="wi-w">${rangFr(x.rg[5])}</td></tr></tbody></table>`;
    const sousG = (s) => (x.sp?.[s] || []).map(([e, pj, v, sv, gaa, wpj, wv]) =>
      `<tr class="wi-sp"><td></td><td><button class="wi-lien" data-wieq="${e}" data-wiss="${s}">↳ ${e}</button></td><td>${pj}</td><td>${v}</td><td>${sv3(sv)}</td><td>${bpg2(gaa)}</td>
        <td class="wi-w">${pj}</td><td class="wi-w">${wiEr(wv, pj, wpj)}</td><td class="wi-w"></td><td class="wi-w"></td></tr>`).join("");
    const lignes = x.s.map(r => { const [s, eq, pj, v, sv, wpj_, wv_, wsv, bp, wbp] = r;
      const wpj = pj, wv = wiEr(wv_, pj, wpj_);
      return `<tr><td><button class="wi-lien" data-wis="${s}">${sz(s)}</button>${cours(s)}</td><td><button class="wi-lien" data-wieq="${eq.split(",").pop()}" data-wiss="${s}">${eqC(eq)}</button></td><td>${pj}</td><td>${v}</td><td>${sv3(sv)}</td><td>${bpg2(bp)}</td>
        <td class="wi-w">${wpj}</td><td class="wi-w">${wv}</td><td class="wi-w">${sv3(wsv)}</td><td class="wi-w">${bpg2(wbp)}</td></tr>${sousG(s)}`; }).join("");
    table = `<table><thead><tr><th></th><th></th><th class="g" colspan="4">${L("Réel", "Real")}</th><th class="g wi-w" colspan="4">PB Era · ${L("PJ réels", "real GP")}</th></tr>
      <tr><th>${L("Saison", "Season")}</th><th>${L("Éq.", "Team")}</th><th>${L("PJ", "GP")}</th><th>${L("V", "W")}</th><th>${L("Arr%", "Sv%")}</th><th>${L("Moy.", "GAA")}</th><th class="wi-w">${L("PJ", "GP")}</th><th class="wi-w">${L("V", "W")}</th><th class="wi-w">${L("Arr%", "Sv%")}</th><th class="wi-w">${L("Moy.", "GAA")}</th></tr></thead>
      <tbody>${lignes}</tbody><tfoot><tr><td>Total</td><td></td><td>${nW(x.r[0])}</td><td>${nW(x.r[1])}</td><td>${sv3(x.sv[0])}</td><td>${bpg2(x.bpg[0])}</td><td class="wi-w">${nW(we[0])}</td><td class="wi-w">${nW(we[1])}</td><td class="wi-w">${sv3(x.sv[1])}</td><td class="wi-w">${bpg2(x.bpg[1])}</td></tr>${wiParEq("g", x)}</tfoot></table>`;
    const G = WT().regles?.g || [62, 24, 25, 5];
    note = L(`P.B Stats DB = ${G[0]} matchs par saison (${G[2]}+ joués) ou ${G[1]} (moins de ${G[2]}), victoires, % d'arrêts et moyenne ramenés à l'ère d'aujourd'hui. « – » = pas de tirs ou de temps de jeu comptés cette saison-là.`,
             `P.B Stats DB = ${G[0]} games per season (${G[2]}+ played) or ${G[1]} (fewer than ${G[2]}), wins, save % and GAA brought to today's era. "–" = no shots or ice time counted that season.`);
  }
  const m = fenCible("car", id); if (!m) return;          // la fenêtre joueur (sinon : le popup du robot des posts)
  m.innerHTML = `<div class="wi-carte" role="dialog" aria-modal="true" aria-label="${x.n}" data-pid="${id}" data-ms="${x.s[x.s.length - 1][0]}:${String(x.s[x.s.length - 1][1]).split(",").pop()}" style="${eqV(eqPrincipale(x))}">
    <header><div class="wi-hd">${wiRond(x)}<div><b>${nomP(x.n, t)}</b><span>${t === "g" ? L("Gardien", "Goalie") : x.pos === "D" ? L("Défenseur", "Defenseman") : L("Attaquant", "Forward")} · ${x.s.length} ${L("saison", "season")}${x.s.length > 1 ? "s" : ""} · ${x.act ? L("actif", "active") : L("retraité", "retired")}</span><span>${wiStats(t, x)}</span>${wiEqs(x)}</div></div><button type="button" class="wi-x" aria-label="${L("Fermer", "Close")}">×</button></header>
    <div class="wi-tbl">${tete}</div><div class="wi-tbl">${table}</div>
    <p>${note}${x.s.some(r => r[0] === WT().saison) ? L(" † Saison en cours : son rythme actuel.", " † Current season: his current pace.") : ""}${x.s.some(r => r[1].includes(",")) ? L(" * Échangé en cours de saison (dernière équipe) ; ↳ ses chiffres avec chaque équipe. ≈ : saison partagée pas encore séparée, comptée à parts égales.", " * Traded during the season (last team); ↳ his numbers with each team. ≈: split season not separated yet, counted in equal parts.") : ""}</p></div>`;
  ptCarte(m, x, t === "j" ? nW(we[3]) : nW(we[1]), t === "j" ? L("points PB Era en carrière", "PB Era career points") : L("victoires PB Era en carrière", "PB Era career wins"),
    t === "j" ? L(`Réels : ${nW(x.r[3])} · n° ${x.rg[5]} de tous les temps`, `Real: ${nW(x.r[3])} · #${x.rg[5]} all-time`)
              : L(`Réelles : ${nW(x.r[1])} · n° ${x.rg[1]} de tous les temps`, `Real: ${nW(x.r[1])} · #${x.rg[1]} all-time`));
  m.hidden = false;
}
document.addEventListener("click", (e) => {
  const l = e.target.closest?.(".wi-l");
  if (l){ if (l.closest("#whatif") && !WT()?.[l.dataset.t]?.[l.dataset.id]) { pbsFiche(l.dataset.t, l.dataset.id, WIT()).then(ok => ok && wiCarte(l.dataset.t, l.dataset.id)); return; }
          wiCarte(l.dataset.t, l.dataset.id); return; }
  const m = $("#wi-modal");
  if (m && !m.hidden && (e.target === m || e.target.closest?.(".wi-x"))) m.hidden = true;
  const c = e.target.closest?.("#f-wi .chip");
  if (c){ S.wi = c.dataset.v; S.px_st = ""; S.px_t = ""; S.px_n = ""; if (!WI_MODES[S.wi]?.saisons) S.px_lig = ""; document.querySelectorAll("#f-wi .chip").forEach(b => b.setAttribute("aria-pressed", b === c)); $("#wi-q").value = ""; whatif(); }
});
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && $("#wi-modal")) $("#wi-modal").hidden = true; });
// « Effacer les filtres » d'une liste vide : le même Effacer que la loupe
document.addEventListener("click", (e) => { if (!e.target.closest?.(".pbx-raz")) return; const P = $("#p-whatif"); P?.querySelector(".c3-b")?.click(); setTimeout(() => { P?.querySelector(".c3-sh .c3-x")?.click(); P?.querySelector(".c3-sh .c3-ok")?.click(); }, 50); });
// Les stats d'avant dans la loupe (sans catalogue PB Stats+) : le même effet que les anciens boutons du haut
// Les dates (la saison en cours) : un changement = la liste refaite ; « Toute la saison » les efface
document.addEventListener("change", (e) => { const i = e.target; if (i.id !== "px-d0" && i.id !== "px-d1") return;
  S[i.id === "px-d0" ? "px_d0" : "px_d1"] = i.value || "";
  if (S.px_d0 && S.px_d1 && S.px_d0 > S.px_d1) [S.px_d0, S.px_d1] = [S.px_d1, S.px_d0];
  S.px_n = ""; whatif(); });
document.addEventListener("click", (e) => { if (!e.target.closest?.("[data-pxd]")) return; S.px_d0 = ""; S.px_d1 = ""; S.px_n = ""; whatif(); });
document.addEventListener("click", (e) => { const b = e.target.closest?.(".px-leg"); if (b) $(`#f-wi .chip[data-v="${b.dataset.v}"]`)?.click(); });
// ---- Partager : une image prête pour Facebook, Messenger, Reddit, les forums (1080 x 1350, le format des fils
// d'actualité). La plaque du joueur, son chiffre en gros, puckprob.ca en bas : chaque image qui circule, c'est de la pub.
// Sur cell : le menu de partage du téléphone (avec l'image). Sinon : l'image se télécharge.
const PT = {};
const ptReg = (k, info) => { PT[k] = info; return k; };
const ptTxt = (s) => String(s ?? "").replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ").trim();
const ICO_PT = '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path fill="currentColor" d="M18 15.5a3 3 0 0 0-2.3 1.1l-6.6-3.3a3 3 0 0 0 0-2.6l6.6-3.3A3 3 0 1 0 15 5.5c0 .3 0 .5.1.8L8.5 9.6a3 3 0 1 0 0 4.8l6.6 3.3a3 3 0 1 0 2.9-2.2z"/></svg>';
const btnPartage = (k, cls = "pt-btn") => `<button type="button" class="${cls}" data-pt="${k}" aria-label="${L("Partager en image", "Share as an image")}">${ICO_PT}<span>${L("Partager", "Share")}</span></button>`;
const MARCHE_PT = { tirs1: ["1 tir ou plus", "1+ shot"], tirs: ["2 tirs ou plus", "2+ shots"], tirs3: ["3 tirs ou plus", "3+ shots"], tirs4: ["4 tirs ou plus", "4+ shots"],
  buts: ["Marque un but", "Scores a goal"], buts2: ["2 buts ou plus", "2+ goals"], buts3: ["Tour du chapeau", "Hat trick"],
  passes: ["1 passe ou plus", "1+ assist"], passes2: ["2 passes ou plus", "2+ assists"], pts1: ["1 point ou plus", "1+ point"], pts2: ["2 points ou plus", "2+ points"] };
const ptMarche = (m) => L(...(MARCHE_PT[m] || [NOM_MARCHE[m] || m, NOM_MARCHE[m] || m]));
// Sur chaque image de probabilités du soir : on parle de chances, pas de conseils de pari (et 18+ comme au Québec)
const pcTxt = (x) => pc1(x) + (EN ? "%" : " %");
// Une probabilité affichée seule (pas dans une phrase) : la pilule jaune de PuckProb, avec la précision de pc1
const probP1 = (x) => x == null ? "–" : `<span class="pbp">${pc1(x)}<i>%</i></span>`;
// « Partager le top 20 » des onglets What if, Salaires, Enforcers, Projections et Duos : on lit les 20 premières
// lignes AFFICHÉES (donc avec le tri, le filtre et l'équipe choisis), le titre de la section et les filtres actifs.
function ptListeTab(panel){
  const p = document.getElementById(panel); if (!p) return;
  const rows = [...p.querySelectorAll(".wi-l.wi-r")].slice(0, 20); if (rows.length < 3) return;
  const txt = (el) => el ? [...el.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent).join(" ").trim() : "";
  const k = "liste-" + panel;
  const filtres = [...p.querySelectorAll('.ctrls .chip[aria-pressed="true"], .ctrls .peq[aria-pressed="true"]')].map(b => { const c = b.cloneNode(true); c.querySelectorAll(".tr-emb, svg").forEach(e => e.remove()); return c.textContent.trim(); }).filter(Boolean);
  const titre = p.querySelector(".cp-tete h2")?.textContent.trim() || "PuckProb";
  ptReg(k, { titre, lib: filtres.join(" · ") || L("Le top 20", "The top 20"), sous: ptDate(), fichier: "top20-" + panel.replace("p-", ""),
    texte: `${titre} : ${L("le top 20", "the top 20")}`,
    liste: rows.map((r, i) => { const pl = r.querySelector(".wi-rond, .plaque"); const lib = r.querySelector(".v small")?.textContent.trim() || "";
      return { rg: parseInt(txt(r.querySelector(".rg"))) || i + 1, nom: txt(r.querySelector(".nm")) || "?", no: pl?.querySelector("b")?.textContent || "",
        pos: pl?.querySelector("i")?.textContent || "", coul: coul(r.dataset.c), sous: [r.dataset.c, lib.split(" · ")[0]].filter(Boolean).join(" · "),
        gros: txt(r.querySelector(".v")) }; }) });
  rows[0].insertAdjacentHTML("beforebegin", ptHaut(k, "Partager le top 20", "Share the top 20"));
}
// Bouton « Partager » au-dessus d'une liste (Coupe, trophées, classement) : même look que « Partager le top 5 »
// (on remplace le texte du <span>, pas l'aria-label qui contient aussi « Partager »)
const ptHaut = (k, fr, en) => `<div class="pt-top">${btnPartage(k, "pt-mini").replace(`<span>${L("Partager", "Share")}</span>`, `<span>${L(fr, en)}</span>`)}</div>`;
const AVIS_PT = () => L("Pour le divertissement seulement. Pas un conseil de pari. 18+", "For entertainment only. Not betting advice. 18+");
// La date des images à partager, avec l'année (demande de Mitch) : « 7 novembre 2026 » / « November 7, 2026 »
const ptDate = () => D?.date ? new Date(D.date + "T12:00").toLocaleDateString(EN ? "en-US" : "fr-CA", { day: "numeric", month: "long", year: "numeric" }) : "";
// Le bouton dans l'en-tête d'une fiche (What if, Salaires, Enforcers, Projections)
// Toutes les fiches des sections Stats ont le même haut que le GCR (demande de Mitch) : la plaque et le nom, puis le
// gros chiffre de la section, son rang en une ligne et la petite courbe jour après jour ; le bouton Partager en haut.
function ptCarte(m, x, gros, lib, sous, h){
  const eq = eqPrincipale(x);
  // Son rang dans la section et ses places gagnées ou perdues depuis hier (aussi dans la légende des posts)
  const mo = S.prj || "pts";
  const rgv = x.rg != null && !Array.isArray(x.rg) ? (typeof x.rg === "object" ? x.rg[mo] : x.rg) : null;
  const drv = x.dr != null && !Array.isArray(x.dr) ? (typeof x.dr === "object" ? x.dr[mo] : x.dr) : null;
  const depuis = drv ? `${drv > 0 ? "▲" : "▼"}${Math.abs(drv)} ${L(Math.abs(drv) > 1 ? "places depuis hier" : "place depuis hier", Math.abs(drv) > 1 ? "spots since yesterday" : "spot since yesterday")}` : (drv === 0 ? L("même rang qu'hier", "same rank as yesterday") : "");
  const rangTxt = rgv ? `${L("Rang", "Rank")} ${rgv}${depuis ? ` (${depuis})` : ""}` : "";
  ptReg("carte", { nom: x.n, no: x.no, pos: posLab(x.n, x.pos || (x.sv ? "G" : "")), coul: coul(eq), gros: ptTxt(gros), lib, sous: [ptTxt(sous), rangTxt].filter(Boolean).join(" · ") });
  const rangHTML = rgv ? `<p class="ca-rang">${coteHTML(rgv)}${L("Rang", "Rank")} <b>${rgv}</b>${drv ? ` <span class="mvt ${drv > 0 ? "up" : "down"}">${drv > 0 ? "▲" : "▼"}${Math.abs(drv)}</span> ${L("depuis hier", "since yesterday")}` : drv === 0 ? ` · ${L("même rang qu'hier", "same as yesterday")}` : ""}</p>` : "";
  m.querySelector(".wi-carte header .wi-x")?.insertAdjacentHTML("beforebegin", btnPartage("carte"));
  let c = h ?? x.h;
  if (Array.isArray(c) && Array.isArray(c.find(v => v != null))) c = c.map(j => j?.[{ b: 0, a: 1, pts: 2, pim: 3 }[S.prj || "pts"]]);
  const courbe = Array.isArray(c) ? spark(c, false, null, null, c === x.h || h == null ? x.hm : h === x.ph ? x.pm : null) : "";
  const g = m.querySelector(".gcr-gros");
  if (g){ if (courbe || rangHTML) g.insertAdjacentHTML("afterend", `<div class="ca-hero ca-c">${rangHTML}${courbe}</div>`); return; }
  m.querySelector(".wi-carte header")?.insertAdjacentHTML("afterend",
    `<div class="ca-hero"><p class="gcr-gros"><b>${ptTxt(gros)}</b> ${lib}</p>${rangHTML}${sous ? `<p class="ca-sous">${ptTxt(sous)}</p>` : ""}${courbe}</div>`);
}
async function ptPolices(){
  try { await Promise.all(["italic 800 100px 'Barlow Condensed'", "800 100px 'Barlow Condensed'", "700 50px 'Barlow Condensed'", "600 40px Barlow", "500 30px Barlow"].map(f => document.fonts.load(f))); } catch (e) { /* police de secours */ }
}
function ptLogo(){
  const el = document.querySelector("img.logo-site");
  return new Promise((ok) => { if (!el) return ok(null); const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = el.currentSrc || el.src; });
}
// Texte qui rentre dans la largeur : on baisse la taille jusqu'à ce que ça fitte
function ptFit(g, txt, maxW, police, taille, min = 24){
  let s = taille;
  do { g.font = police.replace("{t}", s); if (g.measureText(txt).width <= maxW) break; s -= 4; } while (s > min);
  return s;
}
function ptRond(g, x, y, w, h, r){ g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function ptPlaque(g, cx, y, cote, couleur, no, pos){
  // L'emblème D (Mitch, 13 nov. 2026), comme les plaques du site : carré plat de la 1re couleur, languette du bas
  // de la 2e avec la position, le numéro lisible sur le fond. Plus de contour ni de numéro cerné (l'ancien style).
  const P = palDeCoul(couleur), x = cx - cote / 2, hL = cote * 0.24;
  const d = P ? P.d : couleur, dl = P ? P.dl : "#0A2342", dt = P ? P.dt : "#fff", dlt = P ? P.dlt : "#fff";
  g.save(); ptRond(g, x, y, cote, cote, cote * 0.16); g.clip();
  g.fillStyle = d; g.fillRect(x, y, cote, cote);
  g.fillStyle = dl; g.fillRect(x, y + cote - hL, cote, hL);
  g.restore();
  g.textAlign = "center"; g.textBaseline = "alphabetic"; g.fillStyle = dt;
  const n = no != null && no !== "" ? String(no) : "";
  g.font = `700 ${Math.round(cote * (n.length > 2 ? 0.40 : 0.52))}px 'Barlow Condensed'`;
  g.fillText(n, cx, y + (cote - hL) * 0.5 + cote * 0.18);
  if (pos){ g.fillStyle = dlt; g.font = `700 ${Math.round(cote * 0.16)}px Barlow`; g.fillText(pos, cx, y + cote - hL * 0.26); }
}
async function ptDessiner(info){
  await ptPolices();
  const logo = await ptLogo();
  const W = 1080, H = 1350, c = document.createElement("canvas"), g = c.getContext("2d");
  c.width = W; c.height = H;
  const fond = g.createLinearGradient(0, 0, 0, H); fond.addColorStop(0, "#0A2342"); fond.addColorStop(1, "#04101F");
  g.fillStyle = fond; g.fillRect(0, 0, W, H);
  const coulP = info.coul || "#C8102E";
  // Bande diagonale aux couleurs de l'équipe + liseré en haut
  g.save(); g.globalAlpha = 0.18; g.fillStyle = coulP; g.beginPath(); g.moveTo(0, 520); g.lineTo(W, 300); g.lineTo(W, 760); g.lineTo(0, 980); g.closePath(); g.fill(); g.restore();
  g.fillStyle = coulP; g.fillRect(0, 0, W, 16);
  if (logo){ const lw = 560, lh = lw * logo.naturalHeight / logo.naturalWidth; g.drawImage(logo, (W - lw) / 2, 56, lw, lh); }
  else { g.fillStyle = "#fff"; g.textAlign = "center"; g.font = "italic 800 90px 'Barlow Condensed'"; g.fillText("PUCKPROB", W / 2, 140); }
  g.textAlign = "center";
  if (info.cols){
    // Classement complet : deux colonnes (Est / Ouest), une ligne par équipe, une ou deux valeurs à droite
    const titre = String(info.titre || "").toUpperCase();
    g.fillStyle = "#fff"; ptFit(g, titre, W - 120, "italic 800 {t}px 'Barlow Condensed'", 92, 40); g.fillText(titre, W / 2, 288);
    const st = (info.lib + (info.sous ? " · " + info.sous : "")).toUpperCase();
    g.fillStyle = "#F5B700"; ptFit(g, st, W - 120, "700 {t}px 'Barlow Condensed'", 50, 26); g.fillText(st, W / 2, 348);
    const n = Math.max(...info.cols.map(c => c.lignes.length), 1);
    const y0 = 430, bas = H - 140 - (info.avis ? 46 : 0), h = Math.min(60, (bas - y0) / n), cw = 470;
    info.cols.forEach((c, k) => {
      const x = 50 + k * (cw + 40);
      g.textAlign = "left"; g.fillStyle = "#fff"; g.font = "italic 800 40px 'Barlow Condensed'"; g.fillText(String(c.titre).toUpperCase(), x, y0 - 30);
      g.textAlign = "right"; g.fillStyle = "#AFC3D9"; g.font = "700 22px Barlow";
      (info.entetes || []).forEach((e, j) => g.fillText(e, x + cw - 8 - (info.entetes.length - 1 - j) * 120, y0 - 32));
      c.lignes.forEach((r, i) => {
        const y = y0 + i * h;
        if (i % 2 === 0){ g.save(); g.globalAlpha = 0.06; g.fillStyle = "#fff"; g.fillRect(x, y, cw, h); g.restore(); }
        if (r.ligne){ g.fillStyle = "rgba(245,183,0,.7)"; g.fillRect(x, y - 2, cw, 3); }
        g.textAlign = "left"; g.fillStyle = "#AFC3D9"; g.font = `italic 800 ${Math.round(h * 0.66)}px 'Barlow Condensed'`; g.fillText(String(i + 1), x + 6, y + h * 0.74);
        ptRond(g, x + 56, y + h * 0.1, 104, h * 0.8, 6); g.fillStyle = r.coul; g.fill();
        g.textAlign = "center"; g.fillStyle = "#fff"; g.font = `800 ${Math.round(h * 0.66)}px 'Barlow Condensed'`; g.fillText(r.t, x + 108, y + h * 0.74);
        g.textAlign = "right";
        r.vals.forEach((v, j) => { const der = j === r.vals.length - 1;
          g.fillStyle = der ? "#F5B700" : "#fff"; g.font = `${der ? "italic 800" : "700"} ${Math.round(h * (der ? 0.74 : 0.62))}px 'Barlow Condensed'`;
          g.fillText(v, x + cw - 8 - (r.vals.length - 1 - j) * 120, y + h * 0.76); });
      });
    });
  } else if (info.graph || info.bracket || info.resume){
    // PB SIM : le titre, puis le graphique, le tableau des séries ou les champions
    const titre = String(info.titre || "").toUpperCase();
    g.textAlign = "center"; g.fillStyle = "#fff"; ptFit(g, titre, W - 120, "italic 800 {t}px 'Barlow Condensed'", 92, 40); g.fillText(titre, W / 2, 288);
    const st = (info.lib + (info.sous ? " · " + info.sous : "")).toUpperCase();
    g.fillStyle = "#F5B700"; ptFit(g, st, W - 120, "700 {t}px 'Barlow Condensed'", 50, 24); g.fillText(st, W / 2, 348);
    if (info.graph){
      const G0 = info.graph, x0 = 90, x1 = W - 90, y0 = 400, y1 = H - 250;
      const vals = G0.series.flatMap(s2 => s2.pts), ymin = Math.floor(Math.min(...vals) / 10) * 10, ymax = Math.max(ymin + 10, Math.ceil(Math.max(...vals) / 10) * 10);
      const X = (k) => x0 + k / Math.max(1, G0.n) * (x1 - x0), Y = (v) => y1 - (v - ymin) / (ymax - ymin) * (y1 - y0);
      g.strokeStyle = "rgba(255,255,255,.12)"; g.lineWidth = 2; g.fillStyle = "#AFC3D9"; g.font = "600 24px Barlow"; g.textAlign = "right";
      for (let v = ymin; v <= ymax; v += (ymax - ymin > 60 ? 20 : 10)){ g.beginPath(); g.moveTo(x0, Y(v)); g.lineTo(x1, Y(v)); g.stroke(); g.fillText(String(v), x0 - 10, Y(v) + 8); }
      const ordre = G0.series.slice().sort((a2, b2) => (a2.t === G0.club) - (b2.t === G0.club));
      for (const s2 of ordre){
        g.strokeStyle = s2.coul; g.lineWidth = s2.t === G0.club ? 8 : (G0.series.length > 12 ? 3 : 5); g.lineJoin = "round"; g.beginPath();
        s2.pts.forEach((v, k) => { const px = X(G0.x[k]), py = Y(v); k ? g.lineTo(px, py) : g.moveTo(px, py); }); g.stroke();
      }
      if (G0.series.length <= 12){
        g.textAlign = "left"; g.font = "italic 800 28px 'Barlow Condensed'";
        // Les noms au bout des lignes, décalés pour ne pas se marcher dessus
        const bouts = G0.series.map(s2 => ({ t: s2.t, c: s2.coul, y: Y(s2.pts.at(-1)) })).sort((a2, b2) => a2.y - b2.y);
        for (let k = 1; k < bouts.length; k++) bouts[k].y = Math.max(bouts[k].y, bouts[k - 1].y + 26);
        bouts.forEach(b2 => { g.fillStyle = b2.c; g.fillText(b2.t, x1 + 8, b2.y + 9); });
      }
      g.fillStyle = "#AFC3D9"; g.font = "600 24px Barlow"; g.textAlign = "left"; g.fillText(L("Aujourd'hui", "Today"), x0, y1 + 36);
      g.textAlign = "right"; g.fillText(L("Fin de saison", "End of season"), x1, y1 + 36);
      // Les équipes montrées
      g.textAlign = "center"; const cw2 = 54, par2 = 16, x00 = (W - par2 * (cw2 + 5)) / 2;
      G0.series.slice(0, par2 * 2).forEach((s2, k) => { const cx = x00 + (k % par2) * (cw2 + 5), cy = y1 + 58 + Math.floor(k / par2) * 40;
        ptRond(g, cx, cy, cw2, 32, 6); g.fillStyle = s2.coul; g.fill(); g.fillStyle = "#fff"; g.font = "800 20px 'Barlow Condensed'"; g.fillText(s2.t, cx + cw2 / 2, cy + 23); });
    } else if (info.bracket){
      const B = info.bracket, bw = 124, bh = 76, fw = 220, fh = 104;
      const CX = { W: [16, 158, 300], E: [W - 16 - bw, W - 158 - bw, W - 300 - bw] }, FX = (W - fw) / 2;
      const YC = [[480, 640, 800, 960], [560, 880], [720]];
      const nW = (x, t) => x.jeux.filter(y => y === t).length;
      const boite = (x, l, yc, w, h, gros) => {
        ptRond(g, l, yc - h / 2, w, h, 10); g.fillStyle = "rgba(255,255,255,.09)"; g.fill();
        if (gros){ g.lineWidth = 4; g.strokeStyle = "#F5B700"; g.stroke(); }
        [x.a, x.b].forEach((t, k) => {
          const y = yc - h / 2 + (k + 0.5) * h / 2, gagne = x.w === t;
          g.globalAlpha = gagne ? 1 : 0.45;
          ptRond(g, l + 8, y - (gros ? 20 : 15), gros ? 90 : 64, gros ? 40 : 30, 6); g.fillStyle = coul(t); g.fill();
          g.fillStyle = "#fff"; g.textAlign = "center"; g.font = `800 ${gros ? 30 : 22}px 'Barlow Condensed'`; g.fillText(t, l + 8 + (gros ? 45 : 32), y + (gros ? 10 : 8));
          g.textAlign = "right"; g.fillStyle = gagne ? "#F5B700" : "#fff"; g.font = `italic 800 ${gros ? 44 : 32}px 'Barlow Condensed'`; g.fillText(String(nW(x, t)), l + w - 10, y + (gros ? 15 : 11));
          g.globalAlpha = 1;
        });
      };
      g.lineWidth = 4;
      for (const c of ["W", "E"]) B[c].forEach((r, k) => r.forEach((x, i) => {
        const yc = YC[k][i], l = CX[c][k];
        const xa = c === "W" ? l + bw : l, yt = k < 2 ? YC[k + 1][Math.floor(i / 2)] : YC[2][0];
        const xb = k < 2 ? (c === "W" ? CX.W[k + 1] : CX.E[k + 1] + bw) : (c === "W" ? FX : FX + fw), xm = (xa + xb) / 2;
        g.strokeStyle = coul(x.w); g.beginPath(); g.moveTo(xa, yc); g.lineTo(xm, yc); g.lineTo(xm, yt); g.lineTo(xb, yt); g.stroke();
        boite(x, l, yc, bw, bh, false);
      }));
      boite(B.F, FX, YC[2][0], fw, fh, true);
      g.textAlign = "center"; g.fillStyle = "#AFC3D9"; g.font = "700 24px Barlow";
      g.fillText(L("OUEST", "WEST"), 16 + bw, 420); g.fillText(L("EST", "EAST"), W - 16 - bw, 420); g.fillText(L("FINALE", "FINAL"), W / 2, YC[2][0] - fh / 2 - 16);
      g.fillStyle = "#F5B700"; g.font = "italic 800 46px 'Barlow Condensed'"; g.fillText(`${L("CHAMPION", "CHAMPION")} : ${(NOMS_EQ?.[B.F.w] || B.F.w).toUpperCase()}`, W / 2, 1090);
    } else {
      const R = info.resume;
      ptPlaque(g, 150, 395, 150, info.coul, R.champ, "");
      g.textAlign = "left"; g.fillStyle = "#fff"; ptFit(g, R.nom.toUpperCase(), W - 340, "italic 800 {t}px 'Barlow Condensed'", 84, 40); g.fillText(R.nom.toUpperCase(), 260, 470);
      g.fillStyle = "#F5B700"; g.font = "700 34px 'Barlow Condensed'"; g.fillText(L("CHAMPION DE LA COUPE STANLEY", "STANLEY CUP CHAMPION"), 260, 515);
      const y0 = 590, hR = Math.min(66, (H - 160 - y0) / R.lignes.length);
      R.lignes.forEach(([lib, val], k) => {
        const y = y0 + k * hR;
        if (k % 2 === 0){ g.save(); g.globalAlpha = 0.06; g.fillStyle = "#fff"; g.fillRect(40, y - hR * 0.62, W - 80, hR); g.restore(); }
        g.textAlign = "left"; g.fillStyle = "#AFC3D9"; ptFit(g, lib, 470, "600 {t}px Barlow", 26, 16); g.fillText(lib, 56, y);
        g.textAlign = "right"; g.fillStyle = "#fff"; ptFit(g, val, 500, "italic 800 {t}px 'Barlow Condensed'", 34, 18); g.fillText(val, W - 56, y);
      });
    }
  } else if (info.liste){
    // Top 20 : deux colonnes de 10 (rang, petite plaque, nom, équipe, le chiffre à droite)
    const titre = String(info.titre || "").toUpperCase();
    g.fillStyle = "#fff"; ptFit(g, titre, W - 120, "italic 800 {t}px 'Barlow Condensed'", 92, 40); g.fillText(titre, W / 2, 288);
    const st = (info.lib + (info.sous ? " · " + info.sous : "")).toUpperCase();
    g.fillStyle = "#F5B700"; ptFit(g, st, W - 120, "700 {t}px 'Barlow Condensed'", 50, 24); g.fillText(st, W / 2, 348);
    const une = info.liste.length <= 10;
    const y0 = 392, bas = H - 140 - (info.avis ? 46 : 0), h = (bas - y0) / 10, cw = une ? 1000 : 480;
    info.liste.slice(0, 20).forEach((r, i) => {
      const x = 40 + Math.floor(i / 10) * (cw + 40), y = y0 + (i % 10) * h;
      g.save(); g.globalAlpha = i % 2 ? 0.04 : 0.08; g.fillStyle = "#fff"; ptRond(g, x, y + 3, cw, h - 6, 10); g.fill(); g.restore();
      g.fillStyle = r.coul; g.fillRect(x, y + 3, 6, h - 6);
      g.textAlign = "left"; g.fillStyle = "#AFC3D9"; g.font = `italic 800 ${Math.round(h * 0.42)}px 'Barlow Condensed'`; g.fillText(String(r.rg ?? i + 1), x + 14, y + h * 0.64);
      const cote = h * 0.66; ptPlaque(g, x + 82, y + (h - cote) / 2, cote, r.coul, r.no, r.pos);
      const f = une ? 1.25 : 1;              // une colonne : plus de place, plus gros
      g.textAlign = "left"; g.fillStyle = "#fff"; ptFit(g, String(r.nom).toUpperCase(), cw - 250 * f, "italic 800 {t}px 'Barlow Condensed'", Math.round(h * 0.38 * f), 16); g.fillText(String(r.nom).toUpperCase(), x + 130, y + h * 0.48);
      g.fillStyle = "#AFC3D9"; ptFit(g, r.sous || "", cw - 250 * f, "600 {t}px Barlow", Math.round(h * 0.24 * f), 12); g.fillText(r.sous || "", x + 130, y + h * 0.8);
      g.textAlign = "right"; g.fillStyle = "#F5B700"; ptFit(g, String(r.gros), 112 * f * f, "italic 800 {t}px 'Barlow Condensed'", Math.round(h * 0.5 * f), 18); g.fillText(String(r.gros), x + cw - 12, y + h * 0.66);
    });
  } else if (info.duel){
    // Un match (idée de Mitch) : les deux équipes, leurs % de victoire, le total de buts, les 3 buteurs les plus
    // probables de chaque bord, les gardiens
    const E = info.eqs;
    g.fillStyle = "#fff"; ptFit(g, info.titre, W - 120, "italic 800 {t}px 'Barlow Condensed'", 104, 50); g.fillText(info.titre, W / 2, 292);
    g.fillStyle = "#F5B700"; const st = String(info.sous || "").toUpperCase(); ptFit(g, st, W - 120, "700 {t}px 'Barlow Condensed'", 50, 26); g.fillText(st, W / 2, 352);
    E.forEach((e, k) => {
      const x = k ? W / 2 + 10 : 50, w = W / 2 - 60, y = 386, P = e.P;
      g.save(); g.fillStyle = P.f; ptRond(g, x, y, w, 250, 18); g.fill(); g.lineWidth = 6; g.strokeStyle = P.c; g.stroke(); g.restore();
      g.textAlign = "center"; g.fillStyle = P.t;
      g.font = "italic 800 64px 'Barlow Condensed'"; g.fillText(e.t, x + w / 2, y + 70);
      ptFit(g, e.pc, w - 40, "italic 800 {t}px 'Barlow Condensed'", 128, 60); g.fillText(e.pc, x + w / 2, y + 180);
      g.font = "700 26px Barlow"; g.fillText(e.lib, x + w / 2, y + 228);
    });
    // Barre des chances : un bord de chaque couleur
    const pa = info.pa, bx = 50, bw = W - 100, by = 660;
    g.fillStyle = E[0].P.f; g.fillRect(bx, by, bw * pa, 18); g.fillStyle = E[1].P.f; g.fillRect(bx + bw * pa, by, bw * (1 - pa), 18);
    g.fillStyle = "#fff"; g.textAlign = "center"; ptFit(g, info.total, W - 100, "700 {t}px 'Barlow Condensed'", 44, 24); g.fillText(info.total, W / 2, 728);
    if (info.score){ g.fillStyle = "#C9D6E3"; ptFit(g, info.score, W - 100, "600 {t}px Barlow", 30, 18); g.fillText(info.score, W / 2, 770); }
    g.fillStyle = "#F5B700"; g.font = "italic 800 40px 'Barlow Condensed'"; g.fillText(L("MARQUE UN BUT", "SCORES A GOAL"), W / 2, 818);
    E.forEach((e, k) => {
      const x0 = k ? W / 2 + 10 : 50, w = W / 2 - 60;
      (e.buteurs || []).forEach((r, i) => {
        const y = 836 + i * 100;
        g.save(); g.globalAlpha = 0.08; g.fillStyle = "#fff"; ptRond(g, x0, y, w, 88, 10); g.fill(); g.restore();
        ptPlaque(g, x0 + 50, y + 10, 68, r.coul, r.no, r.pos);
        g.textAlign = "left"; g.fillStyle = "#fff"; ptFit(g, r.nom, w - 210, "700 {t}px 'Barlow Condensed'", 36, 20); g.fillText(r.nom, x0 + 96, y + 56);
        g.textAlign = "right"; g.fillStyle = "#F5B700"; g.font = "italic 800 46px 'Barlow Condensed'"; g.fillText(r.gros, x0 + w - 16, y + 60);
      });
    });
    if (info.gard){ g.textAlign = "center"; g.fillStyle = "#C9D6E3"; ptFit(g, info.gard, W - 100, "600 {t}px Barlow", 28, 18); g.fillText(info.gard, W / 2, 1150); }
  } else if (info.top){
    // Top 5 (du soir, d'un trophée, de la Coupe...)
    const titre = String(info.titre || L("TOP 5 CE SOIR", "TOP 5 TONIGHT")).toUpperCase();
    g.fillStyle = "#fff"; ptFit(g, titre, W - 120, "italic 800 {t}px 'Barlow Condensed'", 96, 40); g.fillText(titre, W / 2, 290);
    const st = (info.lib + (info.sous ? " · " + info.sous : "")).toUpperCase();
    g.fillStyle = "#F5B700"; ptFit(g, st, W - 120, "700 {t}px 'Barlow Condensed'", 56); g.fillText(st, W / 2, 356);
    info.top.forEach((r, i) => {
      const y = 400 + i * 156;          // le 5e finit à 1170 : de la place pour l'avertissement au-dessus du pied
      g.save(); g.globalAlpha = 0.08; g.fillStyle = "#fff"; ptRond(g, 50, y, W - 100, 146, 14); g.fill(); g.restore();
      g.fillStyle = r.coul; g.fillRect(50, y, 10, 146);
      g.textAlign = "left"; g.fillStyle = "#AFC3D9"; g.font = "italic 800 60px 'Barlow Condensed'"; g.fillText(String(i + 1), 86, y + 96);
      ptPlaque(g, 210, y + 18, 110, r.coul, r.no, r.pos);
      g.textAlign = "left"; g.fillStyle = "#fff"; ptFit(g, r.nom.toUpperCase(), 470, "italic 800 {t}px 'Barlow Condensed'", 54, 28); g.fillText(r.nom.toUpperCase(), 290, y + 74);
      g.fillStyle = "#AFC3D9"; ptFit(g, r.sous || "", 470, "600 {t}px Barlow", 30, 20); g.fillText(r.sous || "", 290, y + 118);
      g.textAlign = "right"; g.fillStyle = "#F5B700"; ptFit(g, r.gros, 230, "italic 800 {t}px 'Barlow Condensed'", 88, 40); g.fillText(r.gros, W - 80, y + 104);
    });
  } else {
    ptPlaque(g, W / 2, 210, 230, coulP, info.no, info.pos);
    const nom = String(info.nom || "").toUpperCase();
    g.fillStyle = "#fff"; ptFit(g, nom, W - 120, "italic 800 {t}px 'Barlow Condensed'", 112, 40); g.fillText(nom, W / 2, 568);
    g.fillStyle = "#F5B700"; ptFit(g, info.gros, W - 120, "italic 800 {t}px 'Barlow Condensed'", 260, 80); g.fillText(info.gros, W / 2, 860);
    g.fillStyle = "#fff"; const lib = String(info.lib || "").toUpperCase(); ptFit(g, lib, W - 120, "700 {t}px 'Barlow Condensed'", 64, 30); g.fillText(lib, W / 2, 950);
    g.fillStyle = "#C9D6E3"; ptFit(g, info.sous || "", W - 140, "500 {t}px Barlow", 38, 22); g.fillText(info.sous || "", W / 2, 1018);
  }
  // L'avertissement (images de probabilités du soir) juste au-dessus du pied
  if (info.avis){ g.textAlign = "center"; g.fillStyle = "#C9D6E3"; ptFit(g, info.avis, W - 100, "600 {t}px Barlow", 26, 16); g.fillText(info.avis, W / 2, H - 140); }
  // Pied : l'adresse du site
  g.fillStyle = "rgba(255,255,255,.07)"; g.fillRect(0, H - 120, W, 120);
  g.fillStyle = coulP; g.fillRect(0, H - 120, W, 6);
  g.textAlign = "left"; g.fillStyle = "#fff"; g.font = "italic 800 62px 'Barlow Condensed'"; g.fillText("puckprob.ca", 56, H - 40);
  g.textAlign = "right"; g.fillStyle = "#AFC3D9"; g.font = "600 30px Barlow"; g.fillText(L("Probabilités hockey, chaque soir", "Hockey probabilities, every night"), W - 56, H - 50);
  return c;
}
// Le top 10 qui accompagne une fiche : celui de la liste d'où elle vient (le top 20 de l'onglet ouvert, ou le top 20
// du soir pour un joueur de « Ce soir »), coupé à 10, une seule colonne.
function ptTop10(k){
  const panel = document.querySelector('main section[role="tabpanel"]:not([hidden])')?.id || document.querySelector('section[role="tabpanel"]:not([hidden])')?.id;
  const src = k.startsWith("j") ? PT.top20 : PT["liste-" + panel];
  if (!src?.liste?.length) return null;
  return { ...src, titre: String(src.titre || "").replace(/\b20\b/, "10"), liste: src.liste.slice(0, 10), fichier: (src.fichier || "top").replace("top20", "top10") + "-top10" };
}
// Les images d'un partage, gardées dans PT[k] : le 2e toucher (ou celui après ptPrep) ne redessine rien
async function ptFichiers(info){
  // PB SIM : les équipes cochées (graphique) et le repêchage (arrive après) changent les images : on refait
  const cle = info.multi ? [...(SV_SEL || [])].join() + "|" + (SV_DR ? 1 : 0) : "";
  if (info._f && info._k === cle) return info._f;
  info._k = cle; info._f = null;
  if (!info._p) info._p = (async () => {
    const infos = info.multi ? simInfos() : [info];
    const out = [];
    for (const inf of infos){
      const cv = await ptDessiner(inf);
      const bl = await new Promise((ok) => cv.toBlob(ok, "image/png"));
      out.push(new File([bl], "puckprob-" + (inf.fichier || (inf.top ? "top5" : nrm(inf.nom).replace(/ /g, "-"))) + ".png", { type: "image/png" }));
    }
    return out;
  })();
  try { info._f = await info._p; } finally { info._p = null; }
  return info._f;
}
const ptPrep = (k) => { const i = PT[k]; if (i) ptFichiers(i).catch(() => {}); };
async function partager(k){
  const info = PT[k]; if (!info) return;
  const att = document.createElement("div"); att.className = "pt-attente"; att.textContent = L("Image en préparation…", "Preparing the image…");
  document.body.appendChild(att);
  try {
    // PB SIM : plusieurs images d'un coup (graphique, séries, champions, repêchage), déjà préparées à la fin de la
    // saison (ptPrep) : sur cell, dessiner 4 images après le toucher prenait trop de temps et le téléphone
    // refusait le partage (le « toucher » expire après quelques secondes). Signalé par Mitch le 8 nov. 2026.
    const fichiers = (await ptFichiers(info)).slice();
    if (!fichiers.length) return;
    const fichier = fichiers[0];
    // Une fiche (ou un joueur du soir) part avec le top 10 de sa liste : deux images dans le même partage
    const t10 = (k === "carte" || /^j\d/.test(k)) ? ptTop10(k) : null;
    if (t10){
      const c2 = await ptDessiner(t10);
      const b2 = await new Promise((ok) => c2.toBlob(ok, "image/png"));
      fichiers.push(new File([b2], "puckprob-" + t10.fichier + ".png", { type: "image/png" }));
    }
    const texte = (info.texte || (info.top ? L("Top 5 ce soir : ", "Top 5 tonight: ") + info.lib : `${info.nom} : ${info.gros} ${info.lib}`)) + " · " + lienExact();
    // Certains téléphones refusent plusieurs fichiers : on essaie les deux, sinon la fiche seule
    const lot = navigator.canShare?.({ files: fichiers }) ? fichiers : navigator.canShare?.({ files: [fichier] }) ? [fichier] : null;
    if (lot){
      try { await navigator.share({ files: lot, text: texte, title: "PuckProb" }); return; }
      catch (e) {
        if (e.name === "AbortError") return;
        // Toucher expiré (NotAllowedError) : les images sont prêtes maintenant, un 2e toucher part tout de suite
        if (e.name === "NotAllowedError"){ att.textContent = L("Images prêtes : touche Partager encore", "Images ready: tap Share again"); await new Promise(r => setTimeout(r, 2200)); return; }
      }
    }
    // Sur ordinateur : les images se téléchargent (la fiche, puis le top 10)
    for (const f of fichiers){
      const a = document.createElement("a"); a.href = URL.createObjectURL(f); a.download = f.name;
      document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 8000);
      await new Promise(r => setTimeout(r, 300));
    }
    att.textContent = fichiers.length > 1 ? L("Images téléchargées", "Images downloaded") : L("Image téléchargée", "Image downloaded"); await new Promise(r => setTimeout(r, 1400));
  } finally { att.remove(); }
}
// ---- Posts automatiques Facebook / Instagram (src/social.py) ----------------------------------------------------
// social.py ouvre l'app dans un navigateur sans écran et appelle ppSocial(type) : on prépare la même image que le bouton
// Partager (rien n'est publié d'ici), et on renvoie l'image en JPEG (Instagram n'accepte que le JPEG) + ses infos pour
// la légende. opt.hasard (0 à 1) : le choix « au hasard » vient de Python, pour qu'il soit le même si on recommence.
// Le premier commentaire sous le post (idée de Mitch) : le pourquoi, en faits seulement (jamais la recette)
const GRP_TXT = { f1: ["1er trio", "1st line"], f2: ["2e trio", "2nd line"], f3: ["3e trio", "3rd line"], f4: ["4e trio", "4th line"],
                  d1: ["1re paire", "1st pair"], d2: ["2e paire", "2nd pair"], d3: ["3e paire", "3rd pair"] };
const EQ_EN = { "Caroline": "Carolina", "Détroit": "Detroit", "Floride": "Florida", "Philadelphie": "Philadelphia", "Montréal": "Montreal" };
function ppPourquoi(type, info, opt){
  const out = [];
  const nm = (n) => EN ? (EQ_EN[n] || n) : n, deux = L(" : ", ": ");
  const tete = (lst) => {
    if (!lst?.length) return;
    const [a, b] = lst;
    out.push(b ? L(`${a.nom} mène avec ${a.gros}, devant ${b.nom} (${b.gros}).`, `${nm(a.nom)} leads at ${a.gros}, ahead of ${nm(b.nom)} (${b.gros}).`)
               : L(`${a.nom} mène avec ${a.gros}.`, `${nm(a.nom)} leads at ${a.gros}.`));
    if (a.sous) out.push(`${nm(a.nom)}${deux}${a.sous}.`);
  };
  if (type === "top"){
    const t0 = info.top?.[0], j = t0 && (D.joueurs || []).find(x => x.name === t0.nom);
    if (!j) return out;
    const m = opt.marche || "tirs", st = STAT[m], s = soirJoueur(j), sa = j.saison || {};
    const f = [];
    if (s && !s.absent && s.slot) f.push(GRP_TXT[s.slot]?.[EN ? 1 : 0] + (s.unite !== "aucune" ? " + " + s.unite.toUpperCase() : ""));
    if (sa.pj){
      if (st === "buts") f.push(L(`${sa.b} buts en ${sa.pj} matchs`, `${sa.b} goals in ${sa.pj} games`));
      else if (st === "tirs") f.push(L(`${(sa.tirs / sa.pj).toFixed(1).replace(".", ",")} tirs par match`, `${(sa.tirs / sa.pj).toFixed(1)} shots per game`));
      else f.push(L(`${sa.pts} points en ${sa.pj} matchs`, `${sa.pts} points in ${sa.pj} games`));
    }
    const serie = st === "pts" ? (j.l10_goals || []).map((b, i) => b + ((j.l10_assists || [])[i] || 0)) : (j[L10[st]] || []);
    if (serie.length) f.push(L(`${serie.filter(x => x >= SEUIL[m]).length} de ses ${serie.length} derniers matchs`, `${serie.filter(x => x >= SEUIL[m]).length} of his last ${serie.length} games`));
    if (st === "buts" && s?.gardien) f.push(L(`face à ${s.gardien}${s.sv ? " (" + s.sv.toFixed(3).replace(/^0/, "") + ")" : ""}`, `facing ${s.gardien}${s.sv ? " (" + s.sv.toFixed(3).replace(/^0/, "") + ")" : ""}`));
    if (f.length) out.push(L(`Pourquoi ${j.name} en tête : `, `Why ${j.name} is #1: `) + f.join(", ") + ".");
  } else if (type === "match" && info.x){
    const x = info.x, fo = (t, p, f) => f?.n
      ? L(`${t} ${pct(p)} % de gagner : ${f.v} victoires dans ses ${f.n} derniers matchs (${f.gf} buts pour, ${f.ga} contre).`,
          `${t} ${pct(p)}% to win: ${f.v} wins in its last ${f.n} games (${f.gf} goals for, ${f.ga} against).`)
      : L(`${t} ${pct(p)} % de gagner.`, `${t} ${pct(p)}% to win.`);
    out.push(fo(x.away, x.pa, x.fa), fo(x.home, x.ph, x.fh));
    if (x.h2h?.gp) out.push(L(`Entre eux cette saison (${x.h2h.gp} matchs) : ${x.away} ${x.h2h.gf_away} buts, ${x.home} ${x.h2h.gf_home}.`,
                              `Head to head this season (${x.h2h.gp} games): ${x.away} ${x.h2h.gf_away} goals, ${x.home} ${x.h2h.gf_home}.`));
    if (x.o55 != null) out.push(L(`Plus de 5,5 buts : ${pct(x.o55)} %${x.total ? ` (total attendu ${nb1(x.total)})` : ""}.`, `Over 5.5 goals: ${pct(x.o55)}%${x.total ? ` (expected total ${nb1(x.total)})` : ""}.`));
    if (x.scTxt) out.push(x.scTxt + ".");
    if (x.gA || x.gH) out.push(L(`Devant le filet : ${x.gA || "à confirmer"} contre ${x.gH || "à confirmer"}.`, `In net: ${x.gA || "TBD"} vs ${x.gH || "TBD"}.`));
    if (x.b2bA) out.push(L(`${x.away} joue son 2e match en 2 soirs.`, `${x.away} is on the second night of a back-to-back.`));
    if (x.b2bH) out.push(L(`${x.home} joue son 2e match en 2 soirs.`, `${x.home} is on the second night of a back-to-back.`));
    const tous = info.eqs.flatMap(e => e.buteurs || []).sort((a, b) => b.p - a.p)[0];
    if (tous) out.push(L(`Le plus probable de marquer : ${tous.nom} ${pct(tous.p)} %.`, `Most likely to score: ${tous.nom} ${pct(tous.p)}%.`));
  } else if (type === "mouv" && info.liste){
    // Le pourquoi de chacun, en chiffres (ce que la Coupe et les trophées écrivent déjà : résultat du match, points du soir...)
    for (const r of info.liste.slice(0, 10)){
      const why = (EN ? r.m?.raison_en : r.m?.raison) || "";
      out.push(`${r.rg}. ${r.nom}${deux}${r.gros} ${r.sous}${why ? L(" — pourquoi : ", " — why: ") + why : ""}.`);
    }
  } else if (type === "classement"){
    for (const c of info.cols || []){ const x = c.lignes?.[0]; if (x) out.push(`${c.titre}${deux}${nm(NOMS_EQ[x.t] || x.t)} ${x.vals?.[0] || ""}`.trim()); }
  } else if (info.top){
    tete(info.top);
  } else if (info.nom){                                // une carte (What if, salaires, projections, enforcers, duos)
    out.push(`${info.nom}${deux}${[info.gros, info.lib].filter(Boolean).join(" ")}${info.sous ? " · " + info.sous : ""}.`);
    if (type === "whatif") out.push(L("Chaque saison ramenée au niveau offensif d'aujourd'hui et à 82 matchs.", "Every season brought to today's scoring level and 82 games."));
  }
  return out;
}
// Les matchs pas encore commencés (social.py : un post par match, le midi pour ceux de l'après-midi, le soir pour les autres)
// ppNow : l'heure « maintenant » ; la simulation des tests (tests/test_social.py) la fixe avec window.PP_MAINTENANT
const ppNow = () => window.PP_MAINTENANT ? new Date(window.PP_MAINTENANT) : new Date();
window.ppMatchs = () => (D.games || []).filter(g => (window.PP_MAINTENANT || (!g.result && !LIVE?.games?.[g.gameId])) && new Date(g.start) > ppNow())
  .sort((a, b) => a.start.localeCompare(b.start)).map(g => ({ id: g.gameId, start: g.start, away: g.away, home: g.home }));
const nomEq = (t) => EN ? (EQ_EN[NOMS_EQ[t]] || NOMS_EQ[t] || t) : (NOMS_EQ[t] || t);
const nb1 = (x) => (Math.round(x * 10) / 10).toFixed(1).replace(".", EN ? "." : ",");
// Les couleurs des deux panneaux d'un match : la couleur de chaque équipe, mais si les deux se ressemblent (FLA et WSH,
// rouges tous les deux), l'équipe locale prend sa prochaine couleur officielle qui se distingue. Le texte : la couleur
// de l'équipe (ou blanc / marine) qui ressort le plus sur ce fond.
function couleursDuel(a, h){
  const rgb = (x) => [1, 3, 5].map(i => parseInt(x.slice(i, i + 2), 16));
  const dist = (x, y) => { const p = rgb(x), q = rgb(y); return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); };
  const lum = (x) => rgb(x).map(v => v / 255).map(v => v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
  const contr = (x, y) => { const [u, v] = [lum(x), lum(y)].sort((m, n) => n - m); return (u + 0.05) / (v + 0.05); };
  const cands = (t) => [coul(t), ...(PALETTES[t] || [])].filter(c => /^#[0-9a-f]{6}$/i.test(c) && !/^#(ffffff|000000|111111)$/i.test(c));
  const fa = cands(a)[0] || "#334155", fh = cands(h).find(c => dist(c, fa) > 140) || cands(h)[0] || "#475569";
  const texte = (t, f) => [...(PALETTES[t] || []), "#FFFFFF", "#0B1220"].filter(c => c.toLowerCase() !== f.toLowerCase()).sort((x, y) => contr(y, f) - contr(x, f))[0];
  const bord = (t, f, tx) => (PALETTES[t] || []).find(c => c.toLowerCase() !== f.toLowerCase() && c.toLowerCase() !== tx.toLowerCase() && contr(c, f) >= 1.6) || tx;
  const ta = texte(a, fa), th = texte(h, fh);
  return [{ f: fa, t: ta, c: bord(a, fa, ta) }, { f: fh, t: th, c: bord(h, fh, th) }];
}
function ppMatch(gameId){
  const g = (D.games || []).find(x => String(x.gameId) === String(gameId));
  const v = D.principale, p = g && (g.preds?.[v] || Object.values(g.preds || {})[0]);
  if (!g || !p || p.p_home == null) return null;
  const ph = p.p_home, pa = 1 - ph, f = g.forme || {};
  const buteurs = (t) => (D.joueurs || []).filter(j => j.team === t && String(j.gameId) === String(g.gameId))
    .map(j => ({ j, s: soirJoueur(j), b: pred(j, v, "buts") })).filter(x => x.b && !x.s?.absent).sort((a, b) => b.b.p - a.b.p).slice(0, 3)
    .map(x => ({ nom: x.j.name, no: x.j.no, pos: posLab(x.j.name, x.j.pos), coul: coul(t), gros: pct(x.b.p) + "%", p: x.b.p }));
  const A = alignDuSoir(), G = (t) => A?.gardiens?.[t];
  const heure = new Date(g.start).toLocaleTimeString(EN ? "en-CA" : "fr-CA", { hour: "numeric", minute: "2-digit", timeZone: "America/Toronto" });
  const o55 = p.p_over?.["5.5"], o65 = p.p_over?.["6.5"];
  const gtxt = (t) => { const x = G(t), sv = parseFloat(x?.sv); return x ? `${x.nom}${sv > 0.5 ? " (" + sv.toFixed(3).replace(/^0/, "") + ")" : ""}` : null; };
  const gA = gtxt(g.away), gH = gtxt(g.home);
  // Le score final le plus probable (buts attendus du modèle des totaux, répartis selon le % de victoire)
  const sc = p.lam_away != null && p.lam_home != null ? scores(p.lam_away, p.lam_home, ph).top[0] : null;
  const scTxt = sc ? L(`Score prédit : ${g.away} ${sc.a}-${sc.h} ${g.home} (${pct(sc.p)} %)`, `Predicted score: ${g.away} ${sc.a}-${sc.h} ${g.home} (${pct(sc.p)}%)`) : "";
  return ptReg("match", { duel: true, coul: coul(g.home), titre: `${g.away} @ ${g.home}`, sous: `${ptDate()} · ${heure}`, avis: AVIS_PT(), pa,
    total: [o55 != null ? L(`PLUS DE 5,5 BUTS ${pct(o55)} %`, `OVER 5.5 GOALS ${pct(o55)}%`) : "", o65 != null ? L(`6,5 : ${pct(o65)} %`, `6.5: ${pct(o65)}%`) : ""].filter(Boolean).join(" · "),
    score: scTxt,
    gard: gA || gH ? L(`Gardiens : ${gA || "à confirmer"} · ${gH || "à confirmer"}`, `Goalies: ${gA || "TBD"} · ${gH || "TBD"}`) : "",
    eqs: (() => { const C = couleursDuel(g.away, g.home);
      return [{ t: g.away, coul: coul(g.away), P: C[0], pc: pct(pa) + "%", lib: L("VICTOIRE", "WIN"), buteurs: buteurs(g.away) },
              { t: g.home, coul: coul(g.home), P: C[1], pc: pct(ph) + "%", lib: L("VICTOIRE", "WIN"), buteurs: buteurs(g.home) }]; })(),
    // Pour le commentaire (le pourquoi, en chiffres)
    x: { away: g.away, home: g.home, pa, ph, fa: f.away, fh: f.home, o55, total: p.total, h2h: g.h2h, b2bA: g.b2b_away, b2bH: g.b2b_home, gA, gH, scTxt } });
}
// Post sur mesure (demande de Mitch, 10 nov. 2026 : « Malkin dans What if parce qu'il a dépassé Ovy ») : le bout
// du classement de la section où on voit tous les joueurs nommés, dessiné comme les tops. -> image + leurs rangs.
window.ppSurMesure = async (opt = {}) => {
  FEN.robot = true;                                  // le robot photographie les popups : pas de fenêtre joueur
  const type = opt.type, attendre = async (f, ms = 8000) => { const t0 = Date.now(); let v; while (!(v = f()) && Date.now() - t0 < ms) await new Promise(r => setTimeout(r, 120)); return v; };
  if (opt.mode && type === "whatif"){ S.wi = opt.mode; }
  $("#t-" + type)?.click();
  if (type === "pwr"){ S.pwr = opt.mode || "j"; await pwrOnglet(); }
  const rows = await attendre(() => { const L0 = [...document.querySelectorAll(`#p-${type} .wi-l.wi-r`)]; return L0.length ? L0 : null; });
  if (!rows) return { manque: opt.noms || [] };
  const txt = (el) => el ? [...el.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent).join(" ").trim() : "";
  const idx = (opt.noms || []).map(n => rows.findIndex(r => nrm(txt(r.querySelector(".nm"))).includes(nrm(n))));
  const manque = (opt.noms || []).filter((n, k) => idx[k] < 0);
  if (manque.length || !idx.length) return { manque };
  const a = Math.min(...idx), b = Math.max(...idx);
  let garder = [];
  if (b - a <= 9) for (let i = Math.max(0, a - 2); i <= Math.min(rows.length - 1, b + 2); i++) garder.push(i);
  else garder = [...new Set(idx.flatMap(i => [i - 1, i, i + 1]))].filter(i => i >= 0 && i < rows.length).sort((u, w) => u - w);
  const liste = garder.map(i => { const r = rows[i], pl = r.querySelector(".wi-rond, .plaque"), lib = r.querySelector(".v small")?.textContent.trim() || "";
    return { rg: parseInt(txt(r.querySelector(".rg"))) || i + 1, nom: (idx.includes(i) ? "★ " : "") + (txt(r.querySelector(".nm")) || "?"), no: pl?.querySelector("b")?.textContent || "",
      pos: pl?.querySelector("i")?.textContent || "", coul: coul(r.dataset.c), sous: [r.dataset.c, lib.split(" · ")[0]].filter(Boolean).join(" · "),
      gros: txt(r.querySelector(".v")) }; });
  const p = document.getElementById("p-" + type);
  const titre = p?.querySelector(".cp-tete h2")?.textContent.trim() || "PuckProb";
  const info = { titre, lib: opt.titre || L("Le classement", "The ranking"), sous: ptDate(), fichier: "sur-mesure", texte: titre, liste };
  const c = await ptDessiner(info);
  return { image: c.toDataURL("image/jpeg", 0.92), info, rangs: idx.map(i => liste.find(x => x.nom.startsWith("★ ") && rows[i] && x.rg === (parseInt(txt(rows[i].querySelector(".rg"))) || i + 1))) };
};
// PB SIM du mois (src/social.py, demande de Mitch : « une fois par mois ») : une saison jouée d'un coup avec une graine,
// puis ses images (graphique, séries, champions, repêchage) en JPEG pour un post à plusieurs photos
window.ppSim = async (opt = {}) => {
  FEN.robot = true;                                  // le robot photographie les popups : pas de fenêtre joueur
  if (!D?.coupe?.sim_vis?.reste?.length) return null;
  SV_FIN = null; SV_DR = null;
  simSaison(true, opt.graine || 1);
  for (let i = 0; i < 300 && !SV_FIN; i++) await new Promise(r => setTimeout(r, 100));
  if (!SV_FIN) return null;
  await chargerDraft();
  for (let i = 0; i < 50 && !SV_DR; i++) await new Promise(r => setTimeout(r, 100));
  const images = [];
  // Le post est celui de PuckProb : « PB SIM du mois », pas « ma saison »
  const REMP = [[L("La loterie de ma saison simulée", "My simulated season's lottery"), L("La loterie de PB Manager PA: Season Sim du mois", "PB Manager PA: Season Sim of the month: the lottery")],
    [L("Ma saison simulée", "My simulated season"), L("PB Manager PA: Season Sim du mois", "PB Manager PA: Season Sim of the month")], [L("Mes séries", "My playoffs"), L("Les séries", "The playoffs")]];
  for (const inf of simInfos()){
    for (const k of ["titre", "lib"]) for (const [x, y] of REMP) if (typeof inf[k] === "string") inf[k] = inf[k].replace(x, y);
    const cv = await ptDessiner(inf); images.push(cv.toDataURL("image/jpeg", 0.92)); }
  const champ = SV_FIN.B.F.w, c1 = SV_DR ? draftChoix(SV_FIN.R, SV_DR)[0] : null;
  return { images, champ, nom: NOMS_EQ?.[champ] || champ, graine: SV_GRAINE, annee: SV_DR?.annee || null,
           choix1: c1 ? { eq: c1.t, nom_eq: NOMS_EQ?.[c1.t] || c1.t, joueur: c1.j?.n || null } : null };
};
window.ppSocial = async (type, opt = {}) => {
  FEN.robot = true;                                  // le robot photographie les popups : pas de fenêtre joueur
  const pause = (ms) => new Promise(r => setTimeout(r, ms));
  const attendre = async (f, ms = 15000) => { for (let t = 0; t < ms; t += 200){ const v = f(); if (v) return v; await pause(200); } return null; };
  const hasard = opt.hasard ?? Math.random();
  try { await chargerGcr(); } catch (e) {}          // le rôle des gardiens (SGS, SGA...) dans les plaques de l'image
  let k = null, choixId = null;
  if (type === "top"){
    const m = opt.marche || "tirs";
    S.famille = STAT[m]; CHOIX[S.famille] = m; S.match = "all"; S.pos = "all"; S.tri = "p"; S.avenir = true;
    delete PT.top; dessinerSeuils(); liste(); k = "top";
  } else if (type === "match"){
    k = ppMatch(opt.gameId); choixId = String(opt.gameId);
  } else if (type === "mouv"){
    // « Ça bouge » : les 10 plus gros changements depuis hier, toutes sections (le post de minuit et demi)
    // opt.eq : le top 10 des ÉQUIPES (demande de Mitch) ; sinon celui des joueurs
    // opt.sens « up » / « down » (Mitch, 12 nov. 2026) : PB's Biggest Gainers / PB's Biggest Fallers, joueurs et équipes
    const M = (opt.sens === "up" ? D.mouv_up : opt.sens === "down" ? D.mouv_down : opt.eq ? D.mouv10_eq : D.mouv10) || [];
    if (!M.length) return null;
    const estEq = (m) => ["coupe", "classement", "equipes"].includes(m.cat);
    // La plaque : numéro (le GCR pour un gardien) et position (le rôle d'un gardien : SGS...)
    const noDe = (m) => estEq(m) ? m.eq : (m.no ?? (GCR?.gardiens || []).find(g => g.n === m.nom)?.no ?? (D.joueurs || []).find(j => j.name === m.nom)?.no ?? initiales(m.nom));
    const posDe = (m) => estEq(m) ? "" : posLab(m.nom, m.pos || ((GCR?.gardiens || []).some(g => g.n === m.nom) ? "G" : (D.joueurs || []).find(j => j.name === m.nom)?.pos || ""));
    const T_ = opt.sens === "up" ? [L("Les plus grosses montées PB", "PB's Biggest Gainers"), L("Les 10 plus grosses montées depuis hier", "The 10 biggest gains since yesterday")]
             : opt.sens === "down" ? [L("Les plus grosses chutes PB", "PB's Biggest Fallers"), L("Les 10 plus grosses chutes depuis hier", "The 10 biggest drops since yesterday")]
             : opt.eq ? [L("Ça bouge · Équipes", "On the move · Teams"), L("Les 10 équipes qui ont le plus bougé depuis hier", "The 10 teams that moved the most since yesterday")]
             : [L("Ça bouge · Joueurs", "On the move · Players"), L("Les 10 plus gros changements depuis hier", "The 10 biggest moves since yesterday")];
    k = ptReg("mouv", { titre: T_[0], lib: T_[1], sous: ptDate(),
      liste: M.slice(0, 10).map((m, i) => ({ rg: i + 1, nom: estEq(m) ? nomEq(m.eq) : m.nom, no: noDe(m), pos: posDe(m), coul: coul(m.eq),
        gros: L(m.val_fr, m.val_en), sous: L(m.ctx_fr, m.ctx_en), m })) });
  } else if (type === "coupe" || type === "classement"){
    S.troph = type === "coupe" ? "coupe" : "classement"; S.conf = "all"; S.ctri = "p_coupe"; trophees(); k = type === "coupe" ? "coupe5" : "classement";
  } else if (type === "power"){
    delete PT["liste-p-pwr"];
    $("#t-pwr")?.click(); S.pwr = opt.mode || "eq"; await pwrOnglet(); k = "liste-p-pwr";
  } else if (type === "trophee"){
    delete PT.troph; delete PT.trophEq; S.troph = opt.trophee; trophees(); k = TROPH_EQ[opt.trophee] ? "trophEq" : "troph";
  } else if (["whatif", "salaires", "enf", "prj", "duo"].includes(type)){
    delete PT.carte;
    $("#t-" + type)?.click();
    const lignes = await attendre(() => { const L0 = [...document.querySelectorAll(`#p-${type} .wi-l.wi-r`)]; return L0.length ? L0 : null; });
    if (!lignes) return null;
    // Jamais deux fois le même : social.py envoie les data-id déjà publiés (opt.exclure)
    // (par le nom affiché : les numéros de ligne changent d'un jour à l'autre, pas les noms)
    const nomDe = (r) => [...(r.querySelector(".nm")?.childNodes || [])].filter(n => n.nodeType === 3).map(n => n.textContent).join(" ").trim();
    const exclure = new Set((opt.exclure || []).map(String));
    const libres = lignes.filter(r => !exclure.has(nomDe(r)));
    // Le top 10 d'abord ; s'ils sont tous déjà passés, on descend jusqu'au 30e
    const top10 = libres.filter(r => lignes.indexOf(r) < (opt.top || 10));
    const choisi = top10.length ? top10 : libres.slice(0, 30);
    // Post sur mesure (src/sur_mesure.py) : le joueur nommé, pas un tirage
    const voulu = opt.nom ? lignes.find(r => nrm(nomDe(r)).includes(nrm(opt.nom))) : null;
    if (opt.nom && !voulu) return null;
    if (!voulu && !choisi.length) return null;
    const ligne = voulu || choisi[Math.min(choisi.length - 1, Math.floor(hasard * choisi.length))];
    choixId = nomDe(ligne);
    ligne.click();
    await attendre(() => PT.carte, 5000);
    // opt.popup (social.py) : le popup reste ouvert, en format 1080 x 1350, pour être photographié tel quel
    if (opt.popup && !opt.sans_image) document.documentElement.classList.add("pp-capture");
    else document.querySelector("#wi-modal") && ($("#wi-modal").hidden = true);
    k = "carte";
  }
  const info = k && PT[k];
  if (!info) return null;
  if (opt.sans_image){                               // l'anglais ne sert qu'à la légende : pas besoin de dessiner
    let pq = []; try { pq = ppPourquoi(type, info, opt); } catch (e) {}
    return { type, id: choixId, info: JSON.parse(JSON.stringify(info)), pourquoi: pq, date: D?.date || null };
  }
  const c = await ptDessiner(info);
  let pourquoi = [];
  try { pourquoi = ppPourquoi(type, info, opt); } catch (e) {}
  return { type, id: choixId, image: c.toDataURL("image/jpeg", 0.92), info: JSON.parse(JSON.stringify(info)), pourquoi, date: D?.date || null };
};
document.addEventListener("click", (e) => {
  const b = e.target.closest?.("[data-pt]"); if (!b) return;
  e.preventDefault(); e.stopPropagation();
  partager(b.dataset.pt);
}, true);

// Glisser dans une fiche (cell / tablette) : à gauche = joueur suivant de la liste, à droite = joueur précédent,
// vers le bas = fermer (quand la fiche est en haut de son défilement). La fiche suit le doigt ; en bas de 90 px elle revient.
// Sur ordinateur : flèches gauche / droite. La liste, c'est celle d'où la fiche a été ouverte (même ordre, mêmes filtres).
(function(){
  let carte = null, x0 = 0, y0 = 0, sens = null, courant = null;
  // Le dernier joueur ouvert depuis une liste (capture : avant que le clic ouvre la fiche)
  document.addEventListener("click", (e) => { const l = e.target.closest?.(".wi-l"); if (l) courant = l; }, true);
  const voisin = (d) => {
    if (!courant || !document.contains(courant) || courant.closest("#wi-modal")) return null;
    let v = courant;
    do { v = d > 0 ? v.nextElementSibling : v.previousElementSibling; } while (v && !(v.matches(".wi-l") && v.offsetParent !== null));
    return v;
  };
  const fermer = (c) => {
    const m = c.closest("#wi-modal");
    if (m) m.hidden = true; else if (c.closest("#sheet")) fermerFiche();
  };
  // Passe au joueur d'à côté : la vieille fiche sort d'un bord, la nouvelle entre par l'autre
  const passer = (d, c) => {
    const v = voisin(d);
    if (!v){ if (c){ c.style.transform = ""; c.style.opacity = ""; } return false; }
    const fin = () => {
      v.click();
      const n = document.querySelector("#wi-modal .wi-carte");
      if (n){
        n.style.animation = "none"; n.style.transition = "none"; n.style.transform = `translateX(${d * 40}%)`; n.style.opacity = "0";
        requestAnimationFrame(() => requestAnimationFrame(() => {
          n.style.transition = "transform .2s ease-out, opacity .2s ease-out"; n.style.transform = ""; n.style.opacity = "";
        }));
      }
      v.scrollIntoView({ block: "nearest" });
    };
    if (c){
      c.style.transition = "transform .15s ease-in, opacity .15s ease-in";
      c.style.transform = `translateX(${-d * 110}%)`; c.style.opacity = "0";
      setTimeout(fin, 140);
    } else fin();
    return true;
  };
  document.addEventListener("keydown", (e) => {
    const m = $("#wi-modal");
    if (!m || m.hidden || (e.key !== "ArrowRight" && e.key !== "ArrowLeft")) return;
    passer(e.key === "ArrowRight" ? 1 : -1, m.querySelector(".wi-carte"));
  });
  document.addEventListener("touchstart", (e) => {
    const c = e.target.closest?.("#wi-modal .wi-carte, #sheet .sheet-box");
    if (!c || e.touches.length !== 1 || e.target.closest("input, select, textarea")) { carte = null; return; }
    // Un tableau trop large qui défile de côté garde son glissement à lui
    for (let n = e.target; n && n !== c; n = n.parentElement){
      if (n.scrollWidth > n.clientWidth + 2 && /auto|scroll/.test(getComputedStyle(n).overflowX)) { carte = null; return; }
    }
    carte = c; x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; sens = null;
  }, { passive: true });
  document.addEventListener("touchmove", (e) => {
    if (!carte) return;
    const dx = e.touches[0].clientX - x0, dy = e.touches[0].clientY - y0;
    if (!sens && Math.hypot(dx, dy) > 12){
      // Côté : seulement dans une fiche de joueur (pas la fiche de pari). Bas : seulement si la fiche est en haut.
      sens = Math.abs(dx) > Math.abs(dy) * 1.3 ? (carte.closest("#wi-modal") ? "x" : "non")
           : (dy > 0 && carte.scrollTop <= 0 ? "y" : "non");
    }
    if (sens === "x" || sens === "y"){
      e.preventDefault();
      const d = sens === "x" ? dx : Math.max(0, dy);
      carte.style.transition = "none";
      carte.style.transform = sens === "x" ? `translateX(${d}px)` : `translateY(${d}px)`;
      carte.style.opacity = String(Math.max(0.35, 1 - Math.abs(d) / 450));
    }
  }, { passive: false });
  document.addEventListener("touchend", (e) => {
    if (!carte) return;
    const c = carte; carte = null;
    if (sens !== "x" && sens !== "y") return;
    const t = e.changedTouches[0], d = sens === "x" ? t.clientX - x0 : t.clientY - y0;
    c.style.transition = "transform .18s ease-out, opacity .18s ease-out";
    if (sens === "x" && Math.abs(d) > 70){
      passer(d < 0 ? 1 : -1, c);                 // glisser vers la gauche = suivant
    } else if (sens === "y" && d > 90){
      c.style.transform = "translateY(110vh)"; c.style.opacity = "0";
      setTimeout(() => { fermer(c); c.style.transform = ""; c.style.opacity = ""; c.style.transition = ""; }, 170);
    } else {
      c.style.transform = ""; c.style.opacity = "";
    }
  });
})();
document.addEventListener("input", (e) => { if (e.target.id === "wi-q") whatif(); });

// ---- Salaires mérités : apport de la saison -> salaire (src/salaires.py), rapport de dépisteur au clic ------
let SAL = null, SAL_ch = false;
const mD = (v) => v == null ? "–" : EN ? "$" + (v / 1e6).toFixed(1) + "M" : (v / 1e6).toFixed(1).replace(".", ",") + " M$";
const n1 = (v) => v == null ? "–" : (Math.round(v * 10) / 10).toFixed(1).replace(".", EN ? "." : ",");
const SAL_MODES = { top: ["Top 100", "Top 100"], att: ["Attaquants", "Forwards"], def: ["Défenseurs", "Defensemen"], gar: ["Gardiens", "Goalies"], eq: ["Équipes", "Teams"] };
// Avec les vrais contrats (contrats.json) : mérité - vrai, et rendement (mérité ÷ vrai). Boutons cachés sans contrats.
const SAL_CONTRATS = { affaire: ["Bonnes affaires", "Bargains"], trop: ["Trop payés", "Overpaid"], rend: ["Rendement", "Return"] };
// Rendement en % (la façon du site) : mérité ÷ vrai contrat. 270 % = il vaut 2,7 fois ce qu'il coûte.
// Classé seulement pour les contrats de 2 M$ et plus : les recrues à 0,9 M$ donnaient des 1000 % qui écrasaient tout.
const rendTxt = (r) => r == null ? "–" : Math.round(r * 100) + (EN ? "%" : " %");
const REND_MIN = 2e6;
let SAL_MV = {};          // places gagnées depuis hier dans le tri contrat affiché     // classement Rendement : contrats de 2 M$ et plus (sinon c'est juste le palmarès des recrues)
const mDs = (v) => v == null ? "–" : (v >= 0 ? "+" : "−") + mD(Math.abs(v));
async function salaires(){
  const el = $("#salaires");
  if (await saiNon("sal", el)) return;
  if (!SAL){
    if (SAL_ch) return;
    SAL_ch = true;
    el.innerHTML = `<div class="card"><div class="vide">${L("Chargement…", "Loading…")}</div></div>`;
    await saiAttendre(); const sai0 = S.sai || "";
    try { const d_ = await (await fetch(urlSai("salaires.json") + "?v=" + (D?.date || Date.now()))).json(); if ((S.sai || "") !== sai0) return; SAL = d_; if (!SAL.joueurs) throw 0; }
    catch (e) { SAL = null; SAL_ch = false; el.innerHTML = `<div class="card"><div class="vide">${L("Les salaires arrivent au prochain calcul.", "Salaries arrive with the next update.")}</div></div>`; return; }
    const modes = { ...SAL_MODES, ...(SAL.contrats?.n ? SAL_CONTRATS : {}) };
    $("#f-sal").innerHTML = Object.entries(modes).map(([k, n]) => `<button class="chip big" data-v="${k}" aria-pressed="${k === (S.sal || "top")}">${L(...n)}</button>`).join("");
  }
  const mode = S.sal || "top", q = nrm($("#sal-q").value), J = SAL.joueurs, R = SAL.regles, feq = S.fe_sal || "";
  $("#fe-sal").innerHTML = filtreEqHTML("fe_sal", SAL.equipes.map(e => e.t).filter(Boolean).sort()); xgMaj("sal");
  const tete = `<div class="cp-tete">${titrePB("PB Market Value", L("Ce que chaque joueur vaut vraiment", "What every player is really worth"))}<p>${L(
    `Si on renégociait tous les contrats ce matin, selon ce que chaque joueur apporte CETTE saison, combien il vaudrait ? On compte ses points, mais aussi ce qui ne paraît pas au pointage : son équipe domine-t-elle quand il est sur la glace, gagne-t-il ses mises au jeu, bloque-t-il des tirs. Puis on le compare à un joueur de remplacement qu'on pourrait faire monter de la ligue américaine. Les dollars suivent les règles de la ligue 2026-27 : plafond ${mD(R.plafond)}, minimum ${mD(R.minimum)}, maximum ${mD(R.maximum)}. Les onglets Bonnes affaires et Trop payés comparent avec son vrai contrat. Touche un joueur pour son rapport de dépisteur.`,
    `If every contract were renegotiated this morning, based on what each player brings THIS season, what would he be worth? We count his points, but also what doesn't show on the scoresheet: does his team dominate when he's on the ice, does he win his faceoffs, does he block shots. Then we compare him with a replacement player you could call up from the AHL. The dollars follow the 2026-27 league rules: cap ${mD(R.plafond)}, minimum ${mD(R.minimum)}, maximum ${mD(R.maximum)}. The Bargains and Overpaid tabs compare with his real contract. Tap a player for his scouting report.`)}</p></div>${lireHTML(L("le salaire qu'il mériterait cette saison.", "the salary he'd deserve this season."), false)}`;
  let corps;
  if (mode === "eq" && q.length < 2){
    const mx = Math.max(...SAL.equipes.map(e => e.masse));
    clReg("sal", SAL.equipes.filter(e => !feq || e.t === feq), "eq");
    corps = SAL.equipes.filter(e => !feq || e.t === feq).map((e, i) => `<button class="wi-l sal-eq" data-eq="${e.t}" data-c="${e.t}" style="${eqV(e.t)}"><span class="rg">${i + 1}${mvtHTML(e.dr)}</span>
      <span class="nm">${NOMS_EQ[e.t] || e.t}<small>${e.top.map(k => J[k + "j"]?.n || J[k + "g"]?.n).filter(Boolean).join(", ")}</small></span>
      <span class="v">${mD(e.masse)}${ecartHTML(e.dm, mD, 1, 50000)}<small>${e.ecart >= 0 ? "+" : "−"}${mD(Math.abs(e.ecart))} ${L("vs plafond", "vs cap")}</small></span></button>`).join("");
    corps = `<p class="aide">${L(`Masse salariale ajustée : la somme des salaires mérités de ses ${R.contrats} joueurs les plus utilisés cette saison. Au-dessus du plafond = ses joueurs valent plus que ce que la ligue permet de payer.`, `Adjusted payroll: the sum of the deserved salaries of its ${R.contrats} most-used players this season. Above the cap = its players are worth more than the league allows a team to pay.`)}</p>` + corps;
  } else {
    let L2 = Object.values(J).filter(x => (!feq || x.eq === feq) && xgOk("sal", x)).sort((a, b) => a.rg - b.rg);
    // Le tableau complet : les mêmes filtres, sans la limite d'affichage (la vue choisie, puis la recherche)
    { let T = L2;
      if (mode === "att") T = T.filter(x => x.t === "j" && x.pos !== "D"); else if (mode === "def") T = T.filter(x => x.pos === "D"); else if (mode === "gar") T = T.filter(x => x.t === "g");
      else if (SAL_CONTRATS[mode]) T = T.filter(x => x.vrai && (mode !== "rend" || x.vrai >= REND_MIN)).sort({ affaire: (a, b) => b.diff - a.diff, trop: (a, b) => a.diff - b.diff, rend: (a, b) => b.rend - a.rend }[mode]);
      if (q.length >= 2) T = T.filter(x => nrm(x.n).includes(q));
      clReg("sal", T, mode); }
    if (q.length >= 2) L2 = L2.filter(x => nrm(x.n).includes(q)).slice(0, 100);
    else if (mode === "att") L2 = L2.filter(x => x.t === "j" && x.pos !== "D").slice(0, 100);
    else if (mode === "def") L2 = L2.filter(x => x.pos === "D").slice(0, 100);
    else if (mode === "gar") L2 = L2.filter(x => x.t === "g").slice(0, 64);
    else if (SAL_CONTRATS[mode]){
      const tri = { affaire: (a, b) => b.diff - a.diff, trop: (a, b) => a.diff - b.diff, rend: (a, b) => b.rend - a.rend }[mode];
      L2 = L2.filter(x => x.vrai && (mode !== "rend" || x.vrai >= REND_MIN)).sort(tri).slice(0, 100);
      // Places depuis hier dans ce tri : la valeur d'hier = aujourd'hui - l'écart du salaire mérité (le contrat ne bouge pas)
      const val = { affaire: (x) => x.diff, trop: (x) => -x.diff, rend: (x) => x.rend }[mode];
      const hier = { affaire: (x) => x.ds, trop: (x) => x.ds == null ? null : -x.ds, rend: (x) => x.ds == null ? null : x.ds / x.vrai }[mode];
      SAL_MV = mvtListe(L2, (x) => x.id + x.t, val, hier);
    }
    else L2 = L2.slice(0, 100);
    if (!SAL_CONTRATS[mode]) SAL_MV = {};
    Object.assign(COTE, { n: Object.keys(SAL.joueurs).length, inv: false });
    corps = L2.map((x, i) => salLigne(x, mode, i + 1)).join("") || `<div class="card"><div class="vide">${L("Aucun joueur trouvé.", "No player found.")}</div></div>`;
  }
  const F = SAL.fourchettes, dist = SAL.dist || [];
  el.innerHTML = saiBandeau("sal") + tete + corps + `<p class="aide">${L("Stats avancées : notre PBxG maison. Mis à jour le", "Advanced stats: our in-house PBxG. Updated")} ${SAL.maj}.</p>`;
  ptListeTab("p-salaires");
}
function salLigne(x, mode = "top", i = null){
  const pos = x.t === "g" ? L("Gardien", "Goalie") : x.pos === "D" ? L("Déf.", "D") : L("Avant", "F");
  const f = SAL.fourchettes[x.f];
  const st = x.t === "g" ? `${L("% arrêts", "sv%")} ${sv3(x.sv)} · ${x.sa} ${L("tirs", "shots")}`
    : `${x.b} ${L("B", "G")} · ${x.a} ${L("A", "A")} · ${x.b + x.a} PTS · ${n1(x.toi)} min`;
  const contrat = !!SAL_CONTRATS[mode];
  return `<button class="wi-l wi-r sal-j" data-k="${x.id + x.t}" data-c="${eqPrincipale(x)}" style="${eqV(eqPrincipale(x))}"><span class="rg">${contrat ? i : x.rg}${contrat ? mvtHTML(SAL_MV[x.id + x.t]) : mvtHTML(x.dr)}</span>${wiRond(x)}
    <span class="nm">${nomP(x.n, x.t)}<small>${x.eq} · ${pos} · ${x.pj} ${L("matchs", "games")}</small>${wiEqs(x)}<span class="wi-st">${st}</span></span>
    ${SAL_CONTRATS[mode]
      ? `<span class="v"><span class="${(mode === "rend" ? x.rend >= 1 : x.diff >= 0) ? "bon" : "mauvais"}">${mode === "rend" ? rendTxt(x.rend) : mDs(x.diff)}</span>${ecartHTML(mode === "rend" ? (x.ds == null ? null : x.ds / x.vrai) : x.ds, mode === "rend" ? (v) => Math.round(v * 100) + (EN ? "%" : " %") : mD, 1, mode === "rend" ? 0.005 : 50000)}<small>${L("vrai", "real")} ${mD(x.vrai)} · ${L("mérité", "deserved")} ${mD(x.s)}</small>${spark(x.h, false, null, v => mD(v * 1e4), x.hm)}</span></button>`
      : `<span class="v">${coteHTML(x.rg, Object.keys(SAL.joueurs).length, false)}${mD(x.s)}${AB("PBMV")}<small>${L(f[1], f[2])}${ecartHTML(x.ds, mD, 1, 50000)}</small>${spark(x.h, false, null, v => mD(v * 1e4), x.hm)}</span></button>`}`;
}
// Rapport de dépisteur : le « pourquoi » en mots, à partir des morceaux de l'apport
// Le verdict du rapport de dépisteur d'un patineur (le popup et l'onglet Contrat de la fiche)
function salProfil(x){
  const [prod, repl, glace, apport, av, dur] = x.c, net = prod - repl;
  const [mjg, mjp, zdg, zdp, zdPart] = x.dz || [];
  const zdN = (zdg || 0) + (zdp || 0), pcZd = zdN ? Math.round(zdg / zdN * 100) : null;
  const ditch = (dur || 0) > 2 && pcZd >= 55 && zdPart >= 0.3;
  return apport < 0 ? L("En difficulté : il coûte plus de buts qu'il en rapporte par rapport à un joueur de remplacement.", "Struggling: compared with a replacement player, he costs more goals than he brings.")
    : ditch && net < 3 ? L("Profil de centre défensif : on l'envoie pour les mises au jeu qui comptent dans sa zone, et il les gagne. Ça ne paraît pas au pointage, mais ça vaut des buts.", "Shutdown center profile: he gets sent out for the draws that matter in his own zone, and he wins them. It doesn't show on the scoresheet, but it's worth goals.")
    : glace > net && glace > 1 ? L("Profil défensif : son apport vient surtout du jeu sans la rondelle, son équipe domine les chances quand il est là.", "Defensive profile: his value comes mostly from play without the puck; his team dominates chances when he's out there.")
    : glace > 1 && net > 3 ? L("Joueur complet : il produit et il fait pencher la glace du bon bord.", "Complete player: he produces and tilts the ice the right way.")
    : glace < -1 ? L("Profil offensif : il produit, mais son équipe donne plus de chances qu'elle en crée quand il est sur la glace.", "Offensive profile: he produces, but his team gives up more chances than it creates when he's on the ice.")
    : L("Profil de marqueur : son apport vient surtout de ses points.", "Scorer profile: his value comes mostly from his points.");
}
function salRapport(k){
  const x = SAL?.joueurs?.[k]; if (!x) return;
  const R = SAL.regles, f = SAL.fourchettes[x.f], rg = rangFr(x.rg);
  let txt;
  if (x.t === "j"){
    const [prod, repl, glace, apport, av, dur] = x.c, net = prod - repl;
    // Le travail qui ne paraît pas (jeu-par-jeu) : mises au jeu, zone défensive, tirs bloqués, échec-avant
    const [mjg, mjp, zdg, zdp, zdPart, blocs, frappes, fro, vMj, vBloc, vEav] = x.dz || [];
    const mjN = (mjg || 0) + (mjp || 0), zdN = (zdg || 0) + (zdp || 0), sg = (v) => (v >= 0 ? "+" : "") + n1(v);
    const pcMj = mjN ? Math.round(mjg / mjN * 100) : null, pcZd = zdN ? Math.round(zdg / zdN * 100) : null;
    const durFr = x.dz ? `<p><b>Le travail qui ne paraît pas.</b> ${mjN >= 50 ? `Mises au jeu : ${pcMj} % (${mjg} sur ${mjN})${zdN ? `, dont ${pcZd} % en zone défensive, où il prend ${Math.round(zdPart * 100)} % des mises au jeu de son équipe` : ""} : ${sg(vMj)} but. ` : ""}${blocs} tirs bloqués (${sg(vBloc)} par rapport à un ${x.pos === "D" ? "défenseur" : "attaquant"} moyen dans le même temps de glace)${fro ? `, ${fro} mises en échec en échec-avant (${sg(vEav)})` : ""}. Total : ${sg(dur || 0)} but${Math.abs(dur || 0) >= 2 ? "s" : ""}.</p>` : "";
    const durEn = x.dz ? `<p><b>The stuff that doesn't show up.</b> ${mjN >= 50 ? `Faceoffs: ${pcMj}% (${mjg} of ${mjN})${zdN ? `, ${pcZd}% in the defensive zone, where he takes ${Math.round(zdPart * 100)}% of his team's draws` : ""}: ${sg(vMj)} goal. ` : ""}${blocs} blocked shots (${sg(vBloc)} vs an average ${x.pos === "D" ? "defenseman" : "forward"} in the same ice time)${fro ? `, ${fro} forechecking hits (${sg(vEav)})` : ""}. Total: ${sg(dur || 0)} goal${Math.abs(dur || 0) >= 2 ? "s" : ""}.</p>` : "";
    const profil = salProfil(x);
    txt = L(
      `<p><b>${x.n}</b> mériterait <b>${mD(x.s)}</b> cette saison : ${rg} de la ligue, catégorie « ${f[1]} ».</p>
       <p><b>Production.</b> ${x.b} buts et ${x.a} passes en ${x.pj} matchs. Ça vaut ${n1(prod)} buts de crédit. Un joueur de remplacement en aurait produit ${n1(repl)} dans ses ${n1(x.toi)} minutes par match : il le dépasse de ${n1(net)}.</p>
       <p><b>Sur la glace.</b> Avec lui, son équipe a ${n1(x.xg[0])} buts attendus pour et ${n1(x.xg[1])} contre. Comparé au reste de l'équipe, sa part vaut ${glace >= 0 ? "+" : ""}${n1(glace)} but${Math.abs(glace) >= 2 ? "s" : ""}.</p>
       ${durFr}
       <p><b>Le rythme.</b> Total : ${n1(apport)} buts au-dessus du remplacement cette saison.${av ? ` L'an passé, il était à ${n1(av)} sur 82 matchs ; tant que la saison est jeune, les deux sont mélangés.` : " Pas assez de matchs l'an passé pour aider : c'est sa saison seulement."} Projection sur 82 matchs : ${n1(x.proj)} buts au-dessus du remplacement.</p>
       <p><b>Verdict.</b> ${profil}</p>`,
      `<p><b>${x.n}</b> would deserve <b>${mD(x.s)}</b> this season: ${rg} in the league, "${f[2]}" bracket.</p>
       <p><b>Production.</b> ${x.b} goals and ${x.a} assists in ${x.pj} games. That's worth ${n1(prod)} goals of credit. A replacement player would have produced ${n1(repl)} in his ${n1(x.toi)} minutes per game: he beats that by ${n1(net)}.</p>
       <p><b>On the ice.</b> With him out there, his team has ${n1(x.xg[0])} expected goals for and ${n1(x.xg[1])} against. Compared with the rest of the team, his share is worth ${glace >= 0 ? "+" : ""}${n1(glace)} goal${Math.abs(glace) >= 2 ? "s" : ""}.</p>
       ${durEn}
       <p><b>Pace.</b> Total: ${n1(apport)} goals above replacement this season.${av ? ` Last season he was at ${n1(av)} over 82 games; while the season is young, both are blended.` : " Not enough games last season to help: this season only."} Projection over 82 games: ${n1(x.proj)} goals above replacement.</p>
       <p><b>Verdict.</b> ${profil}</p>`);
  } else {
    const [apport, av] = x.c, sauves = apport / (R.gardien || 0.5);
    txt = L(
      `<p><b>${x.n}</b> mériterait <b>${mD(x.s)}</b> cette saison : ${rg} de la ligue, catégorie « ${f[1]} ».</p>
       <p><b>Devant le filet.</b> % d'arrêts de ${sv3(x.sv)} sur ${x.sa} tirs en ${x.pj} matchs. Un gardien de remplacement est à ${sv3(x.sv_rep)}. Il a donc sauvé ${n1(sauves)} buts de plus, comptés à moitié pour le marché : ${n1(apport)}.</p>
       <p><b>Le rythme.</b>${av ? ` L'an passé : ${n1(av)} sur une saison.` : ""} Projection selon sa part des matchs de son équipe : ${n1(x.proj)}.</p>
       <p><b>Verdict.</b> ${apport > 3 ? "Un mur : il vole des matchs à son équipe adverse." : apport > 0 ? "Fiable : mieux qu'un remplaçant, sans plus." : "En difficulté : un gardien de remplacement ferait aussi bien ou mieux."}</p>`,
      `<p><b>${x.n}</b> would deserve <b>${mD(x.s)}</b> this season: ${rg} in the league, "${f[2]}" bracket.</p>
       <p><b>In net.</b> ${sv3(x.sv)} save % on ${x.sa} shots in ${x.pj} games. A replacement goalie sits at ${sv3(x.sv_rep)}. He saved ${n1(sauves)} more goals, counted at half value for the market: ${n1(apport)}.</p>
       <p><b>Pace.</b>${av ? ` Last season: ${n1(av)} over a season.` : ""} Projection based on his share of his team's games: ${n1(x.proj)}.</p>
       <p><b>Verdict.</b> ${apport > 3 ? "A wall: he steals games." : apport > 0 ? "Reliable: better than a backup, not much more." : "Struggling: a replacement goalie would do as well or better."}</p>`);
  }
  if (x.vrai) txt += L(`<p><b>Son vrai contrat.</b> ${mD(x.vrai)} sur le plafond. Il mérite ${mDs(x.diff)} de plus : il vaut ${rendTxt(x.rend)} de son contrat${x.rend >= 1.5 ? ", une aubaine" : x.rend < 0.7 ? ", trop payé pour ce qu'il apporte cette saison" : ""}.</p>`,
    `<p><b>His real contract.</b> ${mD(x.vrai)} against the cap. He deserves ${mDs(x.diff)} more: he's worth ${rendTxt(x.rend)} of his contract${x.rend >= 1.5 ? ", a bargain" : x.rend < 0.7 ? ", overpaid for what he brings this season" : ""}.</p>`);
  const m = fenCible("sal", k); if (!m) return;          // la fenêtre joueur (sinon : le popup du robot des posts)
  const posL = x.t === "g" ? L("Gardien", "Goalie") : x.pos === "D" ? L("Défenseur", "Defenseman") : L("Attaquant", "Forward");
  m.innerHTML = `<div class="wi-carte" role="dialog" aria-modal="true" aria-label="${x.n}" data-pid="${x.id}" data-ms="${saisonCour()}:${String(x.eq || eqPrincipale(x) || "").split(",").pop()}" style="${eqV(eqPrincipale(x))}">
    <header><div class="wi-hd">${wiRond(x)}<div><b>${nomP(x.n, x.t)}</b><span>${L("Rapport de dépisteur", "Scouting report")} · ${posL}</span><span>${x.pj} ${L("matchs", "games")} · ${mD(x.s)}</span>${wiEqs(x)}</div></div><button type="button" class="wi-x" aria-label="${L("Fermer", "Close")}">×</button></header>
    <div class="sal-rap">${txt}</div></div>`;
  ptCarte(m, x, mD(x.s), "PBMV · PB Market Value", x.vrai ? L(`Vrai contrat : ${mD(x.vrai)} · rendement ${rendTxt(x.rend)}`, `Real contract: ${mD(x.vrai)} · return ${rendTxt(x.rend)}`) : posL);
  m.hidden = false;
}
// L'onglet Contrat de la fenêtre joueur, façon PB Player DNA (Mitch, 28 nov. 2026). Le rapport de dépisteur en popup
// (salRapport : liste PB Market Value, robot des posts) reste comme il était.
function salDna(k, p){
  const x = SAL?.joueurs?.[k];
  if (!x){ p.innerHTML = `<section class="fen-s"><p class="aide">${L("Pas assez de matchs cette saison.", "Not enough games this season.")}</p></section>`; return; }
  const tousJ = Object.values(SAL.joueurs), N = tousJ.length;
  const g = rgC(x.rg, N);
  const f = SAL.fourchettes[x.f] || [], sg = (v) => v == null ? "–" : (v >= 0 ? "+" : "−") + n1(Math.abs(v));
  const posL = x.t === "g" ? L("gardiens", "goalies") : x.pos === "D" ? L("défenseurs", "defensemen") : L("attaquants", "forwards");
  // Les barres : rang centile parmi les joueurs du même poste (attaquants, défenseurs ou gardiens)
  const memes = tousJ.filter(y => y.t === x.t && (x.t === "g" || (y.pos === "D") === (x.pos === "D")));
  const ids = (y) => y.id + y.t;
  let barres = "", cases = [];
  if (x.t === "j"){
    const [prod, repl, glace, apport, av, dur] = x.c;
    const [mjg, mjp, zdg, zdp, zdPart, blocs] = x.dz || [];
    const mjN = (mjg || 0) + (mjp || 0);
    const RG = rangsCentiles(memes, { prod: (y) => y.c[0] - y.c[1], glace: (y) => y.c[2], dur: (y) => y.c[5], proj: (y) => y.proj }, ids);
    const m = RG[k] || {};
    barres = dnaBarre(L("Production", "Production"), L(`${x.b} B, ${x.a} A en ${x.pj} matchs · ${sg(prod - repl)} buts de plus qu'un remplaçant`, `${x.b} G, ${x.a} A in ${x.pj} games · ${sg(prod - repl)} goals over a replacement`), m.prod, null)
      + dnaBarre(L("Sur la glace", "On the ice"), L(`buts attendus ${n1(x.xg[0])}-${n1(x.xg[1])} avec lui · ${sg(glace)} but${Math.abs(glace) >= 2 ? "s" : ""}`, `expected goals ${n1(x.xg[0])}-${n1(x.xg[1])} with him · ${sg(glace)} goal${Math.abs(glace) >= 2 ? "s" : ""}`), m.glace, null)
      + (x.dz ? dnaBarre(L("Le travail qui ne paraît pas", "The stuff that doesn't show"), L(`${mjN >= 50 ? `mises au jeu ${Math.round(mjg / mjN * 100)} % · ` : ""}${blocs} tirs bloqués · ${sg(dur)} but`, `${mjN >= 50 ? `faceoffs ${Math.round(mjg / mjN * 100)}% · ` : ""}${blocs} blocked shots · ${sg(dur)} goal`), m.dur, null) : "")
      + dnaBarre(L("Sur 82 matchs", "Over 82 games"), L(`${sg(x.proj)} buts au-dessus du remplacement${av ? ` · l'an passé ${sg(av)}` : ""}`, `${sg(x.proj)} goals above replacement${av ? ` · last season ${sg(av)}` : ""}`), m.proj, null);
    cases = [[L("Apport", "Value"), sg(apport), L("buts au-dessus du remplacement cette saison", "goals above replacement this season")]];
  } else {
    const [apport, av] = x.c;
    const RG = rangsCentiles(memes, { app: (y) => y.c[0], proj: (y) => y.proj }, ids);
    const m = RG[k] || {};
    barres = dnaBarre(L("Devant le filet", "In net"), L(`${sv3(x.sv)} sur ${x.sa} tirs · un remplaçant est à ${sv3(x.sv_rep)} · ${sg(apport)}`, `${sv3(x.sv)} on ${x.sa} shots · a replacement sits at ${sv3(x.sv_rep)} · ${sg(apport)}`), m.app, null)
      + dnaBarre(L("Sur la saison", "Over the season"), L(`${sg(x.proj)} selon sa part des matchs${av ? ` · l'an passé ${sg(av)}` : ""}`, `${sg(x.proj)} based on his share of games${av ? ` · last season ${sg(av)}` : ""}`), m.proj, null);
    cases = [[L("% d'arrêts", "Save %"), sv3(x.sv), `${L("remplaçant", "replacement")} ${sv3(x.sv_rep)}`]];
  }
  const sp = x.h?.length > 1 ? spark(x.h, false, L("Ce qu'il mérite, au fil de la saison", "What he deserves, through the season"), (z) => mD(z * 1e4)) : "";
  const vrai = x.vrai ? [[L("Son vrai contrat", "His real contract"), mD(x.vrai), L("sur le plafond", "cap hit")], [L("Différence", "Difference"), mDs(x.diff), L("ce qu'il mérite de plus", "what he deserves on top")],
    [L("Rendement", "Return"), rendTxt(x.rend), x.rend >= 1.5 ? L("une aubaine", "a bargain") : x.rend < 0.7 ? L("trop payé cette saison", "overpaid this season") : ""]] : [];
  const verdict = x.t === "j" ? salProfil(x) : (x.c[0] > 3 ? L("Un mur : il vole des matchs.", "A wall: he steals games.") : x.c[0] > 0 ? L("Fiable : mieux qu'un remplaçant, sans plus.", "Reliable: better than a backup, not much more.") : L("En difficulté : un gardien de remplacement ferait aussi bien ou mieux.", "Struggling: a replacement goalie would do as well or better."));
  p.innerHTML = `<section class="fen-s">${dnaHaut("PB Market Value", `${rangFr(x.rg)} ${L("de la ligue", "in the league")} · « ${L(f[1], f[2])} »`, g,
      L(`Il mérite ${mD(x.s)}`, `He deserves ${mD(x.s)}`),
      x.vrai ? L(`Vrai contrat : ${mD(x.vrai)} · rendement ${rendTxt(x.rend)}`, `Real contract: ${mD(x.vrai)} · return ${rendTxt(x.rend)}`) : "",
      L(`Rang centile de sa valeur parmi les ${N} joueurs : 100 = celui qui mérite le plus gros contrat.`, `Percentile of his value among the ${N} players: 100 = the one who deserves the biggest contract.`))}
      ${dnaCourbe(L("Ce qu'il mérite, au fil de la saison", "What he deserves, through the season"), sp)}
      <div class="dna-g">${L(`Contre les autres ${posL}`, `Against other ${posL}`)}</div>${barres}
      ${dnaCases([...vrai, ...cases])}
      <p class="aide"><b>${L("Verdict.", "Verdict.")}</b> ${verdict} ${L("Toute la ligue dans PB Market Value (In House Stats).", "The whole league in PB Market Value (In House Stats).")}</p></section>`;
}
function salEquipe(t){
  const L2 = Object.values(SAL.joueurs).filter(x => x.eq === t).sort((a, b) => b.pj * (b.toi || 30) - a.pj * (a.toi || 30)).slice(0, SAL.regles.contrats).sort((a, b) => b.s - a.s);
  const e = SAL.equipes.find(x => x.t === t) || {};
  const m = eqCible("sal", t); if (!m) return;          // la fenêtre équipe (sinon : le popup du robot des posts)
  m.innerHTML = `<div class="wi-carte" role="dialog" aria-modal="true" style="${eqV(t)}">
    <header><div><b>${NOMS_EQ[t] || t}</b><span>${L("Masse salariale ajustée", "Adjusted payroll")} : ${mD(e.masse)} (${e.ecart >= 0 ? "+" : "−"}${mD(Math.abs(e.ecart || 0))} ${L("vs plafond", "vs cap")})</span></div><button type="button" class="wi-x" aria-label="${L("Fermer", "Close")}">×</button></header>
    <div class="wi-tbl"><table class="wi-car"><tbody>${L2.map(x => `<tr class="sal-j" data-k="${x.id + x.t}"><td>${x.n}</td><td>${x.pos}</td><td>${x.pj}</td><td class="wi-w"><b>${mD(x.s)}</b></td></tr>`).join("")}</tbody></table></div>
    <p>${L("Touche un joueur pour son rapport.", "Tap a player for his report.")}</p></div>`;
  m.hidden = false;
}
document.addEventListener("click", (e) => {
  const j = e.target.closest?.(".sal-j"); if (j){ salRapport(j.dataset.k); return; }
  const q = e.target.closest?.(".sal-eq"); if (q){ salEquipe(q.dataset.eq); return; }
  const c = e.target.closest?.("#f-sal .chip");
  if (c){ S.sal = c.dataset.v; document.querySelectorAll("#f-sal .chip").forEach(b => b.setAttribute("aria-pressed", b === c)); $("#sal-q").value = ""; salaires(); }
});
document.addEventListener("input", (e) => { if (e.target.id === "sal-q") salaires(); if (e.target.id === "enf-q") enforcers(); if (e.target.id === "prj-q") projections(); if (e.target.id === "duo-q") duos(); });

// ---- Enforcers : le joueur qui fait le plus peur (src/physique.py) ------------------------------------------
// Score = moitié combats par 82 matchs, moitié « effet peur » : l'adversaire frappe-t-il moins quand il est sur la glace ?
// Ses propres mises en échec ne comptent pas. La LNH ne note pas qui gagne un combat.
let ENF = null, ENF_ch = false;
// Les 5 classements : l'indice peur (le mélange) et chacun des 4 morceaux, chacun avec sa cote sur 100
const ENF_MODES = { score: ["PB Intimidation %", "PB Intimidation %"], combats: ["Combats", "Fights"], frappes: ["Mises en échec", "Hits"],
  penalites: ["Pénalités qui font mal", "Painful penalties"], chaos: ["Chaos", "Chaos"], badass: ["Badassness", "Badassness"] };
const pcS = (v) => { if (v == null) return "–"; const r = Math.round(v * 100); return (r > 0 ? "+" : r < 0 ? "−" : "") + Math.abs(r) + (EN ? "%" : " %"); };
async function enforcers(){
  const el = $("#enf");
  if (await saiNon("enf", el)) return;
  if (!ENF){
    if (ENF_ch) return;
    ENF_ch = true;
    el.innerHTML = `<div class="card"><div class="vide">${L("Chargement…", "Loading…")}</div></div>`;
    await saiAttendre(); const sai0 = S.sai || "";
    try { const d_ = await (await fetch(urlSai("physique.json") + "?v=" + (D?.date || Date.now()))).json(); if ((S.sai || "") !== sai0) return; ENF = d_; if (!ENF.joueurs || !ENF.ordres) throw 0; }
    catch (e) { ENF = null; ENF_ch = false; el.innerHTML = `<div class="card"><div class="vide">${L("Le PB Intimidation % arrive quand le jeu-par-jeu de la saison est récolté (quelques calculs).", "PB Intimidation % arrives once the season's play-by-play is collected (a few updates).")}</div></div>`; return; }
  }
  const tete = `<div class="cp-tete">${titrePB("PB Intimidation %", L("Top 50 : les plus craints", "Top 50: the most feared"))}<p>${L(
    "Le gars que l'autre équipe surveille en sautant sur la glace. On regarde ses combats, ses mises en échec (manger une mise en échec, ça fait mal, et ça fait peur), les pénalités qui font mal (des coups qui laissent des traces), le chaos qu'il amène (les mêlées et les bousculades quand il est là) et le gabarit des gars qu'il affronte en combat. PB Intimidation % : un joueur moyen est à 0 %, les 3 plus craints de la ligue autour de 100 % (le n° 1 peut dépasser). La saison en cours et la saison passée comptent ensemble, pour qu'un seul gros soir ne fausse rien. Touche un joueur pour le détail de chaque morceau.",
    "The guy the other team keeps an eye on when he jumps on the ice. We look at his fights, his hits (taking a hit hurts, and it's scary), the penalties that hurt (hits that leave marks), the chaos he brings (scrums and shoving when he's out there) and the size of the guys he fights. PB Intimidation %: an average player is at 0%, the league's 3 most feared around 100% (No. 1 can go over). The current and last season count together, so one big night doesn't skew anything. Tap a player for every piece in detail.")}</p></div>${lireHTML(L("son PB Intimidation %, sur 100.", "his PB Intimidation %, out of 100."))}`;
  if (!$("#f-enf").innerHTML) $("#f-enf").innerHTML = Object.entries(ENF_MODES).map(([k, n]) => `<button class="chip big" data-v="${k}" aria-pressed="${k === (S.enf || "score")}">${L(...n)}</button>`).join("");
  const mode = S.enf || "score", q = nrm($("#enf-q")?.value || ""), feq = S.fe_enf || "";
  $("#fe-enf").innerHTML = filtreEqHTML("fe_enf", [...new Set(Object.values(ENF.joueurs).map(x => x.eq))].filter(Boolean).sort()); xgMaj("enf");
  // Recherche ou équipe choisie : tous les joueurs de l'onglet (pas seulement le top 50), triés selon le classement choisi
  const val = (x) => mode === "score" ? x.score : (x.r?.[mode] ?? 0);
  const tousE = Object.values(ENF.joueurs).filter(x => (q.length < 2 || nrm(x.n).includes(q)) && (!feq || x.eq === feq) && xgOk("enf", x)).sort((a, b) => val(b) - val(a));
  clReg("enf", tousE, mode);
  const ids = tousE.slice(0, 100).map(x => x.id);
  Object.assign(COTE, { n: Object.keys(ENF.joueurs).length, inv: false });
  const lignes = ids.map(id => enfLigne(ENF.joueurs[id], mode)).join("") || `<div class="card"><div class="vide">${L("Aucun joueur trouvé.", "No player found.")}</div></div>`;
  const W = ENF.poids || {};
  const pc0 = (v) => Math.round((v || 0) * 100) + (EN ? "%" : " %");
  // Le classement des équipes suit le classement choisi, en % PuckProb (la moyenne de ses 3 meilleurs)
  const vEq = (x) => mode === "score" ? (x.pc ?? (x.pct != null ? x.pct * 100 : null)) : (x.pcs?.[mode] ?? (x.r?.[mode] != null ? x.r[mode] * 100 : null));
  const eqE = Object.entries(parEq(Object.values(ENF.joueurs), x => x.eq, vEq)).map(([t, a]) => ({ t, v: topMoy(a, 3), txt: pbTxt(topMoy(a, 3)) }));
  el.innerHTML = saiBandeau("enf") + tete + eqClassementHTML(eqE, (mode === "score" ? "" : L(...ENF_MODES[mode]) + " · ") + L("la moyenne de ses 3 meilleurs", "average of its top 3")) + lignes + `<p class="aide">${L("Source : jeu-par-jeu de la ligue. Mis à jour le", "Source: league play-by-play. Updated")} ${ENF.maj}.</p>`;
  ptListeTab("p-enf");
}
// L'indice peur en % (part des patineurs qu'il dépasse) : la marque de commerce, en gros à droite
// Cote sur 100 : son score ÷ celui du n° 1 (n° 1 = 100 %, 0 % = patineur moyen de la ligue)
const pcIdx = (v) => v == null ? "–" : Math.round(v * 100) + (EN ? "%" : " %");
// Les stats maison en % PuckProb (src/pbpct.py, Mitch, 12 nov. 2026) : 0 % = moyen de la ligue, 100 % = le niveau des
// 3 meilleurs. Le chiffre avec le % jaune penché du logo, l'ancienne valeur (« avant ») et la petite courbe.
// Le PB % d'une stat maison : 0 % = moyen de la ligue, 100 % = le niveau du top 3. Sobre : le % jaune est réservé aux
// probabilités (probH)
const pbN = (v) => v == null ? "–" : `<span class="pbpc">${v < 0 ? "−" : ""}${Math.abs(v)}<i>%</i></span>`;
// PB HOF Probs est une probabilité : le % jaune et penché des probs (Mitch, 6 déc. 2026 : « bin c'est un probs, non ? »)
const hofPb = (x) => x == null ? "–" : `<span class="pbp">${hofSc(x)}<i>%</i></span>`;
const pbAv = (x) => x?.pcav != null && x.pcav !== x.pc ? ` · ${L("avant", "was")} ${x.pcav < 0 ? "−" : ""}${Math.abs(x.pcav)}${EN ? "%" : " %"}` : "";
// Les % PuckProb : un point par match joué, depuis le 1er match de la saison (src/pbpct.py, courbe ; les matins d'avant
// le 11 nov. sont refaits par src/machine.py, remonter)
const pbSpark = (x, alt) => x?.ph?.length > 1 ? spark(x.ph, false, L("Match par match, depuis le 1er match de la saison", "Game by game since the first game of the season"), spkPc, x.pm) : alt?.length > 1 ? spark(alt, false, null, null, alt === x?.h ? x.hm : null) : "";
// Le bloc standard d'un % PuckProb, pour une stat principale (k = null : pc, pcav, ph) ou une SOUS-CATÉGORIE (k = sa clé :
// pcs[k], pcavs[k], phs[k], src/pbpct.py SOUS). Mitch, 13 nov. 2026 : « standardise les sous-catégories : l'avantage
// numérique c'est même pas des %, badassness n'a pas de graph ni de gainers/fallers ; le plus standard possible partout ».
// Partout pareil : le chiffre au % jaune, l'acronyme, la petite ligne (ce que c'est · la valeur brute · avant), la courbe.
// -> null si la stat n'a pas encore son % (vieille saison, premier calcul) : la section garde alors son ancien chiffre.
function pbBloc(x, k, ab, lib, brut){
  const g = (c) => k == null ? x?.[c] : x?.[c + "s"]?.[k];
  const pc = g("pc"); if (pc == null) return null;
  const av = g("pcav"), ph = g("ph"), pm = g("pm");
  const avTxt = av != null && av !== pc ? ` · ${L("avant", "was")} ${av < 0 ? "−" : ""}${Math.abs(av)}${EN ? "%" : " %"}` : "";
  return `${pbN(pc)}${ab ? AB(ab) : ""}<small>${lib}${brut ? " · " + brut : ""}${avTxt}</small>${ph?.length > 1 ? spark(ph, false, L("Match par match, depuis le 1er match de la saison", "Game by game since the first game of the season"), spkPc, pm) : ""}`;
}
// Le changement de position (les flèches gainers / fallers) d'une sous-catégorie, ou de la principale (k = null)
const pbDr = (x, k) => k == null ? x?.dr : x?.drs?.[k];
// Le % d'une équipe dans les classements d'équipes (la moyenne de ses meilleurs), écrit comme partout
const pbTxt = (v) => v == null ? "–" : (v < 0 ? "−" : "") + Math.abs(Math.round(v)) + (EN ? "%" : " %");
function enfLigne(x, mode = "score"){
  if (!x) return "";
  const glob = mode === "score", rg = glob ? x.rg : x.rk?.[mode];
  const pos = x.pos === "D" ? L("Déf.", "D") : L("Avant", "F");
  const st = [`${x.comb} ${L(x.comb > 1 ? "combats" : "combat", x.comb === 1 ? "fight" : "fights")}${ecartHTML(x.dc, (v) => v)}`,
    `${n1(x.fr60)} ${L("mises en échec/60", "hits/60")}`, `${x.pen ?? 0} ${L("pén. qui font mal", "painful pen.")}`, `${L("chaos", "chaos")} ${pcS(x.chaos)}`].join(" · ");
  return `<button class="wi-l wi-r enf-j" data-id="${x.id}" data-c="${eqPrincipale(x)}" style="${eqV(eqPrincipale(x))}"><span class="rg">${rg ?? "–"}${mvtHTML(glob ? x.dr : x.drk?.[mode])}</span>${wiRond(x)}
    <span class="nm">${x.n}<small>${x.eq} · ${pos} · ${x.pj} ${L("matchs", "games")}</small>${wiEqs(x)}<span class="wi-st">${st}</span></span>
    <span class="v">${coteHTML(rg, Object.keys(ENF.joueurs).length, false)}${glob ? (x.pc != null ? pbN(x.pc) : x.pct == null ? "–" : Math.round(x.pct * 100)) + AB("PBIR") + `<small>PB Intimidation %${pbAv(x)}${x.pc != null ? "" : ecartHTML(x.dpct != null ? x.dpct * 100 : null, (v) => Math.round(v) + (EN ? "%" : " %"), 1, 0.5)}</small>` + pbSpark(x, x.h)
      : pbBloc(x, mode, "PBIR", L(...ENF_MODES[mode])) ?? `${pcIdx(x.r?.[mode])}<small>${L(...ENF_MODES[mode]).toLowerCase()}</small>`}</span></button>`;
}
// ---- Les stats PB qui manquaient dans la fiche, façon PB Player DNA (Mitch, 28 nov. 2026) : Heat, Power, Dev, Chimie.
// Même gabarit que PB Player DNA, Physique et Arbitres : le gros rang centile en haut, des barres (100 = le mieux, la
// ligne blanche = la médiane), le détail en cases.
function rangsCentiles(L_, fns, idf = (x) => String(x.id)){
  const out = {};
  for (const [k, f] of Object.entries(fns)){
    const v = L_.map(x => [idf(x), f(x)]).filter(z => z[1] != null && isFinite(z[1])).sort((a, b) => a[1] - b[1]);
    const n = v.length;
    v.forEach(([i], r) => { (out[i] = out[i] || {})[k] = n > 1 ? Math.round(100 * r / (n - 1)) : 50; });
  }
  return out;
}
const dnaHaut = (titre, em, g, nom, top, legende) => `<h3>${titre} <em>${em}</em></h3>
  <div class="dna-big"><b style="color:${dnaCoul(g)}">${cent(g)}</b><span><strong>${nom}</strong>${top}<br>${legende}</span></div>${chiffresHTML()}`;
const dnaCases = (L_) => `<div class="dna-ctx">${L_.map(([n, v, sous]) => `<div><small>${n}</small><b>${v}</b>${sous ? `<small>${sous}</small>` : ""}</div>`).join("")}</div>`;
const dnaCourbe = (txt, sp) => sp ? `<div class="dna-g">${txt}</div><div class="dna-spk">${sp}</div>` : "";

// PB Heat % : sa forme des 10 derniers matchs contre sa propre saison
function formeDna(id, p){
  const x = FORME?.joueurs?.[id]; if (!x){ p.innerHTML = `<section class="fen-s"><p class="aide">${L("Pas assez de matchs.", "Not enough games.")}</p></section>`; return; }
  const RG = rangsCentiles(Object.entries(FORME.joueurs).map(([i, f]) => ({ id: i, ...f })), { idx: (f) => f.idx, att: (f) => f.v?.att, def: (f) => f.v?.def, use: (f) => f.v?.use });
  const m = RG[String(id)] || {}, N = FEN_SERIE[x.niv] || FEN_SERIE[2];
  const g = formeCent(id);                 // le même que dans la liste In House
  const top = g == null ? "" : g >= 50 ? L(`Plus en feu que ${g} % des joueurs`, `Hotter than ${g}% of players`) : L(`Plus froid que ${100 - g} % des joueurs`, `Colder than ${100 - g}% of players`);
  const zTxt = (z) => z == null ? "" : z > 0.15 ? L("mieux que sa saison", "better than his season") : z < -0.15 ? L("moins bien que sa saison", "worse than his season") : L("comme sa saison", "like his season");
  const b = (k, n) => dnaBarre(n, zTxt(x.v?.[k]), m[k], null);
  const deux = (a) => a ? `${n1(a[0])}` : "–", sous = (a) => a ? `${L("saison", "season")} ${n1(a[1])}` : "";
  if (x.pos === "G"){
    const sv = (a, i) => a?.[i] == null ? "–" : pct3(a[i]);
    p.innerHTML = `<section class="fen-s">${dnaHaut("PB Heat %", `${L(N[1], N[2])} · ${x.pj} ${L("PJ", "GP")}`, g, `PB Heat % : ${pbN(x.pc)}${AB("PBHI")}`, top,
        L("Ses 10 derniers matchs joués contre sa propre saison. 100 = le plus en feu de la ligue, la ligne blanche = la médiane.", "His last 10 games played against his own season. 100 = the hottest in the league, the white line = the median."))}
        ${dnaCourbe(L("Match par match", "Game by game"), formeSpark(x))}
        <div class="dna-g">${L("Ses 10 derniers matchs", "His last 10 games")}</div>${b("att", L("Ses arrêts (vs PBxG)", "His saves (vs PBxG)"))}${b("def", L("Son % d'arrêts", "His save %"))}${b("use", L("Son utilisation", "His usage"))}
        <div class="dna-g">${L("10 derniers matchs · sa saison", "Last 10 games · his season")}</div>
        ${dnaCases([[L("% d'arrêts", "Save %"), sv(x.sv, 0), `${L("saison", "season")} ${sv(x.sv, 1)}`], [L("Buts sauvés / 60", "Goals saved / 60"), deux(x.gsax), sous(x.gsax)],
          [L("Tirs contre / match", "Shots against / game"), deux(x.sa), sous(x.sa)], [L("Part des départs", "Share of starts"), x.st ? x.st[0] + " %" : "–", x.st ? `${L("saison", "season")} ${x.st[1]} %` : ""]])}
        <p class="aide">${L("Arrêts : les buts sauvés au-dessus de ce que valaient les tirs contre lui (PBxG). Utilisation : sa part des départs dans les matchs où il est en uniforme. Ça décrit sa forme récente, pas ce qui s'en vient. Toute la ligue dans PB Heat % (In House Stats).",
          "Saves: goals saved above what the shots against him were worth (PBxG). Usage: his share of starts in the games he dresses for. It describes his recent form, not what comes next. The whole league in PB Heat % (In House Stats).")}</p></section>`;
    return;
  }
  p.innerHTML = `<section class="fen-s">${dnaHaut("PB Heat %", `${L(N[1], N[2])} · ${x.pj} ${L("PJ", "GP")}`, g, `PB Heat % : ${pbN(x.pc)}${AB("PBHI")}`, top,
      L("Ses 10 derniers matchs contre sa propre saison. 100 = le plus en feu de la ligue, la ligne blanche = la médiane.", "His last 10 games against his own season. 100 = the hottest in the league, the white line = the median."))}
      ${dnaCourbe(L("Match par match", "Game by game"), formeSpark(x))}
      <div class="dna-g">${L("Ses 10 derniers matchs", "His last 10 games")}</div>${b("att", L("En attaque", "On offense"))}${b("def", L("En défense", "On defense"))}${b("use", L("Son utilisation", "His usage"))}
      <div class="dna-g">${L("10 derniers matchs · sa saison", "Last 10 games · his season")}</div>
      ${dnaCases([[L("Points / match", "Points / game"), deux(x.pts), sous(x.pts)], [L("PBxG / match", "PBxG / game"), deux(x.ixg), sous(x.ixg)], [L("Tirs / match", "Shots / game"), deux(x.sog), sous(x.sog)], [L("Minutes / match", "Minutes / game"), deux(x.toi), sous(x.toi)]])}
      <p class="aide">${L("Défense : ce qui se passe à 5 contre 5 quand il est sur la glace, ajusté pour ses départs en zone défensive et ses adversaires. Ça décrit sa forme récente, pas ce qui s'en vient. Toute la ligue dans PB Heat % (In House Stats).",
        "Defense: what happens at 5-on-5 while he's on the ice, adjusted for his defensive-zone starts and his opponents. It describes his recent form, not what comes next. The whole league in PB Heat % (In House Stats).")}</p></section>`;
}

// PB Dominance Rating : les power rankings des joueurs (sa saison, sa forme, sa projection)
function pwrDna(id, p){
  const f = fenPwr(id); if (!f){ p.innerHTML = `<section class="fen-s"><p class="aide">${L("Pas dans les power rankings cette semaine.", "Not in this week's power rankings.")}</p></section>`; return; }
  const { x, t } = f, gard = t === "g";
  const n = gard ? (PWR.n_gardiens || (PWR.gardiens || []).length) : t === "r" ? (PWR.n_recrues || (PWR.recrues || []).length) : PWR.n_classes;
  const qui = gard ? L("gardiens", "goalies") : t === "r" ? L("recrues", "rookies") : L("joueurs", "players");
  // Le gros chiffre : son rang centile tiré de son rang (n° 1 = 100), pas le score brut
  const g = rgC(x.rg, n);
  const pc = (v) => v == null ? null : Math.round(v * 100);
  const noms = gard ? [L("Sa saison (PBGC)", "His season (PBGC)"), L("Sa forme", "His form"), L("Ses victoires", "His wins")] : [L("Sa saison", "His season"), L("Sa forme", "His form"), L("Où il s'en va", "Where he's headed")];
  const vals = gard ? [`PBGC ${x.gcr ?? "–"}`, `${x.sv5 != null ? (x.sv5).toFixed(3).replace(/^0/, "") : "–"} ${L(`sur ses ${x.n5 || PWR.n_forme} derniers départs`, `over his last ${x.n5 || PWR.n_forme} starts`)}`, `${x.v ?? "–"} ${L("victoires", "wins")} · ${x.v5 ?? "–"} ${L("sur ses derniers départs", "in his last starts")}`]
    : [`${x.c?.pts ?? "–"} pts ${L("en", "in")} ${x.pj} ${L("matchs", "games")}`, `${(x.forme || [])[0] ?? "–"} B, ${(x.forme || [])[1] ?? "–"} A ${L(`dans ses ${(x.forme || [])[2] ?? PWR.n_forme} derniers`, `in his last ${(x.forme || [])[2] ?? PWR.n_forme}`)}`, `${x.proj ?? "–"} pts ${L("projetés", "projected")}`];
  const sp = x.ph?.length > 1 ? spark(x.ph, false, L("Semaine après semaine", "Week by week"), spkPc) : "";
  const cases = gard ? [[L("% d'arrêts", "Save %"), x.sv != null ? x.sv.toFixed(3).replace(/^0/, "") : "–"], [L("Moyenne", "GAA"), n1(x.mba)], [L("Victoires", "Wins"), x.v ?? "–"]]
    : [[L("Buts", "Goals"), x.c?.b ?? "–"], [L("Passes", "Assists"), x.c?.a ?? "–"], ["+/-", x.c?.pm != null ? (x.c.pm > 0 ? "+" : "") + x.c.pm : "–"], [L("Projection", "Projection"), `${x.proj ?? "–"} pts`]];
  p.innerHTML = `<section class="fen-s">${dnaHaut("PB Dominance Rating", `${L("n°", "#")} ${x.rg} ${L("sur", "of")} ${n} ${qui}`, g, "PB Dominance Rating",
      `PB % : ${pbN(x.pc)}${AB("PBDR")}${x.pcav != null && x.pcav !== x.pc ? L(` · avant ${x.pcav} %`, ` · was ${x.pcav}%`) : ""}`,
      L(`Rang centile parmi les ${qui} classés : 100 = le plus dominant en ce moment.`, `Percentile among ranked ${qui}: 100 = the most dominant right now.`))}
      ${dnaCourbe(L("Son PB % semaine après semaine", "His PB % week by week"), sp)}
      <div class="dna-g">${L("Les trois morceaux", "The three parts")}</div>${(x.parts || []).map((v, i) => dnaBarre(noms[i], vals[i], pc(v), null)).join("")}
      ${dnaCases(cases)}
      <p class="aide">${L("Les power rankings de la semaine (PB Dominance Rating, In House Stats).", "This week's power rankings (PB Dominance Rating, In House Stats).")}</p></section>`;
}

// PB Dev % : le jeune contre ce qu'on attend de son rang de repêchage
function devDna(id, p){
  const x = DEV?.j?.[id]; if (!x){ p.innerHTML = `<section class="fen-s"><p class="aide">${L("Seulement les joueurs dans leurs 5 premières saisons.", "Only players in their first 5 seasons.")}</p></section>`; return; }
  const tot = Object.keys(DEV.j).length;
  const pr = (r) => r == null || tot < 2 ? null : Math.round(100 * (1 - (r - 1) / (tot - 1)));
  const g = pr(x.rg);
  const top = g == null ? "" : g >= 50 ? L(`Mieux que ${g} % des jeunes`, `Better than ${g}% of young players`) : L(`Moins bien que ${100 - g} % des jeunes`, `Below ${100 - g}% of young players`);
  const sp = devSpark(x, "g");
  p.innerHTML = `<section class="fen-s">${dnaHaut("PB Dev %", `${devRep(x)} · ${devAn(x)}`, g, `PB Dev % : ${pbN(x.pg)}${AB("PBDV")}`, top,
      L(`Rang centile parmi les ${tot} joueurs dans leurs 5 premières saisons : 100 = celui qui dépasse le plus ce qu'on attend de son rang de repêchage.`, `Percentile among the ${tot} players in their first 5 seasons: 100 = the one who beats his draft slot the most.`))}
      ${dnaCourbe(L("Soir par soir depuis le début de la saison", "Night by night since the start of the season"), sp)}
      <div class="dna-g">${L("Contre son rang de repêchage", "Against his draft slot")}</div>
      ${dnaBarre(L("Offense", "Offense"), `${Math.round(x.pts)} pts · ${Math.round(x.att)} ${L("attendus", "expected")}`, pr(x.ro), null)}
      ${dnaBarre(L("Temps de glace", "Ice time"), `${n1(x.toi)} min · ${n1(x.toi_att)} ${L("attendues", "expected")}`, pr(x.rd), null)}
      ${dnaCases([[L("Matchs en carrière", "Career games"), x.pj], [L("Points", "Points"), Math.round(x.pts)], [L("Attendus", "Expected"), Math.round(x.att)]])}
      <p class="aide">${L("Comparé à un joueur repêché au même rang, à la même position et à la même saison de carrière ; les points ajustés à l'époque. Toute la ligue dans PB Dev % (In House Stats).",
        "Compared with a player drafted at the same slot, same position and same career season; points era-adjusted. The whole league in PB Dev % (In House Stats).")}</p></section>`;
}

// PB HOF Probs : ses chances d'entrer au Temple, ses vrais chiffres, ses carrières comparables (au même âge)
let HOF_IX = null;
const hofProb = (id) => { if (!HOF?.joueurs) return null; if (!HOF_IX) HOF_IX = new Map(HOF.joueurs.map(x => [String(x.id), x])); return HOF_IX.get(String(id).replace(/[jg]$/, "")) || null; };
function hofDna(id, p){
  const x = hofProb(id); if (!x){ p.innerHTML = `<section class="fen-s"><p class="aide">${L("Seulement les actifs de 35 ans et plus et les retraités pas encore élus qui ont encore une chance (1 % et plus).", "Only active players 35 and over and retired players not yet inducted who still have a chance (1% or more).")}</p></section>`; return; }
  const tot = HOF.joueurs.length, g = rgC(x.rg, tot);
  const sp = x.h?.length > 1 ? spark(x.h.map(z => z[1]), false, L("Jour après jour", "Day by day"), (z) => pc1(z) + " %") : "";
  const tr = Object.entries(x.tr || {}).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${n > 1 ? n + " " : ""}${HOF_TR[k] || k}`).join(", ");
  const cases = x.pos === "G" ? [[L("Matchs", "Games"), x.c.pj], [L("Victoires", "Wins"), x.c.v], ["% " + L("arrêts", "saves"), x.c.sv != null ? pct3(x.c.sv) : "–"], [L("Blanchissages", "Shutouts"), x.c.bl]]
    : [[L("Matchs", "Games"), x.c.pj], [L("Buts", "Goals"), x.c.b], [L("Passes", "Assists"), x.c.a], [L("Points", "Points"), x.c.p]];
  p.innerHTML = `<section class="fen-s">${dnaHaut("PB HOF Probs", x.statut === "actif" ? L(`actif, ${x.age} ans`, `active, age ${x.age}`) : L(`retraité en ${x.der.slice(4)}`, `retired in ${x.der.slice(4)}`), g,
      `PB HOF Probs : ${hofPb(x)}${AB("PBHF")}`, L(`${rangFr(x.rg)} des ${tot} candidats`, `${rangFr(x.rg)} of ${tot} candidates`),
      hofAss(x) ? L("Assuré d'entrer au Temple de la renommée ; au-dessus de 100 %, ce qu'il a en plus, comparé à ceux de sa position qui y sont déjà.", "A Hall of Fame lock; above 100%, how much more he has, compared with those at his position already in.")
        : L("Ses chances d'être intronisé au Temple de la renommée du hockey, un jour.", "His chances of being inducted into the Hockey Hall of Fame, someday."))}
      ${dnaCourbe(L("Jour après jour", "Day by day"), sp)}
      <div class="dna-g">${L("Sa carrière (les vrais chiffres)", "His career (real numbers)")}</div>
      ${dnaCases(cases)}
      ${tr ? `<p class="aide" style="margin:6px 0">${L("Au palmarès", "Trophy case")} : ${tr}</p>` : ""}
      ${x.comp?.length ? `<div class="dna-g">${x.statut === "actif" ? L(`Comme lui à ${x.age} ans`, `Like him at ${x.age}`) : L("Les carrières les plus comparables", "The most comparable careers")}</div>
        <div class="fen-ljs">${x.comp.map(([n, cid, , h]) => `<button type="button" class="fen-lj" data-pid="${cid}"><span class="nm"><b>${String(n).replace(/</g, "&lt;")}</b></span><span class="v">${h ? '<em class="hof-c">HOF</em>' : `<small>${L("pas au Temple", "not in the Hall")}</small>`}</span></button>`).join("")}</div>` : ""}
      <p class="aide">${L("On le compare aux joueurs d'avant, à la même position et au même âge, avec ce qu'ils avaient accompli. Toute la liste dans PB HOF Probs (In House Stats).",
        "He's compared with the players before him, same position and same age, with what they had accomplished. The whole list in PB HOF Probs (In House Stats).")}</p></section>`;
}

// PB Chemistry % : ses meilleurs duos et trios à 5 contre 5
function duoDna(id, p){
  const L0 = fenDuos(id); if (!L0.length){ p.innerHTML = `<section class="fen-s"><p class="aide">${L("Pas assez de minutes avec un même coéquipier.", "Not enough minutes with the same teammate.")}</p></section>`; return; }
  const rg = (x) => rgC(x.rg, (x.j.length === 2 ? DUO.duos : DUO.trios).length);
  const duos_ = L0.filter(x => x.j.length === 2).sort((a, b) => b.ch - a.ch).slice(0, 6);
  const trios_ = L0.filter(x => x.j.length === 3).sort((a, b) => b.ch - a.ch).slice(0, 4);
  const avec = (x) => x.j.filter(j => String(j[0]) !== String(id)).map(j => j[1].split(" ").slice(-1)[0]).join(" + ");
  const val = (x) => `${Math.round(x.min)} min · ${L("buts", "goals")} ${x.gf}-${x.ga}`;
  const meilleur = duos_[0] || trios_[0];
  const g = rg(meilleur);
  p.innerHTML = `<section class="fen-s">${dnaHaut("PB Chemistry %", `${L0.length} ${L("combinaisons", "combinations")}`, g, `${L("Avec", "With")} ${avec(meilleur)}`,
      L("Sa meilleure chimie à 5 contre 5", "His best chemistry at 5-on-5"),
      L("Rang centile parmi tous les duos (ou trios) de la ligue : 100 = la meilleure chimie, la ligne blanche = la médiane.", "Percentile among all the league's duos (or lines): 100 = the best chemistry, the white line = the median."))}
      ${duos_.length ? `<div class="dna-g">${L("Ses duos", "His duos")}</div>` + duos_.map(x => dnaBarre(avec(x), val(x), rg(x), null)).join("") : ""}
      ${trios_.length ? `<div class="dna-g">${L("Ses trios", "His lines")}</div>` + trios_.map(x => dnaBarre(avec(x), val(x), rg(x), null)).join("") : ""}
      <p class="aide">${L("Meilleurs ENSEMBLE que chacun de leur bord : qui contrôle le jeu quand ils sont sur la glace en même temps, comparé à quand chacun joue sans l'autre. Toute la ligue dans PB Chemistry % (In House Stats).",
        "Better TOGETHER than apart: who controls the play when they're on the ice at the same time, compared with when each plays without the other. The whole league in PB Chemistry % (In House Stats).")}</p></section>`;
}
// ---- L'onglet Physique de la fenêtre joueur, façon PB Player DNA (Mitch, 28 nov. 2026 : « même chose pour physical ») :
// le rang centile PB Intimidation et chacun de ses morceaux parmi tous les patineurs de la saison (100 = le plus
// physique, la ligne blanche = la médiane), ses saisons passées en points (les saisons complètes de la machine), puis
// ce qu'il encaisse et le chaos quand il est sur la glace. La carte de partage (enfCarte, plus bas) reste celle des posts.
const ENF_PASSE = {};
const chargerEnfPasse = (sa) => ENF_PASSE[sa] || (ENF_PASSE[sa] = fetch(new URL(EN ? "./" : "../", document.baseURI).href + `saisons/${sa}/complete/physique.json?v=` + (D?.date || Date.now()))
  .then(r => r.ok ? r.json() : null).catch(() => null));
const ENF_M = { score: (x) => x.score, combats: (x) => x.z?.combats, frappes: (x) => x.z?.frappes, penalites: (x) => x.z?.penalites,
  chaos: (x) => x.z?.chaos, badass: (x) => x.z?.badass, recu: (x) => x.recu60, blocs: (x) => x.blocs60 };
function enfRangs(J){
  const out = {}, L_ = Object.values(J || {});
  for (const [k, f] of Object.entries(ENF_M)){
    const v = L_.map(x => [String(x.id), f(x)]).filter(z => z[1] != null && isFinite(z[1])).sort((a, b) => a[1] - b[1]);
    const n = v.length;
    v.forEach(([i], r) => { (out[i] = out[i] || {})[k] = n > 1 ? Math.round(100 * r / (n - 1)) : 50; });
  }
  return out;
}
async function enfDna(id, p){
  const x = ENF?.joueurs?.[id];
  if (!x){ p.innerHTML = `<section class="fen-s"><p class="aide">${L("Pas assez de matchs cette saison pour le mesurer.", "Not enough games this season to measure it.")}</p></section>`; return; }
  const sc = saisonCour();
  const passees = ["20232024", "20242025", "20252026"].filter(sa => sa < sc);
  const PA = {}; await Promise.all(passees.map(async sa => { PA[sa] = await chargerEnfPasse(sa); }));
  if (FEN.x?.id !== id) return;
  const RG = { [sc]: enfRangs(ENF.joueurs) };
  for (const sa of passees) if (PA[sa]?.joueurs && Object.keys(PA[sa].joueurs).length) RG[sa] = enfRangs(PA[sa].joueurs);
  const moi = RG[sc][String(id)] || {};
  const ses = Object.keys(RG).filter(sa => RG[sa][String(id)]).sort();
  const autres = (k) => ses.length > 1 ? ses.map(sa => [sa, RG[sa][String(id)]?.[k]]) : null;
  const pc0 = () => "";
  const val = {
    combats: `${x.comb} · ${n1(x.comb82)}/82`, frappes: `${n1(x.fr60)}/60 min`,
    penalites: `${x.pen ?? 0} · ${n1(x.pen82)}/82`, chaos: `${pcS(x.chaos)}`,
    badass: `${x.padv > 0 ? "+" : ""}${n1(x.padv || 0)} lb`,
    recu: `${n1(x.recu60)}/60 min`, blocs: `${n1(x.blocs60)}/60 min` };
  const nom = { combats: L("Combats", "Fights"), frappes: L("Mises en échec", "Hits"), penalites: L("Pénalités qui font mal", "Painful penalties"),
    chaos: "Chaos", badass: "Badassness", recu: L("Mises en échec encaissées", "Hits taken"), blocs: L("Tirs bloqués", "Blocked shots") };
  // Les morceaux qui ont un classement officiel (combats, mises en échec, pénalités, chaos, badassness) : le même rang que
  // la liste In House quand on la trie par ce morceau ; les autres (encaissées, tirs bloqués) : calculés ici
  const nEnf = Object.keys(ENF.joueurs).length;
  const pRg = (k) => x.rk?.[k] ? rgC(x.rk[k], nEnf) : moi[k];
  const autresM = (k) => { const a = autres(k); return a ? a.map(([sa, v]) => [sa, sa === sc ? pRg(k) : v]) : null; };
  const barre = (k) => dnaBarre(nom[k], val[k], pRg(k), autresM(k));
  const g = rgC(x.rg, nEnf);   // le même que dans la liste In House
  const posN = x.pos === "D" ? L("défenseur", "defenseman") : L("attaquant", "forward");
  const top = g == null ? "" : g >= 50 ? L(`Plus physique que ${g} % des patineurs`, `More physical than ${g}% of skaters`) : L(`Moins physique que ${100 - g} % des patineurs`, `Less physical than ${100 - g}% of skaters`);
  const ch = [L("Combats", "Fights"), L("Mises en échec", "Hits"), L("Pénalités", "Penalties"), L("Mêlées", "Scrums")]
    .map((n, k) => `<div><small>${n}</small><b>${x.ch?.[k]?.[0] ?? "–"}</b><small>${L("attendu", "expected")} ${x.ch?.[k]?.[1] != null ? Math.round(x.ch[k][1]) : "–"}</small></div>`).join("");
  p.innerHTML = `<section class="fen-s"><h3>PB Intimidation <em>${L("saison", "season")} ${dnaSai(sc)} · ${x.pj} ${L("PJ", "GP")} · ${n1(x.toi)} ${L("min par match", "min per game")}</em></h3>
      ${chiffresHTML()}<div class="dna-big"><b style="color:${dnaCoul(g)}">${cent(g)}</b><span><strong>PB Intimidation</strong>${top}<br>${L("Rang centile : 100 = le patineur le plus physique, la ligne blanche = la médiane.", "Percentile rank: 100 = the most physical skater, the white line = the median.")}</span></div>
      ${ses.length > 1 ? `<div class="dna-dots" style="margin:-2px 0 8px">${ses.map(sa => `<span>${dnaSai(sa)} <b style="color:${dnaCoul(sa === sc ? g : RG[sa][String(id)]?.score)}">${cent(sa === sc ? g : RG[sa][String(id)]?.score)}</b></span>`).join("")}</div>` : ""}
      <div class="dna-g">${L("Ce qu'il donne", "What he dishes out")}</div>${barre("combats")}${barre("frappes")}${barre("penalites")}
      <div class="dna-g">${L("L'effet sur la glace", "His effect on the ice")}</div>${barre("chaos")}${barre("badass")}
      <div class="dna-g">${L("Ce qu'il encaisse", "What he takes")}</div>${barre("recu")}${barre("blocs")}
      <p class="aide">${L("Badassness : le poids de ses adversaires dans ses combats, contre le sien. Chaos : ce qui se passe quand il est sur la glace (les deux équipes) contre quand il est au banc.",
        "Badassness: the weight of his fight opponents against his own. Chaos: what happens while he's on the ice (both teams) against when he's on the bench.")}</p></section>
    <section class="fen-s"><h3>${L("Le chaos", "The chaos")} <em>${L("avec lui / attendu", "with him / expected")}</em></h3>
      <div class="dna-ctx">${ch}</div>
      <p class="aide">${L(`Effet peur (à titre d'info, pas dans le score) : ${pcS(x.peur)}. PB Intimidation % n° ${x.rg} (${posN}). Tous les patineurs dans PB Intimidation % (In House Stats).`,
        `Fear effect (for info, not in the score): ${pcS(x.peur)}. PB Intimidation % #${x.rg} (${posN}). Every skater in PB Intimidation % (In House Stats).`)}</p></section>`;
}
function enfCarte(id){
  const x = ENF?.joueurs?.[id]; if (!x) return;
  const un = ENF.joueurs[ENF.ordres.score[0]];
  const sg2 = (v) => v == null ? "–" : (v >= 0 ? "+" : "−") + n1(Math.abs(v));
  const pl = (v) => v < 0 ? L(" (on frappe moins)", " (less hitting)") : v > 0 ? L(" (on frappe plus)", " (more hitting)") : "";
  const mg = x.mg ? L(`<b>Mêmes gars.</b> À 5 contre 5, les adversaires qu'il a affrontés l'ont frappé (lui ou ses coéquipiers sur la glace avec lui) ${x.mg[0]} fois. Au rythme où ces mêmes joueurs frappent quand il n'est pas là, ce serait ${n1(x.mg[1])} : ${pcS(x.mg[2])}${pl(x.mg[2])}.`,
    `<b>Same guys.</b> At 5-on-5, the opponents he faced hit him (or his teammates on the ice with him) ${x.mg[0]} times. At the rate those same players hit when he's not out there, it would be ${n1(x.mg[1])}: ${pcS(x.mg[2])}${pl(x.mg[2])}.`)
    : L("<b>Mêmes gars.</b> Pas encore assez de matchs pour le mesurer.", "<b>Same guys.</b> Not enough games yet to measure it.");
  const as = x.as ? L(`<b>Avec ou sans lui.</b> En ${x.as[0]} matchs avec lui et ${x.as[1]} sans lui, ajusté à l'adversaire de chaque soir, son équipe se fait frapper ${pcS(x.as[2])} quand il joue${pl(x.as[2])}.`,
    `<b>With or without him.</b> Over ${x.as[0]} games with him and ${x.as[1]} without, adjusted for each night's opponent, his team gets hit ${pcS(x.as[2])} when he plays${pl(x.as[2])}.`)
    : L("<b>Avec ou sans lui.</b> Il n'a pas manqué assez de matchs pour comparer (5 minimum).", "<b>With or without him.</b> He hasn't missed enough games to compare (5 minimum).");
  const W = ENF.poids || {}, Z = x.z || {}, pc0 = (v) => Math.round((v || 0) * 100) + (EN ? "%" : " %");
  const rangs = [
    [L("Combats", "Fights"), `${x.comb} · ${n1(x.comb82)}/82`, "combats"],
    [L("Mises en échec", "Hits"), `${n1(x.fr60)}/60`, "frappes"],
    [L("Pén. qui font mal", "Painful pen."), `${x.pen ?? 0} · ${n1(x.pen82)}/82`, "penalites"],
    ["Chaos", pcS(x.chaos), "chaos"],
    ["Badassness", `${x.padv > 0 ? "+" : ""}${n1(x.padv || 0)} lb`, "badass"]]
    .map(([n, v, k]) => `<tr><td>${n}${W[k] != null ? ` <small>${pc0(W[k])}</small>` : ""}</td><td>${v}</td><td class="wi-w">${pcIdx(x.r?.[k])}${x.rk?.[k] ? ` <small>(${rangFr(x.rk[k])})</small>` : ""}</td></tr>`).join("");
  const pos = x.pos === "D" ? L("Défenseur", "Defenseman") : L("Attaquant", "Forward");
  const m = fenCible("enf", id); if (!m) return;          // la fenêtre joueur (sinon : le popup du robot des posts)
  m.innerHTML = `<div class="wi-carte" role="dialog" aria-modal="true" aria-label="${x.n}" data-pid="${x.id ?? id}" data-ms="${saisonCour()}:${String(x.eq || eqPrincipale(x) || "").split(",").pop()}" style="${eqV(eqPrincipale(x))}">
    <header><div class="wi-hd">${wiRond(x)}<div><b>${nomP(x.n, "j")}</b><span>PB Intimidation % ${L("n° ", "#")}${x.rg} · ${pos}</span><span>${x.pj} ${L("matchs", "games")} · ${n1(x.toi)} ${L("min par match", "min per game")}</span>${wiEqs(x)}</div></div><button type="button" class="wi-x" aria-label="${L("Fermer", "Close")}">×</button></header>
    <div class="sal-rap">
      <p><b>${"PB Intimidation % : ".replace(" :", EN ? ":" : " :")}${x.pc != null ? pbTxt(x.pc) : pcIdx(x.pct)}.</b> ${x.pc != null
        ? L(`Son score (${n1(x.score)}) en % PuckProb : 0 % = le patineur moyen de la ligue, 100 % = le niveau des 3 meilleurs (le n° 1 peut dépasser).`, `His score (${n1(x.score)}) in PuckProb %: 0% = the league's average skater, 100% = the level of the top 3 (No. 1 can go over).`)
        : L(`Une cote sur 100 : son score (${n1(x.score)}) divisé par celui du n° 1 (${n1(un?.score)}). 100 % = le n° 1, 0 % = le patineur moyen de la ligue.`, `A rating out of 100: his score (${n1(x.score)}) divided by the #1's (${n1(un?.score)}). 100% = the #1, 0% = the league's average skater.`)}</p>
      <div class="wi-tbl"><table class="wi-car"><thead><tr><th>${L("Morceau (poids)", "Part (weight)")}</th><th>${L("Lui", "Him")}</th><th>${L("Cote", "Rating")}</th></tr></thead><tbody>${rangs}</tbody></table></div>
      <p>${L("Cote : sur 100 dans chaque catégorie, le n° 1 de la catégorie à 100 %, le patineur moyen à 0 %. Entre parenthèses : son rang dans la ligue.", "Rating: out of 100 in each category, the category's #1 at 100%, the average skater at 0%. In brackets: his league rank.")}</p>
      <p><b>Badassness.</b> ${x.recu60 == null ? L("En attente de la nouvelle récolte (prochain calcul complet).", "Waiting for the new harvest (next full calculation).") : L(
        `${x.nf ? `En ${x.nf} combat${x.nf > 1 ? "s" : ""}, ses adversaires pesaient en moyenne ${x.padv > 0 ? "+" : ""}${n1(x.padv)} lb par rapport à lui${x.poids ? ` (${x.poids} lb)` : ""}` : "Aucun combat contre un adversaire dont on connaît le poids"}. Il encaisse ${n1(x.recu60)} mises en échec et bloque ${n1(x.blocs60)} tirs par 60 minutes.`,
        `${x.nf ? `In ${x.nf} fight${x.nf > 1 ? "s" : ""}, his opponents weighed on average ${x.padv > 0 ? "+" : ""}${n1(x.padv)} lb compared with him${x.poids ? ` (${x.poids} lb)` : ""}` : "No fight against an opponent of known weight"}. He takes ${n1(x.recu60)} hits and blocks ${n1(x.blocs60)} shots per 60 minutes.`)}</p>
      <p><b>Chaos${L(" : ", ": ")}${pcS(x.chaos)}.</b> ${L("Quand il est sur la glace, toutes équipes confondues, contre ce qu'on attendrait au rythme de quand il est au banc :", "While he's on the ice, both teams, against what we'd expect at the pace of when he's on the bench:")}</p>
      <div class="wi-tbl"><table class="wi-car"><thead><tr><th></th><th>${L("Avec lui", "With him")}</th><th>${L("Attendu", "Expected")}</th></tr></thead><tbody>${
        [L("Combats", "Fights"), L("Mises en échec", "Hits"), L("Pénalités", "Penalties"), L("Mêlées", "Scrums")].map((n, k) => `<tr><td>${n}</td><td>${x.ch?.[k]?.[0] ?? "–"}</td><td class="wi-w">${x.ch?.[k]?.[1] != null ? n1(x.ch[k][1]) : "–"}</td></tr>`).join("")}</tbody></table></div>
      <p>${L("Mêlée : des pénalités aux deux équipes au même moment (pas juste deux joueurs qui jettent les gants).", "Scrum: penalties to both teams at the same moment (not just two players dropping the gloves).")}</p>
      <p><b>${L("Effet peur (à titre d'info, pas dans le score) : ", "Fear effect (for info, not in the score): ")}${pcS(x.peur)}.</b> ${L(
        `Mesuré : ${pcS(x.peur_m)} (la moyenne des deux mesures ci-dessous). Tiré vers 0 selon la taille de l'échantillon : ${pcS(x.peur_c)}. Puis compté à ${Math.round((x.resp || 0) * 100)} % selon sa réputation physique (combats, mises en échec, pénalités qui font mal) : le respect se mérite.`,
        `Measured: ${pcS(x.peur_m)} (the average of the two measures below). Pulled toward 0 by sample size: ${pcS(x.peur_c)}. Then counted at ${Math.round((x.resp || 0) * 100)}% based on his physical reputation (fights, hits, painful penalties): respect is earned.`)}</p>
      <p>${mg}</p><p>${as}</p>
    </div></div>`;
  ptCarte(m, x, x.pc != null ? `${x.pc}${EN ? "%" : " %"}` : String(Math.round((x.pct || 0) * 100)), "PBIR · PB Intimidation %", `PB Intimidation % ${L("n° ", "#")}${x.rg} · ${x.pj} ${L("matchs", "games")}${ptTxt(pbAv(x))}`, x.ph?.length > 1 ? x.ph : undefined);
  m.hidden = false;
}
document.addEventListener("click", (e) => {
  const j = e.target.closest?.(".enf-j"); if (j){ enfCarte(j.dataset.id); return; }
  const c = e.target.closest?.("#f-enf .chip");
  if (c){ S.enf = c.dataset.v; document.querySelectorAll("#f-enf .chip").forEach(b => b.setAttribute("aria-pressed", b === c)); enforcers(); }
});

// ---- Projections de fin de saison (src/projections.py) -------------------------------------------------------
// Son rythme de cette saison MÉLANGÉ avec ses deux saisons d'avant (25 matchs fantômes), x les matchs qu'il devrait
// encore jouer. Un départ en feu ne fait plus 130 points ; plus la saison avance, plus c'est sa saison qui parle.
let PRJ = null, PRJ_ch = false;
const PRJ_MODES = { pts: ["Points", "Points"], b: ["Buts", "Goals"], a: ["Passes", "Assists"], pm: ["+/-", "+/-"], pim: ["Minutes de pénalité", "Penalty minutes"],
                    // Les gardiens (demande de Mitch, 11 nov. 2026) : victoires, arrêts, moyenne
                    v: ["Gardiens : victoires", "Goalies: wins"], sv: ["Gardiens : % d'arrêts", "Goalies: save %"], mba: ["Gardiens : moyenne", "Goalies: GAA"] };
const PRJ_G = new Set(["v", "sv", "mba"]);
const PIM = () => L("PUN", "PIM");
async function projections(){
  const el = $("#prj");
  if (await saiNon("prj", el)) return;
  if (!PRJ){
    if (PRJ_ch) return;
    PRJ_ch = true;
    el.innerHTML = `<div class="card"><div class="vide">${L("Chargement…", "Loading…")}</div></div>`;
    await saiAttendre(); const sai0 = S.sai || "";
    try { const d_ = await (await fetch(urlSai("projections.json") + "?v=" + (D?.date || Date.now()))).json(); if ((S.sai || "") !== sai0) return; PRJ = d_; if (!PRJ.joueurs) throw 0; }
    catch (e) { PRJ = null; PRJ_ch = false; el.innerHTML = `<div class="card"><div class="vide">${L("Les projections arrivent au prochain calcul.", "Projections arrive with the next update.")}</div></div>`; return; }
  }
  if (!$("#f-prj").innerHTML) $("#f-prj").innerHTML = Object.entries(PRJ_MODES).filter(([k]) => PRJ_G.has(k) ? PRJ.gardiens?.length : PRJ.ordres?.[k]).map(([k, n]) => `<button class="chip big" data-v="${k}" aria-pressed="${k === (S.prj || "pts")}">${L(...n)}</button>`).join("");
  const mode = S.prj || "pts", q = nrm($("#prj-q").value), feq = S.fe_prj || "";
  $("#fe-prj").innerHTML = filtreEqHTML("fe_prj", [...new Set(Object.values(PRJ.joueurs).map(x => x.eq))].filter(Boolean).sort()); xgMaj("prj");
  if (PRJ_G.has(mode) && PRJ.gardiens?.length) return projectionsG(el, mode, q, feq);
  const tousP = Object.values(PRJ.joueurs).filter(x => (q.length < 2 || nrm(x.n).includes(q)) && (!feq || x.eq === feq) && xgOk("prj", x)).sort((a, b) => a.rg[mode] - b.rg[mode]);
  clReg("prj", tousP, mode);
  const ids = tousP.slice(0, 100).map(x => x.id);
  const tete = `<div class="cp-tete">${titrePB("PB Season Projections", L("Projections de fin de saison", "End-of-season projections"))}<p>${L(
    "Où chaque joueur va finir la saison, en buts, passes, points et minutes de pénalité. Un départ en feu ne fait presque jamais une saison de 130 points : la chance finit par se calmer. Alors on mélange son rythme de cette saison avec ce qu'il a fait les deux saisons d'avant. En octobre, son passé pèse plus ; plus la saison avance, plus c'est sa saison à lui qui parle. On tient aussi compte des matchs qu'il lui reste et de ceux qu'il manque d'habitude. Touche un joueur pour son graphique de la saison.",
    "Where each player will finish the season, in goals, assists, points and penalty minutes. A hot start almost never turns into a 130-point season: luck eventually cools off. So we blend his pace this season with what he did the previous two seasons. In October his past weighs more; the further the season goes, the more his own season speaks. We also account for the games he has left and the ones he usually misses. Tap a player for his season chart.")}</p></div>${lireHTML(L("ce qu'il devrait avoir à la fin de la saison.", "what he should have at the end of the season."))}`;
  Object.assign(COTE, { n: Object.keys(PRJ.joueurs).length, inv: false });
  const lignes = ids.map(id => prjLigne(PRJ.joueurs[id], mode)).join("") || `<div class="card"><div class="vide">${L("Aucun joueur trouvé.", "No player found.")}</div></div>`;
  const eqP = Object.entries(parEq(Object.values(PRJ.joueurs), x => x.eq, x => x.proj?.[mode])).map(([t, a]) => ({ t, v: topSom(a, 12), txt: Math.round(topSom(a, 12)) }));
  el.innerHTML = saiBandeau("prj") + tete + eqClassementHTML(eqP, L(`${L(...PRJ_MODES[mode]).toLowerCase()} projetés, ses 12 meilleurs`, `projected ${L(...PRJ_MODES[mode]).toLowerCase()}, its top 12`)) + lignes + `<p class="aide">${L("Source : feuilles de match de la ligue. Mis à jour le", "Source: league game sheets. Updated")} ${PRJ.maj}.</p>`;
  ptListeTab("p-prj");
}
// Les gardiens : victoires, arrêts et moyenne de fin de saison (src/projections.py, gardiens())
function projectionsG(el, mode, q, feq){
  const inv = mode !== "v";               // le % d'arrêts et la moyenne : pas de total par équipe
  const tousG = PRJ.gardiens.filter(x => x.rg?.[mode] && (q.length < 2 || nrm(x.n).includes(q)) && (!feq || x.eq === feq) && xgOk("prj", x, true)).sort((a, b) => a.rg[mode] - b.rg[mode]);
  clReg("prj", tousG, "g:" + mode);
  const liste = tousG.slice(0, 60);
  const n = PRJ.gardiens.filter(x => x.rg?.[mode]).length;
  Object.assign(COTE, { n, inv: false });
  const val = (x) => mode === "mba" ? bpg2(x.proj.mba) : mode === "sv" ? sv3(x.proj.sv) : x.proj[mode].toLocaleString(LANG);
  const tete = `<div class="cp-tete">${titrePB("PB Season Projections", L("Projections des gardiens", "Goalie projections"))}<p>${L(
    "Où chaque gardien va finir la saison : ses victoires, son % d'arrêts et sa moyenne de buts accordés. On part de ses départs de cette saison. Pour ceux qui restent : les matchs de son équipe, fois sa part des départs, à son % de victoires et à son % d'arrêts. Chacun est mélangé avec ses deux saisons d'avant : quelques bons matchs en octobre ne font pas un Vézina. Le % d'arrêts et la moyenne : au moins 20 départs projetés pour être classé.",
    "Where each goalie will finish the season: his wins, his save % and his goals-against average. We start from his starts this season. For the rest: his team's games, times his share of the starts, at his win % and save %. Each one is blended with his previous two seasons: a few good games in October don't make a Vezina. Save % and GAA: at least 20 projected starts to be ranked.")}</p></div>${lireHTML(L("ce qu'il devrait avoir à la fin de la saison.", "what he should have at the end of the season."))}`;
  const lignes = liste.map(x => `<div class="wi-l wi-r" data-c="${x.eq}" style="${eqV(x.eq)}"><span class="rg">${x.rg[mode]}</span><span class="wi-rond" style="${eqV(x.eq)}">${plaqueIn(x.no, x.n, "G")}</span>
    <span class="nm">${nomP(x.n, "g")}<small>${x.eq} · ${L("environ", "about")} ${x.proj.dep} ${L("départs", "starts")} (${Math.round(x.part * 100)}${L(" % de ceux de son équipe", "% of his team's")})</small><span class="wi-st">${L("en ce moment : ", "now: ")}${x.c.v} ${L("V", "W")} · ${bpg2(x.c.mba)} ${L("moy.", "GAA")} · ${sv3(x.c.sv)} ${L("en", "in")} ${x.c.dep} ${L("départs", "starts")}</span></span>
    <span class="v">${coteHTML(x.rg[mode], n, false)}${val(x)}${AB({ v: L("V", "W"), sv: L("% arr.", "SV%"), mba: L("moy.", "GAA") }[mode])}<small>${mode === "sv" ? `${x.proj.v} ${L("V", "W")} · ${bpg2(x.proj.mba)} ${L("moy. projetées", "projected GAA")}` : `${L("% arrêts projeté", "projected save %")} ${sv3(x.proj.sv)}`}</small></span></div>`).join("")
    || `<div class="card"><div class="vide">${L("Aucun gardien trouvé.", "No goalie found.")}</div></div>`;
  const eqP = Object.entries(parEq(PRJ.gardiens, x => x.eq, x => mode === "v" ? x.proj?.v : null)).map(([t, a]) => ({ t, v: topSom(a, 3), txt: Math.round(topSom(a, 3)).toLocaleString(LANG) }));
  el.innerHTML = saiBandeau("prj") + tete + (inv ? "" : eqClassementHTML(eqP, L(`${L(...PRJ_MODES[mode]).replace(/^[^:]+: ?/, "").toLowerCase()} projetés, ses gardiens`, `projected ${L(...PRJ_MODES[mode]).replace(/^[^:]+: ?/, "").toLowerCase()}, its goalies`)))
    + lignes + `<p class="aide">${L("Source : feuilles de match de la ligue (le gardien partant de chaque match). Mis à jour le", "Source: league game sheets (each game's starting goalie). Updated")} ${PRJ.maj}.</p>`;
  ptListeTab("p-prj");
}
function prjLigne(x, mode){
  if (!x) return "";
  const pos = x.pos === "D" ? L("Déf.", "D") : L("Avant", "F"), c = x.c;
  const st = `${c.b} ${L("B", "G")} · ${c.a} A · ${c.pts} PTS${c.pm != null ? ` · ${pmW(c.pm)}` : ""} · ${c.pim} ${PIM()} ${L("en", "in")} ${x.pj} ${L("matchs", "games")}`;
  return `<button class="wi-l wi-r prj-j" data-id="${x.id}" data-c="${eqPrincipale(x)}" style="${eqV(eqPrincipale(x))}"><span class="rg">${x.rg[mode]}${mvtHTML(x.dr?.[mode])}</span>${wiRond(x)}
    <span class="nm">${nomP(x.n, "j")}<small>${x.eq} · ${pos} · ${L("encore", "about")} ${x.mj} ${L("matchs", "games left")}</small>${wiEqs(x)}<span class="wi-st">${st}</span></span>
    <span class="v">${coteHTML(x.rg[mode], Object.keys(PRJ.joueurs).length, false)}${mode === "pm" ? pmW(x.proj[mode]) : x.proj[mode]}${AB({ pts: "pts", b: L("buts", "goals"), a: L("passes", "assists"), pm: "+/-", pim: "PIM" }[mode])}${ecartHTML(x.dp?.[mode], (v) => v)}<small>${L(...PRJ_MODES[mode]).toLowerCase()} · ${L("rythme pur", "pure pace")} ${Math.round(x.rythme[mode])}</small>${spark((x.h || []).map(j => j?.[{ b: 0, a: 1, pts: 2, pim: 3 }[mode]]), false, null, (v) => Math.round(v), x.hm)}</span></button>`;
}
// Graphique de la saison : après chaque match, la réalité (ce qu'il a) et la projection telle qu'on l'aurait faite
// ce soir-là (même recette : rythme mélangé avec son passé, matchs qui restent x sa présence). x = ses matchs, y = la stat.
function prjSerie(x, k){
  const pr = { b: x.pr?.[0] || 0, a: x.pr?.[1] || 0, pim: x.pr?.[2] || 0 }, K = x.kp || 0, M = PRJ.matchs || 82;
  pr.pts = pr.b + pr.a;
  let c = { b: 0, a: 0, pim: 0 };
  return (x.g || []).map((g, i) => {
    c = { b: c.b + g[0], a: c.a + g[1], pim: c.pim + g[2] };
    const cum = k === "pts" ? c.b + c.a : c[k], n = i + 1, tg = g[3];
    const KP = PRJ.kpres || 20, pres = Math.min(1, (n + KP * (x.pp ?? 0.9)) / (tg + KP)) * (PRJ.fpres ?? 1), reste = Math.max(0, M - tg);
    return [cum, cum + (cum + K * pr[k]) / (n + K) * reste * pres];
  });
}
function prjGraph(x, k){
  const S2 = prjSerie(x, k);
  if (S2.length < 2) return `<p class="aide">${L("Le graphique arrive après quelques matchs.", "The chart shows up after a few games.")}</p>`;
  const W = 320, H = 170, g0 = 34, d0 = 8, h0 = 10, b0 = 24;
  const ymax = Math.max(...S2.map(p => Math.max(p[0], p[1])), 1) * 1.08, n = S2.length;
  // Les matchs manqués (Mitch, 27 nov. 2026, maquette approuvée) : x.gm (src/absences.py), un nombre de plus que ses
  // matchs : gm[i] = manqués juste avant son (i+1)e match, le dernier = manqués depuis son dernier match. L'axe suit
  // alors les matchs de son équipe : chaque absence prend sa place (bande rouge pâle, point rouge sous l'axe) et les
  // deux traits la traversent en pointillé rouge.
  const gm = Array.isArray(x.gm) && x.gm.length === n + 1 ? x.gm.map(v => Math.max(0, +v || 0)) : null;
  const pos = [];
  S2.forEach((_, i) => pos.push(i ? pos[i - 1] + 1 + (gm ? gm[i] : 0) : (gm ? gm[0] : 0)));
  const finM = gm ? gm[n] : 0, tot = pos[n - 1] + finM, nm = gm ? gm.reduce((a, v) => a + v, 0) : 0;
  const XP = (q) => g0 + (tot ? q / tot : 0) * (W - g0 - d0), X = (i) => XP(pos[i]), Y = (v) => h0 + (1 - v / ymax) * (H - h0 - b0);
  const u = tot ? (W - g0 - d0) / tot : 0;
  const ligne = (j) => S2.map((p, i) => `${i && !(gm && gm[i]) ? "L" : "M"}${X(i).toFixed(1)},${Y(p[j]).toFixed(1)}`).join("");
  const ab = (j) => S2.map((p, i) => i && gm && gm[i] ? `M${X(i - 1).toFixed(1)},${Y(S2[i - 1][j]).toFixed(1)}L${X(i).toFixed(1)},${Y(p[j]).toFixed(1)}` : "").join("")
    + (finM ? `M${X(n - 1).toFixed(1)},${Y(S2[n - 1][j]).toFixed(1)}H${(W - d0).toFixed(1)}` : "");
  const trous = [];                                          // [première case manquée, dernière] sur l'axe
  if (gm){
    if (gm[0]) trous.push([0, gm[0] - 1]);
    for (let i = 1; i < n; i++) if (gm[i]) trous.push([pos[i] - gm[i], pos[i] - 1]);
    if (finM) trous.push([pos[n - 1] + 1, tot]);
  }
  const bandes = trous.map(([a_, b_]) => { const x1 = Math.max(g0, XP(a_) - u / 2), x2 = Math.min(W - d0, XP(b_) + u / 2);
    return `<rect x="${x1.toFixed(1)}" y="${h0}" width="${(x2 - x1).toFixed(1)}" height="${H - h0 - b0}" fill="#E5484D" fill-opacity=".16"/>`; }).join("");
  const points = trous.flatMap(([a_, b_]) => Array.from({ length: b_ - a_ + 1 }, (_, k_) => `<circle cx="${XP(a_ + k_).toFixed(1)}" cy="${H - b0 + 5}" r="${u < 5 ? 1.4 : 2}" fill="#E5484D"/>`)).join("");
  const c = coul(eqPrincipale(x)), fin = S2[n - 1];
  const ticks = [0, ymax / 2 / 1.08, ymax / 1.08].map(v => Math.round(v));
  return `<svg viewBox="0 0 ${W} ${H}" class="prj-svg" role="img" aria-label="${L("Réalité et projection après chaque match", "Reality and projection after each game")}">
    ${bandes}
    ${ticks.map(v => `<line x1="${g0}" x2="${W - d0}" y1="${Y(v)}" y2="${Y(v)}" stroke="currentColor" stroke-opacity=".12"/><text x="${g0 - 5}" y="${Y(v) + 3.5}" text-anchor="end" font-size="10" fill="currentColor" opacity=".6">${v}</text>`).join("")}
    ${points}
    <text x="${g0}" y="${H - 6}" font-size="10" fill="currentColor" opacity=".6">${gm ? L("match 1 de son équipe", "his team's game 1") : `${L("match", "game")} 1`}</text>
    <text x="${W - d0}" y="${H - 6}" text-anchor="end" font-size="10" fill="currentColor" opacity=".6">${L("match", "game")} ${gm ? tot + 1 : n}</text>
    <path d="${ligne(1)}" fill="none" stroke="${c}" stroke-width="2.6" stroke-linejoin="round"/>
    <path d="${ligne(0)}" fill="none" stroke="currentColor" stroke-width="2" stroke-dasharray="4 3" stroke-linejoin="round"/>
    ${gm && nm ? `<path d="${ab(1)}" fill="none" stroke="#E5484D" stroke-width="2.6" stroke-dasharray="4 3"/><path d="${ab(0)}" fill="none" stroke="#E5484D" stroke-width="2" stroke-dasharray="4 3"/>` : ""}
    <circle cx="${X(n - 1)}" cy="${Y(fin[1])}" r="3.5" fill="${c}"/><text x="${X(n - 1) - 6}" y="${Y(fin[1]) - 7}" text-anchor="end" font-size="11" font-weight="800" fill="${c}">${Math.round(fin[1])}</text>
  </svg>
  <p class="prj-leg"><span style="--c:${c}"></span>${L("Projection de fin de saison, après chaque match", "End-of-season projection, after each game")}<br><span class="pt"></span>${L("Réalité : ce qu'il avait après chaque match", "Reality: what he had after each game")}${nm ? `<br><span class="mq"></span>${L(`Matchs manqués : ${nm}${finM ? ` (absent depuis ${finM} match${finM > 1 ? "s" : ""})` : ""}`, `Missed games: ${nm}${finM ? ` (out the last ${finM})` : ""}`)}` : ""}</p>`;
}
// L'onglet Projection de la fiche, refait comme les autres onglets PB (Mitch, 3 déc. 2026 : « PB Projections peut être
// refait en même temps dans les profils, ça serait tight ») : le gros rang centile en haut, la courbe depuis son 1er
// match (réalité et projection), les 4 cases, le tableau stat par stat, puis le pourquoi en mots.
function prjDna(id, p){
  const x = PRJ?.joueurs?.[id];
  if (!x){ p.innerHTML = `<section class="fen-s"><p class="aide">${L("Pas de projection pour lui cette saison.", "No projection for him this season.")}</p></section>`; return; }
  const n = Object.keys(PRJ.joueurs).length, k = ["pts", "b", "a", "pim"].includes(S.prj) ? S.prj : "pts";
  const lib = { pts: "Points", b: L("Buts", "Goals"), a: L("Passes", "Assists"), pim: PIM() };
  const sgn = (v) => v ? ` <small>(${v > 0 ? "+" : "−"}${Math.abs(v)} ${L("depuis hier", "since yesterday")})</small>` : "";
  const rangs = ["pts", "b", "a", "pim"].map(c => `<tr><td>${lib[c]}</td><td>${x.c[c]}</td><td>${n1(x.rythme[c])}</td><td>${x.passe ? n1(x.passe[c]) : "–"}</td><td class="wi-w">${x.proj[c]}${ecartHTML(x.dp?.[c], (v) => v)} <small>(${rangFr(x.rg[c])})</small></td></tr>`).join("");
  const passe = x.src === "passe" ? L(`Ses deux saisons d'avant : ${x.passe.pj} matchs (la plus récente compte plus).`, `His previous two seasons: ${x.passe.pj} games (the most recent counts more).`)
    : x.src === "poste" ? L("Pas assez de matchs avant cette saison : il est comparé aux joueurs de son poste qui jouent autant que lui.", "Not enough games before this season: he's compared with players at his position with similar ice time.")
    : L("Aucun point de comparaison : c'est son rythme seul.", "No comparison point: it's his pace alone.");
  p.innerHTML = `<section class="fen-s">${dnaHaut("PB Season Projections", `${L("n°", "#")} ${x.rg?.pts ?? "–"} ${L("sur", "of")} ${n} ${L("joueurs", "players")}`, rgC(x.rg?.pts, n), "PB Season Projections",
      `${L("Projeté", "Projected")} : <b>${x.proj.pts} pts</b> · ${x.proj.b} ${L("B", "G")} · ${x.proj.a} A${sgn(x.dp?.pts)}`,
      L("Rang centile de ses points projetés : 100 = le plus haut de la ligue.", "Percentile of his projected points: 100 = the league's highest."))}
    <div class="dna-g">${L("Sa projection après chaque match, depuis son 1er match", "His projection after each game, since his first game")}</div>
    <div class="row prj-gk">${["pts", "b", "a", "pim"].map(c => `<button class="chip" data-gk="${c}" data-id="${x.id ?? id}" aria-pressed="${c === k}">${lib[c]}</button>`).join("")}</div>
    <div class="prj-g">${prjGraph(x, k)}</div>
    ${dnaCases([[L("Aujourd'hui", "Today"), `${x.c.pts} pts`, `${x.c.b} ${L("B", "G")} · ${x.c.a} A · ${x.pj} ${L("PJ", "GP")}`], [L("Rythme /82", "Pace /82"), `${n1(x.rythme.pts)} pts`, L("sa saison seule", "his season alone")],
      [L("Passé /82", "Past /82"), x.passe ? `${n1(x.passe.pts)} pts` : "–", L("ses 2 saisons d'avant", "his 2 prior seasons")], [L("Projeté", "Projected"), `${x.proj.pts} pts`, rangFr(x.rg.pts)]])}
    <div class="dna-g">${L("Stat par stat", "Stat by stat")}</div>
    <div class="wi-tbl"><table class="wi-car"><thead><tr><th></th><th>${L("Ajd", "Now")}</th><th>${L("Rythme /82", "Pace /82")}</th><th>${L("Passé /82", "Past /82")}</th><th>${L("Projeté", "Proj.")}</th></tr></thead><tbody>${rangs}</tbody></table></div>
    <p class="aide"><b>${L("Le mélange.", "The blend.")}</b> ${L(`Sa saison compte pour ${Math.round(x.w * 100)} %, son passé pour ${100 - Math.round(x.w * 100)} %.`, `His season counts for ${Math.round(x.w * 100)}%, his past for ${100 - Math.round(x.w * 100)}%.`)} ${passe}
      <b>${L("Les matchs qui restent.", "Games left.")}</b> ${L(`${x.restants} à son équipe ; il devrait en jouer environ ${x.mj}.`, `${x.restants} for his team; he should play about ${x.mj} of them.`)}</p>
    <p class="aide">${L("Toute la ligue dans PB Season Projections.", "The whole league in PB Season Projections.")}</p></section>`;
}
function prjCarte(id){
  const x = PRJ?.joueurs?.[id]; if (!x) return;
  const pos = x.pos === "D" ? L("Défenseur", "Defenseman") : L("Attaquant", "Forward");
  const lib = { b: L("Buts", "Goals"), a: L("Passes", "Assists"), pts: "Points", pim: PIM() };
  const rangs = ["pts", "b", "a", "pim"].map(k => `<tr><td>${lib[k]}</td><td>${x.c[k]}</td><td>${n1(x.rythme[k])}</td><td>${x.passe ? n1(x.passe[k]) : "–"}</td><td class="wi-w">${x.proj[k]}${ecartHTML(x.dp?.[k], (v) => v)} <small>(${rangFr(x.rg[k])})</small></td></tr>`).join("");
  const passe = x.src === "passe" ? L(`Ses deux saisons d'avant : ${x.passe.pj} matchs (la plus récente compte plus).`, `His previous two seasons: ${x.passe.pj} games (the most recent counts more).`)
    : x.src === "poste" ? L("Pas assez de matchs avant cette saison : il est comparé à la moyenne des joueurs de son poste qui jouent autant que lui.", "Not enough games before this season: he's compared with the average player at his position with similar ice time.")
    : L("Aucun point de comparaison : c'est son rythme seul.", "No comparison point: it's his pace alone.");
  const m = fenCible("prj", id); if (!m) return;          // la fenêtre joueur (sinon : le popup du robot des posts)
  m.innerHTML = `<div class="wi-carte" role="dialog" aria-modal="true" aria-label="${x.n}" data-pid="${x.id ?? id}" data-ms="${saisonCour()}:${String(x.eq || eqPrincipale(x) || "").split(",").pop()}" style="${eqV(eqPrincipale(x))}">
    <header><div class="wi-hd">${wiRond(x)}<div><b>${nomP(x.n, x.g ? "g" : "j")}</b><span>${L("Projection", "Projection")} · ${pos}</span><span>${x.pj} ${L("matchs", "games")} · ${n1(x.toi)} ${L("min par match", "min per game")}</span>${wiEqs(x)}</div></div><button type="button" class="wi-x" aria-label="${L("Fermer", "Close")}">×</button></header>
    <div class="sal-rap">
      <div class="row prj-gk">${Object.entries(PRJ_MODES).map(([k, n]) => `<button class="chip" data-gk="${k}" data-id="${x.id}" aria-pressed="${k === (S.prj || "pts")}">${k === "pim" ? PIM() : L(...n)}</button>`).join("")}</div>
      <div class="prj-g">${prjGraph(x, S.prj || "pts")}</div>
      <div class="wi-tbl"><table class="wi-car"><thead><tr><th></th><th>${L("Ajd", "Now")}</th><th>${L("Rythme /82", "Pace /82")}</th><th>${L("Passé /82", "Past /82")}</th><th>${L("Projeté", "Proj.")}</th></tr></thead><tbody>${rangs}</tbody></table></div>
      <p><b>${L("Le mélange.", "The blend.")}</b> ${L(`Sa saison compte pour ${Math.round(x.w * 100)} %, son passé pour ${100 - Math.round(x.w * 100)} %.`, `His season counts for ${Math.round(x.w * 100)}%, his past for ${100 - Math.round(x.w * 100)}%.`)} ${passe}</p>
      <p><b>${L("Les matchs qui restent.", "Games left.")}</b> ${L(`${x.restants} à son équipe ; il devrait en jouer environ ${x.mj} (sa présence cette saison, tirée vers ${Math.round((x.pp ?? 0.9) * 100)} %, sa présence passée).`, `${x.restants} for his team; he should play about ${x.mj} of them (this season's attendance, pulled toward ${Math.round((x.pp ?? 0.9) * 100)}%, his past attendance).`)}</p>
      <p>${L("« Rythme /82 » : sa saison actuelle étirée sur 82 matchs, sans rien mélanger. « Passé /82 » : ses deux saisons d'avant, sur 82 matchs.", "\"Pace /82\": his current season stretched over 82 games, unblended. \"Past /82\": his previous two seasons, over 82 games.")}</p>
    </div></div>`;
  ptCarte(m, x, `${x.proj.pts} pts`, "PBSP · PB Season Projections", `${x.proj.b} ${L("buts", "goals")} · ${x.proj.a} ${L("passes", "assists")} · ${x.c.pts} ${L("pts à date", "pts so far")}`);
  m.hidden = false;
}
document.addEventListener("click", (e) => {
  const j = e.target.closest?.(".prj-j"); if (j){ prjCarte(j.dataset.id); return; }
  const gk = e.target.closest?.(".prj-gk .chip");
  if (gk){ document.querySelectorAll(".prj-gk .chip").forEach(b => b.setAttribute("aria-pressed", b === gk)); $(".prj-g").innerHTML = prjGraph(PRJ.joueurs[gk.dataset.id], gk.dataset.gk); return; }
  const c = e.target.closest?.("#f-prj .chip");
  if (c){ S.prj = c.dataset.v; document.querySelectorAll("#f-prj .chip").forEach(b => b.setAttribute("aria-pressed", b === c)); projections(); }
});

// ---- Duos et trios (src/duos.py) : les coéquipiers qui produisent plus ENSEMBLE que séparés, à 5 contre 5 ---------
let DUO = null, DUO_ch = false;
const DUO_TRIS = { ch: ["Chimie", "Chemistry"], pe: ["Dominent", "Dominate"], min: ["Le plus ensemble", "Most together"], gf: ["Buts ensemble", "Goals together"] };
const duoBase = () => DUO?.base === "xg" ? "PBxG" : L("tirs cadrés", "shots on goal");
const pts1 = (v) => (v > 0 ? "+" : v < 0 ? "−" : "") + Math.abs(v).toFixed(1).replace(".", EN ? "." : ",");
const pc0 = (v) => v == null ? "–" : Math.round(v * 100) + (EN ? "%" : " %");
const duoNoms = (x) => x.j.map(j => j[1].split(" ").slice(-1)[0]).join(" + ");
const duoPlaques = (x) => `<span class="duo-pl">${x.j.map(j => `<span class="wi-rond" style="${eqV(x.eq)}">${plaqueIn(j[2], j[1], j[3])}</span>`).join("")}</span>`;
// Paires de D : les duos où les deux sont des défenseurs, reclassés entre eux (rang par chimie, sans ▲▼ :
// les écarts d'hier sont calculés sur le classement de tous les duos)
const estPaireD = (x) => x.j.length === 2 && x.j.every(j => j[3] === "D");
function duoListe(mode){
  if (mode !== "paires") return DUO?.[mode] || [];
  return (DUO?.duos || []).filter(estPaireD).sort((a, b) => b.ch - a.ch).map((x, i) => ({ ...x, rg: i + 1, dr: null }));
}
async function duos(){
  const el = $("#duo");
  if (await saiNon("duo", el)) return;
  if (!DUO){
    if (DUO_ch) return;
    DUO_ch = true;
    el.innerHTML = `<div class="card"><div class="vide">${L("Chargement…", "Loading…")}</div></div>`;
    await saiAttendre(); const sai0 = S.sai || "";
    try { const d_ = await (await fetch(urlSai("duos.json") + "?v=" + (D?.date || Date.now()))).json(); if ((S.sai || "") !== sai0) return; DUO = d_; if (!DUO.duos) throw 0; }
    catch (e) { DUO = null; DUO_ch = false; el.innerHTML = `<div class="card"><div class="vide">${L("Les duos arrivent au prochain calcul.", "Duos arrive with the next update.")}</div></div>`; return; }
  }
  const mode = S.duo || "duos", tri = S.duotri || "ch", q = nrm($("#duo-q").value), feq = S.fe_duo || "";
  $("#f-duo").innerHTML = [["duos", L("Duos", "Duos")], ["paires", L("Paires de D", "D pairs")], ["trios", L("Trios", "Lines")],
    ["u5", L("Trios complets", "Full units")], ["pp", L("Avantage num.", "Power play")], ["u44", "4 c. 4"], ["ot", L("Prolongation", "Overtime")]].map(([k, n]) => `<button class="chip big" data-v="${k}" aria-pressed="${k === mode}">${n}</button>`).join("");
  $("#f-duo-tri").innerHTML = `<span class="lbl">${L("Trier", "Sort")}</span>` + Object.entries(DUO_TRIS).map(([k, n]) => `<button class="chip" data-tri="${k}" aria-pressed="${k === tri}">${L(...n)}</button>`).join("");
  if (UNITES[mode]) return duosUnites(el, mode, tri, q, feq);
  const L0 = duoListe(mode);
  $("#fe-duo").innerHTML = filtreEqHTML("fe_duo", [...new Set(L0.map(x => x.eq))].filter(Boolean).sort());
  const cleTri = { ch: (x) => -x.ch, pe: (x) => -x.pe, min: (x) => -x.min, gf: (x) => -x.gf }[tri];
  const tousD = L0.filter(x => (!feq || x.eq === feq) && (q.length < 2 || x.j.some(j => nrm(j[1]).includes(q)))).sort((a, b) => cleTri(a) - cleTri(b));
  clReg("duo", tousD, mode);
  const liste = tousD.slice(0, 100);
  const tete = `<div class="cp-tete">${titrePB("PB Chemistry %", mode === "trios" ? L("Les trios", "The lines") : mode === "paires" ? L("Les paires de défenseurs", "The defense pairs") : L("Les duos", "The duos"))}<p>${L(
    `Les coéquipiers qui sont meilleurs ENSEMBLE que chacun de leur bord, à 5 contre 5. Quand ils sont sur la glace en même temps, qui a la rondelle et les bonnes chances, eux ou l'adversaire ? On compare avec ce qui se passe quand chacun joue sans l'autre. Si ensemble ils contrôlent le jeu beaucoup plus que séparés, c'est de la chimie. +8 = ensemble, ils ont 8 points de % de plus du jeu de leur bord. Un duo qui a peu joué ensemble est gardé près de 0 tant qu'on n'en sait pas assez. Touche un ${mode === "trios" ? "trio" : "duo"} pour le détail.`,
    `Teammates who are better TOGETHER than each on their own, at 5-on-5. When they're on the ice at the same time, who has the puck and the good chances, them or the opponent? We compare with what happens when each one plays without the other. If together they control the play much more than apart, that's chemistry. +8 = together, they have 8 more percentage points of the play on their side. A duo that hasn't played much together is kept near 0 until we know enough. Tap a ${mode === "trios" ? "line" : "duo"} for the details.`)}</p></div>${lireHTML(L("la chimie : combien ils sont meilleurs ensemble que séparés.", "chemistry: how much better they are together than apart."))}`;
  Object.assign(COTE, { n: L0.length, inv: false });
  const lignes = liste.map((x, i) => duoLigne(x, tri === "ch" ? x.rg : i + 1)).join("")
    || `<div class="card"><div class="vide">${L0.length ? L("Aucun duo trouvé.", "No duo found.") : L("Les duos se remplissent avec la récolte des matchs (version 8) : quelques calculs.", "Duos fill up as games are harvested (version 8): a few updates.")}</div></div>`;
  const eqD = Object.entries(parEq(L0, x => x.eq, x => tri === "pe" ? (x.pcs?.dom ?? null) : (x.pc ?? x.ch))).map(([t, a]) => ({ t, v: topMoy(a, 3), txt: pbTxt(topMoy(a, 3)) }));
  el.innerHTML = saiBandeau("duo") + tete + eqClassementHTML(eqD, L("la chimie de ses 3 meilleurs", "chemistry of its top 3")) + lignes + `<p class="aide">${L("Source : jeu-par-jeu et présences de la ligue,", "Source: league play-by-play and shifts,")} ${DUO.matchs} ${L("matchs. Mis à jour le", "games. Updated")} ${DUO.maj}.</p>`;
  ptListeTab("p-duo");
}
// ---- GCR : Goalie Confidence Rating (src/gcr.py) : les gardiens en qui on a le plus confiance -------------------
// 45 % il arrête plus que prévu (GSAx), 35 % l'équipe joue en confiance devant lui (les MÊMES patineurs accordent moins
// de chances devant lui que devant l'autre gardien), 20 % la confiance du coach (sa part du temps devant le filet).
let GCR = null, GCR_p = null;
const chargerGcr = () => GCR_p || (GCR_p = fetch("gcr.json?v=" + (D?.date || Date.now())).then(r => r.ok ? r.json() : null).then(g => { GCR = g; ROLES_G = {};
  for (const l of Object.values(g?.roles || {})) for (const [, n, r] of l) if (n && n !== "?") ROLES_G[nrm(n)] = r;
  return g; }).catch(() => null));
const sgn = (v, d = 2) => v == null ? "–" : (v > 0 ? "+" : v < 0 ? "−" : "") + Math.abs(v).toFixed(d).replace(".", EN ? "." : ",");
const n2g = (v) => v == null ? "–" : v.toFixed(2).replace(".", EN ? "." : ",");
const GCR_TRIS = { gcr: ["PBGC", "PBGC"], gsax: ["Arrête plus que prévu", "Saves above expected"], conf: ["Confiance devant lui", "Confidence in front"], coach: ["Confiance du coach", "Coach's trust"] };
function gcrVal(x, tri){
  if (tri === "gsax") return [sgn(x.gsax, 1), L("buts sauvés de plus que prévu", "goals saved above expected")];
  if (tri === "conf") return [x.conf == null ? "–" : sgn(x.conf), L("PBxG/60 de moins devant lui", "fewer PBxG/60 in front of him")];
  if (tri === "coach") return [pc0(x.coach), L("du temps de son équipe", "of his team's time")];
  return x.pc != null ? [x.gcr, "PB Goalie Confidence %"] : [x.gcr, L("50 = gardien moyen", "50 = average goalie")];
}
// Le classement des équipes dans chaque section Stats (demande de Mitch, 8 nov. 2026) : un tableau repliable en haut
// de la liste. rows = [{ t, v (pour trier), txt (affiché) }], le plus haut d'abord.
function eqClassementHTML(rows, quoi){
  rows = rows.filter(r => r.t && r.v != null && isFinite(r.v)).sort((a, b) => b.v - a.v);
  if (rows.length < 8) return "";
  const lig = rows.map((r, i) => `<tr><td>${i + 1}</td><td><img class="lgp" src="${LOGO(r.t)}" alt="">${nomEq(r.t)}</td><td>${coteHTML(i + 1, rows.length, false)}<b>${r.txt}</b></td></tr>`).join("");
  return `<details class="card eq-cls"><summary>${L("Le classement des équipes", "The team ranking")} · ${quoi}</summary><div class="tbl"><table class="serre"><tbody>${lig}</tbody></table></div></details>`;
}
const parEq = (L0, eq, val, poids) => { const m = {}; for (const x of L0){ const t = eq(x), v = val(x), w = poids ? poids(x) : 1; if (!t || v == null || !w) continue; (m[t] = m[t] || []).push([v, w]); } return m; };
const moyP = (a) => a.reduce((s, [v, w]) => s + v * w, 0) / (a.reduce((s, [, w]) => s + w, 0) || 1);
const topMoy = (a, n) => { const t = a.map(([v]) => v).sort((x, y) => y - x).slice(0, n); return t.reduce((s, v) => s + v, 0) / (t.length || 1); };
const topSom = (a, n) => a.map(([v]) => v).sort((x, y) => y - x).slice(0, n).reduce((s, v) => s + v, 0);
// ---- Rumeurs (src/rumeurs.py) : les posts Threads populaires sur les rumeurs de la LNH -----------------------------
let RUM = null, RUM_p = null;
const chargerRum = () => RUM_p || (RUM_p = fetch("rumeurs.json?v=" + (D?.date || Date.now())).then(r => r.ok ? r.json() : null).then(g => (RUM = g)).catch(() => null));
const ilYa = (q) => { const m = Math.max(0, (Date.now() - new Date(q).getTime()) / 6e4); return m < 60 ? L(`il y a ${Math.round(m)} min`, `${Math.round(m)} min ago`) : m < 1440 ? L(`il y a ${Math.round(m / 60)} h`, `${Math.round(m / 60)} h ago`) : L(`il y a ${Math.round(m / 1440)} j`, `${Math.round(m / 1440)} d ago`); };
// Le club choisi dans « Mon équipe » (même clé que nav.js et club.js ; « - » = aucun)
const favLireApp = () => { try { const v = localStorage.getItem("pp_club"); return v && v !== "-" ? v : ""; } catch (e) { return ""; } };
const echapper = (t) => String(t || "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
// Partager une nouvelle (Mitch, 15 nov. 2026 : « un bouton share sur les news : ça envoie la pic du rectangle de la
// news, pis la caption c'est le titre en gras avec le TL;DR » ; « mets le lien de la page, mais sans la grosse bille
// à la Sportsnet : juste un lien cliquable dans la caption avec ma pic »). L'image : la carte de la nouvelle redessinée
// en 1080 de large (canvas, comme les autres images à partager). La caption : le titre en gras (lettres grasses
// Unicode : Facebook et Instagram n'ont pas de gras), le résumé, puis le lien de la page des nouvelles. Avec une photo
// dans le post, Facebook ne fait pas d'aperçu du lien : il reste un lien cliquable dans le texte. Facebook ignore souvent
// le texte d'un partage : la caption est aussi copiée, prête à coller.
let RUM_L = [];
const GRAS = (t) => String(t || "").normalize("NFD").replace(/[A-Za-z0-9]/g, c => {
  const k = c.charCodeAt(0);
  return String.fromCodePoint(k >= 97 ? 0x1D5EE + k - 97 : k >= 65 ? 0x1D5D4 + k - 65 : 0x1D7EC + k - 48);
}).normalize("NFC");
function rumLignes(g, txt, maxW){
  const out = []; let l = "";
  for (const m of String(txt || "").split(/\s+/)){
    const t = l ? l + " " + m : m;
    if (g.measureText(t).width > maxW && l){ out.push(l); l = m; } else l = t;
  }
  if (l) out.push(l);
  return out;
}
async function rumImage(p){
  const W = 1080, X = 50, CW = W - 100, PAD = 54, TW = CW - 2 * PAD - 14;
  try { await Promise.all(["700 58px Barlow", "500 40px Barlow", "600 30px Barlow", "italic 800 62px 'Barlow Condensed'"].map(f => document.fonts.load(f))); } catch (e) { /* police de secours */ }
  const m = document.createElement("canvas").getContext("2d");
  m.font = "700 58px Barlow"; const lt = rumLignes(m, p.txt, TW);
  m.font = "500 40px Barlow"; const ld = p.desc ? rumLignes(m, p.desc, TW).slice(0, 6) : [];
  const eqs = (p.eqs || []).slice(0, 6);
  const hCarte = PAD + 44 + 30 + lt.length * 68 + (ld.length ? 22 + ld.length * 54 : 0) + (eqs.length ? 34 + 72 : 0) + PAD;
  const H = 60 + hCarte + 150;
  const c = document.createElement("canvas"); c.width = W; c.height = H;
  const g = c.getContext("2d");
  g.fillStyle = "#0A2342"; g.fillRect(0, 0, W, H);
  const ce = coul((p.eqs || [])[0]) || "#6B7C8C";
  g.fillStyle = "#F2F5FA"; ptRond(g, X, 60, CW, hCarte, 22); g.fill();
  g.save(); ptRond(g, X, 60, CW, hCarte, 22); g.clip(); g.fillStyle = ce; g.fillRect(X, 60, 14, hCarte); g.restore();
  let y = 60 + PAD + 34;
  const x0 = X + PAD + 14;
  g.textAlign = "left"; g.fillStyle = "#C98F00"; g.font = "700 34px Barlow";
  const src = String(p.src || "").toUpperCase(); g.fillText(src, x0, y);
  if (p.auteur && p.auteur !== p.src){ const w_ = g.measureText(src).width; g.fillStyle = "#4A5D78"; g.font = "700 32px Barlow"; ptFit(g, " · " + p.auteur, TW - w_ - 230, "700 {t}px Barlow", 32, 20); g.fillText(" · " + p.auteur, x0 + w_, y); }
  g.textAlign = "right"; g.fillStyle = "#4A5D78"; g.font = "600 30px Barlow";
  g.fillText([p.quand ? ilYa(p.quand) : "", p.langue ? p.langue.toUpperCase() : ""].filter(Boolean).join(" · "), X + CW - PAD, y);
  g.textAlign = "left"; y += 30;
  g.fillStyle = "#0A2342"; g.font = "700 58px Barlow";
  for (const l of lt){ y += 68; g.fillText(l, x0, y - 14); }
  if (ld.length){ y += 22; g.fillStyle = "#4A5D78"; g.font = "500 40px Barlow"; for (const l of ld){ y += 54; g.fillText(l, x0, y - 12); } }
  if (eqs.length){
    y += 34;
    const imgs = await Promise.all(eqs.map(t => new Promise(ok => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => ok(null); im.src = pastille(t); })));
    imgs.forEach((im, k) => { if (im) g.drawImage(im, x0 + k * 86, y, 72, 72); });
  }
  // Le pied : l'adresse du site
  g.fillStyle = ce; g.fillRect(0, H - 110, W, 6);
  g.textAlign = "left"; g.fillStyle = "#fff"; g.font = "italic 800 62px 'Barlow Condensed'"; g.fillText("puckprob.ca", 56, H - 34);
  g.textAlign = "right"; g.fillStyle = "#AFC3D9"; g.font = "600 30px Barlow"; g.fillText(L("Nouvelles de la ligue", "League news"), W - 56, H - 44);
  return new Promise(ok => c.toBlob(ok, "image/png"));
}
async function rumPartager(i){
  const p = RUM_L[i]; if (!p) return;
  const url = EN ? "https://puckprob.ca/tonight/#news" : "https://puckprob.ca/fr/ce-soir/#nouvelles";
  const texte = `${GRAS(p.txt)}${p.desc ? "\n\n" + p.desc : ""}\n\n${url}`;
  // La caption copiée tout de suite (dans le toucher : sinon le téléphone la refuse)
  let copie = false;
  try { await navigator.clipboard.writeText(texte); copie = true; } catch (e) {}
  const att = document.createElement("div"); att.className = "pt-attente"; att.textContent = L("Image en préparation…", "Preparing the image…");
  document.body.appendChild(att);
  try {
    const bl = await rumImage(p);
    const f = new File([bl], "puckprob-news.png", { type: "image/png" });
    if (navigator.canShare?.({ files: [f] })){
      try { await navigator.share({ files: [f], text: texte, title: "PuckProb" }); }
      catch (e) {
        if (e.name === "NotAllowedError"){ att.textContent = L("Image prête : touche Partager encore", "Image ready: tap Share again"); await new Promise(r => setTimeout(r, 2200)); return; }
        if (e.name !== "AbortError") throw e;
      }
    } else {
      const a = document.createElement("a"); a.href = URL.createObjectURL(f); a.download = f.name;
      document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 8000);
    }
    if (copie){ att.textContent = L("Caption copiée : colle-la sous ta photo", "Caption copied: paste it under your photo"); await new Promise(r => setTimeout(r, 1800)); }
  } finally { att.remove(); }
}
async function rumOnglet(){
  const el = $("#rum");
  if (!RUM){ el.innerHTML = `<div class="card"><div class="vide">${L("Chargement…", "Loading…")}</div></div>`; await chargerRum(); }
  const tete = `<div class="cp-tete"><h2>${L("Nouvelles", "News")}</h2><p>${L(
    `Les échanges, les rumeurs, les signatures, les rappels et les ballottages des ${RUM?.jours || 7} derniers jours, tirés des sites de nouvelles de hockey, du plus récent au plus vieux (ton club en premier si tu l'as choisi). Une rumeur reste une rumeur : PuckProb ne confirme rien. Touche un article pour le lire au complet sur le site qui l'a publié.`,
    `Trades, rumors, signings, call-ups and waivers from the last ${RUM?.jours || 7} days, pulled from hockey news sites, newest first (your team first if you picked one). A rumor is still a rumor: PuckProb doesn't confirm anything. Tap an article to read it in full on the site that published it.`)}</p></div>`;
  if (!RUM?.posts?.length){
    el.innerHTML = tete + `<div class="card"><div class="vide">${RUM?.etat === "vide"
      ? L("Rien de neuf cette semaine.", "Nothing new this week.")
      : L("Les nouvelles arrivent au prochain calcul.", "The news arrives with the next update.")}</div></div>`;
    return;
  }
  const feq = S.fe_rum || "";
  $("#fe-rum").innerHTML = filtreEqHTML("fe_rum", [...new Set(RUM.posts.flatMap(p => p.eqs || []))].sort());
  // Ton club (Mon équipe) d'abord, puis le plus récent
  const fav = favLireApp();
  const L0 = RUM.posts.filter(p => !feq || (p.eqs || []).includes(feq)).map((p, i) => [p, i])
    .sort((a, b) => ((b[0].eqs || []).includes(fav) - (a[0].eqs || []).includes(fav)) || a[1] - b[1]).map(x => x[0]);
  RUM_L = L0;
  const cartes = L0.map((p, i_) => `<a class="card rum" href="${echapper(p.lien)}" target="_blank" rel="noopener nofollow" data-c="${(p.eqs || [])[0] || ""}" style="${(p.eqs || [])[0] ? eqV(p.eqs[0]) : ""}">
      <div class="rum-h"><b>${fav && (p.eqs || []).includes(fav) ? "★ " : ""}${echapper(p.src)}${p.auteur && p.auteur !== p.src ? ` <span>· ${echapper(p.auteur)}</span>` : ""}</b><small>${p.quand ? ilYa(p.quand) : ""}${p.langue ? ` · ${p.langue.toUpperCase()}` : ""}${p.nouveau ? ` · <span class="wi-cours">${L("NOUVEAU", "NEW")}</span>` : ""}</small></div>
      ${rumTldr(p)}<div class="rum-eq">${(p.eqs || []).map(t => `<img class="lgp" src="${LOGO(t)}" alt="${t}" title="${nomEq(t)}">`).join("")}<button type="button" class="rum-sh" onclick="event.preventDefault();event.stopPropagation();rumPartager(${i_})">${L("Partager", "Share")}</button><span>${L("Lire l'article", "Read the article")} →</span></div></a>`).join("")
    || `<div class="card"><div class="vide">${L("Rien pour cette équipe cette semaine.", "Nothing for this team this week.")}</div></div>`;
  const srcs = (RUM.sources || []).filter(x => x[1]).map(x => x[0]).join(", ");
  el.innerHTML = tete + cartes + `<p class="aide">${L("Sources", "Sources")} : ${srcs || "–"}. ${L("Mis à jour le", "Updated")} ${dateCourte(RUM.maj)}.</p>`;
}

// ---- PB Heat Index (Mitch, 20 nov. 2026 : « un défenseur avec des missions défensives qui fait bien la job...
// pogne des affaires qui sont pas visibles normalement » + « le top 100 de la ligue dans Stats ») : src/forme.py ->
// docs/forme.json. Trois volets (attaque, défense à 5 c. 5 sur la glace, utilisation), ses 10 derniers contre sa
// saison, pesés selon son rôle. Un portrait, pas une prédiction (vérifié : une série chaude ne dit rien des suivants).
let FORME = null, FORME_p = null;
const chargerForme = () => FORME_p || (FORME_p = fetch(urlSai("forme.json") + "?v=" + (D?.date || Date.now())).then(r => r.ok ? r.json() : null).then(d => (FORME = d)).catch(() => null));
// La courbe PBHI : un point par match joué, depuis qu'il a son indice (12e match) ; la valeur d'avant ; signée
const spkHI = (v) => { const r = Math.round(v * 10) / 10; return (r > 0 ? "+" : r < 0 ? "−" : "") + n1(Math.abs(r)); };
// PB Heat % (Mitch, 20 nov.) : la même règle que les autres stats PB, 0 % = égal à lui-même, 100 % = le top 3
const formeSpark = (x) => x?.ph?.length > 1 ? spark(x.ph, false, L("Match par match, depuis son 12e match de la saison", "Game by game, since his 12th game of the season"), spkPc, x.pm) : "";
const formeAv = (x) => pbAv(x);
let FORME_RG = null, FORME_RGm = null;
function formeCent(id){
  if (!FORME?.joueurs) return null;
  if (FORME_RGm !== FORME){ FORME_RGm = FORME; FORME_RG = {};
    Object.entries(FORME.joueurs).filter(([, f]) => f.idx != null).sort((a, b) => b[1].idx - a[1].idx).forEach(([i], k) => FORME_RG[i] = k + 1); }
  return rgC(FORME_RG[String(id)], Object.keys(FORME_RG).length);
}
const formePc = (x) => x?.pc != null ? pbN(x.pc) : spkHI(x.idx);
const FORME_ROLE = { A: ["Avant", "Forward"], DO: ["Défenseur offensif", "Offensive D"], DD: ["Défenseur défensif", "Defensive D"], G: ["Gardien", "Goalie"] };
// Une barre « contre sa saison » : le centre = sa moyenne, à droite = mieux, à gauche = moins bien
const formeBarre = (lib, z) => { const v = Math.max(-2, Math.min(2, z || 0)), g = v < 0;
  return `<div class="fo-b"><span>${lib}</span><div class="fo-t"><i style="${g ? `right:50%;width:${-v * 25}%` : `left:50%;width:${v * 25}%`};background:${g ? "#7FB0EE" : "#F2A33A"}"></i></div></div>`; };
function formeBloc(f){
  if (!f) return "";
  const N = FEN_SERIE[f.niv], l = EN ? 1 : 0, pc = (x) => x == null ? "–" : `${x}${EN ? "%" : "\u00a0%"}`;
  const pos = Math.max(0.03, Math.min(0.97, (f.idx + 2) / 4));
  // L'invisible : la part des chances accordées sur la glace (5 c. 5) contre celle qu'on attend pour son rôle (ses
  // départs en zone défensive, ses adversaires, son équipe) ; négatif = mieux que l'attendu
  const r0 = f.res?.[0], r1 = f.res?.[1];
  const ecart = (r) => r == null ? "–" : r <= 0 ? L(`${n1(-r)} points de mieux`, `${n1(-r)} points better`) : L(`${n1(r)} points de pire`, `${n1(r)} points worse`);
  const invis = f.xga?.[0] == null || f.att?.[0] == null ? "" : L(
    `À 5 contre 5, quand il est sur la glace, l'équipe accorde <b>${pc(f.xga[0])}</b> des chances (PBxG). Pour ses départs en zone défensive (${pc(f.dz[0])}), ses adversaires et son équipe, on s'attendrait à ${pc(f.att[0])} : <b>${ecart(r0)}</b> que l'attendu à ses 10 derniers (${ecart(r1)} cette saison). ${f.pk?.[0] >= 5 ? `En désavantage numérique, il est sur la glace pour ${pc(f.pk[0])} des tirs adverses.` : "Il joue pas en désavantage numérique."}`,
    `At 5-on-5, while he's on the ice, the team gives up <b>${pc(f.xga[0])}</b> of the chances (PBxG). For his defensive-zone starts (${pc(f.dz[0])}), his opponents and his team, you'd expect ${pc(f.att[0])}: <b>${ecart(r0)}</b> than expected over his last 10 (${ecart(r1)} this season). ${f.pk?.[0] >= 5 ? `On the penalty kill, he's on the ice for ${pc(f.pk[0])} of the shots against.` : "He doesn't kill penalties."}`);
  return `<div class="fen-serie"><div class="fs-v"><b style="color:${N[3]}">${L(N[1], N[2])}</b><span>PBHI ${f.pc != null ? spkPc(f.pc) : spkHI(f.idx)}${f.rg ? ` · ${L("n° ", "#")}${f.rg}` : ""}${formeAv(f)} · ${L(...FORME_ROLE[f.role])}</span></div>
    <div class="fen-therm"><i style="left:${(pos * 100).toFixed(0)}%"></i></div>
    <div class="fs-b"><small>${L("Très froid", "Ice cold")}</small><small>${L("Sa saison", "His season")}</small><small>${L("En feu", "On fire")}</small></div>
    ${formeSpark(f)}
    <div class="fo-v">${formeBarre(L("Attaque", "Offense"), f.v.att)}${formeBarre(L("Défense", "Defense"), f.v.def)}${formeBarre(L("Utilisation", "Usage"), f.v.use)}</div>
    <div class="fo-n">${L(`${n1(f.pts[0])} pt/match (${n1(f.pts[1])} cette saison) · ${n1(f.sog[0])} tirs (${n1(f.sog[1])}) · ${n1(f.toi[0])} min (${n1(f.toi[1])})`,
                          `${n1(f.pts[0])} pts/game (${n1(f.pts[1])} this season) · ${n1(f.sog[0])} shots (${n1(f.sog[1])}) · ${n1(f.toi[0])} min (${n1(f.toi[1])})`)}</div>
    ${invis ? `<div class="fo-i"><small>${L("L'invisible", "The hidden part")}</small>${invis}</div>` : ""}</div>`;
}
async function formeOnglet(){
  const el = $("#forme");
  if (await saiNon("forme", el)) return;
  if (!FORME){ el.innerHTML = `<div class="card"><div class="vide">${L("Chargement…", "Loading…")}</div></div>`; await chargerForme(); }
  const tete = `<div class="cp-tete">${titrePB("PB Heat %", (S.forme_s || "chaud") === "froid" ? L("Top 100 : les plus cold", "Top 100: the coldest") : L("Top 100 : les plus hot", "Top 100: the hottest"))}<p>${L(
    "Qui est le plus en forme par rapport à lui-même : ses 10 derniers matchs contre sa saison, en attaque, en défense (ce qui se passe à 5 contre 5 quand il est sur la glace, ajusté pour ses départs en zone défensive et ses adversaires) et dans son utilisation. Bref : qui est hot, qui est cold présentement. PB Heat % : 0 % = égal à lui-même, 100 % = aussi hot que les 3 plus hot de la ligue (le n° 1 peut dépasser), négatif = cold.",
    "Who's hottest compared to himself: his last 10 games against his season, on offense, on defense (what happens at 5-on-5 while he's on the ice, adjusted for his defensive-zone starts and his opponents) and in his usage. In short: who's hot and who's cold right now. PB Heat %: 0% = his usual self, 100% = as hot as the league's 3 hottest (No. 1 can go over), negative = cold.")}</p></div>`;
  if (!FORME?.joueurs){ el.innerHTML = tete + `<div class="card"><div class="vide">${L("Arrive au prochain calcul.", "Coming with the next update.")}</div></div>`; return; }
  const sens = S.forme_s || "chaud", pos = S.forme_pos || "";
  $("#f-forme").innerHTML = [["chaud", "Les plus chauds", "Hottest"], ["froid", "Les plus froids", "Coldest"]].map(([k, f_, e_]) => `<button class="chip big" data-forme="${k}" aria-pressed="${sens === k}">${L(f_, e_)}</button>`).join("");
  // (les gardiens : Mitch, 4 déc. 2026 : « PB Heat pour les goalies aussi »)
  $("#f-forme-pos").innerHTML = [["", "Tous", "All"], ["F", "Avants", "Forwards"], ["D", "Défenseurs", "Defensemen"], ["G", "Gardiens", "Goalies"]].map(([k, f_, e_]) => `<button class="chip" data-formep="${k}" aria-pressed="${pos === k}">${L(f_, e_)}</button>`).join("");
  const feq = S.fe_forme || "", role = S.forme_role || "", q = nrm($("#forme-q")?.value || "");
  $("#forme-q").placeholder = L("Chercher un joueur", "Search a player"); xgMaj("forme");
  $("#fe-forme").innerHTML = filtreEqHTML("fe_forme", [...new Set(Object.values(FORME.joueurs).map(x => x.eq))].sort());
  // Le rôle (Mitch, 21 nov. : « séparable dans le filtre comme les autres stats », position ET rôle) : les rôles de la
  // position choisie seulement
  const roles = [...new Set(Object.values(FORME.joueurs).filter(x => !pos || x.pos === pos).map(x => x.role))].filter(r => FORME_ROLE[r]);
  $("#f-forme-role").innerHTML = `<span class="lbl">${L("Rôle", "Role")}</span>` + [["", ["Tous", "All"]], ...roles.map(r => [r, FORME_ROLE[r]])].map(([k, n]) => `<button class="chip" data-former="${k}" aria-pressed="${role === k}">${L(...n)}</button>`).join("");
  const Jf = Object.entries(FORME.joueurs).map(([id, f]) => ({ id, ...f })).filter(x => (!pos || x.pos === pos) && (!feq || x.eq === feq) && (!role || x.role === role) && xgOk("forme", x, x.pos === "G")
    && (q.length < 2 || nrm(x.n).includes(q))).sort((a, b) => sens === "chaud" ? b.idx - a.idx : a.idx - b.idx);
  clReg("forme", Jf, sens + ":" + pos);
  const J = Jf.slice(0, 100);
  const no = (x) => (typeof fenPrj === "function" && fenPrj(x.id)?.no) || "";
  // Les places gagnées depuis le dernier soir : seulement sur le classement de toute la ligue (pas filtré)
  const glob = !pos && !feq && !role;
  const eqF = Object.entries(parEq(Object.values(FORME.joueurs), x => x.eq, x => x.pc)).map(([t, a]) => ({ t, v: topMoy(a, 3), txt: pbTxt(topMoy(a, 3)) }));
  el.innerHTML = tete + lireHTML(L("son PB Heat % : 0 % = un joueur dans sa forme habituelle, 100 % = le niveau des 3 plus chauds de la ligue.", "his PB Heat %: 0% = a player in his usual form, 100% = the level of the league's 3 hottest."))
    + eqClassementHTML(eqF, L("la moyenne de ses 3 plus chauds", "average of its 3 hottest")) + J.map((x, k) => { const N = FEN_SERIE[x.niv];
    return `<div class="wi-l wi-r fo-l" data-pid="${x.id}" style="${eqV(x.eq)}"><span class="rg">${k + 1}${glob ? mvtHTML(sens === "chaud" ? x.dr : -x.dr) : ""}</span><span class="wi-rond" style="${eqV(x.eq)}">${plaqueIn(no(x), x.n, x.pos)}</span>
      <span class="nm">${nomP(x.n, x.pos === "G" ? "g" : "j")}<small>${x.eq} · ${L(...FORME_ROLE[x.role])} · ${x.pos === "G" ? `${pct3(x.sv?.[0])} (${pct3(x.sv?.[1])})` : `${n1(x.pts[0])} pt/${L("match", "game")} (${n1(x.pts[1])})`}</small>
      <span class="fo-mini">${x.pos === "G" ? formeBarre(L("Arrêts", "Saves"), x.v.att) + formeBarre(L("% arr.", "Sv%"), x.v.def) + formeBarre(L("Util.", "Use"), x.v.use)
        : formeBarre(L("Att.", "Off."), x.v.att) + formeBarre(L("Déf.", "Def."), x.v.def) + formeBarre(L("Util.", "Use"), x.v.use)}</span></span>
      <span class="v">${centChip(formeCent(x.id), Object.keys(FORME.joueurs).length)}${formePc(x)}${AB("PBHI")}<small>${L(N[1], N[2])}${formeAv(x)}</small>${formeSpark(x)}</span></div>`; }).join("")
    + `<p class="aide">${L(`Au moins ${12} matchs joués (8 pour un gardien : ses arrêts contre la valeur des tirs, son % d'arrêts et sa part des départs). Ça évalue sa forme récente, ce qui vient de se passer, pas ce qui s'en vient. Mis à jour le`,
      `At least ${12} games played (8 for a goalie: his saves against what the shots were worth, his save % and his share of starts). It rates his recent form, what just happened, not what comes next. Updated`)} ${dateCourte(FORME.maj)}.</p>`;
}
document.addEventListener("click", (e) => {
  const c = e.target.closest?.("#p-forme [data-forme], #p-forme [data-formep], #p-forme [data-former]");
  if (c){ if (c.dataset.forme) S.forme_s = c.dataset.forme; else if (c.dataset.former != null) S.forme_role = c.dataset.former; else { S.forme_pos = c.dataset.formep; S.forme_role = ""; } formeOnglet(); return; }
  const r = e.target.closest?.("#forme .fo-l[data-pid]");
  if (r){ ouvrirJoueur(r.dataset.pid); }
});

// ---- PB Dev % (Mitch, 21 nov. 2026 : « une section dans Stats pour le développement des recrues, l'offense pis la
// défense séparées, les joueurs, les coachs et les équipes, tout dans les filtres, le graphique depuis le début de la
// saison ») : src/dev.py -> dev.json. Offense = points vs leur rang de repêchage ; Temps de glace = minutes vs leur rang
let DEV = null, DEV_p = null;
const chargerDev = () => DEV_p || (DEV_p = fetch(urlSai("dev.json") + "?v=" + (D?.date || Date.now())).then(r => r.ok ? r.json() : null).then(d => (DEV = d)).catch(() => null));
const DEV_T = { g: ["Global", "Overall"], o: ["Offense", "Offense"], d: ["Temps de glace", "Ice time"] };
const devRep = (x) => x.ra ? L(`repêché ${x.an}, ${x.ra}${x.ra === 1 ? "er" : "e"} au total`, `drafted ${x.an}, ${x.ra}${["th", "st", "nd", "rd"][(x.ra % 100 > 10 && x.ra % 100 < 14) ? 0 : (x.ra % 10 < 4 ? x.ra % 10 : 0)]} overall`) : L("jamais repêché", "undrafted");
const devAn = (x) => { const n = +DEV.saison.slice(0, 4) - +x.deb.slice(0, 4) + 1; return L(`${n}${n === 1 ? "re" : "e"} saison`, `${["", "1st", "2nd", "3rd"][n] || n + "th"} season`); };
const devSt = (x) => `${Math.round(x.pts)} pts (${Math.round(x.att)} ${L("attendus", "expected")}) · ${n1(x.toi)} min/${L("match", "game")} (${n1(x.toi_att)} ${L("attendues", "expected")})`;
const devSpark = (x, t) => x["h" + t]?.length > 1 ? spark(x["h" + t], false, L("Soir par soir depuis le début de la saison", "Night by night since the start of the season"), spkPc) : "";
async function devOnglet(){
  const el = $("#dev");
  if (await saiNon("dev", el)) return;
  if (!DEV){ el.innerHTML = `<div class="card"><div class="vide">${L("Chargement…", "Loading…")}</div></div>`; await chargerDev(); }
  if (!CO_EQ){ await chargerCoach(); CO_EQ = Object.fromEntries((CO?.par_saison?.[CO.saison]?.coachs || []).map(c => [c.id, c.eq])); }
  $("#dev-q").placeholder = L("Chercher un joueur, un coach, une équipe", "Search a player, a coach, a team");
  const v = S.dev_v || "j", t = S.dev_t || "g", pos = S.dev_pos || "", rep = S.dev_rep || "", deb = S.dev_deb || "", feq = S.fe_dev || "", q = nrm($("#dev-q").value);
  const chips = (id, cle, opts, cur) => { $(id).innerHTML = opts.map(([k, n]) => `<button class="chip" data-dv="${cle}" data-k="${k}" aria-pressed="${cur === k}">${L(...n)}</button>`).join(""); };
  chips("#f-dev-v", "dev_v", [["j", ["Joueurs", "Players"]], ["c", ["Coachs", "Coaches"]], ["e", ["Équipes", "Teams"]]], v);
  chips("#f-dev-t", "dev_t", Object.entries(DEV_T), t);
  if (v === "j"){
    chips("#f-dev-pos", "dev_pos", [["", ["Tous", "All"]], ["F", ["Avants", "Forwards"]], ["D", ["Défenseurs", "Defensemen"]]], pos);
    chips("#f-dev-rep", "dev_rep", [["", ["Tous", "All"]], ["r1", ["1re ronde", "1st round"]], ["r2", ["2e ronde", "2nd round"]], ["r3", ["3e ronde et +", "3rd round +"]], ["nd", ["Jamais repêchés", "Undrafted"]]], rep);
    chips("#f-dev-deb", "dev_deb", [["", ["Ses 5 premières saisons", "First 5 seasons"]], ["1", ["Recrues (1re saison)", "Rookies (1st season)"]], ["2", ["2 premières saisons", "First 2 seasons"]], ["3", ["3 premières saisons", "First 3 seasons"]]], deb);
  } else { $("#f-dev-pos").innerHTML = ""; $("#f-dev-rep").innerHTML = ""; $("#f-dev-deb").innerHTML = ""; }
  if (v === "j") xgMaj("dev"); else if ($("#xg-dev")) $("#xg-dev").innerHTML = "";
  const titre = { j: L("Les jeunes vs leur rang de repêchage", "Youngsters vs their draft slot"), c: L("Les coachs qui développent", "The coaches who develop"), e: L("Les équipes qui développent", "The teams that develop") }[v];
  const tete = `<div class="cp-tete">${titrePB("PB Dev %", titre)}<p>${L(
    `Chaque joueur dans ses ${DEV?.n_max || 5} premières saisons comparé à ce qu'on attend d'un joueur repêché au même rang, à la même position et à la même saison de carrière, sur deux volets : l'offense (ses points, ajustés à l'époque) et le temps de glace (la confiance que son coach lui donne, désavantage numérique et fins de match compris). Les coachs et les équipes : toutes les recrues qui ont commencé leur carrière chez eux depuis 2014-15. 0 % = exactement l'attendu de leur rang, 100 % = le niveau des 3 meilleurs.`,
    `Every player in his first ${DEV?.n_max || 5} seasons compared with what we expect from a player drafted at the same slot, same position and same career season, on two sides: offense (his points, era-adjusted) and ice time (the trust his coach gives him, penalty kill and late-game minutes included). Coaches and teams: every rookie who started his career with them since 2014-15. 0% = exactly what their draft slot predicts, 100% = the level of the top 3.`)}</p></div>`;
  if (!DEV?.j){ el.innerHTML = tete + `<div class="card"><div class="vide">${L("Arrive au prochain calcul.", "Coming with the next update.")}</div></div>`; return; }
  const src = DEV[v] || {};
  $("#fe-dev").innerHTML = filtreEqHTML("fe_dev", [...new Set(Object.entries(src).map(([k, x]) => v === "e" ? k : x.eq))].filter(Boolean).sort());
  const nDeb = (x) => +DEV.saison.slice(0, 4) - +x.deb.slice(0, 4) + 1;
  let L_ = Object.entries(src).map(([k, x]) => ({ k, ...x }));
  if (v === "j") L_ = L_.filter(x => (!pos || x.pos === pos) && (!rep || x.tr === rep) && (!deb || nDeb(x) <= +deb) && (!feq || x.eq === feq) && (q.length < 2 || nrm(x.n).includes(q)) && xgOk("dev", { ...x, id: x.k }));
  else if (v === "c") L_ = L_.filter(x => (!feq || CO_EQ?.[x.id] === feq) && (q.length < 2 || nrm(x.n).includes(q)));
  else L_ = L_.filter(x => (!feq || x.k === feq) && (q.length < 2 || nrm(`${x.k} ${NOMS_EQ[x.k] || ""}`).includes(q)));
  L_.sort((a, b) => b["p" + t] - a["p" + t]);
  clReg("dev", L_, v + ":" + t);
  const tot = Object.keys(src).length;
  const val = (x, r) => `<span class="v">${coteHTML(x["r" + t], tot, false)}${pbN(x["p" + t])}${AB("PBDV")}<small>PB Dev % · ${L(...DEV_T[t])}</small>${devSpark(x, t)}</span>`;
  const lignes = L_.slice(0, 100).map((x, i) => {
    const r = i + 1;
    if (v === "j"){ const no = (typeof fenPrj === "function" && fenPrj(x.k)?.no) || "";
      return `<div class="wi-l wi-r dv-l" data-pid="${x.k}" style="${eqV(x.eq)}"><span class="rg">${r}</span><span class="wi-rond" style="${eqV(x.eq)}">${plaqueIn(no, x.n, x.pos)}</span>
        <span class="nm">${nomP(x.n, "j")}<small>${x.eq} · ${devRep(x)} · ${devAn(x)}</small><span class="wi-st">${devSt(x)}</span></span>${val(x, r)}</div>`; }
    if (v === "c"){ const eq = CO_EQ?.[x.id] || "";
      return `<button class="wi-l wi-r co-c" data-id="${x.id}" style="${eqV(eq)}"><span class="rg">${r}</span><img class="lg" src="${LOGO(eq)}" alt="" loading="lazy">
        <span class="nm">${nomP(x.n, "c")}<small>${x.nr} ${L(x.nr > 1 ? "recrues depuis 2014-15" : "recrue depuis 2014-15", x.nr > 1 ? "rookies since 2014-15" : "rookie since 2014-15")} · ${x.pj} ${L("matchs", "games")}</small><span class="wi-st">${devSt(x)}</span></span>${val(x, r)}</button>`; }
    return `<button class="wi-l wi-r dv-e" data-eq="${x.k}" style="${eqV(x.k)}"><span class="rg">${r}</span><img class="lg" src="${LOGO(x.k)}" alt="" loading="lazy">
      <span class="nm">${nomP(NOMS_EQ[x.k] || x.k, "e")}<small>${x.nr} ${L("recrues depuis 2014-15", "rookies since 2014-15")} · ${x.pj} ${L("matchs", "games")}</small><span class="wi-st">${devSt(x)}</span></span>${val(x, r)}</button>`;
  }).join("") || `<div class="card"><div class="vide">${L("Personne pour ce filtre.", "No one for this filter.")}</div></div>`;
  el.innerHTML = tete + lireHTML(L("son PB Dev % : 0 % = exactement ce qu'on attend d'un joueur repêché à son rang, 100 % = le niveau des 3 meilleurs.", "his PB Dev %: 0% = exactly what we expect from a player drafted at his slot, 100% = the level of the top 3."), false, { fleches: false,
    qui: v === "c" ? ["un coach", "a coach"] : v === "e" ? ["une équipe", "a team"] : ["un joueur", "a player"] }) + lignes + `<p class="aide">${L("Ce qu'il accorde sur la glace (PBxG contre) n'est pas dans la note : on ne l'a que pour 2 saisons, trop peu pour un attendu par rang de repêchage. C'est ce qui s'est passé, pas une prédiction. Mis à jour le", "What he allows on the ice (PBxG against) isn't in the score: we only have it for 2 seasons, too few for an expectation by draft slot. This is what happened, not a prediction. Updated")} ${dateCourte(DEV.maj)}.</p>`;
  ptListeTab("p-dev");
}
// Le coach -> son équipe (pour le logo et le filtre d'équipe de la vue Coachs)
let CO_EQ = null;
document.addEventListener("click", (e) => {
  const c = e.target.closest?.("#p-dev [data-dv]");
  if (c){ S[c.dataset.dv] = c.dataset.k; if (c.dataset.dv === "dev_v"){ S.fe_dev = ""; } devOnglet(); return; }
  const r = e.target.closest?.("#dev .dv-l[data-pid]"); if (r){ ouvrirJoueur(r.dataset.pid); return; }
  const t = e.target.closest?.("#dev .dv-e[data-eq]"); if (t){ ouvrirEquipe(t.dataset.eq); }
});
document.addEventListener("input", (e) => { if (e.target.id === "dev-q") devOnglet(); if (e.target.id === "forme-q") formeOnglet(); if (e.target.id === "dna-q") dnaOnglet(); });

// ---- PB On The Wire (Mitch, 20 nov. 2026 : « un résumé des dernières 24 h comme un article de nouvelles... une
// section à côté de Nouvelles, un article par jour ») : docs/fil/index.json (la liste) + docs/fil/<saison>/<jour>.json.
// Écrit chaque matin par Claude dans la voix de Mitch (sinon par les règles de src/sur_le_fil.py). Dans le texte :
// [[id|Nom]] = le joueur (sa fenêtre), [texte](https://...) = la source, **gras**.
let WIRE = null, WIRE_A = {};
const WIRE_URL = () => new URL(EN ? "./" : "../", document.baseURI).href + "fil/";
async function wireCharger(){
  if (!WIRE) WIRE = await fetch(WIRE_URL() + "index.json?v=" + (D?.date || Date.now())).then(r => r.ok ? r.json() : null).catch(() => null);
  return WIRE;
}
// Une édition spéciale (Mitch, 22 nov. 2026 : l'échange de Larkin) a sa clé à elle, « AAAA-MM-JJ-sujet » : la clé
// sert au fichier et à l'adresse, la date reste le jour.
const wireCle = (a) => a.cle || a.jour;
async function wireArticle(a){
  const k = wireCle(a);
  if (!WIRE_A[k]) WIRE_A[k] = await fetch(WIRE_URL() + `${a.saison}/${k}.json?v=${encodeURIComponent(WIRE?.maj || "")}`).then(r => r.ok ? r.json() : null).catch(() => null);
  return WIRE_A[k];
}
function wireTexte(t){
  return echapper(t || "")
    .replace(/\[\[(\d+)\|([^\]]+)\]\]/g, (_, id, n) => `<a class="fw-j" href="#" data-pid="${id}">${n}</a>`)
    .replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, (_, t_, u) => `<a href="${u}" target="_blank" rel="noopener">${t_}</a>`)
    .replace(/\*\*(.+?)\*\*/g, "<b>$1</b>");
}
const wirePage = (a) => (EN ? `on-the-wire/${wireCle(a)}/` : `sur-le-fil/${wireCle(a)}/`);
async function wireOnglet(){
  const el = $("#wire");
  el.innerHTML = `<div class="card"><div class="vide">${L("Chargement…", "Loading…")}</div></div>`;
  const I = await wireCharger();
  const tete = `<div class="cp-tete"><h2>PB On The Wire</h2><p>${L(
    "Chaque matin, les dernières 24 heures de la LNH en un article : les transactions, les blessés, les rumeurs qui comptent, et ce que nos chiffres en disent.",
    "Every morning, the last 24 hours in the NHL in one article: the transactions, the injuries, the rumors that matter, and what our numbers say about them.")}</p></div>`;
  // Habs On The Wire (Mitch, 27 nov. 2026) : la section du Canadien, par Gerry Mitchell, les matins où il y a du CH.
  // Deux pastilles en haut : PB On The Wire (tout le reste) et Habs On The Wire ; un lien vers un article choisit la sienne.
  const TOUS = I?.articles || [];
  const estH = (a) => a.section === "habs";
  const vise = TOUS.find(a => wireCle(a) === S.wire);
  if (vise) S.wsec = estH(vise) ? "habs" : "";
  const hab = S.wsec === "habs", A = TOUS.filter(a => estH(a) === hab);
  const sec = `<div class="fw-sec" role="tablist">${[["", "PB On The Wire"], ["habs", "Habs On The Wire"]].map(([k, n]) =>
    `<button type="button" role="tab" data-wsec="${k}" aria-selected="${(S.wsec || "") === k}">${n}</button>`).join("")}</div>`;
  if (!A.length){ el.innerHTML = tete + sec + `<div class="card"><div class="vide">${hab
    ? L("Le premier Habs On The Wire sort le prochain matin où il y a du nouveau sur le Canadien.", "The first Habs On The Wire lands the next morning there's Canadiens news.")
    : L("Le premier article arrive demain matin.", "The first article lands tomorrow morning.")}</div></div>`; return; }
  const a0 = A.find(a => wireCle(a) === S.wire) || A[0];
  const art = await wireArticle(a0);
  if (!art){ el.innerHTML = tete + sec + `<div class="card"><div class="vide">${L("Article introuvable.", "Article not found.")}</div></div>`; return; }
  const l = EN ? "en" : "fr", v = art.vedette || {};
  const date = new Date(art.jour + "T12:00").toLocaleDateString(EN ? "en-US" : "fr-CA", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  const corps = ((art.corps || {})[l] || []).map(b => b.p != null ? `<p>${wireTexte(b.p)}</p>` : b.h != null ? `<h3>${wireTexte(b.h)}</h3>`
    : b.liste ? `<ul>${b.liste.map(x => `<li>${wireTexte(x)}</li>`).join("")}</ul>` : "").join("");
  const ved = v.id ? `<button type="button" class="fw-v" ${v.photo_saison ? "" : `data-pid="${+v.id}"`} style="${v.eq ? eqV(v.eq) : ""}">
      <img src="https://assets.nhle.com/mugs/nhl/${v.photo_saison || saisonCour()}/${v.photo_eq || v.eq}/${v.id}.png" alt="" loading="lazy" onerror="this.style.visibility='hidden'">
      <span><small>${echapper((v.etiquette || {})[l] || "")}</small><b>${echapper(v.n || "")}</b><i>${echapper((v.sous || {})[l] || "")}</i>
      <span class="fw-c">${(v.cases || []).slice(0, 2).map(c => `<span><b>${echapper(EN && c.v_en ? c.v_en : c.v)}</b><em>${echapper(c[l] || "")}</em></span>`).join("")}</span></span></button>` : "";
  const autres = A.filter(a => wireCle(a) !== wireCle(a0)).slice(0, 14).map(a => `<button type="button" class="fw-a" data-j="${wireCle(a)}"><small>${dateCourte(a.jour)}${a.special ? " · " + L("Édition spéciale", "Special edition") : ""}</small><span>${echapper((a.titre || {})[l] || "")}</span></button>`).join("");
  el.innerHTML = tete + sec + `<article class="card fw">${ved}
    <h2 class="fw-t">${echapper((art.titre || {})[l] || "")}</h2>
    <div class="fw-by">${art.special ? `<b class="fw-sp">${L("Édition spéciale", "Special edition")}</b> · ` : ""}${art.section === "habs" ? `<b class="fw-sp fw-hb">Habs On The Wire</b> · ` : ""}${art.section === "draft" ? `<b class="fw-sp">Gerry's Mock Draft</b> · ` : ""}${L("Par", "By")} ${echapper(art.auteur || "PuckProb.ca")} · ${date}</div>
    <p class="fw-ch">${wireTexte((art.chapeau || {})[l])}</p>
    <div class="fw-corps">${corps}</div>
    <div class="fw-act"><button type="button" class="fw-sh">${L("Partager l'article", "Share the article")}</button></div>
  </article>` + (autres ? `<div class="card fw-l"><h3>${L("Les articles précédents", "Previous articles")}</h3>${autres}</div>` : "");
  el.querySelector(".fw-sh")?.addEventListener("click", () => {
    const url = new URL((EN ? "" : "") + wirePage(art), new URL(EN ? "./" : "./", document.baseURI)).href;
    const titre = (art.titre || {})[l] || "PuckProb";
    if (navigator.share) navigator.share({ title: titre, url }).catch(() => {});
    else navigator.clipboard?.writeText(url).then(() => alert(L("Lien copié", "Link copied"))).catch(() => {});
  });
}
document.addEventListener("click", (e) => {
  const j = e.target.closest?.("#wire a.fw-j[data-pid], #wire .fw-v[data-pid]");
  if (j){ e.preventDefault(); ouvrirJoueur(j.dataset.pid); return; }
  const a = e.target.closest?.("#wire .fw-a[data-j]");
  if (a){ S.wire = a.dataset.j; wireOnglet(); $("#p-wire")?.scrollIntoView({ block: "start" }); return; }
  const w = e.target.closest?.("#wire .fw-sec [data-wsec]");
  if (w){ S.wsec = w.dataset.wsec; S.wire = null; wireOnglet(); }
});

// Le TL;DR d'une nouvelle (Mitch, 20 nov. 2026 : « un TL;DR où y'a le lien pour l'ouvrir ») : notre phrase à nous
// (src/resume_nouvelles.py), le titre de l'article en petit (le lien reste : toute la carte ouvre l'article), puis nos
// chiffres sur chaque joueur nommé ; toucher un joueur ouvre sa fenêtre au lieu de l'article. Sans TL;DR (titre qui
// ne suit aucune formule connue) : le titre et l'extrait d'une ligne, comme avant.
function rumTldr(p){
  const tl = p.tl && (EN ? p.tl.en : p.tl.fr);
  if (!tl) return `<p class="rum-t">${echapper(p.txt)}</p>${p.desc ? `<p class="rum-d">${echapper(p.desc)}</p>` : ""}`;
  const nos = (p.nos || []).map(j => `<button type="button" class="rum-j" onclick="event.preventDefault();event.stopPropagation();ouvrirJoueur(${+j.id})">`
    + `<img src="https://assets.nhle.com/mugs/nhl/${saisonCour()}/${j.eq}/${j.id}.png" alt="" loading="lazy" onerror="this.style.visibility='hidden'">`
    + `<span><b>${echapper(j.n)}</b><small>${echapper(EN ? j.en : j.fr)}</small></span><i>›</i></button>`).join("");
  return `<div class="rum-tl"><b>TL;DR</b><p>${echapper(tl)}</p></div><p class="rum-t2">${echapper(p.txt)}</p>`
    + (nos ? `<div class="rum-nos"><small>${L("Nos chiffres", "Our numbers")}</small>${nos}</div>` : "");
}

// ---- La nationalité (src/nationalites.py -> nat.json ; Mitch, 12 nov. 2026, maquette B) ------------------------------
// Dans chaque classement : le drapeau + le code (🇩🇪 GER) au début de la petite ligne sous le nom ; dans les popups, le
// drapeau + le nom du pays. Une seule passe pour tout le site : chaque ligne qui porte l'id d'un joueur (data-id, data-k,
// data-pid) est décorée quand elle apparaît (les sections n'ont rien à changer). Les codes de la LNH (ISO, 3 lettres) sont
// montrés comme au hockey international (DEU -> GER, CHE -> SUI...). Les pays disparus (URSS, Tchécoslovaquie) : le code seul.
const NAT_P = { CAN: ["CA", "CAN", "Canada", "Canada"], USA: ["US", "USA", "États-Unis", "United States"], SWE: ["SE", "SWE", "Suède", "Sweden"],
  FIN: ["FI", "FIN", "Finlande", "Finland"], RUS: ["RU", "RUS", "Russie", "Russia"], CZE: ["CZ", "CZE", "Tchéquie", "Czechia"],
  SVK: ["SK", "SVK", "Slovaquie", "Slovakia"], DEU: ["DE", "GER", "Allemagne", "Germany"], GER: ["DE", "GER", "Allemagne", "Germany"],
  CHE: ["CH", "SUI", "Suisse", "Switzerland"], SUI: ["CH", "SUI", "Suisse", "Switzerland"], AUT: ["AT", "AUT", "Autriche", "Austria"],
  DNK: ["DK", "DEN", "Danemark", "Denmark"], DEN: ["DK", "DEN", "Danemark", "Denmark"], NOR: ["NO", "NOR", "Norvège", "Norway"],
  LVA: ["LV", "LAT", "Lettonie", "Latvia"], LAT: ["LV", "LAT", "Lettonie", "Latvia"], SVN: ["SI", "SLO", "Slovénie", "Slovenia"],
  BLR: ["BY", "BLR", "Bélarus", "Belarus"], UKR: ["UA", "UKR", "Ukraine", "Ukraine"], KAZ: ["KZ", "KAZ", "Kazakhstan", "Kazakhstan"],
  FRA: ["FR", "FRA", "France", "France"], GBR: ["GB", "GBR", "Royaume-Uni", "United Kingdom"], NLD: ["NL", "NED", "Pays-Bas", "Netherlands"],
  POL: ["PL", "POL", "Pologne", "Poland"], LTU: ["LT", "LTU", "Lituanie", "Lithuania"], EST: ["EE", "EST", "Estonie", "Estonia"],
  HUN: ["HU", "HUN", "Hongrie", "Hungary"], HRV: ["HR", "CRO", "Croatie", "Croatia"], ITA: ["IT", "ITA", "Italie", "Italy"],
  AUS: ["AU", "AUS", "Australie", "Australia"], JPN: ["JP", "JPN", "Japon", "Japan"], KOR: ["KR", "KOR", "Corée du Sud", "South Korea"],
  BRA: ["BR", "BRA", "Brésil", "Brazil"], ZAF: ["ZA", "RSA", "Afrique du Sud", "South Africa"], NGA: ["NG", "NGR", "Nigeria", "Nigeria"],
  JAM: ["JM", "JAM", "Jamaïque", "Jamaica"], VEN: ["VE", "VEN", "Venezuela", "Venezuela"], BHS: ["BS", "BAH", "Bahamas", "Bahamas"],
  TWN: ["TW", "TPE", "Taïwan", "Taiwan"], CHN: ["CN", "CHN", "Chine", "China"], SRB: ["RS", "SRB", "Serbie", "Serbia"],
  ROU: ["RO", "ROU", "Roumanie", "Romania"], BGR: ["BG", "BUL", "Bulgarie", "Bulgaria"], IRL: ["IE", "IRL", "Irlande", "Ireland"],
  ISL: ["IS", "ISL", "Islande", "Iceland"], MEX: ["MX", "MEX", "Mexique", "Mexico"], HTI: ["HT", "HAI", "Haïti", "Haiti"],
  BEL: ["BE", "BEL", "Belgique", "Belgium"], ESP: ["ES", "ESP", "Espagne", "Spain"], SCO: ["GB", "SCO", "Écosse", "Scotland"],
  NIR: ["GB", "NIR", "Irlande du Nord", "Northern Ireland"], WAL: ["GB", "WAL", "pays de Galles", "Wales"], ENG: ["GB", "ENG", "Angleterre", "England"],
  BRN: ["BN", "BRU", "Brunei", "Brunei"], LBN: ["LB", "LBN", "Liban", "Lebanon"], TZA: ["TZ", "TAN", "Tanzanie", "Tanzania"], PRY: ["PY", "PAR", "Paraguay", "Paraguay"],
  SUN: [null, "URS", "URSS", "USSR"], URS: [null, "URS", "URSS", "USSR"], CSK: [null, "TCH", "Tchécoslovaquie", "Czechoslovakia"],
  CSHH: [null, "TCH", "Tchécoslovaquie", "Czechoslovakia"], YUG: [null, "YUG", "Yougoslavie", "Yugoslavia"], DDR: [null, "GDR", "Allemagne de l'Est", "East Germany"] };
// ==== La fenêtre joueur (Mitch, 19 nov. 2026 : « une fenêtre joueur au lieu d'un popup, qui load les saisons et la
// description du joueur, au style PuckProb » ; maquette approuvée le 20 nov.). Une vraie page par-dessus le site, avec
// son adresse (#joueur/nick-suzuki-8480018[/onglet]) : partageable, et le bouton Retour du téléphone la ferme.
// Elle remplace les popups de joueur partout : chaque fiche d'avant (PB Stats, PBMV, projections, intimidation, arbitres,
// gardiens) devient un onglet. Les fonctions des fiches restent les mêmes : fenCible() leur donne l'onglet à remplir
// au lieu du popup. Le robot des réseaux sociaux (ppSocial) garde le popup : il le photographie.
// L'onglet Aperçu : la description écrite à partir de nos chiffres (fenBref), la saison, la projection, les 10 derniers
// matchs et la série (le thermomètre), ce soir, les courses aux trophées, le contrat, le résumé de carrière.
const FEN = { ouvert: false, id: null, k: null, o: "apercu", robot: false, pile: [], x: null };
const FEN_O = [["apercu", "Aperçu", "Overview"], ["car", "Carrière", "Career"], ["sal", "Contrat", "Contract"], ["prj", "Projection", "Projection"],
               ["enf", "Physique", "Physical"], ["tirs", "Tirs", "Shots"], ["dna", "PB Player DNA", "PB Player DNA"],
               // Les stats PB qui manquaient dans la fiche (Mitch, 28 nov. 2026 : « ajoute les onglets des stats PB qui
               // manquent dans les profils, avec ce même style »)
               // Le sujet en français (Mitch, 28 nov. 2026), le nom PB de la stat en titre dans l'onglet
               ["forme", "Forme", "Form"], ["pwr", "Domination", "Dominance"], ["dev", "Développement", "Development"], ["duo", "Chimie", "Chemistry"],
               ["gcr", "Gardien", "Goalie"], ["arb", "Arbitres", "Refs"], ["hof", "Temple", "Hall of Fame"]];
const slugJ = (n) => nrm(n).replace(/ /g, "-");
const villeNom = (t) => (EN ? { CAR: "Carolina", DET: "Detroit", FLA: "Florida", PHI: "Philadelphia" }[t] : null) || NOMS_EQ[t] || t || "";
const fenHashDe = (id, o, n) => `#${EN ? "player" : "joueur"}/${n ? slugJ(n) + "-" : ""}${id}${o && o !== "apercu" ? "/" + o : ""}`;
// ---- Les vraies adresses (Mitch, 11 déc. 2026 : « je veux que des liens fonctionnent partout… je tape puckprob pts
// projections et j'arrive sur cette page-là direct » ; « de l'extérieur, on ne doit pas s'en rendre compte »).
// Sur le site public, chaque section, joueur, équipe et trophée a sa vraie adresse (/players/cole-caufield/,
// /projections/) : une vraie page que Google lit, qui ouvre l'application exactement comme un clic dans le menu.
// L'application garde sa logique d'adresses en « #… » : hashV() donne le « #… » de l'adresse actuelle, allerH() et
// remplacerH() changent l'adresse sans recharger (pushState / replaceState). La table vient du site (window.PP_RT,
// src/adresses.py). Sans elle (la version privée), tout marche comme avant, avec les « # ».
function rtT(){ return window.PP_RT || null; }
function rtL(){ const T = rtT(); return T && (EN ? T.en : T.fr); }
function rtBase(){ return EN ? "/" : "/fr/"; }
function hashDe(path, search){                        // vraie adresse -> « #… » de l'app ("" = l'accueil de l'app), sinon null
  const T = rtT(), L_ = rtL(); if (!T) return null;
  const b = rtBase(); if (!path.startsWith(b)) return null;
  const rel = path.slice(b.length).replace(/index\.html$/, "");
  if (rel === L_.home) return "";
  // L'adresse propre d'un rapport du Stretch Report (sqLienPartage) : la séquence, ouverte sur le rapport seul
  if (rel === "stretch-report/" && search){
    const q = new URLSearchParams(search), eq = q.get("team") || q.get("equipe"), d0 = q.get("from") || q.get("du"), d1 = q.get("to") || q.get("au");
    const vs = q.get("vs"), sp = q.get("sp");
    // (un vieux lien « équipe vs équipe » : les équipes comparées)
    if (eq && vs && /^[A-Za-z]{3}$/.test(eq) && /^[A-Za-z]{3}$/.test(vs) && /^\d{4}-\d\d-\d\d$/.test(d0 || "") && /^\d{4}-\d\d-\d\d$/.test(d1 || ""))
      return `#sequence/eqs/${eq.toUpperCase()},${vs.toUpperCase()}/${d0}_${d1}/-/r`;
    if (eq && /^[A-Za-z]{3}$/.test(eq) && /^\d{4}-\d\d-\d\d$/.test(d0 || "") && /^\d{4}-\d\d-\d\d$/.test(d1 || ""))
      return `#sequence/eq/${eq.toUpperCase()}/${d0}_${d1}/${sp ? sp.replace(":", "-") : "-"}${vs && /^[A-Za-z]{3}$/.test(vs) ? "/" + vs.toUpperCase() : ""}/r`;
    const ang = (q.get("angles") || "").split(",").filter(x => /^[a-z]+$/.test(x)), seg = ang.length ? `a.${ang.join(".")}${q.get("vue") === "pct" ? ".P" : ""}` : "-";
    const dok = /^\d{4}-\d\d-\d\d$/.test(d0 || "") && /^\d{4}-\d\d-\d\d$/.test(d1 || "");
    for (const [mo, a, b, re] of [["eqs", "teams", "equipes", /^[A-Za-z]{3}(,[A-Za-z]{3}){0,7}$/], ["j", "players", "joueurs", /^\d+(,\d+){0,7}$/],
      ["g", "goalies", "gardiens", /^\d+(,\d+){0,7}$/], ["co", "coaches", "coachs", /^[a-z0-9-]+(,[a-z0-9-]+){0,7}$/]]){
      const v = q.get(a) || q.get(b);
      if (v && re.test(v) && dok) return `#sequence/${mo}/${mo === "eqs" ? v.toUpperCase() : v}/${d0}_${d1}/${seg}/r`;
    }
  }
  if (L_.s[rel] != null) return L_.s[rel];
  const o = new URLSearchParams(search || "").get("o"), sfx = o && /^\w+$/.test(o) ? "/" + o : "";
  // Les 10 derniers matchs d'un joueur ou d'une équipe (src/derniers.py) : le Stretch Report, ouvert sur le rapport seul
  let m = rel.startsWith(L_.j) && /^([a-z0-9-]+)\/(?:last-10-games|10-derniers-matchs)\/$/.exec(rel.slice(L_.j.length));
  if (m){ const id = T.ids[m[1]]; return id ? `#sequence/j/${id}/10/-/r` : null; }
  m = rel.startsWith(L_.e) && /^([a-z]{3})\/(?:last-10-games|10-derniers-matchs)\/$/.exec(rel.slice(L_.e.length));
  if (m) return `#sequence/eq/${m[1].toUpperCase()}/10/-/r`;
  m = rel.startsWith(L_.j) && /^([a-z0-9-]+)\/$/.exec(rel.slice(L_.j.length));
  if (m){ const id = T.ids[m[1]]; return id ? `#${EN ? "player" : "joueur"}/${m[1]}-${id}${sfx}` : null; }
  m = rel.startsWith(L_.e) && /^([a-z]{3})\/$/.exec(rel.slice(L_.e.length));
  if (m) return `#${EN ? "team" : "equipe"}/${m[1].toUpperCase()}${sfx}`;
  m = rel.startsWith(L_.t) && /^([a-z]+)\/$/.exec(rel.slice(L_.t.length));
  if (m && T.tr.includes(m[1])) return `#${EN ? "trophy" : "trophee"}/${m[1]}`;
  return null;
}
function adr10(type, cle){                            // « j » + id, ou « e » + équipe -> l'adresse de ses 10 derniers matchs
  const T = rtT(), L_ = rtL(); if (!T) return null;
  const sfx = EN ? "last-10-games/" : "10-derniers-matchs/";
  if (type === "j"){ const sl = T.slug[String(cle)]; return sl ? rtBase() + L_.j + sl + "/" + sfx : null; }
  return rtBase() + L_.e + String(cle).toLowerCase() + "/" + sfx;
}
function adrDe(h){                                    // « #… » -> vraie adresse (chemin, et ?o= pour l'onglet d'une fiche), sinon null
  const T = rtT(), L_ = rtL(); if (!T) return null;
  const b = rtBase(), o = (x) => x && x !== "apercu" ? "?o=" + x : "";
  if (!h || h === "#") return b + L_.home;
  let m = FEN_RE.exec(h);
  if (m){ const sl = T.slug[m[1]]; return sl ? b + L_.j + sl + "/" + o(m[2]) : null; }
  m = EQF_RE.exec(h); if (m) return b + L_.e + m[1].toLowerCase() + "/" + o(m[2]);
  m = TRF_RE.exec(h); if (m && T.tr.includes(m[1].toLowerCase())) return b + L_.t + m[1].toLowerCase() + "/";
  // les 10 derniers matchs d'un joueur ou d'une équipe, ouverts sur le rapport : leur page (src/derniers.py)
  m = /^#sequence\/(j|eq)\/(\d+|[A-Z]{3})\/10\/-\/r$/.exec(h); if (m) return adr10(m[1] === "j" ? "j" : "e", m[2]);
  const p = L_.h[h.toLowerCase()]; return p != null ? b + p : null;
}
// Le « #… » de l'adresse actuelle : le vrai # s'il y en a un (vieux liens, séquences), sinon celui de la vraie adresse
function hashV(){ if (location.hash || !rtT()) return location.hash; return hashDe(location.pathname, location.search) || ""; }
// L'adresse à écrire pour un « #… » : sa vraie adresse ; sinon l'accueil de l'app + le # (ex. #sequence/...)
function adrPour(h){
  if (!rtT()) return location.pathname + location.search + (h || "");
  return adrDe(h) || (rtBase() + rtL().home + (h || ""));
}
let RT_VU = location.href;                            // la dernière adresse traitée (pas deux fois la même)
// Le titre de l'onglet du navigateur suit la section (celui de sa page) ; l'accueil de l'app reprend le sien
const RT_T0 = document.title;
function rtTitre(){
  const L_ = rtL(); if (!L_) return;
  const rel = location.pathname.slice(rtBase().length);
  if (rel === L_.home) { if (!location.hash) document.title = L_.tt || RT_T0; }
  else if (L_.ti && L_.ti[rel]) document.title = L_.ti[rel];
}
function rtSignal(){ RT_VU = location.href; rtTitre(); window.dispatchEvent(new HashChangeEvent("hashchange")); }
window.addEventListener("hashchange", () => { RT_VU = location.href; }, true);
// Retour / Avancer entre deux vraies adresses : le navigateur n'envoie pas de « hashchange » ; on l'envoie
window.addEventListener("popstate", () => { if (rtT()) setTimeout(() => { if (location.href !== RT_VU) rtSignal(); }, 30); });
function remplacerH(h){ try { history.replaceState(null, "", adrPour(h)); } catch (e) {} RT_VU = location.href; rtTitre(); }
function allerH(h){
  if (!rtT()){ location.hash = h; return; }
  const u = adrPour(h);
  if (u !== location.pathname + location.search + location.hash) history.pushState(null, "", u);
  rtSignal();
}
// Le hash de l'onglet ouvert (sous une fiche qu'on ferme, l'adresse redevient celle de la section)
function ongletH(){ const t = document.querySelector('nav.tabs [role="tab"][aria-selected="true"]'); return (t && (window.HASH_DE_ || {})[t.id]) || ""; }
// Un clic sur un lien vers une page de l'app (menu, fiches, listes) : l'app s'ouvre au bon endroit sans recharger,
// comme avant avec les « # ». Les autres liens (articles, à propos, sites externes) : comme d'habitude.
document.addEventListener("click", (ev) => {
  if (!rtT() || ev.defaultPrevented || ev.button || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey) return;
  const a = ev.target.closest?.("a[href]"); if (!a || (a.target && a.target !== "_self") || a.hasAttribute("download")) return;
  const raw = a.getAttribute("href") || ""; let h = null;
  if (raw.startsWith("#")){ if (adrDe(raw) == null) return; h = raw; }   // un « # » sans vraie adresse : ses propres boutons s'en occupent
  else {
    let u; try { u = new URL(a.href); } catch (e) { return; }
    if (u.origin !== location.origin) return;
    const hp = hashDe(u.pathname, u.search); if (hp == null) return;
    h = u.hash || hp;
  }
  if (h === "#" || h == null) return;
  ev.preventDefault(); allerH(h);
});
const TRF_RE = /^#(?:trophee|trophy)\/([a-z]+)$/i, COF_RE = /^#coach\/([a-z0-9-]+)$/i;
const FEN_RE = /^#(?:joueur|player)\/(?:[a-z0-9-]*?-)?(\d{6,8})(?:\/(\w+))?$/i;
// Les données de la saison (chargées au besoin, une fois ; les mêmes que les sections du site)
const fenJ = (f) => fetch(urlSai(f) + "?v=" + (D?.date || Date.now())).then(r => r.ok ? r.json() : null).catch(() => null);
let WI_p = null;
// whatif.json (les carrières) : chargé une seule fois, que ce soit par PB Stats ou par la fenêtre
function chargerWI(){
  // Saison régulière d'abord (toujours : la fenêtre joueur en a besoin), puis les séries ou le total si c'est le choix
  return chargerWI0().then(ok => ok && wiTypDispo().then(() => { const t = WIT(); if (!t || WIX[t]) return true;
    return (WIX_p[t] ||= fetch(PBS_URL() + t + "/whatif.json?v=" + (D?.date || Date.now())).then(r => r.json()).then(d => { if (!d?.j) throw 0; WIX[t] = d; return true; })
      .catch(() => { WIX_p[t] = null; PBS_TYP[t] = false; return true; })); }));     // séries illisibles : on retombe sur la saison
}
function chargerWI0(){
  if (WI) return Promise.resolve(true);
  return WI_p || (WI_p = fetch("whatif.json?v=" + (D?.date || Date.now())).then(r => r.json()).then(d => {
    if (!d?.j) throw 0;
    WI = d;
    $("#f-wi").innerHTML = Object.entries(WI_MODES).filter(([k]) => k !== "sw" && k !== "gsw")
      .map(([k, M]) => `<button class="chip big" data-v="${k}" aria-pressed="${k === (S.wi || "p")}">${L(...M.nom)}</button>`).join("");
    return true;
  }).catch(() => { WI_p = null; return false; }));
}
// ---- PBxG et la carte des tirs (src/pbxg.py -> pbxg/ ; Mitch, 27 nov. 2026, maquette approuvée) --------------------
// index.json : les totaux par joueur et par équipe ; <ÉQUIPE>.json : chaque tir (tourné vers le filet en x = +89) de
// l'équipe (« pour ») et contre elle (« contre »). Saison en cours seulement (les saisons d'avant n'ont pas de dossier).
const PBXG_URL = () => new URL(EN ? "./" : "../", document.baseURI).href + "pbxg/";
const PBXG = { idx: null, eq: {} };
let PBXG_p = null;
const chargerPbxg = () => S.sai ? Promise.resolve(null) : PBXG_p || (PBXG_p = fetch(PBXG_URL() + "index.json?v=" + (D?.date || Date.now()))
  .then(r => r.ok ? r.json() : null).then(d => (PBXG.idx = d)).catch(() => null));
const pbxgEq = async (t) => PBXG.eq[t] || (PBXG.eq[t] = await fetch(PBXG_URL() + t + ".json?v=" + encodeURIComponent(PBXG.idx?.maj || D?.date || ""))
  .then(r => r.ok ? r.json() : null).catch(() => null));
const n1v = (v) => (Math.round(v * 10) / 10).toFixed(1).replace(".", EN ? "." : ",");
// La demi-patinoire (zone offensive, filet en haut) avec les tirs : un but = rond or cerclé, cadré = rond plein,
// raté = cercle vide ; la taille suit le PBxG du tir (plus gros = plus dangereux). Les tirs de derrière la ligne bleue
// sont collés sur la ligne. Puis les tuiles (buts, PBxG, finition, dangereux) et « D'où il tire » (enclave, mi-distance,
// de loin : leurs tirs, buts et PBxG).
function pbxgCarte(T, opt = {}){
  const K = 4, W = 85 * K, H = 75 * K, P = (x, y) => [(y + 42.5) * K, (100 - Math.min(Math.max(x, 25), 100)) * K];
  const [nx, ny] = P(89, 0), f = (v) => v.toFixed(1);
  const cerc = [-22, 22].map(y => { const [cx, cy] = P(69, y); return `<circle cx="${f(cx)}" cy="${f(cy)}" r="${15 * K}" fill="none" stroke="#C8102E" stroke-width="1.4" opacity=".5"/><circle cx="${f(cx)}" cy="${f(cy)}" r="${K}" fill="#C8102E"/>`; }).join("");
  const enc = [P(89, -9), P(54, -22), P(54, 22), P(89, 9)].map(([a, b], i) => `${i ? "L" : "M"}${f(a)},${f(b)}`).join("") + "Z";
  // Une équipe a des centaines de tirs : des ronds plus petits pour que la carte reste lisible
  const ech = T.length > 300 ? 0.6 : 1;
  const pts = [...T].sort((a, b) => a[2] - b[2] || (b[3] || 0) - (a[3] || 0)).map(t => { const [cx, cy] = P(t[0], t[1]), r = (2.6 + 13 * Math.sqrt(t[3] || 0.01)) * ech;
    return t[2] === 2 ? `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r)}" fill="#FFB81C" stroke="#0A2342" stroke-width="1.8"/>`
      : t[2] === 1 ? `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r)}" fill="#0A2342" fill-opacity=".5"/>`
      : `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r)}" fill="none" stroke="#5B6B86" stroke-width="1.3" opacity=".6"/>`; }).join("");
  const b = T.filter(t => t[2] === 2).length, xg = T.reduce((a, t) => a + (t[3] || 0), 0), dg = T.filter(t => (t[3] || 0) >= (PBXG.idx?.danger || 0.2)).length;
  const fin = b - xg, zone = (t) => { const d = Math.hypot(89 - t[0], t[1]); return d < 22 && Math.abs(t[1]) < 12 ? 0 : d < 40 ? 1 : 2; };
  const Z = [0, 1, 2].map(z => { const L_ = T.filter(t => zone(t) === z); return [L_.length, L_.filter(t => t[2] === 2).length, L_.reduce((a, t) => a + (t[3] || 0), 0)]; });
  const NZ = [L("Dans l'enclave", "In the slot"), L("Mi-distance", "Mid-range"), L("De loin", "From distance")];
  const tu = (v, n, cls = "") => `<div class="${cls}"><b>${v}</b><small>${n}</small></div>`;
  return `<div class="pbx">
    <div class="pbx-tu">${tu(b, opt.contre ? L("Buts accordés", "Goals against") : L("Buts", "Goals"))}${tu(n1v(xg), opt.contre ? L("PBxG contre", "PBxG against") : "PBxG")}${opt.g
      // Un gardien : les buts qu'il a sauvés de plus (ou de moins) que le PBxG des tirs reçus, en positif quand c'est bon
      ? tu((-fin > 0 ? "+" : -fin < 0 ? "−" : "") + n1v(Math.abs(fin)), L("Sauvés vs attendu", "Saved vs expected"), fin < 0 ? "plus" : fin > 0 ? "moins" : "")
      : tu((fin > 0 ? "+" : fin < 0 ? "−" : "") + n1v(Math.abs(fin)),
      opt.contre ? L("Vs attendu", "Vs expected") : L("Finition", "Finishing"), (opt.contre ? fin < 0 : fin > 0) ? "plus" : (opt.contre ? fin > 0 : fin < 0) ? "moins" : "")}${tu(dg, opt.contre ? L("Tirs dangereux reçus", "Dangerous shots faced") : L("Tirs dangereux", "Dangerous shots"))}</div>
    <svg class="pbx-r" viewBox="0 0 ${W} ${H}" role="img" aria-label="${L("Carte des tirs", "Shot chart")}">
      <rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="${28 * K}" fill="#F7FAFD" stroke="#9FB3CC" stroke-width="2"/><rect x="1" y="${H - 28 * K}" width="${W - 2}" height="${28 * K - 1}" fill="#F7FAFD"/>
      <line x1="0" x2="${W}" y1="${H - 2}" y2="${H - 2}" stroke="#2B59C3" stroke-width="5"/><line x1="0" x2="${W}" y1="${f(ny)}" y2="${f(ny)}" stroke="#C8102E" stroke-width="1.6"/>
      <path d="${enc}" fill="#C8102E" opacity=".06"/>${cerc}
      <path d="M${f(nx - 4 * K)},${f(ny)} A${6 * K},${6 * K} 0 0 0 ${f(nx + 4 * K)},${f(ny)}" fill="#BFE0FF" stroke="#C8102E" stroke-width="1.6"/>
      <rect x="${f(nx - 3 * K)}" y="${f(ny - 3.5 * K)}" width="${6 * K}" height="${3.5 * K}" fill="none" stroke="#C8102E" stroke-width="1.6"/>${pts}</svg>
    <div class="pbx-leg"><span><i class="b"></i>${L("But", "Goal")}</span><span><i class="c"></i>${L("Cadré", "On net")}</span><span><i class="r"></i>${L("Raté", "Missed")}</span><span>${L("Plus le rond est gros, plus le tir était dangereux (PBxG).", "The bigger the dot, the more dangerous the shot (PBxG).")}</span></div>
    <h4>${opt.g ? L("D'où on tire sur lui", "Where he gets shot on from") : opt.contre ? L("D'où on tire contre eux", "Where they get shot on from") : L(opt.eq ? "D'où ils tirent" : "D'où il tire", opt.eq ? "Where they shoot from" : "Where he shoots from")}</h4>
    ${Z.map(([c, g, x], i) => `<div class="pbx-z"><b>${NZ[i]}</b><span>${c} ${L("tirs", "shots")} · ${g} ${L(g > 1 ? "buts" : "but", g === 1 ? "goal" : "goals")} · ${n1v(x)} PBxG</span><i><em style="width:${T.length ? (c / T.length * 100).toFixed(0) : 0}%"></em></i></div>`).join("")}
    <p class="aide">${L("PBxG : nos buts attendus, la chance que chaque tir devienne un but selon d'où il part et comment. Tirs bloqués et fusillade exclus. Saison en cours.", "PBxG: our expected goals, the chance each shot becomes a goal based on where it's from and how. Blocked shots and shootouts excluded. Current season.")}</p></div>`;
}
async function pbxgJoueur(id, p){
  await chargerPbxg();
  // Un gardien : les tirs CONTRE lui (Mitch, 27 nov. 2026 : « mets les shots against pour les goalers ») : ses lignes
  // dans le « contre » de ses équipes (le gardien qui faisait face au tir, case 6)
  const g = PBXG.idx?.g?.[id];
  if (g){
    const T = (await Promise.all(g[0].map(t => pbxgEq(t)))).flatMap(d => (d?.contre || []).filter(r => String(r[6]) === String(id)));
    if (FEN.x?.id !== id) return;
    // Le % d'arrêts sur les tirs CADRÉS (un tir raté n'est pas un arrêt) ; les ratés restent sur la carte et dans le PBxG
    const ca = T.filter(r => r[2] >= 1).length, bu = T.filter(r => r[2] === 2).length, xg = T.reduce((a, r) => a + (r[3] || 0), 0);
    const pc = (v) => (v * 100).toFixed(1).replace(".", EN ? "." : ",");
    const res = `<p class="pbx-res">${L(`${ca} tirs cadrés reçus (${T.length} avec les ratés, sans les bloqués), ${bu} buts accordés${ca ? ` : ${pc(1 - bu / ca)} % d'arrêts` : ""}. PBxG contre lui : ${n1v(xg)}.`,
      `${ca} shots on goal faced (${T.length} with misses, blocks excluded), ${bu} goals allowed${ca ? `: ${pc(1 - bu / ca)}% save rate` : ""}. PBxG against him: ${n1v(xg)}.`)}</p>`;
    p.innerHTML = `<section class="fen-s"><h3>${L("PBxG et les tirs contre lui", "PBxG and shots against him")} <em>${L("saison", "season")} ${saisonCour().slice(0, 4)}-${saisonCour().slice(6)}</em></h3>${res}${pbxgCarte(T, { contre: true, g: true })}</section>`;
    return;
  }
  const j = PBXG.idx?.j?.[id];
  if (!j){ p.innerHTML = `<div class="vide">${L("Pas encore de tirs cette saison.", "No shots yet this season.")}</div>`; return; }
  const T = (await Promise.all(j[0].map(t => pbxgEq(t)))).flatMap(d => (d?.pour || []).filter(r => String(r[4]) === String(id)));
  if (FEN.x?.id !== id) return;
  p.innerHTML = `<section class="fen-s"><h3>${L("PBxG et ses tirs", "PBxG and his shots")} <em>${L("saison", "season")} ${saisonCour().slice(0, 4)}-${saisonCour().slice(6)}</em></h3>${pbxgCarte(T)}</section>`;
}
async function pbxgEquipe(t, p){
  await chargerPbxg();
  const d = await pbxgEq(t);
  if (FEN.id !== t) return;
  if (!d){ p.innerHTML = `<div class="vide">${L("Pas encore de tirs cette saison.", "No shots yet this season.")}</div>`; return; }
  const c = S.pbxs === "contre", e = PBXG.idx?.e?.[t];
  const tete = `<div class="row fen-typ">${[["pour", L("Leurs tirs", "Their shots")], ["contre", L("Tirs contre eux", "Shots against")]].map(([k, n]) =>
    `<button type="button" class="chip" data-pbxs="${k}" aria-pressed="${(c ? "contre" : "pour") === k}">${n}</button>`).join("")}</div>`;
  const res = e ? `<p class="pbx-res">${L(`PBxG pour ${n1v(e[2])}, contre ${n1v(e[4])} en ${e[0]} matchs : différentiel de ${(e[2] - e[4] > 0 ? "+" : "")}${n1v(e[2] - e[4])} (les vrais buts : ${e[1]}-${e[3]}).`,
    `PBxG for ${n1v(e[2])}, against ${n1v(e[4])} in ${e[0]} games: a ${(e[2] - e[4] > 0 ? "+" : "")}${n1v(e[2] - e[4])} differential (actual goals: ${e[1]}-${e[3]}).`)}</p>` : "";
  p.innerHTML = tete + `<section class="fen-s"><h3>${c ? L("Les tirs contre eux", "Shots against them") : L("Leurs tirs", "Their shots")}</h3>${res}${pbxgCarte(c ? d.contre : d.pour, { eq: true, contre: c })}</section>`;
}
document.addEventListener("click", (e) => {
  const b = e.target.closest?.("#fenetre [data-pbxs]");
  if (!b) return;
  S.pbxs = b.dataset.pbxs;
  const p = FEN.pane?.("tirs"); if (p && FEN.k === "e") pbxgEquipe(FEN.id, p);
});
const FEN_CH = {
  sal: () => SAL ? 1 : fenJ("salaires.json").then(d => { if (!SAL && d?.joueurs) SAL = d; }),
  prj: () => PRJ ? 1 : fenJ("projections.json").then(d => { if (!PRJ && d?.joueurs) PRJ = d; }),
  enf: () => ENF ? 1 : fenJ("physique.json").then(d => { if (!ENF && d?.joueurs && d.ordres) ENF = d; }),
  gcr: () => chargerGcr(), arb: () => chargerArb(), duo: () => DUO ? 1 : fenJ("duos.json").then(d => { if (!DUO && d?.duos) DUO = d; }), wi: () => chargerWI(), nat: () => natCharger(), bios: () => biosCharger(), forme: () => chargerForme(),
  nais: async () => { if (!PBS.nais) PBS.nais = await pbsGet("naissances.json").catch(() => ({ j: {}, g: {} })); } };
// Ce que chaque source sait de ce joueur
const fenSal = (id) => SAL?.joueurs?.[id + "j"] || SAL?.joueurs?.[id + "g"] || SAL?.joueurs?.[id] || null;
const fenSalK = (id) => SAL?.joueurs?.[id + "j"] ? id + "j" : SAL?.joueurs?.[id + "g"] ? id + "g" : SAL?.joueurs?.[id] ? String(id) : null;
const fenPrj = (id) => PRJ?.joueurs?.[id] || null;
const fenEnf = (id) => ENF?.joueurs?.[id] || null;
const fenGcr = (id) => GCR?.gardiens?.find(g => String(g.id) === String(id)) || null;
const fenArb = (id) => ARB?.joueurs?.find(y => String(y.id) === String(id)) || null;
const fenPwr = (id) => { for (const [k, t] of [["joueurs", "j"], ["gardiens", "g"], ["recrues", "r"]]){ const x = (PWR?.[k] || []).find(y => String(y.id) === String(id)); if (x) return { x, t }; } return null; };
const fenDuos = (id) => [...(DUO?.duos || []), ...(DUO?.trios || [])].filter(x => x.j.some(j => String(j[0]) === String(id)));
const fenWiT = (id) => WI?.j?.[id] ? "j" : WI?.g?.[id] ? "g" : null;
const fenSoir = (id) => (D?.joueurs || []).find(j => String(j.pid) === String(id)) || null;
// Qui il est : le nom, le numéro, l'équipe, la position, de la 1re source qui le connaît
function fenQui(id){
  const t = fenWiT(id), w = t && WI[t][id], s = fenSal(id), p = fenPrj(id), g = fenGcr(id), so = fenSoir(id), e = fenEnf(id);
  const n = s?.n || p?.n || g?.n || e?.n || so?.name || w?.n;
  if (!n) return null;
  const gard = t === "g" || (s && fenSalK(id)?.endsWith("g")) || !!g || so?.pos === "G";
  const eq = s?.eq || p?.eq || g?.eq || e?.eq || so?.team || (w && eqPrincipale(w)) || "";
  return { id: String(id), n, no: s?.no ?? p?.no ?? g?.no ?? e?.no ?? so?.no ?? w?.no, eq, pos: gard ? "G" : (s?.pos || p?.pos || e?.pos || w?.pos || so?.pos || ""),
           g: gard, act: w ? w.act !== false : true, eqs: w?.eqs || s?.eqs || p?.eqs || [[eq, 1]], w, t: t || (gard ? "g" : "j") };
}
// Les onglets qu'il a (un joueur d'avant n'a que l'Aperçu et sa carrière)
function fenOnglets(q){
  const id = q.id;
  return FEN_O.filter(([o]) => o === "apercu" || (o === "car" && fenWiT(id)) || (o === "sal" && fenSalK(id)) || (o === "prj" && fenPrj(id))
    || (o === "enf" && fenEnf(id)) || (o === "tirs" && (PBXG.idx?.j?.[id] || PBXG.idx?.g?.[id])) || (o === "dna" && DNA_IDS?.has(String(id)))
    || (o === "gcr" && fenGcr(id)) || (o === "arb" && fenArb(id))
    || (o === "forme" && FORME?.joueurs?.[id]) || (o === "pwr" && fenPwr(id)) || (o === "dev" && DEV?.j?.[id]) || (o === "duo" && fenDuos(id).length) || (o === "hof" && hofProb(id)));
}
// L'onglet à remplir par une fiche d'avant (salRapport, prjCarte...) : la fenêtre si elle montre ce joueur ; sinon on
// l'ouvre sur cet onglet (et la fiche sera rappelée). Le robot des posts photographie le popup : il le garde.
function fenCible(o, id){
  if (FEN.robot || document.documentElement.classList.contains("pp-capture")) return $("#wi-modal");
  const pid = String(id).replace(/[jg]$/, "");
  if (FEN.ouvert && FEN.k === "j" && FEN.id === pid){
    const p = FEN.pane(o);
    if (p){ fenMontrer(o, false); return p; }
  }
  ouvrirJoueur(pid, o);
  return null;
}
function ouvrirJoueur(id, o = "apercu"){
  if (FEN.garder){ o = FEN.garder; FEN.garder = null; }          // glisser au joueur suivant : on reste sur le même onglet
  const q = fenQui(id), h = fenHashDe(id, o, q?.n), cle = "j:" + id;
  if (FEN.ouvert && FEN.k === "j" && FEN.id === String(id)){ remplacerH(h); fenMontrer(o); return; }
  // Déjà ouverte sur un autre joueur (glisser au suivant, un lien) : on la remplace, Retour ferme toujours la fenêtre
  if (FEN.ouvert && FEN.k === "j"){ fenRemplacer(cle, h); fenAfficher(String(id), o); return; }
  fenPousser(cle, h);                                  // fermée, ou depuis une équipe : Retour revient à l'équipe
}
// L'historique des fenêtres : FEN.pile = les fenêtres qu'on a ajoutées à l'historique du navigateur (« j:id », « e:MTL »),
// pour que Retour revienne d'un joueur à son équipe, et que Fermer revienne d'un coup à la page d'avant.
function fenPousser(cle, h){ FEN.pile.push(cle); if (hashV() === h) fenHash(); else allerH(h); }
function fenRemplacer(cle, h){ remplacerH(h); if (FEN.pile.length) FEN.pile[FEN.pile.length - 1] = cle; }
function fenFermer(){
  if (!FEN.ouvert) return;
  const n = FEN.pile.length;
  // Arrivé directement sur la fenêtre depuis une autre page du site (Mitch, 20 nov. : l'article PB On The Wire -> Hagel,
  // « Retour » tombait sur G.P. Joueurs) : Retour ramène à cette page-là, pas à l'application
  if (FEN.entree){ FEN.entree = false; FEN.pile = []; history.go(-(n + 1)); return; }
  if (n){ FEN.pile = []; history.go(-n); return; }                         // le hashchange qui suit ferme
  remplacerH(rtT() ? ongletH() : "");
  fenCacher();
}
function fenCacher(){
  const f = $("#fenetre"); if (!f) return;
  FEN.ouvert = false; FEN.id = null; FEN.k = null; FEN.entree = false; f.hidden = true; f.innerHTML = "";
  document.documentElement.classList.remove("fen-on");
  if (FEN.y != null) window.scrollTo(0, FEN.y);
}
// Appelé par ouvrirHash : true si l'adresse est celle d'une fenêtre (elle s'ouvre), sinon on ferme celle qui est ouverte
function fenHash(){
  const H_ = hashV(), m = FEN_RE.exec(H_), me = EQF_RE.exec(H_);
  // Le trophée (#trophee/selke) et le coach (#coach/martin-st-louis) : leurs fenêtres, même pile que joueurs et équipes
  const mt = TRF_RE.exec(H_), mc = COF_RE.exec(H_);
  if (mt || mc){
    const cle = mt ? "t:" + mt[1].toLowerCase() : "c:" + mc[1].toLowerCase(), P = FEN.pile, i = P.lastIndexOf(cle);
    if (i >= 0) P.length = i + 1; else if (P.length) P.pop();
    if (mt) trophAfficher(mt[1].toLowerCase()); else coachAfficher(mc[1].toLowerCase());
    return true;
  }
  // Plus une adresse de fenêtre (le bouton Retour) : on ferme, et rien d'autre (sinon la section d'avant se rouvrirait
  // en haut de page au lieu de garder l'endroit où on était)
  if (!m && !me){ if (FEN.ouvert){ FEN.pile = []; fenCacher(); return true; } return false; }
  // Retour d'une fenêtre à celle d'avant : la pile recule jusqu'à elle
  const cle = m ? "j:" + m[1] : "e:" + me[1].toUpperCase(), P = FEN.pile, i = P.lastIndexOf(cle);
  if (i >= 0) P.length = i + 1; else if (P.length) P.pop();
  if (me){
    const t = me[1].toUpperCase(), o = EQF_O.some(([k]) => k === me[2]) ? me[2] : "apercu";
    if (FEN.ouvert && FEN.k === "e" && FEN.id === t) eqMontrer(o); else eqAfficher(t, o);
    return true;
  }
  const o = FEN_O.some(([k]) => k === m[2]) ? m[2] : "apercu";
  if (FEN.ouvert && FEN.k === "j" && FEN.id === m[1]) fenMontrer(o); else fenAfficher(m[1], o);
  return true;
}
async function fenAfficher(id, o){
  let f = $("#fenetre");
  if (!f){ f = document.createElement("div"); f.id = "fenetre"; f.hidden = true; document.body.appendChild(f); }
  if (!FEN.ouvert) FEN.y = window.scrollY;
  FEN.ouvert = true; FEN.id = id; FEN.k = "j"; FEN.o = o;
  $("#wi-modal") && ($("#wi-modal").hidden = true);
  document.documentElement.classList.add("fen-on");
  f.hidden = false;
  f.innerHTML = `<div class="fen-boite"><div class="fen-bar"><button type="button" class="fen-ret">‹ ${L("Retour", "Back")}</button><span class="fen-url"></span></div>
    <div class="vide fen-ch">${L("Chargement du joueur…", "Loading player…")}</div></div>`;
  f.querySelector(".fen-ret").onclick = fenFermer;
  // Ce qu'il faut pour le haut et l'Aperçu ; les carrières (whatif.json) seulement si on ne le trouve pas ailleurs
  await Promise.all([FEN_CH.sal(), FEN_CH.prj(), FEN_CH.gcr(), FEN_CH.nat(), FEN_CH.bios(), FEN_CH.nais(), FEN_CH.forme(), o === "tirs" ? chargerPbxg() : 0, chargerDnaIdx(),
    // Un lien direct vers un onglet (#joueur/.../pwr) : ses données avant de choisir l'onglet, sinon on tombait sur Aperçu
    ({ enf: FEN_CH.enf, arb: FEN_CH.arb, pwr: chargerPwr, dev: chargerDev, duo: FEN_CH.duo })[o]?.()]);
  if (FEN.id !== id) return;
  if (!fenQui(id) || o === "car") await FEN_CH.wi();
  if (!fenQui(id) && WI){ await pbsFiche("j", id); if (!WI.j[id]) await pbsFiche("g", id); }
  if (FEN.id !== id) return;
  const q = fenQui(id);
  if (!q){ f.querySelector(".fen-ch").textContent = L("Joueur introuvable.", "Player not found."); return; }
  if (!fenOnglets(q).some(([k]) => k === o)) o = "apercu";
  FEN.x = q;
  remplacerH(fenHashDe(id, o, q.n));
  fenBatir(q, o);
  // Le reste en arrière-plan : les onglets apparaissent quand leurs données arrivent ; la carrière complète l'Aperçu
  Promise.all([FEN_CH.enf(), FEN_CH.arb(), FEN_CH.wi(), chargerPbxg(), chargerPwr(), chargerDev(), FEN_CH.duo()]).then(async () => {
    if (FEN.id !== id) return;
    if (!fenWiT(id)){ await pbsFiche(q.t, id); if (FEN.id !== id) return; }
    fenOngletsMaj(q); fenCarriereResume(q); fenBrefMaj(q);
  });
}
function fenBatir(q, o){
  const f = $("#fenetre"), eq = q.eq, s = saisonCour();
  const ms = q.act && eq ? `${s}:${eq}` : q.w ? `${q.w.s[q.w.s.length - 1][0]}:${String(q.w.s[q.w.s.length - 1][1]).split(",").pop()}` : "";
  const pos = q.g ? L("Gardien", "Goalie") : q.pos === "D" ? L("Défenseur", "Defenseman") : q.pos === "C" ? L("Centre", "Center")
    : /^(L|LW)$/.test(q.pos) ? L("Ailier gauche", "Left wing") : /^(R|RW)$/.test(q.pos) ? L("Ailier droit", "Right wing") : L("Attaquant", "Forward");
  const nais = PBS.nais?.[q.g ? "g" : "j"]?.[q.id] || PBS.nais?.j?.[q.id] || PBS.nais?.g?.[q.id];
  const age = nais ? Math.floor((Date.now() - new Date(nais + "T12:00:00")) / 3.15576e10) : null;
  const n = natInfo(q.id);
  const ligne1 = [n ? `${n.drap ? n.drap + " " : ""}${n.nom}` : "", pos, q.act && age ? `${age} ${L("ans", "years old")}` : ""].filter(Boolean).join(" · ");
  const ligne2 = q.act ? `${villeNom(eq)}${q.w ? ` · ${q.w.s.length}${L(q.w.s.length === 1 ? "re" : "e", ["st", "nd", "rd"][q.w.s.length - 1] || "th")} ${L("saison", "season")}` : ""}`
    : q.w ? `${L("Retraité", "Retired")} · ${q.w.s[0][0].slice(0, 4)}–${q.w.s[q.w.s.length - 1][0].slice(4)}` : "";
  f.innerHTML = `<div class="fen-boite"><div class="fen-bar"><button type="button" class="fen-ret">‹ ${L("Retour", "Back")}</button>
      <span class="fen-url">${urlVue(fenHashDe(q.id, "", q.n))}</span><button type="button" class="fen-pt" aria-label="${L("Partager", "Share")}">${ICO_PT}</button></div>
    <div class="wi-carte fen" data-pid="${q.id}" data-ms="${ms}" style="${eqV(eq)}">
      <header><div class="wi-hd">${wiRond({ ...q, eqs: [[eq, 1]] })}<div><b>${nomP(q.n, q.t)}</b><span>${ligne1}</span><span class="fen-l2">${ligne2}</span><span class="fen-pas"></span></div></div></header>
      ${q.act && adr10("j", q.id) ? `<a class="cl-btn sec fen-10" href="${adr10("j", q.id)}">PB Stretch Report · ${L("10 derniers matchs", "Last 10 games")} ›</a>` : ""}
      <nav class="fen-ongl" role="tablist"></nav>
      <div class="fen-panes"></div>
    </div></div>`;
  f.querySelector(".fen-ret").onclick = fenFermer;
  f.querySelector(".fen-pt").onclick = fenPartager;
  fenOngletsMaj(q);
  fenMontrer(o);
}
function fenOngletsMaj(q){
  const nav = $("#fenetre .fen-ongl"); if (!nav) return;
  nav.innerHTML = fenOnglets(q).map(([o, fr, en]) => `<button type="button" role="tab" data-fo="${o}" aria-selected="${o === FEN.o}">${L(fr, en)}</button>`).join("");
}
// L'élément d'un onglet (créé au besoin)
FEN.pane = (o) => {
  const b = $("#fenetre .fen-panes"); if (!b) return null;
  let p = b.querySelector(`.fen-pane[data-o="${o}"]`);
  if (!p){ p = document.createElement("div"); p.className = "fen-pane"; p.dataset.o = o; p.hidden = true; b.appendChild(p); }
  return p;
};
// Montre un onglet ; le remplit la 1re fois (rendre = false : la fiche qui l'appelle va le remplir elle-même)
async function fenMontrer(o, rendre = true){
  if (FEN.k === "e") return eqMontrer(o, rendre);
  const q = FEN.x; if (!q || !$("#fenetre .fen-panes")) return;
  FEN.o = o;
  document.querySelectorAll("#fenetre .fen-ongl [data-fo]").forEach(b => b.setAttribute("aria-selected", b.dataset.fo === o));
  document.querySelectorAll("#fenetre .fen-pane").forEach(p => p.hidden = p.dataset.o !== o);
  const p = FEN.pane(o); p.hidden = false;
  remplacerH(fenHashDe(q.id, o, q.n));
  if (!rendre || p.dataset.ok) return;
  p.dataset.ok = "1";
  const id = q.id;
  if (o === "apercu"){ p.innerHTML = fenApercu(q); fenCarriereResume(q); return; }
  p.innerHTML = `<div class="vide">${L("Chargement…", "Loading…")}</div>`;
  // La note (A+ à D-) de chaque fiche se calcule sur SA liste, pas sur celle de la section ouverte en dessous
  const cote = (n, inv = false) => Object.assign(COTE, { n, inv });
  // Carrière : saison régulière, séries ou total (le menu en haut de l'onglet ; même choix que PB Stats)
  if (o === "car"){ await FEN_CH.wi(); if (!fenWiT(id)) await pbsFiche(q.t, id); const t = fenWiT(id);
    if (t){ if (WIT()) await pbsFiche(t, id, WIT());
      if (FEN.x?.id !== id) return;
      if (WT()?.[t]?.[id]){ cote((t === "g" ? WT().n_gardiens : WT().n_joueurs) || 0); wiCarte(t, id); carTout(t, id, p); }
      else p.innerHTML = `<div class="vide">${L("Aucun match de séries en carrière.", "No playoff games in his career.")}</div>`;
      p.insertAdjacentHTML("afterbegin", `<div class="row fen-typ">${wiTypSel()}</div>`); } }
  else if (o === "sal"){ await FEN_CH.sal(); const k = fenSalK(id); if (k) salDna(k, p); return; }
  else if (o === "prj"){ await FEN_CH.prj(); prjDna(id, p); return; }
  else if (o === "enf"){ await FEN_CH.enf(); await enfDna(id, p); return; }
  else if (o === "gcr"){ await FEN_CH.gcr(); gcrDna(id, p); return; }
  else if (o === "arb"){ await FEN_CH.arb(); await arbDna(id, p); return; }
  else if (o === "forme"){ await FEN_CH.forme(); formeDna(id, p); return; }
  else if (o === "pwr"){ await chargerPwr(); pwrDna(id, p); return; }
  else if (o === "dev"){ await chargerDev(); devDna(id, p); return; }
  else if (o === "hof"){ await chargerHof(); hofDna(id, p); return; }
  else if (o === "duo"){ await FEN_CH.duo(); duoDna(id, p); return; }
  else if (o === "tirs"){ await pbxgJoueur(id, p); return; }
  else if (o === "dna"){ await dnaJoueur(id, p); return; }
  if (p.querySelector(".vide") && !p.querySelector(".wi-carte")) p.innerHTML = `<div class="vide">${L("Rien pour lui ici.", "Nothing for him here.")}</div>`;
}
// Partager : l'image de l'onglet ouvert (le même bouton que les fiches d'avant) ; l'Aperçu partage le lien
// ---- Le partage (Mitch, 28 nov. 2026 : « le share, c'est la screenshot de la page ouverte avec le lien », « ajoute des
// options quand tu pèses share ») : partout (la fiche, chaque section, le Gameday), un petit menu à 3 choix :
//   1. Capture de la page : TOUT ce qui est ouvert (la fiche au complet, ou la section), une bande PuckProb en bas ;
//   2. Carte PuckProb : la carte dessinée, là où elle existe ;
//   3. Juste le lien.
// Le lien est toujours l'adresse EXACTE de ce qui est ouvert (avant : puckprob.ca tout court, qui ramenait au Gameday).
const PT_PROD = "https://puckprob.ca";
// L'adresse affichée en haut d'une fiche : la vraie adresse (puckprob.ca/players/cole-caufield/)
function urlVue(h){ return (location.host || "puckprob.ca") + (rtT() ? adrPour(h) : location.pathname.replace(/index\.html$/, "") + h); }
function lienExact(){
  const base = /puckprob\.ca$/.test(location.host) ? location.origin : PT_PROD;
  return base + location.pathname.replace(/index\.html$/, "") + location.hash;
}
function ptCible(){
  if (FEN.ouvert && !$("#fenetre")?.hidden) return { el: $("#fenetre .wi-carte") || $("#fenetre .fen-boite"), titre: FEN.x?.n || "PuckProb",
    carte: $(`#fenetre .fen-pane[data-o="${FEN.o}"] [data-pt]`) };
  const sec = PT_SEC || document.querySelector('main section[role="tabpanel"]:not([hidden])') || document.querySelector("main");
  const t = (sec?.querySelector("h2")?.textContent || $('nav.tabs [aria-selected="true"]')?.textContent || "PuckProb").trim();
  return { el: sec, titre: t, carte: sec?.querySelector("[data-pt]") };
}
let PT_SEC = null, H2I_p = null;
const chargerH2I = () => H2I_p || (H2I_p = new Promise((ok, ko) => { const sc = document.createElement("script");
  sc.src = "https://cdn.jsdelivr.net/npm/html-to-image@1.11.11/dist/html-to-image.js"; sc.onload = () => ok(window.htmlToImage); sc.onerror = () => { H2I_p = null; ko(new Error("capture")); };
  document.head.appendChild(sc); }));
const PT_VIDE = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=";
// Les polices intégrées UNE fois (Mitch, 5 déc. 2026 : « le share du rapport est encore jammé ») : sans ça, chaque
// image relisait toutes les feuilles de style et réintégrait les polices ; le rapport en fait une dizaine d'un coup.
let PT_FONTS = null;
async function ptCapture(c){
  const h2i = await chargerH2I(), el = c.el;
  if (PT_FONTS == null) PT_FONTS = await h2i.getFontEmbedCSS(document.body).catch(() => "");
  // Les longues listes : on garde le haut (les téléphones refusent les images trop hautes)
  const W = Math.ceil(el.getBoundingClientRect().width), H = Math.min(Math.ceil(el.scrollHeight), 3600);
  // Le fond : celui de l'élément lui-même s'il en a un (le rapport est pâle : sur le bleu de la page, son texte foncé
  // disparaissait), sinon celui de la page
  const fe = getComputedStyle(el).backgroundColor, fond = fe && !/rgba\(.*,\s*0\)|transparent/.test(fe) ? fe : getComputedStyle(document.body).backgroundColor || "#061a33";
  // c.sys : les polices du téléphone, pas celles du site (aucune police intégrée à l'image) ; la copie dessinée les
  // utilise aussi (classe pt-sys) : la mise en page et le dessin ont les mêmes lettres, rien ne déborde (le Stretch
  // Report sur le cell de Mitch, 11 déc. 2026 : polices intégrées = image vide ; sans elles = texte qui débordait)
  const opts = { pixelRatio: 2, width: W, height: H, backgroundColor: fond, imagePlaceholder: PT_VIDE, cacheBust: false, fontEmbedCSS: c.sys ? undefined : (PT_FONTS || undefined), skipFonts: !!c.sys,
    style: Object.assign({ maxHeight: "none", overflow: "hidden", margin: "0" }, c.style || {}),
    filter: (n) => !(n.classList && (n.classList.contains("fen-bar") || n.classList.contains("pt-sec") || n.classList.contains("pt-btn") || n.id === "pt-menu" || n.classList.contains("chf"))) };
  let cv = await h2i.toCanvas(el, opts);
  // La première image sort parfois vide sur un téléphone (Mitch, 11 déc. 2026 : rien que la bande PuckProb ; un défaut
  // connu de la bibliothèque : le navigateur n'a pas fini de lire l'image intermédiaire). Une image d'une seule couleur :
  // on la refait (2 essais de plus au plus).
  const vide = (k) => { try { const g_ = k.getContext("2d"), w_ = k.width, h_ = k.height, px = (x, y) => g_.getImageData(x, y, 1, 1).data.join(",");
    const ref = px(2, 2); for (let i = 1; i < 30; i++){ if (px(Math.floor(w_ * ((i * 37) % 97) / 97), Math.floor(h_ * ((i * 53) % 89) / 89)) !== ref) return false; } return true; } catch (e) { return false; } };
  // 2e essai sans les polices intégrées, 3e sans les images (logos) : sur le cell de Mitch, l'image sortait vide deux
  // fois de suite (11 déc. 2026) ; une de ces deux pièces fait échouer le dessin au complet sur certains téléphones
  for (let essai = 0; essai < 2 && vide(cv); essai++){
    await new Promise(ok => setTimeout(ok, 250));
    const o2 = Object.assign({}, opts, { fontEmbedCSS: undefined, skipFonts: true });
    if (essai === 1){ const f0 = opts.filter; o2.filter = (n) => f0(n) && !(n.tagName === "IMG"); }
    try { cv = await h2i.toCanvas(el, o2); } catch (e) {}
  }
  // La bande PuckProb, avec le lien
  const B = 150, c2 = document.createElement("canvas"); c2.width = cv.width; c2.height = cv.height + B;
  const g = c2.getContext("2d"); g.fillStyle = "#0A2342"; g.fillRect(0, 0, c2.width, c2.height); g.drawImage(cv, 0, 0);
  g.fillStyle = "#FFB81C"; g.fillRect(0, cv.height, c2.width, 8);
  g.fillStyle = "#FFFFFF"; g.font = "italic 800 52px 'Barlow Condensed', sans-serif"; g.textBaseline = "middle"; g.fillText("PUCKPROB", 36, cv.height + 54);
  g.fillStyle = "#9FB3CB"; g.font = "600 24px Inter, system-ui, sans-serif";
  g.fillText((c.lien || lienExact()).replace(/^https?:\/\//, "").slice(0, 70), 36, cv.height + 112);
  const ty = c.jpeg ? "image/jpeg" : "image/png", bl = await new Promise(ok => c2.toBlob(ok, ty, 0.9));
  return new File([bl], "puckprob-" + (nrm(c.titre).replace(/ /g, "-").slice(0, 40) || "page") + (c.jpeg ? ".jpg" : ".png"), { type: ty });
}
let PT_PRET = null;
async function ptEnvoyerFichier(f, titre, lien){
  const texte = `${titre} · ${lien || lienExact()}`, fs = Array.isArray(f) ? f : [f];
  if (navigator.canShare?.({ files: fs })){
    try { await navigator.share({ files: fs, text: texte, title: "PuckProb" }); return "ok"; }
    catch (e){ if (e.name === "AbortError") return "ok"; if (e.name === "NotAllowedError"){ PT_PRET = { f, titre, lien }; return "encore"; } }
  }
  // Ordinateur : les images se téléchargent, le lien est copié
  fs.forEach((x, i) => setTimeout(() => { const a = document.createElement("a"); a.href = URL.createObjectURL(x); a.download = x.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }, i * 400));
  navigator.clipboard?.writeText(lien || lienExact()).catch(() => {});
  return "telecharge";
}
function ptMenu(sec){
  PT_SEC = sec || null;
  $("#pt-menu")?.remove();
  const c = ptCible();
  const m = document.createElement("div"); m.id = "pt-menu"; m.setAttribute("role", "dialog");
  m.innerHTML = `<div class="ptm-b"><b>${L("Partager", "Share")}</b><small>${c.titre}</small>
    <button type="button" data-ptm="capture"><strong>${L("Capture de la page", "Page screenshot")}</strong><span>${L("Tout ce qui est ouvert, avec le lien", "Everything that's open, with the link")}</span></button>
    ${c.carte ? `<button type="button" data-ptm="carte"><strong>${L("Carte PuckProb", "PuckProb card")}</strong><span>${L("Notre carte dessinée, avec le lien", "Our designed card, with the link")}</span></button>` : ""}
    <button type="button" data-ptm="lien"><strong>${L("Juste le lien", "Just the link")}</strong><span>${lienExact().replace(/^https?:\/\//, "")}</span></button>
    <p class="ptm-etat" hidden></p>
    <button type="button" class="ptm-x" data-ptm="x">${L("Annuler", "Cancel")}</button></div>`;
  document.body.appendChild(m);
  chargerH2I().catch(() => {});                       // la bibliothèque se charge pendant qu'on choisit
  const etat = (t) => { const e = m.querySelector(".ptm-etat"); e.hidden = !t; e.textContent = t || ""; };
  m.onclick = async (e) => {
    if (e.target === m){ m.remove(); return; }
    const b = e.target.closest("[data-ptm]"); if (!b) return;
    const k = b.dataset.ptm;
    if (k === "x"){ m.remove(); return; }
    if (k === "lien"){ m.remove();
      if (navigator.share) navigator.share({ title: c.titre, url: lienExact() }).catch(() => {});
      else navigator.clipboard?.writeText(lienExact()).then(() => toastPt(L("Lien copié", "Link copied")));
      return; }
    if (k === "carte"){ m.remove(); c.carte.click(); return; }
    if (k === "encore" && PT_PRET){ const r = await ptEnvoyerFichier(PT_PRET.f, PT_PRET.titre); if (r !== "encore"){ PT_PRET = null; m.remove(); } return; }
    if (k === "capture"){
      etat(L("Capture en cours…", "Capturing…"));
      try {
        const f = await ptCapture(c);
        const r = await ptEnvoyerFichier(f, c.titre);
        if (r === "encore"){ etat(""); b.dataset.ptm = "encore"; b.querySelector("strong").textContent = L("Image prête : touche ici pour l'envoyer", "Image ready: tap here to send it"); return; }
        if (r === "telecharge") toastPt(L("Image téléchargée, lien copié", "Image downloaded, link copied"));
        m.remove();
      } catch (err){ etat(L("La capture n'a pas marché ici. Essaie la carte ou le lien.", "The screenshot didn't work here. Try the card or the link.")); }
    }
  };
}
function toastPt(t){ const d = document.createElement("div"); d.className = "pt-toast"; d.textContent = t; document.body.appendChild(d); setTimeout(() => d.remove(), 1800); }
document.addEventListener("click", (e) => { const b = e.target.closest?.("[data-ptsec]"); if (b){ e.preventDefault(); ptMenu(b.closest('section[role="tabpanel"]')); } });
// Le bouton Partager dans l'en-tête, à côté de la loupe : partage ce qui est ouvert (le Gameday, une section)
function poserPartageTete(){
  const h = document.querySelector("header.bug"); if (!h || h.querySelector(".pt-tete")) return;
  const b = document.createElement("button"); b.type = "button"; b.className = "pt-tete"; b.setAttribute("aria-label", L("Partager", "Share"));
  b.innerHTML = ICO_PT; b.onclick = () => ptMenu();
  const l = h.querySelector(".ppf-loupe"); l ? l.after(b) : h.appendChild(b);
}
document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", () => setTimeout(poserPartageTete, 50)) : setTimeout(poserPartageTete, 50);
function fenPartager(){ ptMenu(); }
function fenPartagerLien(){
  const url = lienExact(), titre = FEN.x?.n || "PuckProb";
  if (navigator.share) navigator.share({ title: titre, url }).catch(() => {});
  else navigator.clipboard?.writeText(url).then(() => { const u = $("#fenetre .fen-url"); if (u){ const t0 = u.textContent; u.textContent = L("Lien copié", "Link copied"); setTimeout(() => u.textContent = t0, 1500); } });
}
// ---- La série : 5 niveaux, des points de ses 10 derniers matchs comparés à sa moyenne de la saison. Les mêmes seuils
// que la carte des posts (src/cartes.py joueur : chaud = 25 % au-dessus et au moins 0,5 pt par match ; froid = 25 %
// en dessous), plus les deux extrêmes.
const FEN_SERIE = [["tf", "Très froid", "Ice cold", "#3F7FD6"], ["f", "Froid", "Cold", "#7FB0EE"], ["n", "Égal à lui\u2011même", "Steady", "#8A97A8"],
                   ["c", "Chaud", "Hot", "#F2A33A"], ["tc", "Très chaud", "On fire", "#E0412F"]];
function fenSerie(q){
  const p = fenPrj(q.id), so = fenSoir(q.id);
  let B = [], A = [];
  if (p?.g?.length){ const g = p.g.slice(-10); B = g.map(x => x[0]); A = g.map(x => x[1]); }
  else if (so?.l10_goals){ B = so.l10_goals.slice(-10); A = (so.l10_assists || []).slice(-10); }
  const n = B.length; if (n < 5) return null;
  const pts = B.reduce((a, b) => a + b, 0) + A.reduce((a, b) => a + b, 0), r10 = pts / n;
  const moy = p?.pj ? (p.c?.pts || 0) / p.pj : so?.saison?.pj ? so.saison.pts / so.saison.pj : null;
  if (moy == null) return null;
  const ratio = moy > 0 ? r10 / moy : (r10 > 0 ? 2 : 1);
  const niv = ratio >= 1.6 && r10 >= 0.8 ? 4 : ratio >= 1.25 && r10 >= 0.5 ? 3 : ratio <= 0.4 ? 0 : ratio <= 0.75 ? 1 : 2;
  return { niv, ratio, moy, B, A, n, pts, b: B.reduce((a, b) => a + b, 0), a: A.reduce((a, b) => a + b, 0), pos: Math.max(0.03, Math.min(0.97, (ratio - 0.2) / 1.6)) };
}
// ---- La description : des phrases bâties avec nos chiffres du matin (aucun texte copié d'ailleurs)
function fenBref(q){
  const p = fenPrj(q.id), s = fenSal(q.id), so = fenSoir(q.id), w = q.w || (fenWiT(q.id) && WI[fenWiT(q.id)][q.id]);
  const ph = [];
  const ville = villeNom(q.eq), nb = (v) => nW(v);
  if (!q.act && w){
    const eqs = (w.eqs || []).slice(0, 4).map(([t]) => t).join(", ");
    ph.push(q.t === "g"
      ? L(`${w.s.length} saisons dans la ligue (${eqs}) : ${nb(w.r[1])} victoires, ${nb(w.w[1])} en P.B Stats DB, ${rangFr(w.rg[1])} de tous les temps.`,
          `${w.s.length} seasons in the league (${eqs}): ${nb(w.r[1])} wins, ${nb(w.w[1])} in P.B Stats DB, ${rangFr(w.rg[1])} all-time.`)
      : L(`${w.s.length} saisons dans la ligue (${eqs}) : ${nb(w.r[3])} points en ${nb(w.r[0])} matchs. Ramené à l'ère d'aujourd'hui : <b>${nb(w.w[3])} points</b>, ${rangFr(w.rg[5])} de tous les temps.`,
          `${w.s.length} seasons in the league (${eqs}): ${nb(w.r[3])} points in ${nb(w.r[0])} games. Brought to today's era: <b>${nb(w.w[3])} points</b>, ${rangFr(w.rg[5])} all-time.`));
    const best = w.s.reduce((m, r) => (q.t === "g" ? r[3] : r[5]) > (q.t === "g" ? m[3] : m[5]) ? r : m, w.s[0]);
    if (best) ph.push(q.t === "g" ? L(`Sa meilleure saison : ${best[3]} victoires en ${best[0].slice(0, 4)}-${best[0].slice(6)}.`, `Best season: ${best[3]} wins in ${best[0].slice(0, 4)}-${best[0].slice(6)}.`)
      : L(`Sa meilleure saison : ${best[5]} points en ${best[0].slice(0, 4)}-${best[0].slice(6)}.`, `Best season: ${best[5]} points in ${best[0].slice(0, 4)}-${best[0].slice(6)}.`));
    return ph.join(" ");
  }
  if (p && !q.g){
    const c = p.c || {}, ry = Math.round(p.rythme?.pts || 0);
    let ph1 = L(`<b>${c.pts} points en ${p.pj} matchs</b> (${c.b} B, ${c.a} A) avec ${ville}, un rythme de <b>${ry} points</b> sur ${PRJ.matchs || 82} matchs`,
                `<b>${c.pts} points in ${p.pj} games</b> (${c.b} G, ${c.a} A) for ${ville}, a <b>${ry}-point</b> pace over ${PRJ.matchs || 82} games`);
    if (w && w.s.length > 1 && p.pj >= 10){
      const passe = w.s.filter(r => r[0] !== WI.saison && r[2] >= 40);
      const mx = passe.length ? Math.max(...passe.map(r => r[5] / r[2] * 82)) : null;
      if (mx != null && ry > mx * 1.03) ph1 += L(", son meilleur rythme en carrière", ", the best pace of his career");
      else if (mx != null && ry < mx * 0.7) ph1 += L(`, loin de son sommet (${Math.round(mx)} sur 82)`, `, well off his peak (${Math.round(mx)} per 82)`);
    }
    ph.push(ph1 + ".");
    if (p.proj) ph.push(L(`PuckProb le projette à <b>${p.proj.pts} points</b> (${rangFr(p.rg?.pts)} de la ligue).`, `PuckProb projects him at <b>${p.proj.pts} points</b> (${rangFr(p.rg?.pts)} in the league).`));
  }
  const g = fenGcr(q.id);
  if (q.g && g) ph.push(L(`${g.pj} matchs cette saison avec ${ville}, ${sv3(g.sv)} d'arrêts (${sv3(g.xsv)} attendu)${g.gsax != null ? `, ${g.gsax >= 0 ? "+" : "−"}${n1(Math.abs(g.gsax))} buts sauvés de plus que prévu` : ""}.`,
                          `${g.pj} games this season for ${ville}, ${sv3(g.sv)} save % (${sv3(g.xsv)} expected)${g.gsax != null ? `, ${g.gsax >= 0 ? "+" : "−"}${n1(Math.abs(g.gsax))} goals saved above expected` : ""}.`));
  const se = !q.g && !FORME?.joueurs?.[String(q.id)] && fenSerie(q);       // le PB Heat % le dit mieux, plus bas
  if (se && se.niv !== 2) ph.push(L(`Il est <b>${FEN_SERIE[se.niv][1].toLowerCase()}</b> : ${se.pts} points à ses ${se.n} derniers matchs.`,
                                    `He's <b>${FEN_SERIE[se.niv][2].toLowerCase()}</b>: ${se.pts} points in his last ${se.n} games.`));
  if (s?.s && s.vrai){
    const r = s.s / s.vrai;
    const comp = r >= 2.25 ? L(`${(Math.round(r * 10) / 10).toString().replace(".", ",")} fois son vrai contrat`, `${Math.round(r * 10) / 10} times his real contract`)
      : r >= 1.85 ? L("presque le double de son vrai contrat", "nearly double his real contract") : r >= 1.15 ? L(`${Math.round((r - 1) * 100)} % de plus que son vrai contrat`, `${Math.round((r - 1) * 100)}% more than his real contract`)
      : r >= 0.87 ? L("à peu près son vrai contrat", "about what he's paid") : L(`${Math.round((1 - r) * 100)} % de moins que son vrai contrat`, `${Math.round((1 - r) * 100)}% less than his real contract`);
    ph.push(L(`Sa PB Market Value : <b>${mD(s.s)}</b>, ${comp} (${mD(s.vrai)}).`, `His PB Market Value: <b>${mD(s.s)}</b>, ${comp} (${mD(s.vrai)}).`));
  }
  const tr = fenTroph(q).filter(t => t.p >= 0.05)[0];
  if (tr) ph.push(L(`${pcTxt(tr.p)} de chances de gagner le ${tr.nom}.`, `${pcTxt(tr.p)} chance to win the ${tr.nom}.`));
  if (so){
    const pr = pred(so, D.principale, "buts");
    const g0 = (D.games || []).find(x => String(x.gameId) === String(so.gameId));
    if (pr?.p != null && g0 && !g0.result) ph.push(L(`Ce soir ${so.home ? "contre" : "à"} ${villeNom(so.opp)} : <b>${pcTxt(pr.p)}</b> de chances de marquer.`,
                                                     `Tonight ${so.home ? "vs" : "at"} ${villeNom(so.opp)}: <b>${pcTxt(pr.p)}</b> to score.`));
  }
  const pb = q.act !== false ? fenBrefPB(q) : "";
  return ph.join(" ") + (pb ? `<p class="fen-bref2">${pb}</p>` : "");
}
// La suite de l'en bref (Mitch, 20 nov. 2026 : « parle de sa streak aussi, mais un peu de tout de nos stats, un beau
// truc complet dans le même style, une suite ») : ce que chaque stat PB dit de lui, seulement quand elle a quelque
// chose à dire. Les sources manquantes sont chargées une fois, puis l'en bref est refait.
let BREF_CH = null;
function fenBrefPB(q){
  const id = String(q.id), ph = [];
  if (!BREF_CH){
    BREF_CH = Promise.all([FEN_CH.forme(), FEN_CH.enf(), FEN_CH.arb(), FEN_CH.gcr(), chargerPwr(), palmCharger(), chargerDev(), chargerHof(),
      DUO ? 1 : fetch("duos.json?v=" + (D?.date || "")).then(r => r.ok ? r.json() : null).then(d => { if (!DUO && d?.duos) DUO = d; }).catch(() => null)])
      .catch(() => null).then(() => { if (FEN.ouvert && FEN.k === "j" && String(FEN.id) === id) fenBrefMaj(q); });
  }
  // Sa forme : le PB Heat %
  const f = FORME?.joueurs?.[id];
  if (f && f.pc != null && f.pos === "G"){
    const N = FEN_SERIE[f.niv];
    ph.push(L(`Côté forme, il est <b>${N[1].toLowerCase()}</b> : <b>${pbTxt(f.pc)}</b> au PB Heat % (${rangFr(f.rg)} de la ligue), ${pct3(f.sv?.[0])} d'arrêts à ses 10 derniers matchs contre ${pct3(f.sv?.[1])} sur la saison.`,
              `Form-wise he's <b>${N[2].toLowerCase()}</b>: <b>${pbTxt(f.pc)}</b> on the PB Heat % (${rangFr(f.rg)} in the league), ${pct3(f.sv?.[0])} save % over his last 10 games vs ${pct3(f.sv?.[1])} on the season.`));
  } else if (f && f.pc != null){
    const N = FEN_SERIE[f.niv];
    ph.push(L(`Côté forme, il est <b>${N[1].toLowerCase()}</b> : <b>${pbTxt(f.pc)}</b> au PB Heat % (${rangFr(f.rg)} de la ligue), ${n1(f.pts[0])} point par match à ses 10 derniers contre ${n1(f.pts[1])} sur la saison.`,
                `Form-wise he's <b>${N[2].toLowerCase()}</b>: <b>${pbTxt(f.pc)}</b> on the PB Heat % (${rangFr(f.rg)} in the league), ${n1(f.pts[0])} points per game over his last 10 vs ${n1(f.pts[1])} on the season.`));
  }
  // Son développement (PB Dev %) : un jeune dans ses 5 premières saisons, vs son rang de repêchage
  const dv = DEV?.j?.[id];
  if (dv && dv.pg != null){
    const sens = (a, b) => a >= b ? L("plus", "more") : L("moins", "less");
    ph.push(L(`Pour un joueur ${devRep(dv).replace("repêché", "repêché en")}, il donne <b>${pbTxt(dv.pg)}</b> au PB Dev % (${rangFr(dv.rg)} des ${Object.keys(DEV.j).length} jeunes) : ${Math.round(dv.pts)} points pour ${Math.round(dv.att)} attendus à son rang, et ${n1(dv.toi)} minutes par match pour ${n1(dv.toi_att)} attendues.`,
              `For a player ${devRep(dv).replace("drafted", "drafted in")}, he's at <b>${pbTxt(dv.pg)}</b> on the PB Dev % (${rangFr(dv.rg)} of ${Object.keys(DEV.j).length} youngsters): ${Math.round(dv.pts)} points vs ${Math.round(dv.att)} expected at his slot, and ${n1(dv.toi)} minutes a game vs ${n1(dv.toi_att)} expected.`));
  }
  // Ses PB HOF Probs (35 ans et plus, ou retraité en attente)
  const hf = hofProb(id);
  if (hf) ph.push(hofAss(hf)
    ? L(`Au Temple de la renommée : assuré, <b>${hofSc(hf)} %</b> aux PB HOF Probs, ce qu'il a en plus des élus de sa position compris (${rangFr(hf.rg)} des ${HOF.joueurs.length} candidats).`,
        `Hall of Fame: a lock, <b>${hofSc(hf)}%</b> on the PB HOF Probs, counting how much more he has than those at his position already in (${rangFr(hf.rg)} of ${HOF.joueurs.length} candidates).`)
    : L(`Au Temple de la renommée : <b>${pc1(hf.p)} %</b> de chances d'y entrer un jour aux PB HOF Probs (${rangFr(hf.rg)} des ${HOF.joueurs.length} candidats).`,
        `Hall of Fame: <b>${pc1(hf.p)}%</b> chances of getting in someday on the PB HOF Probs (${rangFr(hf.rg)} of ${HOF.joueurs.length} candidates).`));
  // Le PB Power ranking de la semaine
  const pw = (q.g ? PWR?.gardiens : PWR?.joueurs)?.find(x => String(x.id) === id);
  if (pw?.rg && pw.rg <= 100) ph.push(L(`Il est ${rangFr(pw.rg)} du PB Dominance Rating ${q.g ? "des gardiens" : "des joueurs"} cette semaine${pw.dr ? ` (${pw.dr > 0 ? "+" : "−"}${Math.abs(pw.dr)})` : ""}.`,
                                        `He's ${rangFr(pw.rg)} in the ${q.g ? "goalie" : "player"} PB Dominance Rating this week${pw.dr ? ` (${pw.dr > 0 ? "+" : "−"}${Math.abs(pw.dr)})` : ""}.`));
  // Le gardien : la confiance
  const g = q.g && fenGcr(id);
  if (g?.pc != null) ph.push(L(`Au PB Goalie Confidence %, il est à <b>${pbTxt(g.pc)}</b>, ${rangFr(g.rg)} des gardiens.`, `On the PB Goalie Confidence % he's at <b>${pbTxt(g.pc)}</b>, ${rangFr(g.rg)} among goalies.`));
  // Son meilleur duo (PB Chemistry %)
  const du = (DUO?.duos || []).filter(d => d.j?.some(j => String(j[0]) === id) && d.pc != null).sort((a, b) => b.pc - a.pc)[0];
  if (du){ const o = du.j.find(j => String(j[0]) !== id);
    if (o) ph.push(L(`Son meilleur duo : avec ${o[1]}, <b>${pbTxt(du.pc)}</b> au PB Chemistry %.`, `His best duo: with ${o[1]}, <b>${pbTxt(du.pc)}</b> on the PB Chemistry %.`)); }
  // Le physique : seulement quand ça sort de l'ordinaire
  const e = !q.g && fenEnf(id);
  if (e?.pc != null && (e.pc >= 30 || e.pc <= -40)) ph.push(e.pc >= 30
    ? L(`Un gars qu'on surveille : <b>${pbTxt(e.pc)}</b> au PB Intimidation % (${rangFr(e.rg)}).`, `A guy you keep an eye on: <b>${pbTxt(e.pc)}</b> on the PB Intimidation % (${rangFr(e.rg)}).`)
    : L(`Pas un dur : ${pbTxt(e.pc)} au PB Intimidation %.`, `Not a tough guy: ${pbTxt(e.pc)} on the PB Intimidation %.`));
  // Les arbitres : seulement quand il est dans les extrêmes
  const a = fenArb(id), nA = ARB?.joueurs?.length || 0;
  // (le rang 1 = celui que les arbitres ont le plus dans le collimateur : il prend plus de pénalités qu'il en obtient, vs attendu)
  if (a?.rg && nA && (a.rg <= 40 || a.rg > nA - 40)) ph.push(a.rg <= 40
    ? L(`Les arbitres l'ont à l'œil : ${rangFr(a.rg)} au PB Ref Bias % (il prend plus de pénalités qu'attendu, et en obtient moins).`, `The refs have their eye on him: ${rangFr(a.rg)} on the PB Ref Bias % (he takes more penalties than expected, and draws fewer).`)
    : L(`Les arbitres sont de son bord : il obtient plus de pénalités qu'attendu (chouchou n° ${nA - a.rg + 1} de la ligue au PB Ref Bias %).`, `The refs are on his side: he draws more penalties than expected (the league's #${nA - a.rg + 1} favorite on the PB Ref Bias %).`));
  // Son palmarès
  const M = PALM?.joueurs?.[id];
  if (M?.length){
    const par = {}; M.forEach(([k]) => par[k] = (par[k] || 0) + 1);
    const T = PALM.trophees, l = EN ? "en" : "fr";
    ph.push(L("Au palmarès : ", "Trophy case: ") + Object.entries(par).map(([k, n]) => `${n > 1 ? n + " × " : ""}${T[k]?.nom?.[l] || k}`).join(", ") + ".");
  }
  return ph.join(" ");
}
function fenBrefMaj(q){ const d = $('#fenetre .fen-pane[data-o="apercu"] .fen-bref'); if (d){ const t = fenBref(q); if (t) d.innerHTML = t; } }
// Ses courses aux trophées (la simulation du matin)
function fenTroph(q){
  const T = D?.trophees?.trophees || {};
  return Object.entries(T).map(([k, B]) => { const i = (B?.top || []).findIndex(x => String(x.id) === q.id); return i < 0 ? null : { k, nom: TROPH[k]?.nom || k, p: B.top[i].p || 0, rg: i + 1, dp: B.top[i].dp }; })
    .filter(Boolean).sort((a, b) => b.p - a.p);
}
function fenApercu(q){
  const p = fenPrj(q.id), s = fenSal(q.id), so = fenSoir(q.id), g = fenGcr(q.id), sec = [];
  const cas = (v, lib) => `<div><b>${v}</b><span>${lib}</span></div>`;
  sec.push(`<section class="fen-s"><h3>${L("En bref", "At a glance")}</h3><div class="fen-bref">${fenBref(q) || L("Les détails arrivent…", "Details loading…")}</div></section>`);
  sec.push(newsBloc("j", q.id));
  if (p && !q.g){
    const c = p.c || {}, toi = p.toi ? `${Math.floor(p.toi)}:${String(Math.round((p.toi % 1) * 60)).padStart(2, "0")}` : "";
    sec.push(`<section class="fen-s"><h3>${L("Cette saison", "This season")} <em>${p.pj} ${L("PJ", "GP")}${toi ? " · " + toi : ""}</em></h3>
      <div class="fen-cases">${cas(c.b, L("Buts", "Goals"))}${cas(c.a, L("Passes", "Assists"))}${cas(c.pts, "Pts")}${cas(pmW(c.pm), "+/-")}${cas(c.pim, L("Pun.", "PIM"))}</div>
      ${p.proj ? `<div class="fen-duo"><div><b>${p.proj.b}-${p.proj.a}-${p.proj.pts}</b><span>${L("Projection fin de saison", "Season-end projection")}</span>
        <small>${rangFr(p.rg?.pts)} ${L("de la ligue", "in the league")} · ${L("rythme actuel", "current pace")} ${Math.round(p.rythme?.pts || 0)}</small></div>
        ${s?.s ? `<div><b>${mD(s.s)}</b><span>PB Market Value</span><small>${L("vrai contrat", "real contract")} ${s.vrai ? mD(s.vrai) : "–"} · ${rangFr(s.rg)}</small></div>` : ""}</div>` : ""}
    </section>`);
  }
  if (q.g && g){
    sec.push(`<section class="fen-s"><h3>${L("Cette saison", "This season")} <em>${g.pj} ${L("PJ", "GP")}</em></h3>
      <div class="fen-cases">${cas(sv3(g.sv), L("% arrêts", "Save %"))}${cas(sv3(g.xsv), L("attendu", "expected"))}${cas((g.gsax >= 0 ? "+" : "−") + n1(Math.abs(g.gsax || 0)), "GSAx")}${cas(Math.round(g.min || 0), "Min.")}</div>
      ${s?.s ? `<div class="fen-duo"><div><b>${mD(s.s)}</b><span>PB Market Value</span><small>${L("vrai contrat", "real contract")} ${s.vrai ? mD(s.vrai) : "–"}</small></div></div>` : ""}</section>`);
  }
  const se = !q.g && fenSerie(q);
  if (se){
    const mx = Math.max(3, ...se.B.map((b, i) => b + (se.A[i] || 0)));
    const bars = se.B.map((b, i) => { const a = se.A[i] || 0; return `<div><i class="bb" style="height:${b / mx * 100}%"></i><i class="ba" style="height:${a / mx * 100}%"></i><span>${b + a}</span></div>`; }).join("");
    const N = FEN_SERIE[se.niv];
    sec.push(`<section class="fen-s"><h3>${L(`${se.n} derniers matchs`, `Last ${se.n} games`)} <em>${se.b} ${L("B", "G")} · ${se.a} A · ${se.pts} PTS</em></h3>
      <div class="fen-barres">${bars}</div>
      ${FORME?.joueurs?.[String(q.id)] ? formeBloc(FORME.joueurs[String(q.id)]) : fenThermo(se, L(`${n1(se.pts / se.n)} pt par match à ses ${se.n} derniers, contre ${n1(se.moy)} cette saison`,
                        `${n1(se.pts / se.n)} pts per game over his last ${se.n}, vs ${n1(se.moy)} this season`))}</section>`);
  }
  if (so){
    const g0 = (D.games || []).find(x => String(x.gameId) === String(so.gameId));
    const P = [["buts", L("But", "Goal")], ["pts1", "Point"], ["tirs", L("2 tirs et +", "2+ shots")]].map(([m, lib]) => [lib, pred(so, D.principale, m)?.p]).filter(([, v]) => v != null);
    if (P.length && g0 && !g0.result){
      const h = new Date(g0.start).toLocaleTimeString(EN ? "en-CA" : "fr-CA", { hour: "numeric", minute: "2-digit" });
      sec.push(`<section class="fen-s"><h3>${L("Ce soir", "Tonight")} <em>${so.home ? "vs" : "@"} ${so.opp} · ${h}</em></h3>
        <div class="fen-cases fen-c3">${P.map(([lib, v]) => cas(`${probP1(v)}`, lib)).join("")}</div></section>`);
    }
  }
  const T = fenTroph(q);
  if (T.length) sec.push(`<section class="fen-s"><h3>${L("Courses aux trophées", "Award races")}</h3><div class="fen-tro">${T.map(t =>
    `<div>${trophEmb(t.k, 26)}<b>${probP1(t.p)}</b><span>${t.nom}</span><i class="fen-jauge"><i style="width:${Math.max(2, Math.min(100, t.p * 100 / Math.max(0.01, T[0].p) * 100 / 100)).toFixed(0)}%"></i></i><small>${rangFr(t.rg)}</small></div>`).join("")}</div></section>`);
  sec.push(`<section class="fen-s fen-carr" hidden></section>`);
  return sec.join("");
}
// Le résumé de carrière dans l'Aperçu (quand whatif.json est là) + le lien vers l'onglet Carrière
function fenCarriereResume(q){
  const el = $('#fenetre .fen-pane[data-o="apercu"] .fen-carr'), t = fenWiT(q.id); if (!el || !t) return;
  const w = WI[t][q.id];
  const lignes = w.s.slice(-6).map(r => t === "g"
    ? `<tr${r[0] === WI.saison ? ' class="cour"' : ""}><td>${r[0].slice(2, 4)}-${r[0].slice(6)}</td><td>${String(r[1]).split(",").pop()}</td><td>${r[2]}</td><td>${r[3]}</td><td>${sv3(r[4])}</td><td class="pb">${wiEr(r[6], r[2], r[5])}</td></tr>`
    : `<tr${r[0] === WI.saison ? ' class="cour"' : ""}><td>${r[0].slice(2, 4)}-${r[0].slice(6)}</td><td>${String(r[1]).split(",").pop()}</td><td>${r[2]}</td><td>${r[3]}</td><td>${r[4]}</td><td>${r[5]}</td><td class="pb">${wiEr(r[10], r[2], r[7])}</td></tr>`).join("");
  el.innerHTML = `<h3>${L("Carrière", "Career")} <em>${L("Réel · PB Era (PJ réels)", "Real · PB Era (real GP)")}</em></h3><div class="fen-tbl"><table>
    <thead><tr><th>${L("Saison", "Season")}</th><th>${L("Éq.", "Team")}</th><th>${L("PJ", "GP")}</th>${t === "g" ? `<th>${L("V", "W")}</th><th>${L("Arr%", "Sv%")}</th><th class="pb">${L("V PB", "PB W")}</th>` : `<th>${L("B", "G")}</th><th>A</th><th>PTS</th><th class="pb">PTS PB</th>`}</tr></thead>
    <tbody>${lignes}</tbody><tfoot><tr><td>${L("Carrière", "Career")}</td><td></td><td>${nW(w.r[0])}</td>${t === "g" ? `<td>${nW(w.r[1])}</td><td>${sv3(w.sv[0])}</td><td class="pb">${nW(wiWe(t, w)[1])}</td>` : `<td>${nW(w.r[1])}</td><td>${nW(w.r[2])}</td><td>${nW(w.r[3])}</td><td class="pb">${nW(wiWe(t, w)[3])}</td>`}</tr></tfoot></table></div>
    <button type="button" class="fen-plus" data-fo="car">${w.s.length > 6 ? L(`Les ${w.s.length} saisons, par équipe, les rangs de tous les temps`, `All ${w.s.length} seasons, by team, all-time ranks`) : L("Les rangs de tous les temps et le détail par équipe", "All-time ranks and the by-team detail")} ›</button>`;
  el.hidden = false;
  // Sa saison n° (« Montréal · 8e saison ») et son rang PB Stats dans le haut
  const l2 = $("#fenetre .fen-l2"), ns = w.s.length;
  if (l2 && q.act && !l2.textContent.includes("·")) l2.textContent += ` · ${ns}${L(ns === 1 ? "re" : "e", ["st", "nd", "rd"][ns - 1] || "th")} ${L("saison", "season")}`;
  const pas = $("#fenetre .fen-pas");
  if (pas && !pas.textContent) pas.innerHTML = t === "g" ? `P.B Stats DB : ${rangFr(w.rg[1])} ${L("de tous les temps (victoires)", "all-time (wins)")}` : `P.B Stats DB : ${rangFr(w.rg[5])} ${L("de tous les temps", "all-time")}`;
}
document.addEventListener("click", (e) => {
  const b = e.target.closest?.("#fenetre [data-fo]");
  if (b){ fenMontrer(b.dataset.fo); if (b.classList.contains("fen-plus")) $("#fenetre .fen-ongl")?.scrollIntoView({ block: "start" }); return; }
});
// Un lien de la carrière vers PB Stats (une équipe, une saison) : la fenêtre se ferme sur place (sans revenir en arrière,
// ce qui rouvrirait la section d'avant), l'onglet PB Stats s'ouvre, puis la fiche d'avant fait le reste (la vue, le défilement)
document.addEventListener("click", (e) => {
  if (!e.target.closest?.("#fenetre .wi-lien")) return;
  FEN.pile = []; FEN.y = null;
  remplacerH("#what-if");
  fenCacher();
  $("#t-whatif")?.click();
}, true);
document.addEventListener("keydown", (e) => {
  if (!FEN.ouvert) return;
  if (e.key === "Escape") fenFermer();
  else if (e.key === "ArrowRight" || e.key === "ArrowLeft") fenVoisin(e.key === "ArrowRight" ? 1 : -1);
});
// Glisser de côté dans la fenêtre (comme dans les popups d'avant) : à gauche = le joueur suivant de la liste d'où on
// l'a ouverte (même ordre, mêmes filtres), à droite = le précédent. La fenêtre reste sur le même onglet.
document.addEventListener("click", (e) => { const l = e.target.closest?.(".wi-l"); if (l && !l.closest("#fenetre")) FEN.ligne = l; }, true);
function fenVoisin(d){
  let v = FEN.ligne;
  if (!v || !document.contains(v)) return false;
  do { v = d > 0 ? v.nextElementSibling : v.previousElementSibling; } while (v && !(v.matches(".wi-l") && v.offsetParent !== null));
  if (!v) return false;
  const b = $("#fenetre .fen-boite");
  if (b){ b.style.transition = "transform .14s ease-in, opacity .14s ease-in"; b.style.transform = `translateX(${-d * 30}%)`; b.style.opacity = "0"; }
  const o = FEN.o;
  setTimeout(() => {
    FEN.ligne = v; FEN.garder = o;
    v.click();                                           // la fiche de la ligne -> fenCible -> la fenêtre passe à lui
    v.scrollIntoView({ block: "nearest" });
  }, 130);
  return true;
}
(function(){
  let x0 = 0, y0 = 0, ok = false;
  document.addEventListener("touchstart", (e) => {
    ok = false;
    if (!FEN.ouvert || e.touches.length !== 1 || !e.target.closest?.("#fenetre")) return;
    for (let n = e.target; n && n.id !== "fenetre"; n = n.parentElement)        // un tableau qui défile de côté garde son glissement
      if (n.scrollWidth > n.clientWidth + 2 && /auto|scroll/.test(getComputedStyle(n).overflowX)) return;
    ok = true; x0 = e.touches[0].clientX; y0 = e.touches[0].clientY;
  }, { passive: true });
  document.addEventListener("touchend", (e) => {
    if (!ok) return; ok = false;
    const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0;
    if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.5) fenVoisin(dx < 0 ? 1 : -1);
  }, { passive: true });
})();

// ==== La fenêtre équipe (Mitch, 20 nov. 2026, maquette approuvée) : même affaire que la fenêtre joueur, pour une
// équipe (#equipe/mtl[/onglet]). Le haut : le vrai logo, la fiche, le rang de division et d'association, le coach, la
// série et le PB Power ; les tuiles : séries, Coupe, projection, buts. Onglets : Aperçu (la description, les 10
// derniers matchs + le thermomètre, le prochain match, les meneurs, les trophées d'équipe), Alignement (un clic = la
// fenêtre du joueur), Contrats (la fiche Salaires d'équipe), Coach (sa fiche + sa série), Échanges, Histoire (les
// meneurs PB Stats de la concession). La forme (l10, suite, proch) vient de src/coupe.py forme_equipes().
const EQF_O = [["apercu", "Aperçu", "Overview"], ["ali", "Alignement", "Roster"], ["sal", "Contrats", "Contracts"], ["coach", "Coach", "Coach"],
               ["trx", "Échanges", "Moves"], ["tirs", "Tirs", "Shots"], ["hist", "Histoire", "History"]];
const EQF_RE = /^#(?:equipe|team)\/([a-z]{3})(?:\/(\w+))?$/i;
const eqHashDe = (t, o) => `#${EN ? "team" : "equipe"}/${t.toLowerCase()}${o && o !== "apercu" ? "/" + o : ""}`;
// « Canadiens » (le surnom) : à l'envers du dictionnaire des surnoms du coupon
const eqSurnom = (t) => (typeof EQ_MOTS !== "undefined" ? Object.entries(EQ_MOTS).find(([, x]) => x === t)?.[0] : null) || t;
const eqC = (t) => (D?.coupe?.equipes || []).find(e => e.t === t) || null;
const eqCoach = (t) => { const c = CO?.par_saison?.[coSai()]?.coachs?.filter(y => y.eq === t) || []; return c.sort((a, b) => (b.pj || 0) - (a.pj || 0))[0] || null; };
// Une fiche d'équipe d'avant (salEquipe, coachCarte) : l'onglet de la fenêtre si elle montre cette équipe ; sinon on l'ouvre
function eqCible(o, t){
  if (FEN.robot || document.documentElement.classList.contains("pp-capture")) return $("#wi-modal");
  if (FEN.ouvert && FEN.k === "e" && FEN.id === t){ const p = FEN.pane(o); if (p){ eqMontrer(o, false); return p; } }
  ouvrirEquipe(t, o);
  return null;
}
function ouvrirEquipe(t, o = "apercu"){
  if (FEN.garder){ o = FEN.garder; FEN.garder = null; }
  t = String(t || "").toUpperCase(); if (!/^[A-Z]{3}$/.test(t)) return;
  const h = eqHashDe(t, o), cle = "e:" + t;
  if (FEN.ouvert && FEN.k === "e" && FEN.id === t){ remplacerH(h); eqMontrer(o); return; }
  if (FEN.ouvert && FEN.k === "e"){ fenRemplacer(cle, h); eqAfficher(t, o); return; }
  fenPousser(cle, h);                                  // fermée, ou depuis un joueur
}
// La série d'une équipe (ou de son coach) : % de points des 10 derniers matchs comparé à celui de la saison
function eqSerie(e){
  const L_ = e?.l10 || []; if (L_.length < 5) return null;
  const pts = L_.reduce((s, r) => s + (r[0] === "V" ? 2 : r[0] === "P" ? 1 : 0), 0), p10 = pts / (2 * L_.length);
  const pS = e.pj ? e.pts / (2 * e.pj) : 0.5, ratio = pS > 0 ? p10 / pS : 1;
  const niv = ratio >= 1.35 && p10 >= 0.75 ? 4 : ratio >= 1.15 && p10 >= 0.6 ? 3 : ratio <= 0.6 || p10 <= 0.25 ? 0 : ratio <= 0.85 ? 1 : 2;
  const v = L_.filter(r => r[0] === "V").length, d = L_.filter(r => r[0] === "D").length, p = L_.length - v - d;
  const pc = (x) => `${Math.round(x * 100)}${EN ? "%" : "\u00a0%"}`;
  return { niv, v, d, p, n: L_.length, pos: Math.max(0.03, Math.min(0.97, (ratio - 0.4) / 1.2)),
           pq: L(`${pc(p10)} des points possibles à ses ${L_.length} derniers, contre ${pc(pS)} cette saison`,
                 `${pc(p10)} of possible points over the last ${L_.length}, vs ${pc(pS)} this season`) };
}
const eqFiche = (v, d, p) => `${v}-${d}-${p}`;
const eqRangs = (t) => {
  const E = D?.coupe?.equipes || [], e = E.find(x => x.t === t); if (!e) return null;
  const rd = clsTri(E.filter(x => x.div === e.div)).findIndex(x => x.t === t) + 1, rc = clsTri(E.filter(x => x.conf === e.conf)).findIndex(x => x.t === t) + 1;
  return { rd, rc, div: L(...(CLS_DIV[e.div] || [e.div, e.div])), conf: e.conf === "E" ? L("l'Est", "the East") : L("l'Ouest", "the West") };
};
async function eqAfficher(t, o){
  let f = $("#fenetre");
  if (!f){ f = document.createElement("div"); f.id = "fenetre"; f.hidden = true; document.body.appendChild(f); }
  if (!FEN.ouvert) FEN.y = window.scrollY;
  FEN.ouvert = true; FEN.id = t; FEN.k = "e"; FEN.o = o;
  $("#wi-modal") && ($("#wi-modal").hidden = true);
  document.documentElement.classList.add("fen-on");
  f.hidden = false;
  f.innerHTML = `<div class="fen-boite"><div class="fen-bar"><button type="button" class="fen-ret">‹ ${L("Retour", "Back")}</button><span class="fen-url"></span></div>
    <div class="vide fen-ch">${L("Chargement de l'équipe…", "Loading team…")}</div></div>`;
  f.querySelector(".fen-ret").onclick = fenFermer;
  await Promise.all([FEN_CH.sal(), FEN_CH.prj(), FEN_CH.gcr(), chargerCoach(), chargerPwr(), palmCharger(), chargerDev(), chargerHof()]);
  if (FEN.id !== t || FEN.k !== "e") return;
  FEN.disp = false;
  // Un club disparu (pas dans la saison en cours, mais dans StatsDB Équipes) : sa page profil à lui
  if (!eqC(t)){ await chargerEqs(); if (FEN.id !== t || FEN.k !== "e") return;
    if (EQS?.lignes?.some(l => l[0] === t)){ FEN.disp = true; if (!EQD_O.some(([k]) => k === o)) o = "apercu"; eqDispBatir(t, o); return; } }
  if (!EQF_O.some(([k]) => k === o)) o = "apercu";
  eqBatir(t, o);
}
// ---- Les clubs disparus (Mitch, 27 nov. 2026 : « fais-en des pages profil pour les équipes disparues, on en a pour
// les joueurs retraités ») ---------------------------------------------------------------------------------------
// Une page comme celle d'un club d'aujourd'hui, mais au passé : ses années, sa fiche de tous les temps, ses Coupes, ce
// qu'il est devenu (et d'où il venait), ses saisons une par une (StatsDB Équipes, pbstats/e.json) et ses meneurs
// (l'onglet Histoire, le même que les autres). Pas d'alignement, de contrats, de coach, d'échanges ni de tirs : il ne
// joue plus. Les faits de chaque club (déménagement, nouveau nom, fin) sont écrits à la main ci-dessous.
// [ville fr, ville en, surnom fr, surnom en, club suivant (ou null), ce qu'il est devenu fr, en]
const EQ_DISP = {
  AFM: ["Atlanta", "Atlanta", "Flames", "Flames", "CGY", "A déménagé à Calgary en 1980 : ce sont les Flames de Calgary.", "Moved to Calgary in 1980: today's Calgary Flames."],
  ARI: ["Arizona", "Arizona", "Coyotes", "Coyotes", "UTA", "Mis en veille par la LNH en 2024 : ses joueurs et son personnel sont passés au nouveau club de l'Utah.", "Deactivated by the NHL in 2024: its players and staff moved to the new Utah club."],
  ATL: ["Atlanta", "Atlanta", "Thrashers", "Thrashers", "WPG", "A déménagé à Winnipeg en 2011 : ce sont les Jets de Winnipeg.", "Moved to Winnipeg in 2011: today's Winnipeg Jets."],
  BRK: ["Brooklyn", "Brooklyn", "Americans", "Americans", null, "Les Americans de New York sous un nouveau nom pour une dernière saison : le club a cessé ses activités en 1942.", "The New York Americans under a new name for one last season: the club suspended operations in 1942."],
  CGS: ["Californie", "California", "Golden Seals", "Golden Seals", "CLE", "A déménagé à Cleveland en 1976 : les Barons de Cleveland.", "Moved to Cleveland in 1976: the Cleveland Barons."],
  CLE: ["Cleveland", "Cleveland", "Barons", "Barons", "MNS", "Fusionné avec les North Stars du Minnesota en 1978.", "Merged with the Minnesota North Stars in 1978."],
  CLR: ["Colorado", "Colorado", "Rockies", "Rockies", "NJD", "A déménagé au New Jersey en 1982 : ce sont les Devils du New Jersey.", "Moved to New Jersey in 1982: today's New Jersey Devils."],
  DCG: ["Détroit", "Detroit", "Cougars", "Cougars", "DFL", "Renommés Falcons en 1930, puis Red Wings en 1932 : ce sont les Red Wings de Détroit.", "Renamed the Falcons in 1930, then the Red Wings in 1932: today's Detroit Red Wings."],
  DFL: ["Détroit", "Detroit", "Falcons", "Falcons", "DET", "Renommés Red Wings en 1932 : ce sont les Red Wings de Détroit.", "Renamed the Red Wings in 1932: today's Detroit Red Wings."],
  HAM: ["Hamilton", "Hamilton", "Tigers", "Tigers", null, "Les Bulldogs de Québec déménagés à Hamilton en 1920 : le club a disparu en 1925.", "The Quebec Bulldogs moved to Hamilton in 1920: the club folded in 1925."],
  HFD: ["Hartford", "Hartford", "Whalers", "Whalers", "CAR", "A déménagé en Caroline en 1997 : ce sont les Hurricanes de la Caroline.", "Moved to Carolina in 1997: today's Carolina Hurricanes."],
  KCS: ["Kansas City", "Kansas City", "Scouts", "Scouts", "CLR", "A déménagé au Colorado en 1976 (les Rockies), puis au New Jersey en 1982 : ce sont les Devils.", "Moved to Colorado in 1976 (the Rockies), then to New Jersey in 1982: today's Devils."],
  MMR: ["Montréal", "Montreal", "Maroons", "Maroons", null, "Le club a cessé ses activités en 1938.", "The club suspended operations in 1938."],
  MNS: ["Minnesota", "Minnesota", "North Stars", "North Stars", "DAL", "A déménagé à Dallas en 1993 : ce sont les Stars de Dallas.", "Moved to Dallas in 1993: today's Dallas Stars."],
  MWN: ["Montréal", "Montreal", "Wanderers", "Wanderers", null, "Leur aréna a brûlé en janvier 1918 : le club s'est retiré en pleine première saison.", "Their arena burned down in January 1918: the club withdrew in the middle of the first season."],
  NYA: ["New York", "New York", "Americans", "Americans", "BRK", "Renommés Americans de Brooklyn en 1941, pour une dernière saison.", "Renamed the Brooklyn Americans in 1941, for one last season."],
  OAK: ["Oakland", "Oakland", "Seals", "Seals", "CGS", "Renommés Golden Seals de la Californie en 1970.", "Renamed the California Golden Seals in 1970."],
  PHX: ["Phoenix", "Phoenix", "Coyotes", "Coyotes", "ARI", "Renommés Coyotes de l'Arizona en 2014.", "Renamed the Arizona Coyotes in 2014."],
  PIR: ["Pittsburgh", "Pittsburgh", "Pirates", "Pirates", "QUA", "A déménagé à Philadelphie en 1930 : les Quakers, disparus après une saison.", "Moved to Philadelphia in 1930: the Quakers, gone after one season."],
  QBD: ["Québec", "Quebec", "Bulldogs", "Bulldogs", "HAM", "A déménagé à Hamilton en 1920 : les Tigers de Hamilton.", "Moved to Hamilton in 1920: the Hamilton Tigers."],
  QUA: ["Philadelphie", "Philadelphia", "Quakers", "Quakers", null, "Les Pirates de Pittsburgh déménagés à Philadelphie : le club a cessé ses activités en 1931.", "The Pittsburgh Pirates moved to Philadelphia: the club suspended operations in 1931."],
  QUE: ["Québec", "Quebec", "Nordiques", "Nordiques", "COL", "A déménagé au Colorado en 1995 : c'est l'Avalanche du Colorado.", "Moved to Colorado in 1995: today's Colorado Avalanche."],
  SEN: ["Ottawa", "Ottawa", "Sénateurs (1917)", "Senators (1917)", "SLE", "A déménagé à St. Louis en 1934 : les Eagles, disparus après une saison. Les Sénateurs d'aujourd'hui sont un autre club, né en 1992.", "Moved to St. Louis in 1934: the Eagles, gone after one season. Today's Senators are a different club, born in 1992."],
  SLE: ["St. Louis", "St. Louis", "Eagles", "Eagles", null, "Les Sénateurs d'Ottawa déménagés à St. Louis : le club a disparu en 1935.", "The Ottawa Senators moved to St. Louis: the club folded in 1935."],
  TAN: ["Toronto", "Toronto", "Arenas", "Arenas", "TSP", "Renommés St. Patricks en 1919, puis Maple Leafs en 1927 : ce sont les Maple Leafs de Toronto.", "Renamed the St. Patricks in 1919, then the Maple Leafs in 1927: today's Toronto Maple Leafs."],
  TSP: ["Toronto", "Toronto", "St. Patricks", "St. Patricks", "TOR", "Renommés Maple Leafs en 1927 : ce sont les Maple Leafs de Toronto.", "Renamed the Maple Leafs in 1927: today's Toronto Maple Leafs."],
  WIN: ["Winnipeg", "Winnipeg", "Jets (1979)", "Jets (1979)", "PHX", "A déménagé à Phoenix en 1996 : les Coyotes. Les Jets d'aujourd'hui sont un autre club (les anciens Thrashers d'Atlanta).", "Moved to Phoenix in 1996: the Coyotes. Today's Jets are a different club (the former Atlanta Thrashers)."]
};
const EQD_O = [["apercu", "Aperçu", "Overview"], ["saisons", "Saisons", "Seasons"], ["hist", "Histoire", "History"]];
// Ses Coupes : celles du palmarès sous son code ; sinon celles de son club parent pendant ses années (les Arenas et les
// St. Patricks de Toronto, les Cougars et les Falcons de Détroit, les Sénateurs d'avant 1934 sous OTS : src/palmares.py)
const EQD_PARENT = { TAN: "TOR", TSP: "TOR", DCG: "DET", DFL: "DET", SEN: "OTS" };
function eqDispCoupes(t, ss){
  const P_ = PALM?.equipes || {};
  if (P_[t]?.length) return P_[t];
  const par = EQD_PARENT[t]; return par && P_[par] ? P_[par].filter(x => ss.includes(x)) : [];
}
// Ses saisons dans StatsDB Équipes, la valeur d'une stat, ses totaux
function eqDispDonnees(t){
  const C = {}; (EQS?.cat || []).forEach(c => C[c.k] = c.i);
  const S_ = (EQS?.lignes || []).filter(l => l[0] === t).sort((a, b) => a[1].localeCompare(b[1]));
  const v = (l, k) => C[k] == null ? null : l[3 + C[k]];
  const tot = (k) => S_.reduce((a, l) => a + (v(l, k) || 0), 0);
  return { S_, v, tot, nom: S_[S_.length - 1]?.[2] || t };
}
const eqDispNom = (t) => { const x = EQ_DISP[t]; return x ? [L(x[0], x[1]), L(x[2], x[3])] : [t, ""]; };
const eqdSai = (x) => `${x.slice(0, 4)}-${x.slice(6)}`;
function eqDispBatir(t, o){
  const f = $("#fenetre"), { S_, tot } = eqDispDonnees(t), [ville, surnom] = eqDispNom(t);
  const ss = S_.map(l => l[1]), cps = eqDispCoupes(t, ss), pj = tot("pj"), pts = tot("pts");
  const v = tot("v"), d = tot("d"), n = tot("nul"), dp = tot("dp");
  // V-D, puis les nuls (avant 2005) et les défaites en prolongation (depuis 1999) seulement s'il y en a
  const fiche = `${v}-${d}${n ? "-" + n : ""}${dp ? "-" + dp : ""}`;
  const ans = !ss.length ? "" : ss.length === 1 ? `${eqdSai(ss[0])} · 1 ${L("saison", "season")}`
    : `${eqdSai(ss[0])} ${L("à", "to")} ${eqdSai(ss[ss.length - 1])} · ${ss.length} ${L("saisons", "seasons")}`;
  const tuile = (k, v_) => `<div><small>${k}</small><b>${v_}</b></div>`;
  f.innerHTML = `<div class="fen-boite"><div class="fen-bar"><button type="button" class="fen-ret">‹ ${L("Retour", "Back")}</button>
      <span class="fen-url">${urlVue(eqHashDe(t, ""))}</span><button type="button" class="fen-pt" aria-label="${L("Partager", "Share")}">${ICO_PT}</button></div>
    <div class="wi-carte fen fen-eq" style="${eqV(t)}">
      <header class="a-logo">${cps.length ? palmRangee(cps.map(x => ["coupe", x]), PALM?.trophees) : ""}<div class="wi-hd"><div><b><small>${ville}</small>${surnom}</b><span>${ans}</span><span>${L("Fiche de tous les temps", "All-time record")} : ${fiche} · <b>${pts} pts</b></span>
        <span class="fen-chips"><i>${L("Club disparu", "Defunct club")}</i></span></div></div>
        <img class="fen-logo" src="${LOGO_URL(t, false)}" alt="" onerror="this.remove()"></header>
      <div class="wi-bio eq4">${tuile(L("Saisons", "Seasons"), ss.length)}${tuile(L("Matchs", "Games"), pj)}${tuile(L("% de points", "Points %"), pj ? pctP(pts / (2 * pj)) : "–")}${tuile(L("Coupes", "Cups"), cps.length)}</div>
      <nav class="fen-ongl" role="tablist">${EQD_O.map(([k, fr, en]) => `<button type="button" role="tab" data-fo="${k}" aria-selected="${k === o}">${L(fr, en)}</button>`).join("")}</nav>
      <div class="fen-panes"></div>
    </div></div>`;
  f.querySelector(".fen-ret").onclick = fenFermer;
  f.querySelector(".fen-pt").onclick = fenPartager;
  FEN.x = { n: `${ville} ${surnom}`.trim() };
  eqMontrer(o);
}
// Le lien vers le club d'avant ou d'après (aujourd'hui ou disparu lui aussi) : il ouvre sa page
const eqDispLien = (x) => { const nm = EQ_DISP[x] ? eqDispNom(x).join(" ") : `${villeNom(x)} ${eqSurnom(x)}`;
  return `<button type="button" class="fen-plus" data-eqdl="${x}"><img src="${LOGO_URL(x, false)}" alt="" onerror="this.remove()" style="width:22px;height:22px;vertical-align:middle;margin-right:6px">${nm} ›</button>`; };
// Le % de points d'une saison (pas une prob : 100 % est possible, donc pas pc1)
const pctP = (x) => x == null ? "–" : (x * 100).toFixed(1).replace(".", EN ? "." : ",") + (EN ? "%" : " %");
function eqDispApercu(t){
  const x = EQ_DISP[t], { S_, v, tot } = eqDispDonnees(t), sec = [];
  const avant = Object.keys(EQ_DISP).filter(k => EQ_DISP[k][4] === t);
  const pc = (l) => { const p_ = v(l, "ppct"); return p_ == null ? null : p_; };
  const avecP = S_.filter(l => pc(l) != null && (v(l, "pj") || 0) >= 10);
  const meil = [...avecP].sort((a, b) => pc(b) - pc(a))[0], pire = [...avecP].sort((a, b) => pc(a) - pc(b))[0];
  const att = [...S_].filter(l => v(l, "bpm") != null).sort((a, b) => v(b, "bpm") - v(a, "bpm"))[0];
  const fic = (l) => `${v(l, "v")}-${v(l, "d")}${v(l, "nul") ? "-" + v(l, "nul") : ""}${v(l, "dp") ? "-" + v(l, "dp") : ""}`;
  const ph = [];
  if (x) ph.push(L(x[5], x[6]));
  if (meil) ph.push(L(`Sa meilleure saison : ${eqdSai(meil[1])}, ${fic(meil)} et ${v(meil, "pts")} points (${pctP(pc(meil))} des points possibles).`,
    `Best season: ${eqdSai(meil[1])}, ${fic(meil)} and ${v(meil, "pts")} points (${pctP(pc(meil))} of possible points).`));
  if (pire && pire !== meil) ph.push(L(`Sa pire : ${eqdSai(pire[1])}, ${fic(pire)} (${pctP(pc(pire))}).`, `Worst: ${eqdSai(pire[1])}, ${fic(pire)} (${pctP(pc(pire))}).`));
  if (att) ph.push(L(`Son attaque la plus forte : ${eqdSai(att[1])}, ${v(att, "bp")} buts (${(v(att, "bpm")).toFixed(2).replace(".", ",")} par match).`,
    `Its best offense: ${eqdSai(att[1])}, ${v(att, "bp")} goals (${(v(att, "bpm")).toFixed(2)} per game).`));
  const bp = tot("bp"), bc = tot("bc");
  ph.push(L(`De tous les temps : ${bp} buts pour, ${bc} contre (${bp - bc > 0 ? "+" : bp - bc < 0 ? "−" : ""}${Math.abs(bp - bc)}).`, `All-time: ${bp} goals for, ${bc} against (${bp - bc > 0 ? "+" : bp - bc < 0 ? "−" : ""}${Math.abs(bp - bc)}).`));
  sec.push(`<section class="fen-s"><h3>${L("En bref", "At a glance")}</h3><div class="fen-bref">${ph.join(" ")}</div></section>`);
  if (avant.length || x?.[4]) sec.push(`<section class="fen-s"><h3>${L("Sa lignée", "Its lineage")}</h3>${avant.length ? `<p class="aide">${L("Avant", "Before")}</p>${avant.map(eqDispLien).join("")}` : ""}${x?.[4] ? `<p class="aide">${L("Après", "After")}</p>${eqDispLien(x[4])}` : ""}</section>`);
  sec.push(`<section class="fen-s"><button type="button" class="fen-plus" data-eqdo="saisons">${L("Ses saisons une par une", "Season by season")} ›</button><button type="button" class="fen-plus" data-eqdo="hist">${L("Ses meneurs de tous les temps", "All-time leaders")} ›</button></section>`);
  return sec.join("");
}
function eqDispSaisons(t){
  const { S_, v } = eqDispDonnees(t);
  const n_ = (x) => x == null ? "–" : x;
  const nul = S_.some(l => v(l, "nul")), dp = S_.some(l => v(l, "dp"));
  return `<section class="fen-s"><h3>${L("Ses saisons", "Its seasons")} <em>${L("saison régulière", "regular season")}</em></h3><div class="bx-tab"><table><thead><tr><th>${L("Saison", "Season")}</th><th>${L("PJ", "GP")}</th><th>V</th><th>D</th>${nul ? `<th>N</th>` : ""}${dp ? `<th>${L("DP", "OTL")}</th>` : ""}<th>PTS</th><th>%</th><th>${L("BP", "GF")}</th><th>${L("BC", "GA")}</th></tr></thead><tbody>${[...S_].reverse().map(l =>
    `<tr><td>${eqdSai(l[1])}</td><td>${n_(v(l, "pj"))}</td><td>${n_(v(l, "v"))}</td><td>${n_(v(l, "d"))}</td>${nul ? `<td>${n_(v(l, "nul"))}</td>` : ""}${dp ? `<td>${n_(v(l, "dp"))}</td>` : ""}<td><b>${n_(v(l, "pts"))}</b></td><td>${v(l, "ppct") == null ? "–" : pctP(v(l, "ppct"))}</td><td>${n_(v(l, "bp"))}</td><td>${n_(v(l, "bc"))}</td></tr>`).join("")}</tbody></table></div>
    <p class="aide">${L("Toutes ses saisons dans P.B Stats DB, Équipes.", "All its seasons in P.B Stats DB, Teams.")}</p></section>`;
}
document.addEventListener("click", (e) => {
  const a = e.target.closest?.("#fenetre [data-eqdl]"); if (a){ ouvrirEquipe(a.dataset.eqdl); return; }
  const b = e.target.closest?.("#fenetre [data-eqdo]"); if (b && FEN.k === "e") eqMontrer(b.dataset.eqdo);
});
function eqBatir(t, o){
  const f = $("#fenetre"), e = eqC(t), r = eqRangs(t), co = eqCoach(t), pw = PWR?.equipes?.find(x => x.t === t), se = eqSerie(e);
  const [v, d, p, bp, bc] = e?.fiche || [];
  const fiche = e ? `${v}-${d}-${p} · <b>${e.pts} pts</b> ${L("en", "in")} ${e.pj} ${L("matchs", "games")}` : "";
  const rangs = r ? `${rangFr(r.rd)} ${L("de la division", "in the")} ${r.div}${EN ? " division" : ""} · ${rangFr(r.rc)} ${L("de", "in")} ${r.conf}` : "";
  const N = se ? FEN_SERIE[se.niv] : null;
  const suite = e?.suite && e.suite[1] >= 2 ? ` · ${e.suite[1]} ${e.suite[0] === "V" ? L("victoires de suite", "wins in a row") : e.suite[0] === "D" ? L("défaites de suite", "losses in a row") : L("défaites en prol. de suite", "OT losses in a row")}` : "";
  const tuile = (k, v_) => `<div><small>${k}</small><b>${v_}</b></div>`;
  f.innerHTML = `<div class="fen-boite"><div class="fen-bar"><button type="button" class="fen-ret">‹ ${L("Retour", "Back")}</button>
      <span class="fen-url">${urlVue(eqHashDe(t, ""))}</span><button type="button" class="fen-pt" aria-label="${L("Partager", "Share")}">${ICO_PT}</button></div>
    <div class="wi-carte fen fen-eq" style="${eqV(t)}">
      <header class="a-logo">${PALM?.equipes?.[t]?.length ? palmRangee(PALM.equipes[t].map(s => ["coupe", s]), PALM.trophees) : ""}<div class="wi-hd"><div><b><small>${villeNom(t)}</small>${eqSurnom(t)}</b><span>${fiche}</span><span>${rangs}</span>${co ? `<span>${L("Coach", "Coach")} : ${co.id ? `<a class="co-lien" href="#coach/${co.id}" data-coach="${co.id}">${co.n}</a>` : co.n}</span>` : ""}
        <span class="fen-chips">${N ? `<i style="background:${N[3]}">${se.niv >= 3 ? "▲" : se.niv <= 1 ? "▼" : "–"} ${L(N[1], N[2])} · ${eqFiche(se.v, se.d, se.p)}</i>` : ""}${pw ? `<i>PB Dominance Rating ${pw.pc != null ? pbTxt(pw.pc) : ""} ${cent(rgC(pw.rg, PWR.equipes.length))}</i>` : ""}</span></div></div>
        <img class="fen-logo" src="${LOGO_URL(t, false)}" alt="" onerror="this.remove()"></header>
      ${e ? `<div class="wi-bio eq4">${tuile(L("Séries", "Playoffs"), probH(e.p_series))}${tuile(L("Coupe", "Cup"), probH(e.p_coupe))}${tuile("Projection", Math.round(e.proj) + " pts")}${tuile(L("Buts", "Goals"), `${bp}-${bc}`)}</div>` : ""}
      ${adr10("e", t) ? `<a class="cl-btn sec fen-10" href="${adr10("e", t)}">PB Stretch Report · ${L("10 derniers matchs", "Last 10 games")} ›</a>`
        : `<button type="button" class="cl-btn sec" data-clseq="${t}" style="margin:8px 0 4px">PB Stretch Report</button>`}
      <nav class="fen-ongl" role="tablist">${EQF_O.map(([k, fr, en]) => `<button type="button" role="tab" data-fo="${k}" aria-selected="${k === o}">${L(fr, en)}</button>`).join("")}</nav>
      <div class="fen-panes"></div>
    </div></div>`;
  f.querySelector(".fen-ret").onclick = fenFermer;
  f.querySelector(".fen-pt").onclick = fenPartager;
  FEN.x = { n: `${villeNom(t)} ${eqSurnom(t)}`.trim() };
  eqMontrer(o);
}
async function eqMontrer(o, rendre = true){
  const t = FEN.id; if (FEN.k !== "e" || !$("#fenetre .fen-panes")) return;
  FEN.o = o;
  document.querySelectorAll("#fenetre .fen-ongl [data-fo]").forEach(b => b.setAttribute("aria-selected", b.dataset.fo === o));
  document.querySelectorAll("#fenetre .fen-pane").forEach(p => p.hidden = p.dataset.o !== o);
  const p = FEN.pane(o); p.hidden = false;
  remplacerH(eqHashDe(t, o));
  if (!rendre || p.dataset.ok) return;
  p.dataset.ok = "1";
  const vide = (fr, en) => `<div class="vide">${L(fr, en)}</div>`;
  if (FEN.disp && o === "apercu"){ p.innerHTML = eqDispApercu(t); return; }
  if (FEN.disp && o === "saisons"){ p.innerHTML = eqDispSaisons(t); return; }
  if (o === "apercu"){ p.innerHTML = eqApercu(t); return; }
  if (o === "ali"){ p.innerHTML = eqAlignement(t); return; }
  p.innerHTML = vide("Chargement…", "Loading…");
  if (o === "sal"){ await FEN_CH.sal(); salEquipe(t); if (!p.querySelector(".wi-carte")) p.innerHTML = vide("Pas de contrats pour cette équipe.", "No contracts for this team."); }
  else if (o === "coach"){
    await chargerCoach(); const co = eqCoach(t);
    if (co) coachCarte(co.id);
    if (!p.querySelector(".wi-carte")) p.innerHTML = vide("Pas encore de fiche pour son coach.", "No coach card yet.");
    else { const se = eqSerie(eqC(t)); if (se) p.insertAdjacentHTML("afterbegin", `<section class="fen-s"><h3>${L("Sa série", "His streak")} <em>${L("10 derniers matchs", "last 10 games")} · ${eqFiche(se.v, se.d, se.p)}</em></h3>${eqThermo(se)}</section>`); }
  }
  else if (o === "trx"){ await chargerTrx(); p.innerHTML = eqTrx(t); }
  else if (o === "tirs"){ await pbxgEquipe(t, p); }
  else if (o === "hist"){ await wiTypDispo(); if (!PBT().eq[t]) PBT().eq[t] = await pbsGet(`eq/${t}.json`).catch(() => ({ j: [], g: [] })); if (FEN.id === t) p.innerHTML = `<div class="row fen-typ">${wiTypSel()}</div>` + eqHistoire(t); }
}
// Le thermomètre (Mitch, 20 nov. 2026 : « je comprends pas le Normal ») : le verdict en gros avec le pourquoi en
// chiffres (son rythme récent contre le sien cette saison), la barre, puis les DEUX bouts de l'échelle en petit dessous
// (avant : « Très froid » à gauche et le verdict à droite, on aurait dit une échelle de très froid à normal).
const fenThermo = (se, pq) => { const N = FEN_SERIE[se.niv];
  return `<div class="fen-serie"><div class="fs-v"><b style="color:${N[3]}">${L(N[1], N[2])}</b><span>${pq}</span></div>
    <div class="fen-therm"><i style="left:${(se.pos * 100).toFixed(0)}%"></i></div>
    <div class="fs-b"><small>${L("Très froid", "Ice cold")}</small><small>${L("Sa saison", "His season")}</small><small>${L("En feu", "On fire")}</small></div></div>`; };
const eqThermo = (se) => fenThermo(se, se.pq || "");
// Une ligne de joueur dans la fenêtre équipe : un clic ouvre sa fenêtre (Retour revient à l'équipe)
const eqLigneJ = (id, n, no, eq, pos, sous, val, lib) => `<button type="button" class="fen-lj" data-pid="${id}" style="${eqV(eq)}">${wiRond({ n, no, pos, eqs: [[eq, 1]], eq })}
  <span class="nm"><b>${n}</b><small>${sous}</small></span><span class="v"><b>${val}</b>${lib ? `<small>${lib}</small>` : ""}</span></button>`;
function eqBref(t){
  const e = eqC(t), r = eqRangs(t), se = eqSerie(e), ph = [], nom = eqSurnom(t);
  if (!e) return "";
  if (se && se.niv !== 2) ph.push(L(`Les ${nom} sont <b>${FEN_SERIE[se.niv][1].toLowerCase()}s</b> : ${se.v} victoire${se.v > 1 ? "s" : ""} à leurs ${se.n} derniers matchs (${eqFiche(se.v, se.d, se.p)}).`,
                                    `The ${nom} are <b>${FEN_SERIE[se.niv][2].toLowerCase()}</b>: ${se.v} win${se.v !== 1 ? "s" : ""} in their last ${se.n} games (${eqFiche(se.v, se.d, se.p)}).`));
  if (r) ph.push(L(`${rangFr(r.rd)} de la division ${r.div} avec ${e.pts} points en ${e.pj} matchs, PuckProb leur donne <b>${pcTxt(e.p_series)}</b> de chances de faire les séries et les projette à <b>${Math.round(e.proj)} points</b>.`,
                   `${rangFr(r.rd)} in the ${r.div} with ${e.pts} points in ${e.pj} games, PuckProb gives them a <b>${pcTxt(e.p_series)}</b> chance to make the playoffs and projects them at <b>${Math.round(e.proj)} points</b>.`));
  const J = Object.values(PRJ?.joueurs || {}).filter(x => x.eq === t).sort((a, b) => (b.c?.pts || 0) - (a.c?.pts || 0));
  if (J[0]) ph.push(L(`${J[0].n} mène l'équipe avec ${J[0].c.pts} points.`, `${J[0].n} leads the team with ${J[0].c.pts} points.`));
  if (e.p_coupe >= 0.05) ph.push(L(`Chances de gagner la Coupe : <b>${pcTxt(e.p_coupe)}</b>.`, `Cup chances: <b>${pcTxt(e.p_coupe)}</b>.`));
  // Le développement (PB Dev %) : ses recrues depuis 2014-15 vs leur rang de repêchage
  const dv = DEV?.e?.[t];
  if (dv?.pg != null){ const top = (dv.top || []).map(i => DEV.j?.[i]?.n).filter(Boolean)[0];
    ph.push(L(`Côté développement : <b>${pbTxt(dv.pg)}</b> au PB Dev % (${rangFr(dv.rg)} sur 32), ${dv.nr} recrues depuis 2014-15${top ? `, dont ${top}` : ""}.`,
              `Player development: <b>${pbTxt(dv.pg)}</b> on the PB Dev % (${rangFr(dv.rg)} of 32), ${dv.nr} rookies since 2014-15${top ? `, including ${top}` : ""}.`)); }
  return ph.join(" ");
}
function eqApercu(t){
  const e = eqC(t), sec = [], se = eqSerie(e);
  sec.push(`<section class="fen-s"><h3>${L("En bref", "At a glance")}</h3><div class="fen-bref">${eqBref(t) || L("Pas encore de données cette saison.", "No data yet this season.")}</div></section>`);
  sec.push(newsBloc("e", t));
  if (e?.l10?.length){
    const R = { V: ["V", "W", "v"], D: ["D", "L", "d"], P: ["DP", "OTL", "dp"] };
    sec.push(`<section class="fen-s"><h3>${L(`${e.l10.length} derniers matchs`, `Last ${e.l10.length} games`)}${se ? ` <em>${eqFiche(se.v, se.d, se.p)}</em>` : ""}</h3>
      <div class="fen-forme">${e.l10.map(([r, gf, ga, adv, dom]) => `<i class="${R[r][2]}" title="${dom ? "vs" : "@"} ${adv}">${L(R[r][0], R[r][1])}<small>${gf}-${ga}</small><small>${adv}</small></i>`).join("")}</div>
      ${se ? eqThermo(se) : ""}</section>`);
  }
  // Le prochain match : ce soir avec nos %, sinon la date
  const g = (D?.games || []).find(x => (x.home === t || x.away === t) && !x.result);
  if (g){
    const pr = g.preds?.[D.principale] || Object.values(g.preds || {})[0], ph = pr?.p_home;
    const h = new Date(g.start).toLocaleTimeString(EN ? "en-CA" : "fr-CA", { hour: "numeric", minute: "2-digit" });
    const moi = g.home === t, adv = moi ? g.away : g.home, pm = ph == null ? null : moi ? ph : 1 - ph;
    sec.push(`<section class="fen-s"><h3>${L("Prochain match", "Next game")} <em>${L("Ce soir", "Tonight")} · ${h}</em></h3>
      <div class="fen-pm"><div><b>${t}</b><span>${pm == null ? "" : probP1(pm)}</span></div><small>${moi ? "vs" : "@"}</small><div><b>${adv}</b><span>${pm == null ? "" : probP1(1 - pm)}</span></div></div></section>`);
  } else if (e?.proch){
    const [dt, adv, dom] = e.proch;
    sec.push(`<section class="fen-s"><h3>${L("Prochain match", "Next game")} <em>${new Date(dt + "T12:00:00").toLocaleDateString(EN ? "en-CA" : "fr-CA", { weekday: "short", day: "numeric", month: "short" })}</em></h3>
      <div class="fen-pm"><div><b>${t}</b></div><small>${dom ? "vs" : "@"}</small><div><b>${adv}</b></div></div></section>`);
  }
  // Ses meneurs : points, buts, le gardien (le plus de minutes)
  const J = Object.values(PRJ?.joueurs || {}).filter(x => x.eq === t && x.c);
  const mp = J.slice().sort((a, b) => b.c.pts - a.c.pts)[0], mb = J.slice().sort((a, b) => b.c.b - a.c.b)[0];
  const gd = (GCR?.gardiens || []).filter(x => x.eq === t).sort((a, b) => (b.min || 0) - (a.min || 0))[0];
  const men = [];
  if (mp) men.push(eqLigneJ(mp.id, mp.n, mp.no, t, mp.pos, `${mp.c.b} ${L("B", "G")} · ${mp.c.a} A · ${L("projeté", "proj.")} ${mp.proj?.pts ?? "–"}`, mp.c.pts, "pts"));
  if (mb && mb.id !== mp?.id) men.push(eqLigneJ(mb.id, mb.n, mb.no, t, mb.pos, `${L("projeté", "proj.")} ${mb.proj?.b ?? "–"} ${L("buts", "goals")}`, mb.c.b, L("buts", "goals")));
  if (gd) men.push(eqLigneJ(gd.id, gd.n, gd.no, t, "G", `${gd.pj} ${L("PJ", "GP")} · GSAx ${gd.gsax >= 0 ? "+" : "−"}${n1(Math.abs(gd.gsax || 0))}`, sv3(gd.sv), L("% arrêts", "save %")));
  if (men.length) sec.push(`<section class="fen-s"><h3>${L("Ses meneurs", "Team leaders")}</h3><div class="fen-ljs">${men.join("")}</div></section>`);
  // Les trophées d'équipe (Présidents, Jennings, Jack Adams)
  const TE = D?.coupe?.trophees_equipe || {}, tro = [];
  for (const [k, nom] of [["presidents", L("Présidents", "Presidents'")], ["jennings", "Jennings"], ["adams", "Jack Adams"]]){
    const L_ = TE[k] || [], i = L_.findIndex(x => x.t === t); if (i < 0) continue;
    tro.push({ k, nom: k === "adams" && L_[i].coach ? `${nom} · ${L_[i].coach}` : nom, p: L_[i].p || 0, rg: i + 1, mx: L_[0]?.p || 1 });
  }
  if (e?.p_presidents != null && !tro.some(x => x.nom.startsWith(L("Présidents", "Presidents'")))) tro.unshift({ k: "presidents", nom: L("Présidents", "Presidents'"), p: e.p_presidents, rg: null, mx: 1 });
  if (tro.length) sec.push(`<section class="fen-s"><h3>${L("Trophées d'équipe", "Team awards")}</h3><div class="fen-tro">${tro.map(x =>
    `<div>${trophEmb(x.k, 26)}<b>${probP1(x.p)}</b><span>${x.nom}</span><i class="fen-jauge"><i style="width:${Math.max(2, Math.min(100, x.p / Math.max(0.01, x.mx) * 100)).toFixed(0)}%"></i></i><small>${x.rg ? rangFr(x.rg) : ""}</small></div>`).join("")}</div></section>`);
  return sec.join("");
}
// L'alignement : les joueurs de la saison (projections.json), par position, puis les gardiens (gcr.json)
function eqAlignement(t){
  const J = Object.values(PRJ?.joueurs || {}).filter(x => x.eq === t && x.c).sort((a, b) => (b.c.pts - a.c.pts) || (b.pj - a.pj));
  const G = (GCR?.gardiens || []).filter(x => x.eq === t).sort((a, b) => (b.min || 0) - (a.min || 0));
  const bloc = (titre, L_) => L_.length ? `<section class="fen-s"><h3>${titre} <em>${L_.length}</em></h3><div class="fen-ljs">${L_.join("")}</div></section>` : "";
  const lj = (x) => eqLigneJ(x.id, x.n, x.no, t, x.pos, `${x.pj} ${L("PJ", "GP")} · ${x.c.b} ${L("B", "G")} · ${x.c.a} A · ${pmW(x.c.pm)}`, x.c.pts, "pts");
  return bloc(L("Attaquants", "Forwards"), J.filter(x => x.pos !== "D").map(lj)) + bloc(L("Défenseurs", "Defensemen"), J.filter(x => x.pos === "D").map(lj))
    + bloc(L("Gardiens", "Goalies"), G.map(g => eqLigneJ(g.id, g.n, g.no, t, "G", `${g.pj} ${L("PJ", "GP")} · ${Math.round(g.min || 0)} min · GSAx ${g.gsax >= 0 ? "+" : "−"}${n1(Math.abs(g.gsax || 0))}`, sv3(g.sv), L("% arrêts", "save %"))))
    || `<div class="vide">${L("Pas encore de joueurs cette saison.", "No players yet this season.")}</div>`;
}
// Ses transactions de la saison (les mêmes cartes que la section Transactions ; un clic ouvre le détail)
function eqTrx(t){
  const I = (TRX?.items || []).filter(x => (x.eqs || []).includes(t));
  if (!I.length) return `<div class="vide">${L("Aucune transaction cette saison.", "No moves this season.")}</div>`;
  const base = TRX_L.length; TRX_L.push(...I);
  return `<section class="fen-s"><h3>${L("Cette saison", "This season")} <em>${I.length}</em></h3><div class="fen-trx">${I.map((x, k) => trxCarte(x, base + k)).join("")}</div></section>`;
}
// ---- La Carrière au complet (Mitch, 27 nov. 2026 : la refonte de la page Carrière, « toutes les stats ») ----------
// Sous les tableaux habituels : chaque stat de la loupe (docs/pbstats/x/cat.json) saison par saison, avec le total de
// carrière. Les saisons passées : x/jp/<id % 64>.json (src/pbstats_plus.py, un petit fichier par paquet de joueurs) ;
// la saison en cours : x/<saison>.json (pas dans jp, elle change chaque jour). Réel ou PB Era (sur ses vrais matchs,
// comme le reste de la Carrière). Suit Saison / Séries / Total. Le tableau glisse de côté, la saison reste collée.
async function carTout(t, id, pane){
  const typ = WIT(), cat = await pbxCat(); if (!cat || !pane) return;
  const P = PBXC(), k = Number(id) % 64;
  P.jp ||= {};
  if (P.jp[k] === undefined) P.jp[k] = await pbsGet(`x/jp/${k}.json`).catch(() => null);
  const jp = P.jp[k], sC = (cat.saisons || []).slice(-1)[0];
  const cours = sC ? await pbxSaison(sC) : null;
  if (WIT() !== typ || FEN.x?.id !== id) return;
  const obj = (cols, v) => Object.fromEntries(cols.map((c, i) => [c, v?.[i]]));
  const L_ = (jp?.[t]?.[id] || []).map(([s_, eq, R, E]) => [s_, eq, obj(jp.c[t], R), obj(jp.c[t], E)]);
  const X = cours?.[t], rc = X?.r?.find(r => String(r[0]) === String(id));
  if (rc && !L_.some(l => l[0] === sC)) L_.push([sC, rc[3], obj(X.c, rc[5]), obj(X.c, rc[6])]);
  if (!L_.length) return;
  const R_ = S.carR !== "e";
  const val = (l, c) => R_ ? l[2][c.k] : (l[3][c.k] ?? l[2][c.k]);
  const cols = (cat[t] || []).filter(c => L_.some(l => val(l, c) != null));
  // Le total : une stat de compte s'additionne ; un taux, un % ou une moyenne : pondéré par les matchs
  const tot = (c) => { let s_ = 0, w = 0, n = 0; for (const l of L_){ const v = val(l, c); if (v == null) continue; n++;
    if (c.f === "n") s_ += v; else { const pj = l[2].pj || 0; s_ += v * pj; w += pj; } } return !n ? null : c.f === "n" ? s_ : w ? s_ / w : null; };
  const sz = (x) => `${x.slice(2, 4)}-${x.slice(6)}`;
  const html = `<section class="car-tout"><h3>${L("Toutes les stats", "All stats")} <em>${L("saison par saison", "season by season")}</em></h3>
    <div class="row"><div class="wir-3" role="group" aria-label="${L("Réel ou PB Era", "Real or PB Era")}">${[["r", L("Réel", "Real")], ["e", "PB Era · " + L("PJ réels", "real GP")]]
      .map(([k_, n]) => `<button type="button" data-carr="${k_}" aria-pressed="${(R_ ? "r" : "e") === k_}">${n}</button>`).join("")}</div></div>
    <div class="wi-tbl car-tbl"><table><thead><tr><th>${L("Saison", "Season")}</th><th>${L("Éq.", "Team")}</th>${cols.map(c => `<th title="${L(c.fr, c.en)}">${pbxAb(t, c)}</th>`).join("")}</tr></thead>
    <tbody>${L_.map(l => `<tr><td>${sz(l[0])}${l[0] === sC && !typ ? "†" : ""}</td><td>${String(l[1] || "").split(",").pop()}</td>${cols.map(c => `<td>${pbxF(c, val(l, c))}</td>`).join("")}</tr>`).join("")}</tbody>
    <tfoot><tr><td>${L("Carrière", "Career")}</td><td></td>${cols.map(c => `<td>${pbxF(c, tot(c))}</td>`).join("")}</tr></tfoot></table></div>
    <p>${L(`${cols.length} stats. Une stat que la ligue ne comptait pas à son époque : « – ». Glisse le tableau de côté.`, `${cols.length} stats. A stat the league didn't count in his era: "–". Swipe the table sideways.`)}</p></section>`;
  const cible = pane.querySelector(".wi-carte") || pane;
  cible.querySelector(".car-tout")?.remove();
  cible.insertAdjacentHTML("beforeend", html);
}
document.addEventListener("click", (e) => {
  const b = e.target.closest?.("[data-carr]"); if (!b) return;
  S.carR = b.dataset.carr;
  const pane = b.closest(".fen-pane"), w = b.closest(".wi-carte");
  if (pane && w) carTout(fenWiT(w.dataset.pid) || "j", w.dataset.pid, pane);
});
// L'histoire : les meneurs PB Stats de la concession (docs/pbstats/eq/<équipe>.json : [id, nom, pos, PJ, de, à, pts PB,
// pts, buts PB, passes PB, buts, passes, n°] ; gardiens [id, nom, PJ, de, à, victoires PB, victoires, n°, ...])
function eqHistoire(t){
  const E = PBT().eq[t] || {}, J = (E.j || []).slice(0, 10), G = (E.g || []).slice(0, 3);
  if (!J.length) return `<div class="vide">${WIT() === "po" ? L("Pas encore de séries pour cette équipe.", "No playoffs yet for this team.") : L("Pas encore d'histoire pour cette équipe.", "No history yet for this team.")}</div>`;
  const lj = J.map(r => eqLigneJ(r[0], r[1], r[12], t, r[2], `${r[4]}–${r[5]} · ${nW(r[3])} ${L("PJ", "GP")} · ${L("réel", "real")} ${nW(r[7])} pts`, nW(r[6]), L("pts PB", "PB pts")));
  const lg = G.map(r => eqLigneJ(r[0], r[1], r[7], t, "G", `${r[3]}–${r[4]} · ${nW(r[2])} ${L("PJ", "GP")} · ${L("réel", "real")} ${nW(r[6])} ${L("V", "W")}`, nW(r[5]), L("V PB", "PB W")));
  return `<section class="fen-s"><h3>${L("Les meneurs de tous les temps", "All-time leaders")} <em>P.B Stats DB</em></h3><div class="fen-ljs">${lj.join("")}</div></section>
    ${lg.length ? `<section class="fen-s"><h3>${L("Les gardiens", "Goalies")}</h3><div class="fen-ljs">${lg.join("")}</div></section>` : ""}
    <section class="fen-s"><button type="button" class="fen-plus fen-pbeq" data-t="${t}">${L("Tout P.B Stats DB de l'équipe", "All of the team's P.B Stats DB")} ›</button></section>`;
}
document.addEventListener("click", (e) => {
  const j = e.target.closest?.("#fenetre .fen-lj"); if (j){ ouvrirJoueur(j.dataset.pid); return; }
  const b = e.target.closest?.("#fenetre .fen-pbeq");
  if (b){ FEN.pile = []; FEN.y = null; remplacerH("#what-if"); fenCacher();
          $("#t-whatif")?.click(); S.wiv = "eq"; S.wieq = b.dataset.t; whatif(); $("#p-whatif")?.scrollIntoView({ block: "start" }); return; }
  // Une équipe touchée ailleurs sur le site : le classement de la Coupe, les trophées d'équipe, PB Power, le classement
  if (e.target.closest?.("#fenetre, #wi-modal, button.peq, .ctrls")) return;
  const r = e.target.closest?.(".pwr-e[data-c], .cp[data-c], tr[data-eqf]");
  if (r){ const t = r.dataset.eqf || r.dataset.c; if (/^[A-Z]{3}$/.test(t || "")) ouvrirEquipe(t); }
});

// ==== Les filtres de bassin partout (Mitch, 19 nov. 2026 : « les filtres repensés partout comme PB Stats ») : la même
// section « Bassin de joueurs » que la loupe de PB Stats dans chaque liste de joueurs (PBMV, Intimidation, Projections,
// GCR, Arbitres, PB Power, agents libres) : position, nationalité, âge, matchs joués. Plusieurs positions ou pays à la
// fois ; l'âge et les matchs : un seul choix. Chaque rangée donne son résumé (data-resume) au bandeau « Filtres ».
// L'état : S.xg_<section>_<pos|nat|age|pj>. La nationalité vient de docs/nat.json, l'âge de pbstats/naissances.json
// (chargés au 1er choix). Une section l'utilise en 2 lignes : xgMaj(sec) dans sa vue, xgOk(sec, joueur) dans son filtre.
const XG = {
  sal: { pos: ["F", "D", "G"], rendre: () => salaires() }, enf: { pos: ["F", "D"], rendre: () => enforcers() },
  prj: { pos: ["F", "D"], rendre: () => projections() }, gcr: { pos: null, rendre: () => gcrOnglet() },
  arb: { pos: ["F", "D"], rendre: () => arbOnglet() }, pwr: { pos: ["F", "D", "G"], rendre: () => pwrOnglet() }, fa: { pos: null, rendre: () => faOnglet() },
  forme: { pos: null, rendre: () => formeOnglet() }, dna: { pos: null, rendre: () => dnaOnglet() }, dev: { pos: null, rendre: () => devOnglet() },
  tout: { pos: null, rendre: () => window.toutOnglet?.() },
  palm: { pos: ["F", "D", "G"], pj: false, rendre: () => palmOnglet() },
  hof: { pos: ["F", "D", "G"], pj: false, rendre: () => hofOnglet() } };
const XG_NAT = ["CAN", "USA", "SWE", "FIN", "RUS", "CZE", "SVK", "GER", "SUI", "DEN", "LAT", "AUT", "NOR", "SLO", "BLR", "FRA"];
const XG_AGE = [["", "Tous", "All"], ["-23", "23 et -", "23 and under"], ["24-29", "24 à 29", "24 to 29"], ["30-34", "30 à 34", "30 to 34"], ["35-", "35 et +", "35 and over"]];
const XG_PJ = [["", "Tous", "All"], ["10", "10+", "10+"], ["20", "20+", "20+"], ["40", "40+", "40+"]];
const xgV = (sec, k) => S[`xg_${sec}_${k}`] || "";
const xgL = (sec, k) => xgV(sec, k).split(",").filter(Boolean);
const xgActif = (sec) => ["pos", "nat", "age", "pj"].some(k => xgV(sec, k));
const xgPos = (x) => (x.t === "g" || x.pos === "G" || x.sv != null && x.pos == null) ? "G" : x.pos === "D" ? "D" : "F";
function xgAge(id){
  const d = PBS.nais?.j?.[id] || PBS.nais?.g?.[id]; if (!d) return null;
  return Math.floor((Date.now() - new Date(d + "T12:00:00")) / 3.15576e10);
}
// Le joueur passe-t-il les filtres de cette section ? (x : id, pos ou t, pj)
function xgOk(sec, x, gardien = false){
  if (!xgActif(sec)) return true;
  const id = String(x.id ?? x.pid ?? "").replace(/[jg]$/, "");
  // Une liste de gardiens (GCR, les gardiens des projections et de PB Power) : la position ne s'applique pas
  const pos = xgL(sec, "pos"); if (!gardien && pos.length && !pos.includes(xgPos(x))) return false;
  const nat = xgL(sec, "nat"); if (nat.length){ const n = natInfo(id)?.code; if (!n || !nat.includes(n)) return false; }
  const a = xgV(sec, "age");
  if (a){ const ag = xgAge(id); if (ag == null) return false; const [lo, hi] = a.split("-"); if ((lo && ag < +lo) || (hi && ag > +hi)) return false; }
  const pj = +xgV(sec, "pj"); if (pj && (x.pj ?? x.gp ?? 0) < pj) return false;
  return true;
}
// Les rangées du bassin dans la loupe de la section (#xg-<sec>)
function xgMaj(sec){
  const el = $("#xg-" + sec); if (!el) return;
  const C = XG[sec], ch = (k, v, txt, on) => `<button type="button" class="chip" data-xg="${sec}:${k}" data-xv="${v}" aria-pressed="${!!on}">${txt}</button>`;
  const lbl = (t) => `<span class="lbl">${t}</span>`;
  const row = (k, html, res) => `<div class="row" data-resume="${res}">${html}</div>`;
  const pos = xgL(sec, "pos"), nat = xgL(sec, "nat"), age = xgV(sec, "age"), pj = xgV(sec, "pj");
  const POSN = { F: L("Avants", "Forwards"), D: L("Défenseurs", "Defensemen"), G: L("Gardiens", "Goalies") };
  const vus = S["xg_" + sec + "_natx"] ? XG_NAT : XG_NAT.slice(0, 7);
  el.innerHTML = `<div class="px-h"><span class="px-n">+</span>${L("Bassin de joueurs", "Player pool")}</div>`
    + (C.pos ? row("pos", lbl(L("Position", "Position")) + ch("pos", "", L("Tous", "All"), !pos.length) + C.pos.map(k => ch("pos", k, POSN[k], pos.includes(k))).join(""),
        pos.length ? `${L("Position", "Position")} : ${pos.map(k => POSN[k]).join(", ")}` : "") : "")
    + row("nat", lbl(L("Nationalité", "Nationality")) + ch("nat", "", L("Tous", "All"), !nat.length) + vus.map(k => ch("nat", k, k, nat.includes(k))).join("")
        + (S["xg_" + sec + "_natx"] ? "" : `<button type="button" class="chip" data-xg="${sec}:natx" data-xv="1">+</button>`), nat.length ? `${L("Nationalité", "Nationality")} : ${nat.join(", ")}` : "")
    + row("age", lbl(L("Âge", "Age")) + XG_AGE.map(([v, fr, en]) => ch("age", v, L(fr, en), age === v)).join(""),
        age ? `${L("Âge", "Age")} : ${L(...XG_AGE.find(a => a[0] === age).slice(1))}` : "")
    + (C.pj === false ? "" : row("pj", lbl(L("Matchs joués", "Games played")) + XG_PJ.map(([v, fr, en]) => ch("pj", v, L(fr, en), pj === v)).join(""),
        pj ? `${L("Matchs", "Games")} : ${pj}+` : ""));
}
document.addEventListener("click", async (e) => {
  const b = e.target.closest?.("[data-xg]"); if (!b) return;
  const [sec, k] = b.dataset.xg.split(":"), v = b.dataset.xv, cle = `xg_${sec}_${k}`;
  if (k === "natx"){ S[cle] = "1"; xgMaj(sec); return; }
  if (k === "pos" || k === "nat"){
    const l = xgL(sec, k); S[cle] = !v ? "" : (l.includes(v) ? l.filter(x => x !== v) : l.concat(v)).join(",");
  } else S[cle] = v;
  // Redessiné juste après : « Effacer » touche toutes les rangées d'un coup, elles doivent rester en place d'ici là
  clearTimeout(XG_T[sec]);
  XG_T[sec] = setTimeout(async () => {
    // Ce qu'il faut pour filtrer : les pays, les dates de naissance (une fois)
    if (xgV(sec, "nat")) await natCharger();
    if (xgV(sec, "age") && !PBS.nais) PBS.nais = await pbsGet("naissances.json").catch(() => ({ j: {}, g: {} }));
    xgMaj(sec);
    XG[sec]?.rendre();
  }, 0);
});
const XG_T = {};

// ---- Le pourquoi d'un match (Mitch, 19 nov. 2026 : « plus de pourquoi pour les probs des games » ; maquette approuvée
// le 20 nov., ordre fixe). Deux blocs au-dessus des probs du popup : « ce qui a bougé » (le % de ce matin et ce qui a
// changé depuis : gardiens confirmés, alignements) et « Pourquoi X % » : chaque facteur côte à côte, une barre qui penche
// vers l'équipe avantagée. Toujours le même ordre et aucune pondération montrée : la recette reste chez nous.
function mtPourquoi(g, v){
  const p = g.preds?.[v]; if (!p || p.p_home == null) return "";
  if (!GCR) chargerGcr().then(() => { if (MPOP) majPopMatch(); });          // les gardiens (une fois)
  const a = g.away, h = g.home, ph = p.p_home, fav = ph >= 0.5 ? h : a, pf = ph >= 0.5 ? ph : 1 - ph;
  const C = couleursDuel(a, h);
  const sec = [];
  // Ce qui a bougé depuis ce matin (seulement pour l'algo principal : c'est lui que le matin a gardé)
  const pm = g.p_matin?.p_home;
  if (v === D.principale && pm != null && Math.abs(pm - ph) >= 0.01 && !g.result){
    const avant = fav === h ? pm : 1 - pm, R = [];
    const gm = g.p_matin?.g || [], gn = (g.p_avant || {}).g || [], am = g.p_matin?.al || [], an = (g.p_avant || {}).al || [];
    if (gn.some((x, i) => x && !gm[i])) R.push(L("les gardiens partants sont confirmés", "the starting goalies are confirmed"));
    if (an.some((x, i) => x && !am[i])) R.push(L("les alignements sont sortis", "the lineups are out"));
    const A = alignDuSoir();
    for (const t of [a, h]){ const x = A?.gardiens?.[t], r = x && gcrDe(t, x.nom); if (x && /confirm/i.test(x.statut || "") && r?.gsax60 != null) R.push(`${t} : ${x.nom} ${L("dans les buts", "in net")} (${r.gsax60 >= 0 ? "+" : "−"}${Math.abs(r.gsax60).toFixed(2).replace(".", EN ? "." : ",")} ${L("but sauvé/60 vs prévu", "GSAx/60")})`); }
    const hr = g.p_matin?.t ? new Date(g.p_matin.t).toLocaleTimeString(EN ? "en-CA" : "fr-CA", { hour: "numeric", minute: "2-digit", timeZone: "America/Toronto" }) : "";
    sec.push(`<div class="mt-bouge"><b>${fav} ${pct(pf)} %</b> (${pct(avant)} % ${L("ce matin", "this morning")}${hr ? ` · ${hr}` : ""})${R.length ? " : " + R.join(" ; ") : L(" : les matchs d'hier soir et les nouvelles de la journée", " : last night's games and today's news")}.</div>`);
  }
  // Les facteurs, toujours dans cet ordre. pente : -1 (penche vers le visiteur) à +1 (vers l'équipe locale)
  const F = [], borne = (x) => Math.max(-1, Math.min(1, x || 0));
  const fo = g.forme || {};
  if (fo.away?.n && fo.home?.n){
    const fa = fo.away, fh = fo.home;
    F.push([L(`Forme · ${fh.n} derniers`, `Form · last ${fh.n}`), `${fa.v}-${fa.n - fa.v}`, `${fh.v}-${fh.n - fh.v}`, borne((fh.v / fh.n - fa.v / fa.n) * 1.6)]);
    F.push([L("Buts pour-contre", "Goals for-against"), `${fa.gf}-${fa.ga}`, `${fh.gf}-${fh.ga}`, borne(((fh.gf - fh.ga) / fh.n - (fa.gf - fa.ga) / fa.n) / 2.5)]);
  }
  const sA = eqSerie(eqC(a)), sH = eqSerie(eqC(h));
  if (sA && sH) F.push([L("Série", "Streak"), L(...FEN_SERIE[sA.niv].slice(1, 3)), L(...FEN_SERIE[sH.niv].slice(1, 3)), borne((sH.niv - sA.niv) / 4)]);
  const Al = alignDuSoir(), gA = Al?.gardiens?.[a], gH = Al?.gardiens?.[h], rA = gA && gcrDe(a, gA.nom), rH = gH && gcrDe(h, gH.nom);
  if (rA?.sv != null && rH?.sv != null){
    const nm = (x) => x.nom.split(" ").slice(-1)[0];
    F.push([L("Gardien · % d'arrêts", "Goalie · save %"), `${nm(gA)} ${sv3(rA.sv)}`, `${nm(gH)} ${sv3(rH.sv)}`, borne(((rH.gsax60 || 0) - (rA.gsax60 || 0)) * 1.2)]);
  }
  F.push([L("Domicile", "Home ice"), "", "🏠", 0.3]);
  if (g.b2b_away || g.b2b_home) F.push([L("Repos", "Rest"), g.b2b_away ? L("2e soir de suite", "2nd night") : L("reposé", "rested"), g.b2b_home ? L("2e soir de suite", "2nd night") : L("reposé", "rested"), (g.b2b_away ? 0.35 : 0) - (g.b2b_home ? 0.35 : 0)]);
  const hh = g.h2h; if (hh?.gp) F.push([L(`Duels cette saison (${hh.gp})`, `Head-to-head (${hh.gp})`), `${hh.gf_away} ${L("buts", "goals")}`, `${hh.gf_home} ${L("buts", "goals")}`, borne((hh.gf_home - hh.gf_away) / (hh.gp * 3))]);
  const eA = eqC(a), eH = eqC(h);
  if (eA?.pj && eH?.pj) F.push([L("Classement", "Standings"), `${eA.pts} pts / ${eA.pj}`, `${eH.pts} pts / ${eH.pj}`, borne((eH.pts / eH.pj - eA.pts / eA.pj) * 1.5)]);
  if (F.length){
    const ligne = ([lib, va, vh, pe]) => { const w = Math.abs(pe) * 50, c = pe > 0 ? C[1].f : C[0].f;
      return `<div class="mt-f"><div class="mt-v">${va}</div><div class="mt-mid"><small>${lib}</small><i class="mt-tug"><i style="${pe >= 0 ? "left" : "right"}:50%;width:${w.toFixed(0)}%;background:${c}"></i></i></div><div class="mt-v">${vh}</div></div>`; };
    sec.push(`<div class="mt-pq"><h3>${L("Pourquoi", "Why")} ${fav} ${pct(pf)} %</h3><p>${L("Ce qui penche d'un bord ou de l'autre (la barre va vers l'équipe avantagée)", "What leans one way or the other (the bar points to the team it favors)")}</p>
      <div class="mt-tete"><b>${a}</b><b>${h}</b></div>${F.map(ligne).join("")}</div>`);
  }
  return sec.join("");
}

// ---- Les emblèmes de trophées (Mitch, 20 nov. 2026, maquette approuvée) : un écusson PuckProb par trophée (bleu marine
// et or, une icône simple ; pas les vraies images des trophées). Partout où un trophée apparaît : les boutons de la
// section Coupe, les courses aux trophées des fenêtres joueur et équipe ; le n° 1 de chaque course porte un petit
// écusson sur son emblème de joueur dans les listes. Les mêmes dessins dans les cartes des posts (src/cartes.py).
const TROPH_ICO = {
  hof: "1",                 // le Temple de la renommée : pas d'icône, « HOF » écrit dans la bannière grise
  // Le Conn-Smythe : une étoile sur une rondelle (le joueur des séries)
  smythe: '<ellipse cx="0" cy="14" rx="22" ry="8" fill="#0A2342"/><path d="M0 -26 L7 -8 L26 -8 L11 3 L17 21 L0 10 L-17 21 L-11 3 L-26 -8 L-7 -8 Z" fill="#C8102E" stroke="#0A2342" stroke-width="3"/>',
  art: '<path d="M-22 18 L14 -22 L20 -16 L-16 24 Z" fill="#0A2342"/><rect x="-28" y="16" width="20" height="8" rx="3" fill="#0A2342"/><path d="M16 6 V22 M8 14 H24" stroke="#0A2342" stroke-width="5"/>',
  rocket: '<circle cx="0" cy="8" r="13" fill="#0A2342"/><path d="M-4 -6 C-14 -16 -6 -26 2 -30 C0 -22 10 -20 8 -8 Z" fill="#C8102E"/>',
  hart: '<path d="M0 22 C-26 4 -22 -18 -8 -18 C-2 -18 0 -12 0 -10 C0 -12 2 -18 8 -18 C22 -18 26 4 0 22 Z" fill="#C8102E"/><path d="M-6 -4 L0 6 L6 -4" stroke="#fff" stroke-width="3" fill="none"/>',
  lindsay: '<circle cx="-10" cy="-8" r="7" fill="#0A2342"/><circle cx="10" cy="-8" r="7" fill="#0A2342"/><path d="M-22 18 C-22 4 -16 0 -10 0 C-4 0 0 4 0 10 C0 4 4 0 10 0 C16 0 22 4 22 18 Z" fill="#0A2342"/>',
  norris: '<path d="M0 -24 L20 -14 L20 4 C20 16 10 22 0 26 C-10 22 -20 16 -20 4 L-20 -14 Z" fill="#0A2342"/><path d="M-7 -6 V12 H0 C8 12 10 6 10 3 C10 0 8 -6 0 -6 Z" fill="#FFB81C"/>',
  vezina: '<rect x="-18" y="-22" width="36" height="44" rx="6" fill="#0A2342"/><path d="M-10 -12 H10 M-10 -2 H10 M-10 8 H10" stroke="#FFB81C" stroke-width="3"/>',
  calder: '<path d="M0 -24 L6 -6 L24 -6 L10 4 L15 22 L0 11 L-15 22 L-10 4 L-24 -6 L-6 -6 Z" fill="#0A2342"/><circle cx="0" cy="2" r="4" fill="#FFB81C"/>',
  selke: '<path d="M-20 -8 L0 -22 L20 -8 L20 14 L0 24 L-20 14 Z" fill="none" stroke="#0A2342" stroke-width="6"/><path d="M-8 2 L-2 8 L10 -6" stroke="#0A2342" stroke-width="5" fill="none"/>',
  byng: '<path d="M-20 4 C-20 -10 -8 -20 0 -20 C8 -20 20 -10 20 4" fill="none" stroke="#0A2342" stroke-width="5"/><circle cx="0" cy="10" r="10" fill="#0A2342"/><path d="M-4 10 L0 14 L6 6" stroke="#FFB81C" stroke-width="3" fill="none"/>',
  presidents: '<path d="M-22 10 L-16 -14 L-6 0 L0 -20 L6 0 L16 -14 L22 10 Z" fill="#0A2342"/><rect x="-22" y="12" width="44" height="8" rx="2" fill="#0A2342"/>',
  jennings: '<rect x="-20" y="-18" width="17" height="36" rx="4" fill="#0A2342"/><rect x="3" y="-18" width="17" height="36" rx="4" fill="#0A2342"/>',
  adams: '<rect x="-16" y="-20" width="32" height="40" rx="3" fill="#0A2342"/><path d="M-8 -8 H8 M-8 0 H8 M-8 8 H2" stroke="#FFB81C" stroke-width="3"/><circle cx="12" cy="14" r="7" fill="#C8102E"/>',
  coupe: '<path d="M-16 -24 H16 L12 -8 C8 2 -8 2 -12 -8 Z" fill="#0A2342"/><rect x="-10" y="2" width="20" height="6" fill="#0A2342"/><rect x="-14" y="8" width="28" height="6" fill="#0A2342"/><rect x="-18" y="14" width="36" height="10" rx="2" fill="#0A2342"/>' };
// Le nom écrit DANS l'emblème (Mitch, 20 nov. : « on comprend fuck all c'est lequel ») : dès 30 px, la petite icône en
// haut et le nom en gros dessous ; plus petit (les listes), l'icône seule (le nom est écrit à côté)
const TROPH_NOM = { art: ["ART", "ROSS"], rocket: ["ROCKET", "RICHARD"], hart: ["HART"], lindsay: ["TED", "LINDSAY"], norris: ["NORRIS"],
  vezina: [L("VÉZINA", "VEZINA")], calder: ["CALDER"], selke: ["SELKE"], byng: ["LADY", "BYNG"], smythe: ["CONN", "SMYTHE"], adams: ["JACK", "ADAMS"],
  jennings: ["JEN-", "NINGS"], hof: ["HOF"], presidents: [L("PRÉSI-", "PRESI-"), L("DENTS", "DENTS'")], coupe: [L("COUPE", "STANLEY"), L("STANLEY", "CUP")] };
// La bannière d'aréna (Mitch, 21 nov. : 3 maquettes, il a choisi la bannière) : le nom au long, la saison dedans ; la
// Coupe en or, le reste en marine bordé d'or. Plus petit que 30 px : les initiales (SC, CS, AR...) ; sous 18 px, la
// bannière seule (le nom est écrit à côté). Pas de logo ni de dessin de trophée.
const TROPH_INI = { hof: "HOF", coupe: "SC", smythe: "CS", art: "AR", rocket: "RR", hart: "H", lindsay: "TL", norris: "N", vezina: "V", calder: "C", selke: "S", byng: "LB", adams: "JA", presidents: "PT", jennings: "WJ" };
// Les trophées dessinés par Mitch (4 déc. 2026, maquette « B · trophée seul » choisie) : docs/icones/trophees/<clé>.webp,
// tirés de ses images (assets/trophees/). Le trophée lui-même, la saison ou « ×N » dans une pastille or, le nom dessous.
// Le Temple de la renommée : la bague de Mitch (le même fichier, hof.webp).
const TROPH_IMG = new Set(["hof", "coupe", "smythe", "art", "rocket", "hart", "lindsay", "norris", "vezina", "calder", "selke", "byng", "presidents", "jennings", "adams"]);
const trophSrc = (k) => (PUBLIC ? "/" : "") + "icones/trophees/" + k + ".webp";
// Le trophée dans l'en-tête de sa course (PB Awards), à droite, à la place du cercle décoratif
const trTete = (k) => TROPH_IMG.has(k) ? `<img class="cp-tr-img" src="${trophSrc(k)}" alt="" decoding="async">` : "";
function trophEmb(k, taille = 28, s = null){
  if (TROPH_IMG.has(k)){
    const img = `<img class="tr-emb tr-img" src="${trophSrc(k)}" width="${taille}" height="${Math.round(taille * 1.4)}" alt="" loading="lazy" decoding="async">`;
    if (taille < 30 || s == null) return img;
    const N = (TROPH_NOM[k] || [k.toUpperCase()]).map(m => m.replace(/-$/, ""));
    const nom = k === "hof" ? L("TEMPLE", "HALL OF<br>FAME") : k === "jennings" ? "JENNINGS" : k === "presidents" ? L("PRÉSIDENTS", "PRESIDENTS'") : N.join("<br>");
    return `${img}<i class="tr-pas">${String(s).startsWith("×") || String(s).length === 4 ? s : sai2(s)}</i><u class="tr-nm">${nom}</u>`;
  }
  if (!TROPH_ICO[k]) return "";
  const c = k === "coupe", h = k === "hof";
  const bg = h ? "#A9B1BB" : c ? "#FFC23A" : "#0A2342", fg = h ? "#000" : c ? "#0A2342" : "#fff", bd = h ? "#4B525B" : c ? "#fff" : "#FFC23A";
  const F_ = "'Barlow Condensed','Arial Narrow',Arial,sans-serif";
  const ligne = (m, x, y, fs, w, coul) => `<text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="central" font-family="${F_}" font-weight="800" font-size="${fs}" fill="${coul}" textLength="${Math.min(w, m.length * fs * 0.56).toFixed(1)}" lengthAdjust="spacingAndGlyphs">${m}</text>`;
  let t = "";
  if (taille >= 30){
    const N = TROPH_NOM[k] || [k.toUpperCase()], lg = Math.max(...N.map(m => m.length)), fs = Math.min(N.length === 1 ? 26 : 24, Math.floor(62 / (0.56 * lg)));
    const yc = s ? 46 : 56;
    t = N.map((m, i) => ligne(m, 40, yc + (i - (N.length - 1) / 2) * fs * 0.95, fs, 62, fg)).join("");
    if (s) t += `<rect x="12" y="70" width="56" height="1.5" fill="${bd}" opacity=".7"/><text x="40" y="86" text-anchor="middle" font-family="${F_}" font-weight="800" font-size="${String(s).startsWith("×") ? 22 : 17}" fill="${h ? "#000" : bd}">${String(s).startsWith("×") || String(s).length === 4 ? s : sai2(s)}</text>`;
  } else if (taille >= 18){
    t = ligne(TROPH_INI[k] || "", 40, 54, 40, 60, fg);
  }
  return `<svg class="tr-emb" viewBox="0 0 80 112" width="${taille}" height="${Math.round(taille * 1.4)}" aria-hidden="true"><path d="M4 2H76V96L40 110L4 96Z" fill="${bg}" stroke="${bd}" stroke-width="${taille >= 30 ? 3 : 5}"/><rect x="4" y="10" width="72" height="3" fill="${bd}"/>${taille >= 30 ? `<rect x="4" y="16" width="72" height="1.5" fill="${bd}"/>` : ""}${t}</svg>`;
}
// Les boutons de la section Coupe (écrits dans la page) : l'écusson devant le nom
document.querySelectorAll("#f-troph .chip[data-v]").forEach(b => { if (TROPH_ICO[b.dataset.v] && !b.querySelector(".tr-emb")) b.insertAdjacentHTML("afterbegin", trophEmb(b.dataset.v, 20)); });
// Le n° 1 de chaque course : un petit écusson sur son emblème de joueur, dans toutes les listes
function trophMeneurs(){
  const T = D?.trophees?.trophees || {}, m = {};
  for (const [k, B] of Object.entries(T)){ const x = (B?.top || [])[0]; if (x?.id) (m[String(x.id)] ||= []).push(k); }
  return m;
}
let TR_MEN = null;
function trophMarquer(){
  if (!D?.trophees) return;
  TR_MEN ||= trophMeneurs();
  document.querySelectorAll(".wi-l:not([data-trm]), .fen-lj:not([data-trm])").forEach(l => {
    l.dataset.trm = "1";
    const id = String(l.dataset.id || l.dataset.pid || l.dataset.k || "").replace(/[jg]$/, ""), K = TR_MEN[id];
    const rond = l.querySelector(".wi-rond"); if (!K || !rond) return;
    rond.insertAdjacentHTML("beforeend", `<span class="tr-men" title="${L("Meneur", "Leading")} : ${K.map(k => TROPH[k]?.nom || k).join(", ")}">${trophEmb(K[0], 16)}</span>`);
  });
}
// Ses Coupes Stanley sur son emblème, en haut à gauche (Mitch, 5 déc. 2026 : « je mettrais même les SC ») : partout où
// il y a un emblème de joueur avec son id (les listes et les fiches)
function coupesMarquer(){
  if (!PALM){ if (!coupesMarquer.p) coupesMarquer.p = palmCharger().then(coupesMarquer); return; }
  document.querySelectorAll(".wi-l:not([data-scm]), .fen-lj:not([data-scm])").forEach(l => {
    l.dataset.scm = "1";
    const id = String(l.dataset.id || l.dataset.pid || l.dataset.k || "").replace(/[jg]$/, ""), rond = l.querySelector(".wi-rond");
    const n = (PALM.joueurs?.[id] || []).filter(t => t[0] === "coupe").length;
    if (!n || !rond || rond.querySelector(".tr-sc")) return;
    rond.insertAdjacentHTML("beforeend", `<span class="tr-sc" title="${L("Coupe Stanley", "Stanley Cup")} × ${n}">${trophEmb("coupe", 16)}${n > 1 ? `<b style="font:800 10px/1 var(--f-body);letter-spacing:0">${n}</b>` : ""}</span>`);
  });
}
new MutationObserver(() => { clearTimeout(trophMarquer.t); trophMarquer.t = setTimeout(() => { trophMarquer(); coupesMarquer(); }, 80); }).observe(document.documentElement, { childList: true, subtree: true });
// ---- La face et la fiche du joueur dans les popups (Mitch, 19 nov. 2026 : « la face du joueur à droite sur les
// popups » ; « ajoute la grandeur, le poids, la main, l'année, la ronde, le rang et l'équipe du repêchage pour tous les
// popups de joueur » ; maquette approuvée). Chaque popup de joueur porte data-pid (son id) et data-ms (« saison:équipe »
// de sa photo officielle) ; une seule passe les décore quand ils apparaissent. Pas de photo (un ancien joueur) : l'emblème
// reste seul, comme avant. La fiche : docs/bios.json (src/nationalites.py, le rapport « bios » de la LNH).
const saisonCour = () => { const d = new Date(), a = d.getMonth() >= 8 ? d.getFullYear() : d.getFullYear() - 1; return `${a}${a + 1}`; };
let BIOS = null, BIOS_p = null;
const biosCharger = () => BIOS_p || (BIOS_p = fetch("bios.json?v=" + (D?.date || "")).then(r => r.ok ? r.json() : {}).catch(() => ({})).then(x => (BIOS = x || {})));
const ordFr = (n, f) => EN ? `${n}${["th", "st", "nd", "rd"][(n % 100 > 10 && n % 100 < 14) ? 0 : Math.min(n % 10, 4) % 4] || "th"}` : `${n}${n === 1 ? (f ? "re" : "er") : "e"}`;
// ---- Le palmarès et les fenêtres trophée / coach (Mitch, 20 nov. 2026 : « 3 Selke = 3 emblèmes ; on clique, on tombe
// sur la page du trophée, les joueurs classés par nombre de badges ; une petite place secrète cool » ; « des pages pour
// les entraîneurs, les actifs, accessibles par leur nom, dans le même style que joueurs et équipes »)
let PALM = null, PALM_p = null;
// Les news de la fiche (Mitch, 21 nov. : « ajoute les news où il est taggé ou mentionné ; les liens du site quand c'est
// PB Wire, sinon les vrais liens des articles ») : docs/news.json (src/news.py), les plus récentes d'abord
let NEWS = null, NEWS_p = null;
const newsCharger = () => NEWS_p || (NEWS_p = fetch("news.json?v=" + (D?.date || "")).then(r => r.ok ? r.json() : {}).catch(() => ({})).then(x => (NEWS = x || {})));
function newsBloc(k, id){
  setTimeout(() => newsCharger().then(newsRemplir), 0);
  return `<section class="fen-s fen-news" data-nk="${k}" data-nid="${id}" hidden></section>`;
}
function newsLigne([q, t, l, src, w]){
  const d = new Date(w ? q.slice(0, 10) + "T12:00:00" : q), titre = w ? (t?.[EN ? "en" : "fr"] || t?.fr || "") : t;
  const quand = d.toLocaleDateString(EN ? "en-CA" : "fr-CA", { day: "numeric", month: "short" });
  const href = w ? wirePage({ jour: l }) : l;
  return `<a class="nw-l${w ? " nw-pb" : ""}" href="${href}"${w ? "" : ' target="_blank" rel="noopener"'}><span class="nw-s">${w ? "PB Wire" : src}<i>${quand}</i></span><b>${titre}</b><span class="nw-f">${w ? "›" : "↗"}</span></a>`;
}
function newsRemplir(){
  document.querySelectorAll("#fenetre .fen-news[data-nk]").forEach(sec => {
    const L_ = (NEWS?.[sec.dataset.nk]?.[sec.dataset.nid] || []).map(n => NEWS.i[n]).filter(Boolean);
    if (!L_.length){ sec.hidden = true; return; }
    const v = L_.slice(0, 5), r = L_.slice(5);
    sec.innerHTML = `<h3>News <em>${L_.length}</em></h3><div class="nw">${v.map(newsLigne).join("")}${r.length ? `<button type="button" class="cpj-plus nw-plus">${L(`${r.length} de plus`, `${r.length} more`)} ›</button>` : ""}</div>`;
    sec.hidden = false;
    const b = sec.querySelector(".nw-plus"); if (b) b.onclick = () => { b.insertAdjacentHTML("beforebegin", r.map(newsLigne).join("")); b.remove(); };
    sec.removeAttribute("data-nk");
  });
}
const palmCharger = () => PALM_p || (PALM_p = fetch("palmares.json?v=" + (D?.date || "")).then(r => r.ok ? r.json() : {}).catch(() => ({})).then(x => (PALM = x || {})));
const sai2 = (s) => String(s).length === 4 ? String(s) : `${String(s).slice(2, 4)}-${String(s).slice(6, 8)}`;
function palmEmblemes(id){
  const T = PALM?.trophees || {}, M = PALM?.joueurs?.[String(id)];
  if (!M?.length) return "";
  const ordre = ["hof", ...Object.keys(T).filter(k => k !== "hof")];
  const L_ = [...M].sort((a, b) => ordre.indexOf(a[0]) - ordre.indexOf(b[0]) || String(a[1]).localeCompare(String(b[1])));
  return palmRangee(L_, T);
}
// Tous les emblèmes, même 20 (Mitch, 20 nov. : « si y en a 20, j'en veux 20, fais ça fitter ») : plus il y en a, plus
// ils sont petits (3 rangées au plus dans le vide à droite de la plaque)
function palmRangee(L_, T){
  // Mitch, 21 nov. (Gretzky : 10 Art-Ross ne fittent pas sur un cell) : une bannière par trophée, « ×10 » dedans quand
  // il l'a gagné plus d'une fois (la saison quand c'est une seule fois) ; les saisons sont dans l'étiquette
  const G = [];
  for (const [k, s] of L_){ const g = G.find(x => x.k === k); g ? g.s.push(s) : G.push({ k, s: [s] }); }
  return `<div class="wi-palm" style="--te:40px">${G.map(({ k, s }) => `<button type="button" class="tr-b" data-troph="${k}" aria-label="${T[k]?.nom?.[EN ? "en" : "fr"] || k} : ${s.map(sai2).join(", ")}">${trophEmb(k, 40, s.length > 1 ? "×" + s.length : s[0])}</button>`).join("")}</div>`;
}
const ouvrirTrophee = (k) => fenPousser("t:" + k, "#" + (EN ? "trophy" : "trophee") + "/" + k);
const ouvrirCoach = (id) => fenPousser("c:" + id, "#coach/" + id);
document.addEventListener("click", (e) => {
  const b = e.target.closest?.(".tr-b[data-troph]"); if (b){ e.preventDefault(); e.stopPropagation(); ouvrirTrophee(b.dataset.troph); return; }
  const c = e.target.closest?.("[data-coach]"); if (c){ e.preventDefault(); e.stopPropagation(); ouvrirCoach(c.dataset.coach); }
}, true);
function fenCadre(k, id, url, corps){
  let f = $("#fenetre");
  if (!f){ f = document.createElement("div"); f.id = "fenetre"; f.hidden = true; document.body.appendChild(f); }
  if (!FEN.ouvert) FEN.y = window.scrollY;
  FEN.ouvert = true; FEN.id = id; FEN.k = k;
  $("#wi-modal") && ($("#wi-modal").hidden = true);
  document.documentElement.classList.add("fen-on");
  f.hidden = false;
  f.innerHTML = `<div class="fen-boite"><div class="fen-bar"><button type="button" class="fen-ret">‹ ${L("Retour", "Back")}</button><span class="fen-url">${urlVue(url)}</span></div>${corps}</div>`;
  f.querySelector(".fen-ret").onclick = fenFermer;
  if (!f.querySelector(".fen-pt")){ const b = document.createElement("button"); b.type = "button"; b.className = "fen-pt"; b.setAttribute("aria-label", L("Partager", "Share")); b.innerHTML = ICO_PT; b.onclick = fenPartager; f.querySelector(".fen-bar")?.appendChild(b); }
  f.scrollTop = 0;
}
// Le trophée : ce qu'il récompense en titre (pas le nom avant), puis tous ses gagnants, classés par nombre de fois
async function trophAfficher(k){
  fenCadre("t", k, "#trophee/" + k, `<div class="vide fen-ch">${L("Chargement…", "Loading…")}</div>`);
  await Promise.all([palmCharger(), FEN_CH.sal(), FEN_CH.prj(), FEN_CH.gcr()]);
  const T = PALM?.trophees?.[k]; if (!T || FEN.k !== "t" || FEN.id !== k) return;
  const l = EN ? "en" : "fr", par = new Map();
  if (k === "coupe" || k === "adams") return trophAutres(k, T);
  for (const [s, id, n, eq] of T.gagnants){
    const c = String(id || n);
    if (!par.has(c)) par.set(c, { id, n, s: [], eq });
    const x = par.get(c); x.s.push(s); x.eq = eq || x.eq;
  }
  // Le Temple de la renommée : pas un classement par nombre, la liste des intronisés, les plus récents d'abord
  const hof = k === "hof";
  const L_ = [...par.values()].sort((a, b) => (hof ? 0 : b.s.length - a.s.length) || b.s[b.s.length - 1].localeCompare(a.s[a.s.length - 1]) || a.n.localeCompare(b.n));
  let r = 0, prec = null;
  const lignes = L_.map((x, i) => {
    if (hof){ r = i + 1; } else if (x.s.length !== prec){ r = i + 1; prec = x.s.length; }
    const q = (x.id && fenQui(x.id)) || {};
    const pos = q.pos || (k === "vezina" ? "G" : k === "norris" ? "D" : "");
    const embs = x.s.map(() => trophEmb(k, 16)).join("");
    return `<button type="button" class="fen-lj tro-l" ${x.id ? `data-pid="${x.id}"` : ""} style="${eqV(q.eq || x.eq || "")}"><span class="tro-r">${r}</span>${wiRond({ n: x.n, no: q.no, pos, eqs: [[q.eq || x.eq, 1]], eq: q.eq || x.eq })}
      <span class="nm"><b>${x.n}</b>${hof ? "" : `<small>${x.s.map(sai2).join(" · ")}</small><span class="tro-embs">${embs}</span>`}</span>
      <span class="v">${hof ? `<b>${x.s[0]}</b><small>${L("intronisé", "inducted")}</small>` : `<b>${x.s.length}</b><small>${x.s.length > 1 ? L("fois", "times") : L("fois", "time")}</small>`}</span></button>`;
  }).join("");
  fenCadre("t", k, "#trophee/" + k, `<div class="wi-carte fen fen-trophee">
    <header class="tro-h"><div class="tro-e">${trophEmb(k, 86)}</div><div class="tro-t"><small>${T.nom[l]}</small><b>${T.titre[l]}</b>
      <span>${sai2(T.de)} ${L("à", "to")} ${sai2(T.a)} · ${L_.length} ${hof ? L("joueurs intronisés", "players inducted") : L("gagnants", "winners")}</span></div></header>
    <section class="fen-s"><h3>${hof ? L("Les intronisés", "The inductees") : L("Le classement", "The ranking")} <em>${hof ? L("les plus récents d'abord", "most recent first") : L("par nombre de trophées", "by number of wins")}</em></h3><div class="fen-ljs">${lignes}</div></section>
    <p class="aide" style="margin:6px 16px 16px">${hof ? L("Les joueurs intronisés depuis", "Players inducted since") : L("Les gagnants depuis", "Winners since")} ${sai2(T.de)}. ${L("Touche un joueur pour sa fiche.", "Tap a player for his card.")}</p></div>`);
}
// La Coupe (les équipes) et le Jack-Adams (les coachs) : même fenêtre, des logos au lieu des plaques
async function trophAutres(k, T){
  if (k === "adams") await chargerCoach();
  const l = EN ? "en" : "fr", par = new Map(), actifs = new Set((CO?.par_saison?.[CO?.saison]?.coachs || []).map(c => c.id));
  for (const [s, id, n, eq] of T.gagnants){
    const c = k === "coupe" ? eq : id;
    if (!c) continue;
    if (!par.has(c)) par.set(c, { c, n, s: [], eq });
    const x = par.get(c); x.s.push(s); x.eq = eq || x.eq; if (k === "coupe") x.n = NOMS_EQ[eq] || n;
  }
  const L_ = [...par.values()].sort((a, b) => b.s.length - a.s.length || b.s[b.s.length - 1].localeCompare(a.s[a.s.length - 1]));
  let r = 0, prec = null;
  const lignes = L_.map((x, i) => {
    if (x.s.length !== prec){ r = i + 1; prec = x.s.length; }
    const lien = k === "coupe" ? (NOMS_EQ[x.c] ? `data-eq="${x.c}"` : "") : (actifs.has(x.c) ? `data-coach="${x.c}"` : "");
    const ans = x.s.length > 8 ? x.s.slice(-8).map(sai2).join(" · ") + " …" : x.s.map(sai2).join(" · ");
    return `<button type="button" class="fen-lj tro-l" ${lien} style="${eqV(x.eq || "")}"><span class="tro-r">${r}</span><img class="lg" src="${LOGO(x.eq)}" alt="" style="width:38px;height:38px;object-fit:contain;flex:none">
      <span class="nm"><b>${x.n}</b><small>${ans}</small><span class="tro-embs">${x.s.map(() => trophEmb(k, 14)).join("")}</span></span>
      <span class="v"><b>${x.s.length}</b><small>${L("fois", x.s.length > 1 ? "times" : "time")}</small></span></button>`;
  }).join("");
  fenCadre("t", k, "#trophee/" + k, `<div class="wi-carte fen fen-trophee">
    <header class="tro-h"><div class="tro-e">${trophEmb(k, 86)}</div><div class="tro-t"><small>${T.nom[l]}</small><b>${T.titre[l]}</b>
      <span>${k === "coupe" ? `${T.de.slice(4)} ${L("à", "to")} ${T.a.slice(4)}` : `${sai2(T.de)} ${L("à", "to")} ${sai2(T.a)}`} · ${L_.length} ${k === "coupe" ? L("équipes", "teams") : L("coachs", "coaches")}</span></div></header>
    <section class="fen-s"><h3>${L("Le classement", "The ranking")} <em>${k === "coupe" ? L("par nombre de Coupes", "by number of Cups") : L("par nombre de trophées", "by number of wins")}</em></h3><div class="fen-ljs">${lignes}</div></section>
    ${k === "coupe" ? coupeJoueurs(T) : ""}
    <p class="aide" style="margin:6px 16px 16px">${k === "coupe" ? L("Depuis la création de la ligue.", "Since the league began.") : L("Touche un coach actif pour sa fiche.", "Tap an active coach for his card.")}</p></div>`);
  const plus = $("#fenetre .cpj-plus");
  if (plus) plus.onclick = () => { plus.insertAdjacentHTML("beforebegin", coupeLignes(T.joueurs.filter(x => x[2].length === 1), T.joueurs.length - plus.dataset.n)); plus.remove(); };
}
// Les joueurs de la Coupe (Mitch, 21 nov. : les emblèmes de Coupe sur la fiche du joueur) : classés par nombre de
// Coupes ; ceux qui en ont une seule (des centaines) attendent qu'on les demande
function coupeLignes(J, r0){
  let r = r0, prec = null;
  return J.map((x, i) => {
    const [id, n, ss, eq] = x, q = fenQui(id) || {};
    if (ss.length !== prec){ r = r0 + i + 1; prec = ss.length; }
    return `<button type="button" class="fen-lj tro-l" data-pid="${id}" style="${eqV(q.eq || eq)}"><span class="tro-r">${r}</span>${wiRond({ n, no: q.no, pos: q.pos || "", eqs: [[q.eq || eq, 1]], eq: q.eq || eq })}
      <span class="nm"><b>${n}</b><small>${ss.length > 8 ? ss.slice(-8).map(sai2).join(" · ") + " …" : ss.map(sai2).join(" · ")}</small>${ss.length > 1 ? `<span class="tro-embs">${ss.map(() => trophEmb("coupe", 14)).join("")}</span>` : ""}</span>
      <span class="v"><b>${ss.length}</b><small>${ss.length > 1 ? L("Coupes", "Cups") : L("Coupe", "Cup")}</small></span></button>`;
  }).join("");
}
function coupeJoueurs(T){
  const J = T.joueurs || [];
  if (!J.length) return "";
  const multi = J.filter(x => x[2].length > 1), un = J.length - multi.length;
  return `<section class="fen-s"><h3>${L("Les joueurs", "The players")} <em>${L("par nombre de Coupes", "by number of Cups")}</em></h3><div class="fen-ljs">${coupeLignes(multi, 0)}
    ${un ? `<button type="button" class="cpj-plus" data-n="${un}">${L(`Voir les ${un} joueurs qui en ont une`, `Show the ${un} players with one`)} ›</button>` : ""}</div>
    <p class="aide" style="margin:6px 4px 0">${L("Un joueur nommé dans la page de la finale qui finit la saison avec l'équipe championne.", "A player named in the Final's page who finished the season with the champion.")}${T.finales != null && T.finales < (new Set(T.gagnants.filter(g => +g[0].slice(4) >= 1918).map(g => g[0]))).size ? " " + L("Les vieilles finales s'ajoutent à chaque calcul.", "Older Finals are added with each update.") : ""}</p></section>`;
}
document.addEventListener("click", (e) => { const b = e.target.closest?.(".tro-l[data-eq]"); if (b){ e.preventDefault(); ouvrirEquipe(b.dataset.eq); } });
// Le coach (Mitch, 21 nov. 2026 : « je value les coachs comme les joueurs pis les teams ; cette page semblable à celle
// des joueurs ») : la plaque, ses chiffres en tuiles, puis des onglets comme la fiche joueur : Aperçu (le résumé en
// mots, ses news, son parcours), Saisons (sa fiche saison par saison), Joueurs (ce qu'ils donnent avec lui contre
// l'attendu à leur âge) et Recrues (PB Coach Dev % : ceux qui ont commencé leur carrière avec lui vs leur rang de
// repêchage). Pas de photo officielle des coachs dans les données de la ligue : le logo de son équipe.
const COF_O = [["apercu", "Aperçu", "Overview"], ["saisons", "Saisons", "Seasons"], ["impact", "Impact", "Impact"], ["recrues", "Recrues", "Rookies"]];
// Le coach : sa saison en cours, sinon sa dernière saison derrière un banc (Mitch, 28 nov. 2026 : « ajoute les coachs
// dans le finder » ; les anciens coachs aussi, leur fiche s'ouvre sur leur dernière saison)
function coachX(id){
  const S_ = CO?.par_saison || {};
  for (const sc of [CO?.saison, ...Object.keys(S_).sort().reverse()]){
    const x = S_[sc]?.coachs?.find(y => y.id === id);
    if (x) return { x, sc, ancien: sc !== CO?.saison };
  }
  return null;
}
async function coachAfficher(id, o = "apercu"){
  fenCadre("c", id, "#coach/" + id, `<div class="vide fen-ch">${L("Chargement…", "Loading…")}</div>`);
  await Promise.all([chargerCoach(), FEN_CH.sal(), FEN_CH.prj(), palmCharger(), coachsCharger(), coPhotosCharger()]);
  if (FEN.k !== "c" || FEN.id !== id) return;
  const cx = coachX(id), sc = cx?.sc, x = cx?.x;
  if (!x){ fenCadre("c", id, "#coach/" + id, `<div class="wi-carte fen"><div class="vide">${L("On n'a pas ce coach dans nos saisons.", "We don't have this coach in our seasons.")}</div></div>`); return; }
  const F = COF?.coachs?.[id], tot = coachTot(F), cups = (PALM?.coachs?.[id] || []).filter(c => c[0] === "coupe").length;
  const tuile = (k, v_) => `<div><small>${k}</small><b>${v_}</b></div>`;
  // Sa photo (Wikimedia Commons, licence libre, crédit en bas de l'Aperçu) avec le logo de son équipe en pastille ;
  // sans photo libre : le logo en grand
  const ph = CO_PH?.[id]?.fichier ? CO_PH[id] : null;
  const icone = ph ? `<span class="co-ico co-ph"><img src="/coach_photos/${id}.jpg" alt="${x.n}" onerror="this.parentNode.classList.remove('co-ph');this.src='${LOGO(x.eq)}'"><i><img src="${LOGO(x.eq)}" alt=""></i></span>`
    : `<span class="co-ico"><img src="${LOGO(x.eq)}" alt=""></span>`;
  fenCadre("c", id, "#coach/" + id, `<div class="wi-carte fen fen-co" style="${eqV(x.eq)}">
    <header><div class="wi-hd">${icone}<div><b>${nomP(x.n, "c")}</b><span>${cx.ancien ? `${L("Ancien entraîneur-chef", "Former head coach")} · ${NOMS_EQ[x.eq] || x.eq} (${sai2(sc)})` : `${L("Entraîneur-chef", "Head coach")} · ${NOMS_EQ[x.eq] || x.eq}`}</span><span>${x.nsai} ${L(x.nsai > 1 ? "saisons comme coach" : "saison comme coach", x.nsai > 1 ? "seasons as coach" : "season as coach")}</span>
      <span class="fen-chips"><i>PB Coach Boost % ${x.pc != null ? pbTxt(x.pc) : "–"}${x.rg ? ` ${cent(rgC(x.rg, CO.par_saison[sc]?.coachs?.length))}` : ""}</i>${x.dev ? `<i>PB Coach Dev % ${pbTxt(x.dev.pc)}${x.dev.rg ? ` ${cent(rgC(x.dev.rg, CO.par_saison[sc]?.coachs?.filter(y => y.dev?.rg).length))}` : ""}</i>` : ""}</span></div></div>${PALM?.coachs?.[id]?.length ? palmRangee(PALM.coachs[id], PALM.trophees) : ""}</header>
    <div class="wi-bio eq4">${!tot && cx.ancien ? tuile(L("Saisons", "Seasons"), x.nsai) + tuile(L("Dernière saison", "Last season"), sai2(sc)) + tuile(L("Dernier club", "Last team"), x.eq) + tuile(L("Coupes", "Cups"), cups)
      : tuile(L("Matchs", "Games"), tot ? tot.pj : "–") + tuile(L("Victoires", "Wins"), tot ? tot.v : "–") + tuile(L("Séries", "Playoffs"), tot ? `${tot.sv}-${tot.sd}` : "–") + tuile(L("Coupes", "Cups"), cups)}</div>
    <nav class="fen-ongl" role="tablist">${COF_O.map(([k, fr, en]) => `<button type="button" role="tab" data-co="${k}" aria-selected="${k === o}">${L(fr, en)}</button>`).join("")}</nav>
    <div class="fen-panes"></div></div>`);
  FEN.x = { n: x.n };
  $("#fenetre .fen-ongl").onclick = (e) => { const t = e.target.closest("[data-co]"); if (t) coachMontrer(id, t.dataset.co); };
  coachMontrer(id, o);
}
function coachTot(F){
  if (!F?.saisons?.length) return null;
  return F.saisons.reduce((t, r) => { t.pj += r[2] || 0; t.v += r[3] || 0; t.d += r[4] || 0; t.dp += (r[5] || 0) + (r[6] || 0); t.sv += r[9] || 0; t.sd += r[10] || 0; return t; }, { pj: 0, v: 0, d: 0, dp: 0, sv: 0, sd: 0 });
}
function coachMontrer(id, o){
  if (FEN.k !== "c" || FEN.id !== id) return;
  FEN.o = o;
  document.querySelectorAll("#fenetre .fen-ongl [data-co]").forEach(b => b.setAttribute("aria-selected", b.dataset.co === o));
  document.querySelectorAll("#fenetre .fen-pane").forEach(p => p.hidden = p.dataset.o !== o);
  const p = FEN.pane(o); p.hidden = false;
  if (p.dataset.ok) return;
  p.dataset.ok = "1";
  const cx = coachX(id), x = cx?.x; if (!x) return;
  p.innerHTML = o === "apercu" ? coachApercu(id, x) : o === "saisons" ? (coachSaisons(id) || `<div class="vide">${L("Sa fiche saison par saison arrive avec le prochain calcul.", "His season-by-season record comes with the next update.")}</div>`)
    : o === "impact" ? coachImpact(x) : coachRecrues(x);
}
function coachBref(id, x){
  const ph = [], F = COF?.coachs?.[id], tot = coachTot(F), n_ = x.n.split(" ").slice(-1)[0];
  const der = F?.saisons?.[F.saisons.length - 1], cups = (PALM?.coachs?.[id] || []).filter(c => c[0] === "coupe").map(c => sai2(c[1]));
  const adams = (PALM?.coachs?.[id] || []).filter(c => c[0] === "adams").length;
  ph.push(L(`<b>${x.nsai} saison${x.nsai > 1 ? "s" : ""}</b> derrière un banc de la LNH${tot ? `, une fiche de <b>${tot.v}-${tot.d}-${tot.dp}</b> en ${tot.pj} matchs et ${tot.sv}-${tot.sd} en séries` : ""}.`,
            `<b>${x.nsai} season${x.nsai > 1 ? "s" : ""}</b> behind an NHL bench${tot ? `, a <b>${tot.v}-${tot.d}-${tot.dp}</b> record in ${tot.pj} games and ${tot.sv}-${tot.sd} in the playoffs` : ""}.`));
  if (cups.length || adams) ph.push(L(`${cups.length ? `${cups.length > 1 ? `${cups.length} Coupes Stanley` : "La Coupe Stanley"} (${cups.join(", ")})` : ""}${cups.length && adams ? " et " : ""}${adams ? `${adams > 1 ? `${adams} trophées Jack-Adams` : cups.length ? "le trophée Jack-Adams" : "Le trophée Jack-Adams"}` : ""} à son palmarès.`,
                                     `${cups.length ? `${cups.length > 1 ? `${cups.length} Stanley Cups` : "The Stanley Cup"} (${cups.join(", ")})` : ""}${cups.length && adams ? " and " : ""}${adams ? `${adams > 1 ? `${adams} Jack Adams Awards` : cups.length ? "the Jack Adams Award" : "The Jack Adams Award"}` : ""} on his résumé.`));
  if (der && der[0] === CO.saison) ph.push(L(`Cette saison avec ${NOMS_EQ[der[1]] || der[1]} : ${der[3]}-${der[4]}-${(der[5] || 0) + (der[6] || 0)} en ${der[2]} matchs.`, `This season with ${NOMS_EQ[der[1]] || der[1]}: ${der[3]}-${der[4]}-${(der[5] || 0) + (der[6] || 0)} in ${der[2]} games.`));
  if (x.b != null){
    const cx = coachX(id), N = (cx?.sc && CO.par_saison[cx.sc].coachs.filter(y => y.b != null).length) || "–", sens = Math.abs(x.b) >= 0.5;
    const ici = (x.imp || []).filter(h => h[0] === CO.saison && h[1] === x.eq).pop();
    ph.push(L(`<b>PB Coach Boost % : ${pbTxt(x.pc)}</b> (${rangFr(x.rg)} sur ${N}${cx?.ancien ? `, en ${sai2(cx.sc)}` : ""}). ${sens ? `Son club ${x.b > 0 ? "gagne" : "perd"} <b>${n1(Math.abs(x.b))} buts par saison</b> par rapport à ce que son alignement devait donner` : "Son club fait à peu près ce que son alignement devait donner"} : ${cbB(x.jeu)} au contrôle du jeu, ${cbB(x.res)} aux résultats.${ici ? ` Cette saison, après ${ici[2]} matchs, son alignement annonçait <b>${cbB(ici[3] * ici[2] / 82)}</b> au différentiel par rapport à la moyenne ; ${NOMS_EQ[x.eq] || x.eq} est à <b>${cbB(ici[4] * ici[2] / 82)}</b>.` : ""}`,
              `<b>PB Coach Boost %: ${pbTxt(x.pc)}</b> (${rangFr(x.rg)} of ${N}${cx?.ancien ? `, in ${sai2(cx.sc)}` : ""}). ${sens ? `His club ${x.b > 0 ? "gains" : "loses"} <b>${n1(Math.abs(x.b))} goals per season</b> compared with what his roster should have produced` : "His club does about what his roster should have produced"}: ${cbB(x.jeu)} in game control, ${cbB(x.res)} in results.${ici ? ` This season, after ${ici[2]} games, his roster projected <b>${cbB(ici[3] * ici[2] / 82)}</b> in goal differential relative to average; ${NOMS_EQ[x.eq] || x.eq} is at <b>${cbB(ici[4] * ici[2] / 82)}</b>.` : ""}`));
  }
  const dv = x.dev;
  if (dv && dv.pc != null){
    const top = (dv.j || []).filter(j => j.pts > j.att)[0];
    ph.push(L(`<b>PB Coach Dev % : ${pbTxt(dv.pc)}</b> (${rangFr(dv.rg)}). ${dv.n} joueur${dv.n > 1 ? "s ont commencé leur" : " a commencé sa"} carrière avec lui : ${Math.round(dv.pts)} points en ${dv.pj} matchs avec lui, quand on en attend ${Math.round(dv.att)} de joueurs repêchés à leur rang${dv.toi ? `, et ${n1(dv.toi)} minutes par match pour ${n1(dv.toi_att)} attendues` : ""}${top ? ` (le plus beau : ${top.n}, ${Math.round(top.pts)} points pour ${Math.round(top.att)} attendus)` : ""}.`,
              `<b>PB Coach Dev %: ${pbTxt(dv.pc)}</b> (${rangFr(dv.rg)}). ${dv.n} player${dv.n > 1 ? "s" : ""} started ${dv.n > 1 ? "their careers" : "his career"} with him: ${Math.round(dv.pts)} points in ${dv.pj} games with him, versus ${Math.round(dv.att)} expected from players drafted at their slot${dv.toi ? `, and ${n1(dv.toi)} minutes a game vs ${n1(dv.toi_att)} expected` : ""}${top ? ` (best: ${top.n}, ${Math.round(top.pts)} points vs ${Math.round(top.att)} expected)` : ""}.`));
  }
  return ph.join(" ");
}
function coachApercu(id, x){
  const sec = [];
  sec.push(`<section class="fen-s"><h3>${L("En bref", "At a glance")}</h3><div class="fen-bref">${coachBref(id, x)}</div></section>`);
  sec.push(newsBloc("c", id));
  // L'équipe d'aujourd'hui : seulement pour un coach encore derrière ce banc (un ancien coach : c'est plus son équipe)
  const t = x.eq, se = coachX(id)?.ancien ? null : eqSerie(eqC(t));
  if (se) sec.push(`<section class="fen-s"><h3>${L("Son équipe", "His team")} <em>${L("10 derniers matchs", "last 10 games")} · ${eqFiche(se.v, se.d, se.p)}</em></h3>${eqThermo(se)}</section>`);
  const parcours = Object.keys(CO.par_saison).sort().reverse().map(s => [s, CO.par_saison[s].coachs?.find(y => y.id === id)]).filter(([, y]) => y);
  if (parcours.length > 1) sec.push(`<section class="fen-s"><h3>${L("Son PB Coach Boost %, saison par saison", "His PB Coach Boost %, season by season")}</h3><div class="co-parc">${parcours.map(([s, y]) => `<div style="${eqV(y.eq)}"><img src="${LOGO(y.eq)}" alt=""><b>${pbTxt(y.pc)}</b><small>${sai2(s)}</small></div>`).join("")}</div></section>`);
  const ph = CO_PH?.[id]?.fichier ? CO_PH[id] : null;
  if (ph) sec.push(`<p class="aide" style="margin:6px 16px 16px">${L("Photo", "Photo")} : ${ph.auteur} · ${ph.licence} · <a href="https://commons.wikimedia.org/wiki/File:${encodeURIComponent(ph.fichier.replace(/ /g, "_"))}" target="_blank" rel="noopener">Wikimedia Commons</a></p>`);
  return sec.join("");
}
function coachImpact(x){
  if (x.b == null) return `<div class="vide">${L("Pas encore assez de matchs derrière un banc.", "Not enough games behind a bench yet.")}</div>`;
  const cx = coachX(x.id), Ls = (CO.par_saison[cx?.sc || CO.saison]?.coachs || []).filter(y => y.b != null), N = Ls.length;
  const RG = rangsCentiles(Ls, { jeu: (y) => y.jeu, res: (y) => y.res }), m = RG[String(x.id)] || {};
  const g = rgC(x.rg, N);
  const top = g == null ? "" : g >= 50 ? L(`Devant ${g} % des coachs`, `Ahead of ${g}% of coaches`) : L(`Derrière ${100 - g} % des coachs`, `Behind ${100 - g}% of coaches`);
  const sp = x.ph?.length > 1 ? spark(x.ph, false, L("Son PB Coach Boost %, saison par saison", "His PB Coach Boost %, season by season"), spkPc) : "";
  return `<section class="fen-s">${dnaHaut("PB Coach Boost %", `${L("n°", "#")} ${x.rg} ${L("sur", "of")} ${N} ${L("coachs", "coaches")}${cx?.ancien ? ` · ${sai2(cx.sc)}` : ""}`, g,
      `PB Coach Boost % : ${pbN(x.pc)}${AB("PBCB")}`, `${top}${x.pcav != null && x.pcav !== x.pc ? L(` · saison d'avant ${pbTxt(x.pcav)}`, ` · season before ${pbTxt(x.pcav)}`) : ""}`,
      L("Rang centile parmi les coachs : 100 = celui qui fait le plus gagner son club, la ligne blanche = la médiane.", "Percentile among coaches: 100 = the one who lifts his club the most, the white line = the median."))}
    ${dnaCourbe(L("Son PB % saison par saison", "His PB % season by season"), sp)}
    <div class="dna-g">${L("Les deux morceaux", "The two parts")}</div>
    ${dnaBarre(L("Contrôle du jeu", "Game control"), L(`${cbB(x.jeu)} buts par saison`, `${cbB(x.jeu)} goals per season`), m.jeu, null)}
    ${dnaBarre(L("Résultats", "Results"), L(`${cbB(x.res)} buts par saison`, `${cbB(x.res)} goals per season`), m.res, null)}
    ${dnaCases([[L("Buts par saison", "Goals per season"), cbB(x.b), L("vs son alignement", "vs his roster")], [L("Saisons", "Seasons"), x.nsai, ""], [L("Matchs", "Games"), x.pj, ""]])}</section>
    <section class="fen-s"><h3>${L("Saison par saison", "Season by season")}</h3>${coachImpactSaisons(x)}</section>`;
}
function coachRecrues(x){
  const dv = x.dev;
  if (!dv) return `<div class="vide">${L("Aucun joueur n'a commencé sa carrière avec lui depuis 2014-15.", "No player has started his career with him since 2014-15.")}</div>`;
  const tuile = (v, l_) => `<div><b>${v}</b><span>${l_}</span></div>`;
  const ligne = (j) => { const q = fenQui(j.id) || {}, d = j.att > 0 ? Math.round((j.pts / j.att - 1) * 100) : null;
    const rep = j.ra ? L(`repêché ${j.an}, ${j.ra}${j.ra === 1 ? "er" : "e"} au total`, `drafted ${j.an}, ${j.ra}${["th", "st", "nd", "rd"][(j.ra % 100 > 10 && j.ra % 100 < 14) ? 0 : (j.ra % 10 < 4 ? j.ra % 10 : 0)]} overall`) : L("jamais repêché", "undrafted");
    return eqLigneJ(j.id, j.n, q.no, q.eq || x.eq, j.pos, `${rep} · ${L("débuts", "debut")} ${sai2(j.deb)} · ${Math.round(j.pts)} pts ${L("en", "in")} ${j.pj} ${L("matchs avec lui", "games with him")}, ${Math.round(j.att)} ${L("attendus", "expected")}`,
      d == null ? "–" : `${d > 0 ? "+" : d < 0 ? "−" : ""}${Math.abs(d)}${EN ? "%" : " %"}`, L("vs son rang", "vs his slot")); };
  const pr = (j) => j.att > 0 ? j.pts / j.att : 1;
  const haut = (dv.j || []).filter(j => j.pts >= j.att).sort((a, b) => pr(b) - pr(a)), bas = (dv.j || []).filter(j => j.pts < j.att).sort((a, b) => pr(b) - pr(a));
  return `<div class="wi-res">${tuile(pbTxt(dv.pc), "PB Coach Dev %")}${tuile(dv.n, L("recrues avec lui", "rookies under him"))}${tuile(`${Math.round(dv.pts)}`, L(`points (${Math.round(dv.att)} attendus)`, `points (${Math.round(dv.att)} expected)`))}${tuile(dv.rg ? `${L("n°", "#")} ${dv.rg}` : "–", L("de la ligue", "in the league"))}</div>
    ${haut.length ? `<section class="fen-s"><h3>${L("Au-dessus de leur rang", "Above their slot")} <em>${haut.length}</em></h3><div class="fen-ljs">${haut.map(ligne).join("")}</div></section>` : ""}
    ${bas.length ? `<section class="fen-s"><h3>${L("En dessous de leur rang", "Below their slot")} <em>${bas.length}</em></h3><div class="fen-ljs">${bas.map(ligne).join("")}</div></section>` : ""}
    <p class="aide" style="margin:6px 16px 16px">${L("Les joueurs dont la 1re saison dans la LNH s'est jouée avec lui (depuis 2014-15), comparés aux joueurs repêchés dans la même tranche de rang, à la même position et à la même saison de carrière, en points ajustés à l'époque. Le coach ne décide pas tout seul (DG, temps de glace, blessures) : c'est ce qui s'est passé, pas une prédiction.", "Players whose first NHL season was with him (since 2014-15), compared with players drafted in the same range, at the same position and the same career season, in era-adjusted points. The coach doesn't decide everything alone (GM, ice time, injuries): this is what happened, not a prediction.")}</p>`;
}
// Les photos des coachs (src/coach_fiches.py photos -> /coach_photos/index.json : {slug: {auteur, licence, fichier}})
let CO_PH = null, CO_PH_p = null;
const coPhotosCharger = () => CO_PH_p || (CO_PH_p = fetch("/coach_photos/index.json?v=" + (D?.date || "")).then(r => r.ok ? r.json() : {}).catch(() => ({})).then(x => (CO_PH = x || {})));
// Les fiches des coachs, saison par saison (src/coach_fiches.py -> coachs.json : leurs pages Wikipédia, les 32 actifs)
let COF = null, COF_p = null;
const coachsCharger = () => COF_p || (COF_p = fetch("coachs.json?v=" + (D?.date || "")).then(r => r.ok ? r.json() : {}).catch(() => ({})).then(x => (COF = x || {})));
function coachSaisons(id){
  const F = COF?.coachs?.[id]; if (!F?.saisons?.length) return "";
  const S_ = [...F.saisons].reverse(), nb = (v) => v == null ? "–" : v;
  const tot = F.saisons.reduce((t, r) => { t[0] += r[2] || 0; t[1] += r[3] || 0; t[2] += r[4] || 0; t[3] += (r[5] || 0) + (r[6] || 0); t[4] += r[9] || 0; t[5] += r[10] || 0; return t; }, [0, 0, 0, 0, 0, 0]);
  const ser = (r) => r[9] == null ? `<small>${L("Exclu", "Missed")}</small>` : `${r[9]}-${r[10]}`;
  const cup = (r) => /won stanley cup|stanley cup champions/i.test(r[11] || "") ? " 🏆" : "";
  return `<section class="fen-s"><h3>${L("Saison par saison", "Season by season")} <em>${F.saisons.length} ${L("saisons", "seasons")}</em></h3>
    <div class="tbl"><table class="serre co-tab"><thead><tr><th>${L("Saison", "Season")}</th><th></th><th>${L("PJ", "GP")}</th><th>${L("V", "W")}</th><th>${L("D", "L")}</th><th>${L("DP", "OTL")}</th><th>PTS</th><th>${L("Séries", "Playoffs")}</th></tr></thead>
    <tbody>${S_.map(r => `<tr><td>${sai2(r[0])}</td><td><b>${r[1]}</b></td><td>${nb(r[2])}</td><td>${nb(r[3])}</td><td>${nb(r[4])}</td><td>${nb((r[5] || 0) + (r[6] || 0))}</td><td>${nb(r[7])}</td><td>${ser(r)}${cup(r)}</td></tr>`).join("")}
    <tr class="co-tot"><td>Total</td><td></td><td>${tot[0]}</td><td>${tot[1]}</td><td>${tot[2]}</td><td>${tot[3]}</td><td></td><td>${tot[4]}-${tot[5]}</td></tr></tbody></table></div>
    <p class="aide" style="margin:6px 4px 0">${L("Source : sa page Wikipédia", "Source: his Wikipedia page")}${F.page ? ` (<a href="https://en.wikipedia.org/wiki/${encodeURIComponent(F.page.replace(/ /g, "_"))}" target="_blank" rel="noopener">${F.page}</a>)` : ""}. ${L("DP = défaites en prolongation (et matchs nuls d'avant 2005).", "OTL = overtime losses (and ties before 2005).")}</p></section>`;
}
async function ficheDeco(c){
  if (c.dataset.deco) return;
  c.dataset.deco = "1";
  if (c.closest(".fen-pane")) return;               // une fiche dans un onglet de la fenêtre : la fenêtre a déjà son haut
  const id = c.dataset.pid, [s, t] = (c.dataset.ms || "").split(":"), h = c.querySelector("header");
  if (!h || !id) return;
  if (s && /^[A-Z]{2,3}$/.test(t || "")){
    const im = new Image();
    im.className = "wi-face"; im.alt = "";
    im.onload = () => h.classList.add("a-face");
    im.onerror = () => im.remove();
    im.src = `https://assets.nhle.com/mugs/nhl/${s}/${t}/${id}.png`;
    h.appendChild(im);
  }
  // Ses bannières (Mitch, 21 nov. 2026 : « rentre-les entre Born in pis Overview ») : sous ses tuiles (grandeur, poids,
  // repêchage, né à), juste avant les onglets, toute la largeur, sur plusieurs rangées au besoin (plus rien de coupé).
  // Ailleurs qu'en fenêtre (pas d'onglets) : sous la fiche.
  palmCharger().then(() => {
    const f = c.closest("#fenetre"), nav = f?.querySelector(".fen-ongl");
    if ((f || c).querySelector(".wi-palm")) return;
    // plus il y a de trophées, plus ils sont petits : jusqu'à 8 sur une rangée d'un cell
    const html0 = palmEmblemes(id), nT = (html0.match(/class="tr-b"/g) || []).length;
    const html = html0.replace('class="wi-palm" style="--te:40px"', `class="wi-palm palm-bas" style="--te:${nT <= 6 ? 46 : nT === 7 ? 40 : 36}px"`);
    if (!html) return;
    if (nav) nav.insertAdjacentHTML("beforebegin", html); else c.insertAdjacentHTML("beforeend", html);
  });
  await biosCharger();
  const b = BIOS?.[id]; if (!b) return;
  const [po, lb, main, dy, dr, dp, dt, ville, prov, pays] = b;
  const g = c.querySelector(".wi-rond i")?.textContent === "G" || /gardien|goalie/i.test(c.querySelector(".wi-hd")?.textContent || "");
  const tuiles = [];
  if (po) tuiles.push([L("Grandeur", "Height"), `${Math.floor(po / 12)}'${po % 12}" · ${Math.round(po * 2.54)} cm`]);
  if (lb) tuiles.push([L("Poids", "Weight"), `${lb} lb · ${Math.round(lb * 0.4536)} kg`]);
  if (main) tuiles.push([g ? L("Attrape", "Catches") : L("Tire", "Shoots"), main === "L" ? L("Gauche", "Left") : main === "R" ? L("Droite", "Right") : main]);
  const rep = dy ? [dy, dr ? `${ordFr(dr, true)} ${L("ronde", "round")}` : "", dp ? `${ordFr(dp)} ${L("au total", "overall")}` : "", dt || ""].filter(Boolean).join(" · ")
    : L("Jamais repêché", "Undrafted");
  tuiles.push([L("Repêchage", "Draft"), rep, "l"]);
  const ne = [ville, prov, (NAT_P[pays] || [])[EN ? 3 : 2] || pays].filter(Boolean).join(", ");
  // + sa date de naissance quand on l'a (docs/pbstats/naissances.json, chargé par la fenêtre joueur)
  const nd = typeof PBS !== "undefined" && (PBS.nais?.j?.[id] || PBS.nais?.g?.[id]);
  const ndT = nd ? new Date(nd + "T12:00:00").toLocaleDateString(EN ? "en-CA" : "fr-CA", { day: "numeric", month: "long", year: "numeric" }) : "";
  if (ne || ndT) tuiles.push([L("Né à", "Born in"), [ne, ndT].filter(Boolean).join(" · "), "l"]);
  h.insertAdjacentHTML("afterend", `<div class="wi-bio">${tuiles.map(([k, v, cl]) => `<div${cl ? ` class="${cl}"` : ""}><small>${k}</small><b>${v}</b></div>`).join("")}</div>`);
}
new MutationObserver(() => document.querySelectorAll(".wi-carte[data-pid]:not([data-deco])").forEach(ficheDeco))
  .observe(document.documentElement, { childList: true, subtree: true });
// L'explication des sections, repliée (Mitch, 20 nov. : « on dirait que ça cache toute la page, rends ça pratique ») :
// le titre reste, l'explication passe dans un « ▸ C'est quoi, <section> ? » qu'on ouvre au besoin, comme « Comment lire
// cette page ». Une explication courte (une ligne) reste ouverte. Fait une fois par en-tête (data-pli).
function cpPlier(t){
  t.dataset.pli = "1";
  const ps = [...t.querySelectorAll(":scope > p:not(.st-pb)")];
  if (!ps.length || ps.reduce((n, p) => n + p.textContent.length, 0) < 140) return;
  const nom = (t.querySelector("h2")?.textContent || "").trim();
  const d = document.createElement("details");
  d.className = "cp-plus";
  d.innerHTML = `<summary>${L("C'est quoi, ", "What is ")}${nom.replace(/[<>&]/g, "")}${L(" ?", "?")}</summary>`;
  ps.forEach(p => d.appendChild(p));
  // Ouverte, elle le reste quand la section se redessine (un filtre, un tri)
  if (CP_OUVERT.has(nom)) d.open = true;
  d.addEventListener("toggle", () => d.open ? CP_OUVERT.add(nom) : CP_OUVERT.delete(nom));
  t.appendChild(d);
}
const CP_OUVERT = new Set();
new MutationObserver(() => document.querySelectorAll(".cp-tete:not([data-pli])").forEach(cpPlier))
  .observe(document.documentElement, { childList: true, subtree: true });
let NAT = null, NAT_p = null;
const natCharger = () => NAT_p || (NAT_p = fetch("nat.json?v=" + (D?.date || "")).then(r => r.ok ? r.json() : {}).catch(() => ({})).then(x => (NAT = x || {})));
const natDrap = (i2) => i2 ? i2.replace(/./g, c => String.fromCodePoint(0x1F1E6 + c.charCodeAt(0) - 65)) : "";
const natInfo = (id) => { const c = NAT?.[String(id)]; if (!c) return null; const p = NAT_P[c] || [c.length === 2 ? c : null, c, c, c]; return { drap: natDrap(p[0]), code: p[1], nom: EN ? p[3] : p[2] }; };
const natIdDe = (el) => { const v = el.dataset.pid || el.dataset.id || el.dataset.k || ""; const m = /^(\d{7})/.exec(v); return m ? m[1] : null; };
let NAT_POP = null;              // le joueur du dernier popup ouvert (la ligne touchée)
function natDecorer(){
  if (!NAT) return;
  document.querySelectorAll(".nm > small:not([data-nat])").forEach(sm => {
    sm.dataset.nat = "1";
    const row = sm.closest("[data-pid],[data-id],[data-k]");
    if (!row || row.matches(".arb-j,.unite-j,.duo-j,.sal-eq,.pwr-e")) return;          // (arbitres, lignes, duos, équipes)
    const id = natIdDe(row), n = id && natInfo(id);
    if (n) sm.insertAdjacentHTML("afterbegin", `<span class="nat" title="${n.nom}">${n.drap ? n.drap + " " : ""}<b>${n.code}</b></span> · `);
  });
  // Gameday Probs : la ligne « EDM vs BOS · Avant »
  document.querySelectorAll(".j[data-pid] .meta:not([data-nat])").forEach(m => {
    m.dataset.nat = "1";
    const n = natInfo(m.closest(".j").dataset.pid);
    if (n) m.insertAdjacentHTML("afterbegin", `<span class="nat" title="${n.nom}">${n.drap ? n.drap + " " : ""}<b>${n.code}</b></span>`);
  });
  // Le popup : le drapeau + le nom du pays, sous le nom du joueur
  const carte = document.querySelector("#wi-modal:not([hidden]) .wi-carte[aria-label]:not(.mpop):not(.u)");
  const boite = carte?.querySelector(".wi-hd > div:not([data-nat])"), pop = boite?.querySelector(":scope > b + span");
  if (boite) boite.dataset.nat = "1";
  if (pop){
    // Le joueur du popup, par son nom (le popup se glisse au joueur suivant : la ligne touchée n'est plus la bonne)
    const nom = carte.getAttribute("aria-label");
    const row = [...document.querySelectorAll("[data-pid],[data-id],[data-k]")].find(r => r.querySelector(".nm")?.firstChild?.textContent?.trim() === nom);
    const id = row ? natIdDe(row) : NAT_POP;
    const n = id && natInfo(id);
    if (n) pop.insertAdjacentHTML("beforebegin", `<span class="nat">${n.drap ? n.drap + " " : ""}${n.nom}</span>`);   // sa propre ligne, sous le nom
  }
}
document.addEventListener("click", (e) => {
  const row = e.target.closest?.("[data-pid],[data-id],[data-k]");
  if (row && !e.target.closest("#wi-modal")) NAT_POP = natIdDe(row);
}, true);
{ let attente = false;
  new MutationObserver(() => { if (attente) return; attente = true; requestAnimationFrame(() => { attente = false; natDecorer(); }); })
    .observe(document.body, { childList: true, subtree: true });
  natCharger().then(natDecorer); }

// ---- Transactions (src/transactions.py) : échanges, signatures, ballottages, rappels ; chaque échange noté sur 100 % -----
let TRX = null, TRX_p = null;
const chargerTrx = () => TRX_p || (TRX_p = fetch("transactions.json?v=" + (D?.date || Date.now())).then(r => r.ok ? r.json() : null).then(g => (TRX = g)).catch(() => null));
const TRX_G = { echange: ["Échange", "Trade", "#FFB81C"], signature: ["Signature", "Signing", "#3DDC84"], ballottage: ["Ballottage", "Waivers", "#C59BFF"],
                mouvement: ["Rappel", "Call-up", "#8EC5FF"], blesse: ["Blessé", "Injury", "#FF8A8A"], autre: ["Autre", "Other", "#A9B8C9"] };
const TRX_F = [["", "Tout", "All"], ["echange", "Échanges", "Trades"], ["signature", "Signatures", "Signings"], ["ballottage", "Ballottage", "Waivers"],
               ["mouvement", "Rappels", "Call-ups"], ["blesse", "Blessés", "Injuries"]];
const trxM = (v) => v == null ? "" : (v / 1e6).toFixed(1).replace(".", EN ? "." : ",") + (EN ? " M$" : " M$");
const trxRonde = (c) => EN ? `${c[0]} ${["", "1st", "2nd", "3rd", "4th", "5th", "6th", "7th"][c[1]] || c[1] + "th"} round` : `${c[1] === 1 ? "1re" : c[1] + "e"} ronde ${c[0]}`;
// Un actif (joueur, choix, considérations futures) en texte court
const trxActif = (a) => a.choix ? trxRonde(a.choix) + (a.cond ? L(" (cond.)", " (cond.)") : "") : a.autre === "fc" ? L("considérations futures", "future considerations") : echapper(a.n);
const trxDate = (d) => new Date(d + "T12:00:00").toLocaleDateString(EN ? "en-CA" : "fr-CA", { day: "numeric", month: "short" }).replace(".", "");
// La phrase de la carte : « Joueur A à Montréal · Joueur B + 2e ronde 2027 à Los Angeles »
function trxTitre(t){
  if (t.g === "echange" && t.recoit && Object.keys(t.recoit).length){
    const n = t.notes || {};
    return Object.entries(t.recoit).filter(([, a]) => a.length).sort((a, b) => (n[b[0]] ?? 0) - (n[a[0]] ?? 0)).map(([e, a]) => `${a.map(trxActif).join(" + ")} ${L("à", "to")} ${villeBadge(e, false)}`).join(" <em>·</em> ");
  }
  const e = t.eqs[0], j = (t.joueurs || [])[0];
  const res = t.res ? (EN ? t.res.en : t.res.fr) : echapper(Object.values(t.desc || {})[0] || "");
  const val = t.g === "signature" && j?.pbmv ? ` <em>· ${L("vaut", "worth")} ${trxM(j.pbmv)} ${L("par année selon PBMV", "per year per PBMV")}</em>` : "";
  return `${villeBadge(e, false)} ${res}${val}`;
}
function trxCarte(t, i){
  const g = TRX_G[t.g] || TRX_G.autre, n = t.notes;
  const max = n ? Math.max(...Object.values(n)) : null;
  const notes = n ? `<div class="trx-n">${Object.entries(n).sort((a, b) => b[1] - a[1]).map(([e, v]) => `<div class="${v === max && v > 50 ? "gagne" : ""}">${villeBadge(e, false)}${pbN(v)}</div>`).join("")}</div>` : "";
  return `<button type="button" class="card trx" data-trx="${i}" style="--tc:${g[2]}"><div class="trx-h"><small>${trxDate(t.d)}</small><span class="trx-g">${L(g[0], g[1])}</span></div>
    <p class="trx-t">${trxTitre(t)}</p>${notes}${n ? trxRecul(t) : ""}</button>`;
}
let TRX_L = [];
const TRX_V = [["", "Cette saison", "This season"], ["s", "Par saison", "By season"], ["top", "Les plus déséquilibrés", "Most lopsided"], ["eq", "Par équipe", "By team"]];
const trxVues = () => `<div class="row trx-vues" role="tablist">${TRX_V.map(([k, fr, en]) => `<button class="chip" data-trxv="${k}" aria-pressed="${(S.trx_v || "") === k}">${L(fr, en)}</button>`).join("")}</div>`;
// ---- Le classement actuel de la ligue (Mitch, 14 nov. 2026) : les vrais points de ce matin (docs/data.json, coupe.equipes :
// points, matchs, victoires en temps réglementaire et prolongation, fiche V-D-DP-BP-BC, division, association), en 4 vues
// comme la LNH : par division, par association, la course aux séries (les 3 premiers de chaque division + les 2 meilleurs
// deuxièmes de l'association, la ligne de coupe) et toute la ligue. Bris d'égalité de la LNH : points, puis le moins de
// matchs joués, puis les victoires en temps réglementaire + prolongation (RW... on a « rw »), puis le différentiel.
// La dernière colonne : nos chances de faire les séries (la simulation de la Coupe).
const CLS_DIV = { A: ["Atlantique", "Atlantic"], M: ["Métropolitaine", "Metropolitan"], C: ["Centrale", "Central"], P: ["Pacifique", "Pacific"] };
const CLS_CONF = { E: ["Association de l'Est", "Eastern Conference"], W: ["Association de l'Ouest", "Western Conference"] };
function clsTri(L_){
  return L_.slice().sort((a, b) => (b.pts - a.pts) || (a.pj - b.pj) || ((b.rw || 0) - (a.rw || 0))
    || (((b.fiche || [])[3] - (b.fiche || [])[4]) - ((a.fiche || [])[3] - (a.fiche || [])[4])));
}
function clsTable(L_, ligne = null, depart = 1){
  const pc3 = (x) => x.pj ? (x.pts / (2 * x.pj)).toFixed(3).replace(/^0/, "") : "–";
  const rangs = L_.map((x, i) => { const [v, d, p, bp, bc] = x.fiche || [0, 0, 0, 0, 0], df = bp - bc;
    return `${ligne === i ? `<tr class="cls-ligne"><td colspan="11"></td></tr>` : ""}<tr data-eqf="${x.t}" style="${eqV(x.t)}">
      <td class="cls-r">${depart + i}</td><td class="cls-e"><img src="${LOGO(x.t)}" alt="" loading="lazy"><b>${x.t}</b></td>
      <td>${x.pj}</td><td>${v}</td><td>${d}</td><td>${p}</td><td class="cls-p">${x.pts}</td><td>${pc3(x)}</td>
      <td>${bp}</td><td>${bc}</td><td class="${df > 0 ? "bon" : df < 0 ? "mauvais" : ""}">${df > 0 ? "+" : ""}${df}</td>
      <td class="cls-s">${x.p_series != null ? Math.round(x.p_series * 100) + "%" : "–"}</td></tr>`; }).join("");
  return `<div class="cls-tbl"><table class="cls"><thead><tr><th></th><th>${L("Équipe", "Team")}</th><th>${L("PJ", "GP")}</th><th>${L("V", "W")}</th><th>${L("D", "L")}</th>
    <th>${L("DP", "OTL")}</th><th>PTS</th><th>%</th><th>${L("BP", "GF")}</th><th>${L("BC", "GA")}</th><th>DIFF</th><th title="${L("Nos chances de faire les séries", "Our playoff chances")}">${L("Séries", "Playoffs")}</th></tr></thead><tbody>${rangs}</tbody></table></div>`;
}
function clsOnglet(){
  const el = $("#cls"); if (!el) return;
  const E = (D?.coupe?.equipes || []).filter(x => x.t);
  const vue = S.cls || "wc";
  $("#f-cls").innerHTML = [["wc", L("Course aux séries", "Wild card")], ["div", L("Divisions", "Divisions")], ["conf", L("Associations", "Conferences")], ["lig", L("Ligue", "League")]]
    .map(([k, n]) => `<button class="chip" data-cls="${k}" aria-pressed="${k === vue}">${n}</button>`).join("");
  if (!E.length){ el.innerHTML = `<div class="card"><div class="vide">${L("Le classement arrive au prochain calcul.", "The standings arrive with the next update.")}</div></div>`; return; }
  const titre = (h) => `<h3 class="cls-h">${h}</h3>`;
  let corps = "";
  if (vue === "lig") corps = clsTable(clsTri(E));
  else if (vue === "conf") corps = ["E", "W"].map(c => titre(L(...CLS_CONF[c])) + clsTable(clsTri(E.filter(x => x.conf === c)), 8)).join("");
  else if (vue === "div") corps = ["A", "M", "C", "P"].map(d => titre(L(...CLS_DIV[d])) + clsTable(clsTri(E.filter(x => x.div === d)), 3)).join("");
  else corps = ["E", "W"].map(c => {
    const divs = c === "E" ? ["A", "M"] : ["C", "P"];
    const tops = divs.map(d => clsTri(E.filter(x => x.div === d)).slice(0, 3));
    const pris = new Set(tops.flat().map(x => x.t));
    const reste = clsTri(E.filter(x => x.conf === c && !pris.has(x.t)));
    return titre(L(...CLS_CONF[c])) + divs.map((d, k) => `<p class="cls-sh">${L(...CLS_DIV[d])}</p>` + clsTable(tops[k])).join("")
      + `<p class="cls-sh">${L("Meilleurs deuxièmes", "Wild card")}</p>` + clsTable(reste, 2);
  }).join("");
  const maj = D?.coupe?.date ? new Date(D.coupe.date + "T12:00:00").toLocaleDateString(LANG, { day: "numeric", month: "long" }) : "";
  el.innerHTML = `<div class="cp-tete"><h2>${L("Classement de la ligue", "League standings")}</h2><p>${L(`Le vrai classement, à jour ce matin (${maj}). La ligne : la limite des séries. La dernière colonne : nos chances de faire les séries.`,
    `The real standings, updated this morning (${maj}). The line: the playoff cut. The last column: our playoff chances.`)}</p></div>` + corps
    + `<p class="aide">${L("Égalité : les points, puis le moins de matchs joués, puis les victoires en temps réglementaire et en prolongation, puis le différentiel.", "Ties: points, then fewer games played, then regulation and overtime wins, then goal differential.")}</p>`;
}
document.addEventListener("click", (e) => { const b = e.target.closest?.("[data-cls]"); if (b){ S.cls = b.dataset.cls; clsOnglet(); } });
// ---- Upcoming FA (Mitch, 14 nov. 2026 : « classés par leur salaire PBMV pis réel, pis mets aussi leur bargain % ») ----
// Les contrats qui finissent cet été : UFA ou RFA (Pro Hockey Rumors), avec ce qu'on sait dans PB Market Value : PBMV,
// vrai salaire, bargain % (PBMV ÷ vrai salaire). Toucher un joueur ouvre son rapport PBMV.
let FA = null, FA_p = null;
const chargerFa = () => FA_p || (FA_p = fetch("agents_libres.json?v=" + (D?.date || Date.now())).then(r => r.ok ? r.json() : null).then(g => (FA = g)).catch(() => null));
const FA_POS = () => [["", L("Tous", "All")], ["F", L("Avants", "Forwards")], ["D", "D"], ["G", L("Gardiens", "Goalies")]];
// ---- PB HOF Probs (src/hof.py -> docs/hof.json) : les chances d'entrer au Temple de la renommée --------------------
let HOF = null, HOF_p = null;
const chargerHof = () => HOF_p || (HOF_p = fetch("hof.json?v=" + (D?.date || "")).then(r => r.ok ? r.json() : null).catch(() => null).then(x => { HOF_IX = null; return (HOF = x); }));
// Au-delà de 100 % (Mitch, 4 déc. 2026) : 100 % = assuré d'entrer ; au-dessus (jusqu'à 125 %), ce qu'il a en plus,
// comparé aux élus de sa position (src/hof.py, « sc »). Partout pareil : liste, fiche, aperçu, Tous, classeur.
const hofSc = (x) => x.sc != null ? Math.round(x.sc) : Math.round(x.p * 100);
const hofAss = (x) => (x.sc || 0) >= 100;
const hofEt = (x) => hofAss(x) ? L("assuré au Temple, et plus", "Hall of Fame lock, and then some") : L("chances d'entrer au Temple", "Hall of Fame chances");
const HOF_TR = { hart: "Hart", art: "Art-Ross", rocket: "Rocket", lindsay: "Lindsay", norris: "Norris", vezina: "Vézina", calder: "Calder", selke: "Selke", byng: "Lady-Byng", smythe: "Conn-Smythe", coupe: L("Coupe", "Cup") };
async function hofOnglet(){
  const el = $("#hof");
  if (await saiNon("hof", el)) return;
  if (!HOF){ el.innerHTML = `<div class="card"><div class="vide">${L("Chargement…", "Loading…")}</div></div>`; await chargerHof(); }
  const v = S.hof_v || "", feq = S.fe_hof || "", q = nrm($("#hof-q")?.value || "");
  const tete = `<div class="cp-tete">${titrePB("PB HOF Probs", L("Ses chances d'entrer au Temple", "His Hall of Fame chances"))}<p>${L(
    "Les actifs de 35 ans et plus et les retraités pas encore élus (depuis 1970) qui ont encore une chance : leurs chances d'être intronisés au Temple de la renommée du hockey. On compare chacun aux joueurs d'avant, au même âge et à la même position, avec ce qu'ils avaient accompli ; pour un retraité, on tient compte des années qu'il attend déjà (certains entrent 15 ou 20 ans plus tard).",
    "Active players 35 and over and retired players not yet inducted (since 1970) who still have a chance: their chances of being inducted into the Hockey Hall of Fame. Each one is compared with the players before him, at the same age and position, with what they had accomplished; for a retired player, the years he has already waited count (some get in 15 or 20 years later).")} ${L(
    "À 100 %, il est assuré d'y entrer ; au-dessus (jusqu'à 125 %), ce qu'il a en plus, comparé à ceux de sa position qui y sont déjà.",
    "At 100%, he's a lock; above that (up to 125%), how much more he has, compared with those at his position already in.")}</p></div>`;
  $("#f-hof").innerHTML = [["", ["Tous", "All"]], ["actif", ["Actifs (35 ans et +)", "Active (35+)"]], ["attente", ["Retraités en attente", "Retired, waiting"]]]
    .map(([k, n]) => `<button class="chip" data-hofv="${k}" aria-pressed="${v === k}">${L(...n)}</button>`).join("");
  if (!HOF?.joueurs?.length){ el.innerHTML = tete + `<div class="card"><div class="vide">${L("Arrive au prochain calcul.", "Coming with the next update.")}</div></div>`; return; }
  const tous = HOF.joueurs.filter(x => !v || x.statut === v);
  $("#fe-hof").innerHTML = filtreEqHTML("fe_hof", [...new Set(tous.map(x => x.eq))].filter(e => e && VILLES[e]).sort()); xgMaj("hof");
  const J = tous.filter(x => (!feq || x.eq === feq) && (q.length < 2 || nrm(x.n).includes(q)) && xgOk("hof", x, x.pos === "G"));
  clReg("hof", J, v || "tous");
  const mv = mvtListe(J, x => x.id, x => x.p, x => x.h?.length > 1 ? x.p - x.h[x.h.length - 2][1] : null);
  const trTxt = (x) => Object.entries(x.tr || {}).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${n > 1 ? n + " " : ""}${HOF_TR[k] || k}`).join(", ");
  const carr = (x) => x.pos === "G" ? L(`${x.c.v} victoires en ${x.c.pj} matchs, ${x.c.sv != null ? pct3(x.c.sv) : "–"}`, `${x.c.v} wins in ${x.c.pj} games, ${x.c.sv != null ? pct3(x.c.sv) : "–"}`)
    : L(`${x.c.p} pts (${x.c.b} B, ${x.c.a} A) en ${x.c.pj} matchs`, `${x.c.p} pts (${x.c.b} G, ${x.c.a} A) in ${x.c.pj} games`);
  const spk = (x) => x.h?.length > 1 ? spark(x.h.map(z => z[1]), false, L("Jour après jour", "Day by day"), (z) => pc1(z) + " %") : "";
  const eqN = Object.entries(parEq(HOF.joueurs.filter(x => x.statut === "actif"), x => x.eq, x => x.p)).map(([t, a]) => { const sm = a.reduce((s_, [z]) => s_ + z, 0); return { t, v: sm, txt: sm.toFixed(1).replace(".", EN ? "." : ",") }; });
  const tot = HOF.joueurs.length;
  const no = (x) => (typeof fenPrj === "function" && fenPrj(x.id)?.no) || "";
  // l'emblème et les puces d'équipes de toutes les listes (Mitch, 5 déc. 2026 : « 3 diff » : son numéro, le logo, ses
  // équipes en carrière ; le trophée qu'il mène et ses Coupes s'ajoutent tout seuls, comme partout)
  const em = (x) => ({ n: x.n, no: x.no ?? no(x), pos: x.pos === "F" ? "" : x.pos, eqs: x.eqs?.length ? x.eqs : [[x.eq, 1]], eq: x.eq, act: x.statut === "actif" });
  const lignes = J.slice(0, 100).map((x, k) => `<div class="wi-l wi-r hof-l" data-pid="${x.id}" style="${eqV(eqPrincipale(em(x)))}"><span class="rg">${k + 1}${mvtHTML(mv[x.id])}</span>${wiRond(em(x))}
      <span class="nm">${nomP(x.n, x.pos === "G" ? "g" : "j")}<small>${x.eq} · ${x.statut === "actif" ? L(`actif, ${x.age} ans`, `active, age ${x.age}`) : L(`retraité en ${x.der.slice(4)} à ${x.age} ans`, `retired in ${x.der.slice(4)} at age ${x.age}`)}</small>${wiEqs(em(x))}<span class="wi-st">${carr(x)}${trTxt(x) ? " · " + trTxt(x) : ""}</span></span>
      <span class="v">${coteHTML(x.rg, tot, false)}${hofPb(x)}${AB("PBHF")}<small>PB HOF Probs · ${hofEt(x)}</small>${spk(x)}</span></div>`).join("")
    || `<div class="card"><div class="vide">${L("Personne pour ce filtre.", "No one for this filter.")}</div></div>`;
  el.innerHTML = tete + lireHTML(L("ses PB HOF Probs : ses chances d'être intronisé au Temple de la renommée, un jour. Touche-le pour ses carrières comparables.", "his PB HOF Probs: his chances of being inducted into the Hall of Fame, someday. Tap him for his comparable careers."), true,
      { courbe: ["ses chances jour après jour.", "his chances day by day."] })
    + eqClassementHTML(eqN, L("les futurs membres attendus (la somme des chances de ses actifs)", "expected future members (the sum of its active players' chances)"))
    + lignes
    + `<p class="aide">${L(`Mis à jour le ${dateCourte(HOF.maj)}. Les équipes d'étoiles et le hockey international ne sont pas dans nos données, et le Temple reste un comité.`,
        `Updated ${dateCourte(HOF.maj)}. All-Star teams and international hockey aren't in our data, and the Hall is still a committee.`)}</p>`;
  ptListeTab("p-hof");
}
document.addEventListener("click", (e) => {
  const b = e.target.closest?.("[data-hofv]"); if (b){ S.hof_v = b.dataset.hofv; hofOnglet(); return; }
  const r = e.target.closest?.("#hof .hof-l[data-pid]"); if (r) ouvrirJoueur(r.dataset.pid, "hof");
});
document.addEventListener("input", (e) => { if (e.target.id === "hof-q") hofOnglet(); });
// ---- Palmarès : le classement de tous les temps de chaque trophée (le même que sa page #trophee/<clé>), avec la
// recherche et le bassin de joueurs. La position et la dernière saison de chacun viennent de l'index de P.B Stats DB.
// (Mitch, 5 déc. 2026 : « le choix de tous les trophées dans les filtres, et les totaux de tous les awards de chaque
// joueur ») : un menu (pas des puces), « Tous les trophées » en premier = le total de chaque joueur ; + le Jack-Adams
const PALM_T = ["tous", "hart", "art", "rocket", "lindsay", "norris", "vezina", "calder", "selke", "byng", "smythe", "coupe", "adams", "hof"];
const PALM_TOT = ["hart", "art", "rocket", "lindsay", "norris", "vezina", "calder", "selke", "byng", "smythe", "coupe"];   // ce qui compte dans le total
async function palmOnglet(){
  const el = $("#palm");
  if (!PALM || !PBT().idx){ el.innerHTML = `<div class="card"><div class="vide">${L("Chargement…", "Loading…")}</div></div>`; await Promise.all([palmCharger(), pbsIndex()]); }
  const T_ = PALM?.trophees || {}, ks = PALM_T.filter(k => k === "tous" || T_[k]);
  // Les trophées : une liste à cocher, comme les équipes (Mitch, 6 déc. 2026 : « je veux pouvoir en sélectionner
  // plusieurs, le choix de trophée aussi ») : un seul coché = sa page à lui ; plusieurs = le palmarès de ceux-là.
  // Le Jack Adams (des coachs) et le Temple (des élus) ne se mélangent pas aux trophées des joueurs : seuls.
  const JOU = PALM_TOT.filter(x => T_[x]), SEULS = ["adams", "hof"].filter(x => T_[x]);
  if (S.palm_t && S.palm_t !== S.palm_tvu){ S.palm_sel = S.palm_t === "tous" ? "" : S.palm_t; }   // un lien ailleurs (data-palm) choisit un trophée
  if (S.palm_x && S.palm_sel == null){ const ex = S.palm_x.split(","); S.palm_sel = JOU.filter(x => !ex.includes(x)).join(","); } delete S.palm_x;
  let sel = (S.palm_sel || "").split(",").filter(x => JOU.includes(x) || SEULS.includes(x));
  if (!sel.length && S.palm_sel !== "-") sel = JOU.slice();   // « - » : tout décoché exprès
  if (sel.some(x => SEULS.includes(x))) sel = [sel.find(x => SEULS.includes(x))];
  const k = sel.length === 1 ? sel[0] : "tous", tous_ = k === "tous", l = EN ? "en" : "fr", q = nrm($("#palm-q").value);
  S.palm_t = S.palm_tvu = k;
  // « Tous » : un faux trophée qui réunit les autres (de la plus vieille à la plus récente saison)
  const T = tous_ ? { nom: { fr: "Tous les trophées", en: "All trophies" }, gagnants: [], de: PALM_TOT.map(x => T_[x]?.de).filter(Boolean).sort()[0], a: PALM_TOT.map(x => T_[x]?.a).filter(Boolean).sort().slice(-1)[0] } : T_[k];
  const nomT = (x) => x === "tous" ? L("Tous les trophées", "All trophies") : T_[x]?.nom?.[l] || x;
  // (Mitch, 5 déc. 2026 : « dans le filtre, sélectionner l'équipe et les trophées que je veux, genre tous cochés sauf la
  // Coupe ») : « Tous les trophées » compte ceux qui sont cochés ; l'équipe garde seulement les trophées gagnés avec elle
  // (la Coupe : l'équipe championne de cette saison-là)
  const TOT = tous_ ? sel : JOU;
  const champ = Object.fromEntries((T_.coupe?.gagnants || []).map(g => [String(g[0]), g[3]]));
  const nomsVieux = Object.fromEntries((T_.coupe?.gagnants || []).map(g => [g[3], g[2]]));
  const eqDe = (x) => NOMS_EQ[x] ? nomEq(x) : nomsVieux[x] || x;
  const eqsLa = [...new Set((tous_ ? TOT : [k]).flatMap(x => (T_[x]?.gagnants || []).map(g => g[3])).filter(Boolean))]
    .sort((a, b) => eqDe(a).localeCompare(eqDe(b)));
  const feqs = new Set((S.palm_eq || "").split(",").filter(x => eqsLa.includes(x))), feq = feqs.size ? "1" : "";
  const court = (x) => nomT(x).replace(/^(Trophée|Trophy|Coupe) /i, (m0) => /coupe/i.test(m0) ? m0 : "").replace(/ (Trophy|Award|Memorial Trophy)$/i, "");
  const resumeT = !sel.length ? L("Aucun trophée coché", "No trophy checked") : sel.length === JOU.length ? L("Tous les trophées", "All trophies") : sel.length === 1 ? nomT(sel[0])
    : JOU.length - sel.length <= 2 ? `${L("Tous sauf", "All but")} ${JOU.filter(x => !sel.includes(x)).map(court).join(", ")}` : `${sel.length} ${L("trophées", "trophies")} : ${sel.map(court).join(", ")}`;
  const resumeE = !feqs.size ? L("Toutes les équipes", "All teams") : [...feqs].map(eqDe).join(", ");
  const boite = (id, resume, cases, boutons) => `<details class="pmx" data-pmx="${id}"><summary>${resume}</summary><div>
      <span class="pmx-b">${boutons}</span>${cases}</div></details>`;
  const ligneT = (x) => `<label${SEULS.includes(x) ? ' class="pmx-seul"' : ""}><input type="checkbox" data-pmt="${x}"${sel.includes(x) ? " checked" : ""}> ${trophEmb(x, 16)} ${nomT(x)}</label>`;
  $("#f-palm").innerHTML = boite("t", resumeT, JOU.map(ligneT).join("") + (SEULS.length ? `<small class="pmx-sep">${L("À part (seuls)", "Separate (alone)")}</small>` + SEULS.map(ligneT).join("") : ""),
    `<button type="button" class="chip" data-pmtous="t">${L("Tout cocher", "Check all")}</button><button type="button" class="chip" data-pmrien="t">${L("Tout décocher", "Uncheck all")}</button>`);
  $("#f-palm-eq").hidden = k === "hof";
  $("#f-palm-eq").innerHTML = k === "hof" ? "" : boite("e", resumeE, eqsLa.map(x => `<label><input type="checkbox" data-pme="${x}"${feqs.has(x) ? " checked" : ""}> ${eqDe(x)}</label>`).join(""),
    `<button type="button" class="chip" data-pmrien="e">${L("Toutes les équipes", "All teams")}</button>`);
  $("#f-palm").dataset.resume = [sel.length === JOU.length ? "" : resumeT, feqs.size ? resumeE : ""].filter(Boolean).join(" · ");
  xgMaj("palm");
  if (!T){ el.innerHTML = `<div class="card"><div class="vide">${L("Arrive au prochain calcul.", "Arrives with the next update.")}</div></div>`; return; }
  // id -> [position (F/D/G), dernière saison] (l'index : [id, nom, pos, éq, de, à, ...] ; les gardiens à part)
  const ix = PBT().idx || {}, INFO = new Map();
  (ix.j || []).forEach(r => INFO.set(String(r[0]), [r[2] === "D" ? "D" : "F", r[5]]));
  (ix.g || []).forEach(r => INFO.set(String(r[0]), ["G", r[4]]));
  const hof = k === "hof", par = new Map();
  // Les saisons (Mitch, 4 déc. 2026 : « choisir les années : plus grand, égal, entre, tout le kit ») : un signe et une ou
  // deux saisons (menus) ; le Temple : l'année de l'intronisation
  const sDe = (x) => x === "coupe" ? (T_.coupe?.joueurs || []).flatMap(z => z[2]) : (T_[x]?.gagnants || []).map(g => g[0]);
  const ans = [...new Set((tous_ ? TOT.flatMap(sDe) : sDe(k)).map(String))].sort();
  const op = S.palm_op || "", sa = ans.includes(S.palm_a) ? S.palm_a : (op === "<=" ? ans[ans.length - 1] : ans[0]), sb = ans.includes(S.palm_b) ? S.palm_b : ans[ans.length - 1];
  const nomA = (x) => hof ? x.slice(0, 4) : sai2(x);
  $("#palm-sai").innerHTML = `<select id="palm-op" class="c3-m" aria-label="${L("Saisons", "Seasons")}">${[["", L("Toutes les saisons", "All seasons")], [">=", L("Depuis (≥)", "Since (≥)")], ["<=", L("Jusqu'à (≤)", "Up to (≤)")], ["=", L("Seulement (=)", "Only (=)")], ["entre", L("Entre", "Between")]]
      .map(([v, t]) => `<option value="${v}"${v === op ? " selected" : ""}>${t}</option>`).join("")}</select>`
    + (op ? `<select id="palm-a" class="c3-m" aria-label="${L("Saison", "Season")}">${ans.map(x => `<option value="${x}"${x === sa ? " selected" : ""}>${nomA(x)}</option>`).join("")}</select>` : "")
    + (op === "entre" ? `<select id="palm-b" class="c3-m" aria-label="${L("Jusqu'à", "To")}">${ans.map(x => `<option value="${x}"${x === sb ? " selected" : ""}>${nomA(x)}</option>`).join("")}</select>` : "");
  $("#palm-sai").dataset.resume = op ? `${L("Saisons", "Seasons")} ${op === "entre" ? `${nomA(sa)} → ${nomA(sb)}` : `${op === "=" ? "=" : op === ">=" ? "≥" : "≤"} ${nomA(sa)}`}` : "";
  const dansAns = (x) => { x = String(x); return !op || (op === ">=" ? x >= sa : op === "<=" ? x <= sa : op === "=" ? x === sa : x >= (sa < sb ? sa : sb) && x <= (sa < sb ? sb : sa)); };
  // chaque gagnant : ses saisons (x.s) et, pour « Tous », combien de chaque trophée (x.c)
  const ajoute = (kk, s_, id, n, eq) => {
    if (feqs.size && !feqs.has(kk === "coupe" ? champ[String(s_)] : eq)) return;
    const c = String(id || n);
    if (!par.has(c)) par.set(c, { id, n, s: [], eq, c: {} });
    const x = par.get(c); x.s.push(s_); x.eq = eq || x.eq; x.c[kk] = (x.c[kk] || 0) + 1;
  };
  for (const kk of tous_ ? TOT : [k]){
    if (kk === "coupe") (T_.coupe?.joueurs || []).forEach(([id, n, ss, eq]) => ss.filter(dansAns).forEach(s_ => ajoute(kk, s_, id, n, eq)));
    else (T_[kk]?.gagnants || []).filter(g => dansAns(g[0])).forEach(([s_, id, n, eq]) => ajoute(kk, s_, id, n, eq));
  }
  par.forEach(x => x.s.sort());
  const tous = [...par.values()];
  const L_ = tous.filter(x => (q.length < 2 || nrm(x.n).includes(q)) && xgOk("palm", { id: x.id, pos: x.id ? INFO.get(String(x.id))?.[0] : (k === "vezina" ? "G" : k === "norris" ? "D" : null) }))
    .sort((a, b) => (hof ? 0 : b.s.length - a.s.length) || String(b.s[b.s.length - 1]).localeCompare(String(a.s[a.s.length - 1])) || a.n.localeCompare(b.n));
  let r = 0, prec = null;
  const lignes = L_.slice(0, 100).map((x, i) => {
    if (hof){ r = i + 1; } else if (x.s.length !== prec){ r = i + 1; prec = x.s.length; }
    const qq = (x.id && fenQui(x.id)) || {}, inf = x.id && INFO.get(String(x.id));
    const pos = qq.pos || (inf?.[0] === "G" ? "G" : inf?.[0] === "D" ? "D" : "");
    const ans = tous_ ? TOT.filter(kk => x.c[kk]).map(kk => `${x.c[kk]} ${String(T_[kk]?.nom?.[l] || kk).replace(/^(Trophée |Trophy )/, "").replace(/ (Trophy|Award|Memorial Trophy)$/, "")}`).join(" · ")
      : x.s.length > 8 ? x.s.slice(-8).map(sai2).join(" · ") + " …" : x.s.map(sai2).join(" · ");
    const embs = tous_ ? TOT.flatMap(kk => Array(x.c[kk] || 0).fill(kk)).map(kk => trophEmb(kk, 16)).join("") : x.s.map(() => trophEmb(k, 16)).join("");
    return `<button type="button" class="fen-lj tro-l" ${x.id && k !== "adams" ? `data-pid="${x.id}"` : ""} style="${eqV(qq.eq || x.eq || "")}"><span class="tro-r">${r}</span>${wiRond({ n: x.n, no: qq.no, pos, eqs: [[qq.eq || x.eq, 1]], eq: qq.eq || x.eq })}
      <span class="nm"><b>${x.n}</b>${hof ? "" : `<small>${ans}</small><span class="tro-embs">${embs}</span>`}</span>
      <span class="v">${hof ? `<b>${x.s[0]}</b><small>${L("intronisé", "inducted")}</small>` : tous_ ? `<b>${x.s.length}</b><small>${x.s.length > 1 ? L("trophées", "trophies") : L("trophée", "trophy")}</small>` : `<b>${x.s.length}</b><small>${x.s.length > 1 ? L("fois", "times") : L("fois", "time")}</small>`}</span></button>`;
  }).join("");
  const de = k === "coupe" ? "" : `${sai2(T.de)} ${L("à", "to")} ${sai2(T.a)} · `;
  const titre = tous_ ? L(`Le total de chaque joueur : ${TOT.map(nomT).join(", ")}`, `Each player's total: ${TOT.map(nomT).join(", ")}`) : T.titre?.[l] || "";
  el.innerHTML = `<div class="cp-tete cp-tr">${tous_ ? "" : trTete(k)}<h2>${nomT(k)}</h2><p>${titre}. ${de}${tous.length} ${hof ? L("joueurs intronisés", "players inducted") : L("gagnants", "winners")}${op ? " · " + $("#palm-sai").dataset.resume : ""}.</p></div>
    <div class="fen-ljs palm-l">${lignes || `<div class="card"><div class="vide">${L("Personne avec ces filtres.", "Nobody with these filters.")}</div></div>`}</div>
    ${L_.length > 100 ? `<p class="aide">${L(`Les 100 premiers sur ${L_.length}. Cherche un nom pour les autres.`, `The top 100 of ${L_.length}. Search a name for the others.`)}</p>` : ""}
    <p class="aide">${hof ? L("Les plus récents d'abord.", "Most recent first.") : tous_ ? L("Classés par nombre de trophées.", "Ranked by number of trophies.") : L("Classés par nombre de fois.", "Ranked by number of wins.")} ${L("Touche un joueur pour sa fiche.", "Tap a player for his card.")}</p>`;
}
document.addEventListener("click", (e) => {
  const b = e.target.closest?.("[data-palm]"); if (b){ S.palm_t = b.dataset.palm; palmOnglet(); return; }
  const r = e.target.closest?.("#palm .tro-l[data-pid]"); if (r) ouvrirJoueur(r.dataset.pid);
});
document.addEventListener("input", (e) => { if (e.target.id === "palm-q") palmOnglet(); });
document.addEventListener("change", (e) => { const id = e.target.id; if (id === "palm-op" || id === "palm-a" || id === "palm-b"){ S[id.replace("-", "_")] = e.target.value; palmOnglet(); return; }
  const c = e.target.closest?.(".pmx input"); if (!c) return;
  if (c.dataset.pmt){   // un trophée coché / décoché ; le Jack Adams et le Temple restent seuls
    const x = c.dataset.pmt, seul = x === "adams" || x === "hof";
    let sel = [...document.querySelectorAll('.pmx input[data-pmt]:checked')].map(i => i.dataset.pmt);
    if (c.checked) sel = seul ? [x] : sel.filter(y => y !== "adams" && y !== "hof");
    S.palm_sel = sel.join(",") || "-"; S.palm_t = S.palm_tvu = ""; palmRouvrir("t");
  } else if (c.dataset.pme){ S.palm_eq = [...document.querySelectorAll('.pmx input[data-pme]:checked')].map(i => i.dataset.pme).join(","); palmRouvrir("e"); } });
// la boîte reste ouverte pendant qu'on coche (redessinée à chaque case)
function palmRouvrir(id){ palmOnglet().then(() => { const d = document.querySelector(`.pmx[data-pmx="${id}"]`); if (d) d.open = true; }); }
document.addEventListener("click", (e) => { const b = e.target.closest?.("[data-pmtous],[data-pmrien]"); if (!b) return;
  const id = b.dataset.pmtous || b.dataset.pmrien;
  if (id === "t"){ S.palm_sel = b.dataset.pmtous ? "" : "-"; S.palm_t = S.palm_tvu = ""; }   // « - » : rien de coché (la liste revient à tous si on ferme vide)
  else S.palm_eq = "";
  palmRouvrir(id); });
async function faOnglet(){
  const el = $("#fa");
  if (!FA){ el.innerHTML = `<div class="card"><div class="vide">${L("Chargement…", "Loading…")}</div></div>`; await chargerFa(); }
  if (S.fa_ty == null) S.fa_ty = "UFA";
  const ty = S.fa_ty, tri = S.fa_tri || "s", pos = S.fa_pos || "", feq = S.fe_fa || "", q = nrm($("#fa-q").value);
  $("#f-fa").innerHTML = [["UFA", "UFA"], ["RFA", "RFA"], ["", L("Tous", "All")]].map(([k, n]) => `<button class="chip" data-faty="${k}" aria-pressed="${k === ty}">${n}</button>`).join("");
  $("#f-fa-tri").innerHTML = `<span class="lbl">${L("Classer par", "Sort by")}</span>` + [["s", "PBMV"], ["vrai", L("Réel", "Real")], ["rend", "Bargain %"]]
    .map(([k, n]) => `<button class="chip" data-fatri="${k}" aria-pressed="${k === tri}">${n}</button>`).join("");
  $("#f-fa-pos").innerHTML = `<span class="lbl">${L("Position", "Position")}</span>` + FA_POS().map(([k, n]) => `<button class="chip" data-fapos="${k}" aria-pressed="${k === pos}">${n}</button>`).join("");
  const an = FA?.annee || "";
  const tete = `<div class="cp-tete"><h2>Upcoming FA ${an}</h2><p>${L(
    `Les joueurs dont le contrat finit cet été. UFA : libre de signer où il veut le 1er juillet. RFA : son équipe garde un droit de match. Pour chacun : ce qu'il vaut cette saison en PB Market Value (PBMV), son vrai salaire, et son bargain % (PBMV ÷ vrai salaire : 150 % = il vaut une fois et demie ce qu'il coûte). Touche un joueur pour son rapport.`,
    `Players whose contract ends this summer. UFA: free to sign anywhere on July 1. RFA: his team keeps matching rights. For each: what he's worth this season in PB Market Value (PBMV), his real salary, and his bargain % (PBMV ÷ real salary: 150% = he's worth one and a half times what he costs). Tap a player for his report.`)}</p></div>`;
  if (!FA?.joueurs?.length){
    el.innerHTML = tete + `<div class="card"><div class="vide">${FA?.attente
      ? L(`La liste des agents libres ${an} sort pendant l'hiver d'avant : elle arrive ici dès qu'elle est publiée.`, `The ${an} free agent list comes out the winter before: it shows up here as soon as it's published.`)
      : L("La liste arrive au prochain calcul.", "The list arrives with the next update.")}</div></div>`;
    $("#fe-fa").innerHTML = ""; return;
  }
  $("#fe-fa").innerHTML = filtreEqHTML("fe_fa", [...new Set(FA.joueurs.map(x => x.eq))].filter(e => e && VILLES[e]).sort()); xgMaj("fa");
  if (!SAL) chargerSalFa();
  const posOk = (x) => !pos || (pos === "G" ? x.pos === "G" : pos === "D" ? x.pos === "D" : x.pos !== "G" && x.pos !== "D");
  const v = (x) => x[tri];
  const L_ = FA.joueurs.filter(x => (!ty || x.type === ty) && posOk(x) && (!feq || x.eq === feq) && (q.length < 2 || nrm(x.n).includes(q)) && xgOk("fa", x))
    .sort((a, b) => (v(b) ?? -1) - (v(a) ?? -1) || (b.s || 0) - (a.s || 0));
  const ligne = (x, k) => {
    const eq = x.eq || "", p_ = x.pos === "G" ? L("Gardien", "Goalie") : x.pos === "D" ? L("Déf.", "D") : L("Avant", "F");
    const gros = tri === "rend" ? rendTxt(x.rend) : mD(x[tri]);
    const bon = tri === "rend" && x.rend != null ? (x.rend >= 1 ? "bon" : "mauvais") : "";
    const det = x.s != null ? `PBMV ${mD(x.s)} · ${L("réel", "real")} ${mD(x.vrai)} · Bargain ${rendTxt(x.rend)}` : L("pas dans PBMV (blessé ou dans les mineures)", "not in PBMV (injured or in the minors)");
    return `<button class="wi-l wi-r${x.id ? " sal-j" : ""}"${x.id ? ` data-k="${x.id + x.t}"` : ""} data-c="${eq}" style="${eq ? eqV(eq) : ""}"><span class="rg">${k + 1}</span>${wiRond({ n: x.n, pos: x.pos === "G" ? "" : x.pos, no: x.no, eqs: [[eq, 1]], eq, sv: x.pos === "G" ? 1 : undefined })}
      <span class="nm">${nomP(x.n, x.pos === "G" ? "g" : "j")}<small>${x.type} · ${p_} · ${x.age} ${L("ans", "yrs")}${eq ? " · " + villeBadge(eq, false) : ""}</small><span class="wi-st">${det}</span></span>
      <span class="v">${x[tri] != null ? `<span class="${bon}">${gros}</span>` : "–"}${tri === "s" ? AB("PBMV") : ""}<small>${tri === "s" ? L("vaut cette saison", "worth this season") : tri === "vrai" ? L("vrai salaire", "real salary") : "Bargain %"}</small></span></button>`;
  };
  el.innerHTML = tete + (L_.map(ligne).join("") || `<div class="card"><div class="vide">${L("Aucun joueur pour ce filtre.", "No player for this filter.")}</div></div>`)
    + `<p class="aide">${L("Liste : Pro Hockey Rumors", "List: Pro Hockey Rumors")}${FA.source_maj ? ` (${L("à jour au", "updated")} ${FA.source_maj})` : ""}. ${L("Chiffres : PB Market Value, mis à jour le", "Numbers: PB Market Value, updated")} ${dateCourte(FA.maj)}.</p>`;
}
// ---- Gerry's Mock Draft (Mitch, 27 nov. 2026 : « tu marques que c'est les prévisions de Gerry, que c'est pas basé sur un
// algo, seulement les opinions personnelles de notre observateur ») : 3 versions par année (mi-janvier, après la loterie,
// la semaine du repêchage), la même liste que PB SIM prend pour son repêchage. Rien ici ne sort d'un modèle.
async function gmdOnglet(){
  const el = $("#gmd");
  el.innerHTML = `<div class="card"><div class="vide">${L("Chargement…", "Loading…")}</div></div>`;
  const DR = await chargerDraft();
  const an = DR?.annee || "";
  const G = DR?.source === "gerry" ? DR.gerry || {} : null;
  const avis = `<p class="gmd-avis">${L("Ce mock n'a pas de %. Nos probabilités viennent de nos modèles ; celui-ci, c'est l'avis de Gerry Mitchell, notre observateur.",
    "This mock has no %. Our probabilities come from our models; this one is the take of Gerry Mitchell, our observer.")}</p>`;
  const tete = `<div class="cp-tete"><h2>Gerry's Mock Draft ${an}</h2><p>${L(
    "Trois versions par année : à la mi-saison, après la loterie (le vrai ordre des choix) et la semaine du repêchage, avec son article dans PB On The Wire. C'est aussi la liste que PB SIM prend pour son repêchage.",
    "Three versions a year: midseason, after the lottery (the real pick order) and draft week, with his column in PB On The Wire. It's also the list PB SIM uses for its draft.")}</p></div>`;
  if (!G || !DR?.liste?.length){
    el.innerHTML = tete + avis + `<div class="card"><div class="vide">${L(`Le premier mock ${an} de Gerry sort à la mi-janvier.`, `Gerry's first ${an} mock comes out in mid-January.`)}</div></div>`;
    return;
  }
  const ver = { 0: L("version d'automne", "fall edition"), 1: L("version de mi-saison", "midseason version"), 2: L("après la loterie", "after the lottery"), 3: L("la semaine du repêchage", "draft week") }[G.version] || "";
  const titre = G.titre ? L(G.titre.fr, G.titre.en) : "";
  const ligne = (c, i) => {
    const eq = c.eq && VILLES?.[c.eq] ? c.eq : "";
    const mot = c.mot ? L(c.mot.fr, c.mot.en) : "";
    return `<div class="dr-l gmd-l${eq ? "" : " gmd-se"}"${eq ? ` style="${eqV(eq)}"` : ""}><span class="dr-n">${i + 1}</span>${eq ? `<span class="t"><img src="${LOGO(eq)}" alt="" loading="lazy">${eq}${c.via ? `<small class="gmd-via">via ${c.via}</small>` : ""}</span>` : ""}
      <span class="dr-j">${c.n}<small>${[c.pos, c.club].filter(Boolean).join(" · ")}</small>${mot ? `<em class="gmd-mot">${mot}</em>` : ""}</span></div>`;
  };
  el.innerHTML = tete + avis + `<p class="aide">${titre ? `<b>${titre}</b> · ` : ""}${ver}${G.date ? ` · ${dateCourte(G.date)}` : ""}</p>`
    + `<div class="dr">${DR.liste.slice(0, 32).map(ligne).join("")}</div>`
    + (DR.liste.length > 32 ? `<details class="sv-po"><summary>${L("La suite de sa liste", "The rest of his list")}</summary><div class="dr">${DR.liste.slice(32).map((c, i) => ligne(c, i + 32)).join("")}</div></details>` : "")
    + `<p class="aide">${L("Les ordres de choix avant la loterie suivent le classement du jour où Gerry a écrit. Les choix échangés suivent leurs conditions connues ce jour-là (via = l'équipe d'origine).", "Pick orders before the lottery follow the standings on the day Gerry wrote. Traded picks follow their known conditions on that day (via = the original team).")}</p>`;
}
// Le rapport PBMV d'un joueur (toucher une ligne) a besoin de salaires.json : chargé une fois, en silence
let SAL_fa = null;
const chargerSalFa = () => SAL_fa || (SAL_fa = fetch(urlSai("salaires.json") + "?v=" + (D?.date || Date.now())).then(r => r.ok ? r.json() : null).then(d_ => { if (!SAL && d_?.joueurs) SAL = d_; }).catch(() => null));
document.addEventListener("click", (e) => {
  const t = e.target.closest?.("[data-faty]"); if (t){ S.fa_ty = t.dataset.faty; faOnglet(); return; }
  const r = e.target.closest?.("[data-fatri]"); if (r){ S.fa_tri = r.dataset.fatri; faOnglet(); return; }
  const p_ = e.target.closest?.("[data-fapos]"); if (p_){ S.fa_pos = p_.dataset.fapos; faOnglet(); }
});
document.addEventListener("input", (e) => { if (e.target.id === "fa-q") faOnglet(); });
async function trxOnglet(){
  const el = $("#trx");
  if (S.trx_v){ $("#f-trx").innerHTML = ""; $("#fe-trx").innerHTML = ""; return trxHist(S.trx_v); }
  if (!TRX){ el.innerHTML = `<div class="card"><div class="vide">${L("Chargement…", "Loading…")}</div></div>`; await chargerTrx(); }
  const tete = `<div class="cp-tete"><h2>Transactions</h2><p>${L(
    "Toutes les transactions de la saison, les plus récentes en haut. Chaque échange est noté sur 100 % pour chaque équipe : ce qu'elle reçoit, en PB Market Value (PBMV : ce que les joueurs valent, pas ce qu'ils coûtent), plus une valeur fixe par ronde de repêchage. 50 % = échange égal. Touche une transaction pour le détail.",
    "Every transaction of the season, newest first. Each trade is graded out of 100% for each team: what it gets, in PB Market Value (PBMV: what players are worth, not what they cost), plus a fixed value per draft round. 50% = even trade. Tap a transaction for the details.")}</p></div>`;
  if (!TRX?.items?.length){
    el.innerHTML = trxVues() + tete + `<div class="card"><div class="vide">${L("Les transactions arrivent au prochain calcul.", "Transactions arrive with the next update.")}</div></div>`;
    $("#f-trx").innerHTML = ""; return;
  }
  const fg = S.f_trx || "", feq = S.fe_trx || "";
  $("#f-trx").innerHTML = TRX_F.filter(([k]) => !k || TRX.items.some(t => t.g === k))
    .map(([k, fr, en]) => `<button class="chip" data-ftrx="${k}" aria-pressed="${fg === k}">${L(fr, en)}</button>`).join("");
  $("#fe-trx").innerHTML = filtreEqHTML("fe_trx", [...new Set(TRX.items.flatMap(t => t.eqs || []))].filter(e => VILLES[e]).sort());
  const fav = favLireApp();
  TRX_L = TRX.items.filter(t => (!fg || t.g === fg) && (!feq || (t.eqs || []).includes(feq)))
    .map((t, i) => [t, i]).sort((a, b) => ((b[0].eqs || []).includes(fav) && b[0].d === a[0].d) - ((a[0].eqs || []).includes(fav) && a[0].d === b[0].d) || a[1] - b[1]).map(x => x[0]).slice(0, 200);
  el.innerHTML = trxVues() + tete + (TRX_L.map(trxCarte).join("") || `<div class="card"><div class="vide">${L("Rien pour ce filtre.", "Nothing for this filter.")}</div></div>`)
    + `<p class="aide">${L("Source : ESPN (fil public des transactions). Mis à jour le", "Source: ESPN (public transactions feed). Updated")} ${dateCourte(TRX.maj)}.</p>`;
}
// La 2e note (src/trx_hist.py) : ce que chaque équipe a vraiment eu depuis, en points PB ajustés à l'ère
function trxRecul(t){
  const r = t.recul;
  if (!r) return "";
  if (!r.notes) return `<p class="trx-rec">${L("Avec le recul : trop tôt, presque rien de joué encore", "In hindsight: too early, almost nothing played yet")}</p>`;
  return `<p class="trx-rec">${L("Avec le recul", "In hindsight")} : ${Object.entries(r.notes).sort((a, b) => b[1] - a[1]).map(([e, v]) => `${ville(e)} <b>${v} %</b>`).join(" · ")}</p>`;
}
function trxPop(t){
  const g = TRX_G[t.g] || TRX_G.autre, eqs = t.eqs || [], n = t.notes, R = t.recoit || {};
  const vActif = (a) => a.choix ? `≈ ${trxM(a.v)}` : a.pbmv ? `${L("vaut", "worth")} ${trxM(a.pbmv)}${L("/an", "/yr")} (PBMV)` : a.autre ? "" : L("hors PBMV (espoir, mineures)", "not in PBMV (prospect, minors)");
  const liste = (a) => (a || []).map(x => `<p>${trxActif(x)}<small>${vActif(x)}</small></p>`).join("") || `<p><small>–</small></p>`;
  let corps;
  if (t.g === "echange" && eqs.length >= 2){
    corps = `<div class="trx-cols">${eqs.map(e => `<div class="trx-col"><h4>${villeBadge(e, false)}${n ? pbN(n[e]) : ""}</h4>
      <h5>${L("Reçoit", "Gets")}</h5>${liste(R[e])}${eqs.length === 2 ? `<h5 class="don">${L("Donne", "Gives")}</h5>${liste(R[eqs.find(x => x !== e)])}` : ""}</div>`).join("")}</div>`
      + (n ? `<div class="trx-bar">${eqs.map(e => `<i style="width:${n[e]}%;background:${coul(e)}"></i>`).join("")}</div>
      <p class="trx-ex">${L("La note : ce que chaque équipe reçoit, en PB Market Value (PBMV : ce que les joueurs valent, pas ce qu'ils coûtent), plus une valeur fixe par ronde de repêchage. 50 % = échange égal.",
        "The grade: what each team gets, in PB Market Value (PBMV: what players are worth, not what they cost), plus a fixed value per draft round. 50% = even trade.")}</p>`
      : `<p class="trx-ex">${L("Pas de note : aucun joueur de l'échange n'est dans PBMV.", "No grade: no player in this trade is in PBMV.")}</p>`);
    if (t.recul?.notes) corps += `<p class="trx-ex"><b>${L("Avec le recul", "In hindsight")}</b> : ${eqs.map(e => `${ville(e)} ${t.recul.notes[e]} % (${Math.round(t.recul.tot[e])} pts PB)`).join(" · ")}. ${L(
      "Ce que chaque équipe a vraiment eu depuis l'échange, en points PB ajustés à l'ère. Ça bouge au fil des saisons.",
      "What each team has really gotten since the trade, in era-adjusted PB points. It moves as seasons go by.")}</p>`;
  } else {
    const j = (t.joueurs || [])[0];
    corps = `<div class="trx-cols" style="grid-template-columns:1fr"><div class="trx-col"><h4>${villeBadge(eqs[0], false)}</h4><p>${t.res ? (EN ? t.res.en : t.res.fr) : echapper(Object.values(t.desc)[0])}</p>
      ${j?.pbmv ? `<h5>PBMV</h5><p>${echapper(j.n)}<small>${L("vaut", "worth")} ${trxM(j.pbmv)}${L(" par année", " per year")}${j.vrai > 1 ? ` · ${L("salaire actuel", "current salary")} ${trxM(j.vrai)}` : ""}</small></p>` : ""}</div></div>`;
  }
  const src = Object.entries(t.desc || {}).map(([e, d]) => EN ? `${ville(e)}: “${echapper(d)}”` : `${ville(e)} : « ${echapper(d)} »`).join("<br>");
  const C = palette(eqs[0] || "MTL");
  return `<div class="wi-carte trx-pop" role="dialog" aria-modal="true" style="--pf:${C.f};--pt:${C.t};--pb:${C.c};--eq:${coul(eqs[0] || "MTL")}">
    <header><div class="wi-hd"><div><b>${L(g[0], g[1])}</b><span>${trxDate(t.d)} · ${eqs.map(e => ville(e)).join(" ⇄ ")}</span></div></div><button type="button" class="wi-x" aria-label="${L("Fermer", "Close")}">×</button></header>
    ${corps}<p class="trx-src">${L("Source : ESPN", "Source: ESPN")}<br>${src}</p></div>`;
}
// ---- L'historique des échanges (src/trx_hist.py : Wikipédia, noté avec le recul) -------------------------------------
const TRXH_URL = () => new URL(EN ? "./" : "../", document.baseURI).href + "trx_hist/";
const TRXH_C = {};
const trxhGet = (p) => TRXH_C[p] || (TRXH_C[p] = fetch(TRXH_URL() + p + "?v=" + (D?.date || "")).then(r => r.ok ? r.json() : null).catch(() => null));
let TRXH_L = [];
const trxSaison = (s) => `${s.slice(0, 4)}-${s.slice(6, 8)}`;
const trxAn = (d) => new Date(d + "T12:00:00").toLocaleDateString(EN ? "en-CA" : "fr-CA", { day: "numeric", month: "short", year: "numeric" }).replace(".", "");
const trxhActif = (a) => a.choix ? trxRonde(a.choix) + (a.n ? ` (${echapper(a.n)})` : "") + (a.cond ? L(" (cond.)", " (cond.)") : "")
  : a.autre === "fc" ? L("considérations futures", "future considerations") : a.autre === "cash" ? L("argent", "cash") : echapper(a.n || "");
function trxhTitre(t){
  const n = t.notes || {};
  return Object.entries(t.recoit || {}).filter(([, a]) => a.length).sort((a, b) => (n[b[0]] ?? 0) - (n[a[0]] ?? 0))
    .map(([e, a]) => `${a.map(trxhActif).join(" + ")} ${L("à", "to")} ${villeBadge(e, false)}`).join(" <em>·</em> ");
}
function trxhCarte(t, i){
  const n = t.notes, max = n ? Math.max(...Object.values(n)) : null;
  const notes = n ? `<div class="trx-n">${Object.entries(n).sort((a, b) => b[1] - a[1]).map(([e, v]) =>
    `<div class="${v === max && v > 50 ? "gagne" : ""}">${villeBadge(e, false)}${pbN(v)}<small class="trx-pts">${Math.round(t.tot[e])} pts PB</small></div>`).join("")}</div>`
    : `<p class="trx-rec">${L("Aucun impact : presque personne n'a joué pour sa nouvelle équipe", "No impact: almost nobody played for his new team")}</p>`;
  return `<button type="button" class="card trx" data-trxh="${i}" style="--tc:#FFB81C"><div class="trx-h"><small>${trxAn(t.d)}</small><span class="trx-g">${L("Échange", "Trade")}</span></div>
    <p class="trx-t">${trxhTitre(t)}</p>${notes}</button>`;
}
function trxhPop(t){
  const eqs = t.eqs || Object.keys(t.recoit || {}), n = t.notes;
  const vA = (a, e) => a.autre ? "" : a.v > 0 ? `${Math.round(a.v)} pts PB · ${a.sa} ${a.sa > 1 ? L("saisons", "seasons") : L("saison", "season")} · ${a.pj} ${L("matchs avec", "games with")} ${ville(e)}`
    : a.re ? L(`échangé de nouveau : repêché par ${ville(a.re)}`, `traded again: drafted by ${ville(a.re)}`) : a.futur ? L("pas encore repêché", "not drafted yet")
    : a.id ? L(`n'a jamais vraiment joué pour ${ville(e)}`, `never really played for ${ville(e)}`) : a.choix && !a.n ? L("joueur repêché introuvable", "pick not found") : L("jamais dans la ligue (ou nom introuvable)", "never in the league (or name not found)");
  const liste = (a, e) => (a || []).map(x => `<p>${trxhActif(x)}<small>${vA(x, e)}</small></p>`).join("") || `<p><small>–</small></p>`;
  const C = palette(eqs[0] || "MTL");
  const page = t.page || (t.s ? `${t.s.slice(0, 4)}–${t.s.slice(0, 4) === "1999" ? "2000" : t.s.slice(6, 8)} NHL transactions` : "");
  return `<div class="wi-carte trx-pop" role="dialog" aria-modal="true" style="--pf:${C.f};--pt:${C.t};--pb:${C.c};--eq:${coul(eqs[0] || "MTL")}">
    <header><div class="wi-hd"><div><b>${L("Échange", "Trade")}</b><span>${trxAn(t.d)} · ${eqs.map(e => ville(e)).join(" ⇄ ")}</span></div></div><button type="button" class="wi-x" aria-label="${L("Fermer", "Close")}">×</button></header>
    <div class="trx-cols">${eqs.map(e => `<div class="trx-col"><h4>${villeBadge(e, false)}${n ? pbN(n[e]) : ""}</h4><h5>${L("Reçoit", "Gets")}</h5>${liste(t.recoit[e], e)}</div>`).join("")}</div>
    ${n ? `<div class="trx-bar">${eqs.map(e => `<i style="width:${n[e]}%;background:${coul(e)}"></i>`).join("")}</div>` : ""}
    <p class="trx-ex">${L("La note avec le recul : ce que chaque équipe a vraiment eu après l'échange, en points PB ajustés à l'ère (un gardien : ses victoires ajustées x 2), tant que le joueur est resté chez elle. Un choix de repêchage vaut ce que le joueur repêché lui a donné. 50 % = échange égal.",
      "The hindsight grade: what each team really got after the trade, in era-adjusted PB points (a goalie: his adjusted wins x 2), as long as the player stayed with it. A draft pick is worth what the drafted player gave it. 50% = even trade.")}</p>
    <p class="trx-src">${L("Source : Wikipédia", "Source: Wikipedia")}${page ? ` · <a href="https://en.wikipedia.org/wiki/${encodeURIComponent(page.replace(/ /g, "_"))}" target="_blank" rel="noopener">${echapper(page)}</a> (CC BY-SA)` : ""}</p></div>`;
}
async function trxHist(v){
  const el = $("#trx");
  el.innerHTML = trxVues() + `<div class="card"><div class="vide">${L("Chargement…", "Loading…")}</div></div>`;
  const idx = await trxhGet("index.json");
  const tete = (h, p) => `<div class="cp-tete"><h2>${h}</h2><p>${p}</p></div>`;
  const expl = L("Chaque échange est noté avec le recul : ce que chaque équipe a vraiment eu après, en points PB ajustés à l'ère, plus ce que les choix de repêchage sont devenus. 50 % = échange égal. Touche un échange pour le détail.",
    "Each trade is graded in hindsight: what each team really got afterwards, in era-adjusted PB points, plus what the draft picks became. 50% = even trade. Tap a trade for the details.");
  if (!idx?.saisons?.length){
    el.innerHTML = trxVues() + tete(L("Historique des échanges", "Trade history"), expl)
      + `<div class="card"><div class="vide">${L("L'historique arrive avec les prochains calculs, quelques saisons à la fois.", "The history arrives with the next updates, a few seasons at a time.")}</div></div>`;
    return;
  }
  let corps = "", sel = "";
  if (v === "s"){
    const s = S.trx_s && idx.saisons.some(x => x.s === S.trx_s) ? S.trx_s : idx.saisons[0].s;
    sel = `<label class="trx-sel">${L("Saison", "Season")} <select id="trx-sai">${idx.saisons.map(x => `<option value="${x.s}"${x.s === s ? " selected" : ""}>${trxSaison(x.s)} (${x.n})</option>`).join("")}</select></label>`;
    const d = await trxhGet(`s/${s}.json`);
    TRXH_L = (d?.echanges || []).map(t => ({ ...t, s, page: d.page })).sort((a, b) => b.d.localeCompare(a.d));
    corps = TRXH_L.map(trxhCarte).join("") || `<div class="card"><div class="vide">${L("Aucun échange trouvé sur la page de cette saison.", "No trade found on this season's page.")}</div></div>`;
    if (d?.autres?.length) corps += `<details class="card trx-autres"><summary>${L("Signatures et ballottage", "Signings and waivers")} (${d.autres.length})</summary>${d.autres.slice(0, 400).map(x =>
      `<p>${trxAn(x.d)} · ${echapper(x.n)} → ${villeBadge(x.vers, false)}${x.de ? ` <em>(${L("de", "from")} ${ville(x.de)})</em>` : ""} <small>${x.g === "ballottage" ? L("ballottage", "waivers") : L("signature", "signing")}</small></p>`).join("")}</details>`;
  } else if (v === "top"){
    TRXH_L = idx.top || [];
    corps = TRXH_L.map(trxhCarte).join("");
  } else {
    const eqs = Object.keys(idx.bilan || {}).filter(e => VILLES[e]).sort((a, b) => ville(a).localeCompare(ville(b)) || a.localeCompare(b));
    const fav = favLireApp();
    const e = S.trx_eq && eqs.includes(S.trx_eq) ? S.trx_eq : (eqs.includes(fav) ? fav : eqs[0]);
    sel = `<label class="trx-sel">${L("Équipe", "Team")} <select id="trx-eqh">${eqs.map(x => `<option value="${x}"${x === e ? " selected" : ""}>${ville(x)}${villeAns(x) ? ` (${villeAns(x)})` : ""}</option>`).join("")}</select></label>`;
    const b = idx.bilan[e] || {};
    const d = await trxhGet(`eq/${e}.json`);
    TRXH_L = d?.echanges || [];
    corps = `<div class="card trx-bilan">${villeBadge(e, false)} <span>${b.n || 0} ${L("échanges notés", "graded trades")} · ${L("moyenne", "average")} ${pbN(b.moy ?? 50)} · ${b.g || 0} ${L("gagnés", "won")} · ${b.p || 0} ${L("perdus", "lost")}</span></div>`
      + TRXH_L.map(trxhCarte).join("");
  }
  const titres = { s: L("Par saison", "By season"), top: L("Les plus déséquilibrés de l'histoire", "The most lopsided in history"), eq: L("Par équipe", "By team") };
  el.innerHTML = trxVues() + tete(titres[v], expl) + sel + corps
    + `<p class="aide">${L("Source : Wikipédia (pages « NHL transactions » de chaque saison, licence CC BY-SA), notes PuckProb. Mis à jour le", "Source: Wikipedia (each season's \"NHL transactions\" page, CC BY-SA license), PuckProb grades. Updated")} ${dateCourte(idx.maj)}.</p>`;
}
document.addEventListener("change", (e) => {
  if (e.target.id === "trx-sai"){ S.trx_s = e.target.value; trxOnglet(); }
  if (e.target.id === "trx-eqh"){ S.trx_eq = e.target.value; trxOnglet(); }
});
document.addEventListener("click", (e) => {
  const v = e.target.closest?.("#trx [data-trxv]");
  if (v){ S.trx_v = v.dataset.trxv; trxOnglet(); return; }
  const h = e.target.closest?.("#trx .trx[data-trxh]");
  if (h && TRXH_L[+h.dataset.trxh]){ const m = $("#wi-modal"); m.innerHTML = trxhPop(TRXH_L[+h.dataset.trxh]); m.hidden = false; return; }
});
document.addEventListener("click", (e) => {
  const f = e.target.closest?.("#f-trx [data-ftrx]");
  if (f){ S.f_trx = f.dataset.ftrx; trxOnglet(); return; }
  const c = e.target.closest?.("#trx .trx[data-trx]");
  if (c && TRX_L[+c.dataset.trx]){ const m = $("#wi-modal"); m.innerHTML = trxPop(TRX_L[+c.dataset.trx]); m.hidden = false; }
});

// Les noms PB (choisis par Mitch le 10 nov. 2026, mêmes acronymes en français et en anglais) : le titre de la section,
// l'ancien nom en petit dessous, et l'acronyme en petit à côté du chiffre pour les stats qu'on a inventées
const AB = (t) => `<i class="ab">${t}</i>`;
// La légende « Comment lire nos chiffres » (Mitch, 28 nov. 2026) : sous le titre de chaque section In House et dans
// chaque onglet de fiche
const chiffresHTML = () => `<details class="chf"><summary>${L("Comment lire nos chiffres", "How to read our numbers")}</summary><ul>
  <li>${probH(0.34)} <b>${L("Une probabilité", "A probability")}</b> : ${L("les chances que ça arrive, calculées par nos modèles. Le % jaune, c'est seulement pour ça.", "the chances it happens, from our models. The yellow % is only for that.")}</li>
  <li>${pbN(87)} <b>${L("Le PB % de nos stats maison", "The PB % of our in-house stats")}</b> : ${L("0 % = le joueur moyen de la ligue, 100 % = le niveau des 3 meilleurs. Ça peut dépasser 100 % ou être négatif.", "0% = the league's average player, 100% = the level of the top 3. It can go above 100% or below zero.")}</li>
  <li>${centChip(92)} <b>${L("Le rang centile", "The percentile rank")}</b> : ${L("sa place dans le classement de la stat, de 0 à 100. 92e = devant 92 % des joueurs classés. 100e = le n° 1.", "his place in the stat's ranking, from 0 to 100. 92nd = ahead of 92% of ranked players. 100th = No. 1.")}</li>
  <li><b>${L("Les valeurs", "Values")}</b> : ${L("des dollars, des points, des buts attendus (PBxG) : écrits avec leur unité.", "dollars, points, expected goals (PBxG): written with their unit.")}</li></ul></details>`;
const titrePB = (pb, ancien) => `<h2>${pb}</h2><p class="st-pb">${ancien}</p>${chiffresHTML()}<button type="button" class="pt-sec" data-ptsec="1">${ICO_PT}<span>${L("Partager", "Share")}</span></button>`;
// « Comment lire cette page » : le même petit mode d'emploi en haut de chaque section Stats et Courses
// « Comment lire cette page » : le même sur toutes les pages In House (Mitch, 4 déc. 2026 : tout standard). o.qui : ce
// qu'on touche (joueur, coach...), o.courbe : ce que montre la petite courbe, o.fleches : false = pas de ▲ ▼ dans la page
function lireHTML(gros, tableauEq = true, o = {}){
  const qui = o.qui || ["un joueur", "a player"];
  return `<details class="card lire"><summary>${L("Comment lire cette page", "How to read this page")}</summary><ul>
    <li><b>${L("Le gros chiffre", "The big number")}</b> : ${gros}</li>
    <li><b>${L("Le rang centile", "The percentile rank")}</b> ${centChip(92)} : ${L("sa place dans le classement de la section, de 0 à 100 (100e = le n° 1). Le même que sur sa fiche.", "his place in the section's ranking, from 0 to 100 (100th = No. 1). The same as on his page.")}</li>
    ${o.fleches === false ? "" : `<li><b>▲ ▼</b> : ${L("les places gagnées ou perdues depuis hier.", "spots gained or lost since yesterday.")}</li>`}
    <li><b>${L("La petite courbe", "The small curve")}</b> : ${o.courbe ? L(...o.courbe) : L("son chiffre depuis le début de la saison, pour voir s'il monte ou s'il descend.", "his number since the start of the season, to see whether he's rising or falling.")}</li>
    <li><b>${L("Les filtres", "The filters")}</b> : ${L("la barre « Filtres » (équipe, position, bassin de joueurs, recherche…). Les mêmes dans le tableau complet.", "the \"Filters\" bar (team, position, player pool, search…). The same ones in the full table.")}${tableauEq ? L(" Le classement des équipes compare les 32 clubs.", " The team ranking compares all 32 clubs.") : ""}</li>
    <li><b>${L("Voir le tableau complet", "See the full table")}</b> : ${L("tout le monde, toutes les colonnes, triable de partout.", "everyone, every column, sortable every way.")}</li>
    <li><b>${L("Toucher " + qui[0], "Tap " + qui[1])}</b> : ${L("sa fiche complète, avec le pourquoi en mots.", "the full page, with the why in words.")}</li></ul></details>`;
}
// ---- Power rankings de la semaine (src/power.py) : les 32 équipes et les 25 meilleurs patineurs --------------------
let PWR = null, PWR_p = null;
const chargerPwr = () => PWR_p || (PWR_p = saiAttendre().then(() => { const sai0 = S.sai || "";
  return fetch(urlSai("power.json") + "?v=" + (D?.date || Date.now())).then(r => r.ok ? r.json() : null).then(g => (S.sai || "") === sai0 ? (PWR = g) : PWR); }).catch(() => null));
const pwrMv = (x) => x.dr == null ? (x.nouveau ? `<span class="mvt up">${L("nouveau", "new")}</span>` : "") : mvtHTML(x.dr);
const dateCourte = (j) => j ? new Date(j + "T12:00").toLocaleDateString(EN ? "en-US" : "fr-CA", { day: "numeric", month: "long" }) : "";
async function pwrOnglet(){
  const el = $("#pwr");
  if (await saiNon("pwr", el)) return;
  if (!PWR){ el.innerHTML = `<div class="card"><div class="vide">${L("Chargement…", "Loading…")}</div></div>`; await chargerPwr(); }
  if (!PWR?.equipes?.length && !PWR?.joueurs?.length){ el.innerHTML = `<div class="card"><div class="vide">${L("Les power rankings arrivent au prochain calcul.", "Power rankings arrive with the next update.")}</div></div>`; return; }
  // (une saison passée calculée sans ses équipes : on ouvre sur les joueurs)
  const mode = !PWR.equipes?.length && (S.pwr || "eq") === "eq" ? "j" : S.pwr || "eq";
  // Le filtre par équipe et la recherche, comme dans toutes les sections (Mitch, 13 nov. 2026 : « le search by team
  // fonctionne pas partout ; assure-toi qu'il fonctionne partout »). Équipes : la recherche cherche le nom de la ville.
  const feq = S.fe_pwr || "", q = nrm($("#pwr-q")?.value || "");
  $("#pwr-q").placeholder = mode === "eq" ? L("Chercher une équipe", "Search a team") : L("Chercher un joueur", "Search a player");
  $("#fe-pwr").innerHTML = filtreEqHTML("fe_pwr", [...new Set(PWR.equipes.map(x => x.t))].filter(Boolean).sort());
  xgMaj("pwr"); if ($("#xg-pwr")) $("#xg-pwr").hidden = mode === "eq";            // le bassin de joueurs : pas pour les équipes
  const garde = (t, n) => (!feq || t === feq) && (q.length < 2 || nrm(n || "").includes(q));
  if (!S.sai) await chargerPbxg();
  $("#f-pwr").innerHTML = [["eq", L("Équipes", "Teams")], ["j", L("Joueurs", "Players")], ["g", L("Gardiens", "Goalies")], ["r", L("Recrues", "Rookies")], ["x", "PBxG"]]
    .filter(([k]) => (k === "eq" && PWR.equipes?.length) || k === "j" || (k === "x" ? !S.sai && PBXG.idx?.e : k === "g" ? PWR.gardiens?.length : PWR.recrues?.length)).map(([k, n]) => `<button class="chip big" data-pw="${k}" aria-pressed="${k === mode}">${n}</button>`).join("");
  const ref = PWR.ref ? L(`Les flèches : depuis le classement du ${dateCourte(PWR.ref)}.`, `Arrows: since the ${dateCourte(PWR.ref)} ranking.`) : L("Les flèches arrivent la semaine prochaine.", "Arrows show up next week.");
  const sousT = { eq: L("Power rankings · Équipes", "Power rankings · Teams"), j: L("Power rankings · Joueurs", "Power rankings · Players"),
                  g: L("Power rankings · Gardiens", "Power rankings · Goalies"), r: L("Power rankings · Recrues", "Power rankings · Rookies") }[mode];
  const tete = `<div class="cp-tete">${titrePB("PB Dominance Rating", sousT)}<p>${mode === "g"
    ? L(`Les ${PWR.gardiens.length} gardiens les plus dominants en ce moment. D'abord la qualité de sa saison : notre cote de confiance (le PBGC : il arrête plus que prévu, son équipe joue en confiance devant lui, son coach le fait jouer). Puis sa forme : son % d'arrêts sur ses ${PWR.n_forme} derniers départs. Puis ses victoires. Au moins ${PWR.min_departs} départs.`,
        `The ${PWR.gardiens.length} most dominant goalies right now. First the quality of his season: our confidence rating (PBGC: he stops more than expected, his team plays with confidence in front of him, his coach plays him). Then his form: his save % over his last ${PWR.n_forme} starts. Then his wins. At least ${PWR.min_departs} starts.`)
    : mode === "r" ? L(`Les ${PWR.recrues.length} recrues les plus dominantes en ce moment, classées seulement entre recrues : ce qu'elles valent sur la saison, leur forme sur leurs ${PWR.n_forme} derniers matchs et où elles s'en vont. Recrue : au plus ${PWR.max_pj_recrue} matchs dans la ligue avant cette saison.`,
        `The ${PWR.recrues.length} most dominant rookies right now, ranked only against rookies: what they're worth over the season, their form over their last ${PWR.n_forme} games and where they're headed. Rookie: at most ${PWR.max_pj_recrue} league games before this season.`)
    : mode === "eq"
    ? L("Qui est le plus fort en ce moment, pas juste qui a le plus de points. On regarde d'abord la force réelle de chaque club, qui monte quand il bat de bonnes équipes et baisse quand il perd contre des faibles, puis ses points et ses buts pour et contre. Mis à jour chaque jour, les flèches comparent avec le classement de la semaine passée.",
        "Who's the strongest right now, not just who has the most points. First the real strength of each club, which goes up when it beats good teams and down when it loses to weak ones, then its points and its goals for and against. Updated daily; the arrows compare with last week's ranking.")
    : L(`Les patineurs les plus dominants en ce moment : ce qu'ils valent sur la saison, leur forme sur leurs ${PWR.n_forme} derniers matchs et où ils s'en vont d'ici la fin. Au moins ${PWR.min_pj} matchs joués.`,
        `The most dominant skaters right now: what they're worth over the season, their form over their last ${PWR.n_forme} games and where they're headed by season's end. At least ${PWR.min_pj} games played.`)} ${ref}</p></div>`;
  let lignes;
  if (mode === "x" && PBXG.idx?.e){
    // PBxG (Mitch, 27 nov. 2026) : les équipes classées par différentiel de buts attendus (pour moins contre), avec
    // ce que les vrais buts en disent (au-dessus ou en dessous de leurs chances)
    const E = Object.entries(PBXG.idx.e).map(([t, e]) => ({ t, pj: e[0], bp: e[1], xp: e[2], bc: e[3], xc: e[4], d: e[2] - e[4] }))
      .filter(x => garde(x.t, nomEq(x.t) + " " + x.t)).sort((a, b) => b.d - a.d);
    clReg("pwr", E, "x");
    const sg = (v) => (v > 0 ? "+" : v < 0 ? "−" : "") + n1v(Math.abs(v));
    lignes = `<div class="cp-tete">${titrePB("PBxG", L("Power rankings · PBxG", "Power rankings · PBxG"))}<p>${L("Les équipes classées par différentiel de PBxG : les buts attendus qu'elles se créent, moins ceux qu'elles donnent. Ça dit qui contrôle vraiment le jeu, peu importe la chance. Toucher une équipe ouvre sa carte des tirs.",
      "Teams ranked by PBxG differential: the expected goals they create, minus the ones they give up. It says who really controls play, luck aside. Tap a team for its shot chart.")}</p></div>` + E.map((x, i) =>
      `<div class="wi-l wi-r pwr-e pbx-l" data-c="${x.t}" data-pbxt="${x.t}" style="${eqV(x.t)}"><span class="rg">${i + 1}</span><img class="lg" src="${LOGO(x.t)}" alt="" loading="lazy">
        <span class="nm">${nomEq(x.t)}<small>PBxG ${L("pour", "for")} ${n1v(x.xp)} · ${L("contre", "against")} ${n1v(x.xc)} · ${x.pj} ${L("matchs", "games")}</small><span class="wi-st">${L("vrais buts", "actual goals")} ${x.bp}-${x.bc} · ${L("finition", "finishing")} ${sg(x.bp - x.xp)} · ${L("gardiens", "goalies")} ${sg(x.xc - x.bc)}</span></span>
        <span class="v"><b class="${x.d >= 0 ? "pbx-p" : "pbx-m"}">${sg(x.d)}</b><small>${L("différentiel PBxG", "PBxG differential")}</small></span></div>`).join("");
    el.innerHTML = saiBandeau("pwr") + lignes + `<p class="aide">${L("Finition : vrais buts moins PBxG pour (au-dessus de zéro = ses tireurs marquent plus que prévu). Gardiens : PBxG contre moins vrais buts contre (au-dessus de zéro = ses gardiens volent des buts).", "Finishing: actual goals minus PBxG for (above zero = its shooters score more than expected). Goalies: PBxG against minus actual goals against (above zero = its goalies steal goals).")}</p>`;
    ptListeTab("p-pwr");
    return;
  }
  if (mode === "eq"){
    Object.assign(COTE, { n: PWR.equipes.length, inv: false });
    const LE = PWR.equipes.filter(x => garde(x.t, nomEq(x.t) + " " + x.t)); clReg("pwr", LE, "eq");
    lignes = LE.map(x => { const [v, d, p] = x.fiche || [0, 0, 0], diff = x.bp - x.bc;
      return `<div class="wi-l wi-r pwr-e" data-c="${x.t}" style="${eqV(x.t)}"><span class="rg">${x.rg}${pwrMv(x)}</span><img class="lg" src="${LOGO(x.t)}" alt="" loading="lazy">
        <span class="nm">${nomEq(x.t)}<small>${v}-${d}-${p} · ${x.pts} pts ${L("en", "in")} ${x.pj} ${L("matchs", "games")}</small><span class="wi-st">${L("buts", "goals")} ${x.bp}-${x.bc} (${diff > 0 ? "+" : ""}${diff}) · ${L("projeté", "projected")} ${Math.round(x.proj)} pts · ${L("Coupe", "Cup")} ${pc1(x.p_coupe)} %</span></span>
        <span class="v">${coteHTML(x.rg)}${x.pc != null ? pbN(x.pc) : x.idx ?? "–"}${AB("PBDR")}<small>${L("indice de puissance", "power index")}${pbAv(x)}</small>${pbSpark(x)}</span></div>`; }).join("");
  } else if (mode === "g"){
    Object.assign(COTE, { n: PWR.n_gardiens || PWR.gardiens.length, inv: false });
    const LG = PWR.gardiens.filter(x => garde(x.eq, x.n) && xgOk("pwr", x, true)), nG = LG.length;
    clReg("pwr", LG, "g");
    lignes = LG.slice(0, nG).map(x => `<div class="wi-l wi-r pwr-j" data-c="${x.eq}" data-pid="${x.id ?? ""}" style="${eqV(x.eq)}"><span class="rg">${x.rg}${pwrMv(x)}</span><span class="wi-rond" style="${eqV(x.eq)}">${plaqueIn(x.no, x.n, "G")}</span>
        <span class="nm">${nomP(x.n, "g")}<small>${x.eq} · ${x.v} ${L("V", "W")} ${L("en", "in")} ${x.pj} ${L("départs", "starts")} · ${sv3(x.sv)}${x.mba != null ? ` · ${bpg2(x.mba)} ${L("moy.", "GAA")}` : ""}</small><span class="wi-st">${L("forme : ", "form: ")}${sv3(x.sv5)} ${L("en", "in")} ${x.n5} ${L("départs", "starts")} (${x.v5} ${L("V", "W")})${x.gcr != null ? ` · PBGC ${x.gcr}` : ""}</span></span>
        <span class="v">${coteHTML(x.rg)}${x.pc != null ? pbN(x.pc) : x.idx ?? "–"}${AB("PBDR")}<small>${L("indice de puissance", "power index")}${pbAv(x)}</small>${pbSpark(x)}</span></div>`).join("") + vpBtn("pwr-g", nG, LG.length);
  } else {
    const LJ = mode === "r" ? PWR.recrues : PWR.joueurs;
    Object.assign(COTE, { n: (mode === "r" ? PWR.n_recrues : PWR.n_classes) || 500, inv: false });
    const LJf = LJ.filter(x => garde(x.eq, x.n) && (mode === "eq" || xgOk("pwr", x))), kJ = "pwr-" + mode, nJ = Math.min(100, LJf.length);
    clReg("pwr", LJf, mode);
    lignes = LJf.slice(0, nJ).map(x => { const [b, a, n] = x.forme || [0, 0, 0], c = x.c || {};
      return `<div class="wi-l wi-r pwr-j" data-c="${x.eq}" data-pid="${x.id ?? ""}" style="${eqV(x.eq)}"><span class="rg">${x.rg}${pwrMv(x)}</span><span class="wi-rond" style="${eqV(x.eq)}">${plaqueIn(x.no, x.n, x.pos)}</span>
        <span class="nm">${nomP(x.n, "j")}<small>${x.eq} · ${c.b ?? 0} B · ${c.a ?? 0} A · ${c.pts ?? 0} PTS ${L("en", "in")} ${x.pj} ${L("matchs", "games")}</small><span class="wi-st">${L("forme : ", "form: ")}${b} B, ${a} A ${L("en", "in")} ${n} ${L("matchs", "games")} · ${L("projeté", "projected")} ${x.proj} pts · ${L("mérite", "deserves")} ${mD(x.s)}</span></span>
        <span class="v">${coteHTML(x.rg)}${x.pc != null ? pbN(x.pc) : x.idx ?? "–"}${AB("PBDR")}<small>${L("indice de puissance", "power index")}${pbAv(x)}</small>${pbSpark(x)}</span></div>`; }).join("") + vpBtn(kJ, nJ, LJf.length);
  }
  el.innerHTML = saiBandeau("pwr") + tete + lireHTML(L("son PB Dominance Rating : 0 % = dans la moyenne, 100 % = le niveau des 3 meilleurs.", "its PB Dominance Rating: 0% = average, 100% = the level of the top 3."), false,
    { qui: mode === "eq" || mode === "x" ? ["une équipe", "a team"] : ["un joueur", "a player"], courbe: ["son chiffre semaine après semaine.", "the number week after week."] }) + (lignes || `<div class="card"><div class="vide">${L("Personne de cette équipe dans ce classement.", "Nobody from this team in this ranking.")}</div></div>`) + `<p class="aide">${L("Mis à jour le", "Updated")} ${dateCourte(PWR.maj)}.</p>`;
  ptListeTab("p-pwr");
}
document.addEventListener("click", (e) => { const b = e.target.closest?.("#f-pwr .chip"); if (b){ S.pwr = b.dataset.pw; pwrOnglet(); } });
// Une équipe de la vue PBxG : sa page, sur sa carte des tirs
document.addEventListener("click", (e) => { const r = e.target.closest?.("#pwr [data-pbxt]"); if (r && typeof ouvrirEquipe === "function"){ e.stopPropagation(); ouvrirEquipe(r.dataset.pbxt, "tirs"); } }, true);

// ---- Arbitres (src/arbitres.py) : les gars que les arbitres aiment pas, et leurs chouchous -----------------------
let ARB = null, ARB_p = null;
const chargerArb = () => ARB_p || (ARB_p = saiAttendre().then(() => { const sai0 = S.sai || "";
  return fetch(urlSai("arbitres.json") + "?v=" + (D?.date || Date.now())).then(r => r.ok ? r.json() : null).then(a => (S.sai || "") === sai0 ? (ARB = a) : ARB); }).catch(() => null));
const ARB_TRIS = { bas: ["Pas aimés des arbitres", "Refs don't like"], haut: ["Chouchous", "Refs' favorites"], ob: ["Obtient le plus", "Draws the most"],
                   pr: ["Prend le plus", "Takes the most"], avance: ["Quand son équipe mène", "When his team leads"], retard: ["Quand son équipe tire de l'arrière", "When his team trails"] };
const n1a = (v) => v == null ? "–" : (Math.round(v * 10) / 10).toFixed(1).replace(".", EN ? "." : ",");
const sg2 = (v) => v == null ? "–" : (v > 0 ? "+" : v < 0 ? "−" : "") + Math.abs(v).toFixed(2).replace(".", EN ? "." : ",");
async function arbOnglet(){
  const el = $("#arb");
  if (await saiNon("arb", el)) return;
  if (!ARB){ el.innerHTML = `<div class="card"><div class="vide">${L("Chargement…", "Loading…")}</div></div>`; await chargerArb(); }
  if (!ARB?.joueurs?.length){ el.innerHTML = `<div class="card"><div class="vide">${L("La section Arbitres se remplit avec la récolte des jeux-par-jeux : quelques calculs.", "The Refs section fills up as play-by-plays are harvested: a few updates.")}</div></div>`; return; }
  const tri = S.arbtri || "bas", q = nrm($("#arb-q").value), feq = S.fe_arb || "";
  $("#arb-q").placeholder = L("Chercher un joueur", "Search a player");
  $("#f-arb-tri").innerHTML = `<span class="lbl">${L("Trier", "Sort")}</span>` + Object.entries(ARB_TRIS).map(([k, n]) => `<button class="chip" data-at="${k}" aria-pressed="${k === tri}">${L(...n)}</button>`).join("");
  $("#fe-arb").innerHTML = filtreEqHTML("fe_arb", [...new Set(ARB.joueurs.map(x => x.eq))].filter(Boolean).sort()); xgMaj("arb");
  const etat = (x, e) => x.etats?.[e]?.[4] ?? 0;
  const cle = { bas: (x) => x.net, haut: (x) => -x.net, ob: (x) => -x.ob60, pr: (x) => -x.pr60, avance: (x) => etat(x, "avance"), retard: (x) => etat(x, "retard") }[tri];
  const liste = ARB.joueurs.filter(x => (!feq || x.eq === feq) && (q.length < 2 || nrm(x.n).includes(q)) && xgOk("arb", x)).sort((a, b) => cle(a) - cle(b));
  clReg("arb", liste, tri);
  const val = (x) => tri === "ob" ? [n1a(x.ob60), L("obtenues / 60 min", "drawn / 60 min")] : tri === "pr" ? [n1a(x.pr60), L("prises / 60 min", "taken / 60 min")]
    : tri === "avance" || tri === "retard" ? [sg2(etat(x, tri)), tri === "avance" ? L("quand son équipe mène", "when his team leads") : L("quand son équipe tire de l'arrière", "when his team trails")]
    : [sg2(x.net), L("vs attendu, par heure", "vs expected, per hour")];
  const lg = ARB.ligue60 || {};
  const tete = `<div class="cp-tete">${titrePB("PB Ref Bias %", L("Les arbitres", "The refs"))}<p>${L(
    "Les gars que les arbitres ont dans le collimateur, et leurs chouchous. Pour chaque joueur, on compte les pénalités qu'il se fait siffler et celles qu'il fait siffler contre l'autre équipe. Puis on compare avec un joueur pareil, à la même position, avec le même temps de glace et dans les mêmes situations : les arbitres sifflent plus facilement contre l'équipe qui mène, alors un gars qui joue souvent en avance n'est pas puni pour ça. Négatif = il se fait siffler plus et obtient moins que prévu : les arbitres l'aiment pas. Positif = un chouchou. Touche un joueur pour le détail.",
    "The players the refs have their eye on, and their favorites. For each player, we count the penalties called on him and the ones he draws from the other team. Then we compare with a similar player, at the same position, with the same ice time and in the same situations: refs call penalties more easily against the team that's leading, so a guy who often plays with the lead isn't punished for it. Negative = he gets called more and draws less than expected: the refs don't like him. Positive = a favorite. Tap a player for the details.")}</p></div>${lireHTML(L("pénalités en sa faveur moins contre lui, par rapport à ce qui était attendu, par heure de jeu.", "penalties for him minus against him, compared with what was expected, per hour of play."))}`;
  Object.assign(COTE, { n: ARB.joueurs.length, inv: true });
  const lignes = liste.slice(0, 100).map((x, i) => { const [v, lib] = val(x);
    return `<button class="wi-l wi-r arb-j" data-id="${x.id}" data-c="${x.eq}" style="${eqV(x.eq)}"><span class="rg">${i + 1}${mvtHTML(pbDr(x, tri === "bas" ? null : tri))}</span><span class="wi-rond" style="${eqV(x.eq)}">${plaqueIn(x.no, x.n, x.pos)}</span>
      <span class="nm">${nomP(x.n, "j")}<small>${x.eq} · ${x.pj} ${L("matchs", "games")} · ${n1a(x.h)} h</small><span class="wi-st">${L("obtient", "draws")} ${n1a(x.ob)} (${L("att.", "exp.")} ${n1a(x.ob_att)}) · ${L("prend", "takes")} ${n1a(x.pr)} (${L("att.", "exp.")} ${n1a(x.pr_att)})</span></span>
      <span class="v">${coteHTML(x.rg, ARB.joueurs.length, true)}${pbBloc(x, tri === "bas" ? null : tri, "PBRB", L(...ARB_TRIS[tri]), `${v} ${lib}`)
        ?? `<span class="${parseFloat(String(v).replace("−", "-").replace(",", ".")) < 0 ? "mauvais" : "bon"}">${v}</span><small>${lib}</small>`}</span></button>`; }).join("")
    || `<div class="card"><div class="vide">${L("Aucun joueur trouvé.", "No player found.")}</div></div>`;
  // Les mieux traités : le % « Chouchous » de ses joueurs, selon leurs heures de glace
  const eqA = Object.entries(parEq(ARB.joueurs, x => x.eq, x => x.pcs?.haut ?? null, x => x.h)).map(([t, a]) => ({ t, v: moyP(a), txt: pbTxt(moyP(a)) }));
  el.innerHTML = saiBandeau("arb") + tete + eqClassementHTML(eqA, L("les mieux traités par les arbitres", "best treated by the refs")) + lignes + `<p class="aide">${L("Source : jeu-par-jeu et feuilles de match de la ligue.", "Source: league play-by-play and game sheets.")} ${ARB.matchs} ${L("matchs cette saison. Mis à jour le", "games this season. Updated")} ${ARB.maj || ""}.</p>`;
  ptListeTab("p-arb");
}
// ---- L'onglet Arbitres de la fenêtre joueur, façon PB Player DNA (Mitch, 28 nov. 2026 : « j'aime beaucoup comment
// l'onglet PB Analytics est fait dans les profils, fais pareil pour les refs ») : des barres de rang centile parmi tous
// les joueurs de la saison (100 = celui que les arbitres traitent le mieux, la ligne blanche = la médiane), le détail
// par situation, et ses saisons passées en points sous chaque barre (les saisons complètes de la machine à remonter le
// temps). La carte de partage (arbCarte, plus bas) reste celle des posts.
const ARB_PASSE = {};
const chargerArbPasse = (sa) => ARB_PASSE[sa] || (ARB_PASSE[sa] = fetch(new URL(EN ? "./" : "../", document.baseURI).href + `saisons/${sa}/complete/arbitres.json?v=` + (D?.date || Date.now()))
  .then(r => r.ok ? r.json() : null).catch(() => null));
// Les mesures (une fonction par barre ; plus haut = mieux traité par les arbitres)
const ARB_M = {
  net: (x) => x.net,
  ob: (x) => x.h ? (x.ob - x.ob_att) / x.h : null,           // obtient plus que prévu
  pr: (x) => x.h ? -(x.pr - x.pr_att) / x.h : null,          // prend MOINS que prévu
  avance: (x) => x.etats?.avance?.[4], egal: (x) => x.etats?.egal?.[4], retard: (x) => x.etats?.retard?.[4],
};
function arbRangs(J){
  // Le rang centile de chaque joueur pour chaque mesure (0 = le pire, 100 = le mieux traité)
  const out = {};
  for (const [k, f] of Object.entries(ARB_M)){
    const v = J.map(x => [String(x.id), f(x)]).filter(z => z[1] != null && isFinite(z[1])).sort((a, b) => a[1] - b[1]);
    const n = v.length;
    v.forEach(([i], r) => { (out[i] = out[i] || {})[k] = n > 1 ? Math.round(100 * r / (n - 1)) : 50; });
  }
  return out;
}
async function arbDna(id, p){
  const x = ARB?.joueurs?.find(y => String(y.id) === String(id));
  if (!x){ p.innerHTML = `<section class="fen-s"><p class="aide">${L("Pas assez de minutes cette saison pour juger les arbitres.", "Not enough minutes this season to judge the refs.")}</p></section>`; return; }
  const sc = ARB.saison || saisonCour();
  const passees = (SAI?.saisons ? Object.keys(SAI.saisons) : ["20232024", "20242025", "20252026"]).filter(sa => sa < String(sc)).sort();
  const PA = {}; await Promise.all(passees.map(async sa => { PA[sa] = await chargerArbPasse(sa); }));
  if (FEN.x?.id !== id) return;
  const RG = { [sc]: arbRangs(ARB.joueurs) };
  for (const sa of passees) if (PA[sa]?.joueurs?.length) RG[sa] = arbRangs(PA[sa].joueurs);
  const moi = RG[sc][String(id)] || {};
  const ses = Object.keys(RG).filter(sa => RG[sa][String(id)]).sort();
  const autres = (k) => ses.length > 1 ? ses.map(sa => [sa, RG[sa][String(id)]?.[k]]) : null;
  const n1 = (v) => v == null ? "–" : n1a(v);
  const e_ = (k) => x.etats?.[k] || [];
  const val = {
    ob: L(`${n1(x.ob)} obtenues · ${n1(x.ob_att)} attendues`, `${n1(x.ob)} drawn · ${n1(x.ob_att)} expected`),
    pr: L(`${n1(x.pr)} prises · ${n1(x.pr_att)} attendues`, `${n1(x.pr)} taken · ${n1(x.pr_att)} expected`),
  };
  for (const k of ["avance", "egal", "retard"]){ const v = e_(k);
    val[k] = L(`obt. ${n1(v[0])} (att. ${n1(v[1])}) · prises ${n1(v[2])} (att. ${n1(v[3])})`, `drawn ${n1(v[0])} (exp. ${n1(v[1])}) · taken ${n1(v[2])} (exp. ${n1(v[3])})`); }
  const nom = { ob: L("Pénalités obtenues", "Penalties drawn"), pr: L("Pénalités prises", "Penalties taken"),
    avance: L("Son équipe mène", "His team leads"), egal: L("Égalité", "Tied"), retard: L("Son équipe tire de l'arrière", "His team trails") };
  const barre = (k) => dnaBarre(nom[k], val[k], moi[k], autres(k));
  const g = rgC(x.rg, ARB.joueurs.length, true);           // le même que dans la liste In House
  const top = g == null ? "" : g >= 50 ? L(`Mieux traité que ${g} % des joueurs`, `Treated better than ${g}% of players`) : L(`Moins bien traité que ${100 - g} % des joueurs`, `Treated worse than ${100 - g}% of players`);
  p.innerHTML = `<section class="fen-s"><h3>PB Ref Bias <em>${L("saison", "season")} ${dnaSai(String(sc))} · ${x.pj} ${L("PJ", "GP")} · ${n1a(x.h)} ${L("h de glace", "h of ice")}</em></h3>
      ${chiffresHTML()}<div class="dna-big"><b style="color:${dnaCoul(g)}">${cent(g)}</b><span><strong>PB Ref Bias</strong>${top}<br>${L("Rang centile : 100 = le joueur que les arbitres traitent le mieux, la ligne blanche = la médiane.", "Percentile rank: 100 = the player the refs treat best, the white line = the median.")}</span></div>
      ${ses.length > 1 ? `<div class="dna-dots" style="margin:-2px 0 8px">${ses.map(sa => `<span>${dnaSai(sa)} <b style="color:${dnaCoul(sa === String(sc) ? g : RG[sa][String(id)]?.net)}">${cent(sa === String(sc) ? g : RG[sa][String(id)]?.net)}</b></span>`).join("")}</div>` : ""}
      <div class="dna-g">${L("Les pénalités", "The penalties")}</div>${barre("ob")}${barre("pr")}
      <div class="dna-g">${L("Selon le pointage", "By the score")}</div>${barre("avance")}${barre("egal")}${barre("retard")}
      <p class="aide">${L("Comparé à un joueur pareil (même position, même temps de glace) dans les mêmes situations : quand son équipe mène, à égalité, quand elle tire de l'arrière. Pénalités obtenues : plus que prévu = bon. Prises : moins que prévu = bon.",
        "Compared with a similar player (same position, same ice time) in the same situations: when his team leads, tied, when it trails. Penalties drawn: more than expected = good. Taken: fewer than expected = good.")}</p></section>
    <section class="fen-s"><h3>${L("Sa place", "His rank")} <em>${L("parmi", "among")} ${ARB.joueurs.length} ${L("joueurs", "players")}</em></h3>
      <div class="dna-ctx"><div><small>${L("Rang PB Ref Bias", "PB Ref Bias rank")}</small><b>${ARB.joueurs.length - x.rg + 1}<small> / ${ARB.joueurs.length}</small></b></div>
      <div><small>${L("Obtenues / 60 min", "Drawn / 60 min")}</small><b>${n1(x.ob60)}</b></div><div><small>${L("Prises / 60 min", "Taken / 60 min")}</small><b>${n1(x.pr60)}</b></div></div>
      <p class="aide">${L("Tous les joueurs dans PB Ref Bias % (In House Stats).", "Every player in PB Ref Bias % (In House Stats).")}</p></section>`;
}
function arbCarte(id){
  const x = ARB?.joueurs?.find(y => String(y.id) === String(id)); if (!x) return;
  const E = [["avance", L("Son équipe mène", "His team leads")], ["egal", L("Égalité", "Tied")], ["retard", L("Son équipe tire de l'arrière", "His team trails")]];
  const m = fenCible("arb", id); if (!m) return;          // la fenêtre joueur (sinon : le popup du robot des posts)
  m.innerHTML = `<div class="wi-carte" role="dialog" aria-modal="true" aria-label="${x.n}" data-pid="${x.id ?? id}" data-ms="${saisonCour()}:${String(x.eq || eqPrincipale(x) || "").split(",").pop()}" style="${eqV(x.eq)}"><header><div class="wi-hd"><span class="wi-rond" style="${eqV(x.eq)}">${plaqueIn(x.no, x.n, x.pos)}</span><div><b>${x.n}</b><span>${x.eq} · ${x.pj} ${L("matchs", "games")} · ${n1a(x.h)} ${L("h de glace (saison passée à moitié)", "h of ice time (last season half)")}</span></div></div><button class="wi-x" type="button" aria-label="${L("Fermer", "Close")}">×</button></header>
    <p class="aide" style="margin:8px 16px">${L("Les pénalités qu'il obtient et qu'il prend, comparées à un joueur pareil dans les mêmes situations.", "Penalties he draws and takes, compared with a similar player in the same situations.")}</p>
    <div class="tbl"><table class="serre"><thead><tr><th></th><th>${L("Obt.", "Drawn")}</th><th>${L("Att.", "Exp.")}</th><th>${L("Prises", "Taken")}</th><th>${L("Att.", "Exp.")}</th></tr></thead><tbody>
    ${E.map(([k, n]) => { const v = x.etats?.[k] || []; return `<tr><td>${n}</td><td>${n1a(v[0])}</td><td>${n1a(v[1])}</td><td>${n1a(v[2])}</td><td>${n1a(v[3])}</td></tr>`; }).join("")}
    <tr><td><b>Total</b></td><td><b>${n1a(x.ob)}</b></td><td>${n1a(x.ob_att)}</td><td><b>${n1a(x.pr)}</b></td><td>${n1a(x.pr_att)}</td></tr></tbody></table></div></div>`;
  ptCarte(m, x, sg2(x.net), "PBRB · PB Ref Bias %",
    `${L("Arbitres n° ", "Refs #")}${x.rg} ${L("sur", "of")} ${ARB.joueurs.length} ${L("(1 = le moins aimé)", "(1 = least liked)")} · ${x.eq}`);
  m.hidden = false;
}
document.addEventListener("click", (e) => {
  const t = e.target.closest?.("#f-arb-tri .chip"); if (t){ S.arbtri = t.dataset.at; arbOnglet(); return; }
  const j = e.target.closest?.(".arb-j"); if (j){ arbCarte(j.dataset.id); return; }
});
document.addEventListener("input", (e) => { if (e.target.id === "arb-q") arbOnglet(); });
// ---- PB Coach Boost % (src/coach.py ; Mitch, 14 nov. 2026 : « on compare les mêmes joueurs avec différents coachs ») ----
// La base par saison (règle de Mitch : penser au passage d'une saison à l'autre, tout garder et pouvoir le consulter) :
// chaque saison a sa note, faite avec les seules saisons jusqu'à elle ; le sélecteur de saison les montre toutes.
let CO = null, CO_p = null;
const chargerCoach = () => CO_p || (CO_p = fetch("coach.json?v=" + (D?.date || Date.now())).then(r => r.ok ? r.json() : null).then(c => (CO = c)).catch(() => null));
const coSaiTxt = (sc) => `${String(sc).slice(0, 4)}-${String(sc).slice(6, 8)}`;
const pts2 = (v) => v == null ? "–" : (v > 0 ? "+" : v < 0 ? "−" : "") + Math.abs(v).toFixed(2).replace(".", EN ? "." : ",");
const coSai = () => (S.cosai && CO?.par_saison?.[S.cosai]) ? S.cosai : CO?.saison;
// La V2 (Mitch, 4 déc. 2026 : « le but c'est de voir si un coach a un impact ou pas sur un club » ; « tu peux
// l'enlever la v1 ») : src/coach2.py écrit dans coach.json, pour chaque coach, b (buts par saison gagnés ou perdus
// par rapport à ce que ses alignements devaient donner), jeu (le contrôle du jeu) + res (les résultats), pc (PB %),
// imp (le détail par saison). La liste suit le gabarit de toutes nos stats (Mitch, 4 déc. 2026 : « tu l'as même pas
// faite standard aux autres ») : la rangée, le gros PB %, son abréviation, « avant », la courbe, le rang centile.
const cbB = (v) => v == null ? "–" : (v > 0.05 ? "+" : v < -0.05 ? "−" : "") + n1(Math.abs(v));
const cbCl = (v) => (v ?? 0) >= 0 ? "cb-p" : "cb-n";
const cbBarre = (v, mx = 30) => `<span class="cb-bar"><i class="${cbCl(v)}" style="${(v ?? 0) >= 0 ? "left" : "right"}:50%;width:${Math.min(50, Math.abs(v || 0) / mx * 50)}%"></i></span>`;
async function coachOnglet(){
  const el = $("#coach");
  if (!CO){ el.innerHTML = `<div class="card"><div class="vide">${L("Chargement…", "Loading…")}</div></div>`; await chargerCoach(); }
  $("#coach-q").placeholder = L("Chercher un coach", "Search a coach");
  if (!CO?.par_saison || !Object.keys(CO.par_saison).length){
    $("#f-coach").innerHTML = ""; $("#sai-coach").innerHTML = "";
    el.innerHTML = `<div class="cp-tete">${titrePB("PB Coach Boost %", L("Les coachs", "The coaches"))}</div><div class="card"><div class="vide">${L("La section se remplit : quelques calculs.", "The section is filling up: a few updates.")}</div></div>`;
    return;
  }
  // Boost ou Dev (Mitch, 21 nov. : « PB Coach Dev %, une stat de plus à voir, filtrée »)
  const dev = S.coval === "dev";
  $("#f-coach-v").innerHTML = `<span class="lbl">${L("Classer par", "Rank by")}</span>` + [["boost", "PB Coach Boost %"], ["dev", "PB Coach Dev %"]].map(([k, n]) => `<button class="chip" data-cv="${k}" aria-pressed="${(S.coval || "boost") === k}">${n}</button>`).join("");
  if (dev) return coachDevOnglet(el);
  const sc = coSai(), feq = S.fe_coach || "", q = nrm($("#coach-q").value);
  $("#f-coach").innerHTML = "";
  $("#sai-coach").innerHTML = `<span class="lbl">${L("Saison", "Season")}</span>` + CO.saisons.slice().reverse().map(s_ => `<button class="chip" data-cs="${s_}" aria-pressed="${s_ === sc}">${coSaiTxt(s_)}${s_ === CO.saison ? L(" (en cours)", " (now)") : ""}</button>`).join("");
  const tous = CO.par_saison[sc].coachs || [];
  $("#fe-coach").innerHTML = filtreEqHTML("fe_coach", [...new Set(tous.map(x => x.eq))].filter(Boolean).sort());
  const classes = tous.filter(x => x.b != null).sort((a, b) => b.b - a.b);
  const rang = Object.fromEntries(classes.map((x, i) => [x.id, i + 1]));
  const liste = classes.filter(x => (!feq || x.eq === feq) && (q.length < 2 || nrm(x.n).includes(q)));
  const tete = `<div class="cp-tete">${titrePB("PB Coach Boost %", L("Les coachs", "The coaches"))}<p>${L(
    "Combien de buts par saison un coach fait gagner (ou perdre) à son club, par rapport à ce que son alignement devait donner. Deux morceaux : le contrôle du jeu et les résultats. 0 % = un coach moyen, 100 % = le niveau des 3 meilleurs.",
    "How many goals per season a coach wins (or costs) his club, compared with what his roster should have produced. Two parts: game control and results. 0% = an average coach, 100% = the level of the top 3.")}</p></div>`;
  Object.assign(COTE, { n: classes.length, inv: false });
  const lignes = liste.map(x => { const r = rang[x.id];
    return `<button class="wi-l wi-r co-c" data-id="${x.id}" data-c="${x.eq}" style="${eqV(x.eq)}"><span class="rg">${r}${sc === CO.saison ? mvtHTML(x.dr) : ""}</span><img class="lg" src="${LOGO(x.eq)}" alt="" loading="lazy">
      <span class="nm">${nomP(x.n, "c")}<small>${x.eq} · ${x.nsai} ${L(x.nsai > 1 ? "saisons" : "saison", x.nsai > 1 ? "seasons" : "season")} · ${x.pj} ${L("matchs", "games")}</small><span class="wi-st">${cbB(x.b)} ${L("buts par saison", "goals per season")} · ${L("contrôle du jeu", "game control")} ${cbB(x.jeu)} · ${L("résultats", "results")} ${cbB(x.res)}</span></span>
      <span class="v">${coteHTML(r)}${pbN(x.pc)}${AB("PBCB")}<small>PB Coach Boost %${pbAv(x)}</small>${x.ph?.length > 1 ? spark(x.ph, false, L("Saison par saison", "Season by season"), spkPc) : ""}</span></button>`; }).join("")
    || `<div class="card"><div class="vide">${L("Aucun coach trouvé.", "No coach found.")}</div></div>`;
  clReg("coach", liste, "boost");
  const maj = CO.maj ? new Date(CO.maj + "T12:00").toLocaleDateString(LANG, { day: "numeric", month: "long", year: "numeric" }) : "";
  el.innerHTML = tete + lireHTML(L("son PB Coach Boost % : 0 % = un coach moyen, 100 % = le niveau des 3 meilleurs. En dessous : les buts par saison qu'il fait gagner à son club, par rapport à ce que son alignement devait donner.", "his PB Coach Boost %: 0% = an average coach, 100% = the level of the top 3. Below: the goals per season he wins for his club, compared with what his roster should have produced."), false,
    { qui: ["un coach", "a coach"], courbe: ["son PB % saison après saison.", "his PB % season after season."] }) + lignes + `<p class="aide">${sc === CO.saison ? L("La saison en cours bouge encore. ", "The current season still moves. ") : ""}${L("Source : feuilles de match et statistiques par club de la ligue. Mis à jour le", "Source: league game sheets and club stats. Updated")} ${maj}.</p>`;
  ptListeTab("p-coach");
}
function coachDevOnglet(el){
  $("#f-coach").innerHTML = ""; $("#sai-coach").innerHTML = "";
  const feq = S.fe_coach || "", q = nrm($("#coach-q").value), tous = CO.par_saison[CO.saison].coachs || [];
  $("#fe-coach").innerHTML = filtreEqHTML("fe_coach", [...new Set(tous.map(x => x.eq))].filter(Boolean).sort());
  const classes = tous.filter(x => x.dev).sort((a, b) => b.dev.ec - a.dev.ec);
  const liste = classes.filter(x => (!feq || x.eq === feq) && (q.length < 2 || nrm(x.n).includes(q)));
  clReg("coach", liste, "dev");
  const tete = `<div class="cp-tete">${titrePB("PB Coach Dev %", L("Les coachs qui développent", "The coaches who develop"))}<p>${L(
    "Les joueurs qui ont commencé leur carrière avec un coach (depuis 2014-15) : leurs points avec lui, comparés à ceux des joueurs repêchés au même rang, à la même position et à la même saison de carrière. 0 % = exactement ce qu'on attend de leur rang, 100 % = le niveau des 3 meilleurs.",
    "Players who started their careers with a coach (since 2014-15): their points with him, compared with players drafted at the same slot, same position and same career season. 0% = exactly what their draft slot predicts, 100% = the level of the top 3.")}</p></div>`;
  const lignes = liste.map(x => { const d = x.dev, r = d.rg, top = (d.j || []).filter(j => j.pts > j.att)[0];
    return `<button class="wi-l wi-r co-c" data-id="${x.id}" data-c="${x.eq}" style="${eqV(x.eq)}"><span class="rg">${r}</span><img class="lg" src="${LOGO(x.eq)}" alt="" loading="lazy">
      <span class="nm">${nomP(x.n, "c")}<small>${x.eq} · ${d.n} ${L(d.n > 1 ? "recrues" : "recrue", d.n > 1 ? "rookies" : "rookie")} · ${d.pj} ${L("matchs avec lui", "games with him")}</small><span class="wi-st">${Math.round(d.pts)} pts · ${Math.round(d.att)} ${L("attendus", "expected")}${top ? ` · ${L("le plus beau", "best")} : ${top.n}` : ""}</span></span>
      <span class="v">${coteHTML(r, classes.length, false)}${pbN(d.pc)}${AB("PBCD")}<small>PB Coach Dev %</small></span></button>`; }).join("")
    || `<div class="card"><div class="vide">${L("Aucun coach trouvé.", "No coach found.")}</div></div>`;
  el.innerHTML = tete + lireHTML(L("son PB Coach Dev % : 0 % = ses recrues font ce qu'on attend de leur rang de repêchage, 100 % = le niveau des 3 meilleurs.", "his PB Coach Dev %: 0% = his rookies do what their draft slot predicts, 100% = the level of the top 3."), false, { qui: ["un coach", "a coach"], fleches: false }) + lignes + `<p class="aide">${L("Le coach ne décide pas tout seul (DG, temps de glace, blessures) : c'est ce qui s'est passé, pas une prédiction. Touche un coach pour ses recrues une par une.", "The coach doesn't decide everything alone (GM, ice time, injuries): this is what happened, not a prediction. Tap a coach for his rookies one by one.")}</p>`;
  ptListeTab("p-coach");
}
function coachCarte(id){
  const sc = coSai(), x = CO?.par_saison?.[sc]?.coachs?.find(y => y.id === id); if (!x || x.b == null) return;
  const m = eqCible("coach", x.eq); if (!m) return;     // la fenêtre de son équipe, onglet Coach
  m.innerHTML = `<div class="wi-carte" role="dialog" aria-modal="true" aria-label="${x.n}" style="${eqV(x.eq)}"><header><div class="wi-hd"><img class="lg" src="${LOGO(x.eq)}" alt="" style="width:46px;height:46px"><div><b>${nomP(x.n, "c")}</b><span>${NOMS_EQ[x.eq] || x.eq} · ${coSaiTxt(sc)} · ${x.nsai} ${L(x.nsai > 1 ? "saisons comme coach" : "saison comme coach", x.nsai > 1 ? "seasons as coach" : "season as coach")}</span></div></div><button type="button" class="wi-x" aria-label="${L("Fermer", "Close")}">×</button></header>
    <div style="padding:4px 14px 14px">${coachImpact(x)}</div></div>`;
  ptCarte(m, Object.assign({}, x, { rg: null, dr: null, h: x.ph }), pbTxt(x.pc), "PBCB · PB Coach Boost %", `${x.eq} · ${coSaiTxt(sc)}`);
  m.hidden = false;
}
// Saison par saison (la maquette) : le rond vide = le différentiel que son alignement devait donner (sur 82 matchs,
// par rapport à la moyenne de la ligue), le rond plein = ce que le club a fait ; à droite, l'écart
function coachImpactSaisons(x){
  const H = (x.imp || []).map(([s, t, n, att, reel, jeu, tot]) => [s, t, n, att * n / 82, reel * n / 82, jeu, tot * n / 82]); if (!H.length) return "";
  const M = Math.max(40, ...H.map(h => Math.max(Math.abs(h[3]), Math.abs(h[4])))) * 1.1, px = (v) => 50 + Math.max(-50, Math.min(50, v / M * 50));
  return `<div class="cb-leg"><span><i class="cb-o"></i>${L("Ce que son alignement devait donner", "What his roster should have done")}</span><span><i class="cb-f"></i>${L("Ce que le club a fait", "What the club did")}</span></div>
    <div class="cb-sai">${H.slice().reverse().map(([s, t, n, att, reel, jeu, tot]) => { const a = px(att), r = px(reel);
      return `<div class="cb-sl"><span class="cb-an">${sai2(s)}<small>${t} · ${n} ${L("matchs", "games")}${s === CO.saison ? ` · <em>${L("en cours", "ongoing")}</em>` : ""}</small></span>
        <span class="cb-axe"><i class="cb-z"></i><i class="cb-t ${cbCl(tot)}" style="left:${Math.min(a, r)}%;width:${Math.abs(r - a)}%"></i><i class="cb-o" style="left:${a}%"></i><i class="cb-f" style="left:${r}%"></i></span>
        <b class="${cbCl(tot)}">${cbB(tot)}</b></div>`; }).join("")}</div>
    <p class="aide" style="margin:6px 0 0">${L("Le différentiel de buts de la saison, par rapport à la moyenne de la ligue. À droite : l'écart, en buts.", "The season's goal differential, relative to the league average. Right: the gap, in goals.")}</p>`;
}
const n2 = (v) => v == null ? "–" : (+v).toFixed(2).replace(".", EN ? "." : ",");
document.addEventListener("click", (e) => {
  const v = e.target.closest?.("#f-coach-v .chip"); if (v){ S.coval = v.dataset.cv; coachOnglet(); return; }
  const s_ = e.target.closest?.("#sai-coach .chip"); if (s_){ S.cosai = s_.dataset.cs === CO?.saison ? "" : s_.dataset.cs; coachOnglet(); return; }
  const c = e.target.closest?.(".co-c"); if (c){ ouvrirCoach(c.dataset.id); return; }
});
document.addEventListener("input", (e) => { if (e.target.id === "coach-q") coachOnglet(); });
document.addEventListener("input", (e) => { if (e.target.id === "pwr-q") pwrOnglet(); });
async function gcrOnglet(){
  const el = $("#gcr");
  if (await saiNon("gcr", el)) return;
  if (!GCR){ el.innerHTML = `<div class="card"><div class="vide">${L("Chargement…", "Loading…")}</div></div>`; await chargerGcr(); }
  if (!GCR?.gardiens?.length){ el.innerHTML = `<div class="card"><div class="vide">${L("Le PBGC arrive avec la nouvelle récolte des matchs (version 9) : quelques calculs.", "The PBGC arrives with the new game harvest (version 9): a few updates.")}</div></div>`; return; }
  const tri = S.gcrtri || "gcr", q = nrm($("#gcr-q").value), feq = S.fe_gcr || "";
  $("#f-gcr-tri").innerHTML = `<span class="lbl">${L("Trier", "Sort")}</span>` + Object.entries(GCR_TRIS).map(([k, n]) => `<button class="chip" data-gt="${k}" aria-pressed="${k === tri}">${L(...n)}</button>`).join("");
  $("#fe-gcr").innerHTML = filtreEqHTML("fe_gcr", [...new Set(GCR.gardiens.map(x => x.eq))].filter(Boolean).sort()); xgMaj("gcr");
  const cle = { gcr: (x) => -x.gcr, gsax: (x) => -x.gsax, conf: (x) => -(x.conf ?? -99), coach: (x) => -(x.coach ?? 0) }[tri];
  const liste = GCR.gardiens.filter(x => (!feq || x.eq === feq) && (q.length < 2 || nrm(x.n).includes(q)) && xgOk("gcr", x, true)).sort((a, b) => cle(a) - cle(b));
  clReg("gcr", liste, tri);
  const P = GCR.poids || {};
  const tete = `<div class="cp-tete">${titrePB("PB Goalie Confidence %", L("Gardiens", "Goalies"))}<p>${L(
    "Les gardiens en qui on a le plus confiance. Trois choses comptent. Un : il arrête plus de buts que prévu, compte tenu de la qualité des tirs qu'il reçoit (un tir de la ligne bleue et un tir seul devant le filet, ce n'est pas pareil). Deux : son équipe joue en confiance devant lui ; les mêmes joueurs laissent moins de belles chances quand c'est lui dans le filet plutôt que l'autre gardien. Trois : son coach lui fait confiance et lui donne les matchs. PB Goalie Confidence % : 0 % = un gardien moyen, 100 % = le niveau des 3 meilleurs (le n° 1 peut dépasser). Chaque morceau a aussi son propre classement en %. Touche un gardien pour le détail.",
    "The goalies everyone trusts the most. Three things count. One: he stops more goals than expected, given the quality of the shots he faces (a shot from the blue line and a shot alone in front of the net aren't the same). Two: his team plays with confidence in front of him; the same players allow fewer good chances when he's in net rather than the other goalie. Three: his coach trusts him and gives him the games. PB Goalie Confidence %: 0% = an average goalie, 100% = the level of the top 3 (No. 1 can go over). Each part also has its own ranking in %. Tap a goalie for the details.")}</p></div>${lireHTML(L("son PB Goalie Confidence % : 0 % = gardien moyen, 100 % = le top 3.", "his PB Goalie Confidence %: 0% = average goalie, 100% = top 3."))}`;
  Object.assign(COTE, { n: GCR.gardiens.length, inv: false });
  const lignes = liste.map((x, i) => {
    const [val, lib] = gcrVal(x, tri);
    const fiche = x.fiche ? `${x.fiche[0]}-${x.fiche[1]}-${x.fiche[2]}` : "";
    return `<button class="wi-l wi-r gcr-j" data-id="${x.id}" data-c="${x.eq}" style="${eqV(x.eq)}"><span class="rg">${tri === "gcr" ? x.rg : i + 1}${mvtHTML(pbDr(x, tri === "gcr" ? null : tri))}</span><span class="wi-rond" style="${eqV(x.eq)}">${plaqueIn(x.no, x.n, "G")}</span>
      <span class="nm">${nomP(x.n, "g")}<small>${x.eq}${ROLES_G[nrm(x.n)] ? " · " + roleGLong(ROLES_G[nrm(x.n)]) : ""} · ${x.pj} ${L("matchs", "games")}${fiche ? " · " + fiche : ""}${x.sv != null ? " · " + sv3(x.sv) : ""}</small><span class="wi-st">GSAx ${sgn(x.gsax, 1)} · ${L("devant lui", "in front of him")} ${n2g(x.xga60_5)} PBxGA/60${x.conf != null ? ` · ${L("confiance", "confidence")} ${sgn(x.conf)}` : ""}</span></span>
      <span class="v">${coteHTML(x.rg, GCR.gardiens.length, false)}${tri === "gcr" ? `${x.pc != null ? pbN(x.pc) : val}${AB("PBGC")}<small>${lib}${pbAv(x)}</small>${pbSpark(x, x.h)}`
        : pbBloc(x, tri, "PBGC", L(...GCR_TRIS[tri]), `${val} ${lib}`) ?? `${val}<small>${lib}</small>`}</span></button>`; }).join("") || `<div class="card"><div class="vide">${L("Aucun gardien trouvé.", "No goalie found.")}</div></div>`;
  const eqG = Object.entries(parEq(GCR.gardiens, x => x.eq, x => tri === "gcr" ? (x.pc ?? null) : (x.pcs?.[tri] ?? null), x => x.min)).map(([t, a]) => ({ t, v: moyP(a), txt: pbTxt(moyP(a)) }));
  el.innerHTML = saiBandeau("gcr") + tete + eqClassementHTML(eqG, (tri === "gcr" ? "PBGC" : L(...GCR_TRIS[tri])) + " · " + L("ses gardiens, selon leurs minutes", "its goalies, by minutes")) + lignes + `<p class="aide">${L("Source : jeu-par-jeu et présences de la ligue, notre PBxG.", "Source: league play-by-play and shifts, our PBxG.")} ${GCR.matchs} ${L("matchs. Mis à jour le", "games. Updated")} ${GCR.maj}.</p>`;
  ptListeTab("p-gcr");
}
// L'onglet Gardien de la fenêtre joueur, façon PB Player DNA (Mitch, 28 nov. 2026 : « oui, refais-le »). Le popup
// gcrCarte (liste PBGC, robot des posts) reste comme il était.
function gcrDna(id, p){
  const x = fenGcr(id);
  if (!x){ p.innerHTML = `<section class="fen-s"><p class="aide">${L("Pas assez de minutes devant le filet cette saison.", "Not enough minutes in net this season.")}</p></section>`; return; }
  const G = GCR.gardiens, N = G.length, moy = GCR.moy_xga60_5;
  const RG = rangsCentiles(G, { gsax: (g) => g.z?.gsax, conf: (g) => g.conf == null ? null : g.z?.conf, coach: (g) => g.z?.coach });
  const m = RG[String(x.id)] || {};
  // Le gros chiffre : son rang PBGC en rang centile (n° 1 = 100)
  const g = rgC(x.rg, N);
  const top = g == null ? "" : g >= 50 ? L(`Devant ${g} % des gardiens`, `Ahead of ${g}% of goalies`) : L(`Derrière ${100 - g} % des gardiens`, `Behind ${100 - g}% of goalies`);
  const autres = G.filter(y => y.eq === x.eq && y.id !== x.id).map(y => y.n.split(" ").slice(-1)[0]);
  const role = ROLES_G[nrm(x.n)];
  const sp = x.ph?.length > 1 ? spark(x.ph, false, L("Son PBGC au fil de la saison", "His PBGC through the season"), spkPc) : "";
  p.innerHTML = `<section class="fen-s">${dnaHaut("PB Goalie Confidence %", `${L("n°", "#")} ${x.rg} ${L("sur", "of")} ${N} ${L("gardiens", "goalies")} · ${x.pj} ${L("PJ", "GP")}${x.fiche ? ` · ${x.fiche[0]}-${x.fiche[1]}-${x.fiche[2]}` : ""}`, g,
      `PB Goalie Confidence % : ${x.pc != null ? pbN(x.pc) : x.gcr}${AB("PBGC")}`,
      `${top}${x.pcav != null && x.pcav !== x.pc ? L(` · avant ${x.pcav} %`, ` · was ${x.pcav}%`) : ""}`,
      L("Rang centile parmi les gardiens : 100 = celui en qui on a le plus confiance, la ligne blanche = la médiane.", "Percentile among goalies: 100 = the one we trust most, the white line = the median."))}
      ${dnaCourbe(L("Son PB % au fil de la saison", "His PB % through the season"), sp)}
      <div class="dna-g">${L("Les trois morceaux", "The three parts")}</div>
      ${dnaBarre(L("Il arrête plus que prévu", "Saves above expected"), L(`${sgn(x.gsax, 1)} buts sauvés · ${sv3(x.sv)} (attendu ${sv3(x.xsv)})`, `${sgn(x.gsax, 1)} goals saved · ${sv3(x.sv)} (expected ${sv3(x.xsv)})`), m.gsax, null)}
      ${dnaBarre(L("Confiance devant lui", "Confidence in front of him"), x.conf == null ? L("seul gardien de son équipe : rien à comparer", "only goalie on his team: nothing to compare")
        : L(`${n2g(Math.abs(x.conf))} PBxG/60 de ${x.conf >= 0 ? "moins" : "plus"} que devant ${autres.join(", ") || "l'autre"}`, `${n2g(Math.abs(x.conf))} ${x.conf >= 0 ? "fewer" : "more"} PBxG/60 than in front of ${autres.join(", ") || "the other"}`), m.conf, null)}
      ${dnaBarre(L("Confiance du coach", "Coach's trust"), L(`${pc0(x.coach)} du temps de ${x.eq} devant le filet${role ? " · " + roleGLong(role) : ""}`, `${pc0(x.coach)} of ${x.eq}'s time in net${role ? " · " + roleGLong(role) : ""}`), m.coach, null)}
      ${dnaCases([[L("% d'arrêts", "Save %"), sv3(x.sv), `${L("attendu", "expected")} ${sv3(x.xsv)}`], ["GSAx", sgn(x.gsax, 1), `${sgn(x.gsax60, 2)} / 60`],
        [L("PBxG/60 devant lui", "PBxG/60 in front"), n2g(x.xga60_5), `${L("5 c. 5 · moyenne", "5-on-5 · average")} ${n2g(moy)}`], [L("Minutes", "Minutes"), x.min, `${x.pj} ${L("matchs", "games")}`]])}
      <p class="aide">${L("Buts sauvés : comparés à nos buts attendus (PBxG) sur les tirs qu'il a reçus. Confiance devant lui : les mêmes coéquipiers accordent-ils moins de chances devant lui que devant l'autre gardien de l'équipe ?",
        "Goals saved: against our expected goals (PBxG) on the shots he faced. Confidence in front of him: do the same teammates allow fewer chances in front of him than in front of the team's other goalie?")}</p></section>
    ${x.det?.length ? `<section class="fen-s"><h3>${L("Les mêmes joueurs", "The same skaters")} <em>${L("PBxG accordés / 60, devant lui et devant l'autre", "PBxG allowed / 60, in front of him and the other")}</em></h3>
      <div class="tbl"><table class="serre"><thead><tr><th></th><th>${L("Lui", "Him")}</th><th>${L("L'autre", "Other")}</th></tr></thead><tbody>${
      x.det.map(d => `<tr><td>${d[1]}</td><td><b style="color:${d[3] <= d[4] ? "var(--ok, #2fbf71)" : "var(--mal, #e5484d)"}">${n2g(d[3])}</b></td><td>${n2g(d[4])}</td></tr>`).join("")}</tbody></table></div>
      <p class="aide">${L("Toute la ligue dans PB Goalie Confidence % (In House Stats).", "The whole league in PB Goalie Confidence % (In House Stats).")}</p></section>` : ""}`;
}
function gcrCarte(id){
  const x = GCR?.gardiens.find(g => String(g.id) === String(id)); if (!x) return;
  const P = GCR.poids || {}, moy = GCR.moy_xga60_5;
  const barre = (z) => `<i class="gz"><b style="width:${Math.max(4, Math.min(100, 50 + (z || 0) * 16.7)).toFixed(0)}%"></b></i>`;
  const autres = GCR.gardiens.filter(g => g.eq === x.eq && g.id !== x.id).map(g => g.n);
  const m = fenCible("gcr", id); if (!m) return;          // la fenêtre joueur (sinon : le popup du robot des posts)
  m.innerHTML = `<div class="wi-carte" role="dialog" aria-modal="true" aria-label="${x.n}" data-pid="${x.id ?? id}" data-ms="${saisonCour()}:${String(x.eq || eqPrincipale(x) || "").split(",").pop()}" style="${eqV(x.eq)}">
    <header><div class="wi-hd"><span class="wi-rond" style="${eqV(x.eq)}">${plaqueIn(x.no, x.n, "G")}</span><div><b>${x.n}</b><span>PBGC ${L("n° ", "#")}${x.rg} · ${x.eq}${ROLES_G[nrm(x.n)] ? " · " + roleGLong(ROLES_G[nrm(x.n)]) : ""}</span><span>${x.pj} ${L("matchs", "games")} · ${x.min} min${x.fiche ? ` · ${x.fiche[0]}-${x.fiche[1]}-${x.fiche[2]}` : ""}</span></div></div><button type="button" class="wi-x" aria-label="${L("Fermer", "Close")}">×</button></header>
    <div class="wi-txt">
      <p class="gcr-gros"><b>${x.pc != null ? pbN(x.pc) : x.gcr}</b> PBGC${x.pc != null ? ` <small>(${L("note", "rating")} ${x.gcr}${ptTxt(pbAv(x))})</small>` : ""}</p>
      <p><b>${L("Il arrête plus que prévu", "Saves above expected")}${pdsTxt(P.gsax)}</b> ${barre(x.z?.gsax)}<br>${L(`${sgn(x.gsax, 1)} buts sauvés de plus que prévu (${sgn(x.gsax60 * 60 / 60, 3)} par 60 min, ajusté). % d'arrêts ${sv3(x.sv)}, attendu ${sv3(x.xsv)}.`, `${sgn(x.gsax, 1)} goals saved above expected (${sgn(x.gsax60, 3)} per 60 min, adjusted). Save % ${sv3(x.sv)}, expected ${sv3(x.xsv)}.`)}</p>
      <p><b>${L("Confiance devant lui", "Confidence in front of him")}${pdsTxt(P.conf)}</b> ${barre(x.z?.conf)}<br>${x.conf == null ? L("Seul gardien de son équipe à date : rien à comparer.", "Only goalie on his team so far: nothing to compare.")
        : L(`Les mêmes joueurs accordent ${n2g(Math.abs(x.conf))} PBxG/60 de ${x.conf >= 0 ? "moins" : "plus"} devant lui que devant ${autres.join(", ") || "l'autre gardien"} (ajusté, ${x.conf_min} min comparées).`,
            `The same players allow ${n2g(Math.abs(x.conf))} ${x.conf >= 0 ? "fewer" : "more"} PBxG/60 in front of him than in front of ${autres.join(", ") || "the other goalie"} (adjusted, ${x.conf_min} min compared).`)}
        ${L(`À 5 c. 5, son équipe accorde ${n2g(x.xga60_5)} PBxG/60 devant lui (moyenne des gardiens : ${n2g(moy)}).`, `At 5-on-5, his team allows ${n2g(x.xga60_5)} PBxG/60 in front of him (goalie average: ${n2g(moy)}).`)}</p>
      <p><b>${L("Confiance du coach", "Coach's trust")}${pdsTxt(P.coach)}</b> ${barre(x.z?.coach)}<br>${L(`${pc0(x.coach)} du temps de ${x.eq} devant le filet.`, `${pc0(x.coach)} of ${x.eq}'s time in net.`)}</p>
    </div>
    ${x.det?.length ? `<div class="wi-tbl"><table><thead><tr><th>${L("Mêmes joueurs, PBxG accordés / 60", "Same players, PBxG allowed / 60")}</th><th>${L("Lui", "Him")}</th><th>${L("L'autre", "Other")}</th></tr></thead><tbody>${
      x.det.map(d => `<tr><td>${d[1]}</td><td>${n2g(d[3])}</td><td>${n2g(d[4])}</td></tr>`).join("")}</tbody></table></div>` : ""}
  </div>`;
  ptCarte(m, { n: x.n, no: x.no, pos: "G", eq: x.eq, h: x.h, rg: x.rg, dr: x.dr }, String(x.gcr), "PBGC · PB Goalie Confidence %", `${x.eq} · GSAx ${sgn(x.gsax, 1)} · ${L("n° ", "#")}${x.rg}`);
  m.hidden = false;
}
document.addEventListener("click", (e) => {
  const j = e.target.closest?.(".gcr-j"); if (j){ gcrCarte(j.dataset.id); return; }
  const t = e.target.closest?.("#f-gcr-tri .chip"); if (t){ S.gcrtri = t.dataset.gt; gcrOnglet(); }
});
document.addEventListener("input", (e) => { if (e.target.id === "gcr-q") gcrOnglet(); });
// Le GCR d'un gardien du soir (page des matchs) : par son nom et son équipe
const gcrDe = (t, nom) => GCR?.gardiens?.find(g => g.eq === t && nrm(g.n) === nrm(nom || "")) || null;
// ---- Unités complètes (src/duos.py -> « unites ») : 5 c. 5 (3 avants + 2 défenseurs), avantage numérique (5 c. 4,
// 5 c. 3, 4 c. 3), 4 c. 4 et prolongation. Toujours l'unité EXACTE sur la glace (les mêmes 5, 4 ou 3 gars).
const UNITES = { u5: ["5v5"], pp: ["5v4", "5v3", "4v3"], u44: ["4v4"], ot: ["OT"] };
const SIT_NOM = { "5v5": ["5 c. 5", "5-on-5"], "5v4": ["5 c. 4", "5-on-4"], "5v3": ["5 c. 3", "5-on-3"], "4v3": ["4 c. 3", "4-on-3"], "4v4": ["4 c. 4", "4-on-4"], OT: ["Prolongation", "Overtime"] };
const n1u = (v) => v == null ? "–" : v.toFixed(1).replace(".", EN ? "." : ",");
const uniteSit = (mode) => mode === "pp" ? (UNITES.pp.includes(S.duopp) ? S.duopp : "5v4") : UNITES[mode][0];
function uniteVal(x, U, tri){
  const taux = U.genre === "taux";
  if (tri === "min") return [Math.round(x.min), L("min ensemble", "min together")];
  if (tri === "gf") return [x.gf, L("buts pour", "goals for")];
  if (tri === "pe") return taux ? [n1u(x.brut), L(`${duoBase()} pour / 60`, `${duoBase()} for / 60`)] : [pc0(x.brut), L(`des ${duoBase()}`, `of ${duoBase()}`)];
  return taux ? [n1u(x.note), L(`${duoBase()} pour / 60 (ajusté)`, `${duoBase()} for / 60 (adj.)`)] : [pc0(x.note), L("part ajustée", "adj. share")];
}
function duosUnites(el, mode, tri, q, feq){
  const sit = uniteSit(mode), U = DUO.unites?.[sit];
  const tris = { ch: [L("Meilleures", "Best"), L("Meilleures", "Best")], pe: U?.genre === "taux" ? [L("Brut / 60", "Raw / 60"), L("Brut / 60", "Raw / 60")] : [L("Part brute", "Raw share"), L("Part brute", "Raw share")],
                 min: [L("Le plus ensemble", "Most together"), L("Le plus ensemble", "Most together")], gf: [L("Buts pour", "Goals for"), L("Buts pour", "Goals for")] };
  $("#f-duo-tri").innerHTML = (mode === "pp" ? UNITES.pp.map(s2 => `<button class="chip" data-dpp="${s2}" aria-pressed="${s2 === sit}">${L(...SIT_NOM[s2])}</button>`).join("") + `<span class="lbl" style="margin-left:6px">${L("Trier", "Sort")}</span>`
    : `<span class="lbl">${L("Trier", "Sort")}</span>`) + Object.entries(tris).map(([k, n]) => `<button class="chip" data-tri="${k}" aria-pressed="${k === tri}">${n[0]}</button>`).join("");
  const L0 = U?.liste || [];
  $("#fe-duo").innerHTML = filtreEqHTML("fe_duo", [...new Set(L0.map(x => x.eq))].filter(Boolean).sort());
  const cle = { ch: (x) => -x.note, pe: (x) => -x.brut, min: (x) => -x.min, gf: (x) => -x.gf }[tri] || ((x) => -x.note);
  const tousU = L0.filter(x => (!feq || x.eq === feq) && (q.length < 2 || x.j.some(j => nrm(j[1]).includes(q)))).sort((a, b) => cle(a) - cle(b));
  clReg("duo", tousU, "u:" + sit + ":" + (U?.genre || ""));
  const liste = tousU.slice(0, 100);
  const taux = U?.genre === "taux";
  const titre = { u5: L("Les trios complets", "Full units"), pp: L("L'avantage numérique", "The power play"), u44: L("Le 4 contre 4", "4-on-4"), ot: L("La prolongation", "Overtime") }[mode];
  const tete = `<div class="cp-tete"><h2>${titre}${mode === "pp" ? " · " + L(...SIT_NOM[sit]) : ""}</h2><p>${mode === "u5"
    ? L("Les 5 mêmes gars sur la glace en même temps à 5 contre 5 : 3 avants et 2 défenseurs. La note : la part des " + duoBase() + " qui vont du bon bord quand cette unité-là est sur la glace, ramenée vers 50 % quand elle a peu joué.",
        "The same 5 guys on the ice together at 5-on-5: 3 forwards and 2 defensemen. The score: the share of " + duoBase() + " going the right way while that exact unit is on the ice, pulled toward 50% when it hasn't played much.")
    : taux ? L(`L'unité exacte sur la glace en avantage numérique. La note : les ${duoBase()} qu'elle génère par 60 minutes, ramenés vers la moyenne de la ligue (${n1u(U?.moy)}) quand elle a peu joué.`,
               `The exact unit on the ice on the power play. The score: the ${duoBase()} it creates per 60 minutes, pulled toward the league average (${n1u(U?.moy)}) when it hasn't played much.`)
    : L(`L'unité exacte sur la glace${mode === "ot" ? " en prolongation" : " à 4 contre 4"}. La note : la part des ${duoBase()} qui vont du bon bord, ramenée vers 50 % quand elle a peu joué.`,
        `The exact unit on the ice${mode === "ot" ? " in overtime" : " at 4-on-4"}. The score: the share of ${duoBase()} going the right way, pulled toward 50% when it hasn't played much.`)} ${L(`Au moins ${U?.min ?? "?"} min ensemble.`, `At least ${U?.min ?? "?"} min together.`)}</p></div>`;
  const vide = !DUO.unites ? L("Les unités arrivent avec la nouvelle récolte des matchs (version 9) : quelques calculs.", "Units arrive with the new game harvest (version 9): a few updates.")
    : L("Aucune unité trouvée.", "No unit found.");
  const lignes = liste.map((x, i) => {
    const [val, lib] = uniteVal(x, U, tri);
    // « Meilleures » : le % PuckProb de l'unité dans SA situation (0 % = la moyenne de la ligue, 100 % = le top 3) ;
    // la valeur brute (part ou PBxG/60) reste dans la petite ligne
    const bloc = tri === "ch" ? pbBloc(x, "u", "PBCS", L(...SIT_NOM[sit]), `${val} ${lib}`) : null;
    const st = `${Math.round(x.min)} min · ${L("buts", "goals")} ${x.gf}-${x.ga} · ${duoBase()} ${duoBase() === "PBxG" ? `${n1u(x.xf)}-${n1u(x.xa)}` : `${x.sf}-${x.sa}`}`;
    return `<button class="wi-l wi-r duo-j unite-j" data-id="${x.id}" data-c="${x.eq}" style="${eqV(x.eq)}"><span class="rg">${tri === "ch" ? x.rg : i + 1}${tri === "ch" ? mvtHTML(pbDr(x, "u")) : ""}</span>
      <span class="nm"><span class="u-pl">${duoPlaques(x)}</span>${x.j.map(j => j[1].split(" ").slice(-1)[0]).join(", ")}<small>${x.eq} · ${L(...SIT_NOM[sit])}</small><span class="wi-st">${st}</span></span>
      <span class="v">${tri === "ch" ? coteHTML(x.rg, L0.length, false) : ""}${bloc ?? `${val}<small>${lib}</small>`}</span></button>`; }).join("") || `<div class="card"><div class="vide">${vide}</div></div>`;
  el.innerHTML = saiBandeau("duo") + tete + lignes + `<p class="aide">${L("Source : jeu-par-jeu et présences de la ligue,", "Source: league play-by-play and shifts,")} ${DUO.matchs_v9 ?? 0} ${L("matchs. Mis à jour le", "games. Updated")} ${DUO.maj}.</p>`;
  ptListeTab("p-duo");
}
function uniteCarte(id){
  const sit = id.split("-")[0], U = DUO.unites?.[sit], x = U?.liste.find(u => u.id === id); if (!x) return;
  const taux = U.genre === "taux", b = DUO.base === "xg";
  const m = $("#wi-modal");
  const ligne = (n, v) => `<tr><td>${n}</td><td>${v}</td></tr>`;
  m.innerHTML = `<div class="wi-carte u" role="dialog" aria-modal="true" aria-label="${L("Unité", "Unit")}" style="${eqV(x.eq)}">
    <header><div class="wi-hd">${duoPlaques(x)}<div><b>${x.j.map(j => j[1].split(" ").slice(-1)[0]).join(", ")}</b><span>${L(...SIT_NOM[sit])} ${L("n° ", "#")}${x.rg} · ${x.eq}</span><span>${Math.round(x.min)} min ${L("ensemble", "together")}</span></div></div>
      <button type="button" class="wi-x" aria-label="${L("Fermer", "Close")}">×</button></header>
    <div class="wi-txt"><p>${x.j.map(j => `${j[1]} (${POS_C(j[3])})`).join(", ")}.</p>
      <p><b>${taux ? `${n1u(x.note)} ${duoBase()} ${L("pour / 60 (ajusté)", "for / 60 (adjusted)")}` : `${pc0(x.note)} ${L("des", "of the")} ${duoBase()} ${L("(part ajustée)", "(adjusted share)")}`}.</b>
      ${taux ? L(`Brut : ${n1u(x.brut)} par 60 min ; la moyenne de la ligue à ${L(...SIT_NOM[sit])} : ${n1u(U.moy)}.`, `Raw: ${n1u(x.brut)} per 60 min; league average at ${L(...SIT_NOM[sit])}: ${n1u(U.moy)}.`)
             : L(`Brut : ${pc0(x.brut)}. Ramené vers 50 % selon les minutes (× min ÷ (min + ${U.k})).`, `Raw: ${pc0(x.brut)}. Pulled toward 50% by minutes (× min ÷ (min + ${U.k})).`)}</p></div>
    <div class="wi-tbl"><table><tbody>${ligne(L("Buts pour-contre", "Goals for-against"), `${x.gf}-${x.ga}`)}${ligne(L("Tirs cadrés pour-contre", "Shots on goal for-against"), `${x.sf}-${x.sa}`)}${b ? ligne(L("PBxG pour-contre", "PBxG for-against"), `${n1u(x.xf)}-${n1u(x.xa)}`) : ""}${ligne(L("Minutes ensemble", "Minutes together"), n1u(x.min))}</tbody></table></div>
  </div>`;
  ptCarte(m, { n: x.j.map(j => j[1].split(" ").slice(-1)[0]).join(" · "), no: x.j[0][2], pos: x.j[0][3], eq: x.eq }, taux ? n1u(x.note) : pc0(x.note),
    taux ? L(`${duoBase()} pour / 60 · ${L(...SIT_NOM[sit])}`, `${duoBase()} for / 60 · ${L(...SIT_NOM[sit])}`) : L(`part des ${duoBase()} · ${L(...SIT_NOM[sit])}`, `${duoBase()} share · ${L(...SIT_NOM[sit])}`),
    `${x.eq} · ${Math.round(x.min)} min ${L("ensemble", "together")}`);
  m.hidden = false;
}
function duoLigne(x, rg){
  const st = `${Math.round(x.min)} min · ${L("buts", "goals")} ${x.gf}-${x.ga} · ${duoBase()} ${pc0(x.pe)}`;
  // Le gros chiffre suit le tri choisi (chimie, part ensemble, minutes, buts) et dit ce que c'est
  const tri = S.duotri || "ch";
  const blocDom = tri === "pe" ? pbBloc(x, "dom", "PBCS", L("Dominent", "Dominate"), `${pc0(x.pe)} ${L(`des ${duoBase()} ensemble`, `of ${duoBase()} together`)}`) : null;
  const [val, lib] = tri === "pe" ? [pc0(x.pe), L(`des ${duoBase()} ensemble`, `of ${duoBase()} together`)]
    : tri === "min" ? [Math.round(x.min), L("min ensemble", "min together")]
    : tri === "gf" ? [x.gf, L("buts ensemble", "goals together")]
    : [x.pc != null ? pbN(x.pc) : pts1(x.ch), L("chimie", "chemistry") + pbAv(x)];
  return `<button class="wi-l wi-r duo-j" data-id="${x.id}" data-c="${x.eq}" style="${eqV(x.eq)}"><span class="rg">${rg}${tri === "ch" ? mvtHTML(x.dr) : tri === "pe" ? mvtHTML(pbDr(x, "dom")) : ""}</span>${duoPlaques(x)}
    <span class="nm">${duoNoms(x)}<small>${x.eq} · ${x.j.map(j => j[1]).join(", ")}</small><span class="wi-st">${st}</span></span>
    <span class="v">${tri === "ch" ? coteHTML(x.rg) : ""}${blocDom ?? `${val}${tri === "ch" ? AB("PBCS") : ""}<small>${lib}</small>${tri === "ch" ? pbSpark(x) : ""}`}</span></button>`;
}
function duoCarte(id){
  const mode = S.duo || "duos", x = duoListe(mode).find(d => d.id === id); if (!x) return;
  const b = DUO.base === "xg", F = b ? "xf" : "sf", A = b ? "xa" : "sa";
  const part = (r) => r[F] + r[A] > 0 ? r[F] / (r[F] + r[A]) : null;
  const ligne = (nom, r, cls = "") => `<tr class="${cls}"><td>${nom}</td><td>${Math.round(r.min)}</td><td>${r.gf}-${r.ga}</td><td>${r.sf}-${r.sa}</td>${b ? `<td>${r.xf.toFixed(1)}-${r.xa.toFixed(1)}</td>` : ""}<td>${pc0(part(r))}</td></tr>`;
  const table = `<table><thead><tr><th></th><th>Min</th><th>${L("Buts", "Goals")}</th><th>${L("Tirs", "Shots")}</th>${b ? "<th>PBxG</th>" : ""}<th>${L("Part", "Share")}</th></tr></thead><tbody>
    ${ligne(L("Ensemble", "Together"), x, "et")}${x.j.map((j, k) => ligne(`${j[1].split(" ").slice(-1)[0]} ${L("sans", "without")} ${x.j.length > 2 ? L("les autres", "the others") : x.j[1 - k][1].split(" ").slice(-1)[0]}`, x.sans[k])).join("")}</tbody></table>`;
  const m = $("#wi-modal");
  m.innerHTML = `<div class="wi-carte" role="dialog" aria-modal="true" aria-label="${duoNoms(x)}" style="${eqV(x.eq)}">
    <header><div class="wi-hd">${duoPlaques(x)}<div><b>${duoNoms(x)}</b><span>${mode === "trios" ? L("Trio", "Line") : mode === "paires" ? L("Paire de D", "D pair") : "Duo"} ${L("n° ", "#")}${x.rg} · ${x.eq}</span><span>${Math.round(x.min)} min ${L("ensemble à 5 c. 5", "together at 5-on-5")}</span></div></div><button type="button" class="wi-x" aria-label="${L("Fermer", "Close")}">×</button></header>
    <div class="wi-txt">
      <p><b>${L("Chimie : ", "Chemistry: ")}${pts1(x.ch)}.</b> ${L(
        `Ensemble, ils ont ${pc0(x.pe)} des ${duoBase()} ; chacun sans l'autre, ${pc0(x.ps)} en moyenne. Écart brut : ${pts1((x.pe - x.ps) * 100)} points, ramené à ${pts1(x.ch)} une fois le hasard des petits échantillons enlevé (${Math.round(x.min)} minutes ensemble).`,
        `Together, they get ${pc0(x.pe)} of the ${duoBase()}; each one without the other, ${pc0(x.ps)} on average. Raw gap: ${pts1((x.pe - x.ps) * 100)} points, pulled to ${pts1(x.ch)} once small-sample luck is taken out (${Math.round(x.min)} minutes together).`)}</p>
    </div>
    <div class="wi-tbl">${table}</div>
    <p>${L("Buts et tirs : pour-contre, à 5 contre 5. Part = pour ÷ (pour + contre).", "Goals and shots: for-against, at 5-on-5. Share = for ÷ (for + against).")}</p>
  </div>`;
  ptCarte(m, { n: x.j.map(j => j[1]).join(" + "), no: x.j[0][2], pos: x.j[0][3], eq: x.eq, rg: x.rg, dr: x.dr, h: x.h }, pts1(x.ch), "PBCS · PB Chemistry %",
    `${Math.round(x.min)} min ${L("ensemble", "together")} · ${duoBase()} ${pc0(x.pe)}`);
  m.hidden = false;
}
document.addEventListener("click", (e) => {
  const u = e.target.closest?.(".unite-j"); if (u){ uniteCarte(u.dataset.id); return; }
  const j = e.target.closest?.(".duo-j"); if (j){ duoCarte(j.dataset.id); return; }
  const pp = e.target.closest?.("#f-duo-tri [data-dpp]"); if (pp){ S.duopp = pp.dataset.dpp; duos(); return; }
  const c = e.target.closest?.("#f-duo .chip"); if (c){ S.duo = c.dataset.v; duos(); return; }
  const t2 = e.target.closest?.("#f-duo-tri .chip"); if (t2){ S.duotri = t2.dataset.tri; duos(); }
});

// Classement final simulé : % de chances de finir à chaque rang de son association.
// Équipes triées par rang moyen (la somme rang × probabilité), la meilleure en haut.
function classementHTML(){
  const C = D.coupe, el = $("#coupe");
  if (!C?.equipes?.length || !C.equipes[0].rangs){ el.innerHTML = `<div class="card"><div class="vide">Le classement simulé arrive au prochain calcul.</div></div>`; return; }
  const conf = S.conf || "all";
  const NOM_CONF = { E: "Association de l'Est", W: "Association de l'Ouest" };
  const cellule = (p) => {
    if (!p) return `<td></td>`;
    const v = p * 100, t = v >= 99.5 ? "99+" : v < 1 ? "<1" : Math.round(v);
    // Plus c'est probable, plus la case est foncée
    return `<td style="background:color-mix(in srgb,var(--goal) ${Math.round(Math.pow(p, 0.6) * 85)}%,transparent);${p > 0.35 ? "color:#fff;font-weight:700" : ""}">${t}</td>`;
  };
  // Trois façons de lire la même chose (Mitch, 21 nov. 2026 : la grille pâle ne se lisait pas ; « mets les 3, des
  // boutons, le premier par défaut ») : A la fourchette (ses chances à chacun des 16 rangs, en mini-graphique), B les
  // zones (1re, 2e-3e, 4e-8e, hors séries), C la grille regroupée en 5 colonnes qui tient sur un cell.
  const vue = S.clv || "a";
  const pcz = (x) => x >= 0.995 ? "99+" : x < 0.01 ? "<1" : Math.round(x * 100);
  const nb = (x) => x.toFixed(1).replace(".", EN ? "." : ",");
  const ZONES = [[L("1re", "1st"), "#FFB81C", "#0A2342", (r) => r[0] || 0], [L("2e-3e", "2nd-3rd"), "#2E9E5B", "#fff", (r) => (r[1] || 0) + (r[2] || 0)],
    [L("4e-8e", "4th-8th"), "#2E6FD8", "#fff", (r) => r.slice(3, 8).reduce((a, x) => a + x, 0)], [L("9e et +", "9th +"), "#9FB3CB", "#0A2342", (r) => r.slice(8).reduce((a, x) => a + x, 0)]];
  const GR = [[L("1re", "1st"), [0]], ["2-3", [1, 2]], ["4-8", [3, 4, 5, 6, 7]], ["9-12", [8, 9, 10, 11]], ["13-16", [12, 13, 14, 15]]];
  const boutons = `<div class="cl2-vues" role="group">${[["a", L("La fourchette", "The range")], ["b", L("Les zones", "The zones")], ["c", L("La grille", "The grid")]]
    .map(([k, n]) => `<button type="button" class="chip" data-clv="${k}" aria-pressed="${vue === k}">${n}</button>`).join("")}</div>`;
  const legende = vue === "b" ? `<div class="cl2-leg">${ZONES.map(z => `<span><i style="background:${z[1]}"></i>${z[0]}</span>`).join("")}</div>` : "";
  const blocs = ["E", "W"].filter(c => conf === "all" || c === conf).map(c => {
    const eqs = C.equipes.filter(e => e.conf === c).map(e => ({ ...e, moy: e.rangs.reduce((a, p, k) => a + p * (k + 1), 0) }))
      .sort((a, b) => a.moy - b.moy);
    if (!eqs.length) return "";
    // Places depuis hier : le rang moyen d'hier (rang moyen - écart), plus bas = mieux
    const MV = mvtListe(eqs, e => e.t, e => e.moy, e => e.d?.moy, -1);
    const haut = (e, i, sous) => `<div class="cl2-h"><span class="cl2-rg">${i + 1}${mvtHTML(MV[e.t])}</span><img src="${LOGO(e.t)}" alt="" loading="lazy">
      <span class="cl2-nm"><b>${NOMS_EQ[e.t] || e.t}</b><small>${sous}</small></span><span class="cl2-v"><b>${pcz(e.p_series)}${EN ? "%" : " %"}</b><small>${L("séries", "playoffs")}</small>${spark(e.hc, true) || ""}</span></div>`;
    let corps;
    if (vue === "c"){
      const fond = (x) => `background:rgba(10,35,66,${(0.06 + Math.pow(x, .7) * .9).toFixed(2)});color:${x > .3 ? "#fff" : "#0A2342"}`;
      corps = `<table class="cl2-g"><thead><tr><th class="eq">${L("Équipe", "Team")}</th>${GR.map((g, k) => `<th class="${k === 3 ? "cut" : ""}">${g[0]}</th>`).join("")}<th>${L("Séries", "Playoffs")}</th></tr></thead><tbody>${eqs.map((e, i) =>
        `<tr style="${eqV(e.t)}"><td class="eq"><span class="cl2-ge"><span class="cl2-rg">${i + 1}</span><img src="${LOGO(e.t)}" alt="" loading="lazy"><b>${e.t}</b>${mvtHTML(MV[e.t])}</span></td>${GR.map((g, k) => { const x = g[1].reduce((a, j) => a + (e.rangs[j] || 0), 0);
          return `<td class="${k === 3 ? "cut" : ""}" style="${fond(x)}">${x >= 0.005 ? pcz(x) : ""}</td>`; }).join("")}<td class="se"><b>${pcz(e.p_series)}</b></td></tr>`).join("")}</tbody></table>`;
    } else {
      corps = eqs.map((e, i) => {
        if (vue === "b") return `<div class="cl2-r" style="${eqV(e.t)}">${haut(e, i, `${L("rang moyen", "average rank")} ${nb(e.moy)} · ${L("projeté", "projected")} ${Math.round(e.proj)} pts`)}
          <span class="cl2-z">${ZONES.map(z => { const x = z[3](e.rangs); return x > 0.005 ? `<span style="width:${(x * 100).toFixed(1)}%;background:${z[1]};color:${z[2]}">${x >= 0.09 ? pcz(x) + (EN ? "%" : " %") : ""}</span>` : ""; }).join("")}</span></div>`;
        const mx = Math.max(...e.rangs), pp = e.rangs.indexOf(mx) + 1;
        return `<div class="cl2-r" style="${eqV(e.t)}">${haut(e, i, `${L("rang moyen", "average rank")} ${nb(e.moy)} · ${L("le plus probable", "most likely")} : ${pp}${EN ? ["th", "st", "nd", "rd"][pp % 10 < 4 && (pp < 11 || pp > 13) ? pp % 10 : 0] : (pp === 1 ? "er" : "e")}`)}
          <span class="cl2-hist">${e.rangs.map((x, k) => `<i class="${k >= 8 ? "o" : ""}" style="height:${Math.max(3, x / mx * 100).toFixed(0)}%" title="${k + 1} : ${pcz(x)} %"></i>`).join("")}</span>
          <span class="cl2-axe"><span>1</span><span>4</span><span>8</span><span>12</span><span>16</span></span></div>`;
      }).join("");
    }
    return `<h2 style="margin:16px 0 8px">${NOM_CONF[c] || c}</h2>${corps}`;
  }).join("");
  const moyC = (c) => C.equipes.filter(e => e.conf === c).map(e => ({ ...e, moy: e.rangs.reduce((a, p, k) => a + p * (k + 1), 0) })).sort((a, b) => a.moy - b.moy);
  ptReg("classement", { titre: L("Classement final projeté", "Projected final standings"), lib: L(`${C.n_sim.toLocaleString(LANG)} fins de saison simulées`, `${C.n_sim.toLocaleString(LANG)} simulated seasons`),
    sous: ptDate(), fichier: "classement-projete", texte: L("Le classement final projeté de la ligue", "The projected league final standings"), entetes: [L("SÉRIES", "PLAYOFFS")],
    cols: ["E", "W"].map(c => ({ titre: c === "E" ? L("Est", "East") : L("Ouest", "West"), lignes: moyC(c).map(e => ({ t: e.t, coul: coul(e.t), vals: [pcTxt(e.p_series)] })) })) });
  el.innerHTML = `<div class="cp-tete"><h2>Classement final</h2><p>Les chances de chaque équipe de finir à chaque rang de son association, sur ${C.n_sim.toLocaleString(LANG)} fins de saison simulées. Les équipes sont classées par rang moyen. La ligne rouge après le 8e rang est un repère : les séries passent par les divisions, la vraie qualification est le % Séries.</p></div>${ptHaut("classement", "Partager le classement", "Share the standings")}${boutons}${legende}${blocs}`;
}
// ---- « Simuler la fin de saison » : UNE saison jouée devant toi, match par match (même recette que les 10 000
// simulations : Elo + incertitude de la force, avantage de la glace, 23 % de prolongations), puis les séries au vrai
// format jusqu'au champion. Chaque clic donne une autre saison : c'est une possibilité, pas une prédiction.
document.addEventListener("click", (e) => { const v = e.target.closest?.("[data-clv]"); if (v){ S.clv = v.dataset.clv; classementHTML(); } });
document.addEventListener("click", (e) => { const a = e.target.closest?.("[data-aller]"); if (a){ $("#t-" + a.dataset.aller)?.click(); $("#p-" + a.dataset.aller)?.scrollIntoView({ block: "start" }); } });
// ---- Le tableau des séries (horizontal : l'Ouest à gauche, l'Est à droite, la finale au centre) -----------------
// vu = Map(série -> matchs déjà montrés). Une équipe apparaît dans une ronde quand la série d'avant est finie ;
// la ligne vers la ronde suivante prend la couleur du gagnant.
const BK = { W: [0, 124, 248], E: [896, 772, 648], YC: [[62, 172, 282, 392], [117, 337], [227]], w: 104, h: 52, F: [388, 224, 76] };
function bkHTML(B, vu){
  const fini = (x) => vu.has(x) && vu.get(x) >= x.jeux.length;
  const n = (x, t) => x.jeux.slice(0, vu.get(x) || 0).filter(y => y === t).length;
  const boite = (x, l, yc, w, h, montre, cls = "") => `<div class="bk-s${cls}" style="left:${l}px;top:${yc - h / 2}px;width:${w}px;height:${h}px">${[x.a, x.b].map(t => {
      const ok = montre(t), f = fini(x);
      return `<div class="bk-t${f && x.w === t ? " w" : ""}${f && x.w !== t ? " l" : ""}"><i style="${ok ? eqV(t) : "--eq:#8896A6"}">${ok ? t : "—"}</i><b>${ok && montre(x.a) && montre(x.b) ? n(x, t) : ""}</b></div>`; }).join("")}</div>`;
  let boites = "", traits = "";
  const lab = [L("1re ronde", "Round 1"), L("2e ronde", "Round 2"), L("Fin. d'assoc.", "Conf. final")];
  let etiq = ["W", "E"].map(c => BK[c].map((x, k) => `<span class="bk-lab" style="left:${x}px">${lab[k]}</span>`).join("")).join("")
    + `<span class="bk-lab f" style="left:${BK.F[0]}px">${L("Finale de la Coupe Stanley", "Stanley Cup Final")}</span>`;
  for (const c of ["W", "E"]){
    B[c].forEach((r, k) => r.forEach((x, i) => {
      const av = k ? [B[c][k - 1][2 * i], B[c][k - 1][2 * i + 1]] : null;
      const montre = (t) => !av || av.some(f => f.w === t && fini(f));
      const yc = BK.YC[k][i], gauche = BK[c][k];
      boites += boite(x, gauche, yc, BK.w, BK.h, montre);
      // Le trait vers la ronde suivante (ou la finale)
      const x0 = c === "W" ? gauche + BK.w : gauche;
      const yt = k < 2 ? BK.YC[k + 1][Math.floor(i / 2)] : BK.YC[2][0];
      const x1 = k < 2 ? (c === "W" ? BK.W[k + 1] : BK.E[k + 1] + BK.w) : (c === "W" ? BK.F[0] : BK.F[0] + BK.F[1]);
      const xm = (x0 + x1) / 2;
      traits += `<path d="M${x0} ${yc} H${xm} V${yt} H${x1}" fill="none" stroke="${fini(x) ? coul(x.w) : "currentColor"}" stroke-opacity="${fini(x) ? 1 : .25}" stroke-width="${fini(x) ? 3 : 1.5}"/>`;
    }));
  }
  const montreF = (t) => [B.W[2][0], B.E[2][0]].some(f => f.w === t && fini(f));
  boites += boite(B.F, BK.F[0], BK.YC[2][0], BK.F[1], BK.F[2], montreF, " bk-f");
  const champ = fini(B.F) ? `<div style="position:absolute;left:${BK.F[0]}px;top:${BK.YC[2][0] + 46}px;width:${BK.F[1]}px;text-align:center;font:italic 800 18px/1.1 var(--f-display);text-transform:uppercase;color:${coul(B.F.w)}">${L("Champion", "Champion")}<br>${NOMS_EQ?.[B.F.w] || B.F.w}</div>` : "";
  return `<p class="aide bk-aide">${L("Glisse le tableau de côté pour voir l'Ouest, la finale et l'Est.", "Swipe the bracket sideways to see the West, the final and the East.")}</p><div class="bk-wrap"><div class="bk"><svg viewBox="0 0 1000 440" aria-hidden="true" style="color:var(--muted)">${traits}</svg>${etiq}${boites}${champ}</div></div>`;
}
// Les 3 images de la saison simulée (graphique, séries, champions et records), faites au moment de partager
let SV_FIN = null;
function simImages(B, E, tri, R){
  SV_FIN = { B, R, E: JSON.parse(JSON.stringify(E)), ordre: { W: tri(Object.keys(E).filter(t => E[t].conf === "W")), E: tri(Object.keys(E).filter(t => E[t].conf === "E")) }, graine: SV_GRAINE };
  ptReg("simTout", { multi: true, fichier: "pb-sim",
    texte: L(`Ma saison simulée sur PB Manager PA: Season Sim : ${NOMS_EQ?.[B.F.w] || B.F.w} gagne la Coupe Stanley. Rejoue-la : https://puckprob.ca/fr/ce-soir/#sim=${SV_GRAINE}`,
             `My simulated season on PB Manager PA: Season Sim: ${NOMS_EQ?.[B.F.w] || B.F.w} win the Stanley Cup. Replay it: https://puckprob.ca/tonight/#sim=${SV_GRAINE}`) });
  setTimeout(() => ptPrep("simTout"), 1500);     // les 4 images prêtes avant que la personne touche Partager
}
function simInfos(){
  const F = SV_FIN; if (!F || !SV_H) return [];
  const { B, E } = F, champ = B.F.w;
  const eqs = Object.keys(SV_H.pts).filter(t => SV_SEL.has(t));
  const graph = { titre: L("Ma saison simulée", "My simulated season"), lib: L("Les points, jour après jour", "Points, day by day"), sous: ptDate(), fichier: "pb-sim-saison",
    coul: coul(champ), graph: { n: SV_H.n, x: SV_H.x, series: (eqs.length ? eqs : Object.keys(SV_H.pts)).map(t => ({ t, coul: coul(t), pts: SV_H.pts[t] })), club: window.ppClub?.() || "" } };
  const bk = { titre: L("Mes séries", "My playoffs"), lib: `${L("Champion", "Champion")} : ${NOMS_EQ?.[champ] || champ}`, sous: ptDate(), fichier: "pb-sim-series", coul: coul(champ), bracket: B };
  const tous = Object.values(E);
  const meilleur = (f, sens = 1) => tous.slice().sort((a, b) => sens * (f(b) - f(a)))[0];
  const pres = meilleur(x => x.pts * 1000 + x.rw), lws = meilleur(x => x.mws), lls = meilleur(x => x.mls);
  const att = meilleur(x => x.pj ? x.bp / x.pj : 0), def = meilleur(x => x.pj ? x.bc / x.pj : 9, -1);
  const fin_ = B.F.w === B.F.a ? B.F.b : B.F.a, nF = B.F.jeux.filter(t => t === champ).length;
  const f2 = (v) => v.toFixed(2).replace(".", EN ? "." : ",");
  const T = D.trophees?.trophees || {};
  const fav = ["art", "rocket", "hart", "norris", "vezina", "calder"].map(t => T[t]?.dispo && T[t].top?.[0] ? [TROPH[t]?.nom || t, T[t].top[0]] : null).filter(Boolean);
  const res = { titre: L("Les champions", "The champions"), lib: L("Ma saison simulée", "My simulated season"), sous: ptDate(), fichier: "pb-sim-champions", coul: coul(champ),
    resume: { champ, nom: NOMS_EQ?.[champ] || champ, lignes: [
      [L("Finale", "Final"), `${champ} ${L("bat", "beats")} ${fin_} ${nF}-${B.F.jeux.length - nF}`],
      [L("Champions d'association", "Conference champions"), `${L("Ouest", "West")} ${B.W[2][0].w} · ${L("Est", "East")} ${B.E[2][0].w}`],
      [L("Trophée des Présidents", "Presidents' Trophy"), `${pres.t} · ${pres.pts} pts (${pres.v}-${pres.d}-${pres.dp})`],
      [L("Plus longue série de victoires", "Longest winning streak"), `${lws.t} · ${lws.mws} ${L("matchs", "games")}`],
      [L("Plus longue série sans victoire", "Longest losing streak"), `${lls.t} · ${lls.mls} ${L("matchs", "games")}`],
      [L("Meilleure attaque", "Best offense"), `${att.t} · ${f2(att.bp / att.pj)} ${L("buts par match", "goals per game")}`],
      [L("Meilleure défensive", "Best defense"), `${def.t} · ${f2(def.bc / def.pj)} ${L("buts contre par match", "goals against per game")}`],
      ...fav.slice(0, 4).map(([n, x]) => [`${n} (${L("favori PuckProb", "PuckProb favorite")})`, `${x.nom} · ${pcTxt(x.p)}`])] } };
  const out = [graph, bk, res];
  const dr = draftInfo(F.R, SV_DR);
  if (dr) out.push(dr);
  return out;
}
// ---- Le repêchage de PB SIM : la liste des espoirs (docs/draft.json, src/draft.py) et son affichage ----------------
let SV_DR = null, DR_p = null;
const chargerDraft = () => DR_p || (DR_p = fetch("draft.json?v=" + (D?.date || Date.now())).then(r => r.ok ? r.json() : null).catch(() => null));
function draftChoix(R, DR){
  const L0 = DR?.liste || [];
  return (R?.ordre || []).map((t, i) => ({ n: i + 1, t, j: L0[i] || null, av: R.rangs[t] || null }));
}
function draftInfo(R, DR){
  if (!R || !DR?.liste?.length) return null;
  const C = draftChoix(R, DR).slice(0, 16);
  return { titre: L(`Repêchage ${DR.annee}`, `${DR.annee} Draft`), lib: L("La loterie de ma saison simulée", "My simulated season's lottery"), sous: ptDate(),
    fichier: "pb-sim-repechage", liste: C.map(c => ({ rg: c.n, nom: c.j ? c.j.n : "?", no: c.t, pos: "", coul: coul(c.t),
      gros: c.av && c.av > c.n ? `+${c.av - c.n}` : "", sous: [NOMS_EQ?.[c.t] || c.t, c.j?.pos, c.j?.club].filter(Boolean).join(" · ") })) };
}
// ---- Le repêchage EN DIRECT (Mitch, 13 nov. 2026 : « je veux voir le draft arriver live : une carte carrée avec des points
// d'interrogation, tu pèses dessus, elle se découvre et on voit l'équipe ; de la dernière à la première ; sur la carte, la
// prochaine équipe avec le plus de probabilité, comme dans NBA 2K »). Maquette approuvée. Les choix 16 à 1 (la loterie et
// les équipes hors séries) se dévoilent un à un ; la grille de 16 dessous se remplit, sans avoir à descendre. Le texte de
// la loterie et la liste détaillée apparaissent quand tout est dévoilé (sinon ils vendraient la mèche).
// Les % de la carte : les vraies chances de la LNH (2 tirages, au plus 10 rangs de montée), calculées exactement sur les
// 16 équipes de CETTE saison simulée : la chance que telle équipe tombe sur CE choix.
let DRV = null;
function drvProbas(hors){
  const CH = [185, 135, 115, 95, 85, 75, 65, 60, 50, 35, 30, 25, 20, 15, 5, 5], n = hors.length;
  const place = (o, g) => { const r = [...Array(n).keys()].filter(i => !o.includes(i)); o.push(g - o.length > 10 ? r[0] : g); };
  const comp = (o) => { for (let i = 0; i < n; i++) if (!o.includes(i)) o.push(i); return o; };
  const dispo = (o) => [...Array(n).keys()].filter(i => !o.includes(i));
  const P = Array.from({ length: n }, () => Array(n).fill(0)), tot = CH.slice(0, n).reduce((a, b) => a + b, 0);
  for (const a of dispo([])){ const o1 = []; place(o1, a); const pa = CH[a] / tot, r2 = dispo(o1), t2 = r2.reduce((s_, i) => s_ + CH[i], 0);
    for (const b of r2){ const o = [...o1]; place(o, b); comp(o).forEach((t, k) => P[k][t] += pa * CH[b] / t2); } }
  return P;
}
function drvHTML(){
  return `<div class="drv"><div class="drv-sc"><div class="drv-c" id="drv-c"><div class="drv-f drv-av" id="drv-av"></div><div class="drv-f drv-ar" id="drv-ar"></div></div></div>
    <div class="drv-b"><button type="button" class="drv-b1" id="drv-n">${L("Révéler", "Reveal")}</button><button type="button" class="drv-b2" id="drv-t">${L("Tout révéler", "Reveal all")}</button></div>
    <div class="drv-g" id="drv-g"></div></div>`;
}
function drvPoser(R, DR){
  const hors = Object.keys(R.rangs || {}).sort((a, b) => R.rangs[a] - R.rangs[b]);
  if (hors.length < 2){ $(".drv")?.remove(); const f = $(".drv-fin"); if (f) f.hidden = false; return; }
  const n = hors.length, P = drvProbas(hors), L0 = DR?.liste || [];
  DRV = { k: n - 1, ret: false, n };
  const nomE = (t) => NOMS_EQ?.[t] || t;
  const face = () => {
    const k = DRV.k, best = P[k].map((p_, i) => [p_, i]).sort((x, y) => y[0] - x[0])[0];
    const pc_ = best[0] * 100, txt = pc_ > 99.5 && pc_ < 100 ? ">99" : pc_ < 1 ? "<1" : Math.round(pc_);
    $("#drv-av").innerHTML = `<div class="drv-no"><small>${L("CHOIX", "PICK")}</small>#${k + 1}</div><div class="drv-tap">${L("TOUCHE", "TAP")}</div><div class="drv-q">?</div>
      <div class="drv-pr"><span>${L("Le plus probable", "Most likely")}<b>${nomE(hors[best[1]])}</b></span><em>${txt}<i>%</i></em></div>`;
    const t = R.ordre[k], j = L0[k], mv = (R.rangs[t] || 0) - (k + 1);
    $("#drv-ar").style.cssText = eqV(t);
    $("#drv-ar").innerHTML = `<div class="drv-no">#${k + 1}</div>${mv > 0 ? `<div class="drv-mv">▲${mv}</div>` : ""}<div class="drv-ab">${t}</div><div class="drv-nom">${nomE(t)}</div>
      <div class="drv-esp">${j ? [j.n, j.pos, j.club].filter(Boolean).join(" · ") : ""}</div>`;
  };
  const grille = (nouv) => { $("#drv-g").innerHTML = Array.from({ length: n }, (_, i) => {
      const fait = i > DRV.k || (i === DRV.k && DRV.ret);
      if (!fait) return `<div class="drv-m drv-v"><small>${i + 1}</small><b>?</b></div>`;
      const t = R.ordre[i]; return `<div class="drv-m drv-p${i === nouv ? " drv-nv" : ""}" style="${eqV(t)}"><small>${i + 1}</small>${t}<i></i></div>`; }).join(""); };
  const fin = () => { $("#drv-n").textContent = L("Terminé", "Done"); const f = $(".drv-fin"); if (f) f.hidden = false; };
  const suivant = () => {
    if (!DRV.ret){ DRV.ret = true; $("#drv-c").classList.add("drv-r"); grille(DRV.k); DRV.k ? ($("#drv-n").textContent = L("Prochain choix", "Next pick")) : fin(); return; }
    if (!DRV.k) return;
    DRV.k--; DRV.ret = false; $("#drv-c").classList.remove("drv-r"); setTimeout(face, 250); $("#drv-n").textContent = L("Révéler", "Reveal"); grille();
  };
  $("#drv-c").onclick = suivant; $("#drv-n").onclick = suivant;
  $("#drv-t").onclick = () => { DRV.k = 0; DRV.ret = true; face(); $("#drv-c").classList.add("drv-r"); grille(0); fin(); };
  face(); grille();
}
function svDraft(R, DR){
  const el = $("#sv-dr"); if (!el || !R) return;
  if (!DR?.liste?.length){ el.innerHTML = ""; return; }
  const C = draftChoix(R, DR);
  const nomEq_ = (t) => NOMS_EQ?.[t] || t;
  const loto = R.loto.map(x => x.t === x.gagnant
    ? L(`<b>${x.choix === 1 ? "1er" : "2e"} choix</b> : ${nomEq_(x.t)} gagne la loterie (${x.rang === 1 ? "la pire fiche" : `${x.rang}e pire fiche`}${x.rang > x.choix ? `, monte de ${x.rang - x.choix}` : ""})`,
        `<b>Pick #${x.choix}</b>: ${nomEq_(x.t)} win the lottery (${x.rang === 1 ? "worst record" : `${x.rang}${["st", "nd", "rd"][x.rang - 1] || "th"} worst record`}${x.rang > x.choix ? `, up ${x.rang - x.choix}` : ""})`)
    : L(`<b>${x.choix === 1 ? "1er" : "2e"} choix</b> : ${nomEq_(x.gagnant)} sort du tirage, mais ne peut pas monter de plus de 10 rangs : le choix va à ${nomEq_(x.t)}`,
        `<b>Pick #${x.choix}</b>: ${nomEq_(x.gagnant)} is drawn but can't move up more than 10 spots: the pick goes to ${nomEq_(x.t)}`)).join("<br>");
  const ligne = (c) => `<div class="dr-l" style="${eqV(c.t)}"><span class="dr-n">${c.n}</span><span class="t"><img src="${LOGO(c.t)}" alt="" loading="lazy">${c.t}</span>
    <span class="dr-j">${c.j ? `${c.j.n}<small>${[c.j.pos, c.j.club].filter(Boolean).join(" · ")}</small>` : "–"}</span>
    <span class="dr-m">${c.av && c.av > c.n ? `<b class="up">+${c.av - c.n}</b>` : c.av && c.av < c.n ? `<b class="down">−${c.n - c.av}</b>` : ""}</span></div>`;
  // Le repêchage se partage aussi tout seul (demande de Mitch, 8 nov. 2026) : l'image des 16 premiers choix
  const inf = draftInfo(R, DR);
  if (inf) ptReg("simDraft", { ...inf, texte: L(`Mon repêchage ${DR.annee} sur PB Manager PA: Season Sim : ${C[0].j ? C[0].j.n + " " + L("à", "to") + " " : ""}${nomEq_(C[0].t)} au 1er choix. Rejoue-le : https://puckprob.ca/fr/ce-soir/#sim=${SV_GRAINE}`,
    `My ${DR.annee} draft on PB Manager PA: Season Sim: ${C[0].j ? C[0].j.n + " to " : ""}${nomEq_(C[0].t)} at #1. Replay it: https://puckprob.ca/tonight/#sim=${SV_GRAINE}`) });
  if (inf) setTimeout(() => ptPrep("simDraft"), 1800);
  el.innerHTML = `${inf ? ptHaut("simDraft", "Partager le repêchage", "Share the draft") : ""}<h3 class="dr-h">${L(`Repêchage ${DR.annee} : la loterie et le mock draft`, `${DR.annee} Draft: the lottery and the mock draft`)}</h3>
    ${drvHTML()}
    <div class="drv-fin" hidden><p class="aide" style="margin:0 0 8px">${loto}</p>
    <div class="dr">${C.slice(0, 16).map(ligne).join("")}</div></div>
    <details class="sv-po"><summary>${L("Choix 17 à 32", "Picks 17 to 32")}</summary><div class="dr">${C.slice(16).map(ligne).join("")}</div></details>
    <p class="aide">${DR.source === "gerry"
      ? L("Les espoirs : le mock draft de Gerry Mitchell, notre observateur (League News, Gerry's Mock Draft). C'est son avis, pas un calcul. Le 1er choix de ta loterie prend son 1er espoir, et ainsi de suite.",
          "Prospects: the mock draft of Gerry Mitchell, our observer (League News, Gerry's Mock Draft). It's his take, not a calculation. Pick #1 of your lottery takes his #1 prospect, and so on.")
      : DR.source === "centrale"
      ? L("Les espoirs : le classement de la Centrale de recrutement de la LNH (Nord-Américains et internationaux fusionnés). Le 1er choix prend le 1er espoir, et ainsi de suite.",
          "Prospects: NHL Central Scouting's rankings (North American and International lists merged). Pick #1 takes prospect #1, and so on.")
      : L("Les espoirs : classement préliminaire (top 10 de The Hockey News, puis des joueurs cotés A par la Centrale de recrutement, dans un ordre à titre indicatif). La Centrale publie son classement en janvier : il prendra la place tout seul. Le 1er choix prend le 1er espoir, et ainsi de suite.",
          "Prospects: preliminary ranking (The Hockey News top 10, then players rated A by NHL Central Scouting, in an indicative order). Central Scouting publishes its rankings in January: they will take over automatically. Pick #1 takes prospect #1, and so on.")}</p>`;
  drvPoser(R, DR);
}
// ---- PB SIM : son propre onglet (entre Matchs et Trophées) -------------------------------------------------------
function simOnglet(){
  const el = $("#simtab"); if (!el || $("#sv")) return;      // déjà là : on garde la saison en cours
  const V = (CUP0?.c || D.coupe)?.sim_vis;          // (CUP0 : une saison passée ouverte ailleurs ; la SIM reste sur l'actuelle)
  if (!V?.reste){ el.innerHTML = `<div class="card"><div class="vide">${L("PB Manager PA: Season Sim arrive avec le prochain calcul de la Coupe.", "PB Manager PA: Season Sim arrives with the next Cup update.")}</div></div>`; return; }
  el.innerHTML = `<div class="cp-tete"><h2>PB Manager PA: Season Sim</h2><p>${L(
    `Joue le reste de la saison devant tes yeux, match par match, puis les séries jusqu'à la Coupe. Chaque fois, une autre saison possible : c'est une des milliers que PuckProb simule chaque jour, pas une prédiction. Coche les équipes à suivre dans le graphique, puis partage ta saison (le lien rejoue exactement la même aujourd'hui).`,
    `Play the rest of the season in front of you, game by game, then the playoffs all the way to the Cup. Every time, another possible season: one of the thousands PuckProb simulates every day, not a prediction. Check the teams to follow on the chart, then share your season (the link replays the exact same one today).`)}</p></div>
    <details class="card wi-regles"><summary>${L("Les colonnes", "The columns")}</summary>${L(
    `<p>SV et SD : la plus longue série de victoires et sans victoire pendant la simulation. BP/m et BC/m : buts pour et contre par match.</p>`,
    `<p>LWS and LLS: longest winning and losing streak during the simulation. GF/G and GAA: goals for and against per game.</p>`)}</details>
    <button type="button" class="sv-btn" id="sv-go">${L("Lancer la simulation", "Start the simulation")}</button><div class="sv" id="sv"></div>`;
}
let SV_T = null;
// Le graphique « live » de la saison simulée : les points de chaque équipe, jour après jour, qui se dessinent pendant
// la simulation. SV_SEL = les équipes cochées (toutes par défaut, gardé d'une simulation à l'autre).
let SV_H = null, SV_SEL = null;
function svLegende(){
  const el = $("#sv-leg"); if (!el || !SV_H) return;
  const mc = window.ppClub?.() || "";
  const eqs = Object.keys(SV_H.pts).sort((a, b) => (b === mc) - (a === mc) || a.localeCompare(b));
  el.innerHTML = `<button type="button" class="sv-ch ctl" data-svc="tout">${L("Tout cocher", "Select all")}</button><button type="button" class="sv-ch ctl" data-svc="aucune">${L("Tout décocher", "Unselect all")}</button>`
    + `<button type="button" class="sv-ch ctl" data-svc="E">${L("Est", "East")}</button><button type="button" class="sv-ch ctl" data-svc="W">${L("Ouest", "West")}</button>`
    + eqs.map(t => `<button type="button" class="sv-ch" data-sv="${t}" aria-pressed="${SV_SEL.has(t)}" style="${eqV(t)}">${t}</button>`).join("");
}
function svGraph(){
  const g = $("#sv-svg"); if (!g || !SV_H) return;
  const W = 600, H = 320, pl = 30, pr = 36, pt = 10, pb = 22, mc = window.ppClub?.() || "";
  const eqs = Object.keys(SV_H.pts).filter(t => SV_SEL.has(t));
  const vals = (eqs.length ? eqs : Object.keys(SV_H.pts)).flatMap(t => SV_H.pts[t]);
  const haut = Math.max(...vals, ...(eqs.length ? eqs : Object.keys(SV_H.pts)).map(t => SV_H.haut?.[t] || 0));
  const ymin = Math.floor(Math.min(...vals) / 10) * 10, ymax = Math.max(ymin + 10, Math.ceil(haut / 10) * 10);
  const X = (k) => pl + k / Math.max(1, SV_H.n) * (W - pl - pr), Y = (v) => pt + (1 - (v - ymin) / (ymax - ymin)) * (H - pt - pb);
  const pasY = ymax - ymin > 60 ? 20 : 10;
  let grille = "";
  for (let v = ymin; v <= ymax; v += pasY) grille += `<line x1="${pl}" x2="${W - pr}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}" stroke="currentColor" stroke-opacity=".18"/><text x="${pl - 4}" y="${(Y(v) + 3.5).toFixed(1)}" font-size="10" text-anchor="end" fill="currentColor">${v}</text>`;
  const fin = SV_H.x.at(-1);
  // Ton club par-dessus les autres, plus épais
  const ordre = eqs.slice().sort((a, b) => (a === mc) - (b === mc));
  const lignes = ordre.map(t => `<polyline points="${SV_H.pts[t].map((v, k) => `${X(SV_H.x[k]).toFixed(1)},${Y(v).toFixed(1)}`).join(" ")}" fill="none" stroke="${coul(t)}" stroke-width="${t === mc ? 3.2 : 1.7}" stroke-linejoin="round" stroke-linecap="round"><title>${t}</title></polyline>`).join("");
  // Le nom au bout de la ligne quand il n'y en a pas trop (sinon ça devient illisible)
  const etiq = eqs.length <= 10 ? eqs.map(t => `<text x="${(X(fin) + 3).toFixed(1)}" y="${(Y(SV_H.pts[t].at(-1)) + 3.5).toFixed(1)}" font-size="10" font-weight="800" fill="${coul(t)}">${t}</text>`).join("") : "";
  g.innerHTML = `${grille}<line x1="${pl}" x2="${W - pr}" y1="${H - pb}" y2="${H - pb}" stroke="currentColor" stroke-opacity=".4"/>`
    + `<text x="${pl}" y="${H - 6}" font-size="10" fill="currentColor">${L("Aujourd'hui", "Today")}</text><text x="${W - pr}" y="${H - 6}" font-size="10" text-anchor="end" fill="currentColor">${L("Fin de saison", "End of season")}</text>${lignes}${etiq}`;
}
document.addEventListener("click", (e) => {
  const b = e.target.closest?.("[data-sv],[data-svc]"); if (!b || !SV_H) return;
  const toutes = Object.keys(SV_H.pts);
  if (b.dataset.sv){ SV_SEL.has(b.dataset.sv) ? SV_SEL.delete(b.dataset.sv) : SV_SEL.add(b.dataset.sv); }
  else if (b.dataset.svc === "tout") SV_SEL = new Set(toutes);
  else if (b.dataset.svc === "aucune") SV_SEL = new Set();
  else SV_SEL = new Set(toutes.filter(t => (CUP0?.c || D.coupe).equipes.find(x => x.t === t)?.conf === b.dataset.svc));
  svLegende(); svGraph();
});
// Hasard « à graine » (mulberry32) : la même graine rejoue exactement la même saison (lien partagé #sim=graine)
const graineRnd = (a) => () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
let SV_GRAINE = null, SV_BK_T = null;
function simSaison(vite, graine){
  if (!$("#sv")) simOnglet();
  const C = CUP0?.c || D.coupe, V = C.sim_vis, el = $("#sv"); if (!el) return;
  clearTimeout(SV_T); clearTimeout(SV_BK_T);
  SV_GRAINE = graine ?? (Math.floor(Math.random() * 2147483647) || 1);
  const rand = graineRnd(SV_GRAINE);
  const gauss = () => Math.sqrt(-2 * Math.log(rand() || 1e-9)) * Math.cos(2 * Math.PI * rand());
  // Fiche de départ = le vrai classement (victoires, défaites, défaites en prolongation, buts pour, buts contre)
  const E = {}; for (const e of C.equipes){ const [v, d, dp, bp, bc] = e.fiche || [];
    E[e.t] = { t: e.t, pts: e.pts, pj: e.pj, rw: e.rw || 0, div: e.div, conf: e.conf, f: e.elo + gauss() * V.sigma,
               v: v ?? 0, d: d ?? 0, dp: dp ?? 0, bp: bp ?? 0, bc: bc ?? 0,
               ws: 0, ls: 0, mws: 0, mls: 0 }; }      // séries pendant la simulation : victoires (ws) et sans victoire (ls), max
  // Pointage d'un match : le perdant marque autour de 2 (loi de Poisson), l'écart suit celui de la LNH (1 but : 45 %,
  // 2 : 27 % avec les filets déserts, 3 : 15 %...). En prolongation ou en tirs de barrage : égalité, puis +1 au gagnant.
  const poisson = (lam) => { let k = 0, p = 1; const L0 = Math.exp(-lam); do { k++; p *= rand(); } while (p > L0); return k - 1; };
  const ECARTS = [[1, .45], [2, .27], [3, .15], [4, .08], [5, .05]];
  const ecart = () => { let r = rand(); for (const [m, p] of ECARTS){ if ((r -= p) < 0) return m; } return 1; };
  const pV = (h, a) => 1 / (1 + 10 ** (-(E[h].f + V.hfa - E[a].f) / 400));
  const jours = []; for (const [d, h, a] of V.reste){ if (!E[h] || !E[a]) continue; if (!jours.length || jours.at(-1)[0] !== d) jours.push([d, []]); jours.at(-1)[1].push([h, a]); }
  // haut : jusqu'où une équipe peut raisonnablement monter (~1,45 pt par match restant) : l'axe ne saute pas pendant la simulation
  const reste = {}; for (const [, h, a] of V.reste){ reste[h] = (reste[h] || 0) + 1; reste[a] = (reste[a] || 0) + 1; }
  SV_H = { n: jours.length, x: [0], pts: Object.fromEntries(Object.keys(E).map(t => [t, [E[t].pts]])),
           haut: Object.fromEntries(Object.keys(E).map(t => [t, E[t].pts + 1.45 * (reste[t] || 0)])) };
  if (!SV_SEL) SV_SEL = new Set(Object.keys(E));            // toutes cochées par défaut
  el.innerHTML = `<div class="sv-g"><svg class="sv-svg" id="sv-svg" viewBox="0 0 600 320" role="img" aria-label="${L("Points de chaque équipe pendant la saison simulée", "Every team's points during the simulated season")}"></svg><div class="sv-leg" id="sv-leg"></div></div><div id="sv-bk"></div><div id="sv-tab"></div>`;
  svLegende();
  const cle = (t) => [E[t].pts, E[t].rw];
  const tri = (L2) => L2.slice().sort((x, y) => E[y].pts - E[x].pts || E[y].rw - E[x].rw);
  // Qui fait les séries (vrai format : 3 premiers de chaque division + 2 meilleurs as par association)
  const qualif = (conf) => {
    const eqc = Object.keys(E).filter(t => E[t].conf === conf), divs = [...new Set(eqc.map(t => E[t].div))];
    const tops = Object.fromEntries(divs.map(d => [d, tri(eqc.filter(t => E[t].div === d)).slice(0, 3)]));
    const reste = tri(eqc.filter(t => !divs.some(d => tops[d].includes(t)))), wc = reste.slice(0, 2);
    return { divs: divs.sort((a, b) => (E[tops[b][0]].pts - E[tops[a][0]].pts)), tops, wc };
  };
  const dessiner = (d) => {
    // Les records de la ligue (en vert / rouge) : la plus longue série de victoires et sans victoire
    const maxW = Math.max(1, ...Object.values(E).map(x => x.mws)), maxL = Math.max(1, ...Object.values(E).map(x => x.mls));
    const cols = ["E", "W"].map(c => {
      const q = qualif(c), dedans = new Set([...Object.values(q.tops).flat(), ...q.wc]);
      return `<div class="sv-col"><h3>${c === "E" ? L("Est", "East") : L("Ouest", "West")}</h3>
        <div class="sv-r sv-h"><span>#</span><span></span><span>${L("PJ", "GP")}</span><span>${L("V-D-DP", "W-L-OTL")}</span><span class="p">PTS</span><span class="sr" title="${L("Plus longue série de victoires", "Longest winning streak")}">${L("SV", "LWS")}</span><span class="sr" title="${L("Plus longue série sans victoire", "Longest losing streak")}">${L("SD", "LLS")}</span><span class="bp">${L("BP-BC", "GF-GA")}<small>${L("BP/m · BC/m", "GF/G · GAA")}</small></span></div>${tri(Object.keys(E).filter(t => E[t].conf === c)).map((t, i) =>
        `<div class="sv-r${dedans.has(t) ? " in" : ""}"><span>${i + 1}</span><span class="t" style="${eqV(t)}">${t}</span><span>${E[t].pj}</span>
          <span class="f">${E[t].v}-${E[t].d}-${E[t].dp}</span><span class="p">${E[t].pts}</span>
          <span class="sr${E[t].mws === maxW ? " ok" : ""}">${E[t].mws}</span><span class="sr${E[t].mls === maxL ? " ko" : ""}">${E[t].mls}</span>
          <span class="bp">${E[t].bp}-${E[t].bc} <b>${E[t].bp - E[t].bc > 0 ? "+" : ""}${E[t].bp - E[t].bc}</b><small>${E[t].pj ? `${(E[t].bp / E[t].pj).toFixed(2)} · ${(E[t].bc / E[t].pj).toFixed(2)}`.replace(/\./g, EN ? "." : ",") : ""}</small></span></div>`).join("")}</div>`;
    }).join("");
    $("#sv-tab").innerHTML = `<p class="sv-date">${d ? new Date(d + "T12:00").toLocaleDateString(LANG, { day: "numeric", month: "long" }) : ""}</p><div class="sv-cols">${cols}</div><p class="aide" style="margin:6px 0 0">${L("SV : la plus longue série de victoires. SD : la plus longue série sans victoire (défaites et défaites en prolongation). Seulement les matchs simulés ; en vert et en rouge, les records de la ligue. BP/m · BC/m : buts pour et buts contre par match, toute la saison.", "LWS: longest winning streak. LLS: longest losing streak (regulation and OT losses). Simulated games only; in green and red, the league records. GF/G · GAA: goals for and goals against per game, whole season.")}</p><div id="sv-po"></div>`;
  };
  // Une série, match par match : la liste des gagnants (a = avantage de la glace : matchs 1, 2, 5 et 7 chez a)
  const serie = (a, b) => {
    const jeux = []; let wa = 0, wb = 0;
    for (let i = 0; i < 7 && wa < 4 && wb < 4; i++){ const chezA = [0, 1, 4, 6].includes(i), p = chezA ? pV(a, b) : 1 - pV(b, a); if (rand() < p){ wa++; jeux.push(a); } else { wb++; jeux.push(b); } }
    return { a, b, jeux, w: wa === 4 ? a : b };
  };
  const duel = (a, b) => (E[a].pts > E[b].pts || (E[a].pts === E[b].pts && E[a].rw >= E[b].rw)) ? serie(a, b) : serie(b, a);
  // Tout le tableau d'avance (le hasard est tiré dans l'ordre), puis on le dévoile match par match
  const tableau = () => {
    const B = {};
    for (const c of ["W", "E"]){
      const q = qualif(c), [d1, d2] = q.divs;
      if (!d1 || !d2 || q.wc.length < 2) return null;
      const r1 = [[q.tops[d1][0], q.wc[1]], [q.tops[d1][1], q.tops[d1][2]], [q.tops[d2][0], q.wc[0]], [q.tops[d2][1], q.tops[d2][2]]].map(([a, b]) => duel(a, b));
      const r2 = [[r1[0].w, r1[1].w], [r1[2].w, r1[3].w]].map(([a, b]) => duel(a, b));
      const r3 = [duel(r2[0].w, r2[1].w)];
      B[c] = [r1, r2, r3];
    }
    B.F = duel(B.W[2][0].w, B.E[2][0].w);
    return B;
  };
  const series = () => {
    const B = tableau();
    if (!B){ $("#sv-po").innerHTML = ""; return; }
    // Ordre de dévoilement : ronde par ronde (les deux associations en même temps), un match à la fois
    const rondes = [[...B.W[0], ...B.E[0]], [...B.W[1], ...B.E[1]], [B.W[2][0], B.E[2][0]], [B.F]];
    const vu = new Map();                                        // série -> nombre de matchs montrés
    let r = 0, m = 0;
    const fin = () => finSeries(B);
    // Redessiner sans perdre où on est rendu dans le défilement horizontal (cell) ; centrer quand on arrive aux finales
    const maj = (centre) => { const w0 = $("#sv-bk .bk-wrap"), x0 = w0 ? w0.scrollLeft : null; $("#sv-bk").innerHTML = bkHTML(B, vu);
      const w = $("#sv-bk .bk-wrap"); if (w) w.scrollLeft = centre ? (w.scrollWidth - w.clientWidth) / 2 : (x0 ?? 0); };
    if (vite){ rondes.flat().forEach(x => vu.set(x, x.jeux.length)); maj(true); fin(); return; }
    maj(false);
    $("#sv-bk").scrollIntoView({ block: "nearest", behavior: "smooth" });
    const etape = () => {
      m++;
      rondes[r].forEach(x => vu.set(x, Math.min(m, x.jeux.length)));
      const fini = rondes[r].every(x => vu.get(x) >= x.jeux.length);
      maj(r >= 2 && m === 1);
      if (fini){ r++; m = 0; if (r >= rondes.length) return fin(); SV_BK_T = setTimeout(etape, 700); }
      else SV_BK_T = setTimeout(etape, 320);
    };
    SV_BK_T = setTimeout(etape, 500);
  };
  // Le repêchage (demande de Mitch) : la loterie de la LNH sur les 16 équipes hors séries de CETTE saison simulée,
  // puis l'ordre des choix 17 à 32. Même hasard à graine : le lien partagé rejoue la même loterie.
  //  - Loterie : 2 tirages (1er et 2e choix), chances officielles selon le rang (18,5 %, 13,5 %, 11,5 %...).
  //    Une équipe monte d'au plus 10 rangs : si elle ne peut pas, le choix va à la pire équipe qui reste.
  //    Les choix 3 à 16 : les autres équipes hors séries, de la pire à la meilleure.
  //  - 17 à 28 : éliminées dans les 2 premières rondes, par points (les champions de division après les autres) ;
  //    29-30 : perdants des finales d'association ; 31 : finaliste ; 32 : champion.
  const repechage = (B) => {
    const dans = new Set(["W", "E"].flatMap(c => { const q = qualif(c); return [...Object.values(q.tops).flat(), ...q.wc]; }));
    const pire = (L2) => L2.slice().sort((x, y) => E[x].pts - E[y].pts || E[x].rw - E[y].rw);
    const hors = pire(Object.keys(E).filter(t => !dans.has(t)));
    const CH = [185, 135, 115, 95, 85, 75, 65, 60, 50, 35, 30, 25, 20, 15, 5, 5];
    const ch = (t) => CH[hors.indexOf(t)] || 0;
    const tirer = (cands) => { let r = rand() * cands.reduce((s_, t) => s_ + ch(t), 0); for (const t of cands){ r -= ch(t); if (r < 0) return t; } return cands.at(-1); };
    const ordre = [], loto = [];
    for (const choix of [1, 2]){
      const restants = hors.filter(t => !ordre.includes(t));
      if (!restants.length) break;
      const g = tirer(restants), rang = hors.indexOf(g) + 1;
      const t = rang - choix <= 10 ? g : restants[0];
      ordre.push(t); loto.push({ choix, gagnant: g, rang, t });
    }
    for (const t of hors) if (!ordre.includes(t)) ordre.push(t);
    const perd = (x) => x.w === x.a ? x.b : x.a;
    const elim = [...B.W[0], ...B.E[0], ...B.W[1], ...B.E[1]].map(perd);
    const divW = new Set(["W", "E"].flatMap(c => { const q = qualif(c); return q.divs.map(d => q.tops[d][0]); }));
    ordre.push(...pire(elim.filter(t => !divW.has(t))), ...pire(elim.filter(t => divW.has(t))), ...pire([B.W[2][0], B.E[2][0]].map(perd)), perd(B.F), B.F.w);
    return { ordre, loto, rangs: Object.fromEntries(hors.map((t, i) => [t, i + 1])) };
  };
  // Après la Coupe : le champion, le résumé en texte, le repêchage et les 4 images à partager
  const finSeries = (B) => {
    const champ = B.F.w, fin_ = B.F.w === B.F.a ? B.F.b : B.F.a;
    const nomR = [L("1re ronde", "Round 1"), L("2e ronde", "Round 2"), L("Finale d'association", "Conference final")];
    const res = (x) => { const n = x.jeux.filter(t => t === x.w).length, l = x.jeux.length - n; return `${x.w} ${L("bat", "beats")} ${x.w === x.a ? x.b : x.a} ${n}-${l}`; };
    const txt = ["W", "E"].flatMap(c => B[c].map((r, k) => `<b>${c === "E" ? L("Est", "East") : L("Ouest", "West")}, ${nomR[k]}</b> : ${r.map(res).join(" · ")}`))
      .concat([`<b>${L("Finale de la Coupe Stanley", "Stanley Cup Final")}</b> : ${res(B.F)}`]);
    const R = repechage(B);
    simImages(B, E, tri, R);
    $("#sv-po").innerHTML = `<div class="sv-champ" style="${eqV(champ)}">${L("Champion", "Champion")} : ${NOMS_EQ?.[champ] || champ}</div>
      ${ptHaut("simTout", "Partager ma saison (4 images + le lien)", "Share my season (4 images + the link)")}
      <div id="sv-dr"></div>
      <details class="sv-po"><summary>${L("Tous les résultats des séries", "Every playoff result")}</summary>${txt.join("<br>")}</details>
      <p class="aide">${L(`Finaliste : ${NOMS_EQ?.[fin_] || fin_}. Une seule saison possible parmi des milliers : pour les vraies chances de chaque équipe, regarde l'onglet Trophées (Coupe Stanley). Touche le bouton pour rejouer.`,
                         `Runner-up: ${NOMS_EQ?.[fin_] || fin_}. Just one possible season out of thousands: for each team's real chances, see the Trophies tab (Stanley Cup). Tap the button to replay.`)}</p>`;
    chargerDraft().then(DR => { SV_DR = DR; svDraft(R, DR); if (SV_FIN) SV_FIN.R = R; ptPrep("simTout"); });
  };
  let i = 0;
  const pas = () => {
    const n = vite ? jours.length : Math.max(1, Math.round(jours.length / 70));   // ~70 images, environ 7 secondes
    for (let k = 0; k < n && i < jours.length; k++, i++){
      for (const [h, a] of jours[i][1]){
        const gH = rand() < pV(h, a), [g, p] = gH ? [h, a] : [a, h];
        E[g].pts += 2; E[h].pj++; E[a].pj++; E[g].v++;
        E[g].ws++; E[g].ls = 0; E[g].mws = Math.max(E[g].mws, E[g].ws);
        E[p].ls++; E[p].ws = 0; E[p].mls = Math.max(E[p].mls, E[p].ls);
        let bg, bpp;
        if (rand() < V.p_ot){ E[p].pts++; E[p].dp++; bpp = poisson(2.4); bg = bpp + 1; }
        else { E[g].rw++; E[p].d++; bpp = poisson(2.1); bg = bpp + ecart(); }
        E[g].bp += bg; E[g].bc += bpp; E[p].bp += bpp; E[p].bc += bg;
      }
      SV_H.x.push(i + 1);                                       // un point par jour dans le graphique
      for (const t in SV_H.pts) SV_H.pts[t].push(E[t].pts);
    }
    dessiner(jours[Math.min(i, jours.length) - 1]?.[0]);
    svGraph();
    if (i < jours.length) SV_T = setTimeout(pas, 100); else series();
  };
  pas();
}
document.addEventListener("click", (e) => { if (e.target.closest?.("#sv-go")){ $("#sv-go").textContent = L("Rejouer une autre saison", "Play another season"); simSaison(false); } });
// Les cartes qu'on glisse en haut des trophées, comme les In House Stats (Mitch, 10 déc. 2026 : « les probs de
// trophées, qu'on puisse scroller le truc comme dans In House ») : une carte par trophée avec son n° 1 de ce matin ;
// toucher une carte = toucher sa pastille du filtre (même chemin, même adresse). Les classes .ih-* viennent de nav.js :
// le même look que les cartes In House, au pixel près.
function trCartes(v){
  const el = $("#tr-cartes");
  if (!el) return;
  const nomC = (n) => String(n || "").replace(/<[^>]+>/g, "").split(" ").slice(-1)[0];
  const T = D.trophees?.trophees || {}, E = D.coupe?.equipes || [], TE = D.coupe?.trophees_equipe || {};
  const chef = (k) => {
    if (k === "coupe"){ const x = E.slice().sort((a, b) => (b.p_coupe || 0) - (a.p_coupe || 0))[0]; return x ? [nomEq(x.t), pcTxt(x.p_coupe)] : null; }
    if (k === "classement"){ const x = E.slice().sort((a, b) => (b.pts || 0) - (a.pts || 0) || (a.pj || 0) - (b.pj || 0))[0]; return x ? [nomEq(x.t), `${x.pts} pts`] : null; }
    if (TROPH_EQ[k]){ const x = (TE[k] || [])[0]; return x ? [k === "smythe" || k === "adams" ? nomC(trophEqNom(k, x)) : nomEq(x.t), pcTxt(x.p)] : null; }
    const x = T[k]?.dispo && T[k].top?.[0]; return x ? [nomC(x.nom), pcTxt(x.p)] : null;
  };
  const eqK = new Set(["coupe", "classement", "presidents", "jennings", "adams"]);
  el.innerHTML = `<div class="ih-r">` + [...document.querySelectorAll("#f-troph .chip[data-v]")].map(b => {
    const k = b.dataset.v, c = chef(k), g = eqK.has(k) ? 0 : 1;
    return `<a class="ih-k g${g}" href="#${k}" data-trk="${k}"${k === v ? ' aria-current="page"' : ""}><small>${g ? L("Joueurs", "Players") : L("Équipes", "Teams")}</small>`
      + `<span class="ih-n"><i>${TROPH_ICO[k] || TROPH_IMG.has(k) ? trophEmb(k, 22) : ""}</i><b>${b.textContent.trim()}</b></span>`
      + `<span class="ih-l">${c ? `1. <b>${c[0]}</b> ${c[1]}` : "&nbsp;"}</span></a>`; }).join("") + "</div>";
  const cc = el.querySelector("[aria-current]"), rr = el.querySelector(".ih-r");
  if (cc && rr) requestAnimationFrame(() => { if (cc.offsetLeft < rr.scrollLeft || cc.offsetLeft + cc.offsetWidth > rr.scrollLeft + rr.clientWidth) rr.scrollLeft = Math.max(0, cc.offsetLeft - 14); });
}
document.addEventListener("click", (e) => { const a = e.target.closest?.("[data-trk]"); if (!a) return; e.preventDefault();
  document.querySelector(`#f-troph .chip[data-v="${a.dataset.trk}"]`)?.click(); });
function trophees(){
  const v = S.troph || "coupe";
  trCartes(v);
  // La pastille allumée suit toujours ce qui est affiché (une adresse ou un lien qui change S.troph sans cliquer)
  document.querySelectorAll("#f-troph .chip[data-v]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.v === v)));
  if (S.sai && !CUP0 && SAI?.saisons?.[S.sai]){ cupSai(); return; }
  if (!S.sai && CUP0) cupReset();
  $("#f-conf").hidden = v !== "coupe" && v !== "classement";
  if (CUP0){
    // Une saison passée : seulement ce qui a été refait (pas de trophées d'équipe ni de PB SIM pour le passé)
    const dispo = v === "coupe" || v === "classement" ? !!D.coupe?.equipes?.length
      : !TROPH_EQ[v] && !!D.trophees?.trophees?.[v]?.dispo;
    if (!dispo){
      $("#coupe").innerHTML = `<div class="card"><div class="vide">${L(`Pas refait pour ${nomSai(S.sai)} : seulement la Coupe, le classement et les trophées de joueurs. Reviens à « En cours ».`,
        `Not rebuilt for ${nomSai(S.sai)}: only the Cup, the standings and the player awards. Go back to "Current".`)}</div>${saiBoutons("cup")}</div>`;
      return;
    }
  }
  v === "coupe" ? coupeHTML() : v === "classement" ? classementHTML() : TROPH_EQ[v] ? trophEqHTML(v) : trophHTML(v);
  if (CUP0){
    const x = saiX();
    const reel = v === "coupe" || v === "classement" ? (D.coupe?.reel?.champion ? L(`Ce qui est vraiment arrivé : ${ville(D.coupe.reel.champion)} a gagné la Coupe.`, `What really happened: ${ville(D.coupe.reel.champion)} won the Cup.`) : "")
      : (D.trophees?.trophees?.[v]?.reel ? L(`Ce qui est vraiment arrivé : ${D.trophees.trophees[v].reel} l'a gagné.`, `What really happened: ${D.trophees.trophees[v].reel} won it.`) : "");
    $("#coupe").insertAdjacentHTML("afterbegin", `<div class="sai-band">${saiTexte(x)}${reel ? `<br><b>${reel}</b>` : ""}${saiBoutons("cup")}</div>`);
  }
}

// ---- PB Correlation Trend (Mitch, 12 nov. 2026, maquette approuvée) -------------------------------------------
// Deux stats (X et Y, toutes celles qu'on a par joueur), une saison, un groupe de joueurs (30 au plus) : un point par
// joueur aux couleurs de son équipe, son nom à côté (s'il y a de la place ; sinon on touche le point), la ligne de
// tendance (moindres carrés) et r (la corrélation de Pearson) avec une phrase pour la lire.
// Les données : les fichiers déjà publiés pour chaque section (salaires, physique, projections, duos, gcr, whatif) ;
// une saison passée : ceux de la machine à remonter le temps, la saison complète quand elle est prête (src/machine.py).
const COR = { cache: {}, x: "pts", y: "pbir", sai: "", groupe: "topy", eq: "", ajout: [], retire: [], choisi: null };
const COR_MAX = 30, COR_MIN_PJ = 10;
// [clé, nom FR, nom EN, famille, valeur(joueur fusionné), format]
const fM = (v, dec = 1) => EN ? `$${(v / 1e6).toFixed(dec)}M` : `${(v / 1e6).toFixed(dec).replace(".", ",")} M$`;
const COR_STATS = [
  ["pj", "Matchs joués", "Games played", "base", (j) => j.sal?.pj ?? j.phy?.pj ?? j.prj?.pj],
  ["b", "Buts", "Goals", "base", (j) => j.sal?.b ?? j.prj?.c?.b],
  ["a", "Passes", "Assists", "base", (j) => j.sal?.a ?? j.prj?.c?.a],
  ["pts", "Points", "Points", "base", (j) => j.sal && j.sal.t === "j" ? j.sal.b + j.sal.a : j.prj?.c?.pts],
  ["ppm", "Points par match", "Points per game", "base", (j) => { const p = j.sal?.t === "j" ? j.sal.b + j.sal.a : j.prj?.c?.pts, n = j.sal?.pj ?? j.prj?.pj; return p != null && n ? +(p / n).toFixed(2) : null; }],
  ["pim", "Minutes de pénalité", "Penalty minutes", "base", (j) => j.prj?.c?.pim],
  ["toi", "Temps de glace / match", "Ice time / game", "base", (j) => j.sal?.toi ?? j.phy?.toi ?? j.prj?.toi],
  ["xgf", "PBxG pour (sur la glace)", "PBxG for (on ice)", "base", (j) => j.sal?.xg?.[0]],
  ["xga", "PBxG contre (sur la glace)", "PBxG against (on ice)", "base", (j) => j.sal?.xg?.[1]],
  ["mj", "Mises au jeu gagnées", "Faceoffs won", "base", (j) => j.sal?.dz?.[0]],
  ["bl", "Tirs bloqués", "Blocked shots", "physique", (j) => j.sal?.dz?.[5]],
  ["fr", "Mises en échec", "Hits", "physique", (j) => j.phy?.fr ?? j.sal?.dz?.[6]],
  ["fr60", "Mises en échec / 60 min", "Hits / 60", "physique", (j) => j.phy?.fr60],
  ["comb", "Combats", "Fights", "physique", (j) => j.phy?.comb],
  ["pen", "Pénalités qui font mal", "Painful penalties", "physique", (j) => j.phy?.pen],
  ["poids", "Poids (lb)", "Weight (lb)", "physique", (j) => j.phy?.poids],
  ["pbir", "PB Intimidation %", "PB Intimidation %", "pb", (j) => j.phy?.pc ?? (j.phy?.pct != null ? Math.round(j.phy.pct * 100) : null)],
  ["pbmv", "PB Market Value", "PB Market Value", "pb", (j) => j.sal?.s, fM],
  ["pbsp", "PB Season Projections (pts)", "PB Season Projections (pts)", "pb", (j) => j.prj?.proj?.pts],
  ["pbspb", "PB Season Projections (buts)", "PB Season Projections (goals)", "pb", (j) => j.prj?.proj?.b],
  ["rythme", "Rythme actuel (pts sur 82)", "Current pace (pts over 82)", "pb", (j) => j.prj?.rythme?.pts != null ? Math.round(j.prj.rythme.pts) : null],
  ["pbcs", "PB Chemistry % (son meilleur duo)", "PB Chemistry % (his best duo)", "pb", (j) => j.chem],
  ["pbgc", "PB Goalie Confidence %", "PB Goalie Confidence %", "pb", (j) => j.gcr?.pc ?? j.gcr?.gcr],
  ["pbhi", "PB Heat % (forme récente)", "PB Heat % (recent form)", "pb", (j) => j.pbhi ?? null],
  ["sv", "% d'arrêts (gardiens)", "Save % (goalies)", "base", (j) => j.sal?.t === "g" && j.sal.sv != null ? +(j.sal.sv * 100).toFixed(1) : null],
  ["pbera", "P.B Stats DB : points en carrière (ajustés)", "P.B Stats DB: career points (adjusted)", "pb", (j) => j.wi?.w?.[3] != null ? Math.round(j.wi.w[3]) : null],
  ["vrai", "Vrai contrat", "Real contract", "contrat", (j) => j.sal?.vrai, fM],
  ["rend", "Rendement (PBMV / contrat)", "Return (PBMV / contract)", "contrat", (j) => j.sal?.rend != null ? +j.sal.rend.toFixed(2) : null],
];
const COR_FAM = [["base", "Stats de base", "Basic stats"], ["physique", "Physique", "Physical"], ["pb", "Nos stats PB", "Our PB stats"], ["contrat", "Contrats", "Contracts"]];
// Toutes les stats qu'on a (Mitch, 20 nov. 2026 : « mets toutes les stats qu'on a dans PB Correlation ») : en plus de
// celles d'en haut, tout le catalogue de PB Stats (docs/pbstats/x/cat.json : chaque stat de la LNH récoltée par
// src/pbstats_plus.py, joueurs et gardiens, la saison choisie), l'âge, la taille et PB Power ranking. Ajoutées une
// fois, au 1er chargement du catalogue. Les % s'affichent sur 100, les temps de glace en minutes.
const COR_XFAM = { pun: ["Punitions", "Penalties"], an: ["Avantage numérique", "Power play"], dn: ["Désavantage numérique", "Shorthanded"],
  fe: ["Forces égales", "Even strength"], clutch: ["Moments clés", "Clutch"], tirs: ["Tirs", "Shooting"], phys: ["Physique", "Physical"],
  mj: ["Mises au jeu", "Faceoffs"], tg: ["Temps de glace", "Ice time"], tdb: ["Tirs de barrage", "Shootouts"], glace: ["Sur la glace", "On ice"],
  poss: ["Possession", "Possession"], base: ["Stats de base", "Basic stats"] };
// Celles du catalogue qui sont déjà en haut (même chose, autre source) : pas deux fois dans la liste
const COR_XDEJA = { j: ["pj", "b", "a", "p", "ppm", "pun", "mee", "tb", "mjg", "tg"], g: ["sv"] };
let COR_XOK = false;
function corAjouterCatalogue(cat){
  if (COR_XOK || !cat) return;
  COR_XOK = true;
  const pc = (v) => (EN ? "" : "") + String(v).replace(".", EN ? "." : ",") + (EN ? "%" : " %");
  const val = (c) => (x) => { const v = x?.[c.k]; if (v == null || Number.isNaN(v)) return null;
    return c.f === "p" || c.f === "p3" ? +(v * 100).toFixed(1) : c.f === "t" ? +(v / 60).toFixed(2) : c.f === "d" ? +v.toFixed(2) : Math.round(v * 10) / 10; };
  const fmt = (c) => c.f === "p" || c.f === "p3" ? (v) => pc(+(+v).toFixed(1)) : c.f === "t" ? (v) => `${String(+(+v).toFixed(1)).replace(".", EN ? "." : ",")} min` : null;
  for (const c of cat.j || []){
    if (COR_XDEJA.j.includes(c.k)) continue;
    const fam = c.grp === "phys" ? "physique" : c.grp === "base" ? "base" : "x_" + c.grp, f = val(c);
    if (!COR_FAM.some(x => x[0] === fam)) COR_FAM.push([fam, ...(COR_XFAM[c.grp] || [c.grp, c.grp])]);
    COR_STATS.push(["x:" + c.k, c.fr, c.en, fam, (j) => f(j.x), fmt(c)]);
  }
  if (!COR_FAM.some(x => x[0] === "gardiens")) COR_FAM.push(["gardiens", "Gardiens", "Goalies"]);
  for (const c of cat.g || []){
    if (COR_XDEJA.g.includes(c.k)) continue;
    const f = val(c);
    COR_STATS.push(["g:" + c.k, c.fr + (c.k === "pj" || / \(gardien\)$/.test(c.fr) ? "" : " (gardiens)"), c.en + (c.k === "pj" || / \(goalie\)$/.test(c.en) ? "" : " (goalies)"),
      "gardiens", (j) => f(j.xg), fmt(c)]);
  }
  COR_FAM.push(["profil", "Profil", "Profile"]);
  COR_STATS.push(["age", "Âge", "Age", "profil", (j) => j.age ?? null],
                 ["taille", "Taille (pouces)", "Height (inches)", "profil", (j) => j.bio?.[0] ?? null],
                 ["pbpr", "PB Dominance Rating (joueurs, PB %)", "PB Dominance Rating (players, PB %)", "pb", (j) => j.pwr?.pc ?? null]);
}
const corStat = (k) => COR_STATS.find(s => s[0] === k) || COR_STATS[0];
const corMin = (t) => /^(PB|PBxG|%)/.test(t) ? t : t.charAt(0).toLowerCase() + t.slice(1);       // « plus de points », mais « plus de PB Market Value »
const corFmt = (k, v) => v == null ? "–" : (corStat(k)[5] ? corStat(k)[5](v) : (Math.abs(v) >= 1000 ? Math.round(v).toLocaleString(LANG) : String(v).replace(".", EN ? "." : ",")) + (["pbir", "pbcs", "pbgc"].includes(k) ? (EN ? "%" : " %") : ""));

async function corDonnees(sai){
  if (COR.cache[sai]) return COR.cache[sai];
  await saiAttendre();
  const x = sai && SAI?.saisons?.[sai], comp = x?.complete?.ok?.length;
  const ok = sai ? (comp ? x.complete.ok : x?.ok || []) : null;
  const url = (f) => !sai ? f : new URL(EN ? "./" : "../", document.baseURI).href + `saisons/${sai}/` + (comp ? "complete/" : "") + f;
  const get = (f) => (!sai || ok.includes(f)) ? fetch(url(f) + "?v=" + (D?.date || "")).then(r => r.ok ? r.json() : null).catch(() => null) : Promise.resolve(null);
  const [sal, phy, prj, duo, gcr, wi] = await Promise.all(["salaires.json", "physique.json", "projections.json", "duos.json", "gcr.json", sai ? "-" : "whatif.json"].map(f => f === "-" ? null : get(f)));
  // Le catalogue de PB Stats (toutes les stats de la LNH de la saison), l'âge, la taille, PB Power ranking
  const sx = sai || saisonCour();
  const [cat, X, , pwr] = await Promise.all([pbxCat(), pbxSaison(sx), FEN_CH.nais().catch(() => null), sai ? null : chargerPwr()]);
  if (!BIOS) await biosCharger().catch(() => null);
  corAjouterCatalogue(cat);
  const J = {};
  const ajt = (id, k, v) => { if (!id) return; id = String(id); (J[id] = J[id] || { id })[k] = v; };
  for (const v of Object.values(sal?.joueurs || {})) ajt(v.id, "sal", v);
  for (const v of Object.values(phy?.joueurs || {})) ajt(v.id, "phy", v);
  const pj_ = prj?.joueurs || {}; for (const v of (Array.isArray(pj_) ? pj_ : Object.values(pj_))) ajt(v.id, "prj", v);
  for (const g of gcr?.gardiens || []) ajt(g.id, "gcr", g);
  for (const d of duo?.duos || []) for (const p of d.j || []){ const v = d.pc ?? d.ch; if (v == null) continue; const id = String(p[0]); if (J[id] && (J[id].chem == null || v > J[id].chem)) J[id].chem = v; }
  if (wi?.j) for (const id of Object.keys(J)) if (wi.j[id]) J[id].wi = wi.j[id];
  // Les stats de la LNH de la saison (un joueur échangé : ses lignes de chaque équipe additionnées)
  if (cat && X) for (const t of ["j", "g"]){
    const B = X[t]; if (!B?.c) continue;
    const catL = cat[t] || [], catK = Object.fromEntries(catL.map(c => [c.k, c])), acc = {};
    for (const row of B.r || []){
      const id = String(row[0]), o = pbxLigne(B.c, row, "r", t, catK);
      const a = acc[id] || (acc[id] = { _row: row });
      pbxAjouter(a, o, catL, 1);
    }
    for (const [id, a] of Object.entries(acc)){
      pbxFinir(a, catL, t, "r");
      const r = a._row;
      if (!J[id]) J[id] = { id, x_n: r[1], x_eq: r[3], x_pos: r[2] };
      J[id][t === "j" ? "x" : "xg"] = a;
      J[id].x_pj = a._pjr;
    }
  }
  // L'âge au 1er février de la saison (comme PB Stats), la taille, PB Power ranking (saison en cours seulement)
  const an = +String(sx).slice(0, 4) + 1;
  for (const [id, j] of Object.entries(J)){
    const nd = PBS.nais?.j?.[id] || PBS.nais?.g?.[id];
    if (nd){ const [y, m, d] = nd.split("-").map(Number); j.age = +((an - y) + (2 - m) / 12 + (1 - d) / 365).toFixed(1); }
    if (BIOS?.[id]) j.bio = BIOS[id];
  }
  if (pwr) for (const x of [...(pwr.joueurs || []), ...(pwr.gardiens || [])]) if (J[String(x.id)]) J[String(x.id)].pwr = x;
  // PBHI, la forme récente (saison en cours seulement : forme.json n'est pas archivé)
  if (!sai){ await chargerForme(); for (const [id, f] of Object.entries(FORME?.joueurs || {})) if (J[id]) J[id].pbhi = f.pc ?? null; }
  for (const j of Object.values(J)){ const s = j.sal || j.phy || j.prj || j.gcr || {}; j.n = s.n ?? j.x_n; j.eq = s.eq ?? j.x_eq; j.no = s.no; j.pos = s.pos ?? j.x_pos; j.pj = j.sal?.pj ?? j.phy?.pj ?? j.prj?.pj ?? j.gcr?.pj ?? j.x_pj ?? 0; }
  return (COR.cache[sai] = { J: Object.values(J).filter(j => j.n), comp, x });
}
function corSelect(id, val){
  return `<label class="cor-sel"><small>${id === "x" ? L("AXE X", "X AXIS") : L("AXE Y", "Y AXIS")}</small><select data-cor="${id}">`
    + COR_FAM.map(([f, fr, en]) => `<optgroup label="${L(fr, en)}">` + COR_STATS.filter(s => s[3] === f).map(s => `<option value="${s[0]}"${s[0] === val ? " selected" : ""}>${L(s[1], s[2])}</option>`).join("") + "</optgroup>").join("")
    + `</select></label>`;
}
// Le groupe de joueurs : un top 30 (X ou Y), mon équipe, une équipe ; plus ceux ajoutés à la main, moins ceux retirés
function corGroupe(Jx){
  const vx = corStat(COR.x)[4], vy = corStat(COR.y)[4];
  const avec = Jx.filter(j => vx(j) != null && vy(j) != null);
  let base = [];
  const club = (() => { try { const c = localStorage.getItem("pp_club"); return c && c !== "-" ? c : ""; } catch (e) { return ""; } })();
  if (COR.groupe === "topx" || COR.groupe === "topy"){
    const v = COR.groupe === "topx" ? vx : vy;
    base = avec.filter(j => j.pj >= COR_MIN_PJ || j.gcr).sort((a, b) => v(b) - v(a)).slice(0, COR_MAX);
  } else if (COR.groupe === "club" || COR.groupe === "eq"){
    const eq = COR.groupe === "club" ? club : COR.eq;
    base = avec.filter(j => j.eq === eq).sort((a, b) => vy(b) - vy(a)).slice(0, COR_MAX);
  }
  const ids = new Set(base.map(j => j.id).filter(id => !COR.retire.includes(id)));
  for (const id of COR.ajout) if (ids.size < COR_MAX && avec.some(j => j.id === id)) ids.add(id);
  return avec.filter(j => ids.has(j.id));
}
const corNice = (mx) => { const p = Math.pow(10, Math.floor(Math.log10(mx || 1))); const r = mx / p; return (r <= 1 ? 1 : r <= 2 ? 2 : r <= 5 ? 5 : 10) * p; };
function corSVG(G){
  const vx = corStat(COR.x)[4], vy = corStat(COR.y)[4];
  const W = 380, H = 330, Lm = 46, Rm = 12, Tm = 14, Bm = 36;
  const X = G.map(vx), Y = G.map(vy);
  const ax = (A) => { let a = Math.min(...A), b = Math.max(...A); if (a === b){ a -= 1; b += 1; } const pad = (b - a) * 0.08; a = a >= 0 && a - pad < 0 ? 0 : a - pad; b += pad;
    const pas = corNice((b - a) / 4); return { a: Math.floor(a / pas) * pas, b: Math.ceil(b / pas) * pas, pas }; };
  const ex = ax(X), ey = ax(Y);
  const px = (v) => Lm + (v - ex.a) / (ex.b - ex.a) * (W - Lm - Rm), py = (v) => H - Bm - (v - ey.a) / (ey.b - ey.a) * (H - Tm - Bm);
  // Les graduations : assez de décimales pour qu'elles soient toutes différentes (500 | 1k | 1,5k ; 0,95 M$ | 1,00 M$)
  const court = (v, k, pas) => corStat(k)[5] ? corStat(k)[5](v, pas < 1e5 ? 2 : 1)
    : Math.abs(v) >= 1000 ? (v / 1000).toFixed(pas % 1000 ? 1 : 0).replace(".", EN ? "." : ",") + "k" : String(+v.toFixed(2)).replace(".", EN ? "." : ",");
  let g = "";
  for (let t = ex.a; t <= ex.b + 1e-9; t += ex.pas) g += `<line x1="${px(t)}" x2="${px(t)}" y1="${Tm}" y2="${H - Bm}"/><text x="${px(t)}" y="${H - Bm + 14}" text-anchor="middle">${court(t, COR.x, ex.pas)}</text>`;
  for (let t = ey.a; t <= ey.b + 1e-9; t += ey.pas) g += `<line x1="${Lm}" x2="${W - Rm}" y1="${py(t)}" y2="${py(t)}"/><text x="${Lm - 5}" y="${py(t) + 3.5}" text-anchor="end">${court(t, COR.y, ey.pas)}</text>`;
  // La tendance (moindres carrés) et r
  const n = G.length, mx = X.reduce((a, b) => a + b, 0) / n, my = Y.reduce((a, b) => a + b, 0) / n;
  let sxy = 0, sxx = 0, syy = 0; for (let i = 0; i < n; i++){ sxy += (X[i] - mx) * (Y[i] - my); sxx += (X[i] - mx) ** 2; syy += (Y[i] - my) ** 2; }
  const r = sxx && syy ? sxy / Math.sqrt(sxx * syy) : 0, pente = sxx ? sxy / sxx : 0, b0 = my - pente * mx;
  const clipY = (v) => Math.max(ey.a, Math.min(ey.b, v));
  const ligne = n >= 3 && sxx ? `<line class="tend" x1="${px(ex.a)}" y1="${py(clipY(b0 + pente * ex.a))}" x2="${px(ex.b)}" y2="${py(clipY(b0 + pente * ex.b))}"/>` : "";
  // Les noms : à droite du point, sinon à gauche, en haut, en bas ; s'il n'y a pas de place, pas de nom (on touche le point)
  const boites = [], noms = [], pts = [];
  const libre = (b) => b.x1 >= Lm + 2 && b.x2 <= W - 2 && b.y1 >= 0 && b.y2 <= H - Bm && !boites.some(o => b.x1 < o.x2 && b.x2 > o.x1 && b.y1 < o.y2 && b.y2 > o.y1)
    && !G.some((_, i) => { const cx = px(X[i]), cy = py(Y[i]); return cx > b.x1 - 4 && cx < b.x2 + 4 && cy > b.y1 - 4 && cy < b.y2 + 4; });
  const ordre = G.map((j, i) => i).sort((a, b) => (Y[b] - Y[a]));
  for (const i of ordre){
    const j = G[i], cx = px(X[i]), cy = py(Y[i]), nm = (j.n || "").split(" ").slice(1).join(" ") || j.n, w = nm.length * 5.4 + 4;
    for (const [x1, y1, anc] of [[cx + 7, cy - 6, "start"], [cx - 7 - w, cy - 6, "start"], [cx - w / 2, cy - 18, "start"], [cx - w / 2, cy + 7, "start"]]){
      const b = { x1, y1, x2: x1 + w, y2: y1 + 12 };
      if (libre(b)){ boites.push(b); noms.push(`<text class="nm" x="${x1 + 2}" y="${y1 + 9.5}">${nm}</text>`); break; }
    }
  }
  for (let i = 0; i < n; i++){ const j = G[i];
    pts.push(`<circle data-corj="${j.id}" cx="${px(X[i])}" cy="${py(Y[i])}" r="${COR.choisi === j.id ? 8 : 5.5}" fill="${coul(j.eq)}"${COR.choisi === j.id ? ' class="on"' : ""}/>`); }
  return { r, html: `<svg class="cor-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${L(corStat(COR.y)[1], corStat(COR.y)[2])} / ${L(corStat(COR.x)[1], corStat(COR.x)[2])}">
    <g class="ax">${g}</g>${ligne}${pts.join("")}${noms.join("")}
    <text class="lab" x="${(W + Lm) / 2}" y="${H - 4}" text-anchor="middle">${L(corStat(COR.x)[1], corStat(COR.x)[2]).toUpperCase()}</text>
    <text class="lab" transform="translate(11 ${(H - Bm + Tm) / 2}) rotate(-90)" text-anchor="middle">${L(corStat(COR.y)[1], corStat(COR.y)[2]).toUpperCase()}</text></svg>` };
}
// PB Stretch Report dans Tools (Mitch, 5 déc. 2026 : « le PB Stretch Report devrait maintenant être dans Tools ») :
// la page de l'onglet, et les boutons qui ouvrent le rapport (ton équipe, une autre, la ligue, des joueurs)
function seqOnglet(){
  const el = $("#seqo"); if (!el) return;
  const club = favLireApp() || "MTL";
  el.innerHTML = `<div class="cp-tete">${titrePB("PB Stretch Report", L("N'importe quelle séquence de matchs, racontée", "Any stretch of games, told as a story"))}<p>${L(
    "Choisis des matchs (les derniers, des dates, ou touche-les un par un sur le ruban) et le rapport raconte la séquence : la fiche, le jeu match par match, qui produit, qui est froid, le temps de glace, les gardiens, les échanges et les nouvelles entre les matchs. Compare deux équipes, ou des joueurs échangés. Partage-le en images.",
    "Pick games (the latest ones, dates, or tap them one by one on the ribbon) and the report tells the stretch: the record, play game by game, who produces, who's cold, ice time, the goalies, trades and news between games. Compare two teams, or traded players. Share it as images.")}</p></div>
    <div class="cl-entree"><button type="button" class="cl-btn" data-seqo="eq" data-eq="${club}">${nomEq(club)} · ${L("les 10 derniers matchs", "last 10 games")} →</button>
      <button type="button" class="cl-btn sec" data-seqo="ligue">${L("Toute la ligue, sur la même période", "The whole league, same period")}</button>
      <button type="button" class="cl-btn sec" data-seqo="j">${L("Des joueurs (ou un échange)", "Players (or a trade)")}</button></div>`;
}
document.addEventListener("click", (e) => { const b = e.target.closest?.("#seqo [data-seqo]"); if (!b) return;
  const m = b.dataset.seqo; window.clOuvrir?.("seq", m === "eq" ? { eq: b.dataset.eq } : { mode: m }); });
async function corOnglet(){
  const el = $("#cor"); if (!el) return;
  const msg_ = COR.msg; setTimeout(() => { if (COR.msg === msg_) COR.msg = ""; }, 0);    // le message ne reste qu'une fois
  if (!el.innerHTML) el.innerHTML = `<div class="card"><div class="vide">${L("Chargement…", "Loading…")}</div></div>`;
  await saiAttendre();
  const sais = Object.entries(SAI?.saisons || {}).filter(([, x]) => (x.complete?.ok?.length ? x.complete.ok : x.ok || []).length).sort((a, b) => b[0].localeCompare(a[0]));
  const Dn = await corDonnees(COR.sai);
  const G = corGroupe(Dn.J);
  const club = (() => { try { const c = localStorage.getItem("pp_club"); return c && c !== "-" ? c : ""; } catch (e) { return ""; } })();
  const eqs = [...new Set(Dn.J.map(j => j.eq).filter(Boolean))].sort();
  const vx = corStat(COR.x)[4], vy = corStat(COR.y)[4];
  const tous = Dn.J.filter(j => vx(j) != null && vy(j) != null).sort((a, b) => (a.n || "").localeCompare(b.n || ""));
  const tete = `<div class="cp-tete">${titrePB("PB Correlation Trend", L("Deux stats, une saison, tes joueurs", "Two stats, one season, your players"))}<p>${L(
    "Choisis une stat pour chaque axe et un groupe de joueurs (30 au plus) : chaque point est un joueur aux couleurs de son équipe, la ligne pointillée est la tendance. r va de −1 à +1 : près de 0, pas de lien ; près de ±1, un lien fort. Touche un point pour ses chiffres.",
    "Pick a stat for each axis and a group of players (30 max): every dot is a player in his team's colors, the dashed line is the trend. r goes from −1 to +1: near 0, no link; near ±1, a strong link. Tap a dot for his numbers.")}</p></div>`;
  const ctrl = `<div class="cor-axes">${corSelect("x", COR.x)}<span class="cor-vs">VS</span>${corSelect("y", COR.y)}</div>
    <div class="row cor-r"><span class="lbl">${L("Saison", "Season")}</span><button class="chip" data-corsai="" aria-pressed="${!COR.sai}">${L("En cours", "Current")}</button>`
    + sais.map(([s, x]) => `<button class="chip" data-corsai="${s}" aria-pressed="${COR.sai === s}">${nomSai(s)}${x.complete?.ok?.length ? "" : ` <small>${L("au", "on")} ${dateSai(x.jour)}</small>`}</button>`).join("") + `</div>
    <div class="row cor-r"><span class="lbl">${L("Joueurs", "Players")}</span>`
    + [["topy", L("Top 30 · Y", "Top 30 · Y")], ["topx", L("Top 30 · X", "Top 30 · X")]].concat(club ? [["club", L("Mon équipe", "My team")]] : [])
        .map(([k, n]) => `<button class="chip" data-corg="${k}" aria-pressed="${COR.groupe === k}">${n}</button>`).join("")
    + `</div><div class="row cor-r"><span class="lbl">${L("Équipe", "Team")}</span><select class="cor-eq" data-coreq aria-label="${L("Une équipe", "A team")}"><option value="">${L("Équipe…", "Team…")}</option>${eqs.map(t => `<option value="${t}"${COR.groupe === "eq" && COR.eq === t ? " selected" : ""}>${t}</option>`).join("")}</select></div>
    <div class="cor-ajout"><input list="cor-liste" data-corq placeholder="${L("Ajouter un joueur…", "Add a player…")}" autocomplete="off"><datalist id="cor-liste">${tous.map(j => `<option value="${j.n} (${j.eq})">`).join("")}</datalist>
      <button class="chip" data-corvide>${L("Vider", "Clear")}</button></div>
    <div class="cor-pjs">${G.map(j => `<span class="cor-pj"><i style="background:${coul(j.eq)}"></i>${(j.n || "").split(" ").slice(1).join(" ") || j.n}<button data-corx="${j.id}" aria-label="${L("Retirer", "Remove")}">×</button></span>`).join("")}</div>
    ${COR.msg ? `<p class="cor-msg">${COR.msg}</p>` : ""}<p class="cor-n"><b>${G.length}</b> / ${COR_MAX} ${L("joueurs", "players")}${COR.groupe.startsWith("top") ? ` · ${L(`min. ${COR_MIN_PJ} matchs`, `min. ${COR_MIN_PJ} games`)}` : ""}${COR.sai ? ` · ${Dn.comp ? L("saison complète", "full season") : L(`au ${dateSai(Dn.x?.jour)}`, `on ${dateSai(Dn.x?.jour)}`)}` : ""}</p>`;
  if (G.length < 2){
    el.innerHTML = tete + ctrl + `<div class="card"><div class="vide">${L("Pas assez de joueurs avec ces deux stats pour cette saison. Change un axe ou le groupe.", "Not enough players with both stats for this season. Change an axis or the group.")}</div></div>`;
    return;
  }
  const { r, html: svg } = corSVG(G);
  const fort = Math.abs(r) < 0.1 ? L("Pas de lien", "No link") : Math.abs(r) < 0.3 ? L("Lien faible", "Weak link") : Math.abs(r) < 0.6 ? L("Lien moyen", "Moderate link") : L("Lien fort", "Strong link");
  const sens = Math.abs(r) < 0.1 ? "" : (r > 0 ? L(` : chez ces ${G.length}, plus de ${corMin(corStat(COR.x)[1])} va avec plus de ${corStat(COR.y)[1]}.`, `: among these ${G.length}, more ${corMin(corStat(COR.x)[2])} goes with more ${corStat(COR.y)[2]}.`)
    : L(` : chez ces ${G.length}, plus de ${corMin(corStat(COR.x)[1])} va avec moins de ${corStat(COR.y)[1]}.`, `: among these ${G.length}, more ${corMin(corStat(COR.x)[2])} goes with less ${corStat(COR.y)[2]}.`));
  const ch = G.find(j => j.id === COR.choisi);
  const info = ch ? `<p class="cor-info"><i style="background:${coul(ch.eq)}"></i><b>${ch.n}</b> ${ch.eq} · ${L(corStat(COR.x)[1], corStat(COR.x)[2])}${L(" :", ":")} <b>${corFmt(COR.x, vx(ch))}</b> · ${L(corStat(COR.y)[1], corStat(COR.y)[2])}${L(" :", ":")} <b>${corFmt(COR.y, vy(ch))}</b></p>`
    : `<p class="cor-info vide-i">${L("Touche un point pour voir le joueur.", "Tap a dot to see the player.")}</p>`;
  el.innerHTML = tete + ctrl + `<div class="card cor-carte">${svg}${info}</div><div class="cor-rr"><b>r = ${(r >= 0 ? "+" : "−") + Math.abs(r).toFixed(2).replace(".", EN ? "." : ",")}</b><span>${fort}${sens}</span></div>`;
}
document.addEventListener("change", (e) => {
  const s = e.target.closest?.("[data-cor]"); if (s){ COR[s.dataset.cor] = s.value; COR.choisi = null; corOnglet(); return; }
  const q = e.target.closest?.("[data-coreq]"); if (q){ if (q.value){ COR.groupe = "eq"; COR.eq = q.value; } COR.ajout = []; COR.retire = []; COR.choisi = null; corOnglet(); return; }
  const a = e.target.closest?.("[data-corq]"); if (a){
    const D_ = COR.cache[COR.sai]; const m = D_?.J.find(j => `${j.n} (${j.eq})` === a.value || nrm(j.n) === nrm(a.value));
    if (m){
      const deja = corGroupe(D_.J);
      if (!deja.some(j => j.id === m.id) && deja.length >= COR_MAX){ COR.msg = L(`Le groupe est plein (${COR_MAX}) : retire un joueur avec le × avant d'en ajouter un.`, `The group is full (${COR_MAX}): remove a player with the × before adding one.`); corOnglet(); return; }
      COR.retire = COR.retire.filter(x => x !== m.id); if (!COR.ajout.includes(m.id)) COR.ajout.push(m.id); COR.choisi = m.id; corOnglet();
    }
  }
});
document.addEventListener("click", (e) => {
  const t = e.target.closest?.("[data-corsai],[data-corg],[data-corx],[data-corvide],[data-corj]"); if (!t || !t.closest("#p-cor")) return;
  if (t.dataset.corsai !== undefined){ COR.sai = t.dataset.corsai; COR.ajout = []; COR.retire = []; COR.choisi = null; }
  else if (t.dataset.corg){ COR.groupe = t.dataset.corg; COR.ajout = []; COR.retire = []; COR.choisi = null; }
  else if (t.dataset.corx){ const id = t.dataset.corx; COR.ajout = COR.ajout.filter(x => x !== id); COR.retire.push(id); if (COR.choisi === id) COR.choisi = null; }
  else if (t.dataset.corvide !== undefined){ COR.groupe = "aucun"; COR.ajout = []; COR.retire = []; COR.choisi = null; }
  else if (t.dataset.corj){ COR.choisi = COR.choisi === t.dataset.corj ? null : t.dataset.corj; }
  corOnglet();
});

function tout(){ slate(); liste(); matchs(); suivi(); labo(); trophees(); bets(); }

function brancher(){
  dessinerSeuils();
  chips("#f-marche", "famille", () => { dessinerSeuils(); liste(); });
  $("#f-seuil").addEventListener("click", (ev) => {
    const b = ev.target.closest("button[data-v]"); if (!b) return;
    CHOIX[S.famille] = b.dataset.v; dessinerSeuils(); liste();
  });
  chips("#f-pos", "pos", liste);
  chips("#f-tri", "tri", liste);
  chips(".f-ver", "ver", tout);
  chips("#f-smarche", "smarche", suivi);
  chips("#f-conf", "conf", coupeHTML);
  chips("#f-troph", "troph", trophees);
  $("#coupe").addEventListener("click", (e) => {
    const b = e.target.closest("[data-ctri]"); if (!b) return;
    S.ctri = b.dataset.ctri; coupeHTML();
  });
  $("#f-match").addEventListener("change", (e) => { S.match = e.target.value; liste(); slate(); });
  $("#slate").addEventListener("click", (e) => {
    // Un match de la bande des pointages ouvre la même fenêtre que les matchs de Gameday Probs (Mitch, 27 nov.
    // 2026) : probs, alignements, box score en direct. Avant : ça filtrait la liste des joueurs sur ce match.
    const b = e.target.closest(".sb"); if (!b) return;
    ouvrirMatch(b.dataset.gid);
  });
  // Recalcul à la sortie du champ (pas à chaque touche) pour ne pas
  // réordonner la liste pendant que tu tapes.
  document.addEventListener("change", (e) => {
    if (!e.target.dataset?.k) return;
    store.set(e.target.dataset.k, e.target.value.trim());
    liste(); matchs();
  });
  document.querySelectorAll("nav.tabs button").forEach(b => b.addEventListener("click", () => {
    document.querySelectorAll("nav.tabs button").forEach(x => x.setAttribute("aria-selected", x === b));
    for (const id of ["joueurs", "matchs", "suivi", "sim", "coupe", "whatif", "salaires", "enf", "prj", "duo", "gcr", "arb", "coach", "pwr", "cor", "seq", "forme", "dev", "dna", "hof", "rum", "wire", "trx", "cls", "fa", "palm", "gmd", "bets"]) { const p_ = $("#p-" + id); if (p_) p_.hidden = b.id !== "t-" + id; }
    if (b.id === "t-whatif") whatif();
    if (b.id === "t-salaires") salaires();
    if (b.id === "t-enf") enforcers();
    if (b.id === "t-prj") projections();
    if (b.id === "t-duo") duos();
    if (b.id === "t-gcr") gcrOnglet();
    if (b.id === "t-arb") arbOnglet();
    if (b.id === "t-coach") coachOnglet();
    if (b.id === "t-pwr") pwrOnglet();
    if (b.id === "t-cor") corOnglet();
    if (b.id === "t-seq") seqOnglet();
    if (b.id === "t-coupe") trophees();               // la saison choisie (ou « En cours ») suit aussi dans les courses
    if (b.id === "t-rum") rumOnglet();
    if (b.id === "t-wire") wireOnglet();
    if (b.id === "t-forme") formeOnglet();
    if (b.id === "t-dev") devOnglet();
    if (b.id === "t-dna") dnaOnglet();
    if (b.id === "t-hof") hofOnglet();
    if (b.id === "t-trx") trxOnglet();
    if (b.id === "t-cls") clsOnglet();
    if (b.id === "t-fa") faOnglet();
    if (b.id === "t-palm") palmOnglet();
    if (b.id === "t-gmd") gmdOnglet();
    if (b.id === "t-sim") simOnglet();
  }));
}

document.addEventListener("toggle", (e) => {
  const d = e.target;
  if (d.classList?.contains("aln")) d.open ? FERMES.delete(d.dataset.gid) : FERMES.add(d.dataset.gid);
}, true);

// Version publique : on retire tout ce qui n'est pas une probabilité
function nettoyerPublic(){
  if (!PUBLIC) return;
  // Les onglets Suivi et Bets disparaissent ; leurs sections restent cachées (le code s'y attend)
  // Premium : on garde le tri par valeur (vs la cote) et l'onglet Bets ; le Suivi reste caché
  if (!PREMIUM) document.querySelectorAll('#f-tri [data-v="ev"]').forEach(e => e.remove());
  for (const s of PREMIUM ? ["#t-suivi", "#p-suivi"] : ["#t-suivi", "#t-bets", "#p-suivi", "#p-bets"]) { const e = $(s); if (e){ e.hidden = true; e.dataset.cache = "1"; } }
  if (PREMIUM){
    const b = document.querySelector("header.bug .beta");
    if (b){ b.textContent = "PREMIUM"; b.title = EN ? "Premium: odds and value" : "Version premium : cotes et valeur"; }
  }
  document.querySelectorAll(".f-ver").forEach(e => { const l = e.previousElementSibling; if (l && l.classList.contains("lbl")) l.remove(); e.remove(); });
  S.tri = "p";
  // Un seul menu dans l'app : la barre d'onglets, plus, au bout, les pages du site qui ne sont pas des onglets
  // (les pages texte gardent leur menu à elles). L'app vit dans tonight/ (fr/ce-soir/) avec <base href="../"> :
  // les liens partent de la racine de la langue. Le logo ramène à l'accueil.
  const liens = EN ? [[CH.b, "Quality Control"], [CH.a, "About"], [CH.n, "What's new"], ["./", "Home"]]
                   : [[CH.b, "Contrôle de qualité"], [CH.a, "À propos"], [CH.n, "Quoi de neuf"], ["./", "Accueil"]];
  document.querySelector("nav.tabs")?.insertAdjacentHTML("beforeend", liens.map(([h, n]) => `<a class="tab-lien" href="${h}">${n}</a>`).join(""));
  const tete = document.querySelector("header.bug");
  const imgLogo = tete?.querySelector(".logo-site");
  if (imgLogo && !imgLogo.closest("a")){ const a = document.createElement("a"); a.href = "./"; a.setAttribute("aria-label", EN ? "PuckProb home" : "Accueil PuckProb"); imgLogo.replaceWith(a); a.appendChild(imgLogo); }
  // Bouton de langue à côté de LIVE : même page dans l'autre langue
  const droite = document.createElement("div");
  droite.className = "bug-d";
  droite.innerHTML = EN ? `<a class="lang" href="fr/ce-soir/" hreflang="fr" lang="fr" aria-label="Version française">FR</a>`
                        : `<a class="lang" href="../tonight/" hreflang="en" lang="en" aria-label="English version">EN</a>`;
  // Le logo ramène à la page d'accueil
  const logo = document.querySelector("header.bug .logo-site");
  if (logo && !logo.closest("a")) logo.outerHTML = `<a href="./" aria-label="${EN ? "PuckProb home" : "Accueil PuckProb"}">${logo.outerHTML}</a>`;
  const live = $("#live");
  // Premium : le bouton de langue passe d'une version premium à l'autre
  if (PREMIUM) droite.innerHTML = EN ? `<a class="lang" href="/prive.html" hreflang="fr" lang="fr" aria-label="Version française">FR</a>`
                                     : `<a class="lang" href="/prive-en.html" hreflang="en" lang="en" aria-label="English version">EN</a>`;
  if (tete && live){ tete.appendChild(droite); droite.appendChild(live); }
  const guides = {
    "#p-joueurs": ["Comment lire les joueurs", [
      "Le gros % = les chances que le joueur atteigne le seuil choisi ce soir (exemple : 2 tirs ou plus). C'est tout ce qu'on publie : des probabilités.",
      "Derrière chaque %, nos propres modèles d'apprentissage automatique : des années de données de la ligue, la forme du joueur, son rôle, l'adversaire et l'alignement du soir (DailyFaceoff). Vous avez le résultat ; la recette reste dans la cuisine.",
      "Les modèles sont remis à l'épreuve chaque semaine sur les vrais résultats, et tout est vérifié dans le Bilan. Les petites barres = ses 10 derniers matchs (en couleur : seuil atteint)."]],
    "#p-matchs": ["Comment lire les matchs", [
      "Une carte par match : les deux équipes dans leurs couleurs, la plus encadrée de blanc est la favorite. Touche une carte : « Alignement » montre les trios, les gardiens et le score prédit joueur par joueur ; « Probs » montre la victoire en 60 minutes, les totaux, la forme et les duels directs.",
      "Victoire = chances de gagner, prolongation et tirs de barrage compris. Buts attendus = la moyenne de buts prévue pour chaque équipe ; les probs de +5,5 ou +6,5 buts en découlent.",
      "Le calcul combine la forme récente, l'attaque et la défensive des deux équipes, les gardiens et les matchs en deux soirs de suite. Avec l'alignement, chaque joueur est calculé un par un puis additionné."]],
    "#p-coupe": ["Comment lire les trophées", [
      "On rejoue le reste de la saison 10 000 fois. Le % = la part des simulations où le joueur ou l'équipe gagne.",
      "Pour les trophées votés (Hart, Norris, Vezina, Calder, Selke, Lady Byng, Ted-Lindsay, Jack Adams), on a appris ce que les votants récompensent à partir des gagnants des saisons passées. Exemple : au Selke, la réputation compte beaucoup. Sous chaque liste, on montre si ça aurait marché à pareille date les années d'avant."]]};
  for (const [sel, [titre, ps]] of Object.entries(guides)){
    const sec = $(sel);
    if (!sec) continue;
    const d = document.createElement("details");
    d.className = "guide-pub";
    d.innerHTML = `<summary>${titre}</summary>${ps.map(t => `<p>${t}</p>`).join("")}`;
    sec.insertBefore(d, sec.firstChild);
  }
  const pied = document.createElement("footer");
  pied.className = "pied";
  // Le pied de page suivait le français même dans l'app anglaise : maintenant dans la langue de la page
  pied.innerHTML = EN ? `<b>PuckProb</b> computes probabilities from public NHL data, its own in-house PBxG model and lineups from <a href="https://www.dailyfaceoff.com" target="_blank" rel="noopener">DailyFaceoff</a>. Independent site, not affiliated with the NHL or its teams.`
                      : `<b>PuckProb</b> calcule des probabilités à partir des données publiques de la LNH, de son propre modèle PBxG et des alignements de <a href="https://www.dailyfaceoff.com" target="_blank" rel="noopener">DailyFaceoff</a>. Site indépendant, non affilié à la LNH ni à ses équipes.`;
  // Confidentialité + courriel (Loi 25) ; pub.js y ajoute le lien « Témoins » quand la pub est active
  pied.insertAdjacentHTML("beforeend", ` · <a href="${EN ? "privacy/" : "confidentialite/"}">${EN ? "Privacy" : "Confidentialité"}</a> · <a href="mailto:contact@puckprob.ca">contact@puckprob.ca</a>`);
  document.querySelector(".wrap").appendChild(pied);
  // La signature au bas de chaque page (Mitch, 12 nov. 2026 : à la place du résumé « En bref », qui reste juste sur
  // l'accueil) : le logo, puis © année PuckProb, tous droits réservés
  const signe = document.createElement("div");
  signe.className = "signe";
  signe.innerHTML = `<img src="logo.png" alt="PuckProb" width="200" height="38" loading="lazy">`
    + `<span>© ${new Date().getFullYear()} PuckProb · ${EN ? "All rights reserved" : "Tous droits réservés"}</span>`;
  document.querySelector(".wrap").appendChild(signe);
}

// Version privée hébergée sur puckprob.ca (prive.html) : data.json y est CHIFFRÉ (src/publier_puckprob.py).
// Le mot de passe (DATA_PASS) est demandé une fois et gardé sur cet appareil seulement.
const PRIVE = document.documentElement.dataset.prive === "1";
const b64 = (t) => Uint8Array.from(atob(t), c => c.charCodeAt(0));
function demanderMdp(erreur){
  return new Promise((ok) => {
    const d = document.createElement("div");
    d.className = "wi-modal";
    d.innerHTML = `<form class="wi-carte" style="--eq:#0A2342;max-width:360px"><header><div><b>${PREMIUM ? "PuckProb Premium" : "Version privée"}</b><span>Mot de passe (DATA_PASS)</span></div></header>
      <div style="padding:14px"><input type="password" autocomplete="current-password" style="width:100%;font:500 16px var(--f-body);padding:10px;border-radius:6px;border:1px solid #999" autofocus>
      ${erreur ? `<p style="color:#9E1620;margin:8px 0 0">Mauvais mot de passe.</p>` : ""}
      <button style="margin-top:10px;width:100%;padding:10px;font:800 16px var(--f-display);background:#D3202B;color:#fff;border:0;border-radius:6px">Ouvrir</button></div></form>`;
    d.querySelector("form").addEventListener("submit", (e) => { e.preventDefault(); const v = d.querySelector("input").value; d.remove(); ok(v); });
    document.body.appendChild(d);
  });
}
async function chargerChiffre(){
  // Chemin absolu : la page premium a <base href="fr/"> (copie de l'app française), le fichier est à la racine
  const P = await (await fetch((PREMIUM ? "/" : "") + "prive/data.enc?v=" + Date.now())).json();
  let mdp = store.get("prive-mdp"), erreur = false;
  for (;;){
    if (!mdp) mdp = await demanderMdp(erreur);
    try {
      const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(mdp), "PBKDF2", false, ["deriveKey"]);
      const cle = await crypto.subtle.deriveKey({ name: "PBKDF2", salt: b64(P.sel), iterations: P.it, hash: "SHA-256" }, base,
                                                { name: "AES-GCM", length: 256 }, false, ["decrypt"]);
      const brut = await crypto.subtle.decrypt({ name: "AES-GCM", iv: b64(P.iv) }, cle, b64(P.ct));
      store.set("prive-mdp", mdp);
      return JSON.parse(new TextDecoder().decode(brut));
    } catch (e) { mdp = ""; erreur = true; store.set("prive-mdp", ""); }
  }
}
// ---- On reste à la même place (Mitch, 4 déc. 2026 : « même si ça reload ou actualise ou peu importe, on reste à la
// même place sur le site »). Retenu dans ce navigateur, une mémoire par page (le chemin) : l'onglet ouvert, les choix
// des filtres (S et les champs : recherches, menus, dates), le défilement de la page et le tableau complet ouvert (avec
// son tri et son défilement). Au retour, tout est remis AVANT le premier dessin, puis on redescend au même endroit.
// Un lien avec un # différent (partagé, ou un autre onglet) gagne : on ne remet rien par-dessus.
// Une erreur au premier dessin avec ces choix-là (une version du site qui a changé) : on oublie et on repart à zéro.
const PLACE = { cle: "pp_place1:" + location.pathname, pret: false, t: 0, defauts: null };
try { if ("scrollRestoration" in history) history.scrollRestoration = "manual"; } catch (e) {}
// Les choix de S qu'on garde : les valeurs simples (texte, nombre, oui/non, petites listes), pas les données chargées
const PLACE_SAUF = new Set(["ver"]);
function placeS(){
  const o = {};
  for (const [k, v] of Object.entries(S)){
    if (PLACE_SAUF.has(k) || v === undefined || typeof v === "function") continue;
    if (v !== null && typeof v === "object" && !Array.isArray(v) && Object.getPrototypeOf(v) !== Object.prototype) continue;   // Set, Map...
    try { const j = JSON.stringify(v); if (j != null && j.length <= 2000) o[k] = v; } catch (e) {}
  }
  return o;
}
// Les champs de la page (avec un id) : recherches, menus déroulants, dates, cases
function placeChamps(){
  const o = {};
  document.querySelectorAll('section[role="tabpanel"] input[id], section[role="tabpanel"] select[id], #cl input[id], #cl select[id]').forEach(el => {
    if (el.closest("#p-bets") || ["file", "password", "button", "submit", "hidden"].includes(el.type)) return;
    o[el.id] = el.type === "checkbox" || el.type === "radio" ? (el.checked ? "1" : "") : el.value;
  });
  return o;
}
function placeGarder(){
  if (!PLACE.pret) return;
  const onglet = document.querySelector('nav.tabs [role="tab"][aria-selected="true"]')?.id || "";
  const CL = window.CL_ || {}, cl = document.getElementById("cl"), fen = document.getElementById("fenetre");
  const clo = cl && !cl.hidden && (CL.cle || CL.dern?.cle) ? { cle: CL.cle || CL.dern.cle, opts: CL.cle ? null : CL.dern.opts, tri: CL.tri, asc: CL.asc, lent: CL.lent, n: CL.n, y: Math.round(cl.scrollTop) } : null;
  const v = { h: hashV(), onglet, y: Math.round(scrollY), S: placeS(), ch: placeChamps(), cl: clo, fy: fen && !fen.hidden ? Math.round(fen.scrollTop) : 0 };
  try { localStorage.setItem(PLACE.cle, JSON.stringify(v)); } catch (e) {}
}
const placePlusTard = () => { clearTimeout(PLACE.t); PLACE.t = setTimeout(placeGarder, 300); };
function placeLire(){
  try { const v = JSON.parse(localStorage.getItem(PLACE.cle) || "null"); return v && typeof v === "object" ? v : null; } catch (e) { return null; }
}
const placeOublier = () => { try { localStorage.removeItem(PLACE.cle); } catch (e) {} };
// Avant le premier dessin : les choix (S), puis les champs une fois les filtres construits
function placeRemettreS(v){
  PLACE.defauts = JSON.parse(JSON.stringify(placeS()));
  if (v?.S) for (const [k, x] of Object.entries(v.S)) if (!PLACE_SAUF.has(k)) S[k] = x;
}
function placeRemettreChamps(v){
  for (const [id, x] of Object.entries(v?.ch || {})){
    const el = document.getElementById(id); if (!el || el.closest("#p-bets")) continue;
    if (el.type === "checkbox" || el.type === "radio") el.checked = !!x;
    else if (el.tagName === "SELECT"){ if ([...el.options].some(o => o.value === x)) el.value = x; }
    else el.value = x;
  }
}
// Après le premier dessin : l'onglet, le tableau complet, puis le défilement (redonné tant que la page grandit,
// jusqu'à ce que la personne touche à la page elle-même)
async function placeRemettreVue(v){
  // la page finie de lire (la barre de filtres en pastilles se pose après) : sinon on déplacerait la vieille barre
  await new Promise(r => document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", () => setTimeout(r, 30)) : setTimeout(r, 30));
  const fenH = FEN_RE.test(hashV()) || EQF_RE.test(hashV());
  if ((!hashV() || fenH) && v.onglet && v.onglet !== document.querySelector('nav.tabs [role="tab"][aria-selected="true"]')?.id) document.getElementById(v.onglet)?.click();
  placeRemettreChamps(v);           // les menus remplis au premier dessin (équipes, saisons...)
  let arret = false;
  const stop = () => { arret = true; };
  ["wheel", "touchstart", "keydown", "mousedown"].forEach(t => addEventListener(t, stop, { once: true, passive: true }));
  if (v.cl?.cle && typeof window.clOuvrir === "function" && document.getElementById("cl")?.hidden !== false){
    try {
      const sec = document.getElementById({ pwr: "p-pwr", forme: "p-forme", dna: "p-dna", sal: "p-salaires", enf: "p-enf", prj: "p-prj", gcr: "p-gcr", dev: "p-dev",
        duo: "p-duo", arb: "p-arb", coach: "p-coach", pbs: "p-whatif" }[v.cl.cle] || "");
      for (let i = 0; i < 25 && sec?.querySelector(":scope > .ctrls:not(.c3)"); i++) await new Promise(r => setTimeout(r, 60));
      const CL = window.CL_;
      CL.voulu = { tri: v.cl.tri, asc: v.cl.asc, lent: v.cl.lent, n: v.cl.n };   // tableau d'une section : à son premier dessin (rendreSec)
      await window.clOuvrir(v.cl.cle, v.cl.opts || {});
      // les autres tableaux : tout de suite
      if (!CL.cle && CL.cfg && v.cl.tri && CL.cfg.cols?.some(c => c.k === v.cl.tri)){
        CL.voulu = null; Object.assign(CL, { tri: v.cl.tri, asc: !!v.cl.asc, lent: v.cl.lent || 0, n: Math.max(60, v.cl.n || 60) }); window.clRendre();
      }
    } catch (e) {}
  }
  const t0 = Date.now();
  await new Promise(fini => {
    const pas = () => {
      if (arret || Date.now() - t0 > 6000) return fini();
      const H = document.documentElement.scrollHeight - innerHeight;
      if (v.y && H >= v.y - 2 && Math.abs(scrollY - v.y) > 2) scrollTo(0, v.y);
      const cl = document.getElementById("cl");
      if (v.cl?.y && cl && !cl.hidden && cl.scrollTop !== v.cl.y) cl.scrollTop = v.cl.y;
      const fen = document.getElementById("fenetre");
      if (v.fy && fen && !fen.hidden && fen.scrollTop !== v.fy) fen.scrollTop = v.fy;
      // Rendu et stable depuis 1,5 s : c'est fini
      if ((!v.y || Math.abs(scrollY - v.y) <= 2) && Date.now() - t0 > 1500) return fini();
      setTimeout(pas, 120);
    };
    pas();
  });
}
function placeBrancher(){
  PLACE.pret = true;
  addEventListener("scroll", placePlusTard, { passive: true });
  document.addEventListener("scroll", (e) => { if (e.target?.id === "cl" || e.target?.id === "fenetre") placePlusTard(); }, { capture: true, passive: true });
  ["click", "change", "input"].forEach(t => document.addEventListener(t, placePlusTard, true));
  addEventListener("hashchange", placePlusTard);
  addEventListener("pagehide", placeGarder);
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") placeGarder(); });
}

async function init(){
  traduire(document.body);       // version anglaise : le texte déjà dans la page (onglets, filtres)
  nettoyerPublic();
  try {
    // ?v=heure : contourne le cache de GitHub Pages pour toujours avoir le dernier calcul
    if (PRIVE) D = await chargerChiffre();
    else {
      const r = await fetch((PUBLIC ? "public.json" : "data.json") + "?v=" + Date.now());
      D = await r.json();
    }
  } catch (e) {
    $("#maj").textContent = "Données introuvables. La première exécution n'a peut-être pas encore roulé.";
    finCharge();
    return;
  }
  D.joueurs = D.joueurs || []; D.games = D.games || []; D.versions = D.versions || [];
  S.ver = D.principale;
  const g = new Date(D.genere);
  $("#maj").innerHTML = `${new Date(D.date + "T12:00").toLocaleDateString(LANG, { weekday: "long", day: "numeric", month: "long" })}<br>Calculé à ${g.toLocaleTimeString(LANG, { hour: "2-digit", minute: "2-digit" })}`;
  // La même place qu'avant le rechargement (PLACE) : seulement si l'adresse n'amène pas ailleurs
  const place = placeLire(), placeOk = !!place && (!hashV() || place.h === hashV());
  if (placeOk) placeRemettreS(place);
  construireFiltres();
  if (placeOk) placeRemettreChamps(place);
  ticker();
  brancher();
  brancherBets();
  try { tout(); }
  catch (e) {
    if (!placeOk) throw e;
    // ces choix-là ne passent plus (le site a changé) : on oublie et on repart des choix de base
    placeOublier(); Object.assign(S, PLACE.defauts || {}); tout();
  }
  // Le GCR des gardiens du soir (page des matchs) : chargé à part, la page se redessine quand il arrive
  // (et le rôle des gardiens dans les plaques : SGS, SGA, BG...) : on redessine tout quand il arrive
  chargerGcr().then(g => { if (Object.keys(ROLES_G).length) tout(); else if (g?.gardiens?.length) matchs(); });
  // Le bouton LIVE : rafraîchit aux 30 s tant qu'il est allumé. Son état est retenu.
  const btn = $("#live");
  const allumer = (on) => {
    btn.setAttribute("aria-pressed", on);
    store.set("live", on ? "1" : "");
    clearInterval(minuterie);
    if (on) minuterie = setInterval(rafraichirLive, 30000);
    rafraichirLive();
  };
  btn.addEventListener("click", () => allumer(btn.getAttribute("aria-pressed") !== "true"));
  allumer(store.get("live") === "1");
  const ouvrirHash = () => {
    if (fenHash()) return;                           // #joueur/... : la fenêtre joueur
    if (/^#(what-?if|et-si)$/i.test(hashV())){ $("#t-whatif").click(); $("#p-whatif").scrollIntoView({ block: "start" }); }
    else if (/^#(salaries|salaires)$/i.test(hashV())){ $("#t-salaires").click(); $("#p-salaires").scrollIntoView({ block: "start" }); }
    else if (/^#enforcers?$/i.test(hashV())){ $("#t-enf").click(); $("#p-enf").scrollIntoView({ block: "start" }); }
    else if (/^#projections?$/i.test(hashV())){ $("#t-prj").click(); $("#p-prj").scrollIntoView({ block: "start" }); }
    else if (/^#(duos?|trios?)$/i.test(hashV())){ $("#t-duo").click(); $("#p-duo").scrollIntoView({ block: "start" }); }
    else if (/^#(gcr|goalies?|gardiens?)$/i.test(hashV())){ $("#t-gcr").click(); $("#p-gcr").scrollIntoView({ block: "start" }); }
    else if (/^#(matchs?|games?)$/i.test(hashV())){ $("#t-matchs").click(); $("#p-matchs").scrollIntoView({ block: "start" }); }
    else if (/^#(joueurs|players)$/i.test(hashV())){ $("#t-joueurs").click(); }
    else if (/^#(suivi|tracking)$/i.test(hashV())){ $("#t-suivi")?.click(); }
    else if (/^#(heat-index|forme|pb-forme)$/i.test(hashV())){ $("#t-forme")?.click(); $("#p-forme")?.scrollIntoView({ block: "start" }); }
    else if (/^#(player-dna|dna|pb-player-dna)$/i.test(hashV())){ $("#t-dna")?.click(); $("#p-dna")?.scrollIntoView({ block: "start" }); }
    else if (/^#(dev|pb-dev|developpement|development)$/i.test(hashV())){ $("#t-dev")?.click(); $("#p-dev")?.scrollIntoView({ block: "start" }); }
    else if (/^#(on-the-wire|sur-le-fil|wire)(\/\d{4}-\d{2}-\d{2}(-[a-z0-9-]+)?)?$/i.test(hashV())){
      const j = hashV().match(/\d{4}-\d{2}-\d{2}(-[a-z0-9-]+)?/i); if (j) S.wire = j[0];
      $("#t-wire")?.click(); $("#p-wire")?.scrollIntoView({ block: "start" }); }
    else if (/^#(nouvelles|news|rumeurs|rumou?rs)$/i.test(hashV())){ $("#t-rum")?.click(); $("#p-rum")?.scrollIntoView({ block: "start" }); }
    else if (/^#(transactions|echanges|trades)$/i.test(hashV())){ $("#t-trx")?.click(); $("#p-trx")?.scrollIntoView({ block: "start" }); }
    else if (/^#(hof|hof-probs|pb-hof-probs)$/i.test(hashV())){ $("#t-hof")?.click(); $("#p-hof")?.scrollIntoView({ block: "start" }); }
    else if (/^#(palmares|trophy-history)$/i.test(hashV())){ $("#t-palm")?.click(); $("#p-palm")?.scrollIntoView({ block: "start" }); }
    else if (/^#(agents-libres|free-agents|upcoming-fa)$/i.test(hashV())){ $("#t-fa")?.click(); $("#p-fa")?.scrollIntoView({ block: "start" }); }
    else if (/^#(mock-draft|gerry)$/i.test(hashV())){ $("#t-gmd")?.click(); $("#p-gmd")?.scrollIntoView({ block: "start" }); }
    else if (/^#(classement-lnh|league-standings)$/i.test(hashV())){ $("#t-cls")?.click(); $("#p-cls")?.scrollIntoView({ block: "start" }); }
    else if (/^#(stretch-report|pb-stretch-report|rapport-sequence)$/i.test(hashV())){ $("#t-seq")?.click(); $("#p-seq")?.scrollIntoView({ block: "start" }); }
    else if (/^#(correlations?|correlation-trend)$/i.test(hashV())){ $("#t-cor")?.click(); $("#p-cor")?.scrollIntoView({ block: "start" }); }
    else if (/^#(power|power-?rankings?)$/i.test(hashV())){ $("#t-pwr")?.click(); $("#p-pwr")?.scrollIntoView({ block: "start" }); }
    else if (/^#(arbitres|refs?)$/i.test(hashV())){ $("#t-arb")?.click(); $("#p-arb")?.scrollIntoView({ block: "start" }); }
    else if (/^#(coachs?|coaches)$/i.test(hashV())){ $("#t-coach")?.click(); $("#p-coach")?.scrollIntoView({ block: "start" }); }
    else if (/^#bets$/i.test(hashV())){ $("#t-bets")?.click(); }
    else if (/^#(trophees|trophies)$/i.test(hashV())){ $("#t-coupe").click(); S.troph = Object.keys(TROPH)[0]; trophees(); $("#p-coupe").scrollIntoView({ block: "start" }); }
    // PB Awards Projections (le bouton du menu Saison) : ouvre sur la Coupe (Mitch, 21 nov. 2026 : « ça t'amène au
    // classement mais c'est Coupe qui est allumé, arrange ça pour que ça t'amène à Coupe pour vrai »)
    else if (/^#(classement|standings)$/i.test(hashV())){ $("#t-coupe").click(); S.troph = "coupe"; trophees(); $("#p-coupe").scrollIntoView({ block: "start" }); }
    else if (/^#(pb-?)?sim(=\d+)?$/i.test(hashV())){
      // #sim=123456 : la saison simulée partagée par quelqu'un (même graine = même saison, tant que les données du jour sont les mêmes)
      $("#t-sim").click(); $("#p-sim").scrollIntoView({ block: "start" });
      const g = hashV().match(/=(\d+)/); if (g) simSaison(false, +g[1]);
    }
  };
  window.addEventListener("hashchange", ouvrirHash);
  // L'adresse suit l'onglet choisi à la main (bug vu par Mitch : resté sur …#sim après un clic sur Joueurs, le lien
  // PB SIM du menu ne faisait plus rien, car l'adresse ne changeait pas, donc pas de hashchange)
  const HASH_DE = { "t-matchs": EN ? "#games" : "#matchs", "t-sim": "#sim", "t-whatif": "#what-if", "t-salaires": EN ? "#salaries" : "#salaires", "t-enf": "#enforcers",
                    "t-prj": "#projections", "t-duo": "#duos", "t-gcr": "#gcr", "t-joueurs": EN ? "#players" : "#joueurs", "t-suivi": EN ? "#tracking" : "#suivi",
                    "t-arb": EN ? "#refs" : "#arbitres", "t-coach": "#coach", "t-pwr": "#power", "t-cor": "#correlation", "t-seq": "#stretch-report", "t-rum": EN ? "#news" : "#nouvelles", "t-palm": EN ? "#trophy-history" : "#palmares", "t-hof": "#hof-probs", "t-wire": EN ? "#on-the-wire" : "#sur-le-fil", "t-dev": "#dev", "t-dna": "#player-dna", "t-forme": EN ? "#heat-index" : "#forme", "t-trx": "#transactions", "t-cls": EN ? "#league-standings" : "#classement-lnh", "t-fa": EN ? "#free-agents" : "#agents-libres", "t-gmd": "#mock-draft", "t-bets": "#bets", "t-coupe": EN ? "#standings" : "#classement" };
  window.HASH_DE_ = HASH_DE;
  document.querySelectorAll('nav.tabs [role="tab"]').forEach(b => b.addEventListener("click", (ev) => {
    if (!ev.isTrusted) return;                       // clic fait par ouvrirHash : l'adresse est déjà la bonne (#sim=123...)
    const h = HASH_DE[b.id] || "";
    if (h !== hashV()) remplacerH(h);
  }));
  // Un lien vers l'onglet déjà dans l'adresse (même #) : le navigateur ne fait rien, on l'ouvre quand même
  document.addEventListener("click", (ev) => {
    const a = ev.target.closest && ev.target.closest("a[href*='#']");
    if (rtT() || !a || !a.hash || a.pathname !== location.pathname || a.hash !== location.hash) return;
    ev.preventDefault(); ouvrirHash();
  });
  // La fenêtre ouverte dès l'arrivée, depuis une autre page du site (un article, une page statique) : Retour y ramène
  try {
    const r = document.referrer ? new URL(document.referrer) : null;
    FEN.entree = (FEN_RE.test(hashV()) || EQF_RE.test(hashV())) && !!r && r.host === location.host && r.pathname !== location.pathname;
  } catch (e) { FEN.entree = false; }
  // Un vieux lien (…/tonight/#player/cole-caufield-8481540, #hof-probs) : l'adresse devient la vraie, sans recharger
  if (rtT() && location.hash){ const u = adrDe(location.hash); if (u) { history.replaceState(null, "", u); RT_VU = location.href; rtTitre(); } }
  ouvrirHash();
  finCharge();
  if (placeOk) placeRemettreVue(place).catch(() => {}).finally(placeBrancher); else placeBrancher();
}
// Fin du chargement : la page paraît d'un coup (voir body.charge dans le CSS). Au pire après 8 s, pour ne jamais
// rester sur le puck qui tourne si quelque chose plante en route.
function finCharge(){
  if (!document.body.classList.contains("charge")) return;
  document.body.classList.remove("charge");
  document.body.classList.add("pret");
}
setTimeout(finCharge, 8000);
init().catch(finCharge);
