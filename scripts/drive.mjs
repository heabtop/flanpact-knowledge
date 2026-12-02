import { createSign } from "node:crypto";
import { mkdir, writeFile, rename } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const API = "https://www.googleapis.com/drive/v3";
const FOLDER = "application/vnd.google-apps.folder";
const DOC = "application/vnd.google-apps.document";
const RASTER = new Set([
  "image/png",
  "image/jpeg",
  "image/gif",
  "image/webp",
  "image/avif",
]);
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export class DriveClient {
  constructor(credentials, request = fetch, sleep = pause) {
    if (!credentials?.client_email || !credentials?.private_key) {
      throw new Error(
        "В GOOGLE_SERVICE_ACCOUNT_JSON нужны client_email и private_key сервисной учётной записи.",
      );
    }
    this.credentials = credentials;
    this.fetch = request;
    this.sleep = sleep;
    this.token = null;
    this.expiresAt = 0;
  }

  async request(url, options = {}) {
    for (let attempt = 0; attempt < 5; attempt++) {
      let response;
      try {
        response = await this.fetch(url, {
          ...options,
          signal: AbortSignal.timeout(60000),
        });
      } catch (error) {
        if (attempt === 4)
          throw new Error("Не удалось связаться с Google Drive.", {
            cause: error,
          });
        await this.sleep(1000 * 2 ** attempt);
        continue;
      }
      if (response.ok) return response;
      // Drive sometimes reports rate limits as HTTP 403.
      const body = await response.text();
      const limited =
        response.status === 403 &&
        /rateLimitExceeded|userRateLimitExceeded/.test(body);
      if (
        (limited || [429, 500, 502, 503, 504].includes(response.status)) &&
        attempt < 4
      ) {
        const seconds = Number(response.headers.get("retry-after"));
        await this.sleep(
          Math.min(seconds > 0 ? seconds * 1000 : 1000 * 2 ** attempt, 60000),
        );
        continue;
      }
      // Error bodies and request options may contain private data. Keep logs limited to status codes.
      const error = new Error(
        `Google Drive вернул HTTP ${response.status}. Проверь доступ к папке и Google Drive API.`,
      );
      error.status = response.status;
      throw error;
    }
  }

  async accessToken() {
    if (this.token && Date.now() < this.expiresAt) return this.token;
    const issued = Math.floor(Date.now() / 1000);
    const encode = (object) =>
      Buffer.from(JSON.stringify(object)).toString("base64url");
    const claim =
      encode({ alg: "RS256", typ: "JWT" }) +
      "." +
      encode({
        iss: this.credentials.client_email,
        scope: "https://www.googleapis.com/auth/drive.readonly",
        aud: "https://oauth2.googleapis.com/token",
        iat: issued,
        exp: issued + 3600,
      });
    const signer = createSign("RSA-SHA256");
    signer.update(claim);
    const assertion =
      claim + "." + signer.sign(this.credentials.private_key, "base64url");
    const response = await this.request("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
        assertion,
      }),
    });
    const data = await response.json();
    if (!data.access_token) throw new Error("Google не выдал токен доступа.");
    this.token = data.access_token;
    this.expiresAt = Date.now() + (Number(data.expires_in) - 60) * 1000;
    return this.token;
  }

  async get(path, parameters = {}) {
    const url = new URL(`${API}/${path}`);
    url.search = new URLSearchParams(parameters).toString();
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        return await this.request(url, {
          headers: { Authorization: `Bearer ${await this.accessToken()}` },
        });
      } catch (error) {
        if (error.status !== 401 || attempt) throw error;
        this.token = null;
      }
    }
  }

  async children(folderId) {
    const files = [];
    let pageToken;
    do {
      const response = await this.get("files", {
        q: `'${folderId}' in parents and trashed = false`,
        fields:
          "nextPageToken,incompleteSearch,files(id,name,mimeType,modifiedTime,parents,capabilities(canDownload))",
        pageSize: "1000",
        supportsAllDrives: "true",
        includeItemsFromAllDrives: "true",
        ...(pageToken ? { pageToken } : {}),
      });
      const data = await response.json();
      if (data.incompleteSearch)
        throw new Error(
          "Google вернул неполный список файлов. Публикация остановлена.",
        );
      files.push(...(data.files || []));
      pageToken = data.nextPageToken;
    } while (pageToken);
    return files.sort(
      (a, b) =>
        a.name.localeCompare(b.name, "ru", { numeric: true }) ||
        a.id.localeCompare(b.id),
    );
  }
}

export async function collectDrive(client, rootId) {
  if (!/^[\w-]+$/.test(rootId))
    throw new Error("Укажи ID папки Google Drive в GOOGLE_DRIVE_FOLDER_ID.");
  const meta = await (
    await client.get(`files/${rootId}`, {
      fields: "id,name,mimeType,trashed",
      supportsAllDrives: "true",
    })
  ).json();
  if (meta.mimeType !== FOLDER || meta.trashed)
    throw new Error(
      "Корневой объект должен быть действующей папкой Google Drive.",
    );
  const folders = [{ id: rootId, parentId: null, name: meta.name }];
  const documents = [];
  const assets = [];
  const visited = new Set([rootId]);
  let skipped = 0;
  for (let index = 0; index < folders.length; index++) {
    const folder = folders[index];
    for (const file of await client.children(folder.id)) {
      if (visited.has(file.id)) continue;
      visited.add(file.id);
      if (file.mimeType === FOLDER) {
        folders.push({ id: file.id, parentId: folder.id, name: file.name });
      } else if (file.mimeType === DOC || /\.md$/i.test(file.name)) {
        if (file.capabilities?.canDownload === false)
          throw new Error("Скачивание одной из статей запрещено владельцем.");
        const response =
          file.mimeType === DOC
            ? await client.get(`files/${file.id}/export`, {
                mimeType: "text/markdown",
              })
            : await client.get(`files/${file.id}`, {
                alt: "media",
                supportsAllDrives: "true",
              });
        documents.push({
          id: file.id,
          folderId: folder.id,
          title: file.name.replace(/\.md$/i, ""),
          sourceName: file.name,
          modifiedTime: file.modifiedTime,
          markdown: (await response.text()).replace(/^\uFEFF/, ""),
        });
      } else if (RASTER.has(file.mimeType)) {
        const response = await client.get(`files/${file.id}`, {
          alt: "media",
          supportsAllDrives: "true",
        });
        const bytes = Buffer.from(await response.arrayBuffer());
        assets.push({
          id: file.id,
          folderId: folder.id,
          name: file.name,
          data: `data:${file.mimeType};base64,${bytes.toString("base64")}`,
        });
      } else {
        skipped++;
      }
    }
  }
  return {
    version: 1,
    rootId,
    syncedAt: new Date().toISOString(),
    folders,
    documents,
    assets,
    skipped,
  };
}

async function main() {
  let credentials;
  try {
    credentials = JSON.parse(process.env.GOOGLE_SERVICE_ACCOUNT_JSON || "");
  } catch {
    throw new Error(
      "Добавь JSON-ключ сервисной учётной записи в секрет GOOGLE_SERVICE_ACCOUNT_JSON.",
    );
  }
  const snapshot = await collectDrive(
    new DriveClient(credentials),
    process.env.GOOGLE_DRIVE_FOLDER_ID || "",
  );
  const output = resolve("work/content.json");
  await mkdir(dirname(output), { recursive: true });
  await writeFile(output + ".tmp", JSON.stringify(snapshot), { mode: 0o600 });
  await rename(output + ".tmp", output);
  console.log(
    `Получено статей: ${snapshot.documents.length}, папок: ${snapshot.folders.length - 1}, изображений: ${snapshot.assets.length}. Других файлов: ${snapshot.skipped}.`,
  );
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(resolve(process.argv[1])).href
) {
  main().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
