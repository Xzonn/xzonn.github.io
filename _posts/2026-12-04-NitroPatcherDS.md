---
date: 2026-12-04 23:10
head_image: cc9b55ffb4ad720321ef622261cf82fe.webp
head_image_height: 384
head_image_width: 768
i18n: true
info: 在卡带上玩汉化。
last_modified_at: 2026-12-05 00:55
links: 
  - - https://github.com/Xzonn/NitroPatcherDS
    - GitHub项目地址
tags: 3DS DS 作品发布
title: NitroPatcherDS：给NDS正版卡带打补丁
---
熟悉我的人应该都知道，为了避免侵权，我发布NDS汉化的时候不会把完整的ROM发布出来，而是会发布一个汉化补丁，让别人自己去打补丁。这个方案最初是用的xdelta，但是这个方案非常不自由，原始ROM的校验码必须完全一致才能用。后来我又制作了Windows平台的补丁工具[NitroPatcher]({% link _posts/2024-11-04-NitroPatcher.md %})，并且在后来延伸到了多个其他平台。这个补丁工具可以分析NDS的ROM结构，然后替换内部的文件，实现给游戏打补丁的能力。

但是，一直以来这个方案都无法直接对正版卡带打补丁。此前卧看微尘实现了TWiLight Menu++的“迂回汉化”，实质上是让TWiLight Menu++读写正版卡带的存档，但仍然要准备一份完整的游戏ROM。我一直希望能有一个像3DS一样通过Luma3DS来给正版卡带打补丁的方案，但是一直无人实现。好在，现在有了AI神力，我总算能够圆了多年的梦想了。

在AI的协助下，[NitroPatcherDS](https://github.com/Xzonn/NitroPatcherDS)闪亮登场。这个软件可以在主机上给正版卡带应用补丁，游戏运行时从卡带和存储卡读取数据，存档直接读写原卡带。目前主要支持3DS／2DS以及DSi。

{% include video.html bvid="BV1wDWq6TEjZ" %}

## 实现思路

正版卡带里的游戏数据是只读的，所以通过程序写入卡带是不可能实现的。3DS的[Luma3DS](https://github.com/AuroraWright/Luma3DS)和Switch的[Atmosphere](https://github.com/atmosphere-nx/atmosphere)是系统级的替换，能够在游戏读取数据文件的时候改写读取路径，从而实现补丁。但这个方案在NDS上一直无人实现。

我让AI参考了[nds-bootstrap](https://github.com/DS-Homebrew/nds-bootstrap)的实现方案，既然[TWiLight Menu++](https://github.com/DS-Homebrew/TWiLightMenu)既能运行SD卡里的NDS游戏，又能读写卡带上的存档，那说明它一定能够选择性地读取数据文件。因此，只要给这个流程增加一种数据来源，就可以在游戏读取数据时，决定这次应该访问正版卡带，还是访问SD卡里的补丁。

为了兼容之前的xzp补丁，同时也兼容国外经常使用的xdelta补丁，程序需要在首次运行时重新安排文件的位置，修改ROM头部和文件分配表，让游戏找到修改后的文件，也就是会生成一份“虚拟ROM”：它记录了修改后整个游戏的布局，以及每一段数据应该从哪里读取。游戏仍然按照ROM偏移量读取，下面的读取程序再把请求拆开，分别交给卡带或SD卡；存档则继续使用卡带自己的存储空间，汉化版和原版的保存记录能够互相读取。

## 补丁格式

补丁格式方面，支持NitroPatcher使用的`.xzp`，也支持针对整份ROM制作的`.xdelta`。`.xzp`本质上是一个ZIP压缩包，里面可以放需要替换的文件，也可以放针对单个文件的xdelta补丁。程序会读取卡带的文件系统，逐个应用这些修改，再生成虚拟ROM。我之前发布的汉化补丁可以继续使用，同时，为了推广这个格式，我还让AI制作了[NitroPatcher网页工具](https://xzonn.top/NitroPatcher/)，可以让大家自己制作补丁。

除此之外，还可以同时使用多个补丁。比如先应用汉化补丁，再应用以汉化版为基础制作的修改补丁。后一个补丁读取到的是前一个补丁处理后的虚拟ROM，最后再整理成一份映射和数据文件，游戏运行时直接读取最终结果。选择顺序会影响结果，因此界面会用`[1]`、`[2]`等数字标出补丁的应用顺序。这个能力其实是我写给宝可梦日文名字补丁用的，因为对于正版卡带来说，很多人希望宝可梦名字能保留日文，这样正版卡带读取的时候不会乱码；所以我在发布第四世代汉化补丁的时候分别做了基础汉化补丁和日文名字补丁。

首次准备需要读取卡带、检查补丁、解压和生成缓存，有些游戏会花比较长的时间；目前来看好像没什么特别好的办法。或许也可以先在电脑上生成一份虚拟ROM，但是这样xzp补丁的意义就没了，所以……大家就等吧。

## NDS也能用吗？

最初这项目叫NitroPatcher3DS，因为我本来只想给3DS用，但是后来卧看提醒我说可以支持一下其他的平台，就像TWiLight Menu++一样；所以我让AI后来又增加了DSi和NDS／DS Lite的支持，于是改名为NitroPatcherDS。

3DS和DSi有主机自己的SD卡插槽，正版卡带放在游戏卡槽里，两边可以同时读取。NDS和DS Lite就麻烦一些：Slot 1要留给正版卡带，机身本身又没有SD卡槽，这么多东西显然不可能直接塞到NDS那个4M的内存里。然后我发现世界上还有另外一个东西叫Slot 2烧录卡，也就是占用了GBA卡槽的烧录卡。而且这玩意还需要在NDS模式下启动才行，要么刷机，要么从Slot 1烧录卡启动。我自己尝试刷了半天FlashMe没结果，还把机子拆坏了；所以只能是走Slot 1烧录卡路径。为了给正版卡带打补丁，需要先插两个烧录卡，然后用Slot 1启动Slot 2，然后把Slot 1烧录卡拔了插正版卡带，然后从Slot 2启动打补丁的正版卡带……你说乱不乱吧。

而且更烦人的是，DSi上有一块专属的内存区域，NDS游戏不会去读，所以加载补丁程序没什么太大的问题；NDS没这玩意，所有程序都得写在4M的小内存上，文件多了内存就爆了，而且还可能与汉化程序冲突……另外，《宝可梦 黑／白／黑2／白2》这样的DSi增强游戏，在NDS上运行时只能使用NDS部分，完整的DSi区域无法读取，因为它压根就不认识这块区域。这种情况下甚至没法校验md5，唯一的解决方法是先在3DS或DSi上，用同一张卡带和相同的补丁顺序准备缓存，再把对应缓存目录复制到Slot 2烧录卡的存储卡上。

基于以上种种原因，这俩初代平台就被我抛弃了，能玩就玩，不能玩我也不解决问题了。

## 使用方法

程序可以从[GitHub](https://github.com/Xzonn/NitroPatcherDS/releases/latest)或者[百度网盘](https://pan.baidu.com/s/19HBT5vkzvqoA9OCl6Y4vJQ?pwd=ntpc)下载，按主机型号选择安装包：

| 主机        | 安装包                | 启动方式                                                      |
| ----------- | --------------------- | ------------------------------------------------------------- |
| 3DS／2DS    | `NitroPatcher3DS.zip` | 需要Luma3DS，使用FBI安装CIA后，从HOME菜单启动                 |
| DSi         | `NitroPatcherDSi.zip` | 需要Unlaunch，从主机SD卡启动                                  |
| DS／DS Lite | `NitroPatcherDS.zip`  | 需要支持NDS模式的Slot 2烧录卡，从存储卡根目录的`BOOT.NDS`启动 |

具体操作都在安装包里写了，这里不再复述了。

我整理了[之前发布的汉化补丁](https://pan.baidu.com/s/1maqi_aZXmVj8RbfJv1LbNA?pwd=ntpc)，以及[部分其他汉化游戏的补丁](https://pan.baidu.com/s/1u4vZy4GsA1fh69vKD7hJvw?pwd=ntpc)。

源码已经在[GitHub](https://github.com/Xzonn/NitroPatcherDS)上开源。
