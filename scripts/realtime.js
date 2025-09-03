// Управление реальным временем с Firestore
class RealtimeManager {
    constructor() {
        this.isConnected = false;
        this.unsubscribes = [];
        this.connectionCheckInterval = null;
        this.init();
    }

    init() {
        this.setupConnectionMonitoring();
        this.setupOnlineStatus();
    }

    setupConnectionMonitoring() {
        // Мониторинг состояния подключения
        firebase.firestore().enableNetwork()
            .then(() => {
                console.log("Firestore network enabled");
            })
            .catch(error => {
                console.error("Network enable error:", error);
            });

        // Слушатель изменения состояния подключения
        firebase.firestore().onSnapshotsInSync(() => {
            this.updateOnlineStatus(true);
        });

        // Периодическая проверка соединения
        this.connectionCheckInterval = setInterval(() => {
            this.checkConnection();
        }, 30000);
    }

    setupOnlineStatus() {
        this.updateOnlineStatus(false);
    }

    updateOnlineStatus(connected) {
        this.isConnected = connected;
        const statusElement = document.getElementById('onlineStatus');
        const statusDot = statusElement?.querySelector('.status-dot');
        const statusText = statusElement?.querySelector('.status-text');

        if (statusElement && statusDot && statusText) {
            if (connected) {
                statusDot.className = 'status-dot connected';
                statusText.textContent = 'Онлайн';
                statusElement.classList.add('connected');
            } else {
                statusDot.className = 'status-dot connecting';
                statusText.textContent = 'Подключение...';
                statusElement.classList.remove('connected');
            }
        }
    }

    checkConnection() {
        // Простая проверка соединения
        const testDoc = db.collection('connectionTest').doc('test');
        testDoc.set({
            timestamp: firebase.firestore.FieldValue.serverTimestamp()
        }, { merge: true })
        .then(() => this.updateOnlineStatus(true))
        .catch(() => this.updateOnlineStatus(false));
    }

    // Подписка на изменения данных
    subscribeToDataChanges() {
        // Отписываемся от предыдущих监听器
        this.unsubscribeAll();

        // Подписка на основные данные
        const mainDataUnsubscribe = db.collection('mainData')
            .orderBy('timestamp', 'desc')
            .onSnapshot((snapshot) => {
                const changes = snapshot.docChanges();
                changes.forEach(change => {
                    if (change.type === 'added' || change.type === 'modified') {
                        this.handleMainDataChange(change.doc.data(), change.doc.id);
                    } else if (change.type === 'removed') {
                        this.handleMainDataRemove(change.doc.id);
                    }
                });
            }, (error) => {
                console.error("Main data subscription error:", error);
            });

        // Подписка на данные ошибок
        const errorsDataUnsubscribe = db.collection('errorsData')
            .orderBy('timestamp', 'desc')
            .onSnapshot((snapshot) => {
                const changes = snapshot.docChanges();
                changes.forEach(change => {
                    if (change.type === 'added' || change.type === 'modified') {
                        this.handleErrorsDataChange(change.doc.data(), change.doc.id);
                    } else if (change.type === 'removed') {
                        this.handleErrorsDataRemove(change.doc.id);
                    }
                });
            }, (error) => {
                console.error("Errors data subscription error:", error);
            });

        this.unsubscribes.push(mainDataUnsubscribe, errorsDataUnsubscribe);
    }

    handleMainDataChange(data, id) {
        // Обработка изменений в основных данных
        const index = mainData.findIndex(item => item.id === id);
        if (index === -1) {
            // Новый элемент
            mainData.push({ ...data, id });
        } else {
            // Обновление существующего элемента
            mainData[index] = { ...data, id };
        }
        
        renderMainTable();
        updateEmptyStates();
    }

    handleMainDataRemove(id) {
        // Удаление элемента
        mainData = mainData.filter(item => item.id !== id);
        renderMainTable();
        updateEmptyStates();
    }

    handleErrorsDataChange(data, id) {
        // Аналогично для ошибок
        const index = errorsData.findIndex(item => item.id === id);
        if (index === -1) {
            errorsData.push({ ...data, id });
        } else {
            errorsData[index] = { ...data, id };
        }
        
        renderErrorsTable();
        updateEmptyStates();
    }

    handleErrorsDataRemove(id) {
        errorsData = errorsData.filter(item => item.id !== id);
        renderErrorsTable();
        updateEmptyStates();
    }

    // Сохранение данных в Firestore
    async saveMainData(item, id = null) {
        try {
            const dataToSave = {
                ...item,
                timestamp: firebase.firestore.FieldValue.serverTimestamp(),
                lastUpdated: new Date().toISOString()
            };

            if (id) {
                await db.collection('mainData').doc(id).set(dataToSave);
            } else {
                await db.collection('mainData').add(dataToSave);
            }
        } catch (error) {
            console.error("Error saving main data:", error);
            showToast("Ошибка сохранения данных", false);
        }
    }

    async saveErrorsData(item, id = null) {
        try {
            const dataToSave = {
                ...item,
                timestamp: firebase.firestore.FieldValue.serverTimestamp(),
                lastUpdated: new Date().toISOString()
            };

            if (id) {
                await db.collection('errorsData').doc(id).set(dataToSave);
            } else {
                await db.collection('errorsData').add(dataToSave);
            }
        } catch (error) {
            console.error("Error saving errors data:", error);
            showToast("Ошибка сохранения данных", false);
        }
    }

    async deleteMainData(id) {
        try {
            await db.collection('mainData').doc(id).delete();
        } catch (error) {
            console.error("Error deleting main data:", error);
            showToast("Ошибка удаления данных", false);
        }
    }

    async deleteErrorsData(id) {
        try {
            await db.collection('errorsData').doc(id).delete();
        } catch (error) {
            console.error("Error deleting errors data:", error);
            showToast("Ошибка удаления данных", false);
        }
    }

    unsubscribeAll() {
        this.unsubscribes.forEach(unsubscribe => unsubscribe());
        this.unsubscribes = [];
    }

    destroy() {
        this.unsubscribeAll();
        if (this.connectionCheckInterval) {
            clearInterval(this.connectionCheckInterval);
        }
    }
}

// Глобальный экземпляр менеджера реального времени
let realtimeManager = null;

// Инициализация реального времени
function initRealtime() {
    if (typeof firebase !== 'undefined' && firebase.apps.length > 0) {
        realtimeManager = new RealtimeManager();
        
        // Ждем инициализации Firebase
        setTimeout(() => {
            realtimeManager.subscribeToDataChanges();
            loadInitialData();
        }, 1000);
    } else {
        console.warn("Firebase not available, using local storage");
        // Fallback на localStorage
        loadSavedData();
        updateEmptyStates();
        updateStats();
    }
}

// Загрузка初始数据
async function loadInitialData() {
    try {
        const mainDataSnapshot = await db.collection('mainData')
            .orderBy('timestamp', 'desc')
            .get();
        
        const errorsDataSnapshot = await db.collection('errorsData')
            .orderBy('timestamp', 'desc')
            .get();

        mainData = mainDataSnapshot.docs.map(doc => ({ ...doc.data(), id: doc.id }));
        errorsData = errorsDataSnapshot.docs.map(doc => ({ ...doc.data(), id: doc.id }));

        renderMainTable();
        renderErrorsTable();
        updateEmptyStates();
        updateStats();

        realtimeManager.updateOnlineStatus(true);
    } catch (error) {
        console.error("Error loading initial data:", error);
        // Fallback на localStorage
        loadSavedData();
        updateEmptyStates();
        updateStats();
    }
}

// Обновляем функцию saveData для работы с Firebase
function saveData() {
    if (realtimeManager && realtimeManager.isConnected) {
        // Сохраняем в Firebase
        mainData.forEach(item => {
            if (item.id) {
                realtimeManager.saveMainData(item, item.id);
            } else {
                realtimeManager.saveMainData(item);
            }
        });

        errorsData.forEach(item => {
            if (item.id) {
                realtimeManager.saveErrorsData(item, item.id);
            } else {
                realtimeManager.saveErrorsData(item);
            }
        });
    } else {
        // Fallback на localStorage
        Storage.set('mainData', mainData);
        Storage.set('errorsData', errorsData);
        Storage.set('inputText', document.getElementById('inputData').value);
    }
}

// Обновляем функции удаления для работы с Firebase
async function deleteRow(index) {
    if (index < 0 || index >= mainData.length) return;
    
    const item = mainData[index];
    
    if (realtimeManager && realtimeManager.isConnected && item.id) {
        await realtimeManager.deleteMainData(item.id);
    } else {
        mainData.splice(index, 1);
        saveData();
        renderMainTable();
        updateEmptyStates();
    }
    
    stats.rowsDeleted++;
    updateStats();
    showToast("Хелпер красавчик, ответил без ошибок. Строка удалена 🎉");
}

// Инициализируем реальное время при загрузке
document.addEventListener('DOMContentLoaded', function() {
    initRealtime();
    
    // Остальная инициализация...
    if (mainData.length > 0) {
        renderMainTable();
    }
    
    if (errorsData.length > 0) {
        renderErrorsTable();
    }
    
    updateEmptyStates();
    updateStats();
});

// Очистка при разгрузке страницы
window.addEventListener('beforeunload', () => {
    if (realtimeManager) {
        realtimeManager.destroy();
    }
});