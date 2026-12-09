/* Mini MongoDB engine for practising find / update / aggregate in the browser.
   Not a full MongoDB – but it follows the real semantics for everything used in the course. */
(function (global) {
  'use strict';
  class ObjectId { constructor(h) { this.h = h || Math.random().toString(16).slice(2, 14).padEnd(24, '0'); } toString() { return 'ObjectId("' + this.h + '")'; } }

  const isPlain = o => o !== null && typeof o === 'object' && !Array.isArray(o) && !(o instanceof Date) && !(o instanceof RegExp) && !(o instanceof ObjectId);
  const isOpObj = o => isPlain(o) && Object.keys(o).length > 0 && Object.keys(o).every(k => k[0] === '$');
  function canon(v) {
    if (v === undefined || v === null) return 'null';
    if (v instanceof Date) return 'D' + v.getTime();
    if (v instanceof ObjectId) return 'O' + v.h;
    if (v instanceof RegExp) return 'R' + v;
    if (Array.isArray(v)) return '[' + v.map(canon).join(',') + ']';
    if (isPlain(v)) return '{' + Object.keys(v).map(k => JSON.stringify(k) + ':' + canon(v[k])).join(',') + '}';
    return typeof v + ':' + JSON.stringify(v);
  }
  const eq = (a, b) => canon(a) === canon(b);
  function clone(v) {
    if (v instanceof Date) return new Date(v.getTime());
    if (Array.isArray(v)) return v.map(clone);
    if (isPlain(v)) { const o = {}; for (const k in v) o[k] = clone(v[k]); return o; }
    return v;
  }
  function err(m) { throw new Error(m); }

  /* ---------- path resolution (query semantics: arrays are traversed) ---------- */
  function resolve(doc, parts) {
    if (parts.length === 0) return [doc];
    const [p, ...rest] = parts;
    if (Array.isArray(doc)) {
      let out = [];
      if (/^\d+$/.test(p) && +p < doc.length) out = out.concat(resolve(doc[+p], rest));
      for (const e of doc) if (isPlain(e)) out = out.concat(resolve(e, parts));
      return out;
    }
    if (isPlain(doc) && Object.prototype.hasOwnProperty.call(doc, p)) return resolve(doc[p], rest);
    return [];
  }
  const expand = vals => vals.flatMap(v => Array.isArray(v) ? [v, ...v] : [v]);
  function typeClass(v) { if (typeof v === 'number') return 'n'; if (typeof v === 'string') return 's'; if (v instanceof Date) return 'd'; if (typeof v === 'boolean') return 'b'; return null; }
  function cmp(a, b) {
    const ta = typeClass(a), tb = typeClass(b);
    if (!ta || ta !== tb) return null;
    const x = ta === 'd' ? a.getTime() : a, y = tb === 'd' ? b.getTime() : b;
    return x < y ? -1 : x > y ? 1 : 0;
  }
  function opEq(vals, x) {
    if (x === null && vals.length === 0) return true;
    if (x instanceof RegExp) return expand(vals).some(v => typeof v === 'string' && x.test(v));
    return expand(vals).some(v => eq(v, x));
  }
  function matchValue(vals, cond) {
    if (cond instanceof RegExp) return opEq(vals, cond);
    if (isOpObj(cond)) { for (const [op, arg] of Object.entries(cond)) if (!applyOp(op, arg, vals, cond)) return false; return true; }
    return opEq(vals, cond);
  }
  function applyOp(op, arg, vals, whole) {
    const ex = expand(vals);
    const c = f => ex.some(v => { const r = cmp(v, arg); return r !== null && f(r); });
    switch (op) {
      case '$eq': return opEq(vals, arg);
      case '$ne': return !opEq(vals, arg);
      case '$gt': return c(r => r > 0);
      case '$gte': return c(r => r >= 0);
      case '$lt': return c(r => r < 0);
      case '$lte': return c(r => r <= 0);
      case '$in': if (!Array.isArray(arg)) err('$in needs an array'); return arg.some(a => opEq(vals, a));
      case '$nin': if (!Array.isArray(arg)) err('$nin needs an array'); return !arg.some(a => opEq(vals, a));
      case '$exists': return (vals.length > 0) === !!arg;
      case '$regex': { const re = arg instanceof RegExp ? arg : new RegExp(arg, whole.$options || ''); return ex.some(v => typeof v === 'string' && re.test(v)); }
      case '$options': return true;
      case '$all': if (!Array.isArray(arg)) err('$all needs an array'); return arg.length > 0 && arg.every(a => isPlain(a) && a.$elemMatch ? applyOp('$elemMatch', a.$elemMatch, vals) : opEq(vals, a));
      case '$size': return vals.some(v => Array.isArray(v) && v.length === arg);
      case '$elemMatch': return vals.some(v => Array.isArray(v) && v.some(e => isOpObj(arg) ? matchValue([e], arg) : (isPlain(e) && matchDoc(e, arg))));
      case '$not': if (!(isOpObj(arg) || arg instanceof RegExp)) err('$not needs an operator expression, e.g. {$not: {$gt: 5}}'); return !matchValue(vals, arg);
      case '$type': { const t = { string: 's', number: 'n', double: 'n', int: 'n', bool: 'b', date: 'd', array: 'a', object: 'o' }; return vals.some(v => (Array.isArray(v) ? 'a' : isPlain(v) ? 'o' : typeClass(v)) === t[arg]); }
      default: err('Operator ' + op + ' is not supported here (or is not a query operator).');
    }
  }
  function matchDoc(doc, q) {
    if (!isPlain(q)) err('A query must be an object, e.g. { field: value }');
    for (const [k, cnd] of Object.entries(q)) {
      if (k === '$and' || k === '$or' || k === '$nor') {
        if (!Array.isArray(cnd) || cnd.length === 0) err(k + ' needs a non-empty array of query objects');
        const r = cnd.map(s => matchDoc(doc, s));
        if (k === '$and' && !r.every(Boolean)) return false;
        if (k === '$or' && !r.some(Boolean)) return false;
        if (k === '$nor' && r.some(Boolean)) return false;
      } else if (k === '$expr') { if (!truthy(evalExpr(doc, cnd))) return false; }
      else if (k === '$not') err('$not cannot be used at the top level. Use { field: { $not: { ... } } } or $nor.');
      else if (k === '$text') err('$text needs a text index – not supported in this sandbox.');
      else if (k[0] === '$') err('Unknown top-level operator ' + k);
      else if (!matchValue(resolve(doc, k.split('.')), cnd)) return false;
    }
    return true;
  }

  /* ---------- aggregation expressions ---------- */
  const truthy = v => !(v === false || v === null || v === undefined || v === 0);
  function getField(doc, path) {
    const g = (v, ps) => {
      if (ps.length === 0) return v;
      if (Array.isArray(v)) return v.map(x => g(x, ps)).filter(x => x !== undefined);
      if (isPlain(v)) return g(v[ps[0]], ps.slice(1));
      return undefined;
    };
    return g(doc, path.split('.'));
  }
  function evalExpr(doc, e, vars) {
    vars = vars || {};
    if (typeof e === 'string' && e.startsWith('$$')) {
      const [v, ...rest] = e.slice(2).split('.');
      const base = v === 'ROOT' || v === 'CURRENT' ? doc : vars[v];
      return rest.length ? getField(base, rest.join('.')) : base;
    }
    if (typeof e === 'string' && e[0] === '$') return getField(doc, e.slice(1));
    if (Array.isArray(e)) return e.map(x => evalExpr(doc, x, vars));
    if (isPlain(e)) {
      const ks = Object.keys(e);
      if (ks.length === 1 && ks[0][0] === '$') return evalOp(ks[0], e[ks[0]], doc, vars);
      const o = {}; for (const k of ks) o[k] = evalExpr(doc, e[k], vars); return o;
    }
    return e;
  }
  function dateArg(doc, arg, vars) { const d = isPlain(arg) && 'date' in arg ? evalExpr(doc, arg.date, vars) : evalExpr(doc, Array.isArray(arg) ? arg[0] : arg, vars); if (d === null || d === undefined) return null; if (!(d instanceof Date)) err('Date operator got a non-date value: ' + fmt(d)); return d; }
  const pad = (n, l = 2) => String(n).padStart(l, '0');
  function evalOp(op, arg, doc, vars) {
    const A = () => (Array.isArray(arg) ? arg : [arg]).map(x => evalExpr(doc, x, vars));
    const num = a => a.filter(x => typeof x === 'number');
    switch (op) {
      case '$literal': return arg;
      case '$eq': { const [a, b] = A(); return eq(a, b); }
      case '$ne': { const [a, b] = A(); return !eq(a, b); }
      case '$gt': case '$gte': case '$lt': case '$lte': {
        const [a, b] = A(); const r = cmp(a, b); if (r === null) return false;
        return op === '$gt' ? r > 0 : op === '$gte' ? r >= 0 : op === '$lt' ? r < 0 : r <= 0;
      }
      case '$and': return A().every(truthy);
      case '$or': return A().some(truthy);
      case '$not': return !truthy(A()[0]);
      case '$add': return A().reduce((s, x) => s + (x || 0), 0);
      case '$subtract': { const [a, b] = A(); return a - b; }
      case '$multiply': return A().reduce((s, x) => s * x, 1);
      case '$divide': { const [a, b] = A(); return a / b; }
      case '$mod': { const [a, b] = A(); return a % b; }
      case '$concat': { const a = A(); return a.some(x => x === null || x === undefined) ? null : a.join(''); }
      case '$toUpper': return String(A()[0] ?? '').toUpperCase();
      case '$toLower': return String(A()[0] ?? '').toLowerCase();
      case '$toString': { const v = A()[0]; return v instanceof Date ? v.toISOString() : String(v); }
      case '$size': { const v = A()[0]; if (!Array.isArray(v)) err('$size: argument must be an array (got ' + fmt(v) + ')'); return v.length; }
      case '$year': { const d = dateArg(doc, arg, vars); return d && d.getUTCFullYear(); }
      case '$month': { const d = dateArg(doc, arg, vars); return d && d.getUTCMonth() + 1; }
      case '$dayOfMonth': { const d = dateArg(doc, arg, vars); return d && d.getUTCDate(); }
      case '$hour': { const d = dateArg(doc, arg, vars); return d && d.getUTCHours(); }
      case '$minute': { const d = dateArg(doc, arg, vars); return d && d.getUTCMinutes(); }
      case '$dateToString': {
        const d = dateArg(doc, arg, vars); if (!d) return null;
        const f = arg.format || '%Y-%m-%dT%H:%M:%S.%LZ';
        return f.replace(/%Y/g, d.getUTCFullYear()).replace(/%m/g, pad(d.getUTCMonth() + 1)).replace(/%d/g, pad(d.getUTCDate()))
          .replace(/%H/g, pad(d.getUTCHours())).replace(/%M/g, pad(d.getUTCMinutes())).replace(/%S/g, pad(d.getUTCSeconds())).replace(/%L/g, pad(d.getUTCMilliseconds(), 3));
      }
      case '$slice': {
        const a = A(); const arr = a[0]; if (!Array.isArray(arr)) return null;
        if (a.length === 2) return a[1] >= 0 ? arr.slice(0, a[1]) : arr.slice(a[1]);
        let pos = a[1] < 0 ? Math.max(arr.length + a[1], 0) : a[1]; return arr.slice(pos, pos + a[2]);
      }
      case '$arrayElemAt': { const [arr, i] = A(); if (!Array.isArray(arr)) return null; return i < 0 ? arr[arr.length + i] : arr[i]; }
      case '$first': { const v = A()[0]; return Array.isArray(v) ? v[0] : v; }
      case '$last': { const v = A()[0]; return Array.isArray(v) ? v[v.length - 1] : v; }
      case '$in': { const [x, arr] = A(); if (!Array.isArray(arr)) err('$in (aggregation) needs an array as 2nd argument'); return arr.some(y => eq(x, y)); }
      case '$ifNull': { for (const x of A()) if (x !== null && x !== undefined) return x; return null; }
      case '$cond': {
        const [c, t, f] = Array.isArray(arg) ? arg : [arg.if, arg.then, arg.else];
        return truthy(evalExpr(doc, c, vars)) ? evalExpr(doc, t, vars) : evalExpr(doc, f, vars);
      }
      case '$sum': case '$avg': case '$min': case '$max': {
        let a = A(); if (a.length === 1 && Array.isArray(a[0])) a = a[0];
        const n = num(a);
        if (op === '$sum') return n.reduce((s, x) => s + x, 0);
        if (!n.length) return null;
        if (op === '$avg') return n.reduce((s, x) => s + x, 0) / n.length;
        return op === '$min' ? Math.min(...n) : Math.max(...n);
      }
      case '$filter': {
        const arr = evalExpr(doc, arg.input, vars); const as = arg.as || 'this'; if (!Array.isArray(arr)) return null;
        return arr.filter(x => truthy(evalExpr(doc, arg.cond, Object.assign({}, vars, { [as]: x }))));
      }
      case '$map': {
        const arr = evalExpr(doc, arg.input, vars); const as = arg.as || 'this'; if (!Array.isArray(arr)) return null;
        return arr.map(x => evalExpr(doc, arg.in, Object.assign({}, vars, { [as]: x })));
      }
      case '$regexMatch': { const s = evalExpr(doc, arg.input, vars); const re = arg.regex instanceof RegExp ? arg.regex : new RegExp(arg.regex, arg.options || ''); return typeof s === 'string' && re.test(s); }
      default: err('Aggregation operator ' + op + ' is not supported in this sandbox.');
    }
  }

  /* ---------- raw path helpers for projection & updates ---------- */
  function getRaw(doc, path) { let cur = doc; for (const p of path.split('.')) { if (cur === null || cur === undefined) return undefined; cur = Array.isArray(cur) && /^\d+$/.test(p) ? cur[+p] : (isPlain(cur) ? cur[p] : undefined); } return cur; }
  function setRaw(doc, path, val) {
    const ps = path.split('.'); let cur = doc;
    for (let i = 0; i < ps.length - 1; i++) {
      const p = ps[i]; let nxt = Array.isArray(cur) && /^\d+$/.test(p) ? cur[+p] : cur[p];
      if (nxt === undefined || nxt === null) { nxt = {}; if (Array.isArray(cur)) cur[+p] = nxt; else cur[p] = nxt; }
      else if (!isPlain(nxt) && !Array.isArray(nxt)) err('Cannot create field "' + ps[i + 1] + '" inside non-object "' + p + '"');
      cur = nxt;
    }
    const last = ps[ps.length - 1];
    if (Array.isArray(cur) && /^\d+$/.test(last)) cur[+last] = val; else cur[last] = val;
  }
  function unsetRaw(doc, path) {
    const ps = path.split('.'); const parent = ps.length > 1 ? getRaw(doc, ps.slice(0, -1).join('.')) : doc;
    const last = ps[ps.length - 1];
    if (Array.isArray(parent) && /^\d+$/.test(last)) parent[+last] = null; else if (isPlain(parent)) delete parent[last];
  }
  function includePath(out, src, parts) {
    const [p, ...rest] = parts;
    if (!isPlain(src) || !(p in src)) return;
    const v = src[p];
    if (rest.length === 0) { out[p] = clone(v); return; }
    if (Array.isArray(v)) out[p] = v.filter(isPlain).map(e => { const o = {}; includePath(o, e, rest); return o; });
    else if (isPlain(v)) { out[p] = isPlain(out[p]) ? out[p] : {}; includePath(out[p], v, rest); }
  }
  const isExprSlice = s => Array.isArray(s) && typeof s[0] === 'string' && s[0][0] === '$';
  function sliceArr(arr, s) { if (!Array.isArray(arr)) return arr; if (typeof s === 'number') return s >= 0 ? arr.slice(0, s) : arr.slice(s); const [skip, n] = s; const st = skip < 0 ? Math.max(arr.length + skip, 0) : skip; return arr.slice(st, st + n); }
  function positionalIndex(doc, f, query) {
    const arr = getRaw(doc, f); if (!Array.isArray(arr)) return -1;
    const conds = [];
    const collect = q => { for (const [k, c] of Object.entries(q || {})) { if (k === '$and') c.forEach(collect); else if (k === f || k.startsWith(f + '.')) conds.push([k, c]); } };
    collect(query);
    if (!conds.length) err('Positional "' + f + '.$" needs a condition on "' + f + '" in the query.');
    return arr.findIndex(el => conds.every(([k, c]) => {
      if (k === f) { if (isPlain(c) && c.$elemMatch) return isOpObj(c.$elemMatch) ? matchValue([el], c.$elemMatch) : isPlain(el) && matchDoc(el, c.$elemMatch); return matchValue([el], c); }
      return matchValue(resolve(el, k.slice(f.length + 1).split('.')), c);
    }));
  }
  function projectFind(doc, proj, query) {
    if (!proj || !Object.keys(proj).length) return clone(doc);
    const isIncl = v => v === true || (typeof v === 'number' && v !== 0);
    const isExcl = v => v === false || v === 0;
    const entries = Object.entries(proj).filter(([k]) => k !== '_id');
    const idOut = !('_id' in proj) || !isExcl(proj._id);
    let incl = entries.some(([k, v]) => isIncl(v) || typeof v === 'string' || k.endsWith('.$') || (isPlain(v) && !('$slice' in v && !isExprSlice(v.$slice))));
    const excl = entries.some(([, v]) => isExcl(v));
    if (!incl && !excl && '_id' in proj && isIncl(proj._id)) incl = true;
    if (incl && excl) err('Projection cannot mix inclusion (1) and exclusion (0) – the only exception is _id.');
    let out;
    if (incl) {
      out = {};
      if (idOut && '_id' in doc) out._id = doc._id;
      if ('_id' in proj && !isIncl(proj._id) && !isExcl(proj._id)) out._id = evalExpr(doc, proj._id);
      for (const [k, v] of entries) {
        if (k.endsWith('.$')) { const f = k.slice(0, -2); const i = positionalIndex(doc, f, query); if (i >= 0) out[f] = [clone(getRaw(doc, f)[i])]; }
        else if (isIncl(v)) includePath(out, doc, k.split('.'));
        else if (isPlain(v) && '$elemMatch' in v) { const arr = getRaw(doc, k); if (Array.isArray(arr)) { const m = arr.find(e => isOpObj(v.$elemMatch) ? matchValue([e], v.$elemMatch) : isPlain(e) && matchDoc(e, v.$elemMatch)); if (m !== undefined) out[k] = [clone(m)]; } }
        else if (isPlain(v) && '$slice' in v && !isExprSlice(v.$slice)) { const a = getRaw(doc, k); if (a !== undefined) setRaw(out, k, clone(sliceArr(a, v.$slice))); }
        else { const r = evalExpr(doc, v); if (r !== undefined) setRaw(out, k, r); }
      }
    } else {
      out = clone(doc);
      if (!idOut) delete out._id;
      for (const [k, v] of entries) {
        if (isExcl(v)) unsetRaw(out, k);
        else if (isPlain(v) && '$slice' in v) { const a = getRaw(out, k); if (a !== undefined) setRaw(out, k, sliceArr(a, v.$slice)); }
      }
    }
    return out;
  }
  function projectAgg(doc, spec) {
    const isIncl = v => v === true || v === 1;
    const isExcl = v => v === false || v === 0;
    const entries = Object.entries(spec).filter(([k]) => k !== '_id');
    const exclMode = entries.length > 0 && entries.every(([, v]) => isExcl(v));
    if (exclMode || (!entries.length && isExcl(spec._id))) { const o = clone(doc); for (const [k] of entries) unsetRaw(o, k); if ('_id' in spec && isExcl(spec._id)) delete o._id; return o; }
    if (entries.some(([, v]) => isExcl(v))) err('$project: cannot mix exclusion (0) with inclusion/computed fields (except _id).');
    const out = {};
    if (!('_id' in spec)) { if ('_id' in doc) out._id = doc._id; }
    else if (isIncl(spec._id)) out._id = doc._id;
    else if (!isExcl(spec._id)) out._id = evalExpr(doc, spec._id);
    for (const [k, v] of entries) {
      if (isIncl(v)) includePath(out, doc, k.split('.'));
      else { const r = evalExpr(doc, v); if (r !== undefined) setRaw(out, k, r); }
    }
    return out;
  }

  /* ---------- sorting ---------- */
  function rank(v) { if (v === undefined || v === null) return 1; if (typeof v === 'number') return 2; if (typeof v === 'string') return 3; if (isPlain(v)) return 4; if (Array.isArray(v)) return 5; if (v instanceof ObjectId) return 7; if (typeof v === 'boolean') return 8; if (v instanceof Date) return 9; return 10; }
  function cmpAny(a, b) {
    if (Array.isArray(a)) a = a.length ? a[0] : undefined; if (Array.isArray(b)) b = b.length ? b[0] : undefined;
    const ra = rank(a), rb = rank(b); if (ra !== rb) return ra - rb;
    const r = cmp(a, b); if (r !== null) return r;
    const ca = canon(a), cb = canon(b); return ca < cb ? -1 : ca > cb ? 1 : 0;
  }
  const sortFn = spec => (x, y) => { for (const [k, d] of Object.entries(spec)) { const r = cmpAny(getField(x, k), getField(y, k)); if (r) return r * (d < 0 ? -1 : 1); } return 0; };

  /* ---------- cursor & collection ---------- */
  class Cursor {
    constructor(rows) { this.rows = rows; this._sort = null; this._skip = 0; this._limit = 0; }
    sort(s) { if (!isPlain(s)) err('sort() needs an object like {field: 1}'); this._sort = s; return this; }
    skip(n) { this._skip = n; return this; }
    limit(n) { this._limit = n; return this; }
    pretty() { return this; }
    count() { return this.rows.length; }
    toArray() { let r = [...this.rows]; if (this._sort) { const f = sortFn(this._sort); r.sort((a, b) => f(a.orig, b.orig)); } r = r.slice(this._skip); if (this._limit) r = r.slice(0, this._limit); return r.map(x => x.out); }
    forEach(fn) { this.toArray().forEach(fn); }
    map(fn) { return this.toArray().map(fn); }
  }
  function applyUpdate(doc, upd) {
    if (!isOpObj(upd)) err('Update document must contain update operators like $set (use replaceOne to replace a whole document).');
    for (const [op, spec] of Object.entries(upd)) {
      for (const [path, val] of Object.entries(spec)) {
        const cur = getRaw(doc, path);
        switch (op) {
          case '$set': setRaw(doc, path, clone(val)); break;
          case '$unset': unsetRaw(doc, path); break;
          case '$rename': if (cur !== undefined) { unsetRaw(doc, path); setRaw(doc, val, cur); } break;
          case '$inc': if (cur !== undefined && typeof cur !== 'number') err('$inc on non-numeric field ' + path); setRaw(doc, path, (cur || 0) + val); break;
          case '$mul': if (cur !== undefined && typeof cur !== 'number') err('$mul on non-numeric field ' + path); setRaw(doc, path, (cur || 0) * val); break;
          case '$min': if (cur === undefined || cmpAny(val, cur) < 0) setRaw(doc, path, val); break;
          case '$max': if (cur === undefined || cmpAny(val, cur) > 0) setRaw(doc, path, val); break;
          case '$push': case '$addToSet': {
            if (cur !== undefined && !Array.isArray(cur)) err(op + ' on non-array field ' + path);
            const arr = cur || []; const items = isPlain(val) && '$each' in val ? val.$each : [val];
            for (const it of items) if (op === '$push' || !arr.some(x => eq(x, it))) arr.push(clone(it));
            setRaw(doc, path, arr); break;
          }
          case '$pop': if (Array.isArray(cur)) { if (val === 1) cur.pop(); else if (val === -1) cur.shift(); else err('$pop takes 1 (last) or -1 (first)'); } break;
          case '$pull': if (Array.isArray(cur)) setRaw(doc, path, cur.filter(e => !(val instanceof RegExp || isOpObj(val) ? matchValue([e], val) : isPlain(val) && isPlain(e) ? matchDoc(e, val) : eq(e, val)))); break;
          case '$pullAll': if (Array.isArray(cur)) setRaw(doc, path, cur.filter(e => !val.some(v => eq(v, e)))); break;
          default: err('Update operator ' + op + ' not supported.');
        }
      }
    }
  }
  function upsertBase(q) { const d = {}; for (const [k, v] of Object.entries(q || {})) if (k[0] !== '$' && !isOpObj(v) && !(v instanceof RegExp)) setRaw(d, k, clone(v)); return d; }

  class Collection {
    constructor(db, name) { this.db = db; this.name = name; this.docs = []; }
    _withId(d) { d = clone(d); if (!('_id' in d)) d = Object.assign({ _id: new ObjectId() }, d); return d; }
    insertOne(d) { if (!isPlain(d)) err('insertOne needs a document'); const x = this._withId(d); this.docs.push(x); return { acknowledged: true, insertedId: x._id }; }
    insertMany(ds) { if (!Array.isArray(ds)) err('insertMany needs an array'); const ids = {}; ds.forEach((d, i) => { const x = this._withId(d); this.docs.push(x); ids[i] = x._id; }); return { acknowledged: true, insertedIds: ids }; }
    find(q, p) { q = q || {}; return new Cursor(this.docs.filter(d => matchDoc(d, q)).map(d => ({ orig: d, out: projectFind(d, p, q) }))); }
    findOne(q, p) { const r = this.find(q, p).limit(1).toArray(); return r.length ? r[0] : null; }
    countDocuments(q) { return this.docs.filter(d => matchDoc(d, q || {})).length; }
    distinct(f, q) { const out = []; for (const d of this.docs.filter(d => matchDoc(d, q || {}))) for (const v of expand(resolve(d, f.split('.')))) if (!Array.isArray(v) && !out.some(x => eq(x, v))) out.push(v); return out; }
    _upd(q, u, opt, many) {
      opt = opt || {}; let matched = 0, modified = 0;
      for (const d of this.docs) { if (!matchDoc(d, q || {})) continue; matched++; const before = canon(d); applyUpdate(d, u); if (canon(d) !== before) modified++; if (!many) break; }
      const r = { acknowledged: true, matchedCount: matched, modifiedCount: modified, upsertedId: null };
      if (!matched && opt.upsert) { const d = this._withId(upsertBase(q)); applyUpdate(d, u); this.docs.push(d); r.upsertedId = d._id; }
      return r;
    }
    updateOne(q, u, o) { return this._upd(q, u, o, false); }
    updateMany(q, u, o) { return this._upd(q, u, o, true); }
    replaceOne(q, rep, opt) {
      if (isOpObj(rep)) err('replaceOne takes a plain document, not update operators');
      const i = this.docs.findIndex(d => matchDoc(d, q || {}));
      if (i < 0) { if (opt && opt.upsert) { const d = this._withId(rep); this.docs.push(d); return { acknowledged: true, matchedCount: 0, modifiedCount: 0, upsertedId: d._id }; } return { acknowledged: true, matchedCount: 0, modifiedCount: 0 }; }
      const id = this.docs[i]._id; this.docs[i] = Object.assign({ _id: id }, clone(rep)); return { acknowledged: true, matchedCount: 1, modifiedCount: 1 };
    }
    deleteOne(q) { const i = this.docs.findIndex(d => matchDoc(d, q || {})); if (i >= 0) this.docs.splice(i, 1); return { acknowledged: true, deletedCount: i >= 0 ? 1 : 0 }; }
    deleteMany(q) { const n = this.docs.length; this.docs = this.docs.filter(d => !matchDoc(d, q || {})); return { acknowledged: true, deletedCount: n - this.docs.length }; }
    drop() { this.docs = []; return true; }
    aggregate(pipeline) {
      if (!Array.isArray(pipeline)) err('aggregate() needs an array of stages: aggregate([ {...}, {...} ])');
      let docs = this.docs.map(clone);
      for (const st of pipeline) {
        const ks = Object.keys(st); if (ks.length !== 1) err('Each stage must have exactly one $stage key');
        const k = ks[0], a = st[k];
        switch (k) {
          case '$match': docs = docs.filter(d => matchDoc(d, a)); break;
          case '$project': docs = docs.map(d => projectAgg(d, a)); break;
          case '$addFields': case '$set': docs = docs.map(d => { const o = clone(d); for (const [f, e] of Object.entries(a)) setRaw(o, f, evalExpr(d, e)); return o; }); break;
          case '$unset': docs = docs.map(d => { const o = clone(d); (Array.isArray(a) ? a : [a]).forEach(f => unsetRaw(o, f)); return o; }); break;
          case '$unwind': {
            const path = (typeof a === 'string' ? a : a.path); const keep = isPlain(a) && a.preserveNullAndEmptyArrays;
            if (typeof path !== 'string' || path[0] !== '$') err('$unwind path must start with $, e.g. "$feedings"');
            const f = path.slice(1); const out = [];
            for (const d of docs) { const v = getRaw(d, f); if (Array.isArray(v) && v.length) v.forEach(x => { const o = clone(d); setRaw(o, f, clone(x)); out.push(o); }); else if (Array.isArray(v) || v === undefined || v === null) { if (keep) { const o = clone(d); if (Array.isArray(v)) unsetRaw(o, f); out.push(o); } } else out.push(d); }
            docs = out; break;
          }
          case '$lookup': {
            const other = this.db.getCollection(a.from).docs;
            docs = docs.map(d => { const lv = getField(d, a.localField); const lvals = Array.isArray(lv) ? lv : [lv === undefined ? null : lv]; const o = clone(d); setRaw(o, a.as, other.filter(f => lvals.some(x => matchValue(resolve(f, a.foreignField.split('.')), x === undefined ? null : x))).map(clone)); return o; });
            break;
          }
          case '$group': {
            if (!('_id' in a)) err('$group needs an _id (use _id: null for one group)');
            const groups = new Map();
            for (const d of docs) { const key = evalExpr(d, a._id); const ck = canon(key); if (!groups.has(ck)) groups.set(ck, { key, docs: [] }); groups.get(ck).docs.push(d); }
            docs = [...groups.values()].map(g => {
              const o = { _id: g.key === undefined ? null : g.key };
              for (const [f, acc] of Object.entries(a)) {
                if (f === '_id') continue; const [op] = Object.keys(acc); const ex = acc[op];
                const vals = g.docs.map(d => evalExpr(d, ex));
                const nums = vals.filter(v => typeof v === 'number');
                switch (op) {
                  case '$sum': o[f] = nums.reduce((s, x) => s + x, 0); break;
                  case '$avg': o[f] = nums.length ? nums.reduce((s, x) => s + x, 0) / nums.length : null; break;
                  case '$min': o[f] = vals.filter(v => v != null).sort(cmpAny)[0] ?? null; break;
                  case '$max': o[f] = vals.filter(v => v != null).sort(cmpAny).pop() ?? null; break;
                  case '$push': o[f] = vals.filter(v => v !== undefined); break;
                  case '$addToSet': o[f] = vals.filter(v => v !== undefined).filter((v, i, s) => s.findIndex(x => eq(x, v)) === i); break;
                  case '$first': o[f] = vals[0]; break;
                  case '$last': o[f] = vals[vals.length - 1]; break;
                  case '$count': o[f] = g.docs.length; break;
                  default: err('Accumulator ' + op + ' not supported');
                }
              }
              return o;
            });
            break;
          }
          case '$sort': docs.sort(sortFn(a)); break;
          case '$limit': docs = docs.slice(0, a); break;
          case '$skip': docs = docs.slice(a); break;
          case '$count': docs = [{ [a]: docs.length }]; break;
          case '$replaceRoot': case '$replaceWith': docs = docs.map(d => evalExpr(d, k === '$replaceRoot' ? a.newRoot : a)); break;
          default: err('Stage ' + k + ' not supported in this sandbox.');
        }
      }
      return docs;
    }
  }
  class DB {
    constructor() { this._c = {}; return new Proxy(this, { get: (t, p) => (p in t || typeof p === 'symbol') ? t[p] : t.getCollection(p) }); }
    getCollection(n) { if (!this._c[n]) this._c[n] = new Collection(this, n); return this._c[n]; }
    getCollectionNames() { return Object.keys(this._c).filter(k => this._c[k].docs.length); }
    createCollection(n) { this.getCollection(n); return { ok: 1 }; }
  }

  /* ---------- pretty printer ---------- */
  function fmt(v, ind) {
    ind = ind || 0; const padS = '  '.repeat(ind + 1), end = '  '.repeat(ind);
    if (v === undefined) return 'undefined'; if (v === null) return 'null';
    if (v instanceof Date) return 'ISODate("' + v.toISOString() + '")';
    if (v instanceof ObjectId || v instanceof RegExp) return v.toString();
    if (Array.isArray(v)) { if (!v.length) return '[]'; const inner = v.map(x => fmt(x, ind + 1)); const one = '[ ' + inner.join(', ') + ' ]'; if (one.length < 72 && !one.includes('\n')) return one; return '[\n' + inner.map(x => padS + x).join(',\n') + '\n' + end + ']'; }
    if (typeof v === 'object') { const ks = Object.keys(v); if (!ks.length) return '{}'; const inner = ks.map(k => (/^[A-Za-z_$][\w$]*$/.test(k) ? k : "'" + k + "'") + ': ' + fmt(v[k], ind + 1)); const one = '{ ' + inner.join(', ') + ' }'; if (one.length < 72 && !one.includes('\n')) return one; return '{\n' + inner.map(x => padS + x).join(',\n') + '\n' + end + '}'; }
    if (typeof v === 'string') return "'" + v.replace(/'/g, "\\'") + "'";
    return String(v);
  }

  function run(code, db) {
    const src = code.split('\n').filter(l => !/^\s*use\s+\w+\s*;?\s*$/.test(l)).join('\n').trim().replace(/;\s*$/, '');
    if (!src) return { lines: [] };
    function ISODate(s) { return s === undefined ? new Date() : new Date(s); }
    function NumberInt(n) { return +n; } const NumberLong = NumberInt, NumberDecimal = NumberInt;
    function OID(h) { return new ObjectId(h); }
    let fn;
    try { fn = new Function('db', 'ISODate', 'ObjectId', 'NumberInt', 'NumberLong', 'NumberDecimal', '"use strict";\nreturn (' + src + '\n);'); }
    catch (e) { fn = new Function('db', 'ISODate', 'ObjectId', 'NumberInt', 'NumberLong', 'NumberDecimal', '"use strict";\n' + src); }
    let res = fn(db, ISODate, OID, NumberInt, NumberLong, NumberDecimal);
    if (res instanceof Cursor) res = res.toArray();
    if (res instanceof Collection) return { value: 'collection "' + res.name + '" – call .find() on it' };
    if (res && res.getCollection) return { value: 'database' };
    if (Array.isArray(res) && res.every(x => isPlain(x))) return { docs: res };
    return { value: res };
  }

  global.MiniMongo = { DB, ObjectId, run, fmt, matchDoc };
})(window);
