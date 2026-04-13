#!/usr/bin/env node

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { getUserEmail } from "./auth.js";
import { getTagManager, withBackoff } from "./gtm-client.js";

const VERSION = "0.2.0";

const server = new McpServer({
  name: "gtagmanager-mcp",
  version: VERSION,
});

// ---------------------------------------------------------------------------
// Helper: JSON text response
// ---------------------------------------------------------------------------
function jsonResponse(data: unknown) {
  return { content: [{ type: "text" as const, text: JSON.stringify(data, null, 2) }] };
}

// ---------------------------------------------------------------------------
// P0: gtm_mcp_version
// ---------------------------------------------------------------------------
server.tool(
  "gtm_mcp_version",
  "Returns server version and authenticated user email",
  {},
  async () => {
    const email = await getUserEmail();
    return jsonResponse({ version: VERSION, email });
  },
);

// ===========================================================================
// P0 READ TOOLS
// ===========================================================================

// ---------------------------------------------------------------------------
// gtm_list_accounts
// ---------------------------------------------------------------------------
server.tool(
  "gtm_list_accounts",
  "List all GTM accounts the authenticated user has access to",
  {},
  async () => {
    const gtm = await getTagManager();
    const res = await withBackoff(() => gtm.accounts.list());
    return jsonResponse(res.data.account ?? []);
  },
);

// ---------------------------------------------------------------------------
// gtm_list_containers
// ---------------------------------------------------------------------------
server.tool(
  "gtm_list_containers",
  "List all containers in a GTM account",
  { accountId: z.string().describe("GTM account ID (e.g. '6072462773')") },
  async ({ accountId }) => {
    const gtm = await getTagManager();
    const res = await withBackoff(() =>
      gtm.accounts.containers.list({ parent: `accounts/${accountId}` }),
    );
    return jsonResponse(res.data.container ?? []);
  },
);

// ---------------------------------------------------------------------------
// gtm_list_workspaces
// ---------------------------------------------------------------------------
server.tool(
  "gtm_list_workspaces",
  "List all workspaces in a container",
  {
    accountId: z.string().describe("GTM account ID"),
    containerId: z.string().describe("GTM container ID (numeric, e.g. '214046498')"),
  },
  async ({ accountId, containerId }) => {
    const gtm = await getTagManager();
    const res = await withBackoff(() =>
      gtm.accounts.containers.workspaces.list({
        parent: `accounts/${accountId}/containers/${containerId}`,
      }),
    );
    return jsonResponse(res.data.workspace ?? []);
  },
);

// ---------------------------------------------------------------------------
// gtm_list_tags
// ---------------------------------------------------------------------------
server.tool(
  "gtm_list_tags",
  "List all tags in a workspace",
  {
    workspacePath: z
      .string()
      .describe("Full workspace path: accounts/{aid}/containers/{cid}/workspaces/{wid}"),
  },
  async ({ workspacePath }) => {
    const gtm = await getTagManager();
    const res = await withBackoff(() =>
      gtm.accounts.containers.workspaces.tags.list({ parent: workspacePath }),
    );
    return jsonResponse(res.data.tag ?? []);
  },
);

// ---------------------------------------------------------------------------
// gtm_list_triggers
// ---------------------------------------------------------------------------
server.tool(
  "gtm_list_triggers",
  "List all triggers in a workspace",
  {
    workspacePath: z
      .string()
      .describe("Full workspace path: accounts/{aid}/containers/{cid}/workspaces/{wid}"),
  },
  async ({ workspacePath }) => {
    const gtm = await getTagManager();
    const res = await withBackoff(() =>
      gtm.accounts.containers.workspaces.triggers.list({ parent: workspacePath }),
    );
    return jsonResponse(res.data.trigger ?? []);
  },
);

// ---------------------------------------------------------------------------
// gtm_list_variables
// ---------------------------------------------------------------------------
server.tool(
  "gtm_list_variables",
  "List all variables in a workspace",
  {
    workspacePath: z
      .string()
      .describe("Full workspace path: accounts/{aid}/containers/{cid}/workspaces/{wid}"),
  },
  async ({ workspacePath }) => {
    const gtm = await getTagManager();
    const res = await withBackoff(() =>
      gtm.accounts.containers.workspaces.variables.list({ parent: workspacePath }),
    );
    return jsonResponse(res.data.variable ?? []);
  },
);

// ---------------------------------------------------------------------------
// gtm_get_tag
// ---------------------------------------------------------------------------
server.tool(
  "gtm_get_tag",
  "Get a single tag by path",
  {
    tagPath: z
      .string()
      .describe("Full tag path: accounts/{aid}/containers/{cid}/workspaces/{wid}/tags/{tid}"),
  },
  async ({ tagPath }) => {
    const gtm = await getTagManager();
    const res = await withBackoff(() =>
      gtm.accounts.containers.workspaces.tags.get({ path: tagPath }),
    );
    return jsonResponse(res.data);
  },
);

// ---------------------------------------------------------------------------
// gtm_get_trigger
// ---------------------------------------------------------------------------
server.tool(
  "gtm_get_trigger",
  "Get a single trigger by path",
  {
    triggerPath: z
      .string()
      .describe(
        "Full trigger path: accounts/{aid}/containers/{cid}/workspaces/{wid}/triggers/{tid}",
      ),
  },
  async ({ triggerPath }) => {
    const gtm = await getTagManager();
    const res = await withBackoff(() =>
      gtm.accounts.containers.workspaces.triggers.get({ path: triggerPath }),
    );
    return jsonResponse(res.data);
  },
);

// ---------------------------------------------------------------------------
// gtm_get_variable
// ---------------------------------------------------------------------------
server.tool(
  "gtm_get_variable",
  "Get a single variable by path",
  {
    variablePath: z
      .string()
      .describe(
        "Full variable path: accounts/{aid}/containers/{cid}/workspaces/{wid}/variables/{vid}",
      ),
  },
  async ({ variablePath }) => {
    const gtm = await getTagManager();
    const res = await withBackoff(() =>
      gtm.accounts.containers.workspaces.variables.get({ path: variablePath }),
    );
    return jsonResponse(res.data);
  },
);

// ===========================================================================
// P0 WRITE TOOLS
// ===========================================================================

// ---------------------------------------------------------------------------
// gtm_list_clients (sGTM)
// ---------------------------------------------------------------------------
server.tool(
  "gtm_list_clients",
  "List all clients in a workspace (server-side containers only)",
  {
    workspacePath: z.string().describe("Full workspace path: accounts/{aid}/containers/{cid}/workspaces/{wid}"),
  },
  async ({ workspacePath }) => {
    const gtm = await getTagManager();
    const res = await withBackoff(() =>
      gtm.accounts.containers.workspaces.clients.list({ parent: workspacePath }),
    );
    return jsonResponse(res.data.client ?? []);
  },
);

// ---------------------------------------------------------------------------
// gtm_create_client (sGTM)
// ---------------------------------------------------------------------------
server.tool(
  "gtm_create_client",
  "Create a new client in a server-side workspace. clientConfig is the full Client resource body (name, type, parameter, etc.)",
  {
    workspacePath: z.string().describe("Full workspace path: accounts/{aid}/containers/{cid}/workspaces/{wid}"),
    clientConfig: z.string().describe("JSON string of the Client resource body per GTM API v2 schema"),
  },
  async ({ workspacePath, clientConfig }) => {
    const gtm = await getTagManager();
    const body = JSON.parse(clientConfig);
    const res = await withBackoff(() =>
      gtm.accounts.containers.workspaces.clients.create({
        parent: workspacePath,
        requestBody: body,
      }),
    );
    return jsonResponse(res.data);
  },
);

// ---------------------------------------------------------------------------
// gtm_create_tag
// ---------------------------------------------------------------------------
server.tool(
  "gtm_create_tag",
  "Create a new tag in a workspace. tagConfig is the full Tag resource body (name, type, parameter, firingTriggerId, etc.)",
  {
    workspacePath: z
      .string()
      .describe("Full workspace path: accounts/{aid}/containers/{cid}/workspaces/{wid}"),
    tagConfig: z
      .string()
      .describe("JSON string of the Tag resource body per GTM API v2 schema"),
  },
  async ({ workspacePath, tagConfig }) => {
    const gtm = await getTagManager();
    const body = JSON.parse(tagConfig);
    const res = await withBackoff(() =>
      gtm.accounts.containers.workspaces.tags.create({
        parent: workspacePath,
        requestBody: body,
      }),
    );
    return jsonResponse(res.data);
  },
);

// ---------------------------------------------------------------------------
// gtm_update_tag
// ---------------------------------------------------------------------------
server.tool(
  "gtm_update_tag",
  "Update an existing tag. partialConfig is merged with the existing tag.",
  {
    tagPath: z
      .string()
      .describe("Full tag path: accounts/{aid}/containers/{cid}/workspaces/{wid}/tags/{tid}"),
    partialConfig: z.string().describe("JSON string of fields to update on the Tag resource"),
  },
  async ({ tagPath, partialConfig }) => {
    const gtm = await getTagManager();
    const existing = await withBackoff(() =>
      gtm.accounts.containers.workspaces.tags.get({ path: tagPath }),
    );
    const merged = { ...existing.data, ...JSON.parse(partialConfig) };
    const res = await withBackoff(() =>
      gtm.accounts.containers.workspaces.tags.update({
        path: tagPath,
        requestBody: merged,
      }),
    );
    return jsonResponse(res.data);
  },
);

// ---------------------------------------------------------------------------
// gtm_delete_tag
// ---------------------------------------------------------------------------
server.tool(
  "gtm_delete_tag",
  "Delete a tag by path",
  {
    tagPath: z
      .string()
      .describe("Full tag path: accounts/{aid}/containers/{cid}/workspaces/{wid}/tags/{tid}"),
  },
  async ({ tagPath }) => {
    const gtm = await getTagManager();
    await withBackoff(() =>
      gtm.accounts.containers.workspaces.tags.delete({ path: tagPath }),
    );
    return jsonResponse({ deleted: tagPath });
  },
);

// ---------------------------------------------------------------------------
// gtm_create_trigger
// ---------------------------------------------------------------------------
server.tool(
  "gtm_create_trigger",
  "Create a new trigger in a workspace. triggerConfig is the full Trigger resource body.",
  {
    workspacePath: z
      .string()
      .describe("Full workspace path: accounts/{aid}/containers/{cid}/workspaces/{wid}"),
    triggerConfig: z
      .string()
      .describe("JSON string of the Trigger resource body per GTM API v2 schema"),
  },
  async ({ workspacePath, triggerConfig }) => {
    const gtm = await getTagManager();
    const body = JSON.parse(triggerConfig);
    const res = await withBackoff(() =>
      gtm.accounts.containers.workspaces.triggers.create({
        parent: workspacePath,
        requestBody: body,
      }),
    );
    return jsonResponse(res.data);
  },
);

// ---------------------------------------------------------------------------
// gtm_update_trigger
// ---------------------------------------------------------------------------
server.tool(
  "gtm_update_trigger",
  "Update an existing trigger.",
  {
    triggerPath: z
      .string()
      .describe(
        "Full trigger path: accounts/{aid}/containers/{cid}/workspaces/{wid}/triggers/{tid}",
      ),
    partialConfig: z
      .string()
      .describe("JSON string of fields to update on the Trigger resource"),
  },
  async ({ triggerPath, partialConfig }) => {
    const gtm = await getTagManager();
    const existing = await withBackoff(() =>
      gtm.accounts.containers.workspaces.triggers.get({ path: triggerPath }),
    );
    const merged = { ...existing.data, ...JSON.parse(partialConfig) };
    const res = await withBackoff(() =>
      gtm.accounts.containers.workspaces.triggers.update({
        path: triggerPath,
        requestBody: merged,
      }),
    );
    return jsonResponse(res.data);
  },
);

// ---------------------------------------------------------------------------
// gtm_delete_trigger
// ---------------------------------------------------------------------------
server.tool(
  "gtm_delete_trigger",
  "Delete a trigger by path",
  {
    triggerPath: z
      .string()
      .describe(
        "Full trigger path: accounts/{aid}/containers/{cid}/workspaces/{wid}/triggers/{tid}",
      ),
  },
  async ({ triggerPath }) => {
    const gtm = await getTagManager();
    await withBackoff(() =>
      gtm.accounts.containers.workspaces.triggers.delete({ path: triggerPath }),
    );
    return jsonResponse({ deleted: triggerPath });
  },
);

// ---------------------------------------------------------------------------
// gtm_create_variable
// ---------------------------------------------------------------------------
server.tool(
  "gtm_create_variable",
  "Create a new variable in a workspace. variableConfig is the full Variable resource body.",
  {
    workspacePath: z
      .string()
      .describe("Full workspace path: accounts/{aid}/containers/{cid}/workspaces/{wid}"),
    variableConfig: z
      .string()
      .describe("JSON string of the Variable resource body per GTM API v2 schema"),
  },
  async ({ workspacePath, variableConfig }) => {
    const gtm = await getTagManager();
    const body = JSON.parse(variableConfig);
    const res = await withBackoff(() =>
      gtm.accounts.containers.workspaces.variables.create({
        parent: workspacePath,
        requestBody: body,
      }),
    );
    return jsonResponse(res.data);
  },
);

// ---------------------------------------------------------------------------
// gtm_update_variable
// ---------------------------------------------------------------------------
server.tool(
  "gtm_update_variable",
  "Update an existing variable.",
  {
    variablePath: z
      .string()
      .describe(
        "Full variable path: accounts/{aid}/containers/{cid}/workspaces/{wid}/variables/{vid}",
      ),
    partialConfig: z
      .string()
      .describe("JSON string of fields to update on the Variable resource"),
  },
  async ({ variablePath, partialConfig }) => {
    const gtm = await getTagManager();
    const existing = await withBackoff(() =>
      gtm.accounts.containers.workspaces.variables.get({ path: variablePath }),
    );
    const merged = { ...existing.data, ...JSON.parse(partialConfig) };
    const res = await withBackoff(() =>
      gtm.accounts.containers.workspaces.variables.update({
        path: variablePath,
        requestBody: merged,
      }),
    );
    return jsonResponse(res.data);
  },
);

// ---------------------------------------------------------------------------
// gtm_delete_variable
// ---------------------------------------------------------------------------
server.tool(
  "gtm_delete_variable",
  "Delete a variable by path",
  {
    variablePath: z
      .string()
      .describe(
        "Full variable path: accounts/{aid}/containers/{cid}/workspaces/{wid}/variables/{vid}",
      ),
  },
  async ({ variablePath }) => {
    const gtm = await getTagManager();
    await withBackoff(() =>
      gtm.accounts.containers.workspaces.variables.delete({ path: variablePath }),
    );
    return jsonResponse({ deleted: variablePath });
  },
);

// ===========================================================================
// P0 VERSION + PUBLISH TOOLS
// ===========================================================================

// ---------------------------------------------------------------------------
// gtm_create_version
// ---------------------------------------------------------------------------
server.tool(
  "gtm_create_version",
  "Create a new container version from a workspace",
  {
    workspacePath: z
      .string()
      .describe("Full workspace path: accounts/{aid}/containers/{cid}/workspaces/{wid}"),
    name: z.string().describe("Version name"),
    notes: z.string().optional().describe("Version notes"),
  },
  async ({ workspacePath, name, notes }) => {
    const gtm = await getTagManager();
    const res = await withBackoff(() =>
      gtm.accounts.containers.workspaces.create_version({
        path: workspacePath,
        requestBody: { name, notes },
      }),
    );
    return jsonResponse(res.data);
  },
);

// ---------------------------------------------------------------------------
// gtm_publish_version (requires confirm:true)
// ---------------------------------------------------------------------------
server.tool(
  "gtm_publish_version",
  "Publish a container version. REQUIRES confirm:true or returns dry-run diff instead.",
  {
    versionPath: z
      .string()
      .describe("Full version path: accounts/{aid}/containers/{cid}/versions/{vid}"),
    confirm: z.boolean().optional().describe("Set to true to actually publish. Otherwise returns a dry-run preview."),
  },
  async ({ versionPath, confirm }) => {
    const gtm = await getTagManager();

    if (!confirm) {
      // Dry-run: show what the version contains
      const v = await withBackoff(() =>
        gtm.accounts.containers.versions.get({ path: versionPath }),
      );
      return jsonResponse({
        dryRun: true,
        message: "Set confirm:true to publish this version live.",
        versionId: v.data.containerVersionId,
        name: v.data.name,
        description: v.data.description,
        tagCount: v.data.tag?.length ?? 0,
        triggerCount: v.data.trigger?.length ?? 0,
        variableCount: v.data.variable?.length ?? 0,
        tags: v.data.tag?.map((t) => ({ name: t.name, type: t.type })) ?? [],
        triggers: v.data.trigger?.map((t) => ({ name: t.name, type: t.type })) ?? [],
        variables: v.data.variable?.map((v) => ({ name: v.name, type: v.type })) ?? [],
      });
    }

    const res = await withBackoff(() =>
      gtm.accounts.containers.versions.publish({ path: versionPath }),
    );
    return jsonResponse(res.data);
  },
);

// ---------------------------------------------------------------------------
// gtm_create_folder
// ---------------------------------------------------------------------------
server.tool(
  "gtm_create_folder",
  "Create a new folder in a workspace",
  {
    workspacePath: z.string().describe("Full workspace path: accounts/{aid}/containers/{cid}/workspaces/{wid}"),
    name: z.string().describe("Folder name"),
    notes: z.string().optional().describe("Folder notes"),
  },
  async ({ workspacePath, name, notes }) => {
    const gtm = await getTagManager();
    const res = await withBackoff(() =>
      gtm.accounts.containers.workspaces.folders.create({
        parent: workspacePath,
        requestBody: { name, notes },
      }),
    );
    return jsonResponse(res.data);
  },
);

// ---------------------------------------------------------------------------
// gtm_move_to_folder
// ---------------------------------------------------------------------------
server.tool(
  "gtm_move_to_folder",
  "Move tags, triggers, and/or variables into a folder",
  {
    folderPath: z.string().describe("Full folder path: accounts/{aid}/containers/{cid}/workspaces/{wid}/folders/{fid}"),
    tagId: z.array(z.string()).optional().describe("Array of tag IDs to move"),
    triggerId: z.array(z.string()).optional().describe("Array of trigger IDs to move"),
    variableId: z.array(z.string()).optional().describe("Array of variable IDs to move"),
  },
  async ({ folderPath, tagId, triggerId, variableId }) => {
    const gtm = await getTagManager();
    const res = await withBackoff(() =>
      gtm.accounts.containers.workspaces.folders.move_entities_to_folder({
        path: folderPath,
        requestBody: {},
        tagId,
        triggerId,
        variableId,
      }),
    );
    return jsonResponse({ moved: true, folderPath, tagId, triggerId, variableId });
  },
);

// ===========================================================================
// P1 TOOLS: AUDIT / SNAPSHOT / DIFF
// ===========================================================================

// ---------------------------------------------------------------------------
// gtm_snapshot_container
// ---------------------------------------------------------------------------
server.tool(
  "gtm_snapshot_container",
  "Export a full JSON snapshot of a workspace (tags, triggers, variables, built-in variables, folders) to a local file",
  {
    workspacePath: z
      .string()
      .describe("Full workspace path: accounts/{aid}/containers/{cid}/workspaces/{wid}"),
    outputPath: z
      .string()
      .optional()
      .describe("Local file path to write the snapshot JSON. Defaults to ./gtm-snapshot-{containerId}-{timestamp}.json"),
  },
  async ({ workspacePath, outputPath }) => {
    const fs = await import("node:fs/promises");
    const path = await import("node:path");
    const gtm = await getTagManager();

    const [tagsRes, triggersRes, variablesRes, builtInVarsRes, foldersRes] = await Promise.all([
      withBackoff(() => gtm.accounts.containers.workspaces.tags.list({ parent: workspacePath })),
      withBackoff(() => gtm.accounts.containers.workspaces.triggers.list({ parent: workspacePath })),
      withBackoff(() => gtm.accounts.containers.workspaces.variables.list({ parent: workspacePath })),
      withBackoff(() =>
        gtm.accounts.containers.workspaces.built_in_variables.list({ parent: workspacePath }),
      ).catch(() => ({ data: { builtInVariable: [] } })),
      withBackoff(() =>
        gtm.accounts.containers.workspaces.folders.list({ parent: workspacePath }),
      ).catch(() => ({ data: { folder: [] } })),
    ]);

    const snapshot = {
      exportedAt: new Date().toISOString(),
      workspacePath,
      tags: tagsRes.data.tag ?? [],
      triggers: triggersRes.data.trigger ?? [],
      variables: variablesRes.data.variable ?? [],
      builtInVariables: (builtInVarsRes.data as { builtInVariable?: unknown[] }).builtInVariable ?? [],
      folders: (foldersRes.data as { folder?: unknown[] }).folder ?? [],
    };

    // Derive container ID from workspace path for default filename
    const parts = workspacePath.split("/");
    const containerIdx = parts.indexOf("containers");
    const containerId = containerIdx >= 0 ? parts[containerIdx + 1] : "unknown";
    const timestamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
    const filePath = outputPath ?? path.resolve(`gtm-snapshot-${containerId}-${timestamp}.json`);

    await fs.writeFile(filePath, JSON.stringify(snapshot, null, 2), "utf-8");

    return jsonResponse({
      snapshotFile: filePath,
      counts: {
        tags: snapshot.tags.length,
        triggers: snapshot.triggers.length,
        variables: snapshot.variables.length,
        builtInVariables: snapshot.builtInVariables.length,
        folders: snapshot.folders.length,
      },
    });
  },
);

// ---------------------------------------------------------------------------
// gtm_audit_container
// ---------------------------------------------------------------------------
server.tool(
  "gtm_audit_container",
  "Run an opinionated audit on a workspace and return a markdown report. Checks: tags with no trigger, orphan triggers, unused variables, duplicate names, hardcoded GA4 IDs, missing consent settings, GA4 config presence, community template usage.",
  {
    workspacePath: z
      .string()
      .describe("Full workspace path: accounts/{aid}/containers/{cid}/workspaces/{wid}"),
  },
  async ({ workspacePath }) => {
    const gtm = await getTagManager();

    const [tagsRes, triggersRes, variablesRes] = await Promise.all([
      withBackoff(() => gtm.accounts.containers.workspaces.tags.list({ parent: workspacePath })),
      withBackoff(() => gtm.accounts.containers.workspaces.triggers.list({ parent: workspacePath })),
      withBackoff(() => gtm.accounts.containers.workspaces.variables.list({ parent: workspacePath })),
    ]);

    const tags = tagsRes.data.tag ?? [];
    const triggers = triggersRes.data.trigger ?? [];
    const variables = variablesRes.data.variable ?? [];

    const issues: { severity: "error" | "warning" | "info"; category: string; message: string }[] = [];

    // --- 1. Tags with no firing trigger ---
    for (const tag of tags) {
      const hasFiring = (tag.firingTriggerId?.length ?? 0) > 0 || (tag.firingRuleId?.length ?? 0) > 0;
      if (!hasFiring && !tag.paused) {
        issues.push({
          severity: "error",
          category: "No Trigger",
          message: `Tag "${tag.name}" (${tag.type}) has no firing trigger and is not paused`,
        });
      }
    }

    // --- 2. Orphan triggers (not referenced by any tag) ---
    const usedTriggerIds = new Set<string>();
    for (const tag of tags) {
      for (const tid of tag.firingTriggerId ?? []) usedTriggerIds.add(tid);
      for (const tid of tag.blockingTriggerId ?? []) usedTriggerIds.add(tid);
    }
    for (const trigger of triggers) {
      // Built-in triggers (All Pages, DOM Ready, etc.) have very high IDs — skip them
      const id = trigger.triggerId ?? "";
      if (id.startsWith("2147479")) continue;
      if (!usedTriggerIds.has(id)) {
        issues.push({
          severity: "warning",
          category: "Orphan Trigger",
          message: `Trigger "${trigger.name}" (${trigger.type}, ID ${id}) is not used by any tag`,
        });
      }
    }

    // --- 3. Unused variables ---
    const allJson = JSON.stringify(tags) + JSON.stringify(triggers);
    const referencedVars = new Set<string>();
    const varRefPattern = /\{\{([^{}]+)\}\}/g;
    let match;
    while ((match = varRefPattern.exec(allJson)) !== null) {
      referencedVars.add(match[1]);
    }
    const varsJson = JSON.stringify(variables);
    while ((match = varRefPattern.exec(varsJson)) !== null) {
      referencedVars.add(match[1]);
    }
    for (const v of variables) {
      if (!referencedVars.has(v.name ?? "")) {
        issues.push({
          severity: "warning",
          category: "Unused Variable",
          message: `Variable "${v.name}" (${v.type}) is not referenced by any tag, trigger, or other variable`,
        });
      }
    }

    // --- 4. Duplicate names ---
    const nameCount = new Map<string, number>();
    for (const item of [...tags, ...triggers, ...variables]) {
      const n = item.name ?? "";
      nameCount.set(n, (nameCount.get(n) ?? 0) + 1);
    }
    for (const [name, count] of nameCount) {
      if (count > 1) {
        issues.push({
          severity: "warning",
          category: "Duplicate Name",
          message: `Name "${name}" is used ${count} times across tags/triggers/variables`,
        });
      }
    }

    // --- 5. Hardcoded GA4 measurement IDs ---
    const ga4IdPattern = /G-[A-Z0-9]{6,}/g;
    for (const tag of tags) {
      const tagJson = JSON.stringify(tag.parameter ?? []);
      const matches = tagJson.match(ga4IdPattern);
      if (matches && tag.type !== "googtag") {
        issues.push({
          severity: "warning",
          category: "Hardcoded GA4 ID",
          message: `Tag "${tag.name}" contains hardcoded GA4 ID(s): ${[...new Set(matches)].join(", ")}. Consider using a variable.`,
        });
      }
    }

    // --- 6. Missing consent settings ---
    for (const tag of tags) {
      if (!tag.consentSettings) {
        issues.push({
          severity: "info",
          category: "No Consent Config",
          message: `Tag "${tag.name}" (${tag.type}) has no consent settings configured`,
        });
      }
    }

    // --- 7. GA4 config presence ---
    const hasGoogleTag = tags.some((t) => t.type === "googtag");
    const hasGA4Config = tags.some((t) => t.type === "gaawc");
    if (!hasGoogleTag && !hasGA4Config) {
      issues.push({
        severity: "error",
        category: "Missing GA4 Config",
        message: "No Google Tag (googtag) or GA4 Configuration tag (gaawc) found — event tags will not fire correctly",
      });
    }

    // --- 8. Community template tags ---
    for (const tag of tags) {
      if (tag.type?.startsWith("cvt_")) {
        issues.push({
          severity: "info",
          category: "Community Template",
          message: `Tag "${tag.name}" uses community template type "${tag.type}"`,
        });
      }
    }

    // Build markdown report
    const errors = issues.filter((i) => i.severity === "error");
    const warnings = issues.filter((i) => i.severity === "warning");
    const infos = issues.filter((i) => i.severity === "info");

    let md = `# GTM Container Audit Report\n\n`;
    md += `**Workspace:** ${workspacePath}\n`;
    md += `**Date:** ${new Date().toISOString()}\n\n`;
    md += `## Summary\n\n`;
    md += `| Metric | Count |\n|--------|-------|\n`;
    md += `| Tags | ${tags.length} |\n`;
    md += `| Triggers | ${triggers.length} |\n`;
    md += `| Variables | ${variables.length} |\n`;
    md += `| Errors | ${errors.length} |\n`;
    md += `| Warnings | ${warnings.length} |\n`;
    md += `| Info | ${infos.length} |\n\n`;

    if (errors.length > 0) {
      md += `## Errors\n\n`;
      for (const e of errors) md += `- **[${e.category}]** ${e.message}\n`;
      md += `\n`;
    }
    if (warnings.length > 0) {
      md += `## Warnings\n\n`;
      for (const w of warnings) md += `- **[${w.category}]** ${w.message}\n`;
      md += `\n`;
    }
    if (infos.length > 0) {
      md += `## Info\n\n`;
      for (const i of infos) md += `- **[${i.category}]** ${i.message}\n`;
      md += `\n`;
    }

    if (issues.length === 0) {
      md += `## Result\n\n✅ No issues found. Container looks clean!\n`;
    }

    return { content: [{ type: "text" as const, text: md }] };
  },
);

// ---------------------------------------------------------------------------
// gtm_diff_workspace
// ---------------------------------------------------------------------------
server.tool(
  "gtm_diff_workspace",
  "Compare a workspace's current state against the latest published container version. Shows added, removed, and modified tags/triggers/variables.",
  {
    workspacePath: z
      .string()
      .describe("Full workspace path: accounts/{aid}/containers/{cid}/workspaces/{wid}"),
  },
  async ({ workspacePath }) => {
    const gtm = await getTagManager();

    // Extract container path from workspace path
    const pathParts = workspacePath.split("/");
    const containerPath = pathParts.slice(0, 4).join("/"); // accounts/{aid}/containers/{cid}

    // Get the live (published) version
    const liveRes = await withBackoff(() =>
      gtm.accounts.containers.version_headers.latest({ parent: containerPath }),
    );
    const liveVersionId = liveRes.data.containerVersionId;
    if (!liveVersionId) {
      return jsonResponse({ error: "No published version found for this container." });
    }

    // Fetch the full live version
    const liveVersion = await withBackoff(() =>
      gtm.accounts.containers.versions.get({
        path: `${containerPath}/versions/${liveVersionId}`,
      }),
    );

    // Fetch workspace current state
    const [wsTags, wsTriggers, wsVars] = await Promise.all([
      withBackoff(() => gtm.accounts.containers.workspaces.tags.list({ parent: workspacePath })),
      withBackoff(() => gtm.accounts.containers.workspaces.triggers.list({ parent: workspacePath })),
      withBackoff(() => gtm.accounts.containers.workspaces.variables.list({ parent: workspacePath })),
    ]);

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    type NamedEntity = Record<string, any>;

    function diffEntities(
      label: string,
      wsEntities: NamedEntity[],
      liveEntities: NamedEntity[],
      idField: string,
    ) {
      const wsMap = new Map(wsEntities.map((e) => [String((e as Record<string, unknown>)[idField] ?? e.name), e]));
      const liveMap = new Map(liveEntities.map((e) => [String((e as Record<string, unknown>)[idField] ?? e.name), e]));

      const added: string[] = [];
      const removed: string[] = [];
      const modified: { name: string; changedFields: string[] }[] = [];

      for (const [id, wsE] of wsMap) {
        if (!liveMap.has(id)) {
          added.push(wsE.name ?? id);
        } else {
          const liveE = liveMap.get(id)!;
          const stripVolatile = (obj: NamedEntity) => {
            const copy = { ...obj };
            delete copy.fingerprint;
            delete copy.tagManagerUrl;
            delete copy.path;
            delete copy.parentFolderId;
            delete copy.workspaceId;
            delete copy.accountId;
            delete copy.containerId;
            return copy;
          };
          const wsClean = JSON.stringify(stripVolatile(wsE), Object.keys(stripVolatile(wsE)).sort());
          const liveClean = JSON.stringify(stripVolatile(liveE), Object.keys(stripVolatile(liveE)).sort());
          if (wsClean !== liveClean) {
            const wsObj = stripVolatile(wsE);
            const liveObj = stripVolatile(liveE);
            const allKeys = new Set([...Object.keys(wsObj), ...Object.keys(liveObj)]);
            const changedFields: string[] = [];
            for (const key of allKeys) {
              if (JSON.stringify(wsObj[key]) !== JSON.stringify(liveObj[key])) {
                changedFields.push(key);
              }
            }
            if (changedFields.length > 0) {
              modified.push({ name: wsE.name ?? id, changedFields });
            }
          }
        }
      }

      for (const [id, liveE] of liveMap) {
        if (!wsMap.has(id)) {
          removed.push(liveE.name ?? id);
        }
      }

      return { label, added, removed, modified };
    }

    const diffs = [
      diffEntities("Tags", wsTags.data.tag ?? [], liveVersion.data.tag ?? [], "tagId"),
      diffEntities("Triggers", wsTriggers.data.trigger ?? [], liveVersion.data.trigger ?? [], "triggerId"),
      diffEntities("Variables", wsVars.data.variable ?? [], liveVersion.data.variable ?? [], "variableId"),
    ];

    let md = `# GTM Workspace Diff\n\n`;
    md += `**Workspace:** ${workspacePath}\n`;
    md += `**Live version:** ${liveVersionId} ("${liveVersion.data.name ?? "unnamed"}")\n`;
    md += `**Date:** ${new Date().toISOString()}\n\n`;

    let totalChanges = 0;
    for (const diff of diffs) {
      const count = diff.added.length + diff.removed.length + diff.modified.length;
      totalChanges += count;
      if (count === 0) {
        md += `## ${diff.label}\n\nNo changes.\n\n`;
        continue;
      }
      md += `## ${diff.label}\n\n`;
      if (diff.added.length > 0) {
        md += `### Added (${diff.added.length})\n`;
        for (const name of diff.added) md += `- + ${name}\n`;
        md += `\n`;
      }
      if (diff.removed.length > 0) {
        md += `### Removed (${diff.removed.length})\n`;
        for (const name of diff.removed) md += `- - ${name}\n`;
        md += `\n`;
      }
      if (diff.modified.length > 0) {
        md += `### Modified (${diff.modified.length})\n`;
        for (const m of diff.modified) md += `- ~ ${m.name} — changed: ${m.changedFields.join(", ")}\n`;
        md += `\n`;
      }
    }

    if (totalChanges === 0) {
      md += `\n✅ Workspace is in sync with the live version.\n`;
    }

    return { content: [{ type: "text" as const, text: md }] };
  },
);

// ===========================================================================
// Start
// ===========================================================================
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  process.stderr.write(`tagmanager-mcp v${VERSION} running on stdio\n`);
}

main().catch((err) => {
  process.stderr.write(`Fatal: ${err}\n`);
  process.exit(1);
});
