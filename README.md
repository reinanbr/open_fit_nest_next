# 🏋️ OpenFit — Rede Social Fitness

Plataforma social focada em fitness com feed de treinos, chat em tempo real, gamificação e upload de mídia.

| Camada | Stack |
|---|---|
| **Frontend** | Next.js 14 (App Router), TypeScript, Tailwind CSS, React Query, Zustand, Socket.io-client |
| **Backend** | NestJS 10, TypeScript, Prisma ORM, Passport JWT/Google, Socket.io, Bull Queue |
| **Infra** | PostgreSQL 16, Redis 7, MinIO (S3-compat), Docker Compose |

---

## Arquitetura

```
openfit/
├── backend/                  # NestJS API
│   ├── prisma/schema.prisma  # Modelos + enums
│   └── src/
│       ├── auth/             # JWT, Refresh Token, Google OAuth
│       ├── users/            # Perfil, follow/unfollow, busca
│       ├── feed/             # Posts, workouts, likes, comments
│       ├── chat/             # DM, WebSocket Gateway, typing
│       ├── ranking/          # Leaderboard (Redis sorted sets), badges, XP
│       ├── media/            # Upload S3, Bull queue video processing
│       ├── prisma/           # PrismaService (global)
│       ├── redis/            # RedisService (global)
│       └── common/           # Filters, interceptors, decorators
├── frontend/                 # Next.js App
│   └── src/
│       ├── app/
│       │   ├── (app)/        # Layout autenticado (feed, chat, ranking, profile)
│       │   ├── login/
│       │   └── register/
│       ├── components/       # Navbar, PostCard, Avatar, etc.
│       └── lib/              # api, socket, store, utils
├── docker-compose.yml
└── .env.example
```

---

## Pré-requisitos

- **Docker** & **Docker Compose** v2+
- **Node.js** ≥ 18 (para desenvolvimento local sem Docker)
- **pnpm** (recomendado) ou npm

---

## Quick Start (Docker)

```bash
# 1. Clone e entre no projeto
cd openfit

# 2. Copie as variáveis de ambiente
cp .env.example .env
# Edite .env com suas chaves (JWT_SECRET, GOOGLE_CLIENT_ID, etc.)

# 3. Suba tudo
docker compose up -d

# 4. Rode as migrations
docker compose exec backend npx prisma migrate dev --name init

# 5. Acesse
# Frontend: http://localhost:3000
# Backend:  http://localhost:4000/api/v1
# Swagger:  http://localhost:4000/api/docs
# MinIO:    http://localhost:9001  (admin / minioadmin123)
```

---

## Desenvolvimento Local

### Backend

```bash
cd backend
pnpm install

# Gere o Prisma Client
npx prisma generate

# Rode as migrations (precisa de Postgres rodando)
npx prisma migrate dev --name init

# Start em watch mode
pnpm run start:dev
```

### Frontend

```bash
cd frontend
pnpm install
pnpm run dev
```

---

## Variáveis de Ambiente

| Variável | Descrição | Exemplo |
|---|---|---|
| `DATABASE_URL` | Connection string Postgres | `postgresql://openfit:openfit@localhost:5432/openfit` |
| `REDIS_HOST` / `REDIS_PORT` | Redis | `localhost` / `6379` |
| `JWT_SECRET` | Secret para tokens JWT | `super-secret-key-change-me` |
| `JWT_REFRESH_SECRET` | Secret para refresh tokens | `another-secret-key` |
| `GOOGLE_CLIENT_ID` | Google OAuth Client ID | — |
| `GOOGLE_CLIENT_SECRET` | Google OAuth Secret | — |
| `S3_ENDPOINT` | Endpoint S3/MinIO | `http://localhost:9000` |
| `S3_ACCESS_KEY` / `S3_SECRET_KEY` | Credenciais S3 | `minioadmin` |
| `S3_BUCKET` | Nome do bucket | `openfit-media` |
| `S3_REGION` | Região (pode ser qualquer) | `us-east-1` |
| `FRONTEND_URL` | URL do frontend (CORS) | `http://localhost:3000` |

---

## Funcionalidades

### 🔐 Autenticação
- Registro com e-mail e senha (bcrypt)
- Login com JWT (access + refresh token)
- Google OAuth 2.0
- Refresh Token rotation
- Guard global com decorator `@Public()` para rotas abertas

### 📱 Feed
- Feed personalizado (posts de quem você segue)
- Feed explorar (posts públicos)
- Posts de texto e Posts de treino (com exercícios, duração, calorias)
- Likes, comentários, compartilhamentos
- Paginação por cursor (infinite scroll)
- Sistema de XP por treino (baseado em duração, intensidade, streak)

### 💬 Chat em Tempo Real
- Mensagens diretas (DM)
- WebSocket com Socket.io (autenticação JWT no handshake)
- Indicador de digitação
- Status online (via Redis)
- Notificações em tempo real

### 🏆 Gamificação & Ranking
- XP e streaks por treino
- Leaderboard global (Redis Sorted Sets — O(log N))
- Leaderboard de amigos
- Sistema de badges/conquistas (streak, quantidade, XP milestone)
- Estatísticas do usuário

### 📸 Mídia
- Upload via presigned URLs (S3/R2/MinIO)
- Processamento assíncrono de vídeo (Bull Queue)
- Geração de thumbnails
- Suporte a múltiplas mídias por post

### 👤 Perfil
- Perfil público com bio, avatar, cover
- Follow / Unfollow
- Contadores (seguidores, seguindo, posts)
- Busca de usuários

---

## API Endpoints (Swagger)

Acesse `http://localhost:4000/api/docs` para a documentação interativa completa.

### Resumo

| Módulo | Método | Rota | Descrição |
|---|---|---|---|
| Auth | POST | `/api/v1/auth/register` | Registrar |
| Auth | POST | `/api/v1/auth/login` | Login |
| Auth | POST | `/api/v1/auth/refresh` | Refresh token |
| Auth | POST | `/api/v1/auth/logout` | Logout |
| Auth | GET | `/api/v1/auth/google` | Google OAuth |
| Users | GET | `/api/v1/users/:username` | Perfil |
| Users | PATCH | `/api/v1/users/profile` | Atualizar perfil |
| Users | POST | `/api/v1/users/:username/follow` | Seguir |
| Users | DELETE | `/api/v1/users/:username/follow` | Deixar de seguir |
| Feed | GET | `/api/v1/feed` | Feed personalizado |
| Feed | GET | `/api/v1/feed/explore` | Feed explorar |
| Feed | POST | `/api/v1/feed/posts` | Criar post texto |
| Feed | POST | `/api/v1/feed/posts/workout` | Criar post treino |
| Feed | POST | `/api/v1/feed/posts/:id/like` | Curtir |
| Feed | DELETE | `/api/v1/feed/posts/:id/like` | Descurtir |
| Feed | GET | `/api/v1/feed/posts/:id/comments` | Comentários |
| Feed | POST | `/api/v1/feed/posts/:id/comments` | Comentar |
| Chat | GET | `/api/v1/chat/rooms` | Listar salas |
| Chat | POST | `/api/v1/chat/dm` | Criar/obter DM |
| Chat | GET | `/api/v1/chat/rooms/:id/messages` | Mensagens |
| Chat | POST | `/api/v1/chat/rooms/:id/messages` | Enviar mensagem |
| Ranking | GET | `/api/v1/ranking/leaderboard` | Leaderboard global |
| Ranking | GET | `/api/v1/ranking/leaderboard/friends` | Leaderboard amigos |
| Ranking | GET | `/api/v1/ranking/me` | Meu rank |
| Ranking | GET | `/api/v1/ranking/stats` | Minhas stats |
| Ranking | GET | `/api/v1/ranking/badges` | Minhas badges |
| Media | POST | `/api/v1/media/upload` | Solicitar upload |
| Media | POST | `/api/v1/media/:id/confirm` | Confirmar upload |

---

## WebSocket Events

| Evento | Direção | Payload |
|---|---|---|
| `join_room` | client → server | `{ roomId }` |
| `leave_room` | client → server | `{ roomId }` |
| `send_message` | client → server | `{ roomId, content }` |
| `new_message` | server → client | `Message` object |
| `typing` | client → server | `{ roomId }` |
| `user_typing` | server → client | `{ userId, username }` |
| `mark_read` | client → server | `{ roomId, messageId }` |
| `user_online` | server → client | `{ userId }` |
| `user_offline` | server → client | `{ userId }` |

---

## Modelos de Dados

Veja o schema completo em `backend/prisma/schema.prisma`. Principais entidades:

- **User** — perfil, XP, streak, auth
- **Follow** — relação many-to-many entre usuários
- **Post** — texto ou workout, com mídia
- **Workout** — exercícios, duração, calorias, tipo
- **Comment / Like / Share** — interações
- **ChatRoom / Message** — chat com membros
- **Badge / UserBadge** — conquistas
- **Notification** — notificações do sistema

---

## Licença

MIT
# open_fit_nest_next
