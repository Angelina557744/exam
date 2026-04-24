let currentIdea = '';

// ========== ЗАПРОС К СЕРВЕРУ (а не напрямую к API) ==========
async function askGigaChat() {
    const prompt = document.getElementById('prompt').value;
    if (!prompt) {
        alert('Напишите тему проекта!');
        return;
    }
    
    const loadingDiv = document.getElementById('loading');
    const responseDiv = document.getElementById('response');
    
    loadingDiv.style.display = 'block';
    responseDiv.innerHTML = '';
    document.getElementById('saveBtn').style.display = 'none';
    
    try {
        const response = await fetch('http://localhost:3000/api/gigachat', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ prompt: prompt })
        });
        
        const data = await response.json();
        
        if (data.success) {
            currentIdea = data.answer;
            responseDiv.innerHTML = data.answer.replace(/\n/g, '<br>');
            document.getElementById('saveBtn').style.display = 'block';
        } else {
            responseDiv.innerHTML = '❌ Ошибка сервера: ' + data.error;
        }
    } catch (error) {
        responseDiv.innerHTML = '❌ Сервер не запущен. Запустите: node server.js';
    }
    
    loadingDiv.style.display = 'none';
}

// ========== ОСТАЛЬНЫЕ ФУНКЦИИ (те же самые) ==========

function saveCurrentIdea() {
    if (!currentIdea) return;
    let favorites = JSON.parse(localStorage.getItem('favorites') || '[]');
    favorites.unshift({
        id: Date.now(),
        text: currentIdea,
        date: new Date().toLocaleString()
    });
    localStorage.setItem('favorites', JSON.stringify(favorites));
    alert('⭐ Идея сохранена!');
}

function randomTopic() {
    const topics = [
        "Веб-приложение для изучения английского",
        "Трекер полезных привычек",
        "Социальная сеть для художников",
        "Платформа для онлайн-курсов",
        "Игра на JavaScript",
        "Сервис поиска напарников"
    ];
    const random = topics[Math.floor(Math.random() * topics.length)];
    const topicDiv = document.getElementById('randomTopic');
    if (topicDiv) topicDiv.innerHTML = `<strong>${random}</strong><br><br>💡 Введите эту тему в GigaChat!`;
}

function saveName() {
    const name = document.getElementById('username').value;
    if (name) {
        localStorage.setItem('username', name);
        const greetingDiv = document.getElementById('greeting');
        if (greetingDiv) greetingDiv.innerHTML = `Привет, ${name}! 👋`;
    }
}

if (document.getElementById('greeting') && localStorage.getItem('username')) {
    document.getElementById('greeting').innerHTML = `Привет, ${localStorage.getItem('username')}! 👋`;
}

function loadFavorites() {
    const favs = JSON.parse(localStorage.getItem('favorites') || '[]');
    const container = document.getElementById('favoritesList');
    const countSpan = document.getElementById('count');
    
    if (countSpan) countSpan.innerText = favs.length + ' идей';
    
    if (!container) return;
    
    if (favs.length === 0) {
        container.innerHTML = '<p style="text-align:center; color:#666;">Нет сохранённых идей</p>';
        return;
    }
    
    container.innerHTML = favs.map(fav => `
        <div class="fav-item">
            <div>${fav.text.replace(/\n/g, '<br>')}<br><small style="color:#999;">${fav.date}</small></div>
            <button onclick="deleteFavorite(${fav.id})">Удалить</button>
        </div>
    `).join('');
}

function deleteFavorite(id) {
    let favs = JSON.parse(localStorage.getItem('favorites') || '[]');
    favs = favs.filter(f => f.id !== id);
    localStorage.setItem('favorites', JSON.stringify(favs));
    loadFavorites();
}

function clearAllFavorites() {
    if (confirm('Удалить всё?')) {
        localStorage.removeItem('favorites');
        loadFavorites();
    }
}

if (document.getElementById('favoritesList')) loadFavorites();