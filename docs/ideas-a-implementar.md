# 💡 Ideas a implementar (post-entrega)

> Backlog de mejoras que quedaron fuera de `fix/api-missed` a propósito.
> A diferencia de `fix-api-missed.md`, este archivo **sí se queda** en `main`.
> Cada idea debería convertirse en su propia rama.

---

## 1. Filtros por temporada y año (antigua Fase 5)

### Por qué

Como persona que ve anime, filtrar por **temporada** (winter, spring, summer, fall) o por **año** es mucho
más útil que un rango de fechas exacto (`start_date` / `end_date`). Además, Kitsu no permite filtrar por
fecha exacta: en `fix/api-missed` las fechas ya se convierten a años dentro del ACL
(`filter[seasonYear]=desde..hasta`), así que este cambio es **solo de formulario/UI**.

### Qué hacer

- [ ] Schema Zod: quitar `start_date`/`end_date`, agregar `startYear`, `endYear` y `seasons`
  - [ ] `seasons` como string con comas en la URL (`?seasons=summer,fall`) → array con `.transform()`
  - [ ] Validación cruzada: `endYear >= startYear` (reemplaza el `.refine` de fechas)
- [ ] `DEFAULT_VALUES` completos (eliminar el `as SearchPanelInput`)
- [ ] UI: `ToggleGroup type="multiple"` para las temporadas
- [ ] UI: dos `Select` (o un `Slider` de rango) para los años
- [ ] Borrar `DatePickerForm` si queda sin uso
- [ ] ACL: agregar `seasons` al contrato `KitsuSearchFilters` → `filter[season]=summer,fall`
- [ ] Revisar las opciones de orden `start_date` / `end_date` (¿siguen teniendo sentido?)

### Datos de Kitsu ya verificados

- `filter[season]=summer,fall&filter[seasonYear]=2023..2024` funciona
- `filter[seasonYear]=2026` solo trae animes de ese año
- Rangos abiertos funcionan: `2026..` trae 2026 en adelante
- Ojo: `seasonYear` es el año de la _temporada_; un anime que estrena a finales de diciembre puede
  pertenecer a la temporada winter del año siguiente

---

## 2. Limitaciones conocidas de Kitsu (por si aparece una solución)

- **Contenido +18**: ni con `genres_exclude=12` en Jikan se filtraba del todo. Se decidió no filtrarlo.
- **Estudios**: `animeProductions` casi nunca trae datos → se eliminaron de la app (card, gráfica y tabla).
- **Orden por título**: `sort=canonicalTitle` da 500; se usa `slug` como aproximación.
- **Duración**: `totalLength` llega null/0 en ~la mitad de los casos; se aproxima con
  `episodeLength × episodeCount`. Los animes en emisión (sin `episodeCount`) suman 0 minutos.

---

## 3. Otras ideas

<!-- Anota aquí lo que se te ocurra mientras trabajas en otras cosas -->

- **Gráfica del dashboard: nuevas vistas.** El toggle de `BarChartInteractive` quedó con una sola vista (`"genres"`). Candidata: distribución por **Types** (TV, Movie, OVA…), dato que Kitsu sí trae. Si no se agrega ninguna vista, considerar quitar el toggle.
- **TiltCard: layout en flujo (flex) en vez de `absolute`.** Hoy la imagen es `absolute` y el espacio del texto se reserva a mano (`bottom-44`, `lg:left-1/3`). Con `flex-1` en la imagen, el texto tomaría su altura natural y desaparecería `IMAGE_AREA_BY_LAYOUT`. De paso, usar `CardTitle` y `CardDescription` de shadcn para unificar la tipografía. Verificar que el efecto 3D (`translateZ`) siga funcionando con elementos en flujo.
