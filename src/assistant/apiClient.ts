/**
 * Cliente HTTP para comunicarse con el endpoint proxy POST /api/asistente de NoLimits.
 * Nunca almacena ni utiliza claves de API de IA en el lado de la extensión.
 */
import type { DomContext } from './domExtractor';

export interface ChatTurn {
  role: 'user' | 'assistant';
  content: string;
}

export interface AssistantRequest {
  message: string;
  domContext?: DomContext;
  history?: ChatTurn[];
}

export interface AssistantResponse {
  reply: string;
  highlightSelector?: string;
  highlightLabel?: string;
}

export async function askAssistant(
  apiUrl: string,
  payload: AssistantRequest,
  signal?: AbortSignal,
): Promise<AssistantResponse> {
  const response = await fetch(apiUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    signal,
  });

  if (!response.ok) {
    throw new Error(`Error del servidor (${response.status})`);
  }

  const data = (await response.json()) as Record<string, unknown>;
  const reply =
    typeof data.reply === 'string'
      ? data.reply
      : typeof data.respuesta === 'string'
        ? data.respuesta
        : '';

  if (!reply) {
    throw new Error('Respuesta vacía del asistente.');
  }

  return {
    reply,
    highlightSelector: typeof data.highlightSelector === 'string' ? data.highlightSelector : undefined,
    highlightLabel: typeof data.highlightLabel === 'string' ? data.highlightLabel : undefined,
  };
}
