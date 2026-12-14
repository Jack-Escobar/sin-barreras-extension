import { askAssistant, type ChatTurn, type DomContext } from '../../assistant';
import { loadAssistantConfig, saveAssistantConfig } from '../storage';

const btnInspect = document.getElementById('btn-inspect') as HTMLButtonElement;
const btnClearHl = document.getElementById('btn-clear-hl') as HTMLButtonElement;
const pageSummary = document.getElementById('page-summary') as HTMLParagraphElement;
const messagesBox = document.getElementById('messages') as HTMLDivElement;
const askForm = document.getElementById('ask-form') as HTMLFormElement;
const questionInput = document.getElementById('question') as HTMLTextAreaElement;
const btnSend = document.getElementById('btn-send') as HTMLButtonElement;
const apiUrlInput = document.getElementById('api-url') as HTMLInputElement;
const btnSaveConfig = document.getElementById('btn-save-config') as HTMLButtonElement;
const configStatus = document.getElementById('config-status') as HTMLParagraphElement;

let currentDomContext: DomContext | undefined;
let apiUrl = '';
const history: ChatTurn[] = [];

function appendMessage(role: 'user' | 'assistant' | 'error', text: string): void {
  const article = document.createElement('article');
  article.className = `msg msg-${role}`;
  const p = document.createElement('p');
  p.textContent = text;
  article.appendChild(p);
  messagesBox.appendChild(article);
  messagesBox.scrollTop = messagesBox.scrollHeight;
}

async function getActiveTab(): Promise<chrome.tabs.Tab | null> {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  return tab ?? null;
}

async function sendToActiveTab<T>(message: Record<string, unknown>): Promise<T> {
  const tab = await getActiveTab();
  if (!tab?.id) throw new Error('No hay una pestaña activa disponible.');
  if (tab.url && (tab.url.startsWith('chrome://') || tab.url.startsWith('chrome-extension://'))) {
    throw new Error('No se puede inspeccionar una página interna del navegador.');
  }

  try {
    return (await chrome.tabs.sendMessage(tab.id, message)) as T;
  } catch {
    if (chrome.scripting) {
      await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ['content.js'] });
      return (await chrome.tabs.sendMessage(tab.id, message)) as T;
    }
    throw new Error('No se pudo conectar con la pestaña activa.');
  }
}

async function inspectCurrentPage(): Promise<DomContext | undefined> {
  pageSummary.textContent = 'Leyendo estructura visible de la página...';
  try {
    const ctx = await sendToActiveTab<DomContext>({ type: 'sinbarreras:extractDom' });
    currentDomContext = ctx;
    pageSummary.textContent =
      `Página: "${ctx.title || ctx.url || 'Sin título'}" · ` +
      `${ctx.headings.length} títulos, ${ctx.buttons.length} botones, ${ctx.formFields.length} campos.`;
    return ctx;
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'No se pudo leer la página actual.';
    pageSummary.textContent = msg;
    return undefined;
  }
}

async function clearHighlight(): Promise<void> {
  try {
    await sendToActiveTab({ type: 'sinbarreras:clearHighlight' });
    pageSummary.textContent = 'Resaltado eliminado.';
  } catch {
    pageSummary.textContent = 'No hay resaltado activo en esta pestaña.';
  }
}

async function handleSubmit(event: SubmitEvent): Promise<void> {
  event.preventDefault();
  const question = questionInput.value.trim();
  if (!question) return;

  appendMessage('user', question);
  questionInput.value = '';
  btnSend.disabled = true;

  try {
    const domContext = currentDomContext ?? (await inspectCurrentPage());
    const response = await askAssistant(apiUrl, {
      message: question,
      domContext,
      history: history.slice(-6),
    });

    history.push({ role: 'user', content: question }, { role: 'assistant', content: response.reply });
    appendMessage('assistant', response.reply);

    if (response.highlightSelector) {
      await sendToActiveTab({
        type: 'sinbarreras:highlight',
        selector: response.highlightSelector,
        label: response.highlightLabel ?? 'Paso sugerido',
      });
    }
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Error al consultar la guía IA.';
    appendMessage(
      'error',
      `No se pudo contactar al servidor (${apiUrl}). Verifica que el backend de NoLimits esté activo y permita CORS. Detalle: ${msg}`,
    );
  } finally {
    btnSend.disabled = false;
    questionInput.focus();
  }
}

async function init(): Promise<void> {
  const cfg = await loadAssistantConfig();
  apiUrl = cfg.apiUrl;
  apiUrlInput.value = apiUrl;

  btnInspect.addEventListener('click', () => {
    void inspectCurrentPage();
  });

  btnClearHl.addEventListener('click', () => {
    void clearHighlight();
  });

  askForm.addEventListener('submit', (event) => {
    void handleSubmit(event);
  });

  btnSaveConfig.addEventListener('click', async () => {
    const nextUrl = apiUrlInput.value.trim();
    if (!nextUrl) {
      configStatus.textContent = 'Ingresa una URL válida.';
      return;
    }
    apiUrl = nextUrl;
    await saveAssistantConfig({ apiUrl });
    configStatus.textContent = 'URL guardada correctamente.';
  });
}

void init();
