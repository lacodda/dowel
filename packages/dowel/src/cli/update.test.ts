import { describe, expect, it } from 'vitest'
import { textId, type Release, type ReleaseHistory } from './standing.js'
import { enough, packageName, planUpdate, whatChanged } from './update.js'

const release = (version: string, text: string, commit = `${version}-${text}`, type = 'feat'): Release => ({
  version,
  changes: [{ type, breaking: false, summary: `made ${text}`, commit, text: textId(text).slice(0, 12) }],
})
const item = (name: string, content: string, rest: object = {}) => ({
  name,
  type: 'registry:ui',
  files: [{ path: `ui/${name}.tsx`, content }],
  ...rest,
})
const copy = (name: string, source: string, directory = 'src/ui') => ({ name, path: `${directory}/${name}.tsx`, source })

describe('what an update would write', () => {
  const catalogue = {
    items: [
      item('button', 'button 2', { dependencies: ['dowel-ui@^1.7.0', 'class-variance-authority'] }),
      item('dialog', 'dialog 2', {
        dependencies: ['@base-ui/react@^1.10.0'],
        registryDependencies: ['https://lacodda.github.io/dowel/r/layer.json', 'https://lacodda.github.io/dowel/r/button.json'],
      }),
      item('layer', 'layer 1', { registryDependencies: ['https://lacodda.github.io/dowel/r/scrim.json'] }),
      item('scrim', 'scrim 1', { dependencies: ['motion'] }),
      item('menu', 'menu 2', { registryDependencies: ['https://lacodda.github.io/dowel/r/popover.json'] }),
      item('popover', 'popover 1'),
    ],
  }
  const history: ReleaseHistory = {
    button: [release('1.6.0', 'button 2'), release('1.0.0', 'button 1')],
    dialog: [release('1.7.0', 'dialog 2'), release('1.2.0', 'dialog 1')],
    menu: [release('1.7.0', 'menu 2'), release('1.2.0', 'menu 1')],
  }
  const packages = new Map<string, string | undefined>([['@base-ui/react', '1.10.2'], ['class-variance-authority', '0.7.1']])

  it('replaces what nobody changed and leaves what somebody did', () => {
    const copies = [copy('button', 'button 1'), copy('menu', 'menu 1, ours'), copy('popover', 'popover 1')]
    const plan = planUpdate({ catalogue, history, copies, packages })
    expect(plan.behind).toEqual([
      { name: 'button', path: 'src/ui/button.tsx', since: '1.0.0', missed: [history.button![0]], text: 'button 2' },
    ])
    expect(plan.edited).toEqual([{ name: 'menu', path: 'src/ui/menu.tsx', added: 1, removed: 1 }])
    expect(plan.current).toEqual(['popover'])
  })

  it('brings what the new texts import, and what that imports', () => {
    const plan = planUpdate({ catalogue, history, copies: [copy('dialog', 'dialog 1'), copy('button', 'button 2')], packages })
    expect(plan.added).toEqual([
      { name: 'layer', path: 'src/ui/layer.tsx', neededBy: ['dialog'], text: 'layer 1' },
      { name: 'scrim', path: 'src/ui/scrim.tsx', neededBy: ['layer'], text: 'scrim 1' },
    ])
    expect(plan.packages).toEqual(['motion'])
  })

  it('does not ask an edited copy what it imports', () => {
    // It may have dropped the import: what it stands on is the product's.
    const plan = planUpdate({ catalogue, history, copies: [copy('menu', 'menu, ours')], packages })
    expect(plan.added).toEqual([])
  })

  it('puts a new file where most of the copies are', () => {
    const copies = [copy('button', 'button 2', 'old'), copy('popover', 'popover 1', 'web/ui'), copy('dialog', 'dialog 1', 'web/ui')]
    expect(planUpdate({ catalogue, history, copies, packages }).added.map(({ path }) => path)).toEqual([
      'web/ui/layer.tsx',
      'web/ui/scrim.tsx',
    ])
  })

  it('puts a screen among the screens, and a component among the components', () => {
    const withScreens = {
      items: [
        ...catalogue.items,
        item('list-screen', 'list 2', {
          type: 'registry:block',
          registryDependencies: ['https://lacodda.github.io/dowel/r/frame-screen.json', 'https://lacodda.github.io/dowel/r/popover.json'],
        }),
        item('frame-screen', 'frame 1', { type: 'registry:block' }),
      ],
    }
    const copies = [copy('list-screen', 'list 1', 'src/blocks'), copy('button', 'button 2')]
    const past = { ...history, 'list-screen': [release('1.7.0', 'list 2'), release('1.2.0', 'list 1')] }
    expect(planUpdate({ catalogue: withScreens, history: past, copies, packages }).added.map(({ path }) => path)).toEqual([
      'src/blocks/frame-screen.tsx',
      'src/ui/popover.tsx',
    ])
  })

  it('has one order, whatever order the files were found in', () => {
    const copies = [copy('popover', 'mine'), copy('menu', 'menu 1'), copy('layer', 'mine'), copy('dialog', 'dialog 1')]
    const plan = planUpdate({ catalogue, history, copies, packages: new Map() })
    expect(plan.behind.map(({ name }) => name)).toEqual(['dialog', 'menu'])
    expect(plan.edited.map(({ name }) => name)).toEqual(['layer', 'popover'])
    expect(plan.packages).toEqual(['@base-ui/react@^1.10.0', 'class-variance-authority'])
    const level = [copy('popover', 'popover 1'), copy('layer', 'layer 1')]
    expect(planUpdate({ catalogue, history, copies: level, packages }).current).toEqual(['layer', 'popover'])
  })

  it('asks for a package the project has in an older version than the text needs', () => {
    const older = new Map([...packages, ['@base-ui/react', '1.9.0'] as const, ['motion', '12.0.0'] as const])
    const plan = planUpdate({ catalogue, history, copies: [copy('dialog', 'dialog 1')], packages: older })
    expect(plan.packages).toEqual(['@base-ui/react@^1.10.0'])
  })

  it('asked for one, takes it and what it stands on', () => {
    // The Dialog of this release imports what its Button exports.
    const copies = [copy('dialog', 'dialog 1'), copy('button', 'button 1'), copy('menu', 'menu 1')]
    const plan = planUpdate({ catalogue, history, copies, packages }, ['dialog'])
    expect(plan.behind.map(({ name }) => name)).toEqual(['button', 'dialog'])
    expect(plan.edited).toEqual([])
  })
})

describe('what changed, for a reader', () => {
  it('tells a change to several files once, in the order of the releases', () => {
    const plan = [
      { name: 'menu', missed: [release('1.10.0', 'menu 3'), release('1.9.0', 'menu 2', 'shared')] },
      { name: 'dialog', missed: [release('1.9.0', 'dialog 2', 'shared')] },
    ]
    expect(whatChanged(plan).map(({ version, names }) => [version, names])).toEqual([
      ['1.9.0', ['menu', 'dialog']],
      ['1.10.0', ['menu']],
    ])
  })
})

describe('a change that breaks', () => {
  it('comes first among those of its release', () => {
    const breaking = { ...release('1.9.0', 'x').changes[0]!, breaking: true, commit: 'b', summary: 'a name went' }
    const missed = [{ version: '1.9.0', changes: [...release('1.9.0', 'y').changes, breaking] }]
    expect(whatChanged([{ name: 'menu', missed }]).map(({ summary }) => summary)).toEqual(['a name went', 'made y'])
  })
})

describe('reading a dependency', () => {
  it('takes the range off, and leaves the scope on', () => {
    expect(['motion', 'motion@^12.0.0', '@base-ui/react', '@base-ui/react@^1.10.0'].map(packageName)).toEqual([
      'motion',
      'motion',
      '@base-ui/react',
      '@base-ui/react',
    ])
  })

  it('knows when a version is enough', () => {
    for (const version of ['1.10.0', '1.10.3', '1.12.0', '2.0.0', '10.0.0']) expect(enough(version, '^1.10.0'), version).toBe(true)
    for (const version of ['1.9.9', '1.2.0', '0.12.0']) expect(enough(version, '^1.10.0'), version).toBe(false)
  })

  it('reads every digit of a number', () => {
    expect(enough('1.10.9', '^1.10.12')).toBe(false)
    expect(enough('1.10.12', '^1.10.9')).toBe(true)
    expect(enough('1.10.12', '^1.10.12')).toBe(true)
    expect(enough('9.0.0', '^12.0.0')).toBe(false)
  })

  it('asks for nothing it cannot judge', () => {
    expect(enough(undefined, '^1.10.0')).toBe(true)
    expect(enough('not a version', '^1.10.0')).toBe(true)
    expect(enough('1.0.0', 'workspace:*')).toBe(true)
    expect(enough('1.0.0', '')).toBe(true)
  })
})
