/**
 * Et Après ? — pitch personnalisé.
 *
 * Construit un texte de présentation à la première personne à partir des
 * réponses au test d'orientation et du profil. Utilisé par le questionnaire
 * (après le test) et par mon-espace.html (dernier test enregistré).
 *
 * Les phrases suivent l'ordre des questions et des options de
 * GET /api/questions : toute modification du test doit être reportée ici.
 * Les textes évitent volontairement les accords genrés.
 */
(function () {
  "use strict";

  var PHRASES = [
    // q1 — environnement
    [
      "Je me sens à l'aise devant un ordinateur, à créer ou à résoudre des énigmes.",
      "Je me sens à l'aise au contact des gens, pour aider, conseiller ou accueillir.",
      "Je me sens à l'aise sur le terrain, en mouvement, à fabriquer ou à réparer.",
      "Je me sens à l'aise en pleine nature, au contact des animaux et de l'environnement.",
    ],
    // q2 — fierté
    [
      "Ma plus grande fierté, c'est d'imaginer un visuel, une vidéo ou un concept original.",
      "Ma plus grande fierté, c'est d'être utile à quelqu'un ou de défendre une cause juste.",
      "Ma plus grande fierté, c'est de mener un projet carré et bien planifié.",
      "Ma plus grande fierté, c'est de construire ou de réparer quelque chose de mes mains.",
    ],
    // q3 — rôle dans un projet
    [
      "Dans un projet, je prends en charge la partie technique, comme le site web ou l'appli.",
      "Dans un projet, je gère la communication, les réseaux et l'image.",
      "Dans un projet, je m'occupe du budget, des règles et de l'organisation.",
      "Dans un projet, je coordonne l'équipe sur le terrain et j'accueille le public.",
    ],
    // q4 — type de stage (les dates éventuelles sont ajoutées à la fin)
    [
      "Pour commencer, je cherche un stage court d'observation, pour découvrir l'envers du décor",
      "Pour commencer, je cherche une immersion créative ou digitale, pour tester mes idées",
      "Pour commencer, je cherche un stage dynamique, au contact d'une équipe et de clients",
      "Pour commencer, je cherche une expérience concrète, en atelier, sur un chantier ou en extérieur",
    ],
    // q5 — apprentissage
    [
      "J'apprends surtout en testant, en manipulant et en recommençant.",
      "J'apprends surtout en observant et en posant des questions aux professionnels.",
      "J'apprends surtout en lisant, en analysant et en structurant les informations.",
      "J'apprends surtout en créant, en présentant et en échangeant avec les autres.",
    ],
    // q6 — cadre de travail
    [
      "Le cadre qui m'attire : un bureau calme, avec une équipe projet.",
      "Le cadre qui m'attire : un lieu de soin, d'accueil ou de service.",
      "Le cadre qui m'attire : un atelier, un chantier ou une usine.",
      "Le cadre qui m'attire : le plein air, au contact du vivant.",
    ],
    // q7 — mission
    [
      "J'ai envie de protéger, de soigner ou d'accompagner des personnes.",
      "J'ai envie de conseiller, de vendre ou d'accueillir du public.",
      "J'ai envie de construire, de fabriquer ou de réparer des choses utiles.",
      "J'ai envie d'organiser, de gérer ou de sécuriser des projets.",
    ],
    // q8 — place dans un groupe
    [
      "En équipe, je rassure et j'aide ceux qui en ont besoin.",
      "En équipe, je sais convaincre et négocier pour faire avancer les choses.",
      "En équipe, je planifie et je répartis les tâches.",
      "En équipe, j'apporte des idées et de l'énergie créative.",
    ],
  ];

  function formatDay(value) {
    var parts = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value || "");
    if (!parts) return "";
    return new Date(+parts[1], +parts[2] - 1, +parts[3]).toLocaleDateString("fr-FR", {
      day: "numeric",
      month: "long",
      year: "numeric",
    }).replace(/^1 /, "1er ");
  }

  function stageDates(user) {
    var start = formatDay(user.stageStartDate);
    var end = formatDay(user.stageEndDate);
    if (start && end) return ", du " + start + " au " + end;
    if (start) return ", à partir du " + start;
    return "";
  }

  /**
   * @param {object|null} user  Profil public (prénom, nom, ville, diplôme, dates).
   * @param {{answers: number[], topSectorTitle: string}} quiz
   * @returns {string} Le pitch, ou "" si le test ne contient aucune réponse exploitable.
   */
  function build(user, quiz) {
    var profile = user || {};
    var answers = (quiz && quiz.answers) || [];
    var pick = function (index) {
      return PHRASES[index][answers[index]] || "";
    };

    if (!PHRASES.some(function (_, index) { return pick(index); })) return "";

    var name = [profile.firstName, profile.lastName].filter(Boolean).join(" ");
    var diploma = profile.diploma && profile.diploma !== "Non renseigné" ? profile.diploma : "";
    var stage = pick(3);

    var paragraphs = [
      [
        name ? "Bonjour, je m'appelle " + name + "." : "Bonjour !",
        profile.city ? "Ma ville : " + profile.city + "." : "",
        diploma ? "Mon niveau d'études : " + diploma + "." : "",
        quiz.topSectorTitle ? "L'univers qui m'attire le plus : «\u00a0" + quiz.topSectorTitle + "\u00a0»." : "",
      ],
      [pick(0), pick(1), pick(6)],
      [pick(2), pick(7), pick(4)],
      [pick(5), stage ? stage + stageDates(profile) + "." : ""],
      ["J'aimerais beaucoup en discuter avec vous !"],
    ];

    return paragraphs
      .map(function (sentences) { return sentences.filter(Boolean).join(" "); })
      .filter(Boolean)
      .join("\n\n");
  }

  /** Copie le texte ; renvoie false si le navigateur refuse. */
  async function copy(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch (error) {
      return copyWithSelection(text);
    }
  }

  /** Secours quand l'API Clipboard est absente ou refusée. */
  function copyWithSelection(text) {
    var area = document.createElement("textarea");
    var focused = document.activeElement;
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.cssText = "position:fixed;top:0;left:0;opacity:0";
    document.body.appendChild(area);
    area.select();
    var copied = false;
    try {
      copied = document.execCommand("copy");
    } catch (error) {
      copied = false;
    }
    area.remove();
    if (focused && focused.focus) focused.focus({ preventScroll: true });
    return copied;
  }

  window.EtApresPitch = { build: build, copy: copy };
})();
