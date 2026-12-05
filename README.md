# EasyPassword 密码生成器

EasyPassword 是一款专注密码安全的浏览器扩展。它使用 Web Crypto API 在本机生成高强度随机密码，并通过 Web Worker 在后台线程完成生成与安全规则校验。

**核心立场：不联网、不上传、不保存。** 扩展只记住你的「生成偏好」（长度、是否包含数字/符号），生成的密码不会写入任何存储，也不会离开本机。

## 功能特性

### 1. 密码学安全的随机生成
- 使用 Web Crypto API（`crypto.getRandomValues`）产生随机数，杜绝 `Math.random()`
- 拒绝采样消除模偏差，保证字符取值分布均匀
- Fisher-Yates 洗牌确保必需字符位置随机

### 2. 智能字符集
- 默认使用大小写字母，并强制至少各含一个
- 智能排除易混淆字符（`I`/`l`/`1`、`O`/`0`），提升手输与辨识的可靠性
- 数字集为 `2-9`，符号集为精选的 `!@#$%^&*_+-=?`

### 3. 生成即自检
生成结果必须同时通过以下规则，否则自动重试：

- 复杂度校验：大写、小写字母必含，启用的数字/符号类别必须真实出现
- 键盘序列检测：过滤 `qwer`/`asdf`/`zxcv` 等物理相邻序列
- 连续重复检测：过滤 `aaa` 这类重复模式
- 弱词匹配：过滤 `password`/`admin`/`123` 等常见弱模式

重试设有最大次数上限，极端情况下返回生成失败而不是无限循环。

### 4. 精确的长度与类型控制
- 密码长度 8–26 位可调，默认 15 位
- 数字、符号开关独立控制，配置自动保存并在下次打开时恢复

### 5. 强度评估
- 基于字符多样性、有效长度、模式安全性三维加权评分
- 四段式强度条 + 中英双语等级（弱 / 中 / 强 / 极强）
- 实时展示估算熵值

### 6. 便捷操作
- 一键复制（含状态反馈）
- 一键重新生成（含旋转动画）
- 全流程 i18n（中文 / 英文自动跟随浏览器语言）
- 深色 / 浅色主题自动适配

### 7. 意见反馈
- 顶部反馈入口在新标签页打开反馈表单
- 支持选择反馈类型（功能建议 / 问题反馈 / 其他）
- 反馈内容必填，上限 500 字并实时统计字数
- 提交前进行非空校验；提交事件暂未接入上报通道

## 技术架构

### 前端技术栈
- HTML5 + 原生 CSS3（无第三方 UI 库，Bento 柔和卡片风格：白卡 + 软阴影 + 胶囊控件）
- JavaScript ES Module，无构建步骤，源码即产物
- Web Crypto API 生成随机数，Web Worker 承担生成与校验
- 自建 i18n 模块（`window.t()` + `data-i18n*` 属性驱动），不依赖 `chrome.i18n`
- Chrome Extension API：`storage.sync`（仅存配置）、`runtime`、`tabs`、`clipboardWrite`

### 核心实现
- **主线程 / Worker 分工**：主线程负责 DOM 与交互，Worker 负责生成与自检，界面不被计算阻塞
- **事件总线解耦**：`passwordService` 通过 `CustomEvent`（`passwordGenerated` / `passwordError`）向外广播，UI 模块只订阅、不互相调用
- **错误码国际化**：Worker 内没有 i18n 上下文，只回传稳定错误码（如 `unsupportedType`），由主线程翻译为当前语言
- **Worker 生命周期管理**：初始化重试、任务队列、3 秒超时保护，避免首个任务丢失或永久挂起

### 项目结构
```
├── manifest.json        # 扩展配置（Manifest V3）
├── popup/               # 弹出窗口与反馈页
│   ├── popup.html       # 弹出窗口 HTML
│   ├── popup.css        # 弹出窗口样式（设计令牌 + 卡片/控件规则）
│   ├── popup.js         # 弹出窗口入口（装配与全局错误兜底）
│   ├── settings.html    # 反馈页 HTML（站内表单：类型 + 内容）
│   ├── settings.css     # 反馈页样式
│   ├── settings.js      # 反馈页脚本（manifest 版本读取、表单校验、提交事件占位）
│   └── modules/
│       ├── init.js              # DOM 引用与校验
│       ├── config.js            # 生成偏好的读写
│       ├── password-manager.js  # 生成调度、强度渲染、Toast
│       └── ui.js                # 事件绑定、复制、刷新
├── _locales/            # 商店列表页的扩展名称/描述
│   ├── zh_CN/messages.json
│   └── en_US/messages.json
├── assets/icons/        # 图标（16/48/128）
└── lib/
    ├── core/password/
    │   ├── charset.js    # 字符集与安全规则常量
    │   ├── utils.js      # 安全随机数、模式检测、复杂度、熵值
    │   ├── worker.js     # Web Worker：生成 + 自检
    │   ├── generator.js  # Worker 封装（队列、超时、重试）
    │   ├── passwordService.js # 事件总线
    │   └── strength.js   # 密码强度评估
    └── shared/
        └── i18n.js       # 界面国际化
```

## 安装使用

1. 下载源码或克隆仓库
2. 打开 Chrome，进入 `chrome://extensions/`
3. 开启开发者模式
4. 点击「加载已解压的扩展程序」，选择项目目录

## 贡献指南

欢迎提交 Issue 和 Pull Request 来帮助改进这个项目。

## 许可证

MIT License
