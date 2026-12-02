/**
 * Informações da marca.
 * Para trocar nome, Instagram ou WhatsApp, edite só este arquivo.
 */
export const site = {
  name: "VemdeStories",
  tagline: "Stories de eventos, entregues com carinho",
  description:
    "Os melhores momentos da sua festa, gravados em stories e entregues numa galeria só sua.",

  // TODO: trocar pelo @ real (sem o @)
  instagram: "seuperfil",

  // TODO: trocar pelo número real: código do país + DDD + número, só dígitos
  whatsapp: "5511999999999",
  whatsappMessage: "Oi! Vi a galeria da VemdeStories e quero um orçamento para o meu evento.",

  // Validade padrão das galerias novas: quantos dias depois do evento os vídeos ficam no ar
  galleryDays: 30,
  // Últimos dias da validade em que o cliente vê o aviso "baixe seus vídeos"
  expiryWarningDays: 7,
  // Espaço gratuito do Cloudflare R2 (para o medidor do painel)
  freeStorageBytes: 10 * 1024 ** 3,
};

export function instagramUrl() {
  return `https://instagram.com/${site.instagram}`;
}

export function whatsappUrl(message = site.whatsappMessage) {
  return `https://wa.me/${site.whatsapp}?text=${encodeURIComponent(message)}`;
}
