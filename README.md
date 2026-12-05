# 任务看板

公开的个人任务看板。没有登录。任何人拿到链接都能看，这是故意的。

页面是静态文件，从 `data/tasks.json` 读取任务。右上角「刷新」会带上时间戳重新请求这个文件，绕过缓存。

## 本地打开

在仓库根目录执行：

```bash
python3 -m http.server 8741
```

浏览器访问 [http://127.0.0.1:8741](http://127.0.0.1:8741)。

不要直接双击 `index.html`。用 `file://` 打开时，浏览器读不到 JSON。

## 更新任务

只改 `data/tasks.json`，保存后再到页面上点「刷新」。

没有任务时写成：

```json
{
  "tasks": []
}
```

页面会显示「还没有任务」。仓库里目前有一条标了「示例」的任务，可以整条删掉。

每条任务可以写这些字段：

| 字段 | 说明 |
| --- | --- |
| `id` | 字符串，彼此不要重复 |
| `title` | 标题 |
| `goal` | 目标，可空 |
| `status` | `未开始` / `进行中` / `等待` / `阻塞` / `已完成` |
| `due` | 截止日期，`YYYY-MM-DD`，可空 |
| `priority` | `高` / `中` / `低` |
| `related` | 依赖或相关方，字符串数组。也可写在 `dependencies` |
| `progress` | 当前进度，一段文字 |
| `next` | 下一步 |
| `updatedAt` | 最后更新时间，建议带时区的 ISO 时间，例如 `2026-12-05T16:00:00+08:00`。页面一律按 Asia/Shanghai 显示 |
| `example` | `true` 时卡片会标成「示例」 |

改完 JSON 就够了，不用改 HTML。已经打开的页面点「刷新」即可看到新任务和新进度。

## 发布

静态文件已经在公开仓库 [yeshunan021/personal-task-board](https://github.com/yeshunan021/personal-task-board) 的 `main` 分支。

当前环境没有 GitHub Pages 的设置权限，也没有 Vercel 登录，所以还没有一个已经打开的公网页面。仓库页面本身只会显示源码，不是看板。

下一步只差打开 Pages：

1. 打开 [Pages 设置](https://github.com/yeshunan021/personal-task-board/settings/pages)。
2. Build and deployment 选 Deploy from a branch。
3. Branch 选 `main`，文件夹选 `/ (root)`，保存。
4. 等一两分钟，打开 [https://yeshunan021.github.io/personal-task-board/](https://yeshunan021.github.io/personal-task-board/)。

以后只改任务：编辑 `data/tasks.json`，提交并推送到 `main`，打开页面后点「刷新」。刷新请求形如 `data/tasks.json?t=时间戳`，并使用 `cache: no-store`。

也可以把同一个目录导入 Vercel：Framework Preset 选 Other，不要填构建命令，输出目录用仓库根目录。
