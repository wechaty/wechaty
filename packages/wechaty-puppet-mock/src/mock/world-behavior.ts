/**
 * World behaviors: functions that bring a `Mocker` to life.
 *
 * Why this module exists:
 * Defines the `WorldBehavior` and `WorldStop` contracts plus
 * `SimpleWorldBehavior`, a default behavior that scans, logs in a mock user,
 * creates three contacts and a room, and emits periodic messages until stopped.
 *
 * Architectural boundaries:
 * Part of `wechaty-puppet-mock`. Uses only WinterTC timers and `Mocker` APIs.
 */

import * as PUPPET from 'wechaty-puppet'
import { log } from '../config.ts'

import type { Mocker } from './mocker.ts'

/** Stops an active `WorldBehavior` and cleans up its timers/listeners. */
export type WorldStop = () => void

/** A behavior plugin attached to a `Mocker` via `mocker.use()` or `world.use()`. */
export type WorldBehavior = (mocker: Mocker) => WorldStop

/**
 * Default simulation behavior: emits a scan event, logs in a mock user,
 * seeds 3 contacts and a room, and periodically sends random messages.
 */
export const SimpleWorldBehavior = (): WorldBehavior => {
  log.verbose('SimpleWorldBehavior', '()')

  return function SimpleWorldBehaviorStart (mocker: Mocker): WorldStop {
    log.verbose('SimpleWorldBehavior', 'SimpleWorldBehaviorStart(%s)', mocker)

    const taskList: (() => void)[] = []
    const loop = () => taskList.forEach(task => task())

    mocker.scan('https://github.com/wechaty/wechaty-puppet-mock', PUPPET.types.ScanStatus.Waiting)

    const user = mocker.createContact()
    mocker.login(user)

    const contactList = mocker.createContacts(3)
    mocker.createRoom({
      memberIdList: [
        user.id,
        ...contactList.map(c => c.id),
      ],
    })

    taskList.push(() => {
      const contact = mocker.randomContact()
      if (contact) {
        contact.say().to()
      }
    })

    const timer = setInterval(loop, 5000)

    const SimpleWorldBehaviorStop: WorldStop = () => {
      log.verbose('SimpleWorldBehavior', 'SimpleWorldBehaviorStop()')
      clearInterval(timer)
    }

    return SimpleWorldBehaviorStop
  }
}
