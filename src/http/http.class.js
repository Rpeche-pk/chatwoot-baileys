const express = require('express')
require('dotenv').config()
const cors = require('cors')
const {join} = require('path')
const {createReadStream} = require('fs')
const {wait, getRandomDelay,typingTime} = require('../util/delay.util');
const chalk = require('chalk');
const { black } = require('../util/blacklist.class');


/**
 * Esta clase esta relacionada con todo lo que tiene que ver
 * con un endpoint o rutas de express para tener un punto de entrada
 * externo y flexible
 */
class ServerHttp {
    app;
    port;

    constructor(_port = 4000){
        this.port = _port
    }

    /**
     * este es el controlador para mostar el qr code
     * @param {*} _ 
     * @param {*} res 
     */
    qrCtrl = (_, res) => {
        const pathQrImage = join(process.cwd(), `bot.qr.png`);
        
        try {
            const fileStream = createReadStream(pathQrImage);
            res.writeHead(200, { "Content-Type": "image/png" });
            fileStream.pipe(res);
            
            fileStream.on('error', (error) => {
                console.error('QR file error:', error.message);
                res.writeHead(404, { "Content-Type": "text/plain" });
                res.end('QR Code not available yet. Please wait...');
            });
        } catch (error) {
            console.error('QR controller error:', error.message);
            res.writeHead(404, { "Content-Type": "text/plain" });
            res.end('QR Code not available yet. Please wait...');
        }
    }

    /**
     * Portal dinâmico para QR Code com atualização automática
     * @param {*} req 
     * @param {*} res 
     */
    qrPortalCtrl = (req, res) => {
        const htmlContent = `
<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>WhatsApp Bot - QR Code</title>
    <style>
        body {
            margin: 0;
            padding: 20px;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            display: flex;
            justify-content: center;
            align-items: center;
            min-height: 100vh;
            color: white;
        }
        .container {
            text-align: center;
            background: rgba(255, 255, 255, 0.1);
            backdrop-filter: blur(10px);
            border-radius: 20px;
            padding: 40px;
            box-shadow: 0 25px 50px rgba(0, 0, 0, 0.25);
            max-width: 400px;
            width: 90%;
        }
        .qr-container {
            background: white;
            padding: 20px;
            border-radius: 15px;
            margin: 20px 0;
            box-shadow: 0 10px 30px rgba(0, 0, 0, 0.2);
        }
        #qr-image {
            width: 100%;
            height: auto;
            max-width: 300px;
            border-radius: 10px;
        }
        .status {
            font-size: 18px;
            margin: 15px 0;
            font-weight: 600;
        }
        .instructions {
            font-size: 14px;
            opacity: 0.9;
            margin-top: 20px;
            line-height: 1.5;
        }
        .loading {
            color: #ffd700;
        }
        .success {
            color: #00ff88;
        }
        .error {
            color: #ff6b6b;
        }
        .pulse {
            animation: pulse 2s infinite;
        }
        @keyframes pulse {
            0% { opacity: 1; }
            50% { opacity: 0.7; }
            100% { opacity: 1; }
        }
        .timer {
            font-size: 12px;
            opacity: 0.8;
            margin-top: 10px;
        }
    </style>
</head>
<body>
    <div class="container">
        <h1>📱 WhatsApp Bot</h1>
        <div class="status loading pulse" id="status">
            🔄 Carregando QR Code...
        </div>
        
        <div class="qr-container">
            <img id="qr-image" src="/scan-qr?t=${Date.now()}" alt="QR Code" onerror="handleImageError()">
        </div>
        
        <div class="instructions">
            <strong>📋 Como usar:</strong><br>
            1. Abra o WhatsApp no seu celular<br>
            2. Toque em "Dispositivos conectados"<br>
            3. Toque em "Conectar um dispositivo"<br>
            4. Escaneie este QR Code<br>
        </div>
        
        <div class="timer" id="timer">
            ⏱️ Próxima atualização em 60s
        </div>
    </div>

    <script>
        let countdown = 60;
        let countdownInterval;
        let refreshInterval;
        
        function updateQRCode() {
            const img = document.getElementById('qr-image');
            const status = document.getElementById('status');
            
            status.textContent = '🔄 Atualizando QR Code...';
            status.className = 'status loading pulse';
            
            // Add timestamp to prevent caching
            img.src = '/scan-qr?t=' + Date.now();
        }
        
        function handleImageError() {
            const status = document.getElementById('status');
            status.textContent = '⚠️ Erro ao carregar QR Code';
            status.className = 'status error';
        }
        
        function handleImageLoad() {
            const status = document.getElementById('status');
            status.textContent = '✅ QR Code atualizado - Escaneie agora!';
            status.className = 'status success';
        }
        
        function startCountdown() {
            const timer = document.getElementById('timer');
            countdown = 60;
            
            countdownInterval = setInterval(() => {
                countdown--;
                timer.textContent = \`⏱️ Próxima atualização em \${countdown}s\`;
                
                if (countdown <= 0) {
                    clearInterval(countdownInterval);
                    updateQRCode();
                    setTimeout(startCountdown, 2000); // Start new countdown after image loads
                }
            }, 1000);
        }
        
        // Set up image event listeners
        document.getElementById('qr-image').onload = handleImageLoad;
        document.getElementById('qr-image').onerror = handleImageError;
        
        // Start the auto-refresh cycle
        startCountdown();
        
        // Also refresh every 60 seconds as backup
        refreshInterval = setInterval(updateQRCode, 60000);
        
        // Initial load success
        document.getElementById('qr-image').onload();
    </script>
</body>
</html>`;
        
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end(htmlContent);
    }

    authenticate(req, res, next) {
        const authHeader = req.headers.authorization;
        if (!authHeader) {
            return res.status(401).send('Authorization header is required');
        }
        const token = authHeader.split(' ')[1];
        if (token !== process.env.TOKEN) {
            return res.status(403).send('Invalid token');
        }
        next();
    }

    removeBlackList = async (req,res) => {
        black.removeBlackList(req.body.phone);
        res.send('Uuario removida de la blacklist: ok')
    }

    addBlackList = async (req,res) => {
        black.addBlackList(req.body.phone);
        res.send('Usuario agregado a la blacklist: ok')
    }
    /**
     * Este el controlador del los enventos del Chatwoot
     * @param {*} req 
     * @param {*} res 
     */
    chatwootCtrl = async (req, res) => {
        const body = req.body;
        const attachments = body?.attachments
        const bot = req.bot;
        try {

            const mapperAttributes = body?.changed_attributes?.map((a) => Object.keys(a)).flat(2); //[ 'assignee_id', 'updated_at' ]
            

            /**
             * Esta funcion se encarga de agregar o remover el numero a la blacklist
             * eso quiere decir que podemos hacer que el chatbot responda o no
             * para que nos sirve, para evitar que el chatbot responda mientras
             * un agente humano esta escribiendo desde chatwoot
             * FUNCIONA: al asignar un asesor desde chatbot
             */
            if (body?.event === 'conversation_updated' && mapperAttributes.includes('assignee_id')) {
                const phone = body?.meta?.sender?.phone_number.replace('+', '')
                const idAssigned = body?.changed_attributes[0]?.assignee_id?.current_value ?? null
                console.log(chalk.bgCyan(`[BLACKLIST]`), chalk.green.bold(`${phone} - asesor ${idAssigned ?? 'sin asignar'}`));
                if(idAssigned){
                    console.log(chalk.bgCyan(`[BLACKLIST] ADD`), chalk.green.bold(`${phone}`));
                    bot.dynamicBlacklist.add(phone)
                }else{
                    console.log(chalk.bgCyan(`[BLACKLIST] REMOVE`), chalk.green.bold(`${phone}`));
                    bot.dynamicBlacklist.remove(phone)
                }
                res.send('ok')
                return
            }


            //todo pasa saber si cerre la conversación o no dejando un mensaje clave en el chatwoot
            // todo FUNCIONA: al cerrar una conversación desde chatwoot escribiendo #off es cuando empieza a responder el asesor humano
            // todo FUNCIONA: #on es cuando empieza a responder el chatbot
            if(body?.event === 'message_created'){
                if (body?.content === '#off') {
                    console.log(chalk.bgCyan(`[BLACKLIST] ADD PHONE`) , chalk.green.bold(`numero ${body?.conversation?.meta?.sender?.phone_number.replace('+', '')} removido de la blacklist`));
                    bot.dynamicBlacklist.remove(body?.conversation?.meta?.sender?.phone_number.replace('+', ''));
                    return
                }
                if (body?.content === '#on') {
                    console.log(chalk.bgCyan(`[BLACKLIST] REMOVE PHONE`), chalk.green.bold(`numero ${body?.conversation?.meta?.sender?.phone_number.replace('+', '')} agregado a la blacklist`));
                    bot.dynamicBlacklist.add(body?.conversation?.meta?.sender?.phone_number.replace('+', ''));
                    return
                }
            }

            /**
             * La parte que se encarga de determinar si un mensaje es enviado al whatsapp del cliente
             */
            const checkIfMessage = body?.private == false && body?.event == "message_created" && body?.message_type === "outgoing" && body?.conversation?.channel.includes("Channel::Api")
            if (checkIfMessage) {
                const phone = body.conversation?.meta?.sender?.phone_number.replace('+', '')
                const content = body?.content ?? '';
                const jid = `${phone}@s.whatsapp.net`

                const file = attachments?.length ? attachments[0] : null;
                if (file) {
                    await bot.providerClass.vendor.presenceSubscribe(jid);
                    await wait(getRandomDelay(700,500));
                    await bot.providerClass.vendor.sendPresenceUpdate("composing", jid);
                    await wait(getRandomDelay(980,800));
                    await bot.providerClass.vendor.sendPresenceUpdate("paused", jid);

                    await bot.providerClass.sendMedia(
                        `${phone}@s.whatsapp.net`,
                        file.data_url,
                        content,
                    );
                    console.log(chalk.green.bold(`<<<<[MENSAJE MULTIMEDIA ENVIADO DESDE CHAT WOOT]`),chalk.cyan(`📋 ${file.data_url}`));
                    res.send('ok')
                    return
                }
        


                /**
                 * esto envia un mensaje de texto al ws
                 */
                await bot.providerClass.vendor.presenceSubscribe(jid);
                await wait(getRandomDelay(750,500));
                await bot.providerClass.vendor.sendPresenceUpdate("composing", jid);
                console.log(chalk.cyan.bold(">>>>Tiempo de escritura"), typingTime(content));
                await wait(typingTime(content));
                await bot.providerClass.vendor.sendPresenceUpdate("paused", jid);
                await bot.providerClass.sendMessage(
                    `${phone}`,
                    content,
                    {}
                );
                console.log(chalk.green.bold(`<<<<[MENSAJE ENVIADO DESDE CHAT WOOT]`),chalk.cyan(`📋 ${content}`));
                //console.log(JSON.stringify(body));
                res.send('ok');
                return;
               
            }

            res.send('ok')
        } catch (error) {
            console.log(chalk.bgRed(`[ERROR ${error.name}]`),chalk.cyan.bold(error.message))
            return res.status(405).send('Error')
        }
    }

    /**
     * Incia tu server http sera encargador de injectar el instanciamiento del bot
     */
    initialization = (bot = undefined) => {
        if(!bot){
            throw new Error('DEBES_DE_PASAR_BOT')
        }
        this.app = express()
        this.app.use(cors())
        this.app.use(express.json())
        this.app.use(express.static('public'))

        this.app.use((req, _, next) => {
            req.bot = bot;
            next()
        })

        this.app.post(`/chatwoot`, this.chatwootCtrl)
        this.app.get(`/chatwoot`, (req, res) => {
            console.log('GET request to /chatwoot - webhook verification')
            res.send('Webhook endpoint is active')
        })
        this.app.get('/scan-qr',this.qrCtrl)
        this.app.get('/qr-portal', this.qrPortalCtrl)
        this.app.post('/remove',this.authenticate,this.removeBlackList)
        this.app.post('/add',this.authenticate,this.addBlackList)

        this.app.listen(this.port, () => {
            console.log(``)
            console.log(`🦮 http://localhost:${this.port}`)
            console.log(``)
        })
    }

}

module.exports = ServerHttp