import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";

import {
  createNotice,
  createTenant,
  deleteNotice,
  listNotices,
  openTenantDatabase,
  updateNotice
} from "../src/server/tenant-store.mjs";

function seededDatabase() {
  const database = openTenantDatabase();
  createTenant(database, { id: "congregation-a", name: "Central Congregation" });
  createTenant(database, { id: "congregation-b", name: "North Congregation" });
  createNotice(database, {
    id: "notice-a",
    tenantId: "congregation-a",
    title: "Central notice",
    body: "Visible only to Central Congregation."
  });
  createNotice(database, {
    id: "notice-b",
    tenantId: "congregation-b",
    title: "North notice",
    body: "Visible only to North Congregation."
  });
  return database;
}

test("a congregation can list only its own notices", () => {
  const database = seededDatabase();
  try {
    assert.deepEqual(listNotices(database, "congregation-a").map((item) => item.id), ["notice-a"]);
    assert.deepEqual(listNotices(database, "congregation-b").map((item) => item.id), ["notice-b"]);
  } finally {
    database.close();
  }
});

test("a congregation cannot update another congregation's notice", () => {
  const database = seededDatabase();
  try {
    const changed = updateNotice(database, {
      id: "notice-b",
      tenantId: "congregation-a",
      title: "Unauthorised change",
      body: "This must not overwrite the other congregation's notice."
    });

    assert.equal(changed, false);
    assert.equal(listNotices(database, "congregation-b")[0].title, "North notice");
  } finally {
    database.close();
  }
});

test("a congregation cannot delete another congregation's notice", () => {
  const database = seededDatabase();
  try {
    const deleted = deleteNotice(database, {
      id: "notice-b",
      tenantId: "congregation-a"
    });

    assert.equal(deleted, false);
    assert.equal(listNotices(database, "congregation-b").length, 1);
  } finally {
    database.close();
  }
});

test("tenant identifiers are bound as values, not interpreted as SQL", () => {
  const database = seededDatabase();
  try {
    assert.deepEqual(listNotices(database, "congregation-a' OR 1=1 --"), []);
    assert.throws(() => listNotices(database, "   "), /tenantId/);
  } finally {
    database.close();
  }
});

test("notice records survive closing and reopening a file-backed database", async () => {
  const directory = await mkdtemp(path.join(tmpdir(), "novara-tenant-test-"));
  const databasePath = path.join(directory, "pilot.sqlite");

  try {
    const firstConnection = openTenantDatabase(databasePath);
    createTenant(firstConnection, { id: "persistent-congregation", name: "Persistent Congregation" });
    createNotice(firstConnection, {
      id: "persistent-notice",
      tenantId: "persistent-congregation",
      title: "Saved notice",
      body: "This record should still exist after reopening the database."
    });
    firstConnection.close();

    const secondConnection = openTenantDatabase(databasePath);
    try {
      assert.equal(listNotices(secondConnection, "persistent-congregation")[0].title, "Saved notice");
    } finally {
      secondConnection.close();
    }
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});
