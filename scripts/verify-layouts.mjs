import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';

const lessonsDir = path.join(process.cwd(), 'src', 'components', 'scenes', 'k8s', 'lessons');

const MIN_ZONE_HEADER_GAP = 22; // node.y - (zone.y + 20)
const MIN_ZONE_EDGE_PAD = 16; // left, right, bottom padding inside zone
const MIN_NODE_BOTTOM_PAD = 14; // node.h - visualContentBottom
const MIN_ZONE_GAP = 18; // gap between sibling non-nested zones

function itemVisualHeight(item) {
  if (item.kind === 'pill') return 21;
  if (item.kind === 'kv') return 14;
  if (item.kind === 'bar') return 22;
  if (item.kind === 'slots') {
    const count = item.count ?? 1;
    const cols = Math.min(3, Math.max(1, count));
    const rows = Math.ceil(count / cols);
    return rows * 26 - 5;
  }
  return 13;
}

function itemAdvance(item) {
  if (item.kind === 'pill') return 27;
  if (item.kind === 'kv') return 18;
  if (item.kind === 'bar') return 28;
  if (item.kind === 'slots') {
    const count = item.count ?? 1;
    const cols = Math.min(3, Math.max(1, count));
    return Math.ceil(count / cols) * 26 + 2;
  }
  return 17;
}

function getProp(obj, name) {
  for (const prop of obj.properties) {
    if (ts.isPropertyAssignment(prop) && prop.name && prop.name.getText() === name) {
      return prop.initializer;
    }
  }
  return undefined;
}

function evalNum(expr) {
  if (!expr) return undefined;
  if (ts.isNumericLiteral(expr)) return Number(expr.text);
  if (ts.isPrefixUnaryExpression(expr) && expr.operator === ts.SyntaxKind.MinusToken) {
    const inner = evalNum(expr.operand);
    return inner !== undefined ? -inner : undefined;
  }
  return undefined;
}

function evalStr(expr) {
  if (!expr) return undefined;
  if (ts.isStringLiteral(expr) || ts.isNoSubstitutionTemplateLiteral(expr)) return expr.text;
  return undefined;
}

function extractItems(arrayExpr) {
  if (!arrayExpr || !ts.isArrayLiteralExpression(arrayExpr)) return [];
  return arrayExpr.elements
    .filter((el) => ts.isObjectLiteralExpression(el))
    .map((el) => {
      const kind = evalStr(getProp(el, 'kind'));
      const slotsArr = getProp(el, 'items');
      const count =
        slotsArr && ts.isArrayLiteralExpression(slotsArr) ? slotsArr.elements.length : 1;
      return { kind, count };
    });
}

function parseBox(obj) {
  return {
    id: evalStr(getProp(obj, 'id')),
    x: evalNum(getProp(obj, 'x')),
    y: evalNum(getProp(obj, 'y')),
    w: evalNum(getProp(obj, 'w')),
    h: evalNum(getProp(obj, 'h')),
    label: evalStr(getProp(obj, 'label')),
    title: evalStr(getProp(obj, 'title')),
    badge: getProp(obj, 'badge'),
    subtitle: getProp(obj, 'subtitle'),
    defaultItems: extractItems(getProp(obj, 'defaultItems')),
  };
}

function contains(outer, inner) {
  return (
    inner.x >= outer.x &&
    inner.y >= outer.y &&
    inner.x + inner.w <= outer.x + outer.w &&
    inner.y + inner.h <= outer.y + outer.h
  );
}

function contentBottom(startY, items) {
  if (items.length === 0) return 0;
  let cur = startY;
  for (let i = 0; i < items.length - 1; i++) {
    cur += itemAdvance(items[i]);
  }
  return cur + itemVisualHeight(items[items.length - 1]);
}

const files = fs
  .readdirSync(lessonsDir)
  .filter((f) => /^L\d+.*\.tsx$/.test(f))
  .sort();

const issues = [];

for (const file of files) {
  const full = path.join(lessonsDir, file);
  const src = fs.readFileSync(full, 'utf8');
  const sf = ts.createSourceFile(full, src, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);

  let specObj;
  function visit(node) {
    if (
      ts.isVariableDeclaration(node) &&
      node.name.getText() === 'SPEC' &&
      node.initializer &&
      ts.isObjectLiteralExpression(node.initializer)
    ) {
      specObj = node.initializer;
    }
    ts.forEachChild(node, visit);
  }
  visit(sf);
  if (!specObj) continue;

  const zonesExpr = getProp(specObj, 'zones');
  const nodesExpr = getProp(specObj, 'nodes');
  const zones =
    zonesExpr && ts.isArrayLiteralExpression(zonesExpr)
      ? zonesExpr.elements.filter(ts.isObjectLiteralExpression).map(parseBox)
      : [];
  const nodes =
    nodesExpr && ts.isArrayLiteralExpression(nodesExpr)
      ? nodesExpr.elements.filter(ts.isObjectLiteralExpression).map(parseBox)
      : [];

  const viewBoxStr = evalStr(getProp(specObj, 'viewBox')) ?? '0 0 960 440';
  const [, , vbW, vbH] = viewBoxStr.split(/\s+/).map(Number);

  // Check zones within viewBox, nested zone headerGap, and gaps between sibling zones
  for (let i = 0; i < zones.length; i++) {
    const z = zones[i];
    if (z.x < 12 || z.y < 12 || z.x + z.w > vbW - 12 || z.y + z.h > vbH - 12) {
      issues.push(`${file} [zone:${z.id}] outside safe viewBox (${vbW}x${vbH})`);
    }
    for (let j = 0; j < zones.length; j++) {
      if (i === j) continue;
      const o = zones[j];
      if (contains(o, z)) {
        const headerGap = z.y - (o.y + 20);
        if (headerGap < MIN_ZONE_HEADER_GAP) {
          issues.push(
            `${file} [zone:${z.id} in ${o.id}] headerGap=${headerGap}px < ${MIN_ZONE_HEADER_GAP}px`
          );
        }
        continue;
      }
      if (i < j && !contains(z, o)) {
        const dx = Math.max(z.x - (o.x + o.w), o.x - (z.x + z.w));
        const dy = Math.max(z.y - (o.y + o.h), o.y - (z.y + z.h));
        const gap = Math.max(dx, dy);
        if (gap < MIN_ZONE_GAP) {
          issues.push(`${file} [zone:${z.id}↔${o.id}] gap=${gap}px < ${MIN_ZONE_GAP}px`);
        }
      }
    }
  }

  // Check nodes inside tightest enclosing zone
  for (const n of nodes) {
    const enclosing = zones.filter((z) => contains(z, n)).sort((a, b) => a.w * a.h - b.w * b.h)[0];
    if (enclosing) {
      const headerGap = n.y - (enclosing.y + 20);
      const bottomPad = enclosing.y + enclosing.h - (n.y + n.h);
      const leftPad = n.x - enclosing.x;
      const rightPad = enclosing.x + enclosing.w - (n.x + n.w);
      if (headerGap < MIN_ZONE_HEADER_GAP) {
        issues.push(
          `${file} [node:${n.id} in ${enclosing.id}] headerGap=${headerGap}px < ${MIN_ZONE_HEADER_GAP}px`
        );
      }
      if (bottomPad < MIN_ZONE_EDGE_PAD) {
        issues.push(
          `${file} [node:${n.id} in ${enclosing.id}] bottomPad=${bottomPad}px < ${MIN_ZONE_EDGE_PAD}px`
        );
      }
      if (leftPad < MIN_ZONE_EDGE_PAD) {
        issues.push(
          `${file} [node:${n.id} in ${enclosing.id}] leftPad=${leftPad}px < ${MIN_ZONE_EDGE_PAD}px`
        );
      }
      if (rightPad < MIN_ZONE_EDGE_PAD) {
        issues.push(
          `${file} [node:${n.id} in ${enclosing.id}] rightPad=${rightPad}px < ${MIN_ZONE_EDGE_PAD}px`
        );
      }
    }

    // Check pairwise overlap / halo collision between nodes
    for (const o of nodes) {
      if (o.id <= n.id) continue;
      const dx = Math.max(n.x - (o.x + o.w), o.x - (n.x + n.w));
      const dy = Math.max(n.y - (o.y + o.h), o.y - (n.y + n.h));
      const gap = Math.max(dx, dy);
      if (gap < 16) {
        issues.push(`${file} [node:${n.id}↔${o.id}] gap=${gap}px < 16px`);
      }
    }

    // Check defaultItems bottom padding inside node
    const startY = (n.badge ? 56 : 44) + (n.subtitle ? 16 : 0);
    if (n.defaultItems.length > 0) {
      const bot = contentBottom(startY, n.defaultItems);
      const pad = n.h - bot;
      if (pad < MIN_NODE_BOTTOM_PAD) {
        issues.push(
          `${file} [node:${n.id}] innerBottomPad=${pad}px < ${MIN_NODE_BOTTOM_PAD}px (h=${n.h}, contentEnd=${bot})`
        );
      }
    }
  }

  // Also check any dynamic `items: [...]` arrays inside getSnapshot for each nodeId
  const nodeMap = new Map(nodes.map((n) => [n.id, n]));
  function visitOverrides(expr) {
    if (
      ts.isPropertyAssignment(expr) &&
      expr.name.getText() === 'nodes' &&
      ts.isObjectLiteralExpression(expr.initializer)
    ) {
      for (const nProp of expr.initializer.properties) {
        if (ts.isPropertyAssignment(nProp) && ts.isObjectLiteralExpression(nProp.initializer)) {
          const nid = nProp.name.getText().replace(/^['"]|['"]$/g, '');
          const nDef = nodeMap.get(nid);
          if (!nDef) continue;
          const itemsExpr = getProp(nProp.initializer, 'items');
          if (!itemsExpr) continue;
          const items = extractItems(itemsExpr);
          if (items.length === 0) continue;
          const startY = (nDef.badge ? 56 : 44) + (nDef.subtitle ? 16 : 0);
          const bot = contentBottom(startY, items);
          const pad = nDef.h - bot;
          if (pad < MIN_NODE_BOTTOM_PAD) {
            issues.push(
              `${file} [override:${nid}] innerBottomPad=${pad}px < ${MIN_NODE_BOTTOM_PAD}px (h=${nDef.h}, contentEnd=${bot})`
            );
          }
        }
      }
    }
    ts.forEachChild(expr, visitOverrides);
  }
  visitOverrides(specObj);
}

// Deduplicate
const unique = [...new Set(issues)];
if (unique.length > 0) {
  console.error(`[verify-layouts] Found ${unique.length} spacing issue(s):`);
  for (const line of unique) console.error('  -', line);
  process.exit(1);
}
console.log(`[verify-layouts] OK (${files.length} lesson specs checked)`);
