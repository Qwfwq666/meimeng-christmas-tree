# 美萌圣诞树

一棵悬在冰湖上的互动圣诞树。拖动可以看见树背后的灯串，点开相框可以读贺卡。左侧滚动展示绘制灯串、树、极光和星星的代码。

**[下载单文件网页](https://github.com/Qwfwq666/meimeng-christmas-tree/raw/refs/heads/main/index.html)**，用 Edge 或 Chrome 打开。网页已内嵌运行所需的资源，可以离线使用。

![极光、雪山和冰面上的美萌圣诞树](preview.png)

## 做一张自己的圣诞贺卡

1. 打开「相册」，选择最多九张照片替换默认贺卡。
2. 在右上角的「场景设置」中写下祝福语，选择配色，调整飘雪和灯光。
3. 点击「保存为新网页」。下载的 HTML 包含选中的照片和祝福，分享前请确认内容。

照片只在浏览器本地处理。音乐和摄像头手势都由你手动开启。不开摄像头也可以用鼠标或触屏旋转、缩放和查看相框。

## 修改源码

直接打开 `index.html` 无需安装依赖。修改 `src/` 中的文件后，可用 Node.js 和 npm 在仓库根目录运行以下命令，重新生成网页。

```sh
cd src
npm ci
npm run build
```

页面内附 Three.js、Playfair Display、MediaPipe Tasks Vision 和 Hand Landmarker 的许可说明。
