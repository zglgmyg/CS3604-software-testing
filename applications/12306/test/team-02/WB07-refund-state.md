# WB07 / WB08：退款成功后清空缓存，后续退款详情丢失

需求依据：`REQ-5.5` 要求 Refund information 标识所退车次和退款金额；退款后状态改为 refunded，并持久保存。`REQ-5.4.2` 描述 Upcoming trips 的已支付、可退款订单。

白盒依据：`frontend/js/pages-personal.js` 第 216–231 行，openRefund 从 App._ordersCache 找订单；第 243 行，第一次退款成功后把整个缓存设为 null，但没有同步重建当前列表。第二次打开退款时 order 为 null，因此详情中的车次、日期和金额都是空值。WB08 同时记录当前列表仍显示旧 Paid/Refund 状态的关联现象，不单独申报。

与基线区别：`baseline/REQ-5.5.spec.ts` 只退一笔订单，然后跳转 History orders；没有在当前页关闭弹窗后继续退第二笔的路径。

前置条件：独立实例；orders_refund_user / Password123! 登录；通过真实 Booking 分别创建并支付 2026-07-22 的 G1001 和 G2002 商务座订单。两车次此时均未到退款截止时间。

复现步骤：

1. 打开 Upcoming trips，确认有两笔订单。
2. 在 G1001 行点击 Refund → Confirm refund，看到 Refund successful。
3. 点击弹窗右上角 Close，不刷新、不跳转其他页面。
4. 在 G2002 行点击 Refund。

预期：Refund information 明确显示 G2002、2026-07-22 和 ￥1870.00。

实际：弹窗只有标签，没有车次、日期值和退款金额；G2002 仍是可退款的真实订单。WB08 的单笔退款还显示原列表保留 Paid 和 Refund。后端退款状态正确，此处定位为前端状态同步错误。

运行：`applications\12306\test\team-02\run-whitebox.bat --grep WB07`；关联路径 `--grep WB08`。环境见 [README](README.md)。

证据：[空白退款详情](assets/WB07.png)、[API](assets/WB07-api.json)、[旧列表状态](assets/WB08.png)、[失败断言](assets/WB07-error.txt)。
