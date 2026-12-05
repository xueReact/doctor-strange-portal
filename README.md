# 双手开天地 · 神明指尖 · 魔导秘典

三款基于 Three.js + MediaPipe Hands 的 Web 3D 双手体感手势游戏。

## 在线体验

- **游戏入口大厅**：https://xuereact.github.io/doctor-strange-portal/
- **双手开天地**（悬戒任意门 · 多维世界 · 18 招体感手势）：https://xuereact.github.io/doctor-strange-portal/portal.html
- **神明指尖**（五元素蓄势施法 · 可破坏古神试炼场 · 奇异博士时光回溯）：https://xuereact.github.io/doctor-strange-portal/magic-world.html
- **魔导秘典**（3D 拟真弯曲翻书魔法书 · 左手正反翻页 · 右手握笔魔杖点射）：https://xuereact.github.io/doctor-strange-portal/grimoire.html

## 项目结构

```text
├── index.html                    # 极简双游戏入口页
├── portal.html                   # 《双手开天地》入口
├── magic-world.html              # 《神明指尖》入口
├── gesture-library.html          # 《双手开天地》独立手势速查库
├── game.js / scenes.js / ...     # 《双手开天地》核心模块
├── magic-world.js / magic-scene.js / magic-particles-cinematic.js / ...  # 《神明指尖》核心模块
├── hands3d.js / pbr-kit.js       # 公共 3D 第一人称手部与材质工具
└── assets/                       # Three.js、Draco、MediaPipe、3D 模型与 HDRI 资源
```

## 本地运行

Windows 双击 `start-game.bat`，macOS / Linux 执行 `./start-game.sh`，或在项目目录启动任意静态服务后访问 `index.html`。
