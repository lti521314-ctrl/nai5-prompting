#!/usr/bin/env node
import assert from 'node:assert/strict'
import { existsSync, readFileSync, statSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const bridgeDir = join(root, 'skills', 'wof-studio-bridge')
const referenceDir = join(bridgeDir, 'references')
const read = path => readFileSync(path, 'utf8')

const references = [
  'draft-review.md',
  'field-and-versioning.md',
  'recipes.md',
  'tool-surface.md',
  'v5-and-parameters.md',
  'wof-completion.md',
]

/**
 * Raw tools exposed by WOF 3.2.0 external-mcp.mjs with the DSH invocation
 * (`--client DSH`, no project scope), plus the DSH on-demand loader meta-tool.
 * `generation_run` is deliberately absent: the external bridge removes it.
 */
const wofTools = [
  'ask_user',
  'block_library',
  'block_manage',
  'block_organize',
  'block_query',
  'gallery_collections',
  'gallery_files',
  'gallery_manage',
  'gallery_query',
  'generation_cancel',
  'generation_prepare',
  'image_cloud',
  'image_generate',
  'image_local',
  'image_read',
  'online_gallery',
  'prompt_set',
  'prompt_update',
  'reference_library',
  'reference_manage',
  'settings_read',
  'settings_update',
  'snapshot',
  'studio_context',
  'studio_search',
  'studio_session',
  'studio_skills',
  'tag_query',
  'tag_related',
  'wiki_query',
]
const allowedMcpTools = new Set([...wofTools, 'load_tools'])

const pkg = JSON.parse(read(join(root, 'package.json')))
assert.equal(pkg.name, '@lti521314-ctrl/dsh-nai5-prompt-mode')
assert.equal(pkg.version, '1.3.0')
assert.equal(pkg.engines?.dsh, '>=0.3.0-rc.4 <0.4.0-0 || ^0.4.0-rc.1')
assert.ok(pkg.files.includes('skills'))
assert.ok(pkg.files.includes('cordis.patch.yml'))
assert.equal(pkg.scripts?.test, 'node scripts/check-wof-bridge.mjs')

const skillPath = join(bridgeDir, 'SKILL.md')
const skill = read(skillPath)
const frontmatter = /^---\n([\s\S]*?)\n---\n/.exec(skill)?.[1] ?? ''
assert.match(frontmatter, /^name: wof-studio-bridge$/m)
assert.match(frontmatter, /^description: .*W\.O\.F NAI Studio/m)
assert.match(skill, /mcp__wof__studio_skills/)
assert.match(skill, /builtin\/nai-prompt/)
assert.match(skill, /wof-completion\.md/)
assert.match(skill, /mcp__wof__tag_query/)
assert.match(skill, /mcp__wof__tag_related/)
assert.match(skill, /mcp__wof__generation_prepare/)
assert.match(skill, /include:\["draft"\]/)
assert.match(skill, /expected_draft_version/)
assert.match(skill, /generation_run/)

const docPaths = [skillPath, ...references.map(name => join(referenceDir, name))]
const docs = docPaths.map(path => ({ path, rel: path.slice(root.length + 1), text: read(path) }))
for (const reference of references) {
  assert.ok(skill.includes(`references/${reference}`), `SKILL.md must link references/${reference}`)
  const path = join(referenceDir, reference)
  assert.equal(statSync(path).isFile(), true)
  assert.ok(statSync(path).size > 400, `${reference} is unexpectedly small`)
}

const toolSurface = read(join(referenceDir, 'tool-surface.md'))
for (const tool of wofTools) {
  assert.ok(toolSurface.includes(`\`${tool}\``), `tool-surface.md must document ${tool}`)
}
assert.ok(toolSurface.includes('generation_run'), 'tool-surface.md must state that generation_run is absent')
for (const required of ['section_add', 'section_update', 'section_remove', 'images_per_request', 'n_samples', '3,145,728', 'tag_query', 'tag_related']) {
  assert.ok(toolSurface.includes(required), `tool-surface.md must document ${required}`)
}
const completion = read(join(referenceDir, 'wof-completion.md'))
for (const required of ['mcp__wof__tag_query', 'mcp__wof__tag_related', 'mcp__wof__wiki_query', 'network_requests', '不是概率', 'NAI5']) {
  assert.ok(completion.includes(required), `wof-completion.md must document ${required}`)
}
const v5 = read(join(referenceDir, 'v5-and-parameters.md'))
for (const required of ['3,145,728', '64', 'n_samples=1', 'images_per_request', 'NAI5']) {
  assert.ok(v5.includes(required), `v5-and-parameters.md must document ${required}`)
}

const seenMcpTools = new Set()
for (const { path, rel, text } of docs) {
  for (const match of text.matchAll(/mcp__wof__([a-z0-9_]+)/g)) {
    const tool = match[1]
    seenMcpTools.add(tool)
    assert.ok(allowedMcpTools.has(tool), `${rel}: unknown or disallowed WOF tool mcp__wof__${tool}`)
  }
  assert.ok(!text.includes('mcp__wof__generation_run'), `${rel}: must not reference a forbidden generation tool`)
  assert.ok(!/"action"\s*:\s*"run"/.test(text), `${rel}: must not suggest a run action`)
  assert.ok(!/\baction\s*=\s*["']run["']/.test(text), `${rel}: must not suggest a run action`)

  for (const match of text.matchAll(/\]\(([^)\s]+)\)/g)) {
    const rawTarget = match[1]
    const target = rawTarget.split('#')[0]
    if (!target.endsWith('.md') || /^[a-z]+:/i.test(target)) continue
    const resolved = resolve(dirname(path), target)
    assert.ok(existsSync(resolved), `${rel}: broken markdown link ${rawTarget}`)
  }
}

const cordis = read(join(root, 'cordis.patch.yml'))
assert.match(cordis, /name: '@deepseek-ai\/dsh-mcp-client'/)
assert.match(cordis, /toolLoading: on-demand/)
assert.match(cordis, /wof-studio-bridge/)
assert.match(cordis, /studio_context/)
assert.match(cordis, /generation_prepare/)
assert.match(cordis, /block_overwrite_risk/)
assert.match(cordis, /tag_query/)
assert.match(cordis, /tag_related/)
assert.match(cordis, /images_per_request/)
assert.match(cordis, /3,145,728/)
assert.ok(!cordis.includes('mcp__wof__generation_run'))
const personaStart = cordis.indexOf('prefix: |')
const personaEnd = cordis.indexOf('- id: skill-filesystem', personaStart)
assert.ok(personaStart >= 0 && personaEnd > personaStart)
const persona = cordis.slice(personaStart, personaEnd)
assert.ok(!persona.includes('{{'), 'persona must not contain unescaped prompt interpolation braces')
assert.match(persona, /只交付提示词时不开启草稿会话、不写草稿/)
assert.match(persona, /tag_query/)
assert.match(persona, /images_per_request/)
assert.match(persona, /不能说已经生成或提交/)

const readme = read(join(root, 'README.md'))
for (const reference of references) assert.ok(readme.includes(`references/${reference}`), `README.md must link references/${reference}`)
assert.match(readme, /1\.3\.0/)

console.log(
  `wof-bridge checks passed: ${references.length} reference documents, `
  + `${seenMcpTools.size} referenced MCP tools, ${wofTools.length} WOF raw tools in the allowlist.`,
)
