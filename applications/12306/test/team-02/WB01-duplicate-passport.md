# WB01：同名重复护照被当作更新接受

需求依据：`REQ-7.2` 明确规定重复护照显示 `Passport number already exists.`，拒绝后保留表单，不新增乘客。

白盒依据：`backend/app.py` 的 `_passenger_add` 第 851–861 行。`existing != None` 后，若属于当前用户、不是持有人且姓名相同，执行 UPDATE 并返回成功，绕过下面的重复护照异常。选择输入分别令上述条件为真；C01 则用不同姓名命中拒绝分支。

与基线区别：`baseline/REQ-7.2.spec.ts` 的重复护照场景使用不同姓名，没有验证同名重复记录及拒绝后的数据不变性。

前置条件：独立干净实例；`passenger_manager_user / Password123!` 登录。进入 My 12306 → My Passengers。

复现步骤：

1. 添加 `Same Passenger / T020001`，China，护照到期 2028-12-31，出生 1999-02-20，Male，邮箱 team02@example.com，手机 13800000043，Adult。
2. 再次打开 Add new passengers，输入同一姓名、同一护照，将邮箱改为 changed@example.com，其余相同，点击 Determine。

预期：重复护照错误，表单保留，原记录不变。

实际：返回 HTTP 200、`Passenger added successfully.`；表单关闭，已有乘客记录被更新。API 日志可对照两次 `passenger_add` 的相同 id。

运行：仓库根目录执行 `applications\12306\test\team-02\run-whitebox.bat --grep WB01`。环境与证据格式见 [README](README.md)。

证据：[截图](assets/WB01.png)、[API](assets/WB01-api.json)、[执行行](assets/WB01-backend-lines.json)、[失败断言](assets/WB01-error.txt)。
