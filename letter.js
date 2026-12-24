(() => {
  const cover = document.querySelector('#cover');
  const letter = document.querySelector('#letter');
  const button = cover.querySelector('button');
  const sheet = button.querySelector('.sheet');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');

  function prepareSketches() {
    if (motion.matches || !('IntersectionObserver' in window)) return;
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const frame = entry.target.parentElement;
        frame.classList.replace('waiting', 'seen');
        observer.unobserve(entry.target);
      }
    }, { rootMargin: '0px 0px -' + Math.round(innerHeight * .08) + 'px 0px', threshold: 0.42 });

    for (const sketch of letter.querySelectorAll('.sketch')) {
      sketch.parentElement.classList.add('waiting');
      observer.observe(sketch);
    }
  }

  function read() {
    if (!cover.isConnected) return;
    cover.remove();
    letter.hidden = false;
    window.scrollTo(0, 0);
    letter.focus({ preventScroll: true });
    prepareSketches();
  }

  button.addEventListener('click', () => {
    if (motion.matches || !sheet.offsetWidth) return read();
    const scale = Math.max(innerHeight / sheet.offsetHeight, innerWidth / sheet.offsetWidth) + 1;
    sheet.style.setProperty('--spread', scale * 1.04);
    sheet.style.setProperty('--settle', scale);
    sheet.addEventListener('animationend', read, { once: true });
    sheet.addEventListener('animationcancel', read, { once: true });
    cover.classList.add('opening');
    setTimeout(read, 975);
  }, { once: true });

  // Keep the complete letter visible until the open control is ready.
  letter.hidden = true;
  cover.hidden = false;
})();
