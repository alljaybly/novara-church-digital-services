import { DatabaseSync } from "node:sqlite";

function requiredText(value, field, maxLength = 5000) {
  if (typeof value !== "string" || value.trim().length === 0 || value.length > maxLength) {
    throw new TypeError(`${field} must be a non-empty string of at most ${maxLength} characters`);
  }
  if (value !== value.trim()) {
    throw new TypeError(`${field} must not have leading or trailing whitespace`);
  }
  return value;
}

function requiredTenantId(value) {
  return requiredText(value, "tenantId", 80);
}

/**
 * Opens a development/test SQLite database and ensures the initial schema exists.
 * Do not expose this prototype to real users until authentication, authorisation,
 * migrations, backups and production database selection have been completed.
 */
export function openTenantDatabase(location = ":memory:") {
  const database = new DatabaseSync(location);
  database.exec("PRAGMA foreign_keys = ON;");
  database.exec(`
    CREATE TABLE IF NOT EXISTS tenants (
      id TEXT PRIMARY KEY CHECK (length(id) BETWEEN 1 AND 80),
      name TEXT NOT NULL CHECK (length(trim(name)) BETWEEN 1 AND 160),
      created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
    ) STRICT;

    CREATE TABLE IF NOT EXISTS notices (
      id TEXT PRIMARY KEY CHECK (length(id) BETWEEN 1 AND 80),
      tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
      title TEXT NOT NULL CHECK (length(trim(title)) BETWEEN 1 AND 160),
      body TEXT NOT NULL CHECK (length(trim(body)) BETWEEN 1 AND 5000),
      created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
    ) STRICT;

    CREATE INDEX IF NOT EXISTS notices_tenant_created_idx
      ON notices (tenant_id, created_at DESC, id ASC);
  `);
  return database;
}

export function createTenant(database, { id, name }) {
  const tenantId = requiredTenantId(id);
  const tenantName = requiredText(name, "name", 160);
  database.prepare("INSERT INTO tenants (id, name) VALUES (?, ?)").run(tenantId, tenantName);
  return { id: tenantId, name: tenantName };
}

export function createNotice(database, { id, tenantId, title, body }) {
  const noticeId = requiredText(id, "id", 80);
  const ownerId = requiredTenantId(tenantId);
  const noticeTitle = requiredText(title, "title", 160);
  const noticeBody = requiredText(body, "body", 5000);

  database.prepare(
    "INSERT INTO notices (id, tenant_id, title, body) VALUES (?, ?, ?, ?)"
  ).run(noticeId, ownerId, noticeTitle, noticeBody);

  return { id: noticeId, tenantId: ownerId, title: noticeTitle, body: noticeBody };
}

/** The caller must obtain tenantId from a trusted, authenticated server session. */
export function listNotices(database, tenantId) {
  const ownerId = requiredTenantId(tenantId);
  return database.prepare(`
    SELECT id, tenant_id AS tenantId, title, body, created_at AS createdAt
    FROM notices
    WHERE tenant_id = ?
    ORDER BY created_at DESC, id ASC
  `).all(ownerId);
}

/** Returns false when the record does not belong to the supplied tenant. */
export function updateNotice(database, { id, tenantId, title, body }) {
  const noticeId = requiredText(id, "id", 80);
  const ownerId = requiredTenantId(tenantId);
  const noticeTitle = requiredText(title, "title", 160);
  const noticeBody = requiredText(body, "body", 5000);

  const result = database.prepare(`
    UPDATE notices
    SET title = ?, body = ?
    WHERE id = ? AND tenant_id = ?
  `).run(noticeTitle, noticeBody, noticeId, ownerId);

  return result.changes === 1;
}

/** Returns false when the record does not belong to the supplied tenant. */
export function deleteNotice(database, { id, tenantId }) {
  const noticeId = requiredText(id, "id", 80);
  const ownerId = requiredTenantId(tenantId);
  const result = database.prepare(
    "DELETE FROM notices WHERE id = ? AND tenant_id = ?"
  ).run(noticeId, ownerId);

  return result.changes === 1;
}
