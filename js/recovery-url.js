// Page « Nouveau mot de passe » : mémorise l'adresse d'arrivée avant que supabase-js lise le jeton du lien
// puis l'efface de l'adresse (voir js/reinitialiser-mot-de-passe.js). Chargé dans le <head>, avant tout le reste.
// Fichier séparé plutôt que script intégré à la page : la politique de sécurité (.htaccess) n'autorise que les scripts du site.
window.recoveryUrl = { hash: window.location.hash, search: window.location.search };
