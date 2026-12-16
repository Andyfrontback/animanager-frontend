# AniManager

Aplicación web para descubrir anime, llevar el registro de lo que has visto, analizar tus hábitos con un dashboard de estadísticas y armar tierlists con drag & drop.

**[Ver demo en producción →](https://animanager.edinsonandresarizamendoza.workers.dev/)**

![Home](docs/screenshots/home.png)

---

## Funcionalidades

### Home

- **Hero dinámico** con los animes mejor valorados, imágenes de fondo con overlays de degradado.
- **Bento grid** con _tilt cards_ (perspectiva 3D) y animaciones de entrada con Motion.

### Explorador de anime

- **Búsqueda y filtros** por texto, año de estreno y criterio de orden (puntuación, título, fecha de inicio o de fin).
- **Estado en la URL:** los filtros y la página viven en los query params, así que una búsqueda se puede compartir, recargar o navegar con el historial del navegador.
- **Persistencia de la última búsqueda:** al salir y volver a la sección, se recupera lo que estabas viendo.
- **Paginación** del lado del servidor y caché de resultados con TanStack Query.

![Explorador de anime](docs/screenshots/anime-list.png)

### Dashboard

- **Métricas de tu lista:** tiempo total de visionado, géneros predominantes y puntuación media.
- **Gráfica interactiva** del top 10 de géneros con Recharts.
- **Tabla de datos** con ordenamiento, filtrado por múltiples columnas y borrado de registros.

![Dashboard](docs/screenshots/dashboard.png)

### Tierlist

- **Ranking S / A / B / C / D** con drag & drop (@dnd-kit).
- Los animes que marcas como vistos quedan disponibles al instante para clasificarlos.

![Tierlist](docs/screenshots/tierlist.png)

### Diseño responsive

La interfaz no solo se reacomoda: cambia la forma de presentar la información según el dispositivo.

- **Tablas adaptativas:** en escritorio se muestra la tabla completa; en móvil, una vista simplificada con pestañas para alternar entre columnas.
- **Filtros:** se abren en un modal en escritorio y en un drawer inferior en móvil.
- **Navegación:** sidebar colapsable, breadcrumbs y un panel lateral (sheet) con acceso rápido a tu lista de vistos.

![Sidebar y panel lateral](docs/screenshots/sidebar.png)

---

## Stack

| Categoría       | Tecnologías                                                 |
| :-------------- | :---------------------------------------------------------- |
| **Core**        | React 19, TypeScript, Vite, Bun                             |
| **Estado**      | TanStack Query v5 (estado del servidor), Zustand (cliente)  |
| **Datos**       | `fetch` nativo + [Kitsu API](https://kitsu.docs.apiary.io/) |
| **Formularios** | React Hook Form + Zod                                       |
| **Routing**     | React Router 7                                              |
| **UI**          | Tailwind CSS v4, shadcn/ui, Radix UI, Lucide, Motion        |
| **Gráficas**    | Recharts, TanStack Table                                    |
| **Deploy**      | Cloudflare Workers                                          |

---

## Arquitectura

El proyecto está organizado por **features**: cada módulo agrupa sus componentes, hooks, servicios y tipos.

```text
src/
├── components/   # UI compartida (shadcn/ui) y contextos
├── features/     # anime, dashboard, home, tierlist
│   └── <feature>/
│       ├── components/
│       ├── hooks/      # queries de TanStack Query
│       ├── services/   # llamadas a la API
│       └── types/
├── lib/
│   ├── http/     # cliente HTTP sobre fetch
│   └── kitsu/    # capa anticorrupción: tipos y mappers de Kitsu
├── stores/       # stores de Zustand persistidos (vistos, tierlist, búsqueda)
├── layouts/
├── pages/
└── routes/
```

### Flujo de una búsqueda

```mermaid
flowchart TD
    form["🧾 Formulario de filtros"] -->|"escribe los query params"| url(["🔗 URL<br/>?q=frieren&page=2"])
    store[("💾 Zustand<br/>última búsqueda")] -.->|"restaura si la URL llega vacía"| url
    url --> zod{"Zod valida<br/>los params"}
    zod -->|"inválidos"| invalid["⚠️ Mensaje de error<br/>+ botón Reset"]
    zod -->|"válidos"| query["⚡ TanStack Query<br/>queryKey = filtros"]
    query -->|"ya está en caché"| list["🎴 Listado + paginación"]
    query -->|"no está en caché"| service

    subgraph acl ["Servicio + capa anticorrupción · src/lib/kitsu"]
        service["searchAnimesService<br/>filtros del dominio → KitsuSearchFilters"]
        service --> params["toKitsuParams<br/>→ query params JSON:API"]
        params --> http["httpGet · fetch"]
        http -->|"GET /anime"| kitsu[("☁️ Kitsu API")]
        kitsu --> mapper["toAnimeList · toPagination<br/>JSON:API → Anime[]"]
    end

    mapper --> list
```

- **El formulario no dispara peticiones:** solo escribe en la URL. Así una búsqueda se puede compartir, recargar o recorrer con el historial del navegador.
- **La URL es la fuente de verdad:** el listado la lee, la valida con Zod y la usa como `queryKey`, de modo que cada combinación de filtros tiene su propia entrada en caché. Volver a una búsqueda ya hecha no repite la petición.
- **Kitsu queda aislado en el ACL:** la UI solo conoce el modelo `Anime`. Los tipos y formatos de Kitsu (JSON:API) se traducen en `src/lib/kitsu/`, en los dos sentidos.

---

## Migración de Jikan a Kitsu

AniManager nació consumiendo [Jikan](https://jikan.moe/). Cuando Jikan fue descontinuada, la app se migró a **Kitsu** sin reescribir la UI.

- **Capa anticorrupción (ACL):** en `src/lib/kitsu/` viven los tipos de Kitsu (formato JSON:API) y los mappers que traducen en los dos sentidos: los filtros del dominio a query params de Kitsu, y las respuestas de Kitsu al modelo `Anime` que ya usaba la aplicación. Componentes, hooks y stores no cambiaron.
- **Cliente HTTP propio:** Axios se reemplazó por un `httpGet` sobre `fetch` con timeout, cancelación combinada (`AbortSignal.any`) para integrarse con TanStack Query, y errores tipados que distinguen fallos de red de respuestas 4xx/5xx.
- **Deuda técnica asumida a propósito:** el modelo del dominio conserva la forma de Jikan. Rediseñarlo no aportaba valor inmediato; el ACL aísla esa decisión en un solo lugar.

### Limitaciones conocidas

- **Estudios:** Kitsu casi nunca los expone, así que se eliminaron de la aplicación.
- **Orden por título:** ordenar por `canonicalTitle` hace fallar a la API; se usa el `slug` como aproximación.
- **Duración:** cuando Kitsu no trae la duración total, se estima con `duración por episodio × episodios`. Los animes en emisión, sin conteo de episodios, no suman al tiempo total.
- **Filtros de fecha:** Kitsu no filtra por fecha exacta, así que el rango de fechas del formulario se traduce a un rango de años.

---

## Instalación

Requisitos: [Bun](https://bun.sh/).

```bash
git clone https://github.com/Andyfrontback/animanager-frontend.git
cd animanager-frontend
bun install
bun dev
```

La URL base de la API se configura en `.env`:

```env
VITE_API_URL=https://kitsu.io/api/edge
```

### Scripts

| Comando           | Descripción                             |
| :---------------- | :-------------------------------------- |
| `bun dev`         | Servidor de desarrollo                  |
| `bun run build`   | Type-check y build de producción        |
| `bun run lint`    | ESLint                                  |
| `bun run preview` | Sirve localmente el build de producción |
