/**
 * Domain matching: www normalize, root covers subdomains,
 * single-label wildcard (*.example.com), most-specific wins.
 * One config may list multiple domain rules.
 */
(function (global) {
  const W = (global.Watermark = global.Watermark || {});

  function normalizeHost(hostname) {
    if (!hostname) return "";
    let host = String(hostname).trim().toLowerCase();
    host = host.split(":")[0];
    if (host.startsWith("www.")) host = host.slice(4);
    return host;
  }

  function parsePattern(raw) {
    const input = String(raw || "").trim().toLowerCase();
    if (!input) return null;
    let pattern = input.replace(/^https?:\/\//, "").split("/")[0].split(":")[0];
    const wildcard = pattern.startsWith("*.");
    if (wildcard) pattern = pattern.slice(2);
    pattern = normalizeHost(pattern);
    if (!pattern || pattern.includes("*")) return null;
    return { pattern, wildcard };
  }

  /** Specificity score: higher = more precise */
  function specificity(parsed) {
    if (!parsed) return -1;
    const labels = parsed.pattern.split(".").filter(Boolean).length;
    return labels * 10 + (parsed.wildcard ? 0 : 1);
  }

  /**
   * Split user input into domain rules.
   * Accepts commas, semicolons, newlines, or spaces.
   */
  function parseDomainList(raw) {
    if (Array.isArray(raw)) {
      return raw.map((d) => String(d || "").trim()).filter(Boolean);
    }
    return String(raw || "")
      .split(/[\s,;，；]+/)
      .map((d) => d.trim())
      .filter(Boolean);
  }

  /** Normalize config → domains[] (supports legacy `domain` string). */
  function getConfigDomains(cfg) {
    if (!cfg) return [];
    if (Array.isArray(cfg.domains) && cfg.domains.length) {
      return cfg.domains.map((d) => String(d || "").trim()).filter(Boolean);
    }
    if (cfg.domain) return parseDomainList(cfg.domain);
    return [];
  }

  function formatDomains(domains) {
    return (domains || []).join("\n");
  }

  /**
   * - example.com → example.com and all subdomains
   * - *.example.com → single label only
   */
  function hostMatches(hostname, domainRule) {
    const host = normalizeHost(hostname);
    const parsed = parsePattern(domainRule);
    if (!host || !parsed) return false;

    if (parsed.wildcard) {
      if (!host.endsWith("." + parsed.pattern)) return false;
      const prefix = host.slice(0, -(parsed.pattern.length + 1));
      return prefix.length > 0 && !prefix.includes(".");
    }

    return host === parsed.pattern || host.endsWith("." + parsed.pattern);
  }

  /** Best specificity among rules that match this host; -1 if none. */
  function bestMatchScore(hostname, domainRules) {
    const host = normalizeHost(hostname);
    let best = -1;
    for (const rule of domainRules || []) {
      if (!hostMatches(host, rule)) continue;
      const score = specificity(parsePattern(rule));
      if (score > best) best = score;
    }
    return best;
  }

  /**
   * Among enabled configs that match (any of their domains), pick most specific.
   */
  function findBestMatch(hostname, configs) {
    const host = normalizeHost(hostname);
    let best = null;
    let bestScore = -1;
    for (const cfg of configs || []) {
      if (!cfg || cfg.enabled === false) continue;
      const domains = getConfigDomains(cfg);
      const score = bestMatchScore(host, domains);
      if (score < 0) continue;
      if (score > bestScore) {
        bestScore = score;
        best = cfg;
      }
    }
    return best;
  }

  function isValidDomainInput(raw) {
    const parsed = parsePattern(raw);
    if (!parsed) return false;
    return /^[a-z0-9.-]+$/.test(parsed.pattern) && parsed.pattern.includes(".");
  }

  /** Validate multi-domain field; returns error key or null. */
  function validateDomainList(rawOrList) {
    const list = parseDomainList(rawOrList);
    if (!list.length) return "empty";
    for (const item of list) {
      if (!isValidDomainInput(item)) return "invalid";
    }
    return null;
  }

  W.normalizeHost = normalizeHost;
  W.parsePattern = parsePattern;
  W.parseDomainList = parseDomainList;
  W.getConfigDomains = getConfigDomains;
  W.formatDomains = formatDomains;
  W.hostMatches = hostMatches;
  W.bestMatchScore = bestMatchScore;
  W.findBestMatch = findBestMatch;
  W.isValidDomainInput = isValidDomainInput;
  W.validateDomainList = validateDomainList;
})(typeof globalThis !== "undefined" ? globalThis : self);
