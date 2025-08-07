# 🚀 Deploy Chatwoot + WhatsApp Bot (Baileys) na AWS

## 📋 Visão Geral

Este guia detalha como fazer deploy de uma integração completa entre **Chatwoot** (CRM de atendimento) e um **Bot WhatsApp** usando Baileys na AWS de forma simples e segura.

### 🏗️ Arquitetura dos Projetos

#### 1. **Chatwoot** (CRM de Atendimento)
- **Tecnologia**: Ruby on Rails + PostgreSQL + Redis
- **Função**: Interface de atendimento, gestão de conversas e agentes
- **Porta**: 3000
- **Dependências**: PostgreSQL, Redis

#### 2. **WhatsApp Bot (Baileys)**
- **Tecnologia**: Node.js + Express + Baileys
- **Função**: Conexão com WhatsApp, automação e webhook
- **Portas**: 3002 (API), 4002 (QR Portal)
- **Integração**: API do Chatwoot via webhooks

---

## 🛠️ Pré-requisitos AWS

### 1. **Conta AWS Ativa**
- Acesso ao console AWS
- Cartão de crédito válido
- Conhecimento básico de EC2

### 2. **Serviços AWS Necessários**
- **EC2** (Elastic Compute Cloud) - Servidor virtual
- **Security Groups** - Firewall virtual
- **Elastic IP** - IP público fixo
- **Route 53** (opcional) - DNS personalizado

---

## 🚀 Passo a Passo - Deploy na AWS

### **ETAPA 1: Configuração da Instância EC2**

#### 1.1 Criar Instância EC2
```bash
# 1. Acesse o Console AWS → EC2 → Launch Instance

# 2. Configurações recomendadas:
- Nome: chatwoot-whatsapp-server
- OS: Ubuntu Server 22.04 LTS
- Tipo: t3.medium (2 vCPU, 4GB RAM)
- Storage: 30GB GP3
- Key Pair: Crie nova ou use existente
```

#### 1.2 Configurar Security Group
```bash
# Regras de Entrada (Inbound Rules):
- SSH (22): Seu IP público
- HTTP (80): 0.0.0.0/0
- HTTPS (443): 0.0.0.0/0
- Custom (3000): 0.0.0.0/0  # Chatwoot
- Custom (3002): 0.0.0.0/0  # Bot API
- Custom (4002): 0.0.0.0/0  # QR Portal
```

#### 1.3 Associar Elastic IP
```bash
# 1. EC2 → Elastic IPs → Allocate Elastic IP
# 2. Actions → Associate Elastic IP → Selecionar instância
# 3. Anote o IP público fixo
```

---

### **ETAPA 2: Preparação do Servidor**

#### 2.1 Conexão SSH
```bash
# Conectar na instância (substitua pelo seu IP e chave)
ssh -i "sua-chave.pem" ubuntu@SEU_IP_PUBLICO
```

#### 2.2 Atualização do Sistema
```bash
# Atualizar sistema
sudo apt update && sudo apt upgrade -y

# Instalar dependências básicas
sudo apt install -y curl wget git unzip software-properties-common
```

#### 2.3 Instalar Docker
```bash
# Instalar Docker
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh

# Adicionar usuário ao grupo docker
sudo usermod -aG docker ubuntu

# Instalar Docker Compose
sudo curl -L "https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
sudo chmod +x /usr/local/bin/docker-compose

# Reiniciar sessão
exit
# Conectar novamente via SSH
```

---

### **ETAPA 3: Deploy do Chatwoot**

#### 3.1 Clonar e Configurar Chatwoot
```bash
# Clonar repositório
cd /home/ubuntu
git clone https://github.com/chatwoot/chatwoot.git
cd chatwoot

# Copiar arquivo de ambiente
cp .env.example .env
```

#### 3.2 Configurar Variáveis de Ambiente (.env)
```bash
nano .env

# Configurações essenciais:
SECRET_KEY_BASE=$(openssl rand -hex 64)
FRONTEND_URL=http://SEU_IP_PUBLICO:3000
POSTGRES_PASSWORD=SuaSenhaSegura123
REDIS_PASSWORD=SuaRedisPass456
MAILER_SENDER_EMAIL=seu-email@dominio.com
ENABLE_ACCOUNT_SIGNUP=false
```

#### 3.3 Iniciar Chatwoot
```bash
# Subir serviços
docker-compose up -d

# Verificar se está rodando
docker-compose ps

# Criar usuário admin (aguarde 2-3 minutos)
docker-compose exec rails bundle exec rails db:chatwoot_accounts:create
```

#### 3.4 Acessar Chatwoot
```bash
# Abrir no navegador:
http://SEU_IP_PUBLICO:3000

# Criar conta de administrador
# Configurar primeira conta e usuário
```

---

### **ETAPA 4: Deploy do WhatsApp Bot**

#### 4.1 Clonar Bot WhatsApp
```bash
# Em nova pasta
cd /home/ubuntu
git clone SEU_REPOSITORIO_BOT whatsapp-bot
cd whatsapp-bot
```

#### 4.2 Configurar Variáveis (.env)
```bash
nano .env

# Configurações do bot:
CHATWOOT_ACCOUNT_ID=1
CHATWOOT_TOKEN=SEU_ACCESS_TOKEN_DO_CHATWOOT
CHATWOOT_ENDPOINT=http://chatwoot-rails-1:3000
PORT_BOT=3002
PHONE_NUMBER=+5511999999999
USE_PAIRING_CODE=false
TOKEN=sua_chave_secreta_aqui
```

#### 4.3 Configurar Docker Compose
```bash
# Editar docker-compose.yml
nano docker-compose.yml

# Ajustar networks para conectar com Chatwoot:
networks:
  default:
    external: true
    name: chatwoot_default
```

#### 4.4 Iniciar Bot WhatsApp
```bash
# Subir bot
docker-compose up -d

# Verificar logs
docker-compose logs -f
```

---

### **ETAPA 5: Configuração da Integração**

#### 5.1 Obter Access Token do Chatwoot
```bash
# 1. Acessar Chatwoot → Settings → Profile
# 2. Copiar "Access Token"
# 3. Atualizar .env do bot com o token
```

#### 5.2 Criar Canal API no Chatwoot
```bash
# 1. Chatwoot → Settings → Inboxes → Add Inbox
# 2. Selecionar "API"
# 3. Nome: "WhatsApp Bot"
# 4. Webhook URL: http://whatsapp-bot:3002/chatwoot
# 5. Salvar configurações
```

#### 5.3 Conectar WhatsApp
```bash
# 1. Acessar: http://SEU_IP_PUBLICO:4002/qr-portal
# 2. Escanear QR Code com WhatsApp
# 3. Aguardar confirmação da conexão
```

---

### **ETAPA 6: Configurações de Segurança**

#### 6.1 Configurar Firewall (UFW)
```bash
# Ativar firewall
sudo ufw enable

# Permitir conexões essenciais
sudo ufw allow ssh
sudo ufw allow 80
sudo ufw allow 443
sudo ufw allow 3000
sudo ufw allow 3002
sudo ufw allow 4002

# Verificar status
sudo ufw status
```

#### 6.2 Configurar SSL (Opcional - Let's Encrypt)
```bash
# Instalar Certbot
sudo apt install certbot

# Caso tenha domínio próprio
sudo certbot certonly --standalone -d seu-dominio.com

# Configurar renovação automática
sudo crontab -e
# Adicionar: 0 12 * * * /usr/bin/certbot renew --quiet
```

---

### **ETAPA 7: Monitoramento e Manutenção**

#### 7.1 Scripts de Monitoramento
```bash
# Criar script de backup
nano /home/ubuntu/backup.sh

#!/bin/bash
# Backup dos dados
docker exec chatwoot_postgres_1 pg_dump -U postgres chatwoot > backup_$(date +%Y%m%d).sql
docker exec chatwoot_redis_1 redis-cli BGSAVE

# Tornar executável
chmod +x backup.sh

# Agendar backup diário
sudo crontab -e
# Adicionar: 0 2 * * * /home/ubuntu/backup.sh
```

#### 7.2 Comandos Úteis
```bash
# Verificar status dos containers
docker ps -a

# Ver logs do Chatwoot
docker-compose -f /home/ubuntu/chatwoot/docker-compose.yml logs -f

# Ver logs do Bot
docker-compose -f /home/ubuntu/whatsapp-bot/docker-compose.yml logs -f

# Reiniciar serviços
docker-compose restart

# Atualizar aplicações
git pull && docker-compose up -d --build
```

---

## 📊 Custos Estimados AWS

### **Custos Mensais Aproximados**
- **EC2 t3.medium**: ~$30/mês
- **Storage 30GB**: ~$3/mês
- **Elastic IP**: ~$3.65/mês
- **Data Transfer**: ~$5-10/mês
- **Total**: ~$40-50/mês

### **Otimizações de Custo**
- Use **t3.small** para menor tráfego (~$15/mês)
- Configure **Auto Scaling** para demanda variável
- Use **Reserved Instances** para 1-3 anos (30-60% desconto)

---

## 🔧 Solução de Problemas

### **Problemas Comuns**

#### 1. **Chatwoot não inicia**
```bash
# Verificar logs
docker-compose logs rails

# Recriar banco
docker-compose down
docker volume rm chatwoot_postgres_data
docker-compose up -d
```

#### 2. **Bot não conecta WhatsApp**
```bash
# Limpar sessão
rm -rf .wwebjs_auth/
docker-compose restart

# Verificar QR Code
http://SEU_IP:4002/qr-portal
```

#### 3. **Webhook não funciona**
```bash
# Verificar conectividade
docker exec -it whatsapp-bot ping chatwoot-rails-1

# Testar endpoint
curl -X POST http://localhost:3002/chatwoot
```

#### 4. **Performance lenta**
```bash
# Aumentar recursos
# Alterar instância para t3.large
# Configurar swap
sudo fallocate -l 2G /swapfile
sudo chmod 600 /swapfile
sudo mkswap /swapfile
sudo swapon /swapfile
```

---

## 🎯 Próximos Passos

### **Melhorias Recomendadas**
1. **SSL/HTTPS**: Configurar certificados SSL
2. **Domínio**: Registrar domínio personalizado
3. **CDN**: Usar CloudFront para assets
4. **Backup**: Configurar backup automático no S3
5. **Monitoramento**: Implementar CloudWatch
6. **Load Balancer**: Para alta disponibilidade

### **Funcionalidades Extras**
1. **Multi-tenancy**: Múltiplas contas Chatwoot
2. **Bot Inteligente**: Integração com OpenAI/ChatGPT
3. **Analytics**: Dashboard de métricas
4. **Notificações**: SMS, Email, Push

---

## 📞 Suporte

Para dúvidas e suporte:
1. **Documentação Chatwoot**: https://chatwoot.com/docs
2. **Baileys GitHub**: https://github.com/whiskeysockets/baileys
3. **AWS Documentation**: https://docs.aws.amazon.com

---

## 🔐 Notas de Segurança

⚠️ **IMPORTANTE**:
- Mantenha tokens e senhas seguros
- Use senhas complexas para banco de dados
- Configure backup regular dos dados
- Monitore logs de acesso
- Atualize dependências regularmente

---

**✅ Agora você tem uma integração completa Chatwoot + WhatsApp rodando na AWS!**

Para suporte adicional, consulte a documentação oficial ou abra uma issue no repositório do projeto.