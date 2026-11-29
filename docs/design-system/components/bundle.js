/* Ramo — motor visual mínimo (sem dependências). window.Ramo = { Repo, graph, areas, terminal, laneColor } */
(function () {
  var NS = 'http://www.w3.org/2000/svg';
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function svg(tag, attrs, parent) {
    var e = document.createElementNS(NS, tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  function el(tag, cls, parent, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    if (parent) parent.appendChild(e);
    return e;
  }
  function laneColor(name) {
    if (name === 'main' || name === 'master') return 'var(--lane-main)';
    if (name === 'develop') return 'var(--lane-develop)';
    if (/^feature/.test(name)) return 'var(--lane-feature)';
    if (/^release/.test(name)) return 'var(--lane-release)';
    if (/^hotfix/.test(name)) return 'var(--lane-hotfix)';
    var c = ['var(--lane-feature)', 'var(--lane-release)', 'var(--lane-develop)'], h = 0;
    for (var i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) | 0;
    return c[Math.abs(h) % c.length];
  }

  /* ---------- Modelo de repositório ---------- */
  function Repo() { this.commits = []; this.byId = {}; this.branches = {}; this.lanes = {}; this.laneCount = 0; this.head = 'main'; this.lanes.main = this.laneCount++; }
  Repo.prototype._hash = function () {
    var n = this.commits.length + 1, h = ((n * 2654435761) ^ (n << 13)) >>> 0;
    return ('0000000' + h.toString(16)).slice(-7);
  };
  Repo.prototype._add = function (msg, parents, branch) {
    var c = { id: this._hash(), msg: msg, parents: parents, lane: this.lanes[branch], branch: branch, i: this.commits.length };
    this.commits.push(c); this.byId[c.id] = c; this.branches[branch] = c.id;
    return c;
  };
  Repo.prototype.isAncestor = function (a, b) { // a é ancestral de b?
    var stack = [b], seen = {};
    while (stack.length) { var x = stack.pop(); if (x === a) return true; if (seen[x] || !x) continue; seen[x] = 1; var c = this.byId[x]; if (c) stack.push.apply(stack, c.parents); }
    return false;
  };
  Repo.prototype.commit = function (msg) {
    var p = this.branches[this.head];
    return this._add(msg || 'alteração', p ? [p] : [], this.head);
  };
  Repo.prototype.branch = function (name) {
    if (this.branches[name]) throw new Error("fatal: a branch '" + name + "' já existe.");
    if (!this.branches[this.head]) throw new Error('fatal: faça o primeiro commit antes de criar branches.');
    this.branches[name] = this.branches[this.head];
    if (this.lanes[name] == null) this.lanes[name] = this.laneCount++;
  };
  Repo.prototype.checkout = function (name) {
    if (!this.branches[name]) throw new Error("error: a branch '" + name + "' não existe. Crie com git branch " + name + '.');
    this.head = name;
  };
  Repo.prototype.merge = function (name) {
    var cur = this.branches[this.head], tip = this.branches[name];
    if (!tip) throw new Error("merge: '" + name + "' não é uma branch conhecida.");
    if (name === this.head) throw new Error('merge: você já está em ' + name + '.');
    if (this.isAncestor(tip, cur)) return { type: 'uptodate' };
    if (this.isAncestor(cur, tip)) { this.branches[this.head] = tip; return { type: 'ff' }; }
    return { type: 'merge', commit: this._add("Merge branch '" + name + "'", [cur, tip], this.head) };
  };

  /* ---------- Interpretação de comandos ---------- */
  function parse(line) {
    var m = line.trim().match(/"[^"]*"|'[^']*'|\S+/g) || [];
    return m.map(function (t) { return t.replace(/^["']|["']$/g, ''); });
  }
  function run(repo, line) {
    var a = parse(line);
    if (a[0] !== 'git') return { ok: false, out: ['comando não reconhecido: ' + (a[0] || '')], hint: 'Todo comando do Git começa com "git". Ex.: git status' };
    var cmd = a[1], arg = a[2];
    try {
      switch (cmd) {
        case 'commit': {
          var mi = a.indexOf('-m'), msg = mi > -1 ? a[mi + 1] : 'alteração';
          var c = repo.commit(msg);
          return { ok: true, out: ['[' + repo.head + ' ' + c.id + '] ' + msg], explain: 'Um novo commit entrou na ponta de ' + repo.head + '. A branch avançou junto: ela sempre aponta para o commit mais recente.' };
        }
        case 'branch': {
          if (!arg) return { ok: true, out: Object.keys(repo.branches).map(function (b) { return (b === repo.head ? '* ' : '  ') + b; }), explain: 'git branch sem nome lista as branches. O * marca onde você está (HEAD).' };
          repo.branch(arg);
          return { ok: true, out: [], explain: 'A branch ' + arg + ' nasceu apontando para o commit atual. Nada foi copiado: uma branch é só um ponteiro. Você continua em ' + repo.head + '.' };
        }
        case 'switch':
        case 'checkout': {
          var create = a[2] === '-b' || a[2] === '-c', name = create ? a[3] : arg;
          if (!name) return { ok: false, out: ['informe o nome da branch.'], hint: 'git ' + cmd + ' <nome-da-branch>' };
          if (create) repo.branch(name);
          repo.checkout(name);
          return { ok: true, out: [(create ? "Switched to a new branch '" : "Switched to branch '") + name + "'"], explain: (create ? 'Criou ' + name + ' e mudou para ela. ' : '') + 'O HEAD agora aponta para ' + name + ': o próximo commit vai entrar nessa faixa.' };
        }
        case 'merge': {
          if (!arg) return { ok: false, out: ['informe qual branch integrar.'], hint: 'Você está em ' + repo.head + '. Ex.: git merge feature/login' };
          var r = repo.merge(arg);
          if (r.type === 'uptodate') return { ok: true, out: ['Already up to date.'], explain: 'Nada a integrar: tudo de ' + arg + ' já está em ' + repo.head + '.' };
          if (r.type === 'ff') return { ok: true, out: ['Fast-forward'], explain: repo.head + ' estava atrás de ' + arg + ' e não tinha commits próprios. O ponteiro só deslizou para frente (fast-forward).' };
          return { ok: true, out: ["Merge made by the 'ort' strategy."], explain: 'Um commit de merge com dois pais juntou as duas histórias. ' + arg + ' continua existindo.' };
        }
        case 'log': {
          var out = [], id = repo.branches[repo.head];
          while (id) { var cc = repo.byId[id]; out.push(cc.id + ' ' + cc.msg); id = cc.parents[0]; }
          return { ok: true, out: out, explain: 'O histórico é lido de trás para frente, seguindo o primeiro pai de cada commit.' };
        }
        case 'status':
          return { ok: true, out: ['On branch ' + repo.head, 'nothing to commit, working tree clean'], explain: 'git status não muda nada: só mostra onde você está e o que mudou.' };
        default:
          return { ok: false, out: ["git: '" + (cmd || '') + "' não está neste exercício."], hint: 'Tente commit, branch, switch, merge ou log.' };
      }
    } catch (e) {
      return { ok: false, out: [e.message], hint: 'Leia a mensagem: o Git quase sempre diz o que fazer.' };
    }
  }

  /* ---------- Grafo de commits animado ---------- */
  function graph(host, opts) {
    opts = opts || {};
    var STEP = opts.step || 64, LANE = opts.lane || 56, PADX = 36, PADT = opts.padTop || 64, PADB = 28, R = 8;
    var repo = opts.repo || new Repo();
    var wrap = el('div', 'rm-graph', host);
    var root = svg('svg', { role: 'img', 'aria-label': 'Grafo de commits' }, wrap);
    var gRails = svg('g', {}, root), gEdges = svg('g', {}, root), gNodes = svg('g', {}, root), gRefs = svg('g', {}, root);
    var ring = svg('circle', { r: R + 6, class: 'rm-headring' }, gNodes);
    var drawn = {}, refs = {}, rails = {}, first = true;

    function pos(c) { return { x: PADX + c.i * STEP, y: PADT + c.lane * LANE }; }
    function render() {
      var n = repo.commits.length, lanes = repo.laneCount;
      var w = Math.max(PADX * 2 + Math.max(n - 1, 0) * STEP + 80, opts.minWidth || 0), h = PADT + (lanes - 1) * LANE + PADB;
      root.setAttribute('width', w); root.setAttribute('height', h); root.setAttribute('viewBox', '0 0 ' + w + ' ' + h);
      Object.keys(repo.lanes).forEach(function (b) {
        var ln = repo.lanes[b], y = PADT + ln * LANE;
        if (!rails[ln]) rails[ln] = svg('line', { class: 'rm-lanerail' }, gRails);
        rails[ln].setAttribute('x1', 0); rails[ln].setAttribute('x2', w); rails[ln].setAttribute('y1', y); rails[ln].setAttribute('y2', y);
      });
      repo.commits.forEach(function (c) {
        if (drawn[c.id]) return;
        var p = pos(c), anim = !first && !reduce;
        c.parents.forEach(function (pid, k) {
          var pc = repo.byId[pid], q = pos(pc), d;
          if (q.y === p.y) d = 'M' + q.x + ' ' + q.y + 'H' + p.x;
          else d = 'M' + q.x + ' ' + q.y + 'C' + (q.x + STEP * .7) + ' ' + q.y + ' ' + (p.x - STEP * .7) + ' ' + p.y + ' ' + p.x + ' ' + p.y;
          var color = laneColor(k === 0 && q.y !== p.y ? c.branch : (k === 1 ? pc.branch : c.branch));
          var path = svg('path', { d: d, class: 'rm-edge' + (anim ? ' rm-enter-edge' : ''), pathLength: 1, stroke: color }, gEdges);
          if (!anim) path.removeAttribute('pathLength');
        });
        var node = svg('circle', { cx: p.x, cy: p.y, r: c.parents.length > 1 ? R + 1 : R, class: 'rm-node' + (c.parents.length > 1 ? ' rm-node--merge' : '') + (anim ? ' rm-enter-node' : ''), fill: laneColor(c.branch) }, gNodes);
        svg('title', {}, node).textContent = c.id + ' — ' + c.msg;
        drawn[c.id] = node;
      });
      // refs: agrupa por commit e empilha para cima
      var at = {};
      Object.keys(repo.branches).forEach(function (b) { var id = repo.branches[b]; (at[id] = at[id] || []).push(b); });
      Object.keys(at).forEach(function (id) {
        var list = at[id].sort(function (a, b) { return (a === repo.head ? -1 : 0) - (b === repo.head ? -1 : 0) || repo.lanes[a] - repo.lanes[b]; });
        var p = pos(repo.byId[id]);
        list.forEach(function (b, k) {
          var isHead = b === repo.head, label = b, wtxt = label.length * 6.9 + (isHead ? 62 : 18), color = laneColor(b);
          var r = refs[b];
          if (!r) {
            r = refs[b] = { g: svg('g', { class: 'rm-ref' }, gRefs) };
            r.rect = svg('rect', { height: 20, rx: 10, y: -10 }, r.g);
            r.text = svg('text', { y: 0.5 }, r.g);
            r.head = svg('text', { y: 0.5, class: 'rm-ref-head' }, r.g);
            if (!first && !reduce) { r.g.style.transition = 'none'; r.g.style.opacity = 0; }
          }
          r.rect.setAttribute('width', wtxt); r.rect.setAttribute('x', -wtxt / 2);
          r.rect.setAttribute('fill', isHead ? color : 'var(--surface)'); r.rect.setAttribute('stroke', color);
          r.text.textContent = label; r.text.setAttribute('fill', isHead ? 'var(--surface)' : color);
          r.text.setAttribute('x', -wtxt / 2 + 9);
          r.head.textContent = isHead ? '◂ HEAD' : ''; r.head.setAttribute('fill', 'var(--surface)'); r.head.setAttribute('x', -wtxt / 2 + 9 + label.length * 6.9 + 5);
          r.head.style.fontSize = '9px';
          var tx = p.x, ty = p.y - 26 - k * 24;
          r.g.style.transform = 'translate(' + tx + 'px,' + ty + 'px)';
          if (r.g.style.opacity === '0') { var gg = r.g; requestAnimationFrame(function () { gg.style.transition = ''; gg.style.opacity = 1; }); }
        });
      });
      var hid = repo.branches[repo.head];
      if (hid) { var hp = pos(repo.byId[hid]); ring.style.transform = 'translate(' + hp.x + 'px,' + hp.y + 'px)'; ring.style.opacity = 1; ring.setAttribute('stroke', laneColor(repo.head)); }
      else ring.style.opacity = 0;
      if (!first) wrap.scrollTo({ left: wrap.scrollWidth, behavior: reduce ? 'auto' : 'smooth' });
      first = false;
    }
    (opts.seed || []).forEach(function (l) { run(repo, l); });
    render();
    return {
      repo: repo, el: wrap,
      run: function (line) { var r = run(repo, line); render(); return r; },
      render: render
    };
  }

  /* ---------- FLIP: faz um elemento "voar" de onde estava ---------- */
  function flyFrom(node, rect) {
    if (!rect || reduce) return;
    var to = node.getBoundingClientRect();
    var dx = rect.left - to.left, dy = rect.top - to.top;
    node.animate([{ transform: 'translate(' + dx + 'px,' + dy + 'px)', boxShadow: 'var(--shadow-raised)' }, { transform: 'none' }], { duration: 520, easing: 'cubic-bezier(.2,.8,.2,1)' });
  }

  /* ---------- As quatro áreas do Git ---------- */
  function areas(host, opts) {
    opts = opts || {};
    var files = (opts.files || ['index.html', 'style.css', 'app.js']).map(function (n) { return { name: n, st: 'U', staged: false }; });
    var commits = [], pushed = 0, n = 0;
    var grid = el('div', 'rm-areas', host);
    var cols = {};
    [['work', 'Diretório de trabalho', 'seus arquivos'], ['stage', 'Staging area', 'próximo commit'], ['repo', 'Repositório local', '.git'], ['remote', 'Remoto', 'origin']].forEach(function (d) {
      var c = el('section', 'rm-area rm-area--' + d[0], grid);
      var h = el('header', '', c); el('span', 'rm-label', h, d[1]); el('small', '', h, d[2]);
      cols[d[0]] = el('div', '', c); cols[d[0]].style.cssText = 'display:flex;flex-direction:column;gap:6px;flex:1';
    });
    function hash() { n++; var h = ((n * 2246822519) >>> 0).toString(16); return ('0000000' + h).slice(-7); }
    function chip(f, where) {
      var st = where === 'stage' ? 'A' : f.st;
      var c = el('div', 'rm-chip ' + (st ? 'rm-chip--' + st : 'rm-chip--clean'));
      el('i', '', c, st || '✓'); c.appendChild(document.createTextNode(f.name));
      c.dataset.k = where + ':' + f.name; return c;
    }
    function card(cm, where) {
      var c = el('div', 'rm-commit'); c.dataset.k = where + ':' + cm.id;
      el('b', '', c, cm.id); el('span', '', c, cm.msg); el('small', '', c, cm.files.length + (cm.files.length === 1 ? ' arquivo' : ' arquivos'));
      return c;
    }
    function empty(col, t) { el('p', 'rm-area-empty', col, t); }
    function render(fly) {
      fly = fly || {};
      Object.keys(cols).forEach(function (k) { cols[k].innerHTML = ''; });
      files.forEach(function (f) { cols.work.appendChild(chip(f, 'work')); });
      var st = files.filter(function (f) { return f.staged; });
      st.forEach(function (f) { cols.stage.appendChild(chip(f, 'stage')); });
      if (!st.length) empty(cols.stage, 'vazia\nuse git add');
      commits.slice().reverse().forEach(function (cm) { cols.repo.appendChild(card(cm, 'repo')); });
      if (!commits.length) empty(cols.repo, 'nenhum commit ainda');
      commits.slice(0, pushed).reverse().forEach(function (cm) { cols.remote.appendChild(card(cm, 'remote')); });
      if (!pushed) empty(cols.remote, 'nada enviado');
      Object.keys(fly).forEach(function (k) { var t = grid.querySelector('[data-k="' + k + '"]'); if (t) flyFrom(t, fly[k]); });
    }
    function rectOf(k) { var t = grid.querySelector('[data-k="' + k + '"]'); return t && t.getBoundingClientRect(); }
    var api = {
      add: function (name) {
        var fly = {}, hit = 0;
        files.forEach(function (f) { if ((name === '.' || f.name === name) && f.st && !f.staged) { fly['stage:' + f.name] = rectOf('work:' + f.name); f.staged = true; hit++; } });
        render(fly);
        return hit ? { ok: true, explain: hit + (hit === 1 ? ' arquivo foi' : ' arquivos foram') + ' para a staging area. Eles ainda não estão no histórico: estão separados para o próximo commit.' } : { ok: false, hint: 'Nada para adicionar. Modifique um arquivo primeiro.' };
      },
      commit: function (msg) {
        var st = files.filter(function (f) { return f.staged; });
        if (!st.length) return { ok: false, hint: 'A staging area está vazia. Use git add antes de git commit.' };
        var from = rectOf('stage:' + st[0].name);
        var cm = { id: hash(), msg: msg || 'alteração', files: st.map(function (f) { return f.name; }) };
        commits.push(cm); st.forEach(function (f) { f.staged = false; f.st = ''; });
        var fly = {}; fly['repo:' + cm.id] = from; render(fly);
        return { ok: true, explain: 'O commit ' + cm.id + ' guardou uma foto dos arquivos preparados. A staging area esvaziou e o diretório ficou limpo.' };
      },
      push: function () {
        if (pushed === commits.length) return { ok: false, hint: commits.length ? 'O remoto já está em dia.' : 'Não há commits para enviar.' };
        var fly = {}; for (var i = pushed; i < commits.length; i++) fly['remote:' + commits[i].id] = rectOf('repo:' + commits[i].id);
        var k = commits.length - pushed; pushed = commits.length; render(fly);
        return { ok: true, explain: k + (k === 1 ? ' commit foi enviado' : ' commits foram enviados') + ' para origin. Agora outras pessoas podem baixá-los com git pull.' };
      },
      edit: function (name) {
        var f = files.filter(function (x) { return x.name === name; })[0];
        if (!f) { f = { name: name, st: 'U', staged: false }; files.push(f); } else if (!f.st) f.st = 'M';
        render(); return { ok: true, explain: name + ' foi alterado no diretório de trabalho. O Git percebe a mudança, mas ainda não a guarda.' };
      },
      state: function () { return { files: files, commits: commits, pushed: pushed }; }
    };
    render();
    return api;
  }

  /* ---------- Terminal simulado ---------- */
  function terminal(host, opts) {
    opts = opts || {};
    var box = el('div', 'rm-term', host);
    var bar = el('div', 'rm-term-bar', box); el('span', '', bar); el('span', '', bar); el('span', '', bar); el('em', '', bar, opts.title || '~/meu-projeto (' + 'main' + ')');
    var body = el('div', 'rm-term-body', box);
    var inRow = el('label', 'rm-term-input', box);
    var input = el('input', '', inRow); input.type = 'text'; input.id = opts.id || 'rm-term-input'; input.autocomplete = 'off'; input.spellcheck = false;
    input.placeholder = opts.placeholder || 'digite um comando e pressione Enter';
    input.setAttribute('aria-label', 'Comando');
    var hist = [], hi = 0;
    function line(t, kind) { el('div', 'rm-term-line rm-term-line--' + kind, body, t); body.scrollTop = body.scrollHeight; }
    function exec(cmd) {
      line(cmd, 'cmd');
      if (cmd === 'clear') { body.innerHTML = ''; return; }
      var r = opts.onCommand ? opts.onCommand(cmd) : { ok: false, out: ['sem interpretador'] };
      (r.out || []).forEach(function (o) { line(o, r.ok ? 'out' : 'error'); });
      if (r.hint) line(r.hint, 'hint');
      if (opts.onResult) opts.onResult(cmd, r);
    }
    (opts.lines || []).forEach(function (l) { line(l[1], l[0]); });
    input.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && input.value.trim()) { var v = input.value.trim(); hist.push(v); hi = hist.length; input.value = ''; exec(v); }
      else if (e.key === 'ArrowUp' && hi > 0) { hi--; input.value = hist[hi]; e.preventDefault(); }
      else if (e.key === 'ArrowDown') { hi = Math.min(hist.length, hi + 1); input.value = hist[hi] || ''; e.preventDefault(); }
    });
    return { exec: exec, line: line, input: input, setTitle: function (t) { bar.querySelector('em').textContent = t; } };
  }

  window.Ramo = { Repo: Repo, run: run, graph: graph, areas: areas, terminal: terminal, laneColor: laneColor, flyFrom: flyFrom };
})();
