import assert from "node:assert/strict";
import test from "node:test";

import { getVerifiedUser } from "../src/server/verified-user.mjs";

const authenticatedUser = Object.freeze({
  id: "supabase-user-123",
  email: "member@example.org"
});

test("returns the user after Supabase verifies the current session", async () => {
  const user = await getVerifiedUser({
    auth: {
      async getUser() {
        return { data: { user: authenticatedUser }, error: null };
      }
    }
  });

  assert.equal(user, authenticatedUser);
});

test("returns null when Supabase reports no authenticated user", async () => {
  const user = await getVerifiedUser({
    auth: {
      async getUser() {
        return { data: { user: null }, error: null };
      }
    }
  });

  assert.equal(user, null);
});

test("returns null when Supabase cannot verify the session", async () => {
  const user = await getVerifiedUser({
    auth: {
      async getUser() {
        return { data: { user: authenticatedUser }, error: new Error("invalid session") };
      }
    }
  });

  assert.equal(user, null);
});

test("returns null when session verification throws", async () => {
  const user = await getVerifiedUser({
    auth: {
      async getUser() {
        throw new Error("verification unavailable");
      }
    }
  });

  assert.equal(user, null);
});
