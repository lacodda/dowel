import { Row } from '../row'
import {
  ActionBar,
  ActionBarButton,
  ActionBarGroup,
  ActionBarSeparator,
  ActionBarSpacer,
} from '../../../registry/ui/action-bar'
import { Button } from '../../../registry/ui/button'

const FIELDS = ['Title', 'Subtitle', 'Summary', 'Language', 'Published', 'Address', 'Cover', 'Keywords']

export function ActionBarSection() {
  return (
    <>
      <Row label="at the foot of a form">
        <div className="w-full rounded-md border border-line">
          <div className="p-4 text-sm text-dim">A form, and its actions below it.</div>
          <ActionBar
            position="static"
            aria-label="Form actions"
            className="border-t border-line px-4 py-3"
          >
            <ActionBarButton render={<Button variant="primary">Save</Button>} />
            <ActionBarButton render={<Button variant="ghost">Cancel</Button>} />
            <ActionBarSpacer />
            <ActionBarButton render={<Button variant="danger">Delete</Button>} />
          </ActionBar>
        </div>
      </Row>

      <Row label="stuck to the foot of what scrolls">
        <div
          tabIndex={0}
          role="region"
          aria-label="A form longer than its place"
          className="h-44 w-full overflow-y-auto rounded-md border border-line"
        >
          <div className="space-y-2 p-4 text-sm text-text">
            {FIELDS.map((field) => (
              <p key={field} className="flex justify-between gap-4 border-b border-line pb-2">
                <span className="text-dim">{field}</span>
                <span>as it was</span>
              </p>
            ))}
          </div>
          <ActionBar position="bottom" aria-label="Actions of the long form" className="px-4">
            <ActionBarButton render={<Button variant="primary">Save</Button>} />
            <ActionBarButton render={<Button variant="ghost">Cancel</Button>} />
            <ActionBarSpacer />
            <span className="text-xs text-dim">Two fields changed</span>
          </ActionBar>
        </div>
      </Row>

      <Row label="groups, separated">
        <div className="w-full rounded-md border border-line px-4 py-3">
          <ActionBar aria-label="Editor">
            <ActionBarGroup>
              <ActionBarButton
                render={
                  <Button variant="ghost" size="sm">
                    Bold
                  </Button>
                }
              />
              <ActionBarButton
                render={
                  <Button variant="ghost" size="sm">
                    Italic
                  </Button>
                }
              />
            </ActionBarGroup>
            <ActionBarSeparator />
            <ActionBarGroup>
              <ActionBarButton
                render={
                  <Button variant="ghost" size="sm">
                    Link
                  </Button>
                }
              />
              <ActionBarButton
                render={
                  <Button variant="ghost" size="sm">
                    Quote
                  </Button>
                }
              />
            </ActionBarGroup>
          </ActionBar>
        </div>
      </Row>
    </>
  )
}
