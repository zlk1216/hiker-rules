var JP = {
  API: 'https://www.jianpian.tv/api/jp',
  SITE: 'https://www.jianpian.tv',
  UA: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
  KINDS: { movie: '电影', series: '剧集', anime: '动漫', variety: '综艺', documentary: '纪录片' },

  dev: function () {
    var d = '';
    try { d = String(getItem('jp_dev', '')); } catch (e) { d = ''; }
    if (d && d.length >= 32) return d;
    var hex = '0123456789abcdef';
    var pick = function (n) {
      var s = '';
      for (var i = 0; i < n; i++) s += hex.charAt(Math.floor(Math.random() * 16));
      return s;
    };
    d = pick(8) + '-' + pick(4) + '-4' + pick(3) + '-a' + pick(3) + '-' + pick(12);
    try { setItem('jp_dev', d); } catch (e2) {}
    return d;
  },

  headers: function (isJson) {
    var h = {
      'User-Agent': this.UA,
      'Accept': 'application/json',
      'Accept-Encoding': 'identity',
      'Referer': this.SITE + '/',
      'X-Device-ID': this.dev()
    };
    if (isJson) h['Content-Type'] = 'application/json';
    return h;
  },

  get: function (path) {
    var raw = fetch(this.API + path, { headers: this.headers(), timeout: 15000 });
    var s = String(raw || '');
    if (!s) throw new Error('接口返回空');
    return JSON.parse(s);
  },

  post: function (path, obj) {
    var raw = fetch(this.API + path, {
      method: 'POST',
      headers: this.headers(true),
      body: JSON.stringify(obj),
      timeout: 20000
    });
    var s = String(raw || '');
    if (!s) throw new Error('接口返回空');
    return JSON.parse(s);
  },

  category: function () {
    var c = '';
    try { c = String(MY_CLASS_URL || ''); } catch (e) { c = ''; }
    var m = c.match(/[?&]c=([a-z_]+)/);
    if (m) c = m[1];
    c = String(c).replace(/[^a-z_]/g, '');
    if (!this.KINDS[c]) c = 'movie';
    return c;
  },

  sort: function () {
    var s = '';
    try { s = String(getMyVar('jp_sort', 'latest')); } catch (e) { s = 'latest'; }
    if (s === 'latest' || s === 'popular' || s === 'score') return s;
    return 'latest';
  },

  listUrl: function (cursor) {
    var q = '?category=' + encodeURIComponent(this.category()) + '&page_size=18&sort=' + this.sort();
    if (cursor !== null && cursor !== undefined && cursor !== '') q += '&cursor=' + encodeURIComponent(String(cursor));
    return '/catalog/works' + q;
  },

  listPage: function (pageNo) {
    var key = this.category() + '|' + this.sort();
    var store = { key: key, list: [] };
    try {
      var raw = String(getItem('jp_cursor', '') || '');
      if (raw) {
        var o = JSON.parse(raw);
        if (o && o.key === key && o.list && o.list.length) store = o;
      }
    } catch (e) { store = { key: key, list: [] }; }
    if (store.key !== key) store = { key: key, list: [] };

    if (pageNo <= 1) {
      var first = this.get(this.listUrl(null));
      if (typeof first.next_cursor === 'number') {
        store.list = [first.next_cursor];
        try { setItem('jp_cursor', JSON.stringify(store)); } catch (e1) {}
      }
      return first;
    }

    var guard = 0;
    var last = store.list.length ? store.list[store.list.length - 1] : null;
    while (store.list.length < pageNo - 1 && guard < 10) {
      guard++;
      var r = this.get(this.listUrl(last));
      if (typeof r.next_cursor !== 'number') break;
      store.list.push(r.next_cursor);
      last = r.next_cursor;
    }
    try { setItem('jp_cursor', JSON.stringify(store)); } catch (e2) {}
    var idx = pageNo - 2;
    if (idx < 0 || idx >= store.list.length) return { items: [] };
    return this.get(this.listUrl(store.list[idx]));
  },

  card: function (it) {
    var bits = [];
    if (it.year) bits.push(String(it.year));
    if (it.remarks) bits.push(String(it.remarks));
    else if (it.area) bits.push(String(it.area));
    var desc = bits.join(' · ');
    var sc = Number(it.score);
    if (sc > 0) desc += '　★' + sc.toFixed(1);
    return {
      title: String(it.title || ''),
      desc: desc,
      pic_url: String(it.poster_url || ''),
      url: 'hiker://empty?id=' + it.id + '#immersiveTheme#',
      col_type: 'movie_3',
      extra: { id: 'jp_' + it.id }
    };
  },

  sorts: function (out) {
    var cur = this.sort();
    var opts = [['latest', '最新'], ['popular', '最热'], ['score', '高分']];
    for (var i = 0; i < opts.length; i++) {
      var on = opts[i][0] === cur;
      out.push({
        title: on ? '‘‘’’<b><font color="#FF5D50">' + opts[i][1] + '</font></b>' : opts[i][1],
        col_type: 'scroll_button',
        url: $('#noLoading#').lazyRule(function (k) {
          putMyVar('jp_sort', k);
          refreshPage(false);
          return 'hiker://empty';
        }, opts[i][0]),
        extra: { backgroundColor: on ? '#20FA7298' : '' }
      });
    }
  },

  home: function () {
    var pageNo = parseInt(MY_PAGE, 10);
    if (!pageNo || pageNo < 1) pageNo = 1;
    var out = [];
    if (pageNo === 1) {
      try { this.sorts(out); } catch (e0) {}
    }
    var data = null, err = '';
    try { data = this.listPage(pageNo); } catch (e) { err = String((e && e.message) || e); }
    var items = (data && data.items) || [];
    for (var i = 0; i < items.length; i++) {
      try { out.push(this.card(items[i])); } catch (e2) {}
    }
    if (!items.length) {
      out.push({
        title: err ? ('加载失败：' + err) : '没有更多了',
        desc: err ? '点一下重试' : ('第 ' + pageNo + ' 页'),
        url: err ? 'refresh://' : 'toast://已经到底了',
        col_type: 'text_2'
      });
    }
    setResult(out);
  },

  search: function () {
    var kw = '';
    try { kw = String(MY_KEYWORD || ''); } catch (e) {}
    if (!kw) {
      var m = String(MY_URL || '').match(/[?&]kw=([^&]*)/);
      if (m) { try { kw = decodeURIComponent(m[1]); } catch (e1) { kw = m[1]; } }
    }
    kw = String(kw).replace(/^\s+|\s+$/g, '');
    if (!kw || kw === '**') {
      setResult([{ title: '输入关键词后回车', desc: '搜电影 / 剧集 / 动漫 / 综艺 / 纪录片', url: 'toast://请输入关键词', col_type: 'text_2' }]);
      return;
    }
    var pageNo = parseInt(MY_PAGE, 10);
    if (!pageNo || pageNo < 1) pageNo = 1;
    var data = null, err = '';
    try {
      data = this.get('/search?page_size=50&page=' + pageNo + '&q=' + encodeURIComponent(kw));
    } catch (e) { err = String((e && e.message) || e); }
    var items = (data && data.items) || [];
    var out = [];
    for (var i = 0; i < items.length; i++) {
      try { out.push(this.card(items[i])); } catch (e2) {}
    }
    if (!items.length) {
      out.push({
        title: err ? ('搜索失败：' + err) : ('没搜到「' + kw + '」'),
        desc: err ? '点一下重试' : '换个关键词试试',
        url: err ? 'refresh://' : 'toast://换个词试试',
        col_type: 'text_2'
      });
    }
    setResult(out);
  },

  desc: function (out, text) {
    var s = String(text || '').replace(/\s+/g, ' ').replace(/&nbsp;/g, ' ').replace(/^\s+|\s+$/g, '');
    if (!s) return;
    var num = 90;
    var full = '　　' + s;
    var short = s.length > num ? '　　' + s.substring(0, num) : full;
    var head = '<b><font color="#098AC1">∷剧情简介　</font></b>';
    var title = head;
    if (s.length > num) {
      var fn = '((dc,sdc,m,cs)=>{'
        + 'var show=storage0.getItem(m,"0");'
        + 'var title=findItem(m).title;'
        + 'var re=/(<\\/small><br>.*?>).+/g;'
        + 'var exp="展开:";var ret="收起:";'
        + 'if(show=="1"){'
        + 'updateItem(m,{title:title.replace(ret,exp).replace(re,"$1"+sdc+"</small>")});'
        + 'storage0.setItem(m,"0");'
        + '}else{'
        + 'updateItem(m,{title:title.replace(exp,ret).replace(re,"$1"+dc+"</small>")});'
        + 'storage0.setItem(m,"1");'
        + '}'
        + 'return "hiker://empty";})';
      var args = '(' + JSON.stringify(full) + ',' + JSON.stringify(short) + ',"jpd",{"show":"black","hide":"grey"})';
      title += "<small><a style='text-decoration:none;' href='#noLoading#@lazyRule=.js:" + fn + args + "'>展开:</a></small>";
    }
    title += '<br><font color="grey">' + short + '</small>';
    out.push({
      title: title,
      col_type: 'rich_text',
      url: 'javascript:;',
      extra: { id: 'jpd', lineSpacing: 6, textSize: 15, lineVisible: false }
    });
  },

  detail: function () {
    var id = '';
    var m = String(MY_URL || '').match(/[?&]id=(\d+)/);
    if (m) id = m[1];
    if (!id) {
      try { id = String(getParam('id', '')); } catch (e0) {}
    }
    if (!id) {
      setResult([{ title: '缺少作品 ID', desc: '返回上一页重新点一次', url: 'toast://缺少作品ID', col_type: 'text_2' }]);
      return;
    }

    var w = null, mf = null, err = '';
    try { w = this.get('/works/' + id); } catch (e) { err = String((e && e.message) || e); }
    try { mf = this.get('/works/' + id + '/playback-manifest'); } catch (e1) {}

    var out = [];
    if (w) {
      var meta = [];
      if (this.KINDS[w.kind]) meta.push(this.KINDS[w.kind]);
      if (w.year) meta.push(String(w.year));
      if (w.area) meta.push(String(w.area));
      if (w.language) meta.push(String(w.language));
      var lines = [];
      if (meta.length) lines.push(meta.join(' · '));
      if (w.remarks) lines.push('状态：' + w.remarks);
      var acts = [], dirs = [], cr = w.credits || [];
      var junk = { '': 1, '无': 1, '-': 1, '未知': 1, '佚名': 1 };
      for (var i = 0; i < cr.length; i++) {
        var nm = String(cr[i].name || '').replace(/^\s+|\s+$/g, '');
        if (junk[nm]) continue;
        if (cr[i].role === 'actor' && acts.length < 6) acts.push(nm);
        else if (cr[i].role === 'director') dirs.push(nm);
      }
      if (acts.length) lines.push('主演：' + acts.join(' / '));
      if (dirs.length) lines.push('导演：' + dirs.join(' / '));
      var poster = String(w.poster_url || '');
      out.push({
        title: String(w.title || ''),
        desc: lines.join('\n'),
        pic_url: poster,
        url: poster ? (poster + '#.jpg#') : 'javascript:;',
        col_type: 'movie_1_vertical_pic_blur',
        extra: { gradient: true, id: 'jp_work_' + id }
      });
      try { this.desc(out, w.summary); } catch (e2) {}
    }

    var allLines = (mf && mf.lines) || [];
    var defLine = '';
    var maxCnt = -1;
    for (var di = 0; di < allLines.length; di++) {
      if (allLines[di].entitlement_required) continue;
      var cnt = Number(allLines[di].episode_count) || 0;
      if (cnt > maxCnt) { maxCnt = cnt; defLine = String(allLines[di].key); }
    }
    if (!defLine && allLines.length) defLine = String(allLines[0].key);
    var cur = '';
    try { cur = String(getMyVar('jp_line_' + id, '')); } catch (e3) {}
    if (!cur) cur = defLine;
    var lineObj = null;
    for (var li = 0; li < allLines.length; li++) {
      if (String(allLines[li].key) === cur) lineObj = allLines[li];
    }
    if (!lineObj && allLines.length) { lineObj = allLines[0]; cur = String(lineObj.key); }

    if (allLines.length > 1) {
      for (var lj = 0; lj < allLines.length; lj++) {
        var on = String(allLines[lj].key) === cur;
        out.push({
          title: on ? '‘‘’’<b><font color="#FF5D50">' + allLines[lj].name + '</font></b>' : String(allLines[lj].name),
          col_type: 'scroll_button',
          url: $('#noLoading#').lazyRule(function (k, wid) {
            putMyVar('jp_line_' + wid, k);
            refreshPage(false);
            return 'hiker://empty';
          }, String(allLines[lj].key), id),
          extra: { backgroundColor: on ? '#20FA7298' : '' }
        });
      }
    }

    var eps = (mf && mf.episodes) || [];
    if (lineObj && Number(lineObj.episode_count) !== eps.length && cur) {
      try {
        var e2 = this.get('/works/' + id + '/episodes?line_key=' + encodeURIComponent(cur));
        if (e2 && e2.items && e2.items.length) eps = e2.items;
      } catch (e4) {}
    }

    if (eps.length) {
      var ct = 'text_3';
      if (eps.length > 40) ct = 'text_5';
      else if (eps.length > 24) ct = 'text_4';
      var wtitle = w ? String(w.title || '') : '';
      var wposter = w ? String(w.poster_url || '') : '';
      for (var k = 0; k < eps.length; k++) {
        out.push({
          title: String(eps[k].name || ('第' + (k + 1) + '集')),
          col_type: ct,
          url: 'hiker://page/play#noHistory#',
          extra: {
            w: id,
            l: cur,
            i: eps[k].index,
            k: eps[k].key,
            t: wtitle,
            n: String(eps[k].name || ''),
            p: wposter,
            id: 'jp_ep_' + id + '_' + cur + '_' + eps[k].index
          }
        });
      }
    } else if (!w) {
      out.push({ title: '详情加载失败：' + err, desc: '点一下重试', url: 'refresh://', col_type: 'text_2' });
    } else {
      out.push({ title: '暂时没有可用线路', desc: '稍后再试或换一部', url: 'toast://暂无线路', col_type: 'text_2' });
    }

    setResult(out);
  }
};

$.exports = JP;
