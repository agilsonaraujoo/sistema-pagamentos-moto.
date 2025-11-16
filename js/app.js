// Main Application Logic for Shi 175 Motorcycle Payment System

// Constants
const TOTAL_INSTALLMENTS = 36;
const INSTALLMENT_VALUE = 500;
const TOTAL_AMOUNT = TOTAL_INSTALLMENTS * INSTALLMENT_VALUE; // R$ 18,000
const DUE_DAY = 5; // Every month on day 5
const STORAGE_KEY = 'shi175-motorcycle-payments';
const USERS_KEY = 'shi175-users';
const LOGS_KEY = 'shi175-access-logs';
const DEFAULT_PASSWORD = '12345678'; // Default password for "Agilson" (8 chars min)
const MIN_PASSWORD_LENGTH = 8;

// Global state
let installments = [];
let currentInstallmentId = null;
let currentUser = null;
let isRegistering = false;

// DOM Elements
let installmentsGrid;
let totalPaidElement;
let totalRemainingElement;
let installmentsPaidElement;
let progressBar;
let progressPercentage;
let progressText;
let currentDateElement;
let authModal;
let nameStep;
let passwordStep;
let passwordForm;
let passwordInput;
let newPasswordInput;
let confirmPasswordInput;
let passwordInputContainer;
let registrationFields;
let cancelAuthBtn;
let backToNameBtn;
let currentUserNameSpan;
let passwordTitle;
let passwordSubtitle;
let logsModal;
let logsContent;
let closeLogsModalBtn;
let addPaymentModal;
let addPaymentForm;
let paymentAmountInput;
let paymentNoteInput;
let cancelAddPaymentBtn;
let remainingAmountText;
let addPaymentInfo;

/**
 * Initialize the application
 */
function initializeApp() {
    // Cache DOM elements
    installmentsGrid = document.getElementById('installmentsGrid');
    totalPaidElement = document.getElementById('totalPaid');
    totalRemainingElement = document.getElementById('totalRemaining');
    installmentsPaidElement = document.getElementById('installmentsPaid');
    progressBar = document.getElementById('progressBar');
    progressPercentage = document.getElementById('progressPercentage');
    progressText = document.getElementById('progressText');
    currentDateElement = document.getElementById('currentDate');
    authModal = document.getElementById('authModal');
    nameStep = document.getElementById('nameStep');
    passwordStep = document.getElementById('passwordStep');
    passwordForm = document.getElementById('passwordForm');
    passwordInput = document.getElementById('password');
    newPasswordInput = document.getElementById('newPassword');
    confirmPasswordInput = document.getElementById('confirmPassword');
    passwordInputContainer = document.getElementById('passwordInputContainer');
    registrationFields = document.getElementById('registrationFields');
    cancelAuthBtn = document.getElementById('cancelAuth');
    backToNameBtn = document.getElementById('backToName');
    currentUserNameSpan = document.getElementById('currentUserName');
    passwordTitle = document.getElementById('passwordTitle');
    passwordSubtitle = document.getElementById('passwordSubtitle');
    logsModal = document.getElementById('logsModal');
    logsContent = document.getElementById('logsContent');
    closeLogsModalBtn = document.getElementById('closeLogsModal');
    addPaymentModal = document.getElementById('addPaymentModal');
    addPaymentForm = document.getElementById('addPaymentForm');
    paymentAmountInput = document.getElementById('paymentAmount');
    paymentNoteInput = document.getElementById('paymentNote');
    cancelAddPaymentBtn = document.getElementById('cancelAddPayment');
    remainingAmountText = document.getElementById('remainingAmount');
    addPaymentInfo = document.getElementById('addPaymentInfo');

    // Set current date
    if (currentDateElement) {
        currentDateElement.textContent = getCurrentDateFormatted();
    }

    // Initialize users if not set
    initializeUsers();

    // Load data from storage
    loadInstallmentsFromStorage();

    // Setup event listeners
    setupEventListeners();

    // Render initial state
    renderInstallments();
    updateSummary();
}

/**
 * Initialize users with default password for "Agilson"
 */
function initializeUsers() {
    const users = loadFromStorage(USERS_KEY);
    if (!users) {
        const defaultUsers = {
            'Agilson': { password: DEFAULT_PASSWORD, registered: true },
            'Matheus': { password: null, registered: false }
        };
        saveToStorage(USERS_KEY, defaultUsers);
    }
}

/**
 * Validate password strength
 * @param {string} password - Password to validate
 * @returns {object} Validation result with isValid and message
 */
function validatePassword(password) {
    if (!password) {
        return { isValid: false, message: 'A senha não pode estar vazia' };
    }
    
    if (password.length < MIN_PASSWORD_LENGTH) {
        return { isValid: false, message: `A senha deve ter pelo menos ${MIN_PASSWORD_LENGTH} caracteres` };
    }
    
    const hasLetter = /[a-zA-Z]/.test(password);
    const hasNumber = /[0-9]/.test(password);
    
    if (!hasLetter) {
        return { isValid: false, message: 'A senha deve conter pelo menos uma letra' };
    }
    
    if (!hasNumber) {
        return { isValid: false, message: 'A senha deve conter pelo menos um número' };
    }
    
    return { isValid: true, message: 'Senha válida' };
}

/**
 * Get user data
 * @param {string} userName - Name of user
 * @returns {object} User data
 */
function getUserData(userName) {
    const users = loadFromStorage(USERS_KEY);
    return users ? users[userName] : null;
}

/**
 * Save user data
 * @param {string} userName - Name of user
 * @param {object} userData - User data to save
 */
function saveUserData(userName, userData) {
    const users = loadFromStorage(USERS_KEY) || {};
    users[userName] = userData;
    saveToStorage(USERS_KEY, users);
}

/**
 * Add log entry
 * @param {string} userName - Name of user
 * @param {string} action - Action performed
 * @param {object} details - Additional details
 */
function addLog(userName, action, details = {}) {
    const logs = loadFromStorage(LOGS_KEY) || [];
    const logEntry = {
        id: generateId(),
        timestamp: new Date().toISOString(),
        user: userName,
        action: action,
        details: details
    };
    logs.unshift(logEntry);
    // Keep only last 100 logs
    if (logs.length > 100) {
        logs.splice(100);
    }
    saveToStorage(LOGS_KEY, logs);
}

/**
 * Setup event listeners
 */
function setupEventListeners() {
    if (passwordForm) {
        passwordForm.addEventListener('submit', handlePasswordSubmit);
    }
    
    if (cancelAuthBtn) {
        cancelAuthBtn.addEventListener('click', closeAuthModal);
    }
    
    if (backToNameBtn) {
        backToNameBtn.addEventListener('click', backToNameSelection);
    }
    
    if (closeLogsModalBtn) {
        closeLogsModalBtn.addEventListener('click', closeLogsModal);
    }
    
    if (addPaymentForm) {
        addPaymentForm.addEventListener('submit', handleAddPayment);
    }
    
    if (cancelAddPaymentBtn) {
        cancelAddPaymentBtn.addEventListener('click', closeAddPaymentModal);
    }
    
    // Close modals on outside click
    if (authModal) {
        authModal.addEventListener('click', (e) => {
            if (e.target === authModal) {
                closeAuthModal();
            }
        });
    }
    
    if (logsModal) {
        logsModal.addEventListener('click', (e) => {
            if (e.target === logsModal) {
                closeLogsModal();
            }
        });
    }
}

/**
 * Generate 36 monthly installments starting from a base date
 */
function generateInstallments() {
    const installmentsArray = [];
    const today = new Date();
    const currentYear = today.getFullYear();
    const currentMonth = today.getMonth();
    
    for (let i = 0; i < TOTAL_INSTALLMENTS; i++) {
        const installmentDate = new Date(currentYear, currentMonth + i, DUE_DAY);
        
        const installment = {
            id: i + 1,
            number: i + 1,
            amount: INSTALLMENT_VALUE,
            dueDate: installmentDate.toISOString().split('T')[0],
            status: 'pending', // pending, paid_agilson, paid_both
            paidAmount: 0,
            paidAt: null,
            paidByAgilson: false,
            paidByMatheus: false,
            confirmedByAgilson: null,
            confirmedByMatheus: null,
            payments: [], // Array of partial payments
            note: ''
        };
        
        installmentsArray.push(installment);
    }
    
    return installmentsArray;
}

/**
 * Load installments from localStorage
 */
function loadInstallmentsFromStorage() {
    const savedInstallments = loadFromStorage(STORAGE_KEY);
    if (savedInstallments && Array.isArray(savedInstallments)) {
        installments = savedInstallments;
    } else {
        // First time - generate installments
        installments = generateInstallments();
        saveInstallmentsToStorage();
    }
}

/**
 * Save installments to localStorage
 */
function saveInstallmentsToStorage() {
    saveToStorage(STORAGE_KEY, installments);
}

/**
 * Open authentication modal (name selection step)
 * @param {number} installmentId - ID of installment to confirm
 */
function openAuthModal(installmentId) {
    currentInstallmentId = installmentId;
    const installment = installments.find(i => i.id === installmentId);
    
    if (!installment) return;
    
    const modalInfo = document.getElementById('modalInstallmentInfo');
    if (modalInfo) {
        const remaining = installment.amount - installment.paidAmount;
        modalInfo.textContent = `Parcela ${installment.number}/36 - ${formatCurrency(remaining)}`;
    }
    
    // Show name selection step
    nameStep.classList.remove('hidden');
    passwordStep.classList.add('hidden');
    authModal.classList.remove('hidden');
}

/**
 * Close authentication modal
 */
function closeAuthModal() {
    authModal.classList.add('hidden');
    nameStep.classList.remove('hidden');
    passwordStep.classList.add('hidden');
    passwordInput.value = '';
    newPasswordInput.value = '';
    confirmPasswordInput.value = '';
    currentInstallmentId = null;
    currentUser = null;
    isRegistering = false;
}

/**
 * Back to name selection
 */
function backToNameSelection() {
    nameStep.classList.remove('hidden');
    passwordStep.classList.add('hidden');
    passwordInput.value = '';
    newPasswordInput.value = '';
    confirmPasswordInput.value = '';
    currentUser = null;
    isRegistering = false;
}

/**
 * Select user and proceed to password step
 * @param {string} userName - Name of selected user
 */
function selectUser(userName) {
    currentUser = userName;
    const userData = getUserData(userName);
    
    // Update UI
    currentUserNameSpan.textContent = userName;
    
    if (!userData || !userData.registered) {
        // Show registration form
        isRegistering = true;
        passwordTitle.textContent = 'Registrar Senha';
        passwordSubtitle.textContent = `Olá, ${userName}! Crie sua senha de acesso`;
        passwordInputContainer.classList.add('hidden');
        registrationFields.classList.remove('hidden');
        newPasswordInput.required = true;
        confirmPasswordInput.required = true;
        passwordInput.required = false;
    } else {
        // Show login form
        isRegistering = false;
        passwordTitle.textContent = 'Digite sua senha';
        passwordSubtitle.textContent = `Olá, ${userName}`;
        passwordInputContainer.classList.remove('hidden');
        registrationFields.classList.add('hidden');
        passwordInput.required = true;
        newPasswordInput.required = false;
        confirmPasswordInput.required = false;
    }
    
    // Show password step
    nameStep.classList.add('hidden');
    passwordStep.classList.remove('hidden');
    
    // Focus appropriate input
    setTimeout(() => {
        if (isRegistering) {
            newPasswordInput.focus();
        } else {
            passwordInput.focus();
        }
    }, 100);
    
    // Log access attempt
    addLog(userName, 'access_attempt', { installment: currentInstallmentId });
}

/**
 * Handle password form submission
 * @param {Event} e - Form submit event
 */
function handlePasswordSubmit(e) {
    e.preventDefault();
    
    if (isRegistering) {
        // Handle registration
        const newPassword = newPasswordInput.value;
        const confirmPassword = confirmPasswordInput.value;
        
        // Validate password strength
        const validation = validatePassword(newPassword);
        if (!validation.isValid) {
            showNotification(validation.message, 'error');
            return;
        }
        
        if (newPassword !== confirmPassword) {
            showNotification('As senhas não coincidem', 'error');
            confirmPasswordInput.value = '';
            confirmPasswordInput.focus();
            return;
        }
        
        // Save user password
        saveUserData(currentUser, {
            password: newPassword,
            registered: true,
            registeredAt: new Date().toISOString()
        });
        
        addLog(currentUser, 'user_registered', {});
        showNotification(`Senha registrada com sucesso para ${currentUser}!`, 'success');
        
        // Proceed to confirm payment
        confirmPayment(currentInstallmentId);
        closeAuthModal();
    } else {
        // Handle login
        const enteredPassword = passwordInput.value;
        const userData = getUserData(currentUser);
        
        if (enteredPassword === userData.password) {
            addLog(currentUser, 'login_success', { installment: currentInstallmentId });
            confirmPayment(currentInstallmentId);
            closeAuthModal();
        } else {
            addLog(currentUser, 'login_failed', { reason: 'wrong_password' });
            showNotification('Senha incorreta!', 'error');
            passwordInput.value = '';
            passwordInput.focus();
        }
    }
}

/**
 * Confirm payment after password validation
 * @param {number} installmentId - ID of installment
 */
function confirmPayment(installmentId) {
    const installment = installments.find(i => i.id === installmentId);
    if (!installment) return;
    
    const remaining = installment.amount - installment.paidAmount;
    
    // Check if trying to undo
    if (installment.status === 'paid_both') {
        // Undo payment - reset to initial state
        if (currentUser === 'Agilson') {
            installment.paidByAgilson = false;
            installment.confirmedByAgilson = null;
            installment.status = installment.paidByMatheus ? 'paid_matheus' : 'pending';
        } else if (currentUser === 'Matheus') {
            installment.paidByMatheus = false;
            installment.confirmedByMatheus = null;
            installment.status = installment.paidByAgilson ? 'paid_agilson' : 'pending';
        }
        
        // Update payment amount
        if (!installment.paidByAgilson && !installment.paidByMatheus) {
            installment.paidAmount = 0;
            installment.paidAt = null;
        }
        
        installment.note = getInstallmentNote(installment);
        
        addLog(currentUser, 'payment_undone', {
            installment: installment.number,
            amount: installment.amount
        });
        
        showNotification(`${currentUser} desfez a confirmação da parcela ${installment.number}`, 'warning');
    } else {
        // Confirm payment
        if (currentUser === 'Agilson') {
            if (installment.paidByAgilson) {
                showNotification('Agilson já confirmou o pagamento desta parcela', 'warning');
                return;
            }
            
            installment.paidByAgilson = true;
            installment.confirmedByAgilson = new Date().toISOString();
            
            if (installment.paidByMatheus) {
                // Both confirmed - mark as fully paid
                installment.status = 'paid_both';
                installment.paidAmount = installment.amount;
                installment.paidAt = new Date().toISOString();
                installment.note = '';
                
                addLog(currentUser, 'payment_completed', {
                    installment: installment.number,
                    amount: installment.amount,
                    message: 'Pagamento completo - ambos confirmaram'
                });
                
                showNotification(`✓ Parcela ${installment.number} PAGA! Agilson e Matheus confirmaram.`, 'success');
            } else {
                // Only Agilson confirmed
                installment.status = 'paid_agilson';
                installment.note = 'Agilson confirmou o pagamento. Aguardando confirmação de Matheus.';
                
                addLog(currentUser, 'payment_confirmed', {
                    installment: installment.number,
                    confirmer: 'Agilson',
                    waiting: 'Matheus'
                });
                
                showNotification(`Agilson confirmou parcela ${installment.number}. Aguardando Matheus confirmar o recebimento.`, 'success');
            }
        } else if (currentUser === 'Matheus') {
            if (installment.paidByMatheus) {
                showNotification('Matheus já confirmou o recebimento desta parcela', 'warning');
                return;
            }
            
            installment.paidByMatheus = true;
            installment.confirmedByMatheus = new Date().toISOString();
            
            if (installment.paidByAgilson) {
                // Both confirmed - mark as fully paid
                installment.status = 'paid_both';
                installment.paidAmount = installment.amount;
                installment.paidAt = new Date().toISOString();
                installment.note = '';
                
                addLog(currentUser, 'payment_completed', {
                    installment: installment.number,
                    amount: installment.amount,
                    message: 'Pagamento completo - ambos confirmaram'
                });
                
                showNotification(`✓ Parcela ${installment.number} PAGA! Matheus e Agilson confirmaram.`, 'success');
            } else {
                // Only Matheus confirmed
                installment.status = 'paid_matheus';
                installment.note = 'Matheus confirmou o recebimento. Aguardando confirmação de Agilson.';
                
                addLog(currentUser, 'payment_confirmed', {
                    installment: installment.number,
                    confirmer: 'Matheus',
                    waiting: 'Agilson'
                });
                
                showNotification(`Matheus confirmou parcela ${installment.number}. Aguardando Agilson confirmar o pagamento.`, 'success');
            }
        }
    }
    
    saveInstallmentsToStorage();
    renderInstallments();
    updateSummary();
}

/**
 * Get installment note based on status
 * @param {object} installment - Installment object
 * @returns {string} Note text
 */
function getInstallmentNote(installment) {
    if (installment.paidByAgilson && !installment.paidByMatheus) {
        return 'Agilson confirmou o pagamento. Aguardando confirmação de Matheus.';
    } else if (!installment.paidByAgilson && installment.paidByMatheus) {
        return 'Matheus confirmou o recebimento. Aguardando confirmação de Agilson.';
    } else if (!installment.paidByAgilson && !installment.paidByMatheus) {
        return 'Aguardando confirmação de ambos';
    }
    return '';
}

/**
 * Get status badge HTML
 * @param {object} installment - Installment object
 * @returns {string} Badge HTML
 */
function getStatusBadge(installment) {
    const isLate = installment.status !== 'paid_both' && isOverdue(installment.dueDate);
    
    if (installment.status === 'paid_both') {
        return '<span class="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-green-100 text-green-800">✓ Pago</span>';
    } else if (installment.status === 'paid_agilson') {
        return '<span class="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-blue-100 text-blue-800">◐ Agilson OK</span>';
    } else if (installment.status === 'paid_matheus') {
        return '<span class="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-purple-100 text-purple-800">◐ Matheus OK</span>';
    } else if (isLate) {
        return '<span class="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-red-100 text-red-800 pulse-animation">⚠ Atrasado</span>';
    } else {
        return '<span class="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-yellow-100 text-yellow-800">○ Pendente</span>';
    }
}

/**
 * Render installments grid
 */
function renderInstallments() {
    if (!installmentsGrid) return;
    
    installmentsGrid.innerHTML = installments.map(installment => {
        const isLate = installment.status !== 'paid_both' && isOverdue(installment.dueDate);
        const remaining = installment.amount - installment.paidAmount;
        const cardClass = installment.status === 'paid_both' ? 'paid' : 
                         (installment.status === 'paid_agilson' || installment.status === 'paid_matheus') ? 'partial' :
                         isLate ? 'overdue' : 'pending';
        
        return `
            <div class="installment-card ${cardClass} bg-white rounded-xl shadow-md border-2 p-4 cursor-pointer"
                 onclick="openAuthModal(${installment.id})">
                <div class="flex justify-between items-start mb-3">
                    <div>
                        <p class="text-xs font-medium text-gray-500 uppercase">Parcela</p>
                        <p class="text-2xl font-bold text-gray-900">${installment.number}<span class="text-sm text-gray-400">/36</span></p>
                    </div>
                    ${getStatusBadge(installment)}
                </div>
                
                <div class="space-y-2 mb-3">
                    <div class="flex justify-between items-center">
                        <span class="text-xs text-gray-600">Vencimento:</span>
                        <span class="text-sm font-semibold text-gray-900">${formatDate(installment.dueDate)}</span>
                    </div>
                    <div class="flex justify-between items-center">
                        <span class="text-xs text-gray-600">Valor:</span>
                        <span class="text-sm font-bold ${installment.status === 'paid_both' ? 'text-green-600' : 'text-gray-900'}">
                            ${formatCurrency(installment.amount)}
                        </span>
                    </div>
                    ${installment.paidAmount > 0 && installment.status !== 'paid_both' ? `
                        <div class="flex justify-between items-center">
                            <span class="text-xs text-gray-600">Pago:</span>
                            <span class="text-sm font-semibold text-blue-600">${formatCurrency(installment.paidAmount)}</span>
                        </div>
                        <div class="flex justify-between items-center">
                            <span class="text-xs text-gray-600">Restante:</span>
                            <span class="text-sm font-bold text-orange-600">${formatCurrency(remaining)}</span>
                        </div>
                    ` : ''}
                </div>
                
                ${installment.payments && installment.payments.length > 0 ? `
                    <div class="mt-3 space-y-1">
                        <p class="text-xs font-semibold text-gray-700 mb-2">Histórico de Pagamentos:</p>
                        ${installment.payments.map(payment => `
                            <div class="flex justify-between items-center text-xs bg-gray-50 px-2 py-1.5 rounded">
                                <div class="flex-1">
                                    <span class="font-medium text-gray-900">${formatCurrency(payment.amount)}</span>
                                    <span class="text-gray-500"> - ${formatDate(payment.date)}</span>
                                    ${payment.note ? `<br><span class="text-gray-600 text-xs">${payment.note}</span>` : ''}
                                </div>
                                <button onclick="event.stopPropagation(); deletePartialPayment(${installment.id}, '${payment.id}')" 
                                    class="ml-2 text-red-500 hover:text-red-700">
                                    <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
                                    </svg>
                                </button>
                            </div>
                        `).join('')}
                    </div>
                ` : ''}
                
                ${installment.note ? `
                    <div class="mt-2 p-2 ${
                        installment.status === 'paid_agilson' ? 'bg-blue-50 border-blue-200' :
                        installment.status === 'paid_matheus' ? 'bg-purple-50 border-purple-200' :
                        'bg-yellow-50 border-yellow-200'
                    } rounded-lg border">
                        <p class="text-xs ${
                            installment.status === 'paid_agilson' ? 'text-blue-800' :
                            installment.status === 'paid_matheus' ? 'text-purple-800' :
                            'text-yellow-800'
                        }">${installment.note}</p>
                    </div>
                ` : ''}
                
                ${installment.paidByAgilson || installment.paidByMatheus ? `
                    <div class="mt-2 flex flex-wrap items-center gap-2 text-xs">
                        ${installment.paidByAgilson ? `
                            <div class="flex items-center gap-1 text-blue-700">
                                <svg class="h-3 w-3" fill="currentColor" viewBox="0 0 20 20">
                                    <path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clip-rule="evenodd"></path>
                                </svg>
                                <span><strong>Agilson</strong></span>
                            </div>
                        ` : ''}
                        ${installment.paidByMatheus ? `
                            <div class="flex items-center gap-1 text-purple-700">
                                <svg class="h-3 w-3" fill="currentColor" viewBox="0 0 20 20">
                                    <path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clip-rule="evenodd"></path>
                                </svg>
                                <span><strong>Matheus</strong></span>
                            </div>
                        ` : ''}
                    </div>
                ` : ''}
                
                <div class="mt-3 flex gap-2">
                    ${installment.status !== 'paid_both' && remaining > 0 ? `
                        <button onclick="event.stopPropagation(); openAddPaymentModal(${installment.id})" 
                            class="flex-1 bg-green-500 hover:bg-green-600 text-white font-medium py-2 px-3 rounded-lg text-sm transition-all">
                            + Adicionar Pagamento
                        </button>
                    ` : ''}
                    <button onclick="openAuthModal(${installment.id})" class="flex-1 py-2 px-4 rounded-lg font-medium text-sm transition-all ${
                        installment.status === 'paid_both' 
                            ? 'bg-gray-100 text-gray-700 hover:bg-gray-200' 
                            : 'bg-gradient-to-r from-indigo-500 to-purple-600 text-white hover:from-indigo-600 hover:to-purple-700 shadow-md'
                    }">
                        ${installment.status === 'paid_both' ? '✓ Desfazer' : '→ Confirmar'}
                    </button>
                </div>
            </div>
        `;
    }).join('');
}

/**
 * Open add payment modal
 * @param {number} installmentId - ID of installment
 */
function openAddPaymentModal(installmentId) {
    currentInstallmentId = installmentId;
    const installment = installments.find(i => i.id === installmentId);
    
    if (!installment) return;
    
    const remaining = installment.amount - installment.paidAmount;
    
    if (addPaymentInfo) {
        addPaymentInfo.textContent = `Parcela ${installment.number}/36`;
    }
    
    if (remainingAmountText) {
        remainingAmountText.textContent = `Restante: ${formatCurrency(remaining)}`;
    }
    
    if (paymentAmountInput) {
        paymentAmountInput.max = remaining;
        paymentAmountInput.value = '';
    }
    
    if (paymentNoteInput) {
        paymentNoteInput.value = '';
    }
    
    addPaymentModal.classList.remove('hidden');
    setTimeout(() => paymentAmountInput.focus(), 100);
}

/**
 * Close add payment modal
 */
function closeAddPaymentModal() {
    addPaymentModal.classList.add('hidden');
    if (paymentAmountInput) paymentAmountInput.value = '';
    if (paymentNoteInput) paymentNoteInput.value = '';
    currentInstallmentId = null;
}

/**
 * Handle add payment form submission
 * @param {Event} e - Form submit event
 */
function handleAddPayment(e) {
    e.preventDefault();
    
    const installment = installments.find(i => i.id === currentInstallmentId);
    if (!installment) return;
    
    const amount = parseFloat(paymentAmountInput.value);
    const note = paymentNoteInput.value.trim();
    const remaining = installment.amount - installment.paidAmount;
    
    if (amount <= 0) {
        showNotification('O valor deve ser maior que zero', 'error');
        return;
    }
    
    if (amount > remaining) {
        showNotification(`O valor não pode ser maior que ${formatCurrency(remaining)}`, 'error');
        return;
    }
    
    // Initialize payments array if not exists
    if (!installment.payments) {
        installment.payments = [];
    }
    
    // Add payment
    const payment = {
        id: generateId(),
        amount: amount,
        date: new Date().toISOString(),
        paidBy: currentUser || 'Agilson',
        note: note || `Pagamento de ${formatCurrency(amount)}`
    };
    
    installment.payments.push(payment);
    installment.paidAmount += amount;
    
    // Update note
    const newRemaining = installment.amount - installment.paidAmount;
    if (newRemaining > 0) {
        installment.note = `Pago: ${formatCurrency(installment.paidAmount)}. Falta: ${formatCurrency(newRemaining)} para completar esta parcela.`;
    } else {
        installment.note = 'Parcela completamente paga!';
        installment.status = 'paid_both';
        installment.paidAt = new Date().toISOString();
    }
    
    addLog('Sistema', 'payment_added', {
        installment: installment.number,
        amount: amount,
        paidBy: payment.paidBy,
        note: payment.note
    });
    
    saveInstallmentsToStorage();
    renderInstallments();
    updateSummary();
    closeAddPaymentModal();
    
    showNotification(`Pagamento de ${formatCurrency(amount)} adicionado à parcela ${installment.number}!`, 'success');
}

/**
 * Delete a partial payment
 * @param {number} installmentId - ID of installment
 * @param {string} paymentId - ID of payment to delete
 */
function deletePartialPayment(installmentId, paymentId) {
    if (!confirmAction('Tem certeza que deseja excluir este pagamento?')) {
        return;
    }
    
    const installment = installments.find(i => i.id === installmentId);
    if (!installment || !installment.payments) return;
    
    const paymentIndex = installment.payments.findIndex(p => p.id === paymentId);
    if (paymentIndex === -1) return;
    
    const payment = installment.payments[paymentIndex];
    installment.paidAmount -= payment.amount;
    installment.payments.splice(paymentIndex, 1);
    
    // Update note and status
    const remaining = installment.amount - installment.paidAmount;
    if (remaining > 0) {
        installment.note = `Pago: ${formatCurrency(installment.paidAmount)}. Falta: ${formatCurrency(remaining)} para completar esta parcela.`;
        installment.status = 'pending';
        installment.paidAt = null;
    }
    
    addLog('Sistema', 'payment_deleted', {
        installment: installment.number,
        amount: payment.amount
    });
    
    saveInstallmentsToStorage();
    renderInstallments();
    updateSummary();
    
    showNotification('Pagamento excluído', 'success');
}

/**
 * Open logs modal
 */
function openLogsModal() {
    renderLogs();
    logsModal.classList.remove('hidden');
}

/**
 * Close logs modal
 */
function closeLogsModal() {
    logsModal.classList.add('hidden');
}

/**
 * Render access logs
 */
function renderLogs() {
    const logs = loadFromStorage(LOGS_KEY) || [];
    
    if (logs.length === 0) {
        logsContent.innerHTML = `
            <div class="text-center py-12">
                <svg class="mx-auto h-16 w-16 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path>
                </svg>
                <p class="mt-4 text-gray-600">Nenhum registro de acesso ainda</p>
            </div>
        `;
        return;
    }
    
    const getActionIcon = (action) => {
        switch(action) {
            case 'payment_confirmed':
                return '<svg class="h-5 w-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>';
            case 'payment_completed':
                return '<svg class="h-5 w-5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>';
            case 'payment_added':
                return '<svg class="h-5 w-5 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 6v6m0 0v6m0-6h6m-6 0H6"></path></svg>';
            case 'payment_deleted':
                return '<svg class="h-5 w-5 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>';
            case 'payment_undone':
                return '<svg class="h-5 w-5 text-orange-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>';
            case 'user_registered':
                return '<svg class="h-5 w-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z"></path></svg>';
            case 'login_failed':
                return '<svg class="h-5 w-5 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>';
            default:
                return '<svg class="h-5 w-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>';
        }
    };
    
    const getActionText = (log) => {
        switch(log.action) {
            case 'payment_confirmed':
                if (log.details.confirmer && log.details.waiting) {
                    return `${log.details.confirmer} confirmou parcela ${log.details.installment}. Aguardando ${log.details.waiting}.`;
                }
                return `Confirmou parcela ${log.details.installment}`;
            case 'payment_completed':
                return `✓ PAGA! Parcela ${log.details.installment} - ${formatCurrency(log.details.amount)} - ${log.details.message}`;
            case 'payment_added':
                return `Pagamento de ${formatCurrency(log.details.amount)} adicionado à parcela ${log.details.installment} - ${log.details.note}`;
            case 'payment_deleted':
                return `Pagamento de ${formatCurrency(log.details.amount)} excluído da parcela ${log.details.installment}`;
            case 'payment_undone':
                return `Desfez confirmação da parcela ${log.details.installment}`;
            case 'user_registered':
                return 'Registrou senha no sistema';
            case 'login_success':
                return 'Autenticou com sucesso';
            case 'login_failed':
                return 'Tentativa de login falhou (senha incorreta)';
            case 'access_attempt':
                return 'Tentou acessar o sistema';
            default:
                return log.action;
        }
    };
    
    const getUserBadgeColor = (userName) => {
        return userName === 'Agilson' ? 'bg-blue-100 text-blue-800' : 'bg-purple-100 text-purple-800';
    };
    
    logsContent.innerHTML = `
        <div class="space-y-3">
            ${logs.map(log => `
                <div class="bg-gray-50 rounded-xl p-4 border border-gray-200 hover:shadow-md transition-all">
                    <div class="flex items-start gap-3">
                        <div class="mt-0.5">
                            ${getActionIcon(log.action)}
                        </div>
                        <div class="flex-1 min-w-0">
                            <div class="flex items-center gap-2 mb-1">
                                <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${getUserBadgeColor(log.user)}">
                                    ${log.user}
                                </span>
                                <span class="text-xs text-gray-500">
                                    ${formatDateTime(log.timestamp)}
                                </span>
                            </div>
                            <p class="text-sm text-gray-900">${getActionText(log)}</p>
                        </div>
                    </div>
                </div>
            `).join('')}
        </div>
    `;
}

/**
 * Update summary totals and progress
 */
function updateSummary() {
    const totalPaid = installments
        .filter(i => i.status === 'paid_both')
        .reduce((sum, i) => sum + i.amount, 0);
    const paidCount = installments.filter(i => i.status === 'paid_both').length;
    const totalRemaining = TOTAL_AMOUNT - totalPaid;
    const progressPercent = Math.round((paidCount / TOTAL_INSTALLMENTS) * 100);
    
    if (totalPaidElement) {
        totalPaidElement.textContent = formatCurrency(totalPaid);
    }
    
    if (totalRemainingElement) {
        totalRemainingElement.textContent = formatCurrency(totalRemaining);
    }
    
    if (installmentsPaidElement) {
        installmentsPaidElement.textContent = `${paidCount}/36`;
    }
    
    if (progressBar) {
        progressBar.style.width = `${progressPercent}%`;
    }
    
    if (progressPercentage) {
        progressPercentage.textContent = `${progressPercent}%`;
    }
    
    if (progressText) {
        progressText.textContent = `${paidCount} de ${TOTAL_INSTALLMENTS} parcelas pagas`;
    }
}

/**
 * Export all installments data
 */
function exportInstallments() {
    const exportData = {
        exportDate: new Date().toISOString(),
        motorcycle: 'Shi 175',
        totalInstallments: TOTAL_INSTALLMENTS,
        installmentValue: INSTALLMENT_VALUE,
        totalAmount: TOTAL_AMOUNT,
        installments: installments
    };
    
    exportToJSON(exportData, `moto-shi175-parcelas-${getCurrentDate()}.json`);
}

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', initializeApp);

// Make functions available globally for onclick handlers
window.openAuthModal = openAuthModal;
window.selectUser = selectUser;
window.confirmPayment = confirmPayment;
window.openLogsModal = openLogsModal;
window.closeLogsModal = closeLogsModal;
window.openAddPaymentModal = openAddPaymentModal;
window.deletePartialPayment = deletePartialPayment;
window.exportInstallments = exportInstallments;
