# Vault Doctor 小红书图文套装

## 文件

- `copy.md`：3 篇可直接发布的标题、正文、图片顺序、话题与评论区文案。
- `output/`：19 张成图，全部为 1080×1440（3:4）。
  - `p1-01` 至 `p1-06`：库体检
  - `p2-01` 至 `p2-07`：图片瘦身
  - `p3-01` 至 `p3-06`：关联笔记
  - `contact-p1.png` 至 `contact-p3.png`：三组缩略预览
- `index.html`：卡片源文件，沿用 guizang-social-card-skill 的 Swiss 模板与 IKB 主题。
- `render-edge.mjs`：使用本机 Edge 渲染，不联网、不依赖 Playwright 下载浏览器。
- `assets/`：README 实拍截图的原图与裁切图，均来自 `docs/images/` 的演示库截图。

## 重新渲染

在项目根目录执行：

```powershell
node docs\marketing\xiaohongshu\render-edge.mjs
```

## 注意

- 截图是 `vault-doctor-demo` 演示库，只含虚构示例。
- 88.4% / 88.5% 是演示图的实际结果，文案里已标注“演示库示例”。
- 发布前可按账号语气微调正文，但不要删除“桌面端、Obsidian 1.13+、演示数据”这些限定。
