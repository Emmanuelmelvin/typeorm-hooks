# typeorm-hooks

Lightweight, zero-friction AOP (Aspect-Oriented Programming) hook library for TypeORM. It lets you declare lifecycle hooks on your entities using decorators, or register global hooks, and applies them automatically around TypeORM repository operations. Just wrap your repository with `withHooks()`—no changes to your TypeORM codebase.

## Installation

```sh
npm install typeorm-hooks reflect-metadata
```

## Setup

- In your `tsconfig.json`, enable:
  - `"experimentalDecorators": true`
  - `"emitDecoratorMetadata": true`
- Import `reflect-metadata` **once** at your app entry (before any entities):

```ts
import 'reflect-metadata';
```

## Entity-level hooks

Declare hooks directly on your entity classes:

```ts
import { Entity, PrimaryGeneratedColumn, Column } from 'typeorm';
import { BeforeSave, AfterLoad, OnError } from 'typeorm-hooks';

@Entity()
class User {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  name: string;

  @BeforeSave()
  logSave() {
    console.log('Saving user:', this.name);
  }

  @AfterLoad()
  loaded() {
    console.log('Loaded user:', this.name);
  }

  @OnError('save')
  handleSaveError(err: any) {
    console.error('Save failed:', err);
    // return a value to swallow/recover, or undefined to rethrow
  }
}
```

## Global hooks

Register hooks for all entities and operations:

```ts
import { withHooks, GlobalHooks } from 'typeorm-hooks';

const globalHooks: GlobalHooks = {
  before: {
    find: [async (entity, args) => {
      console.log('Global before find', args);
    }]
  }
};

const hookedRepo = withHooks(repo, globalHooks);
```

## Hook execution order

1. Global `before` hooks
2. Entity `before` hooks
3. Core TypeORM operation
4. Entity `after` hooks
5. Global `after` hooks
6. `@Around` hooks wrap the entire pipeline (outermost = first)
7. `@OnError` hooks catch errors (first non-undefined return wins)

## All available decorators

| Decorator         | Timing   | Operation |
|-------------------|----------|-----------|
| `@BeforeInsert()` | before   | insert    |
| `@AfterInsert()`  | after    | insert    |
| `@BeforeSave()`   | before   | save      |
| `@AfterSave()`    | after    | save      |
| `@BeforeUpdate()` | before   | update    |
| `@AfterUpdate()`  | after    | update    |
| `@BeforeDelete()` | before   | delete    |
| `@AfterDelete()`  | after    | delete    |
| `@BeforeFind()`   | before   | find      |
| `@AfterLoad()`    | after    | load      |
| `@Around(op)`     | around   | op        |
| `@OnError(op)`    | error    | op        |

## `withHooks` API

```
withHooks<T extends ObjectLiteral>(repo: Repository<T>, globalHooks?: GlobalHooks): Repository<T>
```
- **repo**: Your TypeORM repository
- **globalHooks**: Optional global hooks object
- **returns**: A proxy-wrapped repository with hooks enabled

## `GlobalHooks` type

```
export interface GlobalHooks {
  before?: Partial<Record<HookOperation, HookFn[]>>;
  after?:  Partial<Record<HookOperation, HookFn[]>>;
  around?: Partial<Record<HookOperation, HookFn[]>>;
  error?:  Partial<Record<HookOperation, HookFn[]>>;
}
```
- Each property is a map from operation name to an array of hook functions.
- All hooks receive `(entity, args)` except `around` (see below).

## Advanced: `@Around`

`@Around` hooks let you wrap the entire pipeline, middleware-style. Example: wrap a save in a transaction.

```ts
import { Around } from 'typeorm-hooks';

class User {
  @Around('save')
  async transactionalSave(_args: any, next: () => Promise<any>) {
    await startTransaction();
    try {
      const result = await next();
      await commitTransaction();
      return result;
    } catch (err) {
      await rollbackTransaction();
      throw err;
    }
  }
}
```

## Advanced: `@OnError`

`@OnError` hooks can:
- **Swallow**: Return a value to swallow the error
- **Recover**: Return a fallback value
- **Rethrow**: Return `undefined` to let the error propagate

```ts
class User {
  @OnError('save')
  handleSaveError(err: any) {
    if (err.code === 'E_DUPLICATE') return { id: 0, name: 'duplicate' };
    // return undefined to rethrow
  }
}
```

## Why not Prisma / why sidecar?

`typeorm-hooks` is designed as a non-intrusive sidecar: it doesn't replace or fork TypeORM, but wraps it. This keeps your codebase clean, lets you keep using TypeORM as-is, and adds hooks with minimal friction.
