import { createHash } from 'node:crypto';
import { expect, it } from 'vitest';
import { DEFAULT_APPEARANCE } from '@/domain/appearance';
import { FRAGMENT_SHADER, VERTEX_SHADER } from '@/vendor/fluidglass/engine.js';

// SHA-256 of the upstream references/canonical-*-shader.glsl files, including whitespace.
it('keeps the canonical Fluid Glass UI shaders intact', () => {
  const digest = (source: string) => createHash('sha256').update(source.replaceAll('\r\n', '\n')).digest('hex');
  expect(digest(VERTEX_SHADER)).toBe('2d756428fea45c5c62bd4f06a4ccfb20dd33225a5d873cc6482764435f91b6b6');
  expect(digest(FRAGMENT_SHADER)).toBe('e6bc686c2e19b842963a253eb4f610bc952fa8f4e055ce2fb9cda5ca3065463e');
  expect(DEFAULT_APPEARANCE.opacity).toBe(8);
});
