const axios = require('axios');
const cheerio = require('cheerio');
const fs = require('fs').promises;

// Configuración: Reemplaza esta URL con la página de productos del vendedor
const URL = "https://listado.mercadolibre.com.uy/tienda/kaplan/listado/inmuebles/#client=HOME&component_id=menu_corridors&component=menu_corridors&label=Inmuebles&tracking_id=b460695d-3811-485e-a4aa-587207b638c1&global_position=1";

async function getProducts() {
    try {
        // Configurar headers para simular un navegador
        const headers = {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
            'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
            'Accept-Language': 'es-ES,es;q=0.8,en-US;q=0.5,en;q=0.3',
        };

        // Hacer la petición HTTP
        console.log('Obteniendo productos...');
        const response = await axios.get(URL, { headers });
        const $ = cheerio.load(response.data);

        // Array para almacenar los productos
        const products = [];

        // Selector para los productos - MercadoLibre usa esta clase para sus productos
        const PRODUCT_SELECTOR = '.ui-search-layout__item';
        const TITLE_SELECTOR = 'h2';
        const PRICE_SELECTOR = '.andes-money-amount__fraction';
        const LINK_SELECTOR = 'a';
        const IMAGE_SELECTOR = 'img';

        // Encontrar y procesar cada producto
        $(PRODUCT_SELECTOR).each((i, element) => {
            try {
                // Extraer los datos del producto
                const title = $(element).find(TITLE_SELECTOR).text().trim();
                const priceText = $(element).find(PRICE_SELECTOR).first().text().trim();
                const price = parseFloat(priceText.replace(/\./g, '').replace(',', '.'));
                const link = $(element).find(LINK_SELECTOR).first().attr('href');
                
                // Verificar si tenemos los datos mínimos necesarios
                if (!title || !price || !link) {
                    throw new Error('Datos incompletos para el producto');
                }

                const img = $(element).find(IMAGE_SELECTOR).first();
                const imgUrl = img.attr('data-src') || img.attr('src');

                // Crear objeto del producto
                const product = {
                    id: link.split('-').pop().replace('_JM', ''),
                    title,
                    price,
                    currency: 'USD', // La mayoría de los autos están en dólares
                    thumbnail: imgUrl,
                    permalink: link,
                    condition: 'new' // Por defecto nuevo
                };

                products.push(product);
            } catch (error) {
                console.error(`Error procesando un producto: ${error.message}`);
            }
        });

        // Crear el objeto final con los productos
        const jsonData = {
            lastUpdate: new Date().toISOString(),
            products
        };

        // Guardar en el archivo JSON
        await fs.writeFile('products.json', JSON.stringify(jsonData, null, 2), 'utf-8');
        
        console.log(`Se encontraron ${products.length} productos`);
        return true;
    } catch (error) {
        console.error('Error obteniendo los productos:', error.message);
        return false;
    }
}

// Función principal que se ejecuta periódicamente
async function main() {
    while (true) {
        console.log(`\nActualizando productos: ${new Date().toLocaleString()}`);
        const success = await getProducts();
        
        if (success) {
            console.log('Productos actualizados correctamente');
        } else {
            console.log('Error actualizando productos');
        }

        // Esperar 1 hora
        console.log('Esperando 1 hora para la próxima actualización...');
        await new Promise(resolve => setTimeout(resolve, 3600000 + Math.random() * 300000));
    }
}

// Iniciar el script
main().catch(console.error);