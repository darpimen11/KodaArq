const CODE_EXTENSIONS = new Set([
  ".js", ".jsx", ".ts", ".tsx", ".mjs", ".cjs", ".py", ".pyw", ".java", ".kt", ".kts",
  ".go", ".rs", ".rb", ".php", ".c", ".h", ".cpp", ".hpp", ".cc", ".cs", ".swift",
  ".dart", ".vue", ".svelte", ".astro", ".html", ".css", ".scss", ".sass", ".less",
  ".sql", ".sh", ".bash", ".zsh", ".lua", ".r", ".jl", ".ex", ".exs", ".erl",
  ".graphql", ".gql", ".proto",
]);
const CONFIG_FILES = new Set([
  "package.json", "tsconfig.json", "vite.config.js", "vite.config.ts", "next.config.js",
  "next.config.mjs", "eslint.config.js", "pyproject.toml", "requirements.txt", "go.mod",
  "cargo.toml", "composer.json", "dockerfile", "makefile", "cmakelists.txt",
]);
const IGNORED_DIRECTORIES = new Set([
  ".git", "node_modules", "dist", "build", "out", ".next", ".nuxt", ".cache",
  "coverage", "vendor", "__pycache__", ".idea", ".vscode", "generated",
]);
const IGNORED_FILES = new Set([
  "package-lock.json", "yarn.lock", "pnpm-lock.yaml", "composer.lock", "gemfile.lock",
  "cargo.lock", "bun.lockb", "bun.lock", ".ds_store", "thumbs.db",
]);
const SENSITIVE_FILE = /(^\.env(?:\.|$)|\.pem$|\.p12$|\.pfx$|\.key$|id_rsa|credentials?|secrets?)/i;
const MAX_SOURCE_FILE_BYTES = 20000;
const MAX_SOURCE_FILE_CHARS = 8000;
const MAX_SOURCE_FILES = 8;
const MAX_TOTAL_SOURCE_BYTES = 60000;

function sourcePathScore(path) {
  const normalized = path.toLowerCase();
  const fileName = normalized.split("/").pop() || "";
  let score = 0;
  if (CONFIG_FILES.has(fileName)) score += 90;
  if (/^(index|main|app|server|cli)\.[^.]+$/.test(fileName)) score += 75;
  if (/\/(controllers?|services?|routes?|features?|lib|utils|hooks)\//.test(normalized)) score += 45;
  if (/\/(src|server|client|app)\//.test(normalized)) score += 25;
  if (/\.(test|spec)\.[^.]+$/.test(fileName) || /\/(tests?|__tests__)\//.test(normalized)) score -= 15;
  return score;
}

export function isEligibleSourceFile(path) {
  if (typeof path !== "string" || !path.trim()) return false;
  const normalized = path.replace(/\\/g, "/").replace(/^\/+/, "");
  const segments = normalized.split("/");
  const fileName = (segments.at(-1) || "").toLowerCase();
  if (segments.some((segment) => IGNORED_DIRECTORIES.has(segment.toLowerCase()))) return false;
  if (SENSITIVE_FILE.test(fileName) || IGNORED_FILES.has(fileName)) return false;
  if (/\.(min\.)?(map|lock)$|\.(png|jpe?g|gif|svg|ico|webp|bmp|mp3|mp4|wav|avi|mov|zip|tar|gz|rar|7z|pdf|ttf|woff2?|eot|otf)$/i.test(fileName)) return false;
  const extension = fileName.includes(".") ? "." + fileName.split(".").pop() : "";
  return CODE_EXTENSIONS.has(extension) || CONFIG_FILES.has(fileName);
}

export function selectSourceFiles(entries, options = {}) {
  const maxFiles = options.maxFiles ?? MAX_SOURCE_FILES;
  const maxFileBytes = options.maxFileBytes ?? MAX_SOURCE_FILE_BYTES;
  const maxTotalBytes = options.maxTotalBytes ?? MAX_TOTAL_SOURCE_BYTES;
  const candidates = (Array.isArray(entries) ? entries : [])
    .filter((entry) =>
      entry?.type === "blob" &&
      typeof entry.path === "string" &&
      typeof entry.sha === "string" &&
      Number.isFinite(Number(entry.size)) &&
      Number(entry.size) > 0 &&
      Number(entry.size) <= maxFileBytes &&
      isEligibleSourceFile(entry.path)
    )
    .sort((a, b) => sourcePathScore(b.path) - sourcePathScore(a.path) || a.path.localeCompare(b.path));
  const selected = [];
  let totalBytes = 0;
  for (const entry of candidates) {
    const size = Number(entry.size);
    if (selected.length >= maxFiles) break;
    if (totalBytes + size > maxTotalBytes) continue;
    selected.push({ path: entry.path, sha: entry.sha, size });
    totalBytes += size;
  }
  return selected;
}

export function redactSensitiveContent(value) {
  return String(value || "")
    .replace(/-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----[\s\S]*?-----END (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/g, "[REDACTED PRIVATE KEY]")
    .replace(/\b(gh[pousr]_[A-Za-z0-9_]{20,}|AIza[0-9A-Za-z_-]{30,}|sk-[A-Za-z0-9]{20,}|sk_(?:live|test)_[A-Za-z0-9]{16,}|rk_(?:live|test)_[A-Za-z0-9]{16,}|AKIA[0-9A-Z]{16}|xox[baprs]-[A-Za-z0-9-]{10,})\b/g, "[REDACTED TOKEN]")
    .replace(/((?:Authorization\s*:\s*Bearer)\s+)[A-Za-z0-9._~+/=-]{12,}/gi, "$1[REDACTED]")
    .replace(/((?:api[_-]?key|access[_-]?token|refresh[_-]?token|client[_-]?secret|secret|password|private[_-]?key)\s*[:=]\s*)(["'\x60])([^"'\x60\r\n]{8,})\2/gi, "$1$2[REDACTED]$2")
    .replace(/((?:api[_-]?key|access[_-]?token|client[_-]?secret|password)\s*:\s*)[^\s,]{12,}/gi, "$1[REDACTED]");
}

export function prepareSourceContent(text, maxCharacters = MAX_SOURCE_FILE_CHARS) {
  const normalized = String(text || "").replace(/^\uFEFF/, "");
  if (!normalized || normalized.includes("\u0000")) return null;
  const suspicious = (normalized.match(/[\u0001-\u0008\u000B\u000C\u000E-\u001F]/g) || []).length;
  if (suspicious / normalized.length > 0.01) return null;
  const redacted = redactSensitiveContent(normalized);
  return { content: redacted.slice(0, maxCharacters), truncated: redacted.length > maxCharacters };
}

export function decodeGitHubBlob(blob, maxCharacters = MAX_SOURCE_FILE_CHARS) {
  if (!blob || blob.encoding !== "base64" || typeof blob.content !== "string") return null;
  const bytes = Buffer.from(blob.content.replace(/\s/g, ""), "base64");
  if (bytes.includes(0)) return null;
  return prepareSourceContent(bytes.toString("utf8"), maxCharacters);
}
