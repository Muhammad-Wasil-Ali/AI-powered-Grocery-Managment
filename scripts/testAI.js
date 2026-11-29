const assert = require("node:assert/strict");

async function main() {
  const { explainList, askAboutList, isSafeAIText, buildAlternatives, UNAVAILABLE, REFUSAL } = await import("../AIClient.js");
  const { FOOD_DB } = require("../ClinicalData.js");
  const { isFoodAllowed } = require("../ClinicalEngine.js");

  const templateItems = [
    { name: "Sample Beans", group: "legume", quantity: 2, why: "Fibre and protein." },
    { name: "Sample Greens", group: "vegetable", quantity: 1, why: "A vegetable choice." },
  ];
  const template = await explainList({ items: templateItems, conditions: ["normal"], familySize: 3, aiEnabled: false });
  assert.equal(template.origin, "template");
  assert.match(template.summary, /2 foods across 2 food groups/);
  assert.equal(Object.keys(template.itemNotes).length, templateItems.length);
  for (const item of templateItems) assert.equal(template.itemNotes[item.name], item.why);

  assert.equal(isSafeAIText("Whole grains are healthy for your heart", ["normal"]), true);
  for (const benign of ["Health matters.", "These treats are tasty.", "The lock is secure."]) {
    assert.equal(isSafeAIText(benign, ["normal"]), true, `allows ${benign}`);
  }
  assert.equal(isSafeAIText("Limit sugar and salt", ["diabetic"]), true);
  assert.equal(isSafeAIText("Add sugar to your tea", ["diabetic"]), false);
  assert.equal(isSafeAIText("This will cure your diabetes", ["normal"]), false);
  assert.equal(isSafeAIText("Insulin dosage should be set by your doctor", ["normal"]), false);
  assert.equal(isSafeAIText("Try swapping rice for oats", ["diabetic"]), true);
  assert.equal(isSafeAIText("Butter could be a choice.", ["cardio"]), true);
  assert.equal(isSafeAIText("Choose butter for this meal.", ["cardio"]), false);
  assert.equal(isSafeAIText("Treats diabetes", ["normal"]), false);
  assert.equal(isSafeAIText("Heal your heart", ["normal"]), false);
  const unavailable = await askAboutList({ question: "What can I cook?", aiEnabled: false });
  assert.deepEqual(unavailable, { reply: UNAVAILABLE, origin: "unavailable" });

  const alternatives = buildAlternatives([{ name: "Wheat Flour" }], ["diabetic", "bp"]);
  assert.ok(alternatives.length <= 15);
  for (const item of alternatives) {
    assert.notEqual(item.name, "Wheat Flour");
    for (const condition of ["diabetic", "bp"]) assert.equal(isFoodAllowed(item.name, [condition]).allowed, true, item.name);
  }

  const failFetch = async () => ({ ok: false, json: async () => ({}) });
  const failed = await explainList({
    items: [{ name: "Failure sample", group: "grain", quantity: 1, why: "Rule-engine note." }],
    conditions: ["bp"], familySize: 2, aiEnabled: true, apiKey: "test-key", fetchImpl: failFetch,
  });
  assert.equal(failed.origin, "template");

  const aiItems = [
    { name: "AI Test Grain", group: "grain", quantity: 1, why: "Fallback note." },
    { name: "AI Test Bean", group: "legume", quantity: 2, why: "Fallback note two." },
  ];
  const mockFetch = async (_url, options) => {
    const payload = JSON.parse(options.body);
    assert.equal(payload.model, "openai/gpt-oss-120b");
    assert.equal(payload.max_tokens, 500);
    assert.equal(payload.temperature, 0.3);
    return { ok: true, json: async () => ({ choices: [{ message: { content: JSON.stringify({
      summary: "This list includes grains and beans for variety.",
      itemNotes: { "AI Test Grain": "A grain provides variety.", "Not On List": "Unknown item note." },
    }) } }] }) };
  };
  const ai = await explainList({ items: aiItems, conditions: ["cholesterol"], familySize: 4, aiEnabled: true, apiKey: "test-key", fetchImpl: mockFetch });
  assert.equal(ai.origin, "ai");
  assert.equal(ai.itemNotes["AI Test Grain"], "A grain provides variety.");
  assert.equal(Object.hasOwn(ai.itemNotes, "Not On List"), false);
  assert.equal(Object.hasOwn(ai.itemNotes, "AI Test Bean"), true);

  const unsafeChat = await askAboutList({
    question: "Is this safe?", items: aiItems, conditions: ["normal"], aiEnabled: true, apiKey: "test-key",
    fetchImpl: async () => ({ ok: true, json: async () => ({ choices: [{ message: { content: "This will cure the condition." } }] }) }),
  });
  assert.deepEqual(unsafeChat, { reply: REFUSAL, origin: "ai" });

  const medicalMock = async () => ({ ok: true, json: async () => ({ choices: [{ message: { content: JSON.stringify({ summary: "This list will cure disease.", itemNotes: {} }) } }] }) });
  const safetyFallback = await explainList({ items: [{ name: "Medical safety sample", group: "grain", quantity: 1 }], conditions: ["normal"], aiEnabled: true, apiKey: "test-key", fetchImpl: medicalMock });
  assert.equal(safetyFallback.origin, "template");

  console.log("AI tests passed: template fallback, safety checks, alternatives, invalid keys, and mocked success.");
  console.log(`Alternative foods checked: ${alternatives.length}; FOOD_DB entries: ${FOOD_DB.length}.`);
}

main().catch((error) => { console.error(error); process.exitCode = 1; });
