const notices = [
  {
    category: "THIS WEEK",
    title: "Sunday worship gathering",
    detail: "A place for worship, fellowship and reflection.",
    date: "Sunday · 10:00"
  },
  {
    category: "COMMUNITY",
    title: "Community connection",
    detail: "Updates and opportunities to support one another.",
    date: "Details to be confirmed"
  },
  {
    category: "RESOURCES",
    title: "Service programme",
    detail: "The latest approved programme will appear here.",
    date: "Pilot preview"
  }
];

export default function Home() {
  return (
    <main>
      <div className="announcement">
        <span className="demo-pill">PILOT PREVIEW</span>
        <span>A first look at NOVARA Congregation Connect</span>
      </div>

      <header className="site-header">
        <a className="brand" href="#" aria-label="NOVARA home">
          <span className="brand-mark">N</span>
          <span>NOVARA<span className="brand-light"> CONNECT</span></span>
        </a>
        <nav aria-label="Main navigation">
          <a href="#welcome">Welcome</a>
          <a href="#notices">What's on</a>
          <a href="#about">About</a>
        </nav>
        <a className="member-link" href="#member-access">Member access <span aria-hidden="true">↗</span></a>
      </header>

      <section className="hero" id="welcome">
        <div className="hero-copy">
          <p className="eyebrow"><span /> A COMMUNITY THAT STAYS CONNECTED</p>
          <h1>Faith, fellowship<br />and <em>connection.</em></h1>
          <p className="hero-intro">
            Your congregation's digital home — bringing people, news,
            service information and helpful resources together.
          </p>
          <div className="hero-actions">
            <a className="button button-primary" href="#notices">Explore the community <span>→</span></a>
            <a className="text-link" href="#about">Discover NOVARA</a>
          </div>
          <div className="hero-note"><span className="note-icon">✦</span> A welcoming place for members and visitors alike.</div>
        </div>
        <div className="hero-art" aria-label="Abstract illustration of a welcoming community">
          <div className="art-orbit orbit-one" />
          <div className="art-orbit orbit-two" />
          <div className="art-sun" />
          <div className="art-cross">✝</div>
          <div className="art-hill hill-back" />
          <div className="art-hill hill-front" />
          <div className="art-caption"><span>TOGETHER</span><strong>We belong.</strong></div>
        </div>
      </section>

      <section className="welcome-strip" id="about">
        <div>
          <p className="eyebrow">WELCOME</p>
          <h2>A place to belong,<br /><em>wherever you are.</em></h2>
        </div>
        <p className="welcome-copy">
          Find service information, stay up to date with congregation notices
          and discover approved resources. NOVARA is being designed to make
          church communication simpler, clearer and more accessible.
        </p>
      </section>

      <section className="updates" id="notices">
        <div className="section-heading">
          <div><p className="eyebrow">STAY IN THE LOOP</p><h2>Community <em>updates</em></h2></div>
          <span className="section-side-note">A sample of what your congregation can share.</span>
        </div>
        <div className="notice-grid">
          {notices.map((notice) => (
            <article className="notice-card" key={notice.title}>
              <p className="card-category">{notice.category}</p>
              <h3>{notice.title}</h3>
              <p className="card-detail">{notice.detail}</p>
              <div className="card-date">{notice.date}</div>
            </article>
          ))}
        </div>
      </section>

      <section className="member-banner" id="member-access">
        <div><p className="eyebrow">FOR CONGREGATION MEMBERS</p><h2>Your community,<br /><em>closer than ever.</em></h2></div>
        <div className="member-banner-right">
          <p>Member accounts and secure access are part of the pilot plan. Sign-in will be enabled after identity, verification and privacy controls are implemented and tested.</p>
          <span className="coming-soon">MEMBER ACCESS · COMING IN A LATER BUILD</span>
        </div>
      </section>

      <footer className="footer">
        <a className="brand footer-brand" href="#"><span className="brand-mark">N</span><span>NOVARA<span className="brand-light"> CONNECT</span></span></a>
        <p>Designed to help communities stay connected.</p>
        <span>© {new Date().getFullYear()} NOVARA · Pilot preview</span>
      </footer>
    </main>
  );
}
