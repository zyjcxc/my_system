import { ref, computed, onMounted } from 'vue';
import { fetchCategories, insertCategory, deleteCategory } from '../../api/expense.js';

// 可选 emoji 图标供用户选择
const EMOJI_LIST = [
    '🍜', '🍔', '🍕', '🥤', '🛒', '🛍️', '🚌', '✈️', '🏠', '💊', '👕',
    '🎮', '📱', '💻', '📷', '🎵', '🎬', '🏓', '🏋️', '💰', '💳', '🧾',
    '🎁', '📚', '🐾', '🌸', '⭐', '🔧', '💡', '🍎', '🌱', '🧹', '🎯',
];

export default {
    emits: ['close'],
    props: { type: { type: String, default: 'expense' } },
    template: `
    <div class="cat-manager-overlay" @click.self="$emit('close')">
        <div class="cat-manager-sheet">
            <div class="cat-manager-header">
                <span>管理{{ type === 'income' ? '收入' : '支出' }}分类</span>
                <button class="back-btn" @click="$emit('close')">✕</button>
            </div>

            <!-- 分类列表 -->
            <div class="cat-mgr-list">
                <div v-for="cat in cats" :key="cat.id" class="cat-mgr-row">
                    <span class="cat-mgr-icon">{{ cat.icon }}</span>
                    <span class="cat-mgr-name">{{ cat.name }}</span>
                    <button class="acct-action-btn" @click="remove(cat)" style="color:var(--red)">🗑</button>
                </div>
                <div v-if="!cats.length" class="placeholder" style="padding:16px">暂无分类</div>
            </div>

            <!-- 添加新分类 -->
            <div class="cat-mgr-add-area">
                <div class="cat-mgr-add-title">添加新分类</div>
                <!-- emoji 选择 -->
                <div class="cat-mgr-emoji-grid">
                    <div v-for="e in EMOJI_LIST" :key="e"
                         :class="['cat-mgr-emoji', newIcon === e && 'selected']"
                         @click="newIcon = e">{{ e }}</div>
                </div>
                <div class="cat-mgr-input-row">
                    <span class="cat-mgr-preview">{{ newIcon }}</span>
                    <input class="acct-form-input" v-model="newName" placeholder="分类名称" maxlength="10" />
                    <button class="ar-key ar-key-primary" style="padding:8px 16px;border-radius:10px"
                            @click="add" :disabled="saving">{{ saving ? '…' : '添加' }}</button>
                </div>
            </div>
        </div>
    </div>
    `,
    setup(props, { emit }) {
        const cats = ref([]);
        const newName = ref('');
        const newIcon = ref('🏷️');
        const saving = ref(false);

        async function load() {
            try { cats.value = (await fetchCategories()).filter(c => c.type === props.type); }
            catch (e) { console.error(e); }
        }

        async function add() {
            if (!newName.value.trim()) { alert('请输入分类名称'); return; }
            saving.value = true;
            try {
                const saved = await insertCategory({ name: newName.value.trim(), icon: newIcon.value, type: props.type });
                cats.value.push(saved);
                newName.value = '';
                newIcon.value = '🏷️';
            } catch (e) { alert('添加失败: ' + e.message); }
            saving.value = false;
        }

        async function remove(cat) {
            if (!confirm(`确认删除分类「${cat.name}」？`)) return;
            try {
                await deleteCategory(cat.id);
                cats.value = cats.value.filter(c => c.id !== cat.id);
            } catch (e) { alert('删除失败: ' + e.message); }
        }

        onMounted(load);
        return { cats, newName, newIcon, saving, EMOJI_LIST, add, remove };
    }
}
