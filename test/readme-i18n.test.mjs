import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";

const root = path.resolve(import.meta.dirname, "..");

const README_SPECS = [
  {
    locale: "en",
    file: "README.md",
    label: "English",
    xiuPrefix: "",
    docsPrefix: "/en",
    statusPrefix: "",
  },
  {
    locale: "zh-CN",
    file: "README.zh-CN.md",
    label: "简体中文",
    xiuPrefix: "/zh",
    docsPrefix: "",
    statusPrefix: "/zh",
  },
  {
    locale: "zh-TW",
    file: "README.zh-TW.md",
    label: "繁體中文",
    xiuPrefix: "/zh-hant",
    docsPrefix: "/zh-hant",
    statusPrefix: "/zh-hant",
  },
  {
    locale: "ja",
    file: "README.ja.md",
    label: "日本語",
    xiuPrefix: "/ja",
    docsPrefix: "/ja",
    statusPrefix: "/ja",
  },
  {
    locale: "ru",
    file: "README.ru.md",
    label: "Русский",
    xiuPrefix: "/ru",
    docsPrefix: "/ru",
    statusPrefix: "/ru",
  },
];

const SWITCHER_TARGETS = new Set(README_SPECS.map((spec) => `./${spec.file}`));
const NON_LOCALIZED_XIU_PATHS = new Set(["/llms.txt", "/llms-full.txt"]);
const LOCALIZABLE_HOSTS = new Set(["xiu.ai", "docs.xiu.ai", "status.xiu.ai"]);
const ALLOWED_PUBLIC_EMAILS = new Set(["contact@xiu.ai"]);
const ALLOWED_PUBLIC_REPOS = new Set([
  "xiuai-labs/api-verify",
  "xiuai-labs/xiu-examples",
  "xiuai-labs/homebrew-tap",
]);
const REQUIRED_BOLD_UI_LABELS = ["**Settings > Account**", "**Disconnect all and clean up**"];

const SECRET_RULES = [
  { name: "generic-sk-key", regex: /\bsk-[A-Za-z0-9_-]{16,}/u },
  { name: "github-token", regex: /\bgh[pousr]_[A-Za-z0-9]{20,}/u },
  { name: "github-fine-grained-token", regex: /\bgithub_pat_[A-Za-z0-9_]{20,}/u },
  { name: "google-api-key", regex: /\bAIza[0-9A-Za-z_-]{20,}/u },
  { name: "aws-access-key", regex: /\bAKIA[0-9A-Z]{16}\b/u },
  { name: "private-key-block", regex: /-----BEGIN [A-Z ]*PRIVATE KEY-----/u },
];

function expectedSwitcherLine(currentLocale) {
  return README_SPECS.map((spec) =>
    spec.locale === currentLocale ? `**${spec.label}**` : `[${spec.label}](./${spec.file})`
  ).join(" | ");
}

function splitFencedCodeBlocks(markdown) {
  const lines = markdown.split("\n");
  const blocks = [];
  const outsideLines = [];
  let inFence = false;
  let fenceChar = "";
  let fenceLen = 0;
  let currentLang = "";
  let currentLines = [];

  for (const line of lines) {
    if (!inFence) {
      const openMatch = /^(`{3,}|~{3,})([^\n]*)$/u.exec(line);
      if (openMatch?.[1]) {
        inFence = true;
        fenceChar = openMatch[1][0];
        fenceLen = openMatch[1].length;
        currentLang = (openMatch[2] ?? "").trim().toLowerCase();
        currentLines = [];
        outsideLines.push("");
        continue;
      }
      outsideLines.push(line);
    } else {
      const trimmed = line.trim();
      const closeRegex = new RegExp(`^${fenceChar}{${fenceLen},}$`, "u");
      if (closeRegex.test(trimmed)) {
        const executableLines = [];
        const trailingWhitespaceAfterBackslashLines = [];
        for (let idx = 0; idx < currentLines.length; idx += 1) {
          const rawLine = (currentLines[idx] ?? "").replace(/\r$/u, "");
          const stripped = rawLine.trim();
          if (stripped.length === 0 || stripped.startsWith("#") || stripped.startsWith("//")) {
            continue;
          }
          if (/\\[ \t]+$/u.test(rawLine)) {
            trailingWhitespaceAfterBackslashLines.push(idx + 1);
          }
          executableLines.push(rawLine);
        }
        blocks.push({
          lang: currentLang,
          executableLines,
          trailingWhitespaceAfterBackslashLines,
        });
        inFence = false;
        currentLang = "";
        currentLines = [];
        outsideLines.push("");
        continue;
      }
      currentLines.push(line);
      outsideLines.push("");
    }
  }

  return { blocks, outsideText: outsideLines.join("\n") };
}

function maskRange(chars, start, end) {
  for (let i = start; i < end; i += 1) {
    if (chars[i] !== "\n") chars[i] = " ";
  }
}

function parseLinkDestination(rawDest) {
  const trimmed = rawDest.trim();
  if (trimmed.startsWith("<") && trimmed.endsWith(">")) {
    return trimmed.slice(1, -1).trim();
  }
  return trimmed;
}

function parseRelativeTarget(target) {
  const hashIdx = target.indexOf("#");
  const withoutHash = hashIdx >= 0 ? target.slice(0, hashIdx) : target;
  const anchor = hashIdx >= 0 ? target.slice(hashIdx + 1) : null;
  const filePath = withoutHash.split("?")[0] ?? "";
  return { filePath, anchor: anchor && anchor.length > 0 ? anchor : null };
}

function extractDocumentArtifacts(markdown) {
  const { blocks, outsideText } = splitFencedCodeBlocks(markdown);
  const working = [...outsideText];
  const externalUrls = [];
  const relativeLinks = [];
  const inlineCodes = [];

  const classifyLinkDestination = (dest, start, source) => {
    if (dest.length === 0) return;
    if (/^https?:\/\//iu.test(dest)) {
      externalUrls.push({ raw: dest, index: start, source });
      return;
    }
    if (/^mailto:/iu.test(dest)) {
      return;
    }
    const parsed = parseRelativeTarget(dest);
    relativeLinks.push({
      raw: dest,
      filePath: parsed.filePath,
      anchor: parsed.anchor,
      source,
    });
  };

  const inlineLinkRegex =
    /!?\[((?:\\.|[^\]])*?)\]\(\s*(<[^>\n]+>|[^\s)]+)(?:\s+(?:"[^"]*"|'[^']*'))?\s*\)/gu;
  for (const match of outsideText.matchAll(inlineLinkRegex)) {
    const start = match.index ?? 0;
    const full = match[0] ?? "";
    const label = match[1] ?? "";
    const dest = parseLinkDestination(match[2] ?? "");
    for (const codeMatch of label.matchAll(/`([^`\n]+)`/gu)) {
      if (codeMatch[1]) inlineCodes.push(codeMatch[1]);
    }
    classifyLinkDestination(dest, start, "markdown");
    maskRange(working, start, start + full.length);
  }

  const afterInlineLinks = working.join("");
  const refDefRegex =
    /^[ \t]{0,3}\[([^\]]+)\]:[ \t]*(<[^>\n]+>|[^\s]+)(?:[ \t]+(?:"[^"]*"|'[^']*'|\([^)]*\)))?[ \t]*$/gmu;
  for (const match of afterInlineLinks.matchAll(refDefRegex)) {
    const start = match.index ?? 0;
    const full = match[0] ?? "";
    const dest = parseLinkDestination(match[2] ?? "");
    classifyLinkDestination(dest, start, "reference");
    maskRange(working, start, start + full.length);
  }

  const afterLinks = working.join("");
  const autoLinkRegex = /<(https?:\/\/[^>\s]+)>/giu;
  for (const match of afterLinks.matchAll(autoLinkRegex)) {
    const start = match.index ?? 0;
    const full = match[0] ?? "";
    const dest = match[1] ?? "";
    externalUrls.push({ raw: dest, index: start, source: "autolink" });
    maskRange(working, start, start + full.length);
  }

  const afterAutolinks = working.join("");
  const inlineCodeRegex = /`([^`\n]+)`/gu;
  for (const match of afterAutolinks.matchAll(inlineCodeRegex)) {
    const start = match.index ?? 0;
    const full = match[0] ?? "";
    const inner = match[1] ?? "";
    inlineCodes.push(inner);
    if (/^https?:\/\/\S+$/iu.test(inner)) {
      externalUrls.push({ raw: inner, index: start, source: "code" });
    }
    maskRange(working, start, start + full.length);
  }

  const plainText = working.join("");
  const bareUrlRegex = /https?:\/\/[A-Za-z0-9._~:/?#[\]@!$&'*+,;=%-]+/giu;
  for (const match of plainText.matchAll(bareUrlRegex)) {
    const start = match.index ?? 0;
    const cleaned = (match[0] ?? "").replace(/[.,;:!?)\]}]+$/u, "");
    if (cleaned.length > 0) {
      externalUrls.push({ raw: cleaned, index: start, source: "bare" });
    }
    maskRange(working, start, start + (match[0] ?? "").length);
  }

  const plainWithoutUrls = working.join("");
  const bareRelativeRegex =
    /(?:^|[\s(（【"'「『])(\.\.?\/[A-Za-z0-9._/-]+(?:#[A-Za-z0-9._-]+)?)/gu;
  for (const match of plainWithoutUrls.matchAll(bareRelativeRegex)) {
    const rawCandidate = (match[1] ?? "").replace(/[.,;:!?)\]}]+$/u, "");
    if (rawCandidate.length > 0) {
      const parsed = parseRelativeTarget(rawCandidate);
      relativeLinks.push({
        raw: rawCandidate,
        filePath: parsed.filePath,
        anchor: parsed.anchor,
        source: "bare",
      });
    }
  }

  externalUrls.sort((a, b) => a.index - b.index);

  return {
    blocks,
    outsideText,
    inlineCodes,
    externalUrls,
    relativeLinks,
  };
}

function githubHeadingSlug(rawHeading) {
  return rawHeading
    .trim()
    .replace(/`([^`]+)`/gu, "$1")
    .replace(/\[([^\]]+)\]\([^)]+\)/gu, "$1")
    .replace(/[*_~]/gu, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, "")
    .trim()
    .replace(/\s+/gu, "-");
}

function extractHeadingAnchors(markdown) {
  const { outsideText } = splitFencedCodeBlocks(markdown);
  const anchors = new Set();
  const counts = new Map();
  for (const line of outsideText.split("\n")) {
    const match = /^#{1,6}\s+(.+?)\s*#*$/u.exec(line);
    if (!match?.[1]) continue;
    const base = githubHeadingSlug(match[1]);
    if (!base) continue;
    const seen = counts.get(base) ?? 0;
    counts.set(base, seen + 1);
    anchors.add(seen === 0 ? base : `${base}-${seen}`);
  }
  return anchors;
}

function validateAndCanonicalizeExternalUrl(rawUrl, spec) {
  if (/^http:\/\//iu.test(rawUrl)) {
    return { error: `insecure http:// URL is forbidden: ${rawUrl}`, canonical: rawUrl };
  }
  if (/^https:\/\/cli\.xiu\.ai\/desktop\/alpha\/v<version>\/checksums\.txt$/u.test(rawUrl)) {
    return { error: null, canonical: rawUrl };
  }
  let parsed;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return { error: `invalid URL: ${rawUrl}`, canonical: rawUrl };
  }
  if (parsed.protocol !== "https:") {
    return { error: `non-https URL is forbidden: ${rawUrl}`, canonical: rawUrl };
  }

  if (parsed.hostname === "xiu.ai") {
    if (/^(?:\/(?:en|zh|zh-hant|ja|ru))?\/desktop(?:\/|$)/iu.test(parsed.pathname)) {
      return { error: `forbidden /desktop path: ${rawUrl}`, canonical: rawUrl };
    }
    if (NON_LOCALIZED_XIU_PATHS.has(parsed.pathname)) {
      return { error: null, canonical: rawUrl };
    }
    if (spec.locale === "en") {
      if (/^\/(?:en|zh|zh-hant|ja|ru)(?:\/|$)/iu.test(parsed.pathname)) {
        return {
          error: `en xiu.ai URL must not carry a locale prefix: ${rawUrl}`,
          canonical: rawUrl,
        };
      }
      return { error: null, canonical: rawUrl };
    }
    if (parsed.pathname !== spec.xiuPrefix && !parsed.pathname.startsWith(`${spec.xiuPrefix}/`)) {
      return {
        error: `${spec.locale} xiu.ai URL must use ${spec.xiuPrefix} prefix: ${rawUrl}`,
        canonical: rawUrl,
      };
    }
    const stripped = parsed.pathname.slice(spec.xiuPrefix.length) || "/";
    return {
      error: null,
      canonical: `${parsed.origin}${stripped}${parsed.search}${parsed.hash}`,
    };
  }

  if (parsed.hostname === "docs.xiu.ai") {
    if (spec.locale === "zh-CN") {
      if (/^\/(?:en|zh|zh-cn|zh-hant|ja|ru)(?:\/|$)/iu.test(parsed.pathname)) {
        return {
          error: `zh-CN docs.xiu.ai URL must be unprefixed at root: ${rawUrl}`,
          canonical: rawUrl,
        };
      }
      return {
        error: null,
        canonical: `${parsed.origin}/en${parsed.pathname}${parsed.search}${parsed.hash}`,
      };
    }
    if (!parsed.pathname.startsWith(`${spec.docsPrefix}/`)) {
      return {
        error: `${spec.locale} docs.xiu.ai URL must use ${spec.docsPrefix}/ prefix: ${rawUrl}`,
        canonical: rawUrl,
      };
    }
    const stripped = parsed.pathname.slice(spec.docsPrefix.length) || "/";
    return {
      error: null,
      canonical: `${parsed.origin}/en${stripped}${parsed.search}${parsed.hash}`,
    };
  }

  if (parsed.hostname === "status.xiu.ai") {
    if (spec.locale === "en") {
      if (/^\/(?:en|zh|zh-hant|ja|ru)(?:\/|$)/iu.test(parsed.pathname)) {
        return {
          error: `en status.xiu.ai URL must not carry a locale prefix: ${rawUrl}`,
          canonical: rawUrl,
        };
      }
      return { error: null, canonical: rawUrl };
    }
    if (
      parsed.pathname !== spec.statusPrefix &&
      !parsed.pathname.startsWith(`${spec.statusPrefix}/`)
    ) {
      return {
        error: `${spec.locale} status.xiu.ai URL must use ${spec.statusPrefix} prefix: ${rawUrl}`,
        canonical: rawUrl,
      };
    }
    const stripped = parsed.pathname.slice(spec.statusPrefix.length) || "/";
    return {
      error: null,
      canonical: `${parsed.origin}${stripped}${parsed.search}${parsed.hash}`,
    };
  }

  return { error: null, canonical: rawUrl };
}

function normalizeInlineCodeToken(token, spec) {
  if (/^https:\/\//u.test(token)) {
    try {
      const parsed = new URL(token);
      if (LOCALIZABLE_HOSTS.has(parsed.hostname)) {
        const checked = validateAndCanonicalizeExternalUrl(token, spec);
        if (!checked.error) return checked.canonical;
      }
    } catch {
      return token;
    }
  }
  return token;
}

function toMultiset(items) {
  const counts = new Map();
  for (const item of items) {
    counts.set(item, (counts.get(item) ?? 0) + 1);
  }
  return counts;
}

function diffMultisets(expected, actual) {
  const missing = [];
  const extra = [];
  for (const [key, count] of expected.entries()) {
    const got = actual.get(key) ?? 0;
    if (got < count) missing.push(`${key} (expected ${count}, got ${got})`);
  }
  for (const [key, count] of actual.entries()) {
    const exp = expected.get(key) ?? 0;
    if (count > exp) extra.push(`${key} (expected ${exp}, got ${count})`);
  }
  return { missing, extra };
}

function checkPublicSafety(markdown, spec) {
  const errors = [];

  for (const rule of SECRET_RULES) {
    if (rule.regex.test(markdown)) {
      errors.push(`${spec.file}: matched forbidden credential pattern [${rule.name}]`);
    }
  }

  const emailRegex = /(?<![A-Za-z0-9._%+/-])([A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,})\b/gu;
  for (const match of markdown.matchAll(emailRegex)) {
    const email = (match[1] ?? "").toLowerCase();
    if (!ALLOWED_PUBLIC_EMAILS.has(email)) {
      errors.push(`${spec.file}: non-whitelisted email address found: ${email}`);
    }
  }

  if (/\bPR\s*#\d+\b/iu.test(markdown)) {
    errors.push(`${spec.file}: bare internal PR reference (PR #<n>) is forbidden`);
  }

  for (const match of markdown.matchAll(
    /https?:\/\/github\.com\/([A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+)\/pull\/\d+/giu
  )) {
    const repo = (match[1] ?? "").toLowerCase();
    if (!ALLOWED_PUBLIC_REPOS.has(repo)) {
      errors.push(`${spec.file}: non-whitelisted GitHub pull request URL: ${match[0]}`);
    }
  }

  const maskedAllowedPullUrls = markdown.replace(
    /https:\/\/github\.com\/(?:xiuai-labs\/(?:api-verify|xiu-examples|homebrew-tap))\/pull\/\d+/giu,
    ""
  );
  if (/\/pull\/\d+\b/iu.test(maskedAllowedPullUrls)) {
    errors.push(`${spec.file}: unexpected /pull/<n> reference outside whitelisted public repos`);
  }

  for (const match of markdown.matchAll(/http:\/\/(?:xiu\.ai|docs\.xiu\.ai|status\.xiu\.ai)\S*/giu)) {
    errors.push(`${spec.file}: insecure official http:// URL is forbidden: ${match[0]}`);
  }

  if (
    /https?:\/\/xiu\.ai(?:\/(?:en|zh|zh-hant|ja|ru))?\/desktop(?=$|[/?#\s)"'`>\]])/iu.test(markdown)
  ) {
    errors.push(`${spec.file}: forbidden /desktop URL found`);
  }

  if (/https?:\/\/docs\.xiu\.ai\/(?:zh|zh-cn)(?=$|[/?#\s)"'`>\]])/iu.test(markdown)) {
    errors.push(`${spec.file}: forbidden docs.xiu.ai/zh or /zh-cn path found`);
  }

  if (/https?:\/\/(?:xiu\.ai|status\.xiu\.ai)\/en(?=$|[/?#\s)"'`>\]])/iu.test(markdown)) {
    errors.push(`${spec.file}: forbidden /en prefix on xiu.ai or status.xiu.ai found`);
  }

  return errors;
}

function normalizeAnchor(rawAnchor) {
  try {
    return decodeURIComponent(rawAnchor).toLowerCase();
  } catch {
    return rawAnchor.toLowerCase();
  }
}

function extractBoldSegments(outsideText) {
  const segments = new Set();
  for (const match of outsideText.matchAll(/\*\*([^*\n]+)\*\*/gu)) {
    if (match[0]) segments.add(match[0]);
  }
  return segments;
}

export function validateReadmeI18nBundle({ rootDir, readmes }) {
  const errors = [];
  const parsedByLocale = new Map();
  const anchorsCache = new Map();

  const getAnchorsForFile = (fullPath) => {
    const cached = anchorsCache.get(fullPath);
    if (cached) return cached;
    const matchedSpec = README_SPECS.find((spec) => path.resolve(rootDir, spec.file) === fullPath);
    const content = matchedSpec ? readmes[matchedSpec.locale] : fs.readFileSync(fullPath, "utf8");
    const anchors = extractHeadingAnchors(content);
    anchorsCache.set(fullPath, anchors);
    return anchors;
  };

  for (const spec of README_SPECS) {
    const content = readmes[spec.locale];
    if (!content || content.trim().length === 0) {
      errors.push(`${spec.file}: file is empty`);
      continue;
    }

    const lines = content.split("\n");
    if (!/^#\s+\S/u.test(lines[0] ?? "")) {
      errors.push(`${spec.file}: line 1 must be an H1 heading`);
    }
    if ((lines[1] ?? "") !== "") {
      errors.push(`${spec.file}: line 2 must be blank`);
    }
    const expectedLine = expectedSwitcherLine(spec.locale);
    if ((lines[2] ?? "") !== expectedLine) {
      errors.push(`${spec.file}: line 3 switcher mismatch (expected "${expectedLine}")`);
    }
    if ((lines[3] ?? "") !== "") {
      errors.push(`${spec.file}: line 4 must be blank`);
    }

    errors.push(...checkPublicSafety(content, spec));

    const artifacts = extractDocumentArtifacts(content);
    parsedByLocale.set(spec.locale, artifacts);

    const boldSegments = extractBoldSegments(artifacts.outsideText);
    for (const label of REQUIRED_BOLD_UI_LABELS) {
      if (!boldSegments.has(label)) {
        errors.push(`${spec.file}: missing required exact bold English UI label "${label}"`);
      }
    }

    for (let blockIdx = 0; blockIdx < artifacts.blocks.length; blockIdx += 1) {
      const block = artifacts.blocks[blockIdx];
      if (block.trailingWhitespaceAfterBackslashLines.length > 0) {
        errors.push(
          `${spec.file}: code block #${blockIdx + 1} has trailing whitespace after line-continuation backslash (line(s) ${block.trailingWhitespaceAfterBackslashLines.join(", ")})`
        );
      }
    }

    const currentFileFullPath = path.resolve(rootDir, spec.file);
    for (const relLink of artifacts.relativeLinks) {
      if (relLink.filePath === "") {
        if (!relLink.anchor) {
          errors.push(`${spec.file}: empty fragment link is invalid: ${relLink.raw}`);
          continue;
        }
        const anchors = getAnchorsForFile(currentFileFullPath);
        if (!anchors.has(normalizeAnchor(relLink.anchor))) {
          errors.push(`${spec.file}: missing anchor #${relLink.anchor} in ${spec.file}`);
        }
        continue;
      }
      const target = path.resolve(rootDir, relLink.filePath);
      const relFromRoot = path.relative(rootDir, target);
      if (relFromRoot.startsWith("..") || path.isAbsolute(relFromRoot)) {
        errors.push(`${spec.file}: relative link escapes repo root: ${relLink.raw}`);
        continue;
      }
      if (!fs.existsSync(target)) {
        errors.push(`${spec.file}: relative link target does not exist: ${relLink.raw}`);
        continue;
      }
      if (relLink.anchor) {
        if (!fs.statSync(target).isFile() || !target.toLowerCase().endsWith(".md")) {
          errors.push(`${spec.file}: anchor target is not a Markdown file: ${relLink.raw}`);
        } else {
          const anchors = getAnchorsForFile(target);
          if (!anchors.has(normalizeAnchor(relLink.anchor))) {
            errors.push(`${spec.file}: missing anchor #${relLink.anchor} in ${relLink.filePath}`);
          }
        }
      }
    }
  }

  const enSpec = README_SPECS[0];
  const enArtifacts = parsedByLocale.get(enSpec.locale);
  if (!enArtifacts) {
    errors.push("README.md: failed to parse English baseline");
    return errors;
  }

  const enCanonicalUrls = [];
  for (const item of enArtifacts.externalUrls) {
    const checked = validateAndCanonicalizeExternalUrl(item.raw, enSpec);
    if (checked.error) errors.push(`${enSpec.file}: ${checked.error}`);
    enCanonicalUrls.push(checked.canonical);
  }

  const enInlineMultiset = toMultiset(
    enArtifacts.inlineCodes.map((token) => normalizeInlineCodeToken(token, enSpec))
  );
  const enH2Count = enArtifacts.outsideText.split("\n").filter((line) => line.startsWith("## ")).length;
  const enNonSwitcherRelLinks = [
    ...new Set(
      enArtifacts.relativeLinks
        .filter((link) => !SWITCHER_TARGETS.has(link.filePath))
        .map((link) => link.raw)
    ),
  ].sort();

  for (const spec of README_SPECS.filter((item) => item.locale !== "en")) {
    const artifacts = parsedByLocale.get(spec.locale);
    if (!artifacts) continue;

    if (artifacts.blocks.length !== enArtifacts.blocks.length) {
      errors.push(
        `${spec.file}: fenced code block count mismatch (expected ${enArtifacts.blocks.length}, got ${artifacts.blocks.length})`
      );
    } else {
      for (let i = 0; i < enArtifacts.blocks.length; i += 1) {
        const expBlock = enArtifacts.blocks[i];
        const gotBlock = artifacts.blocks[i];
        if (gotBlock.lang !== expBlock.lang) {
          errors.push(
            `${spec.file}: code block #${i + 1} language mismatch (expected "${expBlock.lang}", got "${gotBlock.lang}")`
          );
        }
        if (JSON.stringify(gotBlock.executableLines) !== JSON.stringify(expBlock.executableLines)) {
          errors.push(`${spec.file}: code block #${i + 1} executable lines drifted from README.md`);
        }
      }
    }

    const gotInlineMultiset = toMultiset(
      artifacts.inlineCodes.map((token) => normalizeInlineCodeToken(token, spec))
    );
    const inlineDiff = diffMultisets(enInlineMultiset, gotInlineMultiset);
    if (inlineDiff.missing.length > 0) {
      errors.push(`${spec.file}: missing inline code tokens: ${inlineDiff.missing.join(", ")}`);
    }
    if (inlineDiff.extra.length > 0) {
      errors.push(`${spec.file}: unexpected inline code tokens: ${inlineDiff.extra.join(", ")}`);
    }

    const gotCanonicalUrls = [];
    for (const item of artifacts.externalUrls) {
      const checked = validateAndCanonicalizeExternalUrl(item.raw, spec);
      if (checked.error) errors.push(`${spec.file}: ${checked.error}`);
      gotCanonicalUrls.push(checked.canonical);
    }
    if (JSON.stringify(gotCanonicalUrls) !== JSON.stringify(enCanonicalUrls)) {
      errors.push(
        `${spec.file}: external URL slot alignment mismatch (expected ${JSON.stringify(enCanonicalUrls)}, got ${JSON.stringify(gotCanonicalUrls)})`
      );
    }

    const gotH2Count = artifacts.outsideText
      .split("\n")
      .filter((line) => line.startsWith("## ")).length;
    if (gotH2Count !== enH2Count) {
      errors.push(`${spec.file}: H2 section count mismatch (expected ${enH2Count}, got ${gotH2Count})`);
    }

    const gotNonSwitcherRelLinks = [
      ...new Set(
        artifacts.relativeLinks
          .filter((link) => !SWITCHER_TARGETS.has(link.filePath))
          .map((link) => link.raw)
      ),
    ].sort();
    if (JSON.stringify(gotNonSwitcherRelLinks) !== JSON.stringify(enNonSwitcherRelLinks)) {
      errors.push(
        `${spec.file}: relative links mismatch (expected ${JSON.stringify(enNonSwitcherRelLinks)}, got ${JSON.stringify(gotNonSwitcherRelLinks)})`
      );
    }
  }

  return errors;
}

function loadActualReadmes() {
  const result = {};
  for (const spec of README_SPECS) {
    const full = path.join(root, spec.file);
    assert.equal(fs.existsSync(full), true, `${spec.file} must exist`);
    result[spec.locale] = fs.readFileSync(full, "utf8");
  }
  return result;
}

test("5-language READMEs pass strict bidirectional anti-drift validation", () => {
  const readmes = loadActualReadmes();
  const errors = validateReadmeI18nBundle({ rootDir: root, readmes });
  assert.deepEqual(errors, []);
});

test("mutation: catches shortened brew command, trailing backslash space, altered inline token, and mutated bold UI label", () => {
  const readmes = loadActualReadmes();

  const shortenedCmd = {
    ...readmes,
    "zh-CN": readmes["zh-CN"].replace("brew install --cask xiuai-labs/tap/xiu", "brew install"),
  };
  assert.ok(
    validateReadmeI18nBundle({ rootDir: root, readmes: shortenedCmd }).some((msg) =>
      msg.includes("code block #1")
    )
  );

  const trailingBackslashSpace = {
    ...readmes,
    en: readmes.en.replace(
      "brew install --cask xiuai-labs/tap/xiu",
      "brew install \\ \n  --cask xiuai-labs/tap/xiu"
    ),
  };
  assert.ok(
    validateReadmeI18nBundle({ rootDir: root, readmes: trailingBackslashSpace }).some((msg) =>
      msg.includes("trailing whitespace after line-continuation backslash")
    )
  );

  const alteredToken = {
    ...readmes,
    ja: readmes.ja.replace("`.dmg`", "`.zip`"),
  };
  assert.ok(
    validateReadmeI18nBundle({ rootDir: root, readmes: alteredToken }).some((msg) =>
      msg.includes(".dmg")
    )
  );

  const missingUiLabel = {
    ...readmes,
    ru: readmes.ru.replace("Settings > Account", "Настройки > Аккаунт"),
  };
  assert.ok(
    validateReadmeI18nBundle({ rootDir: root, readmes: missingUiLabel }).some((msg) =>
      msg.includes('missing required exact bold English UI label "**Settings > Account**"')
    )
  );

  const pluralizedUiLabel = {
    ...readmes,
    "zh-CN": readmes["zh-CN"].replace("**Settings > Account**", "**Settings > Accounts**"),
  };
  assert.ok(
    validateReadmeI18nBundle({ rootDir: root, readmes: pluralizedUiLabel }).some((msg) =>
      msg.includes('missing required exact bold English UI label "**Settings > Account**"')
    )
  );
});

test("mutation: catches misleading link destination vs display label and wrong domain", () => {
  const readmes = loadActualReadmes();

  const mismatchedDest = {
    ...readmes,
    "zh-CN": readmes["zh-CN"].replace(
      "[https://xiu.ai/zh/integrations](https://xiu.ai/zh/integrations)",
      "[https://xiu.ai/zh/integrations](https://xiu.ai/zh/verify)"
    ),
  };
  assert.ok(
    validateReadmeI18nBundle({ rootDir: root, readmes: mismatchedDest }).some((msg) =>
      msg.includes("external URL slot alignment mismatch")
    )
  );

  const wrongDomain = {
    ...readmes,
    "zh-TW": readmes["zh-TW"].replace(
      "](https://xiu.ai/zh-hant/verify)",
      "](https://evil.example/zh-hant/verify)"
    ),
  };
  assert.ok(
    validateReadmeI18nBundle({ rootDir: root, readmes: wrongDomain }).some((msg) =>
      msg.includes("external URL slot alignment mismatch")
    )
  );
});

test("mutation: catches bare broken relative link, markdown broken link, and invalid anchor", () => {
  const readmes = loadActualReadmes();

  const bareBroken = {
    ...readmes,
    "zh-CN": `${readmes["zh-CN"]}\nSee ./missing-file.md\n`,
  };
  assert.ok(
    validateReadmeI18nBundle({ rootDir: root, readmes: bareBroken }).some((msg) =>
      msg.includes("./missing-file.md")
    )
  );

  const mdBroken = {
    ...readmes,
    ja: `${readmes.ja}\n[x](./no-such-dir)\n`,
  };
  assert.ok(
    validateReadmeI18nBundle({ rootDir: root, readmes: mdBroken }).some((msg) =>
      msg.includes("./no-such-dir")
    )
  );

  const badAnchor = {
    ...readmes,
    ru: `${readmes.ru}\n[jump](./README.md#does-not-exist)\n`,
  };
  assert.ok(
    validateReadmeI18nBundle({ rootDir: root, readmes: badAnchor }).some((msg) =>
      msg.includes("missing anchor #does-not-exist")
    )
  );

  const standardRelBroken = {
    ...readmes,
    en: `${readmes.en}\n[broken](missing.md)\n`,
  };
  assert.ok(
    validateReadmeI18nBundle({ rootDir: root, readmes: standardRelBroken }).some((msg) =>
      msg.includes("missing.md")
    )
  );

  const inPageBadAnchor = {
    ...readmes,
    "zh-CN": `${readmes["zh-CN"]}\n[jump](#missing)\n`,
  };
  assert.ok(
    validateReadmeI18nBundle({ rootDir: root, readmes: inPageBadAnchor }).some((msg) =>
      msg.includes("missing anchor #missing")
    )
  );

  const bareFileBadAnchor = {
    ...readmes,
    "zh-TW": `${readmes["zh-TW"]}\n[jump](README.md#missing)\n`,
  };
  assert.ok(
    validateReadmeI18nBundle({ rootDir: root, readmes: bareFileBadAnchor }).some((msg) =>
      msg.includes("missing anchor #missing in README.md")
    )
  );

  const refDefBroken = {
    ...readmes,
    ja: `${readmes.ja}\n[bad]: nonexistent.md\n`,
  };
  assert.ok(
    validateReadmeI18nBundle({ rootDir: root, readmes: refDefBroken }).some((msg) =>
      msg.includes("nonexistent.md")
    )
  );
});

test("mutation: catches http://, /desktop, bad docs locale, credentials, email, PR ref, and broken switcher", () => {
  const readmes = loadActualReadmes();

  const httpDesktop = {
    ...readmes,
    en: `${readmes.en}\nhttp://xiu.ai/desktop\n`,
  };
  const httpErrors = validateReadmeI18nBundle({ rootDir: root, readmes: httpDesktop });
  assert.ok(httpErrors.some((msg) => msg.includes("insecure")));
  assert.ok(httpErrors.some((msg) => msg.includes("/desktop")));

  const badDocsZh = {
    ...readmes,
    "zh-CN": `${readmes["zh-CN"]}\nhttps://docs.xiu.ai/zh/router/integrations/\n`,
  };
  assert.ok(
    validateReadmeI18nBundle({ rootDir: root, readmes: badDocsZh }).some((msg) =>
      msg.includes("docs.xiu.ai")
    )
  );

  const fakeKey = ["sk", "testfakekey1234567890abcdef"].join("-");
  const withSecret = {
    ...readmes,
    "zh-CN": `${readmes["zh-CN"]}\n${fakeKey}\n`,
  };
  assert.ok(
    validateReadmeI18nBundle({ rootDir: root, readmes: withSecret }).some((msg) =>
      msg.includes("generic-sk-key")
    )
  );

  const fakeGho = ["gho", "1234567890abcdef1234567890abcdef1234"].join("_");
  const withGho = {
    ...readmes,
    en: `${readmes.en}\n${fakeGho}\n`,
  };
  assert.ok(
    validateReadmeI18nBundle({ rootDir: root, readmes: withGho }).some((msg) =>
      msg.includes("github-token")
    )
  );

  const withEmail = {
    ...readmes,
    "zh-TW": `${readmes["zh-TW"]}\nuser@example.com\n`,
  };
  assert.ok(
    validateReadmeI18nBundle({ rootDir: root, readmes: withEmail }).some((msg) =>
      msg.includes("non-whitelisted email")
    )
  );

  const withCommaEmail = {
    ...readmes,
    ru: `${readmes.ru}\ncontact@xiu.ai,person@example.org\n`,
  };
  assert.ok(
    validateReadmeI18nBundle({ rootDir: root, readmes: withCommaEmail }).some((msg) =>
      msg.includes("person@example.org")
    )
  );

  const withBarePr = {
    ...readmes,
    ja: `${readmes.ja}\nPR #999\n`,
  };
  assert.ok(
    validateReadmeI18nBundle({ rootDir: root, readmes: withBarePr }).some((msg) =>
      msg.includes("bare internal PR reference")
    )
  );

  const missingLocale = {
    ...readmes,
    en: readmes.en.replace(" | [Русский](./README.ru.md)", ""),
  };
  assert.ok(
    validateReadmeI18nBundle({ rootDir: root, readmes: missingLocale }).some((msg) =>
      msg.includes("switcher mismatch")
    )
  );

  const reordered = {
    ...readmes,
    "zh-CN": readmes["zh-CN"].replace(
      "[English](./README.md) | **简体中文**",
      "**简体中文** | [English](./README.md)"
    ),
  };
  assert.ok(
    validateReadmeI18nBundle({ rootDir: root, readmes: reordered }).some((msg) =>
      msg.includes("switcher mismatch")
    )
  );

  const linkedCurrent = {
    ...readmes,
    ru: readmes.ru.replace("**Русский**", "[Русский](./README.ru.md)"),
  };
  assert.ok(
    validateReadmeI18nBundle({ rootDir: root, readmes: linkedCurrent }).some((msg) =>
      msg.includes("switcher mismatch")
    )
  );
});
