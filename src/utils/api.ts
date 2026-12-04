export function getApiUrl(path: string, baseOverride?: string): string {
  const rawBase =
    baseOverride !== undefined
      ? baseOverride
      : ((import.meta as { env?: Record<string, string | undefined> }).env?.VITE_API_BASE_URL ?? '');
  const trimmedBase = rawBase.trim().replace(/\/+$/, '');
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;

  if (!trimmedBase) {
    return normalizedPath;
  }

  return `${trimmedBase}${normalizedPath}`;
}

export async function readApiError(
  response: Response,
  fallbackMessage: string
): Promise<{ error: string; reasons: string[] }> {
  const contentType = response.headers.get('content-type') ?? '';
  if (contentType.includes('application/json')) {
    try {
      const payload = (await response.json()) as {
        error?: string;
        reasons?: unknown;
      };
      return {
        error: payload.error ?? fallbackMessage,
        reasons: Array.isArray(payload.reasons)
          ? payload.reasons.filter((r): r is string => typeof r === 'string')
          : [],
      };
    } catch {
      return { error: fallbackMessage, reasons: [] };
    }
  }

  if (response.status === 404) {
    return {
      error:
        'Backend API route was not found on this static host. Run the full-stack app locally (npm run dev) or connect a deployed Node.js backend via VITE_API_BASE_URL.',
      reasons: [],
    };
  }

  return { error: fallbackMessage, reasons: [] };
}
