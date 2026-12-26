/**
 * Public `wechaty-puppet/types` entry point: the `const` type maps (`Message`,
 * `Contact`, `Dirty`, …) and event-name types. Use `helpers.typeName()` for a
 * value's name.
 */
import {
  type FriendshipAddOptions,
  type PuppetEventName,
  type ChatEventName,
  ContactGender,
  ContactType,
  DirtyType,
  FriendshipSceneType,
  FriendshipType,
  ImageType,
  MessageType,
  PostType,
  TapType,
  sayableTypes,

  CHAT_EVENT_DICT,
  PUPPET_EVENT_DICT,

  ScanStatus,
  YOU,
}                       from '../schemas/mod.ts'

export {
  type PuppetEventName,
  type ChatEventName,
  ContactGender,
  ContactType         as Contact,
  FriendshipSceneType as FriendshipScene,
  FriendshipType      as Friendship,
  ImageType           as Image,
  MessageType         as Message,
  PostType            as Post,
  TapType             as Tap,
  sayableTypes        as Sayable,
  DirtyType           as Dirty,
}

export {
  ScanStatus,
  type FriendshipAddOptions,
  YOU,
  CHAT_EVENT_DICT,
  PUPPET_EVENT_DICT,
}

/**
 * Optional Puppet domains (RFC #3344 I3). Everything else is mandatory
 * core. These flags describe behavior, never authorization to use it.
 */
export const optionalCapabilities = Object.freeze([
  'room', 'roomInvitation', 'friendship', 'tag', 'post', 'tap', 'media',
] as const)

/** A domain a provider may explicitly exclude from conformance. */
export type OptionalCapability = typeof optionalCapabilities[number]
