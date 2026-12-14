import { Adapter, auditContrast, isSiteExcluded, sanitizeProfile, type VisualProfile } from '../core';
import { ElementHighlighter, extractDomContext } from '../assistant';
import { STORAGE_KEY, loadProfile } from './storage';

// Guardián singleton: evita inyecciones duplicadas por executeScript
// que causarían múltiples instancias de Adapter y acumulación exponencial de estilos.
declare global {
  interface Window {
    __sinbarreras_content_injected?: boolean;
    __sinbarreras_adapter?: Adapter;
  }
}

if (!window.__sinbarreras_content_injected) {
  window.__sinbarreras_content_injected = true;

  // Content script: aplica el perfil visual guardado y atiende mensajes de la guía IA bajo demanda.
  const adapter = new Adapter(document, { fontBaseUrl: chrome.runtime.getURL('fonts/') });
  const highlighter = new ElementHighlighter(document);
  window.__sinbarreras_adapter = adapter;

  const applyFor = (p: VisualProfile): void => {
    // Sitios excluidos (RF-13): la página queda intacta.
    const excluded = isSiteExcluded(location.hostname, p.excludedSites);
    adapter.apply(excluded ? { ...p, enabled: false } : p);
  };

  void (async () => {
    const saved = await loadProfile();
    applyFor(saved);
  })();

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'local' && changes[STORAGE_KEY]) {
      applyFor(sanitizeProfile(changes[STORAGE_KEY].newValue));
    }
  });

  chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
    if (!msg || typeof msg.type !== 'string') return false;

    if (msg.type === 'sinbarreras:apply') {
      applyFor(sanitizeProfile(msg.profile));
      sendResponse({ ok: true });
      return true;
    }
    if (msg.type === 'sinbarreras:audit') {
      sendResponse(auditContrast(document));
      return true;
    }
    if (msg.type === 'sinbarreras:extractDom') {
      sendResponse(extractDomContext(document));
      return true;
    }
    if (msg.type === 'sinbarreras:highlight') {
      const selector = typeof msg.selector === 'string' ? msg.selector : '';
      const label = typeof msg.label === 'string' ? msg.label : undefined;
      const found = highlighter.highlight(selector, label);
      sendResponse({ ok: found });
      return true;
    }
    if (msg.type === 'sinbarreras:clearHighlight') {
      highlighter.clear();
      sendResponse({ ok: true });
      return true;
    }
    return false;
  });
}
