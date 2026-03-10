import Link from 'next/link';
import { Dumbbell, TrendingUp, Users, MessageCircle } from 'lucide-react';

export default function HomePage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-brand-50 via-white to-brand-50">
      {/* Hero */}
      <header className="flex items-center justify-between px-6 py-4 md:px-12">
        <div className="flex items-center gap-2">
          <Dumbbell className="h-8 w-8 text-brand-500" />
          <span className="text-xl font-bold text-neutral-900">OpenFit</span>
        </div>
        <nav className="flex items-center gap-4">
          <Link href="/login" className="btn-ghost">
            Entrar
          </Link>
          <Link href="/register" className="btn-primary">
            Criar conta
          </Link>
        </nav>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-20 text-center md:py-32">
        <h1 className="text-4xl font-extrabold tracking-tight text-neutral-900 md:text-6xl">
          Sua jornada fitness
          <br />
          <span className="text-brand-500">começa aqui</span>
        </h1>
        <p className="mx-auto mt-6 max-w-2xl text-lg text-neutral-600">
          Registre treinos, ganhe XP, suba no ranking e conecte-se com outros
          atletas. OpenFit é a rede social que transforma seu treino em jogo.
        </p>

        <div className="mt-10 flex flex-col items-center gap-4 sm:flex-row sm:justify-center">
          <Link href="/register" className="btn-primary px-8 py-3 text-base">
            Começar agora — é grátis
          </Link>
          <Link href="/feed/explore" className="btn-secondary px-8 py-3 text-base">
            Explorar feed
          </Link>
        </div>

        {/* Features */}
        <div className="mt-24 grid gap-8 text-left md:grid-cols-2 lg:grid-cols-4">
          <FeatureCard
            icon={<Dumbbell className="h-6 w-6 text-brand-500" />}
            title="Registre treinos"
            description="Publique seus treinos com exercícios, séries e cargas. Ganhe XP automaticamente."
          />
          <FeatureCard
            icon={<TrendingUp className="h-6 w-6 text-brand-500" />}
            title="Ranking & Badges"
            description="Suba no leaderboard global, desbloqueie conquistas e mantenha sua streak."
          />
          <FeatureCard
            icon={<Users className="h-6 w-6 text-brand-500" />}
            title="Comunidade"
            description="Siga amigos, curta posts, comente e compartilhe sua evolução."
          />
          <FeatureCard
            icon={<MessageCircle className="h-6 w-6 text-brand-500" />}
            title="Chat em tempo real"
            description="Converse com amigos diretamente, compartilhe treinos e motive-se."
          />
        </div>
      </main>
    </div>
  );
}

function FeatureCard({
  icon,
  title,
  description,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
}) {
  return (
    <div className="card">
      <div className="mb-3">{icon}</div>
      <h3 className="text-lg font-semibold text-neutral-900">{title}</h3>
      <p className="mt-1 text-sm text-neutral-500">{description}</p>
    </div>
  );
}
