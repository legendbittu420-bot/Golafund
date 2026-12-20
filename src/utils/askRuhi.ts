import type { GroundingSource } from '../types';

export interface AskRuhiOptions {
  question: string;
  lang: string;
  context: string;
  history: Array<{ role: string; text: string }>;
  onDelta: (chunk: string) => void;
  signal?: AbortSignal;
}

export async function streamAskRuhi({
  question,
  lang,
  context,
  history,
  onDelta,
  signal,
}: AskRuhiOptions): Promise<GroundingSource[]> {
  try {
    const res = await fetch('/api/ai/ask-stream', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question, lang, context, history }),
      signal,
    });

    if (res.ok && res.body) {
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let sources: GroundingSource[] = [];
      let receivedAny = false;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        let idx: number;
        while ((idx = buffer.indexOf('\n\n')) !== -1) {
          const frame = buffer.slice(0, idx).trim();
          buffer = buffer.slice(idx + 2);
          if (!frame.startsWith('data:')) continue;
          const jsonStr = frame.slice(5).trim();
          if (!jsonStr) continue;
          try {
            const evt = JSON.parse(jsonStr) as {
              type: string;
              text?: string;
              sources?: GroundingSource[];
              error?: string;
            };
            if (evt.type === 'delta' && evt.text) {
              receivedAny = true;
              onDelta(evt.text);
            } else if (evt.type === 'done') {
              sources = evt.sources ?? [];
            } else if (evt.type === 'error') {
              throw new Error(evt.error || 'Ruhi is temporarily unavailable.');
            }
          } catch (parseErr) {
            if (parseErr instanceof Error && !parseErr.message.includes('JSON')) {
              throw parseErr;
            }
          }
        }
      }

      if (receivedAny) {
        return sources;
      }
    }
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      throw err;
    }
    // Fall back to standard JSON endpoint below if streaming transport fails
  }

  const fallbackRes = await fetch('/api/ai/ask', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ question, lang, context, history }),
    signal,
  });
  const data = (await fallbackRes.json()) as {
    answer?: string;
    sources?: GroundingSource[];
    error?: string;
  };
  if (!fallbackRes.ok || !data.answer) {
    throw new Error(data.error || 'Ruhi could not respond right now.');
  }
  onDelta(data.answer);
  return data.sources ?? [];
}
