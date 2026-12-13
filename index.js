// dotenv musí být importován jako první, aby db.js už viděl proměnné z .env
import 'dotenv/config';
import express from 'express';
import session from 'express-session';
import bcrypt from 'bcrypt';
import pool from './db.js';
import {
  getCategoryArt,
  getCategoryPhoto,
  formatPrice,
  formatPriceInput,
  pluralizeDishes,
  twoDigits,
  parseId,
  validateItem,
  categoryError,
  createError
} from './helpers.js';

if (!process.env.SESSION_SECRET) {
  console.error('Chybí SESSION_SECRET v souboru .env (viz .env.example).');
  process.exit(1);
}

const app = express();
const port = process.env.PORT || 3000;

app.set('view engine', 'ejs');

// ---------- Middleware (před routami) ----------
app.use(express.static('public'));
app.use(express.urlencoded({ extended: false }));
app.use(session({
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    sameSite: 'lax',
    maxAge: 1000 * 60 * 60 * 2 // 2 hodiny
  }
}));

// Pomocné funkce a přihlášený admin jsou dostupné ve všech šablonách
app.use((req, res, next) => {
  res.locals.admin = req.session.admin || null;
  res.locals.formatPrice = formatPrice;
  res.locals.pluralizeDishes = pluralizeDishes;
  res.locals.twoDigits = twoDigits;
  next();
});

// Ochrana administrace: bez přihlášení přesměrovat na login (platí pro GET i POST)
const requireAdmin = (req, res, next) => {
  if (!req.session.admin) {
    return res.redirect('/login');
  }
  next();
};

// Načte všechny kategorie (pro výběr ve formuláři a přepínač kategorií)
const getCategories = async () => {
  const result = await pool.query('SELECT id, name FROM categories ORDER BY id');
  return result.rows;
};

// ---------- Veřejná část ----------
app.get('/', async (req, res, next) => {
  try {
    const result = await pool.query(`
      SELECT c.id, c.name, COUNT(m.id)::int AS item_count
      FROM categories c
      LEFT JOIN menu_items m ON m.category_id = c.id
      GROUP BY c.id, c.name
      ORDER BY c.id
    `);
    const categories = result.rows.map((category) => ({
      ...category,
      art: getCategoryArt(category.id)
    }));
    res.render('index', { title: 'SOUSTO — Gastronomie bez pozlátka', categories });
  } catch (err) {
    next(err);
  }
});

app.get('/menu/:id', async (req, res, next) => {
  const id = parseId(req.params.id);
  if (id === null) {
    return next(createError(400, 'Neplatné ID kategorie.'));
  }

  try {
    const categories = await getCategories();
    const index = categories.findIndex((category) => category.id === id);
    if (index === -1) {
      return next(createError(404, 'Kategorie neexistuje.'));
    }

    const itemsResult = await pool.query(
      'SELECT id, name, description, price FROM menu_items WHERE category_id = $1 ORDER BY id',
      [id]
    );

    res.render('category', {
      title: `${categories[index].name} — SOUSTO`,
      category: categories[index],
      position: index + 1,
      categories,
      nextCategory: categories[(index + 1) % categories.length], // po poslední zase první
      items: itemsResult.rows,
      art: getCategoryArt(id),
      photo: getCategoryPhoto(id)
    });
  } catch (err) {
    next(err);
  }
});

// ---------- Přihlášení ----------
app.get('/login', (req, res) => {
  if (req.session.admin) {
    return res.redirect('/admin');
  }
  res.render('login', { title: 'Přihlášení — SOUSTO', email: '', error: false });
});

app.post('/login', async (req, res, next) => {
  const email = String(req.body?.email ?? '').trim().toLowerCase();
  const password = String(req.body?.password ?? '');

  try {
    const result = await pool.query('SELECT id, email, password_hash FROM admins WHERE email = $1', [email]);
    const admin = result.rows[0];
    const isValid = admin ? await bcrypt.compare(password, admin.password_hash) : false;

    if (!isValid) {
      // Obecná hláška: neprozrazujeme, jestli neexistuje e-mail, nebo nesedí heslo
      return res.status(401).render('login', { title: 'Přihlášení — SOUSTO', email, error: true });
    }

    // Nová session po přihlášení (ochrana proti session fixation)
    req.session.regenerate((err) => {
      if (err) {
        return next(err);
      }
      req.session.admin = { id: admin.id, email: admin.email };
      req.session.save((saveErr) => {
        if (saveErr) {
          return next(saveErr);
        }
        res.redirect('/admin');
      });
    });
  } catch (err) {
    next(err);
  }
});

app.post('/logout', (req, res, next) => {
  req.session.destroy((err) => {
    if (err) {
      return next(err);
    }
    res.clearCookie('connect.sid');
    res.redirect('/');
  });
});

// ---------- Administrace (vše pod /admin jen pro přihlášené) ----------
app.use('/admin', requireAdmin);

// Texty hlášek po redirectu. Z URL se bere jen klíč, text je pevně daný.
// Object.hasOwn: platí jen tyto tři klíče, ne vestavěné vlastnosti objektu (např. "constructor").
const flashMessages = {
  pridano: 'Jídlo bylo přidáno.',
  ulozeno: 'Jídlo bylo uloženo.',
  smazano: 'Jídlo bylo smazáno.'
};

app.get('/admin', async (req, res, next) => {
  try {
    const result = await pool.query(`
      SELECT m.id, m.name, m.description, m.price, c.name AS category_name
      FROM menu_items m
      LEFT JOIN categories c ON c.id = m.category_id
      ORDER BY m.category_id, m.id
    `);
    const items = result.rows;
    const categoryCount = new Set(items.map((item) => item.category_name).filter(Boolean)).size;

    res.render('admin', {
      title: 'Administrace — SOUSTO',
      items,
      categoryCount,
      flash: Object.hasOwn(flashMessages, req.query.ok) ? flashMessages[req.query.ok] : null
    });
  } catch (err) {
    next(err);
  }
});

// Vykreslí sdílený formulář pro nové i upravované jídlo
const renderItemForm = async (res, options) => {
  const categories = await getCategories();
  const status = Object.keys(options.errors).length > 0 ? 400 : 200;
  res.status(status).render('item-form', {
    title: options.itemId ? 'Upravit jídlo — SOUSTO' : 'Nové jídlo — SOUSTO',
    categories,
    ...options
  });
};

// Validace formuláře + kontrola, že vybraná kategorie v DB opravdu existuje
const checkItem = async (body) => {
  const checked = validateItem(body ?? {});
  if (!checked.errors.category_id) {
    const result = await pool.query('SELECT id FROM categories WHERE id = $1', [checked.data.categoryId]);
    if (result.rowCount === 0) {
      checked.errors.category_id = categoryError;
    }
  }
  return checked;
};

app.get('/admin/items/new', async (req, res, next) => {
  try {
    const values = { name: '', description: '', price: '', category_id: '' };
    await renderItemForm(res, { itemId: null, values, errors: {} });
  } catch (err) {
    next(err);
  }
});

app.post('/admin/items/new', async (req, res, next) => {
  try {
    const { values, data, errors } = await checkItem(req.body);
    if (Object.keys(errors).length > 0) {
      return await renderItemForm(res, { itemId: null, values, errors });
    }

    await pool.query(
      'INSERT INTO menu_items (name, description, price, category_id) VALUES ($1, $2, $3, $4)',
      [data.name, data.description, data.price, data.categoryId]
    );
    res.redirect('/admin?ok=pridano');
  } catch (err) {
    next(err);
  }
});

app.get('/admin/items/:id/edit', async (req, res, next) => {
  const id = parseId(req.params.id);
  if (id === null) {
    return next(createError(400, 'Neplatné ID jídla.'));
  }

  try {
    const result = await pool.query(
      'SELECT id, name, description, price, category_id FROM menu_items WHERE id = $1',
      [id]
    );
    const item = result.rows[0];
    if (!item) {
      return next(createError(404, 'Jídlo neexistuje.'));
    }

    const values = {
      name: item.name,
      description: item.description ?? '',
      price: formatPriceInput(item.price),
      category_id: item.category_id === null ? '' : String(item.category_id)
    };
    await renderItemForm(res, { itemId: id, values, errors: {} });
  } catch (err) {
    next(err);
  }
});

app.post('/admin/items/:id/edit', async (req, res, next) => {
  const id = parseId(req.params.id);
  if (id === null) {
    return next(createError(400, 'Neplatné ID jídla.'));
  }

  try {
    const exists = await pool.query('SELECT id FROM menu_items WHERE id = $1', [id]);
    if (exists.rowCount === 0) {
      return next(createError(404, 'Jídlo neexistuje.'));
    }

    const { values, data, errors } = await checkItem(req.body);
    if (Object.keys(errors).length > 0) {
      return await renderItemForm(res, { itemId: id, values, errors });
    }

    const result = await pool.query(
      'UPDATE menu_items SET name = $1, description = $2, price = $3, category_id = $4 WHERE id = $5',
      [data.name, data.description, data.price, data.categoryId, id]
    );
    if (result.rowCount === 0) {
      return next(createError(404, 'Jídlo neexistuje.'));
    }
    res.redirect('/admin?ok=ulozeno');
  } catch (err) {
    next(err);
  }
});

app.post('/admin/items/:id/delete', async (req, res, next) => {
  const id = parseId(req.params.id);
  if (id === null) {
    return next(createError(400, 'Neplatné ID jídla.'));
  }

  try {
    const result = await pool.query('DELETE FROM menu_items WHERE id = $1', [id]);
    if (result.rowCount === 0) {
      return next(createError(404, 'Jídlo neexistuje.'));
    }
    res.redirect('/admin?ok=smazano');
  } catch (err) {
    next(err);
  }
});

// ---------- Chyby (až po všech routách) ----------
// Žádná routa nesedí → 404
app.use((req, res, next) => {
  next(createError(404, 'Stránka neexistuje.'));
});

// Centrální error middleware: návštěvník vidí obecnou stránku, detail jen v konzoli serveru
const errorTexts = {
  400: { heading: 'Tohle nedává smysl.', text: 'Požadavek má neplatný tvar. Zkontroluj adresu.' },
  404: { heading: 'Tohle u nás nevaříme.', text: 'Stránka nebo položka, kterou hledáš, neexistuje.' },
  500: { heading: 'Něco se pokazilo.', text: 'Na naší straně nastala chyba. Zkus to prosím za chvíli.' }
};

app.use((err, req, res, next) => {
  const status = errorTexts[err.status] ? err.status : 500;
  if (status === 500) {
    console.error(err);
  }
  res.status(status).render('error', {
    title: `Chyba ${status} — SOUSTO`,
    status,
    ...errorTexts[status]
  });
});

// Express 5 předá chybu spuštění (např. obsazený port) do callbacku
app.listen(port, (err) => {
  if (err) {
    console.error(`Server se nepodařilo spustit: ${err.message}`);
    process.exit(1);
  }
  console.log(`Server běží na adrese http://localhost:${port}`);
});
