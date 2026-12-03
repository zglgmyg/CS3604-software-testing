# BB-03 基本信息保存新密码后登录仍使用旧密码

目标实现已三轮独立复现。尚未在参考系统验证，最终有效性以课程方判定为准。

## 测试方法和需求依据

黑盒状态转换和跨功能一致性测试。通过基本信息保存新密码，再通过登录验证凭据是否实际更新。

依据 [requirements.yaml](../../requirements/requirements.yaml) 的 REQ-6.2，基本信息 Edit 暴露 Gender、Password 和 Save，可使用 Password123!X 保存 Female；结合 REQ-2.2.2 的凭据登录行为，预期保存的替换密码可以认证该账号。本项预期依赖对 REQ-6.2 中 Password 为可保存账号密码的解释，仍需参考系统确认，不能仅凭界面存在密码框判定课程有效性。

## 与基线的区别

[REQ-6.2.spec.ts](../baseline/REQ-6.2.spec.ts) 仅验证非法密码 bad 被拒绝且原值不变。本用例验证合法保存后跨页面登录的实际结果；操作入口是 User information 的 Essential information。

## 环境和前置条件

应用版本 cfacdb1322043bbd3b34b90ac74ad65fef9595c7，Python 3.13.0，Playwright 1.58.2、Chromium 145.0.7632.6。本次目标为 http://127.0.0.1:3000。

每轮通过注册界面新建独立账号，初始 Male，密码 Password123!。注册值同 [BB-02 的环境准备](black-box-06-same-name-passengers.md)，使用不同用户名、邮箱和护照。新账号登录成功后开始编辑。

## 复现步骤

1. 登录账号，进入 My 12306 → Personal → User information。
2. 在 Essential information 区域点击 Edit。
3. 选择 Female，将 Password 填为 Password123!X，点击 Save。
4. 确认恢复显示模式，性别为 Female，刷新后仍为 Female。
5. 返回首页并 Sign Out，在登录页使用相同用户名和新密码 Password123!X 登录。
6. 记录反馈，再以旧密码 Password123! 尝试登录。

## 预期与实际

预期性别和替换密码均保存，退出后新密码可登录，旧密码失效。

实际性别成功保存，刷新后保持 Female；新密码提示 Incorrect password.，旧密码仍成功认证。

三轮均重现新密码无法登录。第二、三轮额外验证旧密码仍可登录。第三轮账号为 team02bb91019967。脚本在“新密码应认证成功”断言处失败。

## 自动化和证据

安装方法见 [README](README.md)。在 team-02 目录执行：

```powershell
npm.cmd test -- blackbox.spec.js --grep BB-03
```

[blackbox.spec.js](blackbox.spec.js) 的 BB-03 通过 UI 操作，监听登录响应，仅保存新旧凭据的类别、成功标记与错误文本。

- [保存性别并刷新后的截图](assets/BB-03/run-03/essential-saved.png)
- [新密码登录失败截图](assets/BB-03/run-03/new-password-login.png)
- [旧密码登录成功截图](assets/BB-03/run-03/old-password-login.png)
- [两次登录结果](assets/BB-03/run-03/credential-results.json)
- [本轮账号](assets/BB-03/run-03/identity.json)
- [执行时间和断言错误](assets/BB-03/run-03/result.json)

测试使用新建账号并保留现场，未更改预置账号。未执行参考系统对照。
