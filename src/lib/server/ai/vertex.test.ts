import type * as GenAi from '@google/genai';
import { describe, expect, it, vi } from 'vitest';

const sdk = vi.hoisted(() => ({
  options: [] as unknown[],
  generateContent: vi.fn(),
  generateContentStream: vi.fn()
}));

vi.mock('@google/genai', async (importOriginal) => {
  const real = await importOriginal<typeof GenAi>();
  class GoogleGenAI {
    models = { generateContent: sdk.generateContent, generateContentStream: sdk.generateContentStream };
    constructor(options: unknown) {
      sdk.options.push(options);
    }
  }
  return { ...real, GoogleGenAI };
});

vi.mock('$env/dynamic/private', () => ({
  env: { GOOGLE_CLOUD_PROJECT: 'vendor-test-123', GOOGLE_CLOUD_LOCATION: 'asia-south1', AI_MODE: 'on' }
}));

const { createVertexPort } = await import('./port');
const { getAiPort } = await import('./runtime');

const cfg = { enabled: true, project: 'p-123456', location: 'asia-south1', model: 'gemini-3.5-flash' };
const req = {
  system: 's',
  contents: [{ role: 'user', parts: [{ text: 'hi' }] }],
  temperature: 0.4,
  maxOutputTokens: 50
};

describe('createVertexPort', () => {
  it('uses Vertex AI with no API key and maps text, calls and content', async () => {
    sdk.generateContent.mockResolvedValueOnce({
      text: 'answer',
      functionCalls: [{ name: 'today_air', args: {} }, { args: undefined }],
      candidates: [{ content: { role: 'model', parts: [] } }]
    });
    const port = createVertexPort(cfg);
    const out = await port.generate(req, new AbortController().signal);
    expect(sdk.options.at(-1)).toEqual({ vertexai: true, project: 'p-123456', location: 'asia-south1' });
    expect(out).toEqual({
      text: 'answer',
      functionCalls: [
        { name: 'today_air', args: {} },
        { name: '', args: {} }
      ],
      content: { role: 'model', parts: [] }
    });
    expect(sdk.generateContent.mock.calls[0]?.[0]).toMatchObject({ model: 'gemini-3.5-flash' });
  });

  it('handles empty responses and streams only text chunks', async () => {
    sdk.generateContent.mockResolvedValueOnce({});
    const port = createVertexPort(cfg);
    expect(await port.generate(req, new AbortController().signal)).toEqual({
      text: '',
      functionCalls: [],
      content: null
    });
    sdk.generateContentStream.mockResolvedValueOnce(
      (async function* () {
        yield { text: 'Hel' };
        yield { text: undefined };
        yield { text: 'lo' };
      })()
    );
    const parts: string[] = [];
    for await (const chunk of port.stream(req, new AbortController().signal)) parts.push(chunk);
    expect(parts.join('')).toBe('Hello');
  });
});

describe('getAiPort', () => {
  it('builds one port from validated env and reuses it', () => {
    const first = getAiPort();
    expect(first).not.toBeNull();
    expect(getAiPort()).toBe(first);
    expect(sdk.options.at(-1)).toEqual({
      vertexai: true,
      project: 'vendor-test-123',
      location: 'asia-south1'
    });
  });
});
