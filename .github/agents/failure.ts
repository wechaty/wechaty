/** Formats credential-safe infrastructure failure notices for engineering agents.
 * Shared by runtime adapters; owns message construction, not authentication or publication. */
export function failureNotice(identity: 'Claude' | 'Silicon', execution: string): string {
  const url = new URL(execution)
  if (url.origin !== 'https://github.com' || !/^\/[\w.-]+\/[\w.-]+\/actions\/runs\/\d+\/attempts\/\d+$/.test(url.pathname) || url.search || url.hash || url.username || url.password) {
    throw new Error('Invalid execution link')
  }
  const name = identity === 'Claude' ? 'Claude' : 'Huanˢⁱ ⚡'
  return `**${name} — Execution failed ⚠️**\n\nExecution terminated unsuccessfully. Task completion is not confirmed. No automatic retry was attempted.\n\n[Execution logs](${url.href})\n\n— ${name}`
}
