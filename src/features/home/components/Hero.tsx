import { useTopAnimesQuery } from "@/features/home/hooks/useTopAnimesQuery";
import { useIsMobile } from "@/hooks/use-mobile";
import type { Anime } from "@/models";
import { motion } from "motion/react";
import { useMemo, type ReactNode } from "react";

const ANIMES_LIMIT_PC = 18;
const ANIMES_LIMIT_MOBILE = 12;
const COLUMNS_COUNT_PC = 6;
const COLUMNS_COUNT_MOBILE = 4;

interface HeroInput {
  children: ReactNode;
}

export const Hero = ({ children }: HeroInput) => {
  const isMobile = useIsMobile();
  const ANIMES_LIMIT = useMemo(
    () => (isMobile ? ANIMES_LIMIT_MOBILE : ANIMES_LIMIT_PC),
    [isMobile],
  );
  const COLUMNS_COUNT = useMemo(
    () => (isMobile ? COLUMNS_COUNT_MOBILE : COLUMNS_COUNT_PC),
    [isMobile],
  );

  const { data: animes, isLoading } = useTopAnimesQuery({
    limit: ANIMES_LIMIT,
  });

  // Lógica para distribuir el array de 1D en múltiples columnas (2D Array)
  const columns = Array.from({ length: COLUMNS_COUNT }, (): Anime[] => []);

  if (animes?.data) {
    animes.data.forEach((anime, index) => {
      // Reparte los animes equitativamente en las 8 columnas
      columns[index % COLUMNS_COUNT].push(anime);
    });
  }

  return (
    <section className="relative w-full h-[70vh] lg:h-[85vh] overflow-hidden">
      {/* 1. Fondo: isla oscura, sin importar el tema del usuario */}
      <div className="dark absolute inset-0 z-0 bg-background">
        {/* Grilla inclinada (SIN opacity: los pósters con su color real) */}
        <div className="absolute -top-[10%] md:-top-[5%] lg:-top-[40%] -left-[5%] md:-left-[5%] lg:left-[0%] w-[110%] h-[110%] rotate-8 scale-110 lg:scale-90">
          <div className="flex justify-center gap-2 md:gap-4 p-4 w-full h-full">
            {isLoading
              ? // Skeleton en columnas
                Array.from({ length: COLUMNS_COUNT }).map((_, colIndex) => (
                  <div
                    key={`skeleton-col-${colIndex}`}
                    className={`flex flex-col gap-2 md:gap-4 w-full ${colIndex % 2 !== 0 ? "mt-6" : ""}`}
                  >
                    {Array.from({ length: 3 }).map((_, i) => (
                      <div
                        key={`skeleton-${colIndex}-${i}`}
                        className="aspect-2/3 w-full bg-muted animate-pulse rounded-md"
                      />
                    ))}
                  </div>
                ))
              : // Animes renderizados en columnas desfasadas
                columns.map((col, colIndex) => (
                  <div
                    key={`col-${colIndex}`}
                    // A las columnas impares (1, 3, 5...) les damos un margin-top
                    className={`flex flex-col gap-2 md:gap-4 w-full ${colIndex % 2 !== 0 ? "mt-6 md:mt-10" : ""}`}
                  >
                    {col.map((anime, index) => (
                      <motion.div
                        key={anime.mal_id}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        // Retraso escalonado basado en la columna y la fila
                        transition={{ delay: colIndex * 0.1 + index * 0.1 }}
                        className="aspect-2/3 relative group"
                      >
                        <img
                          src={anime.images.webp.large_image_url}
                          alt={`Poster de ${anime.title}`}
                          className="w-full h-full object-cover rounded-md border border-border/50 shadow-2xl"
                          // Si es una de las primeras columnas, le damos prioridad
                          fetchPriority={"high"}
                        />
                      </motion.div>
                    ))}
                  </div>
                ))}
          </div>
        </div>

        {/* Velo oscuro general: sombra, no niebla. Más fuerte en móvil, donde el texto ocupa todo el ancho */}
        <div className="absolute inset-0 bg-background/60 md:bg-background/40" />

        {/* Capa lateral: sólida detrás del texto, se abre hacia la derecha */}
        <div className="absolute inset-0 bg-linear-to-r from-background from-10% via-background/80 via-40% to-transparent to-75%" />

        {/* Glow morado */}
        <div className="absolute -top-24 -right-24 w-96 h-96 bg-primary/10 rounded-full blur-[120px]" />
      </div>

      {/* 2. Fundido inferior: largo en tema oscuro (negro → negro, invisible);
    corto en tema claro (negro → blanco), para que no pase detrás del contenido */}
      <div className="absolute inset-x-0 bottom-0 z-1 h-4 bg-linear-to-t from-background to-transparent dark:h-40" />

      {/* 3. Contenido: también en oscuro para que el texto y los botones combinen */}
      <div className="dark container relative z-10 flex h-full flex-col justify-center px-6 md:px-12 text-foreground">
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.6 }}
          className="max-w-2xl"
        >
          {children}
        </motion.div>
      </div>
    </section>
  );
};
