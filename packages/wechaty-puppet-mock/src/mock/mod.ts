/**
 * The `mock` namespace: `Mocker`, `MockWorld`, `WorldBehavior`, and the
 * contact, room, and message mocks.
 */
import { Mocker } from './mocker.ts'
import {
  type EnvironmentMock,
  SimpleEnvironment,
}                     from './environment.ts'
import {
  SimpleWorldBehavior,
  type WorldBehavior,
  type WorldStop,
}                     from './world-behavior.ts'
import {
  createMockWorld,
  createTCKMockWorld,
  type DefaultMockWorld,
  type MockWorld,
  type MockWorldOptions,
  type TCKMockWorld,
}                     from './world.ts'
import {
  ContactMock,
  RoomMock,
  MessageMock,
}                     from './user/mod.ts'

export type {
  DefaultMockWorld,
  EnvironmentMock,
  MockWorld,
  MockWorldOptions,
  TCKMockWorld,
  WorldBehavior,
  WorldStop,
}
export {
  createMockWorld,
  createTCKMockWorld,
  Mocker,
  SimpleEnvironment,
  SimpleWorldBehavior,
  ContactMock,
  RoomMock,
  MessageMock,
}
