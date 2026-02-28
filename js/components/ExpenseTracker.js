// Vue 3 Component object using Options/Composition approach exported as ES Module
export default {
    template: `
        <div>
            <div class="card">
                <h2>今日花费</h2>
                <div class="placeholder">资金统计图表将在此处展示</div>
            </div>
            
            <div class="card" style="padding: 0;">
                <h3 style="padding: 16px 16px 0;">近期记录</h3>
                <div class="placeholder">暂无记账数据，请点击下方添加</div>
            </div>
        </div>
    `,
    setup() {
        // 后续将绑定 api.js 和组件的逻辑
        return {};
    }
}
