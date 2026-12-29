<script lang="ts">
import { Lightbox } from 'svelte-lightbox';
import { browser } from '$app/env';

interface CertImgProps {
  imageSource: string;
  certName: string;
}

interface Props {
  propData: CertImgProps;
  lazy?: boolean;
}

let { propData, lazy = true }: Props = $props();

const imgSrc = $derived(propData.imageSource);
const altContent = $derived(`Certificate ${propData.certName} image`);

let loaded = $state(false);
let isError = $state(false);

$effect(() => {
  // Track imgSrc changes to reset loading/error states
  imgSrc;
  loaded = false;
  isError = false;
});
</script>

<div class="relative">
  {#if !loaded}
    <div class="spinner size"></div>
  {/if}

  {#if browser && !isError}
    <Lightbox>
      <img
        loading={lazy ? 'lazy' : 'eager'}
        class={`mx-auto card-img-top aspect-ratio-image ${loaded ? '' : 'hidden'}`}
        width="800"
        height="600"
        src={imgSrc}
        alt={altContent}
        onload={() => {
          loaded = true;
        }}
        onerror={() => {
          loaded = true;
          isError = true;
        }}
      />
    </Lightbox>
  {:else}
    <img
      loading={lazy ? 'lazy' : 'eager'}
      class={`card-img-top aspect-ratio-image ${loaded ? '' : 'hidden'}`}
      width="800"
      height="600"
      src={imgSrc}
      alt={altContent}
      onload={() => {
        loaded = true;
      }}
      onerror={() => {
        loaded = true;
        isError = true;
      }}
    />
  {/if}
</div>

<style lang="scss">
.aspect-ratio-image {
  aspect-ratio: 16 / 9;
  width: 100%;
  object-fit: contain;
}
</style>
