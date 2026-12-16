// stats-engine.ts
import type { Anime } from "@/models/anime.model";

export interface AnimeStats {
  totalMinutes: number;
  genreFrequency: Record<string, number>;
  studioFrequency: Record<string, number>;
  averageScore: number;
}

/**
 * One-Pass Reducer: O(n)
 * Procesa toda la lista en un solo bucle para extraer todas las métricas.
 */
export const calculateAnimeStats = (animeList: Anime[]): AnimeStats => {
  if (!animeList || animeList.length === 0) {
    return {
      totalMinutes: 0,
      genreFrequency: {},
      studioFrequency: {},
      averageScore: 0,
    };
  }

  // Estado acumulador inicial extendido para calcular promedios
  const initialState = {
    totalMinutes: 0,
    genreFrequency: {} as Record<string, number>,
    studioFrequency: {} as Record<string, number>,
    totalScore: 0,
    scoredCount: 0, // Necesario para no afectar el promedio con animes sin score (score: 0 o null)
  };

  const rawStats = animeList.reduce((acc, anime) => {
    // 1. Calcular Minutos Totales
    acc.totalMinutes += anime.duration_minutes;

    // 2. Frecuencia de Géneros
    if (anime.genres) {
      for (const genre of anime.genres) {
        acc.genreFrequency[genre.name] =
          (acc.genreFrequency[genre.name] || 0) + 1;
      }
    }

    // 3. Frecuencia de Estudios
    if (anime.studios) {
      for (const studio of anime.studios) {
        acc.studioFrequency[studio.name] =
          (acc.studioFrequency[studio.name] || 0) + 1;
      }
    }

    // 4. Sumatoria de Scores
    if (anime.score && anime.score > 0) {
      acc.totalScore += anime.score;
      acc.scoredCount += 1;
    }

    return acc;
  }, initialState);

  // Calcular el promedio final y redondear a 2 decimales
  const averageScore =
    rawStats.scoredCount > 0
      ? Number((rawStats.totalScore / rawStats.scoredCount).toFixed(2))
      : 0;

  return {
    totalMinutes: rawStats.totalMinutes,
    genreFrequency: rawStats.genreFrequency,
    studioFrequency: rawStats.studioFrequency,
    averageScore,
  };
};
