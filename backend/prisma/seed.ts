// ══════════════════════════════════════════════════════════
// OpenFit — Seed de dados de exemplo
// ══════════════════════════════════════════════════════════
import { PrismaClient, PostType, WorkoutType, BadgeCategory, MessageType, NotificationType } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import Redis from 'ioredis';

const prisma = new PrismaClient();
const redis = new Redis({
  host: process.env.REDIS_HOST ?? 'localhost',
  port: Number(process.env.REDIS_PORT ?? 6379),
  password: process.env.REDIS_PASSWORD || undefined,
});

// ─── Helpers ────────────────────────────────────────────

const hash = (pwd: string) => bcrypt.hash(pwd, 10);

const daysAgo = (n: number) => {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d;
};

// ─── Dados de usuários ──────────────────────────────────

const usersData = [
  {
    username: 'ana_fit',
    displayName: 'Ana Oliveira',
    email: 'ana@openfit.dev',
    password: 'Senha123!',
    bio: '🏋️ CrossFit addict | Nutricionista | Personal trainer',
    xp: 4200,
    level: 9,
    currentStreak: 14,
    longestStreak: 30,
  },
  {
    username: 'carlos_run',
    displayName: 'Carlos Silva',
    email: 'carlos@openfit.dev',
    password: 'Senha123!',
    bio: '🏃 Maratonista | 42km não é suficiente',
    xp: 3100,
    level: 7,
    currentStreak: 7,
    longestStreak: 22,
  },
  {
    username: 'julia_yogini',
    displayName: 'Julia Costa',
    email: 'julia@openfit.dev',
    password: 'Senha123!',
    bio: '🧘 Yoga & mindfulness | Professor certificado',
    xp: 2800,
    level: 6,
    currentStreak: 21,
    longestStreak: 45,
  },
  {
    username: 'marcos_strong',
    displayName: 'Marcos Pereira',
    email: 'marcos@openfit.dev',
    password: 'Senha123!',
    bio: '💪 Powerlifter | PR: 200kg no agachamento',
    xp: 5500,
    level: 11,
    currentStreak: 5,
    longestStreak: 60,
  },
  {
    username: 'bia_swim',
    displayName: 'Beatriz Santos',
    email: 'bia@openfit.dev',
    password: 'Senha123!',
    bio: '🏊 Natação competitiva | Triatleta em formação',
    xp: 3800,
    level: 8,
    currentStreak: 10,
    longestStreak: 28,
  },
];

// ─── Badges ─────────────────────────────────────────────

const badgesData = [
  {
    name: 'Primeira Semana',
    description: 'Completou 7 dias consecutivos de treino',
    iconUrl: 'https://cdn.openfit.dev/badges/streak-7.png',
    category: BadgeCategory.STREAK,
    requirement: 7,
    xpReward: 200,
  },
  {
    name: 'Mês Completo',
    description: 'Completou 30 dias consecutivos de treino',
    iconUrl: 'https://cdn.openfit.dev/badges/streak-30.png',
    category: BadgeCategory.STREAK,
    requirement: 30,
    xpReward: 1000,
  },
  {
    name: 'Iniciante',
    description: 'Realizou 10 treinos registrados',
    iconUrl: 'https://cdn.openfit.dev/badges/workout-10.png',
    category: BadgeCategory.WORKOUT_COUNT,
    requirement: 10,
    xpReward: 300,
  },
  {
    name: 'Atleta',
    description: 'Realizou 50 treinos registrados',
    iconUrl: 'https://cdn.openfit.dev/badges/workout-50.png',
    category: BadgeCategory.WORKOUT_COUNT,
    requirement: 50,
    xpReward: 800,
  },
  {
    name: 'Primeiro Nível',
    description: 'Atingiu 1000 XP',
    iconUrl: 'https://cdn.openfit.dev/badges/xp-1000.png',
    category: BadgeCategory.XP_MILESTONE,
    requirement: 1000,
    xpReward: 100,
  },
  {
    name: 'Guru do Fitness',
    description: 'Atingiu 5000 XP',
    iconUrl: 'https://cdn.openfit.dev/badges/xp-5000.png',
    category: BadgeCategory.XP_MILESTONE,
    requirement: 5000,
    xpReward: 500,
  },
  {
    name: 'Social Butterfly',
    description: 'Conseguiu 10 seguidores',
    iconUrl: 'https://cdn.openfit.dev/badges/social-10.png',
    category: BadgeCategory.SOCIAL,
    requirement: 10,
    xpReward: 150,
  },
  {
    name: 'Fundador',
    description: 'Um dos primeiros membros do OpenFit',
    iconUrl: 'https://cdn.openfit.dev/badges/founder.png',
    category: BadgeCategory.SPECIAL,
    requirement: 0,
    xpReward: 500,
  },
];

// ════════════════════════════════════════════════════════
// MAIN
// ════════════════════════════════════════════════════════

async function main() {
  console.log('🌱 Iniciando seed...\n');

  // ── Limpar dados existentes (ordem correta p/ constraints) ──
  await prisma.notification.deleteMany();
  await prisma.message.deleteMany();
  await prisma.chatRoomMember.deleteMany();
  await prisma.chatRoom.deleteMany();
  await prisma.userBadge.deleteMany();
  await prisma.badge.deleteMany();
  await prisma.workoutExercise.deleteMany();
  await prisma.workout.deleteMany();
  await prisma.share.deleteMany();
  await prisma.like.deleteMany();
  await prisma.comment.deleteMany();
  await prisma.postMedia.deleteMany();
  await prisma.post.deleteMany();
  await prisma.follow.deleteMany();
  await prisma.user.deleteMany();
  await redis.del('leaderboard:global');
  console.log('🗑️  Dados anteriores removidos\n');

  // ── Criar usuários ───────────────────────────────────
  const users: Record<string, any> = {};

  for (const u of usersData) {
    const passwordHash = await hash(u.password);
    const user = await prisma.user.create({
      data: {
        email: u.email,
        username: u.username,
        displayName: u.displayName,
        passwordHash,
        bio: u.bio,
        xp: u.xp,
        level: u.level,
        currentStreak: u.currentStreak,
        longestStreak: u.longestStreak,
        lastWorkoutAt: daysAgo(1),
        createdAt: daysAgo(60),
      },
    });
    users[u.username] = user;
    await redis.zadd('leaderboard:global', u.xp, user.id);
    console.log(`✅ Usuário: @${u.username}  (${u.xp} XP)`);
  }

  // ── Seguir relações ───────────────────────────────────
  const follows = [
    ['ana_fit', 'carlos_run'],
    ['ana_fit', 'julia_yogini'],
    ['ana_fit', 'marcos_strong'],
    ['carlos_run', 'ana_fit'],
    ['carlos_run', 'bia_swim'],
    ['julia_yogini', 'ana_fit'],
    ['julia_yogini', 'bia_swim'],
    ['marcos_strong', 'ana_fit'],
    ['marcos_strong', 'carlos_run'],
    ['bia_swim', 'carlos_run'],
    ['bia_swim', 'julia_yogini'],
    ['bia_swim', 'marcos_strong'],
  ];

  for (const [follower, following] of follows) {
    await prisma.follow.create({
      data: {
        followerId: users[follower].id,
        followingId: users[following].id,
        createdAt: daysAgo(Math.floor(Math.random() * 30) + 5),
      },
    });
  }
  console.log(`\n✅ ${follows.length} relações de follow criadas`);

  // ── Badges ───────────────────────────────────────────
  const badges: Record<string, any> = {};
  for (const b of badgesData) {
    const badge = await prisma.badge.create({ data: b });
    badges[b.name] = badge;
  }
  console.log(`✅ ${badgesData.length} badges criadas`);

  // Atribuir badges aos usuários
  await prisma.userBadge.createMany({
    data: [
      { userId: users['ana_fit'].id,      badgeId: badges['Fundador'].id,          earnedAt: daysAgo(55) },
      { userId: users['ana_fit'].id,      badgeId: badges['Primeira Semana'].id,   earnedAt: daysAgo(45) },
      { userId: users['ana_fit'].id,      badgeId: badges['Mês Completo'].id,      earnedAt: daysAgo(30) },
      { userId: users['ana_fit'].id,      badgeId: badges['Primeiro Nível'].id,    earnedAt: daysAgo(50) },
      { userId: users['carlos_run'].id,   badgeId: badges['Fundador'].id,          earnedAt: daysAgo(55) },
      { userId: users['carlos_run'].id,   badgeId: badges['Primeira Semana'].id,   earnedAt: daysAgo(40) },
      { userId: users['carlos_run'].id,   badgeId: badges['Iniciante'].id,         earnedAt: daysAgo(35) },
      { userId: users['julia_yogini'].id, badgeId: badges['Fundador'].id,          earnedAt: daysAgo(55) },
      { userId: users['julia_yogini'].id, badgeId: badges['Primeira Semana'].id,   earnedAt: daysAgo(42) },
      { userId: users['julia_yogini'].id, badgeId: badges['Mês Completo'].id,      earnedAt: daysAgo(20) },
      { userId: users['marcos_strong'].id, badgeId: badges['Fundador'].id,         earnedAt: daysAgo(55) },
      { userId: users['marcos_strong'].id, badgeId: badges['Guru do Fitness'].id,  earnedAt: daysAgo(10) },
      { userId: users['marcos_strong'].id, badgeId: badges['Atleta'].id,           earnedAt: daysAgo(15) },
      { userId: users['bia_swim'].id,     badgeId: badges['Fundador'].id,          earnedAt: daysAgo(55) },
      { userId: users['bia_swim'].id,     badgeId: badges['Primeira Semana'].id,   earnedAt: daysAgo(38) },
      { userId: users['bia_swim'].id,     badgeId: badges['Social Butterfly'].id,  earnedAt: daysAgo(25) },
    ],
  });
  console.log('✅ Badges atribuídas aos usuários\n');

  // ── Posts e Workouts ────────────────────────────────
  const posts: any[] = [];

  // Ana — post de texto
  const p1 = await prisma.post.create({
    data: {
      authorId: users['ana_fit'].id,
      content: '💪 Semana 14 de streak! Para quem está começando: consistência > intensidade. Não precisa ser perfeito, precisa ser consistente. #OpenFit #Fitness',
      type: PostType.TEXT,
      likesCount: 12,
      commentsCount: 3,
      createdAt: daysAgo(3),
    },
  });
  posts.push(p1);

  // Ana — post de treino
  const p2workout = await prisma.post.create({
    data: {
      authorId: users['ana_fit'].id,
      content: '🔥 Treino de pernas destruído! Agachamento novo PR hoje. Dói agora mas vale cada gota de suor.',
      type: PostType.WORKOUT,
      likesCount: 18,
      commentsCount: 5,
      createdAt: daysAgo(7),
    },
  });
  posts.push(p2workout);

  await prisma.workout.create({
    data: {
      userId: users['ana_fit'].id,
      postId: p2workout.id,
      title: 'Treino de Pernas — Força',
      description: 'Foco em quadríceps e glúteos. PR no agachamento!',
      duration: 70,
      calories: 540,
      xpEarned: 150,
      type: WorkoutType.STRENGTH,
      createdAt: daysAgo(7),
      exercises: {
        createMany: {
          data: [
            { name: 'Agachamento Livre',   sets: 5, reps: 5,  weight: 80, order: 1 },
            { name: 'Leg Press 45°',       sets: 4, reps: 12, weight: 160, order: 2 },
            { name: 'Cadeira Extensora',   sets: 3, reps: 15, weight: 50,  order: 3 },
            { name: 'Stiff',               sets: 4, reps: 10, weight: 60,  order: 4 },
            { name: 'Panturrilha em pé',   sets: 4, reps: 20, weight: 70,  order: 5 },
          ],
        },
      },
    },
  });

  // Carlos — corrida
  const p3workout = await prisma.post.create({
    data: {
      authorId: users['carlos_run'].id,
      content: '🏃 21km de treino hoje. Pace médio 5:02/km. Preparação para a maratona de SP em dois meses. Vamos lá! #Running #Maratona',
      type: PostType.WORKOUT,
      likesCount: 22,
      commentsCount: 7,
      createdAt: daysAgo(1),
    },
  });
  posts.push(p3workout);

  await prisma.workout.create({
    data: {
      userId: users['carlos_run'].id,
      postId: p3workout.id,
      title: 'Meia Maratona de Treino',
      description: '21km ritmo moderado, preparação para prova.',
      duration: 105,
      calories: 1050,
      xpEarned: 200,
      type: WorkoutType.CARDIO,
      createdAt: daysAgo(1),
      exercises: {
        createMany: {
          data: [
            { name: 'Corrida contínua', duration: 6300, order: 1 }, // 105min em segundos
          ],
        },
      },
    },
  });

  // Julia — yoga
  const p4workout = await prisma.post.create({
    data: {
      authorId: users['julia_yogini'].id,
      content: '🧘 Prática de Ashtanga esta manhã. 21 dias consecutivos! Cada dia a pose do escorpião fica um pouquinho mais estável. Gratidão 🙏 #Yoga #Mindfulness',
      type: PostType.WORKOUT,
      likesCount: 31,
      commentsCount: 9,
      createdAt: daysAgo(2),
    },
  });
  posts.push(p4workout);

  await prisma.workout.create({
    data: {
      userId: users['julia_yogini'].id,
      postId: p4workout.id,
      title: 'Ashtanga Yoga — Prática Completa',
      description: 'Série completa com foco em equilíbrio invertido.',
      duration: 75,
      calories: 270,
      xpEarned: 120,
      type: WorkoutType.FLEXIBILITY,
      createdAt: daysAgo(2),
      exercises: {
        createMany: {
          data: [
            { name: 'Surya Namaskar A',   sets: 5, order: 1 },
            { name: 'Surya Namaskar B',   sets: 3, order: 2 },
            { name: 'Sequência em pé',    duration: 1200, order: 3 },
            { name: 'Sequência sentada',  duration: 1500, order: 4 },
            { name: 'Inversões e savasana', duration: 900, order: 5 },
          ],
        },
      },
    },
  });

  // Marcos — powerlifting
  const p5workout = await prisma.post.create({
    data: {
      authorId: users['marcos_strong'].id,
      content: '🏋️ NOVO PR! 205kg no agachamento. Quase dois anos de treino dedicado pra chegar aqui. Para quem duvida: é possível. Trabalho e técnica. #Powerlifting #PR',
      type: PostType.WORKOUT,
      likesCount: 45,
      commentsCount: 14,
      createdAt: daysAgo(5),
    },
  });
  posts.push(p5workout);

  await prisma.workout.create({
    data: {
      userId: users['marcos_strong'].id,
      postId: p5workout.id,
      title: 'Dia de PR — Squat',
      description: 'Sessão de teste de novo recorde pessoal.',
      duration: 90,
      calories: 600,
      xpEarned: 250,
      type: WorkoutType.STRENGTH,
      createdAt: daysAgo(5),
      exercises: {
        createMany: {
          data: [
            { name: 'Agachamento Livre (aquecimento)', sets: 3, reps: 5,  weight: 100, order: 1 },
            { name: 'Agachamento Livre (trabalho)',    sets: 3, reps: 3,  weight: 180, order: 2 },
            { name: 'Agachamento Livre (PR)',          sets: 1, reps: 1,  weight: 205, order: 3 },
            { name: 'Front Squat',                     sets: 3, reps: 8,  weight: 100, order: 4 },
            { name: 'Good Morning',                    sets: 3, reps: 10, weight: 60,  order: 5 },
          ],
        },
      },
    },
  });

  // Beatriz — natação
  const p6workout = await prisma.post.create({
    data: {
      authorId: users['bia_swim'].id,
      content: '🏊 3.800m de natação hoje + 1h de bike. Triathlon training na veia! Cansada mas feliz. #Triathlon #Swimming #Cycling',
      type: PostType.WORKOUT,
      likesCount: 27,
      commentsCount: 6,
      createdAt: daysAgo(4),
    },
  });
  posts.push(p6workout);

  await prisma.workout.create({
    data: {
      userId: users['bia_swim'].id,
      postId: p6workout.id,
      title: 'Treino Duplo — Natação + Bike',
      description: 'Simulação distância Ironman: swim + bike.',
      duration: 135,
      calories: 980,
      xpEarned: 230,
      type: WorkoutType.SPORTS,
      createdAt: daysAgo(4),
      exercises: {
        createMany: {
          data: [
            { name: 'Crawl (warm up)',      duration: 600,  order: 1 },
            { name: 'Crawl (intervalado)',  duration: 3000, order: 2 },
            { name: 'Crawl (cool down)',    duration: 600,  order: 3 },
            { name: 'Ciclismo em estrada',  duration: 3600, order: 4 },
          ],
        },
      },
    },
  });

  // Post de texto extra
  const p7 = await prisma.post.create({
    data: {
      authorId: users['carlos_run'].id,
      content: 'Dica de corrida: nunca aumente o volume semanal mais de 10%. A regra dos 10% salvou meu joelho. Lesão = treino perdido. #RunningTips',
      type: PostType.TEXT,
      likesCount: 19,
      commentsCount: 4,
      createdAt: daysAgo(8),
    },
  });
  posts.push(p7);

  const p8 = await prisma.post.create({
    data: {
      authorId: users['julia_yogini'].id,
      content: 'Lembrete gentil: descanso também é parte do treino. O corpo cresce quando descansa, não durante o esforço. Cuide de você 💚 #Recovery #Wellness',
      type: PostType.TEXT,
      likesCount: 38,
      commentsCount: 11,
      createdAt: daysAgo(10),
    },
  });
  posts.push(p8);

  console.log(`✅ ${posts.length} posts + workouts criados`);

  // ── Likes ────────────────────────────────────────────
  const likeData = [
    { postId: p1.id, userId: users['carlos_run'].id },
    { postId: p1.id, userId: users['julia_yogini'].id },
    { postId: p1.id, userId: users['marcos_strong'].id },
    { postId: p2workout.id, userId: users['carlos_run'].id },
    { postId: p2workout.id, userId: users['bia_swim'].id },
    { postId: p3workout.id, userId: users['ana_fit'].id },
    { postId: p3workout.id, userId: users['julia_yogini'].id },
    { postId: p3workout.id, userId: users['marcos_strong'].id },
    { postId: p4workout.id, userId: users['ana_fit'].id },
    { postId: p4workout.id, userId: users['carlos_run'].id },
    { postId: p4workout.id, userId: users['bia_swim'].id },
    { postId: p5workout.id, userId: users['ana_fit'].id },
    { postId: p5workout.id, userId: users['carlos_run'].id },
    { postId: p5workout.id, userId: users['julia_yogini'].id },
    { postId: p5workout.id, userId: users['bia_swim'].id },
    { postId: p6workout.id, userId: users['ana_fit'].id },
    { postId: p6workout.id, userId: users['carlos_run'].id },
    { postId: p7.id, userId: users['ana_fit'].id },
    { postId: p7.id, userId: users['bia_swim'].id },
    { postId: p8.id, userId: users['ana_fit'].id },
    { postId: p8.id, userId: users['carlos_run'].id },
    { postId: p8.id, userId: users['marcos_strong'].id },
    { postId: p8.id, userId: users['bia_swim'].id },
  ];

  await prisma.like.createMany({ data: likeData });
  console.log(`✅ ${likeData.length} likes criados`);

  // ── Comentários ─────────────────────────────────────
  const commentData = [
    { postId: p2workout.id, authorId: users['carlos_run'].id,   content: 'PR no agachamento! Que força, Ana 🔥',         createdAt: daysAgo(7) },
    { postId: p2workout.id, authorId: users['marcos_strong'].id, content: 'Qual foi o peso do PR? Bora comparar 😄',     createdAt: daysAgo(7) },
    { postId: p2workout.id, authorId: users['bia_swim'].id,     content: 'Inspiração pura! Me motiva demais ver isso',    createdAt: daysAgo(6) },
    { postId: p3workout.id, authorId: users['ana_fit'].id,      content: 'Pace incrível! Você vai arrasar na maratona 🏃', createdAt: daysAgo(1) },
    { postId: p3workout.id, authorId: users['bia_swim'].id,     content: 'Vou pedir dicas de treino pra você antes da minha prova!', createdAt: daysAgo(1) },
    { postId: p4workout.id, authorId: users['ana_fit'].id,      content: '21 dias! Você é minha inspiração Julia ✨',     createdAt: daysAgo(2) },
    { postId: p4workout.id, authorId: users['bia_swim'].id,     content: 'Quero aprender a pose do escorpião. Me ensina?', createdAt: daysAgo(2) },
    { postId: p5workout.id, authorId: users['ana_fit'].id,      content: 'INCRÍVEL! 205kg é muito absurdo 💪💪',          createdAt: daysAgo(5) },
    { postId: p5workout.id, authorId: users['carlos_run'].id,   content: 'Cara, que PR histórico! Parabéns demais!',      createdAt: daysAgo(5) },
    { postId: p5workout.id, authorId: users['julia_yogini'].id, content: 'Força e dedicação. Você é incrível Marcos!',   createdAt: daysAgo(4) },
    { postId: p7.id,        authorId: users['ana_fit'].id,      content: 'Regra de ouro! Aprendi isso da pior forma 😅', createdAt: daysAgo(8) },
    { postId: p8.id,        authorId: users['marcos_strong'].id, content: 'Lembrete que eu precisava hoje. Obrigado Julia', createdAt: daysAgo(10) },
    { postId: p8.id,        authorId: users['carlos_run'].id,   content: 'Salvei esse post. Muito importante 🙏',         createdAt: daysAgo(9) },
  ];

  await prisma.comment.createMany({ data: commentData });
  console.log(`✅ ${commentData.length} comentários criados`);

  // ── Chat rooms ──────────────────────────────────────

  // DM: Ana ↔ Carlos
  const room1 = await prisma.chatRoom.create({
    data: {
      isGroup: false,
      createdAt: daysAgo(20),
      members: {
        createMany: {
          data: [
            { userId: users['ana_fit'].id },
            { userId: users['carlos_run'].id },
          ],
        },
      },
    },
  });

  // DM: Ana ↔ Marcos
  const room2 = await prisma.chatRoom.create({
    data: {
      isGroup: false,
      createdAt: daysAgo(15),
      members: {
        createMany: {
          data: [
            { userId: users['ana_fit'].id },
            { userId: users['marcos_strong'].id },
          ],
        },
      },
    },
  });

  // Grupo: OpenFit Squad
  const room3 = await prisma.chatRoom.create({
    data: {
      isGroup: true,
      name: 'OpenFit Squad 🏋️',
      createdAt: daysAgo(30),
      members: {
        createMany: {
          data: [
            { userId: users['ana_fit'].id },
            { userId: users['carlos_run'].id },
            { userId: users['julia_yogini'].id },
            { userId: users['marcos_strong'].id },
            { userId: users['bia_swim'].id },
          ],
        },
      },
    },
  });

  // Mensagens DM Ana ↔ Carlos
  await prisma.message.createMany({
    data: [
      { roomId: room1.id, senderId: users['ana_fit'].id,    receiverId: users['carlos_run'].id,   content: 'Oi Carlos! Vi seu post da corrida. Impressionante!', type: MessageType.TEXT, readAt: daysAgo(1), createdAt: daysAgo(1) },
      { roomId: room1.id, senderId: users['carlos_run'].id, receiverId: users['ana_fit'].id,      content: 'Oi Ana! Obrigado haha. Vi que você fez PR no agachamento também!', type: MessageType.TEXT, readAt: daysAgo(1), createdAt: daysAgo(1) },
      { roomId: room1.id, senderId: users['ana_fit'].id,    receiverId: users['carlos_run'].id,   content: 'Sim! 80kg. Meta é chegar nos 90 até o fim do mês 💪', type: MessageType.TEXT, readAt: null, createdAt: daysAgo(1) },
    ],
  });

  // Mensagens DM Ana ↔ Marcos
  await prisma.message.createMany({
    data: [
      { roomId: room2.id, senderId: users['marcos_strong'].id, receiverId: users['ana_fit'].id,  content: 'Ana, você ainda treina CrossFit ou só musculação agora?', type: MessageType.TEXT, readAt: daysAgo(3), createdAt: daysAgo(4) },
      { roomId: room2.id, senderId: users['ana_fit'].id,       receiverId: users['marcos_strong'].id, content: 'Comecei a misturar os dois! CrossFit 3x na semana e musculação 2x.', type: MessageType.TEXT, readAt: daysAgo(3), createdAt: daysAgo(3) },
      { roomId: room2.id, senderId: users['marcos_strong'].id, receiverId: users['ana_fit'].id,  content: 'Interessante! Notou diferença no condicionamento?', type: MessageType.TEXT, readAt: null, createdAt: daysAgo(3) },
    ],
  });

  // Mensagens no grupo
  await prisma.message.createMany({
    data: [
      { roomId: room3.id, senderId: users['ana_fit'].id,      content: 'Bom dia squad! Quem treinou hoje? 🌅', type: MessageType.TEXT, createdAt: daysAgo(0) },
      { roomId: room3.id, senderId: users['carlos_run'].id,   content: 'Eu! 10km de manhã cedo ✅', type: MessageType.TEXT, createdAt: daysAgo(0) },
      { roomId: room3.id, senderId: users['julia_yogini'].id, content: 'Eu fiz yoga às 6h 🧘‍♀️', type: MessageType.TEXT, createdAt: daysAgo(0) },
      { roomId: room3.id, senderId: users['marcos_strong'].id, content: 'Só assisto por hoje... dia de descanso ativo 😅', type: MessageType.TEXT, createdAt: daysAgo(0) },
      { roomId: room3.id, senderId: users['bia_swim'].id,     content: 'Piscina às 7h! Água estava gelada mas valeu 🏊', type: MessageType.TEXT, createdAt: daysAgo(0) },
    ],
  });

  console.log('✅ 3 chat rooms + mensagens criadas');

  // ── Notificações ────────────────────────────────────
  await prisma.notification.createMany({
    data: [
      {
        userId: users['ana_fit'].id,
        type: NotificationType.LIKE,
        title: 'Carlos curtiu seu post',
        body: 'Carlos Silva curtiu "Semana 14 de streak! Para quem está começando..."',
        data: { postId: p1.id },
        createdAt: daysAgo(3),
        readAt: daysAgo(3),
      },
      {
        userId: users['ana_fit'].id,
        type: NotificationType.FOLLOW,
        title: 'Novo seguidor!',
        body: 'Marcos Pereira começou a te seguir',
        data: { userId: users['marcos_strong'].id },
        createdAt: daysAgo(5),
        readAt: daysAgo(5),
      },
      {
        userId: users['marcos_strong'].id,
        type: NotificationType.BADGE_EARNED,
        title: 'Nova badge conquistada!',
        body: 'Você ganhou a badge "Guru do Fitness" por atingir 5000 XP 🏆',
        data: { badgeId: badges['Guru do Fitness'].id },
        createdAt: daysAgo(10),
        readAt: null,
      },
      {
        userId: users['carlos_run'].id,
        type: NotificationType.COMMENT,
        title: 'Ana comentou no seu post',
        body: 'Ana Oliveira: "Pace incrível! Você vai arrasar na maratona 🏃"',
        data: { postId: p3workout.id },
        createdAt: daysAgo(1),
        readAt: null,
      },
      {
        userId: users['julia_yogini'].id,
        type: NotificationType.LIKE,
        title: '4 pessoas curtiram seu post',
        body: 'Ana Oliveira e mais 3 curtiram seu post sobre Ashtanga',
        data: { postId: p4workout.id },
        createdAt: daysAgo(2),
        readAt: null,
      },
      {
        userId: users['bia_swim'].id,
        type: NotificationType.STREAK_REMINDER,
        title: 'Não quebre seu streak! 🔥',
        body: 'Você está com 10 dias de streak. Bora treinar hoje!',
        data: { streak: 10 },
        createdAt: daysAgo(0),
        readAt: null,
      },
    ],
  });
  console.log('✅ Notificações criadas\n');

  // ── Resultado final ──────────────────────────────────
  const flat = await redis.zrevrange('leaderboard:global', 0, -1, 'WITHSCORES');
  console.log('🏆 Leaderboard Redis:');
  for (let i = 0; i < flat.length; i += 2) {
    const userId = flat[i];
    const score  = flat[i + 1];
    const user   = Object.values(users).find((u: any) => u.id === userId) as any;
    console.log(`   ${i / 2 + 1}º  @${user?.username ?? userId}  — ${score} XP`);
  }

  console.log('\n✨ Seed concluído com sucesso!');
  console.log('\n📋 Credenciais de acesso (senha: Senha123!):');
  for (const u of usersData) {
    console.log(`   ${u.email}  →  @${u.username}`);
  }
}

main()
  .catch((e) => {
    console.error('❌ Seed falhou:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    await redis.quit();
  });
