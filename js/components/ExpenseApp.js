import { ref, provide } from 'vue';
import DetailPage from './expense/Detail.js?v=9';
import StatsPage from './expense/Stats.js?v=9';
import AssetPage from './expense/Asset.js?v=9';
import SavingPage from './expense/Saving.js?v=9';
import AddRecord from './expense/AddRecord.js?v=9';

export default {
    emits: ['back-home'],
    components: {
        'detail-page': DetailPage,
        'stats-page': StatsPage,
        'asset-page': AssetPage,
        'saving-page': SavingPage,
        'add-record': AddRecord
    },
    template: `
    <div class="expense-app-container">
        <!-- 主内容区 -->
        <main class="app-main">
            <!-- 记账模块各页面 -->
            <detail-page v-if="currentTab === 'detail'" @back-home="$emit('back-home')"></detail-page>
            <stats-page v-if="currentTab === 'stats'"></stats-page>
            <asset-page v-if="currentTab === 'asset'"></asset-page>
            <saving-page v-if="currentTab === 'saving'"></saving-page>
            
            <!-- 我的模块 -->
            <div v-if="currentTab === 'mine'">
                <div class="page-header" style="justify-content:flex-start;gap:12px;">
                    <button class="back-btn" @click="$emit('back-home')" style="font-size:20px;">🏠</button>
                    <span class="page-title">我的</span>
                </div>
                <!-- 空状态展示 -->
                <div class="placeholder" style="margin-top:100px;">
                    <span style="font-size:40px;">🚧</span><br/>我的模块正在建设中...
                </div>
            </div>
        </main>

        <!-- 快速记账弹窗（全局，覆盖在所有内容之上） -->
        <add-record v-if="showAddRecord" :edit-data="currentEditData" @close="closeAddRecord"></add-record>

        <!-- 底部 5 Tab 导航 -->
        <nav class="tab-bar">
            <button class="tab-btn" :class="{ active: currentTab === 'detail' }" @click="currentTab = 'detail'">
                <span class="tab-icon">📋</span><span class="tab-label">明细</span>
            </button>
            <button class="tab-btn" :class="{ active: currentTab === 'stats' }" @click="currentTab = 'stats'">
                <span class="tab-icon">📊</span><span class="tab-label">统计</span>
            </button>
            <!-- 中间大 + 按钮 -->
            <button class="tab-btn tab-add-btn" @click="showAddRecord = true">
                <span class="add-circle">+</span>
            </button>
            <button class="tab-btn" :class="{ active: currentTab === 'saving' }" @click="currentTab = 'saving'">
                <span class="tab-icon">🐷</span><span class="tab-label">存钱</span>
            </button>
            <!-- 需求：将“收纳”换成“我的” -->
            <button class="tab-btn" :class="{ active: currentTab === 'mine' }" @click="currentTab = 'mine'">
                <span class="tab-icon">👤</span><span class="tab-label">我的</span>
            </button>
        </nav>
    </div>
    `,
    setup() {
        const currentTab = ref('detail');
        const showAddRecord = ref(false);
        const refreshExpenses = ref(0);
        const autoAddAccount = ref(0);
        const currentEditData = ref(null);
        // 全局账本状态，以便在明细页切换后，记账弹窗能跟随
        const globalLedger = ref('默认账本');

        provide('refreshExpenses', refreshExpenses);
        provide('globalLedger', globalLedger);

        function openEditor(item) {
            currentEditData.value = item;
            showAddRecord.value = true;
        }
        provide('openEditor', openEditor);

        function closeAddRecord() {
            showAddRecord.value = false;
            currentEditData.value = null;
        }

        function goToAssetAdd() {
            showAddRecord.value = false;
            currentTab.value = 'detail';
            autoAddAccount.value++;
        }

        provide('goToAssetAdd', goToAssetAdd);
        provide('autoAddAccount', autoAddAccount);

        return { currentTab, showAddRecord, currentEditData, closeAddRecord };
    }
}
