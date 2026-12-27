/** Validate the editable YAML in Node CI without loading Ajv in agent jobs. */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import Ajv from 'ajv'
import { load } from 'js-yaml'
import schema from '../../agents/registry.schema.json' with { type: 'json' }

const source = readFileSync(new URL('../../agents/registry.yml', import.meta.url), 'utf8')
const ajv = new Ajv({ strict: true, allErrors: true })
const validate = ajv.compile(schema)

test('the shipped registry matches the schema used by YAML editors', () => {
  assert.match(source, /^# yaml-language-server: \$schema=\.\/registry\.schema\.json$/m)
  assert.ok(validate(load(source)), ajv.errorsText(validate.errors, { separator: '\n' }))
})

test('reject malformed sections, active names, registrations and visuals', () => {
  const app = { name: 'Sample ⚡', role: 'Test', engine: 'codex', id: 1, bot_id: 2, client_id: 'test', archived: false }
  const engines = { codex: { emoji: '🌀', symbol: '❉', company: 'OpenAI', color: '#10A37F' } }
  const sample = { agents: { sample: app }, engines }
  assert.ok(validate(sample))
  assert.ok(validate({ ...sample, agents: { sample: { ...app, archived: true, name: 'Legacy' } } }))
  const registration = fields => ({ ...sample, agents: { sample: { ...app, ...fields } } })
  for (const invalid of [
    { ...sample, agents: [] }, { ...sample, engines: null }, { ...sample, typo: true },
    { ...sample, agents: { 'Bad slug': app } },
    registration({ archived: 'false' }), registration({ archived: null }), registration({ engine: 'unknown' }),
    ...['Example', 'Example⚡', 'Example ⚡ extra', 'Example  ⚡', ' ⚡', 'A\nB ⚡'].map(name => registration({ name })),
    registration({ role: 'A\rB' }), registration({ id: 1.5 }), registration({ bot_id: Number.MAX_SAFE_INTEGER + 1 }),
    registration({ bot_id: 0 }), registration({ client_id: ' ' }), registration({ role: undefined }),
    registration({ typo: true }),
    { ...sample, engines: { sample: { ...engines.codex, color: 'invalid' } } },
    ...['', 'missing', 'a@b', 'x@y.org\nTrailer: injected', 'x <a@b.org>', null].map(email => ({
      ...sample, engines: { sample: { ...engines.codex, email } },
    })),
    { ...sample, engines: { sample: { ...engines.codex, agent: 'Codex' } } },
    { ...sample, engines: { sample: { visual: 'codex' } } },
    { ...sample, engines: { sample: { alias: 'codex', email: 'a@b.org' } } },
    { ...sample, engines: { sample: { alias: 'codex', emoji: '🌀' } } },
  ]) assert.equal(validate(invalid), false, JSON.stringify(invalid))
})
