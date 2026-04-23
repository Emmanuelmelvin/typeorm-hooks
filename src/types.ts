export type HookTiming    = 'before' | 'after' | 'around' | 'error';
export type HookOperation = 'save' | 'insert' | 'update' | 'delete' | 'find' | 'load';

export type HookFn = (entity: any, args?: any) => Promise<any> | any;

export interface GlobalHooks {
  before?: Partial<Record<HookOperation, HookFn[]>>;
  after?:  Partial<Record<HookOperation, HookFn[]>>;
  around?: Partial<Record<HookOperation, HookFn[]>>;
  error?:  Partial<Record<HookOperation, HookFn[]>>;
}
