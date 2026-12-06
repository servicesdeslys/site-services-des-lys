// Réglages du configurateur de buffet.
// ERP_URL : adresse de l'ERP, sans barre finale. Le site appelle ERP_URL/api/public/carte
// et ERP_URL/api/public/demande. Tant qu'elle est vide, la page lit assets/carte-exemple.json
// et l'envoi est seulement simulé.
window.SDL_CONFIG = {
  ERP_URL: "https://erp-sdl.netlify.app",
  CARTE_VERSION: "",
  SIMULER_ENVOI: false,
  CARTE_SECOURS: "../assets/carte-exemple.json",
  TELEPHONE: "06 83 55 77 40",
  TELEPHONE_LIEN: "+33683557740",
  MESSAGE_ENVOI: "Demande bien reçue. Je vérifie ma disponibilité et je vous recontacte rapidement avec votre devis."
};
