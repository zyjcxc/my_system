import { SUPABASE_URL, SUPABASE_ANON_KEY } from './config.js';

// 初始化 Supabase
// (由于是以 Script 标签自执行引入，Supabase 对象挂载在全局 window 上)
let supabase = null;
if (SUPABASE_URL && window.supabase) {
    supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
}

// ============== 记账关联 API ==============
export const ExpenseAPI = {
    // 获取当月账单
    async fetchRecent() {
        if (!supabase) return [];
        // TODO: 从 expenses 中拉取
        return [];
    },
    // 添加一笔账记录
    async insertExpense(record) {
        if (!supabase) throw new Error('未配置 Supabase');
        // TODO: 插入数据
    }
};

// ============== 收纳关联 API ==============
export const InventoryAPI = {
    // 模糊搜索关键字物品
    async searchItems(keyword) {
        if (!supabase) return [];
        // TODO: ilike 字符串匹配
        return [];
    },
    // 添加保存收纳位置
    async insertItem(record) {
        // TODO: 插入数据
    }
};
