import type { Err, Result } from './result'
import { ResultAsync } from './result-async'
import type { InferErrTypes, InferOkTypes } from './_internals/utils'

/**
 * Evaluates the given generator to a Result returned or an Err yielded from it,
 * whichever comes first.
 *
 * This function is intended to emulate Rust's ? operator.
 * See `/tests/safe-try.test.ts` for examples.
 *
 * @param body - What is evaluated. In body, `yield* result` works as
 * Rust's `result?` expression.
 * @returns The first yielded Err, even if cleanup returns a different Result,
 * or the generator's return value if it completes without yielding.
 */
export function safeTry<T, E>(body: () => Generator<Err<never, E>, Result<T, E>>): Result<T, E>
export function safeTry<
  YieldErr extends Err<never, unknown>,
  GeneratorReturnResult extends Result<unknown, unknown>
>(
  body: () => Generator<YieldErr, GeneratorReturnResult>,
): Result<
  InferOkTypes<GeneratorReturnResult>,
  InferErrTypes<YieldErr> | InferErrTypes<GeneratorReturnResult>
>

/**
 * Evaluates the given generator to a Result returned or an Err yielded from it,
 * whichever comes first.
 *
 * This function is intended to emulate Rust's ? operator.
 * See `/tests/safe-try.test.ts` for examples.
 *
 * @param body - What is evaluated. In body, `yield* result` and
 * `yield* resultAsync` work as Rust's `result?` expression.
 * @returns The first yielded Err after cleanup completes, or the generator's
 * return value if it completes without yielding.
 */
export function safeTry<T, E>(
  body: () => AsyncGenerator<Err<never, E>, Result<T, E>>,
): ResultAsync<T, E>
export function safeTry<
  YieldErr extends Err<never, unknown>,
  GeneratorReturnResult extends Result<unknown, unknown>
>(
  body: () => AsyncGenerator<YieldErr, GeneratorReturnResult>,
): ResultAsync<
  InferOkTypes<GeneratorReturnResult>,
  InferErrTypes<YieldErr> | InferErrTypes<GeneratorReturnResult>
>
export function safeTry<T, E>(
  body:
    | (() => Generator<Err<never, E>, Result<T, E>>)
    | (() => AsyncGenerator<Err<never, E>, Result<T, E>>),
): Result<T, E> | ResultAsync<T, E> {
  const gen = body()
  const first = gen.next()
  if (first instanceof Promise) {
    const asyncGen = gen as AsyncGenerator<Err<never, E>, Result<T, E>>
    return new ResultAsync(
      first.then((step) => (step.done ? step.value : closeAsync(asyncGen, step.value))),
    )
  }
  const syncGen = gen as Generator<Err<never, E>, Result<T, E>>
  let current = first
  while (!current.done) {
    current = syncGen.return(first.value)
  }
  return first.value
}

async function closeAsync<T, E>(
  gen: AsyncGenerator<Err<never, E>, Result<T, E>>,
  failure: Err<never, E>,
): Promise<Result<T, E>> {
  let current = await gen.return(failure)
  while (!current.done) {
    current = await gen.return(failure)
  }
  return failure
}
