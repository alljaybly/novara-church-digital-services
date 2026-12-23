"use client";

import { useMemo, useState } from "react";

type Notice = { id: number; category: string; title: string; detail: string; date: string };

const initialNotices: Notice[] = [
  { id: 1, category: "WORSHIP", title: "Sunday worship gathering", detail: "Join the congregation for worship, fellowship and reflection.", date: "Sunday · 10:00" },
  { id: 2, category: "COMMUNITY", title: "Winter warmth collection", detail: "A sample community initiative. Bring clean blankets or warm clothing to the collection point.", date: "Saturday · 09:00–12:00" },
  { id: 3, category: "RESOURCES", title: "This week's service programme", detail: "The programme and approved notices are available in the member resource area.", date: "Updated this week" }
];

const events = [
  { day: "SUN", date: "28", month: "DEC", title: "Sunday worship", time: "10:00 · Main sanctuary", kind: "Worship" },
  { day: "WED", date: "31", month: "DEC", title: "Year-end reflection", time: "18:30 · Main sanctuary", kind: "Gathering" },
  { day: "SAT", date: "03", month: "JAN", title: "Community care morning", time: "09:00 · Community hall", kind: "Community" }
];

const resources = [
  { icon: "✧", title: "Service programme", detail: "Order of service and weekly information", tag: "PDF · SAMPLE" },
  { icon: "♫", title: "Hymn and choir resources", detail: "Approved music and choir information", tag: "RESOURCE LIBRARY" },
  { icon: "▤", title: "Bible study notes", detail: "Study material shared by your congregation", tag: "STUDY" }
];

export default function DemoClient() {
  const [view, setView] = useState<"visitor" | "member" | "admin">("visitor");
  const [activeSection, setActiveSection] = useState("Overview");
  const [selectedNotice, setSelectedNotice] = useState<Notice | null>(null);
  const [query, setQuery] = useState("");
  const [notices, setNotices] = useState(initialNotices);
  const [showAdd, setShowAdd] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newDetail, setNewDetail] = useState("");
  const [largeText, setLargeText] = useState(false);
  const [contrast, setContrast] = useState(false);
  const [noticeSaved, setNoticeSaved] = useState(false);

  const filteredNotices = useMemo(() => notices.filter((item) =>
    (item.title + " " + item.detail + " " + item.category).toLowerCase().includes(query.toLowerCase())
  ), [notices, query]);

  function addNotice() {
    if (!newTitle.trim() || !newDetail.trim()) return;
    setNotices((current) => [{ id: Date.now(), category: "NEW NOTICE", title: newTitle.trim(), detail: newDetail.trim(), date: "Just added · Demo only" }, ...current]);
    setNewTitle("");
    setNewDetail("");
    setShowAdd(false);
    setNoticeSaved(true);
    window.setTimeout(() => setNoticeSaved(false), 3000);
  }

  const sections = view === "admin"
    ? ["Overview", "Notices", "Events", "Resources", "People"]
    : view === "member"
      ? ["Overview", "Notices", "Events", "Resources", "My profile"]
      : ["Welcome", "Notices", "Events", "Resources"];

  function chooseView(next: "visitor" | "member" | "admin") {
    setView(next);
    setActiveSection("Overview");
    setSelectedNotice(null);
  }

  return (
    <main className={`novara-app ${largeText ? "large-text" : ""} ${contrast ? "high-contrast" : ""}`}>
      <div className="demo-ribbon"><span className="demo-dot" /> INTERACTIVE PILOT DEMONSTRATION <span className="ribbon-divider">·</span> Sample data only — no real member records</div>
      <header className="app-header">
        <a className="app-brand" href="#top" onClick={() => chooseView("visitor")} aria-label="NOVARA home">
          <span className="app-brand-mark">N</span><span>NOVARA <small>CONNECT</small></span>
        </a>
        <nav className="app-nav" aria-label="Main navigation">
          {sections.map((section) => <button key={section} className={activeSection === section ? "nav-active" : ""} onClick={() => { setActiveSection(section); setSelectedNotice(null); }}>{section}</button>)}
        </nav>
        <div className="header-tools">
          <button className="tool-button" onClick={() => setLargeText((v) => !v)} aria-pressed={largeText} title="Toggle larger text">A<span>+</span></button>
          <button className="tool-button contrast-tool" onClick={() => setContrast((v) => !v)} aria-pressed={contrast} title="Toggle high contrast">◐</button>
          <button className="profile-button" onClick={() => chooseView(view === "member" ? "visitor" : "member")}>{view === "member" ? "Member preview" : "Explore member view"} <span>↗</span></button>
        </div>
      </header>

      <div className="view-switcher" role="group" aria-label="Choose demonstration view">
        <span>PREVIEW AS</span>
        <button className={view === "visitor" ? "selected" : ""} onClick={() => chooseView("visitor")}>Visitor</button>
        <button className={view === "member" ? "selected" : ""} onClick={() => chooseView("member")}>Member</button>
        <button className={view === "admin" ? "selected" : ""} onClick={() => chooseView("admin")}>Church administrator</button>
      </div>

      {view === "visitor" && (
        <>
          <section className="welcome-hero" id="top">
            <div className="welcome-hero-copy">
              <p className="eyebrow"><span /> A COMMUNITY THAT STAYS CONNECTED</p>
              <h1>Faith, fellowship<br />and <em>connection.</em></h1>
              <p className="hero-lead">A welcoming digital home for your congregation — bringing people, service information, community news and trusted resources together.</p>
              <div className="hero-buttons">
                <button className="primary-action" onClick={() => { setActiveSection("Events"); document.getElementById("demo-workspace")?.scrollIntoView({ behavior: "smooth" }); }}>Explore what's on <span>→</span></button>
                <button className="quiet-action" onClick={() => chooseView("member")}>See the member experience</button>
              </div>
              <div className="trust-note"><span>✦</span> For members, visitors and travelling members alike.</div>
            </div>
            <div className="welcome-art">
              <div className="art-ring ring-a" /><div className="art-ring ring-b" /><div className="art-glow" />
              <div className="art-symbol">✝</div><div className="art-land land-a" /><div className="art-land land-b" />
              <div className="art-message"><small>TOGETHER</small><strong>We belong.</strong></div>
              <div className="art-floating-card"><span>✧</span><div><strong>One community</strong><small>Connected in faith</small></div></div>
            </div>
          </section>
          <section className="quick-stats">
            <div><strong>One place</strong><span>for congregation news</span></div><div><strong>Clear information</strong><span>for every generation</span></div><div><strong>Connected people</strong><span>wherever life takes them</span></div>
          </section>
        </>
      )}

      {view === "member" && (
        <section className="dashboard-intro" id="top">
          <div><p className="eyebrow">MEMBER SPACE · DEMO PREVIEW</p><h1>Welcome back,<br /><em>Alex.</em></h1><p className="hero-lead">Your congregation's latest updates, service information and shared resources — together in one place.</p></div>
          <div className="member-welcome-card"><span className="welcome-avatar">A</span><div><small>DEMO MEMBER ACCOUNT</small><strong>Alex Morgan</strong><span>Central Congregation · Sample profile</span></div><span className="online-mark" /></div>
        </section>
      )}

      {view === "admin" && (
        <section className="dashboard-intro admin-intro" id="top">
          <div><p className="eyebrow">CHURCH ADMINISTRATION · DEMO PREVIEW</p><h1>Good day,<br /><em>administrator.</em></h1><p className="hero-lead">A practical overview of congregation communications and activity. All figures and changes here are demonstration data.</p></div>
          <div className="admin-status-card"><span className="status-icon">✧</span><div><small>DEMONSTRATION WORKSPACE</small><strong>Central Congregation</strong><span>Local preview · Changes are not saved to a server</span></div></div>
        </section>
      )}

      <section className="workspace" id="demo-workspace">
        <div className="workspace-heading">
          <div><p className="eyebrow">{view === "admin" ? "MANAGE YOUR COMMUNITY" : view === "member" ? "YOUR CONGREGATION" : "STAY IN THE LOOP"}</p><h2>{activeSection === "Overview" || activeSection === "Welcome" ? (view === "admin" ? "Congregation " : "Community ") : ""}<em>{activeSection === "Overview" ? (view === "admin" ? "overview" : view === "member" ? "at a glance" : "updates") : activeSection}</em></h2></div>
          <div className="workspace-caption">A live, clickable product preview</div>
        </div>

        {(activeSection === "Overview" || activeSection === "Welcome") && (
          <div className="overview-grid">
            <article className="panel feature-panel">
              <div className="panel-topline"><span className="panel-kicker">UP NEXT</span><span className="soft-tag">CONGREGATION CALENDAR</span></div>
              <div className="featured-event"><div className="event-date"><strong>28</strong><span>DEC</span></div><div><h3>Sunday worship gathering</h3><p>Sunday · 10:00 · Main sanctuary</p><span className="event-description">Worship, fellowship and a time to reflect together.</span></div></div>
              <button className="inline-link" onClick={() => setActiveSection("Events")}>View all upcoming events <span>→</span></button>
            </article>
            <article className="panel notice-panel">
              <div className="panel-topline"><span className="panel-kicker">LATEST NOTICE</span><span className="notice-indicator">● Updated</span></div>
              <h3>{notices[0]?.title}</h3><p>{notices[0]?.detail}</p>
              <button className="inline-link" onClick={() => setSelectedNotice(notices[0] ?? null)}>Read notice <span>→</span></button>
            </article>
            <article className="panel resource-panel">
              <div className="panel-topline"><span className="panel-kicker">SHARED RESOURCES</span><span className="resource-symbol">▤</span></div>
              <h3>Useful information, together.</h3><p>Find programmes, study material and approved congregation resources.</p>
              <button className="inline-link" onClick={() => setActiveSection("Resources")}>Browse resources <span>→</span></button>
            </article>
          </div>
        )}

        {activeSection === "Notices" && (
          <div className="content-panel">
            <div className="list-toolbar"><div><h3>Congregation notices</h3><p>Announcements and information shared with the community.</p></div><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search notices…" aria-label="Search notices" /></div>
            {view === "admin" && <div className="admin-toolbar"><span>ADMINISTRATOR TOOLS · LOCAL DEMO</span><button className="primary-action small-action" onClick={() => setShowAdd((v) => !v)}>{showAdd ? "Close" : "+ Add a notice"}</button></div>}
            {noticeSaved && <p className="success-note" role="status">Your sample notice has been added to this preview.</p>}
            {showAdd && <div className="add-notice-form"><label>Notice title<input value={newTitle} onChange={(e) => setNewTitle(e.target.value)} placeholder="e.g. Congregation update" /></label><label>Details<textarea value={newDetail} onChange={(e) => setNewDetail(e.target.value)} placeholder="Write a short announcement…" rows={3} /></label><button className="primary-action small-action" onClick={addNotice}>Add to demo noticeboard</button></div>}
            <div className="notice-list">{filteredNotices.map((notice) => <button className="notice-row" key={notice.id} onClick={() => setSelectedNotice(notice)}><span className="notice-category">{notice.category}</span><span className="notice-row-main"><strong>{notice.title}</strong><small>{notice.detail}</small></span><span className="notice-date">{notice.date}</span><span className="row-arrow">↗</span></button>)}{filteredNotices.length === 0 && <p className="empty-state">No notices match that search. Try another word.</p>}</div>
          </div>
        )}

        {activeSection === "Events" && (
          <div className="event-list">{events.map((event) => <article className="event-row" key={event.title}><div className="event-date"><strong>{event.date}</strong><span>{event.month}</span></div><div className="event-info"><span className="event-kind">{event.kind}</span><h3>{event.title}</h3><p>{event.time}</p></div><span className="event-arrow">↗</span></article>)}</div>
        )}

        {activeSection === "Resources" && (
          <div className="resource-grid">{resources.map((resource) => <article className="resource-card" key={resource.title}><span className="resource-icon">{resource.icon}</span><span className="resource-tag">{resource.tag}</span><h3>{resource.title}</h3><p>{resource.detail}</p><button className="inline-link" onClick={() => setSelectedNotice({ id: 99, category: "SAMPLE RESOURCE", title: resource.title, detail: resource.detail + ". This is a placeholder resource in the interactive pilot; no document is attached yet.", date: "Preview only" })}>View details <span>→</span></button></article>)}</div>
        )}

        {activeSection === "My profile" && (
          <div className="content-panel profile-panel"><span className="welcome-avatar">A</span><div><p className="eyebrow">SAMPLE MEMBER PROFILE</p><h3>Alex Morgan</h3><p>Central Congregation</p><p className="profile-note">In the real application, members will be able to review permitted profile details and manage communication preferences. This preview uses fictional information only.</p></div></div>
        )}

        {activeSection === "People" && (
          <div className="admin-metrics"><article><span>REGISTERED MEMBERS</span><strong>248</strong><small>Illustrative sample figure</small></article><article><span>ACTIVE NOTICES</span><strong>{notices.length}</strong><small>Local demo noticeboard</small></article><article><span>UPCOMING EVENTS</span><strong>3</strong><small>Illustrative calendar</small></article><article><span>ADMIN ACCESS</span><strong>Role-based</strong><small>Permissions planned for real accounts</small></article></div>
        )}
      </section>

      {view === "admin" && activeSection === "Overview" && (
        <section className="admin-summary"><div><p className="eyebrow">ADMIN QUICK VIEW</p><h2>Simple tools for <em>clear communication.</em></h2></div><div className="admin-shortcuts"><button onClick={() => setActiveSection("Notices")}>＋ Create and manage notices <span>→</span></button><button onClick={() => setActiveSection("Events")}>▦ Review congregation events <span>→</span></button><button onClick={() => setActiveSection("People")}>♧ View people and roles <span>→</span></button></div></section>
      )}

      {view === "member" && activeSection === "Overview" && (
        <section className="member-shortcuts"><button onClick={() => setActiveSection("Notices")}><span>01</span><strong>Congregation notices</strong><small>Keep up with the latest news</small><b>→</b></button><button onClick={() => setActiveSection("Events")}><span>02</span><strong>Services and events</strong><small>See what's coming up</small><b>→</b></button><button onClick={() => setActiveSection("Resources")}><span>03</span><strong>Shared resources</strong><small>Find useful information</small><b>→</b></button></section>
      )}

      <section className="demo-boundary"><span>ⓘ</span><p><strong>What this demonstration does:</strong> lets you explore visitor, member and administrator screens, search sample notices and try adding a notice. <strong>What it does not do yet:</strong> create real accounts, store data securely, send messages or notifications, or manage actual church records. Those require the next backend, identity and security build.</p></section>

      {selectedNotice && <div className="modal-backdrop" role="presentation" onClick={() => setSelectedNotice(null)}><section className="notice-modal" role="dialog" aria-modal="true" aria-labelledby="modal-title" onClick={(e) => e.stopPropagation()}><button className="modal-close" onClick={() => setSelectedNotice(null)} aria-label="Close notice">×</button><p className="eyebrow">{selectedNotice.category}</p><h2 id="modal-title">{selectedNotice.title}</h2><p>{selectedNotice.detail}</p><span>{selectedNotice.date}</span><button className="primary-action small-action" onClick={() => setSelectedNotice(null)}>Close</button></section></div>}

      <footer className="app-footer"><a className="app-brand" href="#top"><span className="app-brand-mark">N</span><span>NOVARA <small>CONNECT</small></span></a><p>Designed to help communities stay connected.</p><span>© 2026 NOVARA · Interactive pilot</span></footer>
    </main>
  );
}
