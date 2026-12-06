# 水痕留声

面向家庭节水的互动网页。访客可以估算日常用水多流掉的水量，比较提早关水的效果，再分别体验 p5.js 水滴水纹和 FORMLESS 液流牵引。

## 打开项目

直接用浏览器打开 `dist/index.html`，即可离线体验年度估算、水滴水纹和鼠标液流。摄像头模式需要浏览器授权，并通过 HTTPS 或本机 HTTP 服务打开。

在项目根目录运行以下命令，再打开 `http://localhost:8000`：

```bash
python -m http.server 8000 --directory dist
```

## 源码结构

- `dist/index.html` 和 `dist/styles.css` 是页面与样式。
- `dist/annual.js` 负责年度用水估算和图表。
- `dist/sketch.js` 是 p5.js 水滴与水纹动画。
- `src/fluid-experience.ts` 和 `src/formless/` 是液流、手势与渲染源码。
- `dist/` 包含可运行产物和本地运行所需的资源。手势真机权限取决于浏览器。

修改液流 TypeScript 后，可以在项目根目录用固定版本的 esbuild 重新生成浏览器脚本：

```bash
npx --yes --package=esbuild@0.25.12 esbuild src/fluid-experience.ts --bundle --format=iife --platform=browser --target=es2022 --loader:.frag=text --outfile=dist/fluid.js
```

用水公开数据来自 [美国环保署 WaterSense](https://www.epa.gov/watersense/statistics-and-facts)。估算器的流量是演示设定。第三方组件说明在 `dist/vision/THIRD-PARTY-NOTICES.md`。

