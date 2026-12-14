---
date: 2025-06-26 23:37
head_image: d02bdc87a357b7626e200ec6c4800256.webp
head_image_height: 567
head_image_shown: false
head_image_width: 1008
info: 删注册表。
last_modified_at: 2026-12-14 23:19
logs: 
  - 2025-07-07：添加一个卸载脚本。
  - 2026-12-14：添加屏蔽Ｂ○网盘“智能播放器”和Ｑ○网盘文件关联的脚本。
no_comment: true
no_sidenav: true
tags: 技术指南
title: 删除某些网盘附带的“智能看图”等工具的文件关联
---
<div class="alert alert-success" markdown="1" style="text-align: center; font-size: 150%;">
**[下载Ｂ○网盘“智能看图”卸载脚本]({{ "assets/attachments/uninstall-image-viewer.bat" | relative_url }})**

**[下载Ｂ○网盘“智能播放器”屏蔽脚本]({{ "assets/attachments/hide-netdisk-player.bat" | relative_url }})**

**[下载Ｑ○网盘文件关联屏蔽脚本]({{ "assets/attachments/hide-quark-player.bat" | relative_url }})**

（请用管理员权限运行）
</div>

某网盘更新到7.58版本之后附带了一个“智能看图”软件，关联了一堆常见图片格式。这个软件的名字前面加了个空格，所以在默认程序列表里很靠前。目前该网盘里没有删除这个功能的设置，所以需要手动编辑一下注册表，先按 <kbd>Ctrl</kbd> + <kbd>R</kbd> 打开“运行”窗口，输入`regedit`并回车，打开注册表编辑器，然后删除以下项目：

```
HKEY_CLASSES_ROOT\BaiduNetdiskImageViewerAssociations
HKEY_CURRENT_USER\Software\Baidu\BaiduNetdiskImageViewer
HKEY_CURRENT_USER\Software\RegisteredApplications\BaiduNetdiskImageViewer
```

程序目录位于该网盘的安装目录内，默认为：

```
%APPDATA%\baidu\BaiduNetdisk\module\ImageViewer
```

不知道一个网盘软件为什么要捆绑一个看图软件，干好自己的事不行吗？另一个网盘甚至直接把客户端捆绑了浏览器，我用Chrome或者Edge不好吗，用你那破浏览器干啥？

（2025-07-07更新）：最近这个网页访问量挺多，看来是有许多人被这个软件烦到了。这里提供一个批量删除的脚本，直接复制到记事本中，另存为`remove_image_viewer.bat`（注意，请确保保存时的编码是“ANSI”或“GBK”“GB2312”），然后双击运行即可：

<div class="alert alert-success" markdown="1" style="text-align: center; font-size: 150%;">
**[下载Ｂ○网盘“智能看图”卸载脚本]({{ "assets/attachments/uninstall-image-viewer.bat" | relative_url }})**（请用管理员权限运行）
</div>

（2026-12-14更新）：这个网盘不知道是不是又缺PV/UV了，绑了个“智能播放器”，这似乎是核心功能，直接卸掉好像还会出错，所以只能眼不见心不烦，把它们从“打开方式”里去掉不就好了嘛！Codex，启动！

在注册表的以下两个位置分别新建一个名为`NoOpenWith`的字符串值，数值数据留空：

```
HKEY_CURRENT_USER\Software\Classes\Applications\BaiduNetdiskPlayer.open
HKEY_CURRENT_USER\Software\Classes\BaiduNetdiskPlayerAssociations
```

不过，这个智能播放器还给每种文件格式都单独添加了一项，这种就要手动写个脚本批量清除掉。脚本同样放到下面了。

还有它的好朋友Ｑ○网盘，翻了一下注册表，音频、图片、网页、电子书、压缩包，甚至连Markdown文件都关联了。Codex，启动，把Ｑ○网盘在当前用户和系统里登记的文件关联全部清除！

<div class="alert alert-success" markdown="1" style="text-align: center; font-size: 150%;">
**[下载Ｂ○网盘“智能播放器”屏蔽脚本]({{ "assets/attachments/hide-netdisk-player.bat" | relative_url }})**

**[下载Ｑ○网盘文件关联屏蔽脚本]({{ "assets/attachments/hide-quark-player.bat" | relative_url }})**
</div>

右键点击下载的脚本，选择“以管理员身份运行”，然后确认即可。
