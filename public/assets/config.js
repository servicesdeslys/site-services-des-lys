// Réglages du configurateur de buffet.
// ERP_URL : adresse de l'ERP (sans barre finale), par exemple "https://erp-sdl.netlify.app".
// Tant qu'elle est vide, la page lit assets/carte-exemple.json (carte 2026) et n'envoie
// la demande que par Netlify Forms.
window.SDL_CONFIG = {
  ERP_URL: "",
  CARTE_SECOURS: "../assets/carte-exemple.json",
  TELEPHONE: "06 83 55 77 40",
  TELEPHONE_LIEN: "+33683557740",
  MESSAGE_ENVOI: "Demande bien reçue. Je vérifie ma disponibilité et je vous recontacte rapidement avec votre devis."
};
