import { SUPABASE_URL, SUPABASE_ANON_KEY } from '../config.js';

let _db = null;
function db() {
    if (!_db) {
        if (!SUPABASE_URL) throw new Error('请先在 config.js 中填写 Supabase 配置');
        _db = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
    }
    return _db;
}

// 模糊搜索物品位置
export async function searchItems(keyword) {
    const { data, error } = await db()
        .from('inventory')
        .select('*')
        .ilike('item_name', `%${keyword}%`)
        .order('created_at', { ascending: false });
    if (error) throw error;
    return data;
}

// 获取所有物品位置列表
export async function fetchItems() {
    const { data, error } = await db()
        .from('inventory').select('*')
        .order('created_at', { ascending: false });
    if (error) throw error;
    return data;
}

// 新增一条收纳记录
export async function insertItem(record) {
    const { data, error } = await db()
        .from('inventory').insert([record]).select().single();
    if (error) throw error;
    return data;
}

// 删除一条收纳记录
export async function deleteItem(id) {
    const { error } = await db().from('inventory').delete().eq('id', id);
    if (error) throw error;
}
