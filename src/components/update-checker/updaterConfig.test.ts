// Standalone assert check (no JS unit-test runner in this repo). Run with:
//   bun src/components/update-checker/updaterConfig.test.ts
import assert from "node:assert";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const configPath = join(import.meta.dir, "../../../src-tauri/tauri.conf.json");
const config = JSON.parse(readFileSync(configPath, "utf8"));

// The inherited config pointed at upstream Handy's release feed and carried
// upstream's public key, so upstream's own signature validated and a fork build
// would offer to install upstream over itself. Both have to stay gone until the
// fork publishes a feed it signs itself.
const updater = config.plugins?.updater;

assert.ok(
  !updater?.endpoints || updater.endpoints.length === 0,
  `plugins.updater must not declare endpoints, found: ${JSON.stringify(updater?.endpoints)}`,
);

assert.ok(
  !updater?.pubkey,
  "plugins.updater must not carry a public key: the fork has no feed to verify",
);

console.log("updater config: all assertions passed");
