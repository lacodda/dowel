import { useState } from 'react'
import { Button } from '../../../registry/ui/button'
import { ChannelDialog, type ChannelDialogProps } from '../../../registry/ui/channel-dialog'
import { ReleaseNotes, missedReleases, type Release, type ReleaseNote } from '../../../registry/ui/release-notes'
import { UpdateChannel, type Channel } from '../../../registry/ui/update-channel'
import { UpdateDialog, type UpdateProgress } from '../../../registry/ui/update-dialog'
import { UpdateStatus } from '../../../registry/ui/update-status'
import { Row } from '../row'

/*
 * The update screen, one section per component.
 *
 * The releases are invented, and laid out as two lines really overlap: a
 * stable version came out between two alphas, so what somebody has missed is
 * neither "every greater number" nor "everything since that day".
 */
const RELEASES: (Release & ReleaseNote)[] = [
  {
    version: '2.0.0-alpha.3',
    released: '2027-01-26',
    meta: 'alpha · 26 January',
    lines: [
      'A voice message to the bot becomes a note, with its transcript.',
      'The bot answers what comes out this week and what is in the works.',
      'A release that will not make its day is said the day before.',
      'What was sent twice over a lost connection is kept once.',
    ],
  },
  {
    version: '1.38.0',
    released: '2027-01-21',
    meta: 'from the stable line · 21 January',
    lines: ['Notes in the margin, beside a line of the text.', 'Syllables and stresses in the editor.', 'Repeats inside a text are marked.'],
  },
  {
    version: '2.0.0-alpha.2',
    released: '2027-01-19',
    meta: 'alpha · 19 January',
    lines: ['The bot is tied to you by a code from the settings.', 'A picture from the chat is kept as a file of its note.'],
  },
  { version: '2.0.0-alpha.1', released: '2027-01-10', meta: 'alpha · 10 January', lines: ['The first of them.'] },
  { version: '1.37.0', released: '2027-01-09', meta: '9 January', lines: ['The week, printed on one page.'] },
]

const STABLE = RELEASES[1]!

function Copies() {
  return (
    <svg className="lucide lucide-copy" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <rect x="8" y="8" width="14" height="14" rx="2" />
      <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
    </svg>
  )
}

function Back() {
  return (
    <svg className="lucide lucide-undo-2" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M9 14 4 9l5-5" />
      <path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" />
    </svg>
  )
}

function Wait() {
  return (
    <svg className="lucide lucide-clock" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <circle cx="12" cy="12" r="10" />
      <path d="M12 6v6l4 2" />
    </svg>
  )
}

function Raw() {
  return (
    <svg className="lucide lucide-triangle-alert" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="m21.7 18-8-14a2 2 0 0 0-3.5 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.7-3" />
      <path d="M12 9v4M12 17h.01" />
    </svg>
  )
}

export function ReleaseNotesSection() {
  return (
    <>
      <Row label="from 2.0.0-alpha.1 to 2.0.0-alpha.3 - the stable release in between is on the way">
        <ReleaseNotes className="max-w-lg" releases={missedReleases(RELEASES, '2.0.0-alpha.1', '2.0.0-alpha.3')} />
      </Row>
      <Row label="from 1.37.0 to 1.38.0, on the stable channel">
        <ReleaseNotes className="max-w-lg" releases={missedReleases(RELEASES, '1.37.0', '1.38.0')} />
      </Row>
    </>
  )
}

export function UpdateStatusSection() {
  return (
    <>
      <Row label="the newest there is">
        <UpdateStatus
          heading="Installed"
          name="kilna"
          version="1.38.0"
          released="released on 21 January"
          state="latest"
          said="This is the latest version."
          checked={<>Checked today at <span className="font-mono">09:12</span>.</>}
        >
          <Button>Check for updates</Button>
          <Button variant="ghost">What is new in this version</Button>
        </UpdateStatus>
      </Row>
      <Row label="a newer one is out">
        <UpdateStatus
          heading="Installed"
          name="kilna"
          version="1.37.0"
          released="released on 9 January"
          state="newer"
          said={<>Version <span className="font-mono">1.38.0</span> is out.</>}
          checked={<>Checked today at <span className="font-mono">09:12</span>.</>}
        >
          <Button variant="primary">What is new in 1.38.0</Button>
          <Button>Check for updates</Button>
        </UpdateStatus>
      </Row>
      <Row label="being asked, and an answer that did not come - which is not the latest version">
        <div className="grid w-full max-w-160 gap-8 sm:grid-cols-2">
          <UpdateStatus heading="Checking" name="kilna" version="1.37.0" state="checking" said="Asking what is out…" />
          <UpdateStatus
            heading="Offline"
            name="kilna"
            version="1.37.0"
            state="unknown"
            said="The releases could not be read."
            checked={<>Last read yesterday at <span className="font-mono">18:40</span>.</>}
          />
        </div>
      </Row>
    </>
  )
}

const dialogLabels = { notes: 'What is new', cancel: 'Cancel', update: 'Update and restart', updating: 'Updating…' }

function Offer({ warning, error }: { warning?: string; error?: string }) {
  const [open, setOpen] = useState(false)
  const [progress, setProgress] = useState<UpdateProgress>()
  const [failed, setFailed] = useState(error)

  const update = () => {
    const detail = <>The copies go to <span className="font-mono">backups/before-upgrade</span> of each space.</>
    setFailed(undefined)
    setProgress({ icon: <Copies />, said: 'Copying the data', amount: '1.2 GB of 1.9 GB', value: 63, detail })
    window.setTimeout(() => setProgress({ said: 'The copy is made, restarting', done: true, detail }), 1500)
    window.setTimeout(() => {
      setOpen(false)
      setProgress(undefined)
    }, 3000)
  }

  return (
    <>
      <Button onClick={() => setOpen(true)}>{error === undefined ? 'Offer the update' : 'Show the failure'}</Button>
      <UpdateDialog
        open={open}
        onOpenChange={setOpen}
        title="kilna 2.0.0-alpha.3"
        description="A copy of every space is made first. Then kilna closes, updates and opens again."
        releases={missedReleases(RELEASES, '2.0.0-alpha.1', '2.0.0-alpha.3')}
        warning={warning}
        progress={progress}
        error={failed}
        onUpdate={update}
        labels={dialogLabels}
      />
    </>
  )
}

function ByHand() {
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button onClick={() => setOpen(true)}>Installed by a package manager</Button>
      <UpdateDialog
        open={open}
        onOpenChange={setOpen}
        title="kilna 1.38.0"
        description="This copy was not put here by its installer, so it does not replace itself."
        releases={[STABLE]}
        action={
          <Button variant="primary" render={<a href="https://github.com/lacodda/kilna/releases" />}>
            Download 1.38.0
          </Button>
        }
        labels={dialogLabels}
      />
    </>
  )
}

export function UpdateDialogSection() {
  return (
    <>
      <Row label="from the offer to the restart - press it, and it cannot be shut">
        <Offer warning="2 things are going on, and will be stopped." />
      </Row>
      <Row label="it did not work, and the button is there again">
        <Offer error="kilna was not updated. The disk is full." />
      </Row>
      <Row label="a copy that does not replace itself">
        <ByHand />
      </Row>
    </>
  )
}

const channelLabels = {
  heading: 'Update channel',
  stable: { title: 'Stable', hint: 'Finished versions only: fixes and small news.' },
  alpha: {
    title: 'Alpha',
    hint: 'The next major while it is being built, and finished versions when they are newer. Rough at times.',
  },
}

function Choice({ from }: { from: Channel }) {
  const [channel, setChannel] = useState<Channel>(from)
  return (
    <UpdateChannel className="w-full max-w-140" value={channel} onValueChange={setChannel} labels={channelLabels}>
      An update is put in only when you press the button, and a copy of the data is made first.
    </UpdateChannel>
  )
}

export function UpdateChannelSection() {
  return (
    <>
      <Row label="on the stable channel">
        <Choice from="stable" />
      </Row>
      <Row label="on the alpha">
        <Choice from="alpha" />
      </Row>
      <Row label="while the answer is being written down">
        <UpdateChannel className="w-full max-w-140" value="stable" onValueChange={() => undefined} disabled labels={channelLabels} />
      </Row>
    </>
  )
}

type Question = Omit<ChannelDialogProps, 'open' | 'onOpenChange' | 'onGo'>

const GO: Question = {
  title: 'Move to the alpha channel?',
  points: [
    { icon: <Copies />, text: 'Before the first alpha kilna copies the data of every space. It may take a few minutes.' },
    { icon: <Back />, text: 'There is no going back to stable with the same data until 2.0.0 is out. The way back is the copy.' },
    { icon: <Raw />, text: 'An alpha comes out early: something in it may not work, or change without a warning.' },
  ],
  copies: { said: 'The copy before the alpha is kept until you delete it', where: 'backups/before-alpha-20270114' },
  footnote: 'Nothing is installed by itself: the channel says which versions you are offered.',
  labels: { stay: 'Stay on stable', go: 'Move to alpha' },
}

const RETURN: Question = {
  title: 'Go back to stable?',
  description: 'The stable version cannot read data the alpha has opened. There are two ways.',
  recommend: 'stay',
  points: [
    {
      icon: <Copies />,
      title: 'Open the copy of 14 January',
      text: 'kilna installs the stable version and opens the copy made before the alpha. What the alpha has now is kept beside it.',
    },
    {
      icon: <Wait />,
      title: 'Stay on the alpha until 2.0.0',
      text: 'The data stays as it is. When 2.0.0 is out the channel becomes stable by itself, and nothing is lost.',
    },
  ],
  labels: { stay: 'Stay on the alpha', go: 'Open the copy and go back' },
}

function Asked({ on, question }: { on: Channel; question: Question }) {
  const [channel, setChannel] = useState<Channel>(on)
  const [asked, setAsked] = useState<Channel>()
  return (
    <>
      <UpdateChannel
        className="w-full max-w-140"
        value={channel}
        onValueChange={(next) => (next === on ? setChannel(next) : setAsked(next))}
        labels={channelLabels}
      />
      <ChannelDialog
        {...question}
        open={asked !== undefined}
        onOpenChange={() => setAsked(undefined)}
        onGo={() => {
          setChannel(asked!)
          setAsked(undefined)
        }}
      />
    </>
  )
}

export function ChannelDialogSection() {
  return (
    <>
      <Row label="press Alpha - what to know before going">
        <Asked on="stable" question={GO} />
      </Row>
      <Row label="press Stable - the way back costs something, so staying stands out">
        <Asked on="alpha" question={RETURN} />
      </Row>
    </>
  )
}
