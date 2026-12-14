import { DEFAULT_PROFILE, sanitizeProfile, type VisualProfile } from '../core';

export const STORAGE_KEY = 'sinbarreras.profile';
export const ASSISTANT_STORAGE_KEY = 'sinbarreras.assistant';

export interface AssistantConfig {
  /** URL del backend proxy de NoLimits (ej. http://localhost:5173/api/asistente). */
  apiUrl: string;
}

export const DEFAULT_ASSISTANT_CONFIG: AssistantConfig = {
  apiUrl: 'http://localhost:5173/api/asistente',
};

export async function loadProfile(): Promise<VisualProfile> {
  const data = await chrome.storage.local.get(STORAGE_KEY);
  return data[STORAGE_KEY] ? sanitizeProfile(data[STORAGE_KEY]) : { ...DEFAULT_PROFILE };
}

export async function saveProfile(p: VisualProfile): Promise<void> {
  await chrome.storage.local.set({ [STORAGE_KEY]: p });
}

export async function loadAssistantConfig(): Promise<AssistantConfig> {
  const data = await chrome.storage.local.get(ASSISTANT_STORAGE_KEY);
  const raw = data[ASSISTANT_STORAGE_KEY] as Partial<AssistantConfig> | undefined;
  const apiUrl = typeof raw?.apiUrl === 'string' && raw.apiUrl.trim().length > 0
    ? raw.apiUrl.trim()
    : DEFAULT_ASSISTANT_CONFIG.apiUrl;
  return { apiUrl };
}

export async function saveAssistantConfig(cfg: AssistantConfig): Promise<void> {
  await chrome.storage.local.set({ [ASSISTANT_STORAGE_KEY]: cfg });
}
