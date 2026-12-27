# Commit Reef · 贡献海域

把最近 365 天的 GitHub 贡献变成海底地形。三艘小潜艇各自扫描一片海，贡献最多的那天藏着一只黄金宝箱。

[**生成我的海域 ↗**](https://guguviolet89.github.io/commit-reef/) · [English](README.md) · [作者每日更新的海域](https://github.com/GuguViolet89/commit-reef/blob/reef-output/reef.svg)

[![三艘潜艇扫描模拟贡献日历](examples/sample.svg)](https://guguviolet89.github.io/commit-reef/)

*上图使用模拟数据。也可以看看[作者公开贡献日历的快照](examples/calendar.svg)。*

## 放到 GitHub 个人主页

1. [打开生成器](https://guguviolet89.github.io/commit-reef/)，点右上角「中文」，输入 GitHub 用户名，点「下潜」。
2. 试试浅海、深渊和极光三种配色。关闭「动画」可生成静态图片。
3. 点击「下载 SVG」，将 `commit-reef.svg` 上传到个人主页仓库中与 `README.md` 相同的目录。点击「复制 Markdown」并粘贴进 README。

图片不依赖脚本、外部字体或远程素材。启用减少动态效果时，画面会直接显示完整海域。

## 每天自动更新

在个人主页仓库新建 `.github/workflows/reef.yml`，填入以下内容。工作流使用 GitHub 内置令牌，在独立的 `reef-output` 分支生成 `reef.svg`。

```yaml
name: My reef
on:
  workflow_dispatch:
  schedule:
    - cron: '17 2 * * *'

permissions:
  contents: write

jobs:
  reef:
    runs-on: ubuntu-latest
    steps:
      - uses: GuguViolet89/commit-reef@v1
        with:
          username: ${{ github.repository_owner }}
          theme: lagoon
          animated: 'true'
```

在 **Actions → My reef → Run workflow** 手动运行一次。个人主页仓库与用户名相同时，把下面两处 `YOUR_USERNAME` 都换成你的用户名，粘贴到 README。

```md
[![我的贡献海域](https://raw.githubusercontent.com/YOUR_USERNAME/YOUR_USERNAME/reef-output/reef.svg)](https://github.com/GuguViolet89/commit-reef)
```

工作流计划在每天北京时间 10 点 17 分运行，实际执行时间可能延后。内容不变时会跳过提交。若目标位置已有其他来源的同名文件，工作流会停止。可选主题有 `lagoon`、`abyss` 和 `aurora`。把 `animated` 设为 `'false'` 即可生成静态图。

## 地形和航线

一格代表一天，每列对应一周，周日在后，周六在前。地形高度按每日贡献数的对数缩放。连续一周或更久没有贡献时，海床会逐渐下沉。最高纪录并列时，宝箱放在最近的那一天。全年没有贡献时，海底不放宝箱。

三艘潜艇共享一张任务表，优先认领离自己最近的未扫描区域。活跃日越多，扫描耗时越长。提前完成的潜艇可以接手附近的任务。生成器将航线和回波时间编入 SVG 动画，灵感来自[多潜艇协同探索项目 Pelagia](https://github.com/GuguViolet89/pelagia-explore)。

## 本地使用

需要 Node.js 22 或更新版本，无需安装依赖。

```sh
git clone https://github.com/GuguViolet89/commit-reef.git
cd commit-reef
node src/cli.mjs GuguViolet89 --out reef.svg
node src/cli.mjs GuguViolet89 --theme aurora --static --out still.svg
node --test
```

用 `python3 -m http.server 8080 --bind 127.0.0.1` 启动本地网页，然后打开 [localhost:8080](http://localhost:8080)。

## 数据来源

网页首次打开使用随项目提供的公开数据快照。手动查询时，网页把输入的用户名发送到 [GitHub Contributions API](https://github.com/grubersjoe/github-contributions-api)，无需登录。第三方缓存可能与 GitHub 有时间差。

命令行默认直接读取 GitHub 公开贡献日历。设置 `GITHUB_TOKEN` 后会使用官方 GraphQL 接口，自动更新工作流也通过该接口读取数据。权限较大的个人令牌可能计入更多活动，请确认你愿意公开这些统计。图片展示用户名、贡献总量和活跃情况，不包含仓库名、源码或凭据。
