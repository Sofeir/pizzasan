const QTY = '<div class="qty"><button type="button" aria-label="Меньше">−</button>' +
  '<input type="text" inputmode="numeric" autocomplete="off" aria-label="Количество">' +
  '<button type="button" aria-label="Больше">+</button></div>';
const items = [];
const rows = $('#rows');
const count = $('#count');
const form = $('#form1');
let total = 0;

function $(s) {
  return document.querySelector(s);
}

function money(n) {
  return n.toLocaleString('ru-RU') + ' ₽';
}

class Item {
  constructor(card, name, price) {
    this.card = card;
    this.price = price;
    this.n = 0;
    this.row = document.createElement('li');
    this.row.className = 'row';
    this.row.innerHTML = '<p><b>' + name + '</b><small>' + money(price) + '</small></p>' +
      QTY + '<b></b>';
    rows.appendChild(this.row);
    card.querySelector('.buy').insertAdjacentHTML('beforeend', QTY);
    this.bind(card);
    this.bind(this.row);
    card.querySelector('.add').onclick = () => {
      this.n = 1;
      count.classList.add('bump');
      render();
    };
  }

  bind(box) {
    const input = box.querySelector('.qty input');
    const btn = box.querySelectorAll('.qty button');
    btn[0].onclick = () => { this.n--; render(); };
    btn[1].onclick = () => { this.n = Math.min(this.n + 1, 99); render(); };
    input.oninput = () => {
      input.value = input.value.replace(/\D/g, '').slice(0, 2);
      if (+input.value) this.n = +input.value;
      render();
    };
    input.onblur = () => { if (!+input.value) this.n = 1; render(); };
  }
}

class Lavash extends Item {
  constructor(card) {
    super(card, card.dataset.name, +card.dataset.price);
  }
}

class Sauce extends Item {
  constructor(card) {
    super(card, 'Соус ' + card.dataset.name, 55);
  }
}

function render() {
  let all = 0;
  total = 0;
  items.forEach(i => {
    i.card.classList.toggle('in', i.n > 0);
    i.row.hidden = !i.n;
    i.row.lastChild.textContent = money(i.price * i.n);
    [i.card, i.row].forEach(box => {
      const input = box.querySelector('.qty input');
      if (input != document.activeElement) input.value = i.n;
    });
    all += i.n;
    total += i.price * i.n;
  });
  count.textContent = all;
  $('#empty').hidden = all > 0;
  $('#sumbox').hidden = !all;
  $('#total').textContent = money(total);
}

document.querySelectorAll('.slide').forEach(c => items.push(new Lavash(c)));
document.querySelectorAll('.card-sauce').forEach(c => items.push(new Sauce(c)));
render();
count.onanimationend = () => count.classList.remove('bump');

const head = $('header');
$('.burger').onclick = () => head.classList.toggle('open');
document.querySelectorAll('nav a').forEach(a => {
  a.onclick = () => head.classList.remove('open');
});

const track = $('.track');
const slides = Array.from(track.children);
const dots = document.querySelectorAll('.dots button');
let cur = 0;

function go(i) {
  const k = (i + slides.length) % slides.length;
  track.scrollTo({ left: k * track.clientWidth });
}

$('.prev').onclick = () => go(cur - 1);
$('.next').onclick = () => go(cur + 1);
dots.forEach((d, i) => { d.onclick = () => go(i); });

const look = new IntersectionObserver(list => {
  list.forEach(e => {
    if (!e.isIntersecting) return;
    cur = slides.indexOf(e.target);
    slides.forEach((s, i) => s.classList.toggle('on', i == cur));
    dots.forEach((d, i) => d.classList.toggle('on', i == cur));
  });
}, { root: track, threshold: 0.6 });
slides.forEach(s => look.observe(s));

document.documentElement.classList.add('js');
const seen = new IntersectionObserver(list => {
  list.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.classList.add('show');
    seen.unobserve(e.target);
  });
}, { threshold: 0.12 });
document.querySelectorAll('.fade').forEach(f => seen.observe(f));

function check() {
  let bad = null;
  const pickup = form.elements.way.value == 'pickup';
  form.querySelectorAll('[data-need]').forEach(input => {
    const v = input.value.trim();
    let msg = v ? '' : input.dataset.need;
    if (v && input.type == 'tel' && v.replace(/\D/g, '').length < 10) {
      msg = 'В номере должно быть минимум 10 цифр';
    }
    if (pickup && input.closest('.addr')) msg = '';
    input.nextElementSibling.textContent = msg;
    input.classList.toggle('bad', msg != '');
    if (msg && !bad) bad = input;
  });
  if (bad) bad.focus();
  return !bad;
}

form.oninput = e => {
  e.target.classList.remove('bad');
  if (e.target.dataset.need) e.target.nextElementSibling.textContent = '';
};

form.onsubmit = e => {
  e.preventDefault();
  $('#cerr').textContent = total ? '' : 'Корзина пуста. Выберите вкус.';
  if (!check() || !total) return;
  const f = form.elements;
  let where = 'Самовывоз: Рябинина 21';
  if (f.way.value == 'delivery') {
    where = f.city.value + ', ' + f.street.value + ', д. ' + f.house.value;
    if (f.door.value) where += ', подъезд ' + f.door.value;
    if (f.flat.value) where += ', кв. ' + f.flat.value;
  }
  $('#dsum').textContent = money(total);
  $('#dwhere').textContent = where;
  $('#dpay').textContent = f.pay.value;
  items.forEach(i => { i.n = 0; });
  render();
  form.reset();
  $('#fcard').hidden = true;
  $('#done').hidden = false;
  $('#done').scrollIntoView({ block: 'center' });
};

$('#again').onclick = () => {
  $('#done').hidden = true;
  $('#fcard').hidden = false;
};
