# WB02：新增同名不同护照的乘客覆盖已有身份

需求依据：`REQ-7.2` 的有效添加应增加持久乘客；记录中的姓名和护照身份应分别可辨识。需求规定护照重复受限，没有规定姓名必须唯一。

白盒依据：`backend/app.py` 第 847–850、866–874 行。新护照尚不存在时，按 `lower(name)` 查到同名非持有人，便对该行执行 UPDATE，而不是 INSERT。

与基线区别：基线只添加一个唯一姓名并验证刷新后的持久化；没有连续添加同名、不同护照的两个有效身份。

前置条件：独立实例；`passenger_manager_user / Password123!` 登录，打开 My Passengers。

复现步骤：

1. 按 WB01 的有效字段添加 `Same Passenger / T020001`。
2. 再添加 `Same Passenger / T020002`，其他字段相同。
3. 刷新页面，检查两张护照。

预期：两个护照身份都存在，姓名相同不会删除之前的乘客。

实际：第二次仍显示添加成功，但只剩 T020002；T020001 消失。两次 API 返回相同 id，说明旧记录被覆盖。

运行：`applications\12306\test\team-02\run-whitebox.bat --grep WB02`，在仓库根目录执行。环境见 [README](README.md)。

证据：[截图](assets/WB02.png)、[API](assets/WB02-api.json)、[执行行](assets/WB02-backend-lines.json)、[失败断言](assets/WB02-error.txt)。
