# WB04：不存在的 2026-07-32 被当作出发日期接受

需求依据：`REQ-3.1.3` 要求出发日期位于 7 月 21 日至 8 月 4 日的有效售票日期窗口。这里由“日期”语义推导日历有效性；需求没有单列 July 32 场景，此项的评分有效性需由助教按该条款判断。

白盒依据：`frontend/js/core.js` 的 `validateSearch` 只检查 YYYY-MM-DD 正则和字符串范围；`backend/app.py` 第 579 行也只比较字符串。`2026-07-32` 匹配正则，且按字符串大于 2026-07-21、小于 2026-08-04，但不是日历日期。

与基线区别：`baseline/REQ-3.1.3.spec.ts` 测了正常日期、前一天、窗口后一日，未覆盖“格式合法、字典序在范围内、日历非法”的交集。

前置条件：独立实例，未登录，首页。

复现步骤：From 输入 Shanghai，To 输入 Beijing，Date 手工输入 2026-07-32，点击 Search。

预期：保留首页表单并显示日期错误。

实际：前后端都接受该值，进入日期为 2026-07-32 的结果页，显示无列车，而不是日期校验错误。

运行：`applications\12306\test\team-02\run-whitebox.bat --grep WB04`。环境见 [README](README.md)。

证据：[截图](assets/WB04.png)、[search 请求](assets/WB04-api.json)、[后端执行行](assets/WB04-backend-lines.json)、[失败断言](assets/WB04-error.txt)。
