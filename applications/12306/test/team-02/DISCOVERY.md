# 第二轮功能缺陷探索

日期：2026-12-03（北京时间）；应用代码仍为 cfacdb1322043bbd3b34b90ac74ad65fef9595c7。

## 实际执行结果

新增 8 个测试，6 个通过、2 个业务断言失败，耗时 28.3 秒。两个失败项在全新实例中各复现一次，再次以相同断言失败，耗时 14.8 秒。无超时或启动错误。

| 用例 | 目标 | 结果 |
| --- | --- | --- |
| D01 | 搜索请求尚未返回时 Back 回首页，迟到响应不能覆盖首页 | 失败，两轮重现 |
| D02 | 已选车次类型 checkbox 再次点击可取消 | 失败，两轮重现 |
| D03 | 多乘客混合席别和 Child 配置；Edit 后移除一人，再正常 Confirm | 通过 |
| D04 | 商务座与站票两人订单合计 2446.00，刷新后保持 | 通过 |
| D05 | 无匹配乘客搜索后清空，恢复完整身份列表 | 通过 |
| D06 | 2026-08-04 售票末日被接受并显示空车次结果 | 通过 |
| D07 | Additional information 的 Child → Adult 双向保存 | 通过 |
| D08 | 修改联系邮箱后 Cancel，刷新仍保留旧值 | 通过 |

## 新增候选

- [WB12 / D01：迟到搜索响应覆盖返回后的首页](WB12-late-search-home.md)。根因是异步页面渲染提交时不校验当前路由。修正了原团队 WB09 使用共有区域断言导致的漏报；没有修改 baseline 或原脚本。
- [WB13 / D02：复选框无法取消](WB13-checkbox-uncheck.md)。根因是 change 处理器始终强制重新选中，未处理取消分支。依据是需求声明的 checkbox 语义。

本次没有修改业务代码、原始基线和既有测试；未进行越权、账号混淆、数据提取或最终确认绕过。延迟测试只控制真实请求何时发出，不伪造响应；其他订单测试均通过正常 Place order → Confirm 流程。

## 评分口径更新

先前六类候选中，五类需求依据相对明确，日期项存在解释空间。本次增加两个独立候选，合计八类候选，数量超过拿满 3 分所需的六项。

可按上限 3 分组织申报，并保留额外候选作为补充。此处不能保证最终加分：日期项、浏览器返回时序及 checkbox 语义是否认可，仍由助教按课程需求判断；重复根因不重复计算。

## 证据与运行

[首轮结果](assets/discovery/initial-summary.json)、[独立复现结果](assets/discovery/repeat-summary.json)。截图、API 与后端执行行保存到 assets/discovery/initial 和 repeat；完整 trace、前端覆盖、应用副本及数据库保存在 .local-runtime/discovery，不应提交。

仓库根目录执行：

```powershell
.\applications\12306\test\team-02\run-discovery.bat
.\applications\12306\test\team-02\run-discovery.bat --grep D01
```

使用本机现有 activate-local.bat 配置解释器与 Playwright 路径。通用依赖安装按仓库 DEPLOYMENT.md；其他机器可设置 WHITEBOX_PYTHON、PLAYWRIGHT_BROWSERS_PATH 后直接使用 Playwright CLI 与 discovery.config.cjs。

执行失败退出码 1 表示正确行为断言揭示了缺陷。当前只整理本地材料，未推送或创建 PR，组员仍需填写。
