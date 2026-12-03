# 第二组最终缺陷候选汇总

整合云端 28a62f1 的材料及本地补充结果，按独立根因统计为 **10 类候选**。逐字段展开是 11 条缺陷场景；空邮箱和空手机号合并计数，不能预先作为两项独立加分。

| 类别 | 需求 | 主文档 | 来源及状态 |
| --- | --- | --- | --- |
| 1 同名不同护照覆盖旧身份 | REQ-7.2 | [BB-02](black-box-06-same-name-passengers.md)；[白盒补证](WB02-same-name-overwrite.md) | 云端已有，本地独立复现 |
| 2 同名同护照重复新增被接受 | REQ-7.2 | [云端 WB-01](white-box-03-duplicate-passenger-update.md)；[本地补证](WB01-duplicate-passport.md) | 云端已有，本地独立复现 |
| 3 保存基本信息后密码未更改 | REQ-6.2 | [BB-03](black-box-07-essential-password.md) | 云端已有；依赖 Password 为替换密码的需求解释 |
| 4 联系字段为空仍新增乘客 | REQ-7.2 | [空邮箱](black-box-required-email.md)、[空手机](black-box-required-mobile.md) | 云端已有；两字段是否必填待课程确认，合并计一类 |
| 5 不存在的日历日期被接受 | REQ-3.1.3 | [WB04](WB04-invalid-date.md) | 本地补传；有效日历日期解释待课程确认 |
| 6 已保存的姓名无法查询订单 | REQ-5.4.3 | [WB05/WB11](WB05-name-search.md) | 本地两轮独立复现，两个字符变体合并 |
| 7 旧余票缓存仍允许进入确认 | REQ-8.3.2/8.3.3.1 | [WB06](WB06-stale-availability.md) | 本地两轮独立复现；不同于云端通过的后端库存复查测试 |
| 8 连续退款第二笔详情丢失 | REQ-5.5 | [WB07/WB08](WB07-refund-state.md) | 本地两轮独立复现，关联列表旧状态不重复计数 |
| 9 迟到查询覆盖返回后的首页 | REQ-1.1/3.2 | [WB12/D01](WB12-late-search-home.md) | 本地两轮独立复现；已修正原 WB09 共有区域断言漏报 |
| 10 车次类型复选框无法取消 | REQ-1/3.6.1 | [WB13/D02](WB13-checkbox-uncheck.md) | 本地两轮独立复现；按 checkbox 语义申报 |

这是缺陷候选清单，不代表 10 项已获教师认可。尚未与参考系统对照。按每个有效测试 0.5 分、团队最多 3 分组织申报；最终需求解释、同类归并及计分由课程方决定。云端的后端库存复查 WB-02 是通过的补充测试，不计缺陷。登录标识冲突相关用例和证据没有纳入本次上传。

## 本地补充批次的实测记录

- 第一批 23 个：14 通过、9 个业务断言失败。六类候选各用新实例再运行一次，均重现。
- 第二批 8 个：6 通过、2 个业务断言失败。两个新候选各用新实例再运行一次，均重现。
- 两批共 31 个不同功能测试；针对稳定性另执行 8 次，合计 39 次有效执行。大小写重复护照、姓名字符变体和退款旧列表不另算独立根因。
- [首批报告](ASSESSMENT.md)、[次批报告](DISCOVERY.md)及 assets/assessment、assets/discovery 保留精简截图、API、后端执行行和失败断言。Python 执行行不是分支覆盖率。
- whitebox.spec.cjs 为上传时限定范围的副本，移除了未在本轮运行的 WB03/WB10；不包含相关旧证据。

## 运行补充结果

先在仓库根目录按官方部署指南完成工具依赖安装：

```powershell
node tools/whitebox-demo/setup.mjs
.\applications\12306\test\team-02\run-assessment.bat
.\applications\12306\test\team-02\run-discovery.bat
```

包装脚本自动为每个用例创建隔离应用和数据库，无需事先启动应用。优先使用本机 activate-local.bat；其他机器自动使用已有 .venv 或 PATH 中的 python。可显式设置 WHITEBOX_PYTHON 和 PLAYWRIGHT_BROWSERS_PATH。原云端的 npm test/submission.config.js 保持不变，仍只运行云端原先选定的六项；新增结果通过上述两个命令运行。

复现缺陷时退出码 1 为预期。上传后的受限测试副本有做用例清单检查，不把该检查称为业务测试重跑。

## 上传证据脱敏

新增 JSON API 证据已删除密码、确认密码、登录标识、账号名、邮箱、手机号及护照身份字段的明文值。脚本和复现文档使用的 Password123! 为上游 app.py 已公开的课程种子口令；Team02Reset! 等为隔离测试脚本创建的固定测试值，均非真实个人账号凭据。截图中的身份也是本地隔离应用的虚构样例。原始本地证据保留，脱敏不改变断言状态或执行行。
