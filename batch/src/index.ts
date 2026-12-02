import mysql, { type Pool } from "mysql2/promise";
import { buildCorrectCandidates } from "./correct";
import { env } from "./env";
import {
  buildFakeCandidates,
  FAKE_SHARES,
  groupForPattern,
  type FakeGroup,
} from "./fake";
import {
  insertQuestions,
  loadExistingState,
  questionKey,
  type ExistingState,
} from "./insert";
import type { CorrectCandidate, FakeCandidate, QuestionSeed } from "./types";
import {
  asyncPool,
  checkSafeBrowsing,
  hasHttpResponse,
  hostOf,
  isResolvable,
} from "./verify";

type Difficulty = 1 | 2 | 3;
const ALL_DIFFICULTIES: Difficulty[] = [1, 2, 3];

interface Options {
  target: number;
  correctTarget: number;
  concurrency: number;
  difficulties: Difficulty[];
  offline: boolean;
  dryRun: boolean;
}

function readEnvInt(name: string, fallback: number): number {
  const raw = process.env[name];
  if (!raw) {
    return fallback;
  }
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function usage(): void {
  console.log(`使い方:
  npm run generate -w batch -- [generate] [options]

オプション:
  --target <number>          難易度ごとの問題数（既定: 1000）
  --correct-target <number>  難易度ごとの正しいURL数（既定: 500）
  --difficulty <1|2|3|all>   対象の難易度（既定: all）
  --concurrency <number>     検証の同時実行数（既定: 24）
  --offline                  実在検証を省略する（開発用）
  --dry-run                  DBに保存せず件数だけ確認する
  --help                     このヘルプを表示する
`);
}

function readValue(
  args: string[],
  index: number,
  name: string,
): { value: string; next: number } {
  const arg = args[index] ?? "";
  const equals = arg.indexOf("=");
  if (equals >= 0) {
    return { value: arg.slice(equals + 1), next: index + 1 };
  }
  const value = args[index + 1];
  if (value === undefined) {
    throw new Error(`${name} の値がありません`);
  }
  return { value, next: index + 2 };
}

function parseDifficulty(value: string): Difficulty[] {
  if (value === "all") {
    return [...ALL_DIFFICULTIES];
  }
  const parsed = value
    .split(",")
    .map((part) => Number.parseInt(part.trim(), 10))
    .filter((part): part is Difficulty => part === 1 || part === 2 || part === 3);
  if (parsed.length === 0) {
    throw new Error("難易度は 1, 2, 3, all のいずれかで指定してください");
  }
  return [...new Set(parsed)];
}

function parseOptions(argv: string[]): Options | null {
  const args = [...argv];
  if (args[0] === "generate") {
    args.shift();
  }
  if (args.includes("--help") || args.includes("-h")) {
    usage();
    return null;
  }

  const options: Options = {
    target: readEnvInt("BATCH_TARGET", 1000),
    correctTarget: readEnvInt("BATCH_CORRECT_TARGET", 500),
    concurrency: readEnvInt("BATCH_CONCURRENCY", 24),
    difficulties: process.env.BATCH_DIFFICULTY
      ? parseDifficulty(process.env.BATCH_DIFFICULTY)
      : [...ALL_DIFFICULTIES],
    offline: process.env.BATCH_OFFLINE === "true",
    dryRun: process.env.BATCH_DRY_RUN === "true",
  };

  for (let index = 0; index < args.length; ) {
    const arg = args[index] ?? "";
    if (arg === "--offline" || arg === "--skip-verify") {
      options.offline = true;
      index += 1;
    } else if (arg === "--dry-run") {
      options.dryRun = true;
      index += 1;
    } else if (arg.startsWith("--target")) {
      const { value, next } = readValue(args, index, "--target");
      options.target = Number.parseInt(value, 10);
      index = next;
    } else if (arg.startsWith("--correct-target")) {
      const { value, next } = readValue(args, index, "--correct-target");
      options.correctTarget = Number.parseInt(value, 10);
      index = next;
    } else if (arg.startsWith("--concurrency")) {
      const { value, next } = readValue(args, index, "--concurrency");
      options.concurrency = Number.parseInt(value, 10);
      index = next;
    } else if (arg.startsWith("--difficulty")) {
      const { value, next } = readValue(args, index, "--difficulty");
      options.difficulties = parseDifficulty(value);
      index = next;
    } else {
      throw new Error(`不明な引数です: ${arg}`);
    }
  }

  if (!Number.isInteger(options.target) || options.target < 1) {
    throw new Error("--target は1以上の整数で指定してください");
  }
  if (
    !Number.isInteger(options.correctTarget) ||
    options.correctTarget < 0
  ) {
    throw new Error("--correct-target は0以上の整数で指定してください");
  }
  if (!Number.isInteger(options.concurrency) || options.concurrency < 1) {
    throw new Error("--concurrency は1以上の整数で指定してください");
  }

  return options;
}

async function verifyCorrectCandidates(
  options: Options,
): Promise<CorrectCandidate[]> {
  const candidates = buildCorrectCandidates();
  console.log(`[batch] 正しいURL候補: ${candidates.length}件`);

  if (options.offline) {
    return candidates.slice(0, options.correctTarget);
  }

  const accepted: CorrectCandidate[] = [];
  const chunkSize = 50;

  for (let offset = 0; offset < candidates.length; offset += chunkSize) {
    const chunk = candidates.slice(offset, offset + chunkSize);
    const results = await asyncPool(
      chunk,
      options.concurrency,
      async (candidate) =>
        (await hasHttpResponse(candidate.url)) ? candidate : null,
    );
    for (const result of results) {
      if (result) {
        accepted.push(result);
      }
    }
    console.log(
      `[batch] 正しいURL検証: ${Math.min(offset + chunkSize, candidates.length)}/${candidates.length} (採用 ${accepted.length})`,
    );
    if (accepted.length >= options.correctTarget) {
      break;
    }
  }

  if (env.safeBrowsingApiKey) {
    try {
      const flagged = await checkSafeBrowsing(
        accepted.map((candidate) => candidate.url),
        env.safeBrowsingApiKey,
      );
      if (flagged.size > 0) {
        console.log(`[batch] Safe Browsing で除外: ${flagged.size}件`);
      }
      return accepted.filter((candidate) => !flagged.has(candidate.url));
    } catch (error) {
      console.warn("[batch] Safe Browsing チェックを省略しました", error);
    }
  } else {
    console.warn(
      "[batch] SAFE_BROWSING_API_KEY が未設定のため、Safe Browsing チェックを省略します",
    );
  }

  return accepted;
}

async function isFakeCandidateValid(
  candidate: FakeCandidate,
): Promise<boolean> {
  if (!candidate.needsDns) {
    return true;
  }
  const host = hostOf(candidate.url);
  if (!host) {
    return false;
  }
  return !(await isResolvable(host));
}

async function verifyFakeList(
  candidates: FakeCandidate[],
  target: number,
  difficulty: Difficulty,
  existing: ExistingState,
  options: Options,
  attempted: Set<string>,
  label: string,
): Promise<FakeCandidate[]> {
  const accepted: FakeCandidate[] = [];
  const chunkSize = 80;

  for (
    let offset = 0;
    offset < candidates.length && accepted.length < target;
    offset += chunkSize
  ) {
    const chunk = candidates
      .slice(offset, offset + chunkSize)
      .filter(
        (candidate) =>
          !attempted.has(candidate.url) &&
          !existing.keys.has(questionKey(difficulty, candidate.url)),
      );
    for (const candidate of chunk) {
      attempted.add(candidate.url);
    }

    const results = options.offline
      ? chunk
      : await asyncPool(chunk, options.concurrency, async (candidate) =>
          (await isFakeCandidateValid(candidate)) ? candidate : null,
        );

    for (const result of results) {
      if (result) {
        accepted.push(result);
        if (accepted.length >= target) {
          break;
        }
      }
    }

    console.log(
      `[batch] ?URL?? ${label}: ?? ${accepted.length}/${target} (?? ${Math.min(offset + chunkSize, candidates.length)})`,
    );
  }

  return accepted;
}

async function selectFakeCandidates(
  difficulty: Difficulty,
  needed: number,
  existing: ExistingState,
  options: Options,
): Promise<FakeCandidate[]> {
  if (needed <= 0) {
    return [];
  }

  const pool = buildFakeCandidates(difficulty);
  const shares = Object.entries(FAKE_SHARES[difficulty]).filter(
    (entry): entry is [FakeGroup, number] => entry[1] > 0,
  );
  const targets = new Map<FakeGroup, number>();
  let assigned = 0;

  for (const [group, share] of shares) {
    const count = Math.floor(needed * share);
    targets.set(group, count);
    assigned += count;
  }
  let remainder = needed - assigned;
  const ordered = [...shares].sort((a, b) => b[1] - a[1]);
  for (let index = 0; remainder > 0; index += 1) {
    const group = ordered[index % ordered.length]?.[0];
    if (group) {
      targets.set(group, (targets.get(group) ?? 0) + 1);
    }
    remainder -= 1;
  }

  const grouped = new Map<FakeGroup, FakeCandidate[]>();
  for (const candidate of pool) {
    const group = groupForPattern(candidate.generation_pattern);
    const list = grouped.get(group) ?? [];
    list.push(candidate);
    grouped.set(group, list);
  }

  const accepted: FakeCandidate[] = [];
  const attempted = new Set<string>();

  for (const [group, target] of targets) {
    if (target <= 0) {
      continue;
    }
    const selected = await verifyFakeList(
      grouped.get(group) ?? [],
      target,
      difficulty,
      existing,
      options,
      attempted,
      `???${difficulty}/${group}`,
    );
    accepted.push(...selected);
    if (accepted.length >= needed) {
      break;
    }
  }

  if (accepted.length < needed) {
    const fallback = pool.filter((candidate) => !attempted.has(candidate.url));
    const extra = await verifyFakeList(
      fallback,
      needed - accepted.length,
      difficulty,
      existing,
      options,
      attempted,
      `???${difficulty}/??`,
    );
    accepted.push(...extra);
  }

  if (accepted.length < needed) {
    console.warn(
      `[batch] ???${difficulty}??URL????????: ${accepted.length}/${needed}`,
    );
  }

  return accepted.slice(0, needed);
}

async function main(): Promise<void> {
  const options = parseOptions(process.argv.slice(2));
  if (!options) {
    return;
  }

  let pool: Pool | null = null;
  let state: ExistingState = {
    counts: new Map(),
    keys: new Set(),
  };

  if (!options.dryRun) {
    pool = mysql.createPool({
      host: env.db.host,
      port: env.db.port,
      user: env.db.user,
      password: env.db.password,
      database: env.db.database,
      waitForConnections: true,
      connectionLimit: 5,
      timezone: "Z",
      allowPublicKeyRetrieval: true,
    });
    try {
      await pool.query("SELECT 1");
      await pool.query("SELECT id FROM questions LIMIT 1");
      state = await loadExistingState(pool);
    } catch (error) {
      console.error(
        "[batch] DBに接続できないか、questions テーブルがありません。先に npm run migrate を実行してください。",
      );
      throw error;
    }
  }

  const correctPool = await verifyCorrectCandidates(options);
  console.log(`[batch] 検証済みの正しいURL: ${correctPool.length}件`);

  const desiredCorrect = Math.min(options.correctTarget, options.target);
  const newSeeds: QuestionSeed[] = [];

  for (const difficulty of options.difficulties) {
    const existing = state.counts.get(difficulty) ?? {
      correct: 0,
      fake: 0,
      total: 0,
    };
    const addTotal = Math.max(0, options.target - existing.total);
    if (addTotal === 0) {
      console.log(
        `[batch] 難易度${difficulty}は目標件数に達しています (${existing.total})`,
      );
      continue;
    }

    const addCorrectWanted = Math.max(
      0,
      desiredCorrect - existing.correct,
    );
    const availableCorrect = correctPool.filter(
      (candidate) =>
        !state.keys.has(questionKey(difficulty, candidate.url)),
    );
    const correctCount = Math.min(
      addCorrectWanted,
      addTotal,
      availableCorrect.length,
    );
    const correctSeeds = availableCorrect
      .slice(0, correctCount)
      .map((candidate) => ({ ...candidate, difficulty }));
    const fakeNeeded = Math.max(0, addTotal - correctSeeds.length);
    const fakeSeeds = await selectFakeCandidates(
      difficulty,
      fakeNeeded,
      state,
      options,
    );

    newSeeds.push(...correctSeeds, ...fakeSeeds);
    console.log(
      `[batch] 難易度${difficulty}: 正しい ${correctSeeds.length}件 + 偽 ${fakeSeeds.length}件を追加予定`,
    );
  }

  if (options.dryRun) {
    console.log(
      `[batch] dry-run のため保存しません (生成予定 ${newSeeds.length}件)`,
    );
    return;
  }

  if (!pool) {
    return;
  }

  const inserted = await insertQuestions(pool, newSeeds);
  console.log(`[batch] 保存しました: ${inserted}件`);

  const [summary] = await pool.query<
    (mysql.RowDataPacket & {
      difficulty: number;
      correct: number;
      fake: number;
      total: number;
    })[]
  >(
    `SELECT difficulty,
            SUM(is_safe = 1) AS correct,
            SUM(is_safe = 0) AS fake,
            COUNT(*) AS total
     FROM questions
     WHERE status = 'active'
     GROUP BY difficulty
     ORDER BY difficulty`,
  );

  console.log("[batch] 現在の有効な問題数:");
  for (const row of summary) {
    console.log(
      `  難易度${row.difficulty}: 正しい ${Number(row.correct)} / 偽 ${Number(row.fake)} / 合計 ${Number(row.total)}`,
    );
  }

  await pool.end();
}

main().catch((error) => {
  console.error("[batch] 失敗しました", error);
  process.exit(1);
});
