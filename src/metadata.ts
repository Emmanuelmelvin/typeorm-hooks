import 'reflect-metadata';
import type { HookTiming, HookOperation } from './types';

const getKey = (timing: HookTiming, op: HookOperation) => `hooks:${timing}:${op}`;

export function registerHook(
  timing: HookTiming,
  op: HookOperation,
  target: Function,
  methodName: string
) {
  const key = getKey(timing, op);
  const existing = Reflect.getOwnMetadata(key, target) as string[] | undefined;
  const updated = existing ? [...existing, methodName] : [methodName];
  Reflect.defineMetadata(key, updated, target);
}

export function getEntityHooks(
  timing: HookTiming,
  op: HookOperation,
  target: Function
): string[] {
  const key = getKey(timing, op);
  return Reflect.getOwnMetadata(key, target) || [];
}
