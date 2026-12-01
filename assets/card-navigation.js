// Only the photograph linking an overview to a detail page moves between documents.
(() => {
  const documentName = url => new URL(url).pathname.split('/').pop() || 'index.html';
  const isDetail = name => /^(?:product-[\w-]+|recipe-[\w-]+|regular|deep|renovation)\.html$/.test(name);

  function linkedPhoto(name) {
    const links = [...document.querySelectorAll('main a[href]')].filter(link =>
      link.origin === location.origin && documentName(link.href) === name
    );
    for (const link of links.sort((a, b) => Number(b === document.activeElement) - Number(a === document.activeElement))) {
      const poster = link.closest('.poster-wall');
      const photo = poster?.querySelector('img[data-photo="' + poster.dataset.current + '"]')
        || link.querySelector('img') || link.closest('article')?.querySelector('img');
      const rect = photo?.getBoundingClientRect();
      if (rect?.width && rect.bottom > 0 && rect.top < innerHeight) return photo;
    }
    return null;
  }

  function stage(transition, from, to, completion) {
    if (!transition) return;
    // The browser rejects ready when a navigation resumes without a shared photograph.
    transition.ready.catch(() => {});
    if (!from || !to || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      transition.skipTransition();
      return;
    }
    const originName = documentName(from);
    const destinationName = documentName(to);
    const detail = isDetail(destinationName) ? destinationName : isDetail(originName) ? originName : null;
    const current = documentName(location.href);
    const photo = detail && (detail === current
      ? document.querySelector('.item-pic img, .dish-hero img, .detail-hero img') || document.querySelector('main img')
      : linkedPhoto(detail));
    const rect = photo?.getBoundingClientRect();
    if (originName === destinationName || !rect?.width || rect.bottom < 0 || rect.top >= innerHeight) {
      transition.skipTransition();
      return;
    }
    photo.style.viewTransitionName = 'card-photograph';
    const reset = () => photo.style.removeProperty('view-transition-name');
    transition[completion].then(reset, reset);
  }
  addEventListener('pageswap', event => {
    stage(event.viewTransition, location.href, event.activation?.entry?.url, 'finished');
  });
  addEventListener('pagereveal', event => {
    stage(event.viewTransition, window.navigation?.activation?.from?.url, location.href, 'ready');
  });
})();
