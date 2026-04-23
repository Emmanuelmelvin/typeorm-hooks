export { withHooks } from './src/proxy';
export type { GlobalHooks, HookFn, HookTiming, HookOperation } from './src/types';
export {
  BeforeInsert, AfterInsert,
  BeforeSave,   AfterSave,
  BeforeUpdate, AfterUpdate,
  BeforeDelete, AfterDelete,
  BeforeFind,   AfterLoad,
  Around,
  OnError,
} from './src/decorators';
