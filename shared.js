// ============================================================
//  SHARED.JS — logique partagée par toutes les pages
// ============================================================

const $ = (s) => document.querySelector(s);
const $$ = (s) => document.querySelectorAll(s);
const fmt = (n) => n.toLocaleString("fr-FR") + " " + CONFIG.currency;

const gradients = {
  "🍍":"linear-gradient(135deg,#fef08a,#fbbf24)","🥭":"linear-gradient(135deg,#fed7aa,#fb923c)",
  "🫚":"linear-gradient(135deg,#fef3c7,#f59e0b)","🍹":"linear-gradient(135deg,#fecaca,#f87171)",
  "🍊":"linear-gradient(135deg,#fed7aa,#f97316)","🌺":"linear-gradient(135deg,#fbcfe8,#ec4899)",
  "🍉":"linear-gradient(135deg,#fecdd3,#f43f5e)","🍋":"linear-gradient(135deg,#fef9c3,#eab308)",
  "🍎":"linear-gradient(135deg,#fecaca,#dc2626)","🍓":"linear-gradient(135deg,#fecdd3,#e11d48)",
  "🍌":"linear-gradient(135deg,#fef9c3,#facc15)","🎁":"linear-gradient(135deg,#dbeafe,#3b82f6)",
  "👨‍👩‍👧":"linear-gradient(135deg,#fce7f3,#ec4899)","💼":"linear-gradient(135deg,#e0e7ff,#6366f1)",
  "default":"linear-gradient(135deg,#dcfce7,#86efac)"
};
const gradFor = (e) => gradients[e] || gradients.default;

let panier = JSON.parse(localStorage.getItem("panierJus") || "{}");
let promo = JSON.parse(localStorage.getItem("promoJus") || "null");

const panierStore = {
  save() {
    localStorage.setItem("panierJus", JSON.stringify(panier));
    localStorage.setItem("promoJus", JSON.stringify(promo));
  },
  nombre() { return Object.values(panier).reduce((a,b) => a+b, 0); },
  sousTotal() {
    return Object.entries(panier).reduce((tot, [key, qte]) => {
      const [pid, sid] = key.split("|");
      const p = PRODUITS.find(x => x.id === Number(pid));
      const t = p?.tailles.find(x => x.id === sid);
      return tot + (t ? t.prix * qte : 0);
    }, 0);
  },
  reduction() {
    if (!promo) return 0;
    const st = panierStore.sousTotal();
    if (st < (promo.min || 0)) return 0;
    if (promo.userPhone) {
      const u = getCurrentUser();
      if (!u) return 0;
      if (typeof lgdNormPhone === "function" && lgdNormPhone(u.tel) !== lgdNormPhone(promo.userPhone)) return 0;
    }
    return promo.type === "percent" ? Math.round(st * promo.value / 100) : promo.value;
  },
  livraison(zoneId) {
    if (panierStore.nombre() === 0) return 0;
    return (CONFIG.deliveryFee || 1500);
  },
  total(zoneId) {
    return panierStore.sousTotal() - panierStore.reduction() + (panierStore.livraison(zoneId) ?? 0);
  },
  ajouter(pid, sid) {
    const k = `${pid}|${sid}`;
    panier[k] = (panier[k] || 0) + 1;
    panierStore.save();
    const p = PRODUITS.find(x => x.id === pid);
    const t = p.tailles.find(x => x.id === sid);
    afficherToast(`✓ ${p.nom} ${t.nom} ajouté`);
    majBadge();
    pulseBadge();
  },
  incr(pid, sid) { const k = `${pid}|${sid}`; panier[k] = (panier[k] || 0) + 1; panierStore.save(); },
  decr(pid, sid) { const k = `${pid}|${sid}`; if (!panier[k]) return; panier[k]--; if (panier[k] <= 0) delete panier[k]; panierStore.save(); },
  supprimer(pid, sid) { delete panier[`${pid}|${sid}`]; panierStore.save(); },
  vider() { panier = {}; promo = null; panierStore.save(); },
  appliquerPromo(code) {
    code = (code || "").trim().toUpperCase();
    if (!code) { promo = null; panierStore.save(); return { ok: true, msg: "" }; }

    var codes = [];
    try { codes = JSON.parse(localStorage.getItem("lgdPromoCodes") || "[]"); } catch(e){ codes = []; }
    var found = codes.find(function(p){ return p.code === code && p.active !== false; });

    if (!found) { promo = null; panierStore.save(); return { ok: false, msg: "Code invalide" }; }

    if (found.userPhone) {
      var u = getCurrentUser();
      if (!u) { promo = null; panierStore.save(); return { ok: false, msg: "Connecte-toi pour utiliser ce code" }; }
      if (typeof lgdNormPhone === "function" && lgdNormPhone(u.tel) !== lgdNormPhone(found.userPhone)) {
        promo = null; panierStore.save(); return { ok: false, msg: "Ce code est réservé à un autre client" };
      }
    }

    if (panierStore.sousTotal() < (found.min || 0)) {
      promo = null; panierStore.save();
      return { ok: false, msg: "Minimum " + fmt(found.min) + " requis pour ce code" };
    }

    promo = { code: found.code, type: "percent", value: found.percent, min: found.min || 0, userPhone: found.userPhone || "" };
    panierStore.save();
    return { ok: true, msg: "✓ Code " + found.code + " appliqué (-" + found.percent + "%)" };
  }
};

/* ---------- Toast ---------- */
let toastT;
function afficherToast(msg) {
  let t = $("#toast");
  if (!t) { t = document.createElement("div"); t.id = "toast"; t.className = "toast"; document.body.appendChild(t); }
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(toastT);
  toastT = setTimeout(() => t.classList.remove("show"), 2200);
}

/* ---------- Badge / floating cart ---------- */
function majBadge() {
  const nb = panierStore.nombre();
  const b = $("#cartBadge");
  if (b) { b.textContent = nb; b.classList.toggle("hidden", nb === 0); }
  majFloating();
}
function majFloating() {
  const nb = panierStore.nombre();
  const fc = $("#floatingCart");
  if (!fc) return;
  fc.hidden = nb === 0;
  if (nb > 0) {
    const fb = $("#fcBadge"), ft = $("#fcTotal");
    if (fb) fb.textContent = nb;
    if (ft) ft.textContent = fmt(panierStore.sousTotal());
  }
}
function pulseBadge() {
  const b = $("#cartBadge");
  if (!b) return;
  b.classList.remove("pulse");
  void b.offsetWidth;
  b.classList.add("pulse");
}

/* ---------- Theme ---------- */
function initTheme() {
  const saved = localStorage.getItem("theme");
  if (saved) setTheme(saved);
  else if (window.matchMedia("(prefers-color-scheme: light)").matches) setTheme("light");
}
function setTheme(t) {
  document.documentElement.setAttribute("data-theme", t);
  localStorage.setItem("theme", t);
  const meta = document.querySelector('meta[name=theme-color]');
  if (meta) meta.setAttribute("content", t === "dark" ? "#0a0e0d" : "#fafaf9");
}
function toggleTheme() {
  setTheme(document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark");
}

/* ---------- Header / Footer / Floating / WA ---------- */
function renderHeader() {
  const el = $("#site-header");
  if (!el) return;
  el.innerHTML = `
    <header class="header modern-header">
      <div class="container">
        <div class="nav-pill">
          <a href="index.html" class="logo">
            <span class="logo-mark">${CONFIG.brandEmoji}</span>
            <span class="logo-text">${CONFIG.brand}</span>
          </a>
          <nav class="nav-links">
            <a href="index.html" data-page="index">Accueil</a>
            <a href="menu.html" data-page="menu">Menu</a>
            <a href="faq.html" data-page="faq">FAQ</a>
            <a href="contact.html" data-page="contact">Contact</a>
          </nav>
          <div class="nav-actions">
            <button class="icon-btn" id="themeToggle" aria-label="Thème">
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>
            </button>
            <a href="compte.html" class="icon-btn account-btn" aria-label="Mon compte" title="Mon compte"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg></a>
            <a href="panier.html" class="cart-btn" aria-label="Panier">
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/></svg>
              <span class="cart-badge hidden" id="cartBadge">0</span>
            </a>
          </div>
        </div>
      </div>
    </header>
  `;
  $("#themeToggle")?.addEventListener("click", toggleTheme);
}
function renderFooter() {
  const el = $("#site-footer");
  if (!el) return;

  var social = {};
  try { social = JSON.parse(localStorage.getItem("lgdSocialLinks") || "{}"); } catch(e){}
  var fbUrl = social.facebook || (CONFIG.social && CONFIG.social.facebook) || "";
  var waUrl = social.whatsapp || (CONFIG.social && CONFIG.social.whatsapp) || "";

  var fbIcon = '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M22 12a10 10 0 1 0-11.56 9.88v-6.99H7.9V12h2.54V9.8c0-2.5 1.49-3.89 3.77-3.89 1.09 0 2.24.2 2.24.2v2.46h-1.26c-1.24 0-1.63.77-1.63 1.56V12h2.78l-.44 2.89h-2.34v6.99A10 10 0 0 0 22 12z"/></svg>';
  var waIcon = '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/></svg>';

  var fbHtml = fbUrl
    ? '<a href="' + fbUrl + '" target="_blank" rel="noopener" class="social-pill fb">' + fbIcon + '<span>Facebook</span></a>'
    : '<button type="button" class="social-pill fb coming" data-label="Page Facebook">' + fbIcon + '<span>Facebook <em>bientôt</em></span></button>';
  var waHtml = waUrl
    ? '<a href="' + waUrl + '" target="_blank" rel="noopener" class="social-pill wa">' + waIcon + '<span>WhatsApp</span></a>'
    : '<button type="button" class="social-pill wa coming" data-label="Groupe WhatsApp">' + waIcon + '<span>WhatsApp <em>bientôt</em></span></button>';

  el.innerHTML = `
    <footer class="footer">
      <div class="container footer-inner">
        <div>
          <h3 class="footer-brand"><span class="footer-logo">${CONFIG.brandEmoji}</span><span class="footer-name">La Grâce de Dieu</span></h3>
          <p>Des jus et compotes 100% naturels, préparés avec amour.</p>
        </div>
        <div>
          <h4>Contact</h4>
          <p>+242 06 825 7460<br>Rue Lelo Palace, Massissia, 8e arr. Madibou</p>
        </div>
        <div>
          <h4>Horaires</h4>
          <p>Lun – Sam : 8h – 20h<br>Dim : 10h – 18h</p>
        </div>
        <div>
          <h4>Navigation</h4>
          <p><a href="index.html">Accueil</a> · <a href="menu.html">Menu</a> · <a href="faq.html">FAQ</a> · <a href="qualite.html">Qualité</a> · <a href="contact.html">Contact</a></p>
        </div>
      </div>
      <div class="container footer-social-bar">
        <div class="footer-social-title">Suivez-nous</div>
        <div class="footer-social-row">${fbHtml}${waHtml}</div>
      </div>
      <div class="footer-bottom">© 2026 La Grâce de Dieu — Tous droits réservés.</div>
    </footer>
  `;

  el.querySelectorAll(".social-pill.coming").forEach(function(btn){
    btn.addEventListener("click", function(){
      if (typeof afficherToast === "function") afficherToast(btn.dataset.label + " bientôt disponible");
    });
  });
}
function renderFloatingCart() {
  if (document.body.dataset.page === "panier" || document.body.dataset.page === "admin") return;
  const el = $("#floating-cart");
  if (!el) return;
  el.innerHTML = `
    <a href="panier.html" class="floating-cart" id="floatingCart" hidden>
      <span class="fc-badge" id="fcBadge">0</span>
      <span class="fc-label">Voir le panier</span>
      <strong id="fcTotal">0 FCFA</strong>
    </a>
  `;
}
function renderWaFloat() {
  if (document.body.dataset.page === "panier") return;
  const a = document.createElement("a");
  a.href = `https://wa.me/${CONFIG.whatsappNumber}?text=${encodeURIComponent("Bonjour 👋 je voudrais des informations sur vos produits.")}`;
  a.className = "whatsapp-float";
  a.target = "_blank";
  a.rel = "noopener";
  a.setAttribute("aria-label", "WhatsApp");
  a.innerHTML = `<svg viewBox="0 0 24 24" width="26" height="26" fill="currentColor"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/></svg>`;
  document.body.appendChild(a);
}
function setActiveNav() {
  const page = document.body.dataset.page;
  $$(".nav-links a").forEach(a => a.classList.toggle("active", a.dataset.page === page));
}

/* ---------- Marquee ---------- */
function initMarquee(sel) {
  const el = $(sel);
  if (!el) return;
  const items = ["100% naturel","Pressé du jour","Sans conservateur","Livraison selon la distance","Paiement à la livraison","Fruits frais du marché","Compotes maison"];
  const html = items.map(p => `<span>${p}</span>`).join("");
  el.innerHTML = html + html;
}

/* ---------- Reveal + counters ---------- */
const io = new IntersectionObserver((entries) => {
  entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add("visible"); io.unobserve(e.target); } });
}, { threshold: 0.08 });
function observeReveal() { $$(".reveal:not(.visible)").forEach(el => io.observe(el)); }

function animerCompteurs() {
  $$("[data-count]").forEach(el => {
    if (el.dataset.done) return;
    const target = Number(el.dataset.count);
    const obs = new IntersectionObserver((entries) => {
      entries.forEach(e => {
        if (!e.isIntersecting) return;
        el.dataset.done = "1";
        let cur = 0;
        const step = Math.max(1, Math.ceil(target / 40));
        const iv = setInterval(() => {
          cur += step;
          if (cur >= target) { cur = target; clearInterval(iv); }
          el.textContent = cur.toLocaleString("fr-FR") + (target >= 100 ? "+" : "");
        }, 30);
        obs.disconnect();
      });
    }, { threshold: 0.5 });
    obs.observe(el);
  });
}

/* ---------- Helpers produits ---------- */
function getProduit(id) { return PRODUITS.find(p => p.id === Number(id)); }
function prixMin(p) { return Math.min(...p.tailles.map(t => t.prix)); }

function cardHTML(p) {
  const prix = prixMin(p);
  let badge = "";
  if (p.badge === "bestseller") badge = '<span class="badge">Bestseller</span>';
  else if (p.badge === "nouveau") badge = '<span class="badge nouveau">Nouveau</span>';
  const subcat = p.subcat ? `<span class="subcat-tag">${p.subcat}</span>` : "";
  const favoris = JSON.parse(localStorage.getItem("favorisJus") || "[]");
  const isFav = favoris.includes(p.id);
  const priceLabel = p.tailles.length === 1 ? p.tailles[0].nom : "à partir de";
  const bg = p.image
    ? `background:url('${p.image}') center center / contain no-repeat, ${gradFor(p.emoji)} !important`
    : `background:${gradFor(p.emoji)} !important`;
  return `
    <article class="card reveal" onclick="location.href='produit.html?id=${p.id}'">
      <div class="card-image" style="position:relative;aspect-ratio:3/4;overflow:hidden;${bg}">
        ${badge}${subcat}
        <button class="fav-btn ${isFav?'active':''}" onclick="event.stopPropagation();toggleFav(${p.id})" aria-label="Favori">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="${isFav?'currentColor':'none'}" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>
        </button>
      </div>
      <div class="card-body">
        <h3>${p.nom}</h3>
        <p class="desc">${p.desc}</p>
        <div class="card-footer">
          <div class="card-price">${fmt(prix)}<small>${priceLabel}</small></div>
          <button class="card-add" onclick="event.stopPropagation();quickAdd(${p.id})" aria-label="Ajouter">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14M5 12h14"/></svg>
          </button>
        </div>
      </div>
    </article>
  `;
}

function quickAdd(pid) {
  const p = getProduit(pid);
  if (!p) return;
  panierStore.ajouter(pid, p.tailles[0].id);
}
function toggleFav(id) {
  let favoris = JSON.parse(localStorage.getItem("favorisJus") || "[]");
  const i = favoris.indexOf(id);
  if (i >= 0) favoris.splice(i, 1); else favoris.push(id);
  localStorage.setItem("favorisJus", JSON.stringify(favoris));
  if (window.refreshPage) window.refreshPage();
}

/* ---------- Ripple ---------- */
document.addEventListener("pointerdown", (e) => {
  const btn = e.target.closest(".ripple");
  if (!btn) return;
  const rect = btn.getBoundingClientRect();
  btn.style.setProperty("--x", (e.clientX - rect.left) + "px");
  btn.style.setProperty("--y", (e.clientY - rect.top) + "px");
});

/* ---------- Init ---------- */
document.addEventListener("DOMContentLoaded", () => {
  renderHeader();
  renderFooter();
  renderFloatingCart();
  renderWaFloat();
  initTheme();
  if (document.body.dataset.page !== "admin") lgdTrackVisit();
  setActiveNav();
  majBadge();
  if (window.pageInit) window.pageInit();
  observeReveal();
  animerCompteurs();
});


/* ============ AUTH + STATS + COMMANDES + NOTES (v13) ============ */
const LGD_USERS_KEY = "lgdUsers";
const LGD_CURRENT_KEY = "lgdCurrentUser";
const LGD_ADMIN_PASS_KEY = "lgdAdminPass";
const LGD_ADMIN_DEFAULT = "lgd2026";

function lgdGetUsers() { try { return JSON.parse(localStorage.getItem(LGD_USERS_KEY) || "[]"); } catch(e){ return []; } }
function lgdSaveUsers(list) { localStorage.setItem(LGD_USERS_KEY, JSON.stringify(list)); }
function getCurrentUser() { try { return JSON.parse(localStorage.getItem(LGD_CURRENT_KEY) || "null"); } catch(e){ return null; } }
function setCurrentUser(u) { if (u) localStorage.setItem(LGD_CURRENT_KEY, JSON.stringify(u)); else localStorage.removeItem(LGD_CURRENT_KEY); }
function lgdLogout() { localStorage.removeItem(LGD_CURRENT_KEY); sessionStorage.removeItem("lgdAdminAuth"); }
function lgdAdminPass() { return localStorage.getItem(LGD_ADMIN_PASS_KEY) || LGD_ADMIN_DEFAULT; }
function lgdIsAdminSession() { return sessionStorage.getItem("lgdAdminAuth") === "1"; }

function lgdRegister(nom, tel, pass) {
  nom = (nom||"").trim(); tel = (tel||"").trim(); pass = (pass||"").trim();
  if (!nom || !tel || pass.length < 4) return { ok:false, msg:"Nom, téléphone et mot de passe (4 caractères min.) requis." };
  const users = lgdGetUsers();
  if (users.some(u => u.tel === tel)) return { ok:false, msg:"Ce numéro est déjà inscrit. Connecte-toi." };
  const u = { nom: nom, tel: tel, pass: pass, createdAt: Date.now() };
  users.push(u); lgdSaveUsers(users);
  setCurrentUser({ nom: u.nom, tel: u.tel, createdAt: u.createdAt });
  return { ok:true, user:u };
}

function lgdLogin(tel, pass) {
  tel = (tel||"").trim(); pass = (pass||"").trim();
  if (pass && pass === lgdAdminPass()) {
    sessionStorage.setItem("lgdAdminAuth", "1");
    return { ok:true, admin:true };
  }
  if (!tel || !pass) return { ok:false, msg:"Numéro et mot de passe requis." };
  const users = lgdGetUsers();
  const u = users.find(x => x.tel === tel && x.pass === pass);
  if (!u) return { ok:false, msg:"Numéro ou mot de passe incorrect." };
  setCurrentUser({ nom: u.nom, tel: u.tel, createdAt: u.createdAt });
  return { ok:true, user:u };
}

/* Stats */
function lgdStats() { try { return JSON.parse(localStorage.getItem("lgdStats") || "{}"); } catch(e){ return {}; } }
function lgdSaveStats(s) { localStorage.setItem("lgdStats", JSON.stringify(s)); }
function lgdTrackVisit() {
  if (sessionStorage.getItem("lgdVisitCounted")) return;
  const s = lgdStats(); s.visits = (s.visits || 0) + 1; s.lastVisit = Date.now();
  lgdSaveStats(s); sessionStorage.setItem("lgdVisitCounted", "1");
}

/* Commandes */
function lgdGetOrders() { try { return JSON.parse(localStorage.getItem("lgdOrders") || "[]"); } catch(e){ return []; } }
function lgdSaveOrder(o) {
  const list = lgdGetOrders(); list.push(o); localStorage.setItem("lgdOrders", JSON.stringify(list));
  const s = lgdStats(); s.orders = (s.orders || 0) + 1; s.revenue = (s.revenue || 0) + (o.total || 0);
  lgdSaveStats(s);
}

/* Notes + suggestions */
function lgdGetRatings() { try { return JSON.parse(localStorage.getItem("lgdRatings") || "[]"); } catch(e){ return []; } }
function lgdAddRating(r) { const list = lgdGetRatings(); list.push(r); localStorage.setItem("lgdRatings", JSON.stringify(list)); }
function lgdRatingsFor(pid) { return lgdGetRatings().filter(r => r.type === "rating" && Number(r.productId) === Number(pid)); }

/* Fusion des produits ajoutés via l'admin + produits masqués */
window.LGD_ALL_PRODUITS = PRODUITS.slice();
(function(){
  try {
    const extra = JSON.parse(localStorage.getItem("lgdAdminProducts") || "[]");
    if (Array.isArray(extra) && extra.length) {
      const existing = new Set(PRODUITS.map(p => p.id));
      extra.forEach(p => { if (!existing.has(p.id)) PRODUITS.push(p); });
      window.LGD_ALL_PRODUITS = PRODUITS.slice();
    }
  } catch(e){}
})();
(function(){
  try {
    const hidden = JSON.parse(localStorage.getItem("lgdHiddenProducts") || "[]");
    if (Array.isArray(hidden) && hidden.length) {
      for (let i = PRODUITS.length - 1; i >= 0; i--) {
        if (hidden.includes(PRODUITS[i].id)) PRODUITS.splice(i, 1);
      }
    }
  } catch(e){}
})();

document.addEventListener("DOMContentLoaded", function(){
  var b = document.querySelector(".account-btn");
  if (b && (getCurrentUser() || lgdIsAdminSession())) b.classList.add("logged");
});


/* ===== v15 : rôles, suspensions, notifications ===== */
function lgdGetUsers(){ try{ var list = JSON.parse(localStorage.getItem("lgdUsers")||"[]"); return list.map(function(u){ return Object.assign({role:"user", suspended:false}, u); }); }catch(e){ return []; } }
function lgdSaveUsers(list){ localStorage.setItem("lgdUsers", JSON.stringify(list)); }

function lgdRegister(nom, tel, pass, email){
  nom=(nom||"").trim(); tel=(tel||"").trim(); pass=(pass||"").trim(); email=(email||"").trim().toLowerCase();
  if(!nom||!tel||!email||pass.length<4) return {ok:false,msg:"Nom, téléphone, email et mot de passe (4 caractères min.) requis."};
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return {ok:false,msg:"Adresse email invalide."};
  var users=lgdGetUsers();
  if(users.some(function(u){return u.tel===tel;})) return {ok:false,msg:"Ce numéro est déjà inscrit. Connecte-toi."};
  if(users.some(function(u){return u.email && u.email===email;})) return {ok:false,msg:"Cet email est déjà utilisé. Connecte-toi."};
  var u={nom:nom,tel:tel,email:email,pass:pass,role:"user",suspended:false,createdAt:Date.now()};
  users.push(u); lgdSaveUsers(users);
  setCurrentUser({nom:u.nom,tel:u.tel,createdAt:u.createdAt});
  lgdAddNotification({title:"Nouvelle inscription",message:nom+" ("+tel+") vient de s'inscrire.",type:"account",target:"admin"});
  return {ok:true,user:u};
}

function lgdLogin(tel, pass){
  var ident=(tel||"").trim().toLowerCase(); var identOrig=(tel||"").trim(); pass=(pass||"").trim();
  if(pass && pass===lgdAdminPass()){ sessionStorage.setItem("lgdAdminAuth","1"); return {ok:true,admin:true}; }
  if(!ident||!pass) return {ok:false,msg:"Téléphone/email et mot de passe requis."};
  var users=lgdGetUsers();
  var u=users.find(function(x){return (x.tel===identOrig || (x.email && x.email.toLowerCase()===ident)) && x.pass===pass;});
  if(!u) return {ok:false,msg:"Numéro ou mot de passe incorrect."};
  if(u.suspended) return {ok:false,msg:"Ce compte est suspendu. Contacte l'administrateur."};
  setCurrentUser({nom:u.nom,tel:u.tel,createdAt:u.createdAt});
  if(u.role==="admin"){ sessionStorage.setItem("lgdAdminAuth","1"); return {ok:true,admin:true,user:u}; }
  return {ok:true,user:u};
}

function lgdSaveOrder(o){
  var list=lgdGetOrders(); list.push(o); localStorage.setItem("lgdOrders", JSON.stringify(list));
  var s=lgdStats(); s.orders=(s.orders||0)+1; s.revenue=(s.revenue||0)+(o.total||0); lgdSaveStats(s);
  lgdAddNotification({title:"Nouvelle commande "+(o.id||""), message:((o.client&&o.client.nom)||"Client")+" — "+(Number(o.total)||0).toLocaleString("fr-FR")+" "+(CONFIG.currency||"FCFA"), type:"order", target:"admin"});
}

function lgdAddRating(r){
  var list=lgdGetRatings(); list.push(r); localStorage.setItem("lgdRatings", JSON.stringify(list));
  if(r.type==="rating") lgdAddNotification({title:"Nouvel avis", message:(r.produitNom||"Produit")+" : "+r.note+"/5 par "+(r.nom||"Client"), type:"rating", target:"admin"});
  else if(r.type==="suggestion") lgdAddNotification({title:"Nouvelle suggestion", message:(r.nom||"Client")+" : "+(r.texte||"").slice(0,80), type:"suggestion", target:"admin"});
}

/* Notifications */
function lgdGetNotifications(){ try{ return JSON.parse(localStorage.getItem("lgdNotifications")||"[]"); }catch(e){ return []; } }
function lgdSaveNotifications(list){ localStorage.setItem("lgdNotifications", JSON.stringify(list)); }
function lgdAddNotification(n){
  n = n || {};
  if(!n.title) n.title = "Notification";
  if(!n.message) n.message = "";
  if(!n.type) n.type = "info";
  if(!n.target) n.target = "all";
  n.id = n.id || (Date.now().toString(36) + "-" + Math.random().toString(36).slice(2,6));
  n.createdAt = n.createdAt || Date.now();
  var list = lgdGetNotifications(); list.push(n); lgdSaveNotifications(list);
  if (typeof window.updateNotifBadge === "function") window.updateNotifBadge();
  return n;
}
function lgdCurrentIdentity(){
  var u = getCurrentUser();
  if(u) return {type:"user", phone:u.tel, name:u.nom};
  if(lgdIsAdminSession()) return {type:"admin", phone:"admin", name:"Admin"};
  return {type:"guest", phone:null, name:"Invité"};
}
function lgdNotificationsForCurrent(){
  var id = lgdCurrentIdentity();
  var all = lgdGetNotifications();
  return all.filter(function(n){
    if(n.target==="all") return true;
    if(n.target==="admin") return id.type==="admin";
    if(id.phone && n.target===id.phone) return true;
    return false;
  });
}
function lgdReadKey(){ var id = lgdCurrentIdentity(); return "lgdRead_" + (id.phone || (id.type==="admin" ? "admin" : "guest")); }
function lgdUnreadCount(){
  var list = lgdNotificationsForCurrent();
  var read = [];
  try{ read = JSON.parse(localStorage.getItem(lgdReadKey()) || "[]"); }catch(e){}
  return list.filter(function(n){ return read.indexOf(n.id)===-1; }).length;
}
function lgdMarkNotificationsRead(){
  var list = lgdNotificationsForCurrent();
  var read = [];
  try{ read = JSON.parse(localStorage.getItem(lgdReadKey()) || "[]"); }catch(e){}
  list.forEach(function(n){ if(read.indexOf(n.id)===-1) read.push(n.id); });
  localStorage.setItem(lgdReadKey(), JSON.stringify(read));
  if (typeof window.updateNotifBadge === "function") window.updateNotifBadge();
}
window.updateNotifBadge = function(){
  var badge = document.getElementById("notifBadge");
  if(!badge) return;
  var c = lgdUnreadCount();
  badge.textContent = c;
  badge.style.display = c > 0 ? "flex" : "none";
};
(function(){
  function createBell(){
    if(document.body.getAttribute("data-page") === "admin") return;
    if(document.body.getAttribute("data-page") === "notifications") return;
    if(document.getElementById("notifBell")) return;
    var a = document.createElement("a");
    a.id = "notifBell"; a.href = "notifications.html"; a.className = "notif-bell";
    a.setAttribute("aria-label", "Notifications");
    a.innerHTML = '🔔<span id="notifBadge" class="notif-badge">0</span>';
    document.body.appendChild(a);
    window.updateNotifBadge();
    setInterval(function(){ window.updateNotifBadge(); }, 4000);
  }
  if(document.readyState === "loading") document.addEventListener("DOMContentLoaded", createBell);
  else createBell();
})();

/* filtre produits supprimés */
(function(){
  try{
    var deleted = JSON.parse(localStorage.getItem("lgdDeletedProducts") || "[]");
    if(deleted.length){
      for(var i=PRODUITS.length-1;i>=0;i--){ if(deleted.indexOf(PRODUITS[i].id)!==-1) PRODUITS.splice(i,1); }
      window.LGD_ALL_PRODUITS = PRODUITS.slice();
    }
  }catch(e){}
})();


/* ===== v21 : Actualités (fil d'actualité) ===== */
function lgdGetPosts(){ try{ return JSON.parse(localStorage.getItem("lgdPosts")||"[]"); }catch(e){ return []; } }
function lgdSavePosts(list){ try{ localStorage.setItem("lgdPosts", JSON.stringify(list)); return true; }catch(e){ return false; } }
function lgdAddPost(p){
  p = p || {};
  p.id = p.id || ("p" + Date.now().toString(36) + Math.random().toString(36).slice(2,5));
  p.createdAt = p.createdAt || Date.now();
  p.likes = p.likes || [];
  p.comments = p.comments || [];
  var list = lgdGetPosts(); list.push(p);
  if(!lgdSavePosts(list)) return {ok:false, msg:"Stockage plein"};
  return {ok:true, post:p};
}
function lgdDeletePost(id){
  var list = lgdGetPosts().filter(function(p){ return p.id !== id; });
  lgdSavePosts(list);
}
function lgdInteractor(){
  var u = getCurrentUser();
  if(u) return u;
  if(typeof lgdIsAdminSession === "function" && lgdIsAdminSession()) return { nom:"Admin LGD", tel:"admin" };
  return null;
}
function lgdToggleLike(postId){
  var u = lgdInteractor(); if(!u) return {ok:false, msg:"Connecte-toi"};
  var list = lgdGetPosts();
  var p = list.find(function(x){ return x.id === postId; });
  if(!p) return {ok:false, msg:"Post introuvable"};
  p.likes = p.likes || [];
  var i = p.likes.indexOf(u.tel);
  if(i === -1) p.likes.push(u.tel); else p.likes.splice(i,1);
  lgdSavePosts(list);
  return {ok:true, liked:i===-1, count:p.likes.length};
}
function lgdAddComment(postId, texte){
  var u = lgdInteractor(); if(!u) return {ok:false, msg:"Connecte-toi"};
  texte = (texte||"").trim(); if(!texte) return {ok:false, msg:"Message vide"};
  var list = lgdGetPosts();
  var p = list.find(function(x){ return x.id === postId; });
  if(!p) return {ok:false, msg:"Post introuvable"};
  p.comments = p.comments || [];
  p.comments.push({ id: Date.now().toString(36) + Math.random().toString(36).slice(2,5), nom:u.nom, tel:u.tel, texte:texte, createdAt:Date.now() });
  lgdSavePosts(list);
  return {ok:true};
}
function lgdDeleteComment(postId, commentId){
  var list = lgdGetPosts();
  var p = list.find(function(x){ return x.id === postId; });
  if(!p) return;
  p.comments = (p.comments||[]).filter(function(c){ return c.id !== commentId; });
  lgdSavePosts(list);
}
function lgdIsCurrentAdmin(){
  var u = getCurrentUser();
  if(!u) return lgdIsAdminSession();
  var users = lgdGetUsers();
  var full = users.find(function(x){ return x.tel === u.tel; });
  return full && full.role === "admin";
}

/* Posts vus / non vus */
function lgdPostsSeenKey(){ var id = lgdCurrentIdentity(); return "lgdPostsSeen_" + (id.phone || "guest"); }
function lgdLastPostsSeen(){ return Number(localStorage.getItem(lgdPostsSeenKey()) || 0); }
function lgdMarkPostsSeen(){ localStorage.setItem(lgdPostsSeenKey(), Date.now()); if(window.updateNewsBadge) window.updateNewsBadge(); }
function lgdUnreadPostsCount(){
  var last = lgdLastPostsSeen();
  return lgdGetPosts().filter(function(p){ return p.createdAt > last; }).length;
}
window.updateNewsBadge = function(){
  var b = document.getElementById("newsBadge");
  if(!b) return;
  var c = lgdUnreadPostsCount();
  b.textContent = c;
  b.style.display = c > 0 ? "flex" : "none";
};

/* Icône flottante 📰 au-dessus de la cloche */
(function(){
  function createNews(){
    if(document.body.getAttribute("data-page") === "admin") return;
    if(document.body.getAttribute("data-page") === "actualites") return;
    if(document.getElementById("newsFloat")) return;
    var a = document.createElement("a");
    a.id = "newsFloat"; a.href = "actualites.html"; a.className = "news-float";
    a.setAttribute("aria-label", "Actualités");
    a.innerHTML = '📰<span id="newsBadge" class="news-badge">0</span>';
    document.body.appendChild(a);
    window.updateNewsBadge();
    setInterval(function(){ window.updateNewsBadge(); }, 5000);
  }
  if(document.readyState === "loading") document.addEventListener("DOMContentLoaded", createNews);
  else createNews();
})();


/* ===== Barre sociale dans le footer (v25) ===== */
function injectSocialBar(){
  var footer = document.querySelector("#site-footer .footer");
  if (!footer) return;
  if (footer.querySelector(".footer-social-bar")) return;
  var footerBottom = footer.querySelector(".footer-bottom");
  if (!footerBottom) return;

  var social = {};
  try { social = JSON.parse(localStorage.getItem("lgdSocialLinks") || "{}"); } catch(e){}
  var fbUrl = social.facebook || (CONFIG.social && CONFIG.social.facebook) || "";
  var waUrl = social.whatsapp || (CONFIG.social && CONFIG.social.whatsapp) || "";

  var fbIcon = '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M22 12a10 10 0 1 0-11.56 9.88v-6.99H7.9V12h2.54V9.8c0-2.5 1.49-3.89 3.77-3.89 1.09 0 2.24.2 2.24.2v2.46h-1.26c-1.24 0-1.63.77-1.63 1.56V12h2.78l-.44 2.89h-2.34v6.99A10 10 0 0 0 22 12z"/></svg>';
  var waIcon = '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/></svg>';

  var fbHtml = fbUrl
    ? '<a href="' + fbUrl + '" target="_blank" rel="noopener" class="social-pill fb">' + fbIcon + '<span>Facebook</span></a>'
    : '<button type="button" class="social-pill fb coming" data-label="Page Facebook">' + fbIcon + '<span>Facebook <em>bientôt</em></span></button>';

  var waHtml = waUrl
    ? '<a href="' + waUrl + '" target="_blank" rel="noopener" class="social-pill wa">' + waIcon + '<span>WhatsApp</span></a>'
    : '<button type="button" class="social-pill wa coming" data-label="Groupe WhatsApp">' + waIcon + '<span>WhatsApp <em>bientôt</em></span></button>';

  var bar = document.createElement("div");
  bar.className = "container footer-social-bar";
  bar.innerHTML = '<div class="footer-social-title">Suivez-nous</div><div class="footer-social-row">' + fbHtml + waHtml + '</div>';
  footerBottom.parentNode.insertBefore(bar, footerBottom);

  bar.querySelectorAll(".social-pill.coming").forEach(function(btn){
    btn.addEventListener("click", function(){
      afficherToast(btn.dataset.label + " bientôt disponible");
    });
  });
}


/* ===== v26 : Bootstrap robuste barre sociale ===== */
(function(){
  var attempts = 0;
  var maxAttempts = 25;
  window.__lgdSocialBootAttempts = 0;
  window.__lgdSocialBootResult = "init";

  function tryInject(){
    attempts++;
    window.__lgdSocialBootAttempts = attempts;
    if (document.querySelector(".footer-social-bar")) {
      window.__lgdSocialBootResult = "déjà présente (" + attempts + " tentatives)";
      return true;
    }
    if (typeof injectSocialBar !== "function") {
      window.__lgdSocialBootResult = "injectSocialBar non défini";
      return false;
    }
    var footer = document.querySelector("#site-footer .footer");
    if (!footer) {
      window.__lgdSocialBootResult = "footer pas prêt (tentative " + attempts + ")";
      return false;
    }
    try {
      injectSocialBar();
    } catch(e) {
      window.__lgdSocialBootResult = "erreur: " + e.message;
      console.warn("[LGD] injectSocialBar erreur:", e);
      return false;
    }
    if (document.querySelector(".footer-social-bar")) {
      window.__lgdSocialBootResult = "✓ injectée à la tentative " + attempts;
      return true;
    }
    window.__lgdSocialBootResult = "fonction appelée mais rien dans DOM";
    return false;
  }

  function loop(){
    if (tryInject()) {
      console.log("[LGD]", window.__lgdSocialBootResult);
      return;
    }
    if (attempts >= maxAttempts) {
      console.warn("[LGD] Social bar échec après", attempts, "tentatives :", window.__lgdSocialBootResult);
      return;
    }
    setTimeout(loop, 250);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", loop);
  } else {
    loop();
  }
})();


function lgdNormPhone(p){
  var s = String(p || "").replace(/[^0-9]/g, "");
  if(s.indexOf("242") === 0 && s.length > 9) s = s.slice(3);
  if(s.charAt(0) === "0" && s.length > 8) s = s.slice(1);
  return s;
}


/* ===== Actualités en ligne (Supabase) ===== */
(function(){
  var URL_SB = "https://jkxvzqiicgbvbhpgqzwc.supabase.co";
  var KEY = "sb_publishable_31gAo7tTelB7JAd_Mwr81g_4GWp_62B";
  var SESSION = "lgdCloudSession";

  function lire(){ try{ return JSON.parse(localStorage.getItem(SESSION)); }catch(e){ return null; } }
  function garder(s){
    s.expire = Date.now() + (s.expires_in - 60) * 1000;
    localStorage.setItem(SESSION, JSON.stringify(s));
    return s.access_token;
  }
  function auth(type, corps){
    return fetch(URL_SB + "/auth/v1/token?grant_type=" + type, {
      method:"POST", headers:{ apikey:KEY, "Content-Type":"application/json" }, body:JSON.stringify(corps)
    }).then(function(r){ if(!r.ok) throw new Error("Connexion refusée"); return r.json(); }).then(garder);
  }

  function formulaire(){
    return new Promise(function(ok, non){
      var d = document.createElement("div");
      d.style.cssText = "position:fixed;inset:0;z-index:99999;background:rgba(0,0,0,.75);display:flex;align-items:center;justify-content:center;padding:20px";
      var champ = "display:block;width:100%;box-sizing:border-box;margin:8px 0;padding:12px;border-radius:10px;border:1px solid #ccc;font-size:16px";
      d.innerHTML = '<form style="background:#fff;color:#111;padding:20px;border-radius:16px;width:100%;max-width:340px">' +
        '<strong>Connexion pour publier en ligne</strong>' +
        '<input type="email" name="mail" placeholder="E-mail Supabase" required style="' + champ + '">' +
        '<input type="password" name="mdp" placeholder="Mot de passe" required style="' + champ + '">' +
        '<button type="submit" style="' + champ + ';background:#166534;color:#fff">Se connecter</button>' +
        '<button type="button" style="' + champ + '">Annuler</button></form>';
      document.body.appendChild(d);
      var f = d.querySelector("form");
      d.querySelector('button[type="button"]').onclick = function(){ d.remove(); non(new Error("Annulé")); };
      f.onsubmit = function(e){
        e.preventDefault();
        auth("password", { email:f.mail.value.trim(), password:f.mdp.value })
          .then(function(t){ d.remove(); ok(t); })
          .catch(function(){ alert("E-mail ou mot de passe incorrect, ou pas de réseau."); });
      };
    });
  }
  function jeton(){
    var s = lire();
    if(s && Date.now() < s.expire) return Promise.resolve(s.access_token);
    if(s) return auth("refresh_token", { refresh_token:s.refresh_token }).catch(formulaire);
    return formulaire();
  }

  window.lgdJeton = jeton;

  function synchroniser(){
    return fetch(URL_SB + "/rest/v1/posts?select=data&data=not.is.null&order=created_at.desc&limit=20",
      { headers:{ apikey:KEY }, cache:"no-store" })
    .then(function(r){ if(!r.ok) throw new Error(r.status); return r.json(); })
    .then(function(lignes){
      var anciens = lgdGetPosts();
      if(!localStorage.getItem("lgdPostsAncien")){
        try{ localStorage.setItem("lgdPostsAncien", JSON.stringify(anciens)); }catch(e){}
      }
      var liste = lignes.reverse().map(function(l){
        var p = l.data;
        var local = anciens.find(function(x){ return x.id === p.id; });
        if(local){ p.likes = local.likes || []; p.comments = local.comments || []; }
        return p;
      });
      lgdSavePosts(liste);
      if(document.getElementById("feedContainer") && window.pageInit) window.pageInit();
      if(window.renderPostsAdmin) window.renderPostsAdmin();
      if(window.updateNewsBadge) window.updateNewsBadge();
    })
    .catch(function(e){ console.warn("Actualités hors ligne", e); });
  }

  var ajoutLocal = window.lgdAddPost;
  window.lgdAddPost = function(p){
    var res = ajoutLocal(p);
    if(!res.ok) return res;
    jeton().then(function(t){
      return fetch(URL_SB + "/rest/v1/posts", {
        method:"POST",
        headers:{ apikey:KEY, Authorization:"Bearer " + t, "Content-Type":"application/json" },
        body:JSON.stringify({ data:res.post })
      });
    }).then(function(r){
      if(!r.ok) throw new Error("Erreur " + r.status);
      alert("✅ Actualité publiée en ligne : tout le monde peut la voir.");
      return synchroniser();
    }).catch(function(e){
      alert("❌ Non publiée en ligne (" + e.message + "). Elle n'est visible que sur ce téléphone.");
    });
    return res;
  };

  document.addEventListener("DOMContentLoaded", function(){
    var supprimerLocal = window.__delPost;
    if(supprimerLocal) window.__delPost = function(id){
      supprimerLocal(id);
      if(lgdGetPosts().some(function(p){ return p.id === id; })) return;
      jeton().then(function(t){
        return fetch(URL_SB + "/rest/v1/posts?data->>id=eq." + encodeURIComponent(id), {
          method:"DELETE", headers:{ apikey:KEY, Authorization:"Bearer " + t }
        });
      }).then(function(r){ if(!r.ok) throw new Error("Erreur " + r.status); })
        .catch(function(e){ alert("❌ Pas supprimée en ligne (" + e.message + ")."); });
    };
    synchroniser();
  });
})();


/* ===== Comptes clients en ligne (Supabase Auth) ===== */
(function(){
  var URL_SB = "https://jkxvzqiicgbvbhpgqzwc.supabase.co";
  var KEY = "sb_publishable_31gAo7tTelB7JAd_Mwr81g_4GWp_62B";

  // Efface les mots de passe en clair laissés par l'ancien système
  try{
    var anciens = JSON.parse(localStorage.getItem("lgdUsers") || "[]");
    anciens.forEach(function(u){ delete u.pass; });
    localStorage.setItem("lgdUsers", JSON.stringify(anciens));
  }catch(e){}

  function appel(chemin, corps){
    return fetch(URL_SB + "/auth/v1/" + chemin, {
      method:"POST", headers:{ apikey:KEY, "Content-Type":"application/json" }, body:JSON.stringify(corps)
    }).then(function(r){
      return r.json().then(function(d){
        if(r.ok) return d;
        var code = d.error_code || d.code;
        var msg = code === "invalid_credentials" ? "Email ou mot de passe incorrect."
          : code === "user_already_exists" ? "Cet email est déjà inscrit. Connecte-toi."
          : code === "weak_password" ? "Mot de passe trop faible."
          : code === "signup_disabled" ? "Les inscriptions sont fermées."
          : d.msg || d.error_description || "Erreur " + r.status;
        throw new Error(msg);
      });
    }, function(){ throw new Error("Pas de connexion internet."); });
  }
  function connecter(user){
    var m = user.user_metadata || {};
    var u = { nom:m.nom || user.email, tel:m.tel || user.email, email:user.email, createdAt:Date.parse(user.created_at) };
    setCurrentUser(u);
    return { ok:true, user:u };
  }
  function echec(e){ return { ok:false, msg:e.message }; }

  window.lgdRegisterCloud = function(nom, tel, pass, email){
    nom = nom.trim(); tel = tel.trim(); email = email.trim().toLowerCase();
    if(!nom || !tel || !email || pass.length < 6)
      return Promise.resolve({ ok:false, msg:"Nom, téléphone, email et mot de passe (6 caractères min.) requis." });
    return appel("signup", { email:email, password:pass, data:{ nom:nom, tel:tel } }).then(function(d){
      if(!d.access_token) return { ok:false, msg:"Confirme ton email, puis connecte-toi." };
      return connecter(d.user);
    }).catch(echec);
  };

  window.lgdLoginCloud = function(email, pass){
    if(pass && pass === lgdAdminPass()){ sessionStorage.setItem("lgdAdminAuth","1"); return Promise.resolve({ ok:true, admin:true }); }
    if(!email.trim() || !pass) return Promise.resolve({ ok:false, msg:"Email et mot de passe requis." });
    return appel("token?grant_type=password", { email:email.trim().toLowerCase(), password:pass })
      .then(function(d){ return connecter(d.user); }).catch(echec);
  };
})();


/* ===== Produits en ligne (Supabase) ===== */
(function(){
  var URL_SB = "https://jkxvzqiicgbvbhpgqzwc.supabase.co";
  var KEY = "sb_publishable_31gAo7tTelB7JAd_Mwr81g_4GWp_62B";
  var TABLE = URL_SB + "/rest/v1/catalogue";

  function lire(chemin){
    return fetch(TABLE + chemin, { headers:{ apikey:KEY }, cache:"no-store" })
      .then(function(r){ if(!r.ok) throw new Error("Erreur " + r.status); return r.json(); });
  }
  function enregistrer(data, maj){
    localStorage.setItem("lgdAdminProducts", JSON.stringify(data.ajoutes || []));
    localStorage.setItem("lgdDeletedProducts", JSON.stringify(data.supprimes || []));
    localStorage.setItem("lgdCatalogueMaj", String(maj));
  }

  window.lgdPublierCatalogue = function(ajoutes, supprimes){
    var data = { ajoutes:ajoutes, supprimes:supprimes }, maj = Date.now();
    return window.lgdJeton().then(function(t){
      return fetch(TABLE, {
        method:"POST",
        headers:{ apikey:KEY, Authorization:"Bearer " + t, "Content-Type":"application/json", Prefer:"resolution=merge-duplicates" },
        body:JSON.stringify({ id:1, data:data, maj:maj })
      });
    }).then(function(r){
      if(r.status === 401 || r.status === 403){
        localStorage.removeItem("lgdCloudSession");
        throw new Error("Ce compte n'est pas l'admin. Réessaie.");
      }
      if(!r.ok) throw new Error("Erreur " + r.status);
      enregistrer(data, maj);
    });
  };

  // Télécharge le catalogue seulement s'il a changé
  lire("?select=maj&id=eq.1").then(function(l){
    if(!l.length || String(l[0].maj) === localStorage.getItem("lgdCatalogueMaj")) return;
    return lire("?select=data,maj&id=eq.1").then(function(d){
      enregistrer(d[0].data, d[0].maj);
      location.reload();
    });
  }).catch(function(e){ console.warn("Catalogue hors ligne", e); });
})();


/* ===== Codes promo en ligne (Supabase) ===== */
(function(){
  var URL_SB = "https://jkxvzqiicgbvbhpgqzwc.supabase.co";
  var KEY = "sb_publishable_31gAo7tTelB7JAd_Mwr81g_4GWp_62B";

  // Admin : enregistre ou supprime un code en ligne
  window.lgdPromoEnLigne = function(methode, promoCode){
    return window.lgdJeton().then(function(t){
      var h = { apikey:KEY, Authorization:"Bearer " + t, "Content-Type":"application/json" };
      if(methode === "DELETE")
        return fetch(URL_SB + "/rest/v1/promos?code=eq." + encodeURIComponent(promoCode), { method:"DELETE", headers:h });
      h.Prefer = "resolution=merge-duplicates";
      return fetch(URL_SB + "/rest/v1/promos", { method:"POST", headers:h, body:JSON.stringify({ code:promoCode.code, data:promoCode }) });
    }).then(function(r){
      if(r.status === 401 || r.status === 403){
        localStorage.removeItem("lgdCloudSession");
        throw new Error("Ce compte n'est pas l'admin. Réessaie.");
      }
      if(!r.ok) throw new Error("Erreur " + r.status);
    });
  };

  // Client : vérifie le code saisi (les autres codes restent secrets)
  var appliquerLocal = panierStore.appliquerPromo;
  panierStore.appliquerPromo = function(code){
    var c = (code || "").trim().toUpperCase();
    if(!c) return appliquerLocal(code);
    var trouve;
    try{
      var x = new XMLHttpRequest();
      x.open("POST", URL_SB + "/rest/v1/rpc/promo", false);
      x.setRequestHeader("apikey", KEY);
      x.setRequestHeader("Content-Type", "application/json");
      x.send(JSON.stringify({ c:c }));
      if(x.status !== 200) throw new Error(x.status);
      trouve = JSON.parse(x.responseText || "null");
    }catch(e){ return { ok:false, msg:"Impossible de vérifier le code. Vérifie ta connexion." }; }
    var liste = [];
    try{ liste = JSON.parse(localStorage.getItem("lgdPromoCodes") || "[]"); }catch(e){}
    liste = liste.filter(function(p){ return p.code !== c; });
    if(trouve) liste.push(trouve);
    localStorage.setItem("lgdPromoCodes", JSON.stringify(liste));
    return appliquerLocal(c);
  };
})();


/* ===== Commandes en ligne (Supabase) ===== */
(function(){
  var URL_SB = "https://jkxvzqiicgbvbhpgqzwc.supabase.co";
  var KEY = "sb_publishable_31gAo7tTelB7JAd_Mwr81g_4GWp_62B";
  var enregistrerLocal = window.lgdSaveOrder;
  window.lgdSaveOrder = function(o){
    enregistrerLocal(o);
    fetch(URL_SB + "/rest/v1/commandes", {
      method:"POST", keepalive:true,
      headers:{ apikey:KEY, "Content-Type":"application/json" },
      body:JSON.stringify({ data:o })
    }).catch(function(e){ console.warn("Commande non envoyée", e); });
  };
})();
