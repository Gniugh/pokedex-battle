const { exec, spawn } = require('child_process');
const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = 7788;
const SERVER_SCRIPT = './pokedex_server.js';

// 检查 Node.js 版本
const nodeVersion = process.version;
console.log(`Node.js 版本: ${nodeVersion}`);

// 检查服务器是否运行
function isServerRunning() {
    return new Promise((resolve) => {
        const req = http.request({
            hostname: 'localhost',
            port: PORT,
            path: '/',
            method: 'HEAD',
            timeout: 2000
        }, (res) => {
            resolve(true);
        });
        
        req.on('error', () => {
            resolve(false);
        });
        
        req.end();
    });
}

// 启动服务器
async function startServer() {
    const running = await isServerRunning();
    
    if (!running) {
        console.log('启动宝可梦图鉴服务器...');
        const server = spawn('node', [SERVER_SCRIPT], {
            detached: true,
            stdio: 'ignore'
        });
        server.unref();
        
        // 等待服务器启动
        await new Promise(resolve => setTimeout(resolve, 3000));
        console.log('服务器已启动');
    } else {
        console.log('服务器已在运行');
    }
    
    console.log(`访问地址: http://localhost:${PORT}`);
}

// 使用 PM2 或 forever 生产环境
if (process.env.NODE_ENV === 'production') {
    console.log('生产环境模式');
    startServer();
} else {
    startServer();
}