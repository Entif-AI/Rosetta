import { describe, expect, it } from 'vitest';
import { deriveTraceFixture } from './trace-source.js';

function sse(...frames: unknown[]): string {
  return frames.map((frame) => `data: ${JSON.stringify(frame)}\n\n`).join('');
}

function derive(...frames: unknown[]) {
  return deriveTraceFixture(sse(...frames), { start: 0, count: frames.length });
}

function rejectWithoutEcho(frames: unknown[]) {
  try {
    derive(...frames);
  } catch (error) {
    expect(error).toBeInstanceOf(Error);
    expect((error as Error).message).toBe(
      'Unsupported trace fixture disclosure input.'
    );
    return;
  }
  throw new Error('Untyped content was admitted instead of rejected.');
}

describe('TRACE-SRC v1 disclosure admission (#1665)', () => {
  it('rejects untyped root numbers, booleans and null instead of emitting original values', () => {
    for (const value of [987654321, true, null]) rejectWithoutEcho([value]);
  });

  it('rejects untyped nested scalars in recognized containers and arrays', () => {
    for (const value of [
      { metadata: 987654321 },
      { v: [true] },
      { author: null },
      { content: { parts: [987654321] } },
    ])
      rejectWithoutEcho([value]);
  });

  it('rejects nontext structured message parts before any nested control-looking value is exposed', () => {
    rejectWithoutEcho([
      {
        message: {
          content: {
            parts: ['synthetic text', { c: 987654321, end_turn: true }],
          },
        },
      },
    ]);
  });

  it('admits a transport counter only at its bounded envelope position', () => {
    rejectWithoutEcho([{ metadata: { c: 987654321 } }]);
    rejectWithoutEcho([{ c: 0 }]);
    rejectWithoutEcho([{ metadata: { end_turn: true } }]);
    rejectWithoutEcho([{ c: -1, v: {} }]);
    rejectWithoutEcho([{ c: 0.5, v: {} }]);
    rejectWithoutEcho([{ c: 987654321, v: {} }]);
  });

  it('rejects nested or non-safe numeric pointer paths even when their grammar looks familiar', () => {
    rejectWithoutEcho([{ metadata: { p: '/message/parts/0' } }]);
    rejectWithoutEcho([{ p: '/message/parts/999999999999999999999' }]);
    rejectWithoutEcho([{ p: '/message/parts/000' }]);
    rejectWithoutEcho([{ p: '/message/parts/0\n' }]);
  });

  it('preserves explicit controls, redacts text and drops unknown data without altering admitted v1 output', () => {
    const input = [
      {
        c: 0,
        o: 'add',
        v: {
          message: {
            id: 'synthetic-message',
            author: { role: 'user' },
            content: {
              content_type: 'text',
              parts: ['synthetic text', 'synthetic text'],
            },
            create_time: 100,
            end_turn: true,
            metadata: {
              unknownNumber: 987654321,
              parent_id: 'synthetic-parent',
            },
          },
          error: null,
          error_code: null,
        },
      },
      {
        p: '/message/parts/0',
        o: 'replace',
        v: {
          message: {
            id: 'synthetic-message',
            create_time: 102,
            content: { parts: ['synthetic text'] },
            end_turn: false,
          },
        },
      },
    ];
    const result = derive(...input);
    expect(result).toEqual(derive(...input));
    expect(result.manifest.profile).toBe('trace-src-redaction-v1');
    expect(result.fixture).toBe(
      'event: message\ndata: {"captured":{"c":0,"o":"add","v":{"error":null,"error_code":null,"message":{"author":{"role":"user"},"content":{"content_type":"text","parts":["redacted-text-001","redacted-text-001"]},"create_time":"2000-01-01T00:00:00.000Z","end_turn":true,"id":"message-001","metadata":{"parent_id":"message-002"}}}},"source_sequence":0}\n\n' +
        'event: message\ndata: {"captured":{"o":"replace","p":"/message/parts/0","v":{"message":{"content":{"parts":["redacted-text-001"]},"create_time":"2000-01-01T00:00:02.000Z","end_turn":false,"id":"message-001"}}},"source_sequence":1}\n\n'
    );
    expect(result.manifest.actions).toContainEqual({
      path: '$.v.message.metadata.*',
      action: 'dropped',
      count: 1,
    });
    expect(result.fixture).not.toMatch(/987654321|synthetic/);
  });

  it('reports invalid JSON without echoing synthetic input fragments', () => {
    expect(() =>
      deriveTraceFixture('data: SYNTHETIC_PRIVATE_INVALID\n\n', {
        start: 0,
        count: 1,
      })
    ).toThrow('Unsupported trace fixture disclosure input.');
  });

  it('refuses the complete requested window if a later frame has unsupported content', () => {
    rejectWithoutEcho([
      { message: { content: { parts: ['synthetic text'] } } },
      987654321,
    ]);
  });
});
