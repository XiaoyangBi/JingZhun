/**
 * 公共：从模板里扫描 {{变量名}}，去重保序
 */
export function extractVariables(template: string): string[] {
  const seen = new Set<string>()
  const order: string[] = []
  const re = /{{\s*([^}\s]+?)\s*}}/g
  let m: RegExpExecArray | null
  while ((m = re.exec(template))) {
    const name = m[1]!
    if (!seen.has(name)) {
      seen.add(name)
      order.push(name)
    }
  }
  return order
}

export function renderTemplate(
  template: string,
  values: Record<string, string>,
): string {
  return template.replace(/{{\s*([^}\s]+?)\s*}}/g, (_, name) => {
    const v = values[name]
    return v && v.length > 0 ? v : `{{${name}}}`
  })
}
