export interface JikanResponse<T> {
  data: T;
  pagination?: {
    last_visible_page: number;
    has_next_page: boolean;
    current_page: number;
    items: {
      count: number; // Animes en la página
      total: number; // Animes en total
      per_page: number; // Animes por página
    };
  };
}
