# Team 02 — 12306 测试提交

- 组长：王颖颖（课程用户名 wyy，GitHub zglgmyg）
- 组员：尹佳桢

本组材料按根因汇总为 **10 类缺陷候选**，逐字段展开为11条场景。以下索引链接各项需求依据、测试设计、与基线的区别、复现步骤、预期与实际结果及证据。最终清单与执行批次说明见 [FINAL_RESULTS.md](FINAL_RESULTS.md)。

## 缺陷候选索引

| 编号 | 场景与需求 | 主文档及补充证据 | 执行状态与限制 |
| --- | --- | --- | --- |
| 1 | 同名、不同护照乘客覆盖旧身份，REQ-7.2 | [黑盒 BB-02](black-box-06-same-name-passengers.md) · [白盒 WB02](WB02-same-name-overwrite.md) | 独立复现，按同一根因统计 |
| 2 | 相同姓名、相同护照重复添加被接受，REQ-7.2 | [白盒 WB-01](white-box-03-duplicate-passenger-update.md) · [补证 WB01](WB01-duplicate-passport.md) | 独立复现，重复操作覆盖原记录 |
| 3 | 基本信息保存新密码后仍使用旧密码，REQ-6.2 | [黑盒 BB-03](black-box-07-essential-password.md) | 三轮复现，密码字段语义待确认 |
| 4 | 乘客邮箱或手机号为空仍可新增，REQ-7.2 | [空邮箱](black-box-required-email.md) · [空手机号](black-box-required-mobile.md) | 分别复现两轮，合并一类，必填解释待确认 |
| 5 | 不存在的日历日期被接受，REQ-3.1.3 | [WB04](WB04-invalid-date.md) | 独立复现，日历有效性解释待确认 |
| 6 | 已保存姓名无法查询订单，REQ-5.4.3 | [WB05 / WB11](WB05-name-search.md) | 撇号、下划线两个变体合并一类 |
| 7 | 陈旧余票仍允许进入确认，REQ-8.3.2、8.3.3.1 | [WB06](WB06-stale-availability.md) | 两轮复现，后端最终提交仍会拒绝超额预订 |
| 8 | 连续退款第二笔详情丢失，REQ-5.5 | [WB07 / WB08](WB07-refund-state.md) | 两轮复现，关联旧列表现象合并统计 |
| 9 | 迟到搜索响应覆盖返回后的首页，REQ-1.1、3.2 | [WB12 / D01](WB12-late-search-home.md) | 两轮复现，仅延迟真实请求，保持响应内容 |
| 10 | 车次类型复选框无法取消，REQ-1、3.6.1 | [WB13 / D02](WB13-checkbox-uncheck.md) | 两轮复现，checkbox语义解释待评审 |

所有候选尚未与参考系统对照。每个有效测试0.5分、团队最多3分，最终有效性、重复场景归并及评分由课程方判定。表内次数来自所链接文档与已保存执行记录，本次文档整理未重跑业务测试。

通过的 [WB-02 后端库存复查](white-box-04-stale-inventory.md) 作为补充测试保留。注意编号中连字符的区别：`WB-02`是通过用例，`WB02`是同名乘客覆盖的缺陷候选。

## 提交范围与辅助材料

缺陷申报以本页索引和FINAL_RESULTS.md为准。脚本中通过的C类、F类及D03至D08用于正常行为对照，不计入有效缺陷数量。旧WB09使用首页与结果页共有区域作断言，存在漏报，导航竞态以已修正的D01及WB12文档为准。黑盒与白盒对同一根因的复现、大小写和字符变体、首轮与复现轮证据均合并统计。

这些辅助用例和重复轮次有助于解释差异与稳定性，保留在脚本和证据中。只评阅缺陷时，可先使用下方筛选命令。ASSESSMENT.md等批次报告保留执行时的历史说明，当前组员和提交范围以本README为准。

## 环境准备

需要 Node.js 22.12+、npm、Python 3.8+（含SQLite）及Playwright配套Chromium。测试依赖锁定为 @playwright/test 1.58.2。Windows PowerShell使用 npm.cmd 和 npx.cmd。

完整仓库中的原始应用、基线文件及其他团队文件均保持原样。相关变化位于本组 test/team-02/ 目录。应用业务时钟从2026-07-21开始推进，与电脑当前日期不同。

## 运行入口一览

以下三套入口对应不同测试集合，需分别运行。

| 入口 | 运行范围 | 应用与数据准备 |
| --- | --- | --- |
| run-assessment.bat | 首批补充23项，含WB01、WB02、WB04、WB05/WB11、WB06、WB07/WB08 | 自动创建独立应用和数据库 |
| run-discovery.bat | 次批8项，含D01与D02 | 自动创建独立应用和数据库 |
| npm.cmd test | 最初六项，含4个黑盒候选、1个白盒候选和通过的WB-02 | 需要先手动启动12306 |

### 自动隔离运行补充测试

在仓库根目录执行官方安装入口，再运行两个批次。统一安装也会准备其他课程应用，详见 [部署指南](../../../../tools/whitebox-demo/DEPLOYMENT.md)。

```powershell
node tools/whitebox-demo/setup.mjs
.\applications\12306\test\team-02\run-assessment.bat
.\applications\12306\test\team-02\run-discovery.bat
```

只运行一个候选的示例，仍在仓库根目录执行：

```powershell
.\applications\12306\test\team-02\run-assessment.bat --grep WB11
.\applications\12306\test\team-02\run-discovery.bat --grep D01
```

聚焦补充批次的缺陷候选，可跳过通过的对照测试和旧WB09：

```powershell
.\applications\12306\test\team-02\run-assessment.bat --grep "WB0[124567]"
.\applications\12306\test\team-02\run-discovery.bat --grep "D0[12]"
```

首条选择WB01、WB02、WB04、WB05、WB06、WB07六项。WB11是WB05的姓名变体，WB08是WB07的关联状态路径，分别在主文档中保留证据。密码字段与联系方式必填两类候选使用下面的原六项入口复现。

包装脚本优先使用本机 activate-local.bat，其他机器使用已有 .venv 或 PATH 中的python。可用 WHITEBOX_PYTHON 指定python.exe绝对路径，用 PLAYWRIGHT_BROWSERS_PATH 指定已安装浏览器的位置。环境处理代码见 [env-results.bat](env-results.bat)。

首批实测为23项中14通过、9项业务断言失败，六类候选另用新实例各复现一次；次批实测为8项中6通过、2项业务断言失败，两项另各复现一次。合计31个不同功能测试、39次执行，完整记录见 [ASSESSMENT.md](ASSESSMENT.md) 与 [DISCOVERY.md](DISCOVERY.md)。

### 运行最初六项测试

从仓库根目录在第一个终端启动应用并保持运行：

```powershell
cd applications/12306
.\start.bat
```

第二个终端从仓库根目录进入团队目录：

```powershell
cd applications/12306/test/team-02
npm.cmd ci
npx.cmd playwright install chromium --no-shell
$env:BASE_URL = 'http://127.0.0.1:3000' # 改为启动器实际输出的网址
npm.cmd test
```

[submission.config.js](submission.config.js) 仅选择最初六项。可列出用例、指定用例或显示浏览器：

```powershell
npm.cmd test -- --list
npm.cmd test -- --grep BB-02
npm.cmd test -- --grep BB-03
npm.cmd test -- --grep Email
npm.cmd test -- --grep Mobile
npm.cmd test -- --grep WB-01
npm.cmd test -- --grep WB-02
npm.cmd run test:headed
npx.cmd playwright show-report playwright-report
```

原六项测试使用独立浏览器上下文，通过UI注册随机账号并创建乘客，保留数据以便复查。合法乘客使用China、独立姓名和护照、有效期2028-12-31、出生日期1999-02-20、Male、Adult、team02@example.com、13800000043，各用例再按设计改变字段。WB-02使用2026-07-22的G1001商务座，并保留一张取消订单和一张未付款订单。

## 结果与证据说明

揭露缺陷的断言在当前实现上预期失败，批次可能返回退出码1。浏览器启动错误、定位超时和前置条件不足需结合日志另行判断。历史执行结果见各用例文档及 [最终汇总](FINAL_RESULTS.md)。

- 已提交的截图、API记录、失败断言和执行行位于 assets/，各用例链接具体文件和轮次。
- 自动隔离批次的新运行产物位于仓库根目录 .local-runtime/assessment/ 和 .local-runtime/discovery/。
- 原六项的新运行产物位于团队目录 test-results/submission/ 和 playwright-report/。重新运行前请保存需要保留的证据。
- 白盒文档指出源码条件或路径；补充批次采集Python执行行，执行行数据不代表分支覆盖率。原六项未采集覆盖率。
- 期望行为依据来自 requirements/requirements.yaml，原文存在解释空间的候选已逐项注明。空邮箱和空手机号采用本组确认的必填解释。
- 新增API证据已做身份字段脱敏，截图中的账号和乘客为隔离测试的虚构数据，具体处理见 FINAL_RESULTS.md。仓库中的示例密码为课程种子或测试创建的口令。

依赖、运行时数据库、整份生成报告与本机环境文件未纳入提交。
