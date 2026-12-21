'use strict';
/*
 * 规则仓库（zlk1216/hiker-rules）海阔视界小程序  v4
 *
 * 只有两个板块：
 *   仓库 — 列出仓库里的规则，点一下直接弹「立即导入」
 *   管理 — 填 GitHub Token → 删除仓库规则 / 上传本机规则
 *
 * 仓库：https://github.com/zlk1216/hiker-rules
 */

const META = {
  title: '规则仓库',
  author: 'zlk1216',
  group: '工具',
  type: 'tool',
  version: 5,
  ua: 'mobile',
  col_type: 'text_1',
  icon: '#ff5a8ee0',
};

// ---------------------------------------------------------------- 引擎（子页面 repo）

const ENGINE = () => {
var C = { BRAND: '#5A8EE0', ACC: '#FF5D50', OK: '#2FB344', MUT: '#8A8F99', LIGHT: '#F2F3F5' };
// 海阔里让文本按 HTML 渲染的固定前缀
var HQ = '\u2018\u2018\u2019\u2019';

var R = {
  OWNER: 'zlk1216',
  REPO: 'hiker-rules',
  BRANCH: 'main',
  GH: 'https://github.com/zlk1216/hiker-rules',
  API: 'https://api.github.com/repos/zlk1216/hiker-rules/contents/',

  BASES: [
    'https://ghproxy.net/https://raw.githubusercontent.com/zlk1216/hiker-rules/main/',
    'https://gh-proxy.com/https://raw.githubusercontent.com/zlk1216/hiker-rules/main/',
    'https://cdn.jsdelivr.net/gh/zlk1216/hiker-rules@main/',
    'https://raw.githubusercontent.com/zlk1216/hiker-rules/main/'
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
        var q = path.indexOf('?') >= 0 ? '&' : '?';
        s = String(fetch(list[i] + path + q + 't=' + (new Date()).getTime(), { headers: this.H, timeout: 6000 }) || '');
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

  rf: function () {
    return $('#noLoading#').lazyRule(function () {
      refreshPage(true);
      return 'hiker://empty';
    });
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

  // 解析响应：海阔某些方法的 fetch 会返回 {body:"...",status:...} 包装，统一拆一层
  J: function (s) {
    var v = null;
    try { v = JSON.parse(String(s || '')); } catch (e) { return null; }
    if (v && typeof v.body === 'string') {
      try { var inner = JSON.parse(v.body); if (inner && typeof inner === 'object') v = inner; } catch (e2) {}
    }
    return v;
  },

  MD5: function (s) {
    try { return String(md5(String(s || 'rule'))); } catch (e) { return 'rule'; }
  },

  slug: function (title) {
    var s = String(title || '').toLowerCase().replace(/[^a-z0-9]+/g, '');
    // 中文标题会被清空或只剩一两个字母，补上 md5 前缀，避免全塌成 a/b 撞名
    if (s.length < 3) s = this.MD5(title).slice(0, 10);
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

  esc: function (s) {
    return String(s === undefined || s === null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  },

  inst: function () {
    var m = {};
    var arr = this.installed();
    for (var i = 0; i < arr.length; i++) m[String(arr[i].title || '')] = 1;
    return m;
  },

  // 清单优先走 GitHub API（实时），加速节点只当兜底
  apiIndex: function (tk) {
    var h = tk ? this.AH(tk) : {
      'Accept': 'application/vnd.github+json',
      'User-Agent': 'hiker-rules-miniapp',
      'Accept-Encoding': 'identity'
    };
    try {
      var v = this.J(fetch(this.API + 'index.json?ref=' + this.BRANCH, { headers: h, timeout: 9000 }));
      if (v && v.content) {
        var idx = JSON.parse(base64Decode(String(v.content).replace(/\s/g, '')));
        if (idx && idx.rules) return idx;
      }
    } catch (e) {}
    return null;
  },

  loadIndex: function () {
    var idx = this.apiIndex(this.token());
    if (idx) return { idx: idx, base: this.bases()[0] };
    var t = this.text('index.json');
    var fallback = null;
    if (t.text) { try { fallback = JSON.parse(t.text); } catch (e) { fallback = null; } }
    return { idx: fallback, base: t.base || this.bases()[0] };
  },

  // 两个板块的切换条
  tabs: function (active) {
    var r = active === 'repo';
    return [
      {
        title: r ? (HQ + '<b><font color=#FFFFFF>仓 库</font></b>') : '仓 库',
        col_type: 'flex_button',
        url: 'hiker://page/main#noHistory#',
        extra: { backgroundColor: r ? C.BRAND : C.LIGHT }
      },
      {
        title: r ? '管 理' : (HQ + '<b><font color=#FFFFFF>管 理</font></b>'),
        col_type: 'flex_button',
        url: 'hiker://page/admin#noHistory#',
        extra: { backgroundColor: r ? C.LIGHT : C.BRAND }
      }
    ];
  },

  // ---------------------------------------------------------- 板块一：仓库

  home: function () {
    var d = this.tabs('repo');
    var li = this.loadIndex();
    var idx = li.idx;
    var base = li.base;

    if (!idx) {
      d.push({
        col_type: 'rich_text',
        title: '<font color=#FF5D50>▍</font><b>仓库没取到</b><br><font color=#8A8F99>多半是加速节点抽风，点下面重试换一条线</font>',
        extra: { textSize: 15, lineSpacing: 5, lineVisible: false }
      });
      d.push({ title: '↻ 重新加载', col_type: 'flex_button', url: this.rf(), extra: { backgroundColor: C.BRAND } });
      setResult(d);
      return;
    }

    var rules = (idx.rules || []).slice();
    rules.sort(function (a, b) {
      var x = String((b || {}).updated || '').localeCompare(String((a || {}).updated || ''));
      return x !== 0 ? x : String((a || {}).title || '').localeCompare(String((b || {}).title || ''));
    });
    var inst = this.inst();

    d.push({
      col_type: 'rich_text',
      title: '<font color=#5A8EE0>▍</font><b>仓库</b>  <font color=#8A8F99>共 ' + rules.length + ' 条 · 更新 ' + this.esc(idx.updated || '—') + '</font><br>'
        + '<font color=#FF5D50>点规则名直接导入，不用复制口令</font>',
      extra: { textSize: 15, lineSpacing: 5, lineVisible: false }
    });
    d.push({ title: '↻ 刷新仓库', col_type: 'flex_button', url: this.rf() });
    d.push({ col_type: 'line' });

    if (!rules.length) {
      d.push({
        col_type: 'rich_text',
        title: '<font color=#8A8F99>仓库里还没有规则，去「管理」上传一条</font>',
        extra: { textSize: 14, lineSpacing: 4, lineVisible: false }
      });
    }

    for (var i = 0; i < rules.length; i++) {
      var it = rules[i] || {};
      var p = String(it.path || '');
      var t = String(it.title || '未命名');
      var g = String(it.group || '');
      var v = it.version || 0;
      var u = String(it.updated || '');
      var on = inst[t];

      var brief = String(it.desc || '').replace(/\s+/g, ' ').trim();
      if (brief.length > 26) brief = brief.slice(0, 26) + '…';

      d.push({
        title: HQ + '<b>' + this.esc(t) + '</b>' + (on ? '  <font color=#2FB344>已装</font>' : '')
          + '  <font color=#8A8F99>· v' + v + (u ? ' · ' + this.esc(String(u).slice(5)) : '') + '</font>',
        desc: (g ? g + ' · ' : '') + (brief || '点一下直接导入到海阔'),
        url: $('').lazyRule(function (o) {
          var s = '';
          // 有 Token 时走 API 拿最新文件，没 Token 走加速节点
          if (o.k) {
            try {
              var v = JSON.parse(String(fetch('https://api.github.com/repos/zlk1216/hiker-rules/contents/' + o.p + '?ref=main', {
                headers: {
                  'Authorization': 'token ' + o.k,
                  'Accept': 'application/vnd.github+json',
                  'User-Agent': 'hiker-rules-miniapp',
                  'Accept-Encoding': 'identity'
                },
                timeout: 10000
              }) || ''));
              if (v && typeof v.body === 'string') { try { v = JSON.parse(v.body); } catch (e0) {} }
              if (v && v.content) s = base64Decode(String(v.content).replace(/\s/g, ''));
            } catch (e1) { s = ''; }
          }
          if (!s) {
            try {
              s = String(fetch(o.b + o.p, {
                headers: {
                  'User-Agent': 'Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 Chrome/124.0.0.0 Mobile Safari/537.36',
                  'Accept': 'text/plain,application/json,*/*',
                  'Accept-Encoding': 'identity'
                },
                timeout: 10000
              }) || '');
            } catch (e) { s = ''; }
          }
          s = String(s).replace(/^\uFEFF/, '').replace(/^\s+/, '');
          if (!s || s.charAt(0) === '<') {
            toast('规则文件没取到，稍后重试');
            return 'hiker://empty';
          }
          try { JSON.parse(s); } catch (e2) {
            toast('规则文件不是合法 JSON');
            return 'hiker://empty';
          }
          var kl = '海阔视界规则分享，当前分享的是：小程序￥home_rule_v2￥base64://@' + o.t + '@' + base64Encode(s);
          return 'rule://' + base64Encode(kl);
        }, { b: base, p: p, t: t, k: this.token() }),
        col_type: 'text_1',
        extra: { id: 'rp_' + String(it.id || t) }
      });
    }

    d.push({ col_type: 'line' });
    d.push({
      col_type: 'rich_text',
      title: '<font color=#8A8F99>github.com/zlk1216/hiker-rules</font>',
      extra: { textSize: 12, lineSpacing: 4, lineVisible: false }
    });
    setResult(d);
  },

  // ---------------------------------------------------------- 板块二：管理

  admin: function () {
    var d = this.tabs('admin');
    var tk = this.token();

    d.push({
      col_type: 'rich_text',
      title: '<font color=#5A8EE0>▍</font><b>管理</b><br><font color=#8A8F99>填一次 Token，就能删除仓库规则、上传本机规则</font>',
      extra: { textSize: 15, lineSpacing: 5, lineVisible: false }
    });

    d.push({
      title: tk
        ? (HQ + '<font color=#2FB344>✔</font> <b>GitHub Token 已填写</b>')
        : (HQ + '<font color=#FF5D50>① 填写 GitHub Token</font>'),
      desc: tk
        ? ('已保存 ' + tk.slice(0, 6) + '****' + tk.slice(-4) + '\n点这里重填或更换')
        : 'GitHub 不支持账号密码，要用 Token 代替（相当于上传密钥，只存本机）',
      url: 'input://' + (tk || '') + '////粘贴 GitHub Token（需要 repo 写权限）.js:setItem(\'gh_token\',input.trim());toast(\'Token 已保存\');refreshPage()',
      col_type: 'text_1',
      extra: { id: 'ad_tk' }
    });

    d.push({
      title: '⬆ 上传本机规则到仓库',
      col_type: 'flex_button',
      url: 'hiker://page/upload#noHistory#',
      extra: { backgroundColor: C.BRAND }
    });
    d.push({
      title: '🧰 修复仓库清单',
      col_type: 'flex_button',
      url: 'hiker://empty#noLoading#@rule=js:$.require("repo").repair()'
    });

    var res = this.loadIndex();
    var idx = res.idx;
    var rules = (idx && idx.rules) ? idx.rules : [];
    rules.sort(function (a, b) {
      var x = String((b || {}).updated || '').localeCompare(String((a || {}).updated || ''));
      return x !== 0 ? x : String((a || {}).title || '').localeCompare(String((b || {}).title || ''));
    });

    d.push({ col_type: 'line' });
    d.push({
      col_type: 'rich_text',
      title: '<font color=#FF5D50>▍</font><b>仓库规则</b>  <font color=#8A8F99>' + rules.length + ' 条 · 点一条进入删除确认</font>',
      extra: { textSize: 14, lineSpacing: 3, lineVisible: false }
    });

    if (!idx) {
      d.push({
        col_type: 'rich_text',
        title: '<font color=#8A8F99>清单没取到，回「仓库」页点刷新重试</font>',
        extra: { textSize: 13, lineSpacing: 4, lineVisible: false }
      });
    }

    for (var i = 0; i < rules.length; i++) {
      var it = rules[i] || {};
      d.push({
        title: HQ + '<font color=#FF5D50>🗑</font> <b>' + this.esc(String(it.title || '未命名')) + '</b>'
          + '  <font color=#8A8F99>· v' + (it.version || 0) + '</font>',
        desc: String(it.group || '未分组') + ' · rules/' + String(it.id || '') + '.json',
        url: 'hiker://page/del#noHistory#',
        col_type: 'text_1',
        extra: {
          id: 'ad_' + String(it.id || i),
          p: String(it.path || ''),
          t: String(it.title || ''),
          k: String(it.id || '')
        }
      });
    }

    d.push({ col_type: 'line' });
    d.push({
      col_type: 'rich_text',
      title: '<font color=#8A8F99>Token 只存本机，删掉本小程序会一起清除<br>删除会同时从 index.json 里移掉该条</font>',
      extra: { textSize: 12, lineSpacing: 4, lineVisible: false }
    });
    setResult(d);
  },

  // 删除确认页
  del: function () {
    var p = {};
    try { p = (typeof MY_PARAMS !== 'undefined' && MY_PARAMS) ? (MY_PARAMS || {}) : {}; } catch (e) { p = {}; }
    if (!p || !p.p) {
      try { p = { p: getParam('p', ''), t: getParam('t', ''), k: getParam('k', '') }; } catch (e1) { p = {}; }
    }
    try { setItem('del_pending', JSON.stringify({ p: String(p.p || ''), t: String(p.t || ''), k: String(p.k || '') })); } catch (e2) {}

    var d = [];
    d.push({
      col_type: 'rich_text',
      title: '<font color=#FF5D50>▍</font><b>删除规则</b><br>'
        + '<font color=#8A8F99>即将从仓库删除：</font><br><b>' + this.esc(String(p.t || '未命名')) + '</b><br>'
        + '<font color=#8A8F99>rules/' + this.esc(String(p.k || '')) + '.json</font>',
      extra: { textSize: 15, lineSpacing: 5, lineVisible: false }
    });

    if (!this.token()) {
      d.push({
        col_type: 'rich_text',
        title: '<font color=#FF5D50>还没填 Token，删不了</font>',
        extra: { textSize: 14, lineSpacing: 4, lineVisible: false }
      });
      d.push({ title: '← 回管理填 Token', col_type: 'flex_button', url: 'hiker://page/admin#noHistory#', extra: { backgroundColor: C.BRAND } });
    } else {
      d.push({
        title: '确认删除',
        col_type: 'flex_button',
        url: 'hiker://empty#noLoading#@rule=js:$.require("repo").doDel()',
        extra: { backgroundColor: C.ACC }
      });
      d.push({ title: '取消，返回管理', col_type: 'flex_button', url: 'hiker://page/admin#noHistory#' });
    }
    setResult(d);
  },

  // 执行删除：删文件 + 从 index.json 移除
  doDel: function () {
    var d = [];
    var tk = this.token();
    var target = {};
    try { target = JSON.parse(String(getItem('del_pending', '{}') || '{}')); } catch (e) { target = {}; }
    var path = String(target.p || '');
    var rid = String(target.k || '');
    var title = String(target.t || '');

    if (!tk || !path) {
      d.push({
        col_type: 'rich_text',
        title: '<font color=#FF5D50>▍</font><b>没删成</b><br><font color=#8A8F99>' + (tk ? '没拿到要删的文件' : '还没填 Token') + '</font>',
        extra: { textSize: 15, lineSpacing: 5, lineVisible: false }
      });
      d.push({ title: '← 回管理', col_type: 'flex_button', url: 'hiker://page/admin#noHistory#' });
      setResult(d);
      return;
    }

    // 1. 取文件 sha
    var sha = '';
    var step = '';
    try {
      var g = String(fetch(this.API + path + '?ref=' + this.BRANCH, { headers: this.AH(tk), timeout: 15000 }) || '');
      var gj = this.J(g);
      if (gj && gj.sha) sha = gj.sha;
      else step = (gj && gj.message) ? String(gj.message) : '取不到文件信息';
    } catch (e2) {
      step = '取文件信息失败：' + String((e2 && e2.message) || e2);
    }

    // 2. 删除文件
    var okDel = false;
    if (sha) {
      try {
        var r = String(fetch(this.API + path, {
          method: 'DELETE',
          headers: this.AH(tk),
          body: JSON.stringify({ message: 'chore: 删除规则 ' + title, sha: sha, branch: this.BRANCH }),
          timeout: 30000
        }) || '');
        var rj = this.J(r);
        okDel = !!(rj && rj.commit && rj.commit.sha);
        if (!okDel) step = (rj && rj.message) ? String(rj.message) : ('HTTP 异常 ' + r.slice(0, 60));
      } catch (e3) {
        step = '删除请求失败：' + String((e3 && e3.message) || e3);
      }
    }

    // 3. 从 index.json 移除
    var idxErr = '';
    if (okDel) {
      try {
        var gi = this.J(fetch(this.API + 'index.json?ref=' + this.BRANCH, { headers: this.AH(tk), timeout: 15000 }));
        if (!gi || !gi.sha) { idxErr = '取不到 index.json'; } else {
          var txt = base64Decode(String(gi.content || '').replace(/\s/g, ''));
          var idx = JSON.parse(txt);
          var keep = [];
          for (var i = 0; i < (idx.rules || []).length; i++) {
            var en = idx.rules[i] || {};
            var same = String(en.id) === rid || String(en.path) === path;
            if (!same) keep.push(en);
          }
          idx.rules = keep;
          idx.updated = this.today();
          var put = this.J(fetch(this.API + 'index.json', {
            method: 'PUT',
            headers: this.AH(tk),
            body: JSON.stringify({
              message: 'chore: index.json 移除 ' + title,
              content: base64Encode(JSON.stringify(idx, null, 2) + '\n').replace(/\s/g, ''),
              branch: this.BRANCH,
              sha: gi.sha
            }),
            timeout: 30000
          }));
          if (!(put && put.commit && put.commit.sha)) idxErr = (put && put.message) ? String(put.message) : '写 index.json 失败';
        }
      } catch (e4) {
        idxErr = String((e4 && e4.message) || e4);
      }
    }

    try { setItem('del_pending', '{}'); } catch (e5) {}

    if (okDel) {
      d.push({
        col_type: 'rich_text',
        title: '<font color=#2FB344>▍</font><b>已删除</b><br><font color=#8A8F99>' + this.esc(title) + '</font>'
          + (idxErr ? ('<br><font color=#FF5D50>index.json 没同步：' + this.esc(idxErr) + '</font>') : ''),
        extra: { textSize: 15, lineSpacing: 5, lineVisible: false }
      });
    } else {
      d.push({
        col_type: 'rich_text',
        title: '<font color=#FF5D50>▍</font><b>删除失败</b><br><font color=#8A8F99>' + this.esc(step || '未知原因') + '</font>',
        extra: { textSize: 15, lineSpacing: 5, lineVisible: false }
      });
      d.push({ title: '↻ 再试一次', col_type: 'flex_button', url: this.rf() });
    }

    d.push({ title: '← 回管理', col_type: 'flex_button', url: 'hiker://page/admin#noHistory#', extra: { backgroundColor: C.BRAND } });
    setResult(d);
  },

  // ---------------------------------------------------------- 上传本机规则

  upload: function () {
    var d = [];
    var tk = this.token();
    var sel = [];
    try { sel = JSON.parse(String(getItem('up_sel', '[]') || '[]')); } catch (e) { sel = []; }
    var arr = this.installed();

    d.push({
      col_type: 'rich_text',
      title: '<font color=#5A8EE0>▍</font><b>上传本机规则</b><br>'
        + '<font color=#8A8F99>本机 ' + arr.length + ' 条 · 已选 ' + sel.length + ' 条 · 每批传 3 条，传完点「继续」接着传</font>',
      extra: { textSize: 15, lineSpacing: 5, lineVisible: false }
    });

    if (!tk) {
      d.push({
        col_type: 'rich_text',
        title: '<font color=#FF5D50>还没填 Token，先回「管理」填一下</font>',
        extra: { textSize: 14, lineSpacing: 4, lineVisible: false }
      });
      d.push({ title: '← 回管理填 Token', col_type: 'flex_button', url: 'hiker://page/admin#noHistory#', extra: { backgroundColor: C.BRAND } });
      setResult(d);
      return;
    }

    if (!arr.length) {
      d.push({
        col_type: 'rich_text',
        title: '<font color=#8A8F99>没读到本机规则</font>',
        extra: { textSize: 14, lineSpacing: 4, lineVisible: false }
      });
      d.push({ title: '↻ 重新读取', col_type: 'flex_button', url: this.rf(), extra: { backgroundColor: C.BRAND } });
      setResult(d);
      return;
    }

    var allMark = arr.map(function (x) { return String(x.title || ''); });
    var allOn = sel.length >= allMark.length && allMark.length > 0;
    d.push({
      title: allOn ? '☑ 全不选' : '☐ 全选',
      col_type: 'flex_button',
      url: $('#noLoading#').lazyRule(function (o) {
        var s = [];
        try { s = JSON.parse(String(getItem('up_sel', '[]') || '[]')); } catch (e) { s = []; }
        s = (o.on || s.length >= o.mark.length) ? [] : o.mark;
        try { setItem('up_sel', JSON.stringify(s)); } catch (e2) {}
        refreshPage(false);
        return 'hiker://empty';
      }, { mark: allMark, on: allOn }),
      extra: { backgroundColor: C.BRAND }
    });
    d.push({
      title: '清空选择',
      col_type: 'flex_button',
      url: $('#noLoading#').lazyRule(function () {
        setItem('up_sel', '[]');
        refreshPage(false);
        return 'hiker://empty';
      })
    });
    d.push({ title: '↻ 重新读取', col_type: 'flex_button', url: this.rf() });

    d.push({ col_type: 'line' });

    for (var i = 0; i < arr.length; i++) {
      var o2 = arr[i] || {};
      var t = String(o2.title || '未命名');
      var picked = sel.indexOf(t) >= 0;
      d.push({
        title: HQ + (picked ? '<font color=#2FB344><b>☑</b></font> <b>' : '<b>☐ </b>') + this.esc(t) + '</b>',
        desc: String(o2.type || 'rule') + (o2.version ? ' · v' + o2.version : '') + (String(o2.group || '') ? ' · ' + String(o2.group) : ''),
        url: $('#noLoading#').lazyRule(function (tt) {
          var s = [];
          try { s = JSON.parse(String(getItem('up_sel', '[]') || '[]')); } catch (e) { s = []; }
          var at = s.indexOf(tt);
          if (at >= 0) s.splice(at, 1); else s.push(tt);
          try { setItem('up_sel', JSON.stringify(s)); } catch (e2) {}
          refreshPage(false);
          return 'hiker://empty';
        }, t),
        col_type: 'text_1',
        extra: { id: 'up_' + i }
      });
    }

    d.push({ col_type: 'line' });
    if (sel.length) {
      d.push({
        title: '⬆ 上传选中的 ' + sel.length + ' 条',
        col_type: 'flex_button',
        url: 'hiker://empty#noLoading#@rule=js:$.require("repo").doUpload()',
        extra: { backgroundColor: C.ACC }
      });
    } else {
      d.push({
        col_type: 'rich_text',
        title: '<font color=#8A8F99>在上面的列表里点条目勾选，选好后这里会出现上传按钮</font>',
        extra: { textSize: 13, lineSpacing: 4, lineVisible: false }
      });
    }
    setResult(d);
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

  // keep：仓库清单里已有的同名条目，有就复用它的 id/path，避免同名规则反复生成新文件
  putRule: function (tk, rule, keep) {
    var id = (keep && keep.id) ? String(keep.id) : this.slug(rule.title);
    var file = (keep && keep.path) ? String(keep.path) : ('rules/' + id + '.json');
    var sha = '';
    try {
      var g = String(fetch(this.API + file + '?ref=' + this.BRANCH, { headers: this.AH(tk), timeout: 15000 }) || '');
      var gj = this.J(g);
      if (gj && gj.sha) sha = gj.sha;
    } catch (e) {}
    var payload = {
      message: 'feat: 上传规则 ' + rule.title + '（App 内上传）',
      content: base64Encode(JSON.stringify(rule)).replace(/\s/g, ''),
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
      return { err: '网络错误:' + String((e2 && e2.message) || e2), id: id, path: file };
    }
    var rj = this.J(res);
    if (rj && rj.commit && rj.commit.sha) return { err: '', id: id, path: file };
    return { err: (rj && rj.message) ? String(rj.message) : ('HTTP 异常 ' + res.slice(0, 80)), id: id, path: file };
  },

  // 取 index.json 的 sha + 原文，给 putIndex 省掉一次 GET
  indexRaw: function (tk) {
    try {
      var v = this.J(fetch(this.API + 'index.json?ref=' + this.BRANCH, { headers: this.AH(tk), timeout: 15000 }));
      if (v && v.sha) {
        return { sha: v.sha, txt: base64Decode(String(v.content || '').replace(/\s/g, '')) };
      }
    } catch (e) {}
    return null;
  },

  putIndex: function (tk, entries, pre) {
    var gj = null;
    var txt = '';
    if (pre && pre.sha) {
      gj = pre;
      txt = String(pre.txt || '');
    } else {
      var g = '';
      try {
        g = String(fetch(this.API + 'index.json?ref=' + this.BRANCH, { headers: this.AH(tk), timeout: 15000 }) || '');
      } catch (e) {
        return 'index.json 读取失败:' + String((e && e.message) || e);
      }
      gj = this.J(g);
      if (!gj) return 'index.json 不是合法 JSON';
      if (!gj.sha) return '没有 index.json 的写权限（检查 Token 权限）';
      try { txt = base64Decode(String(gj.content || '').replace(/\s/g, '')); } catch (e3) { return 'index.json 解码失败'; }
    }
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
    var res = '';
    try {
      res = String(fetch(this.API + 'index.json', {
        method: 'PUT',
        headers: this.AH(tk),
        body: JSON.stringify({
          message: 'chore: index.json 同步 ' + entries.length + ' 条（App 内上传）',
          content: base64Encode(JSON.stringify(idx, null, 2) + '\n').replace(/\s/g, ''),
          branch: this.BRANCH,
          sha: gj.sha
        }),
        timeout: 30000
      }) || '');
    } catch (e5) {
      return '写 index.json 失败:' + String((e5 && e5.message) || e5);
    }
    var rj = this.J(res);
    if (rj && rj.commit && rj.commit.sha) return '';
    return (rj && rj.message) ? String(rj.message) : ('HTTP 异常 ' + res.slice(0, 80));
  },

  doUpload: function () {
    var d = [];
    var tk = this.token();
    var sel = [];
    try { sel = JSON.parse(String(getItem('up_sel', '[]') || '[]')); } catch (e) { sel = []; }

    if (!tk || !sel.length) {
      d.push({
        col_type: 'rich_text',
        title: '<font color=#FF5D50>▍</font><b>没开工</b><br><font color=#8A8F99>' + (!tk ? '还没填 Token' : '还没勾选规则') + '</font>',
        extra: { textSize: 15, lineSpacing: 5, lineVisible: false }
      });
      d.push({ title: '← 回上传页', col_type: 'flex_button', url: 'hiker://page/upload#noHistory#' });
      setResult(d);
      return;
    }

    // 一次只处理 BATCH 条：海阔的 JS 有执行时限，勾二三十条一口气跑会被半路掐断，
    // 表现就是「文件传上去了，index.json 没写」，仓库里就看不到。
    var BATCH = 3;
    var all = this.installed();
    var batch = sel.slice(0, BATCH);
    var rest = sel.slice(BATCH);

    // 清单里已有同名条目就复用它的文件，避免同名规则越传越多份
    var raw0 = this.indexRaw(tk);
    var byTitle = {};
    try {
      var ix0 = raw0 ? JSON.parse(raw0.txt) : null;
      if (ix0 && ix0.rules) {
        for (var b = 0; b < ix0.rules.length; b++) {
          var e0 = ix0.rules[b] || {};
          if (e0.title) byTitle[String(e0.title)] = e0;
        }
      }
    } catch (e1) {}

    var done = [];
    var fails = [];
    for (var i = 0; i < batch.length; i++) {
      var raw = null;
      for (var j = 0; j < all.length; j++) {
        if (String(all[j].title) === batch[i]) { raw = all[j]; break; }
      }
      if (!raw) { fails.push(batch[i] + '：本机没找到'); continue; }
      var clean = this.clean(raw);
      var r = this.putRule(tk, clean, byTitle[String(clean.title)]);
      if (!r.err) {
        done.push({ id: r.id, title: clean.title, group: String(clean.group || 'App上传'), type: String(clean.type || 'video'), version: clean.version, path: r.path });
      } else {
        var hint = r.err;
        if (/Bad credentials/i.test(hint)) hint = 'Token 无效';
        else if (/Not Found|404/.test(hint)) hint = 'Token 没有该仓库写权限';
        else if (/rate limit/i.test(hint)) hint = 'API 限流，等会儿再试';
        fails.push(clean.title + '：' + hint);
      }
    }

    var idxErr = '';
    if (done.length) {
      var today = this.today();
      var entries = [];
      for (var n = 0; n < done.length; n++) {
        entries.push({
          id: done[n].id, title: done[n].title, group: done[n].group, type: done[n].type,
          version: done[n].version, desc: 'App 内上传', path: done[n].path, src_dir: 'src/', updated: today
        });
      }
      idxErr = this.putIndex(tk, entries, raw0);
    }

    try { setItem('up_sel', JSON.stringify(rest)); } catch (e7) {}

    var okColor = done.length ? C.OK : C.ACC;
    d.push({
      col_type: 'rich_text',
      title: '<font color=' + okColor + '>▍</font><b>上传结果</b><br>'
        + '<font color=' + okColor + '><b>成功 ' + done.length + ' 条</b></font>'
        + (fails.length ? '  <font color=#FF5D50>失败 ' + fails.length + ' 条</font>' : '')
        + (rest.length ? '  <font color=#5A8EE0>还剩 ' + rest.length + ' 条</font>' : '')
        + '<br><font color=#8A8F99>' + (idxErr ? ('清单没写进去：' + this.esc(idxErr)) : (done.length ? '清单已同步，回「仓库」刷新即可看到' : '没有条目写入')) + '</font>',
      extra: { textSize: 15, lineSpacing: 5, lineVisible: false }
    });

    for (var d1 = 0; d1 < done.length; d1++) {
      d.push({
        title: HQ + '<font color=#2FB344>✔</font> <b>' + this.esc(done[d1].title) + '</b>',
        desc: done[d1].path,
        col_type: 'text_1'
      });
    }
    for (var d2 = 0; d2 < fails.length; d2++) {
      d.push({
        title: HQ + '<font color=#FF5D50>✘</font> ' + this.esc(fails[d2]),
        col_type: 'text_1'
      });
    }

    d.push({ col_type: 'line' });
    if (rest.length) {
      d.push({
        title: '▶ 继续传剩下的 ' + rest.length + ' 条',
        col_type: 'flex_button',
        url: 'hiker://empty#noLoading#@rule=js:$.require("repo").doUpload()',
        extra: { backgroundColor: C.ACC }
      });
    }
    d.push({ title: '→ 回仓库看', col_type: 'flex_button', url: 'hiker://page/main#noHistory#', extra: { backgroundColor: C.BRAND } });
    d.push({ title: '← 回上传页改选', col_type: 'flex_button', url: 'hiker://page/upload#noHistory#' });
    setResult(d);
  },

  // 修复清单：把 rules/ 目录里存在、但 index.json 没登记的文件补进去
  repair: function () {
    var d = [];
    var tk = this.token();
    if (!tk) {
      d.push({
        col_type: 'rich_text',
        title: '<font color=#FF5D50>▍</font><b>需要 Token</b><br><font color=#8A8F99>先回「管理」把 Token 填上</font>',
        extra: { textSize: 15, lineSpacing: 5, lineVisible: false }
      });
      d.push({ title: '← 回管理', col_type: 'flex_button', url: 'hiker://page/admin#noHistory#', extra: { backgroundColor: C.BRAND } });
      setResult(d);
      return;
    }

    var idxRaw = this.indexRaw(tk);
    if (!idxRaw) {
      d.push({
        col_type: 'rich_text',
        title: '<font color=#FF5D50>▍</font><b>读不到仓库清单</b><br><font color=#8A8F99>网络或 Token 有问题，稍后重试</font>',
        extra: { textSize: 15, lineSpacing: 5, lineVisible: false }
      });
      d.push({ title: '← 回管理', col_type: 'flex_button', url: 'hiker://page/admin#noHistory#', extra: { backgroundColor: C.BRAND } });
      setResult(d);
      return;
    }

    var todo = [];
    try { todo = JSON.parse(String(getItem('repair_todo', '[]') || '[]')); } catch (e) { todo = []; }

    if (!todo.length) {
      // 第一趟：列目录 + 读清单，算出待补的文件
      var files = this.J(fetch(this.API + 'rules?ref=' + this.BRANCH, { headers: this.AH(tk), timeout: 20000 }));
      if (!files || !files.length) {
        d.push({
          col_type: 'rich_text',
          title: '<font color=#FF5D50>▍</font><b>没读到 rules/ 目录</b><br><font color=#8A8F99>网络或 Token 有问题，稍后重试</font>',
          extra: { textSize: 15, lineSpacing: 5, lineVisible: false }
        });
        d.push({ title: '← 回管理', col_type: 'flex_button', url: 'hiker://page/admin#noHistory#' });
        setResult(d);
        return;
      }
      var idxR = null;
      try { idxR = JSON.parse(idxRaw.txt); } catch (e0) { idxR = null; }
      if (!idxR) { idxR = { rules: [] }; }
      var known = {};
      for (var k = 0; k < (idxR.rules || []).length; k++) {
        known[String((idxR.rules[k] || {}).path || '')] = 1;
      }
      for (var f = 0; f < files.length; f++) {
        var fn = String((files[f] || {}).name || '');
        if (!fn || fn.slice(-5) !== '.json') continue;
        if (!known['rules/' + fn]) todo.push(fn);
      }
      if (!todo.length) {
        d.push({
          col_type: 'rich_text',
          title: '<font color=#2FB344>▍</font><b>清单是齐的</b><br><font color=#8A8F99>rules/ 里每个文件都在清单里登记过了</font>',
          extra: { textSize: 15, lineSpacing: 5, lineVisible: false }
        });
        d.push({ title: '← 回管理', col_type: 'flex_button', url: 'hiker://page/admin#noHistory#', extra: { backgroundColor: C.BRAND } });
        setResult(d);
        return;
      }
      try { setItem('repair_todo', JSON.stringify(todo)); } catch (e2) {}
    }

    var BATCH = 4;
    var batch = todo.slice(0, BATCH);
    var rest = todo.slice(BATCH);
    var entries = [];
    var bad = [];
    var today = this.today();
    for (var i = 0; i < batch.length; i++) {
      var name = batch[i];
      var path = 'rules/' + name;
      var raw = this.J(fetch(this.API + path + '?ref=' + this.BRANCH, { headers: this.AH(tk), timeout: 20000 }));
      if (!raw || !raw.content) { bad.push(name + '：读不到'); continue; }
      var txt = '';
      try { txt = base64Decode(String(raw.content).replace(/\s/g, '')); } catch (e3) { txt = ''; }
      var rule = null;
      try { rule = JSON.parse(txt); } catch (e4) { rule = null; }
      if (!rule) { bad.push(name + '：不是合法规则 JSON'); continue; }
      var id = name.replace(/\.json$/, '');
      entries.push({
        id: id,
        title: String(rule.title || id),
        group: String(rule.group || 'App上传'),
        type: String(rule.type || 'video'),
        version: Number(rule.version) || 1,
        desc: String(rule.desc || 'App 内上传'),
        path: path,
        src_dir: 'src/',
        updated: today
      });
    }

    var idxErr = entries.length ? this.putIndex(tk, entries, idxRaw) : '';
    try { setItem('repair_todo', JSON.stringify(rest)); } catch (e5) {}

    var color = entries.length ? C.OK : C.ACC;
    d.push({
      col_type: 'rich_text',
      title: '<font color=' + color + '>▍</font><b>修复清单</b><br>'
        + '<font color=' + color + '>补登记 ' + entries.length + ' 条</font>'
        + (bad.length ? '  <font color=#FF5D50>跳过 ' + bad.length + ' 条</font>' : '')
        + (rest.length ? '  <font color=#5A8EE0>还剩 ' + rest.length + ' 个文件</font>' : '  <font color=#8A8F99>全部处理完</font>')
        + (idxErr ? ('<br><font color=#FF5D50>清单没写进去：' + this.esc(idxErr) + '</font>') : ''),
      extra: { textSize: 15, lineSpacing: 5, lineVisible: false }
    });

    for (var d1 = 0; d1 < entries.length; d1++) {
      d.push({
        title: HQ + '<font color=#2FB344>＋</font> <b>' + this.esc(entries[d1].title) + '</b>',
        desc: entries[d1].path,
        col_type: 'text_1'
      });
    }
    for (var d2 = 0; d2 < bad.length; d2++) {
      d.push({
        title: HQ + '<font color=#FF5D50>✘</font> ' + this.esc(bad[d2]),
        col_type: 'text_1'
      });
    }

    d.push({ col_type: 'line' });
    if (rest.length) {
      d.push({
        title: '▶ 继续修复（剩 ' + rest.length + ' 个）',
        col_type: 'flex_button',
        url: 'hiker://empty#noLoading#@rule=js:$.require("repo").repair()',
        extra: { backgroundColor: C.ACC }
      });
    }
    d.push({ title: '→ 回仓库看', col_type: 'flex_button', url: 'hiker://page/main#noHistory#', extra: { backgroundColor: C.BRAND } });
    d.push({ title: '← 回管理', col_type: 'flex_button', url: 'hiker://page/admin#noHistory#' });
    setResult(d);
  }
};

$.exports = R;
};

// ---------------------------------------------------------------- 顶层规则

module.exports = Object.assign({}, META, {
  url: 'hiker://empty',
  find_rule: () => {
    $.require('repo').home();
  },
  detail_col_type: 'text_1',
  detail_find_rule: () => {
    $.require('repo').home();
  },
  sdetail_col_type: 'text_1',
  sdetail_find_rule: () => {
    $.require('repo').home();
  },
  pages: [
    { name: '引擎', path: 'repo', col_type: 'text_1', code: ENGINE },
    { name: '仓库', path: 'main', col_type: 'text_1', code: () => {
      $.require('repo').home();
    } },
    { name: '管理', path: 'admin', col_type: 'text_1', code: () => {
      $.require('repo').admin();
    } },
    { name: '上传', path: 'upload', col_type: 'text_1', code: () => {
      $.require('repo').upload();
    } },
    { name: '删除', path: 'del', col_type: 'text_1', code: () => {
      $.require('repo').del();
    } }
  ]
});