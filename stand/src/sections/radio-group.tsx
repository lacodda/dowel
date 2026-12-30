import { Row } from '../row'
import { Field } from '../../../registry/ui/field'
import { Radio, RadioCard, RadioGroup } from '../../../registry/ui/radio-group'

export function RadioGroupSection() {
  return (
    <>
      <Row label="a column, which is the default">
        <RadioGroup aria-label="Ripeness" defaultValue="ripe">
          <Radio value="green">Green</Radio>
          <Radio value="ripe">Ripe</Radio>
          <Radio value="soft">Past it</Radio>
        </RadioGroup>
      </Row>

      <Row label="a row, for two or three short options">
        <RadioGroup aria-label="Size" defaultValue="md" orientation="horizontal">
          <Radio value="sm">Small</Radio>
          <Radio value="md">Medium</Radio>
          <Radio value="lg">Large</Radio>
        </RadioGroup>
      </Row>

      <Row label="inside a Field, which names the group">
        <Field label="Ripeness" help="How you like them." className="w-64">
          <RadioGroup defaultValue="ripe">
            <Radio value="green">Green</Radio>
            <Radio value="ripe">Ripe</Radio>
          </RadioGroup>
        </Field>
      </Row>

      <Row label="cards, where a word is not enough to choose by">
        <RadioGroup aria-label="Who may read it" defaultValue="link" className="w-full max-w-md">
          <RadioCard value="me" title="Only me">
            It is listed nowhere, and a link to it opens nothing.
          </RadioCard>
          <RadioCard value="link" title="Whoever has the link">
            Listed nowhere, and read without signing in.
          </RadioCard>
          <RadioCard value="all" title="Everyone" disabled>
            Listed on the first page. Turned off by the owner of the library.
          </RadioCard>
        </RadioGroup>
      </Row>

      <Row label="without words, for a table cell - the last one disabled">
        <RadioGroup aria-label="Pick a row" defaultValue="first" orientation="horizontal">
          <Radio value="first" aria-label="First row" />
          <Radio value="second" aria-label="Second row" />
          <Radio value="third" aria-label="Third row" disabled />
        </RadioGroup>
      </Row>

      <Row label="disabled">
        <RadioGroup aria-label="Disabled" defaultValue="a" disabled>
          <Radio value="a">One</Radio>
          <Radio value="b">Two</Radio>
        </RadioGroup>
      </Row>
    </>
  )
}
