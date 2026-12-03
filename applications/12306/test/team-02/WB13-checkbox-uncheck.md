# WB13 / D02：车次类型复选框被强制保持选中

需求依据：REQ-1 的全局呈现契约要求选择控件提供所声明的 checkbox/radio/combobox 语义；REQ-3.6、REQ-3.6.1 明确声明 Train type 的 All、G/C/D、Other 为 checkboxes。本用例仅验证已选 checkbox 能通过再次点击取消，不假设取消后的默认车次集合。

白盒依据：frontend/js/pages-search.js 第 235–242 行，在 checkbox change 事件中不读取 box.checked，而总是设置 state.typeMode = box.value，并强制将该选项的 checked 再设为 true。原生取消事件因此被转换成重新选中。该根因独立于日期校验、查询响应竞态和订单缓存。

与基线区别：baseline/REQ-3.6.1.spec.ts 分别选择 G/C/D、Other、All；没有再次点击已选选项，也没有触发 checked 从 true 变 false 的用户操作。

前置条件：独立应用副本，无需登录；Shanghai → Beijing，2026-07-21 的结果页。

复现步骤：

1. 在 Train type 中点击 G/C/D，确认被选中。
2. 再次点击同一个 G/C/D checkbox。

预期：该 checkbox 变为未选中。测试不为无选中时应该显示哪些车次增加额外业务规则。

实际：change 处理器立即将其重新选中，页面仍保持 G/C/D 筛选。All、Other 使用相同处理器，归并为同一个问题。

运行：仓库根目录 `applications\12306\test\team-02\run-discovery.bat --grep D02`。

结果：第一轮、全新实例复现轮均在 not.toBeChecked 断言失败，实际值为 checked。

证据：[首轮截图](assets/discovery/initial/D02.png)、[失败断言](assets/discovery/initial/D02-error.txt)、[复现轮断言](assets/discovery/repeat/D02-error.txt)。由于涉及 checkbox 与互斥选择的语义解释，最终有效性由助教按需求判断。
