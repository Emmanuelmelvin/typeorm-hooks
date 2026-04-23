import { describe, it, expect, vi } from 'vitest';
import * as metadata from '../src/metadata';
import * as decorators from '../src/decorators';

describe('decorators', () => {
  it('Each decorator calls registerHook with correct timing and operation', () => {
    const spy = vi.spyOn(metadata, 'registerHook');
    class Foo {
      @decorators.BeforeSave()
      save() {}
      @decorators.AfterLoad()
      load() {}
    }
    expect(spy).toHaveBeenCalledWith('before', 'save', Foo, 'save');
    expect(spy).toHaveBeenCalledWith('after', 'load', Foo, 'load');
    spy.mockRestore();
  });

  it('@Around("save") registers with timing around and op save', () => {
    const spy = vi.spyOn(metadata, 'registerHook');
    class Foo {
      @decorators.Around('save')
      aroundSave() {}
    }
    expect(spy).toHaveBeenCalledWith('around', 'save', Foo, 'aroundSave');
    spy.mockRestore();
  });

  it('@OnError("find") registers with timing error and op find', () => {
    const spy = vi.spyOn(metadata, 'registerHook');
    class Foo {
      @decorators.OnError('find')
      onErrorFind() {}
    }
    expect(spy).toHaveBeenCalledWith('error', 'find', Foo, 'onErrorFind');
    spy.mockRestore();
  });

  it('Decorators are composable — multiple decorators on the same method all register', () => {
    const spy = vi.spyOn(metadata, 'registerHook');
    class Foo {
      @decorators.BeforeSave()
      @decorators.AfterSave()
      both() {}
    }
    expect(spy).toHaveBeenCalledWith('before', 'save', Foo, 'both');
    expect(spy).toHaveBeenCalledWith('after', 'save', Foo, 'both');
    spy.mockRestore();
  });
});
