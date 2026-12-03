# WB06：余票已被同账号另一标签页占用，旧页面仍允许进入确认

需求依据：`REQ-8.3.2` 与 `REQ-8.3.3.1` 的共享提交契约要求 Place order 时所选席别仍有票，缺票应提示 Sorry, there are no tickets available for the selected ticket class.，且不打开确认。

白盒依据：`frontend/js/pages-search.js` 第 390–400 行在页面打开时缓存 fares；第 482–490 行 Place order 仅检查缓存，没有重新获取当前余票。后端 `_create_order` 有再次检查，所以本问题是过期校验和错误进入确认，不是最终超售。

与基线区别：基线测试初始无票和初始有票，没有“打开页面时有票，提交前被同一账号另一标签页占用”的状态转移。每个账号独立分配商务座是需求规定，故使用同一账号，避免错误地假设账号间共享余票。

前置条件：独立实例；booking_confirm_user / Password123! 登录；G1001，2026-07-22，该账号一席商务座。

复现步骤：

1. 标签 A 打开对应 Booking，勾选账号持有人，保留默认商务座。
2. 同一浏览器会话中打开标签 B，进入相同车次日期，选择乘客，Place order → Confirm，停留支付页。此时余票已经锁定。
3. 返回标签 A，点击 Place order。

预期：提示缺票，不打开确认。

实际：标签 A 使用缓存中的 1 席，打开 Please confirm the following information.；缺票提示缺失。此次测试不再点击最终 Confirm，不把后端的正确兜底算作超售。

运行：`applications\12306\test\team-02\run-whitebox.bat --grep WB06`。环境见 [README](README.md)。

证据：[截图](assets/WB06.png)、[API 时序](assets/WB06-api.json)、[失败断言](assets/WB06-error.txt)。完整多标签页 trace 位于忽略的 test-results 目录。
