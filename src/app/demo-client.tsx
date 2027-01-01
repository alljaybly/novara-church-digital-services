"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

type Notice = { id: string; category: string; title: string; detail: string; date: string };
type Event = { id: string; date: string; time: string; title: string; location: string; kind: string; detail: string };
type Resource = { id: string; icon: string; title: string; detail: string; tag: string };
type DemoContent = { notices: Notice[]; events: Event[]; resources: Resource[] };
type Detail = { category: string; title: string; detail: string; date?: string };
type DemoView = "visitor" | "member" | "admin";

const STORAGE_KEY = "novara-congregation-demo-v1";

const initialContent: DemoContent = {
  notices: [
    { id: "notice-worship", category: "WORSHIP", title: "Sunday worship gathering", detail: "Join us for worship, a message of hope and time to share refreshments with neighbours afterwards.", date: "This week · Central Congregation" },
    { id: "notice-care", category: "COMMUNITY", title: "Community pantry collection", detail: "We are collecting unopened pantry staples for local families. Donations can be left in the welcome area.", date: "Saturday · 09:00–12:00" },
    { id: "notice-study", category: "GROUPS", title: "Midweek Bible study", detail: "A relaxed evening of scripture, conversation and prayer. Newcomers are always welcome.", date: "Wednesdays · 18:30" }
  ],
  events: [
    { id: "event-worship", date: "2027-01-03", time: "10:00", title: "Sunday worship", location: "Main sanctuary", kind: "Worship", detail: "A welcoming weekly service with refreshments and fellowship afterwards." },
    { id: "event-study", date: "2027-01-06", time: "18:30", title: "Midweek Bible study", location: "Community room", kind: "Gathering", detail: "Bring your questions for a friendly shared study." },
    { id: "event-care", date: "2027-01-09", time: "09:00", title: "Community care morning", location: "Church hall", kind: "Community", detail: "Help sort donations and prepare pantry parcels together." }
  ],
  resources: [
    { id: "resource-programme", icon: "✧", title: "Service programme", detail: "A sample order of service and weekly congregation information.", tag: "SAMPLE · NO FILE ATTACHED" },
    { id: "resource-choir", icon: "♫", title: "Choir and music notes", detail: "Information for the congregation choir and upcoming music rehearsals.", tag: "MUSIC" },
    { id: "resource-study", icon: "▤", title: "Bible study guide", detail: "A sample guide for this week's shared study and reflection.", tag: "STUDY" }
  ]
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isNotice(value: unknown): value is Notice {
  return isRecord(value) && ["id", "category", "title", "detail", "date"].every((key) => typeof value[key] === "string");
}

function isEvent(value: unknown): value is Event {
  return isRecord(value) && ["id", "date", "time", "title", "location", "kind", "detail"].every((key) => typeof value[key] === "string");
}

function isResource(value: unknown): value is Resource {
  return isRecord(value) && ["id", "icon", "title", "detail", "tag"].every((key) => typeof value[key] === "string");
}

function isDemoContent(value: unknown): value is DemoContent {
  return isRecord(value)
    && Array.isArray(value.notices) && value.notices.every(isNotice)
    && Array.isArray(value.events) && value.events.every(isEvent)
    && Array.isArray(value.resources) && value.resources.every(isResource);
}

function formatEventDate(date: string) {
  return new Intl.DateTimeFormat("en", { weekday: "short", day: "numeric", month: "short" }).format(new Date(`${date}T12:00:00`));
}

export default function DemoClient() {
  const [view, setView] = useState<DemoView>("visitor");
  const [activeSection, setActiveSection] = useState("Overview");
  const [selectedItem, setSelectedItem] = useState<Detail | null>(null);
  const [query, setQuery] = useState("");
  const [content, setContent] = useState(initialContent);
  const [storageReady, setStorageReady] = useState(false);
  const [storageWritable, setStorageWritable] = useState(true);
  const [saveMessage, setSaveMessage] = useState("Loading this browser's demonstration workspace…");
  const [showForm, setShowForm] = useState(false);
  const [largeText, setLargeText] = useState(false);
  const [contrast, setContrast] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newDetail, setNewDetail] = useState("");
  const [newEventTitle, setNewEventTitle] = useState("");
  const [newEventDate, setNewEventDate] = useState("");
  const [newEventTime, setNewEventTime] = useState("");
  const [newEventLocation, setNewEventLocation] = useState("");
  const [newResourceTitle, setNewResourceTitle] = useState("");
  const [newResourceDetail, setNewResourceDetail] = useState("");

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed: unknown = JSON.parse(stored);
        if (!isDemoContent(parsed)) {
          setStorageWritable(false);
          setSaveMessage("Saved browser data could not be read. Sample content is shown; edits will last only until you leave this page.");
        } else {
          setContent(parsed);
          setSaveMessage("Your browser's saved demonstration workspace is ready.");
        }
      } else {
        setSaveMessage("Sample workspace ready. Administrator edits save in this browser only.");
      }
    } catch {
      setStorageWritable(false);
      setSaveMessage("Browser storage is unavailable. You can still explore; edits will last only until you leave this page.");
    } finally {
      setStorageReady(true);
    }
  }, []);

  const filteredNotices = useMemo(() => content.notices.filter((item) =>
    `${item.title} ${item.detail} ${item.category}`.toLowerCase().includes(query.trim().toLowerCase())
  ), [content.notices, query]);

  const sections = view === "admin"
    ? ["Overview", "Notices", "Events", "Resources", "People"]
    : view === "member"
      ? ["Overview", "Notices", "Events", "Resources", "My profile"]
      : ["Welcome", "Notices", "Events", "Resources"];

  function chooseView(next: DemoView) {
    setView(next);
    setActiveSection("Overview");
    setSelectedItem(null);
    setShowForm(false);
    setQuery("");
  }

  function updateContent(next: DemoContent, message: string) {
    setContent(next);
    if (!storageWritable) {
      setSaveMessage("Changed in this page only. Browser storage is unavailable; this change is not saved.");
      return;
    }
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      setSaveMessage(message);
    } catch {
      setStorageWritable(false);
      setSaveMessage("Changed in this page only. Browser storage could not save it; this change is not saved.");
    }
  }

  function addNotice(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!newTitle.trim() || !newDetail.trim()) return;
    const next = {
      ...content,
      notices: [{ id: crypto.randomUUID(), category: "CONGREGATION", title: newTitle.trim(), detail: newDetail.trim(), date: "Added in the browser demo" }, ...content.notices]
    };
    updateContent(next, "Notice added to this browser's demonstration workspace only.");
    setNewTitle("");
    setNewDetail("");
    setShowForm(false);
  }

  function addEvent(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!newEventTitle.trim() || !newEventDate || !newEventTime || !newEventLocation.trim()) return;
    const next: DemoContent = {
      ...content,
      events: [...content.events, {
        id: crypto.randomUUID(),
        date: newEventDate,
        time: newEventTime,
        title: newEventTitle.trim(),
        location: newEventLocation.trim(),
        kind: "Congregation",
        detail: "Added as sample content in this local demonstration."
      }].sort((first, second) => first.date.localeCompare(second.date) || first.time.localeCompare(second.time))
    };
    updateContent(next, "Event added to this browser's demonstration workspace only.");
    setNewEventTitle("");
    setNewEventDate("");
    setNewEventTime("");
    setNewEventLocation("");
    setShowForm(false);
  }

  function addResource(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!newResourceTitle.trim() || !newResourceDetail.trim()) return;
    const next = {
      ...content,
      resources: [...content.resources, {
        id: crypto.randomUUID(),
        icon: "✧",
        title: newResourceTitle.trim(),
        detail: newResourceDetail.trim(),
        tag: "LOCAL DEMO · NO FILE ATTACHED"
      }]
    };
    updateContent(next, "Resource added to this browser's demonstration workspace only.");
    setNewResourceTitle("");
    setNewResourceDetail("");
    setShowForm(false);
  }

  function resetContent() {
    updateContent(initialContent, "Sample workspace restored in this browser only.");
    setShowForm(false);
    setQuery("");
  }

  const upcomingEvent = content.events[0];
  const latestNotice = content.notices[0];
  const isOverview = activeSection === "Overview" || activeSection === "Welcome";
  const sectionHeading = activeSection === "Welcome"
    ? "updates"
    : activeSection === "Overview"
      ? view === "admin" ? "overview" : view === "member" ? "at a glance" : "updates"
      : activeSection;
  const sectionPrefix = isOverview
    ? view === "admin" ? "Congregation " : view === "member" ? "Your congregation " : "Community "
    : "";

  return (
    <main className={`novara-app ${largeText ? "large-text" : ""} ${contrast ? "high-contrast" : ""}`}>
      <div className="demo-ribbon"><span className="demo-dot" /> INTERACTIVE PRODUCT DEMONSTRATION <span className="ribbon-divider">·</span> Fictional congregation and member data</div>
      <header className="app-header">
        <a className="app-brand" href="#top" onClick={() => chooseView("visitor")} aria-label="NOVARA home">
          <span className="app-brand-mark">N</span><span>NOVARA <small>CONNECT</small></span>
        </a>
        <nav className="app-nav" aria-label="Main navigation">
          {sections.map((section) => <button type="button" key={section} className={activeSection === section ? "nav-active" : ""} aria-current={activeSection === section ? "page" : undefined} onClick={() => { setActiveSection(section); setSelectedItem(null); setShowForm(false); }}>{section}</button>)}
          <Link className="app-nav-roadmap" href="/guide">Quick start</Link><Link className="app-nav-roadmap" href="/roadmap">Roadmap &amp; Ideas</Link>
        </nav>
        <div className="header-tools">
          <button type="button" className="tool-button" onClick={() => setLargeText((value) => !value)} aria-pressed={largeText} aria-label="Toggle larger text">A<span>+</span></button>
          <button type="button" className="tool-button contrast-tool" onClick={() => setContrast((value) => !value)} aria-pressed={contrast} aria-label="Toggle higher contrast">◐</button>
          <Link className="profile-button" href="/sign-in">Member sign in <span>↗</span></Link>
        </div>
      </header>

      <div className="view-switcher" role="group" aria-label="Choose a fictional demonstration view">
        <span>EXPLORE PREVIEW</span>
        <button type="button" className={view === "visitor" ? "selected" : ""} aria-pressed={view === "visitor"} onClick={() => chooseView("visitor")}>Visitor</button>
        <button type="button" className={view === "member" ? "selected" : ""} aria-pressed={view === "member"} onClick={() => chooseView("member")}>Sample member</button>
        <button type="button" className={view === "admin" ? "selected" : ""} aria-pressed={view === "admin"} onClick={() => chooseView("admin")}>Administrator preview</button>
      </div>

      {view === "visitor" && (
        <>
          <section className="welcome-hero" id="top">
            <div className="welcome-hero-copy">
              <p className="eyebrow"><span /> A COMMUNITY THAT STAYS CONNECTED</p>
              <h1>Faith, fellowship<br />and <em>connection.</em></h1>
              <p className="hero-lead">A welcoming digital home for Central Congregation — with service information, community news and shared resources in one easy place.</p>
              <div className="hero-buttons">
                <button type="button" className="primary-action" onClick={() => { setActiveSection("Events"); document.getElementById("demo-workspace")?.scrollIntoView({ behavior: "smooth" }); }}>Explore what's on <span>→</span></button>
                <button type="button" className="quiet-action" onClick={() => chooseView("member")}>Explore the sample member space</button>
              </div>
              <div className="trust-note"><span>✦</span> Visitors and members are welcome here.</div>
            </div>
            <div className="welcome-art" aria-hidden="true">
              <div className="art-ring ring-a" /><div className="art-ring ring-b" /><div className="art-glow" />
              <div className="art-symbol">✝</div><div className="art-land land-a" /><div className="art-land land-b" />
              <div className="art-message"><small>TOGETHER</small><strong>We belong.</strong></div>
              <div className="art-floating-card"><span>✧</span><div><strong>One community</strong><small>Connected in faith</small></div></div>
            </div>
          </section>
          <section className="quick-stats" aria-label="Community highlights">
            <div><strong>One place</strong><span>for congregation news</span></div><div><strong>Clear information</strong><span>for every generation</span></div><div><strong>Connected people</strong><span>wherever life takes them</span></div>
          </section>
        </>
      )}

      {view === "member" && (
        <section className="dashboard-intro" id="top">
          <div><p className="eyebrow">SAMPLE MEMBER SPACE · FICTIONAL PROFILE</p><h1>Welcome back,<br /><em>Alex.</em></h1><p className="hero-lead">Catch up on congregation notices, upcoming gatherings and shared resources. This is a fictional preview, not a signed-in account.</p><Link className="primary-action" href="/sign-in">Go to secure member sign in <span>→</span></Link></div>
          <div className="member-welcome-card"><span className="welcome-avatar">A</span><div><small>FICTIONAL DEMONSTRATION PROFILE</small><strong>Alex Morgan</strong><span>Central Congregation · Sample data</span></div></div>
        </section>
      )}

      {view === "admin" && (
        <section className="dashboard-intro admin-intro" id="top">
          <div><p className="eyebrow">CHURCH ADMINISTRATION · FICTIONAL PREVIEW</p><h1>Good day,<br /><em>administrator.</em></h1><p className="hero-lead">See how a congregation team could keep community information up to date. Preview controls are open to visitors and do not grant administrator access.</p></div>
          <div className="admin-status-card"><span className="status-icon">✧</span><div><small>LOCAL DEMONSTRATION WORKSPACE</small><strong>Central Congregation</strong><span>Browser-only changes · Not sent to a server</span></div></div>
        </section>
      )}

      <section className="workspace" id="demo-workspace">
        <div className="workspace-heading">
          <div><p className="eyebrow">{view === "admin" ? "MANAGE DEMONSTRATION CONTENT" : view === "member" ? "YOUR SAMPLE CONGREGATION" : "STAY IN THE LOOP"}</p><h2>{sectionPrefix}<em>{sectionHeading}</em></h2></div>
          <div className="workspace-caption">Fictional pilot · No real church records</div>
        </div>

        {isOverview && (
          <div className="overview-grid">
            <article className="panel feature-panel">
              <div className="panel-topline"><span className="panel-kicker">UP NEXT</span><span className="soft-tag">CONGREGATION CALENDAR</span></div>
              {upcomingEvent ? <div className="featured-event"><div className="event-date"><strong>{new Date(`${upcomingEvent.date}T12:00:00`).getDate()}</strong><span>{new Date(`${upcomingEvent.date}T12:00:00`).toLocaleString("en", { month: "short" }).toUpperCase()}</span></div><div><h3>{upcomingEvent.title}</h3><p>{formatEventDate(upcomingEvent.date)} · {upcomingEvent.time} · {upcomingEvent.location}</p><span className="event-description">{upcomingEvent.detail}</span></div></div> : <p className="empty-state">No upcoming events have been added yet.</p>}
              <button type="button" className="inline-link" onClick={() => setActiveSection("Events")}>View all upcoming events <span>→</span></button>
            </article>
            <article className="panel notice-panel">
              <div className="panel-topline"><span className="panel-kicker">LATEST NOTICE</span><span className="notice-indicator">● Community update</span></div>
              {latestNotice ? <><h3>{latestNotice.title}</h3><p>{latestNotice.detail}</p><button type="button" className="inline-link" onClick={() => setSelectedItem(latestNotice)}>Read notice <span>→</span></button></> : <p className="empty-state">There are no notices to show just now.</p>}
            </article>
            <article className="panel resource-panel">
              <div className="panel-topline"><span className="panel-kicker">SHARED RESOURCES</span><span className="resource-symbol">▤</span></div>
              <h3>Useful information, together.</h3><p>Browse sample programmes, study notes and congregation resources.</p>
              <button type="button" className="inline-link" onClick={() => setActiveSection("Resources")}>Browse resources <span>→</span></button>
            </article>
          </div>
        )}

        {activeSection === "Notices" && (
          <div className="content-panel">
            <div className="list-toolbar"><div><h3>Congregation notices</h3><p>Updates for members and visitors.</p></div><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search notices…" aria-label="Search notices" /></div>
            {view === "admin" && <div className="admin-toolbar"><span>LOCAL DEMO · SAVED IN THIS BROWSER ONLY</span><button type="button" className="primary-action small-action" disabled={!storageReady} onClick={() => setShowForm((value) => !value)}>{showForm ? "Close form" : "+ Add a notice"}</button></div>}
            {view === "admin" && showForm && <form className="add-notice-form" onSubmit={addNotice}><label>Notice title<input required maxLength={90} value={newTitle} onChange={(event) => setNewTitle(event.target.value)} placeholder="e.g. Congregation update" /></label><label>Details<textarea required maxLength={500} value={newDetail} onChange={(event) => setNewDetail(event.target.value)} placeholder="Share a helpful update…" rows={3} /></label><button type="submit" className="primary-action small-action" disabled={!storageReady}>Add notice</button></form>}
            <div className="notice-list">{filteredNotices.map((notice) => <article className="notice-row" key={notice.id}><button type="button" className="notice-row-open" onClick={() => setSelectedItem(notice)}><span className="notice-category">{notice.category}</span><span className="notice-row-main"><strong>{notice.title}</strong><small>{notice.detail}</small></span><span className="notice-date">{notice.date}</span><span className="row-arrow" aria-hidden="true">↗</span></button>{view === "admin" && <button type="button" className="demo-delete" disabled={!storageReady} onClick={() => updateContent({ ...content, notices: content.notices.filter((item) => item.id !== notice.id) }, "Notice removed from this browser's demonstration workspace only.")}>Remove</button>}</article>)}
              {filteredNotices.length === 0 && <p className="empty-state">{content.notices.length === 0 ? "No notices yet. The administrator preview can add the first one." : "No notices match that search. Try another word."}</p>}
            </div>
          </div>
        )}

        {activeSection === "Events" && (
          <div className="content-panel">
            {view === "admin" && <div className="admin-toolbar"><span>LOCAL DEMO · SAMPLE EVENTS ONLY</span><button type="button" className="primary-action small-action" disabled={!storageReady} onClick={() => setShowForm((value) => !value)}>{showForm ? "Close form" : "+ Add an event"}</button></div>}
            {view === "admin" && showForm && <form className="demo-content-form" onSubmit={addEvent}><label>Event name<input required maxLength={90} value={newEventTitle} onChange={(event) => setNewEventTitle(event.target.value)} placeholder="e.g. Community lunch" /></label><label>Date<input required type="date" value={newEventDate} onChange={(event) => setNewEventDate(event.target.value)} /></label><label>Start time<input required type="time" value={newEventTime} onChange={(event) => setNewEventTime(event.target.value)} /></label><label>Location<input required maxLength={100} value={newEventLocation} onChange={(event) => setNewEventLocation(event.target.value)} placeholder="e.g. Church hall" /></label><button type="submit" className="primary-action small-action" disabled={!storageReady}>Add event</button></form>}
            <div className="event-list">{content.events.map((event) => <article className="event-row" key={event.id}><div className="event-date"><strong>{new Date(`${event.date}T12:00:00`).getDate()}</strong><span>{new Date(`${event.date}T12:00:00`).toLocaleString("en", { month: "short" }).toUpperCase()}</span></div><div className="event-info"><span className="event-kind">{event.kind}</span><h3>{event.title}</h3><p>{formatEventDate(event.date)} · {event.time} · {event.location}</p><p>{event.detail}</p></div>{view === "admin" && <button type="button" className="demo-delete" disabled={!storageReady} onClick={() => updateContent({ ...content, events: content.events.filter((item) => item.id !== event.id) }, "Event removed from this browser's demonstration workspace only.")}>Remove</button>}</article>)}
              {content.events.length === 0 && <p className="empty-state">No events are scheduled. The administrator preview can add one.</p>}
            </div>
          </div>
        )}

        {activeSection === "Resources" && (
          <div className="content-panel">
            {view === "admin" && <div className="admin-toolbar"><span>LOCAL DEMO · NO REAL DOCUMENTS ARE STORED</span><button type="button" className="primary-action small-action" disabled={!storageReady} onClick={() => setShowForm((value) => !value)}>{showForm ? "Close form" : "+ Add a resource"}</button></div>}
            {view === "admin" && showForm && <form className="demo-content-form" onSubmit={addResource}><label>Resource name<input required maxLength={90} value={newResourceTitle} onChange={(event) => setNewResourceTitle(event.target.value)} placeholder="e.g. Welcome pack" /></label><label>Description<textarea required maxLength={400} value={newResourceDetail} onChange={(event) => setNewResourceDetail(event.target.value)} placeholder="Describe this sample resource…" rows={3} /></label><button type="submit" className="primary-action small-action" disabled={!storageReady}>Add resource</button></form>}
            <div className="resource-grid">{content.resources.map((resource) => <article className="resource-card" key={resource.id}><span className="resource-icon">{resource.icon}</span><span className="resource-tag">{resource.tag}</span><h3>{resource.title}</h3><p>{resource.detail}</p><button type="button" className="inline-link" onClick={() => setSelectedItem({ category: "SAMPLE RESOURCE", title: resource.title, detail: `${resource.detail} This is a demonstration listing; there is no document attached.`, date: "Preview only" })}>View details <span>→</span></button>{view === "admin" && <button type="button" className="demo-delete" disabled={!storageReady} onClick={() => updateContent({ ...content, resources: content.resources.filter((item) => item.id !== resource.id) }, "Resource removed from this browser's demonstration workspace only.")}>Remove resource</button>}</article>)}
              {content.resources.length === 0 && <p className="empty-state">No resources are listed. The administrator preview can add a sample listing.</p>}
            </div>
          </div>
        )}

        {activeSection === "My profile" && (
          <div className="content-panel profile-panel"><span className="welcome-avatar">A</span><div><p className="eyebrow">FICTIONAL MEMBER PROFILE</p><h3>Alex Morgan</h3><p>Central Congregation · Sample membership: Active</p><p className="profile-note">This sample profile contains no real person’s information. To access real membership information, use the secure sign-in and account journey.</p><Link className="inline-link" href="/sign-in">Go to secure member sign in <span>→</span></Link></div></div>
        )}

        {activeSection === "People" && (
          <div className="admin-metrics"><article><span>REGISTERED MEMBERS</span><strong>248</strong><small>Fictional illustrative figure</small></article><article><span>ACTIVE NOTICES</span><strong>{content.notices.length}</strong><small>Browser demonstration content</small></article><article><span>UPCOMING EVENTS</span><strong>{content.events.length}</strong><small>Fictional calendar entries</small></article><article><span>ACCESS CONTROL</span><strong>Protected</strong><small>Preview does not grant admin permissions</small></article></div>
        )}
      </section>

      {view === "admin" && isOverview && (
        <section className="admin-summary"><div><p className="eyebrow">ADMINISTRATOR PREVIEW</p><h2>Simple tools for <em>clear communication.</em></h2></div><div className="admin-shortcuts"><button type="button" onClick={() => setActiveSection("Notices")}>＋ Create and manage notices <span>→</span></button><button type="button" onClick={() => setActiveSection("Events")}>▦ Review and manage events <span>→</span></button><button type="button" onClick={() => setActiveSection("Resources")}>▤ Manage resource listings <span>→</span></button><button type="button" onClick={resetContent} disabled={!storageReady}>↺ Restore sample content <span>→</span></button></div></section>
      )}

      {view === "member" && isOverview && (
        <section className="member-shortcuts"><button type="button" onClick={() => setActiveSection("Notices")}><span>01</span><strong>Congregation notices</strong><small>Keep up with the latest news</small><b>→</b></button><button type="button" onClick={() => setActiveSection("Events")}><span>02</span><strong>Services and events</strong><small>See what's coming up</small><b>→</b></button><button type="button" onClick={() => setActiveSection("Resources")}><span>03</span><strong>Shared resources</strong><small>Find useful information</small><b>→</b></button><Link href="/account" className="member-account-link">Open secure membership account <span>→</span></Link></section>
      )}

      <section className="demo-boundary" aria-live="polite"><span>ⓘ</span><p><strong>{storageReady ? saveMessage : "Loading demonstration data…"}</strong> All congregation, people, notices, events and resources shown here are fictional. Admin preview edits are stored in this browser only (or only on this page if browser storage is unavailable); they are never sent to a server. Real member sign-in is a separate secure flow at <Link href="/sign-in">Member sign in</Link>; account membership information is available at <Link href="/account">My account</Link> after authentication. Demo view switches do not sign users in or grant permissions. Sample resources have no downloadable files.</p></section>

      {selectedItem && <div className="modal-backdrop" role="presentation" onClick={() => setSelectedItem(null)}><section className="notice-modal" role="dialog" aria-modal="true" aria-labelledby="modal-title" onClick={(event) => event.stopPropagation()}><button type="button" className="modal-close" onClick={() => setSelectedItem(null)} aria-label="Close details">×</button><p className="eyebrow">{selectedItem.category}</p><h2 id="modal-title">{selectedItem.title}</h2><p>{selectedItem.detail}</p>{selectedItem.date && <span>{selectedItem.date}</span>}<button type="button" className="primary-action small-action" onClick={() => setSelectedItem(null)}>Close</button></section></div>}

      <footer className="app-footer"><a className="app-brand" href="#top" onClick={() => chooseView("visitor")}><span className="app-brand-mark">N</span><span>NOVARA <small>CONNECT</small></span></a><p>Designed to help communities stay connected.</p><Link href="/guide">Quick start guide</Link><Link href="/roadmap">Roadmap &amp; Ideas</Link><span>© 2027 NOVARA · Fictional pilot</span></footer>
    </main>
  );
}
