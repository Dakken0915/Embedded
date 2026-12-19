# 嵌入式技术知识库

基于 Docusaurus 的嵌入式系统技术资料库。文档内容按技术领域组织，包含编程语言、构建与脚本、Linux、嵌入式软件、硬件接口、FPGA、通信协议、图像处理以及数据结构与算法。

## 本地运行

环境需要 Node.js 20 或更新版本。

```bash
npm install
npm start
```

开发服务器启动时会检测 WSL 的 IPv4 地址，并让 Windows 浏览器自动打开 `http://<WSL IPv4>:3000`。如果无法自动检测地址，可手动运行 `SITE_IP=<WSL IPv4> npm start`。WSL 的 IPv4 地址可通过 `hostname -I` 查看。打开根地址即自动进入知识索引，不再显示独立首页。

生成静态站点使用 `npm run build`，本地预览构建结果使用 `npm run serve`；预览服务器同样绑定检测到的 WSL IPv4。

## 界面风格

界面采用黑白灰配色，默认浅色，可切换深色；代码语法高亮保留彩色。导航、页脚与文章样式统一由 `src/css/custom.css` 维护，站点图标为 `static/img/favicon.svg` 中的书页与电路线图形。标题左对齐，正文、列表、图片与代码块相对标题缩进，手机端缩小缩进；无需在 Markdown 中添加空格或 HTML 来控制位置。

## 内容目录

正式技术文档统一位于仓库根目录 `docs/`，Docusaurus 直接从该目录读取 Markdown 文档。专题子目录与前端侧栏分类保持一致，页面显示顺序在 `sidebars.js` 中逐页显式维护；新增页面时须在对应目录项中登记。知识页仅收录书面技术概念、原理、接口、示例和技术限制。

仓库目录职责和文档变更同步规则见[知识库初始化与目录结构](docs/初始化说明.md)。CAN、FPGA 等可运行示例位于 `examples/`；正式网站内容只以 `docs/` 为准。

编程语言文档位于 `docs/编程语言/`，分为 `C语言/` 和 `C++语言/` 子目录，C 语言基础语法考点包含 const 限定、数值表示与运算，C 语言内存管理独立成页，涵盖内存分布、动态分配、所有权、泄漏与诊断，并比较 C++ new 与 malloc；uC/OS-III 按内核机制组织在 `实时操作系统/uC-OS-III/`。资料审查及归档范围记录在 [record.md](record.md)，正式文章按知识点拆分，不沿用混合笔记的主题边界。

构建规则、工程配置生成与脚本归入 `docs/构建与脚本/`，包含 Makefile、[Kconfig](docs/构建与脚本/Kconfig.md)、[conf](docs/构建与脚本/conf.md) 和 Shell。Kconfig 与 conf 分别保存配置语法及命令行配置处理源码分析；配图按分类存放在 `static/img/knowledge/构建与脚本/`。

OpenCV 知识位于 `docs/图像处理/OpenCV/openCV.md`，包含图像与视频 I/O、Mat 所有权、滤波与变换、特征、直方图、绘制及运动分析，示例以 OpenCV 4.6 C++ 接口为准。

Linux 用户态内容位于 `docs/Linux应用/`，系统调用、[I/O 多路复用](docs/Linux应用/IO多路复用.md)、线程控制、错误代码速查和 CPU 缓存分别成页。`docs/Linux驱动/` 按前端分组建立实际子目录：

| 子目录 | 内容 |
| --- | --- |
| `基础理论/` | 设备模型、字符设备、内存映射、同步与互斥 |
| `中断机制/` | 硬中断、软中断、线程化 IRQ 与延后执行 |
| `平台基础/` | 设备树与 Platform |
| `底层引脚与时钟/` | CLK、GPIO、Pinctrl |
| `总线与外设子系统/` | I2C、Input、USB |
| `多媒体驱动/` | LCD/Framebuffer、V4L2 |
| `调试工具/` | Linux 内核日志 |

Qt、ROS 2 与软件分层归入 `docs/应用框架/`，原 `Linux与框架/` 目录已拆分。驱动页面路由包含对应分组目录，索引和正文链接随路径同步维护。驱动 API 示例注明目标内核版本，旧板级源码分析保留相应平台条件。

网络与通信中的 Socket 与 I/O 模型、多连接处理分别成页；多连接处理包含线程/进程模型比较与非阻塞 LT epoll 回显示例。
