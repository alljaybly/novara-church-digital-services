import Link from "next/link";

export const metadata = {
  title: "NOVARA Roadmap & Ideas",
  description: "The direction, priorities and development stages for NOVARA Congregation Connect."
};

const stages = [
  {
    number: "01",
    title: "A clear digital welcome",
    status: "DEMONSTRATION AVAILABLE",
    detail: "Public congregation information, welcome content, notices, events, service programmes and approved resource listings."
  },
  {
    number: "02",
    title: "Trusted member access",
    status: "IN DEVELOPMENT",
    detail: "Invitation-led accounts, membership verification, profiles and permissions governed by each participating congregation."
  },
  {
    number: "03",
    title: "Everyday congregation communication",
    status: "PLANNED",
    detail: "Reliable notices, event information, reminders and practical tools that help members stay informed."
  },
  {
    number: "04",
    title: "A wider church community",
    status: "FUTURE DIRECTION",
    detail: "Carefully governed resources and opportunities that can support visitors, travelling members and authorised church networks."
  }
];

export default function RoadmapPage() {
  return (
    <main className="roadmap-page">
      <header className="roadmap-header">
        <Link className="roadmap-brand" href="/">
          <span className="app-brand-mark">N</span>
          <span>NOVARA <small>CONNECT</small></span>
        </Link>
        <nav aria-label="Roadmap navigation">
          <Link href="/">Demonstration</Link>
          <Link href="/guide">Quick start guide</Link>
          <Link className="roadmap-nav-current" href="/roadmap" aria-current="page">Roadmap &amp; Ideas</Link>
        </nav>
        <Link className="roadmap-primary-link" href="/">← Back to demonstration</Link>
      </header>

      <section className="roadmap-hero">
        <div className="roadmap-hero-copy">
          <p className="roadmap-eyebrow"><span /> THE DIRECTION WE ARE BUILDING TOWARDS</p>
          <h1>A more connected<br /><em>church community.</em></h1>
          <p className="roadmap-lead">
            NOVARA is being developed as a practical digital companion for congregations:
            easier access to trusted information, clearer communication and useful tools
            for church life.
          </p>
          <p className="roadmap-disclaimer">
            This roadmap describes direction and priorities, not guaranteed delivery dates.
            Features become available only when they are built, tested and approved for use.
          </p>
          <Link className="roadmap-primary-link" href="/guide">Explore the demonstration guide <span>→</span></Link>
        </div>
        <div className="roadmap-hero-art" aria-hidden="true">
          <div className="roadmap-art-ring roadmap-art-ring-one" />
          <div className="roadmap-art-ring roadmap-art-ring-two" />
          <div className="roadmap-art-sun" />
          <div className="roadmap-art-cross">✝</div>
          <div className="roadmap-art-hill roadmap-art-hill-back" />
          <div className="roadmap-art-hill roadmap-art-hill-front" />
          <span className="roadmap-art-caption">BUILT AROUND COMMUNITY</span>
        </div>
      </section>

      <section className="roadmap-current">
        <span className="roadmap-current-marker">NOW</span>
        <div>
          <p className="roadmap-eyebrow">CURRENT PUBLIC EXPERIENCE</p>
          <h2>Explore the fictional-data demonstration</h2>
          <p>The live site currently offers visitor, sample-member and administrator-preview journeys. Sample edits stay in your browser and are not connected to a live church database.</p>
        </div>
        <Link className="roadmap-current-link" href="/">Open demonstration <span>→</span></Link>
      </section>

      <section className="roadmap-section roadmap-planned">
        <div className="roadmap-section-heading">
          <div>
            <p className="roadmap-eyebrow">PRODUCT DEVELOPMENT</p>
            <h2>What we are working <em>towards.</em></h2>
          </div>
          <p>Priorities will be refined through conversations with churches. No church should rely on a planned item as an available service.</p>
        </div>
        <div className="roadmap-card-grid">
          {stages.map((stage) => (
            <article className="roadmap-card" key={stage.number}>
              <span className="roadmap-card-number">{stage.number}</span>
              <p className="roadmap-eyebrow">{stage.status}</p>
              <h3>{stage.title}</h3>
              <p>{stage.detail}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="roadmap-principles">
        <p className="roadmap-eyebrow">GUIDING PRINCIPLES</p>
        <h2>Technology should serve <em>the congregation.</em></h2>
        <div className="roadmap-principle-grid">
          <article><span>01</span><h3>Church control</h3><p>Each church should control its own information, local policies and authorised users.</p></article>
          <article><span>02</span><h3>Privacy by design</h3><p>Personal and pastoral information must be protected with clear purpose and strict access.</p></article>
          <article><span>03</span><h3>Accessible to all</h3><p>Clear language, responsive layouts and inclusive access are core product requirements.</p></article>
        </div>
      </section>

      <section className="roadmap-section roadmap-considering">
        <div className="roadmap-section-heading">
          <div>
            <p className="roadmap-eyebrow">IDEAS TO EXPLORE WITH CHURCHES</p>
            <h2>Possible future <em>directions.</em></h2>
          </div>
          <p>These are discussion topics only. They are not committed features or part of the current public demo.</p>
        </div>
        <div className="roadmap-card-grid">
          <article className="roadmap-card"><span className="roadmap-card-number">A</span><h3>Multilingual experiences</h3><p>Support for congregations and members across languages and locations.</p></article>
          <article className="roadmap-card"><span className="roadmap-card-number">B</span><h3>Church-approved opportunities</h3><p>Authorised ways to share community service, volunteering and employment opportunities.</p></article>
          <article className="roadmap-card"><span className="roadmap-card-number">C</span><h3>Carefully governed assistance</h3><p>Potential support pathways designed with privacy, safeguarding and church oversight.</p></article>
        </div>
      </section>

      <footer className="roadmap-footer">
        <p>© 2027 NOVARA · Roadmap subject to discovery, review and readiness.</p>
        <Link href="/guide">Read the quick start guide</Link>
        <Link href="/">← Back to NOVARA demonstration</Link>
      </footer>
    </main>
  );
}
