# hiker-rules · 海阔视界规则仓库

把自己的海阔视界（HikerView）小程序规则放在这里，配合「规则仓库」小程序在线读取、一键复制导入口令。

## 目录结构

```
index.json            规则清单（小程序读这个）
rules/<id>.json       规则本体（海阔「导入规则」用的 JSON）
```

## 现有规则

| id | 名称 | 类型 | 说明 |
| --- | --- | --- | --- |
| jianpian | 荐片影视 | video | 荐片影视（jianpian.tv）：首页/分类/排序/分页、搜索、详情线路选集、播放 |

## 加一条新规则

1. 把构建好的规则 JSON 放进 `rules/，文件名用英文 id，例如 `rules/mysite.json`。
2. 在 `index.json` 的 `rules` 数组里追加一条：

```json
{
  "id": "mysite",
  "title": "我的站点",
  "group": "AI生成",
  "type": "video",
  "version": 1,
  "desc": "一句话说明",
  "path": "rules/mysite.json",
  "updated": "2026-12-16"
}
```

3. 提交后，在手机打开「规则仓库」点「检查更新」，新规则就出现了，点进去复制口令即可导入。

## 国内访问

`raw.githubusercontent.com` 在国内常被墙，所以小程序按下面顺序轮询，谁通用谁，并把成功的地址记在本地：

1. `https://gh-proxy.com/https://raw.githubusercontent.com/zlk1216/hiker-rules/main/`
2. `https://ghproxy.net/https://raw.githubusercontent.com/zlk1216/hiker-rules/main/`
3. `https://raw.githubusercontent.com/zlk1216/hiker-rules/main/`
4. `https://cdn.jsdelivr.net/gh/zlk1216/hiker-rules@main/`

## 免责声明

仓库内规则仅用于个人学习与技术研究，所有内容版权归原站点所有。
