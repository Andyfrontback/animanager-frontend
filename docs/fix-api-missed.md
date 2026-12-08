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
- episodeCount (número) * episodeLength (cantidd de minutos) para obtener la duración total en minutos (para el dashboard), en ocaciones totalLength llega null teniendo esos dos campos disponibles, aunque cabe destacar que simplemente sería un aproximado, ya que ese producto no es del todo correcto, sé que el primer cap de frieren dura casi 1 hora y ps el episodeLength de la api es de 24, aunque bueno, yo creo que lo mejor es confiar siempre en totalLength y solo si es null, tomar este producto
- Las categories funcionan igual que los genres, de hecho son más útiles pq son más detalladas hay dizque una categoría elf para animes con elves jajajajaja. Genres en esta API no sirve en varios animes
- Puedo aprovechar la response.links que tiene literalmente los meros links para el next, first y last, lástima que el prev si toca armarlo
- La verdad es que lo del studio está muy duro de conseguir, no entiendo la documentación, la única forma que estaba probando no funciona, el propio anime lo único que va medio relacionado y retorna información es el includes.productions, pero igual eso retorna solo números y me trae es un role:producer, creo que existe el role:studio, pero no he sido capaz de encontrarlo

## Fase 1 — Cliente HTTP con fetch (requisito de la rúbrica)

- [x] Crear `src/lib/http/http.client.ts` (`httpGet` + `HttpError`)
- [x] Cambiar `VITE_API_URL` en `.env` a `https://kitsu.io/api/edge`
- [ ] Entender y poder explicar: `response.ok`, `AbortSignal.any`, por qué no hay `Content-Type`

## Fase 2 — ACL de Kitsu

- [ ] Tipos del DTO de Kitsu (recurso, relación, colección con `included`)
- [ ] Mapper de entrada `toAnime(resource, included) → Anime`
  - [ ] `id` (string) → decidir: `Number(id)` o cambiar tipos
  - [ ] `posterImage` → `images.webp.*`
  - [ ] `canonicalTitle` / `titles.en` → `title` / `title_english`
  - [ ] `startDate` → año
  - [ ] `averageRating` (string 0-100 | null) → `score` (number 0-10 | null)
  - [ ] `episodeCount`, `episodeLength` (null-safe)
  - [ ] `status === "current"` → `airing`
  - [ ] `categories` desde `included` → `genres`
- [ ] Mapper de paginación: `offset` + `meta.count` → `current_page` / `last_visible_page`
- [ ] Renombrar `JikanResponse` → tipo neutral (ej. `Paginated<T>`)

## Fase 3 — Hero (primera integración, la más simple)

- [ ] `topAnimes.service.ts` usando `httpGet` + `toAnime`
- [ ] Verificar en el navegador: imágenes y títulos en el Hero

## Fase 4 — Listado + paginación (núcleo de la rúbrica)

- [ ] Mapper de salida `toKitsuParams(filtros) → QueryParams`
  - [ ] `q` → `filter[text]`
  - [ ] `order_by` + `sort` → `sort=-averageRating`, `startDate`, `endDate`
  - [ ] Orden por título: decidir (`slug` o quitarlo; `canonicalTitle` da 500)
  - [ ] `page`/`limit` → `page[offset]`/`page[limit]` (máx 20)
  - [ ] Quitar `genres_exclude=12`
- [ ] `anime.service.ts` usando `httpGet` + ambos mappers
- [ ] Verificar paginación: primera página, última página, saltos

## Fase 5 — Formulario de búsqueda

- [ ] Schema Zod: quitar `start_date`/`end_date`, agregar `year_from`, `year_to`, `seasons`
  - [ ] `seasons` como string con comas en la URL → array con `.transform()`
  - [ ] Validación cruzada: `year_to >= year_from`
- [ ] `DEFAULT_VALUES` completos (eliminar el `as SearchPanelInput`)
- [ ] UI: `ToggleGroup type="multiple"` para temporadas
- [ ] UI: dos `Select` (o `Slider` de rango) para años
- [ ] Mapear a `filter[season]` / `filter[seasonYear]=desde..hasta`

## Fase 6 — Dashboard y tierlist

- [ ] Cambiar el `name` de los stores en `persist` (resetear datos viejos de Jikan)
- [ ] Probar flujo: marcar vistos → dashboard → tierlist
- [ ] `statsEngine`: duración con `episodeLength × episodeCount` (eliminar el parser de strings)
- [ ] Estudios: Kitsu casi no los trae → ocultar gráfica o mostrar aviso
- [ ] `tierlist.store`: confirmar que el tipo del id coincide con lo que decidiste en Fase 2

## Fase 7 — Limpieza

- [ ] Desinstalar `axios`; borrar `src/lib/axios/`
- [ ] Borrar `src/hooks/useApi.ts` (confirmar antes con grep que nadie lo usa)
- [ ] Borrar `ApiError`/`UseApiCall`/etc. de `api.model.ts` si quedaron huérfanos
- [ ] `bun run lint` y `bun run build` limpios
- [ ] Deploy en Cloudflare y prueba en producción

## Fase 8 — README

- [ ] Cambiar Jikan → Kitsu en el stack
- [ ] Sección "Migración de API": por qué, ACL, deuda técnica asumida a propósito
- [ ] Limitaciones conocidas (estudios, orden por título)
- [ ] Arreglar URL del `git clone` (`tu-usuario/animanager`)
- [ ] Link al deploy

## Fase 9 — Entregables de la universidad

- [ ] Correo al profe confirmando por escrito el permiso de usar React
- [ ] Capturas: Home, listado, paginación, filtros, dashboard, tierlist
- [ ] Video corto mostrando el funcionamiento
- [ ] Llenar el `.docx` (referencias a archivos del zip + link al deploy)
- [ ] Exportar a `.pdf`
- [ ] Zip del proyecto (¡sin `node_modules`!)
- [ ] Enviar a jameza@unal.edu.co · asunto `PA3-4: AniManager`

## 📝 Decisiones / notas

## <!-- Anota aquí lo que decidas sobre la marcha: sirve para el README y para el commit final -->
