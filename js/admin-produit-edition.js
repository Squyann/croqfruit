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
    setNotice("L'enregistrement a échoué. Vérifiez les champs et réessayez.", true);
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
