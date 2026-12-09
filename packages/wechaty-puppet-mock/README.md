# PUPPET-MOCK

[![NPM Version](https://badge.fury.io/js/wechaty-puppet-mock.svg)](https://badge.fury.io/js/wechaty-puppet-mock)
[![npm (tag)](https://img.shields.io/npm/v/wechaty-puppet-mock/next.svg)](https://www.npmjs.com/package/wechaty-puppet-mock?activeTab=versions)
[![Tests](https://github.com/wechaty/wechaty/actions/workflows/tests.yaml/badge.svg)](https://github.com/wechaty/wechaty/actions/workflows/tests.yaml)
[![ES Modules](https://img.shields.io/badge/ES-Modules-brightgreen)](https://github.com/Chatie/tsconfig/issues/16)

![chatie puppet](https://wechaty.github.io/wechaty-puppet-mock/images/mock.png)

> Picture Credit: <https://softwareautotools.com/2017/03/01/mocking-explained-in-python/>

[![Powered by Wechaty](https://img.shields.io/badge/Powered%20By-Wechaty-brightgreen.svg)](https://github.com/wechaty/wechaty)
[![TypeScript](https://img.shields.io/badge/%3C%2F%3E-TypeScript-blue.svg)](https://www.typescriptlang.org/)

Puppet Mocker & Starter Template for Wechaty, it is very useful when you:

1. Want to test the Wechaty framework with a mock puppet, or
1. You want to write your own Puppet implenmentation.

Then `PuppetMock` will helps you a lot.

This package lives in the [Wechaty monorepo](https://github.com/wechaty/wechaty) at
`packages/wechaty-puppet-mock`, where it moved from `wechaty/puppet-mock` in 2.0.

## Requirements

* Node.js 26 or newer. The package is ESM only.
* `wechaty-puppet` 2.0 as a peer dependency.

## USAGE

### Puppet Mock

```ts
import { Wechaty }   from 'wechaty'
import { PuppetMock } from 'wechaty-puppet-mock'

const puppet  = new PuppetMock()
const wechaty = new Wechaty({ puppet })

wechaty.start()
```

### Mocker & Environment

```ts
import {
  PuppetMock,
  mock,
}                     from 'wechaty-puppet-mock'

const mocker = new mock.Mocker()
mocker.use(mock.SimpleWorldBehavior())

const puppet = new PuppetMock({ mocker })
const wechaty = new Wechaty({ puppet })

wechaty.start()

// The Mocker will start performing SimpleWorldBehavior...
```

See: [SimpleWorldBehavior](src/mock/world-behavior.ts)

## API Reference

### Mocker

```ts
import { Wechaty }  from 'wechaty'
import { PuppetMock, mock }   from 'wechaty-puppet-mock'

const mocker = new mock.Mocker()
const puppet = new PuppetMock({ mocker })
const bot = new Wechaty({ puppet })

await bot.start()

mocker.scan('https://github.com/wechaty', 1)

const user = mocker.createContact()
mocker.login(user)

const contact = mocker.createContact()
const room = mocker.createRoom()

user.say('Hello').to(contact)
contact.say('World').to(user)
```

## HELPER UTILITIES

### Lifecycle (`scopelet`)

Mock puppets inherit ScopeLet lifecycle management (`start()`, `stop()`, `restart()`, `state`, `whenState()`) from `wechaty-puppet`.

### Watchdog

```ts
```

### MemoryCard

```ts
await memory.set('config', { id: 1, key: 'xxx' })
const config = await memory.get('config')
console.log(config)
// Output: { id: 1, key: 'xxx' }
```

## HISTORY

### v2.0 (unreleased)

1. Moved into the Wechaty monorepo ([wechaty/wechaty#3054](https://github.com/wechaty/wechaty/issues/3054))
1. ESM only, Node.js 26, built on `wechaty-puppet` 2.0; implements `friendshipSearchHandle()`
1. `@faker-js/faker` replaces the abandoned `faker` 5.5.3, and IDs come from `crypto.randomUUID()`
   instead of `cuid`
1. No dependency on `wechaty` any more; tests use `node:test` under Node.js and Deno
1. Rejects with GErrors carrying the same codes as a real puppet: `NotFound` for unknown ids,
   `FailedPrecondition` when not logged in, `InvalidArgument` for bad paging input,
   `AlreadyExists` for a duplicate mock id. Depends on `gerror` (same range as `wechaty-puppet`)

### master v1.18 (Mar 14, 2022)

Upgrade to Wechaty Puppet v1.18

### v1.0 (Oct 29, 2021)

Release v1.0 of Puppet Mock

1. v0.31: Support ES Modules

### v0.25 (July 13, 2020)

1. Rename `MockXXX` to `XXXMock` for keep the consistent naming style with `PuppetMock`.
1. Export `mock` namespace and move all related modules under it.

### v0.22 (June 4, 2020)

`Mocker` Released. `Mocker` is a manager for controlling the behavior of the Puppet activities.

1. Add `MockContact`, `MockRoom`, and `MockMessage` for `Mockers`
1. Add `MockEnvironment` for mocking the server behaviors.
1. Support `Wechaty#Contact.find()` from the `mocker.createContacts()`
1. Support `Wechaty#Room.find()` from the `mocker.createRooms()`
1. Support `message` event for `talker`, `listener`, and `room` of `MockMessage`

### v0.0.1 (Jun 27, 2018)

Initial version.

`PuppetMock` is a skelton Puppet without do anything, it will make testing easy when developing Wechaty

## AUTHOR

[Huan Li](https://github.com/huan) <huan@chatie.io>

[![Profile of Huan Li on Stack Exchange](https://stackexchange.com/users/flair/265499.png)](https://stackexchange.com/users/265499)

## COPYRIGHT & LICENSE

* Code & Docs © 2018 Huan Li <huan@chatie.io>
* Code released under the Apache-2.0 License
* Docs released under Creative Commons
