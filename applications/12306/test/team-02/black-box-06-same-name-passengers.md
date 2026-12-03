# BB-02 添加同名乘客后先前身份从列表消失

目标实现已三轮独立复现。尚未在参考系统验证，最终有效性以课程方判定为准。

## 测试方法和需求依据

黑盒等价类与操作序列测试。将“不同姓名、不同护照”扩展为“同一姓名、不同护照”，验证身份由不同护照区分时，新增记录保留已有乘客。

依据 [requirements.yaml](../../requirements/requirements.yaml) 的 REQ-7.2，合法值添加持久乘客，重复护照才触发重复身份错误；REQ-7.1 要求姓名和护照身份可独立识别。需求没有姓名唯一约束。新增第二位不同护照乘客后，两位身份应都存在。

## 与基线的区别

[REQ-7.2.spec.ts](../baseline/REQ-7.2.spec.ts) 覆盖正常添加、空表单、重复护照和非法邮箱，使用不同姓名。本用例增加同名但不同护照的等价类，检查新增操作对已有记录的影响。

## 环境和前置条件

应用版本 cfacdb1322043bbd3b34b90ac74ad65fef9595c7，Python 3.13.0，Playwright 1.58.2、Chromium 145.0.7632.6。在实际启动器网址测试，本次为 http://127.0.0.1:3000。

每轮通过注册页面创建独立账号并登录，不依赖预置乘客或此前测试。填写 China、Team02 Explorer、未使用的护照和用户名、护照有效期2028-12-31、出生日期1999-02-20、Male、Password123!及同值确认密码、合法邮箱，勾选协议并注册。

## 复现步骤

1. 登录新账号，进入 My 12306 → Information management → My Passengers。
2. 添加乘客A，姓名 Same Name 887154，护照 P60779044，确认列表中可见A。
3. 再添加乘客B，姓名相同，护照 P79853581。每次添加其余字段为 China、有效期2028-12-31、出生日期1999-02-20、Male、Adult、team02@example.com、13800000043，点击 Determine。
4. 刷新列表，按护照分别查找A与B。复跑时使用新的账号和未占用的护照。

## 预期与实际

预期A、B及受保护的账号本人同时存在，A的护照不被新增操作替换。

实际第二次添加后显示成功，新列表及刷新后均只有B和账号本人，A的护照无法找到。这里确认的是列表可观察行为，未据此判断数据库中A是否被删除。

三轮均出现A在第二次添加后不可见。第三轮账号为 team02bb92789968，身份与截图见下方。脚本在确认A消失处失败。

## 自动化和证据

安装方法见 [README](README.md)。在 team-02 目录执行：

```powershell
npm.cmd test -- blackbox.spec.js --grep BB-02
```

[blackbox.spec.js](blackbox.spec.js) 中 BB-02 使用随机账号、同名乘客和独立护照，按可见护照定位。

- [第一位乘客添加后的截图](assets/BB-02/run-03/first-passenger-before-second-add.png)
- [添加第二位并刷新后的截图](assets/BB-02/run-03/both-passengers-after-second-add.png)
- [本轮账号](assets/BB-02/run-03/identity.json) 和 [两位乘客身份](assets/BB-02/run-03/passengers.json)
- [执行结果、时间和断言错误](assets/BB-02/run-03/result.json)

测试创建独立账号与常用乘客，保留现场。未执行参考系统对照。
