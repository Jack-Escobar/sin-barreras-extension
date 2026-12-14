/**
 * Extractor sanitizado de estructura DOM para la Guía IA bajo demanda.
 * Privacidad estricta: NUNCA lee ni devuelve valores de <input>, <textarea>, <select>
 * ni campos de contraseña. Solo extrae estructura visible (encabezados, botones,
 * enlaces, etiquetas de formularios y mensajes de alerta/error).
 */
import { HOST_ATTR } from '../core';

export interface DomHeading {
  level: number;
  text: string;
}

export interface DomButton {
  text: string;
  selector: string;
  disabled: boolean;
}

export interface DomLink {
  text: string;
  selector: string;
}

export interface DomFormField {
  label: string;
  fieldType: string;
  required: boolean;
  selector: string;
}

export interface DomContext {
  /** Origen + ruta (sin parámetros de consulta ni hash que puedan contener tokens o datos). */
  url: string;
  title: string;
  headings: DomHeading[];
  buttons: DomButton[];
  links: DomLink[];
  formFields: DomFormField[];
  alerts: string[];
}

const MAX_TEXT = 140;
const MAX_HEADINGS = 30;
const MAX_BUTTONS = 40;
const MAX_LINKS = 40;
const MAX_FIELDS = 30;
const MAX_ALERTS = 15;

function cleanText(raw: string | null | undefined): string {
  return (raw ?? '').replace(/\s+/g, ' ').trim().slice(0, MAX_TEXT);
}

function isExcluded(el: Element): boolean {
  if (el.closest(`[${HOST_ATTR}]`)) return true;
  if (el.getAttribute('aria-hidden') === 'true') return true;
  if (el.hasAttribute('hidden')) return true;
  const view = el.ownerDocument.defaultView;
  if (view) {
    const cs = view.getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden') return true;
  }
  return false;
}

function cssEscapeSimple(value: string): string {
  if (typeof CSS !== 'undefined' && typeof CSS.escape === 'function') {
    return CSS.escape(value);
  }
  return value.replace(/([^\w-])/g, '\\$1');
}

/** Construye un selector estable y acotado para poder resaltar el elemento sugerido. */
export function buildSafeSelector(el: Element): string {
  if (el.id) {
    return `#${cssEscapeSimple(el.id)}`;
  }
  const tag = el.tagName.toLowerCase();
  const name = el.getAttribute('name');
  if (name) {
    return `${tag}[name="${cssEscapeSimple(name)}"]`;
  }
  const parts: string[] = [];
  let cur: Element | null = el;
  let depth = 0;
  while (cur && cur.tagName !== 'HTML' && cur.tagName !== 'BODY' && depth < 4) {
    const curTag = cur.tagName.toLowerCase();
    if (cur.id) {
      parts.unshift(`#${cssEscapeSimple(cur.id)}`);
      break;
    }
    const parent: Element | null = cur.parentElement;
    if (!parent) {
      parts.unshift(curTag);
      break;
    }
    const siblings = Array.from(parent.children).filter((c) => c.tagName === cur!.tagName);
    const index = siblings.indexOf(cur) + 1;
    parts.unshift(siblings.length > 1 ? `${curTag}:nth-of-type(${index})` : curTag);
    cur = parent;
    depth++;
  }
  return parts.join(' > ') || tag;
}

function findFieldLabel(doc: Document, field: Element): string {
  const ariaLabel = cleanText(field.getAttribute('aria-label'));
  if (ariaLabel) return ariaLabel;

  const labelledBy = field.getAttribute('aria-labelledby');
  if (labelledBy) {
    const texts = labelledBy
      .split(/\s+/)
      .map((id) => cleanText(doc.getElementById(id)?.textContent))
      .filter(Boolean);
    if (texts.length > 0) return cleanText(texts.join(' '));
  }

  if (field.id) {
    const explicit = doc.querySelector(`label[for="${cssEscapeSimple(field.id)}"]`);
    const txt = cleanText(explicit?.textContent);
    if (txt) return txt;
  }

  const wrappingLabel = field.closest('label');
  if (wrappingLabel) {
    const clone = wrappingLabel.cloneNode(true) as HTMLElement;
    clone.querySelectorAll('input, textarea, select').forEach((n) => n.remove());
    const txt = cleanText(clone.textContent);
    if (txt) return txt;
  }

  const placeholder = cleanText(field.getAttribute('placeholder'));
  if (placeholder) return placeholder;

  return cleanText(field.getAttribute('name'));
}

function sanitizedUrl(doc: Document): string {
  try {
    const raw = doc.location?.href ?? '';
    if (!raw || raw === 'about:blank') return '';
    const parsed = new URL(raw);
    return `${parsed.origin}${parsed.pathname}`;
  } catch {
    return '';
  }
}

/** Extrae el contexto estructural sanitizado del documento actual. */
export function extractDomContext(doc: Document): DomContext {
  const headings: DomHeading[] = [];
  for (const h of Array.from(doc.querySelectorAll('h1, h2, h3, h4'))) {
    if (headings.length >= MAX_HEADINGS) break;
    if (isExcluded(h)) continue;
    const text = cleanText(h.textContent);
    if (!text) continue;
    headings.push({ level: Number(h.tagName.slice(1)), text });
  }

  const buttons: DomButton[] = [];
  for (const b of Array.from(doc.querySelectorAll('button, [role="button"], input[type="submit"], input[type="button"]'))) {
    if (buttons.length >= MAX_BUTTONS) break;
    if (isExcluded(b)) continue;
    const isInputBtn = b.tagName === 'INPUT';
    const text = isInputBtn
      ? cleanText(b.getAttribute('value') || b.getAttribute('aria-label'))
      : cleanText(b.textContent || b.getAttribute('aria-label'));
    if (!text) continue;
    buttons.push({
      text,
      selector: buildSafeSelector(b),
      disabled: b.hasAttribute('disabled') || b.getAttribute('aria-disabled') === 'true',
    });
  }

  const links: DomLink[] = [];
  for (const a of Array.from(doc.querySelectorAll('a[href]'))) {
    if (links.length >= MAX_LINKS) break;
    if (isExcluded(a)) continue;
    const text = cleanText(a.textContent || a.getAttribute('aria-label'));
    if (!text) continue;
    links.push({ text, selector: buildSafeSelector(a) });
  }

  const formFields: DomFormField[] = [];
  for (const field of Array.from(doc.querySelectorAll('input, textarea, select'))) {
    if (formFields.length >= MAX_FIELDS) break;
    if (isExcluded(field)) continue;
    const tag = field.tagName.toLowerCase();
    const type = tag === 'input' ? (field.getAttribute('type') ?? 'text').toLowerCase() : tag;
    if (type === 'hidden' || type === 'submit' || type === 'button' || type === 'reset') continue;
    const label = findFieldLabel(doc, field);
    if (!label) continue;
    // IMPORTANTE: nunca leer ni incluir .value / .checked / contenido ingresado por el usuario.
    formFields.push({
      label,
      fieldType: type,
      required: field.hasAttribute('required') || field.getAttribute('aria-required') === 'true',
      selector: buildSafeSelector(field),
    });
  }

  const alerts: string[] = [];
  const seenAlerts = new Set<string>();
  for (const alertEl of Array.from(doc.querySelectorAll('[role="alert"], [aria-live="assertive"], .alert, .error, .invalid-feedback'))) {
    if (alerts.length >= MAX_ALERTS) break;
    if (isExcluded(alertEl)) continue;
    if (alertEl.matches('input, textarea, select')) continue;
    const text = cleanText(alertEl.textContent);
    if (!text || seenAlerts.has(text)) continue;
    seenAlerts.add(text);
    alerts.push(text);
  }

  return {
    url: sanitizedUrl(doc),
    title: cleanText(doc.title),
    headings,
    buttons,
    links,
    formFields,
    alerts,
  };
}
