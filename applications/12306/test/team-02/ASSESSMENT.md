# 第二组 12306 本地执行与估分

后续更新：新增 8 个定向功能测试，6 个通过；D01、D02 两个新独立候选均在首轮及全新实例复现轮触发。详见 [继续探索结果](DISCOVERY.md)。之前 WB09 通过不能排除导航竞态，其断言使用了首页与结果页共有的区域，本轮已用首页独有区域纠正检查。

执行日期：2026-12-03（北京时间）。代码基准：cfacdb1322043bbd3b34b90ac74ad65fef9595c7。

## 实际结果

第一轮 23 个用例：14 通过、9 失败、0 跳过；耗时约 100 秒。失败均到达业务预期断言，未将测试启动错误计作缺陷。
第二轮使用新应用副本和新数据库，对六个独立候选各复现一次：6 个均在相同业务断言失败。
最初沙箱内无法访问隔离服务的尝试已中止；以上统计仅来自允许本机端口访问后的完整运行。

## 按根因合并后的申报与估分

| 申报项 | 用例 | 需求 | 实际结果 | 本地估分 |
| --- | --- | --- | --- | --- |
| 同名同护照被当作更新接受 | WB01；F03 为大小写变体 | REQ-7.2 | 两次添加返回相同 id 和成功消息，未拒绝重复护照 | 候选 0.5 |
| 同名不同护照覆盖旧身份 | WB02 | REQ-7.2 | 第二次添加覆盖旧护照，刷新后旧身份消失 | 候选 0.5 |
| 系统已接受的姓名不能查询订单 | WB05、WB11 合并 | REQ-5.4.3 | 已支付订单的真实姓名被关键词白名单拒绝；WB11 使用原始种子姓名 | 候选 0.5 |
| 余票变化后仍使用旧缓存打开确认 | WB06 | REQ-8.3.2、REQ-8.3.3.1 | 同一账号另一页锁定最后一席后，旧页没有缺票提示且打开确认 | 候选 0.5 |
| 连续退款时第二笔退款详情为空 | WB07；WB08 是关联状态现象 | REQ-5.5 | 第一次退款清空缓存，第二次弹窗缺少车次、日期和金额 | 候选 0.5 |
| 不存在的日历日期被接受 | WB04 | REQ-3.1.3 | 2026-07-32 进入结果页，没有日期错误 | 额外候选 0.5，存在需求解释空间 |

前五项需求依据相对明确，按每项 0.5 分估算为 2.5 分；若第六项也获认可，可达到上限 3 分。
这是本地申报估算，不是教师评分或保证；有效性、同类归并及是否重复由助教最终判定。此前未运行全套 baseline；差异依据是逐项阅读相关 baseline 文件，不能声称全量基线覆盖增量已经测得。

F03 不独立计分；WB05/WB11 不重复计分；WB07/WB08 不重复计分。WB03/WB10 登录标识冲突未运行、不申报、不计分。

## 正常对照

14 个通过项包括：性别保存、手机号保存与刷新、非法乘客手机拒绝、部分批量删除、批量取消、Upcoming/History 订票日期与出发日期区分、单日包含边界、浏览器返回后的延迟响应、组合车次筛选、正常密码找回、不同姓名重复护照拒绝、两人抢一席拒绝、日期与关键词交集、取消后再次订票。

## 白盒依据及证据

- 重复护照与同名覆盖：backend/app.py 的 _passenger_add，existing/same_name 两条独立更新路径。相应不同姓名拒绝对照通过。
- 姓名查询：frontend/js/pages-personal.js 关键词白名单与 backend/app.py KEYWORD_RE；创建订单接受的姓名无法用于订单查询。
- 过期余票：frontend/js/pages-search.js 保存 fares，Place order 读取缓存；测试不绕过最终 Confirm，不将后端正确的缺票校验误判为超售。
- 连续退款：frontend/js/pages-personal.js openRefund 依赖 App._ordersCache，首次退款将其清空，当前列表仍存在第二笔订单。
- 日期：frontend/js/core.js validateSearch 与 backend/app.py _search 仅检查格式/字典序，没有实际日历解析。

[第一轮结构化结果](assets/assessment/initial-summary.json)；[第二轮结构化结果](assets/assessment/repeat-summary.json)。
截图、本人测试数据的 API 日志、Python 执行行及失败断言保存在 assets/assessment/initial 和 repeat。Python 数据是行覆盖，不是分支覆盖率。完整 V8 覆盖、trace、应用副本和数据库在仓库忽略的 .local-runtime/assessment 中。

六类候选的需求、步骤和基线区别见原有 WB01、WB02、WB04、WB05、WB06、WB07 文档。本次不覆盖旧证据，结果另存。

## 重现

本机仓库根目录执行：

```powershell
.\applications\12306\test\team-02\run-assessment.bat
# 六类候选独立复现：
cmd /c "call activate-local.bat && node tools/whitebox-demo/node_modules/@playwright/test/cli.js test --config applications/12306/test/team-02/assessment-repeat.config.cjs"
```

发现缺陷的测试使用正确行为断言，因此预期退出码为 1。依赖和通用安装见仓库 DEPLOYMENT.md；此包装脚本复用本机 activate-local.bat。
新添文件为 assessment-functional.spec.cjs、assessment.config.cjs、assessment-repeat.config.cjs 和 run-assessment.bat。

仅本地执行，未修改应用或 baseline，未推送、未创建 PR。提交前仍需填写团队组员，并从提交清单中排除超出本次范围的原有登录冲突材料。
