# 常用乘客手机号为空仍可新增

## 测试方法与需求依据

黑盒无效等价类测试。完整表单中只清空手机号，邮箱及其他字段均填写合法值。

依据 [REQ-7.2](../../requirements/requirements.yaml)，需求列出了 Email address、Mobile number，并规定 Missing required values show Please fill in all required fields.。本组采用“邮箱和手机号均为必填”的需求解释，已由用户明确确认。原文没有逐项标注两字段必填，此解释需在最终评审或参考系统对照时确认。

## 与已有测试的区别

[REQ-7.2.spec.ts](../baseline/REQ-7.2.spec.ts) 检查整个空表单、重复护照、非法邮箱等，未覆盖其他值完整时仅手机号为空的情况。

## 前置条件和复现步骤

1. 启动12306，在实际网址新建独立账号并登录，初始密码 Password123!。测试版本为 cfacdb1322043bbd3b34b90ac74ad65fef9595c7，本次地址 http://127.0.0.1:3000。
2. 进入 My 12306 → Information management → My Passengers → Add new passengers。
3. 填写 China、不同于账号本人的随机姓名和未占用护照、有效期2028-12-31、出生日期1999-02-20、Male、Adult。邮箱正常值为 team02@example.com，手机号正常值为13800000043。
4. 只清空手机号，保留其余合法值，点击 Determine。
5. 记录反馈，并刷新页面，按本轮护照查找是否新增。

## 预期与实际结果

按本组必填解释，应显示 Please fill in all required fields.，保留表单，不新增乘客。

实际返回 HTTP 200 和 Passenger added successfully.，表单关闭，新增乘客，刷新后该护照仍显示一条记录。

已以两轮独立新账号复现。证据保留提交前空字段、提交后反馈、刷新后身份与返回结果。尚未运行参考系统。

## 自动化和证据

脚本为 [blackbox-round2.spec.js](blackbox-round2.spec.js) 中 BB-06 的 手机号分支。在 team-02 目录安装依赖并保持应用运行后执行：

```powershell
npm.cmd test -- blackbox-round2.spec.js --grep Mobile
```

- [第一轮提交前截图](assets/required-contacts/empty-mobile/run-01/empty-contact-before-submit.png)
- [第一轮提交响应](assets/required-contacts/empty-mobile/run-01/empty-contact-after-submit.json)
- [第一轮刷新结果](assets/required-contacts/empty-mobile/run-01/empty-contact-after-reload.json)
- [第一轮执行记录](assets/required-contacts/empty-mobile/run-01/result.json)
- [第二轮提交前截图](assets/required-contacts/empty-mobile/run-02/empty-contact-before-submit.png)
- [第二轮刷新结果](assets/required-contacts/empty-mobile/run-02/empty-contact-after-reload.json)

脚本通过页面新建账号和乘客并保留现场。当前因必填断言失败而返回非零退出码。
