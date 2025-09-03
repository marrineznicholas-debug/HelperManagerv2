// Основная логика приложения
document.addEventListener('DOMContentLoaded', function() {
    // Загрузка данных и инициализация
    loadSavedData();
    initModals();
    
    // Основные элементы DOM
    const inputData = document.getElementById('inputData');
    const parseBtn = document.getElementById('parseBtn');
    const clearAllBtn = document.getElementById('clearAllBtn');
    const copyErrorsBtn = document.getElementById('copyErrorsBtn');
    
    // Инициализация таблиц
    if (mainData.length > 0) {
        renderMainTable();
    }
    
    if (errorsData.length > 0) {
        renderErrorsTable();
    }
    
    updateEmptyStates();
    updateStats();
    
    // Обработчик кнопки парсинга
    if (parseBtn) {
        parseBtn.addEventListener('click', parseInputData);
    }
    
    // Обработчик кнопки очистки
    if (clearAllBtn) {
        clearAllBtn.addEventListener('click', function() {
            if (confirm("Точно удалить все данные? Это действие нельзя отменить!")) {
                clearAllData();
                updateEmptyStates();
                showToast("Таблицы очищены! Чистый лист - новые возможности! 😊");
            }
        });
    }
    
    // Обработчик кнопки копирования ошибок
    if (copyErrorsBtn) {
        copyErrorsBtn.addEventListener('click', copyErrorsToClipboard);
    }
    
    // Дебаунс для полей ввода
    if (inputData) {
        inputData.addEventListener('input', debounce(() => {
            Storage.set('inputText', inputData.value);
        }, 500));
    }
});

// Парсинг входных данных
function parseInputData() {
    const inputData = document.getElementById('inputData');
    if (!inputData) return;
    
    const text = inputData.value.trim();
    if (!text) {
        showToast('Введите данные для обработки!', false);
        return;
    }
    
    const lines = text.split('\n');
    const newData = [];
    
    lines.forEach(line => {
        const match = line.match(REPORT_REGEX);
        if (match) {
            newData.push({
                admin: match[1],
                reporter: match[2],
                question: match[3].trim(),
                answer: match[4].trim(),
                note: ''
            });
        }
    });
    
    if (newData.length === 0) {
        showToast('Не удалось распознать данные. Проверьте формат.', false);
        return;
    }
    
    // Добавляем новые данные к существующим
    mainData = [...mainData, ...newData];
    stats.totalProcessed += newData.length;
    
    renderMainTable();
    saveData();
    updateEmptyStates();
    updateStats();
    
    // Юмористическое сообщение
    const jokes = [
        "Данные загружены! Надеюсь, администраторы знали, что делали...",
        "Готово! Ищем косяки в работе админов...",
        "Таблица создана! Приготовьтесь к увлекательному разбору полетов!",
        "Обработка завершена. Найдено потенциальных жертв для разбора: " + newData.length
    ];
    showToast(jokes[Math.floor(Math.random() * jokes.length)]);
}

// Копирование ошибок в буфер обмена
function copyErrorsToClipboard() {
    if (errorsData.length === 0) {
        showToast("Нет данных для копирования!", false);
        return;
    }
    
    // Создаем временный textarea для копирования
    const textarea = document.createElement('textarea');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    
    // Формируем текст для копирования
    let text = "Репорт\tПримечание\n";
    errorsData.forEach(error => {
        text += `${error.report}\t${error.note}\n`;
    });
    
    textarea.value = text;
    document.body.appendChild(textarea);
    
    textarea.select();
    textarea.setSelectionRange(0, 99999); // Для мобильных устройств
    
    try {
        const successful = document.execCommand('copy');
        if (successful) {
            showToast("Данные скопированы в буфер обмена!");
        } else {
            showToast("Не удалось скопировать данные", false);
        }
    } catch (err) {
        showToast("Ошибка при копировании: " + err, false);
    }
    
    document.body.removeChild(textarea);
}

// Функция рендеринга основной таблицы
function renderMainTable() {
    const mainTableBody = document.getElementById('mainTableBody');
    if (!mainTableBody) return;
    
    // Используем DocumentFragment для оптимизации
    const fragment = document.createDocumentFragment();
    
    mainData.forEach((item, index) => {
        const row = document.createElement('tr');
        row.dataset.index = index;
        
        row.innerHTML = `
            <td>${escapeHtml(item.admin)}</td>
            <td>${escapeHtml(item.reporter)}</td>
            <td>${escapeHtml(item.question)}</td>
            <td>${escapeHtml(item.answer)}</td>
            <td class="note-input">
                <input type="text" data-index="${index}" value="${escapeHtml(item.note)}" placeholder="Добавьте примечание...">
            </td>
            <td>
                <button class="delete-btn delete-row" data-index="${index}">❌ Удалить</button>
            </td>
        `;
        
        fragment.appendChild(row);
    });
    
    // Очищаем и добавляем все строки за одну операцию
    mainTableBody.innerHTML = '';
    mainTableBody.appendChild(fragment);
    
    // Добавляем обработчики для полей ввода примечаний
    mainTableBody.querySelectorAll('input').forEach(input => {
        input.addEventListener('change', function() {
            const index = parseInt(this.dataset.index);
            const noteText = this.value.trim();
            
            // Обновляем данные
            if (index >= 0 && index < mainData.length) {
                mainData[index].note = noteText;
                saveData();
                
                if (noteText) {
                    // Увеличиваем счетчик примечаний
                    stats.notesAdded++;
                    updateStats();
                    
                    // Автоматически перемещаем в ошибки при добавлении примечания
                    moveToErrors(index);
                }
            }
        });
    });
    
    // Добавляем обработчики для кнопок удаления
    mainTableBody.querySelectorAll('.delete-row').forEach(button => {
        button.addEventListener('click', function() {
            const index = parseInt(this.dataset.index);
            
            // Увеличиваем счетчик удаленных строк
            stats.rowsDeleted++;
            updateStats();
            
            // Удаляем строку
            deleteRow(index);
        });
    });
}

// Функция рендеринга таблицы ошибок
function renderErrorsTable() {
    const errorsTableBody = document.getElementById('errorsTableBody');
    if (!errorsTableBody) return;
    
    const fragment = document.createDocumentFragment();
    
    errorsData.forEach((error, index) => {
        const row = document.createElement('tr');
        row.dataset.index = index;
        
        row.innerHTML = `
            <td>${escapeHtml(error.report)}</td>
            <td>${escapeHtml(error.note)}</td>
            <td>
                <button class="restore-from-errors" data-index="${index}">↩️ Восстановить</button>
                <button class="delete-btn delete-error" data-index="${index}">❌ Удалить</button>
            </td>
        `;
        
        fragment.appendChild(row);
    });
    
    errorsTableBody.innerHTML = '';
    errorsTableBody.appendChild(fragment);
    
    // Добавляем обработчики для кнопок восстановления
    errorsTableBody.querySelectorAll('.restore-from-errors').forEach(button => {
        button.addEventListener('click', function() {
            const index = parseInt(this.dataset.index);
            restoreFromErrors(index);
        });
    });
    
    // Добавляем обработчики для кнопок удаления
    errorsTableBody.querySelectorAll('.delete-error').forEach(button => {
        button.addEventListener('click', function() {
            const index = parseInt(this.dataset.index);
            
            // Увеличиваем счетчик удаленных строк
            stats.rowsDeleted++;
            updateStats();
            
            // Удаляем ошибку
            deleteError(index);
        });
    });
}

// Экранирование HTML для безопасности
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Удаление строки из основной таблицы
function deleteRow(index) {
    if (index < 0 || index >= mainData.length) return;
    
    // Удаляем из основной таблицы
    mainData.splice(index, 1);
    
    // Сохраняем и перерисовываем
    saveData();
    renderMainTable();
    updateEmptyStates();
    showToast("Хелпер красавчик, ответил без ошибок. Строка удалена 🎉");
}

// Перемещение строки в ошибки
function moveToErrors(index) {
    if (index < 0 || index >= mainData.length) return;
    
    const item = mainData[index];
    const noteText = item.note;
    
    if (!noteText) {
        return;
    }
    
    const mainTableBody = document.getElementById('mainTableBody');
    const row = mainTableBody?.querySelector(`tr[data-index="${index}"]`);
    
    if (row) {
        row.classList.add('moving');
        
        setTimeout(() => {
            // Формируем полную строку репорта
            const reportText = `Администратор ${item.admin} ответил на репорт ${item.reporter}: Вопрос:${item.question} Ответ:${item.answer}`;
            
            // Добавляем в ошибки
            errorsData.push({
                report: reportText,
                note: noteText,
                originalIndex: index
            });
            
            // Обновляем счетчик ошибок
            stats.errorsCount = errorsData.length;
            updateStats();
            
            // Удаляем из основной таблицы
            mainData.splice(index, 1);
            
            // Сохраняем и перерисовываем
            saveData();
            renderMainTable();
            renderErrorsTable();
            updateEmptyStates();
            
            // Юмористическое сообщение
            const jokes = [
                "Репорт перемещен в ошибки! Кто-то сегодня не выспался...",
                "Добавлено в ошибки! Надо же кому-то работать!",
                "Еще один проблемный репорт! Админы, соберитесь!",
                "Ошибка зафиксирована! Надеюсь, это не системная проблема..."
            ];
            showToast(jokes[Math.floor(Math.random() * jokes.length)]);
        }, 600);
    }
}

// Восстановление из ошибок
function restoreFromErrors(index) {
    if (index < 0 || index >= errorsData.length) return;
    
    const error = errorsData[index];
    
    // Парсим текст обратно в данные
    const match = error.report.match(REPORT_REGEX);
    if (!match) {
        showToast("Не удалось восстановить данные из этой ошибки.", false);
        return;
    }
    
    // Добавляем в основную таблицу
    mainData.push({
        admin: match[1],
        reporter: match[2],
        question: match[3].trim(),
        answer: match[4].trim(),
        note: '' // Очищаем примечание при восстановлении
    });
    
    // Удаляем из ошибок
    errorsData.splice(index, 1);
    
    // Обновляем счетчик ошибок
    stats.errorsCount = errorsData.length;
    updateStats();
    
    // Сохраняем и перерисовываем
    saveData();
    renderMainTable();
    renderErrorsTable();
    updateEmptyStates();
    
    showToast("Репорт восстановлен из ошибок! Дадим ему второй шанс!");
}

// Удаление ошибки
function deleteError(index) {
    if (index < 0 || index >= errorsData.length) return;
    
    // Удаляем из ошибок
    errorsData.splice(index, 1);
    
    // Обновляем счетчик ошибок
    stats.errorsCount = errorsData.length;
    updateStats();
    
    // Сохраняем и перерисовываем
    saveData();
    renderErrorsTable();
    updateEmptyStates();
    showToast("Хелпер красавчик, ответил без ошибок. Строка удалена 🎉");
}

