/* mavn standalone runtime: renders the HQ template ({{holes}}, sc-if, sc-for) with a
   small component model (state, setState, lifecycle) and patches the page with morphdom. */
(function () {
  'use strict';
  class DCLogic {
    constructor(props) { this.props = props || {}; this.state = {}; }
    setState(patch) {
      const p = typeof patch === 'function' ? patch(this.state, this.props) : patch;
      if (p) Object.assign(this.state, p);
      if (this.__mount) this.__mount.schedule();
    }
  }
  window.DCLogic = DCLogic;

  const HOLE = /\{\{\s*([\w.]+)\s*\}\}/g;
  const ONE = /^\s*\{\{\s*([\w.]+)\s*\}\}\s*$/;
  const EV = { onClick: 'click', onKeyDown: 'keydown', onMouseEnter: 'mouseenter', onMouseLeave: 'mouseleave', onDragStart: 'dragstart', onDragOver: 'dragover', onDragLeave: 'dragleave', onDrop: 'drop', onDragEnd: 'dragend' };

  function look(scope, path) {
    if (path === 'true') return true; if (path === 'false') return false;
    const parts = path.split('.'); let v = scope[parts[0]];
    for (let i = 1; i < parts.length; i++) { if (v == null) return undefined; v = v[parts[i]]; }
    return v;
  }
  const str = v => (v == null || v === false) ? '' : String(v);

  function bind(el, type, fn) {
    el.__h = el.__h || {}; el.__h[type] = fn;
    el.__b = el.__b || {};
    if (!el.__b[type]) { el.__b[type] = true; el.addEventListener(type, e => { const f = el.__h && el.__h[type]; if (typeof f === 'function') f(e); }); }
  }

  function render(node, scope, refs, out) {
    if (node.nodeType === 3) { out.push(document.createTextNode(node.nodeValue.replace(HOLE, (_, p) => str(look(scope, p))))); return; }
    if (node.nodeType !== 1) return;
    const tag = node.localName;
    if (tag === 'template' && node.hasAttribute('data-if')) { const m = (node.getAttribute('value') || '').match(ONE); if (m && look(scope, m[1])) kids(node, scope, refs, out); return; }
    if (tag === 'template' && node.hasAttribute('data-for')) {
      const m = (node.getAttribute('list') || '').match(ONE); const as = node.getAttribute('as') || 'item';
      const list = m ? look(scope, m[1]) : null;
      if (Array.isArray(list)) list.forEach((it, i) => { const sc = Object.create(scope); sc[as] = it; sc[as + 'Index'] = i; kids(node, sc, refs, out); });
      return;
    }
    const el = node.namespaceURI === 'http://www.w3.org/2000/svg' ? document.createElementNS(node.namespaceURI, tag) : document.createElement(tag);
    let val, refFn = null;
    for (const a of Array.from(node.attributes)) {
      const n = a.name, v = a.value; if (n.indexOf('hint-') === 0) continue;
      const one = v.match(ONE);
      const evn = Object.keys(EV).find(k => k.toLowerCase() === n.toLowerCase());
      if (evn) { if (one) el.__pending = (el.__pending || []).concat([[EV[evn], look(scope, one[1])]]); continue; }
      if (n === 'onchange') { if (one) { const t = (tag === 'select') ? 'change' : 'input'; el.__pending = (el.__pending || []).concat([[t, look(scope, one[1])]]); } continue; }
      if (n === 'ref') { if (one) refFn = look(scope, one[1]); continue; }
      if (n === 'value' && (tag === 'input' || tag === 'textarea' || tag === 'select')) { val = one ? str(look(scope, one[1])) : v; el.setAttribute('value', val); continue; }
      if (one) { const r = look(scope, one[1]); if (r == null || r === false) continue; el.setAttribute(n, r === true ? '' : String(r)); }
      else el.setAttribute(n, v.replace(HOLE, (_, p) => str(look(scope, p))));
    }
    const ch = []; kids(node, scope, refs, ch); ch.forEach(c => el.appendChild(c));
    if (val !== undefined) { el.__val = val; el.value = val; }
    if (el.__pending) { el.__pending.forEach(([t, f]) => bind(el, t, f)); delete el.__pending; }
    if (refFn) { el.__ref = refFn; if (!node.childNodes.length) { el.__keep = true; el.setAttribute('data-k', 'r' + refs.length); } refs.push(el); }
    out.push(el);
  }
  function kids(node, scope, refs, out) { const src = (node.localName === 'template' && node.content) ? node.content : node; Array.from(src.childNodes).forEach(c => render(c, scope, refs, out)); }

  function mount(Comp, root, tpl, props) {
    const c = new Comp(props);
    let queued = false, mounted = false; const lastRef = new Map();
    const draw = () => {
      queued = false;
      const refs = []; const out = []; const scope = c.renderVals() || {};
      kids(tpl, scope, refs, out);
      const next = document.createElement(root.localName); for (const a of Array.from(root.attributes)) next.setAttribute(a.name, a.value);
      out.forEach(n => next.appendChild(n));
      const map = new Map();
      window.morphdom(root, next, {
        getNodeKey: n => (n.getAttribute && n.getAttribute('data-k')) || n.id,
        onBeforeElUpdated: (from, to) => {
          map.set(to, from);
          if (to.__h) { Object.keys(to.__h).forEach(t => bind(from, t, to.__h[t])); }
          if (to.__ref) from.__ref = to.__ref;
          if (to.__keep) { for (const a of Array.from(to.attributes)) if (from.getAttribute(a.name) !== a.value) from.setAttribute(a.name, a.value); for (const a of Array.from(from.attributes)) if (!to.hasAttribute(a.name)) from.removeAttribute(a.name); return false; }
          return true;
        }
      });
      const fix = to => map.get(to) || to;
      // controlled inputs: put the state value back after patching
      const vals = []; (function walk(n) { if (n.__val !== undefined) vals.push(n); Array.from(n.childNodes || []).forEach(walk); })({ childNodes: out });
      vals.forEach(to => { const el = fix(to); if (el.value !== to.__val) el.value = to.__val; });
      const seen = new Set();
      refs.forEach(to => { const el = fix(to); const fn = to.__ref; seen.add(fn); if (typeof fn === 'function') { fn(el); lastRef.set(fn, el); } });
      lastRef.forEach((el, fn) => { if (!seen.has(fn)) { fn(null); lastRef.delete(fn); } });
      if (!mounted) { mounted = true; if (c.componentDidMount) c.componentDidMount(); }
      else if (c.componentDidUpdate) c.componentDidUpdate(props, null);
    };
    c.__mount = { schedule: () => { if (!queued) { queued = true; Promise.resolve().then(draw); } } };
    draw();
    return c;
  }
  window.mavnMount = mount;
})();
