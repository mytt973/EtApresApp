import { useEffect, useMemo, useRef, useState } from "react";

/**
 * Test d'orientation "Et Après ?" — 8 questions, scoring sur 12 secteurs.
 *
 * Les questions sont chargées depuis l'API locale (GET /api/questions).
 * Un jeu de secours est intégré pour que le test reste utilisable même si
 * le serveur est momentanément indisponible.
 *
 * Lorsque la personne est connectée, chaque résultat terminé est enregistré
 * dans son espace via /api/me/quiz-sessions.
 */
const FALLBACK_QUESTIONS = [
  {
    id: "q1",
    question: "Dans quel environnement te sens-tu le plus à l'aise ?",
    options: [
      { text: "Devant un ordinateur, à créer ou résoudre des énigmes", icon: "💻", sectors: ["tech", "marketing", "creation"] },
      { text: "Au contact direct des gens, à aider, conseiller ou accueillir", icon: "🤝", sectors: ["sante", "commerce", "hotellerie"] },
      { text: "Sur le terrain, en mouvement, à fabriquer ou réparer", icon: "🛠️", sectors: ["artisanat", "industrie", "logistique"] },
      { text: "En pleine nature, au contact des animaux ou de l'environnement", icon: "🌿", sectors: ["environnement", "artisanat"] },
    ],
  },
  {
    id: "q2",
    question: "Qu'est-ce qui te procure le plus de fierté à la fin d'une journée ?",
    options: [
      { text: "Avoir imaginé un visuel, une vidéo ou un concept original", icon: "🎨", sectors: ["creation", "marketing"] },
      { text: "Avoir été utile à quelqu'un ou défendu une cause juste", icon: "❤️", sectors: ["sante", "droit", "hotellerie"] },
      { text: "Avoir organisé un projet carré, chiffré ou bien planifié", icon: "📊", sectors: ["admin", "droit", "logistique"] },
      { text: "Avoir construit ou réparé quelque chose de concret de mes mains", icon: "🔨", sectors: ["artisanat", "industrie", "environnement"] },
    ],
  },
  {
    id: "q3",
    question: "Si tu devais lancer un projet avec des amis, quel rôle prendrais-tu ?",
    options: [
      { text: "Je crée le site web, l'appli ou la partie technique", icon: "⚡", sectors: ["tech", "industrie"] },
      { text: "Je gère la communication, les réseaux et l'image", icon: "📱", sectors: ["marketing", "creation", "commerce"] },
      { text: "Je m'occupe du budget, des règles et de l'organisation", icon: "🗂️", sectors: ["admin", "droit", "logistique"] },
      { text: "Je coordonne l'équipe sur le terrain et j'accueille le public", icon: "🌟", sectors: ["hotellerie", "commerce", "sante"] },
    ],
  },
  {
    id: "q4",
    question: "Quel type de stage te tente le plus pour commencer ?",
    options: [
      { text: "Un stage court d'observation (1-2 semaines) pour voir l'envers du décor", icon: "👀", sectors: ["droit", "sante", "artisanat"] },
      { text: "Une immersion créative ou digitale pour tester mes idées", icon: "🚀", sectors: ["tech", "creation", "marketing"] },
      { text: "Un stage dynamique au contact d'une équipe et de clients", icon: "💬", sectors: ["commerce", "hotellerie", "admin"] },
      { text: "Une expérience concrète en atelier, chantier ou extérieur", icon: "🌱", sectors: ["environnement", "industrie", "logistique"] },
    ],
  },
  {
    id: "q5",
    question: "Comment apprends-tu le mieux ?",
    options: [
      { text: "En testant, en manipulant et en recommençant", icon: "🧪", sectors: ["tech", "artisanat", "industrie"] },
      { text: "En observant et en posant des questions à des professionnels", icon: "🧐", sectors: ["sante", "droit", "hotellerie"] },
      { text: "En lisant, en analysant et en structurant les informations", icon: "📚", sectors: ["admin", "droit", "environnement"] },
      { text: "En créant, en présentant et en échangeant avec les autres", icon: "🎤", sectors: ["creation", "marketing", "commerce"] },
    ],
  },
  {
    id: "q6",
    question: "Quel cadre de travail t'attire le plus ?",
    options: [
      { text: "Un bureau calme avec une équipe projet", icon: "🖥️", sectors: ["tech", "admin", "marketing"] },
      { text: "Un lieu de soin, d'accueil ou de service", icon: "🏥", sectors: ["sante", "hotellerie", "commerce"] },
      { text: "Un atelier, un chantier ou une usine", icon: "🔧", sectors: ["artisanat", "industrie", "logistique"] },
      { text: "Le plein air, au contact du vivant", icon: "🌳", sectors: ["environnement", "artisanat", "logistique"] },
    ],
  },
  {
    id: "q7",
    question: "Quelle mission te parlerait le plus ?",
    options: [
      { text: "Protéger, soigner ou accompagner des personnes", icon: "🫶", sectors: ["sante", "environnement", "droit"] },
      { text: "Conseiller, vendre ou accueillir du public", icon: "🛍️", sectors: ["commerce", "hotellerie", "marketing"] },
      { text: "Construire, fabriquer ou réparer des choses utiles", icon: "🔨", sectors: ["artisanat", "industrie", "logistique"] },
      { text: "Organiser, gérer ou sécuriser un projet", icon: "📋", sectors: ["admin", "droit", "tech"] },
    ],
  },
  {
    id: "q8",
    question: "Quel est ton rapport aux autres dans un groupe ?",
    options: [
      { text: "Je rassure et j'aide ceux qui en ont besoin", icon: "🤝", sectors: ["sante", "hotellerie", "droit"] },
      { text: "Je convaincs et je négocie pour faire avancer le projet", icon: "🗣️", sectors: ["commerce", "marketing", "droit"] },
      { text: "Je coordonne, je planifie et je répartis les tâches", icon: "🗓️", sectors: ["admin", "logistique", "industrie"] },
      { text: "J'apporte les idées et je donne l'énergie créative", icon: "💡", sectors: ["creation", "marketing", "tech"] },
    ],
  },
];

const FALLBACK_SECTORS = [
  { id: "tech", title: "Informatique, Tech et Numérique", icon: "💻", jobs: ["Développeur web/logiciel", "Administrateur systèmes et réseaux", "Analyste cybersécurité"] },
  { id: "commerce", title: "Commerce, Vente et Relation Client", icon: "🛍️", jobs: ["Conseiller de vente en magasin", "Commercial B2B", "Chargé de clientèle"] },
  { id: "marketing", title: "Marketing, Communication et Médias", icon: "📢", jobs: ["Community manager", "Chargé de communication", "Journaliste"] },
  { id: "creation", title: "Création, Design et Culture", icon: "🎨", jobs: ["Graphiste", "Architecte d'intérieur", "Styliste"] },
  { id: "admin", title: "Administration, Gestion et Finance", icon: "📊", jobs: ["Assistant administratif", "Comptable", "Contrôleur de gestion"] },
  { id: "droit", title: "Droit et Justice", icon: "⚖️", jobs: ["Juriste d'entreprise", "Assistant de cabinet d'avocats", "Clerc de notaire"] },
  { id: "sante", title: "Santé, Paramédical et Social", icon: "🩺", jobs: ["Infirmier", "Kinésithérapeute", "Éducateur spécialisé"] },
  { id: "artisanat", title: "Artisanat et Métiers manuels", icon: "🛠️", jobs: ["Boulanger-pâtissier", "Menuisier", "Mécanicien automobile"] },
  { id: "hotellerie", title: "Hôtellerie, Restauration et Tourisme", icon: "🍽️", jobs: ["Cuisinier", "Serveur", "Réceptionniste d'hôtel"] },
  { id: "industrie", title: "Industrie, Ingénierie et BTP", icon: "🏗️", jobs: ["Conducteur de travaux", "Ingénieur méthode/qualité", "Technicien de maintenance"] },
  { id: "logistique", title: "Logistique, Transport et Supply Chain", icon: "🚚", jobs: ["Préparateur de commandes", "Gestionnaire de stocks", "Coordinateur logistique"] },
  { id: "environnement", title: "Environnement, Agriculture et Monde animal", icon: "🌿", jobs: ["Auxiliaire vétérinaire", "Soigneur animalier", "Paysagiste"] },
];

const SECTORS =
  typeof window !== "undefined" && Array.isArray(window.SECTORS_DATA) && window.SECTORS_DATA.length
    ? window.SECTORS_DATA
    : FALLBACK_SECTORS;

const INITIAL_QUESTIONS =
  typeof window !== "undefined" && Array.isArray(window.QUIZ_QUESTIONS) && window.QUIZ_QUESTIONS.length
    ? window.QUIZ_QUESTIONS
    : FALLBACK_QUESTIONS;

/** Calcule le classement des secteurs à partir des réponses. */
function getRecommendations(answers, questions) {
  const scores = {};

  answers.forEach((optionIndex, questionIndex) => {
    const option = questions[questionIndex]?.options?.[optionIndex];
    option?.sectors?.forEach((sectorId) => {
      scores[sectorId] = (scores[sectorId] || 0) + 1;
    });
  });

  const ranked = Object.entries(scores)
    .sort((a, b) => b[1] - a[1])
    .map(([id]) => SECTORS.find((sector) => sector.id === id))
    .filter(Boolean);

  // Complète avec les autres secteurs si moins de 3 résultats.
  SECTORS.forEach((sector) => {
    if (ranked.length < 3 && !ranked.includes(sector)) ranked.push(sector);
  });

  return ranked.slice(0, 3);
}

/** Pitch personnalisé : visible une fois le test terminé et la personne connectée. */
function Pitch({ answers, topSectorTitle }) {
  const [copyState, setCopyState] = useState("idle");
  const auth = window.EtApresAuth;
  const pitch = window.EtApresPitch;
  if (!auth || !pitch) return null;

  if (!auth.isLoggedIn()) {
    return (
      <section className="q-pitch is-locked">
        <h4 className="q-pitch-title">Ton pitch personnalisé t'attend</h4>
        <p className="q-pitch-help">
          Connecte-toi pour obtenir un texte de présentation écrit à partir de tes réponses.
        </p>
        <button type="button" className="q-pitch-btn" onClick={() => window.openAuthModal?.("login")}>
          Voir mon pitch
        </button>
      </section>
    );
  }

  const text = pitch.build(auth.getUser(), { answers, topSectorTitle });
  if (!text) return null;

  return (
    <section className="q-pitch">
      <h4 className="q-pitch-title">Ton pitch personnalisé</h4>
      <p className="q-pitch-help">Écrit à partir de tes réponses, pour te présenter à une entreprise.</p>
      <p className="q-pitch-text">{text}</p>
      <button
        type="button"
        className="q-pitch-btn"
        onClick={async () => setCopyState((await pitch.copy(text)) ? "ok" : "error")}
      >
        Copier mon pitch
      </button>
      <span className="q-pitch-status" role="status">
        {copyState === "ok" && "Pitch copié !"}
        {copyState === "error" && "Copie impossible : sélectionne le texte à la main."}
      </span>
    </section>
  );
}

function Questionnaire() {
  const [questions, setQuestions] = useState(INITIAL_QUESTIONS);
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState([]);
  const [advancing, setAdvancing] = useState(false);
  const [saveState, setSaveState] = useState("idle");
  const [authEpoch, setAuthEpoch] = useState(0);

  const headingRef = useRef(null);
  const timerRef = useRef(null);
  const savedKeyRef = useRef(null);

  const total = questions.length;
  const isDone = step >= total;
  const recommendations = useMemo(() => getRecommendations(answers, questions), [answers, questions]);
  const progress = isDone ? 100 : Math.round(((step + 1) / total) * 100);

  // Charge les questions de référence depuis le serveur local.
  useEffect(() => {
    let active = true;
    const auth = typeof window !== "undefined" ? window.EtApresAuth : null;

    if (!auth || typeof auth.getQuestions !== "function") return undefined;

    auth
      .getQuestions()
      .then((items) => {
        if (!active) return;
        if (Array.isArray(items) && items.length) setQuestions(items);
      })
      .catch(() => {
        /* Le jeu de secours intégré reste utilisé. */
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => () => clearTimeout(timerRef.current), []);

  // Une connexion/déconnexion doit permettre de (re)sauvegarder le résultat.
  useEffect(() => {
    const onAuthChange = () => {
      savedKeyRef.current = null;
      setAuthEpoch((value) => value + 1);
    };
    window.addEventListener("etapres:authchange", onAuthChange);
    return () => window.removeEventListener("etapres:authchange", onAuthChange);
  }, []);

  useEffect(() => {
    headingRef.current?.focus({ preventScroll: false });
  }, [step]);

  // Enregistre le résultat dans l'espace de la personne connectée.
  useEffect(() => {
    if (!isDone || !recommendations.length) return undefined;

    const key = `${answers.join("-")}|${recommendations.map((sector) => sector.id).join(",")}`;
    if (savedKeyRef.current === key) return undefined;
    savedKeyRef.current = key;

    const auth = typeof window !== "undefined" ? window.EtApresAuth : null;
    if (!auth || typeof auth.saveQuizSession !== "function" || !auth.isLoggedIn()) {
      setSaveState("auth");
      return undefined;
    }

    let cancelled = false;
    setSaveState("saving");

    auth
      .saveQuizSession({
        answers,
        recommendations: recommendations.map((sector) => sector.id),
        topSector: recommendations[0]?.id || "",
        topSectorTitle: recommendations[0]?.title || "",
      })
      .then(() => {
        if (!cancelled) setSaveState("saved");
      })
      .catch(() => {
        if (!cancelled) setSaveState("error");
      });

    return () => {
      cancelled = true;
    };
  }, [isDone, answers, recommendations, authEpoch]);

  const choose = (optionIndex) => {
    if (advancing) return;

    setAnswers((previous) => {
      const next = [...previous];
      next[step] = optionIndex;
      return next;
    });
    setAdvancing(true);

    timerRef.current = setTimeout(() => {
      setAdvancing(false);
      setStep((current) => Math.min(current + 1, total));
    }, 200);
  };

  const goBack = () => {
    clearTimeout(timerRef.current);
    setAdvancing(false);
    setStep((current) => Math.max(current - 1, 0));
  };

  const restart = () => {
    clearTimeout(timerRef.current);
    setAdvancing(false);
    savedKeyRef.current = null;
    setSaveState("idle");
    setAnswers([]);
    setStep(0);
  };

  const openSector = (sectorId) => {
    if (typeof window.openSectorModal === "function") {
      window.openSectorModal(sectorId);
    }
  };

  const seeStages = (event, sectorId) => {
    if (typeof window.filterStagesBySector === "function") {
      window.filterStagesBySector(sectorId);
    } else {
      event.preventDefault();
    }
  };

  const question = questions[step];

  return (
    <div className="q">
      <div className="q-progress-wrap">
        <div className="q-progress-meta">
          <span>{isDone ? "Résultat personnalisé prêt !" : `Question ${step + 1} sur ${total}`}</span>
          <span>{progress}%</span>
        </div>
        <div
          className="q-progress"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progress}
          aria-valuetext={isDone ? "Terminé" : `Question ${step + 1} sur ${total}`}
          aria-label="Progression du test d'orientation"
        >
          <span className="q-progress-bar" style={{ width: `${progress}%` }} />
        </div>
      </div>

      {!isDone && question && (
        <div className="q-step" key={step}>
          <div className="q-step-head">
            <p className="q-eyebrow">
              Étape {step + 1} / {total}
              <span aria-hidden="true"> · </span>
              1 min
            </p>
            <h3 className="q-question" tabIndex={-1} ref={headingRef}>
              {question.question}
            </h3>
            <p className="q-help">Réponds spontanément : il n'y a pas de mauvaise réponse.</p>
          </div>

          <div className="q-options" role="group" aria-label={question.question}>
            {question.options.map((option, index) => {
              const selected = answers[step] === index;
              return (
                <button
                  key={option.text}
                  type="button"
                  className={`q-option${selected ? " is-selected" : ""}`}
                  onClick={() => choose(index)}
                  disabled={advancing}
                  aria-pressed={selected}
                >
                  <span className="q-option-icon" aria-hidden="true">
                    {option.icon}
                  </span>
                  <span className="q-option-text">{option.text}</span>
                  <span className={`q-option-check${selected ? " is-on" : ""}`} aria-hidden="true">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M20 6 9 17l-5-5" />
                    </svg>
                  </span>
                </button>
              );
            })}
          </div>

          <div className="q-nav">
            {step > 0 ? (
              <button type="button" className="q-back" onClick={goBack}>
                <span aria-hidden="true">←</span> Question précédente
              </button>
            ) : (
              <span className="q-nav-note">Sans inscription · Résultat immédiat</span>
            )}
          </div>
        </div>
      )}

      {isDone && (
        <div className="q-results">
          <div className="q-results-head">
            <span className="q-badge">Tes univers compatibles</span>
            <h3 className="q-question" tabIndex={-1} ref={headingRef}>
              Voici ce qui pourrait te faire vibrer !
            </h3>
            <p className="q-help">
              Clique sur un univers pour découvrir ses métiers ou filtre directement les stages associés.
            </p>

            {saveState === "saving" && (
              <p className="q-save-note" role="status">
                Enregistrement de ton résultat dans ton espace…
              </p>
            )}
            {saveState === "saved" && (
              <p className="q-save-note is-ok" role="status">
                Résultat enregistré. Retrouve-le dans <a href="mon-espace.html">mon espace</a>.
              </p>
            )}
            {saveState === "auth" && (
              <p className="q-save-note">
                <button
                  type="button"
                  onClick={() => {
                    if (typeof window.openAuthModal === "function") window.openAuthModal("login");
                  }}
                >
                  Connecte-toi
                </button>{" "}
                pour sauvegarder ce résultat dans ton espace.
              </p>
            )}
            {saveState === "error" && (
              <p className="q-save-note is-error" role="alert">
                Impossible d'enregistrer le résultat. Vérifie que le serveur est bien lancé (<strong>npm start</strong>).
              </p>
            )}
          </div>

          <ul className="q-results-grid">
            {recommendations.map((sector, index) => (
              <li className={`q-result${index === 0 ? " is-top" : ""}`} key={sector.id}>
                <div className="q-result-top">
                  <span className="q-result-icon" aria-hidden="true">
                    {sector.icon}
                  </span>
                  {index === 0 && <span className="q-top-badge">Top affinité</span>}
                </div>
                <h4 className="q-result-title">{sector.title}</h4>
                <p className="q-result-ex">Ex : {sector.jobs.slice(0, 3).join(", ")}…</p>
                <button type="button" className="q-result-btn" onClick={() => openSector(sector.id)}>
                  Explorer les métiers
                </button>
              </li>
            ))}
          </ul>

          <Pitch answers={answers} topSectorTitle={recommendations[0]?.title || ""} />

          <div className="q-result-actions">
            <a
              href="#stages"
              className="q-cta"
              onClick={(event) => seeStages(event, recommendations[0].id)}
            >
              Voir les stages dans « {recommendations[0].title} »
            </a>
            <button type="button" className="q-restart" onClick={restart}>
              Refaire le test
            </button>
          </div>

          <button type="button" className="q-review" onClick={goBack}>
            Une réponse à changer ? Revoir les questions
          </button>
        </div>
      )}
    </div>
  );
}

export default Questionnaire;
