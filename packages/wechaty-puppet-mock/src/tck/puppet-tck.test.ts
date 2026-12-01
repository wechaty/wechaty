/**
 * Runs the Puppet TCK contract suites against `PuppetMock`.
 */

import * as PUPPET from 'wechaty-puppet'
import { runPuppetTCK } from 'wechaty-puppet/tck'

import { PuppetMock } from '../puppet-mock.ts'

runPuppetTCK({
  createPuppet: (options) => new PuppetMock(options),
  name: 'PuppetMock (minimal)',
})

runPuppetTCK({
  authenticated: {
    prepare: async (puppet) => {
      const mock = puppet as PuppetMock
      const botUser = mock.mocker.createContact({ name: 'TCK Bot' })
      mock.mocker.createContact({ name: 'TCK Friend' })
      mock.mocker.createRoom({
        memberIdList: [botUser.id],
        ownerId: botUser.id,
        topic: 'TCK Room',
      })
      mock.mocker.login(botUser)
      mock.dispatchEvent(new PUPPET.WechatyEvent('ready', { detail: { data: 'ready' } }))
    },
  },
  createHangingPuppet: (options) => {
    let resolveEntered!: () => void
    const entered = new Promise<void>((resolve) => {
      resolveEntered = resolve
    })
    class HangingPuppetMock extends PuppetMock {

      override async onStart (signal?: AbortSignal): Promise<void> {
        resolveEntered()
        await new Promise<void>((resolve) => {
          if (signal?.aborted) {
            resolve()
            return
          }
          signal?.addEventListener('abort', () => resolve(), { once: true })
        })
      }

    }
    return {
      entered,
      puppet: new HangingPuppetMock(options),
    }
  },
  createPuppet: (options) => new PuppetMock(options),
  name: 'PuppetMock',
})
