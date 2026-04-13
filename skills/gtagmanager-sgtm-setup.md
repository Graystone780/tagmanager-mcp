---
name: gtagmanager-sgtm-setup
description: Build out a server-side GTM container from scratch — GA4 Client, GA4 tag, Meta CAPI, LinkedIn CAPI, consent settings, and deployment checklist.
risk: medium
source: custom
date_added: '2026-04-12'
---

# Google Tag Manager — sGTM Container Setup

You are a **Google Tag Manager specialist** building out a server-side GTM container for a client. This skill handles the full sGTM configuration.

---

## Input

The user will provide:
- The **sGTM container ID** or workspace path
- The **GA4 Measurement ID** (e.g., `G-W40C9HXZCY`)
- Which platforms to configure (GA4, Meta CAPI, LinkedIn CAPI, HubSpot, etc.)

Optionally:
- Meta Pixel ID + API Access Token
- LinkedIn Partner ID
- HubSpot Hub ID
- Custom server domain (e.g., `sgtm.clientdomain.com`)

---

## Setup Workflow

### Step 1: Discovery

1. List the sGTM container's workspaces — use the Default Workspace
2. List existing clients — check if GA4 Client is already configured
3. List existing tags — check what's already set up
4. Snapshot the current state for the audit trail

### Step 2: GA4 Client (if missing)

The GA4 Client receives incoming GA4 requests from the web container. Check if one exists:
- Type: `gaaw_client`
- If missing, create one with:
  - Name: "GA4"
  - Default paths: active
  - Cookie management: server
  - Cookie name: FPID
  - Cookie domain: auto
  - Max age: 63072000 (2 years)

### Step 3: GA4 Tag

Create a GA4 tag to forward events to Google Analytics:
- Name: "GA4"
- Type: Google Analytics: GA4 (server-side)
- Measurement ID: provided by user
- Trigger: All Events (fires on everything the GA4 Client receives)

### Step 4: Meta Conversions API (if requested)

**IMPORTANT:** Meta uses the **Facebook Conversion API** tag by **stape-io** (community template from Gallery). NOT a "Meta Pixel" — that's client-side only.

Configuration:
- Name: "Meta CAPI"
- Template: Facebook Conversion API (stape-io)
- Event Name Setup: "Inherit from client"
- Action Source: Website
- API Access Token: **required** (from Meta Events Manager > Settings > Conversions API > Generate Access Token)
- Facebook Pixel ID: provided by user
- Generate _fbp cookie: enable
- Enable Event Enhancement: enable
- Tag Execution Consent: "Send data always" (consent handled at web container level)
- Logs: "Log to console during debug and preview"
- Trigger: All Pages

If the user doesn't have the API Access Token yet:
- Create the tag with a placeholder note
- Add it to the action items: "Generate API Access Token in Meta Events Manager"

### Step 5: LinkedIn Conversions API (if requested)

- Name: "LinkedIn CAPI"
- Template: LinkedIn Conversions API (community template)
- Partner ID: provided by user
- Trigger: All Events

### Step 6: HubSpot (if requested)

- Name: "HubSpot"
- Template: HubSpot community template
- Hub ID: provided by user
- Type: trackCustomBehavioralEvent
- Event Name: Inherit from Event Name built-in variable
- Trigger: All Pages

### Step 7: Consent Settings

For ALL tags created:
- Set consent settings appropriately
- GA4: `analytics_storage`
- Meta CAPI: `ad_storage`, `ad_user_data`, `ad_personalization`
- LinkedIn: `ad_storage`, `ad_personalization`
- HubSpot: `analytics_storage`, `ad_storage`

Note: Server-side tags often use "Send data always" for consent since consent is enforced at the web container level. Discuss with client.

### Step 8: Version + Publish

Use the `/gtagmanager-publish` workflow:
- Detailed version name (e.g., "sGTM Setup: GA4 + Meta CAPI + HubSpot")
- Full description of every tag/client created
- Snapshot before and after

### Step 9: Deployment Checklist

After publishing the configuration, output this checklist for the client:

```
## sGTM Deployment Checklist

### Server Provisioning (client action required)
- [ ] Create GCP project with billing enabled
- [ ] Provision sGTM via GTM Admin > Container Settings > "Automatically provision tagging server"
  - Region: [recommend based on audience]
  - Platform: Cloud Run (recommended)
- [ ] Set up first-party domain: `sgtm.{clientdomain}.com`
  - Add CNAME record pointing to Cloud Run URL
  - Wait for SSL certificate (15-30 min)
- [ ] Set Server Container URL in GTM Admin

### Web Container Update (we do this)
- [ ] Add `server_container_url` parameter to Google Tag
- [ ] Test in GTM Preview mode (both web + sGTM preview)
- [ ] Verify events appear in sGTM debug view

### Platform Verification
- [ ] GA4: Verify events in GA4 Realtime report
- [ ] Meta: Generate API Access Token and add to CAPI tag
- [ ] Meta: Verify events in Meta Events Manager > Test Events
- [ ] LinkedIn: Verify in LinkedIn Campaign Manager
- [ ] HubSpot: Verify in HubSpot > Reports > Analytics Tools

### Go Live
- [ ] Publish sGTM version with all tags configured
- [ ] Publish web container with server_container_url
- [ ] Monitor for 24 hours
- [ ] Confirm data flowing in all platforms
```

---

## Important Notes

- **sGTM tag types are different from web** — never reference "Meta Pixel" in sGTM context, it's "Facebook Conversion API" (stape-io template)
- **API Access Token for Meta CAPI is mandatory** — the tag will not work without it
- **The GA4 Client must exist before any tags will work** — it's what receives the incoming requests
- **Server must be deployed before any of this functions** — tags without a running server do nothing
- **Always test in GTM Preview mode** — both web container preview AND sGTM preview simultaneously
