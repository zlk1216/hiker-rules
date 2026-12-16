var R = {
  OWNER: 'zlk1216',
  REPO: 'hiker-rules',
  BRANCH: 'main',
  GH: 'https://github.com/zlk1216/hiker-rules',
  API: 'https://api.github.com/repos/zlk1216/hiker-rules/contents/',

  BASES: [
    'https://gh-proxy.com/https://raw.githubusercontent.com/zlk1216/hiker-rules/main/',
    'https://ghproxy.net/https://raw.githubusercontent.com/zlk1216/hiker-rules/main/',
    'https://raw.githubusercontent.com/zlk1216/hiker-rules/main/',
    'https://cdn.jsdelivr.net/gh/zlk1216/hiker-rules@main/'
  ],

  H: {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
    'Accept': 'text/plain,application/json,*/*',
    'Accept-Encoding': 'identity'
  },

  KEEP: ['title', 'author', 'group', 'url', 'type', 'col_type', 'class_name', 'class_url',
    'find_rule', 'search_url', 'searchFind', 'searchfind', 'detail_col_type', 'detail_find_rule',
    'sdetail_col_type', 'sdetail_find_rule', 'pages', 'ua', 'icon', 'version', 'preRule', 'prerule',
    'firstHeader', 'chapter_find', 'movie_find', 'sort_name', 'sort_url', 'year_name', 'year_url',
    'area_name', 'area_url', 'proxy'],

  bases: function () {
    var list = this.BASES.slice();
    try {
      var last = String(getItem('repo_base', '') || '');
      var i = list.indexOf(last);
      if (i > 0) { list.splice(i, 1); list.unshift(last); }
    } catch (e) {}
    return list;
  },

  text: function (path) {
    var list = this.bases();
    var err = '';
    for (var i = 0; i < list.length; i++) {
      var s = '';
      try {
        s = String(fetch(list[i] + path, { headers: this.H, timeout: 15000 }) || '');
      } catch (e) {
        s = '';
        err = String((e && e.message) || e);
      }
      s = s.replace(/^\uFEFF/, '').replace(/^\s+/, '');
      if (s && s.charAt(0) !== '<') {
        try { setItem('repo_base', list[i]); } catch (e2) {}
        return { text: s, base: list[i] };
      }
    }
    try { setError('仓库不可达 ' + (err || '')); } catch (e3) {}
    return { text: '', base: '' };
  },

  token: function () {
    try { return String(getItem('gh_token', '') || ''); } catch (e) { return ''; }
  },

  AH: function (tk) {
    return {
      'Authorization': 'token ' + tk,
      'Accept': 'application/vnd.github+json',
      'Content-Type': 'application/json',
      'User-Agent': 'hiker-rules-miniapp',
      'X-GitHub-Api-Version': '2022-11-28',
      'Accept-Encoding': 'identity'
    };
  },

  slug: function (title) {
    var s = String(title || '').toLowerCase().replace(/[^a-z0-9]+/g, '');
    if (!s) s = 'r' + md5(String(title || 'rule')).slice(0, 10);
    if (/^[0-9]/.test(s)) s = 'r' + s;
    return s.slice(0, 40);
  },

  today: function () {
    try {
      var d = new Date();
      return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
    } catch (e) { return ''; }
  },

  installed: function () {
    var arr = [];
    try { arr = JSON.parse(String(request('hiker://home'))); } catch (e) { arr = []; }
    return arr && arr.length ? arr : [];
  },

  clean: function (o) {
    var out = {};
    for (var i = 0; i < this.KEEP.length; i++) {
      var k = this.KEEP[i];
      if (o && o[k] !== undefined && o[k] !== null) out[k] = o[k];
    }
    if (!out.title) out.title = String(o && o.title || '未命名');
    if (!out.author) out.author = 'zlk1216';
    if (!out.version) out.version = 1;
    if (!out.ua) out.ua = 'mobile';
    if (!out.col_type) out.col_type = 'text_2';
    return out;
  },

  putRule: function (tk, rule) {
    var id = this.slug(rule.title);
    var file = 'rules/' + id + '.json';
    var body = JSON.stringify(rule);
    var sha = '';
    try {
      var g = String(fetch(this.API + file + '?ref=' + this.BRANCH, { headers: this.AH(tk), timeout: 15000 }) || '');
      var gj = JSON.parse(g);
      if (gj && gj.sha) sha = gj.sha;
    } catch (e) {}
    var payload = {
      message: 'feat: 上传规则 ' + rule.title + '（App 内上传）',
      content: base64Encode(body).replace(/\s/g, ''),
      branch: this.BRANCH
    };
    if (sha) payload.sha = sha;
    var res = '';
    try {
      res = String(fetch(this.API + file, {
        method: 'PUT',
        headers: this.AH(tk),
        body: JSON.stringify(payload),
        timeout: 30000
      }) || '');
    } catch (e2) {
      return '网络错误:' + String((e2 && e2.message) || e2);
    }
    var rj = null;
    try { rj = JSON.parse(res); } catch (e3) { rj = null; }
    if (rj && rj.commit && rj.commit.sha) return { err: '', id: id, path: file };
    return { err: (rj && rj.message) ? String(rj.message) : ('HTTP 异常 ' + res.slice(0, 80)), id: id, path: file };
  },

  putIndex: function (tk, entries) {
    var g = '';
    try {
      g = String(fetch(this.API + 'index.json?ref=' + this.BRANCH, { headers: this.AH(tk), timeout: 15000 }) || '');
    } catch (e) {
      return 'index.json 读取失败:' + String((e && e.message) || e);
    }
    var gj = null;
    try { gj = JSON.parse(g); } catch (e2) { return 'index.json 不是合法 JSON'; }
    if (!gj || !gj.sha) return '没有 index.json 的写权限（检查 Token 权限）';
    var txt = '';
    try { txt = base64Decode(String(gj.content || '').replace(/\s/g, '')); } catch (e3) { return 'index.json 解码失败'; }
    var idx = null;
    try { idx = JSON.parse(txt); } catch (e4) { return 'index.json 内容不是合法 JSON'; }
    if (!idx.rules) idx.rules = [];
    for (var i = 0; i < entries.length; i++) {
      var en = entries[i];
      var hit = -1;
      for (var j = 0; j < idx.rules.length; j++) {
        if (String(idx.rules[j].id) === String(en.id)) { hit = j; break; }
      }
      if (hit >= 0) idx.rules[hit] = en; else idx.rules.push(en);
    }
    idx.updated = this.today();
    var outTxt = JSON.stringify(idx, null, 2) + '\n';
    var res = '';
    try {
      res = String(fetch(this.API + 'index.json', {
        method: 'PUT',
        headers: this.AH(tk),
        body: JSON.stringify({
          message: 'chore: index.json 同步 ' + entries.length + ' 条（App 内上传）',
          content: base64Encode(outTxt).replace(/\s/g, ''),
          branch: this.BRANCH,
          sha: gj.sha
        }),
        timeout: 30000
      }) || '');
    } catch (e5) {
      return '写 index.json 失败:' + String((e5 && e5.message) || e5);
    }
    var rj = null;
    try { rj = JSON.parse(res); } catch (e6) { rj = null; }
    if (rj && rj.commit && rj.commit.sha) return '';
    return (rj && rj.message) ? String(rj.message) : ('HTTP 异常 ' + res.slice(0, 80));
  },

  home: function () {
    var out = [];
    var res = this.text('index.json');
    var idx = null;
    if (res.text) {
      try { idx = JSON.parse(res.text); } catch (e) { idx = null; }
    }
    var base = res.base || this.BASES[0];

    if (!idx) {
      out.push({ title: '仓库清单读取失败', desc: '点一下重试（会自动换加速地址）', url: 'refresh://', col_type: 'text_2' });
      out.push({ title: '打开 GitHub 仓库', desc: this.GH, url: this.GH, col_type: 'text_3' });
      setResult(out);
      return;
    }

    var rules = idx.rules || [];
    out.push({
      title: String(idx.name || '规则仓库'),
      desc: '共 ' + rules.length + ' 条 · 更新 ' + String(idx.updated || '') + '\n点规则名 = 直接导入；点「上传本机规则」= 把 App 里的规则推到仓库',
      url: 'javascript:;',
      col_type: 'text_1',
      extra: { id: 'rp_head' }
    });

    out.push({
      title: '⬆ 上传本机规则',
      desc: '读 App 里装的全部小程序，勾选后一键推到 GitHub',
      url: 'hiker://page/upload#noHistory#',
      col_type: 'text_2',
      extra: { id: 'rp_up' }
    });

    out.push({ title: '↻ 检查更新', desc: '重新拉清单', url: 'refresh://', col_type: 'text_3', extra: { id: 'rp_ref' } });

    for (var i = 0; i < rules.length; i++) {
      var it = rules[i] || {};
      var p = String(it.path || '');
      var t = String(it.title || '未命名');
      out.push({
        title: t + '　v' + (it.version || 0),
        desc: (it.group ? it.group + ' · ' : '') + String(it.desc || '') + '\n点一下直接导入（不用复制口令）',
        url: $('').lazyRule(function (o) {
          var s = '';
          try {
            s = String(fetch(o.b + o.p, {
              headers: {
                'User-Agent': 'Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 Chrome/124.0.0.0 Mobile Safari/537.36',
                'Accept': 'text/plain,application/json,*/*',
                'Accept-Encoding': 'identity'
              },
              timeout: 20000
            }) || '');
          } catch (e) { s = ''; }
          s = String(s).replace(/^\uFEFF/, '').replace(/^\s+/, '');
          if (!s || s.charAt(0) === '<') {
            toast('规则文件没取到，可用「手动复制口令」');
            return 'hiker://empty';
          }
          try { JSON.parse(s); } catch (e2) {
            toast('规则文件不是合法 JSON');
            return 'hiker://empty';
          }
          var kl = '海阔视界规则分享，当前分享的是：小程序￥home_rule_v2￥base64://@' + o.t + '@' + base64Encode(s);
          return 'rule://' + base64Encode(kl);
        }, { b: base, p: p, t: t }),
        col_type: 'text_2',
        extra: { id: 'rp_' + String(it.id || i) }
      });
    }

    if (!rules.length) {
      out.push({ title: '仓库里还没有规则', desc: '点上面「上传本机规则」推一条上来', url: 'hiker://page/upload', col_type: 'text_3' });
    }

    out.push({ title: '手动复制口令（老办法）', desc: '取不到直连时用这个：逐条复制口令去粘贴导入', url: 'hiker://page/manual#noHistory#', col_type: 'text_3' });
    out.push({ title: '仓库地址', desc: this.GH, url: this.GH, col_type: 'text_3' });
    setResult(out);
  },

  upload: function () {
    var out = [];
    var tk = this.token();
    var sel = [];
    try { sel = JSON.parse(String(getItem('up_sel', '[]') || '[]')); } catch (e) { sel = []; }
    var arr = this.installed();

    var tg = '';
    var all = '';
    try { tg = String(getParam('tg', '') || ''); } catch (e0) { tg = ''; }
    try { all = String(getParam('all', '') || ''); } catch (e1) { all = ''; }
    if (tg) {
      try { tg = decodeURIComponent(tg); } catch (eD) {}
    }
    if (tg) {
      var at = sel.indexOf(tg);
      if (at >= 0) sel.splice(at, 1); else sel.push(tg);
      try { setItem('up_sel', JSON.stringify(sel)); } catch (e2) {}
    }
    if (all) {
      var allTitles = arr.map(function (o) { return String(o.title || ''); });
      sel = sel.length >= allTitles.length ? [] : allTitles;
      try { setItem('up_sel', JSON.stringify(sel)); } catch (e3) {}
    }

    out.push({
      title: '上传本机规则到仓库',
      desc: arr.length ? ('读到 ' + arr.length + ' 条已装规则，勾选后点下面的上传') : '没读到本机规则（App 版本不支持 hiker://home 读取？）',
      url: 'javascript:;',
      col_type: 'text_1',
      extra: { id: 'up_head' }
    });

    out.push({
      title: tk ? '✔ GitHub Token 已设置（点这里重填）' : '① 先填 GitHub Token（必填）',
      desc: tk ? ('已保存 ' + tk.slice(0, 4) + '****' + tk.slice(-4)) : '在 GitHub → Settings → Developer settings → Personal access tokens 建一个带 repo 权限的 token，粘贴进来（只存本机）',
      url: 'input://' + (tk || '') + '////粘贴 GitHub Token（需要 repo 写权限）.js:setItem(\'gh_token\',input.trim());toast(\'Token 已保存\');refreshPage()',
      col_type: 'text_2',
      extra: { id: 'up_tk' }
    });

    if (!arr.length) {
      out.push({ title: '打开 App 规则管理', desc: '确认 App 里确实装了小程序后再回来刷新', url: 'refresh://', col_type: 'text_3' });
      setResult(out);
      return;
    }

    out.push({
      title: '全选 / 全不选',
      desc: '已选 ' + sel.length + ' 条',
      url: 'hiker://page/upload?all=1',
      col_type: 'text_3',
      extra: { id: 'up_all' }
    });

    for (var i = 0; i < arr.length; i++) {
      var o = arr[i] || {};
      var t = String(o.title || '未命名');
      var picked = sel.indexOf(t) >= 0;
      out.push({
        title: (picked ? '☑ ' : '☐ ') + t,
        desc: (o.type || '?') + ' · ' + this.slug(t) + '.json' + (o.version ? ' · v' + o.version : ''),
        url: 'hiker://page/upload?tg=' + encodeURIComponent(t),
        col_type: 'text_2',
        extra: { id: 'up_' + i }
      });
    }

    out.push({
      title: '⬆ 上传选中的 ' + sel.length + ' 条',
      desc: sel.length ? '推到 rules/ 并同步 index.json' : '先在上面勾几条',
      url: $('').lazyRule(function (picked) {
        var tk2 = '';
        try { tk2 = String(getItem('gh_token', '') || ''); } catch (e) { tk2 = ''; }
        if (!tk2) { toast('先填 GitHub Token'); return 'hiker://empty'; }
        if (!picked.length) { toast('还没勾选规则'); return 'hiker://empty'; }
        var all = [];
        try { all = JSON.parse(String(request('hiker://home'))); } catch (e2) { all = []; }
        var done = [];
        var fails = [];
        for (var i = 0; i < picked.length; i++) {
          var raw = null;
          for (var j = 0; j < all.length; j++) {
            if (String(all[j].title) === picked[i]) { raw = all[j]; break; }
          }
          if (!raw) { fails.push(picked[i] + ':没找到'); continue; }
          var clean = {};
          for (var k in raw) {
            if (['title', 'author', 'group', 'url', 'type', 'col_type', 'class_name', 'class_url',
              'find_rule', 'search_url', 'searchFind', 'searchfind', 'detail_col_type', 'detail_find_rule',
              'sdetail_col_type', 'sdetail_find_rule', 'pages', 'ua', 'icon', 'version', 'preRule', 'prerule',
              'firstHeader', 'chapter_find', 'movie_find', 'sort_name', 'sort_url', 'year_name', 'year_url',
              'area_name', 'area_url', 'proxy'].indexOf(k) >= 0) clean[k] = raw[k];
          }
          if (!clean.title) clean.title = picked[i];
          if (!clean.author) clean.author = 'zlk1216';
          if (!clean.version) clean.version = 1;
          if (!clean.ua) clean.ua = 'mobile';
          if (!clean.col_type) clean.col_type = 'text_2';

          var id = String(clean.title).toLowerCase().replace(/[^a-z0-9]+/g, '');
          if (!id) id = 'r' + md5(String(clean.title)).slice(0, 10);
          if (/^[0-9]/.test(id)) id = 'r' + id;
          id = id.slice(0, 40);
          var file = 'rules/' + id + '.json';

          var sha = '';
          try {
            var g = JSON.parse(String(fetch('https://api.github.com/repos/zlk1216/hiker-rules/contents/' + file + '?ref=main',
              { headers: { 'Authorization': 'token ' + tk2, 'Accept': 'application/vnd.github+json', 'User-Agent': 'hiker-rules-miniapp', 'Accept-Encoding': 'identity' }, timeout: 15000 }) || '{}'));
            if (g && g.sha) sha = g.sha;
          } catch (e3) {}

          var payload = {
            message: 'feat: 上传规则 ' + clean.title + '（App 内上传）',
            content: base64Encode(JSON.stringify(clean)).replace(/\s/g, ''),
            branch: 'main'
          };
          if (sha) payload.sha = sha;
          var ok = false;
          var msg = '';
          try {
            var rr = JSON.parse(String(fetch('https://api.github.com/repos/zlk1216/hiker-rules/contents/' + file, {
              method: 'PUT',
              headers: { 'Authorization': 'token ' + tk2, 'Accept': 'application/vnd.github+json', 'Content-Type': 'application/json', 'User-Agent': 'hiker-rules-miniapp', 'Accept-Encoding': 'identity' },
              body: JSON.stringify(payload),
              timeout: 30000
            }) || '{}'));
            ok = !!(rr && rr.commit && rr.commit.sha);
            if (!ok) msg = (rr && rr.message) || 'HTTP 异常';
          } catch (e4) { msg = String((e4 && e4.message) || e4); }

          if (ok) done.push({ id: id, title: clean.title, group: String(clean.group || 'App上传'), type: String(clean.type || 'video'), version: clean.version, path: file });
          else {
            var hint = msg;
            if (/Bad credentials/i.test(msg)) hint = 'Token 无效';
            else if (/Not Found|404/.test(msg)) hint = 'Token 没有该仓库写权限';
            else if (/rate limit/i.test(msg)) hint = 'API 限流，等会儿再试';
            fails.push(clean.title + ':' + hint);
          }
        }

        var idxErr = '';
        if (done.length) {
          try {
            var gi = JSON.parse(String(fetch('https://api.github.com/repos/zlk1216/hiker-rules/contents/index.json?ref=main',
              { headers: { 'Authorization': 'token ' + tk2, 'Accept': 'application/vnd.github+json', 'User-Agent': 'hiker-rules-miniapp', 'Accept-Encoding': 'identity' }, timeout: 15000 }) || '{}'));
            var txt = base64Decode(String(gi.content || '').replace(/\s/g, ''));
            var idx = JSON.parse(txt);
            if (!idx.rules) idx.rules = [];
            var d = new Date();
            var today = d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
            for (var n = 0; n < done.length; n++) {
              var en = {
                id: done[n].id, title: done[n].title, group: done[n].group, type: done[n].type,
                version: done[n].version, desc: 'App 内上传', path: done[n].path, src_dir: 'src/', updated: today
              };
              var hit = -1;
              for (var m = 0; m < idx.rules.length; m++) {
                if (String(idx.rules[m].id) === String(en.id)) { hit = m; break; }
              }
              if (hit >= 0) idx.rules[hit] = en; else idx.rules.push(en);
            }
            idx.updated = today;
            var put = JSON.parse(String(fetch('https://api.github.com/repos/zlk1216/hiker-rules/contents/index.json', {
              method: 'PUT',
              headers: { 'Authorization': 'token ' + tk2, 'Accept': 'application/vnd.github+json', 'Content-Type': 'application/json', 'User-Agent': 'hiker-rules-miniapp', 'Accept-Encoding': 'identity' },
              body: JSON.stringify({
                message: 'chore: index.json 同步 ' + done.length + ' 条（App 内上传）',
                content: base64Encode(JSON.stringify(idx, null, 2) + '\n').replace(/\s/g, ''),
                branch: 'main',
                sha: gi.sha
              }),
              timeout: 30000
            }) || '{}'));
            if (!(put && put.commit && put.commit.sha)) idxErr = (put && put.message) || 'HTTP 异常';
          } catch (e5) { idxErr = String((e5 && e5.message) || e5); }
        }

        var lines = [];
        lines.push('成功 ' + done.length + ' 条');
        if (fails.length) lines.push('失败 ' + fails.length + ' 条：' + fails.slice(0, 3).join(' / '));
        if (idxErr) lines.push('index.json 未同步：' + idxErr);
        if (done.length && !idxErr) lines.push('约 1 分钟后在首页「检查更新」就能看到');
        var keep = [];
        setItem('up_sel', JSON.stringify(keep));
        confirm({
          title: '上传结果',
          content: lines.join('\n'),
          confirm: function () { return 'refresh://'; }
        });
        return 'hiker://empty';
      }, sel),
      col_type: 'text_2',
      extra: { id: 'up_go' }
    });

    out.push({ title: 'Token 仅存本机（点上面那行可重填）', desc: '换 Token 点上面那行重填；删规则时会被一起清掉', url: 'javascript:;', col_type: 'text_3' });
    setResult(out);
  },

  manual: function () {
    var out = [];
    var res = this.text('index.json');
    var idx = null;
    if (res.text) { try { idx = JSON.parse(res.text); } catch (e) { idx = null; } }
    if (!idx) {
      out.push({ title: '仓库清单读取失败', desc: '点一下重试', url: 'refresh://', col_type: 'text_2' });
      setResult(out);
      return;
    }
    out.push({ title: '手动复制口令', desc: '点规则进详情页，复制口令或 JSON 直链', url: 'javascript:;', col_type: 'text_1' });
    var list = idx.rules || [];
    for (var i = 0; i < list.length; i++) {
      var it = list[i] || {};
      out.push({
        title: String(it.title || '未命名'),
        desc: (it.group ? it.group + ' · ' : '') + 'v' + (it.version || 0),
        url: 'hiker://page/info#noHistory#',
        col_type: 'text_2',
        extra: {
          id: 'rm_' + String(it.id || i),
          p: String(it.path || ''),
          k: String(it.kouling || ''),
          t: String(it.title || ''),
          g: String(it.group || ''),
          v: it.version || 0,
          u: it.updated || ''
        }
      });
    }
    setResult(out);
  },

  info: function () {
    var p = {};
    try { p = (typeof MY_PARAMS !== 'undefined' && MY_PARAMS) ? (MY_PARAMS || {}) : {}; } catch (e) { p = {}; }
    if (!p || !p.p) {
      try { p = { p: getParam('p', ''), k: getParam('k', ''), t: getParam('t', ''), g: getParam('g', ''), v: getParam('v', 0), u: getParam('u', '') }; } catch (e1) { p = {}; }
    }

    var title = String(p.t || '规则');
    var out = [];

    out.push({
      title: title,
      desc: '版本 v' + (p.v || 0) + (p.g ? ' · 分组 ' + p.g : '') + (p.u ? '\n更新 ' + p.u : ''),
      url: 'javascript:;',
      col_type: 'text_2',
      extra: { id: 'rpi_head' }
    });

    var kPath = String(p.k || '');
    var jPath = String(p.p || '');

    var kl = '';
    var jText = '';
    if (jPath) jText = this.text(jPath).text;
    if (kPath) kl = this.text(kPath).text;
    if (!kl && jText) {
      var okJson = false;
      try { JSON.parse(jText); okJson = true; } catch (e9) { okJson = false; }
      if (okJson) {
        try {
          kl = '海阔视界规则分享，当前分享的是：小程序￥home_rule_v2￥base64://@'
            + title + '@' + base64Encode(jText);
        } catch (e10) { kl = ''; }
      }
    }

    if (kl) {
      out.push({
        title: '① 直接导入（不用复制）',
        desc: '点一下弹「立即导入」',
        url: 'rule://' + base64Encode(kl),
        col_type: 'text_2',
        extra: { id: 'rpi_go' }
      });
      out.push({
        title: '② 复制导入口令',
        desc: '点一下复制，回海阔首页粘贴　' + kl.length + ' 字符',
        url: $('').lazyRule(function (txt) {
          copy(txt);
          toast('口令已复制，去首页粘贴导入');
          return 'hiker://empty';
        }, kl),
        col_type: 'text_2',
        extra: { id: 'rpi_kl' }
      });
    } else {
      out.push({ title: '规则 JSON 没取到', desc: '点一下重试（会自动换加速地址）', url: 'refresh://', col_type: 'text_3' });
    }

    var jUrl = '';
    if (jPath) {
      var lastBase = '';
      try { lastBase = String(getItem('repo_base', '') || ''); } catch (e8) {}
      jUrl = (lastBase || this.BASES[0]) + jPath;
    }
    if (jUrl) {
      out.push({
        title: '③ 复制 JSON 直链',
        desc: jUrl,
        url: $('').lazyRule(function (u) {
          copy(u);
          toast('链接已复制');
          return 'hiker://empty';
        }, jUrl),
        col_type: 'text_2',
        extra: { id: 'rpi_json' }
      });
      out.push({ title: '④ 在线预览规则 JSON', desc: '看看仓库里存的原样内容', url: jUrl, col_type: 'text_3' });
    }

    out.push({ title: '仓库主页', desc: this.GH, url: this.GH, col_type: 'text_3' });
    setResult(out);
  }
};

$.exports = R;
