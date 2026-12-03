# WB12 / D01：返回首页后，迟到的搜索响应覆盖首页

需求依据：REQ-1.1 规定首页应显示 Home banners、Quick Guide 和首页搜索表单；REQ-3.2 定义查询结果页面。本用例验证正常浏览器返回导航后，当前首页不能被先前查询覆盖。需求未单列慢响应场景，申报依据是当前页面与其规定功能一致。

白盒依据：frontend/js/core.js 第 470 行保存当前路由；第 483 行 await route.render；第 486 行直接写入 app.innerHTML。等待结束时未判断用户是否已切换路由，也未废弃旧渲染任务。pages-search.js 的结果页 render 等待 search 响应，而首页 render 可立即完成，因此形成先返回首页、后覆盖成旧结果的执行顺序。

与基线区别：baseline/REQ-1.1.spec.ts 验证静态首页；REQ-3.2.spec.ts 等待正常查询完成，没有查询处理中返回的交错路径。原有团队 WB09 使用 Home 和 Results 共有的 Ticket search 区域断言，存在漏报；本用例改用首页独有 Home banners，并验证返回后的 URL。

前置条件：独立应用副本，未登录；仅延迟真实 search 请求，不修改或伪造响应内容。

复现步骤：

1. 在首页填写 Shanghai → Beijing，2026-07-21。
2. 使用开发者工具的慢速网络，或运行 D01 的请求释放闸门，点击 Search 后暂缓 search 响应。
3. 点击浏览器 Back，确认 URL 为 #/home，Home banners 可见。
4. 允许原 search 请求完成。

预期：仍停留首页，轮播区域和 Quick Guide 存在；旧响应不能渲染成当前页面。

实际：URL 仍为 #/home，首页轮播消失，DOM 出现 results-search-form 和旧查询的三个车次，标题也变为查询结果页。

运行：仓库根目录 `applications\12306\test\team-02\run-discovery.bat --grep D01`。依赖与隔离方式见 README.md。

结果：第一轮、全新实例复现轮均在最终 Home banners 断言失败；URL 断言已通过。

证据：[首轮截图](assets/discovery/initial/D01.png)、[请求记录](assets/discovery/initial/D01-api.json)、[首轮断言](assets/discovery/initial/D01-error.txt)、[复现轮断言](assets/discovery/repeat/D01-error.txt)。完整 trace 保存在被忽略的 .local-runtime/discovery。
