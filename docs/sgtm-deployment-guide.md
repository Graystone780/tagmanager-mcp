# Server-Side GTM Deployment Guide

**Container:** GTM-5XG9K5MN (Graystone, LLC)
**Account:** 3544871748

---

## Prerequisites

- Google Cloud account with billing enabled
- A subdomain for sGTM (e.g., `sgtm.graystoneconsulting.co`)
- DNS access to create CNAME/A records

---

## Step 1: Create a Google Cloud Project

1. Go to https://console.cloud.google.com
2. Create a new project (e.g., "graystone-sgtm")
3. Enable billing on the project
4. Note your **Project ID** (you'll need it)

## Step 2: Provision the sGTM Container

1. Go to https://tagmanager.google.com
2. Open **GTM-5XG9K5MN** (the server container)
3. Click **Admin** (gear icon) > **Container Settings**
4. Under "Server Container URL", you'll see a provisioning option
5. Click **"Automatically provision tagging server"**
   - Select your GCP project
   - Choose **Cloud Run** (recommended — cheaper, auto-scales to zero)
   - Region: `us-central1` (or closest to your audience)
6. GTM will create:
   - A Cloud Run service
   - A preview server (for GTM Preview mode)
   - The necessary IAM permissions

## Step 3: Set Up Your First-Party Domain

**Why:** A first-party domain (your own subdomain) prevents ad blockers from blocking sGTM requests and ensures cookies are set as first-party.

1. Choose a subdomain: `sgtm.graystoneconsulting.co` (recommended)
2. In Google Cloud Console > Cloud Run:
   - Find your sGTM service
   - Go to **Domain Mappings** > **Add Mapping**
   - Map `sgtm.graystoneconsulting.co` to the service
3. In your DNS provider (wherever graystoneconsulting.co is managed):
   - Add a **CNAME record**: `sgtm` -> the Cloud Run URL provided
4. Wait for SSL certificate provisioning (can take 15-30 minutes)
5. Back in GTM > Admin > Container Settings:
   - Set **Server Container URL** to `https://sgtm.graystoneconsulting.co`

## Step 4: Configure sGTM Tags (via MCP or GTM UI)

Once the server is running, these need to be set up in the sGTM container:

### GA4 Client (receives incoming hits)
- Type: GA4 Client
- This automatically handles GA4 requests from the web container

### GA4 Tag (forwards to Google Analytics)
- Type: Google Analytics: GA4
- Measurement ID: G-W40C9HXZCY
- Fires on: All GA4 client events

### (Optional) Additional tags to add later:
- **Meta Conversions API (CAPI)** — server-side conversion tracking, replaces/supplements client-side FB Pixel. Requires:
    - Meta Pixel ID (e.g., `1707107992927708`)
    - API Access Token (generate in Meta Events Manager > Settings > Conversions API > Generate Access Token)
    - The access token goes into the CAPI tag configuration in the sGTM container
- **LinkedIn Conversions API** — server-side LinkedIn conversion tracking
- **HubSpot** — server-side event forwarding

## Step 5: Update Web Container

After sGTM is deployed, update the web container's Google Tag (tag 20) to send hits through the server:

1. In the Google Tag, add a config parameter:
   - Key: `server_container_url`
   - Value: `https://sgtm.graystoneconsulting.co`
2. This routes all GA4 traffic through your server first

## Step 6: Verify

1. Open GTM Preview mode for the **sGTM container**
2. Visit graystoneconsulting.co in another tab
3. You should see incoming GA4 requests in the sGTM preview
4. Verify the GA4 tag fires and forwards to Google Analytics

---

## Cost Estimate

Cloud Run pricing for sGTM (typical low-traffic B2B site):
- **$0-5/month** if traffic is under 50K requests/month
- Cloud Run scales to zero when idle
- Preview server: ~$5-10/month (always-on for GTM Preview mode)

**Total estimate: ~$10-15/month**

---

## After Deployment

Once deployed, run this via Claude Code to configure the sGTM container:
```
# List clients to verify GA4 Client exists
gtm_list_clients on accounts/3544871748/containers/230937261/workspaces/2

# Run audit
gtm_audit_container on accounts/3544871748/containers/230937261/workspaces/2
```

The MCP server has `gtm_create_client` and `gtm_create_tag` tools ready for sGTM configuration.
