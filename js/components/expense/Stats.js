import { ref, computed, onMounted, watch } from 'vue';
import { fetchExpenses, fetchCategories } from '../../api/expense.js?v=3';

export default {
    props: { inline: Boolean },
    template: `
    <div style="padding-bottom:30px; background:var(--bg2); min-height:100vh;">
        <!-- 头部 -->
        <div v-if="!inline" class="page-header" style="background:var(--bg);">
            <span class="page-title">统计</span>
        </div>

        <!-- 顶部：时间筛选与收支切换 (仿图1 / 图2) -->
        <div style="display:flex; justify-content:space-between; align-items:flex-end; padding:20px 20px 10px;">
            <div style="display:flex; flex-direction:column;">
                <span style="font-size:12px; color:var(--text2); margin-bottom:4px;">{{ timeLabel }}的账目统计</span>
                <div @click="showTimePicker = true" style="display:flex; align-items:center; gap:6px; font-size:22px; font-weight:bold; cursor:pointer;">
                    {{ timeLabel }} <span style="font-size:16px;">▾</span>
                </div>
            </div>
            
            <!-- 支出 / 收入 Toggle -->
            <div class="stats-toggle" style="display:flex; background:var(--bg); border-radius:12px; padding:4px; box-shadow:0 2px 8px rgba(0,0,0,0.05);">
                <div :class="['stats-toggle-item', currentType === 'expense' ? 'active' : '']" 
                     @click="currentType = 'expense'"
                     style="padding:6px 16px; border-radius:8px; font-size:14px; cursor:pointer; color:var(--text2); transition:all 0.2s;">
                    支出
                </div>
                <div :class="['stats-toggle-item', currentType === 'income' ? 'active' : '']" 
                     @click="currentType = 'income'"
                     style="padding:6px 16px; border-radius:8px; font-size:14px; cursor:pointer; color:var(--text2); transition:all 0.2s;">
                    收入
                </div>
            </div>
        </div>

        <!-- 本月/本年 结余卡片 -->
        <div style="padding:0 20px; margin-bottom:20px;">
            <div class="card" style="margin:0; box-shadow:0 4px 12px rgba(0,0,0,0.03);">
                <div style="display:flex; justify-content:space-between; align-items:flex-start;">
                    <span style="font-size:14px; color:var(--text2); font-weight:bold;">{{ timeTitlePrefix }}结余</span>
                    <span style="font-size:12px; color:var(--text2);">上期结余：暂无</span>
                </div>
                <div style="font-size:32px; font-weight:bold; margin-top:8px;" :class="balance >= 0 ? 'income-text' : 'expense-text'">
                    <span style="font-size:20px;">¥</span> {{ balance.toFixed(2) }}
                </div>
                <div style="margin-top:20px; display:flex; flex-direction:column; gap:12px;">
                    <!-- 支出条 -->
                    <div style="display:flex; align-items:center; gap:10px;">
                        <span style="font-size:13px; color:var(--text2); width:50px;">{{ timeTitlePrefix }}支出</span>
                        <div style="flex:1; height:8px; background:var(--bg2); border-radius:4px; overflow:hidden;">
                            <div style="height:100%; background:var(--expense); border-radius:4px;" :style="{width: expenseBarW}"></div>
                        </div>
                        <span style="font-size:13px; font-family:monospace; min-width:70px; text-align:right;">¥{{ totalExpense.toFixed(2) }}</span>
                    </div>
                    <!-- 收入条 -->
                    <div style="display:flex; align-items:center; gap:10px;">
                        <span style="font-size:13px; color:var(--text2); width:50px;">{{ timeTitlePrefix }}收入</span>
                        <div style="flex:1; height:8px; background:var(--bg2); border-radius:4px; overflow:hidden;">
                            <div style="height:100%; background:var(--income); border-radius:4px;" :style="{width: incomeBarW}"></div>
                        </div>
                        <span style="font-size:13px; font-family:monospace; min-width:70px; text-align:right;">¥{{ totalIncome.toFixed(2) }}</span>
                    </div>
                </div>
            </div>
        </div>

        <!-- 趋势图表区 -->
        <div style="padding:0 20px; margin-bottom:20px;">
            <div class="card" style="margin:0; box-shadow:0 4px 12px rgba(0,0,0,0.03);">
                <div style="font-size:16px; font-weight:bold; margin-bottom:16px;">{{ currentTypeName }}趋势概况</div>
                
                <div style="display:flex; justify-content:space-between; margin-bottom:20px; font-size:12px; color:var(--text2);">
                    <div>
                        <div style="margin-bottom:4px;">{{ timeTitlePrefix }}内平均每日{{ currentTypeName }}</div>
                        <div style="font-size:18px; color:var(--text-primary); font-weight:bold; font-family:monospace;">¥ {{ avgDaily.toFixed(2) }}</div>
                    </div>
                    <div style="text-align:right;">
                        <div style="margin-bottom:4px;">{{ timeTitlePrefix }}内累计笔数</div>
                        <div style="font-size:18px; color:var(--text-primary); font-weight:bold; font-family:monospace;">{{ activeRecords.length }}笔</div>
                    </div>
                </div>

                <div style="height:180px; width:100%; position:relative;">
                    <canvas ref="trendCanvas"></canvas>
                    <div v-if="!activeRecords.length" class="placeholder" style="position:absolute; inset:0; display:flex; align-items:center; justify-content:center; background:var(--bg)">无数据</div>
                </div>
            </div>
        </div>

        <!-- 占比概况 (图3) -->
        <div style="padding:0 20px; margin-bottom:20px;">
            <div class="card" style="margin:0; box-shadow:0 4px 12px rgba(0,0,0,0.03);">
                <div style="font-size:16px; font-weight:bold; margin-bottom:16px;">{{ currentTypeName }}占比概况</div>
                
                <div style="position:relative; display:flex; justify-content:center; align-items:center; margin-bottom:20px;">
                    <div style="height:200px; width:200px;">
                        <canvas ref="pieCanvas"></canvas>
                    </div>
                    <!-- 扇形图中心文字 -->
                    <div style="position:absolute; inset:0; display:flex; flex-direction:column; align-items:center; justify-content:center; pointer-events:none;">
                        <span style="font-size:12px; color:var(--text2);">总{{ currentTypeName }}</span>
                        <span style="font-size:16px; font-weight:bold;" :class="currentType === 'expense' ? 'expense-text' : 'income-text'">¥{{ (currentType === 'expense' ? totalExpense : totalIncome).toFixed(0) }}</span>
                    </div>
                </div>

                <!-- 自定义图例/列表 -->
                <div style="display:flex; flex-direction:column; gap:12px;">
                    <div v-for="(cat, i) in pieDataList" :key="cat.name" style="display:flex; align-items:center; justify-content:space-between;">
                        <div style="display:flex; align-items:center; gap:8px;">
                            <div style="width:12px; height:12px; border-radius:50%;" :style="{background: cat.color}"></div>
                            <span style="font-size:14px; font-weight:bold;">{{ cat.name }}</span>
                            <span style="font-size:12px; color:var(--text2);">{{ cat.pct }}%</span>
                        </div>
                        <span style="font-size:14px; font-family:monospace;">¥{{ cat.amount.toFixed(2) }}</span>
                    </div>
                </div>
            </div>
        </div>

        <!-- 类目排行 (图4 上半部分) -->
        <div style="padding:0 20px; margin-bottom:20px;">
            <div class="card" style="margin:0; box-shadow:0 4px 12px rgba(0,0,0,0.03);">
                <div style="font-size:16px; font-weight:bold; margin-bottom:16px;">{{ currentTypeName }}类目排行</div>
                <div style="display:flex; flex-direction:column; gap:20px;">
                    <div v-for="cat in pieDataList" :key="cat.name" style="display:flex; gap:12px; align-items:center;">
                        <div style="width:40px; height:40px; border-radius:50%; background:var(--bg2); display:flex; align-items:center; justify-content:center; font-size:20px; border:1px solid var(--border);">
                            {{ getCategoryIcon(cat.name) }}
                        </div>
                        <div style="flex:1;">
                            <div style="display:flex; justify-content:space-between; margin-bottom:6px;">
                                <span style="font-weight:bold; font-size:14px;">{{ cat.name }}</span>
                                <span style="font-weight:bold; font-size:14px;">{{ cat.pct }}%</span>
                            </div>
                            <div style="height:6px; background:var(--bg2); border-radius:3px; overflow:hidden; margin-bottom:4px;">
                                <div style="height:100%; border-radius:3px;" :style="{width: cat.pct + '%', background: cat.color}"></div>
                            </div>
                            <div style="display:flex; justify-content:space-between; font-size:12px; color:var(--text2);">
                                <span>{{ timeTitlePrefix }}共{{ currentTypeName }}: ¥{{ cat.amount.toFixed(2) }}</span>
                                <span>共{{ cat.count }}笔</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>

        <!-- 明细排行 (图4 下半部分) -->
        <div style="padding:0 20px; margin-bottom:20px;">
            <div class="card" style="margin:0; box-shadow:0 4px 12px rgba(0,0,0,0.03);">
                <div style="font-size:16px; font-weight:bold; margin-bottom:16px;">单笔{{ currentTypeName }}排行</div>
                <div style="display:flex; flex-direction:column; gap:16px;">
                    <div v-for="r in topRecords" :key="r.id" style="display:flex; justify-content:space-between; align-items:center; padding-bottom:12px; border-bottom:1px solid var(--border);">
                        <div style="display:flex; gap:12px; align-items:center;">
                            <div style="width:40px; height:40px; border-radius:50%; background:var(--bg2); display:flex; align-items:center; justify-content:center; font-size:20px;">
                                {{ getCategoryIcon(r.category) }}
                            </div>
                            <div style="display:flex; flex-direction:column;">
                                <span style="font-weight:bold; font-size:14px;">{{ r.category }} <span v-if="r.note" style="color:var(--text2); font-size:12px;"> - {{ r.note }}</span></span>
                                <span style="color:var(--text2); font-size:12px;">{{ r.record_time.slice(5,10).replace('-','.') }} · {{ r.account || '现金' }}</span>
                            </div>
                        </div>
                        <span style="font-weight:bold; font-family:monospace;" :class="currentType === 'expense' ? 'expense-text' : 'income-text'">
                            {{ currentType === 'expense' ? '-' : '+' }}¥{{ Math.abs(r.amount).toFixed(2) }}
                        </span>
                    </div>
                    <div v-if="!topRecords.length" class="placeholder">暂无流水记录</div>
                </div>
            </div>
        </div>

        <!-- 时间维度筛选弹窗 (全屏遮罩底部弹出) -->
        <div v-if="showTimePicker" class="modal-overlay" @click="showTimePicker = false">
            <div class="modal-sheet" style="padding-bottom: 20px;" @click.stop>
                <div style="display:flex; justify-content:space-between; align-items:center; padding:16px 20px; border-bottom:1px solid var(--border);">
                    <span style="font-weight:bold; font-size:18px;">选择统计时间</span>
                    <button style="border:none;background:transparent;font-size:24px;color:var(--text2);cursor:pointer;" @click="showTimePicker = false">✕</button>
                </div>
                
                <!-- Tab: 按月 / 按年 -->
                <div style="display:flex; padding:0 20px; border-bottom:1px solid var(--border);">
                    <div :class="['time-picker-tab', timeMode === 'month' ? 'active' : '']" @click="timeMode = 'month'">按月</div>
                    <div :class="['time-picker-tab', timeMode === 'year' ? 'active' : '']" @click="timeMode = 'year'">按年</div>
                </div>

                <!-- 按月选择器视图 -->
                <div v-if="timeMode === 'month'" style="padding:24px 20px;">
                    <div style="display:flex; justify-content:center; align-items:center; margin-bottom:24px; font-weight:bold; font-size:18px;">
                        <button style="border:none;background:transparent;font-size:24px;color:var(--tint);cursor:pointer;" @click="pickerYear--">◁</button>
                        <span style="margin:0 30px;">{{ pickerYear }}年</span>
                        <button style="border:none;background:transparent;font-size:24px;color:var(--tint);cursor:pointer;" @click="pickerYear++">▷</button>
                    </div>
                    <div style="display:grid; grid-template-columns:repeat(3, 1fr); gap:16px;">
                        <button v-for="m in 12" :key="m" 
                                class="time-picker-month-btn" 
                                :class="{'active': pickerYear === targetYear && m === targetMonth}"
                                @click="applyTimeFilter('month', pickerYear, m)">
                            {{ m }}月
                        </button>
                    </div>
                </div>

                <!-- 按年选择器视图 -->
                <div v-if="timeMode === 'year'" style="padding:24px 20px;">
                    <div style="display:flex; justify-content:center; align-items:center; margin-bottom:24px; font-weight:bold; font-size:16px;">
                        <button style="border:none;background:transparent;font-size:24px;color:var(--tint);cursor:pointer;" @click="pickerYear -= 6">◁</button>
                        <span style="margin:0 20px;">{{ pickerYear-5 }}年 - {{ pickerYear }}年</span>
                        <button style="border:none;background:transparent;font-size:24px;color:var(--tint);cursor:pointer;" @click="pickerYear += 6">▷</button>
                    </div>
                    <div style="display:grid; grid-template-columns:repeat(3, 1fr); gap:16px;">
                        <button v-for="y in [pickerYear-5, pickerYear-4, pickerYear-3, pickerYear-2, pickerYear-1, pickerYear]" :key="y" 
                                class="time-picker-month-btn" 
                                :class="{'active': y === targetYear}"
                                @click="applyTimeFilter('year', y, null)">
                            {{ y }}年
                        </button>
                    </div>
                </div>
            </div>
        </div>
    </div>
    `,
    setup() {
        const records = ref([]);
        const allCategories = ref([]);

        // 统一控制时间维度状态
        const now = new Date();
        const activeTimeMode = ref('month'); // 'month' 或 'year'
        const targetYear = ref(now.getFullYear());
        const targetMonth = ref(now.getMonth() + 1);

        // 弹窗里的临时状态
        const showTimePicker = ref(false);
        const timeMode = ref('month');
        const pickerYear = ref(now.getFullYear());

        const currentType = ref('expense'); // 'expense' 或 'income'
        const currentTypeName = computed(() => currentType.value === 'expense' ? '支出' : '收入');

        const timeLabel = computed(() => activeTimeMode.value === 'month' ? `${targetYear.value}年${String(targetMonth.value).padStart(2, '0')}月` : `${targetYear.value}年`);
        const timeTitlePrefix = computed(() => activeTimeMode.value === 'month' ? '本月' : '本年');

        const trendCanvas = ref(null);
        const pieCanvas = ref(null);
        let trendChart = null;
        let pieChart = null;

        const totalIncome = computed(() => records.value.filter(r => Number(r.amount) > 0).reduce((s, r) => s + Number(r.amount), 0));
        const totalExpense = computed(() => Math.abs(records.value.filter(r => Number(r.amount) < 0).reduce((s, r) => s + Number(r.amount), 0)));
        const balance = computed(() => totalIncome.value - totalExpense.value);

        const max = computed(() => Math.max(totalIncome.value, totalExpense.value) || 1);
        const incomeBarW = computed(() => (totalIncome.value / max.value * 100) + '%');
        const expenseBarW = computed(() => (totalExpense.value / max.value * 100) + '%');

        // 当前维度的有效记录
        const activeRecords = computed(() => {
            if (currentType.value === 'expense') {
                return records.value.filter(r => Number(r.amount) < 0);
            } else {
                return records.value.filter(r => Number(r.amount) > 0);
            }
        });

        const activeTotal = computed(() => currentType.value === 'expense' ? totalExpense.value : totalIncome.value);

        // 平均每日（当前选中的收支类型）
        const avgDaily = computed(() => {
            if (activeRecords.value.length === 0) return 0;
            let days = 1;
            if (activeTimeMode.value === 'month') {
                days = new Date(targetYear.value, targetMonth.value, 0).getDate();
            } else {
                days = targetYear.value % 4 === 0 ? 366 : 365; // 粗略计算
            }
            return activeTotal.value / days;
        });

        // 提取类别颜色和构建列表数据
        const pieColors = ['#ff8787', '#fcc419', '#8ce99a', '#74c0fc', '#b197fc', '#ffa8a8', '#ffe066', '#c0eb75', '#a5d8ff', '#d0bfff'];
        const pieDataList = computed(() => {
            const map = {};
            const countMap = {};
            activeRecords.value.forEach(r => {
                const amt = Math.abs(Number(r.amount));
                map[r.category] = (map[r.category] || 0) + amt;
                countMap[r.category] = (countMap[r.category] || 0) + 1;
            });
            const total = activeTotal.value || 1;
            const arr = Object.entries(map).sort((a, b) => b[1] - a[1]);
            return arr.map((x, i) => ({
                name: x[0],
                amount: x[1],
                count: countMap[x[0]],
                pct: Math.round(x[1] / total * 100),
                color: pieColors[i % pieColors.length]
            }));
        });

        // 取出 top 10 作为明细排行
        const topRecords = computed(() => {
            return [...activeRecords.value].sort((a, b) => Math.abs(Number(b.amount)) - Math.abs(Number(a.amount))).slice(0, 10);
        });

        function applyTimeFilter(mode, y, m) {
            activeTimeMode.value = mode;
            targetYear.value = y;
            if (m !== null) targetMonth.value = m;
            showTimePicker.value = false;
            reload();
        }

        async function reload() {
            try {
                // 如果是按年，传一个忽略月份的参数，需要在 api 支持，这里简化处理只发年份然后查所有月。或按后端实际能力。
                // 暂时利用原来的 fetchExpenses，只取特定月。这里给后端传 null month 意指全年
                if (activeTimeMode.value === 'year') {
                    // API若不支持按年查询，可以连续12次请求(演示不妥，假设 api.js 里 month 传空/0则查全年)
                    // 在此假设 fetchExpenses 传入 month: 0 代表查全年的账单记录
                    records.value = await fetchExpenses({ year: targetYear.value, month: 0 });
                } else {
                    records.value = await fetchExpenses({ year: targetYear.value, month: targetMonth.value });
                }
                setTimeout(renderCharts, 50); // 确保DOM更新后绘图
            } catch (e) { console.error(e); }
        }

        onMounted(async () => {
            try {
                allCategories.value = await fetchCategories();
            } catch (e) { }
            reload();
        });

        // 监听收支类型变化重绘图表
        watch(currentType, () => {
            setTimeout(renderCharts, 50);
        });

        function getCategoryIcon(catName) {
            const c = allCategories.value.find(x => x.name === catName);
            return c ? c.icon : '📌';
        }

        function renderCharts() {
            if (!window.Chart || !trendCanvas.value || !pieCanvas.value) return;

            // 注册 datalabels
            if (window.ChartDataLabels) {
                window.Chart.register(window.ChartDataLabels);
            }

            if (trendChart) trendChart.destroy();
            if (pieChart) pieChart.destroy();

            const items = activeRecords.value;

            // 趋势数据构建 - 如果是按年则显示12个月，如果是按月则显示每一天
            const labels = [];
            let dailyData = [];

            if (activeTimeMode.value === 'month') {
                const daysInMonth = new Date(targetYear.value, targetMonth.value, 0).getDate();
                dailyData = new Array(daysInMonth).fill(0);
                for (let i = 1; i <= daysInMonth; i++) labels.push(i + '日');
                items.forEach(r => {
                    const d = parseInt(r.record_time.slice(8, 10), 10);
                    if (d >= 1 && d <= daysInMonth) {
                        dailyData[d - 1] += Math.abs(Number(r.amount));
                    }
                });
            } else {
                dailyData = new Array(12).fill(0);
                for (let i = 1; i <= 12; i++) labels.push(i + '月');
                items.forEach(r => {
                    const m = parseInt(r.record_time.slice(5, 7), 10);
                    if (m >= 1 && m <= 12) {
                        dailyData[m - 1] += Math.abs(Number(r.amount));
                    }
                });
            }

            const isExp = currentType.value === 'expense';
            const themeColor = isExp ? '#ff6b6b' : '#339af0'; // 支出为红色，收入为蓝色
            const themeBg = isExp ? 'rgba(255,107,107,0.1)' : 'rgba(51,154,240,0.1)';

            trendChart = new window.Chart(trendCanvas.value, {
                type: 'line',
                data: {
                    labels,
                    datasets: [{
                        label: '金额(¥)',
                        data: dailyData,
                        borderColor: themeColor,
                        backgroundColor: themeBg,
                        borderWidth: 2,
                        fill: true,
                        tension: 0.3,
                        pointRadius: items.length > 0 ? 3 : 0,
                        pointBackgroundColor: '#fff',
                        pointBorderColor: themeColor,
                        pointHoverRadius: 6
                    }]
                },
                options: {
                    responsive: true, maintainAspectRatio: false,
                    plugins: { legend: { display: false } }, // 隐藏图例
                    scales: {
                        x: { grid: { display: false } },
                        y: { beginAtZero: true, border: { display: false } }
                    }
                }
            });

            // 绘制 Doughnut 图
            const pieLabels = pieDataList.value.map(x => x.name);
            const pieData = pieDataList.value.map(x => x.amount);
            const pieBgColors = pieDataList.value.map(x => x.color);

            pieChart = new window.Chart(pieCanvas.value, {
                type: 'doughnut',
                data: {
                    labels: pieLabels,
                    datasets: [{
                        data: pieData,
                        backgroundColor: pieBgColors.length ? pieBgColors : ['#e9ecef'],
                        borderWidth: 0,
                        hoverOffset: 4
                    }]
                },
                options: {
                    responsive: true, maintainAspectRatio: false,
                    cutout: '70%',
                    plugins: {
                        legend: { display: false }, // 完全隐藏默认图例
                        tooltip: { enabled: true },
                        datalabels: {
                            color: '#fff',
                            formatter: (value, ctx) => {
                                const total = ctx.chart.data.datasets[0].data.reduce((a, b) => a + b, 0);
                                if (total === 0) return '';
                                const pct = Math.round(value / total * 100);
                                return pct > 5 ? pct + '%' : ''; // 隐藏小份额标签
                            },
                            font: { weight: 'bold', size: 12 }
                        }
                    }
                }
            });
        }

        return {
            activeTimeMode, targetYear, targetMonth, timeLabel, timeTitlePrefix,
            showTimePicker, timeMode, pickerYear, applyTimeFilter,
            currentType, currentTypeName,
            totalIncome, totalExpense, balance, activeRecords, avgDaily,
            trendCanvas, pieCanvas, incomeBarW, expenseBarW,
            pieDataList, topRecords, getCategoryIcon
        };
    }
}
