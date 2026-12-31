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
let favoris = JSON.parse(localStorage.getItem("favorisJus") || "[]");
let promo = null;
let filtreCat = "tous";
let filtreSearch = "";
let tri = "populaire";
let quickProduct = null;
let quickSize = null;

/* ---------- Initialisation UI (marquee, avis, faq, brand, wa float) ---------- */
function initUI() {
  // Brand
  $("#brandEmoji").textContent = CONFIG.brandEmoji;
  $("#brandName").textContent = CONFIG.brand;
  $("#footerBrand").textContent = CONFIG.brandEmoji + " " + CONFIG.brand;
  document.title = CONFIG.brand + " — " + CONFIG.slogan;

  // WA float
  $("#waFloat").href = `https://wa.me/${CONFIG.whatsappNumber}?text=${encodeURIComponent("Bonjour 👋 je voudrais des informations sur vos produits.")}`;

  // Marquee (dupliqué pour boucle infinie)
  const promesses = ["100% naturel","Pressé du jour","Sans conservateur","Livraison 30 min","Paiement à la livraison","Fruits frais du marché","Compotes maison"];
  const track = promesses.map(p => `<span>${p}</span>`).join("");
  $("#marqueeTrack").innerHTML = track + track;

  // Avis
  $("#avisGrid").innerHTML = CONFIG.avis.map(a => `
    <div class="avis-card reveal">
      <div class="avis-stars">${"★".repeat(a.note)}${"☆".repeat(5 - a.note)}</div>
      <p class="avis-texte">"${a.texte}"</p>
      <div class="avis-auteur">${a.nom}</div>
      <div class="avis-date">${a.date}</div>
    </div>
  `).join("");

  // FAQ
  $("#faqList").innerHTML = CONFIG.faq.map((f, i) => `
    <details class="faq-item"${i === 0 ? " open" : ""}>
      <summary>${f.q}</summary>
      <p>${f.r}</p>
    </details>
  `).join("");

  // Produit du jour
  const daily = PRODUITS[Math.floor(Math.random() * PRODUITS.length)];
  const dailyPrice = daily.tailles[0].prix;
  $("#dailyCard").innerHTML = `
    <div class="daily-emoji" style="background:${gradFor(daily.emoji)};border-radius:16px;padding:14px 18px">${daily.emoji}</div>
    <div class="daily-info">
      <div class="daily-label">✨ Produit du jour</div>
      <div class="daily-name">${daily.nom}</div>
      <div class="daily-desc">${daily.desc}</div>
      <div class="daily-price">${fmt(dailyPrice)} <small style="font-size:.7rem;color:var(--text-dim);font-weight:500">à partir de</small></div>
    </div>
    <div class="daily-actions">
      <button class="btn btn-primary btn-small ripple" onclick="quickView(${daily.id})">Voir</button>
      <button class="btn btn-ghost btn-small" onclick="ajouterRapide(${daily.id})">Ajouter</button>
    </div>
  `;
}

/* ---------- Rendu menu ---------- */
function produitsFiltres() {
  let list = [...PRODUITS];
  if (filtreCat !== "tous") list = list.filter(p => p.cat === filtreCat);
  if (filtreSearch) {
    const q = filtreSearch.toLowerCase();
    list = list.filter(p =>
      p.nom.toLowerCase().includes(q) ||
      p.desc.toLowerCase().includes(q) ||
      (p.ingredients || []).some(i => i.toLowerCase().includes(q))
    );
  }
  if (tri === "prix-asc")  list.sort((a,b) => a.tailles[0].prix - b.tailles[0].prix);
  if (tri === "prix-desc") list.sort((a,b) => b.tailles[0].prix - a.tailles[0].prix);
  if (tri === "nouveau")   list.sort((a,b) => (b.badge==="nouveau" ? 1 : 0) - (a.badge==="nouveau" ? 1 : 0));
  if (tri === "populaire") list.sort((a,b) => (b.note * b.avis) - (a.note * a.avis));
  return list;
}

function renderMenu() {
  const list = produitsFiltres();
  const grid = $("#productGrid");
  const empty = $("#emptyMsg");
  const count = $("#resultCount");
  if (list.length === 0) { grid.innerHTML = ""; empty.hidden = false; count.textContent = ""; return; }
  empty.hidden = true;
  count.textContent = `${list.length} produit${list.length > 1 ? "s" : ""}`;

  grid.innerHTML = list.map(p => {
    const prixMin = Math.min(...p.tailles.map(t => t.prix));
    let badge = "";
    if (p.badge === "bestseller") badge = '<span class="badge">Bestseller</span>';
    else if (p.badge === "nouveau") badge = '<span class="badge nouveau">Nouveau</span>';
    const subcat = p.subcat ? `<span class="subcat-tag">${p.subcat}</span>` : "";
    const isFav = favoris.includes(p.id);
    const visual = p.image ? `<img src="${p.image}" alt="${p.nom}" loading="lazy">` : p.emoji;
    const priceLabel = p.cat === "pack" ? "prix unique" : "à partir de";
    return `
      <article class="card reveal" onclick="quickView(${p.id})">
        <div class="card-image" style="background:${gradFor(p.emoji)}">
          ${visual}${badge}${subcat}
          <button class="fav-btn ${isFav?'active':''}" onclick="event.stopPropagation();toggleFav(${p.id})" aria-label="Favori">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="${isFav?'currentColor':'none'}" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>
          </button>
        </div>
        <div class="card-body">
          <h3>${p.nom}</h3>
          <p class="desc">${p.desc}</p>
          <div class="card-rating"><span class="star">★</span> ${p.note} <span>(${p.avis})</span></div>
          <div class="card-footer">
            <div class="card-price">${fmt(prixMin)}<small>${priceLabel}</small></div>
            <button class="card-add" onclick="event.stopPropagation();ajouterRapide(${p.id})" aria-label="Ajouter">
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14M5 12h14"/></svg>
            </button>
          </div>
        </div>
      </article>
    `;
  }).join("");
  observerReveal();
}

/* ---------- Quick view ---------- */
function quickView(id) {
  const p = PRODUITS.find(x => x.id === id);
  if (!p) return;
  quickProduct = p;
  quickSize = p.tailles[0];

  $("#quickviewContent").innerHTML = `
    <div class="qv-header" style="background:${gradFor(p.emoji)}22">
      <button class="icon-btn qv-close" onclick="fermerQuickView()" aria-label="Fermer">✕</button>
      <div class="qv-emoji">${p.emoji}</div>
      <h2 class="qv-title">${p.nom}</h2>
      <p class="qv-desc">${p.descLongue || p.desc}</p>
      <div class="qv-rating"><span class="star">★</span> ${p.note} · ${p.avis} avis</div>
    </div>
    <div class="qv-body">
      <p class="qv-section-title">Choisir la taille</p>
      <div class="qv-sizes" id="qvSizes">
        ${p.tailles.map(t => `
          <button class="qv-size ${t.id===quickSize.id?'active':''}" onclick="choisirTaille('${t.id}')" data-id="${t.id}">
            ${t.nom}<small>${fmt(t.prix)}</small>
          </button>
        `).join("")}
      </div>
      ${p.ingredients?.length ? `
        <p class="qv-section-title">Ingrédients</p>
        <ul class="qv-ingredients">${p.ingredients.map(i => `<li>${i}</li>`).join("")}</ul>
      ` : ""}
    </div>
    <div class="qv-footer">
      <div class="qv-price" id="qvPrice">${fmt(quickSize.prix)}</div>
      <button class="btn btn-primary" style="flex:1" onclick="ajouterQuick()">Ajouter au panier</button>
    </div>
  `;
  $("#quickview").classList.add("active");
  $("#quickview").setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";
}
function choisirTaille(id) {
  quickSize = quickProduct.tailles.find(t => t.id === id);
  $$("#qvSizes .qv-size").forEach(b => b.classList.toggle("active", b.dataset.id === id));
  $("#qvPrice").textContent = fmt(quickSize.prix);
}
function ajouterQuick() { if (quickProduct && quickSize) { ajouterAuPanier(quickProduct.id, quickSize.id); fermerQuickView(); } }
function fermerQuickView() { $("#quickview").classList.remove("active"); $("#quickview").setAttribute("aria-hidden", "true"); document.body.style.overflow = ""; }
$("#quickview")?.addEventListener("click", (e) => { if (e.target.id === "quickview") fermerQuickView(); });

/* ---------- Panier API ---------- */
const panierAPI = {
  ouvrir() {
    if (calculNombre() === 0) { afficherToast("Ajoutez d'abord un produit 🥤"); return; }
    $("#overlay").classList.add("active");
    $("#drawer").classList.add("active");
    $("#drawer").setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
  },
  fermer() {
    $("#overlay").classList.remove("active");
    $("#drawer").classList.remove("active");
    $("#drawer").setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
  },
  etape(n) {
    if (n === 2 && calculNombre() === 0) { afficherToast("Panier vide"); return; }
    $$(".step").forEach(s => s.classList.toggle("active", Number(s.dataset.step) === n));
    $$(".step-panel").forEach(p => p.classList.toggle("active", Number(p.dataset.step) === n));
    if (n === 2) { remplirZones(); majTotaux(); }
  },
  appliquerPromo() {
    const code = $("#promoInput").value.trim().toUpperCase();
    const msg = $("#promoMsg");
    if (!code) { promo = null; msg.hidden = true; majTotaux(); return; }
    const p = CONFIG.promoCodes[code];
    if (!p) { promo = null; msg.textContent = "Code invalide"; msg.className = "promo-msg err"; msg.hidden = false; majTotaux(); return; }
    if (calculSousTotal() < p.min) { promo = null; msg.textContent = `Minimum ${fmt(p.min)} pour ce code`; msg.className = "promo-msg err"; msg.hidden = false; majTotaux(); return; }
    promo = { code, ...p };
    msg.textContent = `✓ Code ${code} appliqué (-${p.value}%)`;
    msg.className = "promo-msg ok"; msg.hidden = false;
    majTotaux();
  }
};

function ajouterRapide(id) {
  const p = PRODUITS.find(x => x.id === id);
  if (!p) return;
  ajouterAuPanier(id, p.tailles[0].id);
}

function ajouterAuPanier(prodId, sizeId) {
  const key = `${prodId}|${sizeId}`;
  panier[key] = (panier[key] || 0) + 1;
  sauvegarder();
  const p = PRODUITS.find(x => x.id === prodId);
  const t = p.tailles.find(x => x.id === sizeId);
  afficherToast(`✓ ${p.nom} ${t.nom} ajouté`);
  // pulse badge
  const badge = $("#cartBadge");
  badge.classList.remove("pulse");
  void badge.offsetWidth;
  badge.classList.add("pulse");
}
function incr(pid, sid) { const k = `${pid}|${sid}`; panier[k] = (panier[k] || 0) + 1; sauvegarder(); }
function decr(pid, sid) { const k = `${pid}|${sid}`; if (!panier[k]) return; panier[k]--; if (panier[k] <= 0) delete panier[k]; sauvegarder(); }

function calculNombre() { return Object.values(panier).reduce((a,b) => a+b, 0); }
function calculSousTotal() {
  return Object.entries(panier).reduce((tot, [key, qte]) => {
    const [pid, sid] = key.split("|");
    const p = PRODUITS.find(x => x.id === Number(pid));
    const t = p?.tailles.find(x => x.id === sid);
    return tot + (t ? t.prix * qte : 0);
  }, 0);
}
function calculReduction() {
  if (!promo) return 0;
  const st = calculSousTotal();
  return promo.type === "percent" ? Math.round(st * promo.value / 100) : promo.value;
}
function calculLivraison() {
  const zone = $("#zone")?.value;
  if (!zone) return null;
  const z = CONFIG.deliveryZones.find(z => z.id === zone);
  if (!z) return null;
  if (calculSousTotal() - calculReduction() >= CONFIG.freeDeliveryFrom) return 0;
  return z.fee;
}
function calculTotal() {
  const st = calculSousTotal(), red = calculReduction(), liv = calculLivraison() ?? 0;
  return st - red + liv;
}

function sauvegarder() {
  localStorage.setItem("panierJus", JSON.stringify(panier));
  majAffichage();
  majTotaux();
}

function majAffichage() {
  const nb = calculNombre();
  const badge = $("#cartBadge");
  badge.textContent = nb;
  badge.classList.toggle("hidden", nb === 0);
  const fc = $("#floatingCart");
  fc.hidden = nb === 0;
  $("#fcBadge").textContent = nb;
  $("#fcTotal").textContent = fmt(calculSousTotal());
  majPanier();
  majProgress();
}

function majProgress() {
  const wrap = $("#progressWrap");
  const info = $("#progressInfo");
  const fill = $("#progressFill");
  const st = calculSousTotal();
  const seuil = CONFIG.freeDeliveryFrom;

  if (st === 0) { wrap.hidden = true; return; }
  wrap.hidden = false;
  if (st >= seuil) {
    info.innerHTML = `🎉 <strong>Livraison gratuite débloquée !</strong>`;
    fill.style.width = "100%";
  } else {
    const reste = seuil - st;
    const pct = Math.min(100, (st / seuil) * 100);
    info.innerHTML = `Plus que <strong>${fmt(reste)}</strong> pour la livraison gratuite 🚚`;
    fill.style.width = pct + "%";
  }
}

function majPanier() {
  const items = $("#cartItems");
  if (calculNombre() === 0) {
    items.innerHTML = `<div class="cart-empty"><div class="big">🥤</div><p>Votre panier est vide</p></div>`;
    return;
  }
  items.innerHTML = Object.entries(panier).map(([key, qte]) => {
    const [pid, sid] = key.split("|");
    const p = PRODUITS.find(x => x.id === Number(pid));
    const t = p?.tailles.find(x => x.id === sid);
    if (!p || !t) return "";
    return `
      <div class="cart-line">
        <div class="cl-emoji" style="background:${gradFor(p.emoji)}">${p.emoji}</div>
        <div class="cl-info">
          <div class="cl-name">${p.nom}</div>
          <div class="cl-meta">${t.nom} · ${fmt(t.prix)}</div>
        </div>
        <div class="cl-controls">
          <button onclick="decr(${p.id},'${t.id}')">−</button>
          <span class="cl-qte">${qte}</span>
          <button onclick="incr(${p.id},'${t.id}')">+</button>
        </div>
      </div>
    `;
  }).join("");
}

function majTotaux() {
  const st = calculSousTotal(), red = calculReduction(), liv = calculLivraison();
  $("#subtotal").textContent = fmt(st);
  $("#promoLine").hidden = red === 0;
  $("#promoValue").textContent = "-" + fmt(red);
  $("#deliveryFee").textContent = liv === null ? "—" : (liv === 0 ? "Gratuite 🎉" : fmt(liv));
  $("#total").textContent = fmt(st - red + (liv ?? 0));
}

function remplirZones() {
  const sel = $("#zone");
  if (sel.options.length > 1) return;
  CONFIG.deliveryZones.forEach(z => {
    const o = document.createElement("option");
    o.value = z.id;
    o.textContent = `${z.nom} (+${fmt(z.fee)})`;
    sel.appendChild(o);
  });
}

/* ---------- Favoris ---------- */
function toggleFav(id) {
  const i = favoris.indexOf(id);
  if (i >= 0) favoris.splice(i, 1); else favoris.push(id);
  localStorage.setItem("favorisJus", JSON.stringify(favoris));
  renderMenu();
}

/* ---------- Toast ---------- */
let toastT;
function afficherToast(msg) {
  const t = $("#toast");
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(toastT);
  toastT = setTimeout(() => t.classList.remove("show"), 2200);
}

/* ---------- Commande WhatsApp ---------- */
$("#orderForm")?.addEventListener("submit", (e) => {
  e.preventDefault();
  const nom = $("#nom").value.trim();
  const tel = $("#tel").value.trim();
  const adr = $("#adresse").value.trim();
  const zoneId = $("#zone").value;
  const note = $("#note").value.trim();

  if (!nom || !tel || !adr || !zoneId) { afficherToast("Remplis tous les champs obligatoires"); return; }
  const zone = CONFIG.deliveryZones.find(z => z.id === zoneId);
  const numero = "CMD-" + Date.now().toString().slice(-6);

  let l = [`🍹 *Nouvelle commande* (${numero})`, "", "Bonjour, je souhaite commander :", ""];
  Object.entries(panier).forEach(([key, qte]) => {
    const [pid, sid] = key.split("|");
    const p = PRODUITS.find(x => x.id === Number(pid));
    const t = p?.tailles.find(x => x.id === sid);
    if (p && t) l.push(`• ${qte} × ${p.nom} ${t.nom} — ${fmt(t.prix * qte)}`);
  });
  l.push("");
  l.push(`Sous-total : ${fmt(calculSousTotal())}`);
  if (calculReduction() > 0) l.push(`Promo (${promo.code}) : -${fmt(calculReduction())}`);
  const liv = calculLivraison();
  l.push(`Livraison (${zone.nom}) : ${liv === 0 ? "gratuite" : fmt(liv)}`);
  l.push(`*Total : ${fmt(calculTotal())}*`);
  l.push("");
  l.push(`👤 ${nom}`);
  l.push(`📞 ${tel}`);
  l.push(`📍 ${adr} — ${zone.nom}`);
  if (note) l.push(`📝 ${note}`);

  window.open(`https://wa.me/${CONFIG.whatsappNumber}?text=${encodeURIComponent(l.join("\n"))}`, "_blank");
  panierAPI.fermer();
  afficherToast("Redirection vers WhatsApp…");
  setTimeout(() => { panier = {}; promo = null; sauvegarder(); }, 800);
});

/* ---------- Theme ---------- */
function setTheme(t) {
  document.documentElement.setAttribute("data-theme", t);
  localStorage.setItem("theme", t);
  document.querySelector('meta[name=theme-color]').setAttribute("content", t === "dark" ? "#0a0e0d" : "#fafaf9");
}
const savedTheme = localStorage.getItem("theme");
if (savedTheme) setTheme(savedTheme);
else if (window.matchMedia("(prefers-color-scheme: light)").matches) setTheme("light");
$("#themeToggle")?.addEventListener("click", () => {
  setTheme(document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark");
});

/* ---------- Reveal + compteurs ---------- */
const io = new IntersectionObserver((entries) => {
  entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add("visible"); io.unobserve(e.target); } });
}, { threshold: 0.08 });
function observerReveal() { $$(".reveal:not(.visible)").forEach(el => io.observe(el)); }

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

/* ---------- Événements UI ---------- */
$("#search")?.addEventListener("input", (e) => { filtreSearch = e.target.value; renderMenu(); });
$$(".chip").forEach(c => c.addEventListener("click", () => {
  $$(".chip").forEach(x => x.classList.remove("active"));
  c.classList.add("active");
  filtreCat = c.dataset.cat;
  renderMenu();
}));
$("#sort")?.addEventListener("change", (e) => { tri = e.target.value; renderMenu(); });
$("#zone")?.addEventListener("change", majTotaux);
$("#overlay")?.addEventListener("click", () => panierAPI.fermer());
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    if ($("#quickview").classList.contains("active")) fermerQuickView();
    if ($("#drawer").classList.contains("active")) panierAPI.fermer();
  }
});

// Ripple effect
document.addEventListener("pointerdown", (e) => {
  const btn = e.target.closest(".ripple");
  if (!btn) return;
  const rect = btn.getBoundingClientRect();
  btn.style.setProperty("--x", (e.clientX - rect.left) + "px");
  btn.style.setProperty("--y", (e.clientY - rect.top) + "px");
});

/* ---------- Init ---------- */
initUI();
renderMenu();
majAffichage();
majTotaux();
animerCompteurs();
$$(".bento-card, .section-head, .avis-card, .faq-item").forEach(el => el.classList.add("reveal"));
observerReveal();
