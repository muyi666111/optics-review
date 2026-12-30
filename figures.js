(() => {
  const assetPath = /\/assets\/[\da-f]{24}\.(?:jpg|webp|png|svg)$/;
  const thumbnails = [...document.querySelectorAll('main img[src]')];
  const originalViewers = [...document.querySelectorAll('#gallery img, #viewer img, #picture img')];
  const statusByImage = new WeakMap();
  const failureByImage = new WeakMap();

  function retryUrl(image) {
    const src = image.getAttribute('src');
    if (!src) return null;
    const url = new URL(src, location.href);
    if (url.origin !== location.origin || !assetPath.test(url.pathname)) return null;
    url.searchParams.set('retry', Date.now());
    return url.href;
  }

  function removeStatus(image) {
    const status = statusByImage.get(image);
    if (status) status.remove();
    statusByImage.delete(image);
  }

  function showFailure(image) {
    removeStatus(image);
    const status = document.createElement('button');
    status.type = 'button';
    status.className = 'figure-retry';
    status.textContent = '图片加载失败，点此重试';
    status.addEventListener('click', () => {
      const retry = retryUrl(image);
      if (!retry) return;
      failureByImage.delete(image);
      removeStatus(image);
      image.loading = 'eager';
      image.src = retry;
    });
    const anchor = image.closest('button') || image;
    anchor.after(status);
    statusByImage.set(image, status);
  }

  function watch(image) {
    const onError = () => {
      const failed = image.getAttribute('src');
      const retry = retryUrl(image);
      if (!retry) return;
      const base = retry.split('?')[0];
      if (failureByImage.get(image) === base) {
        showFailure(image);
        return;
      }
      failureByImage.set(image, base);
      setTimeout(() => {
        if (image.getAttribute('src') === failed) image.src = retry;
      }, 400);
    };
    image.addEventListener('error', onError);
    image.addEventListener('load', () => {
      removeStatus(image);
      failureByImage.delete(image);
    });
    // Some images finish loading before this script runs.
    if (image.getAttribute('src') && image.complete && !image.naturalWidth) onError();
  }

  // Prompt WebKit to start loads near the reading position, including after anchor jumps
  // and when a previously hidden answer enters view.
  if ('IntersectionObserver' in window) {
    const nearby = new IntersectionObserver((entries, observer) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.loading = 'eager';
        observer.unobserve(entry.target);
      }
    }, {rootMargin: '320px 0px'});
    thumbnails.filter(image => image.loading === 'lazy').forEach(image => nearby.observe(image));
  }

  for (const image of originalViewers) {
    image.loading = 'eager';
    image.decoding = 'async';
    const gallery = image.closest('dialog');
    const sourceChange = new MutationObserver(() => {
      removeStatus(image);
      if (!image.src.includes('?retry=')) failureByImage.delete(image);
    });
    sourceChange.observe(image, {attributeFilter:['src']});
    gallery.addEventListener('close', () => removeStatus(image));
  }
  [...thumbnails,...originalViewers].forEach(watch);

  // The original galleries retain their navigation. Drawings and standalone photos
  // use the same single-tap behavior with their own viewer.
  const standalone = [
    ...thumbnails.filter(image => !image.closest('button, a')),
    ...document.querySelectorAll('main svg[role="img"][viewBox]')
  ];
  if (!standalone.length) return;
  const dialog = document.createElement('dialog');
  dialog.className = 'figure-overlay';
  dialog.setAttribute('aria-label','查看大图');
  dialog.innerHTML = '<div class="figure-toolbar"><b></b><button type="button">放大</button><button type="button">关闭</button></div><div class="figure-stage"><img alt=""></div>';
  document.body.append(dialog);
  const [zoom,close] = dialog.querySelectorAll('button');
  const stage = dialog.querySelector('.figure-stage');
  const enlarged = stage.querySelector('img');
  const heading = dialog.querySelector('b');
  let objectUrl;
  watch(enlarged);

  function fit() {
    stage.classList.remove('figure-full');
    stage.scrollTo(0,0);
    zoom.textContent = '放大';
  }
  function changeZoom() {
    const full = stage.classList.toggle('figure-full');
    if (!full) fit();
    else zoom.textContent = '适合窗口';
  }
  zoom.addEventListener('click', changeZoom);
  enlarged.addEventListener('click', changeZoom);
  close.addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => {
    if (objectUrl) URL.revokeObjectURL(objectUrl);
    objectUrl = undefined;
    enlarged.removeAttribute('src');
    enlarged.removeAttribute('style');
    removeStatus(enlarged);
  });

  for (const figure of standalone) {
    figure.classList.add('figure-target');
    figure.setAttribute('tabindex','0');
    figure.setAttribute('role','button');
    const caption = figure.getAttribute('aria-label') || figure.getAttribute('alt') || '课件图片';
    figure.setAttribute('aria-label','放大图片：'+caption);
    function open() {
      if (dialog.open) return;
      fit();
      heading.textContent = caption;
      enlarged.alt = caption;
      if (figure instanceof SVGElement) {
        const copy = figure.cloneNode(true);
        copy.removeAttribute('tabindex');
        copy.removeAttribute('class');
        const {width,height} = figure.viewBox.baseVal;
        copy.setAttribute('width',width);
        copy.setAttribute('height',height);
        objectUrl = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(copy)], {type:'image/svg+xml;charset=utf-8'}));
        stage.style.setProperty('--figure-full-width', Math.max(700,width*1.8)+'px');
        enlarged.style.background = getComputedStyle(figure).backgroundColor;
        enlarged.src = objectUrl;
      } else {
        stage.style.setProperty('--figure-full-width','auto');
        enlarged.src = figure.currentSrc || figure.src;
      }
      dialog.showModal();
    }
    figure.addEventListener('click', open);
    figure.addEventListener('keydown', event => {
      if (!['Enter',' '].includes(event.key)) return;
      event.preventDefault();
      open();
    });
  }
})();
