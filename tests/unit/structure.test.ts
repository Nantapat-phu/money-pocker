import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { filesIn } from './texts'

test('WEB-06 the rules do not depend on the screen or the database', () => {
  const imports = filesIn('src/domain').flatMap((path) => [...readFileSync(path, 'utf8').matchAll(/from '([^']+)'/g)].map((m) => m[1]!))
  expect(imports.length).toBeGreaterThan(20)
  expect(imports.filter((name) => !/^\.\.?\//.test(name))).toEqual([])
  expect(imports.filter((name) => /\.\.\/(features|app|ui|lib|i18n)\//.test(name))).toEqual([])
})
