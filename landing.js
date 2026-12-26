(() => {
  const apple = /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const platform = /Android/i.test(navigator.userAgent) ? 'android' : apple ? 'ios' : null;
  if (platform) {
    document.documentElement.dataset.platform = platform;
    const android = platform === 'android';
    document.querySelectorAll('.ctas').forEach(group => {
      const primary = group.querySelector('.' + platform);
      const alternate = group.querySelector(android ? '.ios' : '.android');
      group.prepend(primary);
      primary.className = 'btn btn-main ' + platform;
      alternate.className = 'btn btn-dark alternate';
      alternate.querySelector('span').textContent = android ? 'Для iPhone' : 'Для Android';
      primary.querySelector('span').textContent = android ? 'Скачать на Android' : 'Скачать бесплатно в App Store';
      const secondary = group.nextElementSibling;
      secondary.querySelector('.systems').replaceWith(alternate);
    });
    const main = document.querySelector('.hero .btn-main');
    for (const link of document.querySelectorAll('.nav-cta, .price-link')) link.href = main.href;
  }

  const days = document.querySelectorAll('.plan-days button');
  for (const day of days) {
    day.addEventListener('click', () => {
      for (const item of days) {
        item.setAttribute('aria-pressed', String(item === day));
        document.getElementById(item.getAttribute('aria-controls')).hidden = item !== day;
      }
    });
  }
})();
