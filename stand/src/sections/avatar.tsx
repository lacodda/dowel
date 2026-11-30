import { Row } from '../row'
import { BoxIcon, ClockIcon, EyeIcon, StarIcon } from './icons'
import { Avatar, AvatarGroup, type AvatarGroupItem } from '../../../registry/ui/avatar'

const standPeople = [
  { name: 'Ines Almeida' },
  { name: 'Ravi Chandrasekaran' },
  { name: 'Kit Brennan' },
  { name: 'Tomas Vrba' },
  { name: 'Anne-Marie Dubois' },
]

/* A work's marks, drawn as kilna's catalogue draws them: each its icon, in
 * the hue its profile named. */
const marks: AvatarGroupItem[] = [
  { name: 'The good one', tone: 'good', fallback: <StarIcon /> },
  { name: 'Needs a look', tone: 'warn', fallback: <EyeIcon /> },
  { name: 'Working on it', tone: 'accent', fallback: <ClockIcon /> },
  { name: 'Shelved', fallback: <BoxIcon /> },
]

export function AvatarSection() {
  return (
    <>
      <Row label="sizes - a picture, and the initials when there is none">
        <Avatar name="Ines Almeida" size="xs" />
        <Avatar name="Ines Almeida" size="sm" />
        <Avatar name="Ines Almeida" size="md" />
        <Avatar name="Ines Almeida" size="lg" />
        <Avatar name="Ines Almeida" size="xl" />
      </Row>

      <Row label="a name is not a colour - every tile stands on the same neutral ground">
        {standPeople.map((person) => (
          <Avatar key={person.name} name={person.name} size="lg" />
        ))}
      </Row>

      <Row label="square, for a thing that is not a person">
        <Avatar name="dowel" shape="square" size="lg" />
        <Avatar name="kilna" shape="square" size="lg" />
        <Avatar name="rigger" shape="square" size="lg" />
      </Row>

      <Row label="a picture that fails to load falls back rather than showing a broken glyph">
        <Avatar name="Ines Almeida" size="lg" src="https://example.invalid/missing.png" />
      </Row>

      <Row label="a group, and the count of the ones it did not draw - hover a tile for its name">
        <AvatarGroup people={standPeople} max={3} label="Assignees" size="md" />
        <AvatarGroup people={standPeople.slice(0, 2)} max={3} label="Reviewers" size="md" />
      </Row>

      <Row label="a group of things - an icon, a tone of the palette, and the name in a tooltip">
        <AvatarGroup people={marks} label="Marks" size="xs" />
        <AvatarGroup people={marks} label="Marks" size="sm" />
      </Row>

      <Row label="on any ground - the overlap is cut out, not ringed in one colour">
        {(['bg-bg', 'bg-raise', 'bg-soft', 'bg-accent-soft'] as const).map((ground) => (
          <span key={ground} className={`rounded-md p-2 ${ground}`}>
            <AvatarGroup people={standPeople} max={3} label={`Assignees on ${ground}`} size="sm" />
          </span>
        ))}
      </Row>
    </>
  )
}
