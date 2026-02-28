import { ref } from 'vue';

export default {
    emits: ['loginSuccess'],
    template: `
    <div class="login-wrapper">
        <div class="login-box">
            <div class="login-logo">生活管理</div>
            <p style="color:var(--text2);margin-bottom:30px;font-size:14px;">首次输入即作为注册密码</p>
            
            <div class="login-form">
                <input type="text" v-model="username" placeholder="请输入用户名" class="login-input" />
                <input type="password" v-model="password" placeholder="请输入密码" class="login-input" />
                <button class="btn-primary" @click="handleLogin" :disabled="!username || !password">
                    登录 / 注册
                </button>
            </div>
        </div>
    </div>
    `,
    setup(props, { emit }) {
        const username = ref('');
        const password = ref('');

        function handleLogin() {
            if (!username.value.trim() || !password.value.trim()) return;
            // 简单前端模拟凭证，存入 localStorage
            localStorage.setItem('life_manager_user', username.value.trim());
            localStorage.setItem('life_manager_logged_in', 'true');
            emit('loginSuccess');
        }

        return { username, password, handleLogin };
    }
}
