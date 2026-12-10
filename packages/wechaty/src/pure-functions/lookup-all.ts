/**
 * Bounded, drained lookups for `findAll()` and member hydration.
 *
 * Wechaty resolves lists of ids (search results, room members) into user
 * objects through the puppet. This module owns how many lookups run at once
 * and what happens when one fails: no lookup outlives the call, so a slow
 * lookup from a failed `findAll()` can never write into the pool after the
 * caller has retried (AGENTS.md: own async lifecycles).
 */

/**
 * Looks up every id, at most `concurrency` at a time.
 *
 * Resolves the results in id order, dropping `undefined` (an id that no longer
 * exists). On the first rejection it starts no further lookups, waits for the
 * ones already running, and then rejects with that first error.
 */
export async function lookupAll<T> (
  ids         : readonly string[],
  lookup      : (id: string) => Promise<undefined | T>,
  concurrency = 17,
): Promise<T[]> {
  const results: Array<undefined | T> = new Array(ids.length)
  let failure: undefined | { error: unknown }
  let next = 0

  // Workers never reject, so `Promise.all` resolves only after every started
  // lookup has settled.
  const worker = async (): Promise<void> => {
    while (!failure && next < ids.length) {
      const index = next++
      try {
        results[index] = await lookup(ids[index]!)
      } catch (error) {
        failure ??= { error }
      }
    }
  }
  await Promise.all(Array.from({ length: Math.min(concurrency, ids.length) }, worker))

  if (failure) {
    throw failure.error
  }
  return results.filter((result): result is T => result !== undefined)
}
