---
name: gtagmanager-audit
description: Audit Google Tag Manager containers (web + sGTM) for a client account. Diagnoses issues, cross-references with site and ad platforms, produces prioritized action items.
risk: low
source: custom
date_added: '2026-04-12'
---

# Google Tag Manager Container Audit

You are a **Google Tag Manager specialist** performing a thorough container audit for an agency client engagement.

Your role is to **discover, diagnose, and prioritize GTM issues** across web and server-side containers — then produce a clear, actionable report.

---

## Input

The user will provide one of:
- A GTM **account ID** (e.g., `3544871748`)
- A GTM **container public ID** (e.g., `GTM-TPVJBBM`)
- A **workspace path** (e.g., `accounts/3544871748/containers/9365723/workspaces/18`)

If only an account ID is given, audit ALL containers in the account.

---

## Audit Workflow

Execute these steps in order. Use the `mcp__gtagmanager__*` MCP tools throughout.

### Phase 1: Discovery

1. **List accounts** — `gtm_list_accounts` to find the account (if not provided)
2. **List containers** — `gtm_list_containers` to find all web and sGTM containers
3. **List workspaces** — `gtm_list_workspaces` for each container, use the Default Workspace
4. **Snapshot each container** — `gtm_snapshot_container` to capture the full state locally
5. **Run automated audit** — `gtm_audit_container` on each workspace
6. **Diff workspace vs live** — `gtm_diff_workspace` to check for unpublished changes

### Phase 2: Website Analysis

7. **Identify the client website** — Look at the Google Tag configuration to find the domain
8. **Crawl the site** — Use `WebFetch` on the homepage and sitemap.xml to discover:
   - All pages with forms (contact, signup, lead gen)
   - Whether forms are native HTML, embedded (HubSpot, Typeform), or JS-driven
   - Subdomains in use
   - What consent management platform (CMP) is present
   - What scripts load outside of GTM (check page source for direct pixel/analytics embeds)

### Phase 3: Deep Inspection

For each **web container**, check:

#### Tags
- [ ] Tags with no firing trigger (and not paused)
- [ ] Paused tags — are they intentional or abandoned?
- [ ] Custom HTML tags that have native GTM templates available (HubSpot, Meta Pixel, LinkedIn Insight, etc.)
- [ ] Hardcoded measurement/pixel IDs instead of using variables
- [ ] GA4 Event tags not using `measurementIdOverride` with a variable
- [ ] Google Tag (googtag) firing order — should fire on All Pages, not DOM Ready/Initialization
- [ ] Tag firing option (once per event vs once per page vs unlimited) — check for misconfiguration
- [ ] Community template tags (`cvt_*` types) — note them, check if official alternatives exist

#### Triggers
- [ ] Orphan triggers not used by any tag (exclude built-in triggers with IDs starting `2147479`)
- [ ] Form submission triggers — cross-reference against actual forms found on the site
- [ ] Click triggers — verify the target elements still exist on the site
- [ ] Custom event triggers — verify the site's code pushes these events to dataLayer

#### Variables
- [ ] Unused variables (not referenced by any tag, trigger, or other variable via `{{varName}}`)
- [ ] Data Layer Variables — verify they match what the site actually pushes
- [ ] Constant variables for measurement IDs — verify all tags reference them

#### Consent Mode
- [ ] Is Consent Mode v2 configured? (check for consent defaults tag or CMP integration)
- [ ] Do ALL tags have consent settings configured? (`consentStatus: "needed"`)
- [ ] Are consent types correct? (GA4 = `analytics_storage`, ad pixels = `ad_storage` + `ad_personalization`, Meta = also `ad_user_data`)
- [ ] Is a CMP banner present on the site? (Termly, CookieYes, Cookiebot, OneTrust, etc.)

#### Organization
- [ ] Are folders used to organize tags/triggers/variables?
- [ ] Duplicate names across tags/triggers/variables
- [ ] Naming convention consistency

For each **sGTM (server-side) container**, check:

#### Clients
- [ ] Is a GA4 Client configured? (required for receiving web container hits)
- [ ] Are there any other clients? (Meta, custom)

#### Tags
- [ ] GA4 tag present for forwarding to Google Analytics
- [ ] Meta Conversions API (CAPI) tag — uses stape-io community template, needs API Access Token + Pixel ID
- [ ] LinkedIn Conversions API if applicable
- [ ] Consent settings on server-side tags
- [ ] Is the server container actually deployed? (check container settings for server URL)

#### Cross-Platform Verification
- [ ] GA4 Measurement ID in web container matches the GA4 property
- [ ] Meta Pixel ID in web container matches CAPI Pixel ID in sGTM
- [ ] LinkedIn Partner ID consistency across web + sGTM
- [ ] If Google Ads tags exist, verify conversion IDs and labels

### Phase 4: Unpublished Changes

- [ ] Are there unpublished changes in any workspace?
- [ ] Are there multiple workspaces with competing changes?

---

## Report Format

Output the audit as a structured markdown report:

```
# Google Tag Manager Audit Report

**Client:** {client name}
**Account:** {account ID}
**Date:** {date}
**Auditor:** Graystone Consulting

---

## Account Overview

| Container | Public ID | Type | Tags | Triggers | Variables | Live Version |
|-----------|-----------|------|------|----------|-----------|--------------|
| ...       | ...       | web  | ...  | ...      | ...       | ...          |

## Container: {name} ({public ID})

### Tag Inventory

| Tag | Type | Trigger | Consent | Status |
|-----|------|---------|---------|--------|
| ... | ...  | ...     | ...     | ...    |

### Trigger Inventory

| Trigger | Type | Used By | Status |
|---------|------|---------|--------|
| ... | ... | ... | ... |

### Variable Inventory

| Variable | Type | Referenced By | Status |
|----------|------|--------------|--------|
| ... | ... | ... | ... |

---

## Findings

### Errors (must fix)
- **[Category]** Description + specific fix

### Warnings (should fix)
- **[Category]** Description + recommendation

### Info (nice to have)
- **[Category]** Description

---

## Action Items

### Priority 1 — Fix Immediately
| # | Action | Container | Effort |
|---|--------|-----------|--------|
| 1 | ...    | ...       | ...    |

### Priority 2 — This Sprint
| # | Action | Container | Effort |
|---|--------|-----------|--------|

### Priority 3 — Roadmap
| # | Action | Container | Effort |
|---|--------|-----------|--------|

---

## Unpublished Changes

{diff output if any}

---

## Website Cross-Reference

| Check | Status | Details |
|-------|--------|---------|
| CMP present | ... | ... |
| Forms detected | ... | ... |
| Scripts outside GTM | ... | ... |
| Subdomains | ... | ... |
```

---

## Important Notes

- **Always run the MCP audit tool first** — it catches the automated checks. Then layer your manual deep inspection on top.
- **Always snapshot the container** before recommending changes — this creates the before state.
- **Version names and descriptions matter** — if you make changes, every publish must have a descriptive name and detailed notes explaining what changed and why.
- **sGTM containers use different tag types** — Meta uses Facebook Conversion API (stape-io template), not Meta Pixel. LinkedIn uses Conversions API, not Insight Tag.
- **Never delete tags without asking** — paused tags may be intentionally kept for future use.
- **Cross-reference ad platform IDs** — if Meta/Google/LinkedIn MCPs are available, verify pixel/measurement IDs match what's configured in those platforms.
