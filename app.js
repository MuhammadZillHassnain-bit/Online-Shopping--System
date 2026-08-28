(() => {
        'use strict';

        const TAX_RATE = 0.05;
        const STORAGE_KEYS = { cart: 'techvibe-cart', wishlist: 'techvibe-wishlist', products: 'techvibe-products' };
        const categories = ['All', 'Smartwatches', 'Analog Watches', 'Mobiles', 'Laptops', 'Accessories'];
        const storedCart = loadStorage(STORAGE_KEYS.cart, []).filter(item => item && item.id).map(item => ({ id: item.id, quantity: Math.max(1, Number(item.quantity) || 1) }));
        const state = { products: [], category: 'All', brand: 'All', query: '', sort: 'featured', cart: storedCart, wishlist: loadStorage(STORAGE_KEYS.wishlist, []).filter(Boolean) };

        const $ = selector => document.querySelector(selector);
        const money = value => `Rs. ${Number(value).toLocaleString('en-PK')}`;
        const productById = id => state.products.find(product => product.id === id);
        const categoryMatches = product => state.category === 'All' || (state.category === 'Accessories' ? product.category === 'Mobile Accessories' : product.category === state.category);

        function loadStorage(key, fallback) {
            try {
                const stored = JSON.parse(localStorage.getItem(key));
                return Array.isArray(stored) ? stored : fallback;
            } catch {
                return fallback;
            }
        }

        function saveState() {
            localStorage.setItem(STORAGE_KEYS.cart, JSON.stringify(state.cart));
            localStorage.setItem(STORAGE_KEYS.wishlist, JSON.stringify(state.wishlist));
        }

        function saveProducts() {
            localStorage.setItem(STORAGE_KEYS.products, JSON.stringify(state.products));
        }

        function imageFor(product) {
            return product.image;
        }

        function fallbackImage(product) {
            return `https://placehold.co/900x900/10213b/ffffff?text=${encodeURIComponent(product.name)}`;
        }

        function imageMarkup(product, className = 'product-image') {
            return `<img class="${className}" src="${imageFor(product)}" alt="${product.name}" loading="lazy" onerror="this.onerror=null;this.src='${fallbackImage(product)}'">`;
        }

        function renderCategories() {
            $('#category-tabs').innerHTML = categories.map(category => `<button class="category-tab ${state.category === category ? 'is-active' : ''}" type="button" data-category="${category}">${category}</button>`).join('');
            $('#category-tabs').querySelectorAll('[data-category]').forEach(button => button.addEventListener('click', () => {
                state.category = button.dataset.category;
                state.brand = 'All';
                renderCategories();
                renderBrands();
                renderProducts();
            }));
        }

        function renderBrands() {
            const brands = ['All', ...new Set(state.products.filter(categoryMatches).map(product => product.brand))];
            $('#brand-pills').innerHTML = brands.map(brand => `<button class="brand-pill ${state.brand === brand ? 'is-active' : ''}" type="button" data-brand="${brand}">${brand}</button>`).join('');
            $('#brand-pills').querySelectorAll('[data-brand]').forEach(button => button.addEventListener('click', () => {
                state.brand = button.dataset.brand;
                renderBrands();
                renderProducts();
            }));
        }

        function visibleProducts() {
            const query = state.query.trim().toLowerCase();
            return state.products.filter(product => categoryMatches(product) && (state.brand === 'All' || product.brand === state.brand) && `${product.name} ${product.brand}`.toLowerCase().includes(query)).sort((a, b) => {
                if (state.sort === 'price-low') return a.price - b.price;
                if (state.sort === 'price-high') return b.price - a.price;
                if (state.sort === 'rating') return b.rating - a.rating;
                return a.id.localeCompare(b.id);
            });
        }

        function renderProducts() {
            const products = visibleProducts();
            $('#product-grid').innerHTML = products.map((product, index) => {
                const wished = state.wishlist.includes(product.id);
                return `<article class="product-card" style="--delay:${index * 35}ms"><div class="product-image-wrap">${imageMarkup(product)}<span class="product-category">${product.category}</span><button class="wishlist-button ${wished ? 'is-active' : ''}" type="button" data-wishlist="${product.id}" aria-label="${wished ? 'Remove from' : 'Add to'} wishlist">${wished ? '♥' : '♡'}</button></div><div class="product-info"><div class="product-topline"><span class="brand-badge">${product.brand}</span><span class="rating">★ ${product.rating}</span></div><h3>${product.name}</h3><p class="product-spec">${product.specs.slice(0, 2).join(' · ')}</p><div class="card-bottom"><strong class="price">${money(product.price)}</strong><div><button class="details-button" type="button" data-details="${product.id}">Details</button><button class="add-button" type="button" data-add="${product.id}">Add to cart</button></div></div><div class="manage-actions"><button type="button" data-edit-product="${product.id}">Edit</button><button type="button" data-delete-product="${product.id}">Delete</button></div></div></article>`;
            }).join('');
            $('#results-count').textContent = `${products.length} ${products.length === 1 ? 'product' : 'products'}`;
            $('#active-filter').textContent = [state.category !== 'All' ? `/ ${state.category}` : '', state.brand !== 'All' ? `/ ${state.brand}` : ''].join(' ');
            $('#empty-state').hidden = products.length > 0;
            if (!products.length) {
                const hasFilter = state.query || state.category !== 'All' || state.brand !== 'All';
                $('#empty-title').textContent = hasFilter ? 'No products found.' : 'The collection is empty.';
                $('#empty-message').textContent = hasFilter ? 'Try a different search or clear your filters.' : 'Please check back soon for new arrivals.';
            }
            $('#product-grid').querySelectorAll('[data-add]').forEach(button => button.addEventListener('click', () => addToCart(button.dataset.add)));
            $('#product-grid').querySelectorAll('[data-details]').forEach(button => button.addEventListener('click', () => openProductModal(button.dataset.details)));
            $('#product-grid').querySelectorAll('[data-wishlist]').forEach(button => button.addEventListener('click', () => toggleWishlist(button.dataset.wishlist)));
            $('#product-grid').querySelectorAll('[data-edit-product]').forEach(button => button.addEventListener('click', () => openProductEditor(button.dataset.editProduct)));
            $('#product-grid').querySelectorAll('[data-delete-product]').forEach(button => button.addEventListener('click', () => deleteProduct(button.dataset.deleteProduct)));
        }

        function cartQuantity(productId) {
            const item = state.cart.find(entry => entry.id === productId);
            return item ? item.quantity : 0;
        }

        function cartSubtotal() {
            return state.cart.reduce((total, item) => {
                const product = productById(item.id);
                return total + (product ? product.price : 0) * item.quantity;
            }, 0);
        }

        function renderCart() {
            const subtotal = cartSubtotal();
            const tax = subtotal * TAX_RATE;
            const total = subtotal + tax;
            const itemCount = state.cart.reduce((count, item) => count + item.quantity, 0);
            $('#cart-count').textContent = itemCount;
            $('#cart-subtotal').textContent = money(subtotal);
            $('#cart-tax').textContent = money(tax);
            $('#cart-total').textContent = money(total);
            $('#cart-empty').hidden = state.cart.length > 0;
            $('#cart-items').innerHTML = state.cart.map(item => {
                const product = productById(item.id);
                if (!product) return '';
                return `<div class="cart-item">${imageMarkup(product, 'cart-item-image')}<div><strong>${product.name}</strong><span>${money(product.price)}</span><div class="quantity-control"><button type="button" data-quantity="${product.id}" data-change="-1" aria-label="Decrease quantity">−</button><span>${item.quantity}</span><button type="button" data-quantity="${product.id}" data-change="1" aria-label="Increase quantity">+</button></div></div><button class="remove-item" type="button" data-remove="${product.id}" aria-label="Remove ${product.name}">×</button></div>`;
            }).join('');
            $('#cart-items').querySelectorAll('[data-quantity]').forEach(button => button.addEventListener('click', () => changeQuantity(button.dataset.quantity, Number(button.dataset.change))));
            $('#cart-items').querySelectorAll('[data-remove]').forEach(button => button.addEventListener('click', () => removeFromCart(button.dataset.remove)));
        }

        function addToCart(productId) {
            const existing = state.cart.find(item => item.id === productId);
            if (existing) existing.quantity += 1;
            else state.cart.push({ id: productId, quantity: 1 });
            saveState();
            renderCart();
            const cartBadge = $('#cart-count');
            cartBadge.classList.remove('is-pulsing');
            void cartBadge.offsetWidth;
            cartBadge.classList.add('is-pulsing');
            notify('Item added to cart!');
        }

        function changeQuantity(productId, change) {
            const item = state.cart.find(entry => entry.id === productId);
            if (!item) return;
            item.quantity += change;
            if (item.quantity <= 0) state.cart = state.cart.filter(entry => entry.id !== productId);
            saveState();
            renderCart();
        }

        function removeFromCart(productId) {
            state.cart = state.cart.filter(item => item.id !== productId);
            saveState();
            renderCart();
        }

        function toggleWishlist(productId) {
            state.wishlist = state.wishlist.includes(productId) ? state.wishlist.filter(id => id !== productId) : [...state.wishlist, productId];
            saveState();
            $('#wishlist-count').textContent = state.wishlist.length;
            renderProducts();
            notify(state.wishlist.includes(productId) ? 'Added to wishlist' : 'Removed from wishlist');
        }

        function openProductModal(productId) {
            const product = productById(productId);
            $('#product-modal-content').innerHTML = `<div class="modal-product-image">${imageMarkup(product, 'modal-image')}</div><div><p class="eyebrow">${product.brand} / ${product.category}</p><h2>${product.name}</h2><div class="modal-rating">★★★★★ <span>${product.rating} / 5</span></div><strong class="modal-price">${money(product.price)}</strong><ul>${product.specs.map(spec => `<li>${spec}</li>`).join('')}</ul><button class="primary-button" type="button" data-modal-add="${product.id}">Add to cart <span>↗</span></button></div>`;
        showDialog($('#product-modal'));
        $('[data-modal-add]').addEventListener('click', () => { addToCart(productId); closeDialogs(); });
    }

    function openCheckout() {
        if (!state.cart.length) return notify('Your cart is empty');
        $('#checkout-summary').innerHTML = state.cart.map(item => { const product = productById(item.id); return `<p><span>${item.quantity} × ${product.name}</span><strong>${money(product.price * item.quantity)}</strong></p>`; }).join('');
        $('#checkout-total').textContent = money(cartSubtotal() * (1 + TAX_RATE));
        updatePaymentDetails();
        showDialog($('#checkout-modal'));
    }

    function updatePaymentDetails() {
        const method = $('#payment-method').value;
        const details = $('#payment-details');
        if (method === 'Card on delivery') {
            details.innerHTML = '<p class="payment-note">For security, never enter a full card number or CVV.</p><div class="editor-grid"><label>Cardholder name<input name="cardholder" required placeholder="Name on card"></label><label>Card type<select name="cardType" required><option value="">Select card type</option><option>Visa</option><option>Mastercard</option><option>UnionPay</option></select></label></div><label>Last four digits<input name="cardLast4" required inputmode="numeric" pattern="[0-9]{4}" maxlength="4" placeholder="1234"></label>';
        } else if (method === 'Bank transfer') {
            details.innerHTML = '<p class="payment-note">Transfer the order total to TechVibe Store: HBL 0123-456789-01, title TechVibe Store. Your order is confirmed after payment verification.</p><label>Transfer reference<input name="transferReference" required placeholder="Bank transaction ID"></label>';
        } else if (method === 'Cash on delivery') {
            details.innerHTML = '<div class="editor-grid"><label>Preferred delivery time<select name="deliveryTime" required><option value="">Select a time</option><option>Morning (9am - 1pm)</option><option>Afternoon (1pm - 5pm)</option><option>Evening (5pm - 9pm)</option></select></label><label>Delivery note<input name="deliveryNote" placeholder="Optional note"></label></div>';
        } else {
            details.innerHTML = '';
        }
    }

    function showDialog(dialog) { dialog.showModal(); $('#modal-backdrop').hidden = false; }
    function closeDialogs() { $('#cart-drawer').classList.remove('is-open'); $('#cart-drawer').setAttribute('aria-hidden', 'true'); if ($('#product-modal').open) $('#product-modal').close(); if ($('#checkout-modal').open) $('#checkout-modal').close(); $('#modal-backdrop').hidden = true; }
    function openCart() { $('#cart-drawer').classList.add('is-open'); $('#cart-drawer').setAttribute('aria-hidden', 'false'); $('#modal-backdrop').hidden = false; }
    function notify(message) { const toast = $('#toast'); toast.textContent = message; toast.classList.add('is-visible'); window.clearTimeout(notify.timer); notify.timer = window.setTimeout(() => toast.classList.remove('is-visible'), 2400); }

    function paymentDetailsFrom(form) {
        const method = form.get('payment');
        if (method === 'Card on delivery') return { cardholder: form.get('cardholder'), cardType: form.get('cardType'), cardLast4: form.get('cardLast4') };
        if (method === 'Bank transfer') return { transferReference: form.get('transferReference') };
        return { deliveryTime: form.get('deliveryTime'), deliveryNote: form.get('deliveryNote') || 'No special note' };
    }

    function paymentDetailsMarkup(order) {
        const details = order.customer.paymentDetails;
        if (order.customer.payment === 'Card on delivery') return `<p><span>Card</span><strong>${details.cardType} ending ${details.cardLast4}</strong></p><p><span>Cardholder</span><strong>${details.cardholder}</strong></p>`;
        if (order.customer.payment === 'Bank transfer') return `<p><span>Transfer ref.</span><strong>${details.transferReference}</strong></p><p><span>Status</span><strong>Pending verification</strong></p>`;
        return `<p><span>Delivery time</span><strong>${details.deliveryTime}</strong></p><p><span>Delivery note</span><strong>${details.deliveryNote}</strong></p>`;
    }

    function openProductEditor(productId = '') {
        const product = productId ? productById(productId) : null;
        const form = $('#product-editor-form');
        form.reset();
        form.elements.id.value = product ? product.id : '';
        form.elements.name.value = product ? product.name : '';
        form.elements.brand.value = product ? product.brand : '';
        form.elements.category.value = product ? product.category : 'Mobiles';
        form.elements.price.value = product ? product.price : '';
        form.elements.rating.value = product ? product.rating : '';
        form.elements.image.value = product ? product.image : '';
        form.elements.specs.value = product ? product.specs.join('\n') : '';
        $('#product-editor-title').textContent = product ? 'Edit product' : 'Add a product';
        showDialog($('#product-editor-modal'));
    }

    function saveProduct(event) {
        event.preventDefault();
        if (!event.target.reportValidity()) return;
        const form = new FormData(event.target);
        const product = { id: form.get('id') || `custom-${Date.now()}`, name: form.get('name').trim(), brand: form.get('brand').trim(), category: form.get('category'), price: Number(form.get('price')), rating: Number(form.get('rating')), image: form.get('image').trim(), specs: form.get('specs').split(/\n|,/).map(spec => spec.trim()).filter(Boolean) };
        const existingIndex = state.products.findIndex(item => item.id === product.id);
        if (existingIndex >= 0) state.products[existingIndex] = product;
        else state.products.unshift(product);
        saveProducts();
        renderBrands();
        renderProducts();
        closeDialogs();
        notify(existingIndex >= 0 ? 'Product updated successfully' : 'Product added successfully');
    }

    function deleteProduct(productId) {
        const product = productById(productId);
        if (!product || !window.confirm(`Delete ${product.name}?`)) return;
        state.products = state.products.filter(item => item.id !== productId);
        state.cart = state.cart.filter(item => item.id !== productId);
        state.wishlist = state.wishlist.filter(id => id !== productId);
        saveProducts();
        saveState();
        renderBrands();
        renderProducts();
        renderCart();
        notify('Product deleted');
    }

    function createReceipt(order) {
        const dialog = document.createElement('dialog');
        dialog.className = 'receipt-modal';
        dialog.innerHTML = `<div class="receipt-actions"><button type="button" data-print>Print receipt</button><button type="button" data-close-receipt aria-label="Close receipt">×</button></div><div class="receipt-paper"><p class="eyebrow">TechVibe Store / confirmed</p><h2>Order receipt</h2><p class="receipt-id">Order ID: <strong>${order.id}</strong></p><div class="receipt-customer"><p><span>Name</span><strong>${order.customer.name}</strong></p><p><span>Phone</span><strong>${order.customer.phone}</strong></p><p><span>Payment</span><strong>${order.customer.payment}</strong></p><p><span>Address</span><strong>${order.customer.address}</strong></p>${paymentDetailsMarkup(order)}</div><div class="receipt-items">${order.items.map(item => `<p><span>${item.quantity} × ${item.name}</span><strong>${money(item.price * item.quantity)}</strong></p>`).join('')}</div><div class="receipt-total"><p><span>Subtotal</span><strong>${money(order.subtotal)}</strong></p><p><span>Tax (5%)</span><strong>${money(order.tax)}</strong></p><p><span>Total paid</span><strong>${money(order.total)}</strong></p></div><p class="receipt-thanks">Thank you for shopping with TechVibe Store.</p></div>`;
        document.body.append(dialog);
        dialog.showModal();
        dialog.querySelector('[data-print]').addEventListener('click', () => window.print());
        dialog.querySelector('[data-close-receipt]').addEventListener('click', () => { dialog.close(); dialog.remove(); });
    }

    function bindEvents() {
        $('#search-input').addEventListener('input', event => { state.query = event.target.value; renderProducts(); });
        $('#sort-select').addEventListener('change', event => { state.sort = event.target.value; renderProducts(); });
        $('#clear-filters').addEventListener('click', () => { state.category = 'All'; state.brand = 'All'; state.query = ''; $('#search-input').value = ''; renderCategories(); renderBrands(); renderProducts(); });
        $('#cart-button').addEventListener('click', openCart);
        $('#wishlist-button').addEventListener('click', () => notify(state.wishlist.length ? `${state.wishlist.length} item${state.wishlist.length === 1 ? '' : 's'} in your wishlist` : 'Your wishlist is empty'));
        $('#close-cart').addEventListener('click', closeDialogs);
        $('#checkout-button').addEventListener('click', openCheckout);
        $('#payment-method').addEventListener('change', updatePaymentDetails);
        $('#modal-backdrop').addEventListener('click', closeDialogs);
        document.querySelectorAll('[data-close-modal]').forEach(button => button.addEventListener('click', closeDialogs));
        $('#checkout-form').addEventListener('submit', event => {
            event.preventDefault();
            if (!event.target.reportValidity()) return;
            const form = new FormData(event.target);
            const subtotal = cartSubtotal();
            const order = { id: `TV-${Date.now().toString(36).toUpperCase()}-${Math.floor(Math.random() * 900 + 100)}`, customer: { name: form.get('name'), phone: form.get('phone'), address: form.get('address'), payment: form.get('payment'), paymentDetails: paymentDetailsFrom(form) }, items: state.cart.map(item => ({ ...productById(item.id), quantity: item.quantity })), subtotal, tax: subtotal * TAX_RATE, total: subtotal * (1 + TAX_RATE) };
            state.cart = [];
            saveState();
            renderCart();
            closeDialogs();
            event.target.reset();
            createReceipt(order);
        });
        $('#add-product-button').addEventListener('click', () => openProductEditor());
        $('#product-editor-form').addEventListener('submit', saveProduct);
    }

    bindEvents();
    fetch('products.json').then(response => { if (!response.ok) throw new Error('Catalog unavailable'); return response.json(); }).then(products => { const savedProducts = loadStorage(STORAGE_KEYS.products, []); const hasSavedCatalog = localStorage.getItem(STORAGE_KEYS.products) !== null; state.products = hasSavedCatalog ? savedProducts : products; state.cart = state.cart.filter(item => productById(item.id)); state.wishlist = state.wishlist.filter(id => productById(id)); saveState(); renderCategories(); renderBrands(); renderProducts(); renderCart(); $('#wishlist-count').textContent = state.wishlist.length; }).catch(() => { $('#results-count').textContent = 'Catalog unavailable'; $('#empty-state').hidden = false; });
})();