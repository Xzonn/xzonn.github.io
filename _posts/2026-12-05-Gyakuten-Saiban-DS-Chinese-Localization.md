---
date: 2026-12-05 22:16
head_image: 724e8ad2ac84a457f72f930445a35051.webp
head_image_height: 192
head_image_width: 384
info: 查缺补漏。
last_modified_at: 2026-12-06 15:15
links: 
  - - https://github.com/Qi-Busiyi-Hanhuazu/GyakutenSaibanDSChsLocalization
    - GitHub上本作的汉化项目
tags: AVG DS 作品发布 逆转裁判
title: NDS《逆转裁判》三部作品汉化发布
---
《复苏的逆转》很早就有汉化了，但是NDS平台上的《逆转裁判2》和《逆转裁判3》一直无人汉化，估计是因为已经有GBA的汉化了，而这两作在NDS上没什么新内容，自然没人做。好在现在有了AI，数据分析方便了很多，再加上有了官方重制版的中文，也不用愁没有文本了。

官方中文版采用了一种很奇怪的实现方案，它并没有逐句翻译日文版的文本，而是完全重写了游戏脚本，导致我最常用的导出文本→翻译→导入文本的路径走不通。好在已经有人研究过游戏脚本的格式，我只需要让把脚本导出成.py文件，然后修改.py文件即可。

发布0.9.0版本的时候我其实没怎么仔细看，等我自己亲自上手玩的时候才发现，这个官方中文版质量算不上高，里面充斥着大量的不规范用语，例如“记录”被写成了“纪录”，“咖喱”被写成了“咖哩”，我无法想象这些错误是怎么出现的，难道Capcom内部没有中文母语者进行审校吗？所以我这一个多月断断续续把三部作品全都打了一遍，才算是把所有文盲错误都矫正过来。

另外，游戏里其实很多“文本”实际上是图片，包括游戏里的选项、地点名、证物名、证物介绍等，这种方式又占存储空间又不好维护，我实在难以想象为何要用这种方案，存储不要钱的吗，Capcom？好在重制版的这些内容都改成了文本，我直接用脚本批量生成图片就行了。除此之外的一些图片都是我手动拿Photoshop修的，标题图标是我借用的官方中文版图标。

NDS《逆转裁判》三部曲的汉化到这里就告一段落了。《逆转裁判4》的文件格式与前三作不完全一致，并且官方中文版的脚本匹配起来差异比较大，再加上中文社区里对《456》的官方中文谐音处理方式有很多反对的声音，所以我就不继续搞了。祝大家玩得愉快。

## 汉化名单

- 技术／校对／美工／测试：Xzonn
- 翻译：Capcom

## 汉化说明

本项目是对Nintendo DS平台《逆转裁判》三部作品的简体中文汉化，导入了重制版的官方中文的文本，并对部分存在问题的翻译进行了修正。

图片基于重制版文本进行翻译，手动制作。部分装饰性文本保留了日文原文。

## 使用方式

对于正版卡带，请使用[NitroPatcherDS](https://github.com/Xzonn/NitroPatcherDS)。

对于其他场景，请自行获取日文版游戏，然后下载汉化补丁压缩包并解压，使用[在线网站](https://xzonn.top/NitroPatcher/)给游戏打补丁。

日文版ROM的MD5校验码（作品名链接到No-Intro网站）：

- 《[复苏的逆转](https://datomatic.no-intro.org/index.php?page=show_record&s=28&n=0186)》：`6ef03eb1598f05c1dc22c783a19925cd`
- 《[2](https://datomatic.no-intro.org/index.php?page=show_record&s=28&n=0626)》：`9c74aca5ed642d031a8f0acbcc85ef06`
- 《[3](https://datomatic.no-intro.org/index.php?page=show_record&s=28&n=1342)》：`0b936b07398f4770aca83ad5b3a16048`

补丁压缩包下载地址：

- GitHub：<https://github.com/Qi-Busiyi-Hanhuazu/GyakutenSaibanDSChsLocalization/releases/latest/>
- 百度网盘：<https://pan.baidu.com/s/1QMdTRyoXdJlOSN29KRelrw?pwd=gtsb>

## 发布日志

- 1.0.0（2026-12-05）：
  - 修正了官方中文版的部分翻译问题。
  - 补充图片汉化，修正部分图片显示问题。
- 0.9.0（2026-10-31）：
  - 初始发布版本。

## 转载须知

本补丁并不包含运行游戏所需的完整ROM。因不规范转载导致的侵权问题与本补丁无关。

转载时请务必转载完整汉化补丁，保留补丁和说明文件，并注明出处。

禁止倒卖此汉化补丁，或将本补丁转载至收费网站。禁止通过将本补丁与其他攻略/作弊码捆绑转载来收费。

谢绝以下人士转载：

- 围炉Go

## 截图预览

{% include figure.html src="724e8ad2ac84a457f72f930445a35051.webp" width="384" height="192" alt="游戏标题截图" %}

{% include figure.html src="b85fb9c9eb3096feb1369e634edddfff.webp" width="384" height="192" alt="游戏内容截图" %}
