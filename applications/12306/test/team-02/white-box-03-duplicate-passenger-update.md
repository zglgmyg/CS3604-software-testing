# WB-01 相同姓名和护照重复提交绕过拒绝并覆盖联系方式

已在两轮独立新账号中复现。尚未对照参考系统，作为新增缺陷候选记录。

## 需求与设计依据

[REQ-7.2](../../requirements/requirements.yaml) 明确规定 a duplicate passport shows Passport number already exists.，拒绝后保留表单且不新增乘客。

相关源码为 [backend/app.py](../../backend/app.py) 的 _passenger_add()，第851至862行。当 existing 非空时，第852行复合条件判断“同账号、非本人、姓名忽略大小写相等”。三个子条件都为真时，代码更新已有乘客并返回 Passenger added successfully.，绕过重复护照异常。

本用例有意构造该分支，预期仍取自需求的重复护照拒绝规则，不能把目标实现的更新逻辑当作正确行为。

## 与已有测试的区别

- [REQ-7.2.spec.ts](../baseline/REQ-7.2.spec.ts) 的重复护照用例使用不同姓名，走到该复合条件为假的拒绝分支。
- 本组黑盒BB-02是“同名、不同护照”，走 existing 为空后的 same_name 分支。
- 本用例为“同名、同护照”，走 existing 非空且三个子条件全真的更新分支，覆盖目标不同。未采集运行覆盖率，以上定位依据源码条件、合法输入和实际响应。

## 前置条件和步骤

环境为 Python 3.13.0、Playwright 1.58.2、Chromium 145.0.7632.6，应用提交 cfacdb1322043bbd3b34b90ac74ad65fef9595c7，本次地址 http://127.0.0.1:3000。

1. 通过注册界面新建独立账号并登录。注册步骤见团队README与共享脚本。
2. My Passengers → Add new passengers，添加一位乘客。姓名和护照使用本轮未占用值，其他字段为 China、2028-12-31、1999-02-20、Male、Adult、team02@example.com、13800000043。
3. 再次 Add new passengers，姓名、护照及身份值与上一位完全相同，只把邮箱改为 changed@example.com、手机号改为13900000044。
4. 点击 Determine，记录反馈并刷新列表。

预期重复护照提示 Passport number already exists.，保留表单，原乘客联系方式保持不变。

实际返回HTTP 200、Passenger added successfully.，弹窗关闭；刷新后原护照仍只有一行，但手机号已由13800000043变为13900000044。这是重复新增操作覆盖已有身份数据。

## 脚本与证据

[whitebox.spec.js](whitebox.spec.js) 中WB-01。依赖和应用启动见 [README](README.md)，在team-02目录运行：

```powershell
npm.cmd test -- whitebox.spec.js --grep WB-01
```

当前预期在重复护照拒绝断言处失败。每轮创建独立账号和乘客，保留现场。

- [第一轮提交响应](assets/whitebox/WB-01/run-01/duplicate-response.json) 和 [刷新后的行](assets/whitebox/WB-01/run-01/persisted-passenger.json)
- [第二轮原始乘客截图](assets/whitebox/WB-01/run-02/original-passenger.png)
- [第二轮重复输入截图](assets/whitebox/WB-01/run-02/duplicate-input.png)
- [第二轮响应](assets/whitebox/WB-01/run-02/duplicate-response.json)
- [第二轮刷新后截图](assets/whitebox/WB-01/run-02/persisted-passenger.png) 和 [身份与行内容](assets/whitebox/WB-01/run-02/persisted-passenger.json)
- [第二轮断言结果](assets/whitebox/WB-01/run-02/result.json)
