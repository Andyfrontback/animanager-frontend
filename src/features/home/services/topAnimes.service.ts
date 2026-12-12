import { httpGet } from "@/lib/http";
import { toAnimeList, toPagination } from "@/lib/kitsu";
import type { KitsuAnimeResponse } from "@/lib/kitsu/kitsu.types";
import type { Anime, JikanResponse } from "@/models";

interface searchTopAnimesInput {
  limit: number;
  signal: AbortSignal;
}

const searchTopAnimes = async ({
  limit,
  signal,
}: searchTopAnimesInput): Promise<JikanResponse<Anime[]>> => {
  const url = "/anime";
  const params = { sort: "-averageRating", "page[limit]": limit };

  const response = await httpGet<KitsuAnimeResponse>(url, { params, signal });

  return {
    data: toAnimeList(response),
    pagination: toPagination(response, 1, limit), // El hero no requiere pagination
  };
};

export { searchTopAnimes };
