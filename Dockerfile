FROM node:18-bullseye as bot

# Instalar FFmpeg para conversão de áudio
RUN apt-get update && apt-get install -y ffmpeg && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Copiar arquivos de dependência
COPY package*.json ./
RUN npm ci --only=production

# Copiar código fonte
COPY . .

# Criar diretórios necessários
RUN mkdir -p public bot_sessions

# Expor portas
EXPOSE 3002 4002

# Comando de inicialização
CMD ["npm", "start"]
