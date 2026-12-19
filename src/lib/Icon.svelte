<script lang="ts">
  const P = {
    home: 'M3 11.5 12 4l9 7.5M5.5 10v10h5v-6h3v6h5V10',
    users: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7ZM2.5 20c0-3.6 3-6 6.5-6s6.5 2.4 6.5 6M16 4.5a3.5 3.5 0 0 1 0 6.5M18 14.5c2.2.8 3.5 2.8 3.5 5.5',
    test: 'M9 4h6v3H9zM15 5h3v16H6V5h3M9 12h6M9 16h4',
    swap: 'M4 8h14l-3.5-3.5M20 16H6l3.5 3.5',
    clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM12 7v5l3.5 2',
    calendar: 'M4 6h16v15H4zM4 10.5h16M8 3v5M16 3v5',
    help: 'M9.2 9a3 3 0 1 1 4.3 2.7c-1 .5-1.5 1.2-1.5 2.3M12 17.5v.5',
    gear: 'M10.3 3h3.4l.5 2.4 1.6.7 2.1-1.3 2.4 2.4-1.3 2.1.7 1.6 2.3.5v3.2l-2.3.5-.7 1.6 1.3 2.1-2.4 2.4-2.1-1.3-1.6.7-.5 2.4h-3.4l-.5-2.4-1.6-.7-2.1 1.3-2.4-2.4 1.3-2.1-.7-1.6L2 14.6v-3.2l2.3-.5.7-1.6-1.3-2.1 2.4-2.4 2.1 1.3 1.6-.7ZM12 15.3a3.3 3.3 0 1 0 0-6.6 3.3 3.3 0 0 0 0 6.6Z',
    back: 'M4.5 12a7.5 7.5 0 1 0 2.2-5.3M4.5 4v4.5H9',
    play: 'M8 5.5 18.5 12 8 18.5Z',
    target: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z',
    redo: 'M4.5 12a7.5 7.5 0 1 0 2.2-5.3M4.5 4v4.5H9',
    download: 'M12 4v11M7 11l5 5 5-5M5 20h14'
  };
  let { name, size = 22 }: { name: keyof typeof P; size?: number } = $props();
</script>

<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d={P[name]} /></svg>
