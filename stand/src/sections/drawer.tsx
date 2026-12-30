import { useState } from 'react'
import { Button } from '../../../registry/ui/button'
import {
  Drawer,
  DrawerActions,
  DrawerBody,
  DrawerClose,
  DrawerDescription,
  DrawerGrip,
  DrawerHeader,
  DrawerPopup,
  DrawerTitle,
  DrawerTrigger,
} from '../../../registry/ui/drawer'
import { Menu, MenuItem, MenuPopup, MenuSeparator, MenuTrigger } from '../../../registry/ui/menu'
import { Row } from '../row'
import { MoreIcon, XIcon } from './icons'

const MESSAGES = [
  'Draft the release note for Friday.',
  'Here is a first pass, three short paragraphs.',
  'Shorter, and lead with the date.',
  'Done - two sentences now.',
  'Add the cover credit.',
  'Added at the end.',
  'And the links to the three platforms.',
  'Added, one per line.',
  'Good. Check the spelling of the title.',
  'Fixed one: "Harbour", with a u.',
  'Save it to the release.',
  'Saved.',
]

const STARS = [
  { name: 'Vega', says: 'In the Lyre, 25 light years away.' },
  { name: 'Deneb', says: 'In the Swan, and the farthest of the three.' },
  { name: 'Altair', says: 'In the Eagle. It turns once in nine hours.' },
]

/** A card over a sky that goes on: the next star is picked with this one's
 * card still open. */
function Sky({ side }: { side: 'bottom' | 'right' }) {
  const [star, setStar] = useState<(typeof STARS)[number]>()
  const [shown, setShown] = useState(STARS[0]!)

  return (
    <>
      {STARS.map((one) => (
        <Button
          key={one.name}
          variant={star === one ? 'soft' : 'ghost'}
          aria-pressed={star === one}
          onClick={() => {
            setShown(one)
            setStar(one)
          }}
        >
          {one.name}
        </Button>
      ))}
      <Drawer
        modal={false}
        open={star !== undefined}
        onOpenChange={(open) => !open && setStar(undefined)}
        swipeDirection={side === 'bottom' ? 'down' : 'right'}
      >
        <DrawerPopup side={side} size="sm" headroom={side === 'right' ? '7rem' : undefined}>
          {side === 'bottom' && <DrawerGrip />}
          <DrawerHeader
            action={
              <DrawerClose render={<Button variant="icon" size="icon-sm" aria-label="Close" />}>
                <XIcon />
              </DrawerClose>
            }
          >
            <DrawerTitle>{shown.name}</DrawerTitle>
            <DrawerDescription>{shown.says}</DrawerDescription>
          </DrawerHeader>
          <DrawerActions>
            <Button variant="primary">Fly there</Button>
          </DrawerActions>
        </DrawerPopup>
      </Drawer>
    </>
  )
}

export function DrawerSection() {
  return (
    <>
      <Row label="from an edge - the header and the actions stay, the body scrolls; a row's menu opens above the drawer">
        <Drawer swipeDirection="right">
          <DrawerTrigger render={<Button variant="ghost" />}>The assistant</DrawerTrigger>
          <DrawerPopup side="right">
            <DrawerHeader
              action={
                <DrawerClose render={<Button variant="icon" size="icon-sm" aria-label="Close" />}>
                  <XIcon />
                </DrawerClose>
              }
            >
              <DrawerTitle>The assistant</DrawerTitle>
              <DrawerDescription>A conversation about this release.</DrawerDescription>
            </DrawerHeader>
            <DrawerBody data-probe="drawer-body">
              <ul className="flex flex-col gap-2 pb-1">
                {MESSAGES.map((message, index) => (
                  <li key={message} className="flex items-start gap-2 rounded-md bg-soft px-3 py-2 text-sm">
                    <span className="min-w-0 flex-1">{message}</span>
                    <Menu>
                      <MenuTrigger
                        render={<Button variant="icon" size="icon-xs" aria-label="Message actions" />}
                        data-probe={index === 0 ? 'drawer-menu' : undefined}
                      >
                        <MoreIcon />
                      </MenuTrigger>
                      <MenuPopup>
                        <MenuItem>Copy</MenuItem>
                        <MenuItem>Quote in the reply</MenuItem>
                        <MenuSeparator />
                        <MenuItem tone="danger">Delete</MenuItem>
                      </MenuPopup>
                    </Menu>
                  </li>
                ))}
              </ul>
            </DrawerBody>
            <DrawerActions>
              <Button render={<DrawerClose />}>Close</Button>
              <Button variant="primary">Send</Button>
            </DrawerActions>
          </DrawerPopup>
        </Drawer>

        <Drawer>
          <DrawerTrigger render={<Button variant="ghost" />}>From the bottom</DrawerTrigger>
          <DrawerPopup side="bottom">
            <DrawerHeader>
              <DrawerTitle>Add a version</DrawerTitle>
              <DrawerDescription>Paste the text, or drop a file.</DrawerDescription>
            </DrawerHeader>
            <DrawerActions>
              <Button render={<DrawerClose />}>Close</Button>
            </DrawerActions>
          </DrawerPopup>
        </Drawer>
      </Row>

      <Row label="over a page that goes on - pick another star with the sheet still open">
        <Sky side="bottom" />
      </Row>

      <Row label="the same from the right, under what stays at the top of the window">
        <Sky side="right" />
      </Row>

      <Row label="sizes - the width of a side panel, the height of a sheet">
        {(['sm', 'lg', 'xl'] as const).map((size) => (
          <Drawer key={size} swipeDirection="right">
            <DrawerTrigger render={<Button variant="ghost" />}>{size}</DrawerTrigger>
            <DrawerPopup side="right" size={size}>
              <DrawerHeader>
                <DrawerTitle>A {size} panel</DrawerTitle>
              </DrawerHeader>
              <DrawerActions>
                <Button render={<DrawerClose />}>Close</Button>
              </DrawerActions>
            </DrawerPopup>
          </Drawer>
        ))}
      </Row>
    </>
  )
}
