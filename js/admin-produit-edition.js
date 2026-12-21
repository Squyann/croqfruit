// Ajout / modification d'un produit (admin) : /admin/produit-edition.html[?id=…]
const productId = new URLSearchParams(window.location.search).get('id');
const form = document.getElementById('product-form');
const loadingEl = document.getElementById('product-loading');
const submitBtn = form.querySelector('button[type="submit"]');
const deleteBtn = document.getElementById('delete-product');
const preview = document.getElementById('image-preview');
const removeImageRow = document.getElementById('remove-image-row');

let existing = null;

function showPreview(url) {
  preview.innerHTML = url ? `<img src="${escapeHtml(url)}" alt="Aperçu de la photo">` : '';
  preview.hidden = !url;
}

// Attention : `form.name` désignerait l'attribut name du <form>, pas le champ « name ».
const nameInput = form.elements.name;

const UNIT_HELP = {
  kg: 'Le client choisit sa quantité par 0,5 kg.',
  barquette: 'Le client choisit un nombre de barquettes.',
  'pièce': 'Le client choisit un nombre de pièces.',
  panier: 'Le client choisit un nombre de paniers.',
};

// Libellés qui dépendent du type de vente ; le poids d'une unité n'a de sens que hors kilo.
function refreshUnitFields() {
  const unit = form.unit.value;
  document.querySelector('[data-price-label]').textContent = SALE_UNITS[unit]?.priceLabel ?? 'Prix';
  document.querySelector('[data-unit-help]').textContent = UNIT_HELP[unit] ?? '';
  document.querySelector('[data-weight-field]').hidden = unit === 'kg' || !SALE_UNITS[unit];
  document.querySelector('[data-weight-unit]').textContent = unit;
}
form.unit.addEventListener('change', refreshUnitFields);
refreshUnitFields();

// ---------- promotion ----------
// Champs affichés selon le type de promo, et aperçu de ce que verra le client.
const promoFieldsEl = document.querySelector('[data-promo-fields]');
const promoPreview = document.querySelector('[data-promo-preview]');
const PROMO_QTY_LABELS = {
  buy_get: 'Quantité achetée',
  bundle: 'Nombre dans le lot',
  percent_from: 'À partir de (quantité)',
};

// Produit tel qu'il serait enregistré, d'après le formulaire (sert à l'aperçu et à la validation).
function promoFromForm() {
  const type = form.promo_type.value;
  const number = (field) => (form[field].value.trim() === '' ? null : Number(form[field].value));
  const uses = (field) => form.querySelector(`[name="${field}"]`).closest('[data-promo-show]').dataset.promoShow.split(' ').includes(type);
  return {
    price: Number(form.price.value),
    unit: form.unit.value,
    promo_type: type || null,
    promo_percent: type && uses('promo_percent') ? number('promo_percent') : null,
    promo_qty: type && uses('promo_qty') ? number('promo_qty') : null,
    promo_free_qty: type && uses('promo_free_qty') ? number('promo_free_qty') : null,
    promo_bundle_price: type && uses('promo_bundle_price') ? number('promo_bundle_price') : null,
    promo_ends_on: type ? form.promo_ends_on.value || null : null,
  };
}

// Message d'erreur si la promo est incomplète ou incohérente, sinon ''.
function promoProblem(promo) {
  const isInt = (n, min, max) => Number.isInteger(n) && n >= min && n <= max;
  switch (promo.promo_type) {
    case null: return '';
    case 'percent':
      return isInt(promo.promo_percent, 1, 90) ? '' : 'Indiquez une réduction entre 1 et 90 %.';
    case 'percent_from':
      if (!isInt(promo.promo_qty, 2, 99)) return 'Indiquez à partir de quelle quantité (entre 2 et 99) la réduction s\'applique.';
      return isInt(promo.promo_percent, 1, 90) ? '' : 'Indiquez une réduction entre 1 et 90 %.';
    case 'buy_get':
      if (!isInt(promo.promo_qty, 1, 98) || !isInt(promo.promo_free_qty, 1, 98)) return 'Indiquez la quantité achetée et la quantité offerte (nombres entiers).';
      return promo.promo_qty + promo.promo_free_qty <= 99 ? '' : 'Quantité achetée et offerte : 99 au total au plus.';
    case 'bundle':
      if (!isInt(promo.promo_qty, 2, 99)) return 'Indiquez le nombre d\'articles du lot (entre 2 et 99).';
      if (!(promo.promo_bundle_price > 0)) return 'Indiquez le prix du lot.';
      return Math.round(promo.promo_bundle_price * 100) < Math.round(promo.price * 100) * promo.promo_qty
        ? '' : `Le prix du lot doit être inférieur à ${formatPrice(promo.price * promo.promo_qty)} (le prix sans promo).`;
    default: return 'Type de promotion inconnu.';
  }
}

function refreshPromoFields() {
  const type = form.promo_type.value;
  promoFieldsEl.hidden = !type;
  promoFieldsEl.querySelectorAll('[data-promo-show]').forEach((field) => {
    field.hidden = !field.dataset.promoShow.split(' ').includes(type);
  });
  const unitSuffix = form.unit.value === 'kg' ? '(en kg)' : '';
  document.querySelector('[data-promo-qty-label]').textContent = `${PROMO_QTY_LABELS[type] ?? 'Quantité'} ${unitSuffix}`.trim();
  document.querySelector('[data-promo-unit]').textContent = unitSuffix;

  // Aperçu : « Le client verra : -20 % (2,40 € au lieu de 3,00 €), jusqu'au 31 décembre. »
  const promo = promoFromForm();
  const ready = type && !promoProblem(promo) && promo.price >= 0;
  promoPreview.hidden = !ready;
  if (!ready) return;
  const example = promo.promo_type === 'percent'
    ? ` (${formatPrice(promoUnitPrice(promo))} au lieu de ${formatPrice(promo.price)})`
    : promo.promo_type === 'percent_from' ? '' : ` (économie de ${formatPrice(promoDiscount(promo, promo.promo_type === 'bundle' ? promo.promo_qty : promo.promo_qty + promo.promo_free_qty))} par lot)`;
  const until = promo.promo_ends_on ? `, ${promoUntil(promo) || 'promo terminée'}` : ', sans date de fin';
  promoPreview.textContent = `Le client verra : ${promoLabel(promo)}${example}${until}.`;
}
form.promo_type.addEventListener('change', refreshPromoFields);
form.addEventListener('input', (event) => {
  if (event.target.name?.startsWith('promo_') || event.target.name === 'price' || event.target.name === 'unit') refreshPromoFields();
});
form.unit.addEventListener('change', refreshPromoFields);
form.promo_ends_on.min = toIsoDay(new Date());
refreshPromoFields();

function fillForm(p) {
  nameInput.value = p.name;
  form.description.value = p.description ?? '';
  form.price.value = p.price;
  // Un ancien produit peut avoir une autre unité ou pas de catégorie : le champ reste vide et doit être choisi.
  form.unit.value = SALE_UNITS[p.unit] ? p.unit : '';
  form.unit_weight_grams.value = p.unit_weight_grams ?? '';
  form.origin.value = p.origin ?? '';
  form.category.value = PRODUCT_CATEGORIES.includes(p.category) ? p.category : '';
  refreshUnitFields();
  form.in_stock.checked = p.in_stock;
  form.featured.checked = Boolean(p.featured);
  form.promo_type.value = PROMO_TYPES[p.promo_type] ? p.promo_type : '';
  ['promo_percent', 'promo_qty', 'promo_free_qty', 'promo_bundle_price', 'promo_ends_on'].forEach((field) => {
    form[field].value = p[field] ?? '';
  });
  // Une promo déjà terminée peut garder sa date passée tant qu'on ne la change pas.
  if (p.promo_ends_on && p.promo_ends_on < form.promo_ends_on.min) form.promo_ends_on.min = p.promo_ends_on;
  refreshPromoFields();
  showPreview(p.image_url);
  removeImageRow.hidden = !p.image_url;
}

form.image.addEventListener('change', () => {
  const file = form.image.files[0];
  if (!file) {
    showPreview(existing?.image_url);
    return;
  }
  const problem = checkImageFile(file);
  if (problem) {
    setNotice(problem, true);
    form.image.value = '';
    showPreview(existing?.image_url);
    return;
  }
  setNotice('');
  showPreview(URL.createObjectURL(file));
  form.removeImage.checked = false;
});

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  setNotice('');

  const file = form.image.files[0];
  const price = Number(form.price.value);
  if (!nameInput.value.trim() || !SALE_UNITS[form.unit.value] || !(price >= 0) || !PRODUCT_CATEGORIES.includes(form.category.value)) {
    setNotice('Renseignez au minimum un nom, le type de vente, un prix et la catégorie.', true);
    return;
  }
  // Fruits et légumes frais : le pays d'origine doit être indiqué au client.
  if (['Fruits', 'Légumes'].includes(form.category.value) && !form.origin.value.trim()) {
    setNotice("Indiquez la provenance (au moins le pays d'origine) : elle est obligatoire pour les fruits et légumes.", true);
    form.origin.focus();
    return;
  }
  // Au kilo, le poids d'une unité ne sert pas : on ne le garde pas.
  const weightRaw = form.unit.value === 'kg' ? '' : form.unit_weight_grams.value.trim();
  const weight = weightRaw === '' ? null : Number(weightRaw);
  if (weight !== null && !(Number.isInteger(weight) && weight >= 1 && weight <= 50000)) {
    setNotice("Le poids d'une unité doit être un nombre entier de grammes (entre 1 et 50 000).", true);
    return;
  }

  const promo = promoFromForm();
  const promoError = promoProblem(promo);
  if (promoError) {
    setNotice(`Promotion : ${promoError}`, true);
    form.promo_type.focus();
    return;
  }

  submitBtn.disabled = true;
  const previousUrl = existing?.image_url ?? null;
  let imageUrl = previousUrl;
  let uploadedUrl = null;

  try {
    if (form.removeImage.checked) imageUrl = null;
    if (file) {
      uploadedUrl = await uploadProductImage(file);
      imageUrl = uploadedUrl;
    }

    const payload = {
      name: nameInput.value.trim(),
      description: form.description.value.trim() || null,
      price,
      unit: form.unit.value,
      unit_weight_grams: weight,
      origin: form.origin.value.trim() || null,
      category: form.category.value,
      image_url: imageUrl,
      in_stock: form.in_stock.checked,
      featured: form.featured.checked,
      promo_type: promo.promo_type,
      promo_percent: promo.promo_percent,
      promo_qty: promo.promo_qty,
      promo_free_qty: promo.promo_free_qty,
      promo_bundle_price: promo.promo_bundle_price,
      promo_ends_on: promo.promo_ends_on,
    };

    const query = productId
      ? supabaseClient.from('products').update(payload).eq('id', productId).select('id')
      : supabaseClient.from('products').insert(payload).select('id');
    const { data, error } = await query;
    if (error || !data?.length) throw error ?? new Error('Aucune ligne enregistrée');

    if (previousUrl && previousUrl !== imageUrl) await deleteProductImage(previousUrl);
    window.location.href = `produits.html?notice=${productId ? 'saved' : 'created'}`;
  } catch (error) {
    console.error('Enregistrement du produit :', error);
    if (uploadedUrl) await deleteProductImage(uploadedUrl);
    // Limite de la page d'accueil (3 paniers, 5 produits) : la base renvoie un message clair.
    const limit = /page d'accueil/.test(error?.message ?? '') ? error.message : '';
    setNotice(limit || "L'enregistrement a échoué. Vérifiez les champs et réessayez.", true);
    submitBtn.disabled = false;
  }
});

deleteBtn.addEventListener('click', async () => {
  if (!existing || !window.confirm(`Supprimer définitivement « ${existing.name} » ? Cette action est irréversible.`)) return;
  deleteBtn.disabled = true;
  const { data, error } = await supabaseClient.from('products').delete().eq('id', existing.id).select('id');
  if (error || !data?.length) {
    console.error('Suppression du produit :', error);
    setNotice('La suppression a échoué. Réessayez.', true);
    deleteBtn.disabled = false;
    return;
  }
  await deleteProductImage(existing.image_url);
  window.location.href = 'produits.html?notice=deleted';
});

adminReady.then(async () => {
  if (!productId) return;

  form.hidden = true;
  loadingEl.hidden = false;
  const { data, error } = await supabaseClient.from('products').select('*').eq('id', productId).maybeSingle();
  loadingEl.hidden = true;

  if (error || !data) {
    loadingEl.textContent = 'Produit introuvable.';
    loadingEl.hidden = false;
    return;
  }

  existing = data;
  document.title = `Modifier ${data.name} — Administration CroqFruits`;
  document.querySelector('[data-page-title]').textContent = 'Modifier le produit';
  document.querySelector('[data-page-crumb]').textContent = data.name;
  deleteBtn.hidden = false;
  fillForm(data);
  form.hidden = false;
});
