export const publicFields = ['id', 'title', 'description', 'category', 'price_amount', 'condition_description', 'created_at'];
export const publicRow = row => Object.fromEntries(publicFields.map(field => [field, row[field]]));
