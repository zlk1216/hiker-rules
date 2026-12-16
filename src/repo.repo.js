var R = {
  OWNER: 'zlk1216',
  REPO: 'hiker-rules',
  BRANCH: 'main',
  GH: 'https://github.com/zlk1216/hiker-rules',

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

  home: function () {
    var out = [];
    var res = this.text('index.json');
    var idx = null;
    if (res.text) {
      try { idx = JSON.parse(res.text); } catch (e) { idx = null; }
    }

    if (!idx) {
      out.push({
        title: '仓库读取失败',
        desc: '点一下重试（会自动换加速地址再试）',
        url: 'refresh://',
        col_type: 'text_2'
      });
      out.push({ title: '打开 GitHub 仓库', desc: 'https://github.com/zlk1216/hiker-rules', url: this.GH, col_type: 'text_3' });
      setResult(out);
      return;
    }

    out.push({
      title: String(idx.name || '规则仓库'),
      desc: String(idx.desc || '') + '\n更新：' + String(idx.updated || '') + '　共 ' + ((idx.rules || []).length) + ' 条规则',
      url: 'javascript:;',
      col_type: 'text_1',
      extra: { id: 'rp_head' }
    });
    out.push({ title: '↻ 检查更新', desc: '重新拉取清单', url: 'refresh://', col_type: 'text_3' });

    var list = idx.rules || [];
    for (var i = 0; i < list.length; i++) {
      var it = list[i] || {};
      out.push({
        title: String(it.title || '未命名') + '  <small><font color="#999999">v' + (it.version || 0) + '</font></small>',
        desc: (it.group ? it.group + ' · ' : '') + String(it.desc || ''),
        url: 'hiker://page/info#noHistory#',
        col_type: 'text_2',
        extra: {
          id: 'rp_' + String(it.id || i),
          p: String(it.path || ''),
          k: String(it.kouling || ''),
          t: String(it.title || ''),
          g: String(it.group || ''),
          v: it.version || 0,
          u: it.updated || ''
        }
      });
    }

    if (!list.length) {
      out.push({ title: '仓库里还没有规则', desc: '往 rules/ 里丢 json，再改 index.json', url: 'javascript:;', col_type: 'text_3' });
    }

    out.push({ title: '仓库地址', desc: this.GH + '\n改规则只要往仓库里推文件，这里刷新就能看到', url: this.GH, col_type: 'text_3' });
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
    var klLen = 0;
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
    klLen = kl.length;

    if (kl) {
      out.push({
        title: '① 复制导入口令（推荐）',
        desc: '点一下复制，回到海阔首页粘贴导入　' + klLen + ' 字符',
        url: $('').lazyRule(function (txt) {
          copy(txt);
          toast('口令已复制，去首页粘贴导入');
          return 'hiker://empty';
        }, kl),
        col_type: 'text_2',
        extra: { id: 'rpi_kl' }
      });
    } else {
      out.push({ title: '① 口令生成失败', desc: '规则 JSON 没取到或不是合法 JSON，点一下重试', url: 'refresh://', col_type: 'text_3' });
    }

    var jUrl = '';
    if (jPath) {
      var lastBase = '';
      try { lastBase = String(getItem('repo_base', '') || ''); } catch (e8) {}
      jUrl = (lastBase || this.BASES[0]) + jPath;
      if (!jText) out.push({ title: '规则 JSON 读取失败', desc: '点一下重试', url: 'refresh://', col_type: 'text_3' });
    }

    if (jUrl) {
      out.push({
        title: '② 复制 JSON 直链',
        desc: '海阔「导入规则」支持从链接导入时用',
        url: $('').lazyRule(function (u) {
          copy(u);
          toast('链接已复制');
          return 'hiker://empty';
        }, jUrl),
        col_type: 'text_2',
        extra: { id: 'rpi_json' }
      });
      out.push({ title: '③ 在线预览规则 JSON', desc: jUrl, url: jUrl, col_type: 'text_3' });
    }

    out.push({
      title: '④ 仓库主页',
      desc: this.GH,
      url: this.GH,
      col_type: 'text_3'
    });

    out.push({
      title: '导入后怎么用',
      desc: '导入成功后，规则会以「' + title + '」的名字出现在顶部 tab（分组 ' + (p.g || '工具') + '）。\n'
        + '以后仓库更新了，回到「规则仓库」点「检查更新」，再复制新口令覆盖导入即可。',
      url: 'javascript:;',
      col_type: 'text_3'
    });

    setResult(out);
  }
};

$.exports = R;
