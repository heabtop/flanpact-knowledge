// Enable approved destinations via CRM_URL and PLAN_URL at build time.
globalThis.FP_PRODUCTS = Object.freeze({crm: config.crm, plan: config.plan, data: location.origin});
