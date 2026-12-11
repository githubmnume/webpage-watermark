/**
 * Domain match unit tests — run with:
 *   node extension/tests/domainMatch.test.js
 */
const fs = require("fs");
const path = require("path");
const vm = require("vm");

function loadScript(rel) {
  const code = fs.readFileSync(path.join(__dirname, "..", rel), "utf8");
  vm.runInThisContext(code, { filename: rel });
}

loadScript("shared/domainMatch.js");
const { hostMatches, findBestMatch, normalizeHost, isValidDomainInput } = globalThis.Watermark;

let passed = 0;
let failed = 0;

function assert(cond, msg) {
  if (cond) {
    passed += 1;
    console.log("  OK ", msg);
  } else {
    failed += 1;
    console.error("  FAIL", msg);
  }
}

console.log("normalizeHost");
assert(normalizeHost("www.Example.com") === "example.com", "strip www + lower");
assert(normalizeHost("WWW.a.example.com") === "a.example.com", "strip www multilevel");

console.log("hostMatches — root covers subdomains");
assert(hostMatches("example.com", "example.com"), "exact");
assert(hostMatches("www.example.com", "example.com"), "www equals root");
assert(hostMatches("a.example.com", "example.com"), "subdomain");
assert(hostMatches("b.a.example.com", "example.com"), "nested subdomain");
assert(!hostMatches("other.com", "example.com"), "other domain");

console.log("hostMatches — wildcard single label");
assert(hostMatches("a.example.com", "*.example.com"), "single label");
assert(!hostMatches("www.example.com", "*.example.com"), "www normalizes to root, not matched by *");
assert(!hostMatches("example.com", "*.example.com"), "root not matched by wildcard");
assert(!hostMatches("b.a.example.com", "*.example.com"), "multi-label not matched");

console.log("hostMatches — specific host covers its subs");
assert(hostMatches("a.example.com", "a.example.com"), "exact specific");
assert(hostMatches("x.a.example.com", "a.example.com"), "child of specific");
assert(!hostMatches("example.com", "a.example.com"), "parent not matched");
assert(!hostMatches("b.example.com", "a.example.com"), "sibling not matched");

console.log("findBestMatch — most specific");
const configs = [
  { id: "1", domain: "example.com", enabled: true, text: "root" },
  { id: "2", domain: "a.example.com", enabled: true, text: "a" },
  { id: "3", domain: "*.example.com", enabled: true, text: "wild" },
];
assert(findBestMatch("a.example.com", configs).id === "2", "a.example.com picks specific over root/wild");
assert(findBestMatch("b.example.com", configs).id === "1", "b.example.com: root beats wildcard same depth");
assert(findBestMatch("x.a.example.com", configs).id === "2", "x.a.example.com picks a.example.com");
assert(findBestMatch("other.com", configs) === null, "no match");

const disabled = [{ id: "1", domain: "example.com", enabled: false }];
assert(findBestMatch("example.com", disabled) === null, "disabled ignored");

console.log("isValidDomainInput");
assert(isValidDomainInput("example.com"), "valid");
assert(isValidDomainInput("*.example.com"), "valid wildcard");
assert(!isValidDomainInput(""), "empty invalid");
assert(!isValidDomainInput("localhost"), "no dot invalid");

const { parseDomainList, getConfigDomains, validateDomainList } = globalThis.Watermark;

console.log("parseDomainList / multi-domain config");
assert(
  parseDomainList("a.com, b.com\nc.com").join("|") === "a.com|b.com|c.com",
  "split comma and newline"
);
assert(
  getConfigDomains({ domain: "legacy.com" }).join("|") === "legacy.com",
  "legacy domain string"
);
assert(
  getConfigDomains({ domains: ["x.com", "y.com"] }).join("|") === "x.com|y.com",
  "domains array"
);
assert(validateDomainList("a.com, b.com") === null, "multi valid");
assert(validateDomainList("") === "empty", "multi empty");
assert(validateDomainList("a.com, nope") === "invalid", "multi invalid");

const multi = [
  { id: "m1", domains: ["foo.com", "bar.com"], enabled: true, text: "multi" },
  { id: "m2", domains: ["a.foo.com"], enabled: true, text: "specific" },
];
assert(findBestMatch("bar.com", multi).id === "m1", "second domain in list matches");
assert(findBestMatch("a.foo.com", multi).id === "m2", "more specific config wins over multi root");

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
