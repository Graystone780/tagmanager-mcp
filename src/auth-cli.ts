#!/usr/bin/env node
/**
 * One-time script to run the OAuth flow and cache the token.
 * Usage: node dist/auth-cli.js
 */
import { getUserEmail } from "./auth.js";

async function main() {
  console.log("Starting OAuth flow — your browser should open...");
  const email = await getUserEmail();
  console.log(`Authenticated as: ${email}`);
  console.log("Token cached. You can now use the MCP server.");
}

main().catch((err) => {
  console.error("Auth failed:", err.message);
  process.exit(1);
});
