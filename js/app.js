/* Cardápio do Tejada's Café.
   Tudo vem de dados/cardapio.json: a posição de uma categoria, ou de um item
   dentro dela, na lista é a posição em que aparece na tela. */
(async () => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const vibra = ms => navigator.vibrate?.(ms);

  /* Textos entram sempre por textContent, nunca como HTML */
  const el = (tag, cls, ...filhos) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    e.append(...filhos.filter(f => f != null));
    return e;
  };
  const icone = id => {
    const ns = 'http://www.w3.org/2000/svg', s = document.createElementNS(ns, 'svg'), u = document.createElementNS(ns, 'use');
    u.setAttribute('href', '#' + id); s.append(u); s.setAttribute('aria-hidden', 'true');
    return s;
  };
  /* "Cafés quentes" vira "Cafés" leve + "quentes" forte, como nos posts deles */
  const titulo = (tag, texto) => {
    const p = texto.trim().split(/\s+/), fim = p.pop();
    return el(tag, '', p.length ? p.join(' ') + ' ' : null, el('strong', '', fim));
  };
  const reais = v => typeof v === 'number' ? v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }) : 'Consulte';
  const preco = item => {
    if (item.disponivel === false) return el('span', 'preco', 'Esgotado hoje');
    if (item.opcoes?.length) {
      const min = Math.min(...item.opcoes.map(o => o.preco).filter(Number.isFinite));
      return el('span', 'preco', el('small', '', 'a partir de '), reais(Number.isFinite(min) ? min : null));
    }
    return el('span', 'preco', reais(item.preco));
  };

  /* ---------- dados ---------- */
  let dados;
  try {
    const r = await fetch('dados/cardapio.json');
    if (!r.ok) throw new Error(r.status);
    dados = await r.json();
  } catch (e) {
    console.error('Falha ao ler dados/cardapio.json', e);
    $('.carregando').textContent = 'Não foi possível carregar o cardápio. Verifique a internet e atualize a página.';
    return;
  }
  const loja = dados.loja;
  const cats = dados.categorias.filter(c => c.itens?.length);
  const fila = cats.flatMap((c, ci) => c.itens.map((item, i) => ({ item, cat: c, ci, i })));

  /* ---------- foto ---------- */
  const marcaLarga = (img, caixa) => {
    const ver = () => caixa.classList.toggle('larga', img.naturalWidth / img.naturalHeight > .88);
    img.complete && img.naturalWidth ? ver() : img.addEventListener('load', ver, { once: true });
  };
  const foto = (item, cheia) => {
    const caixa = el('span', 'foto');
    if (!item.foto) { caixa.append(icone('xicara')); return caixa; }
    const nova = cls => {
      const i = el('img', cls);
      i.loading = 'lazy'; i.decoding = 'async'; i.alt = cls === 'fundo' ? '' : item.nome; i.src = item.foto;
      return i;
    };
    const img = nova('nitida');
    img.addEventListener('error', () => caixa.replaceChildren(icone('xicara')), { once: true });
    if (item.foco) caixa.style.setProperty('--foco', item.foco);
    if (cheia) caixa.append(nova('fundo'));
    caixa.append(img);
    marcaLarga(img, caixa);
    return caixa;
  };

  /* ---------- capa ---------- */
  $('.capa-foto').src = loja.capa;
  $('.capa h1 span').textContent = loja.frase[0];
  $('.capa h1 strong').textContent = loja.frase[1];

  /* ---------- lista ---------- */
  const main = $('#cardapio'), trilhoDoca = $('.doca-trilho'), botoes = [];
  main.replaceChildren();
  let n = 0;
  cats.forEach((c, ci) => {
    const ul = el('ul', 'itens');
    c.itens.forEach(item => {
      const idx = n++;
      const b = el('button', 'item' + (item.disponivel === false ? ' esgotado' : ''),
        foto(item),
        el('span', 'info', item.selo ? el('span', 'selo', item.selo) : null, el('h3', '', item.nome),
          item.descricao ? el('span', 'desc', item.descricao) : null, preco(item)));
      b.type = 'button';
      b.addEventListener('click', () => abrir(idx));
      botoes.push(b);
      ul.append(el('li', '', b));
    });
    const s = el('section', 'cat', titulo('h2', c.nome),
      ci === 0 && dados.demonstracao ? el('p', 'demo', 'Versão de demonstração: os preços são ilustrativos.') : null, ul);
    s.id = c.id;
    s.style.zIndex = 29 - ci;
    main.append(s);

    const a = el('a', '', c.curto || c.nome);
    a.href = '#' + c.id;
    a.addEventListener('click', ev => {
      ev.preventDefault(); vibra(8);
      s.scrollIntoView({ behavior: calmo ? 'auto' : 'smooth' });
    });
    trilhoDoca.append(a);
  });

  /* ---------- doca: segue a categoria que está na tela ---------- */
  const links = [...trilhoDoca.querySelectorAll('a')], marca = $('.doca-marca');
  let ativa = -1;
  const marcar = i => {
    const a = links[i]; if (!a) return;
    ativa = i;
    links.forEach((l, k) => { l.classList.toggle('ativa', k === i); k === i ? l.setAttribute('aria-current', 'true') : l.removeAttribute('aria-current'); });
    marca.style.setProperty('--x', a.offsetLeft + 'px');
    marca.style.setProperty('--w', a.offsetWidth + 'px');
    trilhoDoca.scrollTo({ left: a.offsetLeft - (trilhoDoca.clientWidth - a.offsetWidth) / 2 });
  };
  const olho = new IntersectionObserver(es => es.forEach(e => e.isIntersecting && marcar(e.target.id === 'visita' ? cats.length - 1 : cats.findIndex(c => c.id === e.target.id))),
    { rootMargin: '-45% 0px -54% 0px' });
  document.querySelectorAll('.cat, #visita').forEach(s => olho.observe(s));
  marcar(0);
  document.fonts?.ready.then(() => marcar(ativa));
  addEventListener('resize', () => marcar(ativa));

  /* ---------- vitrine ---------- */
  const vit = $('.vitrine'), trilho = $('.trilho'), barra = $('.fila'), rotulo = $('.vitrine-cat');
  const quadros = fila.map(({ item }) => {
    const q = el('article', 'quadro', foto(item, true),
      el('div', 'texto', item.selo ? el('span', 'selo', item.selo) : null, titulo('h3', item.nome),
        item.descricao ? el('p', 'desc', item.descricao) : null,
        item.opcoes?.length && item.disponivel !== false
          ? el('ul', 'opcoes', ...item.opcoes.map(o => el('li', '', o.nome + ' ', el('span', 'preco', reais(o.preco)))))
          : preco(item)));
    trilho.append(q);
    return q;
  });
  let atual = -1;
  const focar = i => {
    if (i === atual || !fila[i]) return;
    const { cat, i: pos } = fila[i];
    if (barra.dataset.cat !== cat.id) {
      barra.dataset.cat = cat.id;
      barra.replaceChildren(...cat.itens.map(() => el('i')));
    }
    [...barra.children].forEach((b, k) => b.classList.toggle('cheia', k <= pos));
    rotulo.textContent = `${cat.nome}, ${pos + 1} de ${cat.itens.length}`;
    quadros[atual]?.classList.remove('entrou');
    quadros[i].classList.add('entrou');
    if (atual >= 0 && vit.open) vibra(6);
    atual = i;
    [i - 1, i + 1].forEach(k => quadros[k]?.querySelectorAll('img').forEach(m => m.loading = 'eager'));
  };
  let quadroRaf = 0;
  trilho.addEventListener('scroll', () => {
    cancelAnimationFrame(quadroRaf);
    quadroRaf = requestAnimationFrame(() => vit.open && focar(Math.round(trilho.scrollLeft / trilho.clientWidth)));
  }, { passive: true });
  const irPara = (i, suave) => trilho.scrollTo({ left: i * trilho.clientWidth, behavior: suave && !calmo ? 'smooth' : 'instant' });

  /* Troca de tela com a foto "voando", quando o navegador suporta */
  const voar = (de, muda, para) => {
    if (!document.startViewTransition || calmo) { muda(); return Promise.resolve(); }
    if (de) de.style.viewTransitionName = 'prato';
    const t = document.startViewTransition(() => {
      if (de) de.style.viewTransitionName = '';
      muda();
      const p = para(); if (p) p.style.viewTransitionName = 'prato';
    });
    t.ready.catch(() => {});   // girar o celular no meio do efeito só pula a animação
    return t.finished.catch(() => {}).then(() => { const p = para(); if (p) p.style.viewTransitionName = ''; });
  };

  function abrir(i) {
    if (vit.open || fechando) return;
    vibra(10);
    quadros[i].querySelectorAll('img').forEach(m => m.loading = 'eager');
    voar($('.foto', botoes[i]), () => {
      vit.showModal(); trilho.focus({ preventScroll: true });
      atual = -1; irPara(i); focar(i);
      document.documentElement.style.overflow = 'hidden';
    }, () => $('.foto', quadros[i]));
    history.pushState({ vitrine: true }, ''); empilhado = true;   // o "voltar" do Android fecha a vitrine
    let viu; try { viu = localStorage.dica; localStorage.dica = 1; } catch {}
    if (!viu && fila.length > 1) {
      const d = el('div', 'dica', 'Deslize para o próximo');
      vit.append(d); setTimeout(() => d.remove(), 2700);
    }
  }
  /* Cada abertura empilha uma entrada no histórico e só pode desempilhar uma,
     senão o cliente sai do cardápio */
  let fechando = false, empilhado = false;
  const desempilha = () => { if (empilhado) { empilhado = false; history.back(); } };
  function fechar() {
    if (!vit.open || fechando) return;
    fechando = true;
    const i = atual, b = botoes[i];
    voar($('.foto', quadros[i]), () => {
      vit.close();
      vit.style.transform = '';
      document.documentElement.style.overflow = '';
      const r = b.getBoundingClientRect();
      if (r.top < 0 || r.bottom > innerHeight - 70) b.scrollIntoView({ block: 'center', behavior: 'instant' });
      b.focus({ preventScroll: true });
    }, () => $('.foto', b)).then(() => { fechando = false; });
    desempilha();
  }
  history.scrollRestoration = 'manual';          // senão o "voltar" desfaz a rolagem até o item
  addEventListener('popstate', () => { empilhado = false; fechar(); });
  if (history.state?.vitrine) history.replaceState(null, '');
  vit.addEventListener('cancel', e => { e.preventDefault(); fechar(); });
  /* O Chrome Android pode fechar o dialog direto pelo gesto de voltar */
  vit.addEventListener('close', () => {
    if (fechando) return;
    document.documentElement.style.overflow = '';
    desempilha();
  });
  $('.fechar').addEventListener('click', fechar);
  vit.addEventListener('keydown', e => {
    const passo = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (passo) { e.preventDefault(); irPara(Math.max(0, Math.min(fila.length - 1, atual + passo)), true); }
  });
  addEventListener('resize', () => vit.open && irPara(atual));

  /* Toque nas laterais passa o item; arrastar para baixo fecha */
  let y0 = null, x0 = 0, dy = 0;
  trilho.addEventListener('pointerdown', e => { if (e.isPrimary) { y0 = e.clientY; x0 = e.clientX; dy = 0; } });
  trilho.addEventListener('pointermove', e => {
    if (y0 === null || e.pointerType === 'mouse') return;
    dy = Math.max(0, e.clientY - y0);
    if (dy > 8) vit.style.transform = `translateY(${dy}px) scale(${1 - Math.min(dy, 400) / 2600})`;
  });
  const solta = e => {
    if (y0 === null) return;
    const toque = e.type === 'pointerup' && Math.abs(e.clientX - x0) < 8 && Math.abs(e.clientY - y0) < 8;
    y0 = null;
    if (e.type === 'pointerup' && dy > 110) return fechar();
    if (vit.style.transform && !calmo) vit.animate([{ transform: vit.style.transform }, { transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.2,.9,.25,1)' });
    vit.style.transform = '';
    if (toque) {
      const r = trilho.getBoundingClientRect(), p = (e.clientX - r.left) / r.width;
      if (p > .66 && atual < fila.length - 1) irPara(atual + 1, true);
      else if (p < .34 && atual > 0) irPara(atual - 1, true);
    }
  };
  trilho.addEventListener('pointerup', solta);
  trilho.addEventListener('pointercancel', solta);

  /* ---------- a foto acompanha a inclinação do celular ---------- */
  if (!calmo && 'DeviceOrientationEvent' in window && !DeviceOrientationEvent.requestPermission) {
    let bx = null, by = 0, x = 0, y = 0, raf = 0;
    const lim = v => Math.max(-10, Math.min(10, v));
    addEventListener('deviceorientation', e => {
      if (e.gamma == null) return;
      if (bx === null) { bx = e.gamma; by = e.beta; }
      bx += (e.gamma - bx) * .02; by += (e.beta - by) * .02;      // o ponto neutro segue a mão devagar
      x += (lim((e.gamma - bx) * .7) - x) * .15; y += (lim((e.beta - by) * .7) - y) * .15;
      raf ||= requestAnimationFrame(() => {
        raf = 0;
        const alvo = vit.open ? quadros[atual] : scrollY < innerHeight ? $('.capa') : null;
        alvo?.style.setProperty('--tx', x.toFixed(1) + 'px');
        alvo?.style.setProperty('--ty', y.toFixed(1) + 'px');
      });
    });
  }

  /* ---------- horário, no fuso da loja ---------- */
  const agoraSP = () => {
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: 'America/Sao_Paulo', weekday: 'short', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
      .formatToParts(new Date()).map(x => [x.type, x.value]));
    const feriado = (loja.feriados || []).includes(`${p.month}-${p.day}`);
    const dia = feriado || p.weekday === 'Sun' ? 'domingoEFeriado' : p.weekday === 'Sat' ? 'sabado' : 'semana';
    return { dia, hora: `${p.hour}:${p.minute}` };
  };
  const bonito = h => h.replace(/^0/, '').replace(':00', 'h').replace(':', 'h');
  const situacao = () => {
    const { dia, hora } = agoraSP(), [abre, fecha] = loja.horarios[dia], s = $('.situacao');
    const aberto = hora >= abre && hora < fecha;
    s.textContent = aberto ? `Aberto até ${bonito(fecha)}` : hora < abre ? `Abre às ${bonito(abre)}` : 'Fechado agora';
    s.classList.toggle('aberto', aberto);
    s.hidden = false;
    return dia;
  };

  /* ---------- rodapé ---------- */
  const hoje = situacao();
  setInterval(situacao, 60000);
  const link = (txt, url) => { const a = el('a', '', txt); a.href = url; a.target = '_blank'; a.rel = 'noopener'; return a; };
  $('#visita').append(
    titulo('h2', 'Vem tomar um café'),
    el('p', '', loja.endereco),
    el('ul', 'horas', ...[['semana', 'Segunda a sexta'], ['sabado', 'Sábado'], ['domingoEFeriado', 'Domingo e feriado']]
      .map(([k, nome]) => el('li', k === hoje ? 'hoje' : '', el('span', '', nome), el('span', '', loja.horarios[k].map(bonito).join(' às '))))),
    el('div', 'acoes',
      link('WhatsApp ' + loja.whatsappTexto, 'https://wa.me/' + loja.whatsapp),
      link('Como chegar', loja.mapa),
      loja.ifood ? link('Pedir no iFood', loja.ifood) : null,
      link('Instagram', 'https://www.instagram.com/' + loja.instagram)));
})();
