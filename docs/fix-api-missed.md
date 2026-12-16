# 🔧 fix/api-missed — Migración Jikan → Kitsu

> Archivo temporal de trabajo. Borrar antes del merge a `main`.
> Entrega: ~14 dic 2026 · Regla: cada día termina con `bun run build` en verde + commit.

## Fase 0 — Reconocimiento (sin tocar código)

- [x] Trazar en papel el flujo completo de una búsqueda:
      formulario → URL → Zod → `useAnimeListSearchQuery` → `searchAnimesService` → axios → `AnimeCard`
- [x] Explorar Kitsu desde el navegador:
  - [x] `/anime?page[limit]=2` (forma de `data`, `meta`, `links`)
  - [x] `/anime?page[limit]=2&include=categories&fields[categories]=title` (`relationships` + `included`)
  - [x] `filter[text]`, `filter[season]`, `filter[seasonYear]=2023..2024`, `sort=-averageRating`
- [x] Anotar qué campos llegan `null` con frecuencia

### Conclusiones:

- episodeCount (número) \* episodeLength (cantidd de minutos) para obtener la duración total en minutos (para el dashboard), en ocaciones totalLength llega null teniendo esos dos campos disponibles, aunque cabe destacar que simplemente sería un aproximado, ya que ese producto no es del todo correcto, sé que el primer cap de frieren dura casi 1 hora y ps el episodeLength de la api es de 24, aunque bueno, yo creo que lo mejor es confiar siempre en totalLength y solo si es null, tomar este producto
- Las categories funcionan igual que los genres, de hecho son más útiles pq son más detalladas hay dizque una categoría elf para animes con elves jajajajaja. Genres en esta API no sirve en varios animes
- Puedo aprovechar la response.links que tiene literalmente los meros links para el next, first y last, lástima que el prev si toca armarlo
- La verdad es que lo del studio está muy duro de conseguir, no entiendo la documentación, la única forma que estaba probando no funciona, el propio anime lo único que va medio relacionado y retorna información es el includes.productions, pero igual eso retorna solo números y me trae es un role:producer, creo que existe el role:studio, pero no he sido capaz de encontrarlo

## Fase 1 — Cliente HTTP con fetch (requisito de la rúbrica)

- [x] Crear `src/lib/http/http.client.ts` (`httpGet` + `HttpError`)
- [x] Cambiar `VITE_API_URL` en `.env` a `https://kitsu.io/api/edge`
- [x] Entender y poder explicar: `response.ok`, `AbortSignal.any`, por qué no hay `Content-Type`

## Fase 2 — ACL de Kitsu

- [x] Tipos del DTO de Kitsu (recurso, relación, colección con `included`)
- [x] Mapper de entrada `toAnime(resource, included) → Anime`
  - [x] `id` (string) → decidir: `Number(id)` o cambiar tipos
  - [x] `posterImage` → `images.webp.*`
  - [x] `canonicalTitle` / `titles.en` → `title` / `title_english`
  - [x] `startDate` → año
  - [x] `averageRating` (string 0-100 | null) → `score` (number 0-10 | null)
  - [x] `episodeCount`, `episodeLength` (null-safe)
  - [x] `status === "current"` → `airing`
  - [x] `categories` desde `included` → `genres`
- [x] Mapper de paginación: `offset` + `meta.count` → `current_page` / `last_visible_page`

## Fase 3 — Hero (primera integración, la más simple)

- [x] `topAnimes.service.ts` usando `httpGet` + `toAnime`
- [x] Verificar en el navegador: imágenes y títulos en el Hero

## Fase 4 — Listado + paginación (núcleo de la rúbrica)

- [x] Mapper de salida `toKitsuParams(filtros) → QueryParams`
  - [x] `q` → `filter[text]`
  - [x] `order_by` + `sort` → `sort=-averageRating`, `startDate`, `endDate`
  - [x] Orden por título: decidir (`slug` o quitarlo; `canonicalTitle` da 500)
  - [x] `page`/`limit` → `page[offset]`/`page[limit]` (máx 20)
- [x] `anime.service.ts` usando `httpGet` + ambos mappers
- [x] Verificar paginación: primera página, última página, saltos

## Fase 5 — Formulario de búsqueda (aplazada)

> Movida a `docs/ideas-a-implementar.md` (sección 1). Fuera del alcance de esta rama:
> las fechas del formulario se traducen a años dentro del ACL.

## Fase 6 — Dashboard y tierlist

- [x] Resetear los stores persistidos: `version: 1` + `migrate` + `partialize` en `watched` y `tierlist`
      (`browser.store` se mantiene: el formulario no cambió)
- [x] `statsEngine`: duración como número (`duration_minutes`), calculada en el mapper; parser de strings eliminado
- [x] Estudios: eliminados de toda la app (modelo, mapper, stats, card, gráfica y tabla)
- [x] `tierlist.store`: el id es `number` y coincide con `Number(resource.id)` del mapper
- [x] Probar flujo: marcar vistos → dashboard → tierlist

## Fase 7 — Limpieza

- [ ] Desinstalar `axios`; borrar `src/lib/axios/`
- [ ] Borrar `src/hooks/useApi.ts` (confirmar antes con grep que nadie lo usa)
- [ ] Borrar `ApiError`/`UseApiCall`/etc. de `api.model.ts` si quedaron huérfanos
- [ ] `bun run lint` y `bun run build` limpios
- [ ] Deploy en Cloudflare y prueba en producción

## Fase 8 — README

- [x] Cambiar Jikan → Kitsu en el stack
- [x] Sección "Migración de API": por qué, ACL, deuda técnica asumida a propósito
- [x] Limitaciones conocidas (estudios, orden por título, duración, filtros de fecha)
- [x] Arreglar URL del `git clone` (`tu-usuario/animanager`)
- [x] Link al deploy

## Fase 9 — Entregables de la universidad

- [ ] Correo al profe confirmando por escrito el permiso de usar React
- [ ] Capturas: Home, listado, paginación, filtros, dashboard, tierlist
- [ ] Video corto mostrando el funcionamiento
- [ ] Llenar el `.docx` (referencias a archivos del zip + link al deploy)
- [ ] Exportar a `.pdf`
- [ ] Zip del proyecto (¡sin `node_modules`!)
- [ ] Enviar a jameza@unal.edu.co · asunto `PA3-4: AniManager`

## 📝 Decisiones / notas

<!-- Anota aquí lo que decidas sobre la marcha: sirve para el README y para el commit final -->

- **Contrato del ACL para búsquedas:** `KitsuSearchFilters` vive en `src/lib/kitsu/` y se escribe a mano,
  sin importar tipos de `features/`. El servicio adapta `SearchPanelInput → KitsuSearchFilters`.
- **Fechas → años:** Kitsu no filtra por fecha exacta. `start_date`/`end_date` se traducen a
  `filter[seasonYear]=desde..hasta` (rangos abiertos como `2026..` verificados).
- **Orden por título:** se usa `slug` (`canonicalTitle` da 500).
- **Fase 5 aplazada:** el rediseño del formulario (temporadas y años) pasa a `docs/ideas-a-implementar.md`.
- **Contenido +18:** no se filtra; ni en Jikan se lograba del todo.
- **`clearRepeatedAnimes`:** ya no se usa (Kitsu no repite resultados con offset) → borrar en Fase 7.
- **Reset de `localStorage`:** aunque `Anime` conserva la forma de Jikan, los ids ahora son de Kitsu
  (p. ej. Frieren: 52991 en MAL, 46474 en Kitsu). Mezclar datos viejos daría duplicados y stats sesgadas.
- **Duración:** `duration_minutes` = `totalLength`, o `episodeLength × episodeCount`. Si falta el conteo
  (animes en emisión) se suma 0: mejor quedarse corto que inventar.
- **Estudios eliminados** en vez de ocultados: Kitsu casi nunca los trae. La gráfica conserva el toggle
  con una sola vista (`ChartView = "genres"`) por si se agregan otras.
- **Tabla en tablet:** pestañas "Score" y "Type & Year", referenciadas por id de columna y no por índice.
