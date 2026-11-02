(function () {
    const GOOGLE_CLIENT_ID = 'YOUR_GOOGLE_CLIENT_ID';
    const ADMIN_CONTROLS = '#accred-auth-controls, #embed-auth-controls';
    const ADMIN_REMOVERS = '.auth-remove-btn, .embed-remove';
    let isAuthenticated = false;
    let currentUser = null;
    let gisReady = false;

    window.handleCredentialResponse = function (response) {
        fetch('/api/auth/google', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ credential: response.credential })
        })
            .then(res => {
                if (res.status === 403) { showAuthToast('Access Denied: You must use a company email address.', 'error'); throw new Error('Domain not allowed'); }
                if (!res.ok) throw new Error('Auth failed');
                return res.json();
            })
            .then(data => {
                if (data.success) { isAuthenticated = true; currentUser = data.user; updateAuthUI(); showAuthToast('Welcome, ' + data.user.name + '!', 'success'); }
            })
            .catch(err => { if (err.message !== 'Domain not allowed') showAuthToast('Sign-in failed. Please try again.', 'error'); });
    };

    window.triggerGoogleLogin = function () {
        if (!gisReady) { showAuthToast('Connecting to Google… please wait.', 'info'); setTimeout(window.triggerGoogleLogin, 800); return; }
        const btn = document.querySelector('#g-signin-hidden [role="button"]');
        if (btn) btn.click(); else google.accounts.id.prompt();
    };

    window.toggleUserDropdown = function () {
        const dd = document.getElementById('user-dropdown');
        dd.style.display = dd.style.display === 'none' ? 'block' : 'none';
    };

    document.addEventListener('click', function (e) {
        const menu = document.getElementById('nav-user-menu');
        const dd = document.getElementById('user-dropdown');
        if (menu && dd && !menu.contains(e.target)) dd.style.display = 'none';
    });

    window.handleLogout = function () {
        fetch('/api/auth/logout', { method: 'POST' }).then(() => {
            isAuthenticated = false; currentUser = null; updateAuthUI(); showAuthToast('Signed out successfully.', 'success');
            if (typeof google !== 'undefined' && google.accounts) google.accounts.id.disableAutoSelect();
        });
    };

    function updateAuthUI() {
        const loginBtn = document.getElementById('nav-login-btn');
        const userMenu = document.getElementById('nav-user-menu');
        const mobileLoginBtn = document.getElementById('mobile-login-btn');
        const mobileUserInfo = document.getElementById('mobile-user-info');
        const signedIn = isAuthenticated && currentUser;

        if (signedIn) {
            if (loginBtn) loginBtn.style.display = 'none';
            if (userMenu) { userMenu.style.display = 'block'; document.getElementById('nav-user-avatar').src = currentUser.picture || ''; document.getElementById('nav-user-name').textContent = currentUser.name.split(' ')[0]; document.getElementById('dropdown-email').textContent = currentUser.email; }
            if (mobileLoginBtn) mobileLoginBtn.style.display = 'none';
            if (mobileUserInfo) { mobileUserInfo.style.display = 'flex'; document.getElementById('mobile-user-avatar').src = currentUser.picture || ''; document.getElementById('mobile-user-name').textContent = currentUser.name; }
        } else {
            if (loginBtn) loginBtn.style.display = 'flex';
            if (userMenu) userMenu.style.display = 'none';
            if (mobileLoginBtn) mobileLoginBtn.style.display = 'flex';
            if (mobileUserInfo) mobileUserInfo.style.display = 'none';
        }

        document.querySelectorAll(ADMIN_CONTROLS).forEach(el => el.style.display = signedIn ? 'block' : 'none');
        document.querySelectorAll(ADMIN_REMOVERS).forEach(btn => btn.style.display = signedIn ? 'flex' : 'none');
    }

    function showAuthToast(message, type) {
        const existing = document.getElementById('auth-toast');
        if (existing) existing.remove();
        const toast = document.createElement('div');
        toast.id = 'auth-toast';
        toast.style.cssText = 'position:fixed;bottom:24px;right:24px;z-index:9999;padding:14px 24px;border-radius:12px;font-family:"Plus Jakarta Sans",sans-serif;font-size:14px;font-weight:600;color:#fff;box-shadow:0 8px 32px rgba(0,0,0,.15);transform:translateY(20px);opacity:0;transition:all .3s cubic-bezier(.34,1.56,.64,1);max-width:380px;';
        toast.style.background = type === 'error' ? '#ea4335' : '#39B54A';
        toast.innerHTML = '<i class="fa-solid ' + (type === 'error' ? 'fa-circle-exclamation' : 'fa-circle-check') + ' mr-2"></i>' + message;
        document.body.appendChild(toast);
        requestAnimationFrame(() => { toast.style.transform = 'translateY(0)'; toast.style.opacity = '1'; });
        setTimeout(() => { toast.style.transform = 'translateY(20px)'; toast.style.opacity = '0'; setTimeout(() => toast.remove(), 300); }, 4000);
    }

    function initGIS() {
        if (typeof google === 'undefined' || !google.accounts) { setTimeout(initGIS, 200); return; }
        google.accounts.id.initialize({ client_id: GOOGLE_CLIENT_ID, callback: handleCredentialResponse, auto_select: false, ux_mode: 'popup' });
        google.accounts.id.renderButton(document.getElementById('g-signin-hidden'), { type: 'standard', size: 'large', theme: 'outline' });
        gisReady = true;
    }

    function checkSession() {
        fetch('/api/auth/me').then(res => { if (res.ok) return res.json(); throw new Error('Not authenticated'); })
            .then(data => { if (data.authenticated) { isAuthenticated = true; currentUser = data.user; updateAuthUI(); } })
            .catch(() => { updateAuthUI(); });
    }

    window.reattachAuthRemovers = function () {
        if (isAuthenticated) {
            document.querySelectorAll(ADMIN_REMOVERS).forEach(btn => btn.style.display = 'flex');
        }
    };

    if (document.readyState === 'loading') {
        window.addEventListener('DOMContentLoaded', () => { initGIS(); checkSession(); });
    } else {
        initGIS(); checkSession();
    }
})();
