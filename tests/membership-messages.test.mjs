import assert from "node:assert/strict";
import test from "node:test";

import { workflowNotice } from "../src/lib/membership-messages.ts";

test("denied invitation cancellation displays its invitation-specific message", () => {
  assert.equal(
    workflowNotice("denied", "invitation"),
    "The invitation could not be cancelled. It may already be claimed, expired or outside your authority."
  );
});

test("denied membership workflow keeps its membership-specific message", () => {
  assert.equal(
    workflowNotice("denied"),
    "That membership could not be approved. It may have changed or you may not be authorised."
  );
});
