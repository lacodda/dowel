import { useState } from 'react'
import { Row } from '../row'
import { Input } from '../../../registry/ui/input'
import { TagInput } from '../../../registry/ui/tag-input'

export function TagInputSection() {
  const [tags, setTags] = useState<string[]>(['documentation', 'registry'])
  const [few, setFew] = useState<string[]>([])

  return (
    <>
      <Row label="type a word, press Enter">
        <TagInput
          value={tags}
          onValueChange={setTags}
          aria-label="Tags"
          placeholder="Add a tag"
          removeLabel={(tag) => `Remove ${tag}`}
          className="w-80"
        />
      </Row>

      <Row label="capped, and saying so">
        <TagInput
          value={few}
          onValueChange={setFew}
          max={3}
          aria-label="Up to three"
          placeholder={few.length < 3 ? 'Add a tag' : undefined}
          removeLabel={(tag) => `Remove ${tag}`}
          className="w-80"
        >
          <span className="px-1 text-2xs text-faint tabular-nums">{few.length}/3</span>
        </TagInput>
      </Row>

      <Row label="sizes">
        <TagInput
          size="sm"
          value={['small']}
          onValueChange={() => {}}
          aria-label="Small"
          removeLabel={(tag) => `Remove ${tag}`}
          className="w-56"
        />
        <TagInput
          size="lg"
          value={['large']}
          onValueChange={() => {}}
          aria-label="Large"
          removeLabel={(tag) => `Remove ${tag}`}
          className="w-56"
        />
      </Row>

      <Row label="on the rows of its container, beside a field that cannot grow">
        {(['compact', undefined, 'comfortable'] as const).map((density) => (
          <div
            key={density ?? 'default'}
            data-density={density}
            data-probe={`density-${density ?? 'default'}`}
            className="flex w-full items-start gap-2"
          >
            <Input aria-label={`Title, ${density ?? 'default'}`} placeholder={density ?? 'default'} className="w-32" />
            <TagInput
              value={['one line']}
              onValueChange={() => {}}
              aria-label={`Tags, ${density ?? 'default'}`}
              removeLabel={(tag) => `Remove ${tag}`}
              className="w-56"
            />
            <TagInput
              value={['a line', 'and the line after it', 'when they do not fit']}
              onValueChange={() => {}}
              aria-label={`More tags, ${density ?? 'default'}`}
              removeLabel={(tag) => `Remove ${tag}`}
              className="w-56"
            />
          </div>
        ))}
      </Row>
    </>
  )
}
