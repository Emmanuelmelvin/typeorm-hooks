import type { HookOperation, GlobalHooks, HookFn } from './types';
import { getEntityHooks } from './metadata';

export async function runPipeline<T>(
  entity: T,
  op: HookOperation,
  coreOp: () => Promise<T>,
  globalHooks: GlobalHooks = {},
  args?: unknown
): Promise<T> {
  let ctx = entity ?? {};
  // Gather hooks
  const entityCtor = ctx?.constructor;
  const entityBefore = entityCtor ? getEntityHooks('before', op, entityCtor) : [];
  const entityAfter  = entityCtor ? getEntityHooks('after',  op, entityCtor) : [];
  const entityAround = entityCtor ? getEntityHooks('around', op, entityCtor) : [];
  const entityError  = entityCtor ? getEntityHooks('error',  op, entityCtor) : [];

  // Compose global hooks
  const globalBefore = globalHooks.before?.[op] || [];
  const globalAfter  = globalHooks.after?.[op]  || [];
  const globalAround = globalHooks.around?.[op] || [];
  const globalError  = globalHooks.error?.[op]  || [];

  // Compose pipeline
  let pipeline = async () => {
    for (const fn of globalBefore) await fn(ctx, args);
    for (const name of entityBefore) await (ctx as any)[name]?.(args);
    const result = await coreOp();
    for (const name of entityAfter) await (ctx as any)[name]?.(args);
    for (const fn of globalAfter) await fn(ctx, args);
    return result;
  };

  // Wrap with @Around hooks (entity then global)
  const allAround = [...globalAround, ...entityAround.map(name => async (e: any, next: () => Promise<T>) => (ctx as any)[name]?.call(ctx, args, next))];
  pipeline = allAround.reduceRight(
    (next, fn) => () => fn(ctx, next),
    pipeline
  );

  // Error handling
  const allError = [...entityError, ...globalError];
  if (allError.length) {
    const errorFns = allError.map(nameOrFn =>
      typeof nameOrFn === 'string'
        ? async (err: any) => (ctx as any)[nameOrFn]?.call(ctx, err, args)
        : async (err: any) => nameOrFn(ctx, err, args)
    );
    try {
      return await pipeline();
    } catch (err) {
      for (const fn of errorFns) {
        const res = await fn(err);
        if (res !== undefined) return res;
      }
      throw err;
    }
  } else {
    return pipeline();
  }
}
