import { useState } from 'react'
import { Button, Card, Dialog, EmptyState, IconButton, SearchField, Segmented, Tag, useToast } from './ui'

// A page that shows every component in every state, for design review and for the accessibility
// tests. Open it at #/design.
export function DesignGallery() {
  const [q, setQ] = useState('pcr')
  const [mode, setMode] = useState<'term' | 'definition'>('term')
  const [dialog, setDialog] = useState(false)
  const toast = useToast()

  return (
    <div className="tb-stack" data-testid="gallery">
      <h1>Design gallery</h1>

      <section className="tb-stack" aria-labelledby="g-search">
        <h2 id="g-search">Search</h2>
        <SearchField value={q} onChange={setQ} label="Search terms" placeholder="Search a term or an acronym" />
        <Segmented
          label="Search by"
          value={mode}
          onChange={setMode}
          options={[
            { value: 'term', label: 'Term' },
            { value: 'definition', label: 'Definition' },
          ]}
        />
      </section>

      <section className="tb-stack" aria-labelledby="g-result">
        <h2 id="g-result">Result</h2>
        <div className="tb-split">
          <Card>
            <div className="tb-row">
              <span className="tb-term">
                <mark className="tb-mark">PCR</mark>
              </span>
              <span>Polymerase Chain Reaction</span>
              <Tag>Molecular Biology</Tag>
              <Tag tone="source">Biotest Diagnostics</Tag>
            </div>
            <p style={{ margin: '12px 0' }}>
              A molecular biology technique that amplifies a specific segment of DNA, enabling the detection of
              pathogens and genetic variants from a tiny sample.
            </p>
            <p className="tb-small tb-muted" style={{ marginBottom: 12 }}>
              Also known as: qPCR, rt-PCR
            </p>
            <div className="tb-row">
              <Button icon="copy" onClick={() => toast('Copied to clipboard')}>
                Copy
              </Button>
              <Button icon="pencil">Edit</Button>
              <Button icon="trash" variant="danger" onClick={() => setDialog(true)}>
                Delete
              </Button>
            </div>
          </Card>
          <Card>
            <p className="tb-muted">The opened term appears here on wide screens.</p>
          </Card>
        </div>
      </section>

      <section className="tb-stack" aria-labelledby="g-buttons">
        <h2 id="g-buttons">Buttons</h2>
        <div className="tb-row">
          <Button variant="primary" icon="plus">Add a glossary</Button>
          <Button>Secondary</Button>
          <Button variant="danger">Danger</Button>
          <Button variant="ghost">Ghost</Button>
          <Button disabled>Disabled</Button>
          <IconButton icon="sun" label="Switch to light mode" />
          <IconButton icon="download" label="Download" />
        </div>
        <div className="tb-row">
          <Tag>Domain tag</Tag>
          <Tag tone="source">Source tag</Tag>
        </div>
      </section>

      <section aria-labelledby="g-empty">
        <h2 id="g-empty" className="tb-sr">Empty state</h2>
        <Card>
          <EmptyState
            icon="book"
            title="No glossary yet"
            action={<Button variant="primary" icon="plus">Add a glossary</Button>}
          >
            Add your own CSV file or open a built-in glossary to start searching.
          </EmptyState>
        </Card>
      </section>

      <Dialog
        open={dialog}
        onClose={() => setDialog(false)}
        title="Delete this term?"
        actions={
          <>
            <Button onClick={() => setDialog(false)}>Cancel</Button>
            <Button variant="danger" onClick={() => setDialog(false)}>
              Delete PCR
            </Button>
          </>
        }
      >
        <p>PCR will be removed from Biotest Diagnostics on this device. This cannot be undone.</p>
      </Dialog>
    </div>
  )
}
