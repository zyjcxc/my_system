import { SUPABASE_URL, SUPABASE_ANON_KEY } from '../config.js';

let _db = null;
function db() {
    if (!_db) {
        if (!SUPABASE_URL) throw new Error('请先在 config.js 中填写 Supabase 配置');
        _db = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
    }
    return _db;
}

// ---- 分类 ----
export async function fetchCategories(type = null) {
    let q = db().from('categories').select('*').order('name');
    if (type) q = q.eq('type', type);
    const { data, error } = await q;
    if (error) throw error;
    return data;
}

export async function insertCategory(record) {
    const { data, error } = await db().from('categories').insert([record]).select().single();
    if (error) throw error;
    return data;
}

export async function deleteCategory(id) {
    const { error } = await db().from('categories').delete().eq('id', id);
    if (error) throw error;
}

// ---- 账本（默认账本置顶）----
export async function fetchLedgers() {
    const { data, error } = await db().from('ledgers').select('*');
    if (error) throw error;
    // 默认账本排在首位，其余按名称排序
    return (data || []).sort((a, b) => {
        if (a.name === '默认账本') return -1;
        if (b.name === '默认账本') return 1;
        return a.name.localeCompare(b.name, 'zh');
    });
}

// ---- 记账记录 ----
export async function fetchExpenses({ ledger = null, year = null, month = null, keyword = null } = {}) {
    let q = db().from('expenses').select('*').order('record_time', { ascending: false });
    if (ledger) q = q.eq('ledger', ledger);
    if (keyword) {
        q = q.or(`category.ilike.%${keyword}%,note.ilike.%${keyword}%`);
    }
    if (year) {
        if (month) {
            const from = new Date(year, month - 1, 1, 0, 0, 0).toISOString();
            const to = new Date(year, month, 1, 0, 0, 0).toISOString();
            q = q.gte('record_time', from).lt('record_time', to);
        } else {
            // month 为空或 0，则查全年
            const from = new Date(year, 0, 1, 0, 0, 0).toISOString();
            const to = new Date(year + 1, 0, 1, 0, 0, 0).toISOString();
            q = q.gte('record_time', from).lt('record_time', to);
        }
    }
    const { data, error } = await q;
    if (error) throw error;
    return data;
}

// 时间格式化：与原 CSV 保持一致 → 2024/8/2 21:30
export function formatRecordTime(isoStr) {
    const d = new Date(isoStr);
    const yy = d.getFullYear();
    const mm = d.getMonth() + 1;
    const dd = d.getDate();
    const hh = String(d.getHours()).padStart(2, '0');
    const min = String(d.getMinutes()).padStart(2, '0');
    return `${yy}/${mm}/${dd} ${hh}:${min}`;
}

export async function insertExpense(record) {
    const { data, error } = await db().from('expenses').insert([record]).select().single();
    if (error) throw error;
    return data;
}

export async function deleteExpense(id) {
    const { error } = await db().from('expenses').delete().eq('id', id);
    if (error) throw error;
}

export async function updateExpense(id, patch) {
    const { data, error } = await db().from('expenses').update(patch).eq('id', id).select().single();
    if (error) throw error;
    return data;
}

// ---- 资产账户 ----
export async function fetchAccounts() {
    const { data, error } = await db().from('accounts').select('*').order('name');
    if (error) throw error;
    return data;
}

export async function insertAccount(record) {
    const { data, error } = await db().from('accounts').insert([record]).select().single();
    if (error) throw error;
    return data;
}

export async function updateAccount(id, patch) {
    const { data, error } = await db().from('accounts').update(patch).eq('id', id).select().single();
    if (error) throw error;
    return data;
}

export async function deleteAccount(id) {
    const { error } = await db().from('accounts').delete().eq('id', id);
    if (error) throw error;
}
