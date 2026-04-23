import { describe, it, expect, vi } from 'vitest';
import { runPipeline } from '../src/interceptor';
import type { GlobalHooks } from '../src/types';

describe('interceptor', () => {
  it('runPipeline calls before hooks before the core op', async () => {
    const calls: string[] = [];
    const globalHooks: GlobalHooks = {
      before: { save: [() => calls.push('globalBefore')] }
    };
    const entity = { beforeSave: () => calls.push('entityBefore') };
    (entity as any).constructor = { name: 'Test' };
    vi.spyOn(require('../src/metadata'), 'getEntityHooks').mockImplementation((timing, op, target) => {
      if (timing === 'before' && op === 'save') return ['beforeSave'];
      return [];
    });
    await runPipeline(entity, 'save', async () => { calls.push('core'); return entity; }, globalHooks);
    expect(calls).toEqual(['globalBefore', 'entityBefore', 'core']);
  });

  it('runPipeline calls after hooks after the core op', async () => {
    const calls: string[] = [];
    const globalHooks: GlobalHooks = {
      after: { save: [() => calls.push('globalAfter')] }
    };
    const entity = { afterSave: () => calls.push('entityAfter') };
    (entity as any).constructor = { name: 'Test' };
    vi.spyOn(require('../src/metadata'), 'getEntityHooks').mockImplementation((timing, op, target) => {
      if (timing === 'after' && op === 'save') return ['afterSave'];
      return [];
    });
    await runPipeline(entity, 'save', async () => { calls.push('core'); return entity; }, globalHooks);
    expect(calls).toEqual(['core', 'entityAfter', 'globalAfter']);
  });

  it('Global before hooks run before entity before hooks', async () => {
    const calls: string[] = [];
    const globalHooks: GlobalHooks = {
      before: { save: [() => calls.push('globalBefore')] }
    };
    const entity = { beforeSave: () => calls.push('entityBefore') };
    (entity as any).constructor = { name: 'Test' };
    vi.spyOn(require('../src/metadata'), 'getEntityHooks').mockImplementation((timing, op, target) => {
      if (timing === 'before' && op === 'save') return ['beforeSave'];
      return [];
    });
    await runPipeline(entity, 'save', async () => { calls.push('core'); return entity; }, globalHooks);
    expect(calls.indexOf('globalBefore')).toBeLessThan(calls.indexOf('entityBefore'));
  });

  it('Entity after hooks run before global after hooks', async () => {
    const calls: string[] = [];
    const globalHooks: GlobalHooks = {
      after: { save: [() => calls.push('globalAfter')] }
    };
    const entity = { afterSave: () => calls.push('entityAfter') };
    (entity as any).constructor = { name: 'Test' };
    vi.spyOn(require('../src/metadata'), 'getEntityHooks').mockImplementation((timing, op, target) => {
      if (timing === 'after' && op === 'save') return ['afterSave'];
      return [];
    });
    await runPipeline(entity, 'save', async () => { calls.push('core'); return entity; }, globalHooks);
    expect(calls.indexOf('entityAfter')).toBeLessThan(calls.indexOf('globalAfter'));
  });

  it('@Around wraps the full pipeline', async () => {
    const calls: string[] = [];
    const entity = {
      constructor: {},
      aroundSave: async (_args: any, next: () => Promise<any>) => {
        calls.push('around');
        const res = await next();
        calls.push('aroundAfter');
        return res;
      }
    };
    vi.spyOn(require('../src/metadata'), 'getEntityHooks').mockImplementation((timing, op, target) => {
      if (timing === 'around' && op === 'save') return ['aroundSave'];
      return [];
    });
    await runPipeline(entity, 'save', async () => { calls.push('core'); return entity; }, {});
    expect(calls).toEqual(['around', 'core', 'aroundAfter']);
  });

  it('@OnError swallows the error and returns the hook\'s return value when non-undefined', async () => {
    const entity = {
      constructor: {},
      onErrorSave: (_err: any) => 'recovered'
    };
    vi.spyOn(require('../src/metadata'), 'getEntityHooks').mockImplementation((timing, op, target) => {
      if (timing === 'error' && op === 'save') return ['onErrorSave'];
      return [];
    });
    const result = await runPipeline(entity, 'save', async () => { throw new Error('fail'); }, {});
    expect(result).toBe('recovered');
  });

  it('@OnError rethrows when all error hooks return undefined', async () => {
    const entity = {
      constructor: {},
      onErrorSave: (_err: any) => undefined
    };
    vi.spyOn(require('../src/metadata'), 'getEntityHooks').mockImplementation((timing, op, target) => {
      if (timing === 'error' && op === 'save') return ['onErrorSave'];
      return [];
    });
    await expect(runPipeline(entity, 'save', async () => { throw new Error('fail'); }, {})).rejects.toThrow('fail');
  });

  it('Multiple error hooks: first non-undefined return wins', async () => {
    const entity = {
      constructor: {},
      onErrorSave1: (_err: any) => undefined,
      onErrorSave2: (_err: any) => 'recovered2'
    };
    vi.spyOn(require('../src/metadata'), 'getEntityHooks').mockImplementation((timing, op, target) => {
      if (timing === 'error' && op === 'save') return ['onErrorSave1', 'onErrorSave2'];
      return [];
    });
    const result = await runPipeline(entity, 'save', async () => { throw new Error('fail'); }, {});
    expect(result).toBe('recovered2');
  });

  it('All hooks are awaited (async hooks work correctly)', async () => {
    const calls: string[] = [];
    const globalHooks: GlobalHooks = {
      before: { save: [async () => { await new Promise(r => setTimeout(r, 10)); calls.push('globalBefore'); }] }
    };
    const entity = { beforeSave: async () => { await new Promise(r => setTimeout(r, 10)); calls.push('entityBefore'); } };
    (entity as any).constructor = { name: 'Test' };
    vi.spyOn(require('../src/metadata'), 'getEntityHooks').mockImplementation((timing, op, target) => {
      if (timing === 'before' && op === 'save') return ['beforeSave'];
      return [];
    });
    await runPipeline(entity, 'save', async () => { calls.push('core'); return entity; }, globalHooks);
    expect(calls).toEqual(['globalBefore', 'entityBefore', 'core']);
  });
});
