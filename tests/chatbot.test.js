"use strict";
// Runs with `bun test` or `node --test`. No dependencies.
// Exercises the answer engine through the same window.AquaChat API the page uses.

const test = require("node:test");
const assert = require("node:assert/strict");

globalThis.window = {};
require("../chatbot.js");
const AquaChat = window.AquaChat;

// The demo's own Try scenarios, with the figures the page shows for them.
const SHORTAGE = {
  valid: true,
  errors: [],
  status: "shortage",
  coverage: 3.6,
  planned: 14,
  available: 65000,
  daily: 18000,
  need: 252000,
  shortfall: 187000,
  population: 1200,
  litres: 15,
  sources: [
    { name: "Borehole tank", litres: 40000, status: "operational" },
    { name: "Rainwater jars", litres: 25000, status: "operational" },
    { name: "Shallow well", litres: 18000, status: "offline" }
  ],
  actions: [
    { title: "Inspect offline water points", detail: "Check Shallow well before treating them as supply.", priority: "High" },
    { title: "Check alternative sources", detail: "Look for nearby boreholes, rainwater, vendors, or a neighbouring community that can share water.", priority: "High" },
    { title: "Coordinate water provision", detail: "Agree who will truck, ration, or share water to cover the shortfall for this planning period.", priority: "High" }
  ]
};

const COVERED = {
  valid: true,
  errors: [],
  status: "covered",
  coverage: 9.2,
  planned: 7,
  available: 77000,
  daily: 8400,
  need: 58800,
  shortfall: 0,
  population: 420,
  litres: 20,
  sources: [
    { name: "Community borehole", litres: 40000, status: "operational" },
    { name: "School tank", litres: 12000, status: "operational" },
    { name: "River intake", litres: 25000, status: "operational" }
  ],
  actions: [
    { title: "Confirm stored volumes", detail: "Recheck each operational source so the litres you entered still match what is available.", priority: "Low" }
  ]
};

const NO_DEMAND = {
  valid: true,
  errors: [],
  status: "no-demand",
  coverage: null,
  planned: 14,
  available: 10000,
  daily: 0,
  need: 0,
  shortfall: 0,
  population: 0,
  litres: 15,
  sources: [{ name: "Borehole tank", litres: 10000, status: "operational" }],
  actions: []
};

const INVALID = {
  valid: false,
  errors: ["Enter the number of people.", "Water source 1: enter a name."],
  status: null,
  coverage: null,
  planned: null,
  available: null,
  daily: null,
  need: null,
  shortfall: null,
  population: null,
  litres: null,
  sources: [{ name: "", litres: null, status: "operational" }],
  actions: []
};

function ask(question, context) {
  return AquaChat.respond(question, context);
}

function textOf(reply) {
  return reply.lines.join("\n").replace(/\*\*/g, "");
}

function assertChips(reply) {
  assert.ok(Array.isArray(reply.chips) && reply.chips.length >= 2, "reply offers follow-up questions");
  assert.ok(reply.chips.length <= 4, "no more than four follow-up questions");
  reply.chips.forEach((chip) => assert.equal(typeof chip, "string"));
}

test("each question reaches the answer written for it", () => {
  const routes = [
    ["How does this work?", SHORTAGE, "how-work"],
    ["what is this", SHORTAGE, "what"],
    ["Tell me about aquaresilience", SHORTAGE, "what"],
    ["Walk me through it", SHORTAGE, "tour"],
    ["show me around the page", SHORTAGE, "tour"],
    ["Why is there a shortage?", SHORTAGE, "status"],
    ["why am i short", SHORTAGE, "status"],
    ["what does covered mean", SHORTAGE, "status"],
    ["how do i fix the shortage", SHORTAGE, "actions"],
    ["What should I do now?", SHORTAGE, "actions"],
    ["what are the preparedness actions", SHORTAGE, "actions"],
    ["How much more water do I need?", SHORTAGE, "shortfall"],
    ["What is the shortfall?", SHORTAGE, "shortfall"],
    ["how big is the gap", SHORTAGE, "shortfall"],
    ["What is days of cover?", SHORTAGE, "cover"],
    ["how long will the water last", SHORTAGE, "cover"],
    ["what does the tank mean", SHORTAGE, "cover"],
    ["What is the formula?", SHORTAGE, "formula"],
    ["how is days of cover calculated", SHORTAGE, "formula"],
    ["How many litres per person per day?", SHORTAGE, "litres"],
    ["what is the sphere standard", SHORTAGE, "litres"],
    ["what should i enter for litres", SHORTAGE, "litres"],
    ["what does offline mean", SHORTAGE, "offline"],
    ["why is my source counted as 0", SHORTAGE, "offline"],
    ["what is the difference between limited and operational", SHORTAGE, "offline"],
    ["Why is coverage N/A?", NO_DEMAND, "no-demand"],
    ["why is there no demand", NO_DEMAND, "no-demand"],
    ["Why are there no results?", INVALID, "invalid"],
    ["why is it waiting for valid figures", INVALID, "invalid"],
    ["Is my data saved?", SHORTAGE, "storage"],
    ["where does my data go", SHORTAGE, "storage"],
    ["is this private", SHORTAGE, "storage"],
    ["what are the try buttons", SHORTAGE, "presets"],
    ["how do i add a source", SHORTAGE, "add-source"],
    ["how do i remove a source", SHORTAGE, "add-source"],
    ["how do i add my own action", SHORTAGE, "track"],
    ["What is planning days?", SHORTAGE, "fields"],
    ["what is population", SHORTAGE, "fields"],
    ["what do i enter", SHORTAGE, "fields"],
    ["Is this a real community?", SHORTAGE, "illustrative"],
    ["are these real figures", SHORTAGE, "illustrative"],
    ["who made this", SHORTAGE, "credits"],
    ["is the code open source", SHORTAGE, "credits"],
    ["are you a human", SHORTAGE, "bot"],
    ["is this a real chatbot", SHORTAGE, "bot"],
    ["what is notion", SHORTAGE, "roadmap"],
    ["what is built so far", SHORTAGE, "roadmap"],
    ["how do i contact you", SHORTAGE, "contact"],
    ["i found a bug", SHORTAGE, "contact"],
    ["help", SHORTAGE, "help"],
    ["hello", SHORTAGE, "greet"],
    ["thanks", SHORTAGE, "thanks"],
    ["bye", SHORTAGE, "bye"]
  ];
  routes.forEach(([question, context, intent]) => {
    assert.equal(ask(question, context).intent, intent, `question: "${question}"`);
  });
});

test("a question with no scripted answer says so instead of guessing", () => {
  ["what is the capital of France", "asdfgh", "can you order me a pizza"].forEach((question) => {
    const reply = ask(question, SHORTAGE);
    assert.equal(reply.intent, null, `question: "${question}"`);
    assert.match(textOf(reply), /didn't catch that/i);
    assertChips(reply);
    assert.doesNotMatch(textOf(reply), /\d{3},\d{3}/, "fallback invents no figures");
  });
});

test("status answer uses the figures on the page for a shortage", () => {
  const text = textOf(ask("Why is there a shortage?", SHORTAGE));
  assert.match(text, /3\.6 days/);
  assert.match(text, /14 days/);
  assert.match(text, /65,000 L/);
  assert.match(text, /252,000 L/);
  assert.match(text, /187,000 L/);
  assert.match(text, /Shallow well/);
});

test("status answer uses the figures on the page when covered", () => {
  const text = textOf(ask("why am i covered", COVERED));
  assert.match(text, /9\.2 days/);
  assert.match(text, /7 days/);
  assert.match(text, /77,000 L/);
  assert.match(text, /58,800 L/);
  assert.match(text, /18,200 L/);
});

test("status answer says why coverage is N/A and which figure is zero", () => {
  assert.match(textOf(ask("Why is coverage N/A?", NO_DEMAND)), /Population is zero/);
  const noUse = Object.assign({}, NO_DEMAND, { population: 1200, litres: 0 });
  assert.match(textOf(ask("Why is coverage N/A?", noUse)), /Litres per person per day is zero/);
});

test("answers about results list the page's own error messages while figures are invalid", () => {
  ["Why are there no results?", "Why is there a shortage?", "What should I do next?", "How much more water do I need?"].forEach(
    (question) => {
      const text = textOf(ask(question, INVALID));
      assert.match(text, /Enter the number of people\./, `question: "${question}"`);
      assert.match(text, /Water source 1: enter a name\./, `question: "${question}"`);
    }
  );
});

test("shortfall answer gives the total and breaks it down per day and per person", () => {
  const text = textOf(ask("How much more water do I need?", SHORTAGE));
  assert.match(text, /187,000 L/);
  assert.match(text, /14 days/);
  assert.match(text, /13,357 L a day/);
  assert.match(text, /11\.1 L per person per day/);
});

test("shortfall answer says when there is no shortfall", () => {
  const text = textOf(ask("How much more water do I need?", COVERED));
  assert.match(text, /no shortfall/i);
  assert.doesNotMatch(text, /NaN|undefined|null/);
});

test("how many litres do I need is read as the gap when short and as the daily figure when covered", () => {
  assert.equal(ask("how many litres do i need", SHORTAGE).intent, "shortfall");
  assert.equal(ask("how many litres do i need", COVERED).intent, "litres");
});

test("next-step answer lists the actions suggested on the page", () => {
  const text = textOf(ask("What should I do now?", SHORTAGE));
  assert.match(text, /Inspect offline water points/);
  assert.match(text, /Check alternative sources/);
  assert.match(text, /Coordinate water provision/);
  assert.match(text, /Not started/);
});

test("next-step answer says so when the page suggests no actions", () => {
  assert.match(textOf(ask("What should I do now?", NO_DEMAND)), /No actions are suggested/);
});

test("offline answer names the sources that are not being counted", () => {
  const text = textOf(ask("what does offline mean", SHORTAGE));
  assert.match(text, /0 L/);
  assert.match(text, /Shallow well/);
  assert.doesNotMatch(text, /Borehole tank is/);
});

test("offline answer reports a source's real status when the question names it", () => {
  assert.match(textOf(ask("is the shallow well counted", SHORTAGE)), /Shallow well is offline/);
  assert.match(textOf(ask("why is the borehole tank excluded", SHORTAGE)), /Borehole tank is operational/);
});

test("formula answer works through the page's own figures", () => {
  const text = textOf(ask("What is the formula?", SHORTAGE));
  assert.match(text, /available litres ÷ daily demand/i);
  assert.match(text, /65,000 ÷ 18,000 = 3\.6 days/);
});

test("days of cover answer reads the page's current figure", () => {
  assert.match(textOf(ask("What is days of cover?", SHORTAGE)), /3\.6 days/);
  assert.match(textOf(ask("What is days of cover?", COVERED)), /9\.2 days/);
});

test("litres answer repeats the guidance printed in the page footer and the daily demand", () => {
  const text = textOf(ask("How many litres per person per day?", SHORTAGE));
  assert.match(text, /15 litres per person per day/);
  assert.match(text, /Sphere Handbook/);
  assert.match(text, /18,000 L/);
});

test("field answer leads with the field the question names", () => {
  assert.match(textOf(ask("What is planning days?", SHORTAGE)).split("\n")[1], /Planning days/);
  assert.match(textOf(ask("what is population", SHORTAGE)).split("\n")[1], /Population/);
});

test("every reply offers follow-up questions and never comes back empty", () => {
  const questions = [
    "How does this work?", "what is this", "Why is there a shortage?", "What should I do now?",
    "How much more water do I need?", "What is days of cover?", "What is the formula?",
    "what does offline mean", "Is my data saved?", "what are the try buttons", "who made this",
    "are you a human", "help", "hello", "thanks", "what is the capital of France"
  ];
  [SHORTAGE, COVERED, NO_DEMAND, INVALID].forEach((context) => {
    questions.forEach((question) => {
      const reply = ask(question, context);
      assert.ok(reply.lines.length >= 1, `question: "${question}"`);
      reply.lines.forEach((line) => assert.equal(typeof line, "string"));
      assertChips(reply);
      reply.chips.forEach((chip) => {
        assert.notEqual(ask(chip, context).intent, null, `suggested question has no answer: "${chip}"`);
      });
    });
  });
  AquaChat.greeting(SHORTAGE).chips.forEach((chip) => {
    assert.notEqual(ask(chip, SHORTAGE).intent, null, `greeting suggestion has no answer: "${chip}"`);
  });
});

test("the guide always says it is simulated", () => {
  assert.match(textOf(ask("are you a human", SHORTAGE)), /simulated/i);
  assert.match(textOf(ask("is this a real chatbot", SHORTAGE)), /scripted/i);
  const greeting = AquaChat.greeting(SHORTAGE);
  assert.match(greeting.lines.join("\n"), /simulated/i);
});

test("greeting suggests a question about the current result", () => {
  assert.ok(AquaChat.greeting(SHORTAGE).chips.includes("Why is there a shortage?"));
  assert.ok(AquaChat.greeting(COVERED).chips.includes("What does Covered mean?"));
  assert.ok(AquaChat.greeting(INVALID).chips.includes("Why are there no results?"));
});

test("the walkthrough is flagged so the page can highlight each step", () => {
  assert.equal(ask("Walk me through it", SHORTAGE).tour, true);
  assert.equal(ask("How does this work?", SHORTAGE).tour, false);
});

test("source names are passed through as plain text", () => {
  const odd = Object.assign({}, SHORTAGE, {
    sources: [{ name: "Borehole *tank*", litres: 40000, status: "offline" }]
  });
  const raw = ask("why is the borehole tank excluded", odd).lines.join("\n");
  assert.ok(raw.includes("**Borehole tank** is offline"), "asterisks in a name cannot forge the guide's bold markup");
});