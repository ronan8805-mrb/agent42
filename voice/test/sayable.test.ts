import assert from "node:assert/strict";
import { test } from "node:test";
import { sayable } from "../src/cartesia.ts";

test("ANSR is said like the word answer", () => {
  assert.equal(sayable("Hi, you're through to ANSR. "), "Hi, you're through to Answer. ");
  assert.equal(sayable("ANSR's AI receptionist"), "Answer's AI receptionist");
  assert.equal(sayable("from A.N.S.R, the AI"), "from Answer, the AI");
  assert.equal(sayable("go to ansrmycall dot com"), "go to answer my call dot com");
  assert.equal(sayable("ansrmycall.com/setup-call"), "answer my call.com/setup-call");
});

test("other words are left alone", () => {
  assert.equal(sayable("Your answer is ready, Ansra."), "Your answer is ready, Ansra.");
});
