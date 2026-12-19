---
title: Kconfig
---

# Kconfig

Kconfig 使用配置符号、类型、默认值和依赖关系描述可选功能，配置前端据此生成菜单并保存配置。下文语法参考 [Linux Kconfig 语言规范](https://docs.kernel.org/kbuild/kconfig-language.html)，界面与 `rtconfig.h` 宏示例来自 RT-Thread BSP 的 Env/menuconfig 流程；这些截图未标注 RT-Thread 版本，具体符号是否存在以目标 BSP 为准。命令行配置工具及 U-Boot 调用流程见 [conf](./conf.md)。

Kconfig 定义规则，`.config` 保存选择结果；C 头文件由项目的后续生成步骤产生。RT-Thread 使用 `rtconfig.h`，Linux 和 U-Boot 通常使用带 `CONFIG_` 前缀的配置符号及生成头文件，不能把这些文件格式直接混用。

## Kconfig 基本语法

```text
config BSP_USING_GPIO
    bool "Enable GPIO"
    select RT_USING_PIN
    default y
    help
      Enable the GPIO driver through the pin device framework.
```

`config`：配置项

配置类型

- `bool` 布尔类型
- `tristate` 三态类型
- `string` 字符串
- `hex` 十六进制
- `int` 整型

`select`：反向依赖关系。这里 `BSP_USING_GPIO=y` 会强制将 `RT_USING_PIN` 选为 `y`。`select` 不会自动检查被选中符号自身的依赖，适合无额外依赖的内部辅助符号；需要用户先满足前置条件时，应使用 `depends on`。

`default`：配置项的默认值，`bool` 类型可使用 `y` 或 `n`。默认值不是强制赋值；可见选项允许用户选择，最终值仍受依赖约束。

`help`：帮助信息。正文必须比 `help` 行缩进更深，否则可能被解析为新的 Kconfig 语句。

![Kconfig 配置界面](/img/knowledge/构建与脚本/810d8e36a7dd8f0db6a3809af12ce606.png)

在 RT-Thread Env/menuconfig 中启用此项并保存后，项目工具可在 `rtconfig.h` 中生成

```c
#define RT_USING_PIN
#define BSP_USING_GPIO
```


## 变量类型

### bool

布尔类型变量的取值范围是 `y/n` ，其使用示例如下

```text
config BSP_USING_WDT
	bool "Enable Watchdog Timer"
	select RT_USING_WDT
    default n
```

上述语句对应的配置界面如下所示

![Kconfig 配置界面](/img/knowledge/构建与脚本/605b1d02e788f2e199996a683f13e732.png)

当 WDT 选项从默认的 `n` 改为 `y` 并保存后，生成的宏如下所示

```cpp
#define BSP_USING_WDT
#define RT_USING_WDT
```


### string

字符串类型用带引号的文本作为默认值，例如

```text
config RT_CONSOLE_DEVICE_NAME
    string "the device name for console"
    default "uart1"
```

上述语句对应的配置界面如下所示

![Kconfig 配置界面](/img/knowledge/构建与脚本/c4282a9d0694f3640fc4b667d59a21c4.png)

以上配置项在 rtconfig.h 文件中生成的宏如下所示

```cpp
#define RT_CONSOLE_DEVICE_NAME "uart1"
```


### int

整型变量的取值范围是一个整型的数，其使用示例如下

```text
config BSP_I2C1_SCL_PIN
    int "I2C1 scl pin number"
    range 1 176
    default 116
```

上述语句对应的配置界面如下所示

![Kconfig 配置界面](/img/knowledge/构建与脚本/421ed0d519176ae923c726ee5e6c3a39.png)

 以上配置项在 rtconfig.h 文件中生成的宏如下所示

```cpp
#define BSP_I2C1_SCL_PIN 116
```


### hex

`hex` 表示以十六进制形式输入和保存的数值，可以和 `int` 一样设置 `range`；范围限制包含两个端点。这里的 int/hex 是配置系统类型，其有效范围还受具体工具实现限制，不等同于目标 C 编译器的 `int` 范围。

```text
config BSP_MMIO_BASE
    hex "Peripheral base address"
    range 0x40000000 0x5fffffff
    default 0x40000000
```

若项目采用 RT-Thread 的头文件生成方式，对应结果可为：

```c
#define BSP_MMIO_BASE 0x40000000
```

地址仅用于展示语法，真实外设地址必须来自目标芯片的内存映射。


### tristate

`tristate` 的值为 `n`、`m`、`y`。在 Linux 驱动配置中，`n` 表示不构建，`y` 通常表示编入内核，`m` 表示构建为可加载模块；模块可以由系统自动加载，也可以显式加载，不能将 `m` 解释成“手动添加驱动”。

三态中的模块值需要配置系统启用模块支持。其他使用 Kconfig 的项目未必支持 Linux 的模块构建语义，RT-Thread BSP 中的布尔驱动示例也不能直接改成 `tristate` 就获得动态模块能力。


## 菜单生成

### menu/endmenu 语句

```text
menu "Hardware Drivers Config"
    config BSP_USING_COM2
        bool "Enable COM2 (uart2 pin conflict with Ethernet and PWM)"
        select BSP_USING_UART
        select BSP_USING_UART2
        default n

    config BSP_USING_COM3
        bool "Enable COM3 (uart3 pin conflict with Ethernet)"
        select BSP_USING_UART3
        default n
endmenu
```

![Kconfig 配置界面](/img/knowledge/构建与脚本/8a69fee4d88227867b6b3cb2c6715397.png)

`menu` 后的字符串是菜单名，`endmenu` 结束该分组。组内可定义多个配置项，以上代码对应的配置界面如下。两张菜单入口图在原资料中相同，均予以保留。

![Kconfig 配置界面](/img/knowledge/构建与脚本/8a69fee4d88227867b6b3cb2c6715397-1796562013795-3.png)

其中 Hardware Drivers Config 就是菜单名，然后进入这个菜单有 Enable COM2、Enable COM3 等选项，如下图所示

![Kconfig 配置界面](/img/knowledge/构建与脚本/06afd6343f087b55d6fa168f8d836b19.png)

通过 env 选中以上配置界面的所有选项后，最终可在 rtconfig.h 文件中生成如下五个宏

```c
#define BSP_USING_UART
#define BSP_USING_UART2
#define BSP_USING_UART3
#define BSP_USING_COM2
#define BSP_USING_COM3
```


### if/endif 语句

`if/endif` 将条件依赖附加到块内的配置项；它不是 C 预处理条件，也不会让该块在语法解析时被跳过。示例如下

```text
menu "Hardware Drivers Config"
    menuconfig BSP_USING_CAN
        bool "Enable CAN"
        default n
        select RT_USING_CAN

        if BSP_USING_CAN
            config BSP_USING_CAN1
                bool "Enable CAN1"
                default n
        endif
endmenu
```

当没有选中 "Enable CAN " 选项时，下面通过 if 判断的 Enable CAN1 选项并不会显示出来，如下图所示

![Kconfig 配置界面](/img/knowledge/构建与脚本/ca0a7ca2c73f2eab95aa7b6749bef5cf.png)

![Kconfig 配置界面](/img/knowledge/构建与脚本/74cefc14f129636f89dcccbadb587a8d.png)

 当上一级菜单选中 "Enable CAN" 时

![Kconfig 配置界面](/img/knowledge/构建与脚本/791fc08546254599b2c9efb182e7dfd4.png)

![Kconfig 配置界面](/img/knowledge/构建与脚本/2fb7f6b218b738261ee37177930dacd5.png)


### menuconfig 语句

menuconfig 语句表示带菜单的配置项

```text
menu "Hardware Drivers Config"
    menuconfig BSP_USING_UART
        bool "Enable UART"
        default y
        select RT_USING_SERIAL

        if BSP_USING_UART
            config BSP_USING_UART1
                bool "Enable UART1"
                default y

            config BSP_UART1_RX_USING_DMA
                bool "Enable UART1 RX DMA"
                depends on BSP_USING_UART1 && RT_SERIAL_USING_DMA
                default n
        endif
endmenu
```

当没有打开串口 DMA 配置时，以上代码对应的界面为

![Kconfig 配置界面](/img/knowledge/构建与脚本/cdaa9a9955107c106214e9909aad10f5.png)

当打开串口 DMA 配置时，以上代码对应的界面为

![Kconfig 配置界面](/img/knowledge/构建与脚本/42537c7c6079015bc8b121186d252ac6.png)

语句分析：

- `menuconfig` 定义带子菜单提示的配置项；子项仍须通过 `if BSP_USING_UART` 或显式依赖关联到父项，单靠缩进不能建立依赖
- `depends on` 限制可选值及可见性。在本例的 bool 配置中，`BSP_USING_UART1` 和 `RT_SERIAL_USING_DMA` 都为 `y` 时，RX DMA 选项才可见；依赖本身不会把 RX DMA 自动设为 `y`，仍需用户启用

```c
#define RT_USING_SERIAL
#define BSP_USING_UART
#define BSP_USING_UART1
#define RT_SERIAL_USING_DMA
#define BSP_UART1_RX_USING_DMA
```


### choice/endchoice 语句

`choice/endchoice` 将互斥的配置项组成一个选择组。本例为布尔选择组，生效时在 LSE 和 LSI 中选择一个，未显式选择时默认使用 LSE。

以下为旧版 RT-Thread BSP 风格的 RTC 配置示例。`RT_USING_LIBC` 等符号随版本变化，使用前须确认目标 BSP 中的定义及依赖；外部晶振与内部时钟的可用性取决于目标硬件。

```text
menu "Hardware Drivers Config"
    menuconfig BSP_USING_ONCHIP_RTC
        bool "Enable RTC"
        select RT_USING_RTC
        select RT_USING_LIBC
        default n

        if BSP_USING_ONCHIP_RTC
            choice
                prompt "Select clock source"
                default BSP_RTC_USING_LSE

                config BSP_RTC_USING_LSE
                    bool "RTC USING LSE"

                config BSP_RTC_USING_LSI
                    bool "RTC USING LSI"
            endchoice
        endif
endmenu
```

以上代码对应的配置界面为

![Kconfig 配置界面](/img/knowledge/构建与脚本/18994a3d47ca1be9d818433744d30203.png)

`prompt` 给出选择组提示，`default BSP_RTC_USING_LSE` 指定默认成员，组内两个 `config` 定义可选时钟源。选择组不等同于可以同时启用多项的普通菜单。


### comment 语句

`comment` 在其声明位置显示说明文本，不创建可开关的配置符号，也不保证总在界面第一行。

comment 代码示例如下

```text
menu "Hardware Drivers Config"
    comment "uart2 pin conflict with Ethernet and PWM"
    config BSP_USING_COM2
        bool "Enable COM2"
        select BSP_USING_UART
        select BSP_USING_UART2
        default n
endmenu
```

以上代码对应的配置界面为

![Kconfig 配置界面](/img/knowledge/构建与脚本/d9c3e6b150f67ef830342b97be262fd7.png)


### source 语句

source 语句用于读取另一个文件中的 Kconfig 文件，如：

```text
source "../libraries/HAL_Drivers/Kconfig"
```

`source` 会解析指定文件，但路径基准取决于配置工具的工作目录、源码根目录和相关环境变量，不能一概解释为相对于当前 Kconfig 文件。对于从 BSP 目录启动的 RT-Thread 流程，只有当该基准下确实存在 `../libraries/HAL_Drivers/Kconfig` 时，上述写法才成立。其他项目常写成相对于源码根目录的路径：

```text
source "drivers/Kconfig"
```

文件必须存在且能被解析；需要“相对于包含者文件”语义的 `rsource` 属于部分实现的扩展，不能假定所有 Kconfig 工具都支持。RT-Thread 的配置与保存流程参见 [Env 官方说明](https://rt-thread.github.io/rt-thread/page_env.html)。
