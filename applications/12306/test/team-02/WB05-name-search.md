# WB05 / WB11：系统接受的乘客姓名无法作为订单查询关键词

需求依据：`REQ-5.4.3` 要求按订单号、车次号或姓名进行模糊查询，关键词与日期条件取交集；需求明确 *** 无效，但未禁止已保存姓名中的撇号或下划线。

白盒依据：`frontend/js/pages-personal.js` 的 filterForm 提交分支使用字符白名单，排除了 `'` 和 `_`；`backend/app.py` 第 24、820 行的 KEYWORD_RE 同样排除这两种字符。`_passenger_add` 和种子数据却允许这些姓名，因此可成功生成订单，但无法用完整姓名查询。

与基线区别：基线覆盖车次查询、日期排除、不匹配关键词和 ***，没有以已存在的完整特殊字符姓名作为有效关键词。

前置条件与复现：

1. WB05：登录 passenger_manager_user / Password123!，添加 `O'Neil / T020005`，其他字段同 WB01。
2. 在 2026-07-22 的 Shanghai → Beijing G1001 选择该乘客和 Business-class seat；Place order → Confirm → Pay。
3. 打开 Upcoming trips，确认该乘客存在；关键词输入 `O'Neil`，Search。
4. WB11：另一独立实例登录 orders_upcoming_user，选择账号持有人创建并支付相同车次的订单，然后按 `orders_upcoming_user` 查询。此名字来自原始种子数据，不依赖对姓名格式的扩展假设。

预期：姓名是订单真实业务字段，查询返回对应订单，不报输入格式错误。

实际：显示 Please enter a valid search condition.。前端直接拒绝，未发送 orders 查询。两种姓名归并为一个白名单不一致问题。

运行：`applications\12306\test\team-02\run-whitebox.bat --grep WB05`；另一条使用 `--grep WB11`。环境见 [README](README.md)。

证据：[WB05 截图](assets/WB05.png)、[WB11 截图](assets/WB11.png)、[WB11 API](assets/WB11-api.json)、[失败断言](assets/WB11-error.txt)。
