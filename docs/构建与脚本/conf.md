---
title: conf
---

# conf

`conf` 是 Kconfig 系统的命令行配置处理工具，Linux 与 U-Boot 等项目都会使用它。它根据 [Kconfig](./Kconfig.md) 定义的规则和已有选择，计算配置符号并写出配置文件；它本身运行在构建主机上，不是烧录到目标板的程序。

本文保留原笔记中采用 `zconf.y`、`zconf.tab.o` 与 `conf_set_all_new_symbols()` 的旧版源码分析。原资料未注明具体 U-Boot 标签或提交，不能将函数签名、目标文件名和原行号视为所有版本的固定接口；移植分析时应对照目标源码。下方 C 代码是内部函数片段，依赖该版本 `scripts/kconfig/` 的符号、菜单和文件处理实现，不是可以单独编译的应用程序。

## conf 的编译

```text
make rpi_3_32b_defconfig
    │
    ├─ 顶层 Makefile 转交任务
    │
    └─ 子 Make 读取 Makefile.build
          │
          ├─ 包含 scripts/kconfig/Makefile
          │
          ├─ 发现该目标依赖 scripts/kconfig/conf
          │     └─ 必要时编译、链接 conf
          │
          └─ 运行 conf
                ├─ 读取 Kconfig 配置规则
                ├─ 读取板级 defconfig
                └─ 生成 .config
```


```makefile
%config: scripts_basic outputmakefile FORCE
	$(Q)$(MAKE) $(build)=scripts/kconfig $@
# 对 make rpi_3_32b_defconfig，在源码目录内可理解为：
# make -f scripts/Makefile.build obj=scripts/kconfig rpi_3_32b_defconfig
```

 `scripts_basic outputmakefile FORCE`：执行命令前的准备条件

- `scripts_basic`：构建 `scripts/basic` 下的基础工具，例如用于处理依赖关系的宿主机程序 `fixdep`。
- `outputmakefile`：使用独立输出目录时（例如 `make O=build menuconfig`），在输出目录准备用于转发构建的 `Makefile` 等内容；源码目录内构建时，这个目标没有对应的执行命令。
- `FORCE`：这是一个没有实际命令的伪目标，用于确保配置规则的命令被执行，而不因同名文件的时间戳而跳过。

`scripts/Makefile.build` 根据 `obj=scripts/kconfig` 找到并包含 `scripts/kconfig/Makefile`，然后匹配板级配置目标。

```makefile
%_defconfig: $(obj)/conf
	$(Q)$< $(silent) --defconfig=arch/$(SRCARCH)/configs/$@ $(Kconfig)
```

`$<` 是第一个依赖，即 `$(obj)/conf`；`$@` 是完整目标名 `rpi_3_32b_defconfig`。`$(silent)` 可展开为静默参数，`$(Kconfig)` 通常为顶层 `Kconfig`。

旧版 U-Boot 在该 Makefile 中将 `SRCARCH` 设为 `..`，所以 `arch/$(SRCARCH)/configs/$@` 展开为 `arch/../configs/rpi_3_32b_defconfig`，实际定位到源码根目录下的 `configs/`，并非 `arch/arm/configs/`。规则中的路径形式需结合变量取值理解，参见 [U-Boot Kconfig Makefile 源码](https://android.googlesource.com/platform/external/u-boot/%2B/5ae157b8978cec46ed8dd2915c41e5b39bb7047c/scripts/kconfig/Makefile)。

在这类实现中，`scripts/kconfig/Makefile` 声明宿主机程序及其组成对象：

```makefile
conf-objs := conf.o zconf.tab.o   # 这个程序由 conf.o 和 zconf.tab.o 链接而成
hostprogs-y := conf  # 有一个需要在编译电脑上运行的程序，名字叫 conf
```


`conf.o` 来自 `conf.c`，`zconf.tab.o` 包含语法解析器及该版本组织在解析单元中的实现。词法与语法生成步骤依赖该版本的 Flex/Bison 构建规则，最终由宿主机编译工具链链接成 `scripts/kconfig/conf`。这与通过 `CROSS_COMPILE` 为目标板编译 U-Boot 是两条不同的工具链路径。

## 运行 conf 生成配置

| 参数                 | 主要用途                                           |
| -------------------- | -------------------------------------------------- |
| --defconfig=文件     | 根据指定的默认配置生成 .config                     |
| --oldconfig          | 更新已有配置，对需要确定的新选项进行询问           |
| --olddefconfig       | 更新已有配置，新选项采用默认值                     |
| --savedefconfig=文件 | 将当前配置保存成精简的 defconfig                   |
| --syncconfig         | 在构建过程中同步配置，并生成编译需要的派生配置文件 |

- `argv[0] = scripts/kconfig/conf`
- `argv[1] = --defconfig=arch/../configs/rpi_3_32b_defconfig`
- `argv[2] = Kconfig`

```shell
# 说明 conf 的实际入参；需先由 U-Boot Makefile 完成工具及环境准备。
scripts/kconfig/conf --defconfig=arch/../configs/rpi_3_32b_defconfig Kconfig
```


`--defconfig` 主要生成 `.config`；`--syncconfig` 才在构建同步阶段生成 `include/config/auto.conf`、`include/generated/autoconf.h` 等派生配置。U-Boot 的兼容配置文件还可能由外层 Makefile 和 `scripts/Makefile.autoconf` 产生，不能全部归为 `conf` 的直接输出。项目差异见 [U-Boot 配置基础设施说明](https://docs.u-boot-project.org/en/stable/develop/kconfig.html)。

默认配置输出名为 `.config`，可由 `KCONFIG_CONFIG` 改变；使用 `make O=build ...` 时输出位于构建目录。以下参数及分支以原笔记的旧版实现为范围。

### conf.c 的参数与模式分支

```c
static struct option long_opts[] = {
	{"oldaskconfig",    no_argument,       NULL, oldaskconfig},
	{"oldconfig",       no_argument,       NULL, oldconfig},
	{"syncconfig",      no_argument,       NULL, syncconfig},
	{"defconfig",       optional_argument, NULL, defconfig},
	{"savedefconfig",   required_argument, NULL, savedefconfig},
	{"allnoconfig",     no_argument,       NULL, allnoconfig},
	{"allyesconfig",    no_argument,       NULL, allyesconfig},
	{"allmodconfig",    no_argument,       NULL, allmodconfig},
	{"alldefconfig",    no_argument,       NULL, alldefconfig},
	{"randconfig",      no_argument,       NULL, randconfig},
	{"listnewconfig",   no_argument,       NULL, listnewconfig},
	{"olddefconfig",    no_argument,       NULL, olddefconfig},
	{NULL, 0, NULL, 0}
};


/* main */
while ((opt = getopt_long(ac, av, "s", long_opts, NULL)) != -1) {
    if (opt == 's') {
        conf_set_message_callback(NULL);
        continue;
    }
    input_mode = (enum input_mode)opt;
    switch (opt) {
    case syncconfig:
        /*
         * syncconfig is invoked during the build stage.
         * Suppress distracting "configuration written to ..."
         */
        conf_set_message_callback(NULL);
        sync_kconfig = 1;
        break;
    case defconfig:
    case savedefconfig:
        defconfig_file = optarg;  /* defconfig 为输入文件，savedefconfig 为输出文件 */
        break;
    case randconfig:
    {
        struct timeval now;
        unsigned int seed;
        char *seed_env;

        /*
         * Use microseconds derived seed,
         * compensate for systems where it may be zero
         */
        gettimeofday(&now, NULL);
        seed = (unsigned int)((now.tv_sec + 1) * (now.tv_usec + 1));

        seed_env = getenv("KCONFIG_SEED");
        if( seed_env && *seed_env ) {
            char *endp;
            int tmp = (int)strtol(seed_env, &endp, 0);
            if (*endp == '\0') {
                seed = tmp;
            }
        }
        fprintf( stderr, "KCONFIG_SEED=0x%X\n", seed );
        srand(seed);
        break;
    }
    case oldaskconfig:
    case oldconfig:
    case allnoconfig:
    case allyesconfig:
    case allmodconfig:
    case alldefconfig:
    case listnewconfig:
    case olddefconfig:
        break;
    case '?':
        conf_usage(progname);
        exit(1);
        break;
    }
}
if (ac == optind) {
    fprintf(stderr, "%s: Kconfig file missing\n", av[0]);
    conf_usage(progname);
    exit(1);
}
name = av[optind];
conf_parse(name);
//zconfdump(stdout);
if (sync_kconfig) {
    name = conf_get_configname();
    if (stat(name, &tmpstat)) {
        fprintf(stderr, "***\n"
            "*** Configuration file \"%s\" not found!\n"
            "***\n"
            "*** Please run some configurator (e.g. \"make oldconfig\" or\n"
            "*** \"make menuconfig\" or \"make xconfig\").\n"
            "***\n", name);
        exit(1);
    }
}
switch (input_mode) {
	case defconfig:
		if (!defconfig_file)
			defconfig_file = conf_get_default_confname();
		if (conf_read(defconfig_file)) {
			fprintf(stderr,
				"***\n"
				  "*** Can't find default configuration \"%s\"!\n"
				  "***\n",
				defconfig_file);
			exit(1);
		}
		break;
	case savedefconfig:
	case syncconfig:
	case oldaskconfig:
	case oldconfig:
	case listnewconfig:
	case olddefconfig:
		conf_read(NULL);
		break;
	case allnoconfig:
	case allyesconfig:
	case allmodconfig:
	case alldefconfig:
	case randconfig:
		name = getenv("KCONFIG_ALLCONFIG");
		if (!name)
			break;
		if ((strcmp(name, "") != 0) && (strcmp(name, "1") != 0)) {
			if (conf_read_simple(name, S_DEF_USER)) {
				fprintf(stderr,
					"*** Can't read seed configuration \"%s\"!\n",
					name);
				exit(1);
			}
			break;
		}
		switch (input_mode) {
		case allnoconfig:	name = "allno.config"; break;
		case allyesconfig:	name = "allyes.config"; break;
		case allmodconfig:	name = "allmod.config"; break;
		case alldefconfig:	name = "alldef.config"; break;
		case randconfig:	name = "allrandom.config"; break;
		default: break;
		}
		if (conf_read_simple(name, S_DEF_USER) &&
		    conf_read_simple("all.config", S_DEF_USER)) {
			fprintf(stderr,
				"*** KCONFIG_ALLCONFIG set, but no \"%s\" or \"all.config\" file found\n",
				name);
			exit(1);
		}
		break;
	default:
		break;
	}

	if (sync_kconfig) {
		name = getenv("KCONFIG_NOSILENTUPDATE");
		if (name && *name) {
			if (conf_get_changed()) {
				fprintf(stderr,
					"\n*** The configuration requires explicit update.\n\n");
				return 1;
			}
			no_conf_write = 1;
		}
	}

switch (input_mode) {
case allnoconfig:
    conf_set_all_new_symbols(def_no);
    break;
case allyesconfig:
    conf_set_all_new_symbols(def_yes);
    break;
case allmodconfig:
    conf_set_all_new_symbols(def_mod);
    break;
case alldefconfig:
    conf_set_all_new_symbols(def_default);
    break;
case randconfig:
    /* Really nothing to do in this loop */
    while (conf_set_all_new_symbols(def_random)) ;
    break;
case defconfig:
    conf_set_all_new_symbols(def_default);
    break;
case savedefconfig:
    break;
case oldaskconfig:
    rootEntry = &rootmenu;
    conf(&rootmenu);
    input_mode = oldconfig;
    /* fall through */
case oldconfig:
case listnewconfig:
case syncconfig:
    /* Update until a loop caused no more changes */
    do {
        conf_cnt = 0;
        check_conf(&rootmenu);
    } while (conf_cnt);
    break;
case olddefconfig:
default:
    break;
}

if (sync_kconfig) {
    /* syncconfig is used during the build so we shall update autoconf.
     * All other commands are only used to generate a config.
     */
    if (!no_conf_write && conf_write(NULL)) {
        fprintf(stderr, "\n*** Error during writing of the configuration.\n\n");
        exit(1);
    }
    if (conf_write_autoconf()) {
        fprintf(stderr, "\n*** Error during update of the configuration.\n\n");
        return 1;
    }
} else if (input_mode == savedefconfig) {
    if (conf_write_defconfig(defconfig_file)) {
        fprintf(stderr, "\n*** Error while saving defconfig to: %s\n\n",
            defconfig_file);
        return 1;
    }
} else if (input_mode != listnewconfig) {
    if (conf_write(NULL)) {
        fprintf(stderr, "\n*** Error during writing of the configuration.\n\n");
        exit(1);
    }
}
return 0;
```


### 各阶段的职责与失败条件

- `getopt_long()` 解析模式，`optind` 指向顶层 Kconfig 参数；没有规则文件则打印用法并退出。`--defconfig=文件` 的可选参数使用等号连接，避免将文件名误当成位置参数。
- `conf_parse()` 先建立符号与菜单结构，再读取用户选择。`--syncconfig` 要求配置文件已经存在，缺失时提示先运行配置命令。
- `conf_read(defconfig_file)` 读取指定默认配置，失败即退出；`conf_read(NULL)` 使用配置系统的默认配置名。`all*config` 和 `randconfig` 还可读取 `KCONFIG_ALLCONFIG` 指定的种子配置；值为空或为 `1` 时尝试模式专用文件，再回退到 `all.config`。
- `KCONFIG_NOSILENTUPDATE` 可禁止构建时隐式更新：已有配置需要改变时返回失败；不需要改变时设置 `no_conf_write`，仍可同步派生文件。
- `allnoconfig`、`allyesconfig`、`allmodconfig`、`alldefconfig` 分别为新符号请求不同取值，最终仍受类型、依赖和选择组约束。`randconfig` 使用 `KCONFIG_SEED` 支持重复随机结果，并迭代处理新出现的符号。
- `oldaskconfig` 遍历菜单询问，随后进入 `oldconfig` 流程；`oldconfig`、`listnewconfig`、`syncconfig` 反复检查，直到没有新增待处理项。`olddefconfig` 在该片段中不走交互循环，取值由读取、计算和默认值处理完成。
- 写出阶段区分同步派生文件、精简 defconfig 与普通配置。`listnewconfig` 只列出新选项，不在末尾写 `.config`；各写文件函数返回失败时，程序报告错误并以非零状态退出。

上面保留的是历史实现，包括随机种子的计算方式，不应将其视为通用随机数或健壮参数解析的示范。源码中的成功分支也不意味着用户应直接调用内部函数来操作配置。

## defconfig 的处理过程

### `--defconfig`

```c
defconfig_file = "arch/../configs/rpi_3_32b_defconfig";
```

### 解析规则、读取取值并写出配置

```c
name = "Kconfig";

conf_parse(name);

conf_read(defconfig_file);  /* 读配置文件 */

conf_set_all_new_symbols(def_default);  /* 设置 new_symbols 为默认值 */

conf_write(NULL);  /* 写 .config */
```

这一调用顺序是提要，省略了前文已经列出的返回值检查。`conf_set_all_new_symbols(def_default)` 为尚未确定的符号请求默认值，并不把所有已有选择覆盖为默认配置。

### conf_parse 的规则解析与依赖检查

旧版 `scripts/kconfig/zconf.y` 中的 `conf_parse()` 解析 U-Boot 顶层 `Kconfig` 及其 `source` 引入文件：

```c
/* name = "Kconfig" */
void conf_parse(const char *name)
{
	struct symbol *sym;
	int i;

	zconf_initscan(name);

	_menu_init();

	if (getenv("ZCONF_DEBUG"))
		yydebug = 1;
	yyparse();

	/* Variables are expanded in the parse phase. We can free them here. */
	variable_all_del();

	if (yynerrs)
		exit(1);
	if (!modules_sym)
		modules_sym = sym_find( "n" );

	if (!menu_has_prompt(&rootmenu)) {
		current_entry = &rootmenu;
		menu_add_prompt(P_MENU, "Main menu", NULL);
	}

	menu_finalize(&rootmenu);
	for_all_symbols(i, sym) {
		if (sym_check_deps(sym))
			yynerrs++;
	}
	if (yynerrs)
		exit(1);
	sym_set_change_count(1);
}
```

`zconf_initscan()` 初始化扫描输入，`_menu_init()` 建立菜单根结构，`yyparse()` 按语法规则填充符号和菜单。`variable_all_del()` 清理解析阶段的变量，随后检查语法错误；没有模块符号时使用常量 `n`，没有根菜单提示时补充 `Main menu`。

`menu_finalize()` 整理菜单与依赖，`sym_check_deps()` 遍历符号检查依赖错误。任何累计错误都会退出，成功后用 `sym_set_change_count(1)` 标记配置状态。此时只建立并检查规则，实际配置值的读取和 `.config` 写出由后续流程完成。历史实现可对照 [U-Boot conf.c 源码](https://android.googlesource.com/platform/external/u-boot/%2B/refs/heads/android-tv-s-beta3/scripts/kconfig/conf.c)。
