const state = { products: [], category: 'All', brand: 'All', query: '', sort: 'featured', cart: [], wishlist: [] };
const grid = document.querySelector('#product-grid');
const categories = document.querySelector('#category-tabs');
const resultsCount = document.querySelector('#results-count');
const activeFilter = document.querySelector('#active-filter');
const emptyState = document.querySelector('#empty-state');
const searchInput = document.querySelector('#search-input');
const sortSelect = document.querySelector('#sort-select');
const brandPills = document.querySelector('#brand-pills');
const cartDrawer = document.querySelector('#cart-drawer');
const cartItems = document.querySelector('#cart-items');
const cartEmpty = document.querySelector('#cart-empty');
const modalBackdrop = document.querySelector('#modal-backdrop');
const productModal = document.querySelector('#product-modal');
const checkoutModal = document.querySelector('#checkout-modal');

const money = value => `Rs. ${value.toLocaleString('en-PK')}`;
const categoriesList = ['All', 'Smartwatches', 'Analog Watches', 'Mobiles', 'Laptops', 'Accessories'];

function productImage(product) {
    const searchTerm = encodeURIComponent(`${product.brand} ${product.name}`);
    return `https://loremflickr.com/900/900/${searchTerm}?lock=${encodeURIComponent(product.id)}`;
}

function renderCategories() {
    categories.innerHTML = categoriesList.map(category => `<button class="category-tab ${state.category === category ? 'is-active' : ''}" type="button" data-category="${category}">${category}</button>`).join('');
    categories.querySelectorAll('[data-category]').forEach(button => button.addEventListener('click', () => {
        state.category = button.dataset.category;
        state.brand = 'All';
        renderCategories();
        renderBrands();
        renderProducts();
    }));
}

function renderBrands() {
    const categoryProducts = state.category === 'All' ? state.products : state.products.filter(product => state.category === 'Accessories' ? product.category === 'Mobile Accessories' : product.category === state.category);
    const brands = ['All', ...new Set(categoryProducts.map(product => product.brand))];
    brandPills.innerHTML = brands.map(brand => `<button class="brand-pill ${state.brand === brand ? 'is-active' : ''}" type="button" data-brand="${brand}">${brand}</button>`).join('');
    brandPills.querySelectorAll('[data-brand]').forEach(button => button.addEventListener('click', () => { state.brand = button.dataset.brand;
        renderBrands();
        renderProducts(); }));
}

function getVisibleProducts() {
    const query = state.query.toLowerCase();
    const products = state.products.filter(product => {
        const matchesCategory = state.category === 'All' || (state.category === 'Accessories' ? product.category === 'Mobile Accessories' : product.category === state.category);
        const matchesBrand = state.brand === 'All' || product.brand === state.brand;
        const searchable = `${product.name} ${product.brand} ${product.category}`.toLowerCase();
        return matchesCategory && matchesBrand && searchable.includes(query);
    });
    return products.sort((a, b) => {
        if (state.sort === 'price-low') return a.price - b.price;
        if (state.sort === 'price-high') return b.price - a.price;
        if (state.sort === 'rating') return b.rating - a.rating;
        return a.id.localeCompare(b.id);
    });
}

function productCard(product, index) {
    const wished = state.wishlist.includes(product.id);
    return `<article class="product-card" style="--delay: ${index * 45}ms">
        <div class="product-image-wrap"><img class="product-image" src="${productImage(product)}" alt="${product.name}" loading="lazy" onerror="this.onerror=null;this.src='https://placehold.co/900x900/10213b/ffffff?text=${encodeURIComponent(product.name)}'"><span class="product-category">${product.category}</span><button class="wishlist-button ${wished ? 'is-active' : ''}" type="button" data-wishlist="${product.id}" aria-label="${wished ? 'Remove from' : 'Add to'} wishlist">${wished ? '♥' : '♡'}</button></div>
        <div class="product-info"><div class="product-topline"><span class="brand-badge">${product.brand}</span><span class="rating">★ ${product.rating}</span></div><h3>${product.name}</h3><p class="product-spec">${product.specs[0]} · ${product.specs[1]}</p><div class="card-bottom"><strong class="price">${money(product.price)}</strong><div><button class="details-button" type="button" data-details="${product.id}">Details</button><button class="add-button" type="button" data-add="${product.id}">Add to cart</button></div></div></div>
  </article>`;
}

function renderProducts() {
    const visible = getVisibleProducts();
    grid.innerHTML = visible.map(productCard).join('');
    resultsCount.textContent = `${visible.length} ${visible.length === 1 ? 'product' : 'products'}`;
    activeFilter.textContent = state.category !== 'All' ? `/ ${state.category}` : '';
    emptyState.hidden = visible.length > 0;
    grid.querySelectorAll('[data-details]').forEach(button => button.addEventListener('click', () => openProductModal(button.dataset.details)));
    grid.querySelectorAll('[data-add]').forEach(button => button.addEventListener('click', () => addToCart(button.dataset.add)));
    grid.querySelectorAll('[data-wishlist]').forEach(button => button.addEventListener('click', () => toggleWishlist(button.dataset.wishlist)));
}

function addToCart(productId) {
    const product = state.products.find(item => item.id === productId);
    state.cart.push(product);
    renderCart();
    notify(`${product.name} added to your cart`);
}

function toggleWishlist(productId) { state.wishlist = state.wishlist.includes(productId) ? state.wishlist.filter(id => id !== productId) : [...state.wishlist, productId];
    document.querySelector('#wishlist-count').textContent = state.wishlist.length;
    renderProducts();
    notify(state.wishlist.includes(productId) ? 'Added to wishlist' : 'Removed from wishlist'); }

function renderCart() { document.querySelector('#cart-count').textContent = state.cart.length;
    cartEmpty.hidden = state.cart.length > 0;
    cartItems.innerHTML = state.cart.map((product, index) => `<div class="cart-item"><img src="${productImage(product)}" alt="${product.name}"><div><strong>${product.name}</strong><span>${money(product.price)}</span></div><button type="button" data-remove="${index}" aria-label="Remove ${product.name}">×</button></div>`).join('');
    document.querySelector('#cart-subtotal').textContent = money(state.cart.reduce((total, product) => total + product.price, 0));
    cartItems.querySelectorAll('[data-remove]').forEach(button => button.addEventListener('click', () => { state.cart.splice(Number(button.dataset.remove), 1);
        renderCart(); })); }

function openCart() { cartDrawer.classList.add('is-open');
    cartDrawer.setAttribute('aria-hidden', 'false');
    modalBackdrop.hidden = false; }

function closeOverlays() { cartDrawer.classList.remove('is-open');
    cartDrawer.setAttribute('aria-hidden', 'true');
    productModal.close();
    checkoutModal.close();
    modalBackdrop.hidden = true; }

function openProductModal(productId) { const product = state.products.find(item => item.id === productId);
    document.querySelector('#product-modal-content').innerHTML = `<img src="${productImage(product)}" alt="${product.name}" onerror="this.onerror=null;this.src='https://placehold.co/900x900/10213b/ffffff?text=${encodeURIComponent(product.name)}'"><div><p class="eyebrow">${product.brand} / ${product.category}</p><h2>${product.name}</h2><div class="modal-rating">★★★★★ <span>${product.rating} / 5</span></div><strong class="modal-price">${money(product.price)}</strong><ul>${product.specs.map(spec => `<li>${spec}</li>`).join('')}</ul><button class="primary-button" type="button" data-modal-add="${product.id}">Add to cart <span>↗</span></button></div>`; productModal.showModal(); modalBackdrop.hidden = false; document.querySelector('[data-modal-add]').addEventListener('click', () => { addToCart(productId); productModal.close(); modalBackdrop.hidden = true; }); }
function openCheckout() { if (!state.cart.length) { notify('Add an item before checkout'); return; } document.querySelector('#checkout-summary').innerHTML = state.cart.map(product => `<p><span>${product.name}</span><strong>${money(product.price)}</strong></p>`).join(''); document.querySelector('#checkout-total').textContent = money(state.cart.reduce((total, product) => total + product.price, 0)); checkoutModal.showModal(); modalBackdrop.hidden = false; }
function notify(message) { const toast = document.querySelector('#toast'); toast.textContent = message; toast.classList.add('is-visible'); window.setTimeout(() => toast.classList.remove('is-visible'), 2200); }

searchInput.addEventListener('input', event => {
    state.query = event.target.value;
    renderProducts();
});
sortSelect.addEventListener('change', event => {
    state.sort = event.target.value;
    renderProducts();
});
document.querySelector('#clear-filters').addEventListener('click', () => { state.category = 'All'; state.brand = 'All'; state.query = ''; searchInput.value = ''; renderCategories(); renderBrands(); renderProducts(); });
document.querySelector('#cart-button').addEventListener('click', openCart);
document.querySelector('#wishlist-button').addEventListener('click', () => notify(`${state.wishlist.length} item${state.wishlist.length === 1 ? '' : 's'} in your wishlist`));
document.querySelector('#close-cart').addEventListener('click', closeOverlays);
document.querySelector('#checkout-button').addEventListener('click', openCheckout);
modalBackdrop.addEventListener('click', closeOverlays);
document.querySelectorAll('[data-close-modal]').forEach(button => button.addEventListener('click', closeOverlays));
document.querySelector('#checkout-form').addEventListener('submit', event => { event.preventDefault(); state.cart = []; renderCart(); checkoutModal.close(); modalBackdrop.hidden = true; notify('Order received. We will contact you shortly.'); event.target.reset(); });

fetch('products.json').then(response => { if (!response.ok) throw new Error('Catalog unavailable'); return response.json(); }).then(products => {
    state.products = products;
    renderCategories();
    renderBrands();
    renderProducts();
    renderCart();
}).catch(() => {
    resultsCount.textContent = 'Catalog unavailable';
    emptyState.hidden = false;
});