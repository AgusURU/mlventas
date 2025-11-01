// Configuración
const PRODUCTS_URL = 'products.json';
const UPDATE_INTERVAL = 5 * 60 * 1000; // 5 minutos en milisegundos

// Cache para almacenar los productos
const productsCache = {
    data: null,
    timestamp: null,
    duration: UPDATE_INTERVAL // 5 minutos en milisegundos
};

async function fetchProducts() {
    // Verificar si hay datos en caché y si son válidos
    const now = Date.now();
    if (productsCache.data && productsCache.timestamp && 
        (now - productsCache.timestamp < productsCache.duration)) {
        return productsCache.data;
    }

    try {
        const response = await fetch(PRODUCTS_URL);
        if (!response.ok) {
            throw new Error('Error al cargar los productos');
        }
        
        const jsonData = await response.json();
        const data = {
            results: jsonData.products.map(product => ({
                ...product,
                price: Number(product.price),
                currency_id: product.currency
            }))
        };
        
        // Guardar en caché
        productsCache.data = data;
        productsCache.timestamp = now;
        
        return data;
    } catch (error) {
        console.error('Error:', error);
        throw error;
    }
}

function formatPrice(price, currency_id) {
    const currencyMap = {
        'UYU': 'es-UY',
        'USD': 'en-US',
        'EUR': 'es-ES'
    };
    
    return new Intl.NumberFormat(currencyMap[currency_id] || 'es-UY', {
        style: 'currency',
        currency: currency_id || 'UYU'
    }).format(price);
}

function createProductCard(product) {
    return `
        <div class="col-12 col-md-6 col-lg-4">
            <div class="card h-100">
                <img src="${product.thumbnail}" 
                     class="card-img-top" 
                     alt="${product.title}">
                <div class="card-body">
                    <h5 class="card-title">${product.title}</h5>
                    <p class="card-text price">${formatPrice(product.price, product.currency_id)}</p>
                    <p class="card-text">
                        <small class="text-muted">
                            Condición: ${product.condition === 'new' ? 'Nuevo' : 'Usado'}
                        </small>
                    </p>
                    <a href="${product.permalink}" 
                       class="btn btn-mercadolibre" 
                       target="_blank">
                       Ver en MercadoLibre
                    </a>
                </div>
            </div>
        </div>
    `;
}

async function displayProducts() {
    const container = document.querySelector('#productos');
    container.innerHTML = '<div class="col-12 text-center"><div class="spinner-border" role="status"><span class="visually-hidden">Cargando...</span></div></div>';

    try {
        const data = await fetchProducts();
        if (data.results.length === 0) {
            container.innerHTML = '<div class="col-12"><div class="alert alert-info">No se encontraron productos.</div></div>';
            return;
        }

        container.innerHTML = data.results
            .map(product => createProductCard(product))
            .join('');
    } catch (error) {
        container.innerHTML = `
            <div class="col-12">
                <div class="alert alert-danger">
                    Error al cargar los productos. Por favor, intente nuevamente más tarde.
                </div>
            </div>
        `;
    }
}

// Cargar productos cuando la página esté lista
document.addEventListener('DOMContentLoaded', displayProducts);