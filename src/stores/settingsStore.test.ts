// Standalone assert check (no JS unit-test runner in this repo). Run with:
//   bun src/stores/settingsStore.test.ts
import assert from "node:assert";
import { commands } from "../bindings";
import { useSettingsStore } from "./settingsStore";

const loadLockState = () =>
  useSettingsStore.getState().loadUpdateChecksLocked();
const lockState = () => useSettingsStore.getState().updateChecksLocked;

// A successful query passes through unchanged.
commands.isUpdateChecksLocked = async () => true;
await loadLockState();
assert.equal(lockState(), true);

commands.isUpdateChecksLocked = async () => false;
await loadLockState();
assert.equal(lockState(), false);

// A failing query must fail closed. Failing open would re-enable a checker that
// has no release feed to query, which is the hazard this guard exists for.
commands.isUpdateChecksLocked = async () => {
  throw new Error("invoke unavailable");
};
const consoleError = console.error;
console.error = () => {};
await loadLockState();
console.error = consoleError;
assert.equal(lockState(), true);

console.log("settings store: all assertions passed");
