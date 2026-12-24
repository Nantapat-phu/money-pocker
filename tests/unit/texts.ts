import { readdirSync, readFileSync } from 'node:fs'
import ts from 'typescript'

export const filesIn = (folder: string) =>
  readdirSync(folder, { recursive: true, withFileTypes: true })
    .filter((file) => file.isFile() && /\.tsx?$/.test(file.name))
    .map((file) => `${file.parentPath}/${file.name}`)

/** Every English sentence the code marks for translation, with `t('…')` or `msg('…')`. */
export function sourceTexts() {
  const texts = new Set<string>()
  for (const path of filesIn('src')) {
    const file = ts.createSourceFile(path, readFileSync(path, 'utf8'), ts.ScriptTarget.Latest, true, path.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS)
    const add = (node: ts.Node) => {
      if (ts.isStringLiteralLike(node)) texts.add(node.text)
      else if (ts.isConditionalExpression(node)) [node.whenTrue, node.whenFalse].forEach(add)
    }
    const visit = (node: ts.Node) => {
      if (ts.isCallExpression(node) && ['t', 'msg'].includes(node.expression.getText()) && node.arguments[0]) add(node.arguments[0])
      ts.forEachChild(node, visit)
    }
    visit(file)
  }
  return texts
}
