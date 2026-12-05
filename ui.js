const topButton = document.createElement('button');
topButton.className = 'ui-back-to-top';
topButton.type = 'button';
topButton.setAttribute('aria-label', 'ページ上部へ戻る');
topButton.textContent = '↑';
document.body.append(topButton);

function updateTopButton() {
  topButton.classList.toggle('is-visible', window.scrollY > Math.max(420, window.innerHeight * .7));
}

topButton.addEventListener('click', () => window.scrollTo({ top: 0 }));
window.addEventListener('scroll', updateTopButton, { passive: true });
window.addEventListener('resize', updateTopButton);
updateTopButton();

document.querySelectorAll('button[aria-haspopup="dialog"]').forEach((trigger) => {
  const dialog = document.getElementById(trigger.getAttribute('aria-controls'));
  const closeButton = dialog.querySelector('.modal-close, .blog-modal-close');
  let previousOverflow;

  trigger.addEventListener('click', () => {
    previousOverflow = document.body.style.overflow;
    dialog.showModal();
    dialog.scrollTop = 0;
    document.body.style.overflow = 'hidden';
  });
  closeButton.addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (event) => {
    if (event.target !== dialog) return;
    const bounds = dialog.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right ||
        event.clientY < bounds.top || event.clientY > bounds.bottom) {
      dialog.close();
    }
  });
  dialog.addEventListener('close', () => {
    document.body.style.overflow = previousOverflow;
    trigger.focus({ preventScroll: true });
  });
});

const filterTrigger = document.querySelector('.experience-filter-trigger');
if (filterTrigger) {
  const menu = document.getElementById(filterTrigger.getAttribute('aria-controls'));
  const options = [...menu.querySelectorAll('.experience-filter')];
  const cards = [...document.querySelectorAll('.experience-card')];
  const label = filterTrigger.querySelector('.experience-filter-label');
  const count = document.querySelector('.experience-count');

  function setMenu(open) {
    menu.hidden = !open;
    filterTrigger.setAttribute('aria-expanded', String(open));
  }

  function readFilter() {
    const requested = new URL(location.href).searchParams.get('skill');
    const selected = options.find((option) => option.dataset.skill === requested) || options[0];
    const skill = selected.dataset.skill;
    for (const card of cards) {
      card.hidden = skill !== 'all' && !card.dataset.skills.split(' ').includes(skill);
    }
    for (const option of options) {
      option.setAttribute('aria-pressed', String(option === selected));
    }
    label.textContent = selected.textContent.trim();
    count.textContent = cards.filter((card) => !card.hidden).length + '件の実績';
  }

  filterTrigger.addEventListener('click', () => setMenu(menu.hidden));
  for (const option of options) {
    option.addEventListener('click', () => {
      const url = new URL(location.href);
      const skill = option.dataset.skill;
      if (skill === 'all') url.searchParams.delete('skill');
      else url.searchParams.set('skill', skill);
      history.pushState(null, '', url);
      readFilter();
      setMenu(false);
      filterTrigger.focus();
    });
  }
  document.addEventListener('click', (event) => {
    if (!event.target.closest('.experience-filter-wrap')) setMenu(false);
  });
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || menu.hidden) return;
    setMenu(false);
    filterTrigger.focus();
  });
  window.addEventListener('popstate', readFilter);
  readFilter();
}
