import type { Repository, ObjectLiteral } from 'typeorm';
import type { GlobalHooks, HookOperation } from './types';
import { runPipeline } from './interceptor';

const OP_MAP: Record<string, HookOperation> = {
  save:         'save',
  insert:       'insert',
  update:       'update',
  delete:       'delete',
  softDelete:   'delete',
  restore:      'update',
  find:         'find',
  findOne:      'find',
  findOneBy:    'find',
  findAndCount: 'find',
  findOneOrFail:'find',
};

export function withHooks<T extends ObjectLiteral>(
  repo: Repository<T>,
  globalHooks: GlobalHooks = {}
): Repository<T> {
  return new Proxy(repo, {
    get(target, prop, receiver) {
      if (!(typeof prop === 'string' && prop in OP_MAP)) {
        const value = Reflect.get(target, prop, receiver);
        return typeof value === 'function' ? value.bind(target) : value;
      }
      // Intercepted operation
      return async function(...args: any[]) {
        let entity: any = args[0];
        // For find* methods, entity is not an entity but query options
        if (['find', 'findOne', 'findOneBy', 'findAndCount', 'findOneOrFail'].includes(prop)) {
          entity = {};
        }
        const coreOp = () => (target as any)[prop](...args);
        return runPipeline(entity, OP_MAP[prop], coreOp, globalHooks, args);
      };
    }
  }) as Repository<T>;
}
