/**
 * Функция для расчета выручки
 * @param purchase запись о покупке
 * @param _product карточка товара
 * @returns {number}
 */
function calculateSimpleRevenue(purchase, _product) {
    const {discount, sale_price, quantity} = purchase
    
    const revenue = (sale_price * (1 - discount / 100)) * quantity;
    
    return revenue;
}

/**
 * Функция для расчета бонусов
 * @param index порядковый номер в отсортированном массиве
 * @param total общее число продавцов
 * @param seller карточка продавца
 * @returns {number}
 */
function calculateBonusByProfit(index, total, seller) {

    let bonusPercent;
    const { profit } = seller;

    if(index === 0){
       bonusPercent = 0.15;
    } 
    else if (index === 1 || index === 2){
        bonusPercent = 0.1;
    }  
    else if (index < total - 1){
        bonusPercent = 0.05;
    }
    else {
        bonusPercent = 0;
    }

    const bonus = profit * bonusPercent;
    return bonus;
}

/**
 * Функция для анализа данных продаж
 * @param data
 * @param options
 * @returns {{revenue, top_products, bonus, name, sales_count, profit, seller_id}[]}
 */



function analyzeSalesData(data, options) {
    const { calculateRevenue, calculateBonus } = options;

    if (
    !data ||
    !Array.isArray(data.sellers) ||
    data.sellers.length === 0 ||
    !Array.isArray(data.products) ||
    data.products.length === 0 ||
    !Array.isArray(data.purchase_records) ||
    data.purchase_records.length === 0
    ) {
    throw new Error('Некорректные или пустые входные данные');
    } 

    
    if (!options || typeof options.calculateRevenue !== "function") {
        throw new Error ('calculateSimpleRevenue должна быть функцией');
    }

    if (!options || typeof options.calculateBonus !== "function") {
        throw new Error ("calculateBonusByProfit должна быть функцией");
    }

        const sellerStats = data.sellers.map(seller => ({
                id: seller.id,
                name: `${seller.first_name} ${seller.last_name}`,
                revenue: 0,
                profit: 0,
                sales_count: 0,
                products_sold: {}
        }));

        const sellerIndex = Object.fromEntries(sellerStats.map(seller => [seller.id, seller]));
        const productIndex = Object.fromEntries(data.products.map(product => [product.sku, product]));


    data.purchase_records.forEach(record => {
    const seller = sellerIndex[record.seller_id];

    if (!seller) return; 
    seller.sales_count += 1;
    seller.revenue += record.total_amount; 

    
    record.items.forEach(item => {
        const product = productIndex[item.sku];
        if (!product) return;

        const itemRevenue = calculateSimpleRevenue(item, product);
        
        const itemCost = product.purchase_price * item.quantity;
        
        const itemProfit = itemRevenue - itemCost;

        seller.profit += itemProfit;

        if (!seller.products_sold[item.sku]) {
        seller.products_sold[item.sku] = 0;
        }
        seller.products_sold[item.sku] += item.quantity;

    });
    });

  const sortedSellers = sellerStats.sort((a, b) => b.profit - a.profit);
    sortedSellers.forEach((seller, index) => {
    seller.bonus = calculateBonusByProfit(index, sortedSellers.length, seller);
  });

    sellerStats.forEach(seller => {
    seller.top_products = Object.entries(seller.products_sold)
      .map(([sku, quantity]) => ({ sku, quantity }))
      .sort((a, b) => b.quantity - a.quantity)
      .slice(0, 10);
  });


        return sellerStats.map(seller => ({
  seller_id: seller.id,
  name: seller.name,
  revenue: +seller.revenue.toFixed(2),
  profit: +seller.profit.toFixed(2),
  sales_count: seller.sales_count,
  top_products: seller.top_products,
  bonus: +seller.bonus.toFixed(2)
}));

    
}
