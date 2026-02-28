// Vue 3 Component object using Options/Composition approach exported as ES Module
export default {
    emits: ['back-home'],
    template: `
        <div>
            <!-- 顶部标题和返回首页按钮 -->
            <div class="page-header" style="justify-content: flex-start; gap: 12px; margin-bottom: 20px;">
                <button class="back-btn" @click="$emit('back-home')" style="font-size: 20px;">🏠</button>
                <span class="page-title">收纳管理</span>
            </div>
            
            <!-- 全局物品搜索框区域 -->
            <div class="card" style="background: transparent; box-shadow: none; padding: 0; margin-bottom: 20px;">
                <input type="text" placeholder="🔍 搜索物品（如：证件、耳机...）" 
                       style="width: 100%; padding: 14px 16px; border-radius: 12px; border: none; background: var(--card-bg); font-size: 16px; color: var(--text-primary); box-shadow: 0 2px 8px rgba(0,0,0,0.04);">
            </div>
            
            <div class="card">
                <h3>近期收纳物品</h3>
                <div class="placeholder">你记录的物品位置将在此处显示</div>
            </div>
        </div>
    `,
    setup() {
        return {};
    }
}
