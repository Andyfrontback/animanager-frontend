import type { Anime, JikanResponse } from "@/models";
import type { SearchPanelInput } from "../schemas/anime.schema";
import {
  toAnimeList,
  toKitsuParams,
  toPagination,
  type KitsuAnimeResponse,
  type KitsuSearchFilters,
} from "@/lib/kitsu";
import { httpGet } from "@/lib/http";

interface SearchAnimesServiceInput extends SearchPanelInput {
  signal: AbortSignal;
}

export const searchAnimesService = async (
  searchParams: SearchAnimesServiceInput,
): Promise<JikanResponse<Anime[]>> => {
  // Mapeamos la info a nuestro dominio
  const kitsuSearchParams = toKitsuFilters(searchParams);

  // Esa información la convertimos a query params de kitsu
  const kitsuQueryParams = toKitsuParams(kitsuSearchParams);

  // Definimos la URL de kitsu
  const path = "/anime";

  // Realizamos la petición
  const kitsuAnimeResponse = await httpGet<KitsuAnimeResponse>(path, {
    params: kitsuQueryParams,
    signal: searchParams.signal,
  });

  // retornamos la información pero como la pide Jikan
  return {
    data: toAnimeList(kitsuAnimeResponse),
    pagination: toPagination(
      kitsuAnimeResponse,
      kitsuSearchParams.page,
      kitsuSearchParams.limit,
    ),
  };
};

// Helpers
// Dominio (strings de la URL) -> contrato del ACL (números y años)
const toKitsuFilters = (input: SearchPanelInput): KitsuSearchFilters => ({
  q: input.q,
  orderBy: input.order_by,
  sort: input.sort,
  page: Number(input.page),
  limit: Number(input.limit),
  startYear: toYear(input.start_date),
  endYear: toYear(input.end_date),
});

const toYear = (fecha: string | undefined): number | undefined =>
  fecha ? Number(fecha.slice(0, 4)) : undefined;
