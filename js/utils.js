// Fonctions utilitaires partagées (affichage de données venant de la base).

const HTML_ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (char) => HTML_ESCAPES[char]);
}

// Affiche un message dans l'élément [data-notice] de la page.
function setNotice(message, isError = false) {
  const el = document.querySelector('[data-notice]');
  if (!el) return;
  el.textContent = message;
  el.className = `msg ${isError ? 'msg-error' : 'msg-ok'}`;
  el.hidden = !message;
}

function formatPrice(value) {
  return Number(value).toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';
}

// Prix au kilo d'un produit qui n'est pas vendu au kilo (botte, pièce, barquette…), calculé à partir
// du poids d'une unité renseigné par l'admin. Renvoie null si le produit se vend au kilo ou si le poids est inconnu.
function pricePerKilo(product) {
  if (!product.unit_weight_grams || product.unit.trim().toLowerCase() === 'kg') return null;
  return ((promoUnitPrice(product) ?? product.price) * 1000) / product.unit_weight_grams; // prix remisé si promo en %
}

// ---------- types de vente et catégories (mêmes valeurs que les contraintes de la table products) ----------
// Au kilo, le client choisit par 0,5 kg ; à la barquette ou à la pièce, par 1.
const SALE_UNITS = {
  kg: { label: 'Au kilo', priceLabel: 'Prix au kilo', step: 0.5 },
  barquette: { label: 'À la barquette', priceLabel: 'Prix de la barquette', step: 1 },
  'pièce': { label: 'À la pièce', priceLabel: 'Prix à la pièce', step: 1 },
  panier: { label: 'Au panier (panier composé)', priceLabel: 'Prix du panier', step: 1 },
};
const PRODUCT_CATEGORIES = ['Fruits', 'Légumes', 'Paniers', 'Épicerie'];

// Pas de quantité (qtyStep), arrondi (roundQty) et montant d'une ligne (lineTotal) : voir js/cart.js.

// 1.5, 'kg' → « 1,5 kg » ; 2, 'barquette' → « 2 barquettes » ; 1, 'pièce' → « 1 pièce ».
function formatQty(qty, unit) {
  const n = Number(qty);
  const number = n.toLocaleString('fr-FR', { maximumFractionDigits: 1 });
  if (unit === 'kg') return `${number} kg`;
  return `${number} ${unit}${n >= 2 ? 's' : ''}`;
}

// ---------- zones de livraison ----------
// Une zone liste des codes postaux (5 chiffres) et/ou des départements entiers (2 chiffres, ex. « 78 »).
// Comme en base (private.create_order), un code postal exact l'emporte sur un département.
function findZoneFor(zones, postalCode) {
  if (!/^\d{5}$/.test(postalCode)) return null;
  return (
    zones.find((zone) => zone.postal_codes.includes(postalCode)) ??
    zones.find((zone) => zone.postal_codes.includes(postalCode.slice(0, 2))) ??
    null
  );
}

// ['78'] → « tout le 78 » ; ['75001', '75002'] → « 75001, 75002 ».
function describeZoneCodes(codes) {
  return codes.map((code) => (code.length === 2 ? `tout le ${code}` : code)).join(', ');
}

function formatDate(isoDate) {
  return new Date(isoDate).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' });
}

// ---------- commandes et livraisons ----------

// Une nouvelle commande est « pending » : l'administration la valide par SMS (voir admin/commande.html),
// puis la passe en « confirmed ». `customerLabel` : libellé affiché au client, s'il diffère.
const ORDER_STATUSES = {
  pending: { label: 'À valider', customerLabel: 'En attente de validation', badge: 'badge-warn' },
  confirmed: { label: 'Validée', badge: 'badge-info' },
  preparing: { label: 'En préparation', badge: 'badge-info' },
  out_for_delivery: { label: 'En livraison', badge: 'badge-info' },
  delivered: { label: 'Livrée', badge: 'badge-ok' },
  cancelled: { label: 'Annulée', badge: '' },
};

const PAYMENT_STATUSES = { unpaid: 'À régler', paid: 'Payée', refunded: 'Remboursée' };

// Messages du formulaire de contact (valeurs de `subject` et `status` en base).
const CONTACT_SUBJECTS = {
  order: 'Une commande',
  product: 'Un produit',
  delivery: 'La livraison',
  account: 'Mon compte',
  other: 'Autre',
};

const MESSAGE_STATUSES = {
  new: { label: 'Nouveau', badge: 'badge-warn' },
  read: { label: 'Lu', badge: '' },
  done: { label: 'Traité', badge: 'badge-ok' },
};

// Jours de la semaine, indexés comme `weekday` en base (1 = lundi … 7 = dimanche).
const WEEKDAY_NAMES = ['', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];

// Nombre maximal d'adresses enregistrées par client (imposé par la base : private.prepare_address).
const MAX_ADDRESSES = 10;

function formatOrderNumber(number) {
  return `CF-${String(number).padStart(5, '0')}`;
}

function orderStatusLabel(status, forCustomer = false) {
  const known = ORDER_STATUSES[status];
  if (!known) return status;
  return (forCustomer && known.customerLabel) || known.label;
}

function orderStatusBadge(status, forCustomer = false) {
  const badge = ORDER_STATUSES[status]?.badge ?? '';
  return `<span class="badge ${badge}">${escapeHtml(orderStatusLabel(status, forCustomer))}</span>`;
}

// Numéro de téléphone utilisable dans un lien sms: ou tel: (chiffres et « + » uniquement).
function phoneForLink(phone) {
  return String(phone ?? '').replace(/[^0-9+]/g, '');
}

// Date « jour seul » de la base (AAAA-MM-JJ) : on évite new Date('AAAA-MM-JJ'),
// interprétée en UTC, qui peut afficher la veille selon le fuseau.
function parseDay(isoDay) {
  const [year, month, day] = isoDay.split('-').map(Number);
  return new Date(year, month - 1, day);
}

function formatDay(isoDay) {
  return parseDay(isoDay).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
}

// Jour au format AAAA-MM-JJ à partir d'un objet Date (fuseau du navigateur).
function toIsoDay(date) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

// '09:00:00' → '9h00'
function formatTime(time) {
  const [hours, minutes] = time.split(':');
  return `${Number(hours)}h${minutes}`;
}

function formatSlot(start, end) {
  return `${formatTime(start)} – ${formatTime(end)}`;
}

// Fonctionne pour une commande comme pour une adresse enregistrée (mêmes colonnes).
function formatAddress(order) {
  return [order.address_line1, order.address_line2, `${order.postal_code} ${order.city}`]
    .filter(Boolean)
    .join(', ');
}

function formatDateTime(isoDate) {
  return new Date(isoDate).toLocaleString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

function productInitial(name) {
  return escapeHtml((name || '?').trim().charAt(0).toUpperCase());
}

// Couleur pastel (1 à 5) derrière un produit : toujours la même pour un même nom.
function productTint(product) {
  const name = String((product && product.name) || '');
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
  return (hash % 5) + 1;
}

// « Vendu au kg », « Vendu à la barquette », « Vendu à la pièce ».
function saleUnitText(unit) {
  if (unit === 'kg') return 'Vendu au kilo';
  if (unit === 'barquette') return 'Vendu à la barquette';
  if (unit === 'pièce') return 'Vendu à la pièce';
  if (unit === 'panier') return 'Panier composé';
  return unit ? `Vendu par ${unit}` : '';
}

// ---------- promotions ----------
// Mêmes règles qu'en base (private.promo_discount et private.promo_label) : la base recalcule
// toujours la remise au moment de la commande, ces fonctions ne servent qu'à l'affichage.
const PROMO_TYPES = {
  percent: 'Réduction en pourcentage (ex. -20 %)',
  buy_get: 'X achetés = Y offerts (ex. 3 achetés + 1 offert)',
  bundle: 'Prix du lot (ex. 3 pour 5 €)',
  percent_from: 'Réduction dès X achetés (ex. -20 % dès 3)',
};
const PROMO_FIELDS = ['promo_type', 'promo_percent', 'promo_qty', 'promo_free_qty', 'promo_bundle_price', 'promo_ends_on'];

// Promo en cours : un type connu, et pas de date de fin ou une date de fin pas encore passée.
function promoActive(product) {
  if (!product || !PROMO_TYPES[product.promo_type]) return false;
  return !product.promo_ends_on || product.promo_ends_on >= toIsoDay(new Date());
}

// « -20 % », « 3 achetés + 1 offert », « 3 pour 5,00 € », « -20 % dès 3 » (« kg » ajouté pour le kilo).
function promoLabel(product) {
  const kg = product.unit === 'kg' ? ' kg' : '';
  const x = Number(product.promo_qty);
  const y = Number(product.promo_free_qty);
  switch (product.promo_type) {
    case 'percent': return `-${product.promo_percent} %`;
    case 'percent_from': return `-${product.promo_percent} % dès ${x}${kg}`;
    case 'buy_get': return `${x}${kg} acheté${x > 1 ? 's' : ''} + ${y}${kg} offert${y > 1 ? 's' : ''}`;
    case 'bundle': return `${x}${kg} pour ${formatPrice(product.promo_bundle_price)}`;
    default: return '';
  }
}

// Remise (en euros) sur une ligne de ce produit pour cette quantité ; 0 sans promo en cours.
// Calcul en centimes pour arriver exactement au même montant que la base.
function promoDiscount(product, qty) {
  if (!promoActive(product)) return 0;
  const priceCents = Math.round(Number(product.price) * 100);
  const tenths = Math.round(Number(qty) * 10);
  const baseCents = Math.round((priceCents * tenths) / 10);
  const x = Number(product.promo_qty);
  const y = Number(product.promo_free_qty);
  const percent = Number(product.promo_percent);
  let cents = 0;
  if (product.promo_type === 'percent') cents = Math.round((baseCents * percent) / 100);
  else if (product.promo_type === 'percent_from') cents = tenths >= x * 10 ? Math.round((baseCents * percent) / 100) : 0;
  else if (product.promo_type === 'buy_get') cents = priceCents * Math.floor(tenths / ((x + y) * 10)) * y;
  else if (product.promo_type === 'bundle') {
    cents = Math.floor(tenths / (x * 10)) * (priceCents * x - Math.round(Number(product.promo_bundle_price) * 100));
  }
  return Math.min(Math.max(cents, 0), baseCents) / 100;
}

// Ce qu'il manque dans le panier pour profiter (encore) de la promo, ou '' s'il ne manque rien.
function promoHint(product, qty) {
  if (!promoActive(product) || product.promo_type === 'percent') return '';
  const tenths = Math.round(Number(qty) * 10);
  const x = Number(product.promo_qty) * 10;
  let missing = 0;
  if (product.promo_type === 'percent_from') missing = Math.max(x - tenths, 0);
  else if (product.promo_type === 'bundle') missing = tenths % x === 0 ? 0 : x - (tenths % x);
  else if (product.promo_type === 'buy_get') {
    const group = x + Number(product.promo_free_qty) * 10;
    const rest = tenths % group;
    missing = rest >= x ? group - rest : 0;
  }
  return missing > 0 ? `Ajoutez ${formatQty(missing / 10, product.unit)} pour profiter de la promo.` : '';
}

// Prix unitaire après une réduction en pourcentage (prix barré sur les cartes), sinon null.
function promoUnitPrice(product) {
  if (!promoActive(product) || product.promo_type !== 'percent') return null;
  return Math.round(Number(product.price) * (100 - Number(product.promo_percent))) / 100;
}

// « jusqu'au 31 décembre » si la promo a une date de fin.
function promoUntil(product) {
  if (!promoActive(product) || !product.promo_ends_on) return '';
  return `jusqu'au ${parseDay(product.promo_ends_on).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}`;
}

// Bandeau rouge posé en bas de la photo du produit : « PROMO -20 % ».
// Hors simple pourcentage, le libellé est plus long : il est écrit un peu plus petit.
function promoBand(product) {
  if (!promoActive(product)) return '';
  const long = product.promo_type === 'percent' ? '' : ' promo-band--long';
  const free = Number(product.promo_free_qty);
  // Version courte de « 3 achetés + 1 offert », pour tenir sur une ligne ; l'encadré détaille le calcul.
  const label = product.promo_type === 'buy_get' ? `${Number(product.promo_qty)} + ${free} offert${free > 1 ? 's' : ''}` : promoLabel(product);
  return `<span class="promo-band${long}"><span class="promo-word">Promo</span> <strong>${escapeHtml(label)}</strong></span>`;
}

// Classe ajoutée à la carte d'un produit en promo (contour rouge).
function promoCardClass(product) {
  return promoActive(product) ? ' is-promo' : '';
}

// Ce que le client gagne, en euros : « Vous économisez 1,39 € / kg »,
// « 4 pièces pour 6,00 € au lieu de 8,00 € », « Dès 3 kg : 2,48 € / kg au lieu de 3,10 € ».
function promoGain(product) {
  if (!promoActive(product)) return '';
  const price = Number(product.price);
  const lot = (qty) => `${formatQty(qty, product.unit)} pour ${formatPrice(price * qty - promoDiscount(product, qty))} au lieu de ${formatPrice(price * qty)}`;
  const x = Number(product.promo_qty);
  switch (product.promo_type) {
    case 'percent': return `Vous économisez ${formatPrice(price - promoUnitPrice(product))}${product.unit === 'panier' ? '' : ` / ${product.unit}`}`;
    case 'percent_from': return `Dès ${formatQty(x, product.unit)} : ${formatPrice(Math.round(price * (100 - Number(product.promo_percent))) / 100)} / ${product.unit} au lieu de ${formatPrice(price)}`;
    case 'buy_get': return lot(x + Number(product.promo_free_qty));
    case 'bundle': return lot(x);
    default: return '';
  }
}

// Encadré sous le prix : le gain, puis la date de fin s'il y en a une.
function promoNote(product) {
  if (!promoActive(product)) return '';
  const until = promoUntil(product);
  return `<p class="promo-note"><strong>${escapeHtml(promoGain(product)).replace(/ (?=€)/g, '&nbsp;')}</strong>${until ? ` <span>${escapeHtml(until)}</span>` : ''}</p>`;
}

// Produits en promo d'abord, sans changer l'ordre du reste.
function promosFirst(products) {
  return [...products.filter(promoActive), ...products.filter((p) => !promoActive(p))];
}

// Prix d'un produit, barré et remplacé par le prix remisé pour une réduction en pourcentage.
function priceWithPromo(product) {
  const reduced = promoUnitPrice(product);
  return reduced === null
    ? formatPrice(product.price)
    : `<s class="price-old"><span class="sr-only">Au lieu de </span>${formatPrice(product.price)}</s> <span class="price-now">${formatPrice(reduced)}</span>`;
}

function renderMedia(product, sizeClass) {
  if (product.image_url) {
    return `<img src="${escapeHtml(product.image_url)}" alt="" loading="lazy">`;
  }
  return `<span class="product-placeholder ${sizeClass || ''}">${productInitial(product.name)}</span>`;
}
