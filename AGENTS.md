# AGENTS.md — chatluna-plugin-image-host

ChatLuna v2（Cordis 4）外部插件：WebUI 侧栏「图床」页面上传、分类、去重管理图片；向 Bot 注入可编辑的提示词，列出图片路径供 Bot 用内置 `<img>` 发图；Bot 可用 `image_host_save` 工具把聊天中的图片存入图库；图片地址 `<根地址>/<分类>` 随机返回一张、`<根地址>/<分类>/<文件>` 返回指定图片；设置全部在侧栏页面中修改。协议 MIT。

## 仓库与验证

- 当前目录是唯一源码；`external/image-host` 只是 ChatLuna v2 开发仓库中的单向同步副本，不在副本里改源码。
- 本目录不安装依赖、不生成锁文件，脚本直接用 `node` 运行。同步：`node scripts/sync-to-v2.mjs [v2 仓库路径]`，省略时读 `CHATLUNA_V2_ROOT`，再默认 `../../chatluna-v2-mirror`。同步只覆盖不删除，改名或删除源码文件后需手动清理副本中的旧文件。
- 首次同步或依赖变化后在 v2 根目录 `yarn install`；构建 `yarn yakumo build image-host`；在副本中 `yarn test`、`yarn typecheck`。改动代码、配置或发布文档后必须重新同步、构建并汇报结果。
- 新增 Tailwind 类名或改服务端代码后，完整停止宿主 launcher 与 worker、确认端口释放后再启动单一实例验证。
- 发布到 npm 由 GitHub Actions 完成：推送 `v<版本>` 标签触发 `.github/workflows/publish.yml`，流程在 `sor85-chatluna-plugins/plugin-ci`。发版在 `CHANGELOG.md` 写「## 未发布」段落并提交推送后，运行 `node ../plugin-ci/scripts/release.mjs .`。`scripts/publish.mjs` 只用于 `--dry-run` 演练或 Actions 不可用时的应急发布：它发布后也会推送标签，会再触发一次 Actions 并因版本已存在而失败。
- 发布在本机执行 `node scripts/publish.mjs`（`--dry-run` 只演练，账号开了两步验证时加 `--otp=<验证码>`），不经 yarn。脚本要求工作区干净、提交已推送、npm 已登录、`v<版本>` tag 不存在；它同步到副本，清空 `lib`、`dist`、`tsconfig.tsbuildinfo` 后构建（同步不删旧产物，tsbuildinfo 还在时 tsc 不再生成声明），跑测试与类型检查，用 `yarn pack` 打包（会改写 `workspace:*`），解压后从目录 `npm publish`（直接发 tgz 时元数据没有 `readme`，插件市场显示无说明），最后打 `v<版本>` tag 并推送。发版只需改 `package.json` 的 `version` 并提交推送。
- 非机械变更在 `.agents/notes/implemented/` 同步维护中英文说明。未获授权不创建分支、提交、发布或修改宿主运行配置。

- `package.json` 不能声明 `koishi` 依赖：宿主据此把包识别为 Koishi 旧插件并包装上下文，`ctx.std.server` 会变成 Koa 风格外观，图片路由随之失效。插件不使用 Koishi 能力。

## 数据与安全

- 运行数据在固定目录 `data/chatluna/image-host`：`images/<分类>/<文件>` 为唯一事实来源，`meta.json` 只存设置、分类描述、分类与图片的可见性（含「只能随机」）、提示词模板和哈希缓存。不引入数据库表。
- 公开图片地址的路径段只能解析为图库中已存在的分类和文件，不得当作磁盘路径，对 Bot 不可见的分类或图片、「只能随机」分类的指定地址一律返回 404；分类名与文件名禁止路径分隔符（见 `src/utils.ts` 的 `invalidName`）。
- 测试只用临时目录；沙盒验收只在本次创建的 onebot-sandbox 测试空间中进行，凭据经环境变量传入，不写入源码、日志或报告。

## 子目录说明

- `src/AGENTS.md`：图库存储、设置、去重、轮转取图、公开图片地址、提示词注入与 WebUI 接口的约定。
- `client/AGENTS.md`：侧栏页面的组件、文案与上传交互约定。

新增子目录说明时在此登记；`tests/structure.test.ts` 守卫清单与实际文件一致。
