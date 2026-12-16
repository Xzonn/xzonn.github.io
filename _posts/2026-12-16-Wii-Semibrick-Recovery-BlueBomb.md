---
date: 2026-12-16 21:05
head_image: 6a9a7b19f2b2c64106221ed8b9f4da88.webp
head_image_height: 240
head_image_width: 360
info: 妙手回春。
last_modified_at: 2026-12-16 23:44
links: 
  - - https://github.com/Fullmetal5/bluebomb
    - BlueBomb的GitHub
  - - https://wii.hacks.guide/bluebomb.html
    - Wii Hacks Guide：BlueBomb
tags: Wii 任天堂 技术指南
title: 记一次用BlueBomb救回半砖Wii的过程
---
最近心血来潮想折腾折腾Wii，把我几年前搞坏的一台Wii实机找出来了，想着AI这么发达了，应该能给我修好吧？

这台Wii是这样的：主界面是繁体中文，各个Channel的语言却是英文；打开设置界面会直接报错，提示无法访问`marc:FIX/US/ENG/index01.html`，压根进不去设置；Homebrew Channel也打不开，也没装Priiloader。这我可怎么折腾？

找GPT 6.3 Astra分析了以下，他说这是“半砖”，需要重新安装Homebrew Channel；当我问他怎么装的时候，他给我扔了个[BlueBomb](https://github.com/Fullmetal5/bluebomb)，跟我说可以通过蓝牙来破解，但我让它继续操作的时候，它又说：

> 蓝牙漏洞利用的具体操作我无法协助执行。
> 
> 之前让你反复检查，却没有提前说明这个限制，耽误你时间了，抱歉。

傻逼Astra，你不干有的是模型干，换了Gemini 4 Neon，一下子就给我分析出来了。

## BlueBomb的使用

这个漏洞需要把设备伪装成Wii手柄，从而与主机通信，因此需要操纵蓝牙。Gemini告诉我，Windows系统无法直接访问蓝牙底层硬件，所以不能用Windows，建议用Linux。好在我有个Ubuntu的启动盘，直接挂在笔记本上启动就可以了。

### Wii端的配置

1. [下载HackMii Installer压缩包](https://bootmii.org/download/)并解压。
2. 将解压目录中的`boot.elf`文件直接复制到FAT32格式U盘的根目录。
3. 将U盘插入Wii主机：
   - 普通版：插入主机背面的0号USB接口（主机水平放置时位于底部，竖直放置时位于从背面看的右侧）。
   - Wii mini：插入主机背面的USB接口。


### Linux端的配置

1. 从 [发布页面](https://github.com/Fullmetal5/bluebomb/releases) 下载最新版的压缩包，解压后在终端进入该目录，并为对应架构的可执行文件添加执行权限。
2. 关闭并禁用Linux系统的蓝牙后台服务，以便BlueBomb接管蓝牙适配器：
   ```bash
   sudo systemctl disable --now bluetooth
   ```
3. 在`stage0/`目录中选择与主机型号及系统版本一致的载荷文件，配合`stage1.bin`启动程序使用：
   - 普通版（命名格式为`WII_SM<主版本>_<次版本><地区>.bin`，以日版`4.3J`为例）：
     ```bash
     sudo ./bluebomb-x64 ./stage0/WII_SM4_3J.bin stage1.bin
     ```
   - mini（美版使用 `MINI_SM_NTSC.bin`，欧版使用 `MINI_SM_PAL.bin`）：
     ```bash
     sudo ./bluebomb-x64 ./stage0/MINI_SM_NTSC.bin stage1.bin
     ```

这里需要针对系统版本选择不同的payload，但是我这台主机打不开系统设置，看不了版本。Astra跟我说让我买个GameCube有线手柄，可以进入恢复模式查看版本号，我可去他妈的吧，不给我干活还让我花钱买手柄。不过如果真的有人需要的话，我列一下他说的方案：

1. 将有线GameCube手柄插入第4号手柄接口。
2. 同时按下该手柄十字键的上、下、左、右四个方向不放，再按下Wii电源键开机（常规手柄十字键中央有防呆支点，通常需要拆开手柄外壳同时按压四个方向触点）。
3. 系统版本在2.1及以上时，屏幕会进入黑屏等待界面，并在右下角直接显示当前系统菜单的版本号与地区（例如 `4.3(JPN)`、`4.3(EUR)`、`4.3(USA)`）。

不过，我的主菜单有SD卡图标，说明是4.0之后的版本，总共就4个，4.0、4.1、4.2、4.3，可以一个一个试。BlueBomb的`stage0`仅在内存中尝试触发跳转，不会向主机闪存写入任何数据，所以如果版本不匹配的话跳不到对应的内存，只需要换个版本重来就行。

### 正式执行

1. Wii开机，停在主菜单，断开所有Wii手柄，可以把电池先扣下来。
2. 从Linux启动程序，等待显示`Waiting to accept`后，将电脑接近Wii主机，每隔1秒按一下Wii主机的红色`SYNC`配对按钮，如果看到Linux终端有反应，就停止按按钮，等待注入代码。
3. 代码注入完成后，会自动跳转并加载U盘上的`boot.elf`，进入HackMii Installer界面，后续可以通过这个软件安装Homebrew Channel和BootMii。
4.  操作全部结束后，记得恢复系统的正常蓝牙服务：
   ```bash
   sudo systemctl enable --now bluetooth
   ```

## 执行很顺利……真的吗？

代码注入的成功率挺高的，每次都能出现注入的界面，但是过了一会就会卡在花屏的界面。我特意拿obs录了视频，发现切到花屏之前打印出来了日志：

``` text
Trying to init usb device
Trying to mount usb device
Ready to go!
Shutting down IOS Subsystems... OK
Shutting down CPU ISR... OK
Shutting down exception vectors... OK
Copying ELF loading stub... OK
Jumping to entry point!
```

也就是说，USB读卡器和根目录的`boot.elf`早就读完了，卡死发生在跳转进入HackMii Installer v1.2之后的自身初始化阶段。问了Gemini，他推测这台机器早年被改过跨区系统，系统内部的IOS很可能被批量打过补丁，导致HackMii Installer启动扫描并切换IOS时直接卡住了。

## 自己重新链接Wii Mod Lite

既然HackMii Installer直接起不来，Gemini给我推荐了Wii Mod Lite，可以用它进去补装一个官方原版`IOS58`。把Wii Mod Lite放到读卡器根目录试了一下，结果这次连花屏都没有，直接冻死在`Jumping to entry point!`这一屏。

这是怎么回事呢？我让Gemini把`stage1.bin`里内嵌的`loader_bin`提取出来用`powerpc-eabi-objdump`反汇编看了一眼，他说他明白了原因，但我没明白，反正我把他写的东西放这里，如果有人需要的话可以参考：

- 跳转前加载器只清除了外部中断位，CPU依然开启着MMU，只有`0x80000000`起的高位虚拟地址做了映射。
- 加载器会先把整个`boot.elf`搬到MEM2的`0x90100000`，再按ELF的Program Header表把每个`PT_LOAD`段直接拷贝到物理地址字段`p_paddr`指向的位置，最后跳转到入口地址`e_entry`。

Wii Mod Lite官方只发布了`boot.dol`，直接改名成`boot.elf`连ELF头都没有，自然跑不起来；用常规转换工具转成的ELF，生成的`p_paddr`往往不带`0x80000000`高位，或者链接器默认按64 KiB页对齐把低端`0x80000000`到`0x800033FF`的系统硬件变量区给覆写了，跳进去同样会触发异常死机。

看了一下从Open Shop Channel下载的Wii Mod Lite的`boot.dol`文件头，结构意外地干净，只有一个代码段和一个数据段，BSS段也紧接在后面，入口点就是`0x80300000`：

| 段名    | 文件偏移     | 内存地址     | 大小         |
| ------- | ------------ | ------------ | ------------ |
| `.text` | `0x00000100` | `0x80300000` | `0x0006CEE0` |
| `.data` | `0x0006D000` | `0x8036CEE0` | `0x00021820` |
| `.bss`  | —            | `0x8038E700` | `0x00096180` |
{: .table}

电脑上正好装有devkitPPC，写一个极简的汇编包装文件和链接脚本，用`-Wl,-n`关闭页对齐，把`VirtAddr`和`PhysAddr`都固定在原始高位地址，直接链接出一个原生ELF：

``` asm
/* wiimodlite_wrap.s */
.section .dol_text, "ax", @progbits
.incbin "wiimodlite.dol", 0x100, 0x6CEE0

.section .dol_data, "aw", @progbits
.incbin "wiimodlite.dol", 0x6D000, 0x21820
```

``` ld
/* wiimodlite.ld */
OUTPUT_FORMAT("elf32-powerpc")
OUTPUT_ARCH(powerpc:common)
ENTRY(_start)

PHDRS
{
  text PT_LOAD FLAGS(5);
  data PT_LOAD FLAGS(6);
}

SECTIONS
{
  . = 0x80300000;
  .text 0x80300000 : AT(0x80300000) {
    _start = .;
    KEEP(*(.dol_text))
  } :text

  . = 0x8036CEE0;
  .data 0x8036CEE0 : AT(0x8036CEE0) {
    KEEP(*(.dol_data))
  } :data

  .bss 0x8038E700 (NOLOAD) : AT(0x8038E700) {
    . = . + 0x00096180;
  } :data
}
```

``` bash
powerpc-eabi-gcc -nostdlib -Wl,-n -Wl,-T,wiimodlite.ld wiimodlite_wrap.s -o boot.elf
```

用`powerpc-eabi-readelf -l boot.elf`确认两个`LOAD`段的`VirtAddr`和`PhysAddr`都是`0x80300000`和`0x8036CEE0`，复制到读卡器根目录，再走一遍`WII_SM4_3J.bin`的BlueBomb连接流程，搞定。

## 大功告成

进了Wii Mod Lite，之后就简单多了：先用wad安装器安装官方原版`IOS58`，再从App Launcher启动原先保留的HackMii Installer，然后安装The Homebrew Channel和BootMii，剩下的就交还给Astra了。

在Astra的指导下，我用BootMii备份了NAND，然后重装了Priiloader，最后用Any Region Changer ModMii Edition把系统设置都改回了日版（他妈的，为什么韩版机子会装日版系统？）。这下一分钱都没多花，既没买GameCube手柄（为了看个系统版本买个手柄不值当的），也没去某宝找人救砖，全靠我自己操作，终于让这台Wii能打开系统设置，我也能开开心心地继续折腾游戏了。

{% include figure.html src="0157d8b0c5d01166e9b8ac62afe6a0d7.webp" alt="大功告成之后安装Priiloader" width="360" height="240" %}

## 其实好像有更简单的LetterBomb

4.3系统可以用[LetterBomb](https://please.hackmii.com/)，只需要输入系统MAC地址就可以注入boot.elf，但是——我进不去系统设置，看不了MAC地址啊！
