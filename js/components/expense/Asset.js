import { ref, computed, onMounted, watch, inject } from 'vue';
import { fetchAccounts, fetchExpenses, deleteAccount } from '../../api/expense.js';
import AddAccount from './AddAccount.js';

export default {
    components: { AddAccount },
    props: { inline: Boolean },
    template: `
    <div>
        <!-- ===== 账户管理视图：新建/编辑 ===== -->
        <add-account v-if="showAddEditor || editTarget"
            :edit-account="editTarget"
            @saved="onAccountSaved"
            @cancel="closeEditor">
        </add-account>

        <!-- ===== 资产主视图 ===== -->
        <template v-else>
            <div v-if="!inline" class="page-header">
                <span class="page-title">资产</span>
            </div>

            <!-- 净资产总览卡片 -->
            <div class="card asset-summary-card">
                <div class="asset-net-label">净资产</div>
                <div class="asset-net-num">¥ {{ netAsset.toFixed(2) }}</div>
                <div class="asset-detail-row">
                    <span style="color:var(--text2)">总资产</span>
                    <span>¥ {{ totalAsset.toFixed(2) }}</span>
                </div>
                <div class="asset-detail-row">
                    <span style="color:var(--text2)">负债</span>
                    <span class="expense-text">- ¥ {{ totalDebt.toFixed(2) }}</span>
                </div>
            </div>

            <!-- 账户列表 -->
            <div class="page-header" style="padding-top:4px">
                <span class="card-title" style="margin:0">资产账户</span>
                <button class="add-acct-btn" @click="showAddEditor = true">+ 添加</button>
            </div>

            <div class="card" style="padding: 0;" v-if="accounts.length">
                <div v-for="(acct, i) in accounts" :key="acct.id">
                    <div class="account-row">
                        <span class="account-icon">{{ acct.icon }}</span>
                        <div class="account-info">
                            <div class="account-name">{{ acct.name }}</div>
                            <div class="account-type-label">{{ typeLabel(acct.type) }}</div>
                        </div>
                        <span :class="balanceOf(acct) < 0 ? 'expense-text' : ''" style="font-weight:600">
                            {{ balanceOf(acct) < 0 ? '-' : '' }}¥ {{ Math.abs(balanceOf(acct)).toFixed(2) }}
                        </span>
                        <!-- 编辑 / 删除按钮 -->
                        <div class="acct-actions">
                            <button class="acct-action-btn" @click="editTarget = acct" title="编辑">✏️</button>
                            <button class="acct-action-btn" @click="removeAccount(acct)" title="删除">🗑</button>
                        </div>
                    </div>
                    <div v-if="i < accounts.length - 1" class="divider"></div>
                </div>
            </div>

            <div v-if="!accounts.length && !loading" class="card">
                <div class="placeholder" style="padding:16px 0">
                    还没有账户，点击右上角"+ 添加"
                </div>
            </div>
        </template>
    </div>
    `,
    setup() {
        const accounts = ref([]);
        const expenses = ref([]);
        const loading = ref(true);
        const showAddEditor = ref(false);
        const editTarget = ref(null);

        function balanceOf(acct) {
            const txn = expenses.value.filter(e => e.account === acct.name)
                .reduce((s, e) => s + Number(e.amount), 0);
            return Number(acct.initial_balance) + txn;
        }

        const totalAsset = computed(() =>
            accounts.value.filter(a => a.type !== 'credit').reduce((s, a) => s + Math.max(balanceOf(a), 0), 0));
        const totalDebt = computed(() =>
            accounts.value.filter(a => a.type === 'credit').reduce((s, a) => s + Math.max(-balanceOf(a), 0), 0));
        const netAsset = computed(() => totalAsset.value - totalDebt.value);

        function typeLabel(t) {
            return { debit: '储蓄卡', credit: '信用账户', wallet: '余额/钱包', invest: '投资', loan: '借贷/其他' }[t] || t;
        }

        async function load() {
            loading.value = true;
            try {
                [accounts.value, expenses.value] = await Promise.all([fetchAccounts(), fetchExpenses()]);
            } catch (e) { console.error(e); }
            loading.value = false;
        }

        function onAccountSaved(saved) {
            // 新增 or 更新本地列表
            const idx = accounts.value.findIndex(a => a.id === saved.id);
            if (idx >= 0) accounts.value.splice(idx, 1, saved);
            else accounts.value.push(saved);
            closeEditor();
        }

        function closeEditor() {
            showAddEditor.value = false;
            editTarget.value = null;
        }

        async function removeAccount(acct) {
            if (!confirm(`确认删除账户「${acct.name}」？`)) return;
            try {
                await deleteAccount(acct.id);
                accounts.value = accounts.value.filter(a => a.id !== acct.id);
            } catch (e) { alert('删除失败: ' + e.message); }
        }

        onMounted(load);

        // 监听从 AddRecord 跳过来的自动打开信号
        const autoAddAccount = inject('autoAddAccount', null);
        if (autoAddAccount) {
            watch(autoAddAccount, () => { showAddEditor.value = true; });
        }

        return {
            accounts, loading, showAddEditor, editTarget,
            netAsset, totalAsset, totalDebt,
            balanceOf, typeLabel, onAccountSaved, closeEditor, removeAccount
        };
    }
}
