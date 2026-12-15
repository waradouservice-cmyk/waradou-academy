import React, { useEffect, useMemo, useState } from "react";
import { ArrowDown, ArrowLeft, MonitorPlay, Library, School, ClipboardCheck, Presentation, Building2 } from "lucide-react";
import { supabase } from "./lib/supabase.js";

const or = "#e3b23c";
const vert = "#123c2d";
const baseFigures = `${import.meta.env.VITE_SUPABASE_URL}/storage/v1/object/public/FIGURES/`;

const W = 300, H = 220, M = 34;
const bouton = { background: vert, color: "white", border: "none", borderRadius: "8px", padding: "8px 12px", cursor: "pointer", fontSize: "14px", marginRight: "8px", marginTop: "6px" };

const services = [
  { id: "elearning", num: "01", titre: "E-learning", desc: "Cours et formations", icone: MonitorPlay },
  { id: "bibliotheque", num: "02", titre: "Bibliothèque", desc: "Programmes et PDF", icone: Library },
  { id: "ecole", num: "03", titre: "École numérique", desc: "Classes et inscriptions", icone: School },
  { id: "examens", num: "04", titre: "Examens", desc: "Tests et évaluations", icone: ClipboardCheck },
  { id: "enseignants", num: "05", titre: "Enseignants", desc: "Gestion pédagogique", icone: Presentation },
  { id: "administration", num: "06", titre: "Administration", desc: "Direction et statistiques", icone: Building2 },
];

const pageBlanche = { fontFamily: "Arial, sans-serif", background: "#fff", minHeight: "100vh", color: "#161616", display: "flex", flexDirection: "column" };
const entete = { background: vert, color: "white", padding: "20px 16px", textAlign: "center" };
const pied = { background: vert, color: "white", padding: "16px", textAlign: "center", fontSize: "14px", marginTop: "auto" };

// ---------- Outils ----------

// Nombre au format français : 2.5 -> "2,5", 3.14159 -> "3,14"
function fr(n) {
  if (!Number.isFinite(n)) return "?";
  return String(Math.round(n * 100) / 100).replace(".", ",");
}

function lireJson(texte) {
  try {
    return JSON.parse(texte);
  } catch (e) {
    return null;
  }
}

// Convertit des coordonnées mathématiques en pixels, centrées dans le cadre
function echelle(xmin, xmax, ymin, ymax) {
  const largeur = Math.max(xmax - xmin, 1e-9);
  const hauteur = Math.max(ymax - ymin, 1e-9);
  const s = Math.min((W - 2 * M) / largeur, (H - 2 * M) / hauteur);
  const ox = (W - largeur * s) / 2;
  const oy = (H + hauteur * s) / 2;
  return {
    s,
    px: (x) => ox + (x - xmin) * s,
    py: (y) => oy - (y - ymin) * s,
  };
}

// f(x) = a x² + b x + c, écrit à partir de la liste [a, b, c]
function formulePoly(coef) {
  const n = coef.length - 1;
  const termes = coef
    .map((a, k) => ({ a, p: n - k }))
    .filter((t) => t.a !== 0)
    .map(({ a, p }) => {
      const abs = Math.abs(a);
      const coefTxt = abs === 1 && p > 0 ? "" : fr(abs);
      const v = p === 0 ? coefTxt : p === 1 ? `${coefTxt}x` : `${coefTxt}x^${p}`;
      return { signe: a < 0 ? "−" : "+", v };
    });
  if (!termes.length) return "0";
  return termes
    .map((t, i) => (i === 0 ? (t.signe === "−" ? "−" : "") + t.v : ` ${t.signe} ${t.v}`))
    .join("");
}

// ---------- Figures ----------

function Forme({ donnees }) {
  const d = donnees;
  if (!d || typeof d !== "object") return <p style={{ color: "#a33" }}>Figure invalide.</p>;

  const unite = d.unite || "cm";
  const aff = (cle, v) => (d.inconnu === cle ? "?" : `${fr(v)} ${unite}`);
  const formes = [];
  const textes = [];
  const T = (x, y, txt, dx = 0, dy = 0, anchor = "middle") => textes.push({ x, y, txt, dx, dy, anchor });
  let ech = null;

  if (d.type === "triangle") {
    const a = +d.a, b = +d.b, c = +d.c;
    if (!(a > 0 && b > 0 && c > 0)) return <p style={{ color: "#a33" }}>Triangle impossible.</p>;
    const x = (b * b + c * c - a * a) / (2 * c);
    const y2 = b * b - x * x;
    if (y2 <= 0) return <p style={{ color: "#a33" }}>Triangle impossible avec ces côtés.</p>;
    const y = Math.sqrt(y2);
    ech = echelle(Math.min(0, c, x), Math.max(0, c, x), 0, y);
    formes.push({ tag: "polygon", pts: [[0, 0], [c, 0], [x, y]] });
    T(0, 0, "A", -10, 14);
    T(c, 0, "B", 10, 14);
    T(x, y, "C", 0, -8);
    T(c / 2, 0, `AB = ${aff("c", c)}`, 0, 30);
    T((c + x) / 2, y / 2, `BC = ${aff("a", a)}`, 12, 0, "start");
    T(x / 2, y / 2, `CA = ${aff("b", b)}`, -12, 0, "end");
  } else if (d.type === "rectangle") {
    const L = +d.longueur, l = +d.largeur;
    ech = echelle(0, L, 0, l);
    formes.push({ tag: "polygon", pts: [[0, 0], [L, 0], [L, l], [0, l]] });
    T(0, 0, "A", -10, 14);
    T(L, 0, "B", 10, 14);
    T(L, l, "C", 10, -6);
    T(0, l, "D", -10, -6);
    T(L / 2, 0, `L = ${aff("longueur", L)}`, 0, 30);
    T(L, l / 2, `l = ${aff("largeur", l)}`, 12, 0, "start");
  } else if (d.type === "carre") {
    const c = +d.cote;
    ech = echelle(0, c, 0, c);
    formes.push({ tag: "polygon", pts: [[0, 0], [c, 0], [c, c], [0, c]] });
    T(0, 0, "A", -10, 14);
    T(c, 0, "B", 10, 14);
    T(c, c, "C", 10, -6);
    T(0, c, "D", -10, -6);
    T(c / 2, 0, `côté = ${aff("cote", c)}`, 0, 30);
  } else if (d.type === "cercle") {
    const r = +d.rayon;
    ech = echelle(-r, r, -r, r);
    formes.push({ tag: "cercle", c: [0, 0], r });
    formes.push({ tag: "line", a: [0, 0], b: [r, 0], couleur: vert });
    T(0, 0, "O", 8, -6, "start");
    T(r / 2, 0, `r = ${aff("rayon", r)}`, 0, -6);
  } else if (d.type === "courbe") {
    const coef = Array.isArray(d.coefficients) ? d.coefficients.map(Number) : [];
    const xmin = +d.xmin, xmax = +d.xmax, n = 80;
    if (!coef.length || !(xmax > xmin)) return <p style={{ color: "#a33" }}>Courbe invalide.</p>;
    const xs = [], ys = [];
    for (let i = 0; i <= n; i++) {
      const x = xmin + (i * (xmax - xmin)) / n;
      let y = 0;
      coef.forEach((a) => { y = y * x + a; });
      xs.push(x);
      ys.push(y);
    }
    const ymin = Math.min(0, ...ys);
    let ymax = Math.max(0, ...ys);
    if (ymax === ymin) ymax = ymin + 1;
    ech = echelle(xmin, xmax, ymin, ymax);
    if (xmin <= 0 && xmax >= 0) formes.push({ tag: "line", a: [0, ymin], b: [0, ymax], couleur: "#888" });
    if (ymin <= 0 && ymax >= 0) formes.push({ tag: "line", a: [xmin, 0], b: [xmax, 0], couleur: "#888" });
    formes.push({ tag: "polyline", pts: xs.map((x, i) => [x, ys[i]]) });
    if (ymin <= 0 && ymax >= 0 && xmax - xmin <= 14) {
      for (let k = Math.ceil(xmin); k <= xmax; k++) {
        if (k !== 0) T(k, 0, String(k), 0, 13);
      }
    }
    T(xmin, ymax, `f(x) = ${formulePoly(coef)}`, 4, 12, "start");
  } else {
    return <p style={{ color: "#a33" }}>Type de figure inconnu : {String(d.type)}</p>;
  }

  const pts = (liste) => liste.map(([x, y]) => `${ech.px(x)},${ech.py(y)}`).join(" ");

  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ display: "block", width: "100%", maxWidth: "360px", margin: "12px auto" }}>
      {formes.map((f, i) => {
        if (f.tag === "polygon") return <polygon key={i} points={pts(f.pts)} fill="#eef5f1" stroke={vert} strokeWidth="2" />;
        if (f.tag === "polyline") return <polyline key={i} points={pts(f.pts)} fill="none" stroke={vert} strokeWidth="2" />;
        if (f.tag === "cercle") return <circle key={i} cx={ech.px(f.c[0])} cy={ech.py(f.c[1])} r={f.r * ech.s} fill="#eef5f1" stroke={vert} strokeWidth="2" />;
        if (f.tag === "line") return (
          <line key={i} x1={ech.px(f.a[0])} y1={ech.py(f.a[1])} x2={ech.px(f.b[0])} y2={ech.py(f.b[1])} stroke={f.couleur || "#888"} strokeWidth="1.5" />
        );
        return null;
      })}
      {textes.map((t, i) => (
        <text key={"t" + i} x={ech.px(t.x) + t.dx} y={ech.py(t.y) + t.dy} fontSize="12" textAnchor={t.anchor} fill="#161616">
          {t.txt}
        </text>
      ))}
    </svg>
  );
}

// ---------- Exercices générés automatiquement ----------

function genererExercice(type) {
  const alea = (a, b) => a + Math.floor(Math.random() * (b - a + 1));

  if (type === "aire-rectangle") {
    const L = alea(4, 12), l = alea(2, L - 1);
    return {
      figure: { type: "rectangle", longueur: L, largeur: l },
      enonce: "Calcule l'aire du rectangle ABCD.",
      etapes: [
        "Formule : A = L × l.",
        `A = ${L} × ${l} = ${L * l}`,
        `Réponse : ${L * l} cm²`,
      ],
    };
  }
  if (type === "perimetre-rectangle") {
    const L = alea(4, 12), l = alea(2, L - 1);
    return {
      figure: { type: "rectangle", longueur: L, largeur: l },
      enonce: "Calcule le périmètre du rectangle ABCD.",
      etapes: [
        "Formule : P = 2 × (L + l).",
        `P = 2 × (${L} + ${l}) = 2 × ${L + l} = ${2 * (L + l)}`,
        `Réponse : ${2 * (L + l)} cm`,
      ],
    };
  }
  if (type === "aire-carre") {
    const c = alea(2, 12);
    return {
      figure: { type: "carre", cote: c },
      enonce: "Calcule l'aire du carré ABCD.",
      etapes: [
        "Formule : A = côté × côté = côté².",
        `A = ${c} × ${c} = ${c * c}`,
        `Réponse : ${c * c} cm²`,
      ],
    };
  }
  if (type === "perimetre-carre") {
    const c = alea(2, 12);
    return {
      figure: { type: "carre", cote: c },
      enonce: "Calcule le périmètre du carré ABCD.",
      etapes: [
        "Formule : P = 4 × côté.",
        `P = 4 × ${c} = ${4 * c}`,
        `Réponse : ${4 * c} cm`,
      ],
    };
  }
  if (type === "aire-cercle") {
    const r = alea(1, 8);
    return {
      figure: { type: "cercle", rayon: r },
      enonce: "Calcule l'aire du disque de centre O. On prendra π ≈ 3,14.",
      etapes: [
        "Formule : A = π × r².",
        `A = π × ${r}² = π × ${r * r}`,
        `A ≈ 3,14 × ${r * r} = ${fr(3.14 * r * r)}`,
        `Réponse : ${fr(3.14 * r * r)} cm²`,
      ],
    };
  }
  if (type === "pythagore") {
    const triplets = [[3, 4, 5], [5, 12, 13], [8, 15, 17], [6, 8, 10]];
    const [l1, l2, h] = triplets[alea(0, triplets.length - 1)];
    return {
      figure: { type: "triangle", a: h, b: l2, c: l1, inconnu: "a" },
      enonce: "Le triangle ABC est rectangle en A. Calcule la longueur BC.",
      etapes: [
        "Théorème de Pythagore : BC² = AB² + AC².",
        `BC² = ${l1}² + ${l2}² = ${l1 * l1} + ${l2 * l2} = ${h * h}`,
        `BC = √${h * h} = ${h}`,
        `Réponse : BC = ${h} cm`,
      ],
    };
  }
  return null;
}

function Exercice({ type }) {
  const [graine, setGraine] = useState(0);
  const [ouvert, setOuvert] = useState(false);
  const ex = useMemo(() => genererExercice(type), [type, graine]);

  if (!ex) return <p style={{ color: "#a33" }}>Exercice inconnu : {type}</p>;

  return (
    <div style={{ border: "1px solid #d9dcd8", borderRadius: "10px", padding: "14px", margin: "12px 0", background: "#fbfcfb" }}>
      <div style={{ fontWeight: "bold", color: vert, marginBottom: "6px" }}>Exercice</div>
      <div style={{ lineHeight: 1.7 }}>{ex.enonce}</div>
      {ex.figure && <Forme donnees={ex.figure} />}
      <button style={bouton} onClick={() => setOuvert((o) => !o)}>
        {ouvert ? "Masquer la correction" : "Voir la correction"}
      </button>
      <button
        style={bouton}
        onClick={() => {
          setGraine((g) => g + 1);
          setOuvert(false);
        }}
      >
        Nouvel exercice
      </button>
      {ouvert && (
        <ol style={{ marginTop: "10px", lineHeight: 1.8, paddingLeft: "20px" }}>
          {ex.etapes.map((e, i) => (
            <li key={i}>{e}</li>
          ))}
        </ol>
      )}
    </div>
  );
}

// ---------- Rendu du texte d'une leçon ----------

// Repères reconnus dans le texte :
//   @@FIGURE:nom.png@@        image envoyée dans le bucket « figures »
//   @@FORME:{json}@@          triangle, rectangle, carre ou cercle, avec ses mesures
//   @@COURBE:{json}@@         courbe d'une fonction polynôme
//   @@EXERCICE:type@@         exercice généré automatiquement
function rendreTexte(texte, cle) {
  const morceaux = (texte || "").split(/@@(FIGURE|FORME|COURBE|EXERCICE):([^@]*)@@/);
  const rendu = [];
  for (let i = 0; i < morceaux.length; i += 3) {
    const k = cle + "-" + i;
    if (morceaux[i]) {
      rendu.push(<div key={k + "t"} style={{ whiteSpace: "pre-wrap", lineHeight: 1.7 }}>{morceaux[i]}</div>);
    }
    const type = morceaux[i + 1];
    const arg = (morceaux[i + 2] || "").trim();
    if (type === "FIGURE") {
      rendu.push(
        <img key={k + "f"} src={baseFigures + arg} alt="Figure" style={{ display: "block", maxWidth: "100%", margin: "12px auto", borderRadius: "8px" }} />
      );
    } else if (type === "FORME" || type === "COURBE") {
      rendu.push(<Forme key={k + "g"} donnees={lireJson(arg)} />);
    } else if (type === "EXERCICE") {
      rendu.push(<Exercice key={k + "e"} type={arg} />);
    }
  }
  return rendu;
}

// Les parties entre @@CORRECTION@@ et @@FIN@@ deviennent un bouton « Voir la correction » repliable.
function rendreContenu(texte) {
  const morceaux = (texte || "").split(/@@CORRECTION@@([\s\S]*?)@@FIN@@/);
  return morceaux.map((m, i) =>
    i % 2 === 1 ? (
      <details key={i} style={{ background: "#eef5f1", borderRadius: "8px", padding: "10px 12px", margin: "8px 0 16px" }}>
        <summary style={{ cursor: "pointer", color: vert, fontWeight: "bold" }}>Voir la correction</summary>
        <div style={{ marginTop: "8px" }}>{rendreTexte(m.trim(), "c" + i)}</div>
      </details>
    ) : (
      <div key={i}>{rendreTexte(m, "t" + i)}</div>
    )
  );
}

// ---------- Accès au compte ----------

// Connexion, création de compte, mot de passe oublié, page d'aide.
// En mode « recuperation », affiche le formulaire de nouveau mot de passe (après le lien reçu par email).
function EcranConnexion({ recuperation, onFin }) {
  const [mode, setMode] = useState("connexion");
  const [nom, setNom] = useState("");
  const [email, setEmail] = useState("");
  const [motDePasse, setMotDePasse] = useState("");
  const [nouveau, setNouveau] = useState("");
  const [message, setMessage] = useState("");
  const [erreur, setErreur] = useState("");
  const [envoi, setEnvoi] = useState(false);

  const carte = { background: "white", border: "1px solid #d9dcd8", borderRadius: "10px", padding: "20px", maxWidth: "420px", margin: "0 auto" };
  const champ = { display: "block", width: "100%", boxSizing: "border-box", padding: "10px", borderRadius: "8px", border: "1px solid #c9ccc8", marginBottom: "12px", fontSize: "15px" };
  const onglet = (actif) => ({
    background: actif ? vert : "#e8ebe9",
    color: actif ? "white" : "#161616",
    border: "none",
    borderRadius: "20px",
    padding: "8px 12px",
    cursor: "pointer",
    fontSize: "14px",
    marginRight: "6px",
    marginBottom: "6px",
  });

  function traduire(texte) {
    if (texte.includes("Invalid login credentials")) return "Email ou mot de passe incorrect.";
    if (texte.includes("Email not confirmed")) return "Votre email n'est pas encore confirmé. Ouvrez le lien reçu par email.";
    return texte;
  }

  function reinitialiser() {
    setMessage("");
    setErreur("");
  }

  async function seConnecter(e) {
    e.preventDefault();
    reinitialiser();
    setEnvoi(true);
    const { error } = await supabase.auth.signInWithPassword({ email, password: motDePasse });
    setEnvoi(false);
    setMotDePasse("");
    if (error) setErreur("Connexion impossible : " + traduire(error.message));
  }

  async function creerCompte(e) {
    e.preventDefault();
    reinitialiser();
    if (motDePasse.length < 6) {
      setErreur("Le mot de passe doit contenir au moins 6 caractères.");
      return;
    }
    setEnvoi(true);
    const { error } = await supabase.auth.signUp({
      email,
      password: motDePasse,
      options: { data: { nom_complet: nom }, emailRedirectTo: window.location.origin },
    });
    setEnvoi(false);
    setMotDePasse("");
    if (error) setErreur("Création impossible : " + error.message);
    else setMessage("Compte créé. Ouvrez le lien de confirmation reçu par email, puis connectez-vous.");
  }

  async function motDePasseOublie(e) {
    e.preventDefault();
    reinitialiser();
    setEnvoi(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: window.location.origin });
    setEnvoi(false);
    if (error) setErreur("Envoi impossible : " + error.message);
    else setMessage("Si un compte existe avec cette adresse, un email de réinitialisation a été envoyé.");
  }

  async function definirNouveau(e) {
    e.preventDefault();
    reinitialiser();
    if (nouveau.length < 6) {
      setErreur("Le mot de passe doit contenir au moins 6 caractères.");
      return;
    }
    setEnvoi(true);
    const { error } = await supabase.auth.updateUser({ password: nouveau });
    setEnvoi(false);
    if (error) setErreur("Mise à jour impossible : " + error.message);
    else {
      setNouveau("");
      onFin();
    }
  }

  if (recuperation) {
    return (
      <form onSubmit={definirNouveau} style={carte}>
        <h2 style={{ marginTop: 0, fontSize: "20px" }}>Nouveau mot de passe</h2>
        <label style={{ fontSize: "14px" }}>Choisissez un mot de passe (6 caractères minimum)</label>
        <input style={champ} type="password" value={nouveau} onChange={(e) => setNouveau(e.target.value)} required autoComplete="new-password" />
        <button type="submit" style={bouton} disabled={envoi}>Enregistrer</button>
        {erreur && <p style={{ color: "#a33" }}>{erreur}</p>}
      </form>
    );
  }

  return (
    <div>
      <div style={{ marginBottom: "14px" }}>
        <button style={onglet(mode === "connexion")} onClick={() => { setMode("connexion"); reinitialiser(); }}>Se connecter</button>
        <button style={onglet(mode === "inscription")} onClick={() => { setMode("inscription"); reinitialiser(); }}>Créer un compte</button>
        <button style={onglet(mode === "oubli")} onClick={() => { setMode("oubli"); reinitialiser(); }}>Mot de passe oublié</button>
        <button style={onglet(mode === "aide")} onClick={() => { setMode("aide"); reinitialiser(); }}>Page d'aide</button>
      </div>

      {mode === "connexion" && (
        <form onSubmit={seConnecter} style={carte}>
          <h2 style={{ marginTop: 0, fontSize: "20px" }}>Se connecter</h2>
          <label style={{ fontSize: "14px" }}>Adresse email</label>
          <input style={champ} type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="username" />
          <label style={{ fontSize: "14px" }}>Mot de passe</label>
          <input style={champ} type="password" value={motDePasse} onChange={(e) => setMotDePasse(e.target.value)} required autoComplete="current-password" />
          <button type="submit" style={bouton} disabled={envoi}>Se connecter</button>
          {erreur && <p style={{ color: "#a33" }}>{erreur}</p>}
        </form>
      )}

      {mode === "inscription" && (
        <form onSubmit={creerCompte} style={carte}>
          <h2 style={{ marginTop: 0, fontSize: "20px" }}>Créer un compte</h2>
          <label style={{ fontSize: "14px" }}>Nom complet</label>
          <input style={champ} type="text" value={nom} onChange={(e) => setNom(e.target.value)} required />
          <label style={{ fontSize: "14px" }}>Adresse email</label>
          <input style={champ} type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="username" />
          <label style={{ fontSize: "14px" }}>Mot de passe (6 caractères minimum)</label>
          <input style={champ} type="password" value={motDePasse} onChange={(e) => setMotDePasse(e.target.value)} required autoComplete="new-password" />
          <button type="submit" style={bouton} disabled={envoi}>Créer le compte</button>
          {message && <p style={{ color: vert }}>{message}</p>}
          {erreur && <p style={{ color: "#a33" }}>{erreur}</p>}
        </form>
      )}

      {mode === "oubli" && (
        <form onSubmit={motDePasseOublie} style={carte}>
          <h2 style={{ marginTop: 0, fontSize: "20px" }}>Mot de passe oublié</h2>
          <label style={{ fontSize: "14px" }}>Adresse email du compte</label>
          <input style={champ} type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="username" />
          <button type="submit" style={bouton} disabled={envoi}>Envoyer le lien</button>
          {message && <p style={{ color: vert }}>{message}</p>}
          {erreur && <p style={{ color: "#a33" }}>{erreur}</p>}
        </form>
      )}

      {mode === "aide" && (
        <div style={carte}>
          <h2 style={{ marginTop: 0, fontSize: "20px" }}>Page d'aide</h2>
          <p><strong>Créer un compte</strong> : renseignez votre nom, votre email et un mot de passe de 6 caractères minimum. Ouvrez ensuite le lien de confirmation reçu par email, puis connectez-vous. Les nouveaux comptes sont des comptes élèves : ils accèdent aux leçons publiées.</p>
          <p><strong>Mot de passe oublié</strong> : saisissez votre email et ouvrez le lien reçu. Choisissez alors un nouveau mot de passe. Si vous ne recevez rien, vérifiez le dossier spam.</p>
          <p><strong>Enseignant ou administrateur</strong> : ces rôles sont attribués par l'administrateur de WARADOU ACADEMY. Contactez-le pour changer votre rôle.</p>
          <p><strong>Problème de connexion</strong> : vérifiez l'adresse email et le mot de passe, sans espace avant ou après.</p>
        </div>
      )}
    </div>
  );
}

// ---------- Espace enseignant ----------

// Connexion d'un administrateur (email et mot de passe saisis dans l'application),
// puis liste de toutes les leçons avec leur statut de publication.
function EspaceEnseignant({ onAccueil }) {
  const [session, setSession] = useState(null);
  const [pret, setPret] = useState(false);
  const [email, setEmail] = useState("");
  const [motDePasse, setMotDePasse] = useState("");
  const [erreur, setErreur] = useState("");
  const [lecons, setLecons] = useState([]);
  const [chargement, setChargement] = useState(false);
  const [ouverte, setOuverte] = useState(null);
  const [acces, setAcces] = useState(true);
  const [recuperation, setRecuperation] = useState(false);
  const [role, setRole] = useState(null);
  const estAdmin = role === "administrateur";

  const carte = { background: "white", border: "1px solid #d9dcd8", borderRadius: "10px", padding: "14px", marginBottom: "10px" };
  const boutonPetit = { ...bouton, marginTop: "8px" };
  const champ = { display: "block", width: "100%", boxSizing: "border-box", padding: "10px", borderRadius: "8px", border: "1px solid #c9ccc8", marginBottom: "10px", fontSize: "15px" };

  useEffect(() => {
    if (!supabase) {
      setErreur("Connexion à la base non configurée.");
      setPret(true);
      return;
    }
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setPret(true);
    });
    const { data: abonnement } = supabase.auth.onAuthStateChange((evenement, s) => {
      if (evenement === "PASSWORD_RECOVERY") setRecuperation(true);
      setSession(s);
    });
    return () => abonnement.subscription.unsubscribe();
  }, []);

  async function charger() {
    setChargement(true);
    setErreur("");
    const { data, error } = await supabase
      .from("lecons")
      .select("id, numero, titre, contenu, verifiee, modules(numero, titre, parcours(nom))");
    if (error) {
      setErreur("Erreur de chargement : " + error.message);
      setLecons([]);
    } else {
      const triees = (data || []).slice().sort((a, b) => {
        const pa = a.modules?.parcours?.nom || "";
        const pb = b.modules?.parcours?.nom || "";
        if (pa !== pb) return pa.localeCompare(pb, "fr");
        const ma = a.modules?.numero ?? 0;
        const mb = b.modules?.numero ?? 0;
        if (ma !== mb) return ma - mb;
        return (a.numero ?? 0) - (b.numero ?? 0);
      });
      setAcces(triees.length > 0);
      setLecons(triees);
    }
    setChargement(false);
  }

  useEffect(() => {
    if (!session) {
      setRole(null);
      return;
    }
    supabase
      .from("profils")
      .select("role")
      .eq("id", session.user.id)
      .maybeSingle()
      .then(({ data }) => setRole(data?.role || null));
    charger();
  }, [session]);

  async function connexion(e) {
    e.preventDefault();
    setErreur("");
    const { error } = await supabase.auth.signInWithPassword({ email, password: motDePasse });
    if (error) setErreur("Connexion impossible : " + error.message);
    setMotDePasse("");
  }

  async function deconnexion() {
    await supabase.auth.signOut();
    setLecons([]);
    setOuverte(null);
  }

  async function basculer(l) {
    const nouvelEtat = !l.verifiee;
    const { error } = await supabase.from("lecons").update({ verifiee: nouvelEtat }).eq("id", l.id);
    if (error) {
      setErreur("Mise à jour impossible : " + error.message);
      return;
    }
    setLecons((liste) => liste.map((x) => (x.id === l.id ? { ...x, verifiee: nouvelEtat } : x)));
  }

  const enAttente = lecons.filter((l) => !l.verifiee).length;

  return (
    <div style={{ fontFamily: "Arial, sans-serif", background: "#f5f6f4", minHeight: "100vh", color: "#161616", display: "flex", flexDirection: "column" }}>
      <header style={{ background: vert, color: "white", padding: "20px 16px" }}>
        <button onClick={onAccueil} style={{ background: "none", border: "none", color: or, padding: 0, marginBottom: "8px", cursor: "pointer", fontSize: "15px" }}>
          ← Accueil
        </button>
        <h1 style={{ margin: 0, color: or, fontSize: "26px" }}>Espace enseignant</h1>
        {session && <p style={{ margin: "6px 0 0" }}>{enAttente} leçon(s) en attente de publication</p>}
      </header>

      <main style={{ padding: "16px", flex: 1 }}>
        {!pret && <p>Chargement...</p>}

        {pret && (!session || recuperation) && (
          <EcranConnexion recuperation={recuperation} onFin={() => setRecuperation(false)} />
        )}

        {session && !recuperation && (
          <>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px", gap: "8px", flexWrap: "wrap" }}>
              <button onClick={charger} style={bouton}>Actualiser</button>
              <button onClick={deconnexion} style={{ ...bouton, background: "#777" }}>Se déconnecter</button>
            </div>

            {erreur && <p style={{ color: "#a33" }}>{erreur}</p>}
            {chargement && <p>Chargement...</p>}
            {!chargement && !acces && (
              <p style={{ color: "#a33" }}>Accès réservé aux enseignants et aux administrateurs. Ce compte n'a pas accès aux leçons.</p>
            )}

            {lecons.map((l) => (
              <div key={l.id} style={carte}>
                <div style={{ color: "#666", fontSize: "13px" }}>
                  {l.modules?.parcours?.nom} › Module {l.modules?.numero} › Leçon {l.numero}
                </div>
                <strong>{l.titre}</strong>
                <div style={{ marginTop: "6px", fontSize: "14px", color: l.verifiee ? vert : "#a66b00" }}>
                  {l.verifiee ? "Publiée" : "En attente"}
                </div>
                <button style={boutonPetit} onClick={() => setOuverte(ouverte === l.id ? null : l.id)}>
                  {ouverte === l.id ? "Fermer l'aperçu" : "Aperçu"}
                </button>
                {estAdmin && (
                  <button style={boutonPetit} onClick={() => basculer(l)}>
                    {l.verifiee ? "Retirer de la publication" : "Publier"}
                  </button>
                )}
                {ouverte === l.id && (
                  <article style={{ marginTop: "12px", borderTop: "1px solid #e5e7e4", paddingTop: "12px" }}>
                    <div>{rendreContenu(l.contenu)}</div>
                  </article>
                )}
              </div>
            ))}
          </>
        )}
      </main>

      <footer style={{ background: vert, color: "white", padding: "16px", textAlign: "center", fontSize: "14px" }}>
        © WARADOU ACADEMY
      </footer>
    </div>
  );
}

// ---------- Administration ----------

// Liste des comptes et changement de rôle. Réservé à l'administrateur connecté
// (la connexion se fait dans l'Espace enseignant, la session est conservée).
function Administration({ onAccueil }) {
  const [session, setSession] = useState(null);
  const [pret, setPret] = useState(false);
  const [role, setRole] = useState(null);
  const [profils, setProfils] = useState([]);
  const [erreur, setErreur] = useState("");
  const [chargement, setChargement] = useState(false);

  const carte = { background: "white", border: "1px solid #d9dcd8", borderRadius: "10px", padding: "14px", marginBottom: "10px" };
  const champ = { padding: "8px", borderRadius: "8px", border: "1px solid #c9ccc8", fontSize: "15px", marginTop: "8px" };

  useEffect(() => {
    if (!supabase) {
      setErreur("Connexion à la base non configurée.");
      setPret(true);
      return;
    }
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setPret(true);
    });
    const { data: abonnement } = supabase.auth.onAuthStateChange((_evenement, s) => setSession(s));
    return () => abonnement.subscription.unsubscribe();
  }, []);

  async function charger() {
    setChargement(true);
    setErreur("");
    const { data, error } = await supabase.from("profils").select("id, nom_complet, role").order("nom_complet");
    if (error) setErreur("Erreur de chargement : " + error.message);
    else setProfils(data || []);
    setChargement(false);
  }

  useEffect(() => {
    if (!session) {
      setRole(null);
      setProfils([]);
      return;
    }
    supabase
      .from("profils")
      .select("role")
      .eq("id", session.user.id)
      .maybeSingle()
      .then(({ data }) => {
        setRole(data?.role || null);
        if (data?.role === "administrateur") charger();
      });
  }, [session]);

  async function changerRole(id, nouveauRole) {
    setErreur("");
    const { error } = await supabase.from("profils").update({ role: nouveauRole }).eq("id", id);
    if (error) setErreur("Modification impossible : " + error.message);
    else setProfils((liste) => liste.map((p) => (p.id === id ? { ...p, role: nouveauRole } : p)));
  }

  const estAdmin = role === "administrateur";

  return (
    <div style={{ fontFamily: "Arial, sans-serif", background: "#f5f6f4", minHeight: "100vh", color: "#161616", display: "flex", flexDirection: "column" }}>
      <header style={{ background: vert, color: "white", padding: "20px 16px" }}>
        <button onClick={onAccueil} style={{ background: "none", border: "none", color: or, padding: 0, marginBottom: "8px", cursor: "pointer", fontSize: "15px" }}>
          ← Accueil
        </button>
        <h1 style={{ margin: 0, color: or, fontSize: "26px" }}>Administration</h1>
        <p style={{ margin: "6px 0 0" }}>Comptes et rôles</p>
      </header>

      <main style={{ padding: "16px", flex: 1 }}>
        {!pret && <p>Chargement...</p>}
        {pret && !session && (
          <p>Connectez-vous d'abord dans l'Espace enseignant, puis revenez ici.</p>
        )}
        {pret && session && !estAdmin && role !== null && (
          <p style={{ color: "#a33" }}>Accès réservé aux administrateurs.</p>
        )}
        {erreur && <p style={{ color: "#a33" }}>{erreur}</p>}
        {chargement && <p>Chargement...</p>}

        {estAdmin && profils.map((p) => (
          <div key={p.id} style={carte}>
            <strong>{p.nom_complet || "(sans nom)"}</strong>
            <div style={{ marginTop: "6px" }}>
              <label style={{ fontSize: "14px", color: "#555" }}>Rôle : </label>
              <select
                style={champ}
                value={p.role}
                disabled={p.id === session.user.id}
                onChange={(e) => changerRole(p.id, e.target.value)}
              >
                <option value="administrateur">Administrateur</option>
                <option value="enseignant">Enseignant</option>
                <option value="eleve">Élève</option>
              </select>
              {p.id === session.user.id && (
                <div style={{ fontSize: "13px", color: "#777", marginTop: "6px" }}>Votre propre rôle ne peut pas être modifié ici.</div>
              )}
            </div>
          </div>
        ))}
      </main>

      <footer style={{ background: vert, color: "white", padding: "16px", textAlign: "center", fontSize: "14px" }}>
        © WARADOU ACADEMY
      </footer>
    </div>
  );
}

// Le contenu d'une fiche est rangé ainsi : INTRODUCTION ... CONCLUSION ...
function separerFiche(texte) {
  const morceaux = (texte || "").split(/\n\nCONCLUSION\n\n/);
  const intro = (morceaux[0] || "").replace(/^INTRODUCTION\n\n/, "");
  const conclusion = morceaux[1] || "";
  return { intro, conclusion };
}

// ---------- École numérique ----------

// Coin d'étude : secteur d'activité, puis initiative d'entrepreneuriat, puis fiches.
function EcoleNumerique({ onAccueil }) {
  const [secteurs, setSecteurs] = useState([]);
  const [parcoursListe, setParcoursListe] = useState([]);
  const [secteur, setSecteur] = useState(null);
  const [parcours, setParcours] = useState(null);
  const [fiches, setFiches] = useState([]);
  const [fiche, setFiche] = useState(null);
  const [leconsFiche, setLeconsFiche] = useState([]);
  const [leconFiche, setLeconFiche] = useState(null);
  const [chargement, setChargement] = useState(false);
  const [erreur, setErreur] = useState("");

  const page = { fontFamily: "Arial, sans-serif", background: "#f5f6f4", minHeight: "100vh", color: "#161616", display: "flex", flexDirection: "column" };
  const carte = { display: "block", width: "100%", textAlign: "left", background: "white", border: "none", borderRadius: "10px", padding: "16px", marginBottom: "10px", cursor: "pointer", fontSize: "17px", color: "#161616" };

  useEffect(() => {
    supabase.from("secteurs").select("*").order("ordre").then(({ data, error }) => {
      if (error) setErreur("Erreur de chargement : " + error.message);
      else setSecteurs(data || []);
    });
    supabase.from("parcours").select("*").order("ordre").then(({ data }) => setParcoursListe(data || []));
  }, []);

  async function choisirParcours(p) {
    setParcours(p);
    setFiche(null);
    setChargement(true);
    setErreur("");
    const { data, error } = await supabase
      .from("fiches")
      .select("*")
      .eq("secteur_id", secteur.id)
      .eq("parcours_id", p.id)
      .order("ordre");
    if (error) setErreur("Erreur de chargement : " + error.message);
    else setFiches(data || []);
    setChargement(false);
  }

  async function choisirFiche(f) {
    setFiche(f);
    setLeconFiche(null);
    setChargement(true);
    setErreur("");
    const { data, error } = await supabase.from("lecons_fiche").select("*").eq("fiche_id", f.id).order("numero");
    if (error) setErreur("Erreur de chargement : " + error.message);
    else setLeconsFiche(data || []);
    setChargement(false);
  }

  function retour() {
    if (leconFiche) setLeconFiche(null);
    else if (fiche) setFiche(null);
    else if (parcours) setParcours(null);
    else if (secteur) setSecteur(null);
  }

  const fil = [secteur?.nom, parcours?.nom].filter(Boolean).join(" › ");

  return (
    <div style={page}>
      <header style={{ background: vert, color: "white", padding: "20px 16px" }}>
        {(secteur || fiche)
          ? <button onClick={retour} style={{ background: "none", border: "none", color: or, padding: 0, marginBottom: "8px", cursor: "pointer", fontSize: "15px" }}>← Retour</button>
          : <button onClick={onAccueil} style={{ background: "none", border: "none", color: or, padding: 0, marginBottom: "8px", cursor: "pointer", fontSize: "15px" }}>← Accueil</button>}
        <h1 style={{ margin: 0, color: or, fontSize: "26px" }}>École numérique</h1>
        <p style={{ margin: "6px 0 0" }}>{fil || "Choisissez un secteur d'activité."}</p>
      </header>

      <main style={{ padding: "20px", flex: 1 }}>
        {erreur && <p style={{ color: "#a33" }}>{erreur}</p>}
        {chargement && <p>Chargement...</p>}

        {!secteur && secteurs.map((s) => (
          <button key={s.id} style={carte} onClick={() => setSecteur(s)}>
            <strong>{s.nom}</strong>
            {s.description && <><br /><span style={{ color: "#666", fontSize: "14px" }}>{s.description}</span></>}
          </button>
        ))}

        {secteur && !parcours && parcoursListe.map((p) => (
          <button key={p.id} style={carte} onClick={() => choisirParcours(p)}>
            <strong>{p.nom}</strong>
            {p.description && <><br /><span style={{ color: "#666", fontSize: "14px" }}>{p.description}</span></>}
          </button>
        ))}

        {secteur && parcours && !fiche && !chargement && (
          fiches.length === 0
            ? <p>Aucune fiche pour ce secteur et cette initiative pour le moment.</p>
            : fiches.map((f) => (
              <button key={f.id} style={carte} onClick={() => choisirFiche(f)}>
                <strong>{f.titre}</strong>
                {!f.verifiee && <><br /><span style={{ color: "#a66b00", fontSize: "14px" }}>En attente de publication</span></>}
              </button>
            ))
        )}

        {fiche && !leconFiche && !chargement && separerFiche(fiche.contenu).intro && (
          <details style={{ background: "white", borderRadius: "10px", padding: "16px", marginBottom: "12px" }}>
            <summary style={{ cursor: "pointer", color: vert, fontWeight: "bold", fontSize: "17px" }}>
              Introduction de la fiche
            </summary>
            <div style={{ marginTop: "10px" }}>{rendreContenu(separerFiche(fiche.contenu).intro)}</div>
          </details>
        )}

        {fiche && !leconFiche && !chargement && (
          leconsFiche.length === 0
            ? <p>Aucune leçon pour cette fiche pour le moment.</p>
            : leconsFiche.map((l) => (
              <button key={l.id} style={carte} onClick={() => setLeconFiche(l)}>
                <span style={{ color: "#666", fontSize: "14px" }}>Leçon {l.numero}</span><br />
                <strong>{l.titre}</strong>
                {!l.verifiee && <><br /><span style={{ color: "#a66b00", fontSize: "14px" }}>En attente de publication</span></>}
              </button>
            ))
        )}

        {fiche && !leconFiche && !chargement && separerFiche(fiche.contenu).conclusion && (
          <article style={{ background: "white", borderRadius: "10px", padding: "20px", marginTop: "12px" }}>
            <h3 style={{ marginTop: 0, color: vert }}>Conclusion de la fiche</h3>
            <div>{rendreContenu(separerFiche(fiche.contenu).conclusion)}</div>
          </article>
        )}

        {leconFiche && (
          <article style={{ background: "white", borderRadius: "10px", padding: "20px" }}>
            <h2 style={{ marginTop: 0 }}>{leconFiche.titre}</h2>
            <div>{rendreContenu(leconFiche.contenu)}</div>
          </article>
        )}
      </main>

      <footer style={{ background: vert, color: "white", padding: "16px", textAlign: "center", fontSize: "14px" }}>
        © WARADOU ACADEMY
      </footer>
    </div>
  );
}

// ---------- Application ----------

export default function App() {
  const [service, setService] = useState(null);
  const [session, setSession] = useState(null);
  const [pret, setPret] = useState(false);
  const [recuperation, setRecuperation] = useState(false);

  useEffect(() => {
    if (!supabase) {
      setPret(true);
      return;
    }
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setPret(true);
    });
    const { data: abonnement } = supabase.auth.onAuthStateChange((evenement, s) => {
      if (evenement === "PASSWORD_RECOVERY") setRecuperation(true);
      setSession(s);
    });
    return () => abonnement.subscription.unsubscribe();
  }, []);

  // Lien de réinitialisation reçu par email : on demande le nouveau mot de passe
  if (recuperation) {
    return (
      <div style={{ fontFamily: "Arial, sans-serif", padding: "16px", minHeight: "100vh", background: "#f5f6f4" }}>
        <EcranConnexion recuperation onFin={() => setRecuperation(false)} />
      </div>
    );
  }

  if (service === "elearning") {
    if (!pret) return <p style={{ padding: "20px" }}>Chargement...</p>;
    if (!session) {
      return (
        <div style={{ fontFamily: "Arial, sans-serif", padding: "16px", minHeight: "100vh", background: "#f5f6f4" }}>
          <button
            onClick={() => setService(null)}
            style={{ background: "none", border: "none", color: vert, padding: 0, marginBottom: "12px", cursor: "pointer", fontSize: "15px" }}
          >
            ← Retour à l'accueil
          </button>
          <h2 style={{ marginTop: 0 }}>E-learning</h2>
          <p>Connectez-vous ou créez un compte pour accéder aux cours.</p>
          <EcranConnexion recuperation={false} onFin={() => {}} />
        </div>
      );
    }
    return <Cours onAccueil={() => setService(null)} />;
  }

  if (service === "enseignants") {
    return <EspaceEnseignant onAccueil={() => setService(null)} />;
  }

  if (service === "administration") {
    return <Administration onAccueil={() => setService(null)} />;
  }

  if (service === "ecole") {
    if (!pret) return <p style={{ padding: "20px" }}>Chargement...</p>;
    if (!session) {
      return (
        <div style={{ fontFamily: "Arial, sans-serif", padding: "16px", minHeight: "100vh", background: "#f5f6f4" }}>
          <button
            onClick={() => setService(null)}
            style={{ background: "none", border: "none", color: vert, padding: 0, marginBottom: "12px", cursor: "pointer", fontSize: "15px" }}
          >
            ← Retour à l'accueil
          </button>
          <h2 style={{ marginTop: 0 }}>École numérique</h2>
          <p>Connectez-vous ou créez un compte pour accéder aux fiches.</p>
          <EcranConnexion recuperation={false} onFin={() => {}} />
        </div>
      );
    }
    return <EcoleNumerique onAccueil={() => setService(null)} />;
  }

  const actuel = services.find((s) => s.id === service);

  return (
    <div style={pageBlanche}>
      <header style={entete}>
        <img src="/logo.png" alt="WARADOU ACADEMY" style={{ display: "block", width: "min(320px, 80%)", margin: "0 auto" }} />
      </header>

      <main style={{ padding: "16px", flex: 1 }}>
        {!actuel && (
          <>
            <div style={{ textAlign: "center", margin: "4px 0 12px", color: "#999" }}>
              <ArrowDown size={22} />
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
              {services.map((s) => {
                const Icone = s.icone;
                return (
                  <button
                    key={s.id}
                    onClick={() => setService(s.id)}
                    style={{
                      background: "#fff",
                      border: "1px solid #d9dcd8",
                      borderRadius: "12px",
                      padding: "14px",
                      textAlign: "left",
                      color: "#161616",
                      cursor: "pointer",
                      minHeight: "130px",
                      boxShadow: "0 1px 3px rgba(0,0,0,0.06)",
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: "8px", color: vert }}>
                      <Icone size={24} strokeWidth={1.8} />
                      <span style={{ color: "#777", fontSize: "15px" }}>{s.num}</span>
                    </div>
                    <div style={{ fontSize: "18px", fontWeight: "bold", marginTop: "10px" }}>{s.titre}</div>
                    <div style={{ color: "#666", fontSize: "14px", marginTop: "6px" }}>{s.desc}</div>
                  </button>
                );
              })}
            </div>
          </>
        )}

        {actuel && (
          <div style={{ background: "#f5f6f4", borderRadius: "12px", padding: "20px" }}>
            <button
              onClick={() => setService(null)}
              style={{ background: "none", border: "none", color: vert, padding: 0, marginBottom: "10px", cursor: "pointer", fontSize: "15px", display: "flex", alignItems: "center", gap: "6px" }}
            >
              <ArrowLeft size={16} /> Retour à l'accueil
            </button>
            <h2 style={{ marginTop: 0 }}>{actuel.titre}</h2>
            <p>Ce service sera disponible prochainement.</p>
          </div>
        )}
      </main>

      <footer style={pied}>© WARADOU ACADEMY</footer>
    </div>
  );
}

// Navigation : parcours → modules → leçons
function Cours({ onAccueil }) {
  const [parcoursListe, setParcoursListe] = useState([]);
  const [modules, setModules] = useState([]);
  const [lecons, setLecons] = useState([]);
  const [parcours, setParcours] = useState(null);
  const [module, setModule] = useState(null);
  const [lecon, setLecon] = useState(null);
  const [chargement, setChargement] = useState(false);
  const [erreur, setErreur] = useState("");

  const page = { fontFamily: "Arial, sans-serif", background: "#f5f6f4", minHeight: "100vh", color: "#161616", display: "flex", flexDirection: "column" };
  const carte = { display: "block", width: "100%", textAlign: "left", background: "white", border: "none", borderRadius: "10px", padding: "16px", marginBottom: "10px", cursor: "pointer", fontSize: "17px", color: "#161616" };
  const lien = { background: "none", border: "none", color: or, padding: 0, marginBottom: "8px", cursor: "pointer", fontSize: "15px" };

  async function charger(requete, setter) {
    setChargement(true);
    setErreur("");
    const { data, error } = await requete;
    if (error) setErreur("Erreur de chargement : " + error.message);
    else setter(data || []);
    setChargement(false);
  }

  useEffect(() => {
    if (!supabase) {
      setErreur("Connexion à la base non configurée (variables Supabase manquantes).");
      return;
    }
    charger(supabase.from("parcours").select("*").order("ordre"), setParcoursListe);
  }, []);

  function choisirParcours(p) {
    setParcours(p);
    setModule(null);
    setLecon(null);
    charger(supabase.from("modules").select("*").eq("parcours_id", p.id).order("numero"), setModules);
  }

  function choisirModule(m) {
    setModule(m);
    setLecon(null);
    charger(
      supabase.from("lecons").select("*").eq("module_id", m.id).eq("verifiee", true).order("numero"),
      setLecons
    );
  }

  function retour() {
    if (lecon) setLecon(null);
    else if (module) setModule(null);
    else if (parcours) setParcours(null);
  }

  const fil = [
    parcours?.nom,
    module ? `Module ${module.numero} : ${module.titre}` : null,
  ].filter(Boolean).join(" › ");

  return (
    <div style={page}>
      <header style={{ background: vert, color: "white", padding: "20px 16px" }}>
        {(parcours || lecon)
          ? <button onClick={retour} style={lien}>← Retour</button>
          : <button onClick={onAccueil} style={lien}>← Accueil</button>}
        <h1 style={{ margin: 0, color: or, fontSize: "26px" }}>E-learning</h1>
        <p style={{ margin: "6px 0 0" }}>{fil || "Choisissez un parcours pour commencer."}</p>
      </header>

      <main style={{ padding: "20px", flex: 1 }}>
        {chargement && <p>Chargement...</p>}
        {erreur && <p style={{ color: "#a33" }}>{erreur}</p>}

        {!parcours && !chargement && parcoursListe.map((p) => (
          <button key={p.id} style={carte} onClick={() => choisirParcours(p)}>
            <strong>{p.nom}</strong>
            {p.description && <><br /><span style={{ color: "#666", fontSize: "14px" }}>{p.description}</span></>}
          </button>
        ))}

        {parcours && !module && !chargement && (
          modules.length === 0
            ? <p>Aucun module pour ce parcours pour le moment.</p>
            : modules.map((m) => (
              <button key={m.id} style={carte} onClick={() => choisirModule(m)}>
                <span style={{ color: "#666", fontSize: "14px" }}>Module {m.numero}</span><br />
                <strong>{m.titre}</strong>
              </button>
            ))
        )}

        {module && !lecon && !chargement && (
          lecons.length === 0
            ? <p>Aucune leçon publiée pour ce module pour le moment.</p>
            : lecons.map((l) => (
              <button key={l.id} style={carte} onClick={() => setLecon(l)}>
                <span style={{ color: "#666", fontSize: "14px" }}>Leçon {l.numero}</span><br />
                <strong>{l.titre}</strong>
              </button>
            ))
        )}

        {lecon && (
          <article style={{ background: "white", borderRadius: "10px", padding: "20px" }}>
            <h2 style={{ marginTop: 0 }}>{lecon.titre}</h2>
            <div>{rendreContenu(lecon.contenu)}</div>
          </article>
        )}
      </main>

      <footer style={{ background: vert, color: "white", padding: "16px", textAlign: "center", fontSize: "14px" }}>
        © WARADOU ACADEMY
      </footer>
    </div>
  );
}
