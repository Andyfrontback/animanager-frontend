// Definimos el tipo de los query params que llegan de un servicio
export type QueryParams = Record<string, string | number | undefined>;

// Definimos nuestro propio HttpError
export class HttpError extends Error {
  readonly status: number | null;
  readonly isNetworkError: boolean;

  constructor(message: string, status: number | null, isNetworkError = false) {
    super(message);
    this.name = "HttpError";
    this.status = status;
    this.isNetworkError = isNetworkError;
  }
}

// Mapa de mensajes amigables para el usuario, deuda técnica, no es genérico a mi dominio es del dominio de kitsu, lo tengo que cambiar si cambio de proveedor
export const kitsuStatusMessages: Record<number, string> = {
  400: "Los filtros de búsqueda no son válidos.",
  404: "No encontramos lo que estabas buscando.",
  406: "La aplicación hizo una petición en un formato que el servidor no acepta.",
  429: "Hiciste demasiadas búsquedas seguidas. Espera un momento e intenta de nuevo.",
  500: "Kitsu tuvo un problema interno. Inténtalo más tarde.",
  503: "Kitsu no está disponible en este momento.",
};
