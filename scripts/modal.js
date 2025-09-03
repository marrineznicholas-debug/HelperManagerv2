// Функции для работы с модальными окнами
function initModals() {
    const statsBtn = document.getElementById('statsBtn');
    const keywordsBtn = document.getElementById('keywordsBtn');
    const statsOverlay = document.getElementById('statsOverlay');
    const keywordsOverlay = document.getElementById('keywordsOverlay');
    const closeModalButtons = document.querySelectorAll('.close-modal');
    const addKeywordBtn = document.getElementById('addKeywordBtn');
    const newKeywordInput = document.getElementById('newKeyword');
    const deleteByKeywordsBtn = document.getElementById('deleteByKeywordsBtn');
    
    // Обработчики модальных окон
    if (statsBtn && statsOverlay) {
        statsBtn.addEventListener('click', () => {
            statsOverlay.classList.add('active');
            updateStats();
        });
    }
    
    if (keywordsBtn && keywordsOverlay) {
        keywordsBtn.addEventListener('click', () => {
            keywordsOverlay.classList.add('active');
            renderKeywords();
        });
    }
    
    // Закрытие модальных окон
    closeModalButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.overlay').forEach(overlay => {
                overlay.classList.remove('active');
            });
        });
    });
    
    // Закрытие по клику на overlay
    document.querySelectorAll('.overlay').forEach(overlay => {
        overlay.addEventListener('click', (e) => {
            if (e.target === overlay) {
                overlay.classList.remove('active');
            }
        });
    });
    
    // Добавление ключевого слова
    if (addKeywordBtn && newKeywordInput) {
        addKeywordBtn.addEventListener('click', () => {
            const keyword = newKeywordInput.value.trim();
            if (keyword && !keywords.includes(keyword)) {
                keywords.push(keyword);
                saveKeywords();
                renderKeywords();
                newKeywordInput.value = '';
                showToast('Ключевое слово добавлено');
            } else if (keywords.includes(keyword)) {
                showToast('Это слово уже есть в списке', false);
            }
        });
    }
    
    // Удаление по ключевым словам
    if (deleteByKeywordsBtn) {
        deleteByKeywordsBtn.addEventListener('click', () => {
            if (keywords.length === 0) {
                showToast('Нет ключевых слов для удаления', false);
                return;
            }
            
            let deletedCount = 0;
            const remainingData = [];
            
            for (const item of mainData) {
                let shouldDelete = false;
                
                for (const keyword of keywords) {
                    if (
                        item.question.toLowerCase().includes(keyword.toLowerCase()) ||
                        item.answer.toLowerCase().includes(keyword.toLowerCase())
                    ) {
                        shouldDelete = true;
                        break;
                    }
                }
                
                if (shouldDelete) {
                    deletedCount++;
                } else {
                    remainingData.push(item);
                }
            }
            
            mainData = remainingData;
            stats.rowsDeleted += deletedCount;
            stats.totalProcessed += deletedCount;
            
            saveData();
            updateStats();
            renderMainTable();
            updateEmptyStates();
            
            showToast(`Удалено ${deletedCount} строк по ключевым словам`);
        });
    }
}

// Рендеринг ключевых слов
function renderKeywords() {
    const keywordList = document.getElementById('keywordList');
    if (!keywordList) return;
    
    keywordList.innerHTML = '';
    
    if (keywords.length === 0) {
        keywordList.innerHTML = '<p class="empty-message">Нет добавленных ключевых слов</p>';
        return;
    }
    
    keywords.forEach((keyword, index) => {
        const item = document.createElement('div');
        item.className = 'keyword-item';
        item.innerHTML = `
            <span>${keyword}</span>
            <div class="keyword-actions">
                <button class="delete-keyword" data-index="${index}">❌ Удалить</button>
            </div>
        `;
        keywordList.appendChild(item);
    });
    
    // Добавляем обработчики для удаления ключевых слов
    document.querySelectorAll('.delete-keyword').forEach(button => {
        button.addEventListener('click', function() {
            const index = parseInt(this.dataset.index);
            keywords.splice(index, 1);
            saveKeywords();
            renderKeywords();
            showToast('Ключевое слово удалено');
        });
    });
}