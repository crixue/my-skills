# 探索模式（语言/架构无关 + 老项目专属）

Phase 1 的详细操作手册。先按语言无关顺序摸清全貌，再用对应语言/形态的速查表深挖，最后落实配置源核实与软件依赖探索。

## 目录

1. [语言无关探索顺序与首批命令](#1-语言无关探索顺序与首批命令)
2. [各语言/形态速查表](#2-各语言形态速查表)
3. [无框架/自研框架识别启发](#3-无框架自研框架识别启发)
4. [老项目专属踪迹](#4-老项目专属踪迹)
5. [配置源核实清单](#5-配置源核实清单)
6. [软件依赖探索模式](#6-软件依赖探索模式)

---

## 1. 语言无关探索顺序与首批命令

探索顺序（9 步）：项目根 → 源码目录 → 入口点 → 接口层 → 业务逻辑 → 数据层 → 配置 → 横切设施 → 外部调用。

首批命令（尽量并行执行）：

```bash
# 项目结构：直接查看仓库根，再看两层子目录

# 按扩展名统计源码规模（存在哪些语言一看便知）
glob "**/*.java"  "**/*.py"   "**/*.go"  "**/*.php"  "**/*.cs"
glob "**/*.c"     "**/*.cpp"  "**/*.js"  "**/*.ts"   "**/*.sql"  "**/*.sh"

# 构建与依赖文件
glob "**/pom.xml" "**/build.gradle" "**/package.json" "**/go.mod"
glob "**/*.csproj" "**/requirements*.txt" "**/pyproject.toml"
glob "**/composer.json" "**/Makefile" "**/CMakeLists.txt"

# 配置文件（老项目多格式共存，全都要找）
glob "**/application*.yml" "**/*.properties" "**/*.ini" "**/*.conf"
glob "**/.env*" "**/appsettings*.json" "**/*.xml" "**/web.config"

# 文档残片（哪怕过时也有价值）
glob "**/README*" "**/CHANGELOG*" "**/docs/**" "**/*.wiki"
```

---

## 2. 各语言/形态速查表

### Java（Spring 全家桶，及更老的 Struts / 直写 Servlet）

| 找什么 | 怎么找 |
|---|---|
| 版本/框架 | `pom.xml` / `build.gradle` |
| 入口 | `main()`、`web.xml`、`@SpringBootApplication` |
| 接口 | `@RestController` / `@Controller` / `@WebServlet` / `struts-config.xml` |
| 数据层 | `@Mapper`、`*Mapper.xml`、`extends JpaRepository`、裸 JDBC `prepareStatement` |
| 外部调用 | `@FeignClient`、`RestTemplate`、`WebClient`、`HttpClient` |
| 调度 | `@Scheduled`、quartz 配置 |
| 配置 | `application*.yml`、`bootstrap.yml`、`*.properties` |

### Node.js / TypeScript

| 找什么 | 怎么找 |
|---|---|
| 版本/框架 | `package.json`（express / koa / @nestjs/core / 无框架） |
| 路由 | `app.get/post/...`、`router.*`、`@Get()` |
| 数据层 | `Model.init`、`@Entity`、`mongoose.model`、裸 `mysql.query` |
| 外部调用 | `axios`、`node-fetch`、`got` |
| 配置 | `.env`、`config/` 目录 |

### Python

| 找什么 | 怎么找 |
|---|---|
| 版本/框架 | `requirements.txt`、`pyproject.toml`（django / flask / fastapi / 无框架脚本） |
| 路由 | `@app.route`、`APIRouter`、`urlpatterns` |
| 数据层 | `models.Model`、`class X(Base)`、裸 `cursor.execute` |
| 外部调用 | `requests`、`httpx`、`aiohttp` |
| 配置 | `settings.py`、`.env`、`config.py` |

### Go

| 找什么 | 怎么找 |
|---|---|
| 模块 | `go.mod` |
| 路由 | `r.GET/POST`、`http.HandleFunc` |
| 数据层 | `gorm.Model`、裸 `db.Query` |
| 配置 | `config.yaml`、viper、环境变量 |

### .NET

| 找什么 | 怎么找 |
|---|---|
| 框架 | `*.csproj` → `<TargetFramework>` |
| 控制器 | `[ApiController]`、`ControllerBase`；更老的找 `.aspx` / `.ashx` |
| 数据层 | `DbContext`、`DbSet<>`、裸 `SqlCommand` |
| 配置 | `appsettings*.json`、`web.config` |

### PHP

| 找什么 | 怎么找 |
|---|---|
| 框架 | `composer.json`（laravel / symfony / thinkphp / 无框架混写） |
| 入口 | `index.php`、`public/`、路由文件 |
| 数据层 | `DB::`、`mysqli_`、`PDO` |
| 配置 | `.env`、`config/*.php` |

### C / C++ / 嵌入式

| 找什么 | 怎么找 |
|---|---|
| 构建 | `Makefile`、`CMakeLists.txt`、`.vcxproj` |
| 入口 | `main(` |
| 外部接口 | socket、串口、文件读写 |
| 配置 | 头文件宏定义、`.cfg`、`.ini` |

### Shell / 批处理脚本堆

| 找什么 | 怎么找 |
|---|---|
| 入口 | crontab；脚本互调关系（grep 脚本名互查） |
| 数据处理 | `sqlplus` / `mysql` / `psql` 调用；awk/sed 处理文件 |
| 调度 | crontab、autosys、airflow DAG |

### SQL / 存储过程

| 找什么 | 怎么找 |
|---|---|
| 存储过程 | glob `**/*.sql`；grep `CREATE PROCEDURE` / `PROC` / `FUNCTION` / `TRIGGER` |
| 表结构 | `CREATE TABLE`；或由 ORM 实体反推 |
| 业务规则 | 长存储过程逐段读——作为一等公民纳入 KB，不是附属品 |

---

## 3. 无框架/自研框架识别启发

常见框架信号全部落空时：

- 找 `main()` / CGI / 直接注册的 servlet / 自研路由表（常是配置文件或 switch 大表）
- 看部署产物形态反推运行时：`.war`、裸目录、单二进制、FTP 上传的脚本
- 读启动脚本（`start.sh`、systemd 单元、批处理文件）反推进程模型
- 自研框架：找"全家共用的基类/工具包"，把它当作事实上的框架记录在 KB 里

---

## 4. 老项目专属踪迹

### git 考古法

```bash
git log --reverse          # 首次提交时间 → 项目年龄
git log --since="1 year ago" --stat   # 最近活跃模块分布 → 活代码线索
git log -S "关键词"         # 某功能何时引入/删除
git blame <文件>            # 最后触碰者与时间分层
```

提交时间明显分层（早期密集、近年零星）说明大部分代码进入"维护态"——活跃度低的模块优先做存活性判定。

### 地质分层信号

同一仓库出现多种时代风格（Struts 与 Spring Boot 并存、xml 配置与注解混用、两套 ORM）→ 按时期标注归属，不强行统一描述。详见 `legacy-anti-patterns.md` 第 1 条。

### 入口迷失对策

找不到入口时：git log 追首次提交文件 → grep 谁引用了这个类/脚本 → 查部署脚本与 crontab。仍找不到 → 归入"遗留黑盒模块"并标待考，不武断宣布死代码。

---

## 5. 配置源核实清单

对应 Phase 0 追加的 6 项，逐一落实：

| Phase 0 提问项 | 核实方式 |
|---|---|
| 1. 仓库内配置 | glob 验证用户给的路径存在；补充 glob 发现的其余配置 |
| 2. 独立配置仓 | 用户给路径则核实；在构建脚本/CI 里找 checkout 线索 |
| 3. 配置中心 | 依赖文件里的 client 包；配置里的 server 地址 |
| 4. 服务器侧配置 | 启动脚本、systemd 单元、crontab、Dockerfile/entrypoint |
| 5. DB 配置表 | SQL 里的 `sys_config` / `config` 类表名 |
| 6. CI/CD | `Jenkinsfile`、`.gitlab-ci.yml`、`.github/workflows`；全无则说明"靠手工" |

**差异处理**：用户口述与实际不符 → 以实际为准，差异记入 KB 的"配置来源图"。

---

## 6. 软件依赖探索模式

Phase 1 内落实 KB 核心层 C5「核心软件依赖」的素材采集。**软件依赖 ≠ 运行时依赖**——前者是代码进程内部依赖的库/框架/语言运行时/系统级二进制/vendored 副本（升级风险面），后者是运行进程外部需要的数据库/MQ/远程服务（可用性面）。老项目最沉默、代价最大的坑往往在软件依赖上。

### 6.1 依赖清单入口（按语言）

| 语言/生态 | 主清单文件 | 锁文件 | 说明 |
|---|---|---|---|
| Python | `pyproject.toml`、`requirements*.txt`、`setup.py`、`setup.cfg`、`Pipfile` | `uv.lock`、`poetry.lock`、`Pipfile.lock`、`requirements-lock.txt` | pyproject 是新标准；老项目可能只有 requirements.txt 或 setup.py |
| Java | `pom.xml`、`build.gradle`、`build.gradle.kts`、`ivy.xml` | 无锁文件（Maven/Gradle 靠 SNAPSHOT 与 version range） | 老 Java 项目常有 `lib/` 目录直接放 jar |
| Node.js | `package.json` | `package-lock.json`、`yarn.lock`、`pnpm-lock.yaml` | 老项目可能只有 package.json 无锁文件 |
| Go | `go.mod` | `go.sum` | 更老的项目用 `vendor/` 或 dep/glide 遗留文件 |
| .NET | `*.csproj`、`packages.config`（老 .NET Framework） | `packages.lock.json` | 老 .NET 项目 `packages.config` 是核心 |
| PHP | `composer.json` | `composer.lock` | 更老的用 PEAR |
| Ruby | `Gemfile`、`*.gemspec` | `Gemfile.lock` | |
| C/C++ | `CMakeLists.txt`、`conanfile.txt`/`conanfile.py`、`vcpkg.json`、`Makefile` | `conan.lock` | 常见做法：`third_party/` 目录直接放源码 |
| Rust | `Cargo.toml` | `Cargo.lock` | |

**优先级**：先读**声明文件**（`pyproject.toml`/`pom.xml`…）——它承载了人的意图（版本范围、注释、TODO）；再交叉**锁文件**——它承载了机器解析后的真实版本。声明文件的注释是 KB C5「版本锁定原因」章节的核心素材。

### 6.2 系统级依赖（最容易被漏）

老项目最常见的"跟着 README 装完还是跑不起来"就是系统级依赖。埋点：

- **Dockerfile 里的 RUN**：`RUN apt-get install`、`RUN yum install`、`RUN apk add`——列出所有系统包
- **README/INSTALL 里的手动步骤**：`brew install`、`apt-get install` 命令；"请先安装 XXX" 段
- **CI 配置里的 setup 步骤**：`.github/workflows/*.yml` 里的 `apt install`、`brew install`
- **构建脚本**：`Makefile` 的 target、`configure` 脚本的 check
- **代码里的 subprocess 调用**：`grep` 搜 `subprocess.run\|os.system\|Runtime.exec\|exec.Command`——看是否调了外部 CLI 工具（`pandoc`、`tesseract`、`ffmpeg`、`gs`、`git`…）

命令：

```bash
# Dockerfile 系统包扫描
grep -E "RUN (apt-get|yum|apk|brew|dnf) install" Dockerfile*

# 代码里的外部 CLI 调用
grep -rn "subprocess\|os\.system\|Runtime\.exec\|exec\.Command" --include="*.py" --include="*.java" --include="*.go" | head -50
```

### 6.3 vendored / 复制副本识别

vendored 副本是"目录名与某个开源库同名、内容也像该库源码、但不是通过包管理器安装的"——它的存在本身说明依赖管理曾经出过问题（原库有 bug 需要临时打补丁、当年版本冲突绕不开、上游太活跃锁不住……）。

启发式识别：

1. **目录名匹配开源库**：`grep -rn` 项目根目录，看是否有名字与 PyPI/npm/Maven 已知包同名的目录，例如 `langchain_google_genai/`、`requests/`、`lodash/`、`commons-lang/`
2. **顶部注释含关键词**：`grep -rn "copied from\|vendored from\|forked from\|adapted from\|based on" --include="*.py" --include="*.js" --include="*.java" | head -30`
3. **单独大目录内含完整包结构**：一个子目录里有独立的 `__init__.py` + 多个内部私有模块（`_common.py`、`_utils.py` 前缀下划线），像是独立包被搬进来
4. **文件头 license 信息与项目主 license 不一致**：MIT vs Apache 2.0，说明来源不同
5. **`third_party/`、`vendor/`、`external/`、`libs/` 目录**：命名即自曝

发现后要回答三个问题：
- **抄自哪个包的哪个版本**（找线索：文件头注释、`__version__` 常量、git log 首次提交的 commit message）
- **抄入后是否改过**（`git log --follow <目录>` 看后续修改次数）
- **当前是否还在使用**（全仓库 grep import 引用面——零引用即死代码）

### 6.4 依赖锁定原因考古

`langchain==1.2.10` 精确锁定和 `langchain>=1.2` 下限锁的含义完全不同。精确锁通常有具体故事，KB 必须尝试还原：

- **声明文件里的注释**：`pyproject.toml`/`pom.xml`/`package.json` 里 `#` `//` `<!--` 的注释——原样引用进 KB
- **提交信息考古**：

```bash
git log -S "库名" -- pyproject.toml           # 找该库版本变更的提交
git log -S "==1.2.10" -- pyproject.toml       # 找精确版本被首次引入的提交
git log --all --grep="upgrade\|downgrade\|pin\|revert" -- pyproject.toml
```

- **CHANGELOG/RELEASE_NOTES 关键字**：`grep -i "upgrade\|downgrade\|pin\|freeze\|lock\|revert"`
- **代码里的 workaround 注释**：`grep -rn "TODO.*upgrade\|FIXME.*version\|HACK.*version\|# Workaround"`——常暗示某库的 bug 被绕过

找不到原因是常态；此时按「待考」四要素登记，不硬编结论。

### 6.5 Deprecated / 弃用扫描

未来重构必然会碰到的一层。命令：

```bash
# Python
grep -rn "@deprecated\|DeprecationWarning\|PendingDeprecationWarning\|@DeprecationWarning" --include="*.py"

# Java
grep -rn "@Deprecated" --include="*.java"

# JS/TS
grep -rn "@deprecated" --include="*.ts" --include="*.js"

# 通用注释
grep -rn -i "DEPRECATED\|OBSOLETE\|LEGACY" --include="*.py" --include="*.java" --include="*.ts" | head -50
```

发现的每个 deprecated 类/函数都要在 KB C5 的「已弃用与待升级」子章节登记：位置、是否仍被引用（若无引用则是死代码，进 S3）、是否有明确的替代方案。

### 6.6 采集清单（照此逐项落实到 KB C5 六类）

| C5 子类 | 采集动作 | 数据源 |
|---|---|---|
| ① 语言运行时 + 系统级二进制 | 读语言版本声明；扫 Dockerfile RUN；grep subprocess/CLI 调用 | `pyproject.toml`/`pom.xml` 语言版本；`Dockerfile`；`README` |
| ② 主框架及精确版本 | 从声明文件抽出被判定为"框架"的库（Spring/FastAPI/Django/Rails…）+ 版本 | 声明文件 + 锁文件交叉 |
| ③ 关键库按用途分组 | 剩余库按用途聚类（数据/通信/序列化/DB/LLM SDK…） | 声明文件 + 交叉代码 import 判断实际用途 |
| ④ 版本锁定原因 | 原样引用声明文件注释 + git log 考古 + workaround 注释 | 见 6.4 |
| ⑤ vendored 副本 | 按 6.3 启发式识别；每项含"抄自/时间/改动/引用面" | 见 6.3 |
| ⑥ 已弃用与待升级 | 按 6.5 扫描；每项含位置、引用面、替代方案 | 见 6.5 |
