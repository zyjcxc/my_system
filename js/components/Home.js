import { ref, onMounted } from 'vue';

export default {
    emits: ['openApp', 'logout'],
    template: `
    <div class="home-wrapper">
        <div class="home-header">
            <span style="font-size: 24px; font-weight: bold;">我的应用</span>
            <button class="btn-logout" @click="handleLogout">登出</button>
        </div>
        <div class="home-grid">
            <div class="home-app-card" @click="$emit('openApp', 'expense')">
                <div class="home-app-icon" style="background:var(--tint)">💰</div>
                <div class="home-app-info">
                    <span class="home-app-title">记账管理</span>
                    <span class="home-app-desc">资产、收支明细与存钱</span>
                </div>
            </div>
            
            <div class="home-app-card" @click="$emit('openApp', 'inventory')">
                <div class="home-app-icon" style="background:#5c7cfa">📦</div>
                <div class="home-app-info">
                    <span class="home-app-title">收纳管理</span>
                    <span class="home-app-desc">物品整理与快速寻物</span>
                </div>
            </div>
            
            <div class="home-app-card disabled" style="opacity:0.5;pointer-events:none">
                <div class="home-app-icon" style="background:#868e96">🚧</div>
                <div class="home-app-info">
                    <span class="home-app-title">待开发应用</span>
                    <span class="home-app-desc">敬请期待新功能上线</span>
                </div>
            </div>
        </div>
    </div>
    `,
    setup(props, { emit }) {
        function handleLogout() {
            localStorage.removeItem('life_manager_logged_in');
            localStorage.removeItem('life_manager_user');
            emit('logout');
        }
        return { handleLogout };
    }
}
