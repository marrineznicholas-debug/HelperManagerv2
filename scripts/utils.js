// Глобальные переменные для хранения данных
let mainData = [];
let errorsData = [];
let stats = {
    notesAdded: 0,
    rowsDeleted: 0,
    errorsCount: 0,
    totalProcessed: 0
};

let keywords = [];

// Утилиты для работы с localStorage
const Storage = {
    get: (key) => {
        try {
            const item = localStorage.getItem(key);
            return item ? JSON.parse(item) : null;
        } catch (e) {
            console.error('Ошибка чтения из localStorage:', e);
            return null;
        }
    },
    
    set: (key, value) => {
        try {
            localStorage.setItem(key, JSON.stringify(value));
        } catch (e) {
            console.error('Ошибка записи в localStorage:', e);
        }
    },
    
    remove: (key) => {
        try {
            localStorage.removeItem(key);
        } catch (e) {
            console.error('Ошибка удаления из localStorage:', e);
        }
    }
};

// Регулярное выражение для парсинга данных
const REPORT_REGEX = /Администратор (\w+) ответил на репорт (\w+): Вопрос:(.*?) Ответ:(.*)/;

// Дебаунс функция для оптимизации
const debounce = (func, wait) => {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
};

// Показ уведомления
function showToast(message, isSuccess = true) {
    const toast = document.getElementById('toast');
    if (!toast) return;
    
    toast.textContent = message;
    toast.style.background = isSuccess ? 'var(--accent)' : 'var(--warning)';
    toast.classList.add('show');
    
    setTimeout(() => {
        toast.classList.remove('show');
    }, 2500);
}

// Обновление статистики
function updateStats() {
    const modalNotesCount = document.getElementById('modalNotesCount');
    const modalDeletedCount = document.getElementById('modalDeletedCount');
    const modalErrorsCount = document.getElementById('modalErrorsCount');
    const modalTotalCount = document.getElementById('modalTotalCount');
    
    if (modalNotesCount) modalNotesCount.textContent = stats.notesAdded;
    if (modalDeletedCount) modalDeletedCount.textContent = stats.rowsDeleted;
    if (modalErrorsCount) modalErrorsCount.textContent = stats.errorsCount;
    if (modalTotalCount) modalTotalCount.textContent = stats.totalProcessed;
    
    Storage.set('stats', stats);
}

// Сохранение всех данных
function saveData() {
    Storage.set('mainData', mainData);
    Storage.set('errorsData', errorsData);
    Storage.set('inputText', document.getElementById('inputData').value);
}

// Сохранение ключевых слов
function saveKeywords() {
    Storage.set('keywords', keywords);
}

// Загрузка сохраненных данных
function loadSavedData() {
    const inputData = document.getElementById('inputData');
    const savedInput = Storage.get('inputText');
    
    if (savedInput && inputData) {
        inputData.value = savedInput;
    }
    
    mainData = Storage.get('mainData') || [];
    errorsData = Storage.get('errorsData') || [];
    stats = Storage.get('stats') || {
        notesAdded: 0,
        rowsDeleted: 0,
        errorsCount: 0,
        totalProcessed: 0
    };
    keywords = Storage.get('keywords') || [];
}

// Очистка всех данных
function clearAllData() {
    Storage.remove('mainData');
    Storage.remove('errorsData');
    Storage.remove('inputText');
    
    mainData = [];
    errorsData = [];
    stats = {
        notesAdded: 0,
        rowsDeleted: 0,
        errorsCount: 0,
        totalProcessed: 0
    };
    
    const mainTableBody = document.getElementById('mainTableBody');
    const errorsTableBody = document.getElementById('errorsTableBody');
    const inputData = document.getElementById('inputData');
    
    if (mainTableBody) mainTableBody.innerHTML = '';
    if (errorsTableBody) errorsTableBody.innerHTML = '';
    if (inputData) inputData.value = '';
}

// Обновление состояний пустых таблиц
function updateEmptyStates() {
    const emptyMain = document.getElementById('emptyMain');
    const emptyErrors = document.getElementById('emptyErrors');
    
    if (emptyMain) {
        emptyMain.style.display = mainData.length > 0 ? 'none' : 'block';
    }
    if (emptyErrors) {
        emptyErrors.style.display = errorsData.length > 0 ? 'none' : 'block';
    }
}

// Генерируем уникальный ID
function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

// Экранирование HTML для безопасности
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}