// Panier client, persisté dans localStorage. Partagé entre toutes les pages.
// Quantités : par 0,5 kg pour un produit au kilo, par 1 pour la barquette ou la pièce (qtyStep, js/utils.js).
const CART_STORAGE_KEY = 'croqfruit:cart';

// Pas de quantité d'un produit : 0,5 au kilo, 1 sinon (barquette, pièce, ou ancienne unité).
function qtyStep(unit) {
  return unit === 'kg' ? 0.5 : 1;
}

// Arrondit une quantité au pas de son unité (évite 1.4999… après des additions).
function roundQty(qty, unit) {
  const step = qtyStep(unit);
  return Math.round(Number(qty) / step) * step;
}

// Montant d'une ligne, arrondi au centime comme en base (order_items.line_total).
// Calcul en entiers (centimes × dixièmes) pour éviter les erreurs d'arrondi des nombres à virgule :
// 6,95 € × 1,5 kg = 10,425 → 10,43 €, comme round() en base.
function lineTotal(price, qty) {
  const tenthsOfCents = Math.round(Number(price) * 100) * Math.round(Number(qty) * 10);
  return Math.round(tenthsOfCents / 10) / 100;
}

let cartItems = loadCart();
const cartListeners = [];

function loadCart() {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveCart() {
  try {
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cartItems));
  } catch {
    // stockage indisponible (navigation privée, quota...) : le panier reste en mémoire
  }
  cartListeners.forEach((listen) => listen(cartItems));
}

const Cart = {
  getItems() {
    return cartItems;
  },
  getQty(productId) {
    return cartItems.find((item) => item.id === productId)?.qty ?? 0;
  },
  // Met le produit dans le panier avec cette quantité (bouton « Valider » de la boutique).
  put(product, qty) {
    const rounded = roundQty(qty, product.unit);
    if (rounded <= 0) {
      Cart.remove(product.id);
      return;
    }
    const existing = cartItems.find((item) => item.id === product.id);
    if (existing) {
      existing.qty = rounded;
    } else {
      cartItems.push({
        id: product.id,
        name: product.name,
        price: product.price,
        unit: product.unit,
        image_url: product.image_url || '',
        qty: rounded,
      });
    }
    saveCart();
  },
  // Ajoute (+1) ou retire (−1) un pas de quantité ; à zéro, le produit quitte le panier.
  step(productId, direction) {
    const item = cartItems.find((entry) => entry.id === productId);
    if (!item) return;
    Cart.setQty(productId, roundQty(item.qty + direction * qtyStep(item.unit), item.unit));
  },
  setQty(productId, qty) {
    if (qty <= 0) {
      cartItems = cartItems.filter((item) => item.id !== productId);
    } else {
      const existing = cartItems.find((item) => item.id === productId);
      if (existing) existing.qty = qty;
    }
    saveCart();
  },
  remove(productId) {
    cartItems = cartItems.filter((item) => item.id !== productId);
    saveCart();
  },
  clear() {
    cartItems = [];
    saveCart();
  },
  // Aligne le panier sur le catalogue actuel (nom, prix, unité) et retire les produits
  // devenus indisponibles. Renvoie les noms des produits retirés et de ceux dont le prix a changé.
  async syncWithCatalog() {
    const result = { removed: [], repriced: [] };
    if (!supabaseClient || cartItems.length === 0) return result;

    const { data, error } = await supabaseClient
      .from('products')
      .select('id, name, price, unit, image_url')
      .in('id', cartItems.map((item) => item.id));
    if (error) return result; // hors ligne ou panier ancien : on laisse le panier tel quel

    const fresh = new Map(data.map((product) => [product.id, product]));
    cartItems = cartItems.filter((item) => {
      if (fresh.has(item.id)) return true;
      result.removed.push(item.name);
      return false;
    });
    cartItems.forEach((item) => {
      const product = fresh.get(item.id);
      if (Number(product.price) !== Number(item.price) || product.unit !== item.unit) result.repriced.push(product.name);
      Object.assign(item, {
        name: product.name,
        price: product.price,
        unit: product.unit,
        image_url: product.image_url || '',
        // Unité changée (ex. kg → pièce) : la quantité est ramenée au pas de la nouvelle unité.
        qty: Math.max(roundQty(item.qty, product.unit), qtyStep(product.unit)),
      });
    });
    saveCart();
    return result;
  },
  // Nombre de produits différents (pastille du panier, « 3 articles »).
  getCount() {
    return cartItems.length;
  },
  getSubtotal() {
    return Math.round(cartItems.reduce((sum, item) => sum + lineTotal(item.price, item.qty), 0) * 100) / 100;
  },
  subscribe(listen) {
    cartListeners.push(listen);
    listen(cartItems);
  },
};

function renderCartBadge() {
  document.querySelectorAll('[data-cart-badge]').forEach((badge) => {
    const count = Cart.getCount();
    badge.textContent = String(count);
    badge.hidden = count === 0;
  });
}

Cart.subscribe(renderCartBadge);
