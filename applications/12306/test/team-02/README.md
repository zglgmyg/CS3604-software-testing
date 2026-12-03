# Team 02 — 12306 测试提交

组长：王颖颖（课程用户名 wyy，GitHub zglgmyg）
组员：尹佳桢

本提交包含4个黑盒缺陷候选、1个白盒缺陷候选和1个通过的白盒补充测试。每项均有独立文档、可复现脚本和实际证据。尚未与参考系统对照，最终有效性及计数由课程方评定。

## 用例索引

| 类型与编号 | 场景 | 目标实现结果 | 文档 |
| --- | --- | --- | --- |
| 黑盒 BB-02 | 同名、不同护照乘客添加 | 第一位身份从列表消失，三轮复现 | [步骤与证据](black-box-06-same-name-passengers.md) |
| 黑盒 BB-03 | 基本信息保存新密码后登录 | 新密码失败、旧密码仍可登录，三轮复现 | [步骤与证据](black-box-07-essential-password.md) |
| 黑盒 BB-06 Email address | 新增乘客时仅邮箱为空 | 被接受并持久保存，两轮复现 | [步骤与证据](black-box-required-email.md) |
| 黑盒 BB-06 Mobile number | 新增乘客时仅手机号为空 | 被接受并持久保存，两轮复现 | [步骤与证据](black-box-required-mobile.md) |
| 白盒 WB-01 | 相同姓名、相同护照再次添加 | 进入更新分支并覆盖联系方式，两轮复现 | [步骤、源码路径与证据](white-box-03-duplicate-passenger-update.md) |
| 白盒 WB-02 | 陈旧购票页面触发后端库存复查 | 拒绝与取消后恢复均通过，作为补充测试 | [步骤、源码路径与证据](white-box-04-stale-inventory.md) |

BB-03依赖对REQ-6.2中Password为可保存替换密码的解释，需参考系统或评审确认。空邮箱、空手机号按本组明确采用的“两字段均为必填”解释编写，需求原文未逐项标注必填。二者可能归属同一校验问题，不能预先保证分别计分。WB-02没有揭露缺陷。白盒路径依据源码、输入及响应定位，未采集覆盖率，未宣称覆盖百分比。

## 依赖、启动与运行

需要 Node.js 22.12+、npm、Python 3.8+（含SQLite）及Playwright配套Chromium。脚本依赖固定为 @playwright/test 1.58.2，package-lock.json锁定安装版本。

从仓库根目录，在第一个PowerShell终端启动应用并保持运行：

```powershell
cd applications/12306
.\start.bat
```

在第二个终端，从仓库根目录进入团队目录并运行：

```powershell
cd applications/12306/test/team-02
npm.cmd ci
npx.cmd playwright install chromium --no-shell
$env:BASE_URL = 'http://127.0.0.1:3000' # 改成启动器实际输出的网址
npm.cmd test
```

运行入口为 [submission.config.js](submission.config.js)，只选择上表六项。脚本文件中的其他探索用例不在默认提交运行集合中。执行期默认单worker、无重试、独立浏览器上下文。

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

现有实现上，五项缺陷候选预期触发业务断言失败，WB-02预期通过。浏览器启动失败、定位超时或前置条件不足需单独排查。WB-02要求2026-07-22的G1001可预订，应用业务时钟从2026-07-21开始推进，与电脑当前日期不同。

## 测试数据和证据

每项通过页面创建独立随机账号，初始密码Password123!，账号护照未占用。测试会保留新建账号、乘客和订单，以便复查。WB-02结束时保留一张取消订单和一张未付款订单。复跑使用新账号，避免此前数据干扰。

添加合法乘客时，除用例特意改变的字段外，统一使用China、随机姓名及护照、有效期2028-12-31、出生日期1999-02-20、Male、Adult、team02@example.com、13800000043。按My 12306 → Information management → My Passengers → Add new passengers进入，填写后Determine。

现有证据在assets/下，文档链接具体轮次。结果JSON包含执行时间、账号/乘客身份、响应及断言结果。期望行为依据来自requirements/requirements.yaml，未把目标实现的结果当作参考系统预期。

后续运行的截图及附件位于test-results/submission/和playwright-report/。请先保存需保留的证据再再次运行。只提交选定证据，不提交node_modules、运行时数据库或整份生成报告。脚本通过页面完成状态变更，监听响应以记录结果。


## 后续补充：本地已复现结果

已补充云端原先没有的六类候选及隔离自动化测试：非法日历日期、真实姓名订单查询被拒绝、陈旧余票错误进入确认、连续退款详情丢失、迟到查询覆盖首页、复选框无法取消。

**最终按根因合并为 10 类缺陷候选**；空邮箱与空手机号合并一类，大小写变体、姓名字符变体、退款关联状态不重复计数。现有默认提交集保持原样；整合清单、评估限制和新增测试运行命令见 [最终汇总 FINAL_RESULTS.md](FINAL_RESULTS.md)。

新增实测结果见 [ASSESSMENT.md](ASSESSMENT.md) 和 [DISCOVERY.md](DISCOVERY.md)。参考系统尚未对照，最终计分由课程方判断。
