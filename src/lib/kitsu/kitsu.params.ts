import type { QueryParams } from "@/lib/http";

// Contrato de entrada del ACL: lo que Kitsu necesita saber para buscar.
// Se escribe a mano (NO importa nada de features/): es el dominio quien se adapta a esto.
export interface KitsuSearchFilters {
  q?: string;
  orderBy?: "score" | "title" | "start_date" | "end_date";
  sort?: "asc" | "desc";
  startYear?: number;
  endYear?: number;
  page: number;
  limit: number; // máx 20 en Kitsu
}

type OrderBy = NonNullable<KitsuSearchFilters["orderBy"]>;
type Sort = NonNullable<KitsuSearchFilters["sort"]>;

const kitsuOrderByMapping: Record<OrderBy, string> = {
  score: "averageRating",
  title: "slug",
  start_date: "startDate",
  end_date: "endDate",
};

const kitsuSortMapping: Record<Sort, string> = {
  asc: "",
  desc: "-",
};

// orderBy=score, sort=desc -> -averageRating | por defecto se supone que la api trae las cosas en orden asc, así que lo defnimos de esa forma para seguir el contrato
const toKitsuSort = (
  orderBy?: KitsuSearchFilters["orderBy"],
  sort?: KitsuSearchFilters["sort"],
): string | undefined => {
  if (!orderBy) return undefined;
  return `${kitsuSortMapping[sort ?? "asc"]}${kitsuOrderByMapping[orderBy]}`;
};

// 2026, undefined -> "2026.."   |   2023, 2024 -> "2023..2024"   |   nada -> undefined
const toYearRange = (start?: number, end?: number): string | undefined => {
  if (start === undefined && end === undefined) return undefined;
  return `${start ?? ""}..${end ?? ""}`;
};

export const toKitsuParams = (filters: KitsuSearchFilters): QueryParams => ({
  "filter[text]": filters.q,
  "filter[seasonYear]": toYearRange(filters.startYear, filters.endYear),
  sort: toKitsuSort(filters.orderBy, filters.sort),
  "page[limit]": filters.limit,
  "page[offset]": (filters.page - 1) * filters.limit,
  include: "categories", // necesario para genres → dashboard
  "fields[categories]": "title", // solo el nombre, respuesta más liviana
});
