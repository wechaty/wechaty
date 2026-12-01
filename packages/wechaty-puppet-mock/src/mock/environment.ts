/**
 * Deprecated compatibility aliases for `./world-behavior.ts`.
 *
 * @deprecated Import `WorldBehavior` and `SimpleWorldBehavior` from
 * `wechaty-puppet-mock` (`mock` namespace) or `./world-behavior.ts` instead.
 */

import {
  SimpleWorldBehavior,
  type WorldBehavior,
} from './world-behavior.ts'

/** @deprecated Use `WorldBehavior` instead. */
export type EnvironmentMock = WorldBehavior

/** @deprecated Use `SimpleWorldBehavior` instead. */
export const SimpleEnvironment: () => EnvironmentMock = SimpleWorldBehavior
