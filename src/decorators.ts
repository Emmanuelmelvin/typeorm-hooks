import { registerHook } from './metadata';
import type { HookOperation } from './types';

function makeDecorator(timing: string, op: HookOperation) {
  return function(target: object, propertyKey: string) {
    registerHook(timing as any, op, target.constructor, propertyKey);
  };
}

export const BeforeInsert = makeDecorator('before', 'insert');
export const AfterInsert  = makeDecorator('after',  'insert');
export const BeforeSave   = makeDecorator('before', 'save');
export const AfterSave    = makeDecorator('after',  'save');
export const BeforeUpdate = makeDecorator('before', 'update');
export const AfterUpdate  = makeDecorator('after',  'update');
export const BeforeDelete = makeDecorator('before', 'delete');
export const AfterDelete  = makeDecorator('after',  'delete');
export const BeforeFind   = makeDecorator('before', 'find');
export const AfterLoad    = makeDecorator('after',  'load');

export function Around(op: HookOperation) {
  return function(target: object, propertyKey: string) {
    registerHook('around', op, target.constructor, propertyKey);
  };
}

export function OnError(op: HookOperation) {
  return function(target: object, propertyKey: string) {
    registerHook('error', op, target.constructor, propertyKey);
  };
}
