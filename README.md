# 无人机低空反侦平台

基于 **Vue 3 + Vue Router + Vuex + TypeScript + Less + FastAPI** 的教学型低空反侦管理平台。前端通过本地 `/api` 调用 FastAPI，后端以 `backend/data/*.json` 作为本地数据源。

## 已实现功能

- 登录界面：账号、密码、后端生成的图片验证码和登录态路由守卫。
- 首页态势大屏：高德真实地图、浏览器真实定位、无人机轨迹、设备点位、电子围栏、实时事件和目标详情。
- 告警事件管理：独立事件中心，按等级与处置状态筛选，支持事件详情查看和一键处置 / 撤销闭环。
- 统计报表可视化：基于 ECharts 的 24 小时侦测与告警趋势折线图、无人机目标构成环形图。
- 列表分页：无人机、设备、人员和事件列表均支持分页浏览，筛选变更自动回到第一页。
- 无人机管理：已报备在飞、黑名单、白名单分类，支持搜索和增删改。
- 设备管理：侦测、打击、侦打一体、雷达、光电五类设备，支持增删改。
- 警示区管理：在真实地图上逐点绘制电子围栏，至少 3 个顶点后保存为多边形区域。
- 人员管理：岗位、班组、联系电话、在岗状态和资质档案管理。
- 统计报表：无人机 / 设备 / 事件 / 人员多维统计分析，含进度条分布与在岗率环形图。
- 设置管理：修改平台名称、三套基础主题、自由强调色、字体和登录密码。
- 实时态势模拟：后端 `/api/realtime/tick` 接口对在飞无人机坐标/速度做随机漂移，前端每 5 秒轮询一次，地图上无人机可"动起来"。
- 科技感大屏视觉：面板切角装饰、扫描线动效、统计数字辉光脉冲。
- 本地 JSON API：所有业务数据均由 FastAPI 读写本地 JSON 文件。

## 技术栈

前端：Vue 3.5、Vue Router 4、Vuex 4、TypeScript 5、Less 4、Vite 6、Leaflet、ECharts、lucide-vue-next。

后端：Python 3.12、FastAPI、Uvicorn、Pydantic、本地 JSON 文件。

## 启动项目

### 1. 安装前端依赖

```powershell
npm install
```

### 2. 创建后端虚拟环境并安装依赖

```powershell
python -m venv backend\.venv
backend\.venv\Scripts\python.exe -m pip install -r backend\requirements.txt
```

### 3. 启动 FastAPI

```powershell
npm run api
```

- API 地址：`http://127.0.0.1:8000`
- Swagger 文档：`http://127.0.0.1:8000/docs`

### 4. 启动 Vue 开发服务器

```powershell
npm run dev
```

- 平台地址：`http://localhost:5173`

## 演示账号

```text
账号：admin
密码：Admin@123
```

验证码由后端实时生成，登录失败或已使用后需要刷新。

## 常用命令

```powershell
npm run type-check   # Vue / TypeScript 严格检查
npm run build        # 类型检查并生成生产包
npm run preview      # 预览生产构建
npm run api          # 启动 FastAPI 本地数据服务
```

## 数据文件

| 文件 | 内容 |
| --- | --- |
| `backend/data/users.json` | 登录账号与密码哈希 |
| `backend/data/settings.json` | 平台名称、主题、强调色、字体 |
| `backend/data/drones.json` | 报备、黑名单、白名单无人机 |
| `backend/data/devices.json` | 五类反制设备 |
| `backend/data/zones.json` | 警示区电子围栏 |
| `backend/data/personnel.json` | 人员档案 |
| `backend/data/events.json` | 首页实时事件与告警事件处置状态 |
| `backend/data/analytics.json` | 24 小时侦测与告警趋势统计 |

## 目录结构

```text
backend/
├─ data/             本地 JSON 数据源
├─ main.py           FastAPI 路由与业务接口
├─ schemas.py        Pydantic 请求模型
├─ storage.py        JSON 读写、ID 与密码哈希工具
└─ requirements.txt

src/
├─ api/              本地 API 请求封装
├─ components/       真实地图、导航、弹窗、状态徽标
├─ layouts/          后台主布局
├─ router/           路由与登录守卫
├─ store/            Vuex 会话、数据、定位与 CRUD
├─ styles/           深色航空风格设计变量与全局 Less
├─ types/            TypeScript 类型
├─ utils/            主题应用与中文标签映射
└─ views/            登录、态势大屏、告警事件及管理模块
```

## 地图与定位说明

- 真实底图使用高德地图瓦片，运行时需要可访问高德瓦片服务。
- “真实定位”调用浏览器 `navigator.geolocation`，首次使用需要允许位置权限。
- `localhost` 和 `127.0.0.1` 在浏览器中属于安全上下文，可用于本地定位调试。
- 当前登录令牌保存在后端进程内存中，重启 FastAPI 后需要重新登录。
