// Accueil : aperçu de quelques produits de la boutique. Sans produit (ou si la base ne répond pas),
// le bandeau « Voir la boutique » reste affiché à la place.
const HOME_PRODUCTS_SHOWN = 4;

function renderMiniCard(product) {
  return `
    <a class="mini-card" href="boutique.html">
      <span class="mini-media">${renderMedia(product)}</span>
      <span class="mini-body">
        <span class="mini-name">${escapeHtml(product.name)}</span>
        ${product.origin ? `<span class="mini-origin">${escapeHtml(product.origin)}</span>` : ''}
        <span class="mini-price">${formatPrice(product.price)} <small>/ ${escapeHtml(product.unit)}</small></span>
      </span>
    </a>`;
}

(async () => {
  const { products, error } = await fetchProducts();
  if (error || products.length === 0) return;

  const latest = [...products].sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)));
  const grid = document.querySelector('[data-home-products]');
  grid.innerHTML = latest.slice(0, HOME_PRODUCTS_SHOWN).map(renderMiniCard).join('');
  grid.hidden = false;
  document.querySelector('[data-home-banner]').hidden = true;

  const all = document.querySelector('[data-home-all]');
  all.firstChild.textContent = products.length > HOME_PRODUCTS_SHOWN ? `Voir les ${products.length} produits ` : 'Tout voir ';
  all.hidden = false;
})();
