# Gabinete Virtual de Campanha — Protótipo

Mesma arquitetura do escritório virtual (Node + Socket.io + WebRTC), adaptada para um candidato interagir com eleitores. Feito para teste com poucos usuários, rodando no seu próprio notebook.

## O que tem no protótipo

- Mapa único com 5 salas: Recepção, Auditório Virtual (Q&A ao vivo com o candidato), Atendimento ao Eleitor, Sala de Imprensa, Gabinete do Candidato
- Entrada com nome, papel (Eleitor / Candidato / Equipe) e cor do avatar
- Movimentação (setas/WASD no PC, joystick no celular)
- Chat de texto por sala
- Áudio e vídeo ao vivo (WebRTC), mic/câmera desligados por padrão
- Emotes rápidos (👍👏❤️ etc.)
- Status "ausente" automático após 3 min sem atividade
- No Auditório: eleitores mandam perguntas, o candidato/equipe marca como respondida

Ainda não tem: imagens de avatar/móveis personalizadas (por enquanto são círculos com iniciais e salas coloridas), persistência em banco de dados (tudo é apagado ao reiniciar o servidor), moderação de chat.

## Como rodar no seu notebook

1. Instale as dependências (uma vez só):
   ```
   cd gabinete-virtual
   npm install
   ```

2. Suba o servidor:
   ```
   npm start
   ```
   ou, se quiser deixar rodando com PM2 (igual ao escritório virtual):
   ```
   pm2 start server.js --name gabinete-virtual
   ```
   Por padrão sobe na porta **3002** (o escritório virtual usa 3000, o Spellfire usa 3001 — assim não conflita).

3. Teste local: abra `http://localhost:3002` no navegador.

## Para os testadores acessarem de fora

Igual ao escritório virtual, o mais simples é um túnel do Cloudflare (não precisa conta):

```
cloudflared tunnel --url http://localhost:3002
```

Isso gera um link público temporário (tipo `https://algumacoisa.trycloudflare.com`) — mande esse link para as poucas pessoas que vão testar. Cada vez que você reiniciar o túnel o link muda (diferente do escritório virtual, que já tem o `tunnel-manager.js` atualizando o link sozinho — se este protótipo evoluir, dá pra montar a mesma automação depois).

## Próximos passos (se o teste for bem)

- Trocar os círculos por imagens de avatar e "móveis" das salas (mesmo esquema de PNGs do escritório virtual)
- Ajustar cores/nome do candidato em `public/config.json`
- Se o número de espectadores no Auditório crescer muito, trocar o vídeo P2P por transmissão (um fala, todos assistem) em vez de todos-para-todos
- Persistir perguntas do Q&A em arquivo/banco, hoje some ao reiniciar
- Automatizar deploy (Vercel para o front + tunnel-manager para o link), igual ao escritório virtual
