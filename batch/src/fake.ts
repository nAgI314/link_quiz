import { mulberry32, shuffle } from "./random";
import { OFFICIAL_SITES, type OfficialSite } from "./sites";
import type { FakeCandidate } from "./types";

export type Difficulty = 1 | 2 | 3;
export type FakeGroup =
  | "typo"
  | "homoglyph"
  | "subdomain"
  | "userinfo"
  | "scheme"
  | "malformed";

export const FAKE_SHARES: Record<Difficulty, Record<FakeGroup, number>> = {
  1: { typo: 0.6, scheme: 0.25, malformed: 0.15, homoglyph: 0, subdomain: 0, userinfo: 0 },
  2: { typo: 0.4, homoglyph: 0.2, subdomain: 0.3, scheme: 0.1, malformed: 0, userinfo: 0 },
  3: { typo: 0.2, homoglyph: 0.25, subdomain: 0.3, userinfo: 0.25, scheme: 0, malformed: 0 },
};

export function groupForPattern(pattern: string): FakeGroup {
  if (pattern.startsWith("typo_")) {
    return "typo";
  }
  if (pattern.startsWith("homoglyph_")) {
    return "homoglyph";
  }
  if (pattern.startsWith("subdomain")) {
    return "subdomain";
  }
  if (pattern === "userinfo") {
    return "userinfo";
  }
  if (pattern === "scheme") {
    return "scheme";
  }
  return "malformed";
}

const TYPO_REPLACEMENTS: Record<string, string[]> = {
  a: ["4"],
  b: ["8"],
  e: ["3"],
  g: ["9", "q"],
  i: ["1"],
  l: ["1"],
  o: ["0"],
  s: ["5"],
  t: ["7"],
  z: ["2"],
  q: ["9"],
  d: ["0"],
  n: ["m"],
  m: ["n"],
  u: ["v"],
  v: ["u"],
  w: ["v"],
  y: ["v"],
};

const HOMOGLYPHS: Record<string, string[]> = {
  a: ["а"],
  c: ["с"],
  e: ["е"],
  i: ["і"],
  j: ["ј"],
  o: ["о"],
  p: ["р"],
  s: ["ѕ"],
  x: ["х"],
  y: ["у"],
};

const SUBDOMAIN_LABELS = [
  "secure-login",
  "account-verify",
  "support-center",
  "billing-update",
  "confirm-account",
  "signin-security",
  "help-desk",
  "update-info",
];


function splitDomain(domain: string): { label: string; suffix: string } {
  const parts = domain.split(".");
  return {
    label: parts[0] ?? domain,
    suffix: parts.slice(1).join("."),
  };
}

function joinDomain(label: string, suffix: string): string | null {
  if (!label || /[\s./\\]/.test(label)) {
    return null;
  }
  if (label.startsWith("-") || label.endsWith("-")) {
    return null;
  }
  return `${label}.${suffix}`;
}

function fakeReason(
  site: OfficialSite,
  fakeHost: string,
  kind:
    | "typo"
    | "homoglyph"
    | "subdomain"
    | "userinfo"
    | "scheme"
    | "malformed",
  realHost?: string,
): string {
  switch (kind) {
    case "typo":
      return `「${fakeHost}」は${site.brand}の公式ドメイン「${site.domain}」とは綴りが異なります。なりすましの可能性があります。`;
    case "homoglyph":
      return `ドメイン「${fakeHost}」には、見た目が似た別の文字（キリル文字など）が使われています。${site.brand}の公式サイトではありません。`;
    case "subdomain":
      return `「${fakeHost}」の実際のドメインは「${realHost ?? ""}」です。「${site.domain}」が含まれているだけで、${site.brand}の公式サイトではありません。`;
    case "userinfo":
      return `「@」より前の「${site.domain}」はユーザー情報です。実際に接続する先は「${realHost ?? ""}」であり、${site.brand}の公式サイトではありません。`;
    case "scheme":
      return `URLのスキームが正しくありません。${site.brand}の公式URLは「https://」で始まります。`;
    case "malformed":
      return "URLに全角文字や空白、不正な記号が含まれています。このURLは正しい形式ではありません。";
  }
}

function makeCandidate(
  site: OfficialSite,
  url: string,
  pattern: string,
  category: string,
  needsDns: boolean,
): FakeCandidate | null {
  if (url.length > 2048) {
    return null;
  }
  return {
    url,
    is_safe: false,
    difficulty: 1,
    category,
    reason: "",
    source_domain: site.domain,
    generation_pattern: pattern,
    needsDns,
  };
}

function withTypoReason(
  candidate: FakeCandidate,
  site: OfficialSite,
  kind: "typo" | "homoglyph",
  fakeHost: string,
): FakeCandidate {
  candidate.reason = fakeReason(site, fakeHost, kind);
  return candidate;
}

function buildForSite(site: OfficialSite): FakeCandidate[] {
  const candidates: FakeCandidate[] = [];
  const { label, suffix } = splitDomain(site.domain);
  if (!label || !suffix) {
    return candidates;
  }

  const addHostCandidate = (
    host: string | null,
    pattern: string,
    category: string,
    needsDns: boolean,
  ): void => {
    if (!host) {
      return;
    }
    const candidate = makeCandidate(
      site,
      `https://${host}/`,
      pattern,
      category,
      needsDns,
    );
    if (candidate) {
      candidates.push(candidate);
    }
  };

  for (let index = 0; index < label.length; index += 1) {
    const char = label[index];
    if (!char) {
      continue;
    }

    for (const replacement of TYPO_REPLACEMENTS[char] ?? []) {
      const fakeLabel =
        label.slice(0, index) + replacement + label.slice(index + 1);
      const fakeHost = joinDomain(fakeLabel, suffix);
      if (fakeHost && fakeHost !== site.domain) {
        addHostCandidate(fakeHost, "typo_replace", "typo", true);
        const last = candidates[candidates.length - 1];
        if (last) {
          withTypoReason(last, site, "typo", fakeHost);
        }
      }
    }

    if (label.length > 3) {
      const deleted = joinDomain(
        label.slice(0, index) + label.slice(index + 1),
        suffix,
      );
      if (deleted && deleted !== site.domain) {
        addHostCandidate(deleted, "typo_delete", "typo", true);
        const last = candidates[candidates.length - 1];
        if (last) {
          withTypoReason(last, site, "typo", deleted);
        }
      }
    }

    const duplicated = joinDomain(
      label.slice(0, index) + char + char + label.slice(index + 1),
      suffix,
    );
    if (duplicated && duplicated !== site.domain) {
      addHostCandidate(duplicated, "typo_duplicate", "typo", true);
      const last = candidates[candidates.length - 1];
      if (last) {
        withTypoReason(last, site, "typo", duplicated);
      }
    }

    if (index < label.length - 1) {
      const next = label[index + 1];
      if (next) {
        const swapped = joinDomain(
          label.slice(0, index) + next + char + label.slice(index + 2),
          suffix,
        );
        if (swapped && swapped !== site.domain) {
          addHostCandidate(swapped, "typo_swap", "typo", true);
          const last = candidates[candidates.length - 1];
          if (last) {
            withTypoReason(last, site, "typo", swapped);
          }
        }
      }
    }

    const glyphs = HOMOGLYPHS[char];
    if (glyphs) {
      for (const glyph of glyphs) {
        const fakeLabel =
          label.slice(0, index) + glyph + label.slice(index + 1);
        const fakeHost = joinDomain(fakeLabel, suffix);
        if (fakeHost && fakeHost !== site.domain) {
          addHostCandidate(fakeHost, "homoglyph_single", "homoglyph", true);
          const last = candidates[candidates.length - 1];
          if (last) {
            withTypoReason(last, site, "homoglyph", fakeHost);
          }
        }
      }
    }
  }

  let multiLabel = label;
  for (const [latin, glyphs] of Object.entries(HOMOGLYPHS)) {
    for (const glyph of glyphs) {
      multiLabel = multiLabel.split(latin).join(glyph);
    }
  }
  if (multiLabel !== label) {
    const multiHost = joinDomain(multiLabel, suffix);
    if (multiHost) {
      addHostCandidate(multiHost, "homoglyph_multi", "homoglyph", true);
      const last = candidates[candidates.length - 1];
      if (last) {
        withTypoReason(last, site, "homoglyph", multiHost);
      }
    }
  }

  for (let index = 0; index < SUBDOMAIN_LABELS.length; index += 1) {
    const labelPart = SUBDOMAIN_LABELS[index];
    if (!labelPart) {
      continue;
    }
    const suffixHost = `${labelPart}${index + 1}.invalid`;
    const subdomainHost = `${site.domain}.${suffixHost}`;
    const subdomain = makeCandidate(
      site,
      `https://${subdomainHost}/`,
      "subdomain",
      "subdomain",
      false,
    );
    if (subdomain) {
      subdomain.reason = fakeReason(
        site,
        subdomainHost,
        "subdomain",
        suffixHost,
      );
      candidates.push(subdomain);
    }

    const nestedHost = `login.${site.domain}.${suffixHost}`;
    const nested = makeCandidate(
      site,
      `https://${nestedHost}/`,
      "subdomain_nested",
      "subdomain",
      false,
    );
    if (nested) {
      nested.reason = fakeReason(site, nestedHost, "subdomain", suffixHost);
      candidates.push(nested);
    }

    const userinfoHost = `${labelPart}${index + 1}.invalid`;
    const userinfoUrl = `https://${site.domain}@${userinfoHost}/`;
    const userinfo = makeCandidate(
      site,
      userinfoUrl,
      "userinfo",
      "userinfo",
      false,
    );
    if (userinfo) {
      userinfo.reason = fakeReason(
        site,
        `${site.domain}@${userinfoHost}`,
        "userinfo",
        userinfoHost,
      );
      candidates.push(userinfo);
    }

    const wwwUserinfoUrl = `https://www.${site.domain}@${userinfoHost}/`;
    const wwwUserinfo = makeCandidate(
      site,
      wwwUserinfoUrl,
      "userinfo",
      "userinfo",
      false,
    );
    if (wwwUserinfo) {
      wwwUserinfo.reason = fakeReason(
        site,
        `www.${site.domain}@${userinfoHost}`,
        "userinfo",
        userinfoHost,
      );
      candidates.push(wwwUserinfo);
    }
  }

  const schemeVariants = [
    `htps://${site.domain}/`,
    `http:/${site.domain}/`,
    `https//${site.domain}/`,
    `${site.domain}/`,
    `https:/${site.domain}/`,
    `htp://${site.domain}/`,
  ];
  for (const url of schemeVariants) {
    const candidate = makeCandidate(site, url, "scheme", "scheme", false);
    if (candidate) {
      candidate.reason = fakeReason(site, site.domain, "scheme");
      candidates.push(candidate);
    }
  }

  const malformedVariants = [
    `https://${site.domain}\u3000/`,
    `https：//${site.domain}/`,
    `https://${site.domain} /`,
    `ｈttps://${site.domain}/`,
    `https://${site.domain}\u3000`,
  ];
  for (const url of malformedVariants) {
    let parses = true;
    try {
      new URL(url);
    } catch {
      parses = false;
    }
    if (parses) {
      continue;
    }
    const candidate = makeCandidate(
      site,
      url,
      "malformed",
      "malformed",
      false,
    );
    if (candidate) {
      candidate.reason = fakeReason(site, site.domain, "malformed");
      candidates.push(candidate);
    }
  }

  return candidates;
}

function buildBaseCandidates(): FakeCandidate[] {
  const seen = new Set<string>();
  const candidates: FakeCandidate[] = [];

  for (const site of OFFICIAL_SITES) {
    for (const candidate of buildForSite(site)) {
      if (seen.has(candidate.url)) {
        continue;
      }
      seen.add(candidate.url);
      candidates.push(candidate);
    }
  }

  return candidates;
}

export function buildFakeCandidates(
  difficulty: Difficulty,
): FakeCandidate[] {
  const base = buildBaseCandidates();
  const random = mulberry32(9000 + difficulty * 137);
  return shuffle(
    base.map((candidate) => ({ ...candidate, difficulty })),
    random,
  );
}
