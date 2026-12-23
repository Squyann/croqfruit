// Accueil : paniers du moment (produits du rayon « Paniers ») et aperçu des autres produits,
// choisis par l'admin (« Mettre en accueil » : 3 paniers et 5 produits au plus) ou, sans choix, les derniers ajoutés ;
// avec un bouton vert qui ajoute directement au panier. Sans produit (ou si la base ne répond pas),
// le bandeau « Voir la boutique » reste affiché et la rangée des paniers reste masquée.
const HOME_BASKETS_SHOWN = 3;
const HOME_PRODUCTS_SHOWN = 5;

// Les produits mis en avant par l'admin s'il y en a, sinon les plus récents.
function pickForHome(list, max) {
  const newest = [...list].sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)));
  const featured = newest.filter((p) => p.featured);
  return (featured.length ? featured : newest).slice(0, max);
}
const CART_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 4h2l2.2 10.2a1.6 1.6 0 0 0 1.6 1.3h8.4a1.6 1.6 0 0 0 1.6-1.2L20.5 8H6.1"/><circle cx="9.5" cy="19.5" r="1.3"/><circle cx="17" cy="19.5" r="1.3"/></svg>';
const CHECK_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>';
const PEOPLE_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="9" cy="8" r="3.2"/><path d="M3 19c.8-3 3.2-4.6 6-4.6s5.2 1.6 6 4.6"/><path d="M16 5.2a3 3 0 0 1 0 5.6M18 14.6c1.6.6 2.6 2 3 4.4"/></svg>';

let productsById = new Map();
let homeCategory = 'all';
let others = [];

function addButton(product) {
  return `<button type="button" class="add-btn" data-add="${product.id}" aria-label="Ajouter ${escapeHtml(product.name)} au panier">${CART_SVG}</button>`;
}

function priceHtml(product) {
  return `<span class="price-big">${priceWithPromo(product)} ${product.unit === 'panier' ? '' : `<small>/ ${escapeHtml(product.unit)}</small>`}</span>`;
}

// Description d'un panier : « Pour 4 à 6 personnes. Le reste… » → ligne « personnes » + texte.
function splitBasketDescription(text) {
  const match = /^Pour (.+?personnes?)\.\s*/i.exec(text || '');
  return match ? { people: match[1], rest: text.slice(match[0].length) } : { people: '', rest: text || '' };
}

function renderBasketCard(product) {
  const { people, rest } = splitBasketDescription(product.description);
  return `
    <article class="basket-card${promoCardClass(product)}">
      <div class="basket-media tint-${productTint(product)}">${renderMedia(product)}${promoBand(product)}</div>
      <div class="basket-body">
        <h3>${escapeHtml(product.name)}</h3>
        ${people ? `<span class="basket-people">${PEOPLE_SVG}${escapeHtml(people)}</span>` : ''}
        ${rest ? `<p class="basket-desc">${escapeHtml(rest)}</p>` : ''}
        ${promoNote(product)}
        <div class="basket-foot">${priceHtml(product)}${addButton(product)}</div>
      </div>
    </article>`;
}

function renderTile(product) {
  const label = product.origin || product.category;
  return `
    <article class="tile${promoCardClass(product)}">
      ${label ? `<span class="ribbon" data-cat="${escapeHtml(product.category || '')}">${product.origin ? '<span class="sr-only">Provenance : </span>' : ''}${escapeHtml(label)}</span>` : ''}
      <div class="tile-media tint-${productTint(product)}">${renderMedia(product)}${promoBand(product)}</div>
      <h3>${escapeHtml(product.name)}</h3>
      <p class="tile-unit">${escapeHtml(saleUnitText(product.unit))}</p>
      ${promoNote(product)}
      <div class="basket-foot">${priceHtml(product)}${addButton(product)}</div>
    </article>`;
}

function renderHomeFilters() {
  const categories = [...new Set(others.map((p) => p.category).filter(Boolean))]
    .sort((a, b) => (PRODUCT_CATEGORIES.indexOf(a) + 1 || 99) - (PRODUCT_CATEGORIES.indexOf(b) + 1 || 99));
  const container = document.querySelector('[data-home-filters]');
  if (categories.length <= 1) { container.innerHTML = ''; return; }
  container.innerHTML = ['all', ...categories].map((cat) => `
    <button type="button" class="filter-chip${cat === homeCategory ? ' is-active' : ''}" data-category="${escapeHtml(cat)}" aria-pressed="${cat === homeCategory}">${cat === 'all' ? 'Tous' : escapeHtml(cat)}</button>`).join('');
}

function renderHomeGrid() {
  const visible = homeCategory === 'all' ? others : others.filter((p) => p.category === homeCategory);
  document.querySelector('[data-home-products]').innerHTML = visible.slice(0, HOME_PRODUCTS_SHOWN).map(renderTile).join('');
}

// ---------- bannière des promos ----------
// Annonce les promos en cours et renvoie vers la boutique filtrée. Ce n'est pas une rangée de produits :
// la limite de 5 produits et 3 paniers sur l'accueil reste entière.
const PROMO_NAMES_SHOWN = 3;
function renderPromoBanner(products) {
  const promos = products.filter(promoActive);
  if (promos.length === 0) return;
  const percents = promos.filter((p) => p.promo_percent).map((p) => Number(p.promo_percent));
  const best = Math.max(0, ...percents);
  // Sur l'autocollant : la meilleure réduction ; « jusqu'à » dès que toutes les promos ne sont pas à ce taux.
  const upTo = promos.some((p) => p.promo_type !== 'percent' || Number(p.promo_percent) !== best);
  document.querySelector('[data-promo-sticker]').innerHTML = best
    ? `${upTo ? '<small>jusqu\'à</small>' : ''}<strong>-${best} %</strong>`
    : '<strong>Promo</strong>';
  document.querySelector('[data-promo-title]').textContent = promos.length > 1 ? `${promos.length} promos en ce moment` : 'La promo du moment';
  const more = promos.length - PROMO_NAMES_SHOWN;
  document.querySelector('[data-promo-names]').innerHTML = promos.slice(0, PROMO_NAMES_SHOWN)
    .map((p) => `<li>${escapeHtml(p.name)} <strong>${escapeHtml(promoLabel(p))}</strong></li>`).join('')
    + (more > 0 ? `<li>et ${more} autre${more > 1 ? 's' : ''}</li>` : '');
  document.querySelector('[data-promo-cta]').textContent = promos.length > 1 ? 'Voir les promos' : 'En profiter';
  document.querySelector('[data-promo-banner]').hidden = false;
}

// ---------- ajout au panier ----------
let toastTimer;
function showToast(text) {
  const toast = document.querySelector('[data-toast]');
  toast.innerHTML = `${escapeHtml(text)} <a href="panier.html">Voir le panier</a>`;
  toast.hidden = false;
  toast.classList.remove('is-leaving');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.classList.add('is-leaving');
    toastTimer = setTimeout(() => { toast.hidden = true; }, 200);
  }, 3200);
}

// Retour visuel d'un ajout : le bouton passe en coche jaune, la pastille du panier rebondit.
const doneTimers = new WeakMap();
function celebrateAdd(button) {
  button.innerHTML = CHECK_SVG;
  button.classList.add('is-done');
  clearTimeout(doneTimers.get(button));
  doneTimers.set(button, setTimeout(() => {
    button.innerHTML = CART_SVG;
    button.classList.remove('is-done');
  }, 1200));
  document.querySelectorAll('[data-cart-badge]').forEach((badge) => {
    badge.classList.remove('is-bump');
    void badge.offsetWidth; // relance l'animation même si on ajoute plusieurs fois de suite
    badge.classList.add('is-bump');
  });
}

document.addEventListener('click', (event) => {
  const add = event.target.closest('[data-add]');
  if (add) {
    const product = productsById.get(add.dataset.add);
    if (!product) return;
    // Un clic = 1 kg, 1 barquette, 1 pièce ou 1 panier de plus.
    const step = product.unit === 'kg' ? 1 : qtyStep(product.unit);
    Cart.put(product, Math.min(Cart.getQty(product.id) + step, 99));
    celebrateAdd(add);
    showToast(`${product.name} ajouté au panier.`);
    return;
  }
  const chip = event.target.closest('[data-home-filters] [data-category]');
  if (chip) {
    homeCategory = chip.dataset.category;
    renderHomeFilters();
    renderHomeGrid();
  }
});

// ---------- carrousel des paniers ----------
function setupCarousel() {
  const track = document.querySelector('[data-baskets]');
  const prev = document.querySelector('[data-carousel="-1"]');
  const next = document.querySelector('[data-carousel="1"]');
  const refresh = () => {
    const max = track.scrollWidth - track.clientWidth;
    prev.hidden = track.scrollLeft <= 4;
    next.hidden = track.scrollLeft >= max - 4;
  };
  [prev, next].forEach((button) => button.addEventListener('click', () => {
    track.scrollBy({ left: Number(button.dataset.carousel) * track.clientWidth * 0.9 });
  }));
  track.addEventListener('scroll', refresh, { passive: true });
  window.addEventListener('resize', refresh);
  refresh();
}

(async () => {
  const { products, error } = await fetchProducts();
  if (error || products.length === 0) return;
  productsById = new Map(products.map((p) => [p.id, p]));
  Cart.refreshFrom(products);

  renderPromoBanner(products);

  const baskets = promosFirst(pickForHome(products.filter((p) => p.category === 'Paniers'), HOME_BASKETS_SHOWN));
  if (baskets.length) {
    document.querySelector('[data-baskets]').innerHTML = baskets.map(renderBasketCard).join('');
    document.querySelector('[data-home-baskets]').hidden = false;
    setupCarousel();
  }

  others = promosFirst(pickForHome(products.filter((p) => p.category !== 'Paniers'), HOME_PRODUCTS_SHOWN));
  if (others.length === 0) return;
  renderHomeFilters();
  renderHomeGrid();
  document.querySelector('[data-home-products]').hidden = false;
  document.querySelector('[data-home-banner]').hidden = true;
})();
