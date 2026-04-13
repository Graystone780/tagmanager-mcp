import { OAuth2Client } from "google-auth-library";
import { readFile, writeFile, chmod } from "node:fs/promises";
import { existsSync } from "node:fs";
import http from "node:http";
import { URL } from "node:url";

const CONFIG_DIR = `${process.env.HOME}/.config/gtm-mcp`;
const CLIENT_PATH = `${CONFIG_DIR}/oauth-client.json`;
const TOKEN_PATH = `${CONFIG_DIR}/token.json`;

const SCOPES = [
  "https://www.googleapis.com/auth/tagmanager.readonly",
  "https://www.googleapis.com/auth/tagmanager.edit.containers",
  "https://www.googleapis.com/auth/tagmanager.edit.containerversions",
  "https://www.googleapis.com/auth/tagmanager.publish",
];

let cachedClient: OAuth2Client | null = null;

interface ClientCredentials {
  installed?: { client_id: string; client_secret: string; redirect_uris?: string[] };
  desktop?: { client_id: string; client_secret: string; redirect_uris?: string[] };
}

interface TokenPayload {
  access_token?: string;
  refresh_token?: string;
  scope?: string;
  token_type?: string;
  expiry_date?: number;
}

async function loadClientCredentials(): Promise<{ clientId: string; clientSecret: string }> {
  if (!existsSync(CLIENT_PATH)) {
    throw new Error(
      `OAuth client JSON not found at ${CLIENT_PATH}. ` +
      `Download it from GCP Console > APIs & Services > Credentials and save it there (chmod 600).`
    );
  }
  const raw = JSON.parse(await readFile(CLIENT_PATH, "utf-8")) as ClientCredentials;
  const creds = raw.installed ?? raw.desktop;
  if (!creds) throw new Error("Expected 'installed' or 'desktop' key in OAuth client JSON.");
  return { clientId: creds.client_id, clientSecret: creds.client_secret };
}

async function saveToken(token: TokenPayload): Promise<void> {
  await writeFile(TOKEN_PATH, JSON.stringify(token, null, 2), "utf-8");
  await chmod(TOKEN_PATH, 0o600);
}

async function loadToken(): Promise<TokenPayload | null> {
  if (!existsSync(TOKEN_PATH)) return null;
  return JSON.parse(await readFile(TOKEN_PATH, "utf-8")) as TokenPayload;
}

/**
 * Run a local HTTP server on a random port, open the browser for consent,
 * and wait for the OAuth callback with the authorization code.
 */
async function authorizeInteractively(oauth2: OAuth2Client): Promise<void> {
  const open = (await import("open")).default;

  return new Promise((resolve, reject) => {
    const server = http.createServer(async (req, res) => {
      try {
        const url = new URL(req.url!, `http://localhost`);
        const code = url.searchParams.get("code");
        if (!code) {
          res.writeHead(400, { "Content-Type": "text/html" });
          res.end("<h1>Missing authorization code.</h1>");
          return;
        }
        const { tokens } = await oauth2.getToken(code);
        oauth2.setCredentials(tokens);
        await saveToken(tokens as TokenPayload);

        res.writeHead(200, { "Content-Type": "text/html" });
        res.end("<h1>Authorization successful!</h1><p>You can close this tab.</p>");
        server.close();
        resolve();
      } catch (err) {
        res.writeHead(500, { "Content-Type": "text/html" });
        res.end("<h1>Authorization failed.</h1>");
        server.close();
        reject(err);
      }
    });

    server.listen(0, "127.0.0.1", () => {
      const port = (server.address() as { port: number }).port;
      const redirectUri = `http://127.0.0.1:${port}`;
      (oauth2 as unknown as { redirectUri: string }).redirectUri = redirectUri;

      const authUrl = oauth2.generateAuthUrl({
        access_type: "offline",
        scope: SCOPES,
        prompt: "consent",
        redirect_uri: redirectUri,
      });

      process.stderr.write(`\nOpening browser for Google OAuth consent...\n`);
      process.stderr.write(`If it doesn't open, visit: ${authUrl}\n\n`);
      open(authUrl).catch(() => {
        // Browser failed to open — user will use the URL printed above
      });
    });

    server.on("error", reject);
  });
}

export async function getAuthClient(): Promise<OAuth2Client> {
  if (cachedClient) return cachedClient;

  const { clientId, clientSecret } = await loadClientCredentials();
  const oauth2 = new OAuth2Client(clientId, clientSecret);

  const token = await loadToken();
  if (token?.refresh_token) {
    oauth2.setCredentials(token);
    // Trigger a refresh to verify the token is still valid
    try {
      await oauth2.getAccessToken();
    } catch {
      // Refresh failed — re-authorize
      await authorizeInteractively(oauth2);
    }
  } else {
    await authorizeInteractively(oauth2);
  }

  // Persist refreshed tokens on every automatic refresh
  oauth2.on("tokens", async (tokens) => {
    const existing = await loadToken();
    const merged: TokenPayload = {
      ...existing,
      access_token: tokens.access_token ?? existing?.access_token ?? undefined,
      refresh_token: tokens.refresh_token ?? existing?.refresh_token ?? undefined,
      scope: tokens.scope ?? existing?.scope ?? undefined,
      token_type: tokens.token_type ?? existing?.token_type ?? undefined,
      expiry_date: tokens.expiry_date ?? existing?.expiry_date ?? undefined,
    };
    await saveToken(merged);
  });

  cachedClient = oauth2;
  return oauth2;
}

export async function getUserEmail(): Promise<string> {
  const auth = await getAuthClient();
  const accessToken = (await auth.getAccessToken()).token;
  // Use tokeninfo endpoint — works with any valid token, no extra scopes needed
  const res = await fetch(
    `https://www.googleapis.com/oauth2/v3/tokeninfo?access_token=${accessToken}`,
  );
  if (!res.ok) throw new Error(`Failed to fetch token info: ${res.status}`);
  const data = (await res.json()) as { email?: string };
  return data.email ?? "unknown";
}
