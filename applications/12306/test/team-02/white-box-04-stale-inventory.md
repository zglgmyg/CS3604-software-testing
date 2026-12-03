# WB-02 陈旧购票页触发后端库存复查

修正新标签页初始化等待后执行通过。没有发现业务缺陷，尚未执行参考系统对照。

## 需求与白盒目标

依据 REQ-8.3.2的库存校验、REQ-8.3.3.1的确认提交、REQ-8.7的取消释放库存。

后端 [app.py](../../backend/app.py) 的 _create_order() 第736至739行检查 `avail != "Enough" and count > avail`。前端 pages-search.js 的 Place order 处理器会先按已加载的fares检查数量，普通“选择两人但只剩一座”的用例在前端已返回，无法执行后端拒绝路径。

本用例先在同账号两个标签页中加载库存为1的确认框，再让第一个标签页提交并占用座位。第二个页面仍有旧库存，点击Confirm会发出create_order，进入后端实时库存拒绝分支。取消第一个订单后，在第二个确认框重试，进入成功分支。

本组黑盒已验证单页面前端库存边界与一般取消流程，本用例新增客户端库存和服务端实际库存不一致时的复查。未采集覆盖率，路径依据源码、响应和状态转换定位。

## 环境与步骤

使用应用提交 cfacdb1322043bbd3b34b90ac74ad65fef9595c7，本次 http://127.0.0.1:3000，Python 3.13.0、Playwright 1.58.2、Chromium 145.0.7632.6。

1. 注册独立账号并登录，通过UI添加一位合法成人乘客。
2. 标签A查询2026-07-22上海到北京G1001，选择该乘客、Business-class seat、Adult，Place order，保持确认框。
3. 同一浏览器会话打开标签B，等待登录状态初始化，再查询相同旅程和乘客，选择相同商务座，Place order。
4. 标签A点击Confirm，创建订单A，占用该账号本趟车次、日期的唯一商务座配额。
5. 标签B点击Confirm。预期服务器拒绝，确认框显示 Sorry, there are no tickets available for the selected ticket class.，不产生订单B。
6. 在标签A的订单中心核对只存在订单A，再通过其Pay入口进入支付页并Cancel，释放座位。
7. 回标签B，仍在确认框中点击Confirm。预期成功创建新订单B。
8. 核对订单列表恰有两张，A为cancelled，B为unpaid。

实际所有断言通过，第二次Confirm返回HTTP 400和库存不足提示。释放库存后重试成功。

## 运行与证据

在team-02目录、依赖安装且应用已启动后执行：

```powershell
npm.cmd test -- whitebox.spec.js --grep WB-02
```

- [后端拒绝截图](assets/whitebox/WB-02/run-02/backend-rejection.png) 和 [响应与订单号](assets/whitebox/WB-02/run-02/backend-rejection.json)
- [库存释放后成功状态](assets/whitebox/WB-02/run-02/inventory-recovered.png) 和 [两张订单身份](assets/whitebox/WB-02/run-02/inventory-recovered.json)
- [执行结果](assets/whitebox/WB-02/run-02/result.json)

首轮因第二标签页初始化与站点选择操作发生竞态而超时，补充登录状态等待后通过，未将首轮超时认定为业务缺陷。测试保留取消订单A、未付款订单B和测试账号。
