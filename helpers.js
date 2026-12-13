// Pomocné funkce pro formátování a validaci. Nic z toho nesahá do databáze.

// Kresby a fotografie kategorií jsou statické soubory, mapované podle ID z DB
// (tabulky nesmí dostat sloupce navíc).
const categoryArt = {
  1: 'doodle-predkrmy.svg',
  2: 'doodle-polevky.svg',
  3: 'doodle-hlavni.svg',
  4: 'doodle-testoviny.svg',
  5: 'doodle-dezerty.svg'
};

const categoryPhotos = {
  1: { file: 'predkrmy.webp', alt: 'Sýrové prkénko s hrozny, ořechy a chutney' },
  2: { file: 'polevky.webp', alt: 'Francouzská cibulačka zapečená se sýrem a pažitkou' },
  3: { file: 'hlavni-jidla.webp', alt: 'Svíčková na smetaně s houskovým knedlíkem a brusinkami' },
  4: { file: 'testoviny-a-rizota.webp', alt: 'Špagety carbonara se slaninou a parmazánem' },
  5: { file: 'dezerty.webp', alt: 'Panna cotta s lesním ovocem a mátou' }
};

export const getCategoryArt = (id) => {
  const file = categoryArt[id] || 'doodle-hlavni.svg';
  return `/assets/graphics/${file}`;
};

// Bez fotky vrací null a šablona blok s fotkou nezobrazí.
export const getCategoryPhoto = (id) => {
  const photo = categoryPhotos[id];
  if (!photo) {
    return null;
  }
  return { src: `/assets/images/categories/${photo.file}`, alt: photo.alt };
};

// Cena z pg přichází jako text ("245.00"). Výstup: "245 Kč" nebo "189,50 Kč".
export const formatPrice = (price) => {
  const value = Number(price);
  const text = Number.isInteger(value) ? String(value) : value.toFixed(2).replace('.', ',');
  return `${text} Kč`;
};

// Cena pro předvyplnění formuláře: "245" nebo "189,50" (bez "Kč").
export const formatPriceInput = (price) => formatPrice(price).replace(' Kč', '');

// 1 jídlo / 2–4 jídla / 0 a 5+ jídel
export const pluralizeDishes = (count) => {
  if (count === 1) {
    return '1 jídlo';
  }
  if (count >= 2 && count <= 4) {
    return `${count} jídla`;
  }
  return `${count} jídel`;
};

// Číslo s nulou na začátku: 1 → "01"
export const twoDigits = (number) => String(number).padStart(2, '0');

// ID z URL nebo formuláře musí být kladné celé číslo v rozsahu typu INT.
// Neplatná hodnota → null.
export const parseId = (value) => {
  if (!/^[1-9]\d{0,9}$/.test(String(value))) {
    return null;
  }
  const id = Number(value);
  return id <= 2147483647 ? id : null;
};

// Chyba pole Kategorie (používá ji validateItem i kontrola existence kategorie v index.js)
export const categoryError = { message: 'Vyber kategorii ze seznamu.', summary: 'Není vybraná kategorie.' };

// Kontrola formuláře jídla. Vrací očištěná data a chyby po polích.
// Existenci kategorie v DB ověřuje až route (tady se do DB nesahá).
export const validateItem = (body) => {
  const name = String(body.name ?? '').trim();
  const description = String(body.description ?? '').trim();
  const priceText = String(body.price ?? '').trim();
  const categoryId = parseId(body.category_id);
  const errors = {};

  if (name === '') {
    errors.name = { message: 'Vyplň název jídla.', summary: 'Název jídla chybí.' };
  } else if (name.length > 150) {
    errors.name = { message: 'Název může mít nejvýše 150 znaků.', summary: 'Název jídla je příliš dlouhý.' };
  }

  // Až 6 číslic před desetinnou čárkou/tečkou a nejvýše 2 za ní → 0 až 999 999,99.
  // Záporné číslo regulárním výrazem neprojde.
  let price = null;
  if (/^\d{1,6}([.,]\d{1,2})?$/.test(priceText)) {
    price = Number(priceText.replace(',', '.'));
  } else {
    errors.price = {
      message: 'Cena musí být číslo od 0 do 999 999,99 s nejvýše dvěma desetinnými místy.',
      summary: 'Cena není ve správném tvaru.'
    };
  }

  if (categoryId === null) {
    errors.category_id = categoryError;
  }

  return {
    // values = to, co uživatel zadal (pro znovuvyplnění formuláře po chybě)
    values: { name, description, price: priceText, category_id: String(body.category_id ?? '') },
    // data = hodnoty připravené pro SQL
    data: { name, description: description === '' ? null : description, price, categoryId },
    errors
  };
};

// Chyba s HTTP stavem pro centrální error middleware
export const createError = (status, message) => {
  const error = new Error(message);
  error.status = status;
  return error;
};
