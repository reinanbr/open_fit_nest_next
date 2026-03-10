'use client';

import { useState, FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Dumbbell, Image, FileText, Plus, X } from 'lucide-react';
import { api } from '@/lib/api';

type PostMode = 'text' | 'workout';

interface Exercise {
  name: string;
  sets: number;
  reps: number;
  weight: number;
}

export default function NewPostPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [mode, setMode] = useState<PostMode>('text');
  const [content, setContent] = useState('');
  const [error, setError] = useState('');

  // Workout fields
  const [workoutTitle, setWorkoutTitle] = useState('');
  const [duration, setDuration] = useState(30);
  const [calories, setCalories] = useState(0);
  const [workoutType, setWorkoutType] = useState('STRENGTH');
  const [exercises, setExercises] = useState<Exercise[]>([
    { name: '', sets: 3, reps: 10, weight: 0 },
  ]);

  const postMutation = useMutation({
    mutationFn: async () => {
      if (mode === 'text') {
        return api.post('/feed', { content });
      } else {
        return api.post('/feed/workout', {
          title: workoutTitle,
          content,
          duration,
          calories: calories || undefined,
          workoutType,
          exercises: exercises.filter((e) => e.name.trim() !== ''),
        });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['feed'] });
      router.push('/feed');
    },
    onError: (err: unknown) => {
      const axiosErr = err as { response?: { data?: { message?: string } } };
      setError(axiosErr.response?.data?.message ?? 'Erro ao publicar');
    },
  });

  function addExercise() {
    setExercises([...exercises, { name: '', sets: 3, reps: 10, weight: 0 }]);
  }

  function removeExercise(index: number) {
    setExercises(exercises.filter((_, i) => i !== index));
  }

  function updateExercise(index: number, field: keyof Exercise, value: string | number) {
    const updated = [...exercises];
    updated[index] = { ...updated[index], [field]: value };
    setExercises(updated);
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!content.trim()) {
      setError('Escreva algo para publicar');
      return;
    }
    if (mode === 'workout' && !workoutTitle.trim()) {
      setError('Dê um título ao treino');
      return;
    }
    postMutation.mutate();
  }

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold text-neutral-900">Nova publicação</h1>

      {/* Mode selector */}
      <div className="flex gap-2">
        <button
          onClick={() => setMode('text')}
          className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
            mode === 'text'
              ? 'bg-brand-50 text-brand-600'
              : 'bg-white text-neutral-600 hover:bg-neutral-100'
          }`}
        >
          <FileText className="h-4 w-4" />
          Post
        </button>
        <button
          onClick={() => setMode('workout')}
          className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
            mode === 'workout'
              ? 'bg-brand-50 text-brand-600'
              : 'bg-white text-neutral-600 hover:bg-neutral-100'
          }`}
        >
          <Dumbbell className="h-4 w-4" />
          Treino
        </button>
      </div>

      <form onSubmit={handleSubmit} className="card space-y-4">
        {error && (
          <div className="rounded-lg bg-red-50 p-3 text-sm text-red-600">{error}</div>
        )}

        {/* Workout-specific fields */}
        {mode === 'workout' && (
          <>
            <div>
              <label className="mb-1 block text-sm font-medium text-neutral-700">
                Título do treino
              </label>
              <input
                type="text"
                className="input-field"
                placeholder="Ex: Treino de peito e tríceps"
                value={workoutTitle}
                onChange={(e) => setWorkoutTitle(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="mb-1 block text-sm font-medium text-neutral-700">
                  Duração (min)
                </label>
                <input
                  type="number"
                  className="input-field"
                  value={duration}
                  onChange={(e) => setDuration(parseInt(e.target.value) || 0)}
                  min={1}
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-neutral-700">
                  Calorias
                </label>
                <input
                  type="number"
                  className="input-field"
                  value={calories}
                  onChange={(e) => setCalories(parseInt(e.target.value) || 0)}
                  min={0}
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-neutral-700">
                  Tipo
                </label>
                <select
                  className="input-field"
                  value={workoutType}
                  onChange={(e) => setWorkoutType(e.target.value)}
                >
                  <option value="STRENGTH">Força</option>
                  <option value="CARDIO">Cardio</option>
                  <option value="FLEXIBILITY">Flexibilidade</option>
                  <option value="SPORTS">Esportes</option>
                  <option value="OTHER">Outro</option>
                </select>
              </div>
            </div>

            {/* Exercises */}
            <div>
              <div className="mb-2 flex items-center justify-between">
                <label className="text-sm font-medium text-neutral-700">
                  Exercícios
                </label>
                <button
                  type="button"
                  onClick={addExercise}
                  className="flex items-center gap-1 text-xs text-brand-600 hover:text-brand-700"
                >
                  <Plus className="h-3 w-3" />
                  Adicionar
                </button>
              </div>

              <div className="space-y-2">
                {exercises.map((ex, i) => (
                  <div key={i} className="flex items-center gap-2 rounded-lg bg-neutral-50 p-2">
                    <input
                      type="text"
                      className="input-field flex-1 text-sm"
                      placeholder="Exercício"
                      value={ex.name}
                      onChange={(e) => updateExercise(i, 'name', e.target.value)}
                    />
                    <input
                      type="number"
                      className="input-field w-16 text-center text-sm"
                      placeholder="Séries"
                      value={ex.sets}
                      onChange={(e) => updateExercise(i, 'sets', parseInt(e.target.value) || 0)}
                      min={0}
                    />
                    <span className="text-xs text-neutral-400">x</span>
                    <input
                      type="number"
                      className="input-field w-16 text-center text-sm"
                      placeholder="Reps"
                      value={ex.reps}
                      onChange={(e) => updateExercise(i, 'reps', parseInt(e.target.value) || 0)}
                      min={0}
                    />
                    <input
                      type="number"
                      className="input-field w-20 text-center text-sm"
                      placeholder="kg"
                      value={ex.weight}
                      onChange={(e) => updateExercise(i, 'weight', parseFloat(e.target.value) || 0)}
                      min={0}
                      step={0.5}
                    />
                    {exercises.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeExercise(i)}
                        className="text-neutral-400 hover:text-red-500"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </>
        )}

        {/* Content */}
        <div>
          <label className="mb-1 block text-sm font-medium text-neutral-700">
            {mode === 'workout' ? 'Descrição' : 'O que está pensando?'}
          </label>
          <textarea
            className="input-field min-h-[100px] resize-none"
            placeholder={
              mode === 'workout'
                ? 'Conte como foi o treino...'
                : 'Compartilhe algo com a comunidade...'
            }
            value={content}
            onChange={(e) => setContent(e.target.value)}
            rows={4}
          />
        </div>

        <div className="flex items-center justify-between">
          <button type="button" className="btn-ghost gap-2 text-sm">
            <Image className="h-4 w-4" />
            Foto/Vídeo
          </button>
          <button
            type="submit"
            disabled={postMutation.isPending}
            className="btn-primary"
          >
            {postMutation.isPending ? 'Publicando...' : 'Publicar'}
          </button>
        </div>
      </form>
    </div>
  );
}
