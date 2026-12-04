export interface UrlSegment {
  text: string;
  highlighted: boolean;
}

interface Range {
  start: number;
  end: number;
}

function authorityBounds(url: string): Range {
  const schemeIndex = url.indexOf("://");
  const start = schemeIndex >= 0 ? schemeIndex + 3 : 0;
  const remainder = url.slice(start);
  const boundary = remainder.search(/[/?#]/);
  return {
    start,
    end: boundary >= 0 ? start + boundary : url.length,
  };
}

function mergeRanges(ranges: Range[]): Range[] {
  const sorted = ranges
    .filter((range) => range.end > range.start)
    .sort((a, b) => a.start - b.start);
  const merged: Range[] = [];

  for (const range of sorted) {
    const last = merged[merged.length - 1];
    if (last && range.start <= last.end) {
      last.end = Math.max(last.end, range.end);
    } else {
      merged.push({ ...range });
    }
  }

  return merged;
}

function toSegments(url: string, ranges: Range[]): UrlSegment[] {
  const merged = mergeRanges(ranges);
  if (merged.length === 0) {
    return [{ text: url, highlighted: false }];
  }

  const segments: UrlSegment[] = [];
  let cursor = 0;

  for (const range of merged) {
    const start = Math.max(0, Math.min(url.length, range.start));
    const end = Math.max(start, Math.min(url.length, range.end));
    if (start > cursor) {
      segments.push({ text: url.slice(cursor, start), highlighted: false });
    }
    if (end > start) {
      segments.push({ text: url.slice(start, end), highlighted: true });
    }
    cursor = end;
  }

  if (cursor < url.length) {
    segments.push({ text: url.slice(cursor), highlighted: false });
  }

  return segments;
}

function typoRange(
  url: string,
  hostStart: number,
  hostEnd: number,
  sourceDomain: string | null,
): Range[] {
  const host = url.slice(hostStart, hostEnd);
  if (!sourceDomain) {
    return [{ start: hostStart, end: hostEnd }];
  }

  const left = host.toLowerCase();
  const right = sourceDomain.toLowerCase();
  const max = Math.min(left.length, right.length);
  let prefix = 0;
  while (prefix < max && left[prefix] === right[prefix]) {
    prefix += 1;
  }

  let suffix = 0;
  while (
    suffix < max - prefix &&
    left[left.length - 1 - suffix] === right[right.length - 1 - suffix]
  ) {
    suffix += 1;
  }

  const start = prefix;
  const end = host.length - suffix;
  if (end > start) {
    return [{ start: hostStart + start, end: hostStart + end }];
  }

  const dot = host.indexOf(".");
  return [
    {
      start: hostStart,
      end: hostStart + (dot > 0 ? dot : host.length),
    },
  ];
}

function homoglyphRanges(
  url: string,
  hostStart: number,
  hostEnd: number,
): Range[] {
  const ranges: Range[] = [];
  for (let index = hostStart; index < hostEnd; index += 1) {
    if ((url.charCodeAt(index) ?? 0) > 0x7f) {
      ranges.push({ start: index, end: index + 1 });
    }
  }
  return ranges.length > 0 ? ranges : [{ start: hostStart, end: hostEnd }];
}

function malformedRanges(url: string): Range[] {
  const ranges: Range[] = [];
  for (let index = 0; index < url.length; index += 1) {
    const code = url.charCodeAt(index);
    if (code > 0x7e || code === 0x20) {
      ranges.push({ start: index, end: index + 1 });
    }
  }
  return ranges.length > 0 ? ranges : [{ start: 0, end: url.length }];
}

export function highlightUrl(
  url: string,
  category: string,
  sourceDomain: string | null,
): UrlSegment[] {
  if (category === "correct") {
    return [{ text: url, highlighted: false }];
  }

  const authority = authorityBounds(url);
  const at = url.lastIndexOf("@", authority.end - 1);
  const hostStart = at >= authority.start ? at + 1 : authority.start;

  switch (category) {
    case "typo":
      return toSegments(
        url,
        typoRange(url, hostStart, authority.end, sourceDomain),
      );
    case "homoglyph":
      return toSegments(
        url,
        homoglyphRanges(url, hostStart, authority.end),
      );
    case "subdomain": {
      const host = url.slice(hostStart, authority.end).toLowerCase();
      const source = sourceDomain?.toLowerCase() ?? "";
      const index = source ? host.indexOf(source) : -1;
      return toSegments(url, [
        {
          start:
            index >= 0
              ? hostStart + index + source.length
              : hostStart,
          end: authority.end,
        },
      ]);
    }
    case "userinfo":
      return toSegments(url, [
        {
          start: at >= authority.start ? at : hostStart,
          end: authority.end,
        },
      ]);
    case "scheme": {
      const source = sourceDomain?.toLowerCase() ?? "";
      const sourceIndex = source
        ? url.toLowerCase().indexOf(source)
        : -1;
      return toSegments(url, [
        {
          start: 0,
          end: sourceIndex > 0 ? sourceIndex : url.length,
        },
      ]);
    }
    case "malformed":
      return toSegments(url, malformedRanges(url));
    default:
      return [{ text: url, highlighted: false }];
  }
}
