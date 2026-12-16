var p = {};
try { p = (typeof MY_PARAMS !== 'undefined' && MY_PARAMS) ? MY_PARAMS : {}; } catch (e) { p = {}; }

var API = 'https://www.jianpian.tv/api/jp';
var UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';
var dev = '';
try { dev = String(getItem('jp_dev', '')); } catch (e1) { dev = ''; }
if (!dev) {
  var hex = '0123456789abcdef';
  var pick = function (n) { var s = ''; for (var i = 0; i < n; i++) s += hex.charAt(Math.floor(Math.random() * 16)); return s; };
  dev = pick(8) + '-' + pick(4) + '-4' + pick(3) + '-a' + pick(3) + '-' + pick(12);
  try { setItem('jp_dev', dev); } catch (e2) {}
}

var wid = parseInt(p.w, 10);
var ei = parseInt(p.i, 10);
if (!ei && ei !== 0) ei = 0;
var ek = String(p.k || '');
var lk = String(p.l || '');
var wtitle = String(p.t || '');
var epName = String(p.n || '');
var poster = String(p.p || '');

var msg = '', src = '', head = wtitle || '播放';

if (!wid) {
  msg = '缺少作品 ID，返回详情页重新进';
} else {
  var body = JSON.stringify({
    episode_index: ei,
    episode_key: ek,
    preferred_line_key: lk,
    work_id: wid
  });
  var raw = '';
  try {
    raw = fetch(API + '/media/access', {
      method: 'POST',
      headers: {
        'User-Agent': UA,
        'Accept': 'application/json',
        'Accept-Encoding': 'identity',
        'Content-Type': 'application/json',
        'Referer': 'https://www.jianpian.tv/',
        'X-Device-ID': dev
      },
      body: body,
      timeout: 20000
    });
  } catch (e3) {
    msg = '请求失败：' + e3;
  }
  if (!msg) {
    var s = String(raw || '');
    if (!s) {
      msg = '接口返回空，换条线路试试';
    } else {
      var o = null;
      try { o = JSON.parse(s); } catch (e4) { msg = '返回内容解析失败'; }
      if (o) {
        src = String(o.url || '');
        if (!src) {
          var code = String(o.code || o.detail || o.title || '');
          if (o.entitlement_required || code.indexOf('entitlement') >= 0) msg = '这条线路要会员权限，换条线路试试';
          else msg = '没取到播放地址' + (code ? '：' + code : '');
        }
      }
    }
  }
}

var out = [];
out.push({
  title: head + (epName ? ' · ' + epName : ''),
  desc: msg ? msg : ('已取到地址（' + lk + '）'),
  pic_url: poster,
  url: 'javascript:;',
  col_type: 'text_1',
  extra: { id: 'jp_play_head' }
});

if (src) {
  out.push({
    title: '▶ 开始播放',
    desc: src.indexOf('.m3u8') > 0 ? 'HLS 直连' : '',
    url: src,
    col_type: 'text_2',
    extra: { id: 'jp_play_' + wid + '_' + ei }
  });
  out.push({ title: '复制播放地址', url: 'copy://' + src, col_type: 'text_3' });
} else {
  out.push({ title: '↻ 重新解析', url: 'refresh://', col_type: 'text_3' });
  out.push({ title: '← 回详情换线路', url: 'back://', col_type: 'text_3' });
}

setResult(out);
