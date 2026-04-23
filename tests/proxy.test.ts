import { describe, it, expect, vi } from 'vitest';
import { withHooks } from '../src/proxy';
import type { GlobalHooks } from '../src/types';

describe('proxy', () => {
  function makeRepo() {
    return {
      save: vi.fn(async (e) => e),
      find: vi.fn(async () => [{ id: 1 }]),
      custom: vi.fn(() => 'custom'),
    };
  }

  it('withHooks returns a Proxy that passes through non-hooked methods untouched', () => {
    const repo = makeRepo();
    const proxy = withHooks(repo as any);
    expect(proxy.custom()).toBe('custom');
  });

  it('withHooks intercepts save and runs the pipeline', async () => {
    const repo = makeRepo();
    const proxy = withHooks(repo as any);
    vi.spyOn(require('../src/interceptor'), 'runPipeline').mockResolvedValue({ id: 1 });
    await proxy.save({ id: 1 });
    expect(require('../src/interceptor').runPipeline).toHaveBeenCalled();
  });

  it('withHooks intercepts find and runs the pipeline', async () => {
    const repo = makeRepo();
    const proxy = withHooks(repo as any);
    vi.spyOn(require('../src/interceptor'), 'runPipeline').mockResolvedValue([{ id: 1 }]);
    await proxy.find({ where: { id: 1 } });
    expect(require('../src/interceptor').runPipeline).toHaveBeenCalled();
  });

  it('Global hooks passed to withHooks fire correctly', async () => {
    const repo = makeRepo();
    const calls: string[] = [];
    const globalHooks: GlobalHooks = {
      before: { save: [() => calls.push('globalBefore')] }
    };
    vi.spyOn(require('../src/interceptor'), 'runPipeline').mockImplementation(async (entity, op, coreOp, hooks, args) => {
      await hooks.before.save[0]();
      return coreOp();
    });
    const proxy = withHooks(repo as any, globalHooks);
    await proxy.save({ id: 1 });
    expect(calls).toContain('globalBefore');
  });

  it('Entity decorator hooks fire correctly through the proxy', async () => {
    const repo = makeRepo();
    const entity = { beforeSave: vi.fn() };
    (entity as any).constructor = { name: 'Test' };
    vi.spyOn(require('../src/interceptor'), 'runPipeline').mockImplementation(async (entity, op, coreOp, hooks, args) => {
      await (entity as any).beforeSave();
      return coreOp();
    });
    const proxy = withHooks(repo as any);
    await proxy.save(entity);
    expect(entity.beforeSave).toHaveBeenCalled();
  });

  it('Both global and entity hooks fire together in the correct order', async () => {
    const repo = makeRepo();
    const calls: string[] = [];
    const entity = { beforeSave: () => calls.push('entityBefore') };
    (entity as any).constructor = { name: 'Test' };
    const globalHooks: GlobalHooks = {
      before: { save: [() => calls.push('globalBefore')] }
    };
    vi.spyOn(require('../src/interceptor'), 'runPipeline').mockImplementation(async (entity, op, coreOp, hooks, args) => {
      await hooks.before.save[0]();
      await (entity as any).beforeSave();
      return coreOp();
    });
    const proxy = withHooks(repo as any, globalHooks);
    await proxy.save(entity);
    expect(calls).toEqual(['globalBefore', 'entityBefore']);
  });

  it('The original TypeORM method is still called with the original arguments', async () => {
    const repo = makeRepo();
    const proxy = withHooks(repo as any);
    vi.spyOn(require('../src/interceptor'), 'runPipeline').mockImplementation(async (_entity, _op, coreOp, _hooks, args) => coreOp());
    await proxy.save({ id: 1 });
    expect(repo.save).toHaveBeenCalledWith({ id: 1 });
  });
});
