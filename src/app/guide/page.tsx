import Link from "next/link";

export const metadata = {
  title: "NOVARA Demo Quick Start",
  description: "A practical guide to exploring the NOVARA public demonstration."
};

export default function QuickStartPage() {
  return (
    <main className="roadmap-page">
      <header className="roadmap-header">
        <Link className="roadmap-brand" href="/">
          <span className="app-brand-mark">N</span>
          <span>NOVARA <small>CONNECT</small></span>
        </Link>
        <nav aria-label="Guide navigation">
          <Link href="/">Demonstration</Link>
          <Link className="roadmap-nav-current" href="/guide" aria-current="page">Quick start guide</Link>
          <Link href="/roadmap">Roadmap &amp; Ideas</Link>
        </nav>
        <Link className="roadmap-primary-link" href="/">← Back to demonstration</Link>
      </header>

      <section className="roadmap-hero">
        <div className="roadmap-hero-copy">
          <p className="roadmap-eyebrow"><span /> YOUR GUIDE TO THE PUBLIC DEMO</p>
          <h1>Explore NOVARA<br /><em>step by step.</em></h1>
          <p className="roadmap-lead">A short guide for church leaders, staff and visitors exploring the early NOVARA demonstration.</p>
          <p className="roadmap-disclaimer">This is a fictional-data demonstration, not a live church-management service. Please do not enter real personal or church information.</p>
          <Link className="roadmap-primary-link" href="/">Start exploring <span>→</span></Link>
        </div>
        <div className="roadmap-hero-art" aria-hidden="true">
          <div className="roadmap-art-ring roadmap-art-ring-one" />
          <div className="roadmap-art-ring roadmap-art-ring-two" />
          <div className="roadmap-art-sun" />
          <div className="roadmap-art-cross">✝</div>
          <div className="roadmap-art-hill roadmap-art-hill-back" />
          <div className="roadmap-art-hill roadmap-art-hill-front" />
          <span className="roadmap-art-caption">A SIMPLE PLACE TO BEGIN</span>
        </div>
      </section>

      <section className="roadmap-section roadmap-planned">
        <div className="roadmap-section-heading">
          <div><p className="roadmap-eyebrow">01 · VISITOR EXPERIENCE</p><h2>Start with the <em>welcome page.</em></h2></div>
          <p>See how a congregation could share useful public information with visitors and members.</p>
        </div>
        <div className="roadmap-card-grid">
          <article className="roadmap-card"><span className="roadmap-card-number">01</span><h3>Explore the welcome</h3><p>Open the homepage and read the sample congregation introduction and community highlights.</p></article>
          <article className="roadmap-card"><span className="roadmap-card-number">02</span><h3>Browse notices</h3><p>Use the Notices section to browse sample announcements. Try the search field to find a topic.</p></article>
          <article className="roadmap-card"><span className="roadmap-card-number">03</span><h3>View events and resources</h3><p>Explore the sample calendar, service programme descriptions and other resource listings.</p></article>
        </div>
      </section>

      <section className="roadmap-section roadmap-considering">
        <div className="roadmap-section-heading">
          <div><p className="roadmap-eyebrow">02 · SAMPLE MEMBER SPACE</p><h2>See the member <em>preview.</em></h2></div>
          <p>Use the view switcher near the top of the demonstration to choose Sample member.</p>
        </div>
        <div className="roadmap-card-grid">
          <article className="roadmap-card"><span className="roadmap-card-number">A</span><h3>Fictional profile</h3><p>The sample profile belongs to Alex Morgan, a fictional demonstration identity.</p></article>
          <article className="roadmap-card"><span className="roadmap-card-number">B</span><h3>Member-facing information</h3><p>Browse the same sample notices, events and resources from a member-oriented view.</p></article>
          <article className="roadmap-card"><span className="roadmap-card-number">C</span><h3>Not a real sign-in</h3><p>This preview does not authenticate you, verify membership or reveal real member records.</p></article>
        </div>
      </section>

      <section className="roadmap-section roadmap-planned">
        <div className="roadmap-section-heading">
          <div><p className="roadmap-eyebrow">03 · ADMINISTRATOR PREVIEW</p><h2>Try the sample <em>management tools.</em></h2></div>
          <p>Choose Administrator preview from the view switcher. These controls are open sample tools, not real permissions.</p>
        </div>
        <div className="roadmap-card-grid">
          <article className="roadmap-card"><span className="roadmap-card-number">1</span><h3>Review sample content</h3><p>Look at the illustrative overview and browse the sample notices, events and resource listings.</p></article>
          <article className="roadmap-card"><span className="roadmap-card-number">2</span><h3>Add or remove examples</h3><p>Try adding a sample notice or event and removing an item. Changes are saved in this browser only.</p></article>
          <article className="roadmap-card"><span className="roadmap-card-number">3</span><h3>Restore the examples</h3><p>Use Restore sample content in the administrator overview to return to the original examples.</p></article>
        </div>
      </section>

      <section className="roadmap-principles">
        <p className="roadmap-eyebrow">PLEASE KEEP THE DEMO SAFE</p>
        <h2>Fictional information <em>only.</em></h2>
        <div className="roadmap-principle-grid">
          <article><span>01</span><h3>No real personal data</h3><p>Do not enter names, contact details, membership records, pastoral matters, children's information or financial details.</p></article>
          <article><span>02</span><h3>Browser-local changes</h3><p>Sample edits remain in your browser profile. They are not sent to NOVARA or shared with a church.</p></article>
          <article><span>03</span><h3>Not a live service</h3><p>The demo does not provide production accounts, verified membership, shared church records or operational notifications.</p></article>
        </div>
      </section>

      <footer className="roadmap-footer">
        <p>Need to return to the demo? Use the button below.</p>
        <Link href="/roadmap">View roadmap &amp; ideas</Link>
        <Link href="/">← Back to NOVARA demonstration</Link>
      </footer>
    </main>
  );
}
