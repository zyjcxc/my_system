import { ref, computed, onMounted, onUnmounted, watch, inject } from 'vue';
import { fetchExpenses, fetchLedgers, fetchCategories, deleteExpense } from '../../api/expense.js?v=4';
import StatsPage from './Stats.js';
import AssetPage from './Asset.js';

function groupByDay(records) {
    const map = {};
    for (const r of records) {
        const day = r.record_time.slice(0, 10);
        if (!map[day]) map[day] = [];
        map[day].push(r);
    }
    return Object.entries(map)
        .sort(([a], [b]) => b.localeCompare(a))
        .map(([day, items]) => ({
            day,
            items,
            dayIncome: items.filter(i => Number(i.amount) > 0).reduce((s, i) => s + Number(i.amount), 0),
            dayExpense: items.filter(i => Number(i.amount) < 0).reduce((s, i) => s + Math.abs(Number(i.amount)), 0),
        }));
}

export default {
    components: { StatsPage, AssetPage },
    template: `
    <div class="detail-page" style="background:var(--bg2); min-height:100vh; padding-bottom:80px;">
        
        <!-- ===== 顶部：大标题 + 搜索 + 视图切换 ===== -->
        <div v-show="subTab === 'detail'" class="page-header" style="background:var(--bg); border-bottom:1px solid var(--border); display:flex; flex-direction:column; padding:16px 20px 0;">
            <!-- 顶栏 1：标题与筛选 -->
            <div style="display:flex; justify-content:space-between; align-items:center; width:100%; margin-bottom:16px;">
                <div style="display:flex; flex-direction:column;">
                    <span style="font-size:12px; color:var(--text2); margin-bottom:4px;">{{ timeLabel }}的账目明细</span>
                    <div @click="showTimePicker = true" style="display:flex; align-items:center; gap:6px; font-size:20px; font-weight:bold; cursor:pointer;">
                        {{ timeLabel }} <span style="font-size:16px;">📅▾</span>
                    </div>
                </div>
                
                <div style="display:flex; align-items:center; gap:16px;">
                    <button class="ledger-picker-btn" @click="showLedgerMenu = !showLedgerMenu" style="font-size:14px; background:transparent; display:flex; align-items:center;">
                        {{ currentLedger === 'all' ? '全部账本' : currentLedger }} ▾
                    </button>
                    <button style="border:none; background:transparent; font-size:22px; cursor:pointer; font-weight:bold;" @click="openSearch">
                        🔍
                    </button>
                </div>
            </div>
            
            <!-- 账本下拉面板 -->
            <div v-if="showLedgerMenu" class="ledger-dropdown card" style="position:absolute; top:70px; right:60px; z-index:100; box-shadow:0 4px 16px rgba(0,0,0,0.1);">
                <div class="ledger-option" :class="{ active: currentLedger === 'all' }" @click="currentLedger = 'all'; showLedgerMenu = false">全部账本</div>
                <div v-for="l in ledgers" :key="l.id"
                     class="ledger-option" :class="{ active: currentLedger === l.name }"
                     @click="currentLedger = l.name; showLedgerMenu = false">
                    {{ l.icon }} {{ l.name }}
                </div>
            </div>

            <!-- 顶栏 2：视图切换 Switch -->
            <div style="display:flex; justify-content:center; width:100%; padding-bottom:12px;">
                <div style="display:flex; background:var(--bg2); border-radius:12px; padding:4px;">
                    <div :class="['stats-toggle-item', viewType === 'list' ? 'active' : '']" 
                         @click="viewType = 'list'"
                         style="padding:6px 20px; border-radius:8px; font-size:14px; cursor:pointer; color:var(--text2);">
                        收支视图
                    </div>
                    <div :class="['stats-toggle-item', viewType === 'calendar' ? 'active' : '']" 
                         @click="activeTimeMode !== 'year' && (viewType = 'calendar')"
                         style="padding:6px 20px; border-radius:8px; font-size:14px; transition: 0.2s;"
                         :style="{ color: activeTimeMode === 'year' ? 'var(--text-meta)' : 'var(--text2)', opacity: activeTimeMode === 'year' ? '0.4' : '1', cursor: activeTimeMode === 'year' ? 'not-allowed' : 'pointer' }">
                        日历视图
                    </div>
                </div>
            </div>
        </div>

        <!-- ===== 明细子页内容 ===== -->
        <template v-if="subTab === 'detail'">
            <div v-if="loading" class="placeholder">加载中...</div>
            <template v-else>
                
                <!-- 收支视图 (List) -->
                <div v-if="viewType === 'list'">
                    <!-- 结余卡片 -->
                    <div style="padding:16px 20px 0;">
                        <div class="card" style="margin:0; box-shadow:0 2px 8px rgba(0,0,0,0.03);">
                            <span style="font-size:14px; color:var(--text2); font-weight:bold;">{{ timeTitlePrefix }}结余</span>
                            <div style="font-size:32px; font-weight:bold; margin:6px 0 16px;" :class="balance >= 0 ? 'income-text' : 'expense-text'">
                                <span style="font-size:20px;">¥</span> {{ balance.toFixed(2) }}
                            </div>
                            <div style="display:flex; flex-direction:column; gap:8px;">
                                <div style="display:flex; align-items:center; gap:10px;">
                                    <span style="font-size:13px; color:var(--text2); width:64px; white-space:nowrap;">{{ timeTitlePrefix }}支出</span>
                                    <div style="flex:1; height:8px; background:var(--bg2); border-radius:4px;"><div style="height:100%; background:var(--expense); border-radius:4px;" :style="{width: expensePct}"></div></div>
                                    <span style="font-size:13px; font-family:monospace; min-width:70px; text-align:right;">¥{{ Math.abs(monthExpense).toFixed(2) }}</span>
                                </div>
                                <div style="display:flex; align-items:center; gap:10px;">
                                    <span style="font-size:13px; color:var(--text2); width:64px; white-space:nowrap;">{{ timeTitlePrefix }}收入</span>
                                    <div style="flex:1; height:8px; background:var(--bg2); border-radius:4px;"><div style="height:100%; background:var(--income); border-radius:4px;" :style="{width: incomePct}"></div></div>
                                    <span style="font-size:13px; font-family:monospace; min-width:70px; text-align:right;">¥{{ monthIncome.toFixed(2) }}</span>
                                </div>
                            </div>
                        </div>
                    </div>

                    <!-- 列表展现 -->
                    <div style="padding:20px; font-size:18px; font-weight:bold;">收支记录</div>
                    
                    <div v-for="group in groups" :key="group.day">
                        <div style="padding:16px 20px 8px; display:flex; justify-content:space-between; align-items:flex-end;">
                            <span style="font-size:18px; font-weight:bold; color:var(--text-primary);">{{ formatGroupDay(group.day) }}</span>
                            <span style="font-size:16px; font-weight:bold; color:var(--text2);">结余: {{ (group.dayIncome - group.dayExpense) >= 0 ? '+' : '' }}¥{{ (group.dayIncome - group.dayExpense).toFixed(2) }}</span>
                        </div>
                        <div style="background:var(--bg); margin-bottom:12px;">
                            <div v-for="(item, i) in group.items" :key="item.id" class="swipe-row">
                                <div class="swipe-content" style="padding:12px 20px; display:flex; justify-content:space-between; align-items:center;">
                                    <div style="display:flex; gap:16px; align-items:center;">
                                        <div style="width:44px; height:44px; border-radius:50%; background:var(--bg2); display:flex; align-items:center; justify-content:center; font-size:24px;">
                                            {{ getCategoryIcon(item.category) }}
                                        </div>
                                        <div style="display:flex; flex-direction:column;">
                                            <span style="font-size:16px; font-weight:bold; color:var(--text-primary);">{{ item.category }}</span>
                                            <span style="font-size:12px; color:var(--text2); margin-top:2px;" v-if="item.note">{{ item.note }}</span>
                                        </div>
                                    </div>
                                    <div style="display:flex; flex-direction:column; align-items:flex-end;">
                                        <span :class="Number(item.amount) >= 0 ? 'income-text' : 'expense-text'" style="font-size:18px; font-weight:bold; font-family:monospace;">
                                            {{ Number(item.amount) >= 0 ? '+' : '-' }} ¥{{ Math.abs(Number(item.amount)).toFixed(2) }}
                                        </span>
                                        <span style="font-size:12px; color:var(--text2); margin-top:2px;">{{ item.account || '现金' }}</span>
                                    </div>
                                </div>
                                <div class="swipe-actions">
                                    <div class="swipe-btn swipe-btn-edit" @click="handleEdit(item)">编辑</div>
                                    <div class="swipe-btn swipe-btn-del" @click="handleDelete(item.id)">删除</div>
                                </div>
                                <div v-if="i < group.items.length - 1" class="divider" style="position:absolute; bottom:0; left:76px; right:0;"></div>
                            </div>
                        </div>
                    </div>

                    <div v-if="displayLimit < filtered.length" style="padding:16px; text-align:center; color:var(--tint); font-size:14px; cursor:pointer;" @click="displayLimit += 30">
                        点击加载更多...
                    </div>
                    <div v-else-if="filtered.length > 0" style="padding:16px; text-align:center; color:var(--text2); font-size:12px;">
                        —— 已显示全部 ——
                    </div>
                </div>

                <!-- 日历视图 (Calendar) -->
                <div v-if="viewType === 'calendar'">
                    <div style="padding:16px 20px 0;">
                        <div class="card" style="margin:0; box-shadow:0 2px 8px rgba(0,0,0,0.03); padding:12px;">
                            <!-- Header: Weekdays -->
                            <div style="display:grid; grid-template-columns:repeat(7, 1fr); text-align:center; font-size:12px; color:var(--text2); margin-bottom:8px;">
                                <div>日</div><div>一</div><div>二</div><div>三</div><div>四</div><div>五</div><div>六</div>
                            </div>
                            <!-- Grid -->
                            <div style="display:grid; grid-template-columns:repeat(7, 1fr); gap:8px 0; text-align:center;">
                                <!-- 空白打底 -->
                                <div v-for="blank in calendarBlanks" :key="'blk'+blank"></div>
                                <!-- 日期 -->
                                <div v-for="d in calendarDays" :key="d.date" 
                                     @click="calSelectedDate = d.fullDate"
                                     style="display:flex; flex-direction:column; align-items:center; justify-content:center; cursor:pointer; padding:6px 0; border-radius:12px; min-height:54px; transition:0.2s;"
                                     :style="calSelectedDate === d.fullDate ? { background: 'var(--tint)', boxShadow: '0 4px 12px rgba(0,122,255,0.3)', color: '#fff' } : { background: 'var(--bg2)', color: 'var(--text-primary)' }"
                                     :class="{ 'cal-day-active': calSelectedDate === d.fullDate }">
                                    <span style="font-size:16px; font-weight:bold; margin-bottom:2px;">
                                        {{ d.date }}
                                    </span>
                                    <div style="display:flex; justify-content:center; min-height:12px; align-items:center;">
                                        <span v-if="d.income > 0 || d.expense > 0" style="font-size:10px; font-weight:bold;" 
                                              :style="{ color: calSelectedDate === d.fullDate ? 'rgba(255,255,255,0.9)' : ( (d.income - d.expense) >= 0 ? 'var(--income)' : 'var(--red)' ) }">
                                            {{ (d.income - d.expense) > 0 ? '+' : '' }}{{ (d.income - d.expense).toFixed(0) }}
                                        </span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                    
                    <div style="padding:20px 20px 8px; display:flex; justify-content:space-between; align-items:flex-end;">
                        <span style="font-size:18px; font-weight:bold; color:var(--text-primary);">{{ calSelectedDate.slice(8,10) }}日 收支记录</span>
                        <span v-if="calSelectedDateStats.income || calSelectedDateStats.expense" style="font-size:16px; color:var(--text2); font-weight:bold;">
                            结余: {{ (calSelectedDateStats.income - calSelectedDateStats.expense) >= 0 ? '+' : '' }}¥{{ (calSelectedDateStats.income - calSelectedDateStats.expense).toFixed(2) }}
                        </span>
                    </div>
                    
                    <div style="background:var(--bg); margin-bottom:12px;">
                        <div v-for="(item, i) in calSelectedItems" :key="item.id" class="swipe-row">
                            <div class="swipe-content" style="padding:12px 20px; display:flex; justify-content:space-between; align-items:center;">
                                <div style="display:flex; gap:16px; align-items:center;">
                                    <div style="width:44px; height:44px; border-radius:50%; background:var(--bg2); display:flex; align-items:center; justify-content:center; font-size:24px;">
                                        {{ getCategoryIcon(item.category) }}
                                    </div>
                                    <div style="display:flex; flex-direction:column;">
                                        <span style="font-size:16px; font-weight:bold; color:var(--text-primary);">{{ item.category }}</span>
                                        <span style="font-size:12px; color:var(--text2); margin-top:2px;" v-if="item.note">{{ item.note }}</span>
                                    </div>
                                </div>
                                <div style="display:flex; flex-direction:column; align-items:flex-end;">
                                    <span :class="Number(item.amount) >= 0 ? 'income-text' : 'expense-text'" style="font-size:18px; font-weight:bold; font-family:monospace;">
                                        {{ Number(item.amount) >= 0 ? '+' : '-' }} ¥{{ Math.abs(Number(item.amount)).toFixed(2) }}
                                    </span>
                                    <span style="font-size:12px; color:var(--text2); margin-top:2px;">{{ item.account || '现金' }}</span>
                                </div>
                            </div>
                            <div class="swipe-actions">
                                <div class="swipe-btn swipe-btn-edit" @click="handleEdit(item)">编辑</div>
                                <div class="swipe-btn swipe-btn-del" @click="handleDelete(item.id)">删除</div>
                            </div>
                            <div v-if="i < calSelectedItems.length - 1" class="divider" style="position:absolute; bottom:0; left:76px; right:0;"></div>
                        </div>
                        <div v-if="!calSelectedItems.length" class="placeholder" style="padding:20px 0;">当日无记账记录</div>
                    </div>

                </div>

                <div v-if="!groups.length && viewType === 'list'" class="placeholder">这段时间暂无记录，点击底部 + 开始记账</div>
            </template>
        </template>

        <!-- ===== 全局搜索浮层 ===== -->
        <div v-if="showSearch" class="search-overlay">
            <div style="display:flex; align-items:center; padding:16px 20px; background:var(--bg); border-bottom:1px solid var(--border); gap:12px;">
                <div style="flex:1; display:flex; align-items:center; background:var(--bg2); border-radius:20px; padding:8px 16px;">
                    <span style="font-size:18px; margin-right:8px;">🔍</span>
                    <input type="text" v-model="searchKey" placeholder="输入分类或备注搜索全局记录" style="border:none; background:transparent; outline:none; font-size:16px; width:100%;">
                    <span v-if="searchKey" @click="searchKey=''" style="color:var(--text2); font-size:18px; cursor:pointer;">✕</span>
                </div>
                <button style="border:none; background:transparent; font-size:16px; color:var(--text-primary); cursor:pointer;" @click="closeSearch">取消</button>
            </div>
            
            <div style="flex:1; overflow-y:auto; background:var(--bg2);">
                <div v-if="searchLoading" class="placeholder">正在搜索...</div>
                <template v-else-if="searchResult.length > 0">
                    <div style="padding:16px 20px; font-size:13px; color:var(--text2); display:flex; justify-content:space-between; background:rgba(255,165,0,0.1); margin:12px 20px; border-radius:12px;">
                        <span>共搜索到 <b style="color:var(--tint); font-size:14px;">{{ searchResult.length }}</b> 笔</span>
                        <span>总金额: ¥{{ searchTotal.toFixed(2) }}</span>
                    </div>
                    
                    <div style="background:var(--bg); margin-top:8px;">
                        <div v-for="(item, i) in searchResult" :key="item.id" class="swipe-row">
                            <div class="swipe-content" style="padding:12px 20px; display:flex; justify-content:space-between; align-items:center;">
                                <div style="display:flex; gap:16px; align-items:center;">
                                    <div style="width:44px; height:44px; border-radius:50%; background:var(--bg2); display:flex; align-items:center; justify-content:center; font-size:24px;">
                                        {{ getCategoryIcon(item.category) }}
                                    </div>
                                    <div style="display:flex; flex-direction:column;">
                                        <span style="font-size:16px; font-weight:bold; color:var(--text-primary);">{{ item.category }} <span style="font-size:12px; font-weight:normal; color:var(--text2);">{{ item.record_time.slice(0,10) }}</span></span>
                                        <span style="font-size:12px; color:var(--text2); margin-top:2px;" v-if="item.note">{{ item.note }}</span>
                                    </div>
                                </div>
                                <div style="display:flex; flex-direction:column; align-items:flex-end;">
                                    <span :class="Number(item.amount) >= 0 ? 'income-text' : 'expense-text'" style="font-size:18px; font-weight:bold; font-family:monospace;">
                                        {{ Number(item.amount) >= 0 ? '+' : '-' }} ¥{{ Math.abs(Number(item.amount)).toFixed(2) }}
                                    </span>
                                </div>
                            </div>
                            <div class="swipe-actions">
                                <div class="swipe-btn swipe-btn-edit" @click="handleEdit(item); closeSearch()">编辑</div>
                                <div class="swipe-btn swipe-btn-del" @click="handleDelete(item.id); search()">删除</div>
                            </div>
                            <div v-if="i < searchResult.length - 1" class="divider" style="position:absolute; bottom:0; left:76px; right:0;"></div>
                        </div>
                    </div>
                </template>
                <div v-else-if="searchKey" class="placeholder">无匹配记录</div>
            </div>
        </div>

        <!-- ===== 时间维度筛选弹窗 (复用) ===== -->
        <div v-if="showTimePicker" class="modal-overlay" @click="showTimePicker = false">
            <div class="modal-sheet" style="padding-bottom: 20px;" @click.stop>
                <div style="display:flex; justify-content:space-between; align-items:center; padding:16px 20px; border-bottom:1px solid var(--border);">
                    <span style="font-weight:bold; font-size:18px;">选择筛选时间</span>
                    <button style="border:none;background:transparent;font-size:24px;color:var(--text2);cursor:pointer;" @click="showTimePicker = false">✕</button>
                </div>
                
                <div style="display:flex; padding:0 20px; border-bottom:1px solid var(--border);">
                    <div :class="['time-picker-tab', timeMode === 'month' ? 'active' : '']" @click="timeMode = 'month'">按月查看</div>
                    <div :class="['time-picker-tab', timeMode === 'year' ? 'active' : '']" @click="timeMode = 'year'">按年查看</div>
                </div>

                <!-- 按月选择器视图 -->
                <div v-if="timeMode === 'month'" style="padding:24px 20px;">
                    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:16px;">
                        <span style="color:var(--text2); font-size:14px;">选择月份</span>
                        <button class="time-picker-btn-quick" @click="pickerYear=currentYear; applyTimeFilter('month', currentYear, currentMonth)">回到本月</button>
                    </div>
                    <div style="display:flex; justify-content:center; align-items:center; margin-bottom:24px; font-weight:bold; font-size:18px;">
                        <button style="border:none;background:transparent;font-size:24px;color:var(--tint);cursor:pointer;" @click="pickerYear--">◁</button>
                        <span style="margin:0 30px;">{{ pickerYear }}年</span>
                        <button style="border:none;background:transparent;font-size:24px;color:var(--tint);cursor:pointer;" @click="pickerYear < currentYear && pickerYear++" :style="{opacity: pickerYear >= currentYear ? '0.3' : '1'}">▷</button>
                    </div>
                    <div style="display:grid; grid-template-columns:repeat(3, 1fr); gap:16px;">
                        <button v-for="m in 12" :key="m" 
                                class="time-picker-month-btn" 
                                :class="{'active': pickerYear === targetYear && m === targetMonth}"
                                :disabled="pickerYear === currentYear && m > currentMonth"
                                :style="{opacity: (pickerYear === currentYear && m > currentMonth) ? '0.2' : '1', cursor: (pickerYear === currentYear && m > currentMonth) ? 'not-allowed' : 'pointer'}"
                                @click="!(pickerYear === currentYear && m > currentMonth) && applyTimeFilter('month', pickerYear, m)">
                            {{ m }}月
                        </button>
                    </div>
                </div>

                <!-- 按年选择器视图 -->
                <div v-if="timeMode === 'year'" style="padding:24px 20px;">
                    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:16px;">
                        <span style="color:var(--text2); font-size:14px;">选择年份</span>
                        <button class="time-picker-btn-quick" @click="pickerYear=currentYear; applyTimeFilter('year', currentYear, null)">回到今年</button>
                    </div>
                    <div style="display:flex; justify-content:center; align-items:center; margin-bottom:24px; font-weight:bold; font-size:16px;">
                        <button style="border:none;background:transparent;font-size:24px;color:var(--tint);cursor:pointer;" @click="pickerYear -= 6">◁</button>
                        <span style="margin:0 20px;">{{ pickerYear-5 }}年 - {{ pickerYear }}年</span>
                        <button style="border:none;background:transparent;font-size:24px;color:var(--tint);cursor:pointer;" @click="pickerYear < currentYear && (pickerYear += Math.min(6, currentYear - pickerYear))" :style="{opacity: pickerYear >= currentYear ? '0.3' : '1'}">▷</button>
                    </div>
                    <div style="display:grid; grid-template-columns:repeat(3, 1fr); gap:16px;">
                        <button v-for="y in [pickerYear-5, pickerYear-4, pickerYear-3, pickerYear-2, pickerYear-1, pickerYear]" :key="y" 
                                class="time-picker-month-btn" 
                                :class="{'active': y === targetYear}"
                                :disabled="y > currentYear"
                                :style="{opacity: y > currentYear ? '0.2' : '1', cursor: y > currentYear ? 'not-allowed' : 'pointer'}"
                                @click="!(y > currentYear) && applyTimeFilter('year', y, null)">
                            {{ y }}年
                        </button>
                    </div>
                </div>
            </div>
        </div>
        
        <style>
            .time-picker-btn-quick {
                background: rgba(0, 122, 255, 0.1); 
                color: var(--tint); 
                border: none; 
                padding: 4px 12px; 
                border-radius: 12px; 
                font-size: 13px; 
                font-weight: bold; 
                cursor: pointer;
            }
        </style>

        <!-- ===== 统计子页 / 资产子页 ===== -->
        <stats-page v-if="subTab === 'stats'" :inline="true"></stats-page>
        <asset-page v-if="subTab === 'asset'" :inline="true"></asset-page>

        <!-- 底部子菜单：明细 / 统计 / 资产（参考图3） -->
        <div class="detail-sub-tabbar" v-show="!showSearch">
            <button class="detail-sub-tab" :class="{ active: subTab === 'detail' }" @click="subTab = 'detail'">
                <span class="detail-sub-icon">📋</span>明细
            </button>
            <button class="detail-sub-tab" :class="{ active: subTab === 'stats'  }" @click="subTab = 'stats'">
                <span class="detail-sub-icon">📊</span>统计
            </button>
            <button class="detail-sub-tab" :class="{ active: subTab === 'asset'  }" @click="subTab = 'asset'">
                <span class="detail-sub-icon">💳</span>资产
            </button>
        </div>
    </div>
    `,
    setup() {
        const refreshExpenses = inject('refreshExpenses');
        const eventBus = inject('eventBus');

        const subTab = ref('detail');
        const loading = ref(true);
        const records = ref([]);
        const allCategories = ref([]);
        const ledgers = ref([]);

        const currentLedger = inject('globalLedger', ref('all'));
        if (currentLedger.value === '默认账本') currentLedger.value = 'all'; // 初始态优化
        const showLedgerMenu = ref(false);

        // 时间维度相关
        const now = new Date();
        const activeTimeMode = ref('month');
        const targetYear = ref(now.getFullYear());
        const targetMonth = ref(now.getMonth() + 1);
        const showTimePicker = ref(false);
        const timeMode = ref('month');
        const pickerYear = ref(now.getFullYear());

        const timeLabel = computed(() => activeTimeMode.value === 'month' ? `${targetYear.value}年${String(targetMonth.value).padStart(2, '0')}月` : `${targetYear.value}年`);
        const timeTitlePrefix = computed(() => activeTimeMode.value === 'month' ? '本月' : '本年');

        // 视图切换
        const viewType = ref('list'); // 'list' | 'calendar'

        // 搜索相关
        const showSearch = ref(false);
        const searchKey = ref('');
        const searchResult = ref([]);
        const searchLoading = ref(false);
        const searchTotal = computed(() => searchResult.value.reduce((s, i) => s + Number(i.amount), 0));
        let searchTimer = null;

        // 过滤记录
        const filtered = computed(() =>
            currentLedger.value === 'all'
                ? records.value
                : records.value.filter(r => r.ledger === currentLedger.value)
        );
        const monthIncome = computed(() => filtered.value.filter(r => r.amount > 0).reduce((s, r) => s + Number(r.amount), 0));
        const monthExpense = computed(() => filtered.value.filter(r => r.amount < 0).reduce((s, r) => s + Math.abs(Number(r.amount)), 0));
        const balance = computed(() => monthIncome.value - monthExpense.value);

        const max = computed(() => Math.max(monthIncome.value, monthExpense.value) || 1);
        const incomePct = computed(() => (monthIncome.value / max.value * 100) + '%');
        const expensePct = computed(() => (monthExpense.value / max.value * 100) + '%');

        // ==== 分页加载逻辑 ====
        const displayLimit = ref(30);

        function handleScroll() {
            // 在 window 底部触发增加 limit
            if (window.innerHeight + window.scrollY >= document.body.offsetHeight - 50) {
                if (displayLimit.value < filtered.value.length) {
                    displayLimit.value += 20;
                }
            }
        }

        const filteredVisible = computed(() => filtered.value.slice(0, displayLimit.value));
        const groups = computed(() => groupByDay(filteredVisible.value));

        // 日历数据
        const calSelectedDate = ref(now.toISOString().slice(0, 10)); // YYYY-MM-DD
        const calendarBlanks = computed(() => {
            if (activeTimeMode.value !== 'month') return 0;
            const d = new Date(targetYear.value, targetMonth.value - 1, 1).getDay();
            return d; // 0 is Sunday, which is our first column
        });
        const calendarDays = computed(() => {
            if (activeTimeMode.value !== 'month') return [];
            const daysCount = new Date(targetYear.value, targetMonth.value, 0).getDate();
            const arr = [];
            for (let i = 1; i <= daysCount; i++) {
                const fDate = `${targetYear.value}-${String(targetMonth.value).padStart(2, '0')}-${String(i).padStart(2, '0')}`;
                const dailyRecords = filtered.value.filter(r => r.record_time.startsWith(fDate));

                let inc = 0, exp = 0;
                dailyRecords.forEach(r => {
                    const amt = Number(r.amount);
                    if (amt > 0) inc += amt;
                    else exp -= amt; // 变正数
                });

                arr.push({ date: i, fullDate: fDate, income: inc, expense: exp });
            }
            return arr;
        });

        const calSelectedItems = computed(() => {
            return filtered.value.filter(r => r.record_time.startsWith(calSelectedDate.value));
        });

        async function reload() {
            loading.value = true;
            try {
                if (activeTimeMode.value === 'year') {
                    records.value = await fetchExpenses({ year: targetYear.value, month: 0 });
                } else {
                    records.value = await fetchExpenses({ year: targetYear.value, month: targetMonth.value });
                }
            } catch (e) { console.error(e); }
            loading.value = false;
        }

        function applyTimeFilter(mode, y, m) {
            activeTimeMode.value = mode;
            targetYear.value = y;
            if (m !== null) {
                targetMonth.value = m;
                calSelectedDate.value = `${y}-${String(m).padStart(2, '0')}-01`;
            }
            if (mode === 'year') {
                viewType.value = 'list';
            }
            showTimePicker.value = false;
            displayLimit.value = 30; // 切换时间时重置
            reload();
        }

        // 跨组件通知刷新
        if (refreshExpenses) watch(refreshExpenses, () => reload());
        const autoAddAccount = inject('autoAddAccount', null);
        if (autoAddAccount) {
            watch(autoAddAccount, () => { subTab.value = 'asset'; });
        }

        // 搜索功能
        function openSearch() {
            showSearch.value = true;
            searchKey.value = '';
            searchResult.value = [];
        }
        function closeSearch() {
            showSearch.value = false;
            searchKey.value = '';
            searchResult.value = [];
        }
        watch(searchKey, async (val) => {
            if (!val) { searchResult.value = []; return; }
            if (searchTimer) clearTimeout(searchTimer);
            searchTimer = setTimeout(async () => {
                searchLoading.value = true;
                try {
                    // 全局取数，只带关键字
                    searchResult.value = await fetchExpenses({ keyword: val.trim() });
                } catch (e) { }
                searchLoading.value = false;
            }, 500);
        });

        // 辅助方法
        const calSelectedDateStats = computed(() => {
            let inc = 0, exp = 0;
            calSelectedItems.value.forEach(r => {
                const amt = Number(r.amount);
                if (amt > 0) inc += amt;
                else exp += Math.abs(amt);
            });
            return { income: inc, expense: exp };
        });

        function formatGroupDay(dayStr) {
            const d = new Date(dayStr + 'T00:00:00');
            const weeks = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];
            return `${d.getMonth() + 1}.${d.getDate()} ${weeks[d.getDay()]}`;
        }

        function getCategoryIcon(catName) {
            const c = allCategories.value.find(x => x.name === catName);
            return c ? c.icon : '📌';
        }

        // 编辑与删除
        const openEditor = inject('openEditor');

        function handleEdit(item) {
            if (openEditor) openEditor(item);
        }
        async function handleDelete(id) {
            if (!confirm('确定删除该笔记录吗？')) return;
            try {
                await deleteExpense(id);
                reload();
            } catch (e) { alert('删除失败: ' + e.message); }
        }

        onMounted(async () => {
            try { ledgers.value = await fetchLedgers(); } catch (e) { }
            try { allCategories.value = await fetchCategories(); } catch (e) { }
            await reload();
            window.addEventListener('scroll', handleScroll, { passive: true });
            const p = document.querySelector('.detail-container'); // 尝试也为有独立滚动的容器添加（如果存在的话）
            if (p) p.addEventListener('scroll', handleScroll, { passive: true });
        });

        onUnmounted(() => {
            window.removeEventListener('scroll', handleScroll);
            const p = document.querySelector('.detail-container');
            if (p) p.removeEventListener('scroll', handleScroll);
        });

        return {
            subTab, loading, groups, ledgers, currentLedger, showLedgerMenu,
            activeTimeMode, targetYear, targetMonth, timeLabel, timeTitlePrefix,
            showTimePicker, timeMode, pickerYear, applyTimeFilter,
            currentYear: now.getFullYear(), currentMonth: now.getMonth() + 1,
            viewType, balance, monthIncome, monthExpense, incomePct, expensePct,
            calendarBlanks, calendarDays, calSelectedDate, calSelectedItems, calSelectedDateStats,
            showSearch, searchKey, searchResult, searchTotal, searchLoading, openSearch, closeSearch,
            formatGroupDay, getCategoryIcon, handleEdit, handleDelete, displayLimit, filtered
        };
    }
}
