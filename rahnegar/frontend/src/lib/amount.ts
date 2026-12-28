export function amountDigits(value:string){return value.replace(/[۰-۹]/g,c=>String('۰۱۲۳۴۵۶۷۸۹'.indexOf(c))).replace(/[٠-٩]/g,c=>String('٠١٢٣٤٥٦٧٨٩'.indexOf(c))).replace(/[^0-9]/g,'').replace(/^0+(?=\d)/,'');}
export function formatAmountInput(value:string|number){const raw=String(value);if(!/^[0-9۰-۹٠-٩,٬\s]*$/.test(raw))return '';return amountDigits(raw).replace(/\B(?=(\d{3})+(?!\d))/g,',');}
export function parseAmountInput(value:string){if(!/^[0-9۰-۹٠-٩,٬\s]+$/.test(value))return NaN;const n=Number(amountDigits(value));return Number.isSafeInteger(n)&&n>0?n:NaN;}
