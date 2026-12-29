'use strict';

const find = selector => document.querySelector(selector);
const form = find('.add-form');
const titleInput = find('#artifact-title');
const categoryInput = find('#artifact-category');
const imageInput = find('#artifact-image');
const search = find('#search');
const gallery = find('#gallery');
const tabs = find('#tabs');
const banner = find('#banner');
const dialog = find('dialog');

let activeCategory = '';
let onlyFavorites = false;

function create(tag, text = '') {
    const element = document.createElement(tag);
    element.textContent = text;
    return element;
}

function filterCards() {
    const query = search.value.trim().toLowerCase();
    let visible = 0;

    for (const card of gallery.children) {
        const category = card.dataset.category.toLowerCase();
        const match = !activeCategory || category === activeCategory;
        const favorite = card.classList.contains('favorite');

        card.hidden = !match || !category.includes(query) || (onlyFavorites && !favorite);
        if (!card.hidden) visible++;
    }

    const total = gallery.children.length;
    find('#count').textContent = visible + ' из ' + total;
    find('#empty').hidden = visible > 0;
    find('#empty').textContent = total ? 'По этому фильтру ничего не найдено.' : 'Добавьте первый артефакт.';
}

function addTab(label, category, favorites = false) {
    const button = create('button', label);
    const selected = category === activeCategory && favorites === onlyFavorites;
    button.setAttribute('aria-pressed', String(selected));

    button.addEventListener('click', () => {
        activeCategory = category;
        onlyFavorites = favorites;
        search.value = '';
        for (const tab of tabs.children) {
            tab.setAttribute('aria-pressed', String(tab === button));
        }
        filterCards();
    });

    tabs.append(button);
}

function updateTabs() {
    const categories = new Map();
    for (const card of gallery.children) {
        const name = card.dataset.category;
        categories.set(name.toLowerCase(), name);
    }

    if (!categories.has(activeCategory)) activeCategory = '';
    tabs.replaceChildren();
    find('#categories').replaceChildren();
    addTab('Все', '');
    addTab('★ Избранное', '', true);

    for (const [key, name] of categories) {
        addTab(name, key);
        const option = create('option');
        option.value = name;
        find('#categories').append(option);
    }
    filterCards();
}

function createCover(title, url, photo) {
    const image = create('img');
    image.classList.add('cover');
    image.alt = photo ? photo.alt : title;
    image.referrerPolicy = 'no-referrer';
    image.addEventListener('error', () => {
        const fallback = create('div', 'Изображение недоступно');
        fallback.classList.add('cover');
        image.replaceWith(fallback);
    });
    image.loading = 'lazy';
    image.src = url || './images/' + photo.file;
    return image;
}

function photoLink(photo, text) {
    const link = create('a', text);
    link.href = photo.source;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    return link;
}

function addCard(title, category, url, photo) {
    const card = create('article');
    card.classList.add('card');
    card.dataset.category = category;
    card.tabIndex = 0;

    const label = create('p', category);
    label.classList.add('category');
    if (photo) {
        const source = photoLink(photo, 'Источник ↗');
        source.setAttribute('aria-label', 'Источник фото «' + title + '» в новой вкладке');
        label.append(source);
    }

    const actions = create('div');
    actions.classList.add('actions');
    const star = create('button', '☆ В избранное');
    star.classList.add('star');
    star.setAttribute('aria-pressed', 'false');
    const remove = create('button', 'Удалить');

    function showDetails() {
        find('#preview').replaceChildren(createCover(title, url, photo));
        find('#name').textContent = title;
        const status = card.classList.contains('favorite') ? 'В избранном' : 'В коллекции';
        find('#info').textContent = category + ' · ' + status + ' · ' + (photo ? 'Фото WebP' : 'По ссылке');
        const credit = find('#credit');
        credit.hidden = !photo;
        credit.replaceChildren();
        if (photo) credit.append('Фото — ', photoLink(photo, photo.author + ' ↗'));
        dialog.showModal();
    }

    card.addEventListener('click', event => {
        if (!event.target.closest('button, a')) showDetails();
    });
    card.addEventListener('keydown', event => {
        if (event.target === card && event.key === 'Enter') showDetails();
    });
    card.addEventListener('mouseover', () => card.classList.add('highlight'));
    card.addEventListener('mouseleave', () => card.classList.remove('highlight'));

    star.addEventListener('click', () => {
        if (card.classList.contains('favorite')) {
            card.classList.remove('favorite');
            star.textContent = '☆ В избранное';
        } else {
            card.classList.add('favorite');
            star.textContent = '★ В избранном';
        }
        star.setAttribute('aria-pressed', String(card.classList.contains('favorite')));
        filterCards();
    });

    remove.addEventListener('click', () => {
        card.remove();
        updateTabs();
    });

    actions.append(star, remove);
    card.append(createCover(title, url, photo), label, create('h3', title), actions);
    gallery.prepend(card);
}

function showError(message, field) {
    banner.textContent = message;
    banner.hidden = false;
    field.setAttribute('aria-invalid', 'true');
    field.focus();
}

form.addEventListener('input', event => {
    banner.hidden = true;
    event.target.removeAttribute('aria-invalid');
});

form.addEventListener('submit', event => {
    event.preventDefault();
    const title = titleInput.value.trim();
    const category = categoryInput.value.trim();
    const url = imageInput.value.trim();
    const empty = [titleInput, categoryInput, imageInput].find(field => !field.value.trim());

    if (empty) {
        showError('Заполните название, категорию и URL изображения.', empty);
        return;
    }
    if (!/^https?:\/\//i.test(url) || !imageInput.validity.valid) {
        showError('Укажите ссылку, начинающуюся с http:// или https://.', imageInput);
        return;
    }

    addCard(title, category, url);
    form.reset();
    banner.hidden = true;
    search.value = '';
    activeCategory = '';
    onlyFavorites = false;
    updateTabs();
});

search.addEventListener('input', filterCards);
find('#close').addEventListener('click', () => dialog.close());
find('#theme').addEventListener('click', event => {
    const dark = document.body.classList.toggle('dark-theme');
    event.currentTarget.textContent = dark ? 'Светлая тема' : 'Тёмная тема';
    event.currentTarget.setAttribute('aria-pressed', String(dark));
});

addCard('Тихий лес', 'Природа', '', {
    file: 'forest.webp',
    alt: 'Туман над хвойным лесом в горах Трансильвании',
    author: 'PxHere',
    source: 'https://pxhere.com/ru/photo/851612'
});
addCard('Дальняя орбита', 'Космос', '', {
    file: 'orbit.webp',
    alt: 'Горизонт Земли и облака над океаном, вид с МКС',
    author: 'NASA / Jeff Williams',
    source: 'https://eol.jsc.nasa.gov/SearchPhotos/photo.pl?mission=ISS047&roll=E&frame=25377'
});
addCard('Закат в горах', 'Природа', '', {
    file: 'sunset.webp',
    alt: 'Багровые облака над горными хребтами Шотландии на закате',
    author: 'PxHere',
    source: 'https://pxhere.com/ru/photo/457397'
});
updateTabs();
