# Bibliothèques tierces hébergées sur le site

## `supabase.js`

- **Quoi** : la bibliothèque officielle `@supabase/supabase-js` (fichier navigateur `dist/umd/supabase.js`, qui expose la variable globale `supabase`).
- **Version** : 2.118.0, publiée le 15 octobre 2026. Licence MIT (voir `supabase-LICENSE.txt`).
- **Origine** : le registre officiel npm (`npm pack @supabase/supabase-js@2.118.0`). L'empreinte de l'archive correspond à celle publiée par le registre :
  `sha512-FxI8UXMVC2UG7IkeiI8fuQZqq2oI3JeSuN8MPIC2RLVaoEAxKS0nqE6kii9Ewpq8f9gNPM6git1Y8f0vN/QLFw==`
- **Fichier non modifié** : ne pas le retoucher à la main.

Pourquoi l'héberger ici plutôt que le charger depuis un CDN : aucune requête vers un tiers pour afficher une page (donc pas d'adresse IP transmise à un CDN, ce qui simplifie la politique de confidentialité), une version figée (une mise à jour de la bibliothèque ne peut pas casser le site sans prévenir) et aucune dépendance à la disponibilité d'un service externe.

### Mettre à jour la bibliothèque

1. Choisir une version publiée depuis au moins deux semaines : `npm view @supabase/supabase-js time`.
2. Dans un dossier vide en dehors du projet : `npm pack @supabase/supabase-js@<version>`, puis extraire `package/dist/umd/supabase.js` et `package/LICENSE`.
3. Remplacer `supabase.js` et `supabase-LICENSE.txt` ici, et mettre à jour la version, la date et l'empreinte ci-dessus (`npm view @supabase/supabase-js@<version> dist.integrity`).
4. Tester le site : connexion, boutique, commande.
