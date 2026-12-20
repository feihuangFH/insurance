// Measuring how the site is used, without collecting anything that identifies a reader.
// Sends a few events to the site's Google Analytics (loaded by Quarto, IP anonymised):
//   start_card_click  which homepage "What do you want to do?" link was clicked
//   search            what was typed into the site search (after a pause)
//   page_helpful      the answer to "Was this page helpful?"
//   quiz_start / quiz_complete  sent from _quiz.html; the total score only, never the answers
// Nothing here runs if Google Analytics is blocked or not loaded.
(function () {
  function track(name, params) {
    if (typeof window.gtag === 'function') window.gtag('event', name, params || {});
  }
  window.ieTrack = track;

  var zh = (document.documentElement.lang || '').indexOf('zh') === 0;
  var lang = zh ? 'zh' : 'en';

  // Homepage cards.
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('.door a');
    if (!a) return;
    var card = a.closest('.door');
    var kicker = card && card.querySelector('.kicker');
    track('start_card_click', {
      card: kicker ? kicker.textContent.trim() : '',
      link_text: a.textContent.replace('→', '').trim(),
      link_url: a.getAttribute('href'),
      language: lang
    });
  });

  // Site search: send the term once the reader pauses typing.
  var timer, last = '';
  document.addEventListener('input', function (e) {
    if (!e.target.classList || !e.target.classList.contains('aa-Input')) return;
    clearTimeout(timer);
    var term = e.target.value.trim();
    timer = setTimeout(function () {
      if (term.length < 3 || term === last) return;
      last = term;
      track('search', { search_term: term.slice(0, 100), language: lang });
    }, 1500);
  });

  // "Was this page helpful?" on content pages.
  document.addEventListener('DOMContentLoaded', function () {
    var main = document.querySelector('main');
    var path = location.pathname.replace(/index\.html$/, '');
    if (!main || path === '/' || path === '/zh/' || document.getElementById('quiz')) return;
    var T = zh
      ? { q: '这一页对你有帮助吗？', yes: '有帮助', no: '没有帮助', thanks: '谢谢你的反馈。' }
      : { q: 'Was this page helpful?', yes: 'Yes', no: 'No', thanks: 'Thank you for your feedback.' };
    var box = document.createElement('div');
    box.className = 'helpful';
    var p = document.createElement('p');
    p.className = 'helpful-q';
    p.textContent = T.q;
    box.appendChild(p);
    [['yes', T.yes], ['no', T.no]].forEach(function (o) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'helpful-btn';
      b.textContent = o[1];
      b.addEventListener('click', function () {
        track('page_helpful', { helpful: o[0], page_path: location.pathname, language: lang });
        box.innerHTML = '';
        var t = document.createElement('p');
        t.className = 'helpful-q';
        t.setAttribute('role', 'status');
        t.textContent = T.thanks;
        box.appendChild(t);
      });
      box.appendChild(b);
    });
    var anchor = main.querySelector('.review-line') || main.querySelector('#quarto-bibliography, section.references, #refs');
    if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(box, anchor);
    else main.appendChild(box);
  });
})();
