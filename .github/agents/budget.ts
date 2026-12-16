/**
 * Bound bot-initiated comment requests across Huan and Claude (#3393).
 * This accounts for already authorized requests, never establishes authority.
 * Human requests and automatic reviews do not use this ledger.
 */
type Request = {
  commentId: number
  // Verified human issue comment for this one round trip, never parsed from prose.
  originId: number
  originCreatedAt: number
  createdAt: number
  recipient: 'huan' | 'claude'
  attempt: string
}

type Entry = Pick<Request, 'commentId' | 'originId' | 'recipient'> & { at: number }
type Ledger = {
  read: () => Promise<{ revision: string, entries: Entry[] }>
  // Only the writer that atomically replaced this exact revision may return true.
  // A lost receipt must never be reconstructed as success from a later read.
  replace: (revision: string, entries: Entry[]) => Promise<boolean>
}

const hour = 3_600_000
const day = 24 * hour

function positive(value: number) {
  return Number.isSafeInteger(value) && value > 0
}

function validKey(value: Pick<Request, 'commentId' | 'originId' | 'recipient'>) {
  return positive(value?.commentId) && positive(value.originId) && value.originId !== value.commentId &&
    (value.recipient === 'huan' || value.recipient === 'claude')
}

/**
 * Reserve one admission against both rolling limits, or return false.
 * Use trusted UTC milliseconds and the original GitHub comment creation time.
 * The human request expires before either reservation can be pruned. Keep the exact window
 * boundary charged. Reject reruns, clock regression and ambiguous storage errors.
 * One turn per recipient per human request. The caller must first verify the
 * request, actor, direction and causal link. Admission is not proof of completion.
 * Contention denies this delivery without retrying a possibly successful write.
 */
export async function admit(
  ledger: Ledger,
  request: Request,
  now: number,
  limits: { hourly: number, daily: number },
): Promise<boolean> {
  if (!validKey(request) || request.attempt !== '1' || !positive(now) ||
      !positive(request.originCreatedAt) || request.originCreatedAt <= now - day ||
      !positive(request.createdAt) || request.createdAt < request.originCreatedAt || request.createdAt > now ||
      !positive(limits?.hourly) || !positive(limits.daily)) return false

  const { commentId, originId, recipient } = request
  try {
    const { revision, entries } = await ledger.read()
    if (typeof revision !== 'string' || !revision.trim() || !Array.isArray(entries)) return false

    const active: Entry[] = []
    let recent = 0
    for (const entry of entries) {
      if (!validKey(entry) || !positive(entry.at) || entry.at > now) return false
      // Different replies to one assignment must not wake its owner twice.
      if (entry.commentId === commentId || (entry.originId === originId && entry.recipient === recipient)) return false
      if (entry.at < now - day) continue
      if (entry.at >= now - hour) recent++
      active.push(entry)
    }
    if (recent >= limits.hourly || active.length >= limits.daily) return false
    active.push({ commentId, originId, recipient, at: now })
    return await ledger.replace(revision, active) === true
  } catch {
    // An unavailable read or unconfirmed reservation cannot start an agent.
    return false
  }
}
