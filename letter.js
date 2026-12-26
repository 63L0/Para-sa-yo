(() => {
  const cover = document.querySelector('#cover');
  const letter = document.querySelector('#letter');
  const button = cover.querySelector('button');
  const sheet = button.querySelector('.sheet');
  const progress = document.querySelector('#progress');
  const closing = letter.querySelector('.closing');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');

  let opening = false;
  let openTimer = 0;
  let enterTimer = 0;
  let ready = false;
  let rafId = 0;

  function tap() {
    if (!motion.matches && 'vibrate' in navigator) navigator.vibrate(10);
  }

  function updateProgress() {
    rafId = 0;
    if (!progress || letter.hidden) return;
    const max = document.documentElement.scrollHeight - innerHeight;
    const value = max > 0 ? Math.min(1, Math.max(0, scrollY / max)) : 1;
    progress.style.setProperty('--p', value.toFixed(4));
  }

  function scheduleProgress() {
    if (rafId) return;
    rafId = requestAnimationFrame(updateProgress);
  }

  function runBackspace(el) {
    if (el.dataset.busy === '1') return;
    const draft = el.dataset.draft || '';
    const finalText = el.dataset.final || '';
    el.dataset.busy = '1';
    el.classList.remove('settled');
    el.classList.add('typing');
    el.textContent = draft;

    let i = draft.length;
    let j = 0;

    function typeFinal() {
      if (j < finalText.length) {
        j += 1;
        el.textContent = finalText.slice(0, j);
        setTimeout(typeFinal, 72);
      } else {
        setTimeout(() => {
          el.classList.remove('typing');
          el.classList.add('settled');
          el.dataset.busy = '0';
        }, 550);
      }
    }

    function eraseDraft() {
      if (i > 0) {
        i -= 1;
        el.textContent = draft.slice(0, i);
        setTimeout(eraseDraft, 62);
      } else {
        setTimeout(typeFinal, 240);
      }
    }

    setTimeout(eraseDraft, 520);
  }

  function prepareLetter() {
    if (ready) {
      updateProgress();
      return;
    }
    ready = true;

    const preload = new Image();
    preload.src = 'assets/hamster-happy.png';

    window.addEventListener('scroll', scheduleProgress, { passive: true });
    window.addEventListener('resize', scheduleProgress, { passive: true });

    const backspace = letter.querySelector('.backspace');
    if (backspace) {
      if (motion.matches) {
        backspace.textContent = backspace.dataset.final || backspace.textContent;
      } else {
        backspace.textContent = backspace.dataset.draft || backspace.textContent;
        backspace.classList.add('typing');
        backspace.addEventListener('click', () => {
          if (backspace.dataset.busy === '0') runBackspace(backspace);
        });
      }
    }

    const secretButton = letter.querySelector('.secret-hamster');
    if (secretButton) {
      const whisper = secretButton.querySelector('.margin-whisper');
      let whisperTimer = 0;
      secretButton.addEventListener('click', () => {
        tap();
        secretButton.classList.remove('wiggle');
        void secretButton.offsetWidth;
        secretButton.classList.add('wiggle');
        if (whisper) {
          clearTimeout(whisperTimer);
          whisper.textContent = whisper.dataset.tap || whisper.textContent;
          whisperTimer = setTimeout(() => {
            whisper.textContent = whisper.dataset.rest || whisper.textContent;
          }, 2200);
        }
      });
    }

    const confessionMoment = letter.querySelector('.confession-moment');
    if (confessionMoment) {
      const seal = confessionMoment.querySelector('.hamster-seal');
      const stage = confessionMoment.querySelector('.hamster-stage');
      if (motion.matches) {
        confessionMoment.classList.add('revealed');
        if (seal) seal.setAttribute('aria-expanded', 'true');
      } else {
        confessionMoment.classList.add('sealed');
        if (seal) {
          seal.addEventListener('click', () => {
            tap();
            if (confessionMoment.classList.contains('sealed')) {
              confessionMoment.classList.replace('sealed', 'revealed');
              seal.setAttribute('aria-expanded', 'true');
              setTimeout(scheduleProgress, 600);
            } else if (stage) {
              stage.classList.remove('hop');
              void stage.offsetWidth;
              stage.classList.add('hop');
            }
          });
        }
      }
    }

    if (closing) {
      closing.hidden = false;
      closing.addEventListener('click', event => {
        const target = event.target.closest('button[data-action]');
        if (!target) return;
        const action = target.dataset.action;
        if (action === 'top') {
          window.scrollTo({ top: 0, behavior: motion.matches ? 'auto' : 'smooth' });
        } else if (action === 'close') {
          clearTimeout(openTimer);
          opening = false;
          letter.hidden = true;
          if (progress) progress.style.setProperty('--p', '0');
          cover.classList.remove('opening');
          cover.hidden = false;
          window.scrollTo(0, 0);
          button.focus({ preventScroll: true });
        }
      });
    }

    if (motion.matches || !('IntersectionObserver' in window)) return;

    const rootMargin = '0px 0px -' + Math.round(innerHeight * .08) + 'px 0px';
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const target = entry.target;
        if (target.classList.contains('backspace')) {
          runBackspace(target);
        } else if (target.classList.contains('shift-bridge')) {
          target.closest('.office-note')?.classList.replace('waiting', 'seen');
        } else {
          const frame = target.classList.contains('sketch')
            ? target.parentElement
            : target;
          frame.classList.replace('waiting', 'seen');
        }
        observer.unobserve(target);
      }
    }, { rootMargin, threshold: 0.35 });

    for (const sketch of letter.querySelectorAll('.sketch')) {
      sketch.parentElement.classList.add('waiting');
      observer.observe(sketch);
    }
    const officeNote = letter.querySelector('.office-note');
    const shiftBridge = officeNote?.querySelector('.shift-bridge');
    if (officeNote && shiftBridge) {
      officeNote.classList.add('waiting');
      observer.observe(shiftBridge);
    }
    for (const prop of letter.querySelectorAll('.secret-moment, .qr-moment, .beat, .ink-divider')) {
      prop.classList.add('waiting');
      observer.observe(prop);
    }
    if (backspace) {
      observer.observe(backspace);
    }

    updateProgress();
  }

  function finishOpen() {
    if (!opening) return;
    clearTimeout(openTimer);
    opening = false;
    cover.hidden = true;
    cover.classList.remove('opening');
    letter.hidden = false;
    if (!motion.matches) {
      clearTimeout(enterTimer);
      letter.classList.remove('entering');
      void letter.offsetWidth;
      letter.classList.add('entering');
      const settle = () => letter.classList.remove('entering');
      letter.querySelector('article')?.addEventListener('animationend', settle, { once: true });
      enterTimer = setTimeout(settle, 600);
    }
    window.scrollTo(0, 0);
    letter.focus({ preventScroll: true });
    prepareLetter();
    updateProgress();
  }

  button.addEventListener('click', () => {
    if (opening) return;
    tap();
    if (motion.matches || !sheet.offsetWidth) {
      opening = true;
      return finishOpen();
    }
    opening = true;
    const scale = Math.max(innerHeight / sheet.offsetHeight, innerWidth / sheet.offsetWidth) + 1;
    sheet.style.setProperty('--spread', scale * 1.04);
    sheet.style.setProperty('--settle', scale);
    sheet.addEventListener('animationend', finishOpen, { once: true });
    sheet.addEventListener('animationcancel', finishOpen, { once: true });
    cover.classList.add('opening');
    openTimer = setTimeout(finishOpen, 975);
  });

  // Keep the complete letter visible until the open control is ready.
  letter.hidden = true;
  cover.hidden = false;
})();
