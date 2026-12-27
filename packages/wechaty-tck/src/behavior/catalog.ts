/** Independent expected cases for RFC 3344, keyed by the operator's exact skip ID. */
export type Catalog = Record<string, readonly [level: 0 | 1 | 2 | 3 | 4 | 5, title: string]>
export const catalog: Catalog = {
  'MSG-TEXT-01': [1, 'Direct text delivery'],
  'MSG-REPLY-01': [1, 'Reply correlation'],
  'ROOM-INV-01': [3, 'Invitation delivered'],
  'ROOM-JOIN-01': [3, 'Participant joined'],
  'ROOM-MEMBER-01': [2, 'Membership updated'],
  'ROOM-JOIN-EVENT-01': [3, 'Room join event'],
  'FRIEND-DELIVERY-04': [3, 'Request reached decliner'],
  'FRIEND-04': [3, 'No false confirmation'],
  'FRIEND-STATE-04': [3, 'No unexpected friendship'],
}
