/** Formats credential-safe infrastructure failure notices for engineering agents.
 * Shared by runtime adapters; owns message construction, not authentication or publication. */

/**
 * Formats GitHub Markdown for a trusted configured agent display name and failed stage.
 * Requires a canonical HTTPS GitHub Actions run-attempt URL without credentials, query or fragment.
 * @throws Error('Invalid execution link') for any invalid or noncanonical execution URL.
 * @throws Error('Invalid agent identity') for an unsafe display name.
 * @throws Error('Invalid failure stage') for an unsupported stage.
 * @throws Error('Invalid failure publisher') for an unsupported publisher.
 */
export function failureNotice(identity: string, stage: 'setup' | 'execution' | 'persistence', execution: string, publisher: 'agent' | 'workflow' = 'agent'): string {
  if (!URL.canParse(execution)) throw new Error('Invalid execution link')
  const url = new URL(execution)
  if (url.origin !== 'https://github.com' || !/^\/[\w.-]+\/[\w.-]+\/actions\/runs\/\d+\/attempts\/\d+$/.test(url.pathname) || execution !== url.origin + url.pathname) {
    throw new Error('Invalid execution link')
  }
  if (!/^[\p{L}\p{N} ⚡🧠_-]{1,80}$/u.test(identity)) throw new Error('Invalid agent identity')
  if (stage !== 'setup' && stage !== 'execution' && stage !== 'persistence') throw new Error('Invalid failure stage')
  if (publisher !== 'agent' && publisher !== 'workflow') throw new Error('Invalid failure publisher')
  return `**${identity} — Execution failed ⚠️**\n\nStatus: Incomplete (task completion is not confirmed).\n\nFailure stage: ${stage}. No automatic retry was attempted.\n\n[Execution logs](${url.href})\n\n— ${publisher === 'workflow' ? 'GitHub Actions (infrastructure notification for ' + identity + ')' : identity}`
}

/** Reports an expected workflow-policy restriction, without claiming an observed model failure.
 * @throws Error('Invalid execution link') for invalid or noncanonical execution URLs. */
export function workflowRestrictionNotice(execution: string): string {
  const link = failureNotice('Claude', 'execution', execution, 'workflow')
  return '**Claude — Review not confirmed ⏭️**\n\nThe PR workflow differs from the default-branch workflow. Anthropic requires identical workflow definitions; Claude may have skipped execution under this policy. Review completion is not confirmed. No automatic retry was attempted.\n\n' + link.slice(link.indexOf('[Execution logs]'))
}
