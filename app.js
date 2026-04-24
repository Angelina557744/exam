process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';

const http = require('http');
const https = require('https');
const url = require('url');
const fs = require('fs');
const path = require('path');

// ===== ТВОИ ДАННЫЕ (УЖЕ В ПРАВИЛЬНОМ ФОРМАТЕ) =====
const AUTH_KEY = 'MDE5ZDk3MzYtMmI4ZS03NGNmLTg4NGQtOThiNzg4MjcxOTdlOjM1OWI5ZTZiLTk0MWMtNGIxNS1hYzQwLWZmMmQ2ZWEyMWVlOQ==';

let authToken = null;
let tokenExpiry = 0;

function generateUUID() {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
        const r = Math.random() * 16 | 0;
        const v = c === 'x' ? r : (r & 0x3 | 0x8);
        return v.toString(16);
    });
}

function makeRequest(hostname, port, path, method, headers, body = null) {
    return new Promise((resolve, reject) => {
        const options = {
            hostname: hostname,
            port: port,
            path: path,
            method: method,
            headers: headers,
            rejectUnauthorized: false
        };
        
        const req = https.request(options, (res) => {
            let data = '';
            res.on('data', (chunk) => { data += chunk; });
            res.on('end', () => {
                try {
                    resolve(JSON.parse(data));
                } catch (e) {
                    resolve({ raw: data });
                }
            });
        });
        
        req.on('error', (error) => { reject(error); });
        if (body) req.write(body);
        req.end();
    });
}

async function getToken() {
    if (authToken && Date.now() < tokenExpiry) {
        return authToken;
    }
    
    // ИСПРАВЛЕНО: используем готовый AUTH_KEY, не кодируем повторно
    const headers = {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Accept': 'application/json',
        'RqUID': generateUUID(),
        'Authorization': `Basic ${AUTH_KEY}`
    };
    
    const postData = 'scope=GIGACHAT_API_PERS';
    headers['Content-Length'] = Buffer.byteLength(postData);
    
    const data = await makeRequest(
        'ngw.devices.sberbank.ru',
        9443,
        '/api/v2/oauth',
        'POST',
        headers,
        postData
    );
    
    if (data.access_token) {
        authToken = data.access_token;
        tokenExpiry = Date.now() + 30 * 60 * 1000;
        return authToken;
    } else {
        throw new Error('Ошибка: ' + JSON.stringify(data));
    }
}

const server = http.createServer(async (req, res) => {
    const parsedUrl = url.parse(req.url, true);
    
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    
    if (req.method === 'OPTIONS') {
        res.writeHead(200);
        res.end();
        return;
    }
    
    if (parsedUrl.pathname === '/api/gigachat' && req.method === 'POST') {
        let body = '';
        req.on('data', chunk => body += chunk);
        req.on('end', async () => {
            try {
                const { prompt } = JSON.parse(body);
                const token = await getToken();
                
                const postData = JSON.stringify({
                    model: "GigaChat",
                    messages: [
                        { role: "system", content: "Ты эксперт по веб-разработке. Предлагай конкретные проекты." },
                        { role: "user", content: `Придумай идею для веб-проекта на тему: ${prompt}. Дай название, описание и технологии.` }
                    ],
                    temperature: 0.7,
                    max_tokens: 1000
                });
                
                const headers = {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`,
                    'Content-Length': Buffer.byteLength(postData)
                };
                
                const data = await makeRequest(
                    'gigachat.devices.sberbank.ru',
                    443,
                    '/api/v1/chat/completions',
                    'POST',
                    headers,
                    postData
                );
                
                let answer = data.choices?.[0]?.message?.content || 'Не удалось получить ответ';
                res.writeHead(200, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ success: true, answer: answer }));
                
            } catch (error) {
                res.writeHead(200, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ success: false, error: error.message }));
            }
        });
        return;
    }
    
    // Отдача файлов
    let filePath = '.' + parsedUrl.pathname;
    if (filePath === './') filePath = './index.html';
    
    const extname = path.extname(filePath);
    const contentType = {
        '.html': 'text/html',
        '.css': 'text/css',
        '.js': 'application/javascript'
    }[extname] || 'text/plain';
    
    fs.readFile(filePath, (err, content) => {
        if (err) {
            res.writeHead(404);
            res.end('File not found');
        } else {
            res.writeHead(200, { 'Content-Type': contentType });
            res.end(content);
        }
    });
});

server.listen(3000, () => {
    console.log('✅ Сервер: http://localhost:3000');
});