<script lang="ts">
  import { onMount } from 'svelte';
  import { api } from '$lib/api/client';
  import type { Comment } from '$lib/types';
  import Button from '$lib/components/ui/Button.svelte';
  import Loader from '$lib/components/ui/Loader.svelte';
  import { toastError, toastSuccess } from '$lib/stores/toast';

  let {
    episodeId,
    profileId,
    profileName,
    profileImage
  }: {
    episodeId: string;
    profileId: string | null;
    profileName: string | null;
    profileImage: string | null;
  } = $props();

  let comments = $state<Comment[]>([]);
  let newComment = $state('');
  let loading = $state(true);
  let submitting = $state(false);
  let error = $state<string | null>(null);

  onMount(async () => {
    await loadComments();
  });

  async function loadComments() {
    try {
      loading = true;
      const res = await api.getComments(episodeId);
      comments = res.comments || [];
    } catch (err) {
      error = 'Failed to load comments';
      console.error(err);
    } finally {
      loading = false;
    }
  }

  async function handleSubmit() {
    if (!newComment.trim() || !profileId || submitting) return;

    try {
      submitting = true;
      error = null;
      
      const res = await api.addComment(episodeId, {
        profileId,
        profileName: profileName || 'Usuario',
        profileImage: profileImage || '',
        content: newComment.trim()
      });

      if (res.message === 'Comment added successfully') {
        // Add new comment to the top of the list
        const commentRes = await api.getComments(episodeId);
        comments = commentRes.comments || [];
        newComment = '';
        toastSuccess('Comentario publicado');
      } else {
        toastError(
          'No se pudo publicar el comentario',
          res.error || res.message || undefined
        );
      }
    } catch (err) {
      toastError('No se pudo publicar el comentario', 'Revisa tu conexión e intenta de nuevo.');
      console.error(err);
    } finally {
      submitting = false;
    }
  }

  function formatDate(timestamp: number): string {
    return new Date(timestamp).toLocaleDateString();
  }
</script>

<div class="mt-8">
  <h3 class="text-xl font-medium text-white mb-4">Comentarios ({comments.length})</h3>
  
  {#if profileId}
    <div class="bg-white/[0.03] border border-line rounded-[var(--radius-panel)] p-4 mb-6">
      <div class="flex gap-3">
        <img
          src={profileImage || 'https://i.pravatar.cc/150?img=32'}
          alt={profileName || 'Usuario'}
          class="w-10 h-10 rounded-full object-cover border border-line-strong"
        />
        <div class="flex-1">
          <textarea
            bind:value={newComment}
            placeholder="Escribe un comentario..."
            class="w-full resize-none rounded-[var(--radius-control)] border border-line bg-white/[0.03] px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-subtle transition-colors focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/40 resize-none"
            rows="3"
          ></textarea>
          <div class="flex justify-end mt-2">
            <Button 
              variant="primary" 
              size="sm" 
              disabled={!newComment.trim()}
              loading={submitting}
              onclick={handleSubmit}
            >
              {submitting ? 'Enviando...' : 'Comentar'}
            </Button>
          </div>
        </div>
      </div>
    </div>
  {:else}
    <div class="bg-white/[0.03] border border-line rounded-[var(--radius-panel)] p-6 text-center mb-6">
      <p class="text-ink-muted">Debes seleccionar un perfil para comentar.</p>
    </div>
  {/if}

  {#if loading}
    <div class="flex justify-center py-8">
      <Loader />
    </div>
  {:else if error}
    <div class="bg-red-900/20 border border-red-500/30 rounded-[var(--radius-panel)] p-4 mb-6">
      <p class="text-red-400 text-center">{error}</p>
    </div>
  {:else if comments.length === 0}
    <div class="rounded-[var(--radius-card)] border border-line bg-white/[0.02] p-6 text-center">
      <p class="text-sm text-ink-muted">No hay comentarios aún. Sé el primero en comentar.</p>
    </div>
  {:else}
    <div class="space-y-4">
      {#each comments as comment (comment._id)}
        <div class="rounded-[var(--radius-card)] border border-line bg-white/[0.02] p-4">
          <div class="flex gap-3">
            <img
              src={comment.profileImage || 'https://i.pravatar.cc/150?img=32'}
              alt={comment.profileName}
              class="w-10 h-10 rounded-full object-cover border border-line-strong"
            />
            <div class="flex-1">
              <div class="flex items-center gap-2 mb-1">
                <span class="text-sm font-medium text-ink">{comment.profileName}</span>
                <span class="text-xs text-ink-subtle tabular">• {formatDate(comment.date)}</span>
              </div>
              <p class="text-ink-muted text-sm">{comment.content}</p>
            </div>
          </div>
        </div>
      {/each}
    </div>
  {/if}
</div>