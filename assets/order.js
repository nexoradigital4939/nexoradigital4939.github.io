// Nexora order form -> Nexora agent
(function () {
  var ENDPOINT = "https://nexora-agent.nexoradigital4939.workers.dev/api/order";
  var FR = {
    "o.ph": "Votre activité, ce que vous voulez obtenir, vos idées, votre délai…",
    "o.ok": "Demande reçue ✅ Référence : ", "o.ok2": ". Nous vous contactons très bientôt.",
    "o.err": "L’envoi a échoué. Réessayez ou écrivez-nous sur WhatsApp.",
    "o.req": "Merci de remplir tous les champs et de décrire votre projet en une phrase au moins.",
    "o.rate": "Trop de demandes, réessayez plus tard ou écrivez-nous sur WhatsApp.",
    "o.wait": "Envoi en cours…"
  };
  var form = document.getElementById("order");
  if (!form) return;
  var status = document.getElementById("o-status");
  var btn = form.querySelector("button[type=submit]");

  function lang() { var l = document.documentElement.lang; return l === "ar" || l === "en" ? l : "fr"; }
  function t(k) { var T = window.NX_T || {}; var d = T[lang()] || {}; return d[k] || FR[k] || ""; }
  function say(msg, cls) { status.textContent = msg; status.className = "st " + (cls || ""); }
  function placeholders() { form.querySelectorAll("[data-ph]").forEach(function (e) { e.placeholder = t(e.dataset.ph); }); }

  placeholders();
  new MutationObserver(placeholders).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var data = {
      name: form.name.value.trim(), contact: form.contact.value.trim(),
      service: form.service.value, details: form.details.value.trim(),
      website: form.website.value, lang: lang()
    };
    if (!data.name || !data.contact || !data.service || data.details.length < 10) { say(t("o.req"), "er"); return; }
    btn.disabled = true; say(t("o.wait"));
    fetch(ENDPOINT, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) })
      .then(function (r) { return r.json().then(function (j) { return [r.status, j]; }); })
      .then(function (a) {
        if (a[1].ok) { form.reset(); say(t("o.ok") + (a[1].ref || "") + t("o.ok2"), "ok"); }
        else say(a[0] === 429 ? t("o.rate") : a[0] === 400 ? t("o.req") : t("o.err"), "er");
      })
      .catch(function () { say(t("o.err"), "er"); })
      .finally(function () { btn.disabled = false; });
  });
})();
