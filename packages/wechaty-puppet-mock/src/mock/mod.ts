/**
 * The `mock` namespace: `Mocker`, `MockWorld`, `WorldBehavior`, and the
 * contact, room, and message mocks.
 */
import { Mocker } from './mocker.ts'
import {
  SimpleWorldBehavior,
  type WorldBehavior,
  type WorldStop,
}                     from './world-behavior.ts'
import {
  createMockWorld,
  type MockWorld,
  type MockWorldOptions,
}                     from './world.ts'
import {
  ContactMock,
  RoomMock,
  MessageMock,
}                     from './user/mod.ts'

export type {
  MockWorld,
  MockWorldOptions,
  WorldBehavior,
  WorldStop,
}
export {
  createMockWorld,
  Mocker,
  SimpleWorldBehavior,
  ContactMock,
  RoomMock,
  MessageMock,
}
