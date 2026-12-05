(function () {
  const DATA_URL = "data/tasks.json";
  const SHANGHAI = "Asia/Shanghai";

  const STATUS_ORDER = ["未开始", "进行中", "等待", "阻塞", "已完成"];
  const STATUS_ALIAS = {
    todo: "未开始",
    "not-started": "未开始",
    pending: "未开始",
    doing: "进行中",
    "in-progress": "进行中",
    in_progress: "进行中",
    wip: "进行中",
    waiting: "等待",
    blocked: "阻塞",
    done: "已完成",
    complete: "已完成",
    completed: "已完成",
  };
  const STATUS_COLOR = {
    未开始: "#8a8175",
    进行中: "#2a4664",
    等待: "#8a5a12",
    阻塞: "#8f3224",
    已完成: "#2f6a45",
  };
  const PRIORITY_ALIAS = {
    high: "高",
    p0: "高",
    p1: "高",
    medium: "中",
    med: "中",
    p2: "中",
    low: "低",
    p3: "低",
  };
  const PRIORITY_RANK = { 高: 0, 中: 1, 低: 2 };

  const refreshButton = document.querySelector("#refresh");
  const refreshLabel = refreshButton.querySelector(".label");
  const meta = document.querySelector("#meta");
  const app = document.querySelector("#app");

  let loading = false;

  refreshButton.addEventListener("click", function () {
    loadAndRender();
  });

  loadAndRender();

  function loadAndRender() {
    if (loading) return;
    setLoading(true);
    fetchTasks()
      .then(function (tasks) {
        render(tasks);
        meta.textContent = "刚刚读取 · " + formatShanghai(new Date());
      })
      .catch(function (error) {
        renderError(error);
        meta.textContent = "读取失败 · " + formatShanghai(new Date());
      })
      .finally(function () {
        setLoading(false);
      });
  }

  function setLoading(on) {
    loading = on;
    refreshButton.classList.toggle("is-busy", on);
    refreshButton.setAttribute("aria-busy", on ? "true" : "false");
    refreshLabel.textContent = on ? "刷新中" : "刷新";
  }

  function fetchTasks() {
    const url = DATA_URL + "?t=" + Date.now();
    return fetch(url, { cache: "no-store" }).then(function (response) {
      if (!response.ok) {
        const error = new Error("http");
        error.code = "http";
        error.status = response.status;
        throw error;
      }
      return response.text().then(function (text) {
        let data;
        try {
          data = JSON.parse(text);
        } catch (parseError) {
          const error = new Error("json");
          error.code = "json";
          throw error;
        }
        const tasks = Array.isArray(data) ? data : data && data.tasks;
        if (!Array.isArray(tasks)) {
          const error = new Error("shape");
          error.code = "shape";
          throw error;
        }
        return tasks.filter(isObject).map(normalizeTask).sort(compareTasks);
      });
    });
  }

  function render(tasks) {
    app.replaceChildren();
    if (tasks.length === 0) {
      app.append(emptyState());
      return;
    }
    app.append(summaryBar(tasks), board(tasks));
  }

  function renderError(error) {
    const box = el("div", "error");
    box.append(el("h2", null, "没读到任务数据"));
    box.append(el("p", null, errorMessage(error)));
    app.replaceChildren(box);
  }

  function errorMessage(error) {
    if (error && error.code === "http") {
      return "没有读到 data/tasks.json（HTTP " + error.status + "）。确认文件就在站点的 data 目录里，然后点刷新。";
    }
    if (error && error.code === "json") {
      return "data/tasks.json 不是合法的 JSON。检查引号、逗号和括号后，再点刷新。";
    }
    if (error && error.code === "shape") {
      return "data/tasks.json 里需要有一个 tasks 数组。改好后点刷新。";
    }
    return "网络请求失败。请用本地服务器或已发布的网址打开，不要直接双击 HTML 文件，然后点刷新。";
  }

  function emptyState() {
    const box = el("div", "empty");
    box.append(el("h2", null, "还没有任务"));
    box.append(el("p", null, "把任务写进 data/tasks.json。tasks 留空数组就是这个空状态。"));
    box.append(el("p", null, "保存后点右上角「刷新」。新任务和改过的进度会重新读出来。"));
    return box;
  }

  function summaryBar(tasks) {
    const counts = countByStatus(tasks);
    const bar = el("div", "summary");
    bar.append(stat(String(tasks.length), "全部"));
    orderedStatuses(counts).forEach(function (status) {
      bar.append(stat(String(counts.get(status)), status));
    });
    return bar;
  }

  function board(tasks) {
    const counts = countByStatus(tasks);
    const root = el("div", "board");
    orderedStatuses(counts).forEach(function (status) {
      const column = el("section", "column");
      column.style.setProperty("--status", STATUS_COLOR[status] || "#5c564e");
      const head = el("div", "col-head");
      head.append(el("h2", null, status));
      head.append(el("span", "count", String(counts.get(status))));
      const stack = el("div", "stack");
      tasks
        .filter(function (task) {
          return task.status === status;
        })
        .forEach(function (task) {
          stack.append(taskCard(task));
        });
      column.append(head, stack);
      root.append(column);
    });
    return root;
  }

  function taskCard(task) {
    const card = el("article", "card");
    const head = el("div", "card-head");
    head.append(seal(task.priority));
    if (task.example) head.append(el("span", "example-tag", "示例"));
    head.append(el("span", "status-chip", task.status));

    const title = el("h3", "title", task.title);
    const goal = field("目标", task.goal, !task.goal);
    const progress = field("进度", task.progress, !task.progress);
    const next = field("下一步", task.next, !task.next);
    next.classList.add("next");

    const facts = el("div", "facts");
    facts.append(dueFact(task));
    facts.append(textFact("相关方", task.related.length ? task.related.join("、") : "未填写", task.related.length === 0));
    facts.append(updatedFact(task));

    card.append(head, title, goal, progress, next, facts);
    return card;
  }

  function seal(priority) {
    const node = el("span", "seal " + priorityClass(priority), priority && priority !== "未标" ? priority : "—");
    node.title = "优先级 " + (priority || "未标");
    return node;
  }

  function field(label, value, muted) {
    const node = el("div", "field");
    node.append(el("span", "k", label));
    node.append(el("span", muted ? "v muted" : "v", value || "未写"));
    return node;
  }

  function textFact(label, value, muted) {
    const node = el("div", "fact");
    node.append(el("span", "k", label));
    node.append(el("span", muted ? "v muted" : "v", value));
    return node;
  }

  function dueFact(task) {
    const due = dueLabel(task.due, task.status);
    const node = el("div", "fact");
    node.append(el("span", "k", "截止"));
    if (!task.due) {
      node.append(el("span", "v muted", "未定"));
      return node;
    }
    const time = document.createElement("time");
    time.className = due.overdue ? "v overdue" : "v";
    time.dateTime = task.due;
    time.textContent = due.text;
    node.append(time);
    return node;
  }

  function updatedFact(task) {
    const node = el("div", "fact");
    node.append(el("span", "k", "更新"));
    if (!task.updatedAt) {
      node.append(el("span", "v muted", "未记录"));
      return node;
    }
    const time = document.createElement("time");
    time.className = "v";
    time.dateTime = task.updatedAt;
    time.textContent = task.updatedLabel;
    node.append(time);
    return node;
  }

  function stat(number, label) {
    const node = el("div", "stat");
    node.append(el("span", "n", number));
    node.append(el("span", "l", label));
    return node;
  }

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  function normalizeTask(raw) {
    const priority = normalizePriority(raw.priority);
    const status = normalizeStatus(raw.status);
    const updatedAt = stringOrEmpty(raw.updatedAt);
    return {
      id: stringOrEmpty(raw.id),
      example: Boolean(raw.example),
      title: stringOrEmpty(raw.title) || "未命名任务",
      goal: stringOrEmpty(raw.goal),
      status: status,
      due: normalizeDue(raw.due),
      priority: priority,
      related: uniqueList(
        asList(raw.related).concat(asList(raw.dependencies), asList(raw.dependsOn))
      ),
      progress: stringOrEmpty(raw.progress),
      next: stringOrEmpty(raw.next || raw.nextStep),
      updatedAt: updatedAt,
      updatedLabel: formatUpdated(updatedAt),
    };
  }

  function normalizeStatus(value) {
    const text = stringOrEmpty(value);
    if (!text) return "未开始";
    const alias = STATUS_ALIAS[text.toLowerCase()];
    return alias || text;
  }

  function normalizePriority(value) {
    const text = stringOrEmpty(value);
    if (!text) return "";
    return PRIORITY_ALIAS[text.toLowerCase()] || text;
  }

  function normalizeDue(value) {
    const text = stringOrEmpty(value);
    if (!text) return "";
    const match = text.match(/^(\d{4}-\d{2}-\d{2})/);
    return match ? match[1] : text;
  }

  function compareTasks(a, b) {
    const priorityDelta = (PRIORITY_RANK[a.priority] ?? 9) - (PRIORITY_RANK[b.priority] ?? 9);
    if (priorityDelta) return priorityDelta;
    const aDue = a.due || "9999-99-99";
    const bDue = b.due || "9999-99-99";
    if (aDue !== bDue) return aDue < bDue ? -1 : 1;
    return a.title.localeCompare(b.title, "zh");
  }

  function countByStatus(tasks) {
    const counts = new Map();
    tasks.forEach(function (task) {
      counts.set(task.status, (counts.get(task.status) || 0) + 1);
    });
    return counts;
  }

  function orderedStatuses(counts) {
    const known = STATUS_ORDER.filter(function (status) {
      return counts.has(status);
    });
    const extra = Array.from(counts.keys())
      .filter(function (status) {
        return STATUS_ORDER.indexOf(status) === -1;
      })
      .sort(function (a, b) {
        return a.localeCompare(b, "zh");
      });
    return known.concat(extra);
  }

  function dueLabel(due, status) {
    if (!due) return { text: "未定", overdue: false };
    const pretty = formatDue(due);
    if (status === "已完成" || !/^\d{4}-\d{2}-\d{2}$/.test(due)) {
      return { text: pretty, overdue: false };
    }
    const today = shanghaiToday();
    if (due === today) return { text: pretty + " · 今天", overdue: false };
    if (due < today) return { text: pretty + " · 已过期", overdue: true };
    return { text: pretty, overdue: false };
  }

  function formatDue(due) {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(due);
    if (!match) return due;
    return Number(match[1]) + "年" + Number(match[2]) + "月" + Number(match[3]) + "日";
  }

  function formatUpdated(value) {
    if (!value) return "未记录";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return value;
    return formatShanghai(date);
  }

  function formatShanghai(date) {
    return new Intl.DateTimeFormat("zh-CN", {
      timeZone: SHANGHAI,
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    }).format(date);
  }

  function shanghaiToday() {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: SHANGHAI,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date());
  }

  function asList(value) {
    if (Array.isArray(value)) {
      return value.map(function (item) {
        return String(item).trim();
      }).filter(Boolean);
    }
    if (typeof value === "string" && value.trim()) return [value.trim()];
    return [];
  }

  function uniqueList(items) {
    const seen = new Set();
    const result = [];
    items.forEach(function (item) {
      if (seen.has(item)) return;
      seen.add(item);
      result.push(item);
    });
    return result;
  }

  function stringOrEmpty(value) {
    if (value == null) return "";
    return String(value).trim();
  }

  function isObject(value) {
    return Boolean(value) && typeof value === "object" && !Array.isArray(value);
  }

  function priorityClass(priority) {
    if (priority === "高") return "high";
    if (priority === "中") return "mid";
    if (priority === "低") return "low";
    return "unknown";
  }
})();
