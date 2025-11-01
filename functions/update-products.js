const axios = require('axios');
const cheerio = require('cheerio');
const fs = require('fs').promises;

// Cargar configuración
let config;
try {
    config = require('./config.json');
} catch (error) {
    console.error('Error cargando configuración:', error);
    process.exit(1);
}

async function getProducts() {
    try {
        console.log('Obteniendo productos...');
        const response = await axios.get(config.vendorUrl, {
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/91.0.4472.124',
                'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
                'Accept-Language': 'es-ES,es;q=0.8,en-US;q=0.5,en;q=0.3',
            },
            timeout: 10000 // 10 segundos de timeout para Netlify Functions
        });

        const $ = cheerio.load(response.data);
        const products = [];

        $(config.selectors.product).each((i, element) => {
            try {
                const title = $(element).find(config.selectors.title).text().trim();
                const priceText = $(element).find(config.selectors.price).first().text().trim();
                const price = parseFloat(priceText.replace(/\./g, '').replace(',', '.'));
                const link = $(element).find(config.selectors.link).first().attr('href');
                
                if (!title || !price || !link) {
                    return; // Saltar este producto si falta información
                }

                const img = $(element).find(config.selectors.image).first();
                const imgUrl = img.attr('data-src') || img.attr('src');

                products.push({
                    id: link.split('-').pop().replace('_JM', ''),
                    title,
                    price,
                    currency: config.currency,
                    thumbnail: imgUrl,
                    permalink: link,
                    condition: config.defaultCondition
                });
            } catch (error) {
                console.error(`Error en producto: ${error.message}`);
            }
        });

        const jsonData = {
            lastUpdate: new Date().toISOString(),
            products
        };

        await fs.writeFile('products.json', JSON.stringify(jsonData, null, 2), 'utf-8');
        console.log(`Se encontraron ${products.length} productos`);
        return { success: true, count: products.length };
        
    } catch (error) {
        console.error('Error:', error.message);
        return { success: false, error: error.message };
    }
}

// Exportar la función para uso en Netlify Functions
exports.handler = async function(event, context) {
    try {
        const result = await getProducts();
        return {
            statusCode: result.success ? 200 : 500,
            body: JSON.stringify(result)
        };
    } catch (error) {
        return {
            statusCode: 500,
            body: JSON.stringify({ success: false, error: error.message })
        };
    }
};

// Si se ejecuta directamente (no como función)
if (require.main === module) {
    getProducts().then(result => {
        if (!result.success) {
            process.exit(1);
        }
    });
}