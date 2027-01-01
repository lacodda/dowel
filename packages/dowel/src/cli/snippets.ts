/*
 * Editor snippets for the components a project has copied.
 *
 * Read from `props.json`, the same reading of the components' types the
 * documentation draws its tables from, so a snippet asks for what the
 * component requires - and offers a variant's choices as a list - in the
 * version the project installed. Only the components the project has: a
 * snippet for a component that is not there inserts an import error.
 *
 * VS Code's format: `.vscode/<name>.code-snippets`, a JSON object of snippets,
 * each with a `prefix` typed to call it, a `body` with tab stops (`$1`, a
 * choice as `${1|a,b|}`, `$0` where the cursor ends) and a `description`.
 */

/** A prop as `props.json` records it. */
export interface PropEntry {
  name: string
  type: string
  required?: boolean
  requiredWith?: string[]
  default?: string
  variant?: boolean
  inherited?: boolean
  description?: string
}

/** A component as `props.json` records it. */
export interface ComponentEntry {
  name: string
  description?: string
  is?: Record<string, unknown>
  props?: PropEntry[]
  inherits?: Record<string, unknown>[]
}

export type PropsCatalogue = Record<string, { dir: 'ui' | 'blocks'; components: ComponentEntry[] }>

export interface Snippet {
  prefix: string
  body: string[]
  description: string
  scope: string
}

/** `DatePicker` -> `date-picker`, the way the registry names its files. */
const kebab = (name: string) => name.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase()

/** The words that name a type or a value of one, not a string to choose. */
const NOT_CHOICES = new Set([
  'string',
  'number',
  'boolean',
  'bigint',
  'symbol',
  'object',
  'unknown',
  'any',
  'null',
  'undefined',
  'never',
  'void',
  'true',
  'false',
])

/** A union of string literals - `props.json` writes them bare, `sm | md` - as
 * the words to choose from; one literal is a choice of one. A type is not a
 * choice: a capital names one (`Date`), and so do the words above. A choice
 * list's items cannot hold `,`, `|` or `$` unescaped, which plain words never
 * do. */
function choices(type: string): string[] | null {
  const parts = type.split(' | ')
  return parts.every((part) => /^[a-z][\w-]*$/.test(part) && !NOT_CHOICES.has(part)) ? parts : null
}

/** The attribute for one prop, with the tab stop it is given. */
function attribute(prop: PropEntry, stop: number): string {
  const options = choices(prop.type)
  if (options) {
    // The default first, so taking the first choice changes nothing. The
    // source writes it quoted: `'md'`.
    const first = options.find((option) => prop.default === `'${option}'` || prop.default === `"${option}"`)
    const ordered = first ? [first, ...options.filter((option) => option !== first)] : options
    return `${prop.name}="\${${stop}|${ordered.join(',')}|}"`
  }
  if (prop.type === 'string') return `${prop.name}="\${${stop}}"`
  if (prop.type === 'boolean') return prop.name
  return `${prop.name}={\${${stop}}}`
}

/** Whether a component is written with children: one that declares them, or
 * takes the props of an element or a Base UI part, which have them. */
function takesChildren(component: ComponentEntry): boolean {
  if (component.is) return true
  if (component.props?.some((prop) => prop.name === 'children')) return true
  return (component.inherits?.length ?? 0) > 0
}

/** The snippet for one component. `about` is what the registry says of it, for
 * one whose source says nothing: its name is already the prefix. */
export function snippetFor(component: ComponentEntry, about?: string): Snippet {
  const props = (component.props ?? []).filter((prop) => prop.name !== 'children')
  // Required first: they are what the component cannot do without.
  const asked = [...props.filter((prop) => prop.required), ...props.filter((prop) => !prop.required && prop.variant)]
  const attributes = asked.map((prop, index) => attribute(prop, index + 1))
  const open = [component.name, ...attributes].join(' ')
  const body = takesChildren(component) ? [`<${open}>`, '\t$0', `</${component.name}>`] : [`<${open} />$0`]
  return {
    prefix: `dw-${kebab(component.name)}`,
    body,
    description: component.description ?? about ?? component.name,
    scope: 'typescriptreact,javascriptreact',
  }
}

/** The first sentence of an item's description: a list shows one line of it. */
const firstSentence = (text: string) => /.*?[.!?](?=\s)/s.exec(text)?.[0] ?? text

/** Snippets for every component of the items named, keyed by component. The
 * component an item is named for is described as the item is - `TabsList` is
 * not what the registry says of `tabs`. */
export function snippetsFor(
  catalogue: PropsCatalogue,
  items: readonly string[],
  descriptions: ReadonlyMap<string, string | undefined> = new Map(),
): Record<string, Snippet> {
  const snippets: Record<string, Snippet> = {}
  for (const item of [...new Set(items)].sort()) {
    for (const component of catalogue[item]?.components ?? []) {
      const about = kebab(component.name) === item ? descriptions.get(item) : undefined
      snippets[component.name] = snippetFor(component, about && firstSentence(about))
    }
  }
  return snippets
}

/** The file, with a word at the top saying where it came from. VS Code reads
 * snippet files as JSON with comments. */
export function snippetsFile(snippets: Record<string, Snippet>, version: string | undefined): string {
  return [
    `// Generated by \`dowel snippets\` from dowel-ui ${version ?? ''}`.trimEnd() + ', for the components this project has copied.',
    '// Run it again after adding a component or upgrading; edits here are overwritten.',
    JSON.stringify(snippets, null, 2),
    '',
  ].join('\n')
}
