<script lang="ts">
  import { goto, invalidateAll } from '$app/navigation';
  import { language, translations } from '$lib/i18n';
  import { api } from '$lib/api/client';
  import AvatarSelector from '$lib/components/profile/AvatarSelector.svelte';
  import Button from '$lib/components/ui/Button.svelte';
  import ConfirmModal from '$lib/components/ui/ConfirmModal.svelte';
  import { toastError, toastSuccess } from '$lib/stores/toast';

  let { data } = $props();
  let currentLang = $derived($language);

  let user = $derived(data?.user);
  let initialProfiles = $derived(data?.profiles || []);
  // Ruta a la que volver después de elegir perfil (validada en el servidor).
  let nextPath = $derived(data?.next ?? null);
  let customProfiles = $state<any[] | null>(null);
  let profiles = $derived(customProfiles !== null ? customProfiles : initialProfiles);

  let activeView = $state<'select' | 'manage' | 'create' | 'edit'>('select');
  
  // Create Profile State
  let newProfileName = $state('');
  let selectedAvatar = $state('https://i.ibb.co/pnkd1F0/itadori.jpg');
  let isSubmitting = $state(false);

  // Edit Profile State
  let editingProfile = $state<any | null>(null);
  let editProfileName = $state('');
  let editSelectedAvatar = $state('');

  // Modal states
  let deleteConfirmModal = $state<{ open: boolean; profile: any }>({ open: false, profile: null });
  let pendingProfileId = $state<string | null>(null);

  async function selectProfile(profileId: string) {
    if (pendingProfileId) return;

    pendingProfileId = profileId;

    try {
      const response = await fetch('/api/profile/select', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ profileId })
      });

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        pendingProfileId = null;
        toastError(
          currentLang === 'es' ? 'No se pudo seleccionar el perfil' : 'Could not select the profile',
          data.message || undefined
        );
        return;
      }

      // El layout raíz cachea su `load` entre navegaciones cliente: sin
      // invalidar, el navbar conservaría el perfil anterior hasta recargar.
      await goto(nextPath ?? '/', { invalidateAll: true });
    } catch {
      pendingProfileId = null;
      toastError(
        currentLang === 'es' ? 'No se pudo seleccionar el perfil' : 'Could not select the profile',
        translations.feedback.networkError[currentLang]
      );
    }
  }

  function startEditing(profile: any) {
    editingProfile = profile;
    editProfileName = profile.name;
    editSelectedAvatar = profile.photo || 'https://i.ibb.co/pnkd1F0/itadori.jpg';
    activeView = 'edit';
  }

  async function refreshProfiles() {
    if (user?._id) {
      const freshRes = await api.getProfiles(user._id);
      customProfiles = freshRes.profiles || [];
    }
  }

  async function handleCreateProfile() {
    if (!newProfileName.trim() || !user?._id) {
      toastError(
        currentLang === 'es' ? 'Falta el nombre del perfil' : 'Profile name is missing',
        currentLang === 'es' ? 'Ingresá un nombre para continuar.' : 'Enter a name to continue.'
      );
      return;
    }

    const name = newProfileName.trim();
    isSubmitting = true;
    const res = await api.createProfile(user._id, name, selectedAvatar);
    isSubmitting = false;

    if (res.message === 'success') {
      await refreshProfiles();
      newProfileName = '';
      activeView = 'select';
      toastSuccess(translations.feedback.profileCreated[currentLang], name);
    } else {
      toastError(
        translations.feedback.profileError[currentLang],
        res.error || res.message || undefined
      );
    }
  }

  async function handleUpdateProfile() {
    if (!editProfileName.trim() || !editingProfile?._id) return;

    const profileId = editingProfile._id;
    // Si se editó el perfil activo, el navbar debe reflejar nombre/avatar nuevos.
    const isActiveProfile = String(profileId) === String(data?.profile?._id ?? '');

    isSubmitting = true;
    const res = await api.updateProfile(
      editingProfile._id,
      editProfileName.trim(),
      editSelectedAvatar
    );
    isSubmitting = false;

    if (res.message === 'success') {
      await refreshProfiles();
      editingProfile = null;
      activeView = 'manage';
      toastSuccess(translations.feedback.profileUpdated[currentLang], editProfileName.trim());

      if (isActiveProfile) {
        await invalidateAll();
      }
    } else {
      toastError(
        translations.feedback.profileError[currentLang],
        res.error || res.message || undefined
      );
    }
  }

  function openDeleteConfirm(profile: any) {
    deleteConfirmModal = { open: true, profile };
  }

  async function confirmDeleteProfile() {
    const { profile } = deleteConfirmModal;
    if (!profile?._id) return;
    
    isSubmitting = true;
    const res = await api.deleteProfile(profile._id);
    isSubmitting = false;

    if (res.message === 'success') {
      await refreshProfiles();
      editingProfile = null;
      activeView = 'manage';
      toastSuccess(
        translations.feedback.profileDeleted[currentLang],
        profile.name
      );
    } else {
      toastError(
        translations.feedback.profileError[currentLang],
        res.error || res.message || undefined
      );
    }
    deleteConfirmModal = { open: false, profile: null };
  }

  function cancelDeleteProfile() {
    deleteConfirmModal = { open: false, profile: null };
  }
</script>

<svelte:head>
  <title>Mitteiru - Who's watching?</title>
</svelte:head>

<div class="flex min-h-[80vh] items-center justify-center px-4 py-24">
  <div class="w-full max-w-5xl">
    {#if activeView === 'select'}
      <!-- VIEW 1: SELECTION -->
      <div class="flex flex-col items-center animate-slide-up">
        <h1 class="mb-8 text-center text-3xl font-semibold tracking-tight text-ink sm:mb-12 sm:text-4xl">
          {translations.profile.whosWatching[currentLang]}
        </h1>

        <div class="flex flex-wrap justify-center gap-6 sm:gap-8">
          {#each profiles as profile (profile._id)}
            <!-- Profile Card -->
            <button
              onclick={() => selectProfile(profile._id)}
              type="button"
              disabled={pendingProfileId !== null}
              aria-busy={pendingProfileId === profile._id}
              class="group relative flex cursor-pointer flex-col items-center gap-4 focus:outline-none disabled:cursor-wait"
            >
              <div
                class="relative h-32 w-32 overflow-hidden rounded-[var(--radius-panel)] border-2 border-transparent transition-colors duration-200 group-hover:border-accent-ink sm:h-40 sm:w-40"
              >
                <img
                  src={profile.photo || 'https://i.ibb.co/pnkd1F0/itadori.jpg'}
                  alt={profile.name}
                  class="h-full w-full object-cover transition-opacity duration-200 {pendingProfileId && pendingProfileId !== profile._id ? 'opacity-40' : 'opacity-100'}"
                />
                {#if pendingProfileId === profile._id}
                  <div class="absolute inset-0 flex items-center justify-center bg-surface/60">
                    <span class="motion-essential h-8 w-8 animate-spin rounded-full border-2 border-accent border-t-transparent"></span>
                  </div>
                {/if}
              </div>
              <span class="text-lg font-medium text-ink-muted transition-colors group-hover:text-ink">
                {pendingProfileId === profile._id
                  ? (currentLang === 'es' ? 'Entrando…' : 'Signing in…')
                  : profile.name}
              </span>
            </button>
          {/each}

          <!-- Add Profile Button -->
          <button
            onclick={() => (activeView = 'create')}
            type="button"
            class="group cursor-pointer flex flex-col items-center gap-4 focus:outline-none"
          >
            <div
              class="flex h-32 w-32 items-center justify-center rounded-[var(--radius-panel)] border border-line bg-white/[0.03] transition-colors duration-200 group-hover:border-line-strong group-hover:bg-white/[0.06] sm:h-40 sm:w-40"
            >
              <svg class="h-10 w-10 text-ink-subtle transition-colors group-hover:text-ink" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75" d="M12 4v16m8-8H4" />
              </svg>
            </div>
            <span class="text-lg font-medium text-ink-muted transition-colors group-hover:text-ink">
              {translations.profile.addProfile[currentLang]}
            </span>
          </button>
        </div>

        <button
          onclick={() => (activeView = 'manage')}
          type="button"
          class="mt-14 inline-flex min-h-11 cursor-pointer items-center rounded-[var(--radius-control)] border border-line bg-white/[0.03] px-5 py-2 text-sm font-medium text-ink-muted transition-colors hover:bg-white/[0.06] hover:text-ink"
        >
          {translations.profile.manageProfiles[currentLang]}
        </button>
      </div>

    {:else if activeView === 'manage'}
      <!-- VIEW 2: MANAGE PROFILES -->
      <div class="flex flex-col items-center animate-slide-up">
        <h1 class="mb-2 text-center text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
          {translations.profile.manageProfiles[currentLang]}
        </h1>
        <p class="mb-10 text-sm text-ink-muted">{translations.profile.manageSubtitle[currentLang]}</p>

        <div class="flex flex-wrap justify-center gap-6 sm:gap-8">
          {#each profiles as profile (profile._id)}
            <!-- Profile Card with Edit Overlay -->
            <button
              onclick={() => startEditing(profile)}
              type="button"
              class="group cursor-pointer flex flex-col items-center gap-4 focus:outline-none relative"
            >
              <div
                class="relative h-32 w-32 overflow-hidden rounded-[var(--radius-panel)] border-2 border-accent/50 transition-colors duration-200 group-hover:border-accent sm:h-40 sm:w-40"
              >
                <img
                  src={profile.photo || 'https://i.ibb.co/pnkd1F0/itadori.jpg'}
                  alt={profile.name}
                  class="w-full h-full object-cover opacity-60 group-hover:opacity-40 transition-opacity"
                />
                <div class="absolute inset-0 flex items-center justify-center">
                  <div class="flex h-10 w-10 items-center justify-center rounded-full bg-accent text-white">
                    <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                    </svg>
                  </div>
                </div>
              </div>
              <span class="flex items-center gap-1.5 text-base font-medium text-ink">
                {profile.name}
              </span>
            </button>
          {/each}
        </div>

        <button
          onclick={() => (activeView = 'select')}
          type="button"
          class="mt-14 inline-flex min-h-11 cursor-pointer items-center rounded-[var(--radius-control)] bg-accent px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-accent-hover"
        >
          {translations.profile.done[currentLang]}
        </button>
      </div>

    {:else if activeView === 'create'}
      <!-- VIEW 3: CREATION -->
      <div class="flex flex-col items-center w-full max-w-3xl mx-auto animate-slide-up">
        <h2 class="mb-6 text-2xl font-semibold text-ink sm:mb-8 sm:text-3xl">{translations.profile.createTitle[currentLang]}</h2>

        <div class="flex w-full flex-col items-center rounded-[var(--radius-panel)] border border-line bg-surface-raised p-6 sm:p-8">
          <!-- Profile Name Input -->
          <div class="w-full max-w-md mb-8">
            <input
              type="text"
              bind:value={newProfileName}
              placeholder={translations.profile.namePlaceholder[currentLang]}
              class="w-full rounded-[var(--radius-control)] border border-line-strong bg-white/[0.03] px-4 py-3 text-center text-lg text-ink placeholder:text-ink-subtle transition-colors focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/40"
            />
          </div>

          <!-- Avatar Selection -->
          <div class="w-full mb-8">
            <h3 class="mb-4 text-sm font-medium text-ink-muted text-center">
              {translations.profile.chooseAvatar[currentLang]}
            </h3>
            <AvatarSelector
              selectedAvatar={selectedAvatar}
              onSelectAvatar={(url) => (selectedAvatar = url)}
            />
          </div>

          <!-- Action Buttons -->
          <div class="flex gap-4 w-full max-w-md">
            <Button
              variant="secondary"
              fullWidth
              onclick={() => (activeView = 'select')}
            >
              {translations.profile.cancel[currentLang]}
            </Button>
            <Button
              variant="primary"
              fullWidth
              disabled={!newProfileName.trim()}
              loading={isSubmitting}
              onclick={handleCreateProfile}
            >
              {isSubmitting ? translations.auth.creatingProfile[currentLang] : translations.profile.createBtn[currentLang]}
            </Button>
          </div>
        </div>
      </div>

    {:else if activeView === 'edit'}
      <!-- VIEW 4: EDIT PROFILE -->
      <div class="flex flex-col items-center w-full max-w-3xl mx-auto animate-slide-up">
        <h2 class="mb-6 text-2xl font-semibold text-ink sm:mb-8 sm:text-3xl">{translations.profile.editProfile[currentLang]}</h2>

        <div class="flex w-full flex-col items-center rounded-[var(--radius-panel)] border border-line bg-surface-raised p-6 sm:p-8">
          <!-- Profile Name Input -->
          <div class="w-full max-w-md mb-8">
            <label for="edit-profile-name" class="mb-2 block text-center text-sm font-medium text-ink-muted">
              {translations.profile.profileName[currentLang]}
            </label>
            <input
              id="edit-profile-name"
              type="text"
              bind:value={editProfileName}
              placeholder={translations.profile.profileName[currentLang]}
              class="w-full rounded-[var(--radius-control)] border border-line-strong bg-white/[0.03] px-4 py-3 text-center text-lg text-ink placeholder:text-ink-subtle transition-colors focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/40"
            />
          </div>

          <!-- Avatar Selection -->
          <div class="w-full mb-8">
            <h3 class="mb-4 text-center text-sm font-medium text-ink-muted">
              {translations.profile.changeAvatar[currentLang]}
            </h3>
            <AvatarSelector
              selectedAvatar={editSelectedAvatar}
              onSelectAvatar={(url) => (editSelectedAvatar = url)}
            />
          </div>

          <!-- Action Buttons -->
          <div class="flex flex-col sm:flex-row gap-4 w-full max-w-md">
            <Button
              variant="secondary"
              fullWidth
              onclick={() => (activeView = 'manage')}
            >
              {translations.profile.cancel[currentLang]}
            </Button>
            <Button
              variant="primary"
              fullWidth
              disabled={!editProfileName.trim()}
              loading={isSubmitting}
              onclick={handleUpdateProfile}
            >
              {isSubmitting ? translations.profile.saving[currentLang] : translations.profile.saveChanges[currentLang]}
            </Button>
          </div>

          <!-- Delete Profile Option -->
          <div class="mt-8 pt-6 border-t border-line w-full max-w-md text-center">
            <button
              onclick={() => openDeleteConfirm(editingProfile)}
              type="button"
              disabled={isSubmitting}
              class="inline-flex items-center gap-2 text-red-400 hover:text-red-300 text-sm font-semibold transition-colors cursor-pointer"
            >
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
              <span>{translations.profile.deleteProfile[currentLang]}</span>
            </button>
          </div>
        </div>
      </div>
    {/if}
  </div>
</div>

<!-- Modal: Delete Profile Confirmation -->
<ConfirmModal
  isOpen={deleteConfirmModal.open}
  title={translations.profile.deleteProfile[currentLang]}
  message={`${translations.profile.deleteProfileConfirmPrefix[currentLang]} "${deleteConfirmModal.profile?.name}"? ${translations.profile.deleteProfileConfirmSuffix[currentLang]}`}
  type="confirm"
  variant="danger"
  confirmText={translations.profile.deleteProfile[currentLang]}
  cancelText={translations.profile.cancel[currentLang]}
  isLoading={isSubmitting}
  onConfirm={confirmDeleteProfile}
  onCancel={cancelDeleteProfile}
  onClose={cancelDeleteProfile}
/>
