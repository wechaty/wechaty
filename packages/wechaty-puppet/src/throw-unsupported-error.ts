/**
 * `throwUnsupportedError()`: the default body of puppet methods a provider has
 * not implemented, and of methods a transport cannot carry.
 *
 * It throws a GError with `Code.Unimplemented`, which callers and the TCKs
 * check to tell "not supported here" from a failure, and which keeps its code
 * across the puppet-service wire. The message keeps the historical
 * `Wechaty Puppet Unsupported API Error.` marker for consumers that still
 * match on text.
 */
import { Code, GError } from 'gerror'

/**
 * Throws an `Unimplemented` GError. `detail` names what is unsupported, for
 * example `'tap() is not supported by this puppet'`.
 */
export function throwUnsupportedError (detail?: string): never {
  throw new GError([
    'Wechaty Puppet Unsupported API Error.',
    detail,
    'Learn More At https://github.com/wechaty/wechaty-puppet/wiki/Compatibility',
  ].filter(Boolean).join(' '), { code: Code.Unimplemented })
}
