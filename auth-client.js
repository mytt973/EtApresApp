/**
 * Et Après ? — client d'authentification et d'API.
 *
 * La session (jeton + profil public) est conservée dans le localStorage.
 * Toutes les données métier (utilisateurs, candidatures, quiz) restent
 * côté serveur dans la base JSON du backend.
 *
 * Déploiement séparé : définis l'URL du backend via
 * <meta name="etapres-api-base" content="https://ton-api.onrender.com">
 * (ou window.ETAPRES_API_BASE) sur les pages front.
 */
(function () {
  "use strict";

  var SESSION_KEY = "etapres.session.v1";
  var API_BASE = String(
    window.ETAPRES_API_BASE ||
    (document.querySelector('meta[name="etapres-api-base"]') || {}).content ||
    ""
  ).replace(/\/$/, "");

  function readSession() {
    try {
      var raw = window.localStorage.getItem(SESSION_KEY);
      if (!raw) return null;
      var parsed = JSON.parse(raw);
      if (!parsed || typeof parsed.token !== "string" || !parsed.token) return null;
      return parsed;
    } catch (error) {
      return null;
    }
  }

  function emit(session) {
    try {
      window.dispatchEvent(new CustomEvent("etapres:authchange", { detail: session }));
    } catch (error) {
      /* CustomEvent indisponible : on ignore. */
    }
  }

  function setSession(token, user) {
    var session = { token: token, user: user || null };
    try {
      window.localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    } catch (error) {
      /* Mode navigation privée saturé : la session reste en mémoire. */
    }
    emit(session);
    return session;
  }

  function clearSession() {
    try {
      window.localStorage.removeItem(SESSION_KEY);
    } catch (error) {
      /* ignore */
    }
    emit(null);
  }

  function getToken() {
    var session = readSession();
    return session ? session.token : null;
  }

  function getUser() {
    var session = readSession();
    return session ? session.user : null;
  }

  function isLoggedIn() {
    return Boolean(getToken());
  }

  function getFullName(user) {
    var target = user || getUser();
    if (!target) return "";
    return [target.firstName, target.lastName].filter(Boolean).join(" ").trim();
  }

  function makeError(message, status, data) {
    var error = new Error(message);
    error.status = status || 0;
    error.data = data || null;
    return error;
  }

  async function api(path, options) {
    var config = options || {};
    var headers = new Headers(config.headers || {});
    if (config.body !== undefined && !headers.has("Content-Type")) {
      headers.set("Content-Type", "application/json");
    }
    var token = getToken();
    if (token) headers.set("Authorization", "Bearer " + token);

    var response;
    try {
      response = await fetch(API_BASE + path, {
        method: config.method || "GET",
        headers: headers,
        body: config.body,
        credentials: API_BASE ? "omit" : "same-origin",
      });
    } catch (error) {
      throw makeError("Impossible de joindre le serveur. Vérifie qu'il est bien lancé (npm start).", 0);
    }

    var text = await response.text();
    var data = null;
    if (text) {
      try {
        data = JSON.parse(text);
      } catch (error) {
        data = { raw: text };
      }
    }

    if (!response.ok) {
      if (response.status === 401) clearSession();
      throw makeError((data && data.error) || "Erreur " + response.status + ".", response.status, data);
    }

    return data;
  }

  async function register(payload) {
    var data = await api("/api/auth/register", {
      method: "POST",
      body: JSON.stringify(payload || {}),
    });
    setSession(data.token, data.user);
    return data.user;
  }

  async function login(payload) {
    var data = await api("/api/auth/login", {
      method: "POST",
      body: JSON.stringify(payload || {}),
    });
    setSession(data.token, data.user);
    return data.user;
  }

  async function logout() {
    try {
      if (isLoggedIn()) await api("/api/auth/logout", { method: "POST" });
    } catch (error) {
      /* Le jeton est peut-être déjà expiré : on nettoie quand même. */
    }
    clearSession();
  }

  async function me() {
    var data = await api("/api/me");
    var token = getToken();
    if (token && data && data.user) setSession(token, data.user);
    return data;
  }

  async function updateProfile(payload) {
    var data = await api("/api/me", {
      method: "PATCH",
      body: JSON.stringify(payload || {}),
    });
    var token = getToken();
    if (token && data && data.user) setSession(token, data.user);
    return data.user;
  }

  async function getQuestions() {
    var data = await api("/api/questions");
    return (data && data.questions) || [];
  }

  async function getStages() {
    var data = await api("/api/stages");
    return (data && data.stages) || [];
  }

  async function getCounselors() {
    var data = await api("/api/counselors");
    return (data && data.counselors) || [];
  }

  async function apply(stageId, message) {
    var data = await api("/api/applications", {
      method: "POST",
      body: JSON.stringify({ stageId: stageId, message: message || "" }),
    });
    return data && data.application;
  }

  async function saveQuizSession(payload) {
    var data = await api("/api/me/quiz-sessions", {
      method: "POST",
      body: JSON.stringify(payload || {}),
    });
    return data && data.quizSession;
  }

  async function requestAppointment(counselorId) {
    var data = await api("/api/me/appointment", {
      method: "POST",
      body: JSON.stringify({ counselorId: counselorId || "" }),
    });
    var token = getToken();
    if (token && data && data.user) setSession(token, data.user);
    return data && data.user;
  }

  function buildLoginUrl(next) {
    var base = "et_apr_s_orientation_et_stages.html";
    var params = new URLSearchParams({ auth: "login" });
    if (next) params.set("next", next);
    return base + "?" + params.toString();
  }

  function requireAuth(next) {
    if (isLoggedIn()) return true;
    window.location.replace(buildLoginUrl(next || window.location.pathname.split("/").pop() || "mon-espace.html"));
    return false;
  }

  window.EtApresAuth = {
    SESSION_KEY: SESSION_KEY,
    readSession: readSession,
    getToken: getToken,
    getUser: getUser,
    getFullName: getFullName,
    isLoggedIn: isLoggedIn,
    register: register,
    login: login,
    logout: logout,
    me: me,
    updateProfile: updateProfile,
    getQuestions: getQuestions,
    getStages: getStages,
    getCounselors: getCounselors,
    apply: apply,
    saveQuizSession: saveQuizSession,
    requestAppointment: requestAppointment,
    api: api,
    buildLoginUrl: buildLoginUrl,
    requireAuth: requireAuth,
  };
})();
