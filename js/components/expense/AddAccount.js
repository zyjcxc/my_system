import { ref } from 'vue';
import { insertAccount, updateAccount } from '../../api/expense.js';

// 账户类型分类定义（参考图3）
const ACCOUNT_TYPES = [
    {
        group: '普通账户', type: 'wallet',
        items: [
            { label: '现金', icon: '💰' },
            { label: '储蓄卡', icon: '🏦' },
            { label: '微信钱包', icon: '💚' },
            { label: '支付宝', icon: '💙' },
            { label: '其他', icon: '👜' },
        ]
    },
    {
        group: '信用账户', type: 'credit',
        items: [
            { label: '信用卡', icon: '💳' },
            { label: '花呗', icon: '🔶' },
            { label: '借呗', icon: '🔷' },
            { label: '京东白条', icon: '🛒' },
            { label: '其他', icon: '📋' },
        ]
    },
    {
        group: '投资账户', type: 'invest',
        items: [
            { label: '股票', icon: '📈' },
            { label: '基金', icon: '🎯' },
            { label: '其他', icon: '💼' },
        ]
    },
    {
        group: '充值账户', type: 'wallet',
        items: [
            { label: '饭卡', icon: '🍚' },
            { label: '公交卡', icon: '🚌' },
            { label: '会员卡', icon: '⭐' },
            { label: '其他', icon: '🎫' },
        ]
    },
    {
        group: '其他', type: 'loan',
        items: [
            { label: '借入', icon: '↘️' },
            { label: '借出', icon: '↗️' },
        ]
    },
];

export default {
    emits: ['saved', 'cancel'],
    props: {
        // 编辑模式传入现有账户数据
        editAccount: { type: Object, default: null }
    },
    template: `
    <div class="account-editor">

        <!-- ===== Step 1：选择账户类型（图3） ===== -->
        <template v-if="step === 1">
            <div class="page-header" style="position:sticky;top:0;background:var(--bg);z-index:1;">
                <button class="back-btn" @click="$emit('cancel')">✕</button>
                <span class="page-title" style="font-size:20px">添加账户</span>
                <span></span>
            </div>

            <div v-for="group in ACCOUNT_TYPES" :key="group.group" class="acct-type-section">
                <div class="acct-type-group-title">{{ group.group }}</div>
                <div class="acct-type-grid">
                    <div v-for="item in group.items" :key="item.label"
                         class="acct-type-item" @click="selectType(item.icon, item.label, group.type)">
                        <div class="acct-type-circle">{{ item.icon }}</div>
                        <span class="acct-type-label">{{ item.label }}</span>
                    </div>
                </div>
            </div>
        </template>

        <!-- ===== Step 2：填写账户详情（图4） ===== -->
        <template v-else>
            <div class="page-header" style="position:sticky;top:0;background:var(--bg);z-index:1;">
                <!-- 编辑模式下返回应回到财产页，新建模式返回应回到类型选择页 -->
                <button class="back-btn" @click="editAccount ? $emit('cancel') : step = 1">← 返回</button>
                <span class="page-title" style="font-size:20px">{{ editAccount ? '编辑账户' : '新建账户' }}</span>
                <span></span>
            </div>

            <!-- 选定的账户类型图标 -->
            <div class="acct-icon-hero">
                <span>{{ form.icon }}</span>
            </div>

            <!-- 余额卡片 -->
            <div class="card acct-balance-card">
                <span style="color:var(--text2)">余额：</span>
                <input class="acct-balance-input" v-model="form.initial_balance"
                       type="number" inputmode="decimal" placeholder="0.00" />
                <span style="color:var(--text2); font-size:18px">✏️</span>
            </div>

            <!-- 账户名称 & 备注 -->
            <div class="card" style="padding: 0;">
                <div class="acct-form-row">
                    <span class="acct-form-label">账户名称</span>
                    <input class="acct-form-input" v-model="form.name"
                           :placeholder="'在此输入/修改账户名称...'" />
                </div>
                <div class="divider"></div>
                <div class="acct-form-row">
                    <span class="acct-form-label">备注</span>
                    <input class="acct-form-input" v-model="form.note" placeholder="在此输入备注..." />
                </div>
            </div>

            <!-- 保存按钮 -->
            <div style="padding: 32px 32px 0;">
                <button class="btn-save-account" @click="save" :disabled="saving">
                    {{ saving ? '保存中...' : '保存' }}
                </button>
            </div>
        </template>
    </div>
    `,
    setup(props, { emit }) {
        const step = ref(props.editAccount ? 2 : 1);
        const saving = ref(false);

        // 如果是编辑模式，预填表单
        const form = ref(props.editAccount ? {
            icon: props.editAccount.icon,
            name: props.editAccount.name,
            type: props.editAccount.type,
            initial_balance: String(props.editAccount.initial_balance ?? 0),
            note: props.editAccount.note || '',
        } : { icon: '💰', name: '', type: 'wallet', initial_balance: '0', note: '' });

        function selectType(icon, label, type) {
            form.value.icon = icon;
            form.value.name = label;
            form.value.type = type;
            step.value = 2;
        }

        async function save() {
            if (!form.value.name.trim()) { alert('请输入账户名称'); return; }
            saving.value = true;
            try {
                const record = {
                    icon: form.value.icon,
                    name: form.value.name.trim(),
                    type: form.value.type,
                    initial_balance: Number(form.value.initial_balance) || 0,
                };
                let saved;
                if (props.editAccount) {
                    saved = await updateAccount(props.editAccount.id, record);
                } else {
                    saved = await insertAccount(record);
                }
                emit('saved', saved);
            } catch (e) { alert('保存失败: ' + e.message); }
            saving.value = false;
        }

        return { step, form, saving, ACCOUNT_TYPES, selectType, save };
    }
}
