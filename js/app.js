import { createApp, ref, onMounted } from 'vue';
import Login from './components/Login.js';
import Home from './components/Home.js';
import ExpenseApp from './components/ExpenseApp.js';
import InventoryManager from './components/InventoryManager.js';

createApp({
    components: {
        'login-page': Login,
        'home-page': Home,
        'expense-app': ExpenseApp,
        'inventory-page': InventoryManager
    },
    setup() {
        // currentApp 可选值：'login', 'home', 'expense', 'inventory'
        const currentApp = ref('login');

        onMounted(() => {
            const user = localStorage.getItem('life_manager_user');
            const loggedIn = localStorage.getItem('life_manager_logged_in');
            if (loggedIn === 'true' && user) {
                currentApp.value = 'home';
            } else {
                currentApp.value = 'login';
            }
        });

        function handleLoginSuccess() {
            currentApp.value = 'home';
        }

        function handleLogout() {
            currentApp.value = 'login';
        }

        function openApp(appName) {
            currentApp.value = appName;
        }

        function backToHome() {
            currentApp.value = 'home';
        }

        return { currentApp, handleLoginSuccess, handleLogout, openApp, backToHome };
    }
}).mount('#app');
