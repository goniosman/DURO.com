/**
 * DURO.COM.BD - Core E-Commerce Application Script
 * Clean modern English interface with BDT (৳) currency, responsive layout,
 * and unified luxury role-based authentication.
 */

document.addEventListener('DOMContentLoaded', () => {
    // Universal EU Shoe Sizes
    const BD_SIZES = ["38", "40", "41", "42", "43", "44", "45"];

    // Initialize LocalStorage Data Collections
    const savedProducts = JSON.parse(localStorage.getItem('duro_custom_products') || 'null');
    if (savedProducts && Array.isArray(savedProducts)) {
        window.DURO_DATA.products = savedProducts.filter(p => p && p.title && p.title.replace(/[, \t]/g, '').length > 0);
    } else {
        window.DURO_DATA.products.forEach(p => {
            p.sizes = BD_SIZES;
            p.available_sizes = BD_SIZES;
        });
    }

    const savedBanners = JSON.parse(localStorage.getItem('duro_custom_banners') || 'null');
    if (savedBanners && Array.isArray(savedBanners)) {
        // The old hero banners (hero1/hero2/hero3, other-brand campaign
        // artwork) were replaced with DURO banners; drop them from any
        // previously saved custom banner list too so they cannot return.
        const removedBannerIds = ['hero1', 'hero2', 'hero3'];
        const removedBannerTitles = [
            'SUPREME PERFORMANCE & RUNNING',
            'THE CHAMPIONS SERIES : WORN BY ICONS',
            'VERONA MILANO ITALIAN SUEDE & LEATHER'
        ];
        const activeBanners = savedBanners.filter(b => b && !removedBannerIds.includes(b.id) && !removedBannerTitles.includes(b.title));
        if (activeBanners.length > 0) {
            window.DURO_DATA.banners = activeBanners;
            localStorage.setItem('duro_custom_banners', JSON.stringify(activeBanners));
        } else {
            localStorage.removeItem('duro_custom_banners');
        }
    }

    // Orders collection (Authentic customer orders only, no fake demo orders)
    let savedOrders = JSON.parse(localStorage.getItem('duro_orders') || '[]');
    savedOrders = savedOrders.filter(o => o && o.orderId !== "DURO-842910" && o.orderId !== "DURO-719542");
    localStorage.setItem('duro_orders', JSON.stringify(savedOrders));

    // Authorized Admin Emails (exact match only)
    let authorizedAdmins = JSON.parse(localStorage.getItem('duro_admin_emails') || 'null');
    if (!authorizedAdmins || !Array.isArray(authorizedAdmins) || authorizedAdmins.length === 0) {
        authorizedAdmins = ["admin@duro.com", "osman@duro.com"];
    }
    authorizedAdmins = authorizedAdmins.filter(e => e && e.toLowerCase() !== 'admin@gmail.com');
    localStorage.setItem('duro_admin_emails', JSON.stringify(authorizedAdmins));

    // Sessions (Persisted)
    let loggedAdminEmail = sessionStorage.getItem('duro_active_admin') || localStorage.getItem('duro_active_admin') || null;
    let currentCustomer = JSON.parse(localStorage.getItem('duro_current_customer') || sessionStorage.getItem('duro_current_customer') || 'null');

    // App State
    let rawCart = JSON.parse(localStorage.getItem('duro_cart') || '[]');
    // Sanitize any legacy cart items to adhere strictly to BD sizes
    if (Array.isArray(rawCart)) {
        rawCart.forEach(item => {
            if (item && item.size && !BD_SIZES.includes(String(item.size))) {
                item.size = "42";
            }
        });
    }

    const state = {
        activeFilter: 'all',
        sortBy: 'featured',
        cart: rawCart,
        wishlist: JSON.parse(localStorage.getItem('duro_wishlist') || '[]'),
        activeHeroIndex: 0,
        heroInterval: null,
        appliedCoupon: null,
        discountPercent: 0,
        currentQuickViewProduct: null
    };

    // Coupons
    const VALID_COUPONS = {
        'DURO10': 10,
        'WELCOME15': 15,
        'DUROFIRST': 10,
        'EID20': 20
    };

    // Format Money in BDT (৳)
    function formatMoney(amountBDT) {
        const val = Math.round(Number(amountBDT) || 0);
        return `৳${val.toLocaleString('en-IN')}`;
    }

    // Toast Notifications
    function showToast(msg, icon = 'fa-check-circle') {
        const container = document.getElementById('toast-container');
        if (!container) return;
        const toast = document.createElement('div');
        toast.className = 'toast';
        toast.innerHTML = `<i class="fas ${icon}"></i> <span>${msg}</span>`;
        container.appendChild(toast);
        setTimeout(() => {
            toast.style.opacity = '0';
            toast.style.transform = 'translateY(10px)';
            setTimeout(() => toast.remove(), 300);
        }, 3200);
    }
    window.showToast = showToast;

    // Toggle Password Visibility
    window.toggleAuthPass = function(inputId, btn) {
        const input = document.getElementById(inputId);
        if (!input) return;
        const isPass = input.type === 'password';
        input.type = isPass ? 'text' : 'password';
        btn.innerHTML = `<i class="far ${isPass ? 'fa-eye-slash' : 'fa-eye'}"></i>`;
    };

    // ==========================================
    // AUTHENTIC USER REVIEW SYSTEM (NO AUTO/FAKE REVIEWS)
    // ==========================================
    function getUserReviews() {
        return JSON.parse(localStorage.getItem('duro_user_reviews') || '[]');
    }

    function getProductReviews(productId) {
        const all = getUserReviews();
        return all.filter(r => r.productId === productId);
    }

    function calculateRating(reviewsList) {
        if (!reviewsList || reviewsList.length === 0) return { avg: 0, count: 0 };
        const sum = reviewsList.reduce((acc, r) => acc + (Number(r.rating) || 5), 0);
        return {
            avg: Math.round((sum / reviewsList.length) * 10) / 10,
            count: reviewsList.length
        };
    }

    function renderStarRating(rating) {
        let starsHtml = '';
        const rounded = Math.round((Number(rating) || 0) * 2) / 2;
        for (let i = 1; i <= 5; i++) {
            if (rounded >= i) {
                starsHtml += '<i class="fas fa-star"></i>';
            } else if (rounded >= i - 0.5) {
                starsHtml += '<i class="fas fa-star-half-alt"></i>';
            } else {
                starsHtml += '<i class="far fa-star"></i>';
            }
        }
        return starsHtml;
    }

    function saveUserReview(review) {
        const all = getUserReviews();
        all.unshift(review);
        localStorage.setItem('duro_user_reviews', JSON.stringify(all));
    }

    function deleteUserReview(reviewId) {
        let all = getUserReviews();
        all = all.filter(r => r.id !== reviewId);
        localStorage.setItem('duro_user_reviews', JSON.stringify(all));
    }

    // 1. Hero Carousel (Natural Banner Image & Frosted Glass Card)
    function initHeroSlider() {
        const track = document.getElementById('hero-slider-track');
        const dots = document.getElementById('slider-dots');
        const banners = window.DURO_DATA.banners;
        if (!track || !banners || banners.length === 0) return;

        track.innerHTML = banners.map(b => `
            <div class="hero-slide ${b.theme ? `hero-slide--themed hero-slide--${b.theme}` : ''}" ${b.theme ? '' : `style="background-image: url('${b.image}')"`}>
                <div class="container">
                    <div class="hero-content">
                        <span class="hero-pill"><i class="fas fa-bolt"></i> ${b.badge || 'NEW DROP 2026'}</span>
                        <h1 class="hero-title">${b.title}</h1>
                        <p class="hero-desc">${b.subtitle}</p>
                        <div class="hero-actions">
                            <button class="btn-primary hero-cta-btn" data-filter="${b.filter || 'all'}">
                                ${b.ctaPrimary || 'Shop Collection'} <i class="fas fa-arrow-right"></i>
                            </button>
                            <button class="btn-outline-light hero-sec-btn">
                                ${b.ctaSecondary || 'Explore Tech'}
                            </button>
                        </div>
                    </div>
                </div>
                ${b.theme ? `
                <div class="hero-product-wrap">
                    <img class="hero-product-img" src="${b.image}" alt="${b.title}" />
                    ${b.priceLabel ? `<span class="hero-price-chip">${b.priceLabel}</span>` : ''}
                </div>` : ''}
            </div>
        `).join('');

        if (dots) {
            dots.innerHTML = banners.map((_, idx) => `
                <div class="slider-dot ${idx === 0 ? 'active' : ''}" data-index="${idx}"></div>
            `).join('');

            dots.querySelectorAll('.slider-dot').forEach(dot => {
                dot.addEventListener('click', () => goToSlide(parseInt(dot.dataset.index, 10)));
            });
        }

        track.querySelectorAll('.hero-cta-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                setActiveFilter(btn.dataset.filter);
                document.getElementById('shop-section')?.scrollIntoView({ behavior: 'smooth' });
            });
        });
        track.querySelectorAll('.hero-sec-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                document.getElementById('tech-section')?.scrollIntoView({ behavior: 'smooth' });
            });
        });

        document.getElementById('prev-slide')?.addEventListener('click', () => {
            goToSlide((state.activeHeroIndex - 1 + banners.length) % banners.length);
        });
        document.getElementById('next-slide')?.addEventListener('click', () => {
            goToSlide((state.activeHeroIndex + 1) % banners.length);
        });

        startHeroAutoplay();
    }

    function goToSlide(index) {
        state.activeHeroIndex = index;
        const track = document.getElementById('hero-slider-track');
        if (track) track.style.transform = `translateX(-${index * 100}%)`;
        const dots = document.getElementById('slider-dots');
        if (dots) {
            dots.querySelectorAll('.slider-dot').forEach((d, idx) => {
                d.classList.toggle('active', idx === index);
            });
        }
        clearInterval(state.heroInterval);
        startHeroAutoplay();
    }

    function startHeroAutoplay() {
        state.heroInterval = setInterval(() => {
            const banners = window.DURO_DATA.banners;
            goToSlide((state.activeHeroIndex + 1) % banners.length);
        }, 6000);
    }

    // 2. Categories Showcase & Mega Dropdown
    function initCategories() {
        const grid = document.getElementById('category-grid');
        if (!grid) return;
        const cats = window.DURO_DATA.categories.filter(c => c.id !== 'all');

        grid.innerHTML = cats.map(c => `
            <div class="category-card" style="background-image: url('${c.image || 'assets/images/categories/cat_bestsellers.jpg'}')" data-cat="${c.id}">
                <div class="category-content">
                    <span class="category-pill">${c.count} Model${c.count === 1 ? '' : 's'} Available</span>
                    <h3 class="category-name">${c.name}</h3>
                    <div class="category-meta">
                        <span>${c.tagline || 'Explore Collection'}</span>
                        <div class="category-arrow"><i class="fas fa-arrow-right"></i></div>
                    </div>
                </div>
            </div>
        `).join('');

        grid.querySelectorAll('.category-card').forEach(card => {
            card.addEventListener('click', () => {
                setActiveFilter(card.dataset.cat);
                document.getElementById('shop-section')?.scrollIntoView({ behavior: 'smooth' });
            });
        });
    }

    // Global category filter handler for nav dropdown & mobile links
    window.filterNavCat = function(catId) {
        document.getElementById('nav-cat-dropdown')?.classList.remove('open');
        setActiveFilter(catId);
        document.getElementById('shop-section')?.scrollIntoView({ behavior: 'smooth' });
    };

    // Category dropdown click & outside click handling
    const navCatDropdown = document.getElementById('nav-cat-dropdown');
    if (navCatDropdown) {
        const trigger = navCatDropdown.querySelector('.nav-dropdown-trigger');
        trigger?.addEventListener('click', (e) => {
            e.stopPropagation();
            navCatDropdown.classList.toggle('open');
        });
        document.addEventListener('click', (e) => {
            if (!navCatDropdown.contains(e.target)) {
                navCatDropdown.classList.remove('open');
            }
        });
    }

    // 3. Products Catalog & Filters
    function initFilters() {
        const tabsContainer = document.getElementById('filter-tabs');
        if (!tabsContainer) return;
        const cats = window.DURO_DATA.categories;

        tabsContainer.innerHTML = cats.map(c => `
            <button class="filter-tab ${c.id === 'all' ? 'active' : ''}" data-cat="${c.id}">
                ${c.name}
            </button>
        `).join('');

        tabsContainer.querySelectorAll('.filter-tab').forEach(tab => {
            tab.addEventListener('click', () => setActiveFilter(tab.dataset.cat));
        });

        document.getElementById('sort-select')?.addEventListener('change', (e) => {
            state.sortBy = e.target.value;
            renderProducts();
        });
    }

    function setActiveFilter(catId) {
        state.activeFilter = catId;
        const tabsContainer = document.getElementById('filter-tabs');
        if (tabsContainer) {
            tabsContainer.querySelectorAll('.filter-tab').forEach(t => {
                t.classList.toggle('active', t.dataset.cat === catId);
            });
        }
        renderProducts();
    }
    window.setActiveFilter = setActiveFilter;

    function renderProducts() {
        const grid = document.getElementById('products-grid');
        const countBadge = document.getElementById('product-count');
        if (!grid) return;

        let prods = [...window.DURO_DATA.products];

        if (state.activeFilter !== 'all') {
            prods = prods.filter(p => p.category === state.activeFilter);
        }

        if (state.sortBy === 'price-low') {
            prods.sort((a, b) => a.price - b.price);
        } else if (state.sortBy === 'price-high') {
            prods.sort((a, b) => b.price - a.price);
        } else if (state.sortBy === 'rating') {
            prods.sort((a, b) => b.rating - a.rating);
        } else if (state.sortBy === 'newest') {
            prods.reverse();
        }

        if (countBadge) countBadge.textContent = `Showing ${prods.length} style${prods.length === 1 ? '' : 's'}`;

        if (prods.length === 0) {
            grid.innerHTML = `
                <div style="grid-column: 1 / -1; text-align: center; padding: 4rem 1rem;">
                    <i class="fas fa-shoe-prints" style="font-size: 3rem; color: var(--text-light); margin-bottom: 1rem;"></i>
                    <h3>No footwear found in this category</h3>
                    <p style="color: var(--text-muted); margin-top: 0.5rem;">Please select another category tab above.</p>
                </div>
            `;
            return;
        }

        grid.innerHTML = prods.map(p => {
            const isWish = state.wishlist.some(w => w.id === p.id);
            const mainImg = p.images && p.images[0] ? p.images[0] : 'assets/images/categories/cat_bestsellers.jpg';
            const hoverImg = p.images && p.images[1] ? p.images[1] : mainImg;
            const badgeClass = p.badge && p.badge.includes('SALE') ? 'sale' : (p.badge && p.badge.includes('DROP') ? 'drop' : '');
            const comparePrice = p.compare_price && p.compare_price > p.price ? p.compare_price : Math.round(p.price * 1.3);
            const discountPct = Math.max(10, Math.round(((comparePrice - p.price) / comparePrice) * 100));
            const sizesList = (p.sizes && p.sizes.length > 0) ? p.sizes : BD_SIZES;
            const pReviews = getProductReviews(p.id);
            const { avg: pAvg, count: pCount } = calculateRating(pReviews);

            return `
                <div class="product-card" data-id="${p.id}">
                    <div class="product-thumb-wrap">
                        <span class="product-badge ${badgeClass}">${p.badge || 'HOT'}</span>
                        <div class="product-quick-actions">
                            <button class="quick-btn btn-wishlist-toggle ${isWish ? 'active-wish' : ''}" data-id="${p.id}" title="Save to Wishlist">
                                <i class="${isWish ? 'fas' : 'far'} fa-heart"></i>
                            </button>
                            <button class="quick-btn btn-quick-view" data-id="${p.id}" title="Quick View">
                                <i class="far fa-eye"></i>
                            </button>
                        </div>
                        <img class="product-img img-main" src="${mainImg}" alt="${p.title}" loading="lazy" />
                        <img class="product-img img-hover" src="${hoverImg}" alt="${p.title} alternate view" loading="lazy" />
                    </div>
                    <div class="product-body">
                        <span class="product-category-tag">${p.type || p.category}</span>
                        <h4 class="product-title" title="${p.title}">${p.title}</h4>
                        <div class="product-rating">
                            ${pCount > 0 ? `
                                <span class="stars" style="color: #f59e0b;">${renderStarRating(pAvg)}</span>
                                <span style="font-weight: 700; margin-left: 2px;">${pAvg.toFixed(1)}</span>
                                <span class="rating-count">(${pCount})</span>
                            ` : `
                                <span class="stars" style="color: #cbd5e1;"><i class="far fa-star"></i><i class="far fa-star"></i><i class="far fa-star"></i><i class="far fa-star"></i><i class="far fa-star"></i></span>
                                <span class="rating-count" style="color: var(--text-muted); font-size: 0.72rem;">No reviews yet</span>
                            `}
                        </div>
                        <div class="product-price-row">
                            <span class="current-price">${formatMoney(p.price)}</span>
                            <span class="original-price">${formatMoney(comparePrice)}</span>
                            <span class="save-percent">-${discountPct}%</span>
                        </div>
                        <button class="btn-add-cart" data-id="${p.id}">
                            <i class="fas fa-shopping-bag"></i> <span>Select Size</span>
                        </button>
                    </div>
                </div>
            `;
        }).join('');

        // Card Events
        grid.querySelectorAll('.product-thumb-wrap, .product-title').forEach(el => {
            el.addEventListener('click', (e) => {
                const card = e.target.closest('.product-card');
                if (card && !e.target.closest('.quick-btn')) {
                    openQuickView(card.dataset.id);
                }
            });
        });

        grid.querySelectorAll('.btn-quick-view').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                openQuickView(btn.dataset.id);
            });
        });

        grid.querySelectorAll('.btn-wishlist-toggle').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                toggleWishlist(btn.dataset.id);
            });
        });

        grid.querySelectorAll('.btn-add-cart').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                openQuickView(btn.dataset.id);
            });
        });
    }

    // 4. Quick View Modal (Sizes: 38, 40, 41, 42, 43, 44, 45)
    function openQuickView(productId) {
        const product = window.DURO_DATA.products.find(p => p.id === productId);
        if (!product) return;
        state.currentQuickViewProduct = product;
        renderQuickView(product);
        document.getElementById('quick-view-modal')?.classList.add('active');
    }

    function renderQuickView(product) {
        const qvContent = document.getElementById('quick-view-content');
        if (!qvContent) return;

        const comparePrice = product.compare_price && product.compare_price > product.price ? product.compare_price : Math.round(product.price * 1.3);
        const discountPct = Math.max(10, Math.round(((comparePrice - product.price) / comparePrice) * 100));
        const sizesList = (product.sizes && product.sizes.length > 0) ? product.sizes : BD_SIZES;
        const qvReviews = getProductReviews(product.id);
        const { avg: qvAvg, count: qvCount } = calculateRating(qvReviews);

        qvContent.innerHTML = `
            <div class="quick-view-grid">
                <div class="qv-gallery">
                    <div class="qv-main-img-wrap" id="qv-main-img-wrap">
                        <span class="qv-zoom-badge"><i class="fas fa-search-plus"></i> Hover to Zoom</span>
                        <img id="qv-main-photo" src="${product.images[0]}" alt="${product.title}" />
                    </div>
                    <div class="qv-thumbs-row">
                        ${product.images.map((img, i) => `
                            <div class="qv-thumb ${i === 0 ? 'active' : ''}" data-src="${img}">
                                <img src="${img}" alt="Thumbnail ${i+1}" />
                            </div>
                        `).join('')}
                    </div>
                </div>
                <div class="qv-details">
                    <span class="qv-category">${product.type || product.category} • SKU: ${product.id.toUpperCase()}</span>
                    <h2 class="qv-title">${product.title}</h2>
                    <div class="product-rating" style="margin-bottom: 0.85rem; display: flex; align-items: center; gap: 0.5rem; flex-wrap: wrap;">
                        ${qvCount > 0 ? `
                            <span class="stars" style="color: #f59e0b;">${renderStarRating(qvAvg)}</span>
                            <span style="font-weight: 700; margin-left: 2px;">${qvAvg.toFixed(1)}</span>
                            <span class="rating-count" style="color: var(--text-muted); font-size: 0.82rem;">(${qvCount} Customer ${qvCount === 1 ? 'Review' : 'Reviews'})</span>
                        ` : `
                            <span class="stars" style="color: #cbd5e1;"><i class="far fa-star"></i><i class="far fa-star"></i><i class="far fa-star"></i><i class="far fa-star"></i><i class="far fa-star"></i></span>
                            <span class="rating-count" style="color: var(--text-muted); font-size: 0.82rem;">(No reviews yet)</span>
                        `}
                        <button type="button" class="btn-write-review-qv" data-product-id="${product.id}" style="padding: 3px 9px; font-size: 0.72rem; background: var(--bg-surface); border: 1px solid var(--border-color); border-radius: 4px; color: var(--primary); font-weight: 700; cursor: pointer;">
                            <i class="fas fa-pen"></i> Write a Review
                        </button>
                    </div>
                    <div class="qv-price-row">
                        <span class="qv-current-price">${formatMoney(product.price)}</span>
                        <span class="original-price" style="font-size: 1.15rem;">${formatMoney(comparePrice)}</span>
                        <span class="save-percent">SAVE ${discountPct}%</span>
                    </div>
                    <p class="qv-desc">${product.description || 'Masterfully engineered for supreme comfort and authentic style.'}</p>

                    <!-- Rich Specifications & Craftsmanship Breakdown -->
                    <div class="qv-spec-box" style="margin-bottom: 1.25rem; background: var(--bg-surface); border: 1px solid var(--border-color); border-radius: var(--radius-sm); padding: 0.85rem 1rem;">
                        <div style="font-size: 0.78rem; font-weight: 800; color: var(--primary); text-transform: uppercase; margin-bottom: 0.45rem; letter-spacing: 0.05em;">
                            <i class="fas fa-list-check" style="margin-right: 4px;"></i> Product Specifications & Craft
                        </div>
                        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.4rem; font-size: 0.78rem; color: var(--text-muted);">
                            <div><strong>Upper:</strong> ${product.category === 'boots' ? 'Premium Leather / Suede' : (product.category === 'loafers' ? 'Full-Grain Calfskin' : (product.category === 'sandals' ? 'Soft-Touch Comfort Straps' : (product.category === 'formal' ? 'Polished Leather' : 'Breathable Knit Mesh')))}</div>
                            <div><strong>Insole:</strong> Ergonomic Dual-Density Arch Foam</div>
                            <div><strong>Sole:</strong> ${product.category === 'sandals' ? 'Dual-Density Comfort Footbed' : (product.category === 'sneakers' ? 'Cushioned Grip Outsole' : 'Anti-Skid Grip Outsole')}</div>
                            <div><strong>Sizes Available:</strong> 38 to 45 (EU Standard)</div>
                        </div>
                    </div>

                    <!-- Customer Reviews for this Shoe -->
                    <div class="qv-reviews-box" style="margin-bottom: 1.25rem; background: var(--bg-surface); border: 1px solid var(--border-color); border-radius: var(--radius-sm); padding: 0.75rem 0.9rem;">
                        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.35rem;">
                            <span style="font-size: 0.76rem; font-weight: 800; color: var(--primary); text-transform: uppercase;">
                                <i class="fas fa-comments"></i> Verified Customer Feedback (${qvCount})
                            </span>
                        </div>
                        ${qvReviews.length === 0 ? `
                            <p style="font-size: 0.76rem; color: var(--text-muted); margin: 0;">No reviews submitted for this shoe yet. Click 'Write a Review' above to be the first!</p>
                        ` : `
                            <div style="max-height: 120px; overflow-y: auto; display: flex; flex-direction: column; gap: 0.4rem;">
                                ${qvReviews.map(r => `
                                    <div style="border-bottom: 1px solid var(--border-color); padding-bottom: 0.35rem; font-size: 0.76rem;">
                                        <div style="display: flex; justify-content: space-between; align-items: center;">
                                            <strong>${r.userName} <span style="font-size: 0.7rem; font-weight: normal; color: var(--text-muted);">(${r.userCity || 'Customer'})</span></strong>
                                            <span class="stars" style="font-size: 0.7rem; color: #f59e0b;">${renderStarRating(r.rating)}</span>
                                        </div>
                                        <p style="margin: 2px 0 0; color: var(--text-main); font-style: italic;">"${r.comment}"</p>
                                        <span style="font-size: 0.65rem; color: var(--text-muted);">${r.date || ''}</span>
                                    </div>
                                `).join('')}
                            </div>
                        `}
                    </div>

                    <div class="qv-meta-box">
                        <span class="stock-indicator"><i class="fas fa-check-circle"></i> In Stock (Ready for Dispatch)</span>
                        <span class="size-guide-trigger" id="qv-open-size-guide"><i class="fas fa-ruler-horizontal"></i> Size Guide</span>
                    </div>

                    <div style="margin-bottom: 1.25rem;">
                        <label style="font-size: 0.8rem; font-weight: 700; text-transform: uppercase; display: block; margin-bottom: 0.5rem;">Select Size (EU Size):</label>
                        <div class="size-chips" id="qv-sizes-list">
                            ${sizesList.map((s, idx) => `
                                <span class="size-chip ${idx === 2 ? 'selected' : ''}" data-size="${s}">${s}</span>
                            `).join('')}
                        </div>
                    </div>

                    <div style="display: flex; gap: 1rem; align-items: center; margin-top: auto;">
                        <div class="qty-counter" style="height: 48px; border-radius: var(--radius-md);">
                            <button class="qty-btn" id="qv-qty-minus"><i class="fas fa-minus"></i></button>
                            <span class="qty-val" id="qv-qty-val">1</span>
                            <button class="qty-btn" id="qv-qty-plus"><i class="fas fa-plus"></i></button>
                        </div>
                        <button class="btn-primary" id="qv-add-cart-btn" style="flex: 1; height: 48px; justify-content: center;">
                            <i class="fas fa-shopping-bag"></i> Add To Bag
                        </button>
                    </div>

                    <div style="margin-top: 1.5rem; display: flex; gap: 1.25rem; font-size: 0.78rem; color: var(--text-muted); border-top: 1px solid var(--border-color); padding-top: 1rem;">
                        <span><i class="fas fa-truck-fast" style="color: var(--primary);"></i> Nationwide Delivery (Dhaka ৳80 | Outside ৳150)</span>
                        <span><i class="fas fa-shield-alt" style="color: var(--primary);"></i> 100% Authentic</span>
                        <span><i class="fas fa-rotate-left" style="color: var(--primary);"></i> 3-Day Exchange</span>
                    </div>
                </div>
            </div>
        `;

        // Interactive Zoom on Main Photo
        const imgWrap = qvContent.querySelector('#qv-main-img-wrap');
        const mainPhoto = document.getElementById('qv-main-photo');
        if (imgWrap && mainPhoto) {
            imgWrap.addEventListener('mousemove', (e) => {
                const rect = imgWrap.getBoundingClientRect();
                const x = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
                const y = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));
                mainPhoto.style.transformOrigin = `${x}% ${y}%`;
                mainPhoto.style.transform = 'scale(2.2)';
            });
            imgWrap.addEventListener('mouseleave', () => {
                mainPhoto.style.transformOrigin = 'center center';
                mainPhoto.style.transform = 'scale(1)';
            });
        }

        // Thumbnail switch
        qvContent.querySelectorAll('.qv-thumb').forEach(th => {
            th.addEventListener('click', () => {
                qvContent.querySelectorAll('.qv-thumb').forEach(o => o.classList.remove('active'));
                th.classList.add('active');
                if (mainPhoto) mainPhoto.src = th.dataset.src;
            });
        });

        // Size chips selector
        const sizeChips = qvContent.querySelectorAll('#qv-sizes-list .size-chip');
        sizeChips.forEach(c => {
            c.addEventListener('click', () => {
                sizeChips.forEach(o => o.classList.remove('selected'));
                c.classList.add('selected');
            });
        });

        // Qty controls
        let qty = 1;
        const qtyVal = document.getElementById('qv-qty-val');
        document.getElementById('qv-qty-minus')?.addEventListener('click', () => {
            if (qty > 1) {
                qty--;
                if (qtyVal) qtyVal.textContent = qty;
            }
        });
        document.getElementById('qv-qty-plus')?.addEventListener('click', () => {
            qty++;
            if (qtyVal) qtyVal.textContent = qty;
        });

        // Open size guide modal
        document.getElementById('qv-open-size-guide')?.addEventListener('click', () => {
            document.getElementById('size-guide-modal')?.classList.add('active');
        });

        // Write a review from Quick View
        qvContent.querySelector('.btn-write-review-qv')?.addEventListener('click', () => {
            openReviewModal(product.id);
        });

        // Add to bag
        document.getElementById('qv-add-cart-btn')?.addEventListener('click', () => {
            const selectedChip = qvContent.querySelector('#qv-sizes-list .size-chip.selected');
            const size = selectedChip ? selectedChip.dataset.size : '42';
            addToCart(product.id, size, qty);
            document.getElementById('quick-view-modal')?.classList.remove('active');
        });
    }

    document.getElementById('close-quick-view-btn')?.addEventListener('click', () => {
        document.getElementById('quick-view-modal')?.classList.remove('active');
    });

    // 5. Cart Management & Free Shipping in BDT
    function addToCart(productId, size = '42', quantity = 1) {
        const product = window.DURO_DATA.products.find(p => p.id === productId);
        if (!product) return;

        const existing = state.cart.find(item => item.id === productId && item.size === size);
        if (existing) {
            existing.quantity += quantity;
        } else {
            state.cart.push({
                id: product.id,
                title: product.title,
                price: product.price,
                image: product.images[0],
                size: size,
                quantity: quantity
            });
        }

        saveCart();
        renderCart();
        openCartDrawer();
        showToast(`Added ${product.title} (Size: ${size}) to your bag!`, 'fa-cart-plus');
    }

    function updateCartQty(index, delta) {
        if (!state.cart[index]) return;
        state.cart[index].quantity += delta;
        if (state.cart[index].quantity <= 0) {
            state.cart.splice(index, 1);
        }
        saveCart();
        renderCart();
    }

    function removeCartItem(index) {
        if (!state.cart[index]) return;
        const item = state.cart[index];
        state.cart.splice(index, 1);
        saveCart();
        renderCart();
        showToast(`Removed ${item.title} from your bag.`, 'fa-trash-alt');
    }

    function saveCart() {
        localStorage.setItem('duro_cart', JSON.stringify(state.cart));
        updateCartBadge();
    }

    function updateCartBadge() {
        const totalItems = state.cart.reduce((sum, item) => sum + item.quantity, 0);
        document.querySelectorAll('.badge-count.cart-badge-count, .cart-badge-count').forEach(el => {
            el.textContent = totalItems;
            if (el.classList.contains('badge-count')) {
                el.style.display = totalItems > 0 ? 'flex' : 'none';
            } else {
                el.style.display = 'inline';
            }
        });
        const drawerCount = document.getElementById('cart-drawer-count');
        if (drawerCount) {
            drawerCount.textContent = totalItems;
            drawerCount.style.display = 'inline';
        }
    }

    function renderCart() {
        const list = document.getElementById('cart-items-list');
        if (!list) return;

        updateCartBadge();

        if (state.cart.length === 0) {
            list.innerHTML = `
                <div class="drawer-empty">
                    <i class="fas fa-shopping-bag"></i>
                    <h4>Your Bag is Empty</h4>
                    <p>Looks like you haven't added any pairs yet.</p>
                    <button class="btn-primary" id="btn-empty-shop-now">Explore Shoes</button>
                </div>
            `;
            document.getElementById('btn-empty-shop-now')?.addEventListener('click', () => {
                closeCartDrawer();
                document.getElementById('shop-section')?.scrollIntoView({ behavior: 'smooth' });
            });
            document.getElementById('cart-subtotal').textContent = formatMoney(0);
            document.getElementById('cart-total').textContent = formatMoney(0);
            updateShippingMeter(0);
            return;
        }

        list.innerHTML = state.cart.map((item, idx) => `
            <div class="cart-item">
                <div class="cart-item-thumb">
                    <img src="${item.image}" alt="${item.title}" />
                </div>
                <div class="cart-item-info">
                    <h5 class="cart-item-title">${item.title}</h5>
                    <div class="cart-item-variant">Size: EU ${item.size}</div>
                    <div class="cart-item-bottom">
                        <div class="qty-counter">
                            <button class="qty-btn btn-cart-minus" data-idx="${idx}"><i class="fas fa-minus"></i></button>
                            <span class="qty-val">${item.quantity}</span>
                            <button class="qty-btn btn-cart-plus" data-idx="${idx}"><i class="fas fa-plus"></i></button>
                        </div>
                        <span class="cart-item-price">${formatMoney(item.price * item.quantity)}</span>
                        <button class="cart-item-remove btn-cart-remove" data-idx="${idx}" title="Remove item"><i class="far fa-trash-alt"></i></button>
                    </div>
                </div>
            </div>
        `).join('');

        list.querySelectorAll('.btn-cart-minus').forEach(b => {
            b.addEventListener('click', () => updateCartQty(parseInt(b.dataset.idx, 10), -1));
        });
        list.querySelectorAll('.btn-cart-plus').forEach(b => {
            b.addEventListener('click', () => updateCartQty(parseInt(b.dataset.idx, 10), 1));
        });
        list.querySelectorAll('.btn-cart-remove').forEach(b => {
            b.addEventListener('click', () => removeCartItem(parseInt(b.dataset.idx, 10)));
        });

        // Totals in BDT
        const subtotal = state.cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
        let discount = 0;
        if (state.discountPercent > 0) {
            discount = Math.round((subtotal * state.discountPercent) / 100);
        }
        const total = Math.max(0, subtotal - discount);

        document.getElementById('cart-subtotal').textContent = formatMoney(subtotal);
        const discountRow = document.getElementById('cart-discount-row');
        const discountAmount = document.getElementById('cart-discount-amount');
        if (discountRow) {
            if (state.discountPercent > 0) {
                discountRow.style.display = 'flex';
                discountAmount.textContent = `-${formatMoney(discount)} (${state.discountPercent}%)`;
            } else {
                discountRow.style.display = 'none';
            }
        }
        document.getElementById('cart-total').textContent = formatMoney(total);
    }

    function updateShippingMeter(subtotalBDT) {
        // Shipping meter removed per customer instruction (Flat delivery: Dhaka ৳80 | Outside ৳150)
    }

    // Coupon code
    document.getElementById('apply-coupon-btn')?.addEventListener('click', () => {
        const codeInput = document.getElementById('coupon-input');
        const msg = document.getElementById('coupon-msg');
        const code = codeInput ? codeInput.value.trim().toUpperCase() : '';
        if (VALID_COUPONS[code] !== undefined) {
            state.appliedCoupon = code;
            state.discountPercent = VALID_COUPONS[code];
            if (msg) msg.innerHTML = `<span style="color: #059669; font-weight: 700;"><i class="fas fa-tag"></i> Promo code ${code} applied (${state.discountPercent}% OFF)!</span>`;
            renderCart();
            showToast(`Promo code ${code} applied successfully!`, 'fa-check');
        } else {
            if (msg) msg.innerHTML = `<span style="color: var(--duro-red); font-weight: 600;"><i class="fas fa-times-circle"></i> Invalid promo code. Try DURO10</span>`;
        }
    });

    // Drawer Toggles
    function openCartDrawer() {
        renderCart();
        document.getElementById('cart-drawer')?.classList.add('active');
        document.getElementById('cart-backdrop')?.classList.add('active');
        document.body.style.overflow = 'hidden';
    }

    function closeCartDrawer() {
        document.getElementById('cart-drawer')?.classList.remove('active');
        document.getElementById('cart-backdrop')?.classList.remove('active');
        document.body.style.overflow = '';
    }

    document.querySelectorAll('.open-cart-btn').forEach(btn => btn.addEventListener('click', openCartDrawer));
    document.getElementById('close-cart-btn')?.addEventListener('click', closeCartDrawer);
    document.getElementById('cart-backdrop')?.addEventListener('click', closeCartDrawer);

    // 6. Wishlist Management
    function toggleWishlist(productId) {
        const product = window.DURO_DATA.products.find(p => p.id === productId);
        if (!product) return;

        const idx = state.wishlist.findIndex(w => w.id === productId);
        if (idx !== -1) {
            state.wishlist.splice(idx, 1);
            showToast(`Removed ${product.title} from Wishlist.`, 'fa-heart-broken');
        } else {
            state.wishlist.push(product);
            showToast(`Saved ${product.title} to your Wishlist!`, 'fa-heart');
        }

        localStorage.setItem('duro_wishlist', JSON.stringify(state.wishlist));
        updateWishlistBadge();
        renderProducts();
        renderWishlist();
    }

    function updateWishlistBadge() {
        document.querySelectorAll('.wishlist-badge-count').forEach(el => {
            el.textContent = state.wishlist.length;
            el.style.display = state.wishlist.length > 0 ? 'flex' : 'none';
        });
    }

    function renderWishlist() {
        const list = document.getElementById('wishlist-items-list');
        if (!list) return;
        updateWishlistBadge();

        if (state.wishlist.length === 0) {
            list.innerHTML = `
                <div class="drawer-empty">
                    <i class="far fa-heart"></i>
                    <h4>Your Wishlist is Empty</h4>
                    <p>Tap the heart icon on any shoe to save your favorites.</p>
                </div>
            `;
            return;
        }

        list.innerHTML = state.wishlist.map(item => `
            <div class="cart-item">
                <div class="cart-item-thumb">
                    <img src="${item.images[0]}" alt="${item.title}" />
                </div>
                <div class="cart-item-info">
                    <h5 class="cart-item-title">${item.title}</h5>
                    <div class="cart-item-price" style="margin-bottom: 0.5rem;">${formatMoney(item.price)}</div>
                    <div style="display: flex; gap: 0.5rem;">
                        <button class="btn-primary btn-wish-to-cart" data-id="${item.id}" style="padding: 4px 10px; font-size: 0.75rem;">
                            <i class="fas fa-shopping-bag"></i> Move To Bag
                        </button>
                        <button class="cart-item-remove btn-wish-remove" data-id="${item.id}" style="margin: 0;" title="Remove"><i class="far fa-trash-alt"></i></button>
                    </div>
                </div>
            </div>
        `).join('');

        list.querySelectorAll('.btn-wish-to-cart').forEach(btn => {
            btn.addEventListener('click', () => {
                addToCart(btn.dataset.id, '42', 1);
                toggleWishlist(btn.dataset.id);
            });
        });

        list.querySelectorAll('.btn-wish-remove').forEach(btn => {
            btn.addEventListener('click', () => toggleWishlist(btn.dataset.id));
        });
    }

    function openWishlistDrawer() {
        document.getElementById('wishlist-drawer')?.classList.add('active');
        document.getElementById('wishlist-backdrop')?.classList.add('active');
        document.body.style.overflow = 'hidden';
    }

    function closeWishlistDrawer() {
        document.getElementById('wishlist-drawer')?.classList.remove('active');
        document.getElementById('wishlist-backdrop')?.classList.remove('active');
        document.body.style.overflow = '';
    }

    document.querySelectorAll('.open-wishlist-btn').forEach(btn => btn.addEventListener('click', openWishlistDrawer));
    document.getElementById('close-wishlist-btn')?.addEventListener('click', closeWishlistDrawer);
    document.getElementById('wishlist-backdrop')?.addEventListener('click', closeWishlistDrawer);

    // 7. Instant Predictive Search
    document.querySelectorAll('.open-search-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.getElementById('search-modal')?.classList.add('active');
            setTimeout(() => document.getElementById('search-main-input')?.focus(), 150);
            performSearch('');
        });
    });

    document.getElementById('close-search-btn')?.addEventListener('click', () => {
        document.getElementById('search-modal')?.classList.remove('active');
    });

    document.getElementById('search-main-input')?.addEventListener('input', (e) => {
        performSearch(e.target.value.trim().toLowerCase());
    });

    document.querySelectorAll('.search-tag-chip').forEach(chip => {
        chip.addEventListener('click', () => {
            const query = chip.dataset.query;
            const input = document.getElementById('search-main-input');
            if (input) input.value = query;
            performSearch(query.toLowerCase());
        });
    });

    function performSearch(query) {
        const resultsEl = document.getElementById('search-results-list');
        if (!resultsEl) return;
        let prods = window.DURO_DATA.products;

        if (query) {
            prods = prods.filter(p => 
                p.title.toLowerCase().includes(query) ||
                (p.type && p.type.toLowerCase().includes(query)) ||
                (p.category && p.category.toLowerCase().includes(query))
            );
        }

        if (prods.length === 0) {
            resultsEl.innerHTML = `
                <div style="text-align: center; padding: 2rem 1rem; color: var(--text-muted);">
                    <i class="fas fa-search" style="font-size: 2rem; margin-bottom: 0.5rem; opacity: 0.5;"></i>
                    <p>No footwear found matching "<strong>${query}</strong>".</p>
                </div>
            `;
            return;
        }

        resultsEl.innerHTML = prods.slice(0, 8).map(p => `
            <div class="search-result-item" data-id="${p.id}">
                <img class="search-result-thumb" src="${p.images[0]}" alt="${p.title}" />
                <div style="flex: 1;">
                    <div style="font-family: var(--font-heading); font-weight: 700; font-size: 0.95rem; color: var(--text-main);">${p.title}</div>
                    <div style="font-size: 0.78rem; color: var(--text-muted);">${p.type || p.category}</div>
                </div>
                <div style="font-family: var(--font-heading); font-weight: 800; font-size: 1rem; color: var(--primary);">
                    ${formatMoney(p.price)}
                </div>
            </div>
        `).join('');

        resultsEl.querySelectorAll('.search-result-item').forEach(item => {
            item.addEventListener('click', () => {
                document.getElementById('search-modal')?.classList.remove('active');
                openQuickView(item.dataset.id);
            });
        });
    }

    // 8. Size Guide Modal
    document.getElementById('close-size-guide-btn')?.addEventListener('click', () => {
        document.getElementById('size-guide-modal')?.classList.remove('active');
    });

    // 9. Checkout & Orders Handling
    document.getElementById('btn-to-checkout')?.addEventListener('click', () => {
        if (state.cart.length === 0) {
            showToast('Your bag is empty!', 'fa-exclamation-triangle');
            return;
        }
        closeCartDrawer();

        // Reset to Step 1
        const stepShipping = document.getElementById('checkout-step-shipping');
        const stepPayment = document.getElementById('checkout-step-payment');
        const stepSuccess = document.getElementById('checkout-step-success');
        if (stepShipping) stepShipping.style.display = 'block';
        if (stepPayment) stepPayment.style.display = 'none';
        if (stepSuccess) stepSuccess.style.display = 'none';

        const stepIndShip = document.getElementById('step-ind-shipping');
        if (stepIndShip) {
            stepIndShip.classList.add('active');
            stepIndShip.classList.remove('completed');
            stepIndShip.querySelector('.step-num').textContent = '2';
        }
        document.getElementById('step-ind-payment')?.classList.remove('active');

        document.getElementById('checkout-modal')?.classList.add('active');
        renderCheckoutReview();
    });

    document.getElementById('close-checkout-btn')?.addEventListener('click', () => {
        document.getElementById('checkout-modal')?.classList.remove('active');
    });

    let currentDeliveryFee = 80;
    let currentDeliveryZoneName = "Inside Dhaka";

    // Delivery picker event listener
    document.querySelectorAll('input[name="chk-delivery-choice"]').forEach(radio => {
        radio.addEventListener('change', (e) => {
            currentDeliveryFee = parseInt(e.target.dataset.fee || '80', 10);
            currentDeliveryZoneName = e.target.value;
            document.querySelectorAll('.delivery-card').forEach(c => c.classList.remove('active'));
            e.target.closest('.delivery-card')?.classList.add('active');
            renderCheckoutReview();
        });
    });

    function renderCheckoutReview() {
        const subtotal = state.cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
        let discount = 0;
        if (state.discountPercent > 0) {
            discount = Math.round((subtotal * state.discountPercent) / 100);
        }
        const discountedSubtotal = Math.max(0, subtotal - discount);
        const grandTotal = discountedSubtotal + currentDeliveryFee;

        const summaryEl = document.getElementById('checkout-items-summary');
        if (summaryEl) {
            summaryEl.innerHTML = state.cart.map(i => `
                <div style="display: flex; justify-content: space-between; align-items: center; font-size: 0.88rem; padding: 6px 0; border-bottom: 1px dashed var(--border-color);">
                    <span>${i.title} (Size: ${i.size}) × ${i.quantity}</span>
                    <strong>${formatMoney(i.price * i.quantity)}</strong>
                </div>
            `).join('') + `
                <div style="display: flex; justify-content: space-between; font-size: 0.85rem; padding: 6px 0; color: var(--text-muted); margin-top: 4px;">
                    <span>Items Subtotal:</span>
                    <span>${formatMoney(discountedSubtotal)}</span>
                </div>
                <div style="display: flex; justify-content: space-between; font-size: 0.85rem; padding: 6px 0; color: var(--text-muted); border-bottom: 1px solid var(--border-color);">
                    <span>Delivery Fee (${currentDeliveryZoneName}):</span>
                    <strong style="color: var(--primary);">${formatMoney(currentDeliveryFee)}</strong>
                </div>
                <div style="display: flex; justify-content: space-between; font-weight: 800; font-size: 1.15rem; padding-top: 10px;">
                    <span>Total Amount Payable:</span>
                    <span style="color: var(--primary);">${formatMoney(grandTotal)}</span>
                </div>
            `;
        }
    }

    // Pending Checkout Order Data
    let pendingCheckout = null;

    // Payment method selector styling toggle
    document.querySelectorAll('input[name="payment-method"]').forEach(radio => {
        radio.addEventListener('change', (e) => {
            document.querySelectorAll('.payment-choice-card').forEach(c => c.classList.remove('active'));
            e.target.closest('.payment-choice-card')?.classList.add('active');
        });
    });

    // Step 1: Shipping Form Submit -> Move to Step 2 (Payment)
    document.getElementById('checkout-shipping-form')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const customerName = document.getElementById('chk-name')?.value.trim() || 'Customer';
        const customerPhone = document.getElementById('chk-phone')?.value.trim() || '';
        // Bangladeshi mobile: 01XXXXXXXXX (optionally +880 / 880 prefixed)
        const phoneDigits = customerPhone.replace(/[\s-]/g, '').replace(/^\+?880/, '0');
        if (!/^01[3-9]\d{8}$/.test(phoneDigits)) {
            showToast('Please enter a valid Bangladeshi mobile number (e.g. 017XXXXXXXX).', 'fa-phone');
            document.getElementById('chk-phone')?.focus();
            return;
        }
        const customerEmail = document.getElementById('chk-email')?.value.trim() || '';
        const address = document.getElementById('chk-address')?.value.trim() || '';
        const paymentMethod = document.querySelector('input[name="payment-method"]:checked')?.value || 'Cash on Delivery';

        const subtotal = state.cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
        let discount = 0;
        if (state.discountPercent > 0) {
            discount = Math.round((subtotal * state.discountPercent) / 100);
        }
        const discountedSubtotal = Math.max(0, subtotal - discount);
        const grandTotal = discountedSubtotal + currentDeliveryFee;

        // Is COD or Full Payment?
        const isCOD = paymentMethod.includes('Cash on Delivery');
        const advanceAmount = isCOD ? currentDeliveryFee : grandTotal;
        const dueOnDelivery = isCOD ? discountedSubtotal : 0;

        pendingCheckout = {
            customerName,
            customerPhone,
            customerEmail,
            address,
            deliveryZone: `${currentDeliveryZoneName} (+৳${currentDeliveryFee})`,
            deliveryFee: currentDeliveryFee,
            paymentMethod,
            subtotal: discountedSubtotal,
            grandTotal,
            advanceAmount,
            dueOnDelivery,
            isCOD,
            items: [...state.cart]
        };

        // Populate Step 2 Payment Breakdown
        const subtotalEl = document.getElementById('pay-breakdown-subtotal');
        if (subtotalEl) subtotalEl.textContent = formatMoney(discountedSubtotal);
        const zoneEl = document.getElementById('pay-breakdown-zone-name');
        if (zoneEl) zoneEl.textContent = `Delivery Charge (${currentDeliveryZoneName}):`;
        const feeEl = document.getElementById('pay-breakdown-deliv-fee');
        if (feeEl) feeEl.textContent = formatMoney(currentDeliveryFee);
        const advanceEl = document.getElementById('pay-breakdown-advance-amount');
        if (advanceEl) advanceEl.textContent = formatMoney(advanceAmount);
        const instructEl = document.getElementById('pay-instruction-amount');
        if (instructEl) instructEl.textContent = formatMoney(advanceAmount);
        const dueEl = document.getElementById('pay-breakdown-due-amount');
        if (dueEl) dueEl.textContent = formatMoney(dueOnDelivery);
        const noteEl = document.getElementById('pay-advance-note');
        if (noteEl) noteEl.textContent = isCOD ? 'Advance Delivery Charge (Required for COD)' : '100% Full Payment via bKash/Nagad';
        const policyEl = document.getElementById('pay-policy-text');
        if (policyEl) policyEl.textContent = isCOD
            ? 'As per DURO policy, please pay the delivery charge in advance to confirm your order. The remaining product price will be paid upon doorstep delivery.'
            : 'You chose full payment via bKash/Nagad. Please send the full amount below to confirm your order. Nothing will be due on delivery.';

        // Pre-fill sender number
        const senderInput = document.getElementById('pay-sender-number');
        if (senderInput && !senderInput.value) senderInput.value = customerPhone;

        // Switch Views
        document.getElementById('checkout-step-shipping').style.display = 'none';
        document.getElementById('checkout-step-payment').style.display = 'block';

        // Update Step Indicators
        document.getElementById('step-ind-shipping')?.classList.remove('active');
        document.getElementById('step-ind-shipping')?.classList.add('completed');
        document.getElementById('step-ind-shipping').querySelector('.step-num').innerHTML = '<i class="fas fa-check"></i>';
        document.getElementById('step-ind-payment')?.classList.add('active');
        document.getElementById('checkout-body-content')?.scrollIntoView({ behavior: 'smooth' });
    });

    // Back button: Step 2 -> Step 1
    document.getElementById('btn-back-to-shipping')?.addEventListener('click', () => {
        document.getElementById('checkout-step-payment').style.display = 'none';
        document.getElementById('checkout-step-shipping').style.display = 'block';

        document.getElementById('step-ind-payment')?.classList.remove('active');
        document.getElementById('step-ind-shipping')?.classList.remove('completed');
        document.getElementById('step-ind-shipping')?.classList.add('active');
        document.getElementById('step-ind-shipping').querySelector('.step-num').textContent = '2';
    });

    // Step 2: Payment Confirmation & Order Finalization (No Demo Fallback)
    document.getElementById('checkout-payment-confirm-form')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (!pendingCheckout) return;

        const senderNumber = document.getElementById('pay-sender-number')?.value.trim() || pendingCheckout.customerPhone;
        const trxId = document.getElementById('pay-trxid')?.value.trim().toUpperCase() || '';
        if (!trxId) {
            showToast('Please enter your bKash or Nagad Transaction ID (TrxID).', 'fa-triangle-exclamation');
            return;
        }

        // Generate Order ID
        const orderId = 'DURO-' + Math.floor(100000 + Math.random() * 900000);
        const orderItems = (pendingCheckout.items && pendingCheckout.items.length > 0) ? [...pendingCheckout.items] : [...state.cart];

        const orderRecord = {
            orderId: orderId,
            date: new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) + ', ' + new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
            customerName: pendingCheckout.customerName,
            customerPhone: pendingCheckout.customerPhone,
            customerEmail: pendingCheckout.customerEmail,
            deliveryFee: pendingCheckout.deliveryFee,
            deliveryZone: pendingCheckout.deliveryZone,
            address: pendingCheckout.address,
            items: orderItems,
            totalAmount: pendingCheckout.grandTotal,
            advancePaid: pendingCheckout.advanceAmount,
            dueOnDelivery: pendingCheckout.dueOnDelivery,
            paymentMethod: `${pendingCheckout.paymentMethod} (Advance Paid via Trx: ${trxId})`,
            senderNumber: senderNumber,
            trxId: trxId,
            status: "Waiting for Approval"
        };

        // Save order to the backend first (when enabled). If it fails,
        // stop here: no fake success, cart stays intact for retry.
        if (window.DURO_BACKEND && window.DURO_BACKEND.enabled) {
            try {
                await window.DURO_BACKEND.submitOrder(orderRecord);
            } catch (err) {
                const dup = err && (err.code === '23505' || /duplicate|unique/i.test(err.message || ''));
                showToast(dup
                    ? 'This TrxID has already been used for an order. Please check and try again.'
                    : 'Order could not be submitted. Please check your internet and try again.', 'fa-triangle-exclamation');
                return;
            }
        }

        // Save order
        const existingOrders = JSON.parse(localStorage.getItem('duro_orders') || '[]');
        existingOrders.unshift(orderRecord);
        localStorage.setItem('duro_orders', JSON.stringify(existingOrders));

        // Synchronize Admin Dashboard immediately
        renderAdminDashboard();
        localStorage.setItem('duro_orders', JSON.stringify(existingOrders));

        // Clear cart
        state.cart = [];
        saveCart();
        renderCart();

        // Render Step 3 Success (Waiting for Admin Approval)
        document.getElementById('checkout-step-payment').style.display = 'none';
        const successEl = document.getElementById('checkout-step-success');
        if (successEl) {
            successEl.style.display = 'block';
            successEl.innerHTML = `
                <div class="order-success-screen" style="text-align: center; padding: 1.5rem 0;">
                    <div class="success-icon-wrap" style="width: 70px; height: 70px; border-radius: 50%; background: #fef3c7; color: #b45309; display: flex; align-items: center; justify-content: center; font-size: 2rem; margin: 0 auto 1.25rem auto;">
                        <i class="fas fa-clock-rotate-left"></i>
                    </div>
                    <span class="marquee-badge" style="background: #b45309; color: #fff; margin-bottom: 0.75rem; font-weight: 800;">
                        <i class="fas fa-hourglass-half"></i> ORDER SUBMITTED • WAITING FOR ADMIN APPROVAL
                    </span>
                    <h2 style="font-family: var(--font-heading); font-size: 1.85rem; font-weight: 900; margin-bottom: 0.4rem;">Thank You, ${pendingCheckout.customerName}!</h2>
                    <p style="color: var(--text-muted); font-size: 0.88rem; margin-bottom: 1.25rem; max-width: 480px; margin-left: auto; margin-right: auto;">
                        Your order details and bKash/Nagad advance payment (TrxID: <strong>${trxId}</strong>) have been submitted. Your order is currently in <strong>Waiting</strong> status. Our admin team will verify the payment and confirm your order shortly.
                    </p>
                    <div class="order-id-badge" style="display: inline-block; background: var(--bg-surface); border: 2px dashed #b45309; padding: 0.65rem 1.5rem; border-radius: var(--radius-md); font-weight: 800; font-size: 1.1rem; color: #b45309; margin-bottom: 1.5rem;">
                        ORDER ID: ${orderId}
                    </div>

                    <div style="background: var(--bg-surface); border: 1px solid var(--border-color); border-radius: var(--radius-md); padding: 1.25rem; text-align: left; max-width: 480px; margin: 0 auto 1.5rem auto; font-size: 0.86rem; line-height: 1.6;">
                        <div style="display: flex; justify-content: space-between; margin-bottom: 0.65rem; background: #fffbeb; padding: 0.45rem 0.65rem; border-radius: 4px; border: 1px solid #fde68a;">
                            <span style="font-weight: 700; color: #92400e;">Order Status:</span>
                            <strong style="color: #b45309; font-size: 0.84rem;"><i class="fas fa-clock"></i> Waiting for Admin Approval</strong>
                        </div>
                        <div style="display: flex; justify-content: space-between; margin-bottom: 0.4rem;">
                            <span>Customer Mobile:</span>
                            <strong>${pendingCheckout.customerPhone}</strong>
                        </div>
                        <div style="display: flex; justify-content: space-between; margin-bottom: 0.4rem;">
                            <span>Delivery Address:</span>
                            <strong style="text-align: right; max-width: 240px;">${pendingCheckout.address}</strong>
                        </div>
                        <div style="display: flex; justify-content: space-between; margin-bottom: 0.4rem; border-top: 1px dashed var(--border-color); padding-top: 0.4rem;">
                            <span>Advance Paid (Delivery):</span>
                            <strong style="color: #059669;">${formatMoney(pendingCheckout.advanceAmount)} (TrxID: ${trxId})</strong>
                        </div>
                        <div style="display: flex; justify-content: space-between; margin-bottom: 0.4rem;">
                            <span>Due on Cash Delivery:</span>
                            <strong style="color: var(--primary); font-size: 0.95rem;">${formatMoney(pendingCheckout.dueOnDelivery)}</strong>
                        </div>
                        <div style="font-size: 0.78rem; color: var(--text-muted); margin-top: 0.5rem; border-top: 1px solid var(--border-color); padding-top: 0.4rem;">
                            <i class="fas fa-bell" style="color: #b45309;"></i> You will receive a phone call/SMS once the admin reviews and approves your order.
                        </div>
                    </div>

                    <button class="btn-primary" id="btn-finish-order-modal" onclick="document.getElementById('checkout-modal')?.classList.remove('active');" style="padding: 0.85rem 2.25rem; font-size: 0.95rem;">
                        Continue Shopping <i class="fas fa-arrow-right"></i>
                    </button>
                </div>
            `;

            document.getElementById('btn-finish-order-modal')?.addEventListener('click', () => {
                document.getElementById('checkout-modal')?.classList.remove('active');
                showToast(`Order ${orderId} submitted! Waiting for admin approval.`, 'fa-clock');
            });
        }
    });

    // 10. UNIFIED LUXURY AUTH MODAL & ROLE-BASED ADMIN UNLOCK
    function initAuthSystem() {
        const modal = document.getElementById('auth-modal');
        const modalContentCard = document.getElementById('auth-modal-card');
        const openBtn = document.getElementById('open-auth-btn');
        const closeBtn = document.getElementById('close-auth-btn');

        const signinView = document.getElementById('auth-signin-view');
        const signupView = document.getElementById('auth-signup-view');
        const customerView = document.getElementById('auth-customer-view');
        const adminView = document.getElementById('auth-admin-view');

        const authInitial = document.getElementById('auth-user-initial');
        const authIcon = document.getElementById('auth-btn-icon');

        // Update header icon based on session
        function updateHeaderUserIcon() {
            if (loggedAdminEmail) {
                if (authIcon) authIcon.className = "fas fa-shield-halved";
                if (authIcon) authIcon.style.color = "var(--primary)";
                if (authInitial) authInitial.style.display = "none";
                if (openBtn) openBtn.title = `Admin: ${loggedAdminEmail}`;
            } else if (currentCustomer) {
                if (authIcon) authIcon.style.display = "none";
                if (authInitial) {
                    authInitial.style.display = "inline";
                    authInitial.textContent = (currentCustomer.name || 'U').charAt(0).toUpperCase();
                }
                if (openBtn) openBtn.title = `Account: ${currentCustomer.name}`;
            } else {
                if (authIcon) {
                    authIcon.style.display = "inline";
                    authIcon.className = "far fa-user";
                    authIcon.style.color = "";
                }
                if (authInitial) authInitial.style.display = "none";
                if (openBtn) openBtn.title = "Sign In / Account";
            }
        }
        updateHeaderUserIcon();

        if (window.DURO_BACKEND && window.DURO_BACKEND.enabled) {
            window.DURO_BACKEND.currentUser().then(user => {
                if (!user) return;
                if (user.isAdmin) {
                    loggedAdminEmail = user.email;
                    localStorage.setItem('duro_active_admin', loggedAdminEmail);
                } else {
                    currentCustomer = { name: user.name, phone: user.phone, email: user.email };
                    localStorage.setItem('duro_current_customer', JSON.stringify(currentCustomer));
                }
                updateHeaderUserIcon();
            }).catch(() => {});
        }

        function showAppropriateView() {
            // Hide all views first
            signinView.style.display = 'none';
            signupView.style.display = 'none';
            customerView.style.display = 'none';
            adminView.style.display = 'none';

            // Check if admin session is active
            if (loggedAdminEmail) {
                adminView.style.display = 'block';
                modalContentCard.className = 'modal-card admin-modal-card';
                document.getElementById('active-admin-email-tag').textContent = `(${loggedAdminEmail})`;
                renderAdminDashboard();
            } else if (currentCustomer) {
                customerView.style.display = 'block';
                modalContentCard.className = 'auth-modal-card';
                renderCustomerProfile();
            } else {
                // Not logged in -> show Sign In with Sign Up at bottom
                signinView.style.display = 'block';
                modalContentCard.className = 'auth-modal-card';
            }
        }

        openBtn?.addEventListener('click', () => {
            showAppropriateView();
            modal?.classList.add('active');
        });

        closeBtn?.addEventListener('click', () => {
            modal?.classList.remove('active');
        });

        // Switch to Sign Up
        document.getElementById('btn-show-signup')?.addEventListener('click', () => {
            signinView.style.display = 'none';
            signupView.style.display = 'block';
        });

        // Switch to Sign In
        document.getElementById('btn-show-signin')?.addEventListener('click', () => {
            signupView.style.display = 'none';
            signinView.style.display = 'block';
        });

        // --- Local account store (this device only until a backend is added) ---
        // Passwords are stored as salted SHA-256 hashes, never in plain text.
        async function hashPassword(password, salt) {
            const data = new TextEncoder().encode(salt + ':' + password);
            const digest = await crypto.subtle.digest('SHA-256', data);
            return Array.from(new Uint8Array(digest)).map(b => b.toString(16).padStart(2, '0')).join('');
        }
        function loadUsers() {
            try { return JSON.parse(localStorage.getItem('duro_users') || '[]'); } catch { return []; }
        }
        function saveUsers(users) {
            localStorage.setItem('duro_users', JSON.stringify(users));
        }
        function isAdminEmail(email) {
            const currentAdmins = JSON.parse(localStorage.getItem('duro_admin_emails') || '[]');
            return currentAdmins.some(adm => adm.toLowerCase() === email);
        }
        function setAuthError(msg) {
            const el = document.getElementById('auth-error-msg');
            if (el) el.textContent = msg || '';
            if (msg) showToast(msg, 'fa-exclamation-triangle');
        }
        async function unlockAdmin(email, password) {
            // First admin sign-in on this device sets the admin password;
            // later sign-ins must match it.
            const stored = JSON.parse(localStorage.getItem('duro_admin_pass') || 'null');
            if (!stored) {
                if (password.length < 6) { setAuthError('Admin password must be at least 6 characters.'); return false; }
                const salt = Math.random().toString(36).slice(2, 10);
                localStorage.setItem('duro_admin_pass', JSON.stringify({ salt, hash: await hashPassword(password, salt) }));
                showToast('Admin password set for this device. Remember it!', 'fa-lock');
            } else if (await hashPassword(password, stored.salt) !== stored.hash) {
                setAuthError('Wrong admin password.');
                return false;
            }
            loggedAdminEmail = email;
            sessionStorage.setItem('duro_active_admin', loggedAdminEmail);
            localStorage.setItem('duro_active_admin', loggedAdminEmail);
            setAuthError('');
            updateHeaderUserIcon();
            showAppropriateView();
            showToast('Welcome, Administrator! Control center unlocked.', 'fa-shield-halved');
            return true;
        }
        function startCustomerSession(user, remember) {
            currentCustomer = { name: user.name, phone: user.phone || '', email: user.email };
            const store = remember ? localStorage : sessionStorage;
            store.setItem('duro_current_customer', JSON.stringify(currentCustomer));
            (remember ? sessionStorage : localStorage).removeItem('duro_current_customer');
            setAuthError('');
            updateHeaderUserIcon();
            showAppropriateView();
        }

        // Sign In Form Submission
        document.getElementById('auth-signin-form')?.addEventListener('submit', async (e) => {
            e.preventDefault();
            const email = (document.getElementById('signin-email')?.value || '').trim().toLowerCase();
            const password = document.getElementById('signin-password')?.value || '';
            const remember = document.getElementById('signin-remember')?.checked !== false;
            if (!email || !password) { setAuthError('Enter your email and password.'); return; }

            if (window.DURO_BACKEND && window.DURO_BACKEND.enabled) {
                try {
                    const user = await window.DURO_BACKEND.signIn({ email, password });
                    if (user.isAdmin) {
                        loggedAdminEmail = user.email;
                        sessionStorage.setItem('duro_active_admin', loggedAdminEmail);
                        localStorage.setItem('duro_active_admin', loggedAdminEmail);
                        setAuthError('');
                        updateHeaderUserIcon();
                        showAppropriateView();
                        showToast('Welcome, Administrator! Control center unlocked.', 'fa-shield-halved');
                        loadPublishedContent();
                    } else {
                        startCustomerSession(user, remember);
                        showToast(`Signed in successfully as ${user.name}!`, 'fa-user-check');
                    }
                } catch (err) {
                    setAuthError(/invalid login/i.test(err.message || '')
                        ? 'Wrong email or password. If you are new, please sign up first.'
                        : (err.message || 'Sign in failed. Please try again.'));
                }
                return;
            }

            if (isAdminEmail(email)) { await unlockAdmin(email, password); return; }

            const user = loadUsers().find(u => u.email === email);
            if (!user) { setAuthError('No account found with this email. Please sign up first.'); return; }
            if (await hashPassword(password, user.salt) !== user.passHash) {
                setAuthError('Wrong password. Please try again.');
                return;
            }
            startCustomerSession(user, remember);
            showToast(`Signed in successfully as ${user.name}!`, 'fa-user-check');
        });

        // Sign Up Form Submission
        document.getElementById('auth-signup-form')?.addEventListener('submit', async (e) => {
            e.preventDefault();
            const name = document.getElementById('signup-name')?.value.trim();
            const phone = document.getElementById('signup-phone')?.value.trim();
            const email = (document.getElementById('signup-email')?.value || '').trim().toLowerCase();
            const password = document.getElementById('signup-password')?.value || '';

            const phoneDigits = (phone || '').replace(/[\s-]/g, '').replace(/^\+?880/, '0');
            if (!/^01[3-9]\d{8}$/.test(phoneDigits)) {
                showToast('Please enter a valid Bangladeshi mobile number (e.g. 017XXXXXXXX).', 'fa-phone');
                document.getElementById('signup-phone')?.focus();
                return;
            }
            if (password.length < 6) {
                showToast('Password must be at least 6 characters.', 'fa-lock');
                document.getElementById('signup-password')?.focus();
                return;
            }
            if (window.DURO_BACKEND && window.DURO_BACKEND.enabled) {
                try {
                    const { needsEmailConfirm } = await window.DURO_BACKEND.signUp({ name, phone: phoneDigits, email, password });
                    if (needsEmailConfirm) {
                        showToast('Account created! Please check your email to confirm, then sign in.', 'fa-envelope');
                        signupView.style.display = 'none';
                        signinView.style.display = 'block';
                    } else {
                        startCustomerSession({ name, phone: phoneDigits, email }, true);
                        showToast(`Account created successfully! Welcome, ${name}.`, 'fa-circle-check');
                    }
                } catch (err) {
                    showToast(/already registered/i.test(err.message || '')
                        ? 'An account with this email already exists. Please sign in.'
                        : (err.message || 'Sign up failed. Please try again.'), 'fa-exclamation-triangle');
                }
                return;
            }

            if (isAdminEmail(email)) { await unlockAdmin(email, password); return; }

            const users = loadUsers();
            if (users.some(u => u.email === email)) {
                showToast('An account with this email already exists. Please sign in.', 'fa-exclamation-triangle');
                signinView.style.display = 'block';
                signupView.style.display = 'none';
                return;
            }
            const salt = Math.random().toString(36).slice(2, 10);
            const user = { name, phone: phoneDigits, email, salt, passHash: await hashPassword(password, salt) };
            users.push(user);
            saveUsers(users);
            startCustomerSession(user, true);
            showToast(`Account created successfully! Welcome, ${name}.`, 'fa-circle-check');
        });

        // Google sign-in (real OAuth when the backend is enabled)
        document.getElementById('btn-google-signin')?.addEventListener('click', async () => {
            if (window.DURO_BACKEND && window.DURO_BACKEND.enabled) {
                try { await window.DURO_BACKEND.signInWithGoogle(); }
                catch { showToast('Google sign-in is not available yet. Please sign in with email.', 'fa-clock'); }
            } else {
                showToast('Google sign-in is coming soon. Please sign in with email for now.', 'fa-clock');
            }
        });

        // Forgot password (real reset email when the backend is enabled)
        document.getElementById('btn-forgot-password')?.addEventListener('click', async () => {
            const email = (document.getElementById('signin-email')?.value || '').trim().toLowerCase();
            if (!(window.DURO_BACKEND && window.DURO_BACKEND.enabled)) {
                showToast('Password reset is not available yet. Call 01854-635031 for help.', 'fa-phone');
                return;
            }
            if (!email) { setAuthError('Enter your email above, then tap Forgot password.'); return; }
            try {
                await window.DURO_BACKEND.resetPassword(email);
                showToast('Password reset link sent to your email.', 'fa-paper-plane');
            } catch (err) {
                setAuthError(err.message || 'Could not send reset link. Please try again.');
            }
        });

        // Customer Logout
        document.getElementById('btn-customer-logout-main')?.addEventListener('click', async () => {
            if (window.DURO_BACKEND && window.DURO_BACKEND.enabled) { try { await window.DURO_BACKEND.signOut(); } catch {} }
            localStorage.removeItem('duro_current_customer');
            sessionStorage.removeItem('duro_current_customer');
            currentCustomer = null;
            updateHeaderUserIcon();
            showAppropriateView();
            showToast('Signed out of customer account.', 'fa-info-circle');
        });

        // Admin Logout
        document.getElementById('btn-admin-logout')?.addEventListener('click', async () => {
            if (window.DURO_BACKEND && window.DURO_BACKEND.enabled) { try { await window.DURO_BACKEND.signOut(); } catch {} }
            backendOrders = null;
            sessionStorage.removeItem('duro_active_admin');
            localStorage.removeItem('duro_active_admin');
            loggedAdminEmail = null;
            updateHeaderUserIcon();
            showAppropriateView();
            showToast('Signed out of administrator portal.', 'fa-lock');
        });

        // Live Preview Button
        document.getElementById('btn-admin-preview')?.addEventListener('click', () => {
            modal?.classList.remove('active');
            document.getElementById('shop-section')?.scrollIntoView({ behavior: 'smooth' });
            showToast('Displaying live storefront preview!', 'fa-eye');
        });

        // Render Customer Profile & Orders
        async function renderCustomerProfile() {
            if (!currentCustomer) return;
            document.getElementById('cust-profile-name').textContent = currentCustomer.name;
            document.getElementById('cust-profile-email').textContent = `${currentCustomer.email || ''} ${currentCustomer.phone ? '• ' + currentCustomer.phone : ''}`;

            let customerOrders;
            if (window.DURO_BACKEND && window.DURO_BACKEND.enabled) {
                try { customerOrders = await window.DURO_BACKEND.fetchMyOrders(); }
                catch { customerOrders = []; }
            } else {
                const allOrders = JSON.parse(localStorage.getItem('duro_orders') || '[]');
                customerOrders = allOrders.filter(o =>
                    (currentCustomer.phone && o.customerPhone === currentCustomer.phone) ||
                    (currentCustomer.email && o.customerEmail && o.customerEmail.toLowerCase() === currentCustomer.email.toLowerCase())
                );
            }

            // Only ever show this customer's own orders
            const ordersToDisplay = customerOrders;

            document.getElementById('cust-orders-count').textContent = ordersToDisplay.length;
            const listEl = document.getElementById('cust-orders-list');
            if (listEl) {
                if (ordersToDisplay.length === 0) {
                    listEl.innerHTML = `<p style="color: var(--text-muted); font-size: 0.85rem; text-align: center; padding: 1.5rem 0;">No order history found yet.</p>`;
                } else {
                    listEl.innerHTML = ordersToDisplay.map(o => `
                        <div style="background: var(--bg-surface); border: 1px solid var(--border-color); border-radius: var(--radius-md); padding: 0.85rem; margin-bottom: 0.65rem; font-size: 0.85rem;">
                            <div style="display: flex; justify-content: space-between; font-weight: 800;">
                                <span>${o.orderId}</span>
                                <span class="status-badge ${o.status === 'Delivered' ? 'delivered' : 'pending'}">${o.status || 'Waiting for Approval'}</span>
                            </div>
                            <div style="color: var(--text-muted); font-size: 0.78rem; margin: 2px 0;">${o.date}</div>
                            <div style="margin-top: 4px;">Total: <strong>${formatMoney(o.totalAmount)}</strong></div>
                        </div>
                    `).join('');
                }
            }
        }
    }

    // Publish store content to the backend (admin edits reach every
    // visitor). localStorage stays as an offline cache/fallback.
    async function persistStoreContent(key, data) {
        const cacheKey = { products: 'duro_custom_products', banners: 'duro_custom_banners', flash_sale: 'duro_flash_sale_config' }[key];
        if (cacheKey) localStorage.setItem(cacheKey, JSON.stringify(data));
        if (window.DURO_BACKEND && window.DURO_BACKEND.enabled) {
            try {
                await window.DURO_BACKEND.saveStoreContent(key, data);
                showToast('Published! Customers will see this change.', 'fa-cloud-arrow-up');
            } catch (err) {
                showToast('Saved on this device only — publishing failed. Are you signed in as admin?', 'fa-triangle-exclamation');
            }
        }
    }

    // 11. ADMIN DASHBOARD TABS & MANAGEMENT
    let backendOrders = null;
    let backendOrdersLoading = false;
    function renderAdminDashboard() {
        const backendOn = window.DURO_BACKEND && window.DURO_BACKEND.enabled;
        if (backendOn && loggedAdminEmail && backendOrders === null && !backendOrdersLoading) {
            backendOrdersLoading = true;
            window.DURO_BACKEND.fetchAllOrders()
                .then(list => { backendOrders = list; })
                .catch(() => { backendOrders = []; })
                .finally(() => { backendOrdersLoading = false; renderAdminDashboard(); });
        }
        const ordersList = (backendOn && backendOrders !== null)
            ? backendOrders
            : JSON.parse(localStorage.getItem('duro_orders') || '[]');
        const currentAdmins = JSON.parse(localStorage.getItem('duro_admin_emails') || '[]');

        // 1. Stats
        const totalSales = ordersList.reduce((sum, o) => sum + (Number(o.totalAmount) || 0), 0);
        const waitingCount = ordersList.filter(o => !o.status || (typeof o.status === 'string' && o.status.includes('Waiting')) || o.status === 'Pending').length;
        const confirmedCount = ordersList.filter(o => typeof o.status === 'string' && o.status.includes('Confirmed') && !o.status.includes('Waiting')).length;
        const deliveredCount = ordersList.filter(o => o.status === 'Delivered').length;

        document.getElementById('stat-total-orders').textContent = ordersList.length;
        document.getElementById('stat-pending-orders').textContent = waitingCount;
        document.getElementById('stat-delivered-orders').textContent = confirmedCount + deliveredCount;
        document.getElementById('stat-total-sales').textContent = formatMoney(totalSales);
        document.getElementById('admin-orders-count-badge').textContent = ordersList.length;

        // 2. Orders Table
        const ordersTableBody = document.getElementById('admin-orders-table-body');
        if (ordersTableBody) {
            if (ordersList.length === 0) {
                ordersTableBody.innerHTML = `<tr><td colspan="8" style="text-align: center; padding: 2rem; color: var(--text-muted);">No orders recorded yet.</td></tr>`;
            } else {
                ordersTableBody.innerHTML = ordersList.map((ord, idx) => {
                    const isWaiting = !ord.status || (typeof ord.status === 'string' && ord.status.includes('Waiting')) || ord.status === 'Pending';
                    const isConfirmed = typeof ord.status === 'string' && ord.status.includes('Confirmed') && !isWaiting;

                    return `
                        <tr style="${isWaiting ? 'background: rgba(254, 243, 199, 0.25);' : ''}">
                            <td><strong>${ord.orderId}</strong><br/><span style="font-size: 0.75rem; color: var(--text-muted);">${ord.date}</span></td>
                            <td><strong>${ord.customerName}</strong><br/><span style="font-size: 0.8rem; color: var(--primary);">${ord.customerPhone}</span></td>
                            <td style="max-width: 180px; font-size: 0.82rem;">${ord.address}<br/><span style="color: var(--primary); font-weight: 600;">${ord.deliveryZone || 'Inside Dhaka (+৳80)'}</span></td>
                            <td style="font-size: 0.82rem;">
                                ${Array.isArray(ord.items) && ord.items.length > 0 
                                    ? ord.items.map(i => `<div>• ${i.title || 'Product'} (Size: ${i.size || '42'}) × ${i.quantity || 1}</div>`).join('') 
                                    : '<div style="color: var(--text-muted);">Standard Order Item</div>'}
                            </td>
                            <td><strong>${formatMoney(ord.totalAmount)}</strong>${ord.deliveryFee ? `<br/><span style="font-size: 0.72rem; color: var(--text-muted);">Incl. ৳${ord.deliveryFee} Deliv.</span>` : ''}</td>
                            <td style="font-size: 0.8rem;">
                                <div>${ord.paymentMethod}</div>
                                ${ord.trxId ? `<span style="font-size: 0.72rem; background: #e0f2fe; color: #0369a1; padding: 1px 5px; border-radius: 3px; font-weight: 700;">Trx: ${ord.trxId}</span>` : ''}
                            </td>
                            <td>
                                <div style="margin-bottom: 5px;">
                                    ${isWaiting ? `
                                        <span class="status-badge waiting" style="background: #fef3c7; color: #b45309; font-weight: 800; font-size: 0.72rem; padding: 2px 7px; border-radius: 4px; display: inline-flex; align-items: center; gap: 4px;">
                                            <i class="fas fa-clock"></i> Waiting Approval
                                        </span>
                                    ` : (isConfirmed ? `
                                        <span class="status-badge confirmed" style="background: #d1fae5; color: #047857; font-weight: 800; font-size: 0.72rem; padding: 2px 7px; border-radius: 4px; display: inline-flex; align-items: center; gap: 4px;">
                                            <i class="fas fa-check"></i> Confirmed
                                        </span>
                                    ` : `
                                        <span class="status-badge" style="font-size: 0.72rem; padding: 2px 7px; border-radius: 4px;">${ord.status}</span>
                                    `)}
                                </div>
                                <select class="admin-order-status-select" data-idx="${idx}" style="padding: 4px 6px; border-radius: 4px; font-size: 0.75rem; font-weight: 700; border: 1px solid var(--border-color); width: 100%;">
                                    <option value="Waiting for Approval" ${isWaiting ? 'selected' : ''}>⏳ Waiting for Approval</option>
                                    <option value="Confirmed" ${isConfirmed ? 'selected' : ''}>✓ Confirmed (Approved)</option>
                                    <option value="Delivered" ${ord.status === 'Delivered' ? 'selected' : ''}>📦 Delivered</option>
                                    <option value="Cancelled" ${ord.status === 'Cancelled' ? 'selected' : ''}>✕ Cancelled</option>
                                </select>
                            </td>
                            <td>
                                <div style="display: flex; gap: 0.5rem; align-items: center;">
                                    ${isWaiting ? `
                                        <button class="btn-approve-order" data-idx="${idx}" style="background: #059669; color: #fff; border: none; padding: 5px 10px; border-radius: 4px; font-size: 0.75rem; font-weight: 700; cursor: pointer; display: inline-flex; align-items: center; gap: 4px; white-space: nowrap;" title="Approve & Confirm Order">
                                            <i class="fas fa-check"></i> Approve
                                        </button>
                                    ` : `
                                        <span style="font-size: 0.72rem; color: #059669; font-weight: 700; white-space: nowrap;"><i class="fas fa-circle-check"></i> Approved</span>
                                    `}
                                    <button class="btn-delete-order" data-idx="${idx}" style="color: var(--duro-red); font-size: 0.9rem; background: none; border: none; cursor: pointer; padding: 4px;" title="Delete order">
                                        <i class="fas fa-trash-can"></i>
                                    </button>
                                </div>
                            </td>
                        </tr>
                    `;
                }).join('');

                ordersTableBody.querySelectorAll('.btn-approve-order').forEach(btn => {
                    btn.addEventListener('click', async () => {
                        const index = parseInt(btn.dataset.idx, 10);
                        ordersList[index].status = "Confirmed";
                        if (backendOn && ordersList[index].id) {
                            try { await window.DURO_BACKEND.updateOrderStatus(ordersList[index].id, 'Confirmed'); }
                            catch { showToast('Could not update order on server.', 'fa-triangle-exclamation'); }
                        } else {
                            localStorage.setItem('duro_orders', JSON.stringify(ordersList));
                        }
                        renderAdminDashboard();
                        showToast(`Order ${ordersList[index].orderId} has been Approved & Confirmed!`, 'fa-circle-check');
                    });
                });

                ordersTableBody.querySelectorAll('.admin-order-status-select').forEach(sel => {
                    sel.addEventListener('change', async (e) => {
                        const index = parseInt(e.target.dataset.idx, 10);
                        ordersList[index].status = e.target.value;
                        if (backendOn && ordersList[index].id) {
                            try { await window.DURO_BACKEND.updateOrderStatus(ordersList[index].id, e.target.value); }
                            catch { showToast('Could not update order on server.', 'fa-triangle-exclamation'); }
                        } else {
                            localStorage.setItem('duro_orders', JSON.stringify(ordersList));
                        }
                        renderAdminDashboard();
                        showToast(`Order status updated to: ${e.target.value}`, 'fa-check');
                    });
                });

                ordersTableBody.querySelectorAll('.btn-delete-order').forEach(btn => {
                    btn.addEventListener('click', async () => {
                        const index = parseInt(btn.dataset.idx, 10);
                        if (confirm(`Are you sure you want to delete this order?`)) {
                            if (backendOn && ordersList[index].id) {
                                try { await window.DURO_BACKEND.deleteOrder(ordersList[index].id); }
                                catch { showToast('Could not delete order on server.', 'fa-triangle-exclamation'); return; }
                            }
                            ordersList.splice(index, 1);
                            if (!backendOn) localStorage.setItem('duro_orders', JSON.stringify(ordersList));
                            renderAdminDashboard();
                            showToast('Order removed.', 'fa-trash');
                        }
                    });
                });
            }
        }

        // 3. Products Table (With Edit & Delete)
        const productsTableBody = document.getElementById('admin-products-table-body');
        document.getElementById('admin-product-count').textContent = window.DURO_DATA.products.length;
        if (productsTableBody) {
            productsTableBody.innerHTML = window.DURO_DATA.products.map((p, idx) => `
                <tr>
                    <td><img src="${p.images[0]}" alt="${p.title}" style="width: 44px; height: 44px; border-radius: 6px; object-fit: cover;" /></td>
                    <td><strong>${p.title}</strong></td>
                    <td><span class="product-badge" style="position: static; font-size: 0.68rem;">${p.category}</span></td>
                    <td><strong>${formatMoney(p.price)}</strong></td>
                    <td style="font-size: 0.78rem;">${(p.sizes || BD_SIZES).join(', ')}</td>
                    <td>
                        <div class="admin-action-btn-group">
                            <button class="btn-action-edit" data-id="${p.id}" title="Edit product details & images">
                                <i class="fas fa-edit"></i> Edit
                            </button>
                            <button class="btn-action-delete" data-idx="${idx}" title="Delete product">
                                <i class="fas fa-trash-can"></i>
                            </button>
                        </div>
                    </td>
                </tr>
            `).join('');

            // Edit product button handler
            productsTableBody.querySelectorAll('.btn-action-edit').forEach(btn => {
                btn.addEventListener('click', () => {
                    const prodId = btn.dataset.id;
                    const prod = window.DURO_DATA.products.find(p => p.id === prodId);
                    if (!prod) return;

                    // Switch to products tab
                    document.querySelector('.admin-tab-btn[data-tab="tab-products"]')?.click();

                    document.getElementById('adm-p-edit-id').value = prod.id;
                    document.getElementById('adm-p-title').value = prod.title;
                    document.getElementById('adm-p-category').value = prod.category;
                    document.getElementById('adm-p-price').value = prod.price;
                    document.getElementById('adm-p-compare').value = prod.compare_price || Math.round(prod.price * 1.3);

                    const imgs = prod.images || [];
                    for (let i = 1; i <= 4; i++) {
                        const input = document.getElementById(`adm-p-img${i}`);
                        const preview = document.getElementById(`preview-img${i}`);
                        const val = imgs[i - 1] || '';
                        if (input) input.value = val;
                        if (preview) {
                            preview.innerHTML = val ? `<img src="${val}" style="width: 100%; height: 100%; object-fit: cover;" />` : `<i class="far fa-image" style="color: #cbd5e1; font-size: 0.9rem;"></i>`;
                        }
                    }

                    document.getElementById('admin-product-form-title').innerHTML = `<i class="fas fa-edit" style="color: var(--primary);"></i> Edit Shoe: ${prod.title}`;
                    const cancelBtn = document.getElementById('btn-cancel-product-edit');
                    if (cancelBtn) cancelBtn.style.display = 'inline-flex';
                    const saveText = document.getElementById('btn-save-product-text');
                    if (saveText) saveText.textContent = 'Update Product';
                    document.getElementById('admin-add-product-form')?.scrollIntoView({ behavior: 'smooth' });
                    showToast(`Loaded '${prod.title}' for editing`, 'fa-pen');
                });
            });

            // Delete product button handler
            productsTableBody.querySelectorAll('.btn-action-delete').forEach(btn => {
                btn.addEventListener('click', () => {
                    const index = parseInt(btn.dataset.idx, 10);
                    const prod = window.DURO_DATA.products[index];
                    if (confirm(`Delete '${prod.title}' from store catalog?`)) {
                        window.DURO_DATA.products.splice(index, 1);
                        persistStoreContent('products', window.DURO_DATA.products);
                        renderProducts();
                        renderAdminDashboard();
                        showToast(`'${prod.title}' deleted from catalog.`, 'fa-trash');
                    }
                });
            });
        }

        // 3.5. Flash Sale Settings Tab Initialization
        const fsSelect = document.getElementById('adm-fs-product-select');
        if (fsSelect && fsSelect.options.length === 0) {
            fsSelect.innerHTML = window.DURO_DATA.products.map(p => `
                <option value="${p.id}">${p.title} (${formatMoney(p.price)})</option>
            `).join('');
        }

        // 4. Banners List
        const bannersListEl = document.getElementById('admin-active-banners-list');
        if (bannersListEl) {
            bannersListEl.innerHTML = window.DURO_DATA.banners.map((b, idx) => `
                <div style="display: flex; gap: 1rem; align-items: center; background: var(--bg-surface); border: 1px solid var(--border-color); border-radius: var(--radius-md); padding: 0.85rem; margin-bottom: 0.65rem;">
                    <img src="${b.image}" alt="${b.title}" style="width: 80px; height: 50px; border-radius: 4px; object-fit: cover;" />
                    <div style="flex: 1;">
                        <strong>${b.title}</strong>
                        <div style="font-size: 0.8rem; color: var(--text-muted);">${b.subtitle}</div>
                    </div>
                    ${window.DURO_DATA.banners.length > 1 ? `
                        <button class="btn-delete-banner" data-idx="${idx}" style="color: var(--duro-red); font-size: 0.9rem;">
                            <i class="fas fa-trash-can"></i>
                        </button>
                    ` : ''}
                </div>
            `).join('');

            bannersListEl.querySelectorAll('.btn-delete-banner').forEach(btn => {
                btn.addEventListener('click', () => {
                    const index = parseInt(btn.dataset.idx, 10);
                    window.DURO_DATA.banners.splice(index, 1);
                    persistStoreContent('banners', window.DURO_DATA.banners);
                    initHeroSlider();
                    renderAdminDashboard();
                    showToast('Banner deleted.', 'fa-trash');
                });
            });
        }

        // 5. Admin Emails Table
        const emailsTableBody = document.getElementById('admin-emails-table-body');
        if (emailsTableBody) {
            emailsTableBody.innerHTML = currentAdmins.map((em, idx) => `
                <tr>
                    <td><i class="fas fa-envelope" style="color: var(--primary); margin-right: 6px;"></i> <strong>${em}</strong></td>
                    <td><span class="status-badge delivered">${idx === 0 ? 'Super Admin' : 'Manager'}</span></td>
                    <td>
                        ${idx > 0 ? `
                            <button class="btn-delete-admin-email" data-idx="${idx}" style="color: var(--duro-red); font-size: 0.85rem;">
                                Revoke Access
                            </button>
                        ` : '<span style="font-size: 0.75rem; color: var(--text-muted);">Primary Account</span>'}
                    </td>
                </tr>
            `).join('');

            emailsTableBody.querySelectorAll('.btn-delete-admin-email').forEach(btn => {
                btn.addEventListener('click', () => {
                    const index = parseInt(btn.dataset.idx, 10);
                    const removed = currentAdmins.splice(index, 1);
                    localStorage.setItem('duro_admin_emails', JSON.stringify(currentAdmins));
                    renderAdminDashboard();
                    showToast(`Revoked admin access for '${removed}'.`, 'fa-user-minus');
                });
            });
        }

        // 6. Admin Reviews Table (Authentic Customer Feedback)
        const adminReviewsList = getUserReviews();
        const reviewsCountBadge = document.getElementById('admin-reviews-count-badge');
        if (reviewsCountBadge) reviewsCountBadge.textContent = adminReviewsList.length;

        const reviewsTableBody = document.getElementById('admin-reviews-table-body');
        if (reviewsTableBody) {
            if (adminReviewsList.length === 0) {
                reviewsTableBody.innerHTML = `<tr><td colspan="6" style="text-align: center; padding: 2rem; color: var(--text-muted);">No customer reviews submitted yet.</td></tr>`;
            } else {
                reviewsTableBody.innerHTML = adminReviewsList.map((rev, idx) => `
                    <tr>
                        <td style="font-size: 0.78rem; color: var(--text-muted);">${rev.date || 'Recent'}</td>
                        <td><strong>${rev.userName}</strong><br/><span style="font-size: 0.75rem; color: var(--text-muted);">${rev.userCity || 'Bangladesh'}</span></td>
                        <td style="font-size: 0.82rem; font-weight: 600; color: var(--primary);">${rev.productTitle || rev.productId}</td>
                        <td><span class="stars" style="color: #f59e0b; font-size: 0.8rem;">${renderStarRating(rev.rating)}</span> <span style="font-size: 0.75rem; font-weight: 700;">(${rev.rating}.0)</span></td>
                        <td style="max-width: 260px; font-size: 0.82rem; line-height: 1.3;">"${rev.comment}"</td>
                        <td>
                            <button class="btn-delete-review" data-id="${rev.id}" style="color: var(--duro-red); font-size: 0.9rem;" title="Delete review">
                                <i class="fas fa-trash-can"></i>
                            </button>
                        </td>
                    </tr>
                `).join('');

                reviewsTableBody.querySelectorAll('.btn-delete-review').forEach(btn => {
                    btn.addEventListener('click', () => {
                        const revId = btn.dataset.id;
                        if (confirm('Are you sure you want to delete this customer review?')) {
                            deleteUserReview(revId);
                            renderAdminDashboard();
                            renderCommunityReviews();
                            renderProducts();
                            showToast('Customer review deleted.', 'fa-trash');
                        }
                    });
                });
            }
        }
    }

    // Admin Tabs Switcher
    document.querySelectorAll('.admin-tab-btn').forEach(tBtn => {
        tBtn.addEventListener('click', () => {
            document.querySelectorAll('.admin-tab-btn').forEach(o => o.classList.remove('active'));
            document.querySelectorAll('.admin-tab-panel').forEach(p => p.classList.remove('active'));
            tBtn.classList.add('active');
            const targetId = tBtn.dataset.tab;
            document.getElementById(targetId)?.classList.add('active');
        });
    });

    // Reset Product Admin Form
    function resetProductAdminForm() {
        const editIdInput = document.getElementById('adm-p-edit-id');
        if (editIdInput) editIdInput.value = '';
        document.getElementById('admin-add-product-form')?.reset();
        for (let i = 1; i <= 4; i++) {
            const preview = document.getElementById(`preview-img${i}`);
            if (preview) preview.innerHTML = `<i class="far fa-image" style="color: #cbd5e1; font-size: 0.9rem;"></i>`;
        }
        const titleEl = document.getElementById('admin-product-form-title');
        if (titleEl) titleEl.innerHTML = `<i class="fas fa-plus-circle" style="color: var(--primary);"></i> Add New Shoe / Product`;
        const cancelBtn = document.getElementById('btn-cancel-product-edit');
        if (cancelBtn) cancelBtn.style.display = 'none';
        const saveText = document.getElementById('btn-save-product-text');
        if (saveText) saveText.textContent = 'Save Product';
    }

    document.getElementById('btn-cancel-product-edit')?.addEventListener('click', resetProductAdminForm);

    // File Attachment handlers for Product 4-image slots
    document.querySelectorAll('.admin-file-attach').forEach(input => {
        input.addEventListener('change', (e) => {
            const file = e.target.files[0];
            if (!file) return;
            const targetId = input.dataset.target;
            const reader = new FileReader();
            reader.onload = (re) => {
                const img = new Image();
                img.onload = () => {
                    const maxSide = 1000;
                    const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
                    const canvas = document.createElement('canvas');
                    canvas.width = Math.round(img.width * scale);
                    canvas.height = Math.round(img.height * scale);
                    canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
                    setImageSlot(canvas.toDataURL('image/jpeg', 0.82));
                };
                img.onerror = () => setImageSlot(re.target.result);
                img.src = re.target.result;
                function setImageSlot(dataUrl) {
                const targetInput = document.getElementById(targetId);
                if (targetInput) targetInput.value = dataUrl;
                const slotNum = targetId.replace('adm-p-img', '');
                const previewEl = document.getElementById(`preview-img${slotNum}`);
                if (previewEl) {
                    previewEl.innerHTML = `<img src="${dataUrl}" style="width: 100%; height: 100%; object-fit: cover;" />`;
                }
                }
            };
            reader.readAsDataURL(file);
        });
    });

    for (let i = 1; i <= 4; i++) {
        const input = document.getElementById(`adm-p-img${i}`);
        input?.addEventListener('input', () => {
            const val = input.value.trim();
            const previewEl = document.getElementById(`preview-img${i}`);
            if (previewEl) {
                previewEl.innerHTML = val ? `<img src="${val}" style="width: 100%; height: 100%; object-fit: cover;" />` : `<i class="far fa-image" style="color: #cbd5e1; font-size: 0.9rem;"></i>`;
            }
        });
    }

    // Save or Edit Product Form
    document.getElementById('admin-add-product-form')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const editId = document.getElementById('adm-p-edit-id')?.value;
        const title = document.getElementById('adm-p-title')?.value.trim();
        const category = document.getElementById('adm-p-category')?.value;
        const price = parseFloat(document.getElementById('adm-p-price')?.value) || 1500;
        const comparePrice = parseFloat(document.getElementById('adm-p-compare')?.value) || Math.round(price * 1.3);

        const img1 = document.getElementById('adm-p-img1')?.value.trim();
        const img2 = document.getElementById('adm-p-img2')?.value.trim();
        const img3 = document.getElementById('adm-p-img3')?.value.trim();
        const img4 = document.getElementById('adm-p-img4')?.value.trim();
        const images = [img1, img2, img3, img4].filter(Boolean);
        if (images.length === 0) images.push('assets/images/products/duro_p01_img1.png');

        if (editId) {
            // Edit existing product
            const existing = window.DURO_DATA.products.find(p => p.id === editId);
            if (existing) {
                existing.title = title;
                existing.category = category;
                existing.type = category === 'boots' ? 'Chelsea Boot' : (category === 'loafers' ? 'Loafer' : 'Sneakers');
                existing.price = price;
                existing.compare_price = comparePrice;
                existing.images = images;
                showToast(`'${title}' updated successfully!`, 'fa-check');
            }
        } else {
            // Add new product
            const newId = 'duro_p_' + Date.now();
            const newProduct = {
                id: newId,
                title: title,
                category: category,
                type: category === 'boots' ? 'Chelsea Boot' : (category === 'loafers' ? 'Loafer' : 'Sneakers'),
                price: price,
                compare_price: comparePrice,
                images: images,
                rating: 5.0,
                reviews: 1,
                badge: 'NEW DROP',
                sizes: BD_SIZES,
                available_sizes: BD_SIZES,
                description: "Masterfully engineered with handcrafted precision and ultimate ergonomic support."
            };
            window.DURO_DATA.products.unshift(newProduct);
            showToast(`'${title}' added to store catalog!`, 'fa-check');
        }

        persistStoreContent('products', window.DURO_DATA.products);
        resetProductAdminForm();
        renderProducts();
        renderAdminDashboard();
    });

    // Flash Sale Campaign Settings Form
    document.getElementById('admin-flash-sale-form')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const fsTitle = document.getElementById('adm-fs-title')?.value.trim();
        const fsSubtitle = document.getElementById('adm-fs-subtitle')?.value.trim();
        const fsHours = parseInt(document.getElementById('adm-fs-hours')?.value, 10) || 24;
        const fsBadge = document.getElementById('adm-fs-badge')?.value.trim() || 'LIMITED TIME FLASH SALE';
        const fsProdId = document.getElementById('adm-fs-product-select')?.value;

        // update promo section live
        const promoHeadline = document.querySelector('#promo-section .promo-title');
        if (promoHeadline && fsTitle) promoHeadline.textContent = fsTitle;
        const promoSub = document.querySelector('#promo-section .promo-desc');
        if (promoSub && fsSubtitle) promoSub.textContent = fsSubtitle;
        const promoBadge = document.querySelector('#promo-section .section-subtitle');
        if (promoBadge && fsBadge) promoBadge.textContent = fsBadge;

        const flashConfig = { title: fsTitle, subtitle: fsSubtitle, hours: fsHours, badge: fsBadge, productId: fsProdId };
        persistStoreContent('flash_sale', flashConfig);
        showToast('Flash Sale Campaign updated successfully!', 'fa-bolt');
    });

    // Add Banner Form
    document.getElementById('admin-add-banner-form')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const title = document.getElementById('adm-b-title')?.value.trim();
        const subtitle = document.getElementById('adm-b-subtitle')?.value.trim();
        const badge = document.getElementById('adm-b-badge')?.value.trim() || 'SPECIAL EVENT';
        const image = document.getElementById('adm-b-image')?.value.trim();

        const newBanner = {
            id: 'banner_' + Date.now(),
            badge: badge,
            title: title,
            subtitle: subtitle,
            image: image,
            ctaPrimary: "Shop Collection",
            ctaSecondary: "Explore",
            filter: "all"
        };

        window.DURO_DATA.banners.push(newBanner);
        persistStoreContent('banners', window.DURO_DATA.banners);

        initHeroSlider();
        renderAdminDashboard();
        e.target.reset();
        showToast(`New banner '${title}' added!`, 'fa-bullhorn');
    });

    // Add Admin Email Form
    document.getElementById('admin-add-email-form')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const emailInput = document.getElementById('new-admin-email-input');
        const newEmail = emailInput ? emailInput.value.trim().toLowerCase() : '';
        if (newEmail) {
            const current = JSON.parse(localStorage.getItem('duro_admin_emails') || '[]');
            if (!current.includes(newEmail)) {
                current.push(newEmail);
                localStorage.setItem('duro_admin_emails', JSON.stringify(current));
                renderAdminDashboard();
                emailInput.value = '';
                showToast(`Granted admin access to '${newEmail}'!`, 'fa-user-plus');
            } else {
                showToast(`This email already has administrator access.`, 'fa-info-circle');
            }
        }
    });

    // 12. Mobile Drawer Navigation Helper
    window.closeMobileNav = function() {
        document.getElementById('mobile-nav-drawer')?.classList.remove('active');
        document.getElementById('mobile-nav-backdrop')?.classList.remove('active');
    };

    document.getElementById('mobile-menu-btn')?.addEventListener('click', () => {
        document.getElementById('mobile-nav-drawer')?.classList.add('active');
        document.getElementById('mobile-nav-backdrop')?.classList.add('active');
    });

    document.getElementById('close-mobile-nav-btn')?.addEventListener('click', window.closeMobileNav);
    document.getElementById('mobile-nav-backdrop')?.addEventListener('click', window.closeMobileNav);

    // 13. Flash Sale Countdown Timer & Custom Config
    function initCountdown() {
        const savedConfig = JSON.parse(localStorage.getItem('duro_flash_sale_config') || 'null');
        let remainingSeconds = 14 * 3600 + 45 * 60 + 20;

        if (savedConfig) {
            const promoHeadline = document.querySelector('#promo-section .promo-title');
            if (promoHeadline && savedConfig.title) promoHeadline.textContent = savedConfig.title;
            const promoSub = document.querySelector('#promo-section .promo-desc');
            if (promoSub && savedConfig.subtitle) promoSub.textContent = savedConfig.subtitle;
            const promoBadge = document.querySelector('#promo-section .section-subtitle');
            if (promoBadge && savedConfig.badge) promoBadge.textContent = savedConfig.badge;
            if (savedConfig.hours) remainingSeconds = savedConfig.hours * 3600;

            // Pre-fill admin flash sale form
            const fTitle = document.getElementById('adm-fs-title');
            if (fTitle) fTitle.value = savedConfig.title || '';
            const fSub = document.getElementById('adm-fs-subtitle');
            if (fSub) fSub.value = savedConfig.subtitle || '';
            const fHrs = document.getElementById('adm-fs-hours');
            if (fHrs) fHrs.value = savedConfig.hours || 24;
            const fBadge = document.getElementById('adm-fs-badge');
            if (fBadge) fBadge.value = savedConfig.badge || '';
        }

        const hEl = document.getElementById('cd-hours');
        const mEl = document.getElementById('cd-mins');
        const sEl = document.getElementById('cd-secs');

        setInterval(() => {
            if (remainingSeconds <= 0) remainingSeconds = 24 * 3600;
            const hours = Math.floor(remainingSeconds / 3600);
            const mins = Math.floor((remainingSeconds % 3600) / 60);
            const secs = remainingSeconds % 60;

            if (hEl) hEl.textContent = String(hours).padStart(2, '0');
            if (mEl) mEl.textContent = String(mins).padStart(2, '0');
            if (sEl) sEl.textContent = String(secs).padStart(2, '0');

            remainingSeconds--;
        }, 1000);
    }

    // 14. Newsletter Subscription
    document.getElementById('newsletter-form')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const input = document.getElementById('newsletter-email');
        if (input && input.value) {
            showToast('Welcome to DURO Privé Club! Promo code DURO10 unlocked.', 'fa-envelope-open');
            input.value = '';
        }
    });

    // ==========================================================================
    // 15. DYNAMIC CUSTOMER REVIEWS & SUBMISSION MODAL
    // ==========================================================================
    function renderCommunityReviews() {
        const allReviews = getUserReviews();
        const summaryEl = document.getElementById('community-reviews-summary');
        const gridEl = document.getElementById('community-reviews-grid');
        if (!gridEl) return;

        if (allReviews.length === 0) {
            if (summaryEl) {
                summaryEl.innerHTML = `
                    <span style="color: var(--text-muted); font-size: 0.88rem;">No customer reviews submitted yet. Be the first to share your experience!</span>
                `;
            }
            gridEl.innerHTML = `
                <div style="grid-column: 1 / -1; text-align: center; padding: 2.5rem 1rem; background: var(--bg-surface); border: 1.5px dashed var(--border-color); border-radius: var(--radius-lg); max-width: 520px; margin: 0 auto;">
                    <i class="far fa-comment-dots" style="font-size: 2.5rem; color: var(--text-muted); margin-bottom: 0.75rem; display: block;"></i>
                    <h4 style="font-size: 1.1rem; font-weight: 800; margin-bottom: 0.35rem;">No Reviews Yet</h4>
                    <p style="color: var(--text-muted); font-size: 0.85rem; margin-bottom: 1.25rem;">Reviews will only appear when customers submit their authentic feedback.</p>
                    <button type="button" class="btn-primary" onclick="window.openReviewModal()" style="padding: 0.55rem 1.35rem; font-size: 0.82rem; border-radius: 6px;">
                        <i class="fas fa-pen-to-square"></i> Submit a Review Now
                    </button>
                </div>
            `;
        } else {
            const { avg, count } = calculateRating(allReviews);
            if (summaryEl) {
                summaryEl.innerHTML = `
                    <span class="stars" style="color: #f59e0b;">${renderStarRating(avg)}</span>
                    <strong style="font-size: 1.1rem; margin-left: 4px;">${avg.toFixed(1)} / 5.0</strong>
                    <span style="color: var(--text-muted);">(${count} Verified ${count === 1 ? 'Review' : 'Reviews'})</span>
                `;
            }
            gridEl.innerHTML = allReviews.map(r => {
                const initials = (r.userName || 'Customer').split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
                return `
                    <div class="review-card">
                        <div class="review-header">
                            <div class="reviewer-meta">
                                <div class="reviewer-avatar">${initials}</div>
                                <div>
                                    <h5 class="reviewer-name">${r.userName}</h5>
                                    <span class="verified-badge"><i class="fas fa-circle-check"></i> Verified Customer (${r.userCity || 'Bangladesh'})</span>
                                </div>
                            </div>
                            <div class="stars" style="color: #f59e0b;">${renderStarRating(r.rating)}</div>
                        </div>
                        <p class="review-quote">"${r.comment}"</p>
                        <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 0.75rem; border-top: 1px solid var(--border-color); padding-top: 0.5rem;">
                            <span class="review-product-tag"><i class="fas fa-tag"></i> ${r.productTitle}</span>
                            <span style="font-size: 0.72rem; color: var(--text-muted);">${r.date || ''}</span>
                        </div>
                    </div>
                `;
            }).join('');
        }
    }

    // Review Modal Open / Close / Rating Logic
    const reviewModal = document.getElementById('review-modal');
    const openReviewBtn = document.getElementById('btn-open-review-modal');
    const closeReviewBtn = document.getElementById('close-review-modal-btn');
    const reviewProductSelect = document.getElementById('review-product-select');
    const starPicker = document.getElementById('review-star-rating-picker');
    const ratingValueInput = document.getElementById('review-rating-value');
    const ratingLabel = document.getElementById('review-rating-label');
    const reviewForm = document.getElementById('submit-review-form');

    function openReviewModal(targetProdId = null) {
        if (!reviewModal) return;
        if (reviewProductSelect) {
            reviewProductSelect.innerHTML = window.DURO_DATA.products.map(p => `
                <option value="${p.id}" ${p.id === targetProdId ? 'selected' : ''}>${p.title} (${formatMoney(p.price)})</option>
            `).join('');
        }
        if (ratingValueInput) ratingValueInput.value = '5';
        if (ratingLabel) ratingLabel.textContent = '5.0 (Excellent)';
        if (starPicker) {
            starPicker.querySelectorAll('.star-pick').forEach(s => {
                s.className = 'fas fa-star star-pick';
            });
        }
        reviewModal.classList.add('active');
    }
    window.openReviewModal = openReviewModal;

    openReviewBtn?.addEventListener('click', () => openReviewModal());
    closeReviewBtn?.addEventListener('click', () => reviewModal?.classList.remove('active'));

    if (starPicker) {
        starPicker.querySelectorAll('.star-pick').forEach(star => {
            star.addEventListener('click', () => {
                const val = parseInt(star.dataset.val, 10);
                if (ratingValueInput) ratingValueInput.value = val;
                const labels = { 1: '1.0 (Poor)', 2: '2.0 (Fair)', 3: '3.0 (Average)', 4: '4.0 (Good)', 5: '5.0 (Excellent)' };
                if (ratingLabel) ratingLabel.textContent = labels[val] || `${val}.0`;
                starPicker.querySelectorAll('.star-pick').forEach(s => {
                    const sVal = parseInt(s.dataset.val, 10);
                    if (sVal <= val) {
                        s.className = 'fas fa-star star-pick';
                    } else {
                        s.className = 'far fa-star star-pick';
                    }
                });
            });
        });
    }

    // Submit Review Form
    reviewForm?.addEventListener('submit', (e) => {
        e.preventDefault();
        const prodId = reviewProductSelect ? reviewProductSelect.value : '';
        const prod = window.DURO_DATA.products.find(p => p.id === prodId) || { title: 'DURO Shoe' };
        const rating = parseInt(ratingValueInput ? ratingValueInput.value : '5', 10);
        const userName = document.getElementById('review-user-name')?.value.trim() || 'Anonymous Customer';
        const userCity = document.getElementById('review-user-city')?.value.trim() || 'Bangladesh';
        const comment = document.getElementById('review-comment')?.value.trim() || '';

        if (!comment) {
            showToast('Please provide your review feedback.', 'fa-triangle-exclamation');
            return;
        }

        const newRev = {
            id: 'REV-' + Date.now(),
            productId: prodId,
            productTitle: prod.title,
            userName,
            userCity,
            rating,
            comment,
            date: new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
        };

        saveUserReview(newRev);
        reviewModal?.classList.remove('active');
        reviewForm.reset();

        // Refresh dynamic components
        renderCommunityReviews();
        renderProducts();
        renderAdminDashboard();

        // If Quick View modal is currently open with this shoe, re-render it
        if (state.currentQuickViewProduct && state.currentQuickViewProduct.id === prodId) {
            renderQuickView(state.currentQuickViewProduct);
        }

        showToast('Thank you! Your review has been submitted and published.', 'fa-star');
    });

    // Load published store content from the backend (products, banners,
    // flash sale) so admin edits reach every visitor.
    async function loadPublishedContent() {
        if (!(window.DURO_BACKEND && window.DURO_BACKEND.enabled)) return;
        try {
            const content = await window.DURO_BACKEND.fetchStoreContent();
            let changed = false;
            if (Array.isArray(content.products) && content.products.length > 0) {
                window.DURO_DATA.products = content.products;
                window.DURO_DATA.categories.forEach(c => {
                    c.count = content.products.filter(p => p.category === c.id).length;
                });
                changed = true;
            }
            if (Array.isArray(content.banners) && content.banners.length > 0) {
                window.DURO_DATA.banners = content.banners;
                changed = true;
            }
            if (content.flash_sale) {
                const fs = content.flash_sale;
                const promoHeadline = document.querySelector('#promo-section .promo-title');
                if (promoHeadline && fs.title) promoHeadline.textContent = fs.title;
                const promoSub = document.querySelector('#promo-section .promo-desc');
                if (promoSub && fs.subtitle) promoSub.textContent = fs.subtitle;
                const promoBadge = document.querySelector('#promo-section .section-subtitle');
                if (promoBadge && fs.badge) promoBadge.textContent = fs.badge;
                localStorage.setItem('duro_flash_sale_config', JSON.stringify(fs));
            }
            if (changed) {
                initHeroSlider();
                initCategories();
                renderProducts();
            }
            // First admin visit with an empty store: publish the current
            // catalog/banners so future edits have a backend home.
            if (loggedAdminEmail && !content.products) {
                await window.DURO_BACKEND.saveStoreContent('products', window.DURO_DATA.products);
                await window.DURO_BACKEND.saveStoreContent('banners', window.DURO_DATA.banners);
                showToast('Catalog published to backend. Admin edits now reach customers.', 'fa-cloud-arrow-up');
            }
        } catch (err) {
            // Table not created yet or offline: built-in catalog still works.
        }
    }

    // Run Initializations
    initHeroSlider();
    initCategories();
    initFilters();
    renderProducts();
    renderCommunityReviews();
    renderCart();
    renderWishlist();
    initAuthSystem();
    initCountdown();
    loadPublishedContent();
});
