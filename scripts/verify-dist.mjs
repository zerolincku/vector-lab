import fs from 'node:fs';
import path from 'node:path';

const rootDir = process.cwd();
const distDir = path.join(rootDir, 'dist');
const coursesFile = path.join(rootDir, 'src', 'data', 'courses.ts');

const rawBase = process.env.BASE_PATH || '/';
const base = rawBase === '/' ? '' : `/${rawBase.replace(/^\/+|\/+$/g, '')}`;

const WARN_TOTAL_BYTES = 2 * 1024 * 1024;
const FAIL_TOTAL_BYTES = 5 * 1024 * 1024;

function walkFiles(dir) {
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkFiles(full));
    } else if (entry.isFile()) {
      results.push(full);
    }
  }
  return results;
}

function formatBytes(bytes) {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MiB`;
  return `${(bytes / 1024).toFixed(1)} KiB`;
}

if (!fs.existsSync(distDir)) {
  console.error(`[verify-dist] dist/ directory not found at ${distDir}. Run pnpm build first.`);
  process.exit(1);
}

const errors = [];
const warnings = [];

// 1. Validate routes declared in src/data/courses.ts exist in dist/
const coursesSrc = fs.readFileSync(coursesFile, 'utf8');
const declaredRoutes = new Set(['/']);
for (const match of coursesSrc.matchAll(/withBase\(['"]([^'"]+)['"]\)/g)) {
  declaredRoutes.add(match[1]);
}

for (const route of declaredRoutes) {
  const rel = route.replace(/^\/+/, '');
  const htmlPath = path.join(distDir, rel, 'index.html');
  if (!fs.existsSync(htmlPath)) {
    errors.push(
      `Missing built page for route "${route}" (expected ${path.relative(rootDir, htmlPath)})`
    );
  }
}

// 2. Validate root-relative links and assets in built HTML honor BASE_PATH and exist
const allFiles = walkFiles(distDir);
const htmlFiles = allFiles.filter((f) => f.endsWith('.html'));

for (const htmlFile of htmlFiles) {
  const relHtml = path.relative(rootDir, htmlFile);
  const content = fs.readFileSync(htmlFile, 'utf8');
  // Strip inline script/style bodies while keeping opening tag attributes (<script src="...">)
  const sanitized = content
    .replace(/<script\b([^>]*)>[\s\S]*?<\/script>/gi, '<script$1></script>')
    .replace(/<style\b([^>]*)>[\s\S]*?<\/style>/gi, '<style$1></style>');

  for (const match of sanitized.matchAll(/\b(?:href|src)=["']([^"']+)["']/gi)) {
    const rawUrl = match[1].trim();
    if (
      !rawUrl ||
      rawUrl.startsWith('#') ||
      rawUrl.startsWith('data:') ||
      rawUrl.startsWith('mailto:') ||
      rawUrl.startsWith('tel:') ||
      rawUrl.startsWith('//') ||
      /^[a-z][a-z0-9+.-]*:/i.test(rawUrl)
    ) {
      continue;
    }

    if (!rawUrl.startsWith('/')) continue;

    const cleanUrl = rawUrl.split('#')[0].split('?')[0];
    if (base && cleanUrl !== base && !cleanUrl.startsWith(`${base}/`)) {
      errors.push(`${relHtml}: URL "${rawUrl}" is missing BASE_PATH prefix "${base}"`);
      continue;
    }

    const stripped = base ? cleanUrl.slice(base.length) || '/' : cleanUrl;
    const relTarget = stripped.replace(/^\/+/, '');
    const targetPath = path.join(distDir, relTarget);
    const exists =
      fs.existsSync(targetPath) && fs.statSync(targetPath).isFile()
        ? true
        : fs.existsSync(path.join(targetPath, 'index.html'));

    if (!exists) {
      errors.push(
        `${relHtml}: broken internal URL "${rawUrl}" (resolved to ${path.relative(rootDir, targetPath)})`
      );
    }
  }
}

// 3. Check total dist/ bundle budget
let totalBytes = 0;
let jsBytes = 0;
let cssBytes = 0;
let fontBytes = 0;

for (const file of allFiles) {
  const size = fs.statSync(file).size;
  totalBytes += size;
  if (file.endsWith('.js')) jsBytes += size;
  else if (file.endsWith('.css')) cssBytes += size;
  else if (/\.(woff2?|ttf|otf|eot)$/i.test(file)) fontBytes += size;
}

if (totalBytes > FAIL_TOTAL_BYTES) {
  errors.push(
    `dist/ total size ${formatBytes(totalBytes)} exceeds limit ${formatBytes(FAIL_TOTAL_BYTES)}`
  );
} else if (totalBytes > WARN_TOTAL_BYTES) {
  warnings.push(
    `dist/ total size ${formatBytes(totalBytes)} exceeds warning threshold ${formatBytes(WARN_TOTAL_BYTES)}`
  );
}

console.log(
  `[verify-dist] base="${base || '/'}" routes=${declaredRoutes.size} html=${htmlFiles.length} ` +
    `total=${formatBytes(totalBytes)} (js=${formatBytes(jsBytes)}, css=${formatBytes(cssBytes)}, fonts=${formatBytes(fontBytes)})`
);

for (const warning of warnings) {
  console.warn(`[verify-dist] WARN: ${warning}`);
}

if (errors.length > 0) {
  for (const error of errors) {
    console.error(`[verify-dist] ERROR: ${error}`);
  }
  process.exit(1);
}

console.log('[verify-dist] OK');
