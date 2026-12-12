export interface KitsuAnimeAttributes {
  canonicalTitle: string;
  titles: { en?: string; en_jp?: string };
  averageRating: string | null; // "88.86" en escala 0-100; null si no tiene votos
  subtype: string; // "TV", "movie", "OVA"...
  status: "current" | "finished" | "upcoming" | "tba" | "unreleased";
  startDate: string | null; // "YYYY-MM-DD"; en no estrenados puede ser una fecha de relleno
  episodeCount: number | null;
  episodeLength: number | null; // minutos por episodio
  totalLength: number | null; // minutos totales; llega null o 0 en la mitad de los casos
  posterImage: {
    tiny?: string;
    small?: string;
    medium?: string;
    large?: string;
    original: string; // única garantizada (URL temporal en animes recientes)
  };
}

export interface KitsuAnimeResource {
  id: string;
  type: "anime";
  attributes: KitsuAnimeAttributes;
  relationships?: {
    categories?: { data?: { type: string; id: string }[] };
  };
}

export interface KitsuCategoryResource {
  id: string;
  type: "categories";
  attributes: { title: string };
}

export interface KitsuAnimeResponse {
  data: KitsuAnimeResource[];
  included?: KitsuCategoryResource[]; // solo categorías, porque solo pedimos include=categories
  meta: { count: number };
  links: {
    first?: string;
    next?: string;
    prev?: string; // solo cuando es la última página
    last?: string;
  };
}
