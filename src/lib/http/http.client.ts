import {
  type QueryParams,
  HttpError,
  kitsuStatusMessages,
} from "./schema.client";

const BASE_URL = import.meta.env.VITE_API_URL; // "https://kitsu.io/api/edge"
const TIMEOUT_MS = 10_000;

// Solo Accept. En un GET no hay body
// Esto realmente no es obligatorio, pero la documentación de kitsu lo pide.
const DEFAULT_HEADERS: HeadersInit = {
  Accept: "application/vnd.api+json",
};

// Definimos lo que recibe el servicio para las peticiones (signal y params de búsqueda)
interface HttpGetOptions {
  params?: QueryParams;
  signal?: AbortSignal;
}

// Forma de los errores según JSON:API: { errors: [{ title, detail }] }
interface JsonApiErrorBody {
  errors?: { title?: string; detail?: string }[];
}

export const httpGet = async <T>(
  path: string,
  { params, signal }: HttpGetOptions = {},
): Promise<T> => {
  // Combina la cancelación de TanStack Query con el timeout
  const timeout = AbortSignal.timeout(TIMEOUT_MS);
  const combinedSignal = signal ? AbortSignal.any([signal, timeout]) : timeout;

  let response: Response;
  try {
    response = await fetch(buildUrl(path, params), {
      headers: DEFAULT_HEADERS,
      signal: combinedSignal,
    });
  } catch (error) {
    // Cancelación intencional: se relanza tal cual para que TanStack la reconozca
    if (error instanceof DOMException && error.name === "AbortError")
      throw error;
    if (error instanceof DOMException && error.name === "TimeoutError") {
      throw new HttpError(
        "El servidor tardó demasiado en responder.",
        null,
        true,
      );
    }
    throw new HttpError(
      "No pudimos conectar con el servidor. Revisa tu conexión a internet.",
      null,
      true,
    );
  }

  // fetch NO lanza error con 4xx/5xx: hay que revisarlo a mano
  if (!response.ok) {
    throw new HttpError(await extractErrorMessage(response), response.status);
  }

  return (await response.json()) as T;
};

// Helpers

// Función que construye una URL a partir del record de query params
const buildUrl = (path: string, params: QueryParams = {}): string => {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === "") continue;
    search.set(key, String(value)); // codifica corchetes, espacios, &, #...
  }
  const query = search.toString();
  return query ? `${BASE_URL}${path}?${query}` : `${BASE_URL}${path}`;
};

const extractErrorMessage = async (response: Response): Promise<string> => {
  const message = kitsuStatusMessages[response.status];
  try {
    const body: JsonApiErrorBody = await response.json();
    return (
      message ??
      body.errors?.[0]?.detail ??
      body.errors?.[0]?.title ??
      `Error ${response.status}` // fallback
    );
  } catch {
    return message ?? `Error ${response.status}`; // fallback puede que el cuerpo no fuera JSON
  }
};
