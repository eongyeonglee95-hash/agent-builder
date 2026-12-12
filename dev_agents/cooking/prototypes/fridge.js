(() => {
  'use strict';
  const P = window.TablePantry;
  const $ = (selector, base = document) => base.querySelector(selector);
  const escape = text => String(text).replace(/[&<>"]/g, ch => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'
  })[ch]);
  const sheet = $('#sheet');
  const places = { upper: '상부칸', lower: '하부칸', pantry: '찬장', freezer: '냉동실' };
  // Example package dates, quantities and shelf positions for the local preview.
  const sample = [
    ['콩나물', 'sprouts', '1봉', 'upper', 1], ['두부', 'tofu', '1모', 'upper', 3],
    ['우유', 'milk', '1병', 'upper', 6], ['달걀', 'eggs', '6개', 'upper', 20],
    ['닭다리살', 'chicken', '600g', 'lower', 1], ['배추', 'cabbage', '½통', 'lower', 2],
    ['오이', 'cucumber', '2개', 'lower', 4], ['토마토', 'tomato', '1팩', 'lower', 4],
    ['버섯', 'mushroom', '1팩', 'lower', 4],
    ['대파', 'scallions', '2대', 'lower', 6], ['당근', 'carrot', '2개', 'lower', 9],
    ['쌀', 'rice', '1kg', 'pantry'], ['감자', 'potato', '3개', 'pantry'], ['양파', 'onion', '2개', 'pantry']
  ];
  const images = new Map(sample.map(([name, file]) => [name, file + '.jpg']));
  for (const [name, file] of Object.entries({
    사과: 'apple', 마늘: 'garlic', 소고기: 'beef', 무: 'radish', 간장: 'soy-sauce'
  })) images.set(name, file + '.jpg');

  const storageKey = 'hankki.fridge-directions.v1';
  function after(days) {
    const date = new Date();
    date.setDate(date.getDate() + days);
    return P.today(date);
  }
  function initialStock() {
    return sample.map(([name, , quantity, place, days]) => ({
      name, place, quantity, useBy: days == null ? '' : after(days)
    }));
  }
  let items = initialStock();
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (Array.isArray(saved)) items = saved;
  } catch { /* A file preview can have storage disabled. */ }
  let limit = 0, timer;
  const closed = new Set();
  function toast(message, undo) {
    const box = $('#toast');
    box.textContent = message;
    if (undo) {
      const button = document.createElement('button');
      button.textContent = '되돌리기';
      button.onclick = () => { undo(); box.hidden = true; };
      box.append(button);
    }
    box.hidden = false;
    clearTimeout(timer);
    timer = setTimeout(() => { box.hidden = true; }, undo ? 5500 : 1800);
  }
  function save() {
    render();
    try { localStorage.setItem(storageKey, JSON.stringify(items)); }
    catch { toast('이 창에서만 유지됩니다'); }
  }

  function photo(name) {
    const file = images.get(P.key(name));
    if (file) return `<img src="../mobile/assets/market/${file}" alt="">`;
    return `<span class="substitute">${escape(name.slice(0, 7))}</span>`;
  }
  function caption(item, freshness) {
    if (freshness?.left == null) {
      const label = images.has(P.key(item.name)) ? item.name : item.quantity || '–';
      return `<span class="stamp unknown">${escape(label)}</span>`;
    }
    const {left, useBy} = freshness;
    const style = left < 0 ? 'past' : left <= 3 ? 'soon' : left <= 7 ? 'week' : 'later';
    const text = left < 0 ? '기한 지남' : left === 0 ? '오늘' : left === 1 ? '내일'
      : useBy.split('-').slice(1).map(Number).join('.');
    return `<time class="stamp ${style}" datetime="${useBy}">${text}</time>`;
  }
  function tile({item, index, freshness}) {
    const title = escape([item.name, item.quantity, P.remainingLabel(freshness)].filter(Boolean).join(' · '));
    return `<button class="item" data-item="${index}" aria-label="${title}" title="${title}">
      ${photo(item.name)}${caption(item, freshness)}</button>`;
  }
  function placeIcon(place) {
    const symbols = {
      upper: '<rect x="6.5" y="4.5" width="11" height="4" rx="1" fill="currentColor" stroke="none"/>',
      lower: '<rect x="6.5" y="13.5" width="11" height="6" rx="1" fill="currentColor" stroke="none"/>',
      freezer: '<path d="M12 6v12m-5-9 10 6M7 15l10-6"/>',
      pantry: '<path d="M12 2v19M9 10v3m6-3v3M6 21v1m12-1v1"/>'
    };
    return `<svg class="where" viewBox="0 0 24 24" aria-hidden="true">
      <rect x="3.5" y="2" width="17" height="19" rx="3"/>
      ${place === 'upper' || place === 'lower' ? '<path d="M4 11h16"/>' : ''}
      ${symbols[place]}</svg>`;
  }
  function compartment(place, rows) {
    if (!rows.length && (limit || place === 'freezer')) return '';
    const label = places[place], isClosed = closed.has(place);
    // Keep each column aligned. A spare slot can add to that specific shelf.
    const shelves = [];
    for (let offset = 0; offset < rows.length; offset += 4) {
      const cells = rows.slice(offset, offset + 4).map(tile);
      if (!limit && cells.length < 4) {
        cells.push(`<button class="item add-here" data-add="manual" data-place="${place}" aria-label="${label}에 재료 추가">
          <span class="slot"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M12 5v14"/></svg></span>
          <span class="stamp">추가</span></button>`);
      }
      shelves.push(`<div class="shelf">${cells.join('')}</div>`);
    }
    return `<section class="bin${place === 'pantry' ? ' room' : isClosed ? ' closed' : ''}">
      <h2><button class="bin-toggle" data-door="${place}" aria-expanded="${!isClosed}" aria-controls="bin-${place}">
        ${placeIcon(place)}${label}<small>${rows.length}</small>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 15 6-6 6 6"/></svg>
      </button></h2>
      <div id="bin-${place}" ${isClosed ? 'hidden' : ''}>
        ${shelves.join('') || `<button class="empty" data-add="manual" data-place="${place}">＋ 재료 추가</button>`}
      </div>
    </section>`;
  }
  function stockByDate() {
    return items.map((item, index) => ({ item, index, freshness: P.freshness(item) }))
      .sort((a,b) => (a.freshness?.left ?? Infinity) - (b.freshness?.left ?? Infinity));
  }
  const within = (date, days) => date?.left != null && date.left >= 0 && date.left <= days;
  function renderExpiry(filter = '3') {
    const stock = stockByDate();
    const buckets = [
      ['3', '3일 이내', date => within(date, 3)], ['7', '7일 이내', date => within(date, 7)],
      ['later', '8일 이상', date => date?.left > 7], ['unknown', '기한 미정', date => date?.left == null]
    ];
    if (stock.some(row => row.freshness?.left < 0)) buckets.push(['past','지남', date => date?.left < 0]);
    $('.pantry-filters').innerHTML = buckets.map(([key, label, match]) =>
      `<button class="filter" data-expiry="${key}" aria-pressed="${filter===key}">${label}<b>${stock.filter(row => match(row.freshness)).length}개</b></button>`
    ).join('');
    const match = buckets.find(([key]) => key === filter)[2];
    $('#expiry-lists').innerHTML = stock.filter(row => match(row.freshness)).map(({item,index,freshness}) =>
      `<button class="date-row" data-item="${index}"><span class="preview">${photo(item.name)}</span>
        <b>${escape(item.name)}</b><small>${places[item.place]}</small>${P.remainingLabel(freshness)}</button>`
    ).join('') || '<p class="no-items">해당 재료 없음</p>';
  }
  function render() {
    const stock = stockByDate();
    const due = days => days ? stock.filter(row => within(row.freshness, days)) : stock;
    $('.periods').innerHTML = [0, 3, 7].map(days =>
      `<button data-limit="${days}" aria-pressed="${limit === days}">${days ? days+'일 이내' : '전체'}<b>${due(days).length}</b></button>`
    ).join('');
    const visible = due(limit);
    const group = place => compartment(place, visible.filter(row => row.item.place === place));
    const cold = group('upper') + group('lower') + group('freezer');
    $('#shelves').innerHTML = (cold ? `<div class="cabinet">${cold}</div>` : '') + group('pantry')
      || '<p class="no-items">해당 재료 없음</p>';
  }

  const closeIcon = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M6 18 18 6"/></svg>';
  function pictureRow(item, editing) {
    const options = Object.entries(places).map(([key, place]) =>
      `<option value="${key}" ${key === item.place ? 'selected' : ''}>${place}</option>`
    ).join('');
    return `<fieldset class="stock-row">
      <div class="row-name">
        <span class="preview">${photo(item.name)}</span>
        <input name="name" required maxlength="30" placeholder="재료명" aria-label="재료명" value="${escape(item.name)}">
        <input name="quantity" maxlength="20" placeholder="수량" aria-label="수량" value="${escape(item.quantity)}">
        ${editing ? '' : `<button type="button" class="omit" aria-label="${escape(item.name || '재료')} 제외">${closeIcon}</button>`}
      </div>
      <div class="row-settings">
        <label>위치<select name="place">${options}</select></label>
        <label>기한<input name="useBy" type="date" value="${escape(item.useBy)}"></label>
      </div>
    </fieldset>`;
  }
  function changeCount(form) {
    const rows = form.querySelectorAll('.stock-row');
    $('.submit', form).textContent = rows.length + '개 넣기';
    $('.submit', form).disabled = !rows.length;
  }
  function formFor(mode, place = 'upper', index = -1) {
    const editing = mode === 'edit', sample = mode === 'sample';
    const batch = sample ? [
      {name: '소고기', quantity: '300g', place: 'upper', useBy: after(2)},
      {name: '토마토', quantity: '1팩', place: 'lower', useBy: after(5)},
      {name: '사과', quantity: '3개', place: 'lower', useBy: after(10)},
      {name: '마늘', quantity: '1봉', place: 'lower', useBy: ''}
    ] : [editing ? items[index] : {name: '', quantity: '', place, useBy: ''}];
    const form = document.createElement('form');
    form.className = 'stock-form';
    form.innerHTML = `<header class="form-title">
        <h2 id="sheet-heading">${editing ? '재료 수정' : sample ? '사진 등록 예시' : '재료 추가'}</h2>
        <button type="button" class="dismiss" aria-label="닫기">${closeIcon}</button>
      </header>
      <div class="form-body">
        <div class="lines">${batch.map(row => pictureRow(row, editing)).join('')}</div>
        ${editing ? '' : '<button class="append" type="button">＋ 재료 추가</button>'}
      </div>
      <footer>
        ${editing ? '<button class="remove" type="button">다 썼어요</button>' : ''}
        <button class="submit">${editing ? '저장' : batch.length + '개 넣기'}</button>
      </footer>`;
    const finish = () => {
      if (sheet.open) sheet.close();
      if (!$('[data-view="shelves"]').classList.contains('active')) show('shelves');
    };
    $('.dismiss', form).onclick = finish;
    if (editing) {
      $('.remove', form).onclick = () => {
        const [removed] = items.splice(index, 1);
        finish();
        save();
        toast(removed.name + ' 삭제', () => { items.splice(index, 0, removed); save(); });
      };
    } else {
      $('.append', form).onclick = () => {
        const lines = $('.lines', form);
        lines.insertAdjacentHTML('beforeend', pictureRow({name: '', quantity: '', place, useBy: ''}, false));
        changeCount(form);
        $('input', lines.lastElementChild).focus();
      };
      form.addEventListener('click', e => {
        const omit = e.target.closest('.omit');
        if (!omit) return;
        omit.closest('fieldset').remove();
        changeCount(form);
      });
    }
    form.addEventListener('input', e => {
      if (e.target.name !== 'name') return;
      e.target.setCustomValidity(e.target.value.trim() ? '' : '재료명을 입력하세요');
      $('.preview', e.target.closest('fieldset')).innerHTML = photo(e.target.value.trim());
    });
    form.onsubmit = e => {
      e.preventDefault();
      const rows = Array.from(form.querySelectorAll('fieldset'), field => {
        const {name, quantity, useBy, place} = field.elements;
        return {name: name.value.trim(), quantity: quantity.value.trim(), useBy: useBy.value, place: place.value};
      });
      if (editing) items[index] = rows[0];
      else items.push(...rows);
      rows.forEach(row => closed.delete(row.place));
      limit = 0;
      finish();
      save();
      const first = editing ? index : items.length - rows.length;
      $(`[data-item="${first}"]`)?.scrollIntoView({block: 'nearest'});
    };
    return form;
  }
  function openForm(...params) {
    sheet.replaceChildren(formFor(...params));
    sheet.showModal();
    if (params[0] === 'manual') $('input', sheet).focus();
  }
  sheet.addEventListener('close', () => sheet.replaceChildren());
  sheet.addEventListener('click', event => { if (event.target === sheet) sheet.close(); });

  function show(view) {
    const intake = $('[data-view="intake"]');
    intake.replaceChildren();
    if (view === 'intake') intake.append(formFor('sample'));
    document.querySelectorAll('.direction-tab').forEach(button =>
      button.setAttribute('aria-pressed', String(button.dataset.concept === view)));
    document.querySelectorAll('.concept-view').forEach(section =>
      section.classList.toggle('active', section.dataset.view === view));
    if (view === 'shelves') render();
    if (view === 'expiry') renderExpiry();
    $('#main').scrollTop = 0;
  }
  document.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button || button.closest('form')) return;
    const d = button.dataset;
    if (d.concept) show(d.concept);
    if (d.expiry) renderExpiry(d.expiry);
    if (d.toast) toast(d.toast);
    if (d.add) openForm(d.add, d.place);
    if ('item' in d) openForm('edit', null, Number(d.item));
    if (d.limit) {
      limit = Number(d.limit);
      closed.clear();
      render();
      $(`[data-limit="${limit}"]`).focus({preventScroll: true});
    }
    if (d.door) {
      if (closed.has(d.door)) closed.delete(d.door);
      else closed.add(d.door);
      render();
      $(`[data-door="${d.door}"]`).focus({preventScroll: true});
    }
  });
  function start() {
    document.documentElement.classList.toggle('focus', location.hash === '#FR-01');
    show('shelves');
  }
  window.addEventListener('hashchange', start);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && !sheet.open) render();
  });
  start();
})();
