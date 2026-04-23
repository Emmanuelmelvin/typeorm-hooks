import { describe, it, expect } from 'vitest';
import { registerHook, getEntityHooks } from '../src/metadata';

describe('metadata', () => {
  class Test {}

  it('registerHook stores method names under the correct key', () => {
    registerHook('before', 'save', Test, 'foo');
    expect(getEntityHooks('before', 'save', Test)).toEqual(['foo']);
  });

  it('registerHook appends (does not overwrite) when called multiple times', () => {
    registerHook('before', 'save', Test, 'bar');
    expect(getEntityHooks('before', 'save', Test)).toEqual(['foo', 'bar']);
  });

  it('getEntityHooks returns [] for unregistered keys', () => {
    expect(getEntityHooks('after', 'save', Test)).toEqual([]);
  });

  it('getEntityHooks returns correct array after registration', () => {
    registerHook('after', 'save', Test, 'baz');
    expect(getEntityHooks('after', 'save', Test)).toEqual(['baz']);
  });

  it('Hooks registered on different operations do not bleed into each other', () => {
    expect(getEntityHooks('before', 'insert', Test)).toEqual([]);
    expect(getEntityHooks('before', 'save', Test)).toEqual(['foo', 'bar']);
    expect(getEntityHooks('after', 'save', Test)).toEqual(['baz']);
  });
});
