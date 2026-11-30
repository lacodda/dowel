// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { expectNoA11yViolations } from '../../tests/a11y'
import { SectionHeading, SectionNav } from './section-nav'

/*
 * What has to be true of a section list.
 *
 * The current section is the point of the column, so the failures are about
 * it being current in one sense and not another: tinted but not announced,
 * or drawn as the product's link but with the product's link losing the row's
 * name and state on the way.
 */

const items = [
  { id: 'general', label: 'General', icon: <svg data-testid="icon-general" /> },
  { id: 'data', label: 'Data' },
  { id: 'agents', label: 'Agents' },
]

describe('SectionNav', () => {
  it('sets what a section holds in dim, which clears AA at 10px', () => {
    render(<SectionNav label="Settings" items={[{ id: 'g', label: 'General', description: 'Theme, language' }]} />)
    const className = screen.getByText('Theme, language').className
    expect(className).toContain('text-dim')
    expect(className).not.toContain('text-faint')
  })

  it('is a landmark named for its caption', () => {
    render(<SectionNav label="Settings" items={items} />)
    expect(screen.getByRole('navigation', { name: 'Settings' })).toBeDefined()
  })

  it('puts its caption at the level the page gives it', () => {
    const { unmount } = render(<SectionNav label="Settings" items={items} />)
    expect(screen.getByRole('heading', { level: 2, name: 'Settings' })).toBeDefined()
    unmount()
    render(<SectionNav label="Settings" items={items} level={3} />)
    expect(screen.getByRole('heading', { level: 3, name: 'Settings' })).toBeDefined()
  })

  it('marks the active item as the current page', () => {
    render(<SectionNav label="Settings" items={items} activeId="data" />)
    expect(screen.getByRole('button', { name: 'Data' }).getAttribute('aria-current')).toBe('page')
    expect(screen.getByRole('button', { name: 'General' }).getAttribute('aria-current')).toBeNull()
  })

  it('tints the active item and no other', () => {
    render(<SectionNav label="Settings" items={items} activeId="data" />)
    expect(screen.getByRole('button', { name: 'Data' }).className).toContain('bg-accent-soft')
    expect(screen.getByRole('button', { name: 'General' }).className).not.toContain('bg-accent-soft')
  })

  it('draws the icon', () => {
    render(<SectionNav label="Settings" items={items} />)
    expect(screen.getByTestId('icon-general')).toBeDefined()
  })

  it('reports which item was pressed', async () => {
    const onSelect = vi.fn()
    render(<SectionNav label="Settings" items={items} onSelect={onSelect} />)
    await userEvent.click(screen.getByRole('button', { name: 'Agents' }))
    expect(onSelect).toHaveBeenCalledWith('agents')
  })

  it('draws each row as the element the product renders', () => {
    // A router's link, most often: the row's clothes, its name and its
    // `aria-current` land on the product's element.
    render(
      <SectionNav
        label="Settings"
        items={items}
        activeId="data"
        render={(item) => <a href={`/settings/${item.id}`} />}
      />,
    )
    const link = screen.getByRole('link', { name: 'Data' })
    expect(link.getAttribute('href')).toBe('/settings/data')
    expect(link.getAttribute('aria-current')).toBe('page')
    expect(link.className).toContain('bg-accent-soft')
    expect(screen.queryByRole('button')).toBeNull()
  })

  it('is a button by default, so it submits nothing by accident', () => {
    render(<SectionNav label="Settings" items={items} />)
    expect(screen.getByRole('button', { name: 'Data' }).getAttribute('type')).toBe('button')
  })

  it('carries no colour outside the vocabulary', () => {
    const { container } = render(<SectionNav label="Settings" items={items} activeId="data" />)
    expect(container.innerHTML).not.toMatch(/\bdark:/)
    expect(container.innerHTML).not.toMatch(/#[0-9a-f]{3,8}\b/i)
  })

  it('has no accessibility violations', async () => {
    const { unmount } = await expectNoA11yViolations(
      <SectionNav label="Settings" items={items} activeId="data" render={(item) => <a href={`/s/${item.id}`} />} />,
    )
    unmount()
  })

  it('keeps a long section name to one line', () => {
    // A column of fixed width: a label that wraps makes one row taller than
    // every other, which in a two-language product happens to one section
    // and not the rest. The same rule NavRail's entries follow - one column,
    // one answer.
    render(
      <SectionNav label="Settings" items={[{ id: 'card', label: 'The card of a work' }]} />,
    )
    const label = screen.getByText('The card of a work')
    expect(label.className).toContain('truncate')
    expect(label.className, 'a flex child will not shrink below its content without this').toContain(
      'min-w-0',
    )
  })
})

describe('SectionHeading', () => {
  it('sets the title as a heading, with the hint under it', () => {
    render(<SectionHeading title="Data" description="Where it lives and how to take it away." />)
    expect(screen.getByRole('heading', { level: 2, name: 'Data' })).toBeDefined()
    expect(screen.getByText('Where it lives and how to take it away.')).toBeDefined()
  })

  it('stands at the level the page gives it', () => {
    render(<SectionHeading title="Data" level={3} />)
    expect(screen.getByRole('heading', { level: 3, name: 'Data' })).toBeDefined()
  })

  it('draws no hint it was not given', () => {
    const { container } = render(<SectionHeading title="Data" />)
    expect(container.querySelector('p')).toBeNull()
  })

  it('has no accessibility violations', async () => {
    const { unmount } = await expectNoA11yViolations(<SectionHeading title="Data" description="Hint" />)
    unmount()
  })
})

describe('SectionNav, told more', () => {
  const described = [
    { id: 'general', label: 'General', description: 'Theme, language, start screen' },
    { id: 'data', label: 'Data', description: 'Backups and the trash' },
  ]

  it('keeps its caption as the name when the caption is hidden', () => {
    // A screen headed "Settings" over a list captioned "Settings" names
    // itself twice; the landmark still needs the name.
    render(<SectionNav label="Settings" items={items} labelHidden />)
    expect(screen.getByRole('navigation', { name: 'Settings' })).toBeDefined()
    expect(screen.getByText('Settings').className).toContain('sr-only')
  })

  it('says what each section holds under its label', () => {
    render(<SectionNav label="Settings" items={described} activeId="general" />)
    expect(screen.getByText('Theme, language, start screen')).toBeDefined()
    // Part of the row, so a reader hears it with the section's name.
    expect(screen.getByRole('button', { name: /General.*Theme, language/ })).toBeDefined()
  })

  it('sets every name semibold in the ink of the text, and the description quieter', () => {
    // The mockup's column: names read first, each one, and the line under
    // it is the quieter voice. Bold on the current row alone left the other
    // names in the description's grey.
    render(<SectionNav label="Settings" items={described} activeId="general" />)
    for (const name of ['General', 'Data']) {
      const label = screen.getByText(name).className
      expect(label, `${name} is not semibold`).toContain('font-semibold')
      expect(label, `${name} is in the description's grey`).toContain('text-text')
    }
    for (const line of ['Theme, language, start screen', 'Backups and the trash']) {
      const description = screen.getByText(line).className
      expect(description).toContain('text-dim')
      expect(description).not.toContain('font-semibold')
    }
  })

  it('tells the current row by its tint, not its weight', () => {
    render(<SectionNav label="Settings" items={described} activeId="data" />)
    expect(screen.getByText('Data').className).toBe(screen.getByText('General').className)
    expect(screen.getByRole('button', { name: /Data/ }).className).toContain('bg-accent-soft')
  })

  it('cuts a description at two lines, so the rows stay a list', () => {
    render(<SectionNav label="Settings" items={described} />)
    expect(screen.getByText('Backups and the trash').className).toContain('line-clamp-2')
  })

  it('offers a cut label whole, on hover', () => {
    render(<SectionNav label="Settings" items={[{ id: 'a', label: 'A section name longer than the column' }]} />)
    expect(screen.getByRole('button').getAttribute('title')).toBe('A section name longer than the column')
  })

  it('passes axe with descriptions and a hidden caption', async () => {
    await expectNoA11yViolations(<SectionNav label="Settings" items={described} activeId="data" labelHidden />)
  })
})
