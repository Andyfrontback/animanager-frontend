import type { Anime, JikanResponse } from "@/models";
import type { KitsuAnimeResource, KitsuAnimeResponse } from "./kitsu.types";

// id de categoría -> nombre ("184" -> "Drama")
type CategoryIndex = Map<string, string>;

// Se construye UNA vez por respuesta, no una vez por anime
const buildCategoryIndex = (response: KitsuAnimeResponse): CategoryIndex => {
  const index: CategoryIndex = new Map();
  for (const item of response.included ?? []) {
    if (item.type === "categories") {
      index.set(item.id, item.attributes.title);
    }
  }
  return index;
};

// "88.86" (escala 0-100, o null) -> 8.89 (escala 0-10, o null)
const toScore = (averageRating: string | null): number | null => {
  if (averageRating === null) return null;
  const rating = Number(averageRating);
  if (Number.isNaN(rating)) return null;
  return Number((rating / 10).toFixed(2));
};

const toDurationMinutes = (
  totalLength: number | null,
  episodeLength: number | null,
  episodeCount: number | null,
): number => {
  // totalLength llega null o 0 en ~la mitad de los casos: solo sirve si es > 0
  if (totalLength !== null && totalLength > 0) return totalLength;
  if (
    episodeLength !== null &&
    episodeLength > 0 &&
    episodeCount !== null &&
    episodeCount > 0
  ) {
    return episodeCount * episodeLength;
  }
  return 0; // Minutos totales. 0 = desconocido: sin totalLength ni conteo de episodios
  // (p. ej. en emisión) no se estima, para no inventar datos.
};

export const toAnime = (
  resource: KitsuAnimeResource,
  categories: CategoryIndex,
): Anime => {
  const { attributes, relationships } = resource;
  const { posterImage } = attributes;

  // Kitsu solo da imágenes jpeg; se usan para jpg y webp porque la UI lee webp
  const images = {
    image_url: posterImage.medium ?? posterImage.original,
    small_image_url:
      posterImage.small ?? posterImage.tiny ?? posterImage.original,
    large_image_url: posterImage.large ?? posterImage.original,
  };

  // Resuelve las referencias { type, id } contra el índice de `included`
  const genres = (relationships?.categories?.data ?? []).flatMap(({ id }) => {
    const name = categories.get(id);
    return name ? [{ name }] : [];
  });

  return {
    mal_id: Number(resource.id),
    images: { jpg: images, webp: images },
    title: attributes.canonicalTitle,
    title_english: attributes.titles.en ?? "",
    score: toScore(attributes.averageRating),
    type: attributes.subtype,
    episodes: attributes.episodeCount,
    airing: attributes.status === "current",
    aired: {
      prop: { from: { year: attributes.startDate?.slice(0, 4) ?? "" } },
    },
    duration_minutes: toDurationMinutes(
      attributes.totalLength,
      attributes.episodeLength,
      attributes.episodeCount,
    ),
    genres,
    studios: [], // Kitsu casi no trae estudios (limitación conocida)
  };
};

export const toAnimeList = (response: KitsuAnimeResponse): Anime[] => {
  const categories = buildCategoryIndex(response);
  return response.data.map((resource) => toAnime(resource, categories));
};

// Tipo del bloque `pagination` que ya define JikanResponse (así no toco api.model.ts)
type Pagination = NonNullable<JikanResponse<Anime[]>["pagination"]>;

export const toPagination = (
  response: KitsuAnimeResponse,
  page: number,
  limit: number,
): Pagination => {
  const total = response.meta.count; // en Kitsu, `count` = total de resultados
  const lastPage = Math.max(1, Math.ceil(total / limit));

  return {
    current_page: page,
    last_visible_page: lastPage,
    has_next_page: page < lastPage,
    items: { count: response.data.length, total, per_page: limit },
  };
};
