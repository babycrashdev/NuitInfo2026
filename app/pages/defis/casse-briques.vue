<script setup lang="ts">
import Phase1Breakout from '~/components/casse-briques/Phase1Breakout.vue'
import Phase2Slice from '~/components/casse-briques/Phase2Slice.vue'
import Phase3Fps from '~/components/casse-briques/Phase3Fps.vue'
import type {
  Phase1CompletePayload,
  Phase2CompletePayload,
} from '~/utils/casse-briques/types'

definePageMeta({
  layout: false,
})

type ActiveAct = 'phase1' | 'phase2' | 'phase3'

const runId = ref(1)
const activeAct = ref<ActiveAct>('phase1')
const isMuted = ref(false)

const phase1Result = ref<Phase1CompletePayload | null>(null)
const phase2Result = ref<Phase2CompletePayload | null>(null)

function toggleGlobalMute(): void {
  isMuted.value = !isMuted.value
}

function handlePhase1Complete(payload: Phase1CompletePayload): void {
  phase1Result.value = payload
  activeAct.value = 'phase2'
}

function handlePhase2Complete(payload: Phase2CompletePayload): void {
  phase2Result.value = payload
  activeAct.value = 'phase3'
}

function replayAll(): void {
  phase1Result.value = null
  phase2Result.value = null
  activeAct.value = 'phase1'
  runId.value += 1
}

function handlePhase3Complete(): void {
  replayAll()
}
</script>

<template>
  <div class="defi-fullscreen">
    <section class="stage-fullscreen">
      <!-- Copie texte de l'arène : rendue par le terminal, masquée à l'écran -->
      <img class="arene-textuelle" src="/images/Capgem_arena.png" alt="Arène Capgemini : trois phases de casse-briques">
      <ClientOnly>
        <Phase1Breakout
          v-if="activeAct === 'phase1'"
          :key="`p1-${runId}`"
          :muted="isMuted"
          @toggle-mute="toggleGlobalMute"
          @complete="handlePhase1Complete"
        />

        <Phase2Slice
          v-else-if="activeAct === 'phase2'"
          :key="`p2-${runId}`"
          :total-bricks="phase1Result?.totalBricks ?? 40"
          :bricks-list="phase1Result?.bricksList"
          :muted="isMuted"
          @toggle-mute="toggleGlobalMute"
          @complete="handlePhase2Complete"
        />

        <Phase3Fps
          v-else
          :key="`p3-${runId}`"
          :half-bricks="phase2Result?.halfBricks ?? 20"
          :muted="isMuted"
          @toggle-mute="toggleGlobalMute"
          @complete="handlePhase3Complete"
        />

        <template #fallback>
          <div class="canvas-fallback">
            Chargement de l'arène Capgemini…
          </div>
        </template>
      </ClientOnly>
    </section>
  </div>
</template>

<style scoped>
.defi-fullscreen {
  position: fixed;
  inset: 0;
  width: 100vw;
  height: 100dvh;
  overflow: hidden;
  background: #141013;
}

.stage-fullscreen {
  width: 100%;
  height: 100%;
}

/* Le lecteur CSS du terminal ignore display : l'image n'apparait qu dans lui */
.arene-textuelle {
  display: none;
}

.canvas-fallback {
  width: 100%;
  height: 100%;
  background: #f7e0b5;
  color: #141013;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 800;
  font-size: 1.1rem;
}
</style>
