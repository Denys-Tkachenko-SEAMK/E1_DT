console.log('app.js is loaded');

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function fetchJSON(url, onRetry = null, tries = 3) {
  for (let i = 1; i <= tries; i++) {
    const res = await fetch(url);
    if (res.status === 429 && i < tries) {
      const sec = Number(res.headers.get('Retry-After')) || 3;
      if (onRetry) onRetry(sec);
      await wait(sec * 1000);
      continue;
    }
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
  }
}


//listing js alue
const menuList = document.querySelector('#menu-list');
const menuStatus = document.querySelector('#menu-status');
const loadMoreBtn = document.querySelector('#load-more');

if (menuList && menuStatus) {
  const filterButtons = document.querySelectorAll('[data-filter]');
  let currentFilter = 'all';
  let nextCursor = null;

  function applyFilter(filter) {
    currentFilter = filter;
    const allCards = menuList.querySelectorAll('article');
    let visibleCount = 0;

    for (const card of allCards) {
      const diets = card.dataset.diet ? card.dataset.diet.split(' ') : [];
      const matches = filter === 'all' || diets.includes(filter);
      card.hidden = !matches;
      if (matches) visibleCount++;
    }

    menuStatus.textContent = `Showing ${visibleCount} of ${allCards.length}`;
  }

  function toCard(item) {
    const card = document.createElement('article');
    const includes = item.includes ?? [];
    card.dataset.diet = includes.join(' ');
    const h3 = document.createElement('h3');
    h3.textContent = item.name ?? 'Palvelu';

    const pDesc = document.createElement('p');
    pDesc.textContent = includes.length ? `Sisältää: ${includes.join(', ')}` : '';

    const pPrice = document.createElement('p');
    pPrice.className = 'price';
    pPrice.textContent = item.price_from != null ? `alkaen ${item.price_from} €` : 'Pyydä tarjous';
    card.append(h3, pDesc, pPrice);
    return card;
  }

  async function loadItems(isMore = false) {
    menuStatus.textContent = 'Ladataan…';
    try {
      const url = new URL('https://vectorsigma.org/briefer/api/v1/items');
      url.searchParams.set('customer', 4);
      url.searchParams.set('lang', 'fi');
      if (isMore && nextCursor) url.searchParams.set('cursor', nextCursor);

      const data = await fetchJSON(url, (sec) => {
              menuStatus.textContent = `Odotetaan ${sec} s…`;});

      const cards = (data.items ?? []).map(toCard);
      isMore ? menuList.append(...cards) : menuList.replaceChildren(...cards);

      nextCursor = data.next ?? null;
      if (loadMoreBtn) loadMoreBtn.hidden = !nextCursor;

      const total = menuList.querySelectorAll('article').length;
      total === 0 ? (menuStatus.textContent = 'Ei palveluita.') : applyFilter(currentFilter);
    } catch {
      menuStatus.textContent = 'Lataus epäonnistui. Päivitä sivu.';
    }
  }

  for (const button of filterButtons) {
    button.addEventListener('click', () => {
      for (const other of filterButtons) {
        other.setAttribute('aria-pressed', String(other === button));
      }
      applyFilter(button.dataset.filter);
      localStorage.setItem('e3-filter', button.dataset.filter);
    });
  }

  const savedFilter = localStorage.getItem('e3-filter');
  if (savedFilter) {
    const savedButton = document.querySelector(`[data-filter="${savedFilter}"]`);
    if (savedButton) savedButton.click();
  }

  if (loadMoreBtn) loadMoreBtn.addEventListener('click', () => loadItems(true));
  loadItems();
}


//listing end


//index aukitunnit table
const HourStatus = document.querySelector('#hours-status'); //see that? Hour (s) tatus ,play of words, BOOOM i've set it on fire 
const HoursBody = document.querySelector('#hours-body');

if (HourStatus && HoursBody) {
    async function loadOpenHours() {
    HourStatus.textContent = 'Ladataan…';


    try {
      const url = "https://vectorsigma.org/briefer/api/v1/customer?customer=4&lang=fi"
      const data = await fetchJSON(url, (sec) => {
              HourStatus.textContent = `Odotetaan ${sec} s…`;});
      let openHours = data.hours ?? [];

      const rows = [];

      for (const item of openHours) {
        const tr = document.createElement('tr');

        const dayCell = document.createElement('td');
        dayCell.textContent = item.days ?? '';

        const timeCell = document.createElement('td');
        timeCell.textContent = (item.open && item.close)
          ? `${item.open}–${item.close}`
          : (item.note ?? 'suljettu');

        tr.append(dayCell, timeCell);
        rows.push(tr);
      }



      const sundayRow = document.createElement('tr');
      sundayRow.innerHTML = '<td>su</td><td>suljettu</td>';
      rows.push(sundayRow);

      HoursBody.replaceChildren(...rows);
      HourStatus.textContent = '';
    } catch (error) {
      HourStatus.textContent = 'Aukioloaikoja ei voitu päivittää.';
    }
  }

  loadOpenHours();
}



//index uutisia
const news = document.querySelector('#news');
const newsbody = document.querySelector('#news-body');

if (news && newsbody) {
  const READ_NEWS_KEY = 'hakola-read-news';

function getReadIds() {
    try {
      return JSON.parse(localStorage.getItem(READ_NEWS_KEY)) ?? [];
    } catch {
      return [];
    }
  }

  function saveReadId(id) {
    const readIds = getReadIds();
    if (!readIds.includes(id)) {
      readIds.push(id);
      localStorage.setItem(READ_NEWS_KEY, JSON.stringify(readIds));
    }
  }

async function loadNews() {
    try {
      const url = new URL('https://vectorsigma.org/briefer/api/v1/news');
      url.searchParams.set('customer', 4);
      url.searchParams.set('lang', 'fi');

      const data = await fetchJSON(url);
      const items = (data.items ?? []).slice(0, 3);
      const readIds = getReadIds();
      const articles = [];

      for (const item of items) {
        const article = document.createElement('article');
        article.dataset.id = item.id;
  
        if (readIds.includes(item.id)) {
          article.dataset.read = 'true';
        }

        const dateEl = document.createElement('p');
        dateEl.textContent = new Date(item.date + 'T12:00').toLocaleDateString('fi-FI');

        const titleEl = document.createElement('h3');
        titleEl.textContent = item.title ?? '';

        const textEl = document.createElement('p');
        textEl.textContent = item.text ?? '';

        const readBtn = document.createElement('button');
        readBtn.type = 'button';
        readBtn.textContent = readIds.includes(item.id) ? 'Luettu' : 'Merkitse luetuksi';

        readBtn.addEventListener('click', () => {
          article.dataset.read = 'true';
          readBtn.textContent = 'Luettu';
          saveReadId(item.id);
        });

        article.append(dateEl, titleEl, textEl, readBtn);
        articles.push(article);
      }

      newsbody.replaceChildren(...articles);
    } catch (error) {
      newsbody.textContent = 'Uutisia ei voitu päivittää. Jos haluat tietää ajankohtaisista tarjouksistamme, ota meihin yhteyttä!';
    }
  }

  loadNews();
}


//end index








//contact lomakke ja jne




const contactForm = document.querySelector('#contact-form');
const formStatus = document.querySelector('#form-status');

if (contactForm && formStatus) {
  contactForm.noValidate = true;
  contactForm.querySelector('#date').min = new Date().toISOString().split('T')[0];

  let closedDates = [];

  async function loadClosedDates() {
    try {
      const url = "https://vectorsigma.org/briefer/api/v1/customer?customer=4&lang=fi"
      const data = await fetchJSON(url);
      closedDates = data.closed_dates ?? [];
    }
    catch (error) {
      closedDates = [];
    }
  }


  loadClosedDates();


  const fields = contactForm.querySelectorAll('input, textarea');

  function setFieldError(field, message) {
    document.querySelector(`#${field.id}-error`).textContent = message;
    if (message) {
      field.setAttribute('aria-invalid', 'true');
    } else {
      field.removeAttribute('aria-invalid');
    }
  }


  function getErrorMessage(field) {
    if (field.validity.valueMissing) return 'Tämä kenttä on pakollinen.';
    if (field.validity.patternMismatch) return 'Tarkista muoto (katso ohje yllä).';
    if (field.validity.rangeUnderflow) return 'Valitse tänään tai myöhempi päivä.';
    if (field.id === 'date' && field.value) {
      const dayOfWeek = new Date(field.value + 'T12:00').getDay();
      if (dayOfWeek === 0) {
        return 'Olemme suljettuna sunnuntaisin.';
      }
      if (closedDates.includes(field.value)) {
        return 'Olemme suljettuna valittuna päivänä.';
      }
    }

    return '';
  }


  function clearError(event) {
    const field = event.target;
    if (field.hasAttribute('aria-invalid') && !getErrorMessage(field)) {
      setFieldError(field, '');
    }
  }

  contactForm.addEventListener('input', clearError);
  contactForm.addEventListener('change', clearError);



  contactForm.addEventListener('submit', (event) => {
    event.preventDefault();
    let firstInvalid = null;

    for (const field of fields) {
      const error = getErrorMessage(field);
      setFieldError(field, error);
      if (error && !firstInvalid) {
        firstInvalid = field;
      }
    }

    if (firstInvalid) {
      formStatus.textContent = '';
      firstInvalid.focus();
      return;
    }

    const name = contactForm.elements.name.value;
    formStatus.textContent = `Kiitos, ${name}! Huoltopyyntösi on valmis.`;
    contactForm.reset();
  });







}

