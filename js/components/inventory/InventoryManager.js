import { ref, computed, watch, onMounted } from 'vue';
import { fetchItems, searchItems, insertItem, deleteItem } from '../../api/inventory.js';

export default {
    template: `
    <div>
        <div class="page-header">
            <span class="page-title">收纳</span>
        </div>

        <!-- 全局模糊搜索框 -->
        <div style="padding: 0 16px 12px;">
            <input class="inv-search" v-model="keyword" placeholder="🔍 搜索物品（护照、耳机...）" />
        </div>

        <!-- 新增入口 -->
        <div class="card" v-if="!showAdd">
            <button class="btn btn-primary btn-block" @click="showAdd = true">+ 记录一个物品位置</button>
        </div>

        <!-- 新增表单 -->
        <div class="card" v-if="showAdd">
            <div class="card-title">记录物品</div>
            <input class="form-input" v-model="form.item_name" placeholder="物品名称（如：护照）" />
            <input class="form-input" v-model="form.location"  placeholder="存放位置（如：主卧床头柜左抽屉）" />
            <input class="form-input" v-model="form.note"      placeholder="额外说明（可选）" />
            <div style="display:flex; gap:8px; margin-top:8px;">
                <button class="btn btn-primary" style="flex:1" @click="save">保存</button>
                <button class="btn" style="flex:1; background:var(--bg); border:1px solid var(--border);" @click="showAdd=false">取消</button>
            </div>
        </div>

        <!-- 搜索结果 / 全部列表 -->
        <div class="card" style="padding: 0;" v-if="list.length">
            <div v-for="(item, i) in list" :key="item.id">
                <div class="inv-row">
                    <div class="inv-info">
                        <div class="inv-name">{{ item.item_name }}</div>
                        <div class="inv-loc">📍 {{ item.location }}</div>
                        <div class="inv-note" v-if="item.note">{{ item.note }}</div>
                    </div>
                    <button class="inv-del" @click="remove(item.id)">🗑</button>
                </div>
                <div v-if="i < list.length-1" class="divider"></div>
            </div>
        </div>
        <div v-else-if="!loading" class="placeholder">
            {{ keyword ? '未找到相关物品' : '还没有收纳记录' }}
        </div>
    </div>
    `,
    setup() {
        const keyword = ref('');
        const allItems = ref([]);
        const loading = ref(false);
        const showAdd = ref(false);
        const form = ref({ item_name: '', location: '', note: '' });

        const list = computed(() => {
            if (!keyword.value.trim()) return allItems.value;
            const k = keyword.value.toLowerCase();
            return allItems.value.filter(i => i.item_name.toLowerCase().includes(k) || i.location.toLowerCase().includes(k));
        });

        async function load() {
            loading.value = true;
            try { allItems.value = await fetchItems(); } catch (e) { }
            loading.value = false;
        }

        async function save() {
            if (!form.value.item_name || !form.value.location) return;
            try {
                const newItem = await insertItem({ ...form.value });
                allItems.value.unshift(newItem);
                form.value = { item_name: '', location: '', note: '' };
                showAdd.value = false;
            } catch (e) { alert('保存失败: ' + e.message); }
        }

        async function remove(id) {
            if (!confirm('确认删除？')) return;
            await deleteItem(id);
            allItems.value = allItems.value.filter(i => i.id !== id);
        }

        onMounted(load);
        return { keyword, list, loading, showAdd, form, save, remove };
    }
}
