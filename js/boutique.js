let allProducts = [];
let productsById = new Map();
let activeCategory = 'all';
// Filtre « Promos » (boutique.html?cat=promos) : les produits en promotion, tous rayons confondus.
const PROMO_FILTER = 'promos';
// Recherche depuis l'en-tête (boutique.html?q=tomate) : sans accents ni majuscules.
const searchQuery = (new URLSearchParams(window.location.search).get('q') || '').trim().slice(0, 60);
const normalize = (text) => String(text || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
function matchesSearch(product) {
  const text = normalize(`${product.name} ${product.category} ${product.origin} ${product.description}`);
  return normalize(searchQuery).split(/\s+/).every((word) => text.includes(word));
}

// Quantité choisie sur chaque carte, avant « Valider ». Par défaut : celle déjà dans le panier,
// sinon 1 kg, 1 barquette ou 1 pièce.
const chosenQty = new Map();

function defaultQty(product) {
  return Cart.getQty(product.id) || (product.unit === 'kg' ? 1 : qtyStep(product.unit));
}

function renderBuyControl(product) {
  const qty = chosenQty.get(product.id) ?? defaultQty(product);
  const inCart = Cart.getQty(product.id);
  const step = formatQty(qtyStep(product.unit), product.unit);
  return `
    <div class="product-buy">
      <div class="stepper" role="group" aria-label="Quantité de ${escapeHtml(product.name)}">
        <button type="button" data-action="decrement" aria-label="Retirer ${escapeHtml(step)}" ${qty <= qtyStep(product.unit) ? 'disabled' : ''}>−</button>
        <span class="stepper-qty" aria-live="polite">${escapeHtml(formatQty(qty, product.unit))}</span>
        <button type="button" data-action="increment" aria-label="Ajouter ${escapeHtml(step)}">+</button>
      </div>
      <button type="button" class="btn btn-primary btn-sm" data-action="validate">Valider</button>
    </div>
    <p class="product-in-cart" ${inCart ? '' : 'hidden'}>Dans votre panier : ${escapeHtml(formatQty(inCart, product.unit))}</p>`;
}

function updateCardControl(productId) {
  const product = productsById.get(productId);
  const slot = document.querySelector(`.product-card[data-product-id="${productId}"] [data-qty-control]`);
  if (product && slot) slot.innerHTML = renderBuyControl(product);
}

// Après « Valider » : le bouton confirme brièvement l'ajout.
function flashValidated(productId) {
  const button = document.querySelector(`.product-card[data-product-id="${productId}"] [data-action="validate"]`);
  if (!button) return;
  button.textContent = 'Ajouté ✓';
  button.classList.add('is-done');
  setTimeout(() => {
    button.textContent = 'Valider';
    button.classList.remove('is-done');
  }, 1600);
}

// Petite bulle « i » qui affiche la description du produit, s'il y en a une.
function renderInfoBubble(product) {
  if (!product.description) return '';
  const bubbleId = `desc-${product.id}`;
  return `
    <span class="info-wrap">
      <button type="button" class="info-btn" data-info-toggle aria-expanded="false" aria-controls="${escapeHtml(bubbleId)}" aria-label="Description de ${escapeHtml(product.name)}">i</button>
      <span class="info-bubble" id="${escapeHtml(bubbleId)}" role="note">${escapeHtml(product.description)}</span>
    </span>`;
}

function renderProductCard(product) {
  const perKilo = pricePerKilo(product);
  return `
    <article class="product-card${promoCardClass(product)}" data-product-id="${product.id}">
      <div class="product-media tint-${productTint(product)}">${renderMedia(product)}${promoBand(product)}</div>
      <div class="product-body">
        <div class="product-title">
          <h3 class="product-name">${escapeHtml(product.name)}</h3>
          ${product.origin ? `<span class="product-origin"><span class="sr-only">Provenance : </span>${escapeHtml(product.origin)}</span>` : ''}
          ${renderInfoBubble(product)}
        </div>
        <p class="product-sale">${escapeHtml(saleUnitText(product.unit))}</p>
        <div class="product-row">
          <div class="product-prices">
            <span class="product-price">${priceWithPromo(product)} <span class="product-unit">/ ${escapeHtml(product.unit)}</span></span>
            ${perKilo === null ? '' : `<span class="product-price-kilo">soit ${formatPrice(perKilo)} / kg</span>`}
          </div>
        </div>
        ${promoNote(product)}
        <div data-qty-control>${renderBuyControl(product)}</div>
      </div>
    </article>`;
}

function renderFilters(categories, promoCount) {
  const hasPromo = promoCount > 0;
  const container = document.getElementById('filters');
  if (categories.length <= 1 && !hasPromo) {
    container.innerHTML = '';
    return;
  }
  // Fruits, Légumes, Paniers, Épicerie dans cet ordre, puis une éventuelle autre catégorie (ancien produit).
  categories.sort((a, b) => (PRODUCT_CATEGORIES.indexOf(a) + 1 || 99) - (PRODUCT_CATEGORIES.indexOf(b) + 1 || 99));
  const chips = ['all', ...(hasPromo ? [PROMO_FILTER] : []), ...categories];
  container.innerHTML = chips
    .map((cat) => {
      const label = cat === 'all' ? 'Tous' : cat === PROMO_FILTER ? `Promos <span class="filter-count">${promoCount}</span>` : escapeHtml(cat);
      const active = cat === activeCategory ? ' is-active' : '';
      return `<button type="button" class="filter-chip${cat === PROMO_FILTER ? ' filter-chip--promo' : ''}${active}" data-category="${escapeHtml(cat)}" aria-pressed="${cat === activeCategory}">${label}</button>`;
    })
    .join('');
}

function renderGrid() {
  const grid = document.getElementById('products-grid');
  let visible = activeCategory === 'all' ? allProducts
    : activeCategory === PROMO_FILTER ? allProducts.filter(promoActive)
    : allProducts.filter((p) => p.category === activeCategory);
  if (searchQuery) visible = visible.filter(matchesSearch);

  if (visible.length === 0) {
    grid.innerHTML = searchQuery
      ? '<p class="state-message">Aucun produit ne correspond à votre recherche.</p>'
      : '<p class="state-message">Aucun produit dans cette catégorie pour le moment.</p>';
    return;
  }
  grid.innerHTML = visible.map(renderProductCard).join('');
}

function showState(message, detail) {
  document.getElementById('filters').innerHTML = '';
  document.getElementById('products-grid').innerHTML = `
    <div class="state-message">
      <strong>${escapeHtml(message)}</strong>
      ${detail ? escapeHtml(detail) : ''}
    </div>`;
}

async function loadProducts() {
  showState('Chargement des produits…');

  const { products, error } = await fetchProducts();

  if (error === 'not-configured') {
    showState(
      'La boutique n’est pas encore connectée à la base de données.',
      'Revenez bientôt pour découvrir nos produits en ligne.'
    );
    return;
  }
  if (error) {
    showState(
      'Impossible de charger les produits pour le moment.',
      'Merci de réessayer dans quelques instants.'
    );
    return;
  }
  if (products.length === 0) {
    showState('Aucun produit disponible pour le moment.', 'Revenez bientôt, la sélection change chaque semaine.');
    return;
  }

  allProducts = promosFirst(products); // les promos en tête de chaque rayon
  productsById = new Map(products.map((p) => [p.id, p]));

  // Pendant une recherche, seuls les rayons des produits trouvés sont proposés.
  const matching = searchQuery ? products.filter((p) => matchesSearch(p)) : products;
  const categories = [...new Set(matching.map((p) => p.category).filter(Boolean))];
  const promoCount = matching.filter(promoActive).length;
  // Lien depuis l'accueil (boutique.html?cat=Fruits) : le rayon demandé est présélectionné s'il existe.
  const wanted = new URLSearchParams(window.location.search).get('cat');
  if (wanted && (categories.includes(wanted) || (wanted === PROMO_FILTER && promoCount > 0))) activeCategory = wanted;
  renderFilters(categories, promoCount);
  Cart.refreshFrom(products);
  renderGrid();
}

// Rappel de la recherche en cours, avec un lien pour l'effacer.
if (searchQuery) {
  const note = document.getElementById('search-note');
  note.querySelector('strong').textContent = `« ${searchQuery} »`;
  note.hidden = false;
}

// ---------- bulles de description ----------
// Au survol (souris) ou au clic / toucher ; un clic ailleurs ou Échap referme la bulle ouverte.
function closeInfoBubbles(except) {
  document.querySelectorAll('.info-wrap.is-open').forEach((wrap) => {
    if (wrap === except) return;
    wrap.classList.remove('is-open');
    wrap.querySelector('[data-info-toggle]').setAttribute('aria-expanded', 'false');
  });
}

document.addEventListener('click', (event) => {
  const toggle = event.target.closest('[data-info-toggle]');
  const wrap = toggle?.closest('.info-wrap');
  closeInfoBubbles(wrap);
  if (!wrap) return;
  const open = wrap.classList.toggle('is-open');
  toggle.setAttribute('aria-expanded', String(open));
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') closeInfoBubbles();
});

// ---------- interactions sur la grille ----------
document.getElementById('products-grid').addEventListener('click', (event) => {
  const button = event.target.closest('[data-action]');
  if (!button) return;
  const card = button.closest('.product-card');
  const productId = card?.dataset.productId;
  if (!productId) return;

  const product = productsById.get(productId);
  if (!product) return;
  const step = qtyStep(product.unit);
  const current = chosenQty.get(productId) ?? defaultQty(product);

  const action = button.dataset.action;
  if (action === 'increment') {
    chosenQty.set(productId, Math.min(roundQty(current + step, product.unit), 99));
  } else if (action === 'decrement') {
    chosenQty.set(productId, Math.max(roundQty(current - step, product.unit), step));
  } else if (action === 'validate') {
    Cart.put(product, current);
    chosenQty.delete(productId);
    updateCardControl(productId);
    flashValidated(productId);
    return;
  }
  updateCardControl(productId);
});

document.getElementById('filters').addEventListener('click', (event) => {
  const chip = event.target.closest('[data-category]');
  if (!chip) return;
  activeCategory = chip.dataset.category;
  document.querySelectorAll('.filter-chip').forEach((el) => {
    el.classList.toggle('is-active', el.dataset.category === activeCategory);
    el.setAttribute('aria-pressed', String(el.dataset.category === activeCategory));
  });
  renderGrid();
});

// ---------- panier ----------
function renderCartDrawer() {
  const list = document.getElementById('cart-drawer-items');
  const items = Cart.getItems();

  if (items.length === 0) {
    list.innerHTML = '<p class="cart-empty">Votre panier est vide.</p>';
  } else {
    list.innerHTML = items.map(renderCartRow).join('');
  }
  document.getElementById('cart-subtotal').textContent = formatPrice(Cart.getSubtotal());
}

function renderCartRow(item) {
  return `
    <li class="cart-row" data-product-id="${escapeHtml(item.id)}">
      <div class="cart-row-media tint-${productTint(item)}">${renderMedia(item)}</div>
      <div class="cart-row-info">
        <span class="cart-row-name">${escapeHtml(item.name)}</span>
        <span class="cart-row-price">${formatPrice(item.price)} / ${escapeHtml(item.unit)} · ${itemTotalHtml(item)}</span>
        ${itemPromoHtml(item)}
      </div>
      <div class="cart-row-actions">
        <div class="stepper" role="group" aria-label="Quantité de ${escapeHtml(item.name)}">
          <button type="button" data-action="decrement" aria-label="Retirer ${escapeHtml(formatQty(qtyStep(item.unit), item.unit))}">−</button>
          <span class="stepper-qty">${escapeHtml(formatQty(item.qty, item.unit))}</span>
          <button type="button" data-action="increment" aria-label="Ajouter ${escapeHtml(formatQty(qtyStep(item.unit), item.unit))}">+</button>
        </div>
        <button type="button" class="cart-row-remove" data-action="remove" aria-label="Retirer ${escapeHtml(item.name)} du panier">✕</button>
      </div>
    </li>`;
}

document.getElementById('cart-drawer-items').addEventListener('click', (event) => {
  const button = event.target.closest('[data-action]');
  if (!button) return;
  const row = button.closest('.cart-row');
  const productId = row?.dataset.productId;
  if (!productId) return;

  const action = button.dataset.action;
  if (action === 'increment') {
    Cart.step(productId, 1);
  } else if (action === 'decrement') {
    Cart.step(productId, -1);
  } else if (action === 'remove') {
    Cart.remove(productId);
  }
  chosenQty.delete(productId);
  updateCardControl(productId);
});

function openCart() {
  document.body.classList.add('cart-open');
  document.getElementById('cart-drawer').setAttribute('aria-hidden', 'false');
}
function closeCart() {
  document.body.classList.remove('cart-open');
  document.getElementById('cart-drawer').setAttribute('aria-hidden', 'true');
}

document.querySelectorAll('[data-cart-trigger]').forEach((trigger) => {
  trigger.addEventListener('click', (event) => {
    event.preventDefault();
    openCart();
  });
});
document.getElementById('cart-close').addEventListener('click', closeCart);
document.getElementById('cart-backdrop').addEventListener('click', closeCart);
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') closeCart();
});

Cart.subscribe(renderCartDrawer);

if (window.location.hash === '#panier') openCart();

loadProducts();
