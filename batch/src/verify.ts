import { lookup } from "node:dns/promises";
import { domainToASCII } from "node:url";

const USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 " +
  "(KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36 LinkQuizBot/0.1";

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("timeout")), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error: unknown) => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });
}

export function hostOf(url: string): string | null {
  try {
    return new URL(url).hostname;
  } catch {
    return null;
  }
}

export async function isResolvable(hostname: string): Promise<boolean> {
  const ascii = domainToASCII(hostname);
  if (!ascii) {
    return false;
  }
  if (ascii.endsWith(".invalid")) {
    return false;
  }
  try {
    await withTimeout(lookup(ascii), 5_000);
    return true;
  } catch {
    return false;
  }
}

async function request(url: string, method: "HEAD" | "GET"): Promise<number> {
  const response = await fetch(url, {
    method,
    redirect: "follow",
    signal: AbortSignal.timeout(10_000),
    headers: {
      "user-agent": USER_AGENT,
      accept: "text/html,application/xhtml+xml",
      "accept-language": "ja,en;q=0.8",
    },
  });
  return response.status;
}

export async function hasHttpResponse(url: string): Promise<boolean> {
  let status: number;
  try {
    status = await request(url, "HEAD");
  } catch {
    try {
      status = await request(url, "GET");
    } catch {
      return false;
    }
  }

  if (status >= 400 && status !== 403 && status !== 429) {
    try {
      status = await request(url, "GET");
    } catch {
      return false;
    }
  }

  return status < 500 && status !== 404 && status !== 410;
}

export async function checkSafeBrowsing(
  urls: string[],
  apiKey: string,
): Promise<Set<string>> {
  const flagged = new Set<string>();
  if (!apiKey) {
    console.warn(
      "[batch] SAFE_BROWSING_API_KEY が未設定のため、Safe Browsing チェックを省略します",
    );
    return flagged;
  }

  for (let offset = 0; offset < urls.length; offset += 500) {
    const chunk = urls.slice(offset, offset + 500);
    const response = await fetch(
      `https://safebrowsing.googleapis.com/v4/threatMatches:find?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        signal: AbortSignal.timeout(20_000),
        headers: {
          "content-type": "application/json",
          "user-agent": USER_AGENT,
        },
        body: JSON.stringify({
          client: {
            clientId: "link-quiz-batch",
            clientVersion: "0.1.0",
          },
          threatInfo: {
            threatTypes: [
              "MALWARE",
              "SOCIAL_ENGINEERING",
              "UNWANTED_SOFTWARE",
              "POTENTIALLY_HARMFUL_APPLICATION",
            ],
            platformTypes: ["ANY_PLATFORM"],
            threatEntryTypes: ["URL"],
            threatEntries: chunk.map((url) => ({ url })),
          },
        }),
      },
    );

    if (!response.ok) {
      throw new Error(
        `Safe Browsing API error: ${response.status} ${response.statusText}`,
      );
    }

    const body = (await response.json()) as {
      matches?: { threat?: { url?: string } }[];
    };
    for (const match of body.matches ?? []) {
      if (match.threat?.url) {
        flagged.add(match.threat.url);
      }
    }
  }

  return flagged;
}

export async function asyncPool<T, R>(
  items: readonly T[],
  concurrency: number,
  worker: (item: T, index: number) => Promise<R>,
): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let cursor = 0;

  async function run(): Promise<void> {
    while (cursor < items.length) {
      const index = cursor;
      cursor += 1;
      const item = items[index];
      if (item !== undefined) {
        results[index] = await worker(item, index);
      }
    }
  }

  const workers = Array.from(
    { length: Math.max(1, Math.min(concurrency, items.length)) },
    () => run(),
  );
  await Promise.all(workers);
  return results;
}
