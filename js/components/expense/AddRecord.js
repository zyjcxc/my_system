import { ref, computed, onMounted, inject, watch } from 'vue';
import { fetchCategories, fetchLedgers, fetchAccounts, insertExpense, updateExpense } from '../../api/expense.js?v=4';
import CategoryManager from './CategoryManager.js';

export default {
    props: {
        editData: { type: Object, default: null }
    },
    components: { CategoryManager },
    emits: ['close'],
    template: `
    <div class="modal-overlay" @click.self="close">
        <div class="modal-sheet add-record-sheet">

            <!-- ① 顶部：账本 + 支出/收入切换 -->
            <div class="ar-top-bar">
                <button class="ar-ledger-btn" @click="showLedgerPicker = !showLedgerPicker; showAccountPicker = false; showDatePicker = false">
                    {{ selectedLedger?.icon }} {{ selectedLedger?.name }} <span style="font-size:10px">▾</span>
                </button>
                <div class="ar-type-switch">
                    <button :class="['ar-type-btn', type==='expense' && 'active-expense']"
                            @click="type='expense'; selectedCat = filteredCategories[0]">支出</button>
                    <button :class="['ar-type-btn', type==='income'  && 'active-income' ]"
                            @click="type='income';  selectedCat = filteredCategories[0]">收入</button>
                </div>
            </div>

            <!-- 账本选择面板 -->
            <div v-if="showLedgerPicker" class="ar-ledger-list">
                <div v-for="l in ledgers" :key="l.id" class="ar-ledger-option"
                     :class="{ active: selectedLedger?.id === l.id }"
                     @click="selectedLedger = l; showLedgerPicker = false">
                    <span class="ar-ledger-icon">{{ l.icon }}</span>{{ l.name }}
                </div>
            </div>

            <!-- 账户选择面板 (普通) -->
            <div v-if="showAccountPicker && !isSpecialCat" class="ar-ledger-list">
                <div v-for="a in accountsWithNone" :key="a.id" class="ar-ledger-option"
                     :class="{ active: selectedAccount?.id === a.id }"
                     @click="selectedAccount = a; showAccountPicker = false">
                    <span class="ar-ledger-icon">{{ a.icon }}</span><span style="flex:1">{{ a.name }}</span>
                    <span style="color:var(--text2);font-size:13px" v-if="a.type === 'credit'">信用</span>
                </div>
                <!-- Fix5：点击跳转到账户管理（通过 inject）-->
                <div class="ar-ledger-option ar-add-acct-btn" @click="goAddAccount">
                    <span style="color:var(--tint);font-size:22px">+</span> &nbsp;添加账户
                </div>
            </div>

            <!-- 出账账户选择面板 -->
            <div v-if="showOutAccountPicker && isSpecialCat" class="ar-ledger-list">
                <div style="padding:10px 16px; font-weight:bold; color:var(--text2); font-size:13px; border-bottom:1px solid var(--border)">出账账户</div>
                <div v-for="a in accountsWithNone" :key="'out'+a.id" class="ar-ledger-option"
                     :class="{ active: outAccount?.id === a.id }"
                     @click="outAccount = a; showOutAccountPicker = false">
                    <span class="ar-ledger-icon">{{ a.icon }}</span><span style="flex:1">{{ a.name }}</span>
                </div>
            </div>

            <!-- 入账账户选择面板 -->
            <div v-if="showInAccountPicker && isSpecialCat" class="ar-ledger-list">
                <div style="padding:10px 16px; font-weight:bold; color:var(--text2); font-size:13px; border-bottom:1px solid var(--border)">入账账户</div>
                <div v-for="a in accountsWithNone" :key="'in'+a.id" class="ar-ledger-option"
                     :class="{ active: inAccount?.id === a.id }"
                     @click="inAccount = a; showInAccountPicker = false">
                    <span class="ar-ledger-icon">{{ a.icon }}</span><span style="flex:1">{{ a.name }}</span>
                </div>
            </div>

            <!-- 日期选择面板 -->
            <div v-if="showDatePicker" class="ar-date-picker">
                <div class="ar-cal-header">
                    <button class="ar-cal-nav" @click="prevMonth">◁</button>
                    <span>{{ calYear }}年</span>
                    <span style="color:var(--tint);border-bottom:2px solid var(--tint);padding-bottom:2px">{{ calMonth }}月</span>
                    <button class="ar-cal-nav" @click="nextMonth">▷</button>
                </div>
                <div class="ar-cal-weekrow">
                    <span v-for="w in ['一','二','三','四','五','六','日']" :key="w"
                          :style="w==='日'||w==='六' ? 'color:var(--red)' : ''">{{ w }}</span>
                </div>
                <div class="ar-cal-grid">
                    <span v-for="cell in calCells" :key="cell.key"
                          :class="['ar-cal-day', cell.cur ? '' : 'ar-cal-other',
                                   cell.date === selectedDateStr ? 'ar-cal-selected' : '']"
                          @click="cell.cur && selectDate(cell)">{{ cell.d }}</span>
                </div>
                <div style="height:8px"></div>
            </div>

            <!-- 分类管理层 -->
            <category-manager v-if="showCatManager"
                :type="type"
                @close="showCatManager = false; reloadCategories()">
            </category-manager>

            <!-- ② 分类图标网格 -->
            <div class="ar-cat-grid" v-if="!showCatManager">
                <div v-for="cat in filteredCategories" :key="cat.id"
                     class="ar-cat-item" :class="{ selected: selectedCat?.id === cat.id }"
                     @click="selectedCat = cat">
                    <div class="ar-cat-circle">{{ cat.icon }}</div>
                    <span class="ar-cat-label">{{ cat.name }}</span>
                </div>
                <!-- 末尾：分类设置 -->
                <div class="ar-cat-item" @click="showCatManager = true">
                    <div class="ar-cat-circle ar-cat-settings">⚙️</div>
                    <span class="ar-cat-label">设置</span>
                </div>
            </div>

            <!-- ③ 键盘区 -->
            <div class="ar-bottom" v-if="!showCatManager">
                <div class="ar-input-bar">
                    <!-- 普通账户切换按钮 -->
                    <template v-if="!isSpecialCat">
                        <button class="ar-account-btn" @click="showAccountPicker = !showAccountPicker; showLedgerPicker = false; showDatePicker = false; showOutAccountPicker = false; showInAccountPicker = false"
                                :title="selectedAccount?.name || '选择账户'">
                            <span>{{ selectedAccount?.icon || '💳' }}</span>
                        </button>
                    </template>
                    <!-- 特殊分类双账户切换按钮 -->
                    <template v-else>
                        <div style="display:flex; height:100%; border-right:1px solid rgba(0,0,0,0.05); align-items:center;">
                            <button class="ar-account-btn" style="border-right:1px solid rgba(0,0,0,0.05); border-radius:12px 0 0 12px; display:flex; flex-direction:column; gap:2px; height:100%; box-shadow:none; padding:4px;" 
                                    @click="showOutAccountPicker = !showOutAccountPicker; showInAccountPicker = false; showAccountPicker = false; showLedgerPicker = false; showDatePicker = false">
                                <span style="font-size:10px; color:var(--text2); line-height:1;">出账</span>
                                <span style="font-size:16px; line-height:1;">{{ outAccount?.icon || '💳' }}</span>
                            </button>
                            <button class="ar-account-btn" style="border-radius:0 12px 12px 0; display:flex; flex-direction:column; gap:2px; height:100%; box-shadow:none; padding:4px;" 
                                    @click="showInAccountPicker = !showInAccountPicker; showOutAccountPicker = false; showAccountPicker = false; showLedgerPicker = false; showDatePicker = false">
                                <span style="font-size:10px; color:var(--text2); line-height:1;">入账</span>
                                <span style="font-size:16px; line-height:1;">{{ inAccount?.icon || '💳' }}</span>
                            </button>
                        </div>
                    </template>
                    <!-- 备注 -->
                    <span v-if="!note && !editingNote" class="ar-note-placeholder" @click="startNote">点击写备注...</span>
                    <input v-else ref="noteInput" v-model="note" class="ar-note-input"
                           placeholder="备注" @blur="editingNote = false" />
                    <!-- 金额 -->
                    <span class="ar-amount" :class="type === 'income' ? 'income-text' : 'expense-text'">
                        ¥ {{ displayAmount }}
                    </span>
                </div>

                <!-- ④ 数字键盘 -->
                <div class="ar-numpad">
                    <button class="ar-key" @click="onKey('7')">7</button>
                    <button class="ar-key" @click="onKey('8')">8</button>
                    <button class="ar-key" @click="onKey('9')">9</button>
                    <!-- 今天按钮改为打开/关闭日历 -->
                    <button class="ar-key ar-key-gray" @click="toggleDatePicker">
                        📅 {{ selectedDateLabel }}
                    </button>
                    <button class="ar-key" @click="onKey('4')">4</button>
                    <button class="ar-key" @click="onKey('5')">5</button>
                    <button class="ar-key" @click="onKey('6')">6</button>
                    <button class="ar-key ar-key-gray" @click="onKey('+')">+</button>
                    <button class="ar-key" @click="onKey('1')">1</button>
                    <button class="ar-key" @click="onKey('2')">2</button>
                    <button class="ar-key" @click="onKey('3')">3</button>
                    <button class="ar-key ar-key-gray" @click="onKey('-')">−</button>
                    <button class="ar-key" @click="onKey('.')">.</button>
                    <button class="ar-key" @click="onKey('0')">0</button>
                    <button class="ar-key ar-key-gray" @click="onKey('del')">⌫</button>
                    <button class="ar-key ar-key-primary" @click="onKey('done')">完成</button>
                </div>
            </div>
        </div>
    </div>
    `,
    setup(props, { emit }) {
        const refreshExpenses = inject('refreshExpenses');
        const goToAssetAdd = inject('goToAssetAdd', null);
        const globalLedger = inject('globalLedger', ref('默认账本'));

        const type = ref('expense');
        const note = ref('');
        const editingNote = ref(false);
        const amountStr = ref('0');
        const categories = ref([]);
        const ledgers = ref([]);
        const accounts = ref([]);
        const accountsWithNone = computed(() => {
            return [...accounts.value, { id: 'none', name: '不记入账户', icon: '∅', type: 'none' }];
        });
        const selectedCat = ref(null);
        const selectedLedger = ref(null);
        const selectedAccount = ref(null);

        const outAccount = ref(null);
        const inAccount = ref(null);
        const showLedgerPicker = ref(false);
        const showAccountPicker = ref(false);
        const showOutAccountPicker = ref(false);
        const showInAccountPicker = ref(false);
        const showCatManager = ref(false);
        const noteInput = ref(null);

        const isSpecialCat = computed(() => {
            if (props.editData && props.editData.id) return false;
            return ['收款', '还款', '转账'].includes(selectedCat.value?.name);
        });

        watch(isSpecialCat, (newVal) => {
            if (newVal) {
                if (!outAccount.value) outAccount.value = accountsWithNone.value[0] || null;
                if (!inAccount.value) inAccount.value = accountsWithNone.value[0] || null;
            }
        });

        // ---- 日期相关
        const now = new Date();
        const selectedDate = ref(new Date(now));
        const showDatePicker = ref(false);
        const calYear = ref(now.getFullYear());
        const calMonth = ref(now.getMonth() + 1);

        const selectedDateStr = computed(() => {
            const d = selectedDate.value;
            return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
        });
        const selectedDateLabel = computed(() => {
            const d = selectedDate.value;
            const t = new Date(); t.setHours(0, 0, 0, 0);
            const diff = Math.round((d - t) / 86400000);
            if (diff === 0) return '今天';
            if (diff === -1) return '昨天';
            return `${d.getMonth() + 1}/${d.getDate()}`;
        });

        // 生成月历格子
        const calCells = computed(() => {
            const y = calYear.value, m = calMonth.value;
            const first = new Date(y, m - 1, 1);
            let startDow = (first.getDay() + 6) % 7;
            const cells = [];
            for (let i = startDow - 1; i >= 0; i--) {
                const d = new Date(y, m - 1, -i);
                cells.push({ d: d.getDate(), cur: false, key: `p${i}`, date: '' });
            }
            const daysInMonth = new Date(y, m, 0).getDate();
            for (let day = 1; day <= daysInMonth; day++) {
                const ds = `${y}-${String(m).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
                cells.push({ d: day, cur: true, key: ds, date: ds });
            }
            while (cells.length % 7 !== 0) {
                const extra = cells.length - startDow - daysInMonth + 1;
                cells.push({ d: extra, cur: false, key: `n${extra}`, date: '' });
            }
            return cells;
        });

        function prevMonth() {
            calMonth.value--;
            if (calMonth.value < 1) { calMonth.value = 12; calYear.value--; }
        }
        function nextMonth() {
            calMonth.value++;
            if (calMonth.value > 12) { calMonth.value = 1; calYear.value++; }
        }

        function toggleDatePicker() {
            showDatePicker.value = !showDatePicker.value;
            showLedgerPicker.value = false;
            showAccountPicker.value = false;
            showOutAccountPicker.value = false;
            showInAccountPicker.value = false;
        }
        function selectDate(cell) {
            selectedDate.value = new Date(cell.date + 'T00:00:00');
            showDatePicker.value = false;
        }

        function goAddAccount() {
            showAccountPicker.value = false;
            if (goToAssetAdd) goToAssetAdd();
            else close();
        }

        const filteredCategories = computed(() => categories.value.filter(c => c.type === type.value));
        const displayAmount = computed(() => {
            const n = Number(amountStr.value);
            return isNaN(n) ? '0.00' : n.toFixed(2);
        });

        function onKey(v) {
            if (v === 'del') {
                amountStr.value = amountStr.value.length > 1 ? amountStr.value.slice(0, -1) : '0';
            } else if (v === 'done') { submit(); }
            else if (v === '+' || v === '-') { /*预留*/ }
            else if (v === '.') {
                if (!amountStr.value.includes('.')) amountStr.value += '.';
            } else {
                amountStr.value = amountStr.value === '0' ? v : amountStr.value + v;
            }
        }

        function startNote() {
            editingNote.value = true;
            setTimeout(() => noteInput.value?.focus(), 50);
        }

        async function submit() {
            const amt = Number(amountStr.value);
            if (amt === 0) { alert('金额不能为0'); return; }
            if (!selectedLedger.value) { alert('请选择账本'); return; }
            if (!selectedCat.value) { alert('请选择分类'); return; }

            // 处理时间（拼接当前具体时分秒或保留原有）
            let fDate;
            if (props.editData && props.editData.record_time) {
                // 如果是编辑，保留原来的具体时间，但替换日期部分
                const origTime = props.editData.record_time.slice(11, 19);
                fDate = `${selectedDateStr.value}T${origTime || '00:00:00'}+08:00`;
            } else {
                const isToday = selectedDateLabel.value === '今天';
                const t = isToday ? now : selectedDate.value;
                if (!isToday) {
                    t.setHours(now.getHours(), now.getMinutes(), now.getSeconds());
                }
                const hr = String(t.getHours()).padStart(2, '0');
                const mn = String(t.getMinutes()).padStart(2, '0');
                const sc = String(t.getSeconds()).padStart(2, '0');
                fDate = `${selectedDateStr.value}T${hr}:${mn}:${sc}+08:00`;
            }

            const baseRecord = {
                ledger: selectedLedger.value.name,
                category: selectedCat.value.name,
                note: note.value,
                record_time: fDate
            };

            try {
                if (isSpecialCat.value) {
                    if (!outAccount.value || !inAccount.value) { alert('请选择出入账账户'); return; }
                    const promises = [];
                    if (outAccount.value.name !== '不记入账户') {
                        promises.push(insertExpense({ ...baseRecord, account: outAccount.value.name, amount: -amt, note: note.value ? note.value + ' (出账)' : '出账' }));
                    }
                    if (inAccount.value.name !== '不记入账户') {
                        promises.push(insertExpense({ ...baseRecord, account: inAccount.value.name, amount: amt, note: note.value ? note.value + ' (入账)' : '入账' }));
                    }
                    if (promises.length === 0) { alert('不能两项同时设为“不记入账户”'); return; }

                    await Promise.all(promises);
                } else {
                    const record = {
                        ...baseRecord,
                        account: selectedAccount.value && selectedAccount.value.name !== '不记入账户' ? selectedAccount.value.name : '',
                        amount: type.value === 'expense' ? -amt : amt
                    };
                    if (props.editData && props.editData.id) {
                        await updateExpense(props.editData.id, record);
                    } else {
                        await insertExpense(record);
                    }
                }
                if (refreshExpenses.value !== undefined) refreshExpenses.value++;
                close();
            } catch (e) { alert((props.editData ? '更新' : '记账') + '失败: ' + e.message); }
        }

        function close() { emit('close'); }

        async function reloadCategories() {
            try {
                categories.value = await fetchCategories();
                if (!filteredCategories.value.find(c => c.id === selectedCat.value?.id)) {
                    selectedCat.value = filteredCategories.value[0] || null;
                }
            } catch (e) { }
        }

        onMounted(async () => {
            try {
                const [cats, ldgs, accts] = await Promise.all([
                    fetchCategories(), fetchLedgers(), fetchAccounts()
                ]);
                categories.value = cats;
                ledgers.value = ldgs;
                accounts.value = accts;

                if (props.editData) {
                    // 数据反显
                    const data = props.editData;
                    type.value = data.amount < 0 ? 'expense' : 'income';
                    note.value = data.note || '';
                    amountStr.value = Math.abs(data.amount).toString();
                    if (data.record_time) {
                        selectedDate.value = new Date(data.record_time);
                        calYear.value = selectedDate.value.getFullYear();
                        calMonth.value = selectedDate.value.getMonth() + 1;
                    }
                    if (data.category) {
                        selectedCat.value = cats.find(c => c.name === data.category && c.type === type.value) || null;
                    }
                    if (data.ledger) {
                        selectedLedger.value = ldgs.find(l => l.name === data.ledger) || null;
                    }
                    if (data.account) {
                        selectedAccount.value = accts.find(a => a.name === data.account) || null;
                    }
                } else {
                    selectedLedger.value = ldgs.find(l => l.name === globalLedger.value) || ldgs[0] || null;
                    selectedAccount.value = accts[0] || null;
                    selectedCat.value = cats.filter(c => c.type === 'expense')[0] || null;
                }
            } catch (e) { console.error(e); }
        });

        // 监听 type 变化重选分类 (反显时不一定触发所以独立)
        watch(type, (newVal) => {
            if (!props.editData && categories.value.length) {
                selectedCat.value = categories.value.filter(c => c.type === newVal)[0] || null;
            }
        });

        return {
            type, note, editingNote, amountStr, filteredCategories,
            ledgers, selectedLedger, accounts, accountsWithNone, selectedAccount, selectedCat,
            outAccount, inAccount, isSpecialCat, showOutAccountPicker, showInAccountPicker,
            showLedgerPicker, showAccountPicker, showCatManager, displayAmount,
            noteInput, startNote,
            onKey, toggleDatePicker, selectDate, submit, close,
            selectedDateStr, selectedDateLabel,
            showDatePicker, calYear, calMonth, calCells, prevMonth, nextMonth,
            goAddAccount, reloadCategories
        };
    }
}
