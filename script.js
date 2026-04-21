document.addEventListener('DOMContentLoaded', () => {
    
    // --- 0. Login Logic ---
    const loginOverlay = document.getElementById('login-overlay');
    const mainContent = document.getElementById('main-content');
    const passwordInput = document.getElementById('password-input');
    const loginBtn = document.getElementById('login-btn');
    const loginError = document.getElementById('login-error');

    function attemptLogin() {
        if (passwordInput.value === 'xiaomasong') {
            loginOverlay.style.opacity = '0';
            setTimeout(() => {
                loginOverlay.style.display = 'none';
                mainContent.style.display = 'flex';
                // Trigger reflow for animations inside
                window.scrollTo(0, 0);
            }, 300);
        } else {
            loginError.classList.remove('hidden');
            passwordInput.focus();
            setTimeout(() => {
                loginError.classList.add('hidden');
            }, 3000);
        }
    }

    loginBtn.addEventListener('click', attemptLogin);
    passwordInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') attemptLogin();
    });


    // --- 2. Max 2 selection logic ---
    const limitedQuestions = ['q5', 'q6', 'q7'];
    
    function applyMaxSelections() {
        limitedQuestions.forEach(qName => {
            const checkboxes = document.querySelectorAll(`input[name="${qName}"]`);
            checkboxes.forEach(cb => {
                const clone = cb.cloneNode(true);
                cb.parentNode.replaceChild(clone, cb);
            });
            
            const newCheckboxes = document.querySelectorAll(`input[name="${qName}"]`);
            newCheckboxes.forEach(cb => {
                cb.addEventListener('change', () => enforceLimit(newCheckboxes));
            });
        });
    }

    function enforceLimit(checkboxes) {
        const MAX_SELECTIONS = 2;
        let checkedCount = 0;
        
        checkboxes.forEach(cb => {
            if (cb.checked) checkedCount++;
        });
        
        checkboxes.forEach(cb => {
            if (!cb.checked) {
                cb.disabled = checkedCount >= MAX_SELECTIONS;
            }
        });
    }
    
    // Initialize max selection limits for all sections at the start
    applyMaxSelections();

    // --- 3. Validation ---
    const form = document.getElementById('survey-form');
    const modal = document.getElementById('success-modal');
    const submitBtn = document.getElementById('submit-btn');

    form.addEventListener('submit', (e) => {
        e.preventDefault();
        
        let isValid = true;
        
        const validateCheckboxGroup = (name, required = true) => {
            const checkboxes = Array.from(document.querySelectorAll(`input[name="${name}"]`));
            if(checkboxes.length === 0) return true; 
            
            const isChecked = checkboxes.some(cb => cb.checked);
            
            if (required && !isChecked) {
                const container = checkboxes[0].closest('.question');
                if(!container.querySelector('.error-message')) {
                    const err = document.createElement('div');
                    err.className = 'error-message';
                    err.textContent = '此题为必答题，请至少选择一项';
                    container.querySelector('.options').appendChild(err);
                }
                return false;
            } else {
                const container = checkboxes[0].closest('.question');
                const err = container.querySelector('.error-message');
                if(err) err.remove();
                return true;
            }
        };

        document.querySelectorAll('.error-message').forEach(el => el.remove());

        // Validate Q3 (Global multi-select)
        if(!validateCheckboxGroup('q3')) isValid = false;

        // Note: Q5, Q6, Q7 are now optional since department selection was removed.
        // Users can pick whichever section is relevant to them.

        if(!isValid) {
            const firstError = document.querySelector('.error-message');
            if(firstError) {
                firstError.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
            return; 
        }

        // 获取用户填写的表单数据
        const formData = new FormData(form);
        const submitData = Object.fromEntries(formData.entries());
        // For multi-selects, get all checked values
        const multiSelectNames = ['q3', 'q5', 'q6', 'q7'];
        multiSelectNames.forEach(name => {
            const allChecked = formData.getAll(name);
            if (allChecked.length > 0) {
                submitData[name] = allChecked.join(', ');
            }
        });

        // 按钮进入加载状态
        const originalBtnText = submitBtn.innerHTML;
        submitBtn.innerHTML = '<span>正在提交...</span>';
        submitBtn.disabled = true;

        // 提交到 Formspree
        fetch('https://formspree.io/f/xgopejpj', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/json'
            },
            body: JSON.stringify(submitData)
        })
        .then(response => {
            if (response.ok) {
                // 展示成功弹窗
                modal.classList.add('active');
            } else {
                alert("提交失败，请稍后再试！");
            }
        })
        .catch((error) => {
            console.error('Error:', error);
            alert("提交出错，请检查网络连接！");
        })
        .finally(() => {
            // 恢复按钮状态
            submitBtn.innerHTML = originalBtnText;
            submitBtn.disabled = false;
        });
    });
});
