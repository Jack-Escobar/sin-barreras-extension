import { DEFAULT_PROFILE } from '../core';
import {
  ASSISTANT_STORAGE_KEY,
  DEFAULT_ASSISTANT_CONFIG,
  STORAGE_KEY,
  saveAssistantConfig,
  saveProfile,
} from './storage';

// Service worker: inicializa almacenamiento local. El motor visual es 100 % local y sin telemetría;
// la guía IA en el Side Panel solo se activa bajo demanda del usuario.
chrome.runtime.onInstalled.addListener(async () => {
  const data = await chrome.storage.local.get([STORAGE_KEY, ASSISTANT_STORAGE_KEY]);
  if (!data[STORAGE_KEY]) {
    await saveProfile({ ...DEFAULT_PROFILE });
  }
  if (!data[ASSISTANT_STORAGE_KEY]) {
    await saveAssistantConfig({ ...DEFAULT_ASSISTANT_CONFIG });
  }
});
